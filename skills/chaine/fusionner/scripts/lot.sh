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
#      de squash, jamais de rebase : sa tête testée devient un parent). Un conflit avec le lot hors index générés : la PR
#      attend le lot suivant, rien n'est résolu. Index générés régénérés une fois sur le sommet du lot.
#   3. Moins de deux PR prises : aucun lot, `classique #<première>`, sortie 7.
#   4. Push de `lot/<AAAAMMJJ-HHMM>-<première>` sous les hooks du projet, puis PR `lot/…` → develop, ouverte aussitôt
#      (sous CircleCI, le job `perimetre` relit la PR de la branche pendant 3 minutes) ; la CI exigée de develop tourne sur
#      le sommet du lot, lue par `attendre_ci`, comme celle d'une PR.
#   5. Vert : second contrôle du verdict de chaque PR prise (sommet inchangé, `à-fusionner`, `passer.sh --eligibilite`),
#      puis règle d'ascendance (`ascendance`) : `à-jour` → fusion ; `retard`/`conflit-index` → develop fusionné dans le
#      lot, poussé, CI attendue, deux reprises au plus ; `conflit` → lot dissous.
#   6. Fusion de la PR du lot par UN commit de merge (`merge_method: merge`, `sha` = sommet testé) : develop passe d'un
#      coup de son état à l'arbre testé. Contrôle 12 inchangé : arbre du merge = arbre du sommet testé, sinon
#      `signaler_arbre_different` sur la PR du lot, sortie 12. Chaque PR prise : GitHub la marque fusionnée (sa tête est
#      dans develop) ; sinon le capitaine la ferme avec un commentaire qui nomme le lot. `à-fusionner` retiré.
#   7. Rouge : la PR du lot est commentée et fermée ; ses PR gardent `à-fusionner` et deviennent SUSPECTES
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
#   3  lot impossible à juger (push refusé, PR du lot refusée, CI non déclenchée, CI qui ne finit pas dans `attenteCi`, fusion
#      refusée durablement) : PR du lot fermée ; la boucle suspend les lots jusqu'à sa fin et passe les PR seules
#   5  reprise : GitHub illisible, develop bougé trois fois, une PR prise changée (sommet, étiquette, verdict) ou en
#      conflit avec develop : PR du lot fermée, lot reformé au tour suivant
#   6  worktree du capitaine pas propre · 12 arbre du merge ≠ arbre testé · 64 CAPITAINE_ID · 69 jq
# Usage : bash scripts/chaine/lot.sh <n>…          (les candidates, dans l'ordre de la file)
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
[ "$#" -ge 1 ] || sortir 64 "usage : lot.sh <n>… (les candidates, dans l'ordre de la file)"
for n in "$@"; do [[ "$n" =~ ^[0-9]+$ ]] || sortir 64 "candidate « $n » : un numéro de PR"; done
[ -z "$(git status --porcelain)" ] || sortir 6 "worktree du capitaine pas propre : committer ou nettoyer d'abord"
git_masque fetch -q origin '+refs/heads/develop:refs/remotes/origin/develop' ||
  sortir 5 "origin illisible au rapatriement de develop : reprise au tour suivant"
TAILLE=$(taille_reglee)
[ "$TAILLE" -ge 2 ] || sortir 7 "lots désactivés (clé « lots » absente de .claude/chaine.json d'origin/develop) : classique #$1"

