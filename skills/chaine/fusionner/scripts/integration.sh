#!/usr/bin/env bash
# =============================================================================
# PR d'intégration (skill /fusionner, « Intégration ») : quand plus de `seuil` PR vers develop sont prêtes, le
# capitaine les réunit dans UNE PR d'intégration, une seule CI pour toutes, au lieu de les faire passer une par une.
# Désactivée par défaut : la clé facultative `integration` de `.claude/chaine.json`, lue sur origin/develop seulement,
# `{ "seuil": 3, "additifs": ["apps/api/src/**/migrate.ts", "**/*.module.ts"] }` (seuil entier ≥ 1 ; additifs : les
# chemins dont un conflit se résout en gardant les deux côtés quand il est additif ; sans eux, tout conflit écarte).
#
# Commandes :
#   --seuil                 le seuil réglé sur origin/develop, 0 si désactivée (sortie 0)
#   reunir <n>…             les candidates « prête » vers develop, dans l'ordre de la file (boucle.sh les donne) :
#     1. Étude (integration.mjs choisir) : écartées une PR rouge, en passage (marque `capitaine:passage` vivante : le
#        retrait de `à-fusionner` ne l'arrête plus, cas vécu #770), sous-PR, livraison, de fourche, sans une seule
#        base commune avec develop, sur sa ligne principale (`base_avec_cible` : passer.sh la renvoie quand elle passe seule), ou portant une
#        migration au numéro déjà pris par develop ou par une PR retenue avant elle.
#     2. Construction : `capitaine/integration` part d'origin/develop ; chaque PR y entre par `git merge --no-ff`, son
#        contenu jamais retouché. Une PR qui partage avec une PR déjà réunie des commits absents de develop
#        (`sans_commit_du_lot` de github.sh) est écartée, elle reste dans la file et passera seule. Conflit : index générés → pris puis régénérés ; chemin `additifs` → les deux côtés
#        gardés s'il est additif (integration.mjs resoudre) ; tout autre conflit, ou non additif → la PR est écartée
#        (merge annulé), elle reste dans la file et passera seule.
#     3. Plus de `seuil` PR entrées : push `integration/<AAAAMMJJ-HHMM>`, PR → develop avec la section « Revue
#        adversariale » qui renvoie à chaque PR réunie, étiquetée `à-fusionner` (elle passe ensuite comme toute PR :
#        passer.sh, une CI, squash). Chaque PR réunie : `à-fusionner` retiré, commentaire, PR fermée ; une ligne
#        `[intégration] PRÉVENIR #<n> …` par PR, que l'agent capitaine transmet à sa session (ne plus pousser).
#   rouge <L>               intégration #L rouge : la fautive se lit sur les annotations des checks rouges (fichiers
#                           désignés contre les fichiers de chaque PR, integration.mjs fautive). Trouvée : `sortir`.
#                           Sinon, sortie 8 : l'agent capitaine lit les journaux et joue `sortir` lui-même.
#   sortir <L> <n> <motif>  ferme l'intégration #L, rouvre ses autres PR avec `à-fusionner` (la boucle refait une
#                           intégration sans la fautive, ou les passe seules), rouvre #n et la renvoie (renvoyer.sh).
#
# Sorties : 0 fait · 7 pas d'intégration (désactivée, pas assez de PR réunissables : la boucle continue comme avant)
#   8 fautive indéterminée · 5 GitHub ou origin illisible, ou git en panne au contrôle des bases communes ou des commits partagés, reprise · 3 push ou PR refusés · 6 worktree pas propre
#   64 usage ou CAPITAINE_ID
# =============================================================================
set -euo pipefail
# Le script change de branche : il tourne depuis une copie (comme passer.sh et lot.sh).
if [ -z "${INTEGRATION_OUTILS:-}" ]; then
  copie=$(mktemp "${TMPDIR:-/tmp}/integration.XXXXXX")
  cp "$0" "$copie"
  INTEGRATION_COPIE=$copie INTEGRATION_OUTILS=$(cd "$(dirname "$0")" && pwd) exec bash "$copie" "$@"
