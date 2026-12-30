#!/usr/bin/env bash
# =============================================================================
# File de fusion (skill /fusionner) : PR ouvertes portant le label `à-fusionner`,
# dans l'ordre de passage — sous-PR de sujet, livraisons de sujet, `prio:haute`, puis numéro croissant.
#
# La session pose le label dès le push (CLAUDE.md § Fusion) : la file lit la CI de la PR.
# État de chaque PR :
#   prête               base = develop, checks exigés verts sur son sommet
#   prête (sans CI)     base = develop, aucun check sur le sommet : le passage la lancera
#   prête (en conflit)  aucun check exigé sur le sommet, et GitHub dit la PR en conflit avec sa base (`mergeable_state`
#                       `dirty`, lu sur la PR seule) : GitHub ne lance pas la CI d'une PR qu'il ne sait pas fusionner.
#                       Présentée à `passer.sh` (vers develop) ou à `sujet.sh relancer` (vers un sujet), qui résolvent
#                       un conflit d'index et renvoient tout autre conflit avec ses fichiers
#   CI en cours         base = develop, un check exigé n'a pas encore conclu : attendue
#   CI figée : <checks> base = develop, aucun check exigé rouge, et un check exigé non conclu que rien n'a mis à jour
#                       depuis 60 minutes ou plus (`etat_ci` de github.sh ; un check sans date n'est jamais figé) :
#                       boucle.sh le dit une fois par sommet, sans fusion ni renvoi (A-2 de defauts-capitaine-precontrole)
#   CI rouge : <checks> base = develop, un check exigé a échoué : boucle.sh relance les jobs
#                       rouges une fois, puis renvoie la PR s'ils retombent. Ou le témoin de la CI est sauté ou
#                       absent (`temoin_refuse` de github.sh) : renvoyée sans relance, avec quoi faire
#   prête (à recibler)  empilée sur une PR déjà fusionnée : passer.sh la recible (sa CI
#                       ne tourne qu'à ce moment-là, les PR vers une autre base n'en ont pas)
#   attend #N           empilée sur la PR #N, encore ouverte
#   bloquée             label `fusion-bloquée` : sautée
#   brouillon validé    PR en brouillon vers develop, avec `à-fusionner` (en régime 8, posé par le Relecteur sur un
#                       verdict validé ; en régime 7, par sa session) : boucle.sh écrit `[#n] À SORTIR DU BROUILLON`, l'agent capitaine la sort du
#                       brouillon, et la sortie du brouillon lance sa CI (décision du produit du 2026-12-08, P-79). Une sous-PR :
#                       « sujet/<nom> : brouillon validé », une par sujet à la fois, dans l'ordre des validations.
#                       Une PR en brouillon dont le ticket déclare un sujet est d'abord reciblée (« vers sujet/<nom> »)
#   brouillon           PR en brouillon de fourche, ou empilée sur une autre PR : sautée
#   gelée               PR d'un sujet gelé (`Gel:` non vide dans sa carte, `sujet.sh gel`) : sous-PR, PR à recibler
#                       ou livraison du sujet. Ni passée, ni relancée, ni renvoyée, ni reciblée ; le gel prime
#                       sur « humain », qui revient au dégel
#   humain              PR déjà renvoyée autant de fois que le plafond (`plafonds.renvoisParPR`, 3 ; les
#                       renvois se comptent par leur marque, github.sh) : ni passée, ni relancée, ni renvoyée.
#                       Un humain décide, puis le capitaine la passe à la main (passer.sh <n>)
#   sujet/<nom> : …     sous-PR d'une branche de sujet , mêmes états de CI que
#                       ci-dessus (« sujet/x : prête », « sujet/x : CI rouge : … ») ; une sous-PR
#                       prête passe en premier : squash dans le sujet (`sujet.sh fusionner`), sans
#                       mise à jour ni E2E, quelques secondes. Sans CI ou en conflit : `sujet.sh relancer`.
#   sujet/<nom> : fourche
#                       sous-PR de fourche (sa tête vit dans un autre dépôt, ou dans un dépôt supprimé), lue sur la liste
#                       des PR, avant sa CI : ni fusionnée, ni mise à jour, ni renvoyée, ses jobs rouges jamais relancés ;
#                       jamais en route, elle ne tient pas son sujet, quelle que soit sa CI (A-201)
#   vers sujet/<nom>    vise develop, mais son ticket déclare `Sujet: sujet/<nom>` : boucle.sh la
#                       recible (`sujet.sh regrouper`), sauf label `hors-sujet` ; jamais une PR de fourche, classée
#                       comme une PR directe (le sujet de son ticket n'est jamais le sien)
#   (4e colonne « sujet livré : <nom> » : le ticket déclare un sujet déjà livré ; la PR est classée
#                       comme une PR directe, boucle.sh lui pose `hors-sujet`)
#   prête (à recibler sur sujet/<nom>)
#                       empilée sur une PR déjà fusionnée dans un sujet : boucle.sh la recible
# Sur un push de session, la branche est en retard sur develop : les E2E sont sautés
#  et tournent au passage, que passer.sh attend. « prête » veut dire : la CI
# légère est verte.
#
# GitHub illisible (lire_github de github.sh : réponse vide, non JSON, corps d'erreur ou code non nul) à la lecture des
# PR ouvertes, des checks exigés, des checks d'un sommet, d'une PR sans CI (`mergeable_state`) ou de la base d'une parente : rien sur la sortie standard (les
# lignes se rassemblent, puis s'écrivent d'un coup), le motif sur la sortie d'erreur, sortie 5. Une file illisible
# n'est jamais une file vide : boucle.sh se met en pause (PAUSE) et relit au tour suivant. Une règle de checks exigés
# vide sur develop (checks_exiges de github.sh) : RÉGLAGE DU DÉPÔT sur la sortie d'erreur, rien sur la sortie standard,
# sortie 6 ; boucle.sh s'arrête (ARRÊT), jamais une file « sans CI » (ticket 91).
#
# Usage : bash scripts/chaine/file.sh          → tableau
#         bash scripts/chaine/file.sh --next   → numéro de la prochaine PR (sortie 1 si aucune)
#         bash scripts/chaine/file.sh --rouges → « numéro<TAB>checks rouges », une par ligne
#         sortie 5 : GitHub illisible, rien sur la sortie standard
#         sortie 6 : réglage du dépôt (une règle de checks exigés vide sur develop), rien sur la sortie standard
# =============================================================================
set -euo pipefail
outils=$(cd "$(dirname "$0")" && pwd)
. "$outils/github.sh"
# sujet.sh : à côté (scripts/chaine/, ou copie des outils du capitaine), sinon dans le skill sujet.
SUJET=$outils/sujet.sh
[ -f "$SUJET" ] || SUJET=$outils/../../sujet/scripts/sujet.sh
cd "$(git rev-parse --show-toplevel)"
plafond=$(plafond_renvois)
# Compte du capitaine, lu une fois pour toute la file (renvois_de) ; illisible : dit une fois ici.
LOGIN_CAPITAINE=$(gh api user --jq .login 2>/dev/null) || LOGIN_CAPITAINE=''
if ! login_valide "$LOGIN_CAPITAINE"; then
  echo "compte du capitaine illisible (gh api user) : chaque PR se lit au plafond de renvois et attend un humain" >&2
  LOGIN_CAPITAINE='?' # dit une fois : renvois_de rend le plafond sans relire ni redire
