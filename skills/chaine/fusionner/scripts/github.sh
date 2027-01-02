#!/usr/bin/env bash
# =============================================================================
# Appels GitHub du capitaine de fusion (skill /fusionner), sourcé par les autres scripts.
#
# Tout passe par l'API REST (`gh api`), une lecture exceptée (skill /fusionner, « Appels GitHub : REST seulement »),
# jamais par `gh pr …` : ces commandes passent par
# GraphQL, que GitHub refuse depuis les sessions Claude Code dans le cloud (403). En REST,
# la même skill tourne en local comme dans le cloud. `{owner}/{repo}` est résolu par `gh`
# depuis le remote `origin`.
# =============================================================================
DEPOT='repos/{owner}/{repo}'
# Tout script de la chaîne qui appelle le binaire jq source ce fichier : la garde est ici, une seule fois.
command -v jq >/dev/null || { echo "ARRÊT : jq est requis par les scripts de la chaîne : sudo apt install jq (ou brew install jq)" >&2; exit 69; }
# Identifiants de la convention `tickets` (SPEC_ALL_SOC-1, SPEC_ALL_SOC-1.03 ; `spec-all-soc-1-03` dans
# une branche) : la grammaire (type, contexte, trigramme) ne s'écrit pas en shell. Lire un identifiant
# dans un titre de PR, une branche ou un nom de fichier passe par identifiant.mjs, à côté de ce
# fichier, qui importe `scripts/docs/identifiants.mjs` (commandes : son en-tête). Le shell ne fait que
# Renvois d'une PR (A-10) : chaque commentaire de renvoyer.sh porte cette marque, invisible (un
# commentaire HTML). Le compte se lit sur la PR elle-même : aucun label nouveau. Seuls comptent les
# commentaires du compte qui tient le capitaine (`gh api user`, lu une fois : file.sh le garde dans
# LOGIN_CAPITAINE, `?` s'il est illisible) : la marque recopiée par un autre compte ne met pas la PR
# en attente d'un humain.
MARQUE_RENVOI='<!-- renvoi-capitaine -->'
unset LOGIN_CAPITAINE # posé par file.sh après ce fichier, jamais hérité de l'environnement
# Login GitHub bien formé (utilisateur ou `app[bot]`) : seul un login de cette forme entre dans le filtre jq.
login_valide() { [[ "${1:-}" =~ ^[A-Za-z0-9][A-Za-z0-9-]*(\[bot\])?$ ]]; }
# Commentaires illisibles : 0 sur la sortie, dit sur la sortie d'erreur (un seul nombre, jamais deux).
# Compte du capitaine illisible : le plafond (la PR attend un humain), dit sur la sortie d'erreur ;
# le frein des renvois ne se lâche jamais faute de savoir qui renvoie.
renvois_de() {
  local lus login=${LOGIN_CAPITAINE:-}
  [ -n "$login" ] || login=$(gh api user --jq .login 2>/dev/null) || login=''
  if ! login_valide "$login"; then
    [ -n "${LOGIN_CAPITAINE:-}" ] ||
      echo "renvois de #$1 : compte du capitaine illisible (gh api user), compté au plafond : la PR attend un humain" >&2
    plafond_renvois
    return
  fi
  if lus=$(lire_github "$DEPOT/issues/$1/comments?per_page=100" --paginate) &&
    lus=$(jq -s --arg login "$login" '[.[][] | select(.user.login == $login and (.body | contains("<!-- renvoi-capitaine -->")))] | length' <<<"$lus"); then
    printf '%s\n' "$lus"
  else
    echo "renvois de #$1 : commentaires illisibles, compte 0" >&2
    echo 0
  fi
}
# Plafond de renvois (`plafonds.renvoisParPR` de .claude/chaine.json : l'arbre de travail, sinon
# origin/develop). Sans contrat ou sans clé : 3. Contrat mal formé : 3 aussi, dit sur la sortie d'erreur
# (la file du capitaine ne tombe jamais pour un contrat).
plafond_renvois() {
  local v contrat
  contrat=$(cat .claude/chaine.json 2>/dev/null || git show origin/develop:.claude/chaine.json 2>/dev/null || echo '{}')
  if v=$(jq -er '.plafonds.renvoisParPR // 3' <<<"$contrat" 2>/dev/null) && [[ "$v" =~ ^[1-9][0-9]*$ ]]; then
    echo "$v"
  else
    echo "plafond de renvois : .claude/chaine.json illisible ou plafonds.renvoisParPR mal formé, valeur par défaut 3" >&2
    echo 3
  fi
}
# retirer l'index `.NN` d'un identifiant déjà lu et chercher un fichier par son identifiant littéral.
IDENTIFIANT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/identifiant.mjs"
identifiant() { node "$IDENTIFIANT" "$@"; }

# Index générés : liste unique `scripts/docs/index-generes.json` ({ chemin, commande }), lue dans le
# worktree, sinon sur origin/develop (branche partie avant son arrivée). `*` = un segment.
index_json() {
  cat scripts/docs/index-generes.json 2>/dev/null ||
    git show origin/develop:scripts/docs/index-generes.json 2>/dev/null || echo '{"index":[]}'
}
index_generes() { index_json | jq -r '.index[] | if type == "string" then . else .chemin end'; }
# Commandes de régénération, dédoublonnées, dans l'ordre de la liste.
index_commandes() { index_json | jq -r '.index[] | objects | .commande // empty' | awk '!v[$0]++'; }
# Contrôles (`verification`, facultatifs), dédoublonnés, dans l'ordre de la liste.
index_verifications() { index_json | jq -r '.index[] | objects | .verification // empty' | awk '!v[$0]++'; }
# Régénère chaque index par sa commande, joue ensuite les contrôles (une régénération peut en
# nourrir une autre), puis indexe ce qui a changé. Échec = sortie non nulle ; la sortie d'une
# commande ou d'un contrôle en échec part sur stderr, préfixée de sa commande (cas vécu : base
# éteinte, `db:types` échouait sans un mot).
regenerer_index() {
  local c motif
  # Avant toute commande : un index (ou l'un de ses dossiers) en lien symbolique ferait écrire la commande à
  # travers lui, hors du dépôt ou dans un autre fichier.
  if ! motif=$(liens_sur_index); then
    printf '%s\n' "$motif" >&2
    return 1
  fi
  while IFS= read -r c; do
    [ -n "$c" ] || continue
    jouer_ou_dire "$c" || return 1
  done < <(index_commandes)
  while IFS= read -r c; do
    [ -n "$c" ] || continue
    jouer_ou_dire "$c" || return 1
  done < <(index_verifications)
  ajouter_index
}
# URL à identifiants (`scheme://utilisateur[:jeton]@hôte…`) masquée dans un texte lu sur l'entrée standard :
# `scheme://***@hôte…`. Toute sortie de git ou d'un hook que les scripts du capitaine relaient (sortie d'erreur,
# journal, commentaire de PR) passe par ici (A-42) : un jeton d'un remote ou d'un hook distant n'y paraît jamais.
masquer_url() { sed -E 's#://[^/@[:space:]]*@#://***@#g'; }
# Joue `git <args>`, sa sortie d'erreur passée par masquer_url, sa sortie standard telle quelle ; rend le code de git.
git_masque() {
  { git "$@" 2>&1 1>&3 3>&- | masquer_url >&2; return "${PIPESTATUS[0]}"; } 3>&1
}
# Joue une commande ; en échec, sa sortie (masquée) part sur stderr, chaque ligne préfixée de la commande.
# SORTIE_JOUEE garde la sortie masquée de la dernière commande jouée, que `pousser` classe.
SORTIE_JOUEE=''
jouer_ou_dire() {
  local l sortie rc=0
  sortie=$(sh -c "$1" 2>&1) || rc=$?
  SORTIE_JOUEE=$(printf '%s\n' "$sortie" | masquer_url)
  [ "$rc" != 0 ] || return 0
  while IFS= read -r l; do printf '[%s] %s\n' "$1" "$l" >&2; done <<<"$SORTIE_JOUEE"
  return 1
}
# Pousse `<refspec>` sous les hooks git, jamais en les sautant. `<branche>` est la branche distante
# visée, `<avant>` son sommet lu avant le push (vide pour une branche à créer). La sortie de ce push
# part sur stderr, masquée, chaque ligne préfixée de la commande. Sorties :
#   0 poussé ;
#   5 la branche a bougé, ou le distant ne répond pas à la relecture ;
#   3 refusé par le hook pre-push : la trace de husky 9 (`husky - pre-push script failed (code N)`, écrite par
#     `.husky/_/h`, en début de ligne : jamais un « remote: » du distant) est dans la sortie de CE push ; la PR
#     est à corriger ;
#   4 tout autre refus (règle du dépôt, droit, proxy, coupure, hook sans husky) : échec fermé, jamais un renvoi.
pousser() {
  local refspec=$1 branche=$2 avant=${3:-} apres
  jouer_ou_dire "git push -q origin $(printf '%q' "$refspec")" && return 0
  apres=$(git ls-remote origin "refs/heads/$branche" 2>/dev/null) || return 5
  apres=${apres%%[[:space:]]*}
  [ "$apres" = "$avant" ] || return 5
  # Une fin de ligne CRLF (hook écrit sous Windows) reste une trace.
  if grep -qE $'^husky - pre-push script failed \\(code [0-9]+\\)\r?$' <<<"$SORTIE_JOUEE"; then
    echo "push refusé par le hook pre-push : sortie ci-dessus ; corriger, jamais en sautant le hook" >&2
    return 3
  fi
  echo "push refusé par le distant (ou échec sans trace du hook pre-push) : sortie ci-dessus" >&2
  return 4
}
# Après un `git merge` ou un `git commit` refusé (hook, fichier non suivi écrasé) : rend l'arbre comme
# avant la fusion — `git merge --abort` si elle est en cours, sinon `git reset -q --hard`.
annuler_fusion() {
  if git rev-parse -q --verify MERGE_HEAD >/dev/null; then git merge --abort; else git reset -q --hard; fi
}
# Les mêmes en expression régulière pour `grep -E` (un chemin par ligne).
index_generes_regex() {
  index_generes | jq -Rrs 'split("\n") | map(select(. != "") | gsub("\\."; "\\.") | gsub("\\*"; "[^/]+"))
    | "^(" + join("|") + ")$"'
}
# Règle d'ascendance (skill `fusionner`, « La règle d'ascendance ») : `<testé>` a-t-il été testé sur l'état de `<cible>` ?
# Une seule fonction pour passer.sh (vers develop) et sujet.sh (vers un sujet) : deux copies de la règle avaient
# divergé, et des PR en retard sur leur cible sont entrées sans que leur combinaison avec elle soit jamais testée
# (un projet, 2026-11-18). Aucune exception pour la documentation : une PR en retard est mise à jour et retestée (une
# sous-PR exceptée, sous l'ascendance documentaire qu'un projet règle : `delta_documentaire`, ci-dessous).
# Ligne 1, le verdict :
#   à-jour         <cible> est ancêtre de <testé> : la fusion porte l'arbre testé ;
#   retard         sinon, et `git merge-tree --write-tree` (git ≥ 2.38) fusionne sans conflit ;
#   conflit-index  conflit limité aux index générés déclarés dans `scripts/docs/index-generes.json` de <cible>
#                  (jamais l'arbre de travail : la liste de la PR ne décide pas) ;
#   conflit        tout autre conflit.
# Pour un conflit, puis les fichiers en conflit, un par ligne. Sortie 0 avec un verdict ; 1 si elle ne peut pas
# conclure (réf absente, git ou liste en échec), motif sur la sortie d'erreur : jamais un `à-jour` par défaut.
ascendance() {
  local teste=${1:-} cible=${2:-} rc sortie fichiers liste regex hors
  if ! git rev-parse -q --verify "$teste^{commit}" >/dev/null 2>&1 || ! git rev-parse -q --verify "$cible^{commit}" >/dev/null 2>&1; then
    echo "ascendance : « $teste » ou « $cible » introuvable" >&2
    return 1
  fi
  git merge-base --is-ancestor "$cible" "$teste" && rc=0 || rc=$?
  case $rc in
    0) echo à-jour; return 0 ;;
    1) ;;
    *) echo "ascendance : git merge-base --is-ancestor en échec ($rc)" >&2; return 1 ;;
  esac
  sortie=$(git -c core.quotePath=false merge-tree --write-tree --name-only --no-messages "$teste" "$cible" 2>&1) && rc=0 || rc=$?
  case $rc in
    0) echo retard; return 0 ;;
    1) ;;
    *) printf 'ascendance : git merge-tree --write-tree en échec (git ≥ 2.38 requis) : %s\n' "$sortie" >&2; return 1 ;;
  esac
  fichiers=$(sed -n '2,$p' <<<"$sortie" | sed '/^$/d' | sort -u)
  [ -n "$fichiers" ] || { echo "ascendance : conflit sans fichier en conflit, illisible" >&2; return 1; }
  if git cat-file -e "$cible:scripts/docs/index-generes.json" 2>/dev/null; then
    liste=$(git show "$cible:scripts/docs/index-generes.json") || { echo "ascendance : liste des index générés de $cible illisible" >&2; return 1; }
  else
    liste='{"index":[]}'
  fi
  regex=$(jq -r '.index[] | if type == "string" then . else .chemin end' <<<"$liste" 2>/dev/null |
    jq -Rrs 'split("\n") | map(select(. != "") | gsub("\\."; "\\.") | gsub("\\*"; "[^/]+")) | "^(" + join("|") + ")$"') &&
    [ -n "$regex" ] || { echo "ascendance : liste des index générés de $cible illisible" >&2; return 1; }
  hors=$(grep -Ev "$regex" <<<"$fichiers" || true)
  if [ -z "$hors" ]; then echo conflit-index; else echo conflit; fi
  printf '%s\n' "$fichiers"
}