fi
[ -z "${INTEGRATION_COPIE:-}" ] || rm -f "$INTEGRATION_COPIE"
unset INTEGRATION_COPIE
. "$INTEGRATION_OUTILS/github.sh"
cd "$(git rev-parse --show-toplevel)"
MJS="$INTEGRATION_OUTILS/integration.mjs"
MARQUE_MEMBRES='integration:membres'

log() { printf '[intégration] %s\n' "$*"; }
sortir() { log "$2"; exit "$1"; }

contrat() { git show origin/develop:.claude/chaine.json 2>/dev/null || echo '{}'; }
seuil_regle() {
  local s
  s=$(contrat | jq -r 'if (.integration | type) == "object" and (.integration.seuil | type) == "number"
      and .integration.seuil >= 1 and .integration.seuil == (.integration.seuil | floor) then .integration.seuil
      elif has("integration") then "illisible" else 0 end' 2>/dev/null) || s=illisible
  if [ "$s" = illisible ]; then
    echo "intégration : la clé « integration » de .claude/chaine.json (origin/develop) est mal formée ({ \"seuil\": ≥ 1 }) : désactivée" >&2
    s=0
  fi
  echo "$s"
}
additif() { # <chemin> : vrai si un motif `additifs` le couvre (`**` et `*` traversent les dossiers)
  local motif
  while IFS= read -r motif; do
    [ -n "$motif" ] || continue
    # shellcheck disable=SC2053
    [[ "$1" == $motif ]] && return 0
    [[ "$motif" == '**/'* && "$1" == ${motif#\*\*/} ]] && return 0
  done < <(contrat | jq -r '.integration.additifs // [] | .[] | strings')
  return 1
}
# Une marque de passage vivante d'un autre capitaine, jugée par le filtre même de `prendre_passage` (FILTRE_PASSAGE de
# github.sh : auteurs du dépôt seulement, epoch rafraîchi, 90 minutes) : la PR est chez un capitaine.
passage_de() {
  local lus
  lus=$(lire_github "$DEPOT/issues/$1/comments?per_page=100" --paginate) || return 1
  jq -rs --arg moi "$CAPITAINE_ID" --argjson mien 9007199254740991 --arg cree "$(date -u +%Y-%m-%dT%H:%M:%SZ)" \
    "$FILTRE_PASSAGE | .tenu // \"\" | if . == \"\" then \"\" else \"chez le capitaine \\(.)\" end" <<<"$lus"
}
membres_de() { # <L> : « numéro sommet tête » par ligne, lus dans le corps de la PR d'intégration
  pr_json "$1" | jq -r --arg m "$MARQUE_MEMBRES" '.body // "" | capture("<!-- " + $m + " (?<l>[^>]*) -->").l | split(" ")[]
    | select(. != "") | split(":") | "\(.[0]) \(.[1]) \(.[2:] | join(":"))"' |
    # Le corps d'une PR s'écrit par tout compte en écriture : chaque champ passe un motif fermé, sinon rien n'est lu
    # (une valeur `--upload-pack=…` passée à git fetch exécuterait du code chez le capitaine).
    while read -r n sha tete; do
      [[ "$n" =~ ^[0-9]+$ && "$sha" =~ ^[0-9a-f]{40}$ && "$tete" =~ ^[A-Za-z0-9._/-]+$ && "$tete" != -* && "$tete" != *..* ]] || {
        echo "intégration #$1 : marque des membres mal formée (« $n $sha $tete ») : rien n'est lu" >&2; return 1; }
      printf '%s %s %s\n' "$n" "$sha" "$tete"
    done
}
fermer() { gh api -X PATCH "$DEPOT/pulls/$1" -f state=closed >/dev/null; }
rouvrir() { gh api -X PATCH "$DEPOT/pulls/$1" -f state=open >/dev/null; }

case "${1:-}" in
  --seuil) seuil_regle; exit 0 ;;
  reunir | rouge | sortir) ;;
  *) sortir 64 "usage : integration.sh --seuil | reunir <n>… | rouge <L> | sortir <L> <n> <motif>" ;;
esac
capitaine_id_valide "${CAPITAINE_ID-}" || sortir 64 "CAPITAINE_ID absent ou mal formé (skill fusionner, « Mise en place »)"
commande=$1
shift
git_masque fetch -q origin '+refs/heads/develop:refs/remotes/origin/develop' || sortir 5 "origin illisible : reprise au tour suivant"

# ── sortir : la fautive quitte l'intégration, les autres retournent dans la file ─────────────────────────────────
if [ "$commande" = sortir ]; then
  L=${1:?intégration} N=${2:?PR fautive}
  [[ "$L" =~ ^[0-9]+$ && "$N" =~ ^[0-9]+$ ]] || sortir 64 "sortir <L> <n> <motif> : deux numéros de PR"
  shift 2
  motif=${*:?motif}
  membres=$(membres_de "$L") || sortir 5 "intégration #$L illisible"
  commenter "$L" "Intégration sortie de #$N : $motif. Les autres PR retournent dans la file avec \`à-fusionner\`." || true
  fermer "$L" || sortir 5 "intégration #$L : fermeture refusée"
  while read -r n _ tete; do
    [ -n "$n" ] || continue
    rouvrir "$n" || { log "#$n : réouverture refusée, à rouvrir à la main"; continue; }
    if [ "$n" = "$N" ]; then
      bash "$INTEGRATION_OUTILS/renvoyer.sh" "$n" "sortie de l'intégration #$L : $motif" </dev/null ||
        log "#$n : renvoi en échec (cause ci-dessus) : la renvoyer à la main (renvoyer.sh $n …)"
      log "PRÉVENIR #$n (branche $tete) : renvoyée, $motif"
    else
      poser_label "$n" à-fusionner || log "#$n : à-fusionner non rendu, à poser à la main"
      commenter "$n" "Intégration #$L fermée (fautive : #$N). Cette PR retourne dans la file, \`à-fusionner\` rendu ; rien à faire de votre côté." || true
      log "PRÉVENIR #$n (branche $tete) : intégration #$L fermée sans elle en cause, la PR retourne dans la file ; ne toujours pas pousser"
    fi
  done <<<"$membres"
  sortir 0 "intégration #$L fermée, #$N renvoyée"
fi

# ── rouge : trouver la fautive sur les annotations des checks rouges ────────────────────────────────────────────
if [ "$commande" = rouge ]; then
  L=${1:?intégration}
  [[ "$L" =~ ^[0-9]+$ ]] || sortir 64 "rouge <L> : un numéro de PR"
  sommet=$(pr_sommet "$L") || sortir 5 "intégration #$L illisible"
  membres=$(membres_de "$L") || sortir 5 "intégration #$L illisible"
  rouges=$(lire_github "$DEPOT/commits/$sommet/check-runs?per_page=100" | jq -r '.check_runs[] | select(.conclusion == "failure") | "\(.id)\t\(.name)"') ||
    sortir 5 "checks de #$L illisibles"
  chemins='[]'
  while IFS=$'\t' read -r id _; do
    [ -n "$id" ] || continue
    chemins=$(jq -c --argjson a "$chemins" '$a + [.[].path] | unique' < <(lire_github "$DEPOT/check-runs/$id/annotations?per_page=100" || echo '[]'))
  done <<<"$rouges"
  prs='[]'
  while read -r n sha _; do
    [ -n "$n" ] || continue
    git_masque fetch -q origin -- "$sha" 2>/dev/null || true
    prs=$(jq -c --argjson a "$prs" --argjson n "$n" '$a + [{numero: $n, fichiers: .}]' \
      < <(git diff --name-only "origin/develop...$sha" 2>/dev/null | jq -Rsc 'split("\n") | map(select(. != ""))'))
  done <<<"$membres"
  verdict=$(jq -nc --argjson c "$chemins" --argjson p "$prs" '{chemins: $c, prs: $p}' | node "$MJS" fautive)
  f=$(jq -r '.fautive // empty' <<<"$verdict")
  checks=$(cut -f2 <<<"$rouges" | paste -sd, -)
  if [ -z "$f" ]; then
    log "ROUGE #$L ($checks) : fautive indéterminée (scores $(jq -c .scores <<<"$verdict")) : lire les journaux, puis integration.sh sortir $L <n> <motif>"
    exit 8
  fi
  exec bash "$INTEGRATION_OUTILS/integration.sh" sortir "$L" "$f" "CI rouge de l'intégration #$L ($checks), fichiers désignés : $(jq -r 'join(", ")' <<<"$chemins")"
fi

# ── reunir ───────────────────────────────────────────────────────────────────────────────────────────────────────
[ "$#" -ge 1 ] || sortir 64 "usage : integration.sh reunir <n>…"
for n in "$@"; do [[ "$n" =~ ^[0-9]+$ ]] || sortir 64 "candidate « $n » : un numéro de PR"; done
SEUIL=$(seuil_regle)
[ "$SEUIL" -ge 1 ] || sortir 7 "intégration désactivée (clé « integration » absente d'origin/develop)"
[ "$#" -gt "$SEUIL" ] || sortir 7 "$# PR prêtes, seuil $SEUIL : pas d'intégration"
[ -z "$(git status --porcelain)" ] || sortir 6 "worktree du capitaine pas propre"
dossier_migrations=$(contrat | jq -r '.migrations // empty | strings')
migrations_develop='[]'
[ -z "$dossier_migrations" ] ||
  migrations_develop=$(git ls-tree -r --name-only origin/develop -- "$dossier_migrations" | jq -Rsc 'split("\n") | map(select(. != ""))')

# Tronquée, l'histoire donnerait de fausses bases communes.
[ "$(git rev-parse --is-shallow-repository)" = false ] || git_masque fetch -q --unshallow origin ||
  sortir 5 "origin illisible au rapatriement de l'histoire : reprise au tour suivant"

# L'état de CI de chaque candidate, relu ici (file.sh, sur le sommet courant) : jamais celui que la boucle a vu.
etats=$(bash "$INTEGRATION_OUTILS/file.sh" 2>/dev/null) || sortir 5 "file illisible"
TETE=() SOMMET=() TITRE=() # tableaux indexés par numéro de PR (bash 3 de macOS : pas de tableau associatif)
candidates='[]'
ecartees_fourche=''
for n in "$@"; do
  pr=$(pr_json "$n") || sortir 5 "#$n illisible"
  tete=$(jq -r .head.ref <<<"$pr") base=$(jq -r .base.ref <<<"$pr") sha=$(jq -r .head.sha <<<"$pr")
  if [ "$(jq -r '.head.repo.full_name == .base.repo.full_name' <<<"$pr")" != true ]; then
    ecartees_fourche+="$n "; log "#$n écartée : PR de fourche"; continue
  fi
  TETE[$n]=$tete SOMMET[$n]=$sha TITRE[$n]=$(jq -r .title <<<"$pr")
  git_masque fetch -q origin "+refs/heads/$tete:refs/remotes/origin/$tete" || sortir 5 "branche de #$n illisible"
  if [ "$base" = develop ]; then
    motif=$(base_avec_cible "$sha" develop) && rc=0 || rc=$?
    case $rc in
      0) ;;
      1) log "#$n écartée : $motif"; continue ;;
      *) sortir 5 "bases communes de #$n avec develop illisibles sur cette machine (git en échec) : reprise" ;;
    esac
  fi
  passage=$(passage_de "$n") || sortir 5 "commentaires de #$n illisibles"
  mig='[]'
  [ -z "$dossier_migrations" ] ||
    mig=$(git diff --name-only --diff-filter=A "origin/develop...$sha" -- "$dossier_migrations" | jq -Rsc 'split("\n") | map(select(. != ""))')
  ci=$(awk -F '\t' -v n="$n" '$1 == n { print $2 }' <<<"$etats")
  candidates=$(jq -c --argjson a "$candidates" --argjson n "$n" --arg ci "${ci:-absente}" --arg base "$base" --arg tete "$tete" --arg passage "$passage" \
    --argjson mig "$mig" '$a + [{numero: $n, base: $base, tete: $tete, ci: $ci, passage: (if $passage == "" then null else $passage end),
      sousPr: ($base | startswith("sujet/")), livraison: ($tete | startswith("sujet/")), migrations: $mig}]' <<<'null')