fi

prs=$(lire_github "$DEPOT/pulls?state=open&per_page=100" --paginate) || exit 5
prs=$(jq -s '[.[][] | {number, title, draft,
  head: .head.ref, sommet: .head.sha, base: .base.ref, labels: [.labels[].name],
  fourche: ((.head.repo.full_name // "") != (.base.repo.full_name // ""))}]' <<<"$prs")
ouvertes=$(jq -r '.[] | "\(.head) \(.number)"' <<<"$prs")
# Checks exigés, lus dans la protection de develop (comme passer.sh) : un check d'un autre
# workflow, non exigé, ne retient pas la file.
requis=$(checks_exiges) || exit $? # 5 illisible, 6 réglage du dépôt
# Tickets qui déclarent un sujet (« ticket<TAB>nom ») : une PR qui en cite un et vise develop
# est reciblée sur le sujet.
carte=$(bash "$SUJET" carte 2>/dev/null || true)

# CI d'une PR sur son sommet : `etat_ci` de github.sh. « Sans CI » = aucun check EXIGÉ posé : un check d'une appli
# tierce (Aikido) ne prouve pas que la CI a démarré (#832, #834, #836 : push perdu, lues « en cours » pendant 2 h).

# Ordre : sous-PR de sujet d'abord (squash en quelques secondes), puis livraisons de sujet (une
# PR qui en vaut N : tête `sujet/<nom>`, ou livraison intermédiaire `livraison/<nom>-<AAAAMMJJ-HHMM>`
# de sujet.sh livrer), puis prio:haute, puis numéro. L'ordre seul : passer.sh vérifie qu'une
# livraison intermédiaire vient bien de son sujet avant de la dispenser de revue.
# Lignes rassemblées dans un fichier, puis écrites d'un coup : une lecture refusée en route ne laisse rien sur la
# sortie standard. Le `while` tourne dans le shell du script (entrées lues d'une substitution de processus, jamais
# d'un tube) : chaque `exit 5` sort du script lui-même, explicitement, jamais par `set -e` (Décision 2 du ticket 9).
lignes=$(mktemp)
trap 'rm -f "$lignes"' EXIT
entrees=$(jq -r '.[] | select(any(.labels[]; . == "à-fusionner")) | [
    (if (.base | startswith("sujet/")) then 0
     elif (.head | startswith("sujet/")) or (.head | test("^livraison/.+-[0-9]{8}-[0-9]{4}$")) then 1
     elif any(.labels[]; . == "prio:haute") then 2 else 3 end),
    .number, .sommet, .base, .draft,
    any(.labels[]; . == "fusion-bloquée"),
    any(.labels[]; . == "hors-sujet"),
    .fourche, .head, .title
  ] | @tsv' <<<"$prs" |
  sort -t "$(printf '\t')" -k1,1n -k2,2n)
while IFS="$(printf '\t')" read -r prio n sommet base brouillon bloquee hors_sujet fourche tete titre; do
  # Checks du sommet illisibles : sortie 5, que chaque appelant propage (`|| exit 5`).
  ci_de() {
    local ci etats depuis
    # Les verts d'avant la dernière sortie du brouillon ne comptent pas (P-79, `checks_commit` de github.sh).
    depuis=$(sortie_du_brouillon "$n") || return 5
    ci=$(etat_ci "$sommet" "$depuis" "$requis") || return 5
    case "$ci" in
      vert) echo 'prête' ;;
      # GitHub ne lance pas la CI d'une PR qu'il ne sait pas fusionner : `mergeable_state` (lecture de la PR, seule
      # réponse qui le porte) dit si elle est en conflit. `null` ou `unknown` (pas encore calculé) : sans CI.
      'sans CI')
        etats=$(pr_json "$n") || return 5
        if [ "$(jq -r '.mergeable_state // ""' <<<"$etats")" = dirty ]; then echo 'prête (en conflit)'; else echo 'prête (sans CI)'; fi ;;
      rouge*) echo "CI $ci" ;;
      # Les minutes (après la tabulation) ne sont pas dans l'état : boucle.sh les relit (`ci_figee_de`).
      figée*) echo "CI ${ci%%$'\t'*}" ;;
      *) echo 'CI en cours' ;;
    esac
  }
  # Ticket cité (titre ou branche) → sujet déclaré.
  ticket=$(identifiant ticket-de-pr "$titre" "$tete" </dev/null)
  sujet_ticket=''
  # Une PR de fourche ne lit pas le sujet de son ticket : il n'est jamais le sien (A-201).
  if [ -n "$ticket" ] && [ "$fourche" = false ]; then
    sujet_ticket=$(sujet_declare_du_ticket "$ticket" <<<"$carte")
  fi
  # Sujet déclaré déjà livré dans develop : la PR est directe, jamais reciblée ;
  # 4e colonne pour que boucle.sh pose `hors-sujet` (file.sh ne fait que lire).
  livre=''
  if [ -n "$sujet_ticket" ] && [ "$hors_sujet" = false ] && bash "$SUJET" livre "$sujet_ticket" 2>/dev/null; then
    livre=$sujet_ticket
    sujet_ticket=''
  fi
  # Sujet de la PR, pour le gel : sous-PR (base), livraison (tête `sujet/<nom>` ou
  # `livraison/<nom>-<date>`), PR à recibler (ticket qui déclare le sujet, sauf `hors-sujet`).
  cible=''
  if [[ "$base" == sujet/* ]]; then cible=${base#sujet/}
  elif [[ "$tete" == sujet/* ]]; then cible=${tete#sujet/}
  elif [[ "$tete" =~ ^livraison/(.+)-[0-9]{8}-[0-9]{4}$ ]]; then cible=${BASH_REMATCH[1]}
  elif [ -n "$sujet_ticket" ] && [ "$hors_sujet" = false ]; then cible=$sujet_ticket
  fi
  if [ "$bloquee" = true ]; then
    etat='bloquée'
  elif [ -n "$cible" ] && bash "$SUJET" gel "$cible" >/dev/null 2>&1; then
    etat='gelée'
  elif [ "$(renvois_de "$n")" -ge "$plafond" ]; then
    etat='humain'
  elif [ "$brouillon" = true ] && { [ "$fourche" = true ] || { [[ "$base" != sujet/* ]] && [ "$base" != develop ]; }; }; then
    # Un brouillon de fourche, ou empilé sur une autre PR : jamais sorti du brouillon par le capitaine.
    etat='brouillon'
  elif [ "$brouillon" = true ] && [[ "$base" == sujet/* ]]; then
    # Un brouillon validé (`à-fusionner` posé par le Relecteur) : le capitaine le sort du brouillon, une sous-PR par
    # sujet à la fois, dans l'ordre des validations (boucle.sh, P-79).
    etat="$base : brouillon validé"
  elif [ "$brouillon" = true ] && [ -z "$sujet_ticket" -o "$hors_sujet" = true ]; then
    etat='brouillon validé'
  elif [[ "$base" == sujet/* ]] && [ "$fourche" = true ]; then
    # Une sous-PR de fourche, avant sa CI : la boucle ne la prend jamais, elle ne tient pas son sujet (A-201).
    etat="$base : fourche"
  elif [[ "$base" == sujet/* ]]; then
    etat=$(ci_de) || exit 5
    etat="$base : $etat"
  elif [ "$base" = develop ] && [ -n "$sujet_ticket" ] && [ "$hors_sujet" = false ]; then
    etat="vers sujet/$sujet_ticket"
  elif [ "$base" = develop ]; then
    # Sans CI (workflow pas déclenché) : le push du capitaine la lancera.
    etat=$(ci_de) || exit 5
  else
    parente=$(printf '%s\n' "$ouvertes" | awk -v b="$base" '$1 == b { print $2 }')
    if [ -n "$parente" ]; then
      etat="attend #$parente"
    else
      # Parente fusionnée : dans develop (passer.sh recible) ou dans un sujet (boucle.sh recible).
      base_parente=$(lire_github "$DEPOT/pulls?state=closed&per_page=1&head={owner}:$(uri "$base")") || exit 5
      base_parente=$(jq -r '.[0].base.ref // ""' <<<"$base_parente")
      if [[ "$base_parente" == sujet/* ]]; then etat="prête (à recibler sur $base_parente)"; else etat='prête (à recibler)'; fi
    fi
  fi
  [ "$prio" = 2 ] && titre="[prio:haute] $titre"
  printf '%s\t%s\t%s\t%s\n' "$n" "$etat" "$titre" "${livre:+sujet livré : $livre}"
done < <(printf '%s' "${entrees:+$entrees$'\n'}") >"$lignes"
case "${1:-}" in
  # Lit tout (pas d'`exit` au premier trouvé) : sous pipefail, l'amont tué par SIGPIPE ferait sortir en 141.
  --next) awk -F '\t' '!trouve && $2 ~ /^prête/ { print $1; trouve = 1 } END { exit !trouve }' ;;
  --rouges) awk -F '\t' '$2 ~ /CI rouge : / { sub(/^.*CI rouge : /, "", $2); print $1 "\t" $2 }' ;;
  *) cat ;;
esac <"$lignes"
