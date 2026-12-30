#!/usr/bin/env bash
# =============================================================================
# Fait passer UN LOT de PR vers develop (skill /fusionner, « Lots ») : une seule CI pour plusieurs PR.
# Désactivé par défaut : la clé facultative `lots` de `.claude/chaine.json`, lue sur origin/develop seulement,
# `{ "taille": N }`, N entier de 2 à 8. Absente : sortie 7 d'emblée, la boucle passe la PR seule (passer.sh).
#
#   1. Choix, dans l'ordre des candidates (les PR « prête » vers develop que la boucle donne, dans l'ordre de la file),
#      jusqu'à N : une PR groupable est ouverte, ni brouillon ni de fourche, étiquetée `à-fusionner` sans `fusion-bloquée`,
#      vers develop, d'une tête qui n'est ni un sujet ni une livraison ni la base d'une autre PR ouverte (une pile), en
#      régime 8 et éligible (`passer.sh --eligibilite` : verdict validé pour son sommet, gardes des sensibles, migrations…),
#      et ne touche ni un chemin sensible (`cheminsSensibles` de develop), ni le dossier des migrations (`migrations`), ni
#      `.claude/`, ni un fichier d'outillage (`FICHIERS_JAMAIS_DOCUMENTAIRES` : manifestes, verrou, configuration), ni un
#      fichier qu'une PR déjà prise touche (index générés exceptés). La PREMIÈRE candidate non groupable : aucun lot,
#      `classique #<n>`, sortie 7 (l'ordre de la file ne se perd jamais). Une suivante non groupable reste pour plus tard.
#      Le verrou du passage (`prendre_passage`) est posé sur chaque PR prise, avant son éligibilité.
#   2. Construction : `capitaine/lot-<n>` part d'origin/develop ; chaque PR prise y est FUSIONNÉE (commit de merge, jamais
#      de squash, jamais de rebase : sa tête testée devient un parent). Attend le lot suivant, rien n'étant résolu : une PR
#      en conflit avec le lot hors des index régénérés (ceux qui ont une `commande`, `lire_regeneres`), une PR qui partage
#      avec lui des commits absents de develop (`sans_commit_du_lot`), une PR dont un hook git change le contenu à la
#      fusion (`meme_fusion`). Index générés régénérés une fois sur le sommet du lot. Les réglages git qui changent le
#      résultat d'une fusion sont fixés par le script (`regler_git`), quelle que soit la configuration de la machine.
#   3. Moins de deux PR prises : aucun lot, `classique #<première>`, sortie 7.
#   4. Contrôle du contenu (`lot_reconnu` : le lot ne porte que ses PR, develop et des index régénérés), avant ce push comme
#      avant celui d'une mise à jour ; push de `lot/<AAAAMMJJ-HHMM>-<première>` sous les hooks du projet, puis PR `lot/…` → develop, ouverte aussitôt
#      (sous CircleCI, le job `perimetre` relit la PR de la branche pendant 3 minutes) ; la CI exigée de develop tourne sur
#      le sommet du lot, lue par `attendre_ci`, sans borne : une lecture toutes les 30 s la première heure (depuis la date
#      du commit au sommet), puis toutes les 5 min, et une ligne par heure pleine, « LOT #<n> : CI en cours depuis … ».
#      `attenteCi` ne vaut pas pour un lot, et une CI figée ne le ferme pas.
#   5. Vert : second contrôle du verdict de chaque PR prise (sommet inchangé, `à-fusionner`, `passer.sh --eligibilite`),
#      puis règle d'ascendance (`ascendance`) : `à-jour` → fusion ; `retard`/`conflit-index` → develop fusionné dans le
#      lot, poussé, CI attendue, deux mises à jour au plus dans un même lancement ; `conflit`, ou un index sans `commande` en
#      conflit → lot dissous.
#   6. Fusion de la PR du lot par UN commit de merge (`merge_method: merge`, `sha` = sommet testé) : develop passe d'un
#      coup de son état à l'arbre testé. Contrôle 12 inchangé : arbre du merge = arbre du sommet testé, sinon
#      `signaler_arbre_different` sur la PR du lot, sortie 12. Chaque PR prise : GitHub la marque fusionnée (sa tête est
#      dans develop) ; sinon le capitaine la ferme avec un commentaire qui nomme le lot. `à-fusionner` retiré.
#   7. Un lot survit au capitaine. Dès que sa PR est ouverte, un signal, l'instant de la veille (`BOUCLE_RENDRE_LA_MAIN`)
#      ou GitHub (ou origin) illisible laisse la PR, sa branche et les verrous de ses PR en place : `--reprendre`, que la
#      boucle joue à chaque tour, le relit sur GitHub, jamais dans un fichier local. Le corps de la PR du lot porte la marque
#      `<!-- lot-capitaine <CAPITAINE_ID> -->`, la liste des PR prises avec leur sommet, et le sommet poussé du lot, réécrit
#      à chaque mise à jour (`filtre_lots` de github.sh). Se reprend, le plus ancien d'abord, le lot que la marque donne à
#      ce capitaine, ou dont aucune PR n'a de verrou vivant d'un autre. Reprendre : les verrous (`reprendre_verrou`, ou `prendre_passage` ; un
#      autre capitaine en tient un : les siens lâchés, rien n'est fermé), la tête distante (toute tête qui ne
#      descend pas du sommet écrit ferme le lot), chaque PR prise (son sommet, second parent d'une fusion du lot, ses
#      étiquettes, sa base, sa tête ; changée : lot fermé), le contenu du lot au sommet écrit (`lot_reconnu` : un commit
#      que le capitaine n'écrit pas ferme le lot), l'éligibilité de chaque PR ; alors seulement, le lot se place et
#      s'exécute ici : la mise à jour avec develop poussée sans que le corps la porte, recalculée à l'identique (sinon lot
#      fermé), la marque réécrite, les dépendances, les index régénérés (l'un change : lot fermé ; en échec : lot ouvert),
#      puis l'étape 5 avec tous ses contrôles. Avant l'ouverture de la PR du lot, un arrêt termine les verrous et supprime la
#      branche déjà poussée.
#   8. Rouge : la PR du lot est commentée et fermée ; ses PR gardent `à-fusionner` et deviennent SUSPECTES
#      (`<git-common-dir>/lot-suspects` : « taille <s> » puis les numéros) : dichotomie. Tant qu'une suspecte est dans les
#      candidates, le lot suivant ne prend que des suspectes, au plus `s` (la moitié du lot rouge), et chaque lot de
#      suspectes, vert ou rouge, divise `s` par deux ; à `s` = 1, la suspecte passe seule (`classique #<n>`, sortie 7), et
#      passer.sh la renvoie si elle est rouge seule (relance, puis renvoi : boucle.sh). Les autres repartent en lot.
#
# Sorties (boucle.sh les lit) :
#   0  lot fusionné, arbre du merge = arbre testé ; une ligne `[#<n>] FUSIONNÉE …` par PR
#   7  aucun lot (désactivé, première candidate non groupable, moins de deux PR) : la dernière ligne `classique #<n>`
#      nomme la PR à passer seule
#   8  LOT ROUGE : checks exigés rouges sur le sommet du lot ; PR du lot fermée, suspectes notées, aucune PR renvoyée
#   3  lot impossible à juger (contenu d'un commit changé, push refusé, PR du lot refusée, CI non déclenchée, fusion refusée durablement) : PR du lot
#      fermée ; la boucle suspend les lots jusqu'à sa fin et passe les PR seules
#   5  reprise au tour suivant. Lot fermé, puis reformé : develop bougé trois fois, une PR prise changée (sommet,
#      étiquette, verdict) ou en conflit avec develop, une tête, une liste, un commit ou un index de lot étrangers. Lot laissé ouvert,
#      puis repris : GitHub ou origin illisible, git ou un contrôle en panne
#   9  EN ATTENTE : l'instant de la veille est atteint, lot laissé ouvert ; la boucle finit, le lancement suivant le reprend
#   6  worktree du capitaine pas propre · 12 arbre du merge ≠ arbre testé · 64 usage, CAPITAINE_ID, abandon refusé · 69 jq
# Usage : bash scripts/chaine/lot.sh <n>…          (les candidates, dans l'ordre de la file)
#         bash scripts/chaine/lot.sh --reprendre    (le lot laissé ouvert, s'il y en a un ; sortie 7 sinon, sans `classique`)
#         bash scripts/chaine/lot.sh --abandonner <numéro de la PR du lot> <motif>
#                                                   (ferme exprès un lot en attente et termine les verrous de ce capitaine ;
#                                                   sortie 64 si la boucle tourne ou si un autre capitaine tient le lot)
#         bash scripts/chaine/lot.sh --taille       (la taille réglée sur origin/develop, 0 si désactivé ; sortie 0)
# =============================================================================
set -euo pipefail
# Le script change de branche : il tourne depuis une copie, pour ne pas disparaître en route (comme passer.sh).
if [ -z "${LOT_OUTILS:-}" ]; then
  copie=$(mktemp "${TMPDIR:-/tmp}/lot.XXXXXX")
  cp "$0" "$copie"
  LOT_COPIE=$copie LOT_OUTILS=$(cd "$(dirname "$0")" && pwd) exec bash "$copie" "$@"