done
etude=$(jq -nc --argjson s "$SEUIL" --argjson c "$candidates" --argjson m "$migrations_develop" \
  '{seuil: $s, candidates: $c, migrationsDevelop: $m}' | node "$MJS" choisir)
jq -r '.ecartees[] | "#\(.numero) écartée : \(.motif)"' <<<"$etude" | while IFS= read -r l; do log "$l"; done
retenues=()
while IFS= read -r n; do retenues+=("$n"); done < <(jq -r '.reunies[]' <<<"$etude")
[ "${#retenues[@]}" -gt "$SEUIL" ] || sortir 7 "${#retenues[@]} PR réunissables, seuil $SEUIL : pas d'intégration"

# Construction : un merge --no-ff par PR, contenu jamais retouché ; seuls les conflits additifs et les index se règlent.
GENERES=$(index_generes_regex)
git switch -q -C capitaine/integration origin/develop
entrees=()
nettoyer() { git switch -q --detach origin/develop; git branch -q -D capitaine/integration 2>/dev/null || true; }
for n in "${retenues[@]}"; do
  # Une PR partie d'une autre, déjà réunie, en annulerait une part sans que son diff contre develop le montre.
  sans_commit_du_lot "origin/${TETE[$n]}" HEAD && rc=0 || rc=$?
  case $rc in
    0) ;;
    1) log "#$n écartée : partage avec une PR déjà réunie des commits absents de develop (elle reste dans la file et passera seule)"; continue ;;
    *) nettoyer || true; sortir 5 "commits communs de #$n et de l'intégration illisibles sur cette machine (git en échec) : reprise" ;;
  esac
  if git -c merge.conflictStyle=diff3 merge -q --no-ff --no-edit "origin/${TETE[$n]}" >/dev/null 2>&1; then
    entrees+=("$n"); log "#$n entrée"; continue
  fi
  conflits=$(git diff --name-only --diff-filter=U)
  motif=''
  [ -n "$conflits" ] || motif="merge refusé par un hook git"
  while IFS= read -r f; do
    [ -n "$f" ] && [ -z "$motif" ] || continue
    if grep -Eq "$GENERES" <<<"$f"; then git checkout -q --theirs -- "$f"
    elif additif "$f" && node "$MJS" resoudre "$f"; then :
    else motif="conflit non additif sur $f"; fi
  done <<<"$conflits"
  if [ -z "$motif" ]; then
    # shellcheck disable=SC2086
    git add -- $conflits && jouer_ou_dire "git commit -q --no-edit" || motif="commit de merge refusé par un hook git"
  fi
  if [ -n "$motif" ]; then
    annuler_fusion
    log "#$n écartée : $motif (elle reste dans la file et passera seule)"
  else
    entrees+=("$n"); log "#$n entrée (conflit additif résolu : $(tr '\n' ' ' <<<"$conflits"))"
  fi
