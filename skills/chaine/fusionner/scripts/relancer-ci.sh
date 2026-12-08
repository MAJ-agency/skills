#!/usr/bin/env bash
# =============================================================================
# Relance du pipeline CircleCI d'une branche (skill fusionner, décision du produit du 2026-12-08, P-79), jouée par
# l'agent capitaine juste après avoir sorti une PR du brouillon. Sous CircleCI (organisation OAuth), la sortie du
# brouillon ne crée aucun pipeline, et le brouillon s'est arrêté vert sans rien vérifier : sans relance, la PR resterait
# sans CI. Jamais de commit de fusion ni de commit vide pour relancer la CI : un appel à l'API, et rien d'autre.
#
#   bash scripts/chaine/relancer-ci.sh <branche>
#
# Le projet est sous CircleCI quand il porte `.circleci/config.yml` ; sinon (GitHub Actions), la sortie du brouillon
# (`ready_for_review`) relance déjà la CI : sans objet, sortie 0. Le jeton se lit dans la variable CIRCLECI_TOKEN de
# l'environnement du capitaine (un jeton personnel CircleCI ; case « Relance CircleCI » de docs/agents/chaine-admin.md,
# qui autorise aussi l'hôte circleci.com dans le réseau des sessions). Il passe à curl par un en-tête lu sur un
# descripteur, jamais en argument : il n'apparaît ni dans la liste des processus, ni dans un fichier, ni dans un journal.
# Le projet CircleCI est `gh/<propriétaire>/<dépôt>`, lu sur l'URL du distant `origin` (ou CIRCLECI_PROJET,
# `<propriétaire>/<dépôt>`). CIRCLECI_API (défaut https://circleci.com/api/v2) ne sert qu'aux bancs.
#
# Sorties :
#   0  pipeline relancé (« pipeline CircleCI <numéro> relancé sur <branche> »), ou sans objet (pas sous CircleCI)
#   2  usage : branche absente, ou d'une forme refusée
#   3  jeton absent : le capitaine le dit à l'admin (case « Relance CircleCI »), jamais un renvoi de la PR
#   5  appel refusé, réseau, ou réponse illisible : la cause sur la sortie d'erreur ; rejouer, puis le dire à l'admin
# =============================================================================
set -euo pipefail
branche=${1:-}
[[ "$branche" =~ ^[A-Za-z0-9._/-]+$ && "$branche" != -* ]] ||
  { echo "usage : relancer-ci.sh <branche> (lettres, chiffres, . _ / -)" >&2; exit 2; }
racine=$(git rev-parse --show-toplevel) || { echo "relance CircleCI : hors d'un dépôt git" >&2; exit 5; }
if [ ! -f "$racine/.circleci/config.yml" ]; then
  echo "relance CircleCI : sans objet (pas de .circleci/config.yml : sous GitHub Actions, la sortie du brouillon relance la CI)"
  exit 0
fi
if [ -z "${CIRCLECI_TOKEN:-}" ]; then
  echo "relance CircleCI impossible : jeton CIRCLECI_TOKEN absent de l'environnement du capitaine (docs/agents/chaine-admin.md, case « Relance CircleCI ») ; la PR reste sans CI, aucun renvoi" >&2
  exit 3
fi
projet=${CIRCLECI_PROJET:-}
if [ -z "$projet" ]; then
  url=$(git -C "$racine" remote get-url origin 2>/dev/null) || { echo "relance CircleCI : distant origin illisible" >&2; exit 5; }
  # https://github.com/<p>/<d>(.git), git@github.com:<p>/<d>.git, ou l'URL d'un proxy qui finit par /<p>/<d>.
  projet=$(sed -E 's#(\.git)?/*$##; s#^.*[/:]([^/:]+/[^/:]+)$#\1#' <<<"$url")
fi
[[ "$projet" =~ ^[A-Za-z0-9._-]+/[A-Za-z0-9._-]+$ ]] ||
  { echo "relance CircleCI : projet illisible (« <propriétaire>/<dépôt> » attendu, lu sur origin ou CIRCLECI_PROJET)" >&2; exit 5; }
corps=$(jq -nc --arg b "$branche" '{branch: $b}')
reponse=$(curl -sS --fail-with-body --max-time 60 -X POST "${CIRCLECI_API:-https://circleci.com/api/v2}/project/gh/$projet/pipeline" \
  -H 'Content-Type: application/json' -H @<(printf 'Circle-Token: %s\n' "$CIRCLECI_TOKEN") --data "$corps" 2>&1) ||
  { echo "relance CircleCI refusée ou impossible (gh/$projet, $branche) : $(printf '%s' "$reponse" | tr '\n' ' ' | head -c 300)" >&2; exit 5; }
numero=$(jq -r '.number // empty' <<<"$reponse" 2>/dev/null) || numero=''
[[ "$numero" =~ ^[0-9]+$ ]] ||
  { echo "relance CircleCI : réponse illisible (gh/$projet, $branche) : $(printf '%s' "$reponse" | tr '\n' ' ' | head -c 300)" >&2; exit 5; }
echo "pipeline CircleCI $numero relancé sur $branche"