# Ascendance documentaire (skill `fusionner`, « Ascendance documentaire ») : un réglage du projet, désactivé par défaut,
# la clé facultative `ascendanceDocumentaire` de `.claude/chaine.json`, lue sur origin/develop seulement (une PR ne s'accorde
# pas elle-même la dispense, et un sujet ne la change pas pour ses sous-PR). Sa forme : un objet, `chemins` (motifs de
# `cheminsSensibles` : `**/` des dossiers facultatifs, `**` tout, `*` un segment, `/` final un dossier ; sans casse),
# `exclus` (mêmes motifs, toujours refusés, avec ou sans `chemins`), `commande` (une commande du projet, jouée dans un
# worktree détaché d'origin/develop, jamais dans l'arbre du capitaine, qui peut porter la branche d'une PR :
# `jouer_dans_worktree` ; la liste du delta sur l'entrée standard, un chemin par ligne, et `ASCENDANCE_BASE`,
# `ASCENDANCE_CIBLE`, `ASCENDANCE_TESTE` en variables : 0 documentaire, 1 non, autre illisible) ; au moins `chemins` ou
# `commande`, les deux s'ajoutent (un fichier doit passer l'un et l'autre). Aucune autre clé. Écartés d'office, quel que
# soit le réglage : `FICHIERS_JAMAIS_DOCUMENTAIRES` (manifestes, verrou des dépendances, configuration d'outils).
# `delta_documentaire <testé> <cible>` : ce que <cible> apporte depuis son unique base de fusion avec <testé> n'est-il
# que de la documentation ? Ligne 1, le verdict :
#   désactivée            contrat ou clé absents ;
#   documentaire          puis chaque fichier du delta, un par ligne ;
#   non : <motif>         le delta porte autre chose (un fichier hors des chemins ou sous les exclus, refusé par la
#                         commande, un index généré de develop ou de la cible, un chemin sensible de l'un ou de l'autre,
#                         le contrat ou la liste des index, un fichier d'outillage, un fichier qui n'est pas ordinaire,
#                         un chemin à caractère de contrôle, `"` ou `\`, ou un fichier que <testé> touche aussi),
#                         ou plusieurs bases de fusion ;
#   illisible : <motif>   réglage mal formé, contrat ou liste illisibles, git ou commande en échec.
# Sortie toujours 0 : seul `documentaire` dispense d'une mise à jour ; tout le reste garde la règle d'ascendance.
FICHIERS_JAMAIS_DOCUMENTAIRES='["**/package.json", "pnpm-lock.yaml", "pnpm-workspace.yaml", "**/.npmrc", "**/.pnpmfile.cjs", "**/.prettierrc*", "**/.prettierignore", "**/*.config.*", "**/tsconfig*.json", "**/.gitattributes", ".gitmodules", "**/.gitignore", ".nvmrc", ".node-version", "turbo.json", "**/.eslintrc*", "**/biome.json", "**/.env*", "**/.babelrc*", "**/vitest.workspace.*"]'
# `jouer_dans_worktree <commit> <commande>` : la commande dans un worktree détaché de <commit>, l'entrée standard
# transmise, sous les hooks git du projet, les dépendances du worktree du capitaine liées (`node_modules` de la racine, s'il existe,
# installé sur la branche que porte ce worktree : la commande et le gate ne lisent que des dépendances stables) ; le worktree retiré à la
# sortie. Rend le code de la commande, 125 si le worktree ne se crée pas. Aucune trappe : celle du verrou du passage
# reste la seule, et `git worktree prune` rattrape un worktree laissé par un signal.
jouer_dans_worktree() {
  local commit=$1 commande=$2 dossier racine outils rc=0
  racine=$(git rev-parse --show-toplevel) || return 125
  dossier=$(mktemp -d)
  # Sous les hooks du projet, comme le gate de `sujet.sh carte` : un post-checkout qui refuse fait 125, et l'appelant
  # retombe sur la règle d'ascendance.
  git worktree add -q --detach "$dossier/w" "$commit" >/dev/null 2>&1 || { rm -rf "$dossier"; return 125; }
  [ ! -d "$racine/node_modules" ] || [ -e "$dossier/w/node_modules" ] || ln -s "$racine/node_modules" "$dossier/w/node_modules"
  # Le dossier du paquet installé à part (`paquet.dossier` du contrat de <commit>), lié de même.
  outils=$(jq -r '.paquet.dossier? // "" | strings | select(test("^[A-Za-z0-9_][A-Za-z0-9._-]*$"))' "$dossier/w/.claude/chaine.json" 2>/dev/null) || outils=''
  [ -z "$outils" ] || [ ! -d "$racine/$outils/node_modules" ] || [ ! -d "$dossier/w/$outils" ] || [ -L "$dossier/w/$outils" ] || [ -e "$dossier/w/$outils/node_modules" ] ||
    ln -s "$racine/$outils/node_modules" "$dossier/w/$outils/node_modules"
  (cd "$dossier/w" && env -u PROJET_RACINE bash -c "$commande") || rc=$?
  git worktree remove --force "$dossier/w" >/dev/null 2>&1 || true
  rm -rf "$dossier"
  git worktree prune 2>/dev/null || true
  return "$rc"
}
delta_documentaire() {
  local teste=${1:-} cible=${2:-} contrat reglage motif bases base brut pr contrats listes commande rc erreur verdict
  contrat=$(git show origin/develop:.claude/chaine.json 2>/dev/null) || { echo désactivée; return 0; }
  reglage=$(jq -c 'if type == "object" and has("ascendanceDocumentaire") then .ascendanceDocumentaire else "∅" end' <<<"$contrat" 2>/dev/null) ||
    { echo "illisible : .claude/chaine.json d'origin/develop n'est pas du JSON"; return 0; }
  [ "$reglage" != '"∅"' ] || { echo désactivée; return 0; }
  motif=$(jq -r 'def motifs(f): (f | type) == "array" and (f | all(type == "string" and . != "" and (explode | all(. >= 32 and . != 127))));
    if type != "object" then "ascendanceDocumentaire n'"'"'est pas un objet"
    elif (keys - ["chemins", "exclus", "commande"]) != [] then "clé inconnue : " + ((keys - ["chemins", "exclus", "commande"]) | join(", "))
    elif has("chemins") and ((motifs(.chemins) | not) or (.chemins | length) == 0) then "chemins : une liste non vide de motifs textuels"
    elif has("exclus") and (motifs(.exclus) | not) then "exclus : une liste de motifs textuels"
    elif has("commande") and ((.commande | type) != "string" or .commande == "") then "commande : une chaîne non vide"
    elif (has("chemins") or has("commande")) | not then "ni chemins ni commande"
    else "" end' <<<"$reglage")
  [ -z "$motif" ] || { echo "illisible : $motif"; return 0; }
  git rev-parse -q --verify "$teste^{commit}" >/dev/null 2>&1 && git rev-parse -q --verify "$cible^{commit}" >/dev/null 2>&1 ||
    { echo "illisible : « $teste » ou « $cible » introuvable"; return 0; }
  bases=$(git merge-base --all "$teste" "$cible" 2>/dev/null) || { echo "illisible : git merge-base en échec"; return 0; }
  [ "$(grep -c . <<<"$bases")" -eq 1 ] || { echo "non : plusieurs bases de fusion"; return 0; }
  base=$bases
  # Le delta, en `--raw -z` : modes et chemins, sans détection des renommages (une suppression ne se cache pas).
  brut=$(git diff --raw -z --no-renames --no-abbrev --ignore-submodules=none --no-ext-diff "$base" "$cible" | jq -Rsc 'split("\u0000") | .[:-1]') ||
    { echo "illisible : git diff du delta en échec"; return 0; }
  pr=$(git diff --name-only -z --no-renames --ignore-submodules=none "$base" "$teste" | jq -Rsc 'split("\u0000") | map(select(. != ""))') ||
    { echo "illisible : git diff de la sous-PR en échec"; return 0; }
  # Contrats et listes d'index : de develop et de la cible ; absents, vides ; présents et illisibles, illisible.
  json_sur_ref() { if git cat-file -e "$1:$2" 2>/dev/null; then git show "$1:$2" | jq -c . 2>/dev/null; else echo '{}'; fi; }
  contrats=$(jq -sc . <(json_sur_ref origin/develop .claude/chaine.json) <(json_sur_ref "$cible" .claude/chaine.json)) &&
    [ "$(jq length <<<"$contrats")" = 2 ] || { echo "illisible : .claude/chaine.json de la cible illisible"; return 0; }
  listes=$(jq -sc . <(json_sur_ref origin/develop scripts/docs/index-generes.json) <(json_sur_ref "$cible" scripts/docs/index-generes.json)) &&
    [ "$(jq length <<<"$listes")" = 2 ] || { echo "illisible : liste des index générés illisible"; return 0; }
  verdict=$(jq -nr --argjson jamais "$FICHIERS_JAMAIS_DOCUMENTAIRES" --argjson brut "$brut" --argjson pr "$pr" --argjson reglage "$reglage" --argjson contrats "$contrats" --argjson listes "$listes" '
    # `regexDuMotif` du gate `tickets` (chemins-sensibles.mjs) : la syntaxe de `cheminsSensibles`.
    def regex_du_motif: (if endswith("/") then . + "**" else . end)
      | [scan("\\*\\*/|\\*\\*|\\*|[.+?^${}()|\\[\\]\\\\]|[^*.+?^${}()|\\[\\]\\\\]+")]
      | map(if . == "**/" then "(?:.*/)?" elif . == "**" then ".*" elif . == "*" then "[^/]*"
            elif test("^[.+?^${}()|\\[\\]\\\\]$") then "\\" + . else . end)
      | "^" + join("") + "$";
    def touche($motifs): . as $f | any($motifs[]; . as $m | $f | test($m | regex_du_motif; "ip"));
    # La syntaxe de `index_generes_regex` (`*` un segment non vide), chaque autre caractère spécial échappé.
    def index_regex: [scan("\\*|[.+?^${}()|\\[\\]\\\\]|[^*.+?^${}()|\\[\\]\\\\]+")]
      | map(if . == "*" then "[^/]+" elif test("^[.+?^${}()|\\[\\]\\\\]$") then "\\" + . else . end) | "^" + join("") + "$";
    def chemins_index: [$listes[] | (.index // [])[]? | if type == "string" then . elif type == "object" then (.chemin // empty) else empty end | select(type == "string")];
    ([range(0; $brut | length; 2) as $i | { meta: $brut[$i], chemin: $brut[$i + 1] }]) as $delta
    | [$contrats[] | (.cheminsSensibles // [])[]? | select(type == "string" and . != "")] as $sensibles
    | chemins_index as $index
    | ($reglage.exclus // []) as $exclus
    | if ($delta | length) == 0 then "non : la cible n'"'"'apporte rien"
      else [$delta[] | .chemin as $f | (.meta | ltrimstr(":") | split(" ")) as $m
        | if ($f | explode | any(. < 32 or . == 127 or . == 34 or . == 92)) then "\($f | @json) : chemin à caractère de contrôle, guillemet ou barre oblique inverse"
          elif ([$m[0], $m[1]] | all(. == "100644" or . == "000000")) | not then "\($f) n'"'"'est pas un fichier ordinaire"
          elif $f == ".claude/chaine.json" or $f == "scripts/docs/index-generes.json" then "\($f) gouverne la chaîne"
          elif any($index[]; . as $i | $f | test($i | index_regex)) then "\($f) est un index généré"
          elif $f | touche($sensibles) then "\($f) est un chemin sensible"
          elif $f | touche($jamais) then "\($f) est un fichier d'"'"'outillage"
          elif ($pr | index([$f])) != null then "\($f) est touché aussi par la sous-PR"
          elif ($f | touche($exclus)) or (($reglage | has("chemins")) and ($f | touche($reglage.chemins) | not)) then "\($f) n'"'"'est pas un chemin documentaire"
          else empty end] as $refus
        | if ($refus | length) > 0 then "non : " + ($refus | join(" ; "))
          else "documentaire\n" + ([$delta[].chemin] | join("\n")) end
      end') || { echo "illisible : classement du delta en échec"; return 0; }
  if [ "${verdict%%$'\n'*}" = documentaire ] && commande=$(jq -r '.commande // ""' <<<"$reglage") && [ -n "$commande" ]; then
    erreur=$(mktemp)
    (export ASCENDANCE_BASE=$base ASCENDANCE_CIBLE=$(git rev-parse "$cible") ASCENDANCE_TESTE=$(git rev-parse "$teste")
      jouer_dans_worktree origin/develop "$commande" <<<"$(sed -n '2,$p' <<<"$verdict")" >/dev/null 2>"$erreur") && rc=0 || rc=$?
    [ "$rc" != 125 ] || { rm -f "$erreur"; echo "illisible : worktree d'origin/develop impossible pour la commande du projet"; return 0; }
    motif=$({ grep . "$erreur" || true; } | tail -n 1 | masquer_url)
    rm -f "$erreur"
    case $rc in
      0) ;;
      1) echo "non : la commande du projet refuse le delta${motif:+ ($motif)}"; return 0 ;;
      *) echo "illisible : la commande du projet sort en $rc${motif:+ ($motif)}"; return 0 ;;
    esac
  fi
  printf '%s\n' "$verdict"
}

# Contrôle 12 en ascendance documentaire : `arbre_documentaire <testé> <squash>`, sortie 0 si l'arbre du squash est
# l'arbre testé plus le seul delta documentaire du sujet où il est entré (son premier parent, la cible telle que GitHub
# l'a prise) : ce delta est encore `documentaire` (`delta_documentaire`, commande comprise) ; l'arbre du squash est, sha
# pour sha, celui de `git merge-tree --write-tree <testé> <parent>` (sans conflit : aucun fichier commun) ; chaque
# fichier qui diffère entre le testé et le squash en fait partie, et chaque fichier du delta porte au squash le blob et
# le mode de la cible, vérifiés un à un. Sinon 1, le motif sur la sortie standard. Le gate `tickets` de la combinaison
# se rejoue à part (`sujet.sh`).
arbre_documentaire() {
  local teste=$1 squash=$2 parent verdict delta ecart attendu f
  parent=$(git rev-parse -q --verify "$squash^1^{commit}" 2>/dev/null) || { echo "premier parent du squash introuvable"; return 1; }
  verdict=$(delta_documentaire "$teste" "$parent")
  [ "${verdict%%$'\n'*}" = documentaire ] || { echo "delta du sujet pris par GitHub : ${verdict%%$'\n'*}"; return 1; }
  delta=$(sed -n '2,$p' <<<"$verdict")
  attendu=$(git merge-tree --write-tree --no-messages "$teste" "$parent" 2>/dev/null | sed -n 1p) && [ -n "$attendu" ] ||
    { echo "combinaison du testé et du sujet illisible ou en conflit"; return 1; }
  [ "$attendu" = "$(git rev-parse "$squash^{tree}")" ] || { echo "arbre du squash ≠ combinaison du testé et du sujet ($attendu)"; return 1; }
  ecart=$(git diff -z --no-renames --ignore-submodules=none --name-only "$teste" "$squash" | tr '\0' '\n') || { echo "diff du testé au squash illisible"; return 1; }
  while IFS= read -r f; do
    [ -n "$f" ] || continue
    grep -qxF -- "$f" <<<"$delta" || { echo "$f diffère du testé hors du delta documentaire"; return 1; }
  done <<<"$ecart"
  while IFS= read -r f; do
    [ "$(GIT_LITERAL_PATHSPECS=1 git ls-tree "$squash" -- "$f")" = "$(GIT_LITERAL_PATHSPECS=1 git ls-tree "$parent" -- "$f")" ] ||
      { echo "$f : le squash ne porte pas la version du sujet"; return 1; }
  done <<<"$delta"
  printf '%s\n' "$delta"
}

# Fusion sans effet (skill `fusionner`, « Fusion sans effet ») : un hook du projet garde un fichier (une migration
# exigée sur `schema.prisma`, par exemple) ; quand une fusion jouée par le capitaine ne lui apporte que des lignes
# sans effet, son commit porte la mention que le hook attend. `mentions_de_fusion <réf>`, appelée avant la fusion
# de <réf> dans HEAD, écrit une mention par ligne sur la sortie standard. Le contrat (`fusionsSansEffet` de
# `.claude/chaine.json`) se lit sur origin/develop, jamais dans l'arbre de travail : une PR ne s'accorde pas
# elle-même une mention. Le diff va de HEAD à l'arbre de la fusion (`git merge-tree`, git ≥ 2.38) ; ses lignes
# ajoutées ou retirées, lues après le premier `@@` (un en-tête se coupe par sa position, jamais par son texte),
# doivent toutes correspondre en entier à `lignesSansEffet` (`grep -xE`). Changement réel, entrée mal formée, arbre
# illisible : aucune mention, le motif sur la sortie d'erreur ; contrat absent, illisible ou sans la clé : rien, en
# silence. Sortie toujours 0 : la fonction n'arrête jamais une fusion, les hooks du projet jugent le commit.
mentions_de_fusion() {
  local ref=${1:-} contrat nombre i motif fichier expr mention arbre='' diff lignes rc trouvees=''
  contrat=$(git show origin/develop:.claude/chaine.json 2>/dev/null) || return 0
  nombre=$(jq -r 'if type != "object" or (has("fusionsSansEffet") | not) then 0
    elif (.fusionsSansEffet | type) == "array" then .fusionsSansEffet | length else "pas une liste" end' <<<"$contrat" 2>/dev/null) || return 0
  if [ "$nombre" = "pas une liste" ]; then
    echo "fusion sans mention : fusionsSansEffet n'est pas une liste (contrat d'origin/develop)" >&2
    return 0
  fi
  for ((i = 0; i < nombre; i++)); do
    # Le motif d'une entrée mal formée, vide pour une entrée bien formée. Un caractère de contrôle (fin de ligne
    # comprise) n'entre ni dans un chemin, ni dans une expression (`grep -E` en ferait plusieurs), ni dans une mention.
    motif=$(jq -r --argjson i "$i" '.fusionsSansEffet[$i] as $e
      | def texte(f): ($e | f | type) == "string" and ($e | f) != "";
      def controle(f): $e | f | explode | any(. < 32 or . == 127);
      if ($e | type) != "object" then "entrée qui n'"'"'est pas un objet"
      elif texte(.fichier) | not then "fichier manquant, vide ou non textuel"
      elif controle(.fichier) then "fichier à caractère de contrôle"
      elif texte(.lignesSansEffet) | not then "lignesSansEffet manquante, vide ou non textuelle"
      elif controle(.lignesSansEffet) then "lignesSansEffet sur plusieurs lignes ou à caractère de contrôle"
      elif texte(.mention) | not then "mention manquante, vide ou non textuelle"
      elif controle(.mention) then "mention sur plusieurs lignes ou à caractère de contrôle"
      elif $e.mention | startswith("Sujet:") then "mention qui commence par « Sujet: » (sujet_livre la lirait dans develop)"
      elif $e.mention | startswith("Merge pull request") then "mention qui commence par « Merge pull request » (sujet_livre la lirait dans develop)"
      elif $e.mention | startswith("#") then "mention qui commence par « # » (commit.cleanup=strip la retirerait)"
      else "" end' <<<"$contrat" 2>/dev/null) || motif="entrée illisible"
    if [ -z "$motif" ]; then
      fichier=$(jq -r --argjson i "$i" '.fusionsSansEffet[$i].fichier' <<<"$contrat")
      expr=$(jq -r --argjson i "$i" '.fusionsSansEffet[$i].lignesSansEffet' <<<"$contrat")
      mention=$(jq -r --argjson i "$i" '.fusionsSansEffet[$i].mention' <<<"$contrat")
      # L'expression se valide avant usage : `grep -E` sort en 2 sur une expression qu'il refuse.
      grep -qE -- "$expr" </dev/null 2>/dev/null && rc=0 || rc=$?
      [ "$rc" -le 1 ] || motif="expression refusée par grep -E"
    fi
    if [ -n "$motif" ]; then
      printf 'fusionsSansEffet[%s] ignorée : %s\n' "$i" "$motif" >&2
      continue
    fi
    if [ -z "$arbre" ]; then
      # En conflit, `merge-tree` sort en 1 mais donne l'arbre : seuls les fichiers en conflit y portent des marqueurs.
      # `|| true` : sous `pipefail`, la sortie 1 d'un conflit ferait sortir l'appelant (`set -e`) ; l'arbre se vérifie après.
      arbre=$(git merge-tree --write-tree --no-messages HEAD "$ref" 2>/dev/null | sed -n 1p) || true
      if ! git rev-parse -q --verify "$arbre^{tree}" >/dev/null 2>&1; then
        echo "fusion sans mention : arbre de la fusion de « $ref » illisible (git ≥ 2.38 requis) ; les hooks du projet jugent le commit" >&2
        return 0
      fi
    fi
    if ! diff=$(git diff --no-textconv --no-ext-diff --no-color -U0 --no-renames HEAD "$arbre" -- ":(literal)$fichier" 2>/dev/null); then
      printf 'fusion sans mention : diff de %s illisible ; les hooks du projet jugent le commit\n' "$fichier" >&2
      continue
    fi
    lignes=$(sed -n '/^@@/,$p' <<<"$diff" | grep -E '^[-+]' || true)
    [ -n "$lignes" ] || continue
    # Sans tube : `grep -q` sort à la première ligne non conforme, et sous `pipefail` le SIGPIPE de l'écrivain
    # ferait lire « toutes conformes » à l'appelant (passer.sh, sujet.sh).
    lignes=$(sed 's/^.//' <<<"$lignes")
    if grep -qvxE -- "$expr" <<<"$lignes"; then
      printf 'fusion sans mention : %s porte un changement réel (lignes hors de lignesSansEffet) ; les hooks du projet jugent le commit\n' "$fichier" >&2
      continue
    fi
    trouvees+="$mention"$'\n'
  done
  [ -z "$trouvees" ] || printf '%s' "$trouvees" | awk '!vu[$0]++'
  return 0
}
# Fusionne <réf> dans HEAD comme `git merge -q --no-edit <réf>` (suivi de ses options de plus, `--no-ff`), avec les mentions de `mentions_de_fusion` : le
# message par défaut de git (`Merge remote-tracking branch '<réf>' into <branche>`, que commitlint ignore), puis une
# mention par paragraphe. Rend le code et les sorties de `git merge`, sans rien en changer : le chemin de chaque
# appelant (refus de hook, conflits, avance rapide) reste le sien ; en conflit, le message est dans MERGE_MSG, que
# `git commit --no-edit` reprend. Les avis de `mentions_de_fusion` partent sur le descripteur 3 s'il est ouvert
# (l'appelant qui capture la sortie de git l'y relie : `3>&2 2>&1`), sinon sur la sortie d'erreur.
fusionner_avec() {
  local ref=${1:?réf à fusionner} mentions branche m
  local -a messages
  if { true >&3; } 2>/dev/null; then mentions=$(mentions_de_fusion "$ref" 2>&3); else mentions=$(mentions_de_fusion "$ref"); fi
  if [ -z "$mentions" ]; then
    git merge -q --no-edit "${@:2}" "$ref"
    return
  fi
  branche=$(git symbolic-ref -q --short HEAD) || branche=HEAD
  messages=(-m "Merge remote-tracking branch '$ref' into $branche")
  while IFS= read -r m; do messages+=(-m "$m"); done <<<"$mentions"
  git merge -q --no-edit "${@:2}" "${messages[@]}" "$ref"
}

# Ceux qui ont une `commande`, de même : régénérés, donc écrasés à chaque mise à jour. Un index sans
# commande (chaîne nue de la liste) n'est jamais régénéré : `sujet.sh` (PR de mise à jour) et `passer.sh`
# (livraison intermédiaire) ne le dispensent pas sur sa seule place dans la liste.
index_regeneres_regex() {
  index_json | jq -r '.index[] | objects | select((.commande // "") != "") | .chemin' |
    jq -Rrs 'split("\n") | map(select(. != "") | gsub("\\."; "\\.") | gsub("\\*"; "[^/]+")) | "^(" + join("|") + ")$"'
}
# Ceux qui ont une `commande` et sont déclarés par motif (`*`) : leur régénération réécrit les fichiers qu'elle
# produit, sans retirer un fichier en trop sous le motif ni récrire un ancien. `passer.sh` (livraison
# intermédiaire) ne les dispense que sur un contenu déjà connu.
index_regeneres_motifs_regex() {
  index_json | jq -r '.index[] | objects | select((.commande // "") != "" and (.chemin | contains("*"))) | .chemin' |
    jq -Rrs 'split("\n") | map(select(. != "") | gsub("\\."; "\\.") | gsub("\\*"; "[^/]+")) | "^(" + join("|") + ")$"'
}
# Les chemins d'un écart (un par ligne, sur l'entrée standard) entre `<attendu>` et `<sommet>` qui ne sont pas des index
# dispensés, un par ligne : `hors_index_dispenses <attendu> <sommet> <develop> <generes> <regeneres> <motifs>`. Une seule
# règle pour `livraison_intermediaire` (l'arbre d'une livraison) et `commits_hors_sujet` (chacun de ses commits). Un index
# qui a une `commande` est régénéré : dispensé. Un index sans commande ne l'est que si son blob au sommet est celui de
# `<develop>` (la version de develop prise au conflit par la mise à jour) ; absent d'un côté, il diffère. Un index déclaré
# par motif, même avec une `commande`, ne l'est que sur un contenu déjà connu (celui de `<attendu>` ou de `<develop>`) :
# sa régénération ne retire pas un fichier en trop sous le motif.
hors_index_dispenses() {
  local attendu=$1 origine=$2 develop=$3 generes=$4 regeneres=$5 motifs=$6 f a b c
  sed '/^$/d' | while IFS= read -r f; do
    if ! grep -qE "$generes" <<<"$f"; then
      printf '%s\n' "$f"
    elif grep -qE "$motifs" <<<"$f"; then
      a=$(git rev-parse -q --verify "$origine:$f" 2>/dev/null) || a=''
      b=$(git rev-parse -q --verify "$attendu:$f" 2>/dev/null) || b=''
      c=$(git rev-parse -q --verify "$develop:$f" 2>/dev/null) || c=''
      [ -n "$a" ] && { [ "$a" = "$b" ] || [ "$a" = "$c" ]; } || printf '%s\n' "$f"
    elif ! grep -qE "$regeneres" <<<"$f"; then
      a=$(git rev-parse -q --verify "$origine:$f" 2>/dev/null) || a=''
      b=$(git rev-parse -q --verify "$develop:$f" 2>/dev/null) || b=''
      [ -n "$a" ] && [ "$a" = "$b" ] || printf '%s\n' "$f"
    fi
  done
}
# Livraison intermédiaire (`livraison/<nom>-<AAAAMMJJ-HHMM>`) : `livraison_intermediaire <nom> <sommet>`, sortie 0 si
# la tête est prouvée livraison du sujet, 1 sinon. Une seule règle pour passer.sh (après son `git fetch` du sujet) et
# `sujet.sh est-livraison` (le check `pr-titre` du socle, ticket 16) : sur les refs déjà là (origin/develop,
# origin/sujet/<nom>), sans fetch ni appel GitHub ; origin/sujet/<nom> absent, 1.
# Le nom de branche seul ne suffit pas (il dispense de la revue) : `sujet/<nom>` doit exister, et la
# livraison n'apporter qu'un sommet du sujet fusionné avec develop. La contenance du sommet dans le
# sujet ne suffit pas non plus : l'étape 4 pousse sur la livraison sa fusion avec develop, qu'aucun
# sujet ne contient, et au passage suivant (checks rouges relancés, sortie 5) la livraison passait
# pour une PR ordinaire (revue exigée, puis squash). Critère : un ancêtre commun de la tête et du
# sujet, hors de develop, dont la fusion avec le develop que la tête contient donne l'arbre de la
# tête, aux index générés près (`hors_index_dispenses`). Sinon la PR repasse par le chemin ordinaire (revue exigée,
# squash) ; passer.sh a déjà refusé (`commits_hors_sujet`) une livraison qui porte un commit ni du sujet ni de
# l'outillage.
livraison_intermediaire() {
  local nom=$1 origine=$2 d s attendu ecart hors regeneres motifs generes
  git rev-parse -q --verify "refs/remotes/origin/sujet/$nom^{commit}" >/dev/null || return 1
  git rev-parse -q --verify "$origine^{commit}" >/dev/null || return 1
  # Liste des index générés calculée ici, jamais héritée d'un appelant ; illisible : pas une livraison.
  generes=$(index_generes_regex) && [ -n "$generes" ] || return 1
  d=$(git merge-base "$origine" origin/develop) || return 1
  for s in $(git merge-base --all "$origine" "origin/sujet/$nom" 2>/dev/null); do
    ! git merge-base --is-ancestor "$s" origin/develop || continue
    # Arbre de la fusion, même en conflit (sortie 1) : un conflit hors index y laisse ses marqueurs,
    # donc un écart avec la tête.
    attendu=$(git merge-tree --write-tree --no-messages "$s" "$d" 2>/dev/null | sed -n 1p) || true
    [ -n "$attendu" ] || continue
    # Un `git diff` en échec n'est jamais une dispense : on ne conclut que sur un diff lu.
    # Sans détection des renommages : une suppression ne se cache pas derrière un index généré ajouté.
    ecart=$(git -c core.quotePath=false diff --no-renames --name-only "$attendu" "$origine") || continue
    # Liste illisible (fonction absente, jq en échec) : pas une livraison, la revue est exigée.
    regeneres=$(index_regeneres_regex) && [ -n "$regeneres" ] || return 1
    motifs=$(index_regeneres_motifs_regex) && [ -n "$motifs" ] || return 1
    hors=$(printf '%s\n' "$ecart" | hors_index_dispenses "$attendu" "$origine" origin/develop "$generes" "$regeneres" "$motifs")
    [ -n "$hors" ] || return 0
  done
  return 1
}
# Une livraison ne contient que des commits déjà relus (décision du produit) : `commits_hors_sujet <nom> <sommet>`. Chaque
# commit de `<sommet>` absent d'origin/develop est soit atteignable depuis origin/sujet/<nom> (relu sous-PR par sous-PR ;
# le sujet n'avance que sans force, il contient donc le sommet que la livraison a pris), soit un commit que l'outillage
# produit lui-même, jugé commit par commit selon la forme de `meme-contenu.sh` et la dispense des index de
# `livraison_intermediaire` (`hors_index_dispenses`) :
#   - une fusion de develop : deux parents, le second sur la ligne des premiers parents d'origin/develop (il a été un jour
#     le sommet de develop) sans être un ancêtre du premier, et dont l'arbre est celui de la fusion calculée de ses
#     parents (`git merge-tree --write-tree`), aux index générés près (la version de develop est celle du second
#     parent) : `passer.sh` la pousse à chaque mise à jour ;
#   - un commit à un parent qui ne touche que des index générés dispensés : `docs: régénère les index avant la
#     livraison` (`sujet.sh livrer`), `docs: régénère les index après mise à jour avec develop` (`passer.sh`).
# Tout autre commit (un parent qui change autre chose qu'un index, fusion d'une autre branche, fusion qui écrit hors des
# index, plus de deux parents, commit racine) n'est passé par aucune relecture. Liste des index régénérés illisible (une
# copie ancienne de github.sh) : aucun index à commande n'est dispensé, échec fermé. Sur les refs déjà là, sans fetch :
# qui appelle relit origin/develop et origin/sujet/<nom> juste avant.
# Sortie 0 aucun ; 1, et sur la sortie standard une ligne, le motif qui nomme chaque commit et le remède ; 2 illisible
# (réf absente, git en échec), la cause sur la sortie standard.
commits_hors_sujet() {
  local nom=${1:-} origine=${2:-} generes regeneres motifs liste ligne_develop c p1 p2 reste attendu ecart hors
  local -a etrangers=()
  git rev-parse -q --verify "refs/remotes/origin/sujet/$nom^{commit}" >/dev/null &&
    git rev-parse -q --verify "refs/remotes/origin/develop^{commit}" >/dev/null &&
    git rev-parse -q --verify "$origine^{commit}" >/dev/null ||
    { echo "commits de la livraison illisibles : origin/develop, origin/sujet/$nom ou le sommet $origine introuvable"; return 2; }
  generes=$(index_generes_regex) && [ -n "$generes" ] || { echo "commits de la livraison illisibles : liste des index générés illisible"; return 2; }
  regeneres=$(index_regeneres_regex 2>/dev/null) && [ -n "$regeneres" ] || regeneres='^$'
  motifs=$(index_regeneres_motifs_regex 2>/dev/null) && [ -n "$motifs" ] || motifs='^$'
  liste=$(git rev-list --reverse "$origine" ^refs/remotes/origin/develop "^refs/remotes/origin/sujet/$nom") ||
    { echo "commits de la livraison illisibles : git rev-list en échec"; return 2; }
  [ -n "$liste" ] || return 0
  ligne_develop=$'\n'$(git rev-list --first-parent refs/remotes/origin/develop)$'\n' ||
    { echo "commits de la livraison illisibles : ligne des premiers parents d'origin/develop illisible"; return 2; }
  for c in $liste; do
    read -r _ p1 p2 reste <<<"$(git rev-list --parents -n 1 "$c")"
    hors=$c
    if [ -n "${p1:-}" ] && [ -z "${reste:-}" ]; then
      if [ -z "${p2:-}" ]; then
        ecart=$(git -c core.quotePath=false diff --no-renames --name-only "$p1" "$c") ||
          { echo "commits de la livraison illisibles : git diff en échec sur $c"; return 2; }
        hors=$(printf '%s\n' "$ecart" | hors_index_dispenses "$p1" "$c" refs/remotes/origin/develop "$generes" "$regeneres" "$motifs")
      elif [[ "$ligne_develop" == *$'\n'"$p2"$'\n'* ]] && ! git merge-base --is-ancestor "$p2" "$p1"; then
        # Arbre de la fusion calculée, même en conflit (sortie 1) : un conflit résolu hors index y laisse un écart.
        attendu=$(git merge-tree --write-tree --no-messages "$p1" "$p2" 2>/dev/null | sed -n 1p) || true
        [[ "$attendu" =~ ^[0-9a-f]{40}$ ]] || { echo "commits de la livraison illisibles : git merge-tree --write-tree en échec sur $c"; return 2; }
        ecart=$(git -c core.quotePath=false diff --no-renames --name-only "$attendu" "$c") ||
          { echo "commits de la livraison illisibles : git diff en échec sur $c"; return 2; }
        hors=$(printf '%s\n' "$ecart" | hors_index_dispenses "$attendu" "$c" "$p2" "$generes" "$regeneres" "$motifs")
      fi
    fi
    [ -z "$hors" ] || etrangers+=("$(git log -1 --format='%h « %s »' "$c")")
  done
  [ "${#etrangers[@]}" -gt 0 ] || return 0
  local noms
  noms=$(printf '%s ; ' "${etrangers[@]}")
  printf "livraison refusée : %s commit%s ni de sujet/%s ni de l'outillage (fusion de develop, index générés), jamais relu%s : %s. Une livraison ne contient que des commits déjà relus : fermer cette PR, faire la correction par une sous-PR vers sujet/%s (relue), puis relivrer (bash scripts/chaine/sujet.sh livrer %s \"<titre>\")\n" \
    "${#etrangers[@]}" "$([ "${#etrangers[@]}" = 1 ] || echo s)" "$nom" "$([ "${#etrangers[@]}" = 1 ] || echo s)" "${noms% ; }" "$nom" "$nom"
  return 1
}
# Les dossiers d'un index généré (`docs/adr` pour `docs/adr/README.md`, motif compris), en expression régulière.
index_dossiers_regex() {
  index_generes | jq -Rrs 'split("\n") | map(select(. != "") | split("/") | . as $s | range(1; length) | $s[:.] | join("/"))
    | map(gsub("\\."; "\\.") | gsub("\\*"; "[^/]+")) | "^(" + join("|") + ")$"'
}
# Liens symboliques sur un index généré, ou sur l'un de ses dossiers, dans l'arbre de `<commit>` (sans argument :
# l'index git du worktree) ; avec `<base>`, ceux seulement que `<commit>` ajoute ou change par rapport à elle (un
# lien déjà dans develop ne fait pas renvoyer toutes les PR : `regenerer_index` l'arrête). La régénération
# écrirait à travers eux : hors du dépôt (lien absolu, ou relatif qui en sort) ou dans un autre fichier du dépôt
# (worktree sale). Sortie 0 aucun ; 1 sinon, motif sur la sortie standard. Liste illisible (git, jq) : 1, jamais
# une garde ouverte. Sans casse : sur un système de fichiers insensible à la casse, `Docs` est `docs`.
liens_sur_index() {
  local entrees deja='' liens generes dossiers l
  if [ -n "${1:-}" ]; then
    entrees=$(git -c core.quotePath=false ls-tree -r --full-tree "$1") || { echo "arbre de $1 illisible : liens symboliques non vérifiés"; return 1; }
  else
    entrees=$(git -c core.quotePath=false ls-files -s) || { echo "index git illisible : liens symboliques non vérifiés"; return 1; }
  fi
  if [ -n "${2:-}" ]; then
    deja=$(git -c core.quotePath=false ls-tree -r --full-tree "$2" | awk -F '\t' '$1 ~ /^120000 /') || { echo "arbre de $2 illisible : liens symboliques non vérifiés"; return 1; }
  fi
  liens=$(comm -23 <(printf '%s\n' "$entrees" | awk -F '\t' '$1 ~ /^120000 /' | sort) <(printf '%s\n' "$deja" | sort) | cut -f2-)
  [ -n "$liens" ] || return 0
  generes=$(index_generes_regex) && dossiers=$(index_dossiers_regex) && [ -n "$generes" ] && [ -n "$dossiers" ] ||
    { echo "liste des index générés illisible : liens symboliques non vérifiés"; return 1; }
  while IFS= read -r l; do
    if grep -qiE "$generes|$dossiers" <<<"$l"; then
      echo "lien symbolique sur un index généré ou son dossier : $l ; la régénération écrirait à travers lui (hors du dépôt ou dans un autre fichier) : le remplacer par un fichier ordinaire, jamais un lien"
      return 1
    fi
  done <<<"$liens"
}
# Indexe les index générés modifiés, ajoutés ou supprimés (un motif sans fichier n'est pas une erreur).
ajouter_index() {
  local f
  index_generes | tr '\n' '\0' | xargs -0 git ls-files -m -o -d --exclude-standard -- |
    sort -u | while IFS= read -r f; do git add -A -- "$f"; done
}

# Chaîne encodée pour un segment d'URL (nom de label, nom de branche).
uri() { jq -rn --arg s "$1" '$s | @uri'; }

# Lecture GitHub qui décide d'un état ou d'une fusion (A-21) : la seule. `gh api <route>`, sa sortie standard, sa
# sortie d'erreur et son code gardés. Refus, sortie 5, motif `GitHub illisible (<route>) : <cause>` sur la sortie
# d'erreur, rien sur la sortie standard : un code non nul, une sortie vide, une sortie qui n'est pas du JSON, ou un
# objet portant `message` au premier niveau (le corps d'erreur de GitHub ; un tableau d'objets n'est jamais refusé pour
# un champ imbriqué). Un 502 lu comme une file vide, « aucun check exigé » ou « CI non déclenchée » : c'est ce que ce
# refus empêche.
# `--paginate` : la lecture page par page, jamais `gh api --paginate`, qui suit des liens que le proxy des sessions
# cloud refuse (comme `avancement.mjs`). La route est lue avec `page=1, 2, …` et son `per_page` (100 quand elle n'en
# porte pas), jusqu'à une page plus courte que `per_page` ; la longueur d'une page est celle du tableau, ou de
# `.check_runs` quand la page est un objet (les check-runs d'un commit). Chaque page passe les refus ci-dessus, et une
# page sans tableau ni `.check_runs` est refusée : une seule page illisible fait échouer toute la lecture. Les pages
# sont écrites l'une après l'autre, toutes à la fin de la lecture (rien sur la sortie standard en cas de refus) ; une page vide finale (après une page pleine) ne s'écrit pas, sauf la page 1. Au
# plus 50 pages : une 50e page pleine est un refus (`plus de 50 pages`), jamais une lecture tronquée.
# `--absent <défaut>` : un refus dont la sortie d'erreur porte `HTTP 404` rend `<défaut>`, code 0 (protection absente) ;
# avec `--paginate`, sur la page 1 seulement.
# `-f <nom=valeur>` et `-F <nom=valeur>`, sur la route `graphql` seulement : les champs d'une requête de lecture, passés à
# `gh api` tels quels. Ailleurs, un champ ferait de la lecture une écriture (POST) : refusé, sortie 64.
# Rend la réponse brute ; le filtre jq reste chez l'appelant. Chaque appelant teste le code et sort en 5 lui-même :
# jamais `set -e`, perdu sous `||`, dans un `if` ou une substitution.
lire_github() {
  local route=${1:?route} paginer=0 absent='' avec_absent=0 page=1 par_page longueur lue lues='' champs=()
  shift
  while [ $# -gt 0 ]; do
    case $1 in
      --paginate) paginer=1 ;;
      --absent) avec_absent=1; absent=${2-}; shift ;;
      -f | -F)
        [ "$route" = graphql ] || { echo "lire_github : $1 refusé hors de la route graphql" >&2; return 64; }
        champs+=("$1" "${2-}"); shift ;;
      *) echo "lire_github : option inconnue $1" >&2; return 64 ;;
    esac
    shift
  done
  # `return $?`, pas `return` : jouée depuis une trappe (la sortie d'un passage arrêté par un signal), bash rend avec
  # `return` seul le code d'avant la trappe, et la lecture réussie passe pour une panne.
  if [ "$paginer" = 0 ]; then
    _lire_github_page "$route" "$route" "$avec_absent" "$absent" ${champs[@]+"${champs[@]}"}
    return $?
  fi
  par_page=$(sed -nE 's/^[^?]*\?(.*&)?per_page=([0-9]+)(&.*)?$/\2/p' <<<"$route")
  if [ -z "$par_page" ]; then
    case $route in *\?*) route="$route&per_page=100" ;; *) route="$route?per_page=100" ;; esac
    par_page=100
  fi
  while :; do
    if [ "$page" -gt 50 ]; then
      printf 'GitHub illisible (%s) : plus de 50 pages\n' "$route" >&2
      return 5
    fi
    lue=$(_lire_github_page "$route&page=$page" "$route" "$([ "$page" = 1 ] && echo "$avec_absent" || echo 0)" "$absent") || return $?
    longueur=$(jq 'if type == "array" then length elif type == "object" and (.check_runs | type) == "array" then .check_runs | length else "sans" end' <<<"$lue" 2>/dev/null)
    if ! [[ "$longueur" =~ ^[0-9]+$ ]]; then
      # Le défaut de `--absent`, rendu sur un 404 de la page 1, n'est pas une page à mesurer.
      if [ "$page" = 1 ] && [ "$avec_absent" = 1 ] && [ "$lue" = "$absent" ]; then
        printf '%s\n' "$lue"
        return 0
      fi
      printf 'GitHub illisible (%s) : page %s sans tableau ni check_runs\n' "$route" "$page" >&2
      return 5
    fi
    [ "$longueur" = 0 ] && [ "$page" != 1 ] || lues+="$lue"$'\n'
    if [ "$longueur" -lt "$par_page" ]; then
      printf '%s' "$lues"
      return 0
    fi
    page=$((page + 1))
  done
}
# Une lecture d'une page (ou d'une route sans pagination) pour `lire_github` : `<url> <route du motif> <avec_absent> <défaut> [champs…]`.
_lire_github_page() {
  local url=$1 motif=$2 avec_absent=$3 absent=$4 sortie erreur rc=0 cause=''
  shift 4
  erreur=$(mktemp)
  sortie=$(gh api "$url" "$@" 2>"$erreur" </dev/null) || rc=$?
  if [ "$rc" != 0 ]; then
    # `gh: <message> (HTTP 404)`, ou `gh: HTTP 404` quand le corps n'a pas de message (cli/cli, pkg/cmd/api/api.go).
    if [ "$avec_absent" = 1 ] && grep -qE 'HTTP 404([^0-9]|$)' "$erreur"; then
      rm -f "$erreur"
      printf '%s\n' "$absent"
      return 0
    fi
    cause="gh en échec (code $rc) : $(grep . "$erreur" | tail -n 1 | masquer_url)"
  elif [ -z "${sortie//[[:space:]]/}" ]; then
    cause='réponse vide'
  elif [ "$(jq -s 'length' 2>/dev/null <<<"$sortie")" != 1 ]; then
    cause='réponse qui n'"'"'est pas du JSON'
  elif [ "$(jq 'type == "object" and has("message")' <<<"$sortie")" != false ]; then
    cause="corps d'erreur de GitHub : $(jq -r '.message | tostring' <<<"$sortie" | masquer_url)"
  fi
  rm -f "$erreur"
  if [ -n "$cause" ]; then
    printf 'GitHub illisible (%s) : %s\n' "$motif" "$cause" >&2
    return 5
  fi
  printf '%s\n' "$sortie"
}

# La clé `relecture` dans le contrat `.claude/chaine.json` d'une réf (A-97) : sortie 0 si elle y est, quelle que soit sa
# forme (le régime d'une PR se juge par `revue-exigee.mjs`, qui la lit entière), 1 sinon : pas de contrat, pas de clé, ou un
# contrat qui ne se lit pas. Pour les messages et les renvois (lot 5c), jamais pour décider d'une fusion.
cle_relecture_sur() {
  git show "$1:.claude/chaine.json" 2>/dev/null | jq -e 'type == "object" and has("relecture")' >/dev/null 2>&1
}

# L'interrupteur de la relecture indépendante (`relecture.mode` du contrat d'une réf, décision du produit du 2026-12-09) :
# sortie 0 quand il vaut `suspendue`, 1 sinon (`active`, absent, pas de clé, pas de contrat, contrat illisible). Lu sur
# la base de la PR au moment du geste, jamais de mémoire. Pour les messages et les renvois : la fusion se juge par
# `revue_du_capitaine`, dont la CLI lit le même réglage (`regimeDeLaPr`, une valeur hors de `active` et `suspendue` y rend
# la clé illisible).
relecture_suspendue_sur() {
  git show "$1:.claude/chaine.json" 2>/dev/null | jq -e 'type == "object" and (.relecture | type) == "object" and .relecture.mode == "suspendue"' >/dev/null 2>&1
}

# La demande de relecture d'un auteur, en régime 8, pour les messages qui la font écrire (`renvoyer.sh`, `sujet.sh
# demarrer`) : la forme exacte que lit le Relecteur (`FORME_DEMANDE` de decision-relecteur.mjs) ne vit que dans
# `demande.mjs`, qui la fabrique ; le message nomme la commande, jamais la forme. Un commentaire qui commence par
# `À relire — ` sans cette forme est une marque presque à la forme, et la PR est sautée sans renvoi à chaque passage
# du capitaine (A-113) tant qu'il reste.
DEMANDE_DE_RELECTURE="le commentaire que rend \`node scripts/chaine/demande.mjs --session <ton id de session> --conducteur <celui de ton conducteur, — sans conducteur>\`, copié tel quel, seul dans son commentaire (le script lit le sommet dans git et refuse un sommet non poussé)"

# Le régime d'une PR (A-97) : `regime_de_la_pr <base> <created_at>` écrit 7, 8, ou `illisible` (clé mal formée, date),
# par `regimeDeLaPr` de `revue-exigee.mjs`, sur `origin/<base>` tel qu'il est là. Pour les messages et les renvois
# (lot 5c) ; la fusion se juge par `revue_du_capitaine`. Le chemin du module passe en dernier argument : en premier, le
# module se croirait lancé en commande (`estPointEntree`) et attendrait l'entrée standard. Rien n'est lu de celle de
# l'appelant.
regime_de_la_pr() {
  local dossier='' rc=0
  dossier=$(outils_de_la_base "$1" 2>/dev/null) || dossier=''
  node --input-type=module -e 'const m = await import(process.argv[3]); const r = m.regimeDeLaPr({ base: process.argv[1], ouverte: process.argv[2] }); process.stdout.write(`${r.regime ?? "illisible"}\n`);' \
    "$1" "$2" "$(script_de_la_base "$dossier" revue-exigee.mjs)" </dev/null && rc=0 || rc=$?
  [ -z "$dossier" ] || rm -rf "$dossier"
  return "$rc"
}

# Le sujet que déclare un ticket : `sujet_declare_du_ticket <ticket>`, la carte de `sujet.sh carte` (« ticket<TAB>nom ») sur
# l'entrée standard ; écrit le nom du sujet (sans `sujet/`), celui du ticket, sinon celui de sa spec, ou rien. Une PR vers
# develop dont le ticket déclare un sujet est reciblée sur lui par la boucle (`file.sh`, « vers sujet/<nom> ») ; le
# pré-contrôle de la session auteur le lit de même (`pre-controle.sh`).
sujet_declare_du_ticket() {
  awk -F '\t' -v t="$1" -v s="${1%.*}" '$1 == t { print $2; f = 1; exit }
    $1 == s { sp = $2 } END { if (!f && sp != "") print sp }'
}

# PR en JSON REST (`state` open/closed, `draft`, `labels[].name`, `base.ref`, `head.ref`,
# `head.sha`, `title`, `created_at`). Illisible : sortie 5.
pr_json() { lire_github "$DEPOT/pulls/$1"; }

# La dernière demande `À relire` intacte d'une PR (A-244), pour que le renvoi nomme les deux sessions que la demande
# nomme déjà : `demande_de_la_pr <n>` écrit `<session> <conducteur>` sur une ligne (`—` pour l'absent), lus par
# `lireMarques` de `decision-relecteur.mjs` en mode tolérant, jamais par une expression de plus. Une demande modifiée
# après sa création ne compte pas (A-227 : `lireMarques` ne la met pas dans `demandes`). Sorties : 0 lue ; 1 aucune
# demande intacte ; 5 commentaires illisibles (GitHub) ; 21 `LectureIllisible` levée malgré `tolerant`, ou toute autre exception de node (une erreur inattendue n'est pas « aucune demande »).
demande_de_la_pr() {
  local brut
  brut=$(lire_github "$DEPOT/issues/$1/comments?per_page=100" --paginate) || return 5
  # Des pages concaténées (lire_github --paginate) : un seul tableau, ou rien.
  brut=$(jq -s 'if all(.[]; type == "array") then add else error("pages") end' <<<"$brut" 2>/dev/null) || {
    echo "GitHub illisible ($DEPOT/issues/<n>/comments) : pages qui ne sont pas des tableaux" >&2
    return 5
  }
  local dossier
  dossier=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
  node --input-type=module -e '
    try {
      const lecteur = await import(process.argv[1]);
      const verdict = await import(process.argv[2]);
      let texte = "";
      for await (const morceau of process.stdin) texte += morceau;
      try {
        const { demandes } = lecteur.lireMarques(JSON.parse(texte), { tolerant: true });
        const d = demandes.at(-1);
        if (d === undefined) process.exit(1);
        process.stdout.write(`${d.auteur ?? "—"} ${d.conducteur ?? "—"}\n`);
      } catch (e) {
        if (!(e instanceof verdict.LectureIllisible)) throw e;
        process.stderr.write(`${e.message}\n`);
        process.exit(21);
      }
    } catch (e) {
      process.stderr.write(`erreur inattendue : ${e?.message ?? e}\n`);
      process.exit(21);
    }
  ' "$dossier/decision-relecteur.mjs" "$dossier/verdict.mjs" <<<"$brut"
}

# La revue d'une PR au passage du capitaine, selon son régime (lot 5a) : `revue_du_capitaine <json de la PR> <sommet>
# <base>`, les fichiers du diff propre sur l'entrée standard (celui que la relecture lit). Joue `revue-exigee.mjs`, à côté
# de ce fichier, avec `--ouverte` (le `created_at` de la PR : le régime, A-97), `--tete <sommet>` et les commentaires de la
# PR, toutes pages, dans un fichier (jamais en argument). `origin/develop` et les `origin/sujet/*` sont relus d'abord par
# refspecs explicites (un clone `--single-branch` ne les met pas à jour sur un fetch nu) : les calculs ne lisent pas le
# réseau (A-126) ; sans la clé `relecture` sur la base, ni fetch ni lecture (régime 7 sûr). Sortie de la CLI telle quelle, et son code : 0 éligible (première ligne `régime 7`, ou `régime 8 : tour
# <k> validé au sommet <sha>`), 1 refus (première ligne `régime 7` ou `régime 8`, motif en dernière), 21 lecture illisible
# (la cause), 2 options. 5 : origin ou GitHub illisible, la cause sur la sortie d'erreur, jamais un état.
REVUE_EXIGEE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/revue-exigee.mjs"
# Les scripts qui jugent une PR, lus sur sa base (décision de l'architecte du 2026-12-08, P-79) : `outils_de_la_base <base>`
# écrit le chemin d'un dossier temporaire qui porte `scripts/chaine/` et `scripts/docs/identifiants.mjs` de
# `origin/<base>`, extraits par `git archive`, jamais ceux de l'arbre de travail. Cas vécu : lancé à la main depuis son
# worktree, le capitaine place la branche de la PR (`git switch -C capitaine/<n>`), puis joue au second contrôle le
# `revue-exigee.mjs` qui est à côté de lui, donc celui de la branche : une PR qui modifiait ce calcul jugeait sa propre
# exigence. Sortie 1, rien écrit : la base ne porte pas `scripts/chaine/revue-exigee.mjs` (un projet d'avant la chaîne,
# un banc du plugin) ; qui appelle garde alors le script d'à côté. Sortie 2 : extraction en échec. Qui appelle retire le
# dossier.
outils_de_la_base() {
  local d
  git cat-file -e "refs/remotes/origin/$1:scripts/chaine/revue-exigee.mjs" 2>/dev/null || return 1
  d=$(mktemp -d "${TMPDIR:-/tmp}/outils-de-la-base.XXXXXX") || return 2
  if ! git archive "refs/remotes/origin/$1" scripts/chaine | tar -x -C "$d"; then rm -rf "$d"; return 2; fi
  git archive "refs/remotes/origin/$1" scripts/docs/identifiants.mjs 2>/dev/null | tar -x -C "$d" 2>/dev/null || true
  printf '%s\n' "$d"
}
# Le script `<nom>` de la base, ou celui d'à côté (`outils_de_la_base`) : `script_de_la_base <dossier ou vide> <nom>`.
script_de_la_base() {
  if [ -n "$1" ] && [ -f "$1/scripts/chaine/$2" ]; then printf '%s\n' "$1/scripts/chaine/$2"; else printf '%s\n' "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/$2"; fi
}
# La garde des fichiers sensibles du capitaine (lot 5b, A-76), en régime 8 : `garde_des_sensibles <base> <titre> <tête>
# [--conflits <fichier>] [--tickets <id>,…]`, le diff propre sur l'entrée standard, après `revue_du_capitaine` (qui a relu
# develop et les sujets). `chemins-sensibles.mjs --garde`, à côté dans un projet (scripts/chaine/), dans le skill
# revue-adversariale du plugin. Sa sortie et son code : 0 rien, 20 motif (renvoi), 21 illisible, 2 usage.
garde_des_sensibles() {
  local ici script dossier='' rc=0
  ici=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
  script="$ici/chemins-sensibles.mjs"
  [ -f "$script" ] || script="$ici/../../revue-adversariale/scripts/chemins-sensibles.mjs"
  # La garde de la base, jamais celle de la branche (P-79).
  dossier=$(outils_de_la_base "$1") || { rc=$?; [ "$rc" = 1 ] || { echo "garde des sensibles : scripts de origin/$1 illisibles" >&2; return 21; }; dossier=''; }
  [ -z "$dossier" ] || [ ! -f "$dossier/scripts/chaine/chemins-sensibles.mjs" ] || script="$dossier/scripts/chaine/chemins-sensibles.mjs"
  node "$script" --garde --base "$1" --titre "$2" --branche "$3" "${@:4}" && rc=0 || rc=$?
  [ -z "$dossier" ] || rm -rf "$dossier"
  return "$rc"
}
revue_du_capitaine() {
  local pr=$1 sommet=$2 base=$3 fichiers brut='[]' commentaires rc=0
  fichiers=$(cat)
  # Sans la clé `relecture` sur la base, la PR est en régime 7 quelle que soit sa date : rien à relire ni à lire de plus
  # qu'aujourd'hui (aucun fetch, aucune lecture des commentaires), la CLI juge la section de revue.
  # Le pré-contrôle de la session auteur (`pre-controle.sh`, `REVUE_SANS_VERDICT=1`) : le verdict n'est pas encore rendu,
  # les commentaires ne se lisent pas et la CLI reçoit `--sans-verdict`.
  local sans_verdict=()
  [ "${REVUE_SANS_VERDICT:-0}" != 1 ] || sans_verdict=(--sans-verdict)
  if cle_relecture_sur "origin/$base"; then
    # `--prune`, comme `carte` de sujet.sh : un sujet supprimé du distant ne garde pas sa copie ancienne d'un ticket pour
    # la garde des fichiers sensibles, qui lit toutes les refs `origin/sujet/*`.
    git_masque fetch -q --prune origin '+refs/heads/develop:refs/remotes/origin/develop' '+refs/heads/sujet/*:refs/remotes/origin/sujet/*' ||
      { echo "origin illisible à la relecture de develop et des sujets (revue du capitaine)" >&2; return 5; }
    # Relecture suspendue (`relecture.mode`, lu sur la base relue à l'instant) : la CLI n'exige aucun verdict, les
    # commentaires ne se lisent pas. Elle relit le même réglage : `--sans-verdict` n'est jamais passé sur une base active.
    relecture_suspendue_sur "origin/$base" ||
      [ ${#sans_verdict[@]} = 1 ] || brut=$(lire_github "$DEPOT/issues/$(jq -r .number <<<"$pr")/comments?per_page=100" --paginate) || return 5
  fi
  commentaires=$(mktemp)
  # Des pages concaténées (lire_github --paginate) : un seul tableau, ou rien.
  if ! jq -s 'if all(.[]; type == "array") then add else error("pages") end' <<<"$brut" >"$commentaires" 2>/dev/null; then
    rm -f "$commentaires"
    echo "GitHub illisible ($DEPOT/issues/<n>/comments) : pages qui ne sont pas des tableaux" >&2
    return 5
  fi
  # La revue de la base, jamais celle de la branche (P-79) : `outils_de_la_base`, ou celle d'à côté sans elle.
  local dossier='' revue=$REVUE_EXIGEE
  dossier=$(outils_de_la_base "$base") || { rc=$?; dossier=''; [ "$rc" = 1 ] || { rm -f "$commentaires"; echo "origin illisible : scripts de origin/$base non extraits (revue du capitaine)" >&2; return 5; }; }
  [ -z "$dossier" ] || revue="$dossier/scripts/chaine/revue-exigee.mjs"
  rc=0
  printf '%s\n' "$fichiers" | node "$revue" "$(jq -r '.body // ""' <<<"$pr")" "$(jq -r .title <<<"$pr")" "origin/$base" \
    --ouverte "$(jq -r '.created_at // ""' <<<"$pr")" --tete "$sommet" --branche "$(jq -r .head.ref <<<"$pr")" --commentaires "$commentaires" ${sans_verdict[@]+"${sans_verdict[@]}"} && rc=0 || rc=$?
  rm -f "$commentaires"
  [ -z "$dossier" ] || rm -rf "$dossier"
  return "$rc"
}

# La base commune de <sommet> avec origin/<cible>, d'où part la liste des fichiers d'une PR : `base_avec_cible <sommet> <cible>`.
# Une seule, et sur la ligne des premiers parents de la cible : alors la fusion ne change dans la cible que ce que montre le diff
# depuis cette base. À plusieurs, le diff part de l'une, `git merge` les lit toutes, et ce que la PR annule manque à la liste.
# Hors de la ligne principale, un commit de la PR est entré dans la cible par un autre chemin : la base n'est plus celle du diff
# relu. La cible ne doit donc jamais avancer par avance rapide sur un commit venu d'ailleurs, qui entrerait sur sa ligne : un
# sujet reçoit develop par `--no-ff` (`rafraichir` de sujet.sh). Le contrôle se rejoue donc chaque fois que la cible est relue, et avant toute mise à jour, qui efface la trace.
# Retours : 0, la base sur la sortie ; 1, le motif du refus et son remède sur la sortie ; 2, git en panne, rien n'est jugé.
# Un objet manquant fait sortir `git merge-base --all`, selon la version de git, en 1 comme l'absence de base (2.43.0), ou par
# un autre code (255 en 2.56.1), qui est une panne. Sur une sortie 1, `git rev-list --count`, qui lit les mêmes commits, les
# sépare : en échec, c'est une panne. L'appelant a complété un clone superficiel : tronquée,
# l'histoire donnerait de fausses bases.
base_avec_cible() {
  local sommet=$1 cible=$2 bases ligne rc
  bases=$(git merge-base --all "$sommet" "origin/$cible" 2>/dev/null) && rc=0 || rc=$?
  case $rc:$bases in
    0:) return 2 ;;
    0:*$'\n'*) echo "plusieurs bases communes avec $cible : fusionner $cible dans la branche, puis redemander la relecture"; return 1 ;;
    0:*)
      ligne=$(git rev-list --first-parent "origin/$cible" 2>/dev/null) && [ -n "$ligne" ] || return 2
      [[ $'\n'"$ligne"$'\n' == *$'\n'"$bases"$'\n'* ]] ||
        { echo "la base commune avec $cible n'est pas sur sa ligne principale : fusionner $cible dans la branche, puis redemander la relecture"; return 1; }
      printf '%s\n' "$bases" ;;
    1:)
      git rev-list --count "$sommet" "origin/$cible" >/dev/null 2>&1 || return 2
      echo "aucune base commune avec $cible : fusionner $cible dans la branche (git merge --allow-unrelated-histories), puis redemander la relecture"
      return 1 ;;
    *) return 2 ;;
  esac
}