# ── Dichotomie : les suspectes d'un lot rouge passent d'abord, en lots de moitié ───────────────────────────────────
reserve=("$@")
max=$TAILLE
suspectes_actives=0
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
LOT_PR='' BRANCHE_LOT='' LOT_FUSIONNE=0 LOT_MOTIF='lot interrompu'
fermer_lot() { # ferme la PR du lot, si elle existe et n'est pas fusionnée ; jamais un échec
  [ -n "$LOT_PR" ] && [ "$LOT_FUSIONNE" = 0 ] || return 0
  commenter "$LOT_PR" "$(printf 'Lot fermé sans fusion : %s. Les PR du lot gardent `à-fusionner` et repassent.%s' "$LOT_MOTIF" "$PIED_DE_PAGE")" 2>/dev/null </dev/null || :
  gh api -X PATCH "$DEPOT/pulls/$LOT_PR" -f state=closed >/dev/null 2>&1 </dev/null || :
  gh api -X DELETE "$DEPOT/git/refs/heads/$(uri "$BRANCHE_LOT")" >/dev/null 2>&1 </dev/null || :
  LOT_PR=''
}
finir_tout() {
  local i
  fermer_lot
  for i in "${!VERROUS_PR[@]}"; do [ -z "${VERROUS_PR[$i]}" ] || lacher_verrou "${VERROUS_PR[$i]}"; done
  git merge --abort 2>/dev/null || :
  git switch -q --detach origin/develop 2>/dev/null || :
  git branch -q -D "${LOCALE:-capitaine/lot-x}" 2>/dev/null || :
}
trap 'finir_tout' EXIT
trap 'LOT_MOTIF="passage interrompu par un signal"; exit 143' TERM
trap 'LOT_MOTIF="passage interrompu par un signal"; exit 130' INT
sortir_ferme() { LOT_MOTIF=$2; sortir "$1" "$2"; }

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

ouvertes=$(lire_github "$DEPOT/pulls?state=open&per_page=100" --paginate) || sortir 5 "GitHub illisible à la lecture des PR ouvertes : reprise"
bases_ouvertes=" $(jq -rs '[.[][] | .base.ref] | unique | join(" ")' <<<"$ouvertes") "

# ── 1 et 2. Choix et construction ───────────────────────────────────────────────────────────────────────────────
LOCALE="capitaine/lot-${reserve[0]}"
git switch -q -C "$LOCALE" origin/develop
DEPART=$(git rev-parse HEAD)
PRISES=() SOMMETS=() TITRES=() TETES=()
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
  if [ -z "$motif" ]; then
    if ! sortie_merge=$(fusionner_avec "origin/$tete" 3>&2 2>&1); then
      conflits=$(git diff --name-only --diff-filter=U)
      autres=$(grep -Ev "$GENERES" <<<"$conflits" | grep . || true)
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
  if [ -n "$motif" ]; then
    lacher_verrou "$n"
    refuser "$n" "$motif"
    premiere=0
    continue
  fi
  premiere=0
  PRISES+=("$n") SOMMETS+=("$sha") TITRES+=("$(champ .title)") TETES+=("$tete")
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
liste_prises() { local i; for i in "${!PRISES[@]}"; do printf -- '- %s (#%s) — `%s`\n' "${TITRES[$i]}" "${PRISES[$i]}" "${SOMMETS[$i]}"; done; }
titre_lot="chore(lot): ${#PRISES[@]} PR ($(printf '#%s, ' "${PRISES[@]}" | sed 's/, $//'))"
corps_lot=$(printf '<!-- lot-capitaine -->\nLot du capitaine de fusion (skill fusionner, « Lots ») : une seule CI pour ces PR, fusionnées telles que relues (leur sommet est un parent du lot). Vert, il entre dans develop par un commit de merge, arbre vérifié ; rouge, il est fermé et ses PR repassent par dichotomie.\n\n%s%s' "$(liste_prises)" "$PIED_DE_PAGE")
LOT_PR=$(gh api -X POST "$DEPOT/pulls" -f title="$titre_lot" -f head="$BRANCHE_LOT" -f base=develop -f body="$corps_lot" --jq .number 2>&1 </dev/null) ||
  { printf '%s\n' "$LOT_PR" | masquer_url >&2; LOT_PR=''; sortir_ferme 3 "PR du lot refusée par GitHub (cause ci-dessus) : lots suspendus"; }
