#!/usr/bin/env bash
# =============================================================================
# Pré-contrôle d'une PR par la session qui l'a écrite (skill fusionner, « Pré-contrôle de la session auteur »), en
# lecture seule : à jouer après le dernier push, avant de poser `à-fusionner` (régime 7) ou de demander la relecture
# (`à-relire`, régime 8). Il joue les contrôles du capitaine, par ses fonctions, sans en recopier une règle : vert, le
# label se pose ; sinon il écrit le motif que le capitaine écrirait, mot pour mot, et la correction.
#
#   1. La PR lue (ouverte, en brouillon ou non (P-79) ; en régime 7, sans `fusion-bloquée`, que la session retire elle-même ; en
#      régime 8, le Relecteur le retire en posant `à-fusionner`, le label ne compte pas). Le régime se lit comme le
#      capitaine le lit (`regime_de_la_pr`), sur sa base (develop pour une PR vers develop ou une pile, sinon le sujet).
#   2. La cible : une PR vers develop dont le ticket déclare un sujet (`sujet_declare_du_ticket` sur `sujet.sh carte`, la
#      lecture de `file.sh`), non livré, sans le label `hors-sujet`, serait reciblée par la boucle : elle repart du sujet.
#   3. Les contrôles du passage, avant le verrou : `passer.sh --pre-controle` pour une PR vers develop ou une pile
#      (tête gardée, titre, PR empilée, section de revue selon les chemins et ligne `/security-review` en régime 7,
#      chemins sensibles contre la ligne `Sensibles:` du ticket en régime 8, liens sur un index, ordre des migrations,
#      discussions de revue) ;
#      `sujet.sh fusionner --pre-controle` pour une sous-PR ou une PR de mise à jour d'un sujet (titre et commitlint,
#      forme de la PR de mise à jour : premier parent = sommet du sujet, une seule fusion de develop en premier commit,
#      fichiers écrits = fichiers en conflit ; revue selon le régime, retouches comprises ; gardes ; liens ; discussions
#      de revue).
#      En régime 8, le verdict n'est pas lu : la relecture le rendra.
#
# Les scripts qui jugent sont ceux que le capitaine joue (A-3 de defauts-capitaine-precontrole) : une fois la base du
# régime connue, `github.sh`, `passer.sh` et `sujet.sh` se lisent dans `scripts/chaine/` d'`origin/<base du régime>`
# (`outils_de_la_base`), jamais dans la copie de la branche, qui peut dater d'avant une mise à niveau de la chaîne, ni dans
# celle du plugin installé. Une base sans `scripts/chaine/revue-exigee.mjs` (un banc du plugin) : les scripts d'à côté.
#
# Rien n'est écrit sur GitHub (que des lectures) ; en local, seules les refs `origin/*` sont rapatriées (`git fetch`), et le
# dossier temporaire des scripts de la base est retiré à chaque sortie. Le sommet jugé est celui de la PR sur GitHub :
# un commit non poussé n'est pas vu.
#
# Sorties (la dernière ligne, `pré-contrôle #<n> : …`, dit la suite) :
#   0  éligible : poser `à-fusionner` (régime 7, ou régime 8 à relecture suspendue : `relecture.mode`) ou demander la
#      relecture (régime 8)
#   4  à corriger avant le label : le motif du capitaine, puis `correction :` quand le motif ne la porte pas
#   7  le capitaine la sauterait sans renvoi (PR fermée, empilée sur une parente ouverte, sujet gelé, lecture
#      illisible) : rien à corriger côté PR, le label attendrait ; la dernière ligne dit quoi attendre
#   5  GitHub ou origin illisible : rejouer
#   3  outil en panne (sortie inattendue d'un script de la chaîne, dont une copie de la base qui ne connaît pas
#      `--pre-controle`), ou scripts de la chaîne illisibles sur origin/<base> : la cause et `git fetch origin <base>`,
#      ne pas poser le label à l'aveugle
#   69 jq absent du poste
# Usage : bash scripts/chaine/pre-controle.sh <numéro de PR>
# =============================================================================
set -euo pipefail
N=${1:?usage : pre-controle.sh <numéro de PR>}
# Rien n'est lu sur l'entrée standard : dans une session cloud, elle est ouverte et n'envoie rien. Remplacée avant de
# charger `github.sh`, pour finir aussi avec l'ancien `github.sh` d'une base qui n'a pas été reposée.
exec </dev/null
outils=$(cd "$(dirname "$0")" && pwd)
. "$outils/github.sh"
# sujet.sh : à côté (scripts/chaine/), sinon dans le skill sujet du plugin.
SUJET=$outils/sujet.sh
[ -f "$SUJET" ] || SUJET=$outils/../../sujet/scripts/sujet.sh
cd "$(git rev-parse --show-toplevel)"