# <sha> n'a-t-il de commun avec <réf> que des commits de develop ? <réf> : un lot (lot.sh) ou une intégration (integration.sh) en
# construction. Les commits d'une PR déjà prise serviraient de base à sa fusion : ce qu'il en annule disparaîtrait, sans que
# son diff contre develop le montre. Retours : 0 oui ; 1 non ; 2 git en panne, rien n'est jugé.
sans_commit_du_lot() { # <sha> <réf>
  local communes b rc
  communes=$(git merge-base --all "$1" "$2" 2>/dev/null) && rc=0 || rc=$?
  [ "$rc" -le 1 ] || return 2
  # Un objet manquant sort en 1 lui aussi, selon la version de git : `git rev-list`, qui lit les mêmes commits, échoue alors (`base_avec_cible`).
  if [ "$rc" = 1 ]; then git rev-list --count "$1" "$2" >/dev/null 2>&1 || return 2; return 1; fi
  for b in $communes; do
    git merge-base --is-ancestor "$b" origin/develop 2>/dev/null && rc=0 || rc=$?
    case $rc in 0) ;; 1) return 1 ;; *) return 2 ;; esac
  done
}

# Rapatrie la branche `sujet/<nom>` par refspec explicite (un clone `--single-branch` ne met à jour aucune
# `origin/sujet/<nom>` sur un fetch nu) : `rapatrier_sujet <nom>`. Retours : 0 rapatriée ; 1 absente d'origin ; 2 origin en
# panne, jamais lu comme une absence.
rapatrier_sujet() {
  local rc=0
  git_masque ls-remote --exit-code origin "refs/heads/sujet/$1" >/dev/null || rc=$?
  case $rc in 0) ;; 2) return 1 ;; *) return 2 ;; esac
  git_masque fetch -q origin "+refs/heads/sujet/$1:refs/remotes/origin/sujet/$1" || return 2
}