fi
case ${LOT_COPIE:-} in "${TMPDIR:-/tmp}"/lot.*/*) ;; "${TMPDIR:-/tmp}"/lot.*) rm -f "$LOT_COPIE" ;; esac
unset LOT_COPIE
. "$LOT_OUTILS/github.sh"
cd "$(git rev-parse --show-toplevel)"
COMMUN=$(git rev-parse --path-format=absolute --git-common-dir)
SUSPECTS="$COMMUN/lot-suspects"
# Une même fusion rend le même arbre sur toute machine : ces réglages valent pour toutes les commandes git du script et de
# ce qu'il lance, à la suite des `GIT_CONFIG_*` déjà posés (jeton, proxy, réécriture d'URL), jamais à leur place.
regler_git() { # <clé> <valeur> …
  local n=${GIT_CONFIG_COUNT:-0}
  while [ "$#" -gt 0 ]; do
    export "GIT_CONFIG_KEY_$n=$1" "GIT_CONFIG_VALUE_$n=$2"
    n=$((n + 1))
    shift 2
  done
  export GIT_CONFIG_COUNT=$n
}
regler_git merge.directoryRenames conflict merge.renames true diff.algorithm histogram

log() { printf '[lot] %s\n' "$*"; }
sortir() { log "$2"; exit "$1"; }

# La taille réglée, lue sur origin/develop : 0 sans la clé ; une clé mal formée vaut 0, dite sur la sortie d'erreur.
taille_reglee() {
  local contrat t
  contrat=$(git show origin/develop:.claude/chaine.json 2>/dev/null) || { echo 0; return; }
  t=$(jq -r 'if type == "object" and has("lots") then
      (.lots | if type == "object" and (keys - ["taille"]) == [] and (.taille | type) == "number" and .taille == (.taille | floor)
        and .taille >= 2 and .taille <= 8 then .taille else "illisible" end)
    else 0 end' <<<"$contrat" 2>/dev/null) || t=illisible
  if [ "$t" = illisible ]; then
    echo "lots : la clé « lots » de .claude/chaine.json (origin/develop) est mal formée ({ \"taille\": 2 à 8 }) : lots désactivés" >&2
    t=0
  fi
  echo "$t"
}
if [ "${1:-}" = --taille ]; then taille_reglee; exit 0; fi

capitaine_id_valide "${CAPITAINE_ID-}" ||
  sortir 64 "CAPITAINE_ID absent ou mal formé (l'id de la session du capitaine : skill fusionner, « Mise en place ») : aucun lot"
RENDRE_A=${BOUCLE_RENDRE_LA_MAIN:-}
[ -z "$RENDRE_A" ] || [[ "$RENDRE_A" =~ ^[1-9][0-9]*$ ]] ||
  sortir 64 "BOUCLE_RENDRE_LA_MAIN (« $RENDRE_A ») n'est pas un entier positif (secondes depuis l'époque Unix, posées par veille.sh)"
mode=construire
case "${1:-}" in
  --reprendre)
    mode=reprendre
    [ "$#" = 1 ] || sortir 64 "usage : lot.sh --reprendre" ;;
  --abandonner)
    mode=abandonner
    [[ "${2:-}" =~ ^[0-9]+$ ]] && [[ "${3:-}" =~ [^[:space:]] ]] && [ "$#" = 3 ] ||
      sortir 64 "usage : lot.sh --abandonner <numéro de la PR du lot> <motif>" ;;
  *)
    [ "$#" -ge 1 ] || sortir 64 "usage : lot.sh <n>… (les candidates, dans l'ordre de la file)"
    for n in "$@"; do [[ "$n" =~ ^[0-9]+$ ]] || sortir 64 "candidate « $n » : un numéro de PR"; done ;;
esac
arbre_propre() { [ -z "$(git status --porcelain)" ] || sortir 6 "worktree du capitaine pas propre : committer ou nettoyer d'abord"; }
rapatrier_develop() { git_masque fetch -q origin '+refs/heads/develop:refs/remotes/origin/develop'; }

# ── Verrous du passage, un par PR prise (github.sh n'en tient qu'un à la fois : gardés ici) ────────────────────────
VERROUS_PR=() VERROUS_ID=() VERROUS_ANCIENS=()
garder_verrou() {
  VERROUS_PR+=("$PASSAGE_PR") VERROUS_ID+=("$PASSAGE_COMMENTAIRE") VERROUS_ANCIENS+=("$PASSAGE_ANCIENS")
  PASSAGE_PR='' PASSAGE_COMMENTAIRE='' PASSAGE_ANCIENS='' PASSAGE_POSE_LANCEE=''
}
lacher_verrou() { # <n> : termine le verrou de cette PR seule
  local i
  for i in "${!VERROUS_PR[@]}"; do
    [ "${VERROUS_PR[$i]}" = "$1" ] || continue
    PASSAGE_PR=${VERROUS_PR[$i]} PASSAGE_COMMENTAIRE=${VERROUS_ID[$i]} PASSAGE_ANCIENS=${VERROUS_ANCIENS[$i]} PASSAGE_POSE_LANCEE=''
    finir_passage
    VERROUS_PR[$i]='' VERROUS_ID[$i]='' VERROUS_ANCIENS[$i]=''
  done
}
# L'état du lot, que la sortie lit : sa PR (vide avant son ouverture), sa branche, le sommet poussé.
LOT_PR='' BRANCHE_LOT='' LOT_FUSIONNE=0 LOT_FERMER=0 LOT_MOTIF='' sommet='' LOCALE='' PR_LANCEE=0
PRISES=() SOMMETS=() TITRES=()
suspectes_actives=0
reponse='' refus=''
fermer_lot() { # ferme la PR du lot, si elle existe et n'est pas fusionnée ; retour 1 : GitHub refuse la fermeture
  local ferme=0 distant
  [ "$LOT_FUSIONNE" = 0 ] || return 0
  if [ -n "$LOT_PR" ]; then
    commenter "$LOT_PR" "$(printf 'Lot fermé sans fusion : %s. Les PR du lot gardent `à-fusionner` et repassent.%s' "$LOT_MOTIF" "$PIED_DE_PAGE")" 2>/dev/null </dev/null || :
    gh api -X PATCH "$DEPOT/pulls/$LOT_PR" -f state=closed >/dev/null 2>&1 </dev/null || ferme=1
  elif [ -n "$BRANCHE_LOT" ]; then
    # Pas de PR : la branche n'est à ce lot que si elle porte son sommet (un autre capitaine a pu prendre le même nom).
    distant=$(git ls-remote origin "refs/heads/$BRANCHE_LOT" 2>/dev/null) || :
    [ -n "$sommet" ] && [ "${distant%%[[:space:]]*}" = "$sommet" ] || return 0
  else
    return 0
  fi
  [ "$ferme" = 1 ] || gh api -X DELETE "$DEPOT/git/refs/heads/$(uri "$BRANCHE_LOT")" >/dev/null 2>&1 </dev/null || :
  LOT_PR='' BRANCHE_LOT=''
  return "$ferme"
}
# La PR du lot retrouvée par sa branche, quand sa création est partie sans que son numéro soit lu. Retours : 0 trouvée
# (LOT_PR) ; 1 aucune ; 5 GitHub illisible.
retrouver_pr_du_lot() {
  local lu
  lu=$(lire_github "$DEPOT/pulls?state=open&per_page=1&head={owner}:$(uri "$BRANCHE_LOT")") || return 5
  LOT_PR=$(jq -r --arg b "$BRANCHE_LOT" '[.[] | select(.head.ref == $b)][0].number // ""' <<<"$lu" 2>/dev/null) || { LOT_PR=''; return 5; }
  [ -n "$LOT_PR" ]
}
finir_tout() {
  local i rc=0 garder=0
  # Un second signal n'interrompt pas la sortie ; les commandes lancées d'ici l'ignorent aussi.
  trap '' TERM INT
  [ -z "$reponse$refus" ] || rm -f "$reponse" "$refus"
  [[ "$LOT_PR" =~ ^[0-9]+$ ]] || LOT_PR=''
  if [ -z "$LOT_PR" ] && [ "$PR_LANCEE" = 1 ]; then
    retrouver_pr_du_lot || rc=$?
    [ "$rc" != 5 ] || garder=1
  fi
  [ -z "$LOT_PR" ] || [ "$LOT_FUSIONNE" = 1 ] || [ "$LOT_FERMER" = 1 ] || garder=1
  # Lot laissé ouvert : sa PR, sa branche et les verrous vivants de ses PR restent, la reprise les relaie.
  if [ "$garder" = 0 ]; then
    fermer_lot || :
    [ -z "$PASSAGE_PR" ] || finir_passage # un signal pendant `prendre_passage` : ce verrou-là n'est pas encore gardé
    for i in "${!VERROUS_PR[@]}"; do [ -z "${VERROUS_PR[$i]}" ] || lacher_verrou "${VERROUS_PR[$i]}"; done
  fi
  git merge --abort 2>/dev/null || git reset -q --hard 2>/dev/null || :
  git switch -q --detach origin/develop 2>/dev/null || :
  [ -z "$LOCALE" ] || git branch -q -D "$LOCALE" 2>/dev/null || :
}
signal_recu() { # <code>
  trap '' TERM INT
  LOT_MOTIF='passage interrompu par un signal'
  if [[ "$LOT_PR" =~ ^[0-9]+$ ]]; then
    if [ "$LOT_FUSIONNE" = 1 ]; then log "signal reçu : LOT #$LOT_PR déjà fusionné"
    else log "signal reçu : LOT #$LOT_PR laissé ouvert, repris au prochain lancement"; fi
  fi
  exit "$1"
}
proteger_la_sortie() {
  trap 'finir_tout' EXIT
  trap 'signal_recu 143' TERM
  trap 'signal_recu 130' INT
}
# Une sortie qui ferme le lot, s'il est ouvert, et termine ses verrous ; `sortir` seul laisse ouvert un lot dont la PR
# existe (GitHub ou origin illisible, instant de la veille).
sortir_ferme() { LOT_MOTIF=$2 LOT_FERMER=1; sortir "$1" "$2"; }
rendre_la_main() { sortir 9 "LOT #$LOT_PR EN ATTENTE : reprise au prochain lancement"; }

# Le corps de la PR du lot : tout ce qu'une reprise relit (`filtre_lots` de github.sh).
liste_prises() { local i; for i in "${!PRISES[@]}"; do printf -- '- %s (#%s) — `%s`\n' "${TITRES[$i]}" "${PRISES[$i]}" "${SOMMETS[$i]}"; done; }
corps_lot() { # <sommet poussé>
  printf '<!-- lot-capitaine %s -->\nLot du capitaine de fusion (skill fusionner, « Lots ») : une seule CI pour ces PR, fusionnées telles que relues (leur sommet est un parent du lot). Vert, il entre dans develop par un commit de merge, arbre vérifié ; rouge, il est fermé et ses PR repassent par dichotomie. Ce corps sert à reprendre le lot : ne pas le modifier.\n\n%s\n\nSommet du lot : `%s`%s' \
    "$CAPITAINE_ID" "$(liste_prises)" "$1" "$PIED_DE_PAGE"
}
titre_du_lot() { echo "chore(lot): ${#PRISES[@]} PR ($(printf '#%s, ' "${PRISES[@]}" | sed 's/, $//'))"; }
ecrire_corps() { gh api -X PATCH "$DEPOT/pulls/$LOT_PR" -f body="$(corps_lot "$1")" >/dev/null </dev/null; }

# Les index régénérés : ceux qui ont une `commande` dans la liste d'origin/develop, jamais dans celle du lot. Leur contenu
# n'est pas comparé ici : la reprise les régénère sur le sommet du lot (`index_du_lot_a_jour`), la CI ne juge pas ceux que
# leur chemin littéral dispense (`index-a-jour.sh`). Un index sans `commande` se compare comme tout fichier. Retour 1 :
# illisible.
REGENERES=''
lire_regeneres() {
  local liste='{"index":[]}' presente
  REGENERES=''
  presente=$(git ls-tree origin/develop -- scripts/docs/index-generes.json 2>/dev/null) || return 1
  [ -z "$presente" ] || liste=$(git show origin/develop:scripts/docs/index-generes.json 2>/dev/null) || return 1
  REGENERES=$(jq -r '[.index[] | objects | select((.commande // "") != "") | .chemin | select(. != "")
    | gsub("(?<c>[.+?^${}()|\\[\\]\\\\])"; "\\\(.c)") | gsub("\\*"; "[^/]+")] | "^(" + join("|") + ")$"' <<<"$liste" 2>/dev/null) &&
    [ -n "$REGENERES" ]
}
# Rend l'arbre après une régénération, en échec comprise : un index neuf, non suivi, resterait après un `git reset` seul.
rendre_les_index() { ajouter_index >/dev/null 2>&1 || :; git reset -q --hard; }
# Les index du sommet placé ici sont-ils ceux que leur commande produit ? Retours : 0 oui ; 1 non, le premier dans
# INDEX_FAUX ; 2 régénération en échec. L'arbre est rendu propre.
INDEX_FAUX=''
index_du_lot_a_jour() {
  local rc=0
  INDEX_FAUX=''
  if ! regenerer_index || ! INDEX_FAUX=$(git -c core.quotePath=false diff --cached --no-renames --name-only); then rc=2
  elif [ -n "$INDEX_FAUX" ]; then INDEX_FAUX=${INDEX_FAUX%%$'\n'*} rc=1; fi
  rendre_les_index
  return "$rc"
}
# <chemins>, un par ligne, en portent-ils un hors des index régénérés ? Retours : 0 oui ; 1 non ; 2 contrôle en panne.
hors_regeneres() {
  local rc nombre
  [ -n "$REGENERES" ] || return 2
  # Le compte est gardé : écrit dans /dev/null, grep s'arrêterait au premier chemin, et le tube serait rompu.
  nombre=$(printf '%s\n' "$1" | grep -Evc -e "$REGENERES" -e '^$') && rc=0 || rc=$?
  [ "$rc" -le 1 ] && [ -n "$nombre" ] || return 2
  return "$rc"
}
# Les chemins qui diffèrent entre deux arbres, sous-modules compris, quel que soit le réglage de git.
chemins_changes() { git -c core.quotePath=false diff-tree -r --no-renames --name-only --ignore-submodules=none "$1" "$2" 2>/dev/null; }

# <commit> porte-t-il l'arbre de la fusion de <p2> dans <p1>, recalculée sans toucher l'arbre de travail, index régénérés
# exceptés ? Un conflit hors de ces index : non, le capitaine n'en résout aucun. Retours : 0 oui ; 1 non ; 2 git en panne.
meme_fusion() { # <p1> <p2> <commit>
  local arbre rc ecart
  # Ligne 1, l'arbre ; en conflit (1), un chemin par ligne ensuite.
  arbre=$(git -c core.quotePath=false merge-tree --write-tree --no-messages --name-only "$1" "$2" 2>/dev/null) && rc=0 || rc=$?
  [ "$rc" -le 1 ] && [ -n "$arbre" ] || return 2
  if [ "$rc" = 1 ]; then
    hors_regeneres "$(sed 1d <<<"$arbre")" && rc=0 || rc=$?
    case $rc in 0) return 1 ;; 1) ;; *) return 2 ;; esac
  fi
  ecart=$(chemins_changes "${arbre%%$'\n'*}" "$3^{tree}") || return 2
  hors_regeneres "$ecart" && rc=0 || rc=$?
  case $rc in 0) return 1 ;; 1) return 0 ;; *) return 2 ;; esac
}
# <sha> n'a-t-il de commun avec <réf> que des commits de develop ? Ceux d'une PR du lot serviraient de base à sa fusion : ce
# qu'il en annule disparaîtrait, sans que son diff contre develop le montre. Retours : 0 oui ; 1 non ; 2 git en panne.
sans_commit_du_lot() { # <sha> <réf>
  local communes b rc
  communes=$(git merge-base --all "$1" "$2" 2>/dev/null) && rc=0 || rc=$?
  [ "$rc" -le 1 ] || return 2
  [ "$rc" = 0 ] || return 1
  for b in $communes; do
    git merge-base --is-ancestor "$b" origin/develop 2>/dev/null && rc=0 || rc=$?
    case $rc in 0) ;; 1) return 1 ;; *) return 2 ;; esac
  done
}
# Le lot ne contient-il QUE ses PR ? Le corps de sa PR, d'où viennent la liste et le sommet, se modifie avec l'écriture sur
# le dépôt : chaque commit de la ligne des premiers parents de <sommet> au-dessus de develop doit être l'un de ceux que le
# capitaine écrit. La fusion d'une PR de la liste, une seule fois, ou d'un commit de develop, à l'arbre recalculé ; un
# commit qui ne touche que des index régénérés ; le sommet de la première PR, entrée par avance rapide : ce qui y mène est
# à elle. Aucune PR ne partage de commits avec le lot qui la reçoit (`sans_commit_du_lot`). Joué à la reprise, et avant
# chaque push du lot : un hook git a pu changer le contenu d'un commit. Retours : 0 oui ; 1 non, le commit dans INCONNU ;
# 2 git en panne, rien n'est jugé.
INCONNU=''
lot_reconnu() { # <sommet>
  local ligne c p1 p2 p3 i rang rc touches vues=' '
  ligne=$(git -c log.showSignature=false log --first-parent --format='%H %P' "$1" ^origin/develop 2>/dev/null) || return 2
  while read -r c p1 p2 p3; do
    [ -n "$c" ] || continue
    INCONNU=$c
    if [ "$c" = "${SOMMETS[0]}" ]; then [[ "$vues" != *" 0 "* ]] || return 1; return 0; fi
    rang=''
    [ -n "$p1" ] && [ -z "$p3" ] || return 1
    if [ -z "$p2" ]; then
      touches=$(chemins_changes "$p1" "$c") || return 2
      hors_regeneres "$touches" && rc=0 || rc=$?
      case $rc in 0) return 1 ;; 1) continue ;; *) return 2 ;; esac
    fi
    for i in "${!SOMMETS[@]}"; do [ "${SOMMETS[$i]}" != "$p2" ] || rang=$i; done
    if [ -n "$rang" ]; then
      [[ "$vues" != *" $rang "* ]] || return 1
      vues="$vues$rang "
      sans_commit_du_lot "$p2" "$p1" || return $?
    else
      git merge-base --is-ancestor "$p2" origin/develop 2>/dev/null && rc=0 || rc=$?
      [ "$rc" -le 1 ] || return 2
      [ "$rc" = 0 ] || return 1
    fi
    meme_fusion "$p1" "$p2" "$c" || return $?
  done <<<"$ligne"
}

# Ce qui a changé sur la PR prise de rang <i> depuis son choix, ou rien. Retour 5 : GitHub illisible.
raison_changee() {
  local pr
  pr=$(pr_json "${PRISES[$1]}") || return 5
  jq -r --arg s "${SOMMETS[$1]}" '[.labels[].name] as $l
    | if .state != "open" then "non ouverte" elif .draft != false then "en brouillon"
      elif ($l | index("à-fusionner")) == null then "sans le label à-fusionner"
      elif ($l | index("fusion-bloquée")) != null then "label fusion-bloquée"
      elif .head.sha != $s then "sommet changé"
      elif .base.ref != "develop" then "base hors develop"
      elif (.head.repo.full_name // "") != (.base.repo.full_name // "") then "PR de fourche"
      elif (.head.ref | test("^(sujet|livraison)/")) then "livraison de sujet" else "" end' <<<"$pr"
}
# La PR prise de rang <i> est-elle éligible à son sommet (passer.sh --eligibilite) ? Seules ses sorties 0, 4 et 7 jugent la
# PR ; toute autre (GitHub ou origin illisible, garde en échec, signal) est une panne. Retours : 0 oui ; 1 non ; 2 panne.
# La sortie et sa dernière ligne dans INELIGIBLE. Un régime illisible (sortie 0) peut venir d'une panne d'un instant : un
# second essai, puis la PR est jugée, car une clé mal formée sur develop bloquerait la file sans fin.
INELIGIBLE=''
eligible() {
  local elig rc essai n=${PRISES[$1]}
  for essai in 1 2; do
    elig=$(bash "$LOT_OUTILS/passer.sh" --eligibilite "$n" </dev/null 2>&1) && rc=0 || rc=$?
    elig=$({ grep . <<<"$elig" || true; } | tail -n 1 | tr -d '\r')
    INELIGIBLE="sortie $rc : ${elig#\[#$n\] }"
    [ "$rc" = 0 ] && [[ "$elig" == *"régime illisible"* ]] || break
  done
  case $rc in
    0) [[ "$elig" == *"régime 8, éligible au sommet ${SOMMETS[$1]}" ]] || return 1 ;;
    4 | 7) return 1 ;;
    *) return 2 ;;
  esac
}
# Les verrous des PR <n>… vus de ce capitaine, sans rien poser. Un autre en tient un : ceux d'ici (d'un passage
# précédent) sont lâchés, TENU_PAR le nomme, retour 1. Illisible : retour 5. Libres : 0.
TENU_PAR=''
verrous_libres() {
  local n lu rc tenu miens=()
  TENU_PAR=''
  for n in "$@"; do
    lu=$(verrous_de "$n") && rc=0 || rc=$?
    [ "$rc" != 5 ] || return 5
    [ "$rc" = 0 ] || lu='{"tenu":"illisible ?","anciens":[]}' # une date illisible : dans le doute, tenu
    tenu=$(jq -r '.tenu // ""' <<<"$lu")
    [ -z "$tenu" ] || TENU_PAR=${TENU_PAR:-"#$n, capitaine ${tenu%% *}"}
    miens+=("$n $(jq -r '.anciens | map(tostring) | join(" ")' <<<"$lu")")
  done
  [ -n "$TENU_PAR" ] || return 0
  finir_anciens "${miens[@]}"
  return 1
}
finir_anciens() { # « <n> <id du commentaire>… » par argument
  local m
  for m in "$@"; do
    [ -n "${m#* }" ] || continue
    PASSAGE_PR=${m%% *} PASSAGE_COMMENTAIRE='' PASSAGE_ANCIENS=${m#* } PASSAGE_POSE_LANCEE=''
    finir_passage
    PASSAGE_PR=''
  done
}
lacher_les_miens() { # <n>… : les verrous vivants de ce capitaine, lus sur GitHub
  local n lu
  for n in "$@"; do
    lu=$(verrous_de "$n") || continue
    finir_anciens "$n $(jq -r '.anciens | map(tostring) | join(" ")' <<<"$lu")"
  done
}

# ── Abandon : le seul geste du capitaine qui ferme un lot en attente ────────────────────────────────────────────
if [ "$mode" = abandonner ]; then
  command -v flock >/dev/null || sortir 64 "flock (util-linux) requis : une boucle en cours ne se verrait pas"
  exec 9>>"$COMMUN/boucle.verrou"
  flock -n 9 || sortir 64 "la boucle tourne : « boucle.sh --arreter » d'abord, puis abandonner le lot"
  pr=$(pr_json "$2") || sortir 5 "GitHub illisible à la lecture de #$2 : lot laissé ouvert"
  lot=$(filtre_lots <<<"$pr" | jq -c '.[0] // empty') && [ -n "$lot" ] || sortir 64 "#$2 n'est pas un lot ouvert du capitaine"
  citees=$(jq -r '.citees | map(tostring) | join(" ")' <<<"$lot")
  # shellcheck disable=SC2086
  verrous_libres $citees && rc=0 || rc=$?
  case $rc in
    0) ;;
    1) sortir 64 "le lot #$2 est tenu par un autre capitaine ($TENU_PAR) : c'est à lui de l'abandonner" ;;
    *) sortir 5 "GitHub illisible à la lecture des verrous du lot #$2 : lot laissé ouvert" ;;
  esac
  LOT_PR=$2 BRANCHE_LOT=$(jq -r .branche <<<"$lot") LOT_MOTIF="abandonné par le capitaine, $3"
  fermer_lot || sortir 5 "GitHub refuse la fermeture du lot #$2 : lot laissé ouvert"
  lacher_les_miens $citees
  sortir 0 "LOT #$2 ABANDONNÉ : $3"
fi

# ── Reprise d'un lot laissé ouvert ──────────────────────────────────────────────────────────────────────────────
# <tête> est-elle la mise à jour du sommet écrit avec un commit de develop, celle que `mettre_a_jour` pousse (une fusion,
# puis au plus un commit d'index) ? La fusion et les index se rejouent, et les arbres se comparent. Retours : 0 oui ;
# 1 non ; 2 une panne de cette machine (git, dépendances, régénération des index), rien n'est jugé.
mise_a_jour_du_sommet() { # <sommet écrit> <tête>
  local ecrit=$1 tete=$2 p1 p2 p3 lu voulu arbre conflits rc
  lu=$(git rev-list --parents -n 1 "$tete" 2>/dev/null) || return 2
  read -r _ p1 p2 p3 <<<"$lu"
  if [ -n "$p1" ] && [ -z "$p2" ]; then
    lu=$(git rev-list --parents -n 1 "$p1" 2>/dev/null) || return 2
    read -r _ p1 p2 p3 <<<"$lu"
  fi
  [ "$p1" = "$ecrit" ] && [ -n "$p2" ] && [ -z "$p3" ] || return 1
  git merge-base --is-ancestor "$p2" origin/develop 2>/dev/null && rc=0 || rc=$?
  [ "$rc" -le 1 ] || return 2
  [ "$rc" = 0 ] || return 1
  voulu=$(git rev-parse "$tete^{tree}" 2>/dev/null) || return 2
  git switch -q --detach "$ecrit" || return 2
  if ! git merge -q --no-commit --no-ff "$p2" >/dev/null 2>&1; then
    # Une fusion refusée sans conflit est une panne d'ici.
    conflits=$(git diff --name-only --diff-filter=U) && [ -n "$conflits" ] || { git reset -q --hard; return 2; }
    # Un conflit hors des index régénérés : le capitaine n'aurait rien poussé.
    hors_regeneres "$conflits" && rc=0 || rc=$?
    [ "$rc" = 1 ] || { git reset -q --hard; [ "$rc" = 0 ] && return 1 || return 2; }
    git checkout --theirs -- $conflits 2>/dev/null && git add -- $conflits || { git reset -q --hard; return 2; }
  fi
  rc=1
  if ! pnpm install --frozen-lockfile --prefer-offline >/dev/null 2>&1 || ! regenerer_index || ! arbre=$(git write-tree); then rc=2
  elif [ "$arbre" = "$voulu" ]; then rc=0; fi
  rendre_les_index
  return "$rc"
}
# shellcheck disable=SC2086  # `citees` : des numéros séparés par des espaces
# Reprend le lot <objet de filtre_lots>. Retour 0 : repris, l'étape 5 continue ; 1 : ce lot n'est pas à reprendre ici.
reprendre_lot() {
  local lot=$1 numero capitaine rc n i sha titre raison pr relu tete branche seconds ligne
  numero=$(jq -r .n <<<"$lot") capitaine=$(jq -r .capitaine <<<"$lot")
  citees=$(jq -r '.citees | map(tostring) | join(" ")' <<<"$lot")
  # La marque d'un autre capitaine, ou une liste mal formée (aucun verrou ne s'y prend) : les verrous se lisent d'abord.
  if [ "$capitaine" != "$CAPITAINE_ID" ] || [ "$(jq -r .forme <<<"$lot")" != true ]; then
    verrous_libres $citees && rc=0 || rc=$?
    case $rc in
      0) ;;
      1) log "LOT #$numero tenu par un autre capitaine ($TENU_PAR) : ni repris ni fermé"; return 1 ;;
      *) sortir 5 "GitHub illisible à la lecture des verrous du lot #$numero : reprise" ;;
    esac
  fi
  arbre_propre
  rapatrier_develop || sortir 5 "origin illisible au rapatriement de develop : reprise du lot #$numero au tour suivant"
  lire_regeneres || sortir 5 "liste des index générés d'origin/develop illisible : reprise du lot #$numero au tour suivant"
  LOT_PR=$numero BRANCHE_LOT=$(jq -r .branche <<<"$lot")
  proteger_la_sortie
  if [ "$(jq -r .forme <<<"$lot")" != true ]; then
    lacher_les_miens $citees
    sortir_ferme 5 "la liste des PR du lot #$numero est mal formée (corps de la PR du lot modifié) : lot dissous, reformé au tour suivant"
  fi
  for n in $citees; do
    reprendre_verrou "$n" && rc=0 || rc=$?
    if [ "$rc" = 1 ]; then prendre_passage "$n" && rc=0 || rc=$?; fi
    case $rc in
      0) garder_verrou ;;
      1)
        log "LOT #$numero : #$n $PASSAGE_MOTIF ; ni repris ni fermé"
        PASSAGE_PR='' PASSAGE_COMMENTAIRE='' PASSAGE_ANCIENS=''
        rendre_les_verrous
        return 1 ;;
      *) sortir 5 "verrou du passage non posé sur #$n (cause ci-dessus) : lot #$numero laissé ouvert, reprise" ;;
    esac
  done
  # Les verrous pris, la PR du lot est relue : un autre capitaine a pu la mener à sa fin, ou la mettre à jour, entre-temps.
  pr=$(pr_json "$numero") || sortir 5 "GitHub illisible à la relecture du lot #$numero : reprise"
  relu=$(filtre_lots <<<"$pr" | jq -c '.[0] // empty') || relu=''
  if [ "$(jq -c .prises <<<"$relu")" != "$(jq -c .prises <<<"$lot")" ] || [ "$(jq -r .forme <<<"$relu")" != true ]; then
    log "LOT #$numero a changé pendant la prise de ses verrous : relu au tour suivant"
    rendre_les_verrous
    return 1
  fi
  lot=$relu
  while IFS=$'\t' read -r n sha titre; do PRISES+=("$n") SOMMETS+=("$sha") TITRES+=("$titre"); done \
    < <(jq -r '.prises[] | "\(.n)\t\(.sha)\t\(.titre | gsub("\t"; " "))"' <<<"$lot")
  sommet=$(jq -r .sommet <<<"$lot")
  log "LOT #$numero repris : $BRANCHE_LOT, PR ${PRISES[*]}"
  # La tête distante : le sommet écrit, ou sa mise à jour poussée juste avant l'arrêt.
  tete=$(git ls-remote origin "refs/heads/$BRANCHE_LOT" 2>/dev/null) || sortir 5 "origin illisible à la lecture de $BRANCHE_LOT : reprise"
  tete=${tete%%[[:space:]]*}
  [ -n "$tete" ] || sortir_ferme 5 "la branche $BRANCHE_LOT n'existe plus : lot dissous, reformé au tour suivant"
  git_masque fetch -q origin "+refs/heads/$BRANCHE_LOT:refs/remotes/origin/$BRANCHE_LOT" || sortir 5 "origin illisible au rapatriement de $BRANCHE_LOT : reprise"
  # Tronquée, l'histoire donnerait des bases communes fausses, et des fusions recalculées de travers.
  [ "$(git rev-parse --is-shallow-repository)" = false ] || git_masque fetch -q --unshallow origin ||
    sortir 5 "origin illisible au rapatriement de l'histoire : lot #$numero laissé ouvert, reprise"
  if [ "$tete" != "$sommet" ]; then
    # Un sommet écrit que l'histoire de la branche n'a pas n'est pas un sommet poussé par le capitaine ; git en panne ne juge rien.
    git merge-base --is-ancestor "$sommet" "$tete" 2>/dev/null && rc=0 || rc=$?
    [ "$rc" -le 1 ] || { git cat-file -e "$sommet" 2>/dev/null && rc=2 || rc=$?; }
    [ "$rc" -le 1 ] || sortir 5 "histoire du lot #$numero illisible sur cette machine (git en échec) : lot laissé ouvert, reprise"
    [ "$rc" = 0 ] ||
      sortir_ferme 5 "la tête de $BRANCHE_LOT (${tete:0:7}) n'est pas celle que le capitaine a poussée (${sommet:0:7}) : lot dissous, reformé au tour suivant"
  fi
  # Chaque PR prise : son sommet est dans le lot par une fusion, et rien n'a changé sur elle. La première, partie du sommet
  # de develop, est entrée sans commit de fusion (avance rapide) : son sommet est alors sur la ligne des premiers parents.
  ligne=$(git rev-list --first-parent "$sommet" ^origin/develop) &&
    seconds=" $(git log --first-parent --format=%P "$sommet" ^origin/develop | awk 'NF == 2 { printf "%s ", $2 }')" ||
    sortir 5 "commits du lot #$numero illisibles sur cette machine (git en échec) : lot laissé ouvert, reprise"
  for i in "${!PRISES[@]}"; do
    [[ "$seconds" == *" ${SOMMETS[$i]} "* ]] ||
      { [ "$i" = 0 ] && grep -qx "${SOMMETS[0]}" <<<"$ligne"; } ||
      sortir_ferme 5 "le sommet de #${PRISES[$i]} (${SOMMETS[$i]:0:7}) n'est pas fusionné dans le lot : lot dissous, reformé au tour suivant"
    raison=$(raison_changee "$i") || sortir 5 "GitHub illisible à la relecture de #${PRISES[$i]} : reprise"
    [ -z "$raison" ] || sortir_ferme 5 "#${PRISES[$i]} a changé pendant l'arrêt du capitaine ($raison) : lot dissous, reformé au tour suivant"
    # Sa branche, par refspec explicite comme au choix : un clone neuf `--single-branch` ne l'a pas, et le second
    # contrôle la lit.
    branche=$(pr_json "${PRISES[$i]}" | jq -er .head.ref) && git_masque fetch -q origin "+refs/heads/$branche:refs/remotes/origin/$branche" ||
      sortir 5 "GitHub ou origin illisible au rapatriement de #${PRISES[$i]} : lot #$numero laissé ouvert, reprise"
  done
  # Et rien d'autre que ces PR, avant que quoi que ce soit du lot ne s'exécute ici (dépendances, index).
  lot_reconnu "$sommet" && rc=0 || rc=$?
  case $rc in
    0) ;;
    1) sortir_ferme 5 "le lot porte un commit que le capitaine n'a pas écrit (${INCONNU:0:7}) : lot dissous, reformé au tour suivant" ;;
    *) sortir 5 "commits du lot #$numero non recalculés sur cette machine (git en échec) : lot laissé ouvert, reprise" ;;
  esac
  # Et ces PR, le capitaine les aurait prises : une liste récrite peut en nommer une que rien n'a relue, et ses dépendances
  # ou ses hooks s'exécuteraient ici. L'étape 5 rejoue ce contrôle après la CI.
  for i in "${!PRISES[@]}"; do
    eligible "$i" && rc=0 || rc=$?
    [ "$rc" != 2 ] || sortir 5 "GitHub ou origin illisible à l'éligibilité de #${PRISES[$i]}, ou contrôle en panne ($INELIGIBLE) : lot #$numero laissé ouvert, reprise"
    [ "$rc" = 0 ] || sortir_ferme 5 "#${PRISES[$i]} n'est pas éligible à la reprise du lot ($INELIGIBLE) : lot dissous, la PR repasse seule ou dans un autre lot"
  done
  if [ "$tete" != "$sommet" ]; then
    mise_a_jour_du_sommet "$sommet" "$tete" && rc=0 || rc=$?
    case $rc in
      0) log "mise à jour du lot retrouvée et recalculée à l'identique ($(git rev-parse --short "$tete"))" ;;
      2) sortir 5 "mise à jour du lot #$numero non recalculée sur cette machine (git, pnpm install ou régénération des index en échec) : lot laissé ouvert, reprise" ;;
      *) sortir_ferme 5 "la tête de $BRANCHE_LOT (${tete:0:7}) n'est pas celle que le capitaine a poussée (${sommet:0:7}) : lot dissous, reformé au tour suivant" ;;
    esac
    sommet=$tete
  fi
  ecrire_corps "$sommet" || sortir 5 "GitHub refuse la réécriture du corps du lot #$numero : lot laissé ouvert, reprise"
  LOCALE="capitaine/lot-${PRISES[0]}"
  git switch -q -C "$LOCALE" "$sommet" || sortir 5 "branche $LOCALE non replacée sur le lot #$numero : lot laissé ouvert, reprise"
  pnpm install --frozen-lockfile --prefer-offline >/dev/null 2>&1 || sortir 5 "pnpm install en échec à la reprise du lot #$numero : lot laissé ouvert, reprise"
  index_du_lot_a_jour && rc=0 || rc=$?
  case $rc in
    0) ;;
    1) sortir_ferme 5 "un index généré du lot n'est pas celui que sa commande produit ($INDEX_FAUX) : lot dissous, reformé au tour suivant" ;;
    *) sortir 5 "régénération des index en échec à la reprise du lot #$numero : lot laissé ouvert, reprise" ;;
  esac
  # Toutes ses PR suspectes : un lot de dichotomie. Sans le fichier (machine neuve), un lot ordinaire.
  if [ -f "$SUSPECTS" ]; then
    suspectes_actives=1
    for n in "${PRISES[@]}"; do [[ " $(sed -n '2p' "$SUSPECTS") " == *" $n "* ]] || suspectes_actives=0; done
  fi
}
rendre_les_verrous() { # un autre capitaine mène ce lot : tout ce que celui-ci tient est rendu, la PR reste ouverte
  local i
  for i in "${!VERROUS_PR[@]}"; do [ -z "${VERROUS_PR[$i]}" ] || lacher_verrou "${VERROUS_PR[$i]}"; done
  lacher_les_miens $citees
  VERROUS_PR=() VERROUS_ID=() VERROUS_ANCIENS=()
  LOT_PR='' BRANCHE_LOT=''
}
if [ "$mode" = reprendre ]; then
  lots=$(lots_ouverts) || sortir 5 "GitHub illisible à la lecture des lots ouverts : reprise"
  repris=''
  for k in $(jq 'keys[]' <<<"$lots"); do
    if reprendre_lot "$(jq -c ".[$k]" <<<"$lots")"; then repris=1; break; fi
  done
  [ -n "$repris" ] || exit 7
fi

# ── Construction d'un lot neuf (jusqu'au `fi` de l'étape 4) ─────────────────────────────────────────────────────
if [ "$mode" = construire ]; then
arbre_propre
rapatrier_develop || sortir 5 "origin illisible au rapatriement de develop : reprise au tour suivant"
TAILLE=$(taille_reglee)
[ "$TAILLE" -ge 2 ] || sortir 7 "lots désactivés (clé « lots » absente de .claude/chaine.json d'origin/develop) : classique #$1"

# ── Dichotomie : les suspectes d'un lot rouge passent d'abord, en lots de moitié ───────────────────────────────────
reserve=("$@")
max=$TAILLE
if [ -f "$SUSPECTS" ]; then
  s=$(sed -n '1s/^taille \([0-9]\{1,\}\)$/\1/p' "$SUSPECTS")
  connues=" $(sed -n '2p' "$SUSPECTS") "
  pool=()
  for n in "$@"; do case "$connues" in *" $n "*) pool+=("$n") ;; esac; done
  if [ "${#pool[@]}" = 0 ] || [ -z "$s" ]; then
    rm -f "$SUSPECTS" # plus aucune suspecte en route (fusionnées, renvoyées, sautées) : la dichotomie est finie
  elif [ "$s" -lt 2 ] || [ "${#pool[@]}" -lt 2 ]; then
    reste=$(tr ' ' '\n' <<<"$connues" | grep -vx "${pool[0]}" | grep . | tr '\n' ' ' || true)
    if [ -n "$reste" ]; then printf 'taille %s\n%s\n' "$s" "${reste% }" >"$SUSPECTS"; else rm -f "$SUSPECTS"; fi
    sortir 7 "dichotomie : #${pool[0]}, suspecte d'un lot rouge, passe seule : classique #${pool[0]}"
  else
    reserve=("${pool[@]}")
    max=$s
    suspectes_actives=1
    log "dichotomie : suspectes ${pool[*]}, lot de $s au plus"
  fi
fi

proteger_la_sortie

# Motifs qui excluent une PR d'un lot : les chemins sensibles du contrat de develop, `.claude/`, le dossier des migrations,
# les fichiers d'outillage. Syntaxe de `cheminsSensibles` (`regex_du_motif` de delta_documentaire).
contrat=$(git show origin/develop:.claude/chaine.json 2>/dev/null || echo '{}')
EXCLUS=$(jq -c --argjson jamais "$FICHIERS_JAMAIS_DOCUMENTAIRES" '[(.cheminsSensibles // [])[]? | select(type == "string" and . != "")]
  + [".claude/**", "scripts/docs/index-generes.json"] + $jamais
  + (if (.migrations | type) == "string" and .migrations != "" then [(.migrations | sub("/*$"; "/"))] else [] end)' <<<"$contrat" 2>/dev/null) ||
  sortir 7 "contrat de origin/develop illisible : aucun lot, classique #${reserve[0]}"
exclu() { # chemins sur l'entrée ; écrit le premier exclu
  jq -Rr --argjson motifs "$EXCLUS" '
    def regex_du_motif: (if endswith("/") then . + "**" else . end)
      | [scan("\\*\\*/|\\*\\*|\\*|[.+?^${}()|\\[\\]\\\\]|[^*.+?^${}()|\\[\\]\\\\]+")]
      | map(if . == "**/" then "(?:.*/)?" elif . == "**" then ".*" elif . == "*" then "[^/]*"
            elif test("^[.+?^${}()|\\[\\]\\\\]$") then "\\" + . else . end)
      | "^" + join("") + "$";
    select(. != "") | . as $f | select(any($motifs[]; . as $m | $f | test($m | regex_du_motif; "ip")))' | head -n 1
}
GENERES=$(index_generes_regex)
lire_regeneres || sortir 5 "liste des index générés d'origin/develop illisible : reprise au tour suivant"