[[ "$LOT_PR" =~ ^[0-9]+$ ]] || { LOT_PR=''; sortir_ferme 3 "PR du lot : réponse de GitHub sans numéro"; }
log "LOT #$LOT_PR ouvert : $BRANCHE_LOT, PR ${PRISES[*]}, sommet $(git rev-parse --short "$sommet")"
for n in "${PRISES[@]}"; do
  commenter "$n" "$(printf 'Prise dans le lot #%s (`%s`) : une seule CI pour %s PR.%s' "$LOT_PR" "$BRANCHE_LOT" "${#PRISES[@]}" "$PIED_DE_PAGE")" </dev/null || :
done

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
tour=0
while :; do
  tour=$((tour + 1))
  rafraichir_verrous
  rouges=$(ATTENDRE_CI_RAFRAICHIR=rafraichir_verrous attendre_ci "$LOT_PR" "$sommet") && rc=0 || rc=$?
  case $rc in
    0) ;;
    1)
      if [ "$suspectes_actives" = 1 ] || [ "${#PRISES[@]}" -ge 2 ]; then noter_suspectes $(( ${#PRISES[@]} / 2 )) "${PRISES[@]}"; fi
      sortir_ferme 8 "LOT ROUGE #$LOT_PR (${PRISES[*]}) : checks exigés rouges :"$'\n'"${rouges%$'\n'} ; dichotomie au tour suivant" ;;
    2) sortir_ferme 3 "aucun check sur le sommet du lot #$LOT_PR après 5 min : CI non déclenchée sur lot/ (réglage de la CI à vérifier) ; lots suspendus" ;;
    5) sortir_ferme 5 "GitHub illisible pendant l'attente de la CI du lot : reprise" ;;
    6) sortir_ferme 3 "réglage du dépôt (motif ci-dessus) : une règle de checks exigés vide sur develop" ;;
    *) sortir_ferme 3 "CI du lot #$LOT_PR toujours en attente après $(attente_ci_reglee 2>/dev/null) min : lots suspendus" ;;
  esac
  sommet_lu=$(pr_sommet "$LOT_PR") || sortir_ferme 5 "GitHub illisible à la relecture du sommet du lot : reprise"
  [ "$sommet_lu" = "$sommet" ] || sortir_ferme 5 "la branche du lot a bougé pendant la CI : reprise"
  # Second contrôle du verdict, sur chaque PR prise : sommet inchangé, étiquettes, tour validé (passer.sh --eligibilite).
  for i in "${!PRISES[@]}"; do
    n=${PRISES[$i]}
    pr=$(pr_json "$n") || sortir_ferme 5 "GitHub illisible à la relecture de #$n : reprise"
    raison=$(jq -r --arg s "${SOMMETS[$i]}" '[.labels[].name] as $l
      | if .state != "open" then "non ouverte" elif .draft != false then "en brouillon"
        elif ($l | index("à-fusionner")) == null then "sans le label à-fusionner"
        elif ($l | index("fusion-bloquée")) != null then "label fusion-bloquée"
        elif .head.sha != $s then "sommet changé" else "" end' <<<"$pr")
    [ -z "$raison" ] || sortir_ferme 5 "#$n a changé pendant la CI du lot ($raison) : lot dissous, reformé au tour suivant"
    elig=$(bash "$LOT_OUTILS/passer.sh" --eligibilite "$n" </dev/null 2>&1) && rc=0 || rc=$?
    fin=$({ grep . <<<"$elig" || true; } | tail -n 1 | tr -d '\r')
    [ "$rc" = 0 ] && [[ "$fin" == *"régime 8, éligible au sommet ${SOMMETS[$i]}" ]] ||
      sortir_ferme 5 "#$n n'est plus éligible juste avant la fusion du lot (sortie $rc : ${fin#\[#$n\] }) : lot dissous, la PR repasse seule ou dans un autre lot"
  done
  log "verdicts relus juste avant la fusion : ${PRISES[*]}"
  git_masque fetch -q origin "+refs/heads/develop:refs/remotes/origin/develop" || sortir_ferme 5 "origin illisible avant la fusion du lot"
  verdict=$(ascendance "$sommet" origin/develop) || sortir_ferme 3 "contrôle d'ascendance du lot illisible (cause ci-dessus)"
  case ${verdict%%$'\n'*} in
    à-jour) break ;;
    retard | conflit-index)
      [ "$tour" -lt 3 ] || sortir_ferme 5 "develop a bougé trois fois pendant la CI du lot : reprise"
      log "develop a bougé pendant la CI du lot : mise à jour du lot ($tour sur 2)"
      if ! fusionner_avec origin/develop >/dev/null 2>&1; then
        conflits=$(git diff --name-only --diff-filter=U)
        [ -n "$conflits" ] && ! grep -Evq "$GENERES" <<<"$conflits" ||
          { annuler_fusion; sortir_ferme 3 "mise à jour du lot avec develop refusée (hook git, ou conflit hors index)"; }
        git checkout --theirs -- $conflits && git add -- $conflits
        regenerer_index || sortir_ferme 3 "régénération des index en échec sur le lot"
        jouer_ou_dire "git commit -q --no-edit" || sortir_ferme 3 "commit de mise à jour du lot refusé par un hook git"
      else
        regenerer_index || sortir_ferme 3 "régénération des index en échec sur le lot"
        git diff --cached --quiet || jouer_ou_dire "git commit -q -m 'docs: régénère les index du lot'" ||
          sortir_ferme 3 "commit des index refusé par un hook git"
      fi
      pousser "HEAD:refs/heads/$BRANCHE_LOT" "$BRANCHE_LOT" "$sommet" && rc=0 || rc=$?
      [ "$rc" = 0 ] || sortir_ferme "$([ "$rc" = 5 ] && echo 5 || echo 3)" "push de la mise à jour du lot refusé (sortie ci-dessus)"
      sommet=$(git rev-parse HEAD)
      log "mise à jour du lot poussée ($(git rev-parse --short "$sommet"))" ;;
    conflit) sortir_ferme 5 "le lot est en conflit avec develop (une PR entrée pendant sa CI) : dissous, chaque PR repasse" ;;
    *) sortir_ferme 3 "contrôle d'ascendance du lot illisible (verdict « ${verdict%%$'\n'*} »)" ;;
  esac