# Tête de PR gardée : `develop`, `main`, ou la branche par défaut du dépôt (2e argument, lu dans le
# JSON de la PR : `base.repo.default_branch`). Le capitaine pousse la mise à jour d'une PR sur sa tête :
# jamais sur celles-ci (« jamais de push sur la branche par défaut »). La livraison d'un sujet
# (`sujet/<nom>` vers develop) n'en est pas une : la mettre à jour avec develop est le chemin prévu.
tete_gardee() { [ "$1" = develop ] || [ "$1" = main ] || { [ -n "${2:-}" ] && [ "$1" = "$2" ]; }; }

# Sommet (dernier commit) de la branche d'une PR. Illisible, ou pas un sha : sortie 5.
pr_sommet() {
  local j s
  j=$(pr_json "$1") || return 5
  s=$(jq -r '.head.sha // ""' <<<"$j" 2>/dev/null) || s=''
  [[ "$s" =~ ^[0-9a-f]{40}$ ]] || { echo "GitHub illisible ($DEPOT/pulls/$1) : sommet absent de la réponse" >&2; return 5; }
  printf '%s\n' "$s"
}

# La dernière sortie du brouillon de la PR `<n>` (événement `ready_for_review`), en ISO 8601, ou rien : une PR jamais
# sortie du brouillon. Illisible : sortie 5, jamais « jamais sortie ».
sortie_du_brouillon() {
  local evts
  evts=$(lire_github "$DEPOT/issues/$1/events?per_page=100" --paginate) || return 5
  jq -rs '[.[][] | select(.event == "ready_for_review") | .created_at] | max // ""' <<<"$evts" 2>/dev/null ||
    { echo "GitHub illisible ($DEPOT/issues/$1/events) : événements d'une forme inattendue" >&2; return 5; }
}