ouvertes=$(lire_github "$DEPOT/pulls?state=open&per_page=100" --paginate) || sortir 5 "GitHub illisible à la lecture des PR ouvertes : reprise"
bases_ouvertes=" $(jq -rs '[.[][] | .base.ref] | unique | join(" ")' <<<"$ouvertes") "

# ── 1 et 2. Choix et construction ───────────────────────────────────────────────────────────────────────────────
LOCALE="capitaine/lot-${reserve[0]}"
git switch -q -C "$LOCALE" origin/develop
fichiers_lot=''
premiere=1
refuser() { # <n> <motif> : la première refusée arrête tout (classique), une suivante attend
  if [ "$premiere" = 1 ]; then sortir 7 "#$1 n'entre pas dans un lot ($2) : classique #$1"; fi
  log "#$1 hors du lot : $2"
}
for n in "${reserve[@]}"; do
  [ "${#PRISES[@]}" -lt "$max" ] || break
  pr=$(pr_json "$n") || sortir 5 "GitHub illisible à la lecture de #$n : reprise"
  champ() { jq -r "$1" <<<"$pr"; }
  labels=",$(champ '[.labels[].name] | join(",")'),"
  tete=$(champ .head.ref) sha=$(champ .head.sha)
  motif=''
  if [ "$(champ .state)" != open ] || [ "$(champ .draft)" != false ]; then motif="non ouverte ou en brouillon"
  elif [[ "$labels" != *,à-fusionner,* || "$labels" == *,fusion-bloquée,* ]]; then motif="étiquettes"
  elif [ "$(champ .base.ref)" != develop ]; then motif="base hors develop"
  elif [ "$(champ '.head.repo.full_name // ""')" != "$(champ '.base.repo.full_name // ""')" ]; then motif="PR de fourche"
  elif [[ "$tete" == sujet/* || "$tete" == livraison/* ]]; then motif="livraison de sujet"
  elif tete_gardee "$tete" "$(champ '.base.repo.default_branch // ""')"; then motif="tête gardée"
  elif [[ "$bases_ouvertes" == *" $tete "* ]]; then motif="base d'une autre PR ouverte (pile)"
  fi
  # Les fichiers d'abord (une lecture locale), puis le verrou et l'éligibilité (régime 8 exigé : un lot ne porte que des
  # PR jugées par leur verdict).
  if [ -z "$motif" ]; then
    git_masque fetch -q origin "+refs/heads/$tete:refs/remotes/origin/$tete" || sortir_ferme 5 "origin illisible au rapatriement de $tete"
    [ "$(git rev-parse "origin/$tete")" = "$sha" ] || motif="a reçu un push pendant le choix"
  fi
  if [ -z "$motif" ]; then
    touches=$(git -c core.quotePath=false diff --no-renames --name-only "$(git merge-base "$sha" origin/develop)" "$sha")
    sensible=$(exclu <<<"$touches")
    if [ -n "$sensible" ]; then motif="touche $sensible (chemin sensible, migration ou outillage)"
    else
      propres=$(grep -Ev "$GENERES" <<<"$touches" || true)
      commun=$(comm -12 <(sort -u <<<"$propres" | grep .) <(sort -u <<<"$fichiers_lot" | grep .) | head -n 1 || true)
      [ -z "$commun" ] || motif="touche $commun, qu'une PR du lot touche déjà : lot suivant"
    fi
  fi
  [ -z "$motif" ] || { refuser "$n" "$motif"; premiere=0; continue; }
  prendre_passage "$n" && rc=0 || rc=$?
  case $rc in
    0) garder_verrou ;;
    1) PASSAGE_PR='' PASSAGE_COMMENTAIRE='' PASSAGE_ANCIENS=''; refuser "$n" "$PASSAGE_MOTIF"; premiere=0; continue ;;
    3) sortir_ferme 5 "commentaires de #$n illisibles au verrou du passage : reprise" ;;
    *) sortir_ferme 3 "verrou du passage non posé sur #$n (cause ci-dessus) : aucun passage sans verrou" ;;
  esac
  elig=$(bash "$LOT_OUTILS/passer.sh" --eligibilite "$n" </dev/null 2>&1) && rc=0 || rc=$?
  fin=$({ grep . <<<"$elig" || true; } | tail -n 1 | tr -d '\r')
  case $rc in
    0) [[ "$fin" == "[#$n] éligibilité avant la CI : régime 8, éligible au sommet $sha" ]] || motif="pas en régime 8, ou sommet changé (${fin#\[#$n\] })" ;;
    5) sortir_ferme 5 "GitHub illisible à l'éligibilité de #$n : reprise" ;;
    6) sortir_ferme 6 "worktree du capitaine pas propre à l'éligibilité de #$n" ;;
    *) motif="éligibilité, sortie $rc : ${fin#\[#$n\] }" ;;
  esac
  # Une PR partie d'une autre PR du lot en annulerait une part sans que son diff contre develop le montre. Après
  # l'éligibilité, qui complète un clone superficiel.
  avant=$(git rev-parse HEAD)
  if [ -z "$motif" ]; then
    sans_commit_du_lot "$sha" "$avant" && rc=0 || rc=$?
    case $rc in
      0) ;;
      1) motif="partage avec une PR du lot des commits absents de develop : lot suivant" ;;
      *) sortir_ferme 5 "commits communs de #$n et du lot illisibles sur cette machine (git en échec) : reprise" ;;
    esac
  fi
  if [ -z "$motif" ]; then
    if ! sortie_merge=$(fusionner_avec "origin/$tete" 3>&2 2>&1); then
      conflits=$(git diff --name-only --diff-filter=U)
      autres=$(grep -Ev "$REGENERES" <<<"$conflits" | grep . || true)
      if [ -z "$conflits" ] || [ -n "$autres" ]; then
        annuler_fusion
        if [ -z "$conflits" ]; then motif="fusion dans le lot refusée par un hook git : $(tail -n 1 <<<"$sortie_merge" | masquer_url)"
        else motif="conflit avec une PR du lot ($(tr '\n' ' ' <<<"$autres")) : lot suivant"; fi
      else
        git checkout --theirs -- $conflits && git add -- $conflits
        jouer_ou_dire "git commit -q --no-edit" || { annuler_fusion; motif="commit de fusion refusé par un hook git"; }
      fi
    fi
  fi
  # Un hook git a pu changer le contenu du commit de fusion : la reprise du lot, qui le recalcule, fermerait le lot.
  if [ -z "$motif" ] && [ "$(git rev-parse HEAD)" != "$sha" ]; then
    meme_fusion "$avant" "$sha" HEAD && rc=0 || rc=$?
    case $rc in
      0) ;;
      1) motif="un hook git a changé son contenu à la fusion"; git reset -q --hard "$avant" ;;
      *) sortir_ferme 5 "fusion de #$n non recalculée (git en échec) : reprise" ;;
    esac
  fi
  if [ -n "$motif" ]; then
    lacher_verrou "$n"
    refuser "$n" "$motif"
    premiere=0
    continue
  fi
  premiere=0
  PRISES+=("$n") SOMMETS+=("$sha") TITRES+=("$(champ .title)")
  fichiers_lot=$(printf '%s\n%s\n' "$fichiers_lot" "$propres")
  log "#$n prise ($(git rev-parse --short "$sha"))"
done
[ "${#PRISES[@]}" -ge 2 ] || sortir 7 "moins de deux PR groupables (${PRISES[*]:-aucune}) : classique #${reserve[0]}"

# Index générés, une fois sur le sommet du lot (les dépendances sont celles de develop : aucun manifeste n'a changé).
pnpm install --frozen-lockfile --prefer-offline >/dev/null 2>&1 || sortir_ferme 3 "pnpm install en échec sur le lot"
regenerer_index || sortir_ferme 3 "régénération des index en échec sur le lot (scripts/docs/index-generes.json)"
if ! git diff --cached --quiet; then
  jouer_ou_dire "git commit -q -m 'docs: régénère les index du lot'" || sortir_ferme 3 "commit des index refusé par un hook git"
fi
lot_reconnu HEAD && rc=0 || rc=$?
case $rc in
  0) ;;
  1) sortir_ferme 3 "un hook git, ou la commande d'un index qui écrit aussi un index déclaré sans « commande », a changé le contenu d'un commit du lot (${INCONNU:0:7}) : rien n'est poussé, lots suspendus, les PR passent seules" ;;
  *) sortir_ferme 5 "commits du lot non recalculés sur cette machine (git en échec) : reprise" ;;
esac

# ── 4. Push et PR du lot ────────────────────────────────────────────────────────────────────────────────────────
BRANCHE_LOT="lot/$(date -u +%Y%m%d-%H%M)-${PRISES[0]}"
# Un lot rouge de la même minute a pu laisser sa branche (GitHub ne la supprime qu'à la fusion) : un suffixe la distingue.
k=1
while git ls-remote --exit-code -q origin "refs/heads/$BRANCHE_LOT" >/dev/null 2>&1; do
  k=$((k + 1)); BRANCHE_LOT="lot/$(date -u +%Y%m%d-%H%M)-${PRISES[0]}-$k"
done
sommet=$(git rev-parse HEAD)
pousser "HEAD:refs/heads/$BRANCHE_LOT" "$BRANCHE_LOT" "" && rc=0 || rc=$?
case $rc in
  0) ;;
  5) sortir_ferme 5 "push du lot : la branche $BRANCHE_LOT existe déjà ou origin ne répond pas : reprise" ;;
  3) sortir_ferme 3 "push du lot refusé par le hook pre-push (sortie ci-dessus) : lots suspendus, les PR passent seules" ;;
  *) sortir_ferme 3 "push du lot refusé par le distant (sortie ci-dessus) : lots suspendus" ;;
esac
PR_LANCEE=1
if ! LOT_PR=$(gh api -X POST "$DEPOT/pulls" -f title="$(titre_du_lot)" -f head="$BRANCHE_LOT" -f base=develop -f body="$(corps_lot "$sommet")" --jq .number 2>&1 </dev/null) ||
  ! [[ "$LOT_PR" =~ ^[0-9]+$ ]]; then
  # Refusée, ou créée sans que la réponse arrive : la branche tranche.
  printf '%s\n' "$LOT_PR" | masquer_url >&2
  LOT_PR=''
  retrouver_pr_du_lot && rc=0 || rc=$?
  case $rc in
    0) ;;
    5) sortir 5 "PR du lot $BRANCHE_LOT créée ou non, GitHub illisible : reprise" ;;
    *) PR_LANCEE=0; sortir_ferme 3 "PR du lot refusée par GitHub (cause ci-dessus) : lots suspendus" ;;
  esac
fi
log "LOT #$LOT_PR ouvert : $BRANCHE_LOT, PR ${PRISES[*]}, sommet $(git rev-parse --short "$sommet")"
for n in "${PRISES[@]}"; do
  commenter "$n" "$(printf 'Prise dans le lot #%s (`%s`) : une seule CI pour %s PR.%s' "$LOT_PR" "$BRANCHE_LOT" "${#PRISES[@]}" "$PIED_DE_PAGE")" </dev/null || :
done
fi

# Mémoire de la dichotomie : `taille <s>` puis les suspectes.
noter_suspectes() { # <taille> <numéros>…
  local t=$1; shift
  if [ "$t" -ge 1 ] && [ "$#" -ge 1 ]; then printf 'taille %s\n%s\n' "$t" "$*" >"$SUSPECTS"; else rm -f "$SUSPECTS"; fi
}

# ── 5. CI, second contrôle, ascendance ──────────────────────────────────────────────────────────────────────────
rafraichir_verrous() { # le verrou de chaque PR prise
  local i
  for i in "${!VERROUS_PR[@]}"; do
    [ -n "${VERROUS_PR[$i]}" ] || continue
    PASSAGE_PR=${VERROUS_PR[$i]} PASSAGE_COMMENTAIRE=${VERROUS_ID[$i]}; rafraichir_passage
  done
  PASSAGE_PR='' PASSAGE_COMMENTAIRE=''
}
# La ligne horaire de l'attente : `attendre_ci` est capturée, la ligne sort par le descripteur 5, la sortie de lot.sh.
dire_attente() { log "LOT #$LOT_PR : CI en cours depuis $1 min, contrôles en attente : $2" >&5; }
tour=0
while :; do
  tour=$((tour + 1))
  rafraichir_verrous
  { rouges=$(ATTENDRE_CI_SANS_BORNE=1 ATTENDRE_CI_RENDRE_A=$RENDRE_A ATTENDRE_CI_JOURNAL=dire_attente ATTENDRE_CI_RAFRAICHIR=rafraichir_verrous \
    attendre_ci "$LOT_PR" "$sommet") && rc=0 || rc=$?; } 5>&1
  case $rc in
    0) ;;
    1)
      if [ "$suspectes_actives" = 1 ] || [ "${#PRISES[@]}" -ge 2 ]; then noter_suspectes $(( ${#PRISES[@]} / 2 )) "${PRISES[@]}"; fi
      sortir_ferme 8 "LOT ROUGE #$LOT_PR (${PRISES[*]}) : checks exigés rouges :"$'\n'"${rouges%$'\n'} ; dichotomie au tour suivant" ;;
    2) sortir_ferme 3 "aucun check sur le sommet du lot #$LOT_PR après 5 min : CI non déclenchée sur lot/ (réglage de la CI à vérifier) ; lots suspendus" ;;
    5) sortir 5 "GitHub illisible pendant l'attente de la CI du lot #$LOT_PR : lot laissé ouvert, reprise" ;;
    6) sortir_ferme 3 "réglage du dépôt (motif ci-dessus) : une règle de checks exigés vide sur develop" ;;
    7) rendre_la_main ;;
    *) sortir 5 "attente de la CI du lot #$LOT_PR interrompue (code $rc) : lot laissé ouvert, reprise" ;;
  esac
  sommet_lu=$(pr_sommet "$LOT_PR") || sortir 5 "GitHub illisible à la relecture du sommet du lot #$LOT_PR : lot laissé ouvert, reprise"
  [ "$sommet_lu" = "$sommet" ] || sortir_ferme 5 "la branche du lot a bougé pendant la CI : reprise"
  # Second contrôle du verdict, sur chaque PR prise : sommet inchangé, étiquettes, tour validé (passer.sh --eligibilite).
  for i in "${!PRISES[@]}"; do
    n=${PRISES[$i]}
    raison=$(raison_changee "$i") || sortir 5 "GitHub illisible à la relecture de #$n : lot #$LOT_PR laissé ouvert, reprise"
    [ -z "$raison" ] || sortir_ferme 5 "#$n a changé pendant la CI du lot ($raison) : lot dissous, reformé au tour suivant"
    eligible "$i" && rc=0 || rc=$?
    [ "$rc" != 2 ] || sortir 5 "GitHub ou origin illisible à l'éligibilité de #$n, ou contrôle en panne ($INELIGIBLE) : lot #$LOT_PR laissé ouvert, reprise"
    [ "$rc" = 0 ] ||
      sortir_ferme 5 "#$n n'est plus éligible juste avant la fusion du lot ($INELIGIBLE) : lot dissous, la PR repasse seule ou dans un autre lot"
  done
  log "verdicts relus juste avant la fusion : ${PRISES[*]}"
  rapatrier_develop || sortir 5 "origin illisible avant la fusion du lot #$LOT_PR : lot laissé ouvert, reprise"
  lire_regeneres || sortir 5 "liste des index générés d'origin/develop illisible : lot #$LOT_PR laissé ouvert, reprise"
  verdict=$(ascendance "$sommet" origin/develop) || sortir 5 "contrôle d'ascendance du lot #$LOT_PR illisible (cause ci-dessus) : lot laissé ouvert, reprise"
  # `ascendance` compte tout index déclaré : celui qui n'a pas de `commande` n'est pas régénéré, son conflit en est un.
  if [ "${verdict%%$'\n'*}" = conflit-index ]; then
    hors_regeneres "$(sed 1d <<<"$verdict")" && rc=0 || rc=$?
    case $rc in
      0) verdict=conflit ;;
      1) ;;
      *) sortir 5 "index en conflit du lot #$LOT_PR illisibles sur cette machine : lot laissé ouvert, reprise" ;;
    esac
  fi
  case ${verdict%%$'\n'*} in
    à-jour) break ;;
    retard | conflit-index)
      [ "$tour" -lt 3 ] || sortir_ferme 5 "develop a bougé trois fois pendant la CI du lot : reprise"
      [ -z "$RENDRE_A" ] || [ "$(date +%s)" -lt "$RENDRE_A" ] || rendre_la_main
      log "develop a bougé pendant la CI du lot : mise à jour du lot ($tour sur 2)"
      if ! fusionner_avec origin/develop >/dev/null 2>&1; then
        conflits=$(git diff --name-only --diff-filter=U)
        hors_regeneres "$conflits" && rc=0 || rc=$?
        [ "$rc" != 2 ] || { annuler_fusion; sortir 5 "conflits du lot #$LOT_PR avec develop illisibles sur cette machine : lot laissé ouvert, reprise"; }
        [ -n "$conflits" ] && [ "$rc" = 1 ] ||
          { annuler_fusion; sortir_ferme 3 "mise à jour du lot avec develop refusée (hook git, ou conflit hors index)"; }
        git checkout --theirs -- $conflits && git add -- $conflits
        regenerer_index || sortir_ferme 3 "régénération des index en échec sur le lot"
        jouer_ou_dire "git commit -q --no-edit" || sortir_ferme 3 "commit de mise à jour du lot refusé par un hook git"
      else
        regenerer_index || sortir_ferme 3 "régénération des index en échec sur le lot"
        git diff --cached --quiet || jouer_ou_dire "git commit -q -m 'docs: régénère les index du lot'" ||
          sortir_ferme 3 "commit des index refusé par un hook git"
      fi
      lot_reconnu HEAD && rc=0 || rc=$?
      case $rc in
        0) ;;
        1) sortir_ferme 3 "un hook git, ou la commande d'un index qui écrit aussi un index déclaré sans « commande », a changé le contenu d'un commit du lot (${INCONNU:0:7}) à la mise à jour avec develop : rien n'est poussé, lots suspendus" ;;
        *) sortir 5 "commits du lot #$LOT_PR non recalculés sur cette machine (git en échec) : lot laissé ouvert, reprise" ;;
      esac
      pousser "HEAD:refs/heads/$BRANCHE_LOT" "$BRANCHE_LOT" "$sommet" && rc=0 || rc=$?
      if [ "$rc" = 5 ]; then # la branche a bougé, le push est arrivé sans sa réponse, ou origin ne répond pas
        distant=$(git ls-remote origin "refs/heads/$BRANCHE_LOT" 2>/dev/null) || sortir 5 "origin illisible au push de la mise à jour du lot #$LOT_PR : lot laissé ouvert, reprise"
        [ "${distant%%[[:space:]]*}" != "$(git rev-parse HEAD)" ] || rc=0
      fi
      [ "$rc" = 0 ] || sortir_ferme "$([ "$rc" = 5 ] && echo 5 || echo 3)" "push de la mise à jour du lot refusé (sortie ci-dessus)"
      sommet=$(git rev-parse HEAD)
      ecrire_corps "$sommet" || sortir 5 "GitHub refuse la réécriture du corps du lot #$LOT_PR : lot laissé ouvert, reprise"
      log "mise à jour du lot poussée ($(git rev-parse --short "$sommet"))" ;;
    conflit) sortir_ferme 5 "le lot est en conflit avec develop (une PR entrée pendant sa CI) : dissous, chaque PR repasse" ;;
    *) sortir_ferme 3 "contrôle d'ascendance du lot illisible (verdict « ${verdict%%$'\n'*} »)" ;;
  esac
done

# ── 6. Un commit de merge, arbre vérifié ────────────────────────────────────────────────────────────────────────
reponse=$(mktemp) refus=$(mktemp)
liste_prises |
  jq -Rs --arg sha "$sommet" --arg titre "$(titre_du_lot) (#$LOT_PR)" '{merge_method: "merge", sha: $sha, commit_title: $titre, commit_message: .}' |
  gh api -X PUT "$DEPOT/pulls/$LOT_PR/merge" --input - --jq .sha >"$reponse" 2>"$refus" || {
  message=$(masquer_url <"$refus")
  printf '%s\n' "$message" >&2
  # GitHub en panne (5xx, ou aucune réponse HTTP) : la fusion a pu se faire. La PR relue le dit.
  if grep -qE 'HTTP 5[0-9]{2}([^0-9]|$)' <<<"$message" || ! grep -qE 'HTTP [0-9]{3}([^0-9]|$)' <<<"$message"; then
    pr=$(pr_json "$LOT_PR") && jq -er 'select(.merged_at != null) | .merge_commit_sha' <<<"$pr" >"$reponse" ||
      sortir 5 "GitHub en panne à la fusion du lot #$LOT_PR : lot laissé ouvert, reprise"
  else
    rapatrier_develop && verdict=$(ascendance "$sommet" origin/develop) ||
      sortir 5 "origin illisible après le refus de la fusion du lot #$LOT_PR : lot laissé ouvert, reprise"
    [ "${verdict%%$'\n'*}" = à-jour ] ||
      sortir 5 "fusion du lot #$LOT_PR refusée, develop a bougé entre le test et la fusion : lot laissé ouvert, mis à jour à la reprise"
    ! grep -qiE 'HTTP 409([^0-9]|$)|branch was modified|not up to date' <<<"$message" ||
      sortir_ferme 5 "fusion du lot refusée (le lot a bougé) : reprise"
    sortir_ferme 3 "fusion du lot refusée par GitHub pour une autre raison qu'une branche qui a bougé (droit, règle du dépôt, méthode merge interdite) : message ci-dessus ; lots suspendus"
  fi
}
LOT_FUSIONNE=1
git_masque fetch -q origin "+refs/heads/develop:refs/remotes/origin/develop" || :
fusion=$(sed -n 1p "$reponse")
git cat-file -e "$fusion^{commit}" 2>/dev/null || fusion=''
if [ -z "$fusion" ] || [ "$(git rev-parse "$fusion^{tree}")" != "$(git rev-parse "$sommet^{tree}")" ]; then
  for n in "${PRISES[@]}"; do retirer_label "$n" à-fusionner; done
  sortir 12 "$(signaler_arbre_different "$LOT_PR" "$sommet" "$fusion")"
fi
log "LOT FUSIONNÉ #$LOT_PR : $(git rev-parse --short "$fusion"), arbre du merge = arbre testé"
# Chaque PR prise : sa tête est dans develop, GitHub la marque fusionnée ; sinon fermée, le lot nommé.
for i in "${!PRISES[@]}"; do
  n=${PRISES[$i]}
  etat=''
  for _ in 1 2 3; do
    etat=$(pr_json "$n" 2>/dev/null | jq -r 'if .merged_at then "fusionnée" else .state end' 2>/dev/null) || etat=''
    [ "$etat" != fusionnée ] || break
    sleep 5
  done
  if [ "$etat" = fusionnée ]; then
    printf '[#%s] FUSIONNÉE par le lot #%s (%s), arbre du merge = arbre testé\n' "$n" "$LOT_PR" "$(git rev-parse --short "$fusion")"
  else
    commenter "$n" "$(printf 'Entrée dans develop par le lot #%s : merge `%s`, arbre vérifié égal à l'"'"'arbre testé ; le sommet `%s` de cette PR en est un parent. PR fermée par le capitaine (GitHub ne l'a pas marquée fusionnée).%s' "$LOT_PR" "$fusion" "${SOMMETS[$i]}" "$PIED_DE_PAGE")" </dev/null || :
    gh api -X PATCH "$DEPOT/pulls/$n" -f state=closed >/dev/null 2>&1 </dev/null || :
    printf '[#%s] FUSIONNÉE par le lot #%s (%s), PR fermée par le capitaine\n' "$n" "$LOT_PR" "$(git rev-parse --short "$fusion")"
  fi
  retirer_label "$n" à-fusionner
done
# Dichotomie : un lot de suspectes vert les innocente ; les autres suspectes passent en lots deux fois plus petits.
if [ "$suspectes_actives" = 1 ] && [ -f "$SUSPECTS" ]; then
  s=$(sed -n '1s/^taille //p' "$SUSPECTS")
  reste=$(sed -n '2p' "$SUSPECTS" | tr ' ' '\n' | grep -vxF -f <(printf '%s\n' "${PRISES[@]}") | grep . | tr '\n' ' ' || true)
  # shellcheck disable=SC2086
  noter_suspectes $(( s / 2 > 1 ? s / 2 : 1 )) $reste
fi
exit 0