finir() {
  printf 'pré-contrôle #%s : %s\n' "$N" "$2"
  exit "$1"
}
# Le label `fusion-bloquée`, retiré sous la forme que le hook d'agent laisse passer : la route en clair. Encodée
# (`fusion-bloqu%C3%A9e`), elle est refusée, comme tout chemin d'écriture encodé.
RETRAIT_BLOQUEE="gh api -X DELETE 'repos/{owner}/{repo}/issues/$N/labels/fusion-bloquée' (la route en clair : encodée, fusion-bloqu%C3%A9e, le hook d'agent la refuse)"

pr=$(pr_json "$N") || finir 5 "GitHub illisible à la lecture de la PR (cause ci-dessus) : rejouer"
champ() { jq -r "$1" <<<"$pr"; }
base=$(champ .base.ref)
tete=$(champ .head.ref)
titre=$(champ .title)
labels=",$(champ '[.labels[].name] | join(",")'),"

[ "$(champ .state)" = open ] || finir 7 "PR non ouverte : rien à étiqueter"
# Une PR en brouillon se pré-contrôle telle quelle : la session ne la sort jamais du brouillon, le capitaine la sort à sa
# validation (décision du produit du 2026-12-08, P-79).

# Le régime, lu comme le capitaine le lit : develop pour une PR vers develop ou une pile (reciblée sur develop), le sujet
# pour une sous-PR. Les sujets sont rapatriés aussi : la cible et les gardes les lisent.
git_masque fetch -q --prune origin '+refs/heads/develop:refs/remotes/origin/develop' '+refs/heads/sujet/*:refs/remotes/origin/sujet/*' ||
  finir 5 "origin illisible au rapatriement de develop et des sujets : rejouer"