# La date de la dernière pose de `à-fusionner` sur la PR `<n>` (événement `labeled`), en ISO 8601 : en régime 8, celle de
# sa validation par le Relecteur. Rien : l'étiquette n'a jamais été posée. Illisible : sortie 5. Ordonne les brouillons
# validés d'un sujet (le premier validé sort le premier du brouillon, P-79).
date_de_validation() {
  local evts
  evts=$(lire_github "$DEPOT/issues/$1/events?per_page=100" --paginate) || return 5
  jq -rs '[.[][] | select(.event == "labeled" and (.label.name // "") == "à-fusionner") | .created_at] | max // ""' <<<"$evts" 2>/dev/null ||
    { echo "GitHub illisible ($DEPOT/issues/$1/events) : événements d'une forme inattendue" >&2; return 5; }
}

# Checks d'un commit, une ligne « nom<TAB>état<TAB>date » par check, états au format de
# `statusCheckRollup` : conclusion en majuscules (SUCCESS, FAILURE, SKIPPED…) pour un check
# terminé, sinon son statut (QUEUED, IN_PROGRESS) ; les statuts de commit (SUCCESS, FAILURE,
# ERROR, PENDING) s'y ajoutent. Un check par nom : le plus récent (id le plus grand). Deux
# exécutions d'un même workflow sur un commit (la première annulée par la concurrence) en
# laissent deux du même nom, et l'API ne remplace que le relancement d'un même run. Cas vécu :
# #700, checks annulés lus à la place de leurs successeurs verts.
# `<depuis>` (facultatif, ISO 8601 en UTC, la dernière sortie du brouillon de la PR, `sortie_du_brouillon`) : un check
# commencé avant, ou un statut écrit avant, est ignoré. Sur un brouillon, chaque job s'arrête vert sans rien vérifier
# (décision du produit du 2026-12-08, P-79) : ce vert reste sur le sommet sorti du brouillon tant que la CI n'a pas été
# relancée, et n'est jamais lu comme une preuve. Un check sans date (jamais rendu par GitHub) est gardé.
# La date, troisième colonne (vide sans elle), est celle de la dernière mise à jour du contrôle (ticket 2 de
# defauts-capitaine-precontrole) : `updated_at` d'un statut de commit, `started_at` d'un check-run en cours (`queued`,
# `in_progress`), `completed_at` d'un check-run terminé. Qui lit deux colonnes (`awk '$1 == n { c = $2 }'`) reste juste.
checks_commit() {
  local runs statuts lignes depuis=${2:-}
  runs=$(lire_github "$DEPOT/commits/$1/check-runs?per_page=100" --paginate) || return 5
  statuts=$(lire_github "$DEPOT/commits/$1/status") || return 5
  # Une forme inattendue (champ absent) est une panne aussi : rien n'est écrit avant que tout soit lu.
  lignes=$(jq -rs --arg d "$depuis" '[.[].check_runs[] | select($d == "" or ((.started_at // "") == "") or (.started_at >= $d))]
    | group_by(.name) | map(max_by(.id))[]
    | "\(.name)\t\(if .status == "completed" then (.conclusion // "" | ascii_upcase) else (.status | ascii_upcase) end)\t\(if .status == "completed" then (.completed_at // "") else (.started_at // "") end)"' <<<"$runs" 2>/dev/null &&
    jq -r --arg d "$depuis" '.statuses[] | select($d == "" or ((.updated_at // "") == "") or (.updated_at >= $d))
    | "\(.context)\t\(.state | ascii_upcase)\t\(.updated_at // "")"' <<<"$statuts" 2>/dev/null) ||
    { echo "GitHub illisible ($DEPOT/commits/$1) : checks d'une forme inattendue" >&2; return 5; }
  [ -z "$lignes" ] || printf '%s\n' "$lignes"
}

# État de la CI exigée d'un sommet : `etat_ci <sommet> <depuis> <exigés, tableau JSON>`, une ligne :
#   « vert », « sans CI » (aucun contrôle exigé posé), « rouge : <contrôles> », « figée : <contrôles><TAB><minutes> »,
#   « en cours ». Rouge l'emporte sur figée, figée sur en cours. Un contrôle exigé non conclu est figé quand sa date
#   (`checks_commit`, troisième colonne) a 60 minutes ou plus (CI_BORNE_FIGEE, en secondes) : rien ne l'a mis à jour depuis.
#   Sans date, jamais figé. Les contrôles figés se nomment tous, par ordre alphabétique ; les minutes, entières et
#   arrondies vers le bas, sont celles du plus ancien (ticket 2 de defauts-capitaine-precontrole, décision A-2). Figée
#   n'est jamais vert : la PR n'entre pas, et GitHub refuse la fusion tant qu'un statut exigé est en attente.
#   Retour 5 : checks illisibles (`checks_commit`).
CI_BORNE_FIGEE=3600
etat_ci() {
  local etats
  etats=$(checks_commit "$1" "$2") || return 5
  etat_ci_des_lignes "$etats" "$3"
}
# Le même jugement sur des lignes de `checks_commit` déjà lues : `etat_ci_des_lignes <lignes> <exigés, tableau JSON>`.
etat_ci_des_lignes() {
  printf '%s' "$1" | jq -Rnr --argjson requis "$2" --argjson borne "$CI_BORNE_FIGEE" '
    def rouge: test("^(FAILURE|CANCELLED|TIMED_OUT|ACTION_REQUIRED|STARTUP_FAILURE|ERROR)$");
    def vert: test("^(SUCCESS|SKIPPED|NEUTRAL)$");
    def age: if . == "" then null else (sub("\\.[0-9]+Z$"; "Z") | try (now - fromdateiso8601) catch null) end;
    [inputs | split("\t") | {key: .[0], value: {e: .[1], d: (.[2] // "")}}]
    | from_entries as $c
    | ($requis | map(select(($c[.].e // "") | rouge))) as $rouges
    | if ([$requis[] | select($c[.] != null)] | length) == 0 then "sans CI"
      elif ($rouges | length) > 0 then "rouge : " + ($rouges | join(", "))
      elif all($requis[]; ($c[.].e // "") | vert) then "vert"
      else ([$requis[] | select($c[.] != null and (($c[.].e) | vert | not)) | {n: ., a: ($c[.].d | age)}
             | select(.a != null and .a >= $borne)] | sort_by(.n)) as $f
        | if ($f | length) > 0 then "figée : " + ($f | map(.n) | join(", ")) + "\t" + (($f | map(.a) | max) / 60 | floor | tostring)
          else "en cours" end
      end'
}
# CI figée d'une PR, pour la boucle : « sommet<TAB>contrôles<TAB>minutes », rien si elle n'est pas figée. Retour 5 :
# GitHub illisible ; 6 : réglage du dépôt (`checks_exiges`).
ci_figee_de() {
  local sommet requis depuis etat
  sommet=$(pr_sommet "$1") || return 5
  requis=$(checks_exiges) || return $?
  depuis=$(sortie_du_brouillon "$1") || return 5
  etat=$(etat_ci "$sommet" "$depuis" "$requis") || return 5
  case "$etat" in "figée : "*) printf '%s\t%s\n' "$sommet" "${etat#figée : }" ;; esac
}

# Checks exigés sur develop, en tableau JSON. D'abord les rulesets (`rules/branches/develop` :
# ce que GitHub recommande, et ce que pose docs/agents/chaine-admin.md), qui doivent rendre un tableau ; s'ils n'exigent rien,
# l'ancienne protection de branche, qui répond 404 « Branch not protected » quand seul un ruleset protège la
# branche : une réponse, pas une panne. Toute autre erreur, ou une forme inattendue : sortie 5, jamais « aucun
# check exigé ». Une règle « Require status checks to pass » qui n'exige aucun check (ruleset ou ancienne protection) :
# sortie 6, RÉGLAGE DU DÉPÔT sur la sortie d'erreur, jamais [] (ticket 91) : lue [], toute PR se dirait « prête
# (sans CI) » et n'entrerait jamais ; c'est un réglage à faire par un admin, dit dès cette lecture. GitHub cumule les
# rulesets et l'ancienne protection : devant une règle vide d'un ruleset, l'ancienne protection se lit encore, et ses
# checks font la liste ; le réglage n'est dit que si elle n'en exige aucun non plus (contre-relecture de la PR 159).
reglage_checks_vides() { # <où la règle est lue>
  echo "RÉGLAGE DU DÉPÔT : $1 porte une règle « Require status checks to pass » (required_status_checks) qui n'exige aucun check ; toute PR vers develop s'y lirait « prête (sans CI) » et n'entrerait jamais. À un admin : y ajouter les checks exigés de la CI active, sous CircleCI ci/circleci: perimetre, ci/circleci: qualite, ci/circleci: test-db, sous GitHub Actions qualite, test-db ; jamais pr-titre (docs/agents/chaine-admin.md, case « CI », les checks exigés de sa variante) ; puis relancer le capitaine." >&2
  return 6
}
checks_exiges() {
  local regles protection exiges vide=''
  regles=$(lire_github "$DEPOT/rules/branches/develop") || return 5
  exiges=$(jq -c 'if type == "array" then [.[] | select(.type == "required_status_checks") | .parameters.required_status_checks[].context] | unique
    else error("pas un tableau") end' <<<"$regles" 2>/dev/null) ||
    { echo "GitHub illisible ($DEPOT/rules/branches/develop) : réponse qui n'est pas un tableau de règles" >&2; return 5; }
  if [ "$exiges" != '[]' ]; then printf '%s\n' "$exiges"; return 0; fi
  # Aucun check exigé par les rulesets : une règle required_status_checks présente est vide (le cas de l'essai réel du
  # régime 8 : la PR vue « sans CI » pendant une heure, deux fois). Elle se retient, et l'ancienne protection se lit
  # avant de la dire : GitHub cumule les deux, et des checks exigés là font la liste.
  if [ "$(jq '[.[] | select(.type == "required_status_checks")] | length' <<<"$regles")" != 0 ]; then
    vide="la branche develop (ruleset $(jq -r '[.[] | select(.type == "required_status_checks") | .ruleset_id // "?" | tostring] | unique | join(", ")' <<<"$regles"))"
  fi
  protection=$(lire_github "$DEPOT/branches/develop/protection/required_status_checks" --absent 'null') || return 5
  if [ "$protection" = null ]; then
    [ -z "$vide" ] || { reglage_checks_vides "$vide"; return; }
    echo '[]'
    return 0
  fi
  exiges=$(jq -c 'if type == "object" and ((.contexts // []) | type) == "array" then (.contexts // []) else error("forme inattendue") end' <<<"$protection" 2>/dev/null) ||
    { echo "GitHub illisible ($DEPOT/branches/develop/protection/required_status_checks) : forme inattendue" >&2; return 5; }
  [ "$exiges" != '[]' ] || { reglage_checks_vides "${vide:-la protection de branche de develop (Settings → Branches)}"; return; }
  printf '%s\n' "$exiges"
}

# La branche `<base>` exige-t-elle une branche à jour avant une fusion ? Écrit « oui », « non » ou « illisible » (la cause
# sur la sortie d'erreur), sortie 0. Un `sujet/…` : oui, sans lecture (aucune règle de protection, une sous-PR est toujours
# mise à jour) ; `main` et `staging`, les branches de promotion : non, sans lecture. Toute autre base : les rulesets
# (`rules/branches/<base>`, `strict_required_status_checks_policy`) ET l'ancienne protection (`branches/<base>/protection`,
# `required_status_checks.strict`), que GitHub cumule. L'une exige : oui. Aucune, les deux lues : non. Aucune, et l'une
# n'a pas pu être lue : illisible, que l'appelant traite comme oui. Un 404 « Branch not protected » de l'ancienne
# protection est une réponse (aucune exigence) ; tout autre 404 est une lecture qui a échoué.
exige_branche_a_jour() {
  case $1 in
    sujet/*) echo oui; return 0 ;;
    main | staging) echo non; return 0 ;;
  esac
  _exigence_de_la_base "$1" 'select(.type == "required_status_checks") | .parameters.strict_required_status_checks_policy' \
    '.required_status_checks | if . == null then false else .strict end'
}
# Ce que les deux sources disent d'une exigence de `<base>`, cumulées : « oui », « non » ou « illisible » (voir ci-dessus).
# `<filtre des règles>` rend un booléen par règle qui porte l'exigence ; `<filtre de la protection>`, un booléen. Toute
# autre valeur est une forme inattendue.
_exigence_de_la_base() { # <base> <filtre des règles> <filtre de la protection>
  local base=$1 route lu ruleset=illisible classique=illisible erreur causes=''
  erreur=$(mktemp)
  route="$DEPOT/rules/branches/$(uri "$base")"
  if lu=$(lire_github "$route?per_page=100" --paginate 2>"$erreur"); then
    ruleset=$(jq -rs 'if all(.[]; type == "array") then [.[][]] else error("forme") end
      | if all(.[]; type == "object" and (.type | type) == "string") then . else error("forme") end
      | [.[] | '"$2"']
      | if all(.[]; type == "boolean") then (if any then "oui" else "non" end) else error("forme") end' <<<"$lu" 2>/dev/null) ||
      { ruleset=illisible; causes="GitHub illisible ($route) : règles d'une forme inattendue"$'\n'; }
  else
    causes=$(cat "$erreur")$'\n'
  fi
  route="$DEPOT/branches/$(uri "$base")/protection"
  if lu=$(lire_github "$route" 2>"$erreur"); then
    classique=$(jq -r 'if type != "object" then error("forme") else '"$3"' end
      | if type == "boolean" then (if . then "oui" else "non" end) else error("forme") end' <<<"$lu" 2>/dev/null) ||
      { classique=illisible; causes+="GitHub illisible ($route) : protection d'une forme inattendue"$'\n'; }
  elif grep -qE 'Branch not protected \(HTTP 404\)' "$erreur"; then
    classique=non
  else
    causes+=$(cat "$erreur")$'\n'
  fi
  rm -f "$erreur"
  case "$ruleset $classique" in
    *oui*) echo oui ;;
    'non non') echo non ;;
    *) printf '%s' "$causes" >&2; echo illisible ;;
  esac
}

# Les discussions de revue ouvertes de la PR `<n>`, quand `<base>` exige qu'elles soient toutes résolues avant une fusion
# (ticket 4 de defauts-capitaine-precontrole). Retours : 0, aucune n'empêche la fusion ; 4, le motif du renvoi sur la sortie
# standard, une ligne ; 5, GitHub illisible, la cause sur la sortie d'erreur. La règle d'abord (rulesets et ancienne
# protection, `_exigence_de_la_base`) : non exigée, aucune discussion n'est lue ; illisible, elle compte comme exigée.
# Toute discussion non résolue compte, `outdated` comprise. Le texte d'un commentaire n'est ni lu ni recopié.
# L'API REST de GitHub ne dit pas si une discussion est résolue. La route des sessions cloud (`ccr/review_threads`) se lit
# d'abord, en un seul appel, sans page : elle ignore `page` et rendrait la même liste sans fin. Absente (404), et dans ce
# seul cas, GraphQL prend le relais, page par page : une lecture, la seule des scripts qui ne soit pas en REST.
discussions_ouvertes() { # <n> <base>
  local exige regle threads route="$DEPOT/pulls/$1/ccr/review_threads" lues total nombre ouvertes
  exige=$(_exigence_de_la_base "$2" 'select(.type == "pull_request") | .parameters.required_review_thread_resolution' \
    '.required_conversation_resolution | if . == null then false else .enabled end' 2>/dev/null)
  case $exige in
    non) return 0 ;;
    oui) regle="$2 les exige résolues avant la fusion" ;;
    *) regle="la règle de $2 sur les discussions n'a pas pu être lue, et compte comme exigée" ;;
  esac
  threads=$(lire_github "$route" --absent '"absente"') || return 5
  if [ "$threads" = '"absente"' ]; then
    route=graphql
    threads=$(_discussions_par_graphql "$1") || return 5
  fi
  # Une ligne de motif : un caractère de contrôle dans un nom de fichier n'en fait pas deux.
  lues=$(jq -r 'if type == "array" and all(.[]; type == "object" and (.resolved | type) == "boolean" and (.path | type) == "string") then . else error("forme") end
    | length, ([.[] | select(.resolved | not)] | length, (map((.path | gsub("[[:cntrl:]]"; "?")) + (if (.line | type) == "number" then ":\(.line)" else "" end)) | join(", ")))' <<<"$threads" 2>/dev/null) ||
    { echo "GitHub illisible ($route) : discussions de revue d'une forme inattendue" >&2; return 5; }
  { read -r total; read -r nombre; IFS= read -r ouvertes || :; } <<<"$lues"
  if [ "$nombre" != 0 ]; then
    printf '%s\n' "$nombre discussion(s) de revue non résolue(s) ($ouvertes) ; $regle : répondre ou corriger, puis marquer chaque discussion comme résolue ; le capitaine n'en résout jamais une"
    return 4
  fi
  [ "$route" != graphql ] && [ "$total" -ge 100 ] || return 0
  echo "$total discussions de revue lues, toutes résolues, mais la liste est peut-être tronquée ; $regle : une personne vérifie sur la PR qu'aucune ne reste ouverte"
  return 4
}
# Les discussions de la PR `<n>` par GraphQL, à la forme de la route des sessions cloud (`resolved`, `path`, `line`), en un
# tableau. Un curseur absent ou répété, ou plus de 50 pages : illisible (5), jamais une liste incomplète.
_discussions_par_graphql() { # <n>
  local page lue lues='' curseur='' suivant type=-F valeur=curseur=null
  local requete='query($owner: String!, $repo: String!, $n: Int!, $curseur: String) { repository(owner: $owner, name: $repo) { pullRequest(number: $n) { reviewThreads(first: 100, after: $curseur) { nodes { isResolved path line } pageInfo { hasNextPage endCursor } } } } }'
  for ((page = 1; page <= 50; page++)); do
    lue=$(lire_github graphql -f query="$requete" -F owner='{owner}' -F repo='{repo}' -F n="$1" "$type" "$valeur") || return 5
    suivant=$(jq -r 'if (.errors // []) != [] then error("erreurs") else .data.repository.pullRequest.reviewThreads end
      | if (.nodes | type) == "array" and (.pageInfo.hasNextPage | type) == "boolean" then .pageInfo else error("forme") end
      | if .hasNextPage then (.endCursor | if type == "string" and . != "" then . else error("curseur") end) else "" end' <<<"$lue" 2>/dev/null) &&
      { [ -z "$suivant" ] || [ "$suivant" != "$curseur" ]; } ||
      { echo "GitHub illisible (graphql) : discussions de revue d'une forme inattendue" >&2; return 5; }
    lues+="$lue"$'\n'
    if [ -z "$suivant" ]; then
      jq -s '[.[].data.repository.pullRequest.reviewThreads.nodes[] | {resolved: .isResolved, path, line}]' <<<"$lues" 2>/dev/null ||
        { echo "GitHub illisible (graphql) : discussions de revue d'une forme inattendue" >&2; return 5; }
      return 0
    fi
    curseur=$suivant type=-f valeur="curseur=$suivant"
  done
  echo "GitHub illisible (graphql) : plus de 50 pages de discussions de revue" >&2
  return 5
}

# Durée de l'attente de la CI d'un passage (une PR seule, jamais un lot, que lot.sh attend sans borne), en minutes : `attenteCi` de .claude/chaine.json, un entier de 60 à
# 100, lu sur origin/develop seulement (une PR ne règle pas l'attente du capitaine). Sans la clé ou sans contrat : 60 ;
# mal formée : 60, dit sur la sortie d'erreur. 100 au plus : une tâche de fond du capitaine vit 120 minutes, et
# `attendre_ci` peut attendre 10 minutes de plus le sommet et les checks. veille.sh allonge sa marge d'autant.
attente_ci_reglee() {
  local contrat a
  contrat=$(git show origin/develop:.claude/chaine.json 2>/dev/null) || { echo 60; return 0; }
  a=$(jq -r 'if type == "object" and has("attenteCi") then
      (.attenteCi | if type == "number" and . == floor and . >= 60 and . <= 100 then . else "illisible" end)
    else 60 end' <<<"$contrat" 2>/dev/null) && [[ "$a" =~ ^[0-9]+$ ]] || {
    echo "attente de la CI : la clé « attenteCi » de .claude/chaine.json (origin/develop) est illisible ou mal formée (minutes entières, 60 à 100) : 60" >&2
    a=60
  }
  echo "$a"
}

# Attend la CI exigée de `<sommet>`, la tête de la PR `<pr>` : le sommet sur la PR (5 min au plus), un check exigé
# apparu (5 min), puis le verdict de tous (`attente_ci_reglee`, 60 min par défaut). Liste des exigés lue dans la protection de develop : les checks du
# sommet ne montrent que ceux déjà créés, et un check de synthèse (qui attend toute une matrice) n'apparaît qu'en fin
# de matrice. Partagée par passer.sh et sujet.sh. Retours : 0 vert ; 1 rouge, la liste sur la sortie standard, une
# ligne « ␣␣nom : ÉTAT » par check ; 2 aucun check exigé apparu au bout de 5 min (CI non déclenchée) ; 3 encore en
# attente au bout de cette durée, les contrôles encore en attente sur la sortie standard, séparés par « , » ; 4, seulement sous
# ATTENDRE_CI_FIGEE=1 (`sujet.sh fusionner`), CI figée dès la première lecture d'un verdict (`etat_ci_des_lignes`, sans
# lecture de plus), « contrôles<TAB>minutes » sur la sortie standard, sans attendre la borne ; 5 GitHub illisible pendant l'attente (lire_github, motif sur la sortie d'erreur) : jamais lu
# comme « encore en attente » ni comme « aucun check ». 6 réglage du dépôt (checks_exiges : une règle de checks exigés vide).
# Au-delà de 60 min réglées, le verrou du passage (90 min) est rafraîchi toutes les 30 min d'attente, par
# `rafraichir_passage` ou par la fonction que nomme ATTENDRE_CI_RAFRAICHIR (lot.sh, qui en tient plusieurs).
# ATTENDRE_CI_SANS_BORNE=1 (lot.sh) : le verdict s'attend sans borne, jamais de retour 3 ; une lecture toutes les 30 s
# pendant la première heure, comptée depuis la date du commit `<sommet>`, puis toutes les 5 min ; les verrous rafraîchis
# avant 30 min d'attente ; à chaque heure pleine, la fonction que nomme ATTENDRE_CI_JOURNAL reçoit les minutes et les
# contrôles en attente. ATTENDRE_CI_RENDRE_A (secondes depuis l'époque Unix) : aucune pause, celles du début comprises,
# ne dépasse cet instant ; atteint, retour 7. Sans ces variables, rien ne change.
pause_ci() { # <secondes> ; retour 7 : l'instant ATTENDRE_CI_RENDRE_A est atteint
  local s=$1 reste
  if [ -n "${ATTENDRE_CI_RENDRE_A:-}" ]; then
    reste=$((ATTENDRE_CI_RENDRE_A - $(date +%s)))
    [ "$reste" -gt 0 ] || return 7
    [ "$s" -le "$reste" ] || s=$reste
  fi
  sleep "$s" || :
}
attendre_ci() {
  local n=$1 sommet=$2 requis etats rouges attente nom c vu s depuis tours i sans_borne=${ATTENDRE_CI_SANS_BORNE:-0}
  local origine=0 rafraichi=0 heures=0 age t
  if [ "$sans_borne" = 1 ]; then
    rafraichi=$(date +%s)
    origine=$(git show -s --format=%ct "$sommet" 2>/dev/null) && [[ "$origine" =~ ^[0-9]+$ ]] || origine=$rafraichi
    heures=$(((rafraichi - origine) / 3600))
  fi
  tours=$(($(attente_ci_reglee) * 2)) # une lecture toutes les 30 s
  for _ in $(seq 1 60); do
    s=$(pr_sommet "$n") || return 5
    [ "$s" = "$sommet" ] && break
    pause_ci 5 || return 7
  done
  requis=$(checks_exiges) || return $? # 5 illisible, 6 réglage du dépôt
  requis=$(jq -r '.[]' <<<"$requis")
  # Les verts d'avant la dernière sortie du brouillon ne comptent pas (P-79, `checks_commit`).
  depuis=$(sortie_du_brouillon "$n") || return 5
  vu=0
  for _ in $(seq 1 30); do
    etats=$(checks_commit "$sommet" "$depuis") || return 5
    # Pas de `grep -q` : sous pipefail, `gh` tué par SIGPIPE ferait échouer le test. La liste passe par l'environnement :
    # l'awk de macOS refuse une variable `-v` de plusieurs lignes.
    [ "$(printf '%s\n' "$etats" | REQUIS="$requis" awk -F '\t' 'BEGIN { n = split(ENVIRON["REQUIS"], t, "\n"); for (i = 1; i <= n; i++) if (t[i] != "") e[t[i]] = 1 } ($1 in e) { v = 1 } END { print v + 0 }')" = 1 ] && { vu=1; break; }
    pause_ci 10 || return 7
  done
  [ "$vu" = 1 ] || return 2
  i=0
  attente=''
  while [ "$sans_borne" = 1 ] || [ "$i" -lt "$tours" ]; do
    i=$((i + 1))
    [ "$sans_borne" = 1 ] || [ "$tours" -le 120 ] || [ $((i % 60)) != 0 ] || "${ATTENDRE_CI_RAFRAICHIR:-rafraichir_passage}" >&2
    etats=$(checks_commit "$sommet" "$depuis") || return 5
    attente=''
    rouges=''
    while IFS= read -r nom; do
      c=$(printf '%s\n' "$etats" | awk -F '\t' -v n="$nom" '$1 == n { c = $2 } END { print c }')
      case "$c" in
        SUCCESS | SKIPPED | NEUTRAL) ;;
        FAILURE | CANCELLED | TIMED_OUT | ACTION_REQUIRED | STARTUP_FAILURE | ERROR) rouges="$rouges  $nom : $c"$'\n' ;;
        *) attente="$attente${attente:+, }$nom" ;;
      esac
    done <<<"$requis"
    if [ -n "$rouges" ]; then printf '%s' "$rouges"; return 1; fi
    [ -n "$attente" ] || return 0
    if [ "${ATTENDRE_CI_FIGEE:-0}" = 1 ]; then
      c=$(etat_ci_des_lignes "$etats" "$(jq -Rnc '[inputs | select(. != "")]' <<<"$requis")")
      case "$c" in "figée : "*) printf '%s\n' "${c#figée : }"; return 4 ;; esac
    fi
    s=30
    if [ "$sans_borne" = 1 ]; then
      t=$(date +%s)
      age=$((t - origine))
      [ "$age" -lt 3600 ] || s=300
      if [ $((age / 3600)) -gt "$heures" ]; then
        heures=$((age / 3600))
        "${ATTENDRE_CI_JOURNAL:-:}" $((age / 60)) "$attente"
      fi
      if [ $((t + s - rafraichi)) -ge 1800 ]; then
        "${ATTENDRE_CI_RAFRAICHIR:-rafraichir_passage}" >&2
        rafraichi=$t
      fi
    fi
    pause_ci "$s" || return 7
  done
  printf '%s\n' "$attente"
  return 3
}

# Arbre du squash ≠ arbre testé, vu après une fusion acceptée par GitHub (passer.sh, sujet.sh) : le code entré n'est
# pas celui que la CI a jugé. Une fusion ne se défait pas d'elle-même : le script qui a fusionné commente la PR (il a
# les deux arbres), retire `à-fusionner`, écrit la ligne `ARBRE DIFFÉRENT`, et sort en 12 ; la boucle s'arrête, le
# capitaine le dit à son lanceur. Le commentaire manqué est dit, la sortie reste 12.
MARQUE_ARBRE='<!-- arbre-different-capitaine -->'
signaler_arbre_different() { # <pr> <sommet testé> <squash> (squash vide : introuvable)
  local n=$1 teste=$2 squash=${3:-} a_teste a_squash ecart corps
  a_teste=$(git rev-parse "$teste^{tree}" 2>/dev/null) || a_teste='?'
  if [ -n "$squash" ]; then
    a_squash=$(git rev-parse "$squash^{tree}" 2>/dev/null) || a_squash='?'
    ecart=$(git -c core.quotePath=false diff --no-renames --name-only "$teste" "$squash" 2>/dev/null | sed 's/^/- `/; s/$/`/') ||
      ecart='(diff illisible)'
  else
    squash='introuvable'
    a_squash='?'
    ecart='(squash introuvable dans la branche cible)'
  fi
  corps=$(printf '%s\nLe capitaine a fusionné cette PR, mais **arbre du squash ≠ arbre testé** : le code entré n'"'"'est pas celui que la CI a jugé.\n\n- squash : `%s` (arbre `%s`)\n- sommet testé : `%s` (arbre `%s`)\n\nFichiers qui diffèrent (`git diff --name-only %s %s`) :\n\n%s\n\nLa boucle du capitaine s'"'"'est arrêtée : une fusion ne se défait pas d'"'"'elle-même, un humain examine (`git diff %s %s`).\n\n---\n_Generated by [Claude Code](https://claude.ai/code)_' \
    "$MARQUE_ARBRE" "$squash" "$a_squash" "$teste" "$a_teste" "$teste" "$squash" "${ecart:-(aucun)}" "$teste" "$squash")
  commenter "$n" "$corps" || echo "#$n : commentaire « arbre du squash ≠ arbre testé » NON posé (gh refusé) : le poser à la main" >&2
  retirer_label "$n" à-fusionner
  echo "ARBRE DIFFÉRENT : #$n, squash $squash (arbre $a_squash) ≠ sommet testé $teste (arbre $a_teste) : arbre du squash ≠ arbre testé, la boucle s'arrête, un humain examine"
}

# Verrou du passage (plusieurs capitaines sur la même file, décision P-2 du produit). Au début de chaque passage
# (passer.sh, `sujet.sh fusionner`, `sujet.sh relancer`), le capitaine pose sur la PR un commentaire visible, « Passage
# du capitaine `<id>` depuis <hh:mm> UTC », qui porte la marque invisible `<!-- capitaine:passage <id> <epoch> -->`
# (l'heure de la pose ou du dernier rafraîchissement, en secondes depuis l'époque Unix, réécrite à chaque tour), puis
# relit les commentaires. Un autre capitaine qui a posé AVANT lui (id plus petit : l'ordre de GitHub départage deux
# capitaines arrivés à la même seconde) une marque sans `<!-- capitaine:fin -->`, datée à moins de 90 minutes du
# `created_at` du sien, tient la PR : le capitaine retire son commentaire et la saute, sans renvoi. La date d'une marque
# est le plus tard de son epoch et de son `created_at` (un epoch en retard ne la rajeunit jamais : un verrou vit au moins
# 90 minutes depuis sa pose), son seul `created_at` si l'epoch est illisible ou plus de 5 minutes en avance sur le
# `created_at` du lecteur (règle de `FILTRE_PASSAGE`, ci-dessous : un verrou sans nouvelles meurt 90 minutes après la
# plus tardive de sa création et de son epoch compté, jamais de gel) ; jamais
# `updated_at` (la documentation de GitHub ne dit pas noir sur blanc qu'une édition l'avance : décision de
# l'architecte). Ne comptent que les commentaires d'un compte de l'organisation
# (`author_association` OWNER, MEMBER ou COLLABORATOR) : deux capitaines de deux personnes publient sous deux comptes,
# donc le compte du capitaine (`gh api user`, filtre des renvois) ne départage rien ici, et les sessions d'une même
# personne publient sous un même compte, d'où l'id de session. Un commentaire, pas un label : un label de plus
# changerait les neuf labels du socle, et il ne dirait ni qui ni depuis quand. La sûreté vient de la règle
# d'ascendance (deux capitaines ne font jamais entrer une PR non testée) : le verrou n'évite que le travail en double.
# À toute sortie, la trappe de l'appelant joue `finir_passage` (« terminé », la marque de fin), posée avant
# `prendre_passage` : un TERM ou un INT pendant la pose ou la relecture termine le commentaire (pose lancée sans id
# connu : `finir_passage` relit les commentaires et termine ses marques vivantes) ; pendant l'attente de la CI,
# `rafraichir_passage` à chaque tour. Un passage tué par KILL laisse un verrou qui expire 90 minutes après sa dernière
# date comptée (sa création, ou son dernier epoch, s'il n'est pas en avance sur le lecteur : `FILTRE_PASSAGE`).
# Le témoin (A-245) : une fois son commentaire posé, `prendre_passage` écrit `<git-common-dir>/capitaine-passages/<n>`,
# une ligne « <id du commentaire> <CAPITAINE_ID> <epoch> ». `retirer_passage` et `finir_passage` le retirent, sauf un
# PATCH de `finir_passage` en échec (le témoin reste). Un passage tué par KILL le laisse : au démarrage suivant, la
# boucle (boucle.sh, verrou `flock` pris) relit la PR sur GitHub, dit au journal ce que le passage a fait, et termine
# le commentaire si le `CAPITAINE_ID` est le sien. Un `passer.sh` ou un `sujet.sh fusionner` lancé à la main pendant
# ce démarrage serait lu comme mort : jamais d'action manuelle sans avoir arrêté la veille et la boucle.
# `CAPITAINE_ID` : l'id de la session du capitaine, sans valeur par défaut ; il entre dans un commentaire HTML, d'où
# sa forme fermée.
capitaine_id_valide() { [[ "${1-}" =~ ^[A-Za-z0-9_-]{1,100}$ ]]; }
PASSAGE_PR=''
PASSAGE_COMMENTAIRE=''
PASSAGE_ANCIENS=''
PASSAGE_TOUR=0
PASSAGE_MOTIF=''
PASSAGE_POSE_LANCEE='' # 1 : POST du commentaire lancé, son id pas encore lu (finir_passage relit alors)
# Le dossier des témoins ; échec hors dépôt git (aucun témoin, le passage se fait comme avant).
dossier_temoins() {
  local c
  c=$(git rev-parse --path-format=absolute --git-common-dir 2>/dev/null) && [ -n "$c" ] || return 1
  echo "$c/capitaine-passages"
}
poser_temoin() {
  local d
  d=$(dossier_temoins) && mkdir -p "$d" 2>/dev/null &&
    printf '%s %s %s\n' "$2" "${CAPITAINE_ID-}" "$(epoch_passage)" > "$d/$1.nouveau" 2>/dev/null &&
    mv "$d/$1.nouveau" "$d/$1" 2>/dev/null || :
}
retirer_temoin() {
  local d
  d=$(dossier_temoins) && rm -f "$d/$1" 2>/dev/null || :
}
# Horloge du verrou : celle de la machine. `PASSAGE_HORLOGE_BANC` (secondes depuis l'époque Unix, pour les bancs
# seulement : l'epoch des marques suit alors les dates du faux GitHub) la fixe ; elle ne règle que cette heure-là, et
# seulement si `FAUX_GH` (le faux GitHub des bancs) est posé et non vide. Posée sans lui (en production) : ignorée,
# avec un seul avertissement sur la sortie d'erreur, donné ici, au chargement, avant tout verdict, puis retirée de
# l'environnement : `epoch_passage` n'avertit jamais, et rien n'est écrit après la ligne de `sortir`, même depuis la
# trappe EXIT (`finir_passage`), car la boucle lit le verdict sur la dernière ligne de la sortie.
if [ -n "${PASSAGE_HORLOGE_BANC-}" ] && [ -z "${FAUX_GH-}" ]; then
  echo "verrou du passage : PASSAGE_HORLOGE_BANC ignorée hors des bancs (FAUX_GH absent ou vide), horloge de la machine" >&2 || :
  unset PASSAGE_HORLOGE_BANC
fi
epoch_passage() {
  if [[ "${PASSAGE_HORLOGE_BANC-}" =~ ^[0-9]{1,12}$ ]]; then
    printf '%s\n' "$PASSAGE_HORLOGE_BANC"
    return 0
  fi
  date -u +%s
}
heure_passage() { jq -nr --argjson e "$(epoch_passage)" '$e | strftime("%H:%M")'; }
PIED_DE_PAGE=$'\n\n---\n_Generated by [Claude Code](https://claude.ai/code)_'
corps_passage() { # <« depuis … » ou « terminé à … »> [fin]
  local marque
  marque="<!-- capitaine:passage $CAPITAINE_ID $(epoch_passage) -->"
  if [ "${2:-}" = fin ]; then
    printf 'Passage du capitaine `%s` %s.\n%s\n<!-- capitaine:fin -->%s' "$CAPITAINE_ID" "$1" "$marque" "$PIED_DE_PAGE"
  else
    printf 'Passage du capitaine `%s` %s : un autre capitaine saute cette PR jusqu'"'"'à la fin du passage.\n%s%s' "$CAPITAINE_ID" "$1" "$marque" "$PIED_DE_PAGE"
  fi
}
# Décision du verrou, pure : les commentaires (pages de `issues/<n>/comments` sur l'entrée, concaténées) lus avec
# `--arg moi <CAPITAINE_ID> --argjson mien <id du sien> --arg cree <created_at du sien>`. Rend { tenu, anciens } :
# `tenu` « <autre> <date> » de la plus ancienne marque vivante d'un autre capitaine posée avant la sienne, ou null (date :
# le plus tard de l'epoch du corps et du `created_at` de la marque, sinon son `created_at`) ;
# `anciens` les ids de ses propres marques vivantes d'un passage précédent (tué), que finir_passage termine.
# Une date illisible fait échouer jq : le verrou est alors illisible, jamais libre. Un epoch illisible (lettres, plus de
# 12 chiffres, plus de 40 caractères, vide) laisse la marque datée par son `created_at`, jamais ignorée (la capture
# reste bornée à 40 caractères). Un epoch en avance de plus de 5 minutes sur le `created_at` du sien (`$t`, celui du
# lecteur : horloge en avance, valeur fausse) ne compte pas tant qu'il le reste : la marque est datée par son
# `created_at`. Mais `$t` avance d'un lecteur à l'autre : le même epoch se met à compter quand un lecteur plus tardif
# le rattrape, et une marque figée posée par une horloge en avance peut revivre, jusqu'à E + 90 minutes (décision A-55
# de l'architecte : la règle reste, aucune fusion non testée, jamais de gel). Un verrou sans nouvelles meurt donc
# 90 minutes après la plus tardive de sa création et de son epoch compté. Un epoch en retard (horloge en retard, `0`)
# ne date jamais la marque avant son `created_at` : le verrou vit au moins 90 minutes depuis sa pose.
# shellcheck disable=SC2016
FILTRE_PASSAGE='def marque: [.body | match("<!-- capitaine:passage ([A-Za-z0-9_-]{1,100})(?: ([^ ]{0,40})[^ ]*)? -->"; "g") | .captures] | first;
  ($cree | fromdateiso8601) as $t
  | [.[][] | select(.author_association == "OWNER" or .author_association == "MEMBER" or .author_association == "COLLABORATOR")
    | select((.body | contains("<!-- capitaine:fin -->")) | not)
    | marque as $c | select($c != null)
    | (if ($c[1].string // "" | test("^[0-9]{1,12}$")) then ($c[1].string | tonumber) else null end) as $e
    | (.created_at | fromdateiso8601) as $pose
    | {id, m: $c[0].string, date: (if $e != null and $e <= $t + 300 then ([$e, $pose] | max) else $pose end)}
    | select(.id != $mien)] as $vivantes
  | { tenu: ([$vivantes[] | select(.m != $moi and .id < $mien and .date > $t - 5400)]
        | sort_by(.id) | first | if . == null then null else "\(.m) \(.date | todate)" end),
      anciens: [$vivantes[] | select(.m == $moi) | .id] }'
# Les verrous vivants de la PR `<n>`, lus sans rien écrire : la décision de `FILTRE_PASSAGE`, comme la lirait un passage
# qui poserait sa marque maintenant (`mien` au-dessus de tout id, `cree` à l'heure de `epoch_passage`) : { tenu, anciens }.
# Retours : 5 lecture GitHub en panne ; 1 une date illisible.
verrous_de() {
  local lus
  lus=$(lire_github "$DEPOT/issues/$1/comments?per_page=100" --paginate) || return 5
  jq -cs --arg moi "$CAPITAINE_ID" --argjson mien 9007199254740991 --arg cree "$(jq -nr --argjson e "$(epoch_passage)" '$e | todate')" \
    "$FILTRE_PASSAGE" <<<"$lus" 2>/dev/null || return 1
}
# Les lots ouverts (lot.sh) : les PR de tête `lot/…` du dépôt lui-même, vers develop, écrites par un compte de
# l'organisation, dont le corps commence par la marque `<!-- lot-capitaine <CAPITAINE_ID> -->`. Un tableau JSON, le plus
# ancien d'abord : { n, capitaine, branche, sommet, prises: [{ n, sha, titre }], citees, forme }. `prises` : les
# lignes « - <titre> (#<n>) — `<sha>` » du corps ; `sommet` : celui de la ligne « Sommet du lot : `<sha>` » ; `forme` :
# false si l'une de ces lignes est mal formée, répétée ou absente ; `citees` : les numéros des PR prises ; d'une liste
# mal formée, tous ceux qui s'y lisent. Entrée : des PR en JSON REST (pages d'une liste, ou une PR).
filtre_lots() {
  jq -cs '[.[] | if type == "array" then .[] else . end
    | select(.state == "open" and .base.ref == "develop" and (.head.ref | startswith("lot/")))
    | select((.head.repo.full_name // "") != "" and .head.repo.full_name == .base.repo.full_name)
    | select(.author_association == "OWNER" or .author_association == "MEMBER" or .author_association == "COLLABORATOR")
    | ((.body // "") | gsub("\r"; "")) as $corps
    | ($corps | capture("^<!-- lot-capitaine (?<id>[A-Za-z0-9_-]{1,100}) -->\n")? // null) as $marque
    | select($marque != null)
    | [$corps | split("\n")[] | select(startswith("- "))] as $lignes
    | [$lignes[] | capture("^- (?<titre>.*) \\(#(?<n>[0-9]{1,12})\\) — `(?<sha>[0-9a-f]{40})`$")? | .n |= tonumber] as $prises
    | [$corps | split("\n")[] | select(startswith("Sommet du lot"))] as $sommets
    | ([$sommets[] | capture("^Sommet du lot : `(?<s>[0-9a-f]{40})`$")? | .s] | first // "") as $sommet
    | (($prises | length) >= 2 and ($prises | length) == ($lignes | length) and ($sommets | length) == 1 and $sommet != ""
        and ([$prises[].n] | unique | length) == ($prises | length)) as $forme
    | { n: .number, capitaine: $marque.id, branche: .head.ref, sommet: $sommet, prises: $prises, forme: $forme,
        citees: (if $forme then [$prises[].n] else [$lignes[] | scan("\\(#([0-9]{1,12})\\)")[0] | tonumber] | unique end) }] | sort_by(.n)' 2>/dev/null
}
lots_ouverts() { # retour 5 : GitHub illisible
  local lus
  lus=$(lire_github "$DEPOT/pulls?state=open&base=develop&per_page=100" --paginate) || return 5
  filtre_lots <<<"$lus" || { echo "GitHub illisible ($DEPOT/pulls) : PR d'une forme inattendue" >&2; return 5; }
}
# Reprend, sans commentaire neuf, le verrou que ce capitaine tient encore sur la PR `<n>` (la reprise d'un lot, à chaque
# tour) : une seule marque de lui, datée de moins de 60 minutes (loin des 90 où un autre peut la prendre), rafraîchie.
# Retours : 0 repris (comme `prendre_passage`) ; 1 rien à reprendre, `prendre_passage` tranche ; 5 GitHub illisible.
reprendre_verrou() {
  local n=$1 lus id
  lus=$(lire_github "$DEPOT/issues/$n/comments?per_page=100" --paginate) || return 5
  # `moi` vide : `tenu` est la plus ancienne marque vivante, à qui qu'elle soit ; celle d'un autre l'emporte.
  id=$(jq -rs --arg nom "$CAPITAINE_ID" --arg moi "" --argjson mien 9007199254740991 --argjson e "$(epoch_passage)" --arg cree "$(jq -nr --argjson e "$(epoch_passage)" '$e | todate')" \
    ". as \$pages | ($FILTRE_PASSAGE) as \$tous | (\$tous.tenu // \"\" | split(\" \")) as \$t
      | if (\$t | length) == 2 and \$t[0] == \$nom and (\$t[1] | fromdateiso8601) > \$e - 3600 then
          \$nom as \$moi | (\$pages | $FILTRE_PASSAGE) as \$miens
          | if \$miens.tenu == null and (\$miens.anciens | length) == 1 then \$miens.anciens[0] else empty end
        else empty end" <<<"$lus" 2>/dev/null) || return 1
  [[ "$id" =~ ^[0-9]+$ ]] || return 1
  PASSAGE_PR=$n PASSAGE_COMMENTAIRE=$id PASSAGE_ANCIENS='' PASSAGE_TOUR=0 PASSAGE_MOTIF='' PASSAGE_POSE_LANCEE=''
  poser_temoin "$n" "$id"
  rafraichir_passage
}
# Pose le verrou sur la PR `<n>` (CAPITAINE_ID valide exigé de l'appelant). Retours : 0 pris par ce capitaine
# (PASSAGE_COMMENTAIRE gardé, la trappe de l'appelant doit jouer finir_passage) ; 1 tenu par un autre capitaine,
# son propre commentaire retiré, motif dans PASSAGE_MOTIF ; 2 pose impossible (écriture refusée) ; 3 lecture des
# commentaires refusée ou illisible après la pose (une panne, A-21 : l'appelant sort en 5, pause puis reprise). En 2 et
# 3, motif sur la sortie d'erreur, son commentaire retiré (ou terminé) s'il a été posé : jamais un passage sans verrou,
# jamais un verrou que personne ne tient.
prendre_passage() {
  local n=$1 erreur pose id cree lus decision tenu
  PASSAGE_PR=$n PASSAGE_COMMENTAIRE='' PASSAGE_ANCIENS='' PASSAGE_TOUR=0 PASSAGE_MOTIF=''
  erreur=$(mktemp)
  # Avant le POST : un signal qui tombe pendant lui (réponse en vol, `gh` tué avec le groupe) laisse un commentaire
  # posé dont l'id n'est pas lu ; la trappe le retrouve par relecture (finir_passage). Un POST refusé aussi : GitHub a
  # pu poser le commentaire et perdre la réponse.
  PASSAGE_POSE_LANCEE=1
  pose=$(gh api -X POST "$DEPOT/issues/$n/comments" -f body="$(corps_passage "depuis $(heure_passage) UTC")" \
    --jq '"\(.id) \(.created_at)"' 2>"$erreur" </dev/null) || {
    echo "verrou du passage : commentaire non posé sur #$n : $(grep . "$erreur" | tail -n 1 | masquer_url)" >&2
    rm -f "$erreur"
    return 2
  }
  rm -f "$erreur"
  read -r id cree <<<"$pose"
  if ! [[ "$id" =~ ^[0-9]+$ ]]; then
    echo "verrou du passage : réponse de GitHub sans id de commentaire sur #$n" >&2
    return 2
  fi
  PASSAGE_COMMENTAIRE=$id PASSAGE_POSE_LANCEE=''
  poser_temoin "$n" "$id"
  if ! lus=$(lire_github "$DEPOT/issues/$n/comments?per_page=100" --paginate) ||
    ! decision=$(jq -cs --arg moi "$CAPITAINE_ID" --argjson mien "$id" --arg cree "$cree" "$FILTRE_PASSAGE" <<<"$lus" 2>/dev/null); then
    echo "verrou du passage : commentaires de #$n illisibles (cause ci-dessus, ou date illisible) : son commentaire retiré, pas de passage sans verrou" >&2
    retirer_passage
    return 3
  fi
  PASSAGE_ANCIENS=$(jq -r '.anciens | map(tostring) | join(" ")' <<<"$decision")
  tenu=$(jq -r '.tenu // ""' <<<"$decision")
  if [ -n "$tenu" ]; then
    retirer_passage
    PASSAGE_ANCIENS=''
    PASSAGE_MOTIF="en passage chez le capitaine ${tenu%% *} depuis ${tenu#* } : sautée sans renvoi"
    return 1
  fi
}
# Retire son commentaire (PR tenue par un autre, ou relecture impossible) ; DELETE refusé : le termine.
retirer_passage() {
  [ -n "$PASSAGE_COMMENTAIRE" ] || return 0
  if ! gh api -X DELETE "$DEPOT/issues/comments/$PASSAGE_COMMENTAIRE" >/dev/null 2>&1 </dev/null; then
    finir_passage
    return 0
  fi
  retirer_temoin "$PASSAGE_PR"
  PASSAGE_COMMENTAIRE=''
}
# Rafraîchit le commentaire au début de chaque tour d'attente de la CI (le PATCH réécrit l'epoch de la marque, l'âge du
# verrou). En échec : une ligne sur la sortie d'erreur, le passage continue (au pire le verrou expire : travail en
# double, jamais une fusion non testée).
rafraichir_passage() {
  [ -n "$PASSAGE_COMMENTAIRE" ] || return 0
  PASSAGE_TOUR=$((PASSAGE_TOUR + 1))
  gh api -X PATCH "$DEPOT/issues/comments/$PASSAGE_COMMENTAIRE" \
    -f body="$(corps_passage "depuis $(heure_passage) UTC, tour $PASSAGE_TOUR")" >/dev/null 2>&1 </dev/null ||
    echo "verrou du passage : commentaire de #$PASSAGE_PR non rafraîchi (tour $PASSAGE_TOUR), le passage continue" >&2
}
# Termine son commentaire (« terminé », la marque de fin), et ses marques d'un passage précédent tué. Appelée par la
# trappe EXIT de l'appelant : en échec, une ligne sur la sortie d'erreur, jamais un autre code de sortie. Une pose
# lancée dont l'id n'a pas été lu (un signal pendant le POST) : relit les commentaires de la PR (`lire_github`) et
# termine les marques vivantes de ce capitaine ; une relecture en panne se dit en une ligne, comme un PATCH refusé.
finir_passage() {
  local id corps erreur lus cause pr=$PASSAGE_PR fini=1
  if [ -n "$PASSAGE_POSE_LANCEE" ] && [ -z "$PASSAGE_COMMENTAIRE" ]; then
    PASSAGE_POSE_LANCEE=''
    erreur=$(mktemp 2>/dev/null) || erreur=/dev/null
    if lus=$(lire_github "$DEPOT/issues/$PASSAGE_PR/comments?per_page=100" --paginate 2>"$erreur") &&
      lus=$(jq -rs --arg moi "${CAPITAINE_ID-}" --argjson mien 0 --arg cree 1970-01-01T00:00:00Z \
        "$FILTRE_PASSAGE | .anciens | map(tostring) | join(\" \")" <<<"$lus" 2>/dev/null); then
      PASSAGE_ANCIENS="$PASSAGE_ANCIENS $lus"
    else
      # Jamais un échec sous `set -e` (la trappe EXIT de l'appelant) : `$erreur` est vide quand `lire_github` a
      # réussi et que le filtre a échoué (date illisible), et grep rend alors 1.
      cause=$({ grep . "$erreur" 2>/dev/null || :; } | tail -n 1 | masquer_url) || cause=''
      echo "verrou du passage : commentaire de #$PASSAGE_PR non terminé (relecture impossible : ${cause:-commentaires illisibles}), il expirera 90 minutes après sa dernière date comptée" >&2 || :
    fi
    [ "$erreur" = /dev/null ] || rm -f "$erreur" || :
  fi
  [ -n "${PASSAGE_COMMENTAIRE}${PASSAGE_ANCIENS// /}" ] || return 0
  if ! corps=$(corps_passage "terminé à $(heure_passage) UTC" fin); then
    echo "verrou du passage : corps de fin illisible, commentaire(s) $PASSAGE_COMMENTAIRE $PASSAGE_ANCIENS de #$PASSAGE_PR non terminé(s)" >&2 || :
    PASSAGE_COMMENTAIRE='' PASSAGE_ANCIENS='' PASSAGE_POSE_LANCEE=''
    return 0
  fi
  for id in $PASSAGE_COMMENTAIRE $PASSAGE_ANCIENS; do
    gh api -X PATCH "$DEPOT/issues/comments/$id" -f body="$corps" >/dev/null 2>&1 </dev/null || {
      fini=0
      echo "verrou du passage : commentaire $id de #$PASSAGE_PR non terminé (il expirera 90 minutes après sa dernière date comptée)" >&2 || :
    }
  done
  [ "$fini" = 0 ] || retirer_temoin "$pr"
  PASSAGE_COMMENTAIRE='' PASSAGE_ANCIENS='' PASSAGE_POSE_LANCEE=''
  return 0
}

poser_label() { gh api -X POST "$DEPOT/issues/$1/labels" -f "labels[]=$2" >/dev/null; }
# Un label déjà absent n'est pas une erreur (404).
retirer_label() { gh api -X DELETE "$DEPOT/issues/$1/labels/$(uri "$2")" >/dev/null 2>&1 || true; }
commenter() { gh api -X POST "$DEPOT/issues/$1/comments" -f body="$2" >/dev/null; }