done

# ── 6. Un commit de merge, arbre vérifié ────────────────────────────────────────────────────────────────────────
reponse=$(mktemp) refus=$(mktemp)
trap 'rm -f "$reponse" "$refus"; finir_tout' EXIT
liste_prises |
  jq -Rs --arg sha "$sommet" --arg titre "$titre_lot (#$LOT_PR)" '{merge_method: "merge", sha: $sha, commit_title: $titre, commit_message: .}' |
  gh api -X PUT "$DEPOT/pulls/$LOT_PR/merge" --input - --jq .sha >"$reponse" 2>"$refus" || {
  message=$(masquer_url <"$refus")
  printf '%s\n' "$message" >&2
  if grep -qiE 'HTTP (409|5[0-9]{2})([^0-9]|$)|branch was modified|not up to date' <<<"$message" || ! grep -qE 'HTTP [0-9]{3}([^0-9]|$)' <<<"$message"; then
    sortir_ferme 5 "fusion du lot refusée (develop ou le lot a bougé, ou GitHub en panne) : reprise"
  fi
  if git_masque fetch -q origin "+refs/heads/develop:refs/remotes/origin/develop" &&
    verdict=$(ascendance "$sommet" origin/develop) && [ "${verdict%%$'\n'*}" != à-jour ]; then
    sortir_ferme 5 "fusion du lot refusée, mais develop a bougé entre le test et la fusion : reprise"
  fi
  sortir_ferme 3 "fusion du lot refusée par GitHub pour une autre raison qu'une branche qui a bougé (droit, règle du dépôt, méthode merge interdite) : message ci-dessus ; lots suspendus"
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
