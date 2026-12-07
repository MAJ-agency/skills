#!/usr/bin/env bash
# =============================================================================
# C1 en CI : les index générés d'une PR sont à jour (skill socle-chaine-de-production ; contrôle C1 de la relecture).
#
# Le même calcul que le geste `c1` du skill `relecture` : chaque index « à commande » de scripts/docs/index-generes.json
# est régénéré sur le sommet de la PR (`regenerer_index` de scripts/chaine/github.sh, celui du capitaine, contrôles
# `verification` compris) ; un index que la régénération change est périmé, sauf s'il est dispensé : un index à
# commande que la base ET la tête déclarent par un chemin littéral, que le capitaine régénère lui-même à la fusion.
# Joué dans le job `qualite`, exigé sur develop et sur main : une PR aux index périmés est rouge avant sa relecture.
# La relecture garde son geste `c1` (son verdict le dit) ; ce contrôle la précède, il ne la remplace pas.
#
# Usage : bash scripts/ci/index-a-jour.sh <base>   (CI : origin/<base de la PR>, lue dans le périmètre)
# Sorties : 0 à jour · 1 index périmés, ou régénération en échec (la commande dite) · 2 usage, base ou liste illisible.
# L'arbre de travail est laissé régénéré : la CI le jette.
# =============================================================================
set -uo pipefail
base=${1:-}
[ -n "$base" ] || { echo "index-a-jour : usage : bash scripts/ci/index-a-jour.sh <base>" >&2; exit 2; }
git rev-parse -q --verify "$base^{commit}" >/dev/null || { echo "index-a-jour : base « $base » introuvable : git fetch origin <base>" >&2; exit 2; }
[ -f scripts/chaine/github.sh ] || { echo "index-a-jour : scripts/chaine/github.sh absent (skill fusionner, étape 0 — poser)" >&2; exit 2; }
# shellcheck source=/dev/null
. scripts/chaine/github.sh

# Les index à commande déclarés par un chemin littéral, sur la base puis sur la tête (même filtre que `gestes.sh diff`).
L='.index[] | objects | select((.commande // "") != "" and (.chemin | contains("*") | not)) | .chemin'
liste_base=$(git show "$base:scripts/docs/index-generes.json" 2>/dev/null || echo '{"index":[]}')
index_base=$(jq -r "$L" <<<"$liste_base" | sort -u) || { echo "index-a-jour : liste des index de $base illisible" >&2; exit 2; }
index_tete=$(index_json | jq -r "$L" | sort -u) || { echo "index-a-jour : liste des index de la tête illisible" >&2; exit 2; }
dispenses=$(comm -12 <(printf '%s\n' "$index_base" | sed '/^$/d') <(printf '%s\n' "$index_tete" | sed '/^$/d') | grep -Fxv scripts/docs/index-generes.json || true)

if ! regenerer_index; then
  echo "index-a-jour : C1 : régénération en échec (la commande est dite ci-dessus) : la jouer à la main, corriger, committer" >&2
  exit 1
fi
changes=$(git -c core.quotePath=false diff --name-only HEAD | sort -u)
perimes=$(comm -23 <(printf '%s\n' "$changes" | sed '/^$/d') <(printf '%s\n' "$dispenses" | sed '/^$/d'))
au_capitaine=$(comm -12 <(printf '%s\n' "$changes" | sed '/^$/d') <(printf '%s\n' "$dispenses" | sed '/^$/d'))
[ -z "$au_capitaine" ] || printf 'index-a-jour : à régénérer par le capitaine (dispensés) :\n%s\n' "$au_capitaine"
if [ -n "$perimes" ]; then
  printf 'index-a-jour : C1 : index périmés, à régénérer par leur commande (scripts/docs/index-generes.json) puis à committer :\n%s\n' "$perimes" >&2
  exit 1
fi
echo "index-a-jour : C1 : index générés à jour contre $base"