base_du_regime=develop
[[ "$base" != sujet/* ]] || base_du_regime=$base

# Les scripts de la base du régime, comme le capitaine les lit (A-3) : tout ce qui juge, à partir d'ici, vient d'eux.
base_outils=$(outils_de_la_base "$base_du_regime") && statut=0 || statut=$?
case $statut in
  0)
    trap 'rm -rf "$base_outils"' EXIT
    outils=$base_outils/scripts/chaine
    [ -f "$outils/github.sh" ] ||
      finir 3 "scripts de la chaîne illisibles sur origin/$base_du_regime : rejouer après \`git fetch origin $base_du_regime\` ; ne pas poser le label à l'aveugle"
    . "$outils/github.sh"
    SUJET=$outils/sujet.sh
    ;;
  1) ;;
  *) finir 3 "scripts de la chaîne illisibles sur origin/$base_du_regime : rejouer après \`git fetch origin $base_du_regime\` ; ne pas poser le label à l'aveugle" ;;
esac
regime=$(regime_de_la_pr "$base_du_regime" "$(champ '.created_at // ""')" 2>/dev/null) || regime=illisible
case "$regime" in
  7 | 8) ;;
  *) finir 7 "régime illisible sur origin/$base_du_regime (clé \`relecture\` de .claude/chaine.json mal formée, ou date d'ouverture) : le capitaine la sauterait sans renvoi ; le dire au conducteur" ;;
esac

# La relecture suspendue (`relecture.mode` de la même base, décisions du produit du 2026-12-09 et du 2026-12-10) : en
# régime 8, aucune demande de relecture ; la section de revue de ticket se juge comme en régime 7 (`revue-exigee.mjs`) ;
# la session pose elle-même `à-fusionner`, comme en régime 7.
suspendue=0
[ "$regime" != 8 ] || ! relecture_suspendue_sur "origin/$base_du_regime" || suspendue=1

# `fusion-bloquée` : en régime 7, ou relecture suspendue, la session le retire elle-même après correction, avant de
# remettre `à-fusionner` ; en régime 8, le Relecteur le retire en posant `à-fusionner`, et la session ne le touche pas.
if [ "$regime" = 7 ] || [ "$suspendue" = 1 ]; then
  case "$labels" in
    *,fusion-bloquée,*) finir 4 "label fusion-bloquée : le capitaine la saute (« label fusion-bloquée »). correction : une fois le renvoi corrigé, le retirer : $RETRAIT_BLOQUEE ; puis rejouer le pré-contrôle" ;;
  esac
fi

# La cible : une PR vers develop dont le ticket déclare un sujet, que la boucle reciblerait (`file.sh`, « vers
# sujet/<nom> »). Une livraison de sujet (tête `sujet/…` ou `livraison/…`) et une PR `hors-sujet` vont vers develop.
if [ "$base" = develop ] && [[ "$tete" != sujet/* ]] && ! [[ "$tete" =~ ^livraison/.+-[0-9]{8}-[0-9]{4}$ ]]; then
  case "$labels" in
    *,hors-sujet,*) ;;
    *)
      ticket=$(identifiant ticket-de-pr "$titre" "$tete" </dev/null)
      if [ -n "$ticket" ]; then
        carte=$(bash "$SUJET" carte 2>/dev/null) || carte=''
        declare_=$(sujet_declare_du_ticket "$ticket" <<<"$carte")
        if [ -n "$declare_" ] && ! bash "$SUJET" livre "$declare_" >/dev/null 2>&1; then
          finir 4 "vise develop alors que son ticket $ticket déclare \`Sujet: sujet/$declare_\` : la boucle la reciblerait sur sujet/$declare_ (file.sh, « vers sujet/$declare_ ») et la jugerait contre lui. correction : repartir du sujet, \`bash scripts/chaine/sujet.sh demarrer $ticket\` (il reprend les commits sur une branche partie de origin/sujet/$declare_, sans rebase ni push forcé), ouvrir la PR vers sujet/$declare_ et fermer celle-ci ; si le ticket sort du sujet, c'est au conducteur de poser \`hors-sujet\`"
        fi
      fi
      ;;
  esac
fi

# Les contrôles du passage, avant le verrou, par le script du capitaine qui jugera la PR (celui de la base, sauf sortie 1
# d'`outils_de_la_base`).
if [[ "$base" == sujet/* ]]; then
  sortie=$(bash "$SUJET" fusionner --pre-controle "$N" 2>&1) && statut=0 || statut=$?
else
  sortie=$(bash "$outils/passer.sh" --pre-controle "$N" 2>&1) && statut=0 || statut=$?
fi
printf '%s\n' "$sortie" | sed '$d' | masquer_url
# Le motif : la dernière ligne, sans le préfixe `[#<n>] ` de passer.sh (sujet.sh écrit déjà `#<n> …`).
motif=$(printf '%s\n' "$sortie" | tail -n 1 | sed "s/^\[#$N\] //" | masquer_url)
suite=$([ "$regime" = 8 ] && [ "$suspendue" = 0 ] && echo "demander la relecture (la ligne de \`node scripts/chaine/demande.mjs\`, puis \`à-relire\`)" || echo "poser \`à-fusionner\`")
dit_regime="régime $regime"
[ "$suspendue" = 0 ] || dit_regime="régime 8, relecture suspendue (aucune demande de relecture ; la revue de ticket d'une PR de code, les tests que demande la criticité des règles du ticket et \`pnpm check\` joués)"
case $statut in
  0) finir 0 "vert, $dit_regime : $suite. ($motif)" ;;
  4) finir 4 "le capitaine la renverrait : $motif" ;;
  7)
    case "$motif" in
      *"pas encore fusionnée"*) finir 7 "le capitaine la sauterait sans renvoi : $motif. Rien à corriger : elle attend sa parente, puis le capitaine la recible sur develop ; rejouer le pré-contrôle après la fusion de la parente" ;;
      *gelé*) finir 7 "le capitaine la sauterait sans renvoi : $motif. Rien à corriger : le sujet est gelé, la PR attend le dégel" ;;
      *) finir 7 "le capitaine la sauterait sans renvoi : $motif" ;;
    esac
    ;;
  5) finir 5 "lecture illisible : $motif ; rejouer" ;;
  69) finir 69 "$motif" ;;
  *) finir 3 "outil en panne (sortie $statut) : $motif ; rejouer après \`git fetch origin $base_du_regime\` ; ne pas poser le label à l'aveugle" ;;
esac