done
if [ "${#entrees[@]}" -le "$SEUIL" ]; then nettoyer; sortir 7 "${#entrees[@]} PR entrées, seuil $SEUIL : pas d'intégration"; fi
regenerer_index || { nettoyer; sortir 3 "régénération des index en échec"; }
git diff --cached --quiet || jouer_ou_dire "git commit -q -m 'chore: régénère les index de l'\''intégration'" ||
  { nettoyer; sortir 3 "commit des index refusé"; }

# Verrou du passage (`prendre_passage`, celui de passer.sh) sur chaque PR entrée, avant toute écriture : ni un autre
# capitaine ni passer.sh ne la prend pendant la réunion ; tenue ailleurs, ou sommet bougé, rien n'est écrit (reprise).
VERROUS=()
lacher_verrous() {
  local v
  for v in ${VERROUS[@]+"${VERROUS[@]}"}; do
    PASSAGE_PR=${v%%:*} PASSAGE_COMMENTAIRE=${v#*:} PASSAGE_ANCIENS='' PASSAGE_POSE_LANCEE=''
    finir_passage || true
  done
  VERROUS=()
}
trap 'lacher_verrous' EXIT
for n in "${entrees[@]}"; do
  prendre_passage "$n" && rc=0 || rc=$?
  [ "$rc" = 0 ] || { nettoyer; sortir 5 "#$n : verrou du passage non pris (${PASSAGE_MOTIF:-sortie $rc}) : reprise"; }
  VERROUS+=("$n:$PASSAGE_COMMENTAIRE")
  s=$(pr_sommet "$n") || { nettoyer; sortir 5 "#$n illisible"; }
  [ "$s" = "${SOMMET[$n]}" ] || { nettoyer; sortir 5 "#$n a bougé pendant la construction : reprise"; }
done

BRANCHE="integration/$(date -u +%Y%m%d-%H%M)"
pousser "HEAD:refs/heads/$BRANCHE" "$BRANCHE" "" || { nettoyer; sortir 3 "push de $BRANCHE refusé"; }
liste=$(for n in "${entrees[@]}"; do printf -- '- #%s %s\n' "$n" "${TITRE[$n]}"; done)
membres=$(for n in "${entrees[@]}"; do printf '%s:%s:%s ' "$n" "${SOMMET[$n]}" "${TETE[$n]}"; done)
section=$(for n in "${entrees[@]}"; do jq -nc --argjson n "$n" --arg t "${TITRE[$n]}" --arg s "${SOMMET[$n]}" '{numero: $n, titre: $t, sommet: $s}'; done |
  jq -sc '{prs: .}' | node "$MJS" section)
corps=$(printf "PR d'intégration du capitaine : %s PR prêtes réunies, une seule CI.\n\n%s\n\n%s\n\n<!-- %s %s-->\n" \
  "${#entrees[@]}" "$liste" "$section" "$MARQUE_MEMBRES" "$membres")
titre="chore: intégration de ${#entrees[@]} PR prêtes ($(printf '#%s, ' "${entrees[@]}" | sed 's/, $//'))"
L=$(gh api -X POST "$DEPOT/pulls" -f title="$titre" -f head="$BRANCHE" -f base=develop -f body="$corps" --jq .number </dev/null) ||
  { nettoyer; sortir 3 "PR d'intégration refusée"; }
poser_label "$L" à-fusionner || log "#$L : étiquette à-fusionner non posée, à poser à la main"
for n in "${entrees[@]}"; do
  retirer_label "$n" à-fusionner
  commenter "$n" "Réunie dans la PR d'intégration #$L (commit de merge, contenu inchangé). Cette PR est fermée : **ne plus pousser sur \`${TETE[$n]}\`**. Si la CI de l'intégration la désigne, elle sera rouverte et renvoyée avec le motif. <!-- integration-capitaine #$L -->" || true
  fermer "$n" || log "#$n : fermeture refusée, à fermer à la main"
  log "PRÉVENIR #$n (branche ${TETE[$n]}) : réunie dans #$L, ne plus pousser"
done
nettoyer
sortir 0 "OUVERTE #$L ($BRANCHE) : ${entrees[*]}"
