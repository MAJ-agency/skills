#!/usr/bin/env bash
# Les gestes d'une session de relecture (skill relecture), joués par ce script et jamais collés à la main.
#
# Usage, depuis le dossier de la session (étape 2), puis depuis n'importe où :
#   bash '<dossier du skill>/scripts/gestes.sh' <sous-commande> '<brouillons>' [arguments]
#
# <brouillons> : <scratchpad>/relecture/pr-<n>-tour-<k>, un chemin absolu ; l'étape 2 le vide et le crée. Chaque
# sous-commande lit ce que l'étape 2 y a écrit (le dossier de la session, la base, la tête, le sommet) : la session
# ne retape aucun chemin, et aucune commande ne dépend du dossier où elle est lancée, sauf `c4-verifier` et
# `revenir`, qui contrôlent justement ce dossier.
#
#   etape2 '<brouillons>' '<base>' '<tête>' '<sommet>'  la base dans le dossier de la session, le sommet dans l'arbre à part
#   liste '<brouillons>'          la liste des fichiers (diff à trois points, ou `sujet.sh a-juger` vers un sujet)
#   diff '<brouillons>'           le diff relu, vérifié contre la liste ; ses lots, et ceux de la résolution, au-delà de 2 000 lignes de diff ou de 200 000 octets de fichiers entiers
#   axes '<brouillons>'           ce qui choisit les axes : revue exigée, chemins sensibles, ticket, binaires, relecture simple
#   delta '<brouillons>' '<sommet précédent>' [fusion]  à partir du deuxième tour : le diff relu depuis le sommet relu au tour précédent
#                                 (après une fusion de la base seule : sa résolution et le diff propre changé), ou la cause d'un repli
#   c1 '<brouillons>'             l'empreinte, les index générés (C1), l'arbre remis, l'empreinte reprise
#   garde '<brouillons>'          l'empreinte reprise juste avant le premier axe
#   contexte '<brouillons>'       le contexte du ticket (axe Ticket), lu dans l'arbre à part
#   accord '<brouillons>'         la ligne `Sensibles:` du ticket, lue sur le sujet (C3)
#   lus '<brouillons>' <i> [<lot>]  ce que l'axe <i> a lu, comparé au diff relu, ou au delta (<lot> : un rang, `delta-<j>`, `resolution` ou `resolution-<j>`)
#   tri '<brouillons>'            les constats de `tri.txt`, venus de develop ou non (PR de mise à jour)
#   depuis '<brouillons>' '<sommet précédent>'  les constats de `depuis.txt` : leur ligne, modifiée ou non depuis ce sommet
#   montrer '<brouillons>'        le fichier de `montrer.txt`, tel que le sommet l'écrit
#   c4 '<brouillons>'             le clone de `/security-review` (C4), prêt ; son chemin dans `c4-dossier.txt`
#   c4-verifier '<brouillons>'    depuis le clone : le diff que la commande intégrée lira est celui de la PR
#   revenir '<brouillons>'        depuis le dossier de la session : `origin/HEAD` remis, le clone retiré, vérifié
#   controle '<brouillons>' verdict|publie   le verdict relu comme la machine le lira
#   ranger '<brouillons>'         l'arbre à part retiré
#
# Sorties : 0 fait ; 1 un écart que la sous-commande mesure (non lus, vérification de C4, verdict hors forme) ;
# 2 ticket introuvable (contexte) ; 4 forme d'une PR de mise à jour refusée, ou sous-PR sans une seule base commune avec son
# sujet, sur sa ligne principale (C2) ; 11 refs absentes (a-juger) ;
# 12 non exécuté, la cause écrite ; 13 liste des index illisible (C1) ; 14 l'empreinte ou un état a changé, ou une
# consigne est sur le disque : aucun axe ; 15 une commande d'index ou un contrôle en échec (C1, à juger) ; 16 relecture
# suspendue sur la base (`relecture.mode`, étape 2) : aucun tour. La dernière
# ligne écrite est toujours « <sous-commande> : sortie <n> ». Une liste vide après un échec n'est jamais « rien » :
# chaque commande dont la sortie décide est lue par son code, et un échec écrit sa cause et sort en erreur.
set -euo pipefail
shopt -s inherit_errexit
export LC_ALL=C
# Des réglages git pour chaque commande du script et des scripts qu'il joue, ajoutés à ceux que la session porte déjà
# dans son environnement (`GIT_CONFIG_COUNT`, une réécriture d'URL par exemple), jamais à leur place. Ni fsmonitor ni
# crochet : ce que la PR exécute pendant `C1` peut en poser dans la configuration du dossier de la session.
config_git() {
  local n=${GIT_CONFIG_COUNT:-0}
  [[ $n =~ ^[0-9]+$ ]] || { printf '%s\n' "GIT_CONFIG_COUNT illisible : $n"; exit 12; }
  while [ $# -ge 2 ]; do
    export "GIT_CONFIG_KEY_$n=$1" "GIT_CONFIG_VALUE_$n=$2"
    n=$((n + 1))
    shift 2
  done
  export GIT_CONFIG_COUNT=$n
}
config_git core.fsmonitor false core.hooksPath ''

SOUS=${1:-}
trap 's=$?; printf "%s : sortie %s\n" "${SOUS:-gestes}" "$s"' EXIT
KIT=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd -P)
ARBRE_VIDE=4b825dc642cb6eb9a060e54bf8d69288fbee4904
# Les fichiers qu'une session charge comme consignes : jamais sur le disque d'un arbre qui porte la tête de la PR.
# Toute casse (un système de fichiers insensible à la casse lit `claude.md` comme `CLAUDE.md`), à toute profondeur,
# et tout `.claude`, dossier, fichier ou lien symbolique, sauf le contrat de la racine. Un lien de ces noms n'est
# jamais extrait : il ferait entrer ce qu'il désigne.
SANS_CONSIGNES=('/*' '![Cc][Ll][Aa][Uu][Dd][Ee].[Mm][Dd]' '![Cc][Ll][Aa][Uu][Dd][Ee].[Ll][Oo][Cc][Aa][Ll].[Mm][Dd]' '!.[Cc][Ll][Aa][Uu][Dd][Ee]/' '!.[Cc][Ll][Aa][Uu][Dd][Ee]' '/.claude/chaine.json')

dire() { printf '%s\n' "$@"; }
quitter() {
  local code=$1
  shift
  [ $# = 0 ] || printf '%s\n' "$@"
  exit "$code"
}
# grep qui ne sort en erreur que sur une vraie erreur (2), jamais parce qu'il ne trouve rien.
filtrer() { grep "$@" || [ $? = 1 ]; }
nom_sur() { [[ $1 =~ ^[A-Za-z0-9._/-]+$ && $1 != -* ]] || quitter 12 "nom refusé, hors de [A-Za-z0-9._/-] : aucune commande ne le reçoit"; }
lignes() { if [ -f "$1" ]; then wc -l < "$1" | tr -d ' '; else echo 0; fi; }

# Le dossier de brouillons d'un tour : un chemin absolu, `…/relecture/pr-<n>-tour-<k>`.
B=${2:-}
brouillons() {
  [[ $B == /* ]] || quitter 12 "brouillons : un chemin absolu est attendu"
  [[ $(basename -- "$B") =~ ^pr-([0-9]+)-tour-([0-9]+)$ ]] || quitter 12 "brouillons : le dossier se nomme pr-<n>-tour-<k>"
  N=${BASH_REMATCH[1]}
  [ "$(basename -- "$(dirname -- "$B")")" = relecture ] || quitter 12 "brouillons : le dossier est sous <scratchpad>/relecture"
  A=$B/arbre
}
# Ce que l'étape 2 a écrit : le dossier de la session, la base, la tête, le sommet. Sans eux, rien ne se joue.
lire_pr() {
  brouillons
  [ -s "$B/session.txt" ] && [ -s "$B/pr.txt" ] || quitter 12 "étape 2 absente : la jouer d'abord"
  S=$(cat "$B/session.txt")
  local pr
  mapfile -t pr < "$B/pr.txt"
  [ "${#pr[@]}" = 3 ] || quitter 12 "pr.txt hors de sa forme"
  base=${pr[0]} tete=${pr[1]} sommet=${pr[2]}
  nom_sur "$base"
  nom_sur "$tete"
  [[ $sommet =~ ^[0-9a-f]{40}$ ]] || quitter 12 "sommet hors de sa forme"
  [ -d "$A" ] || quitter 12 "arbre à part absent : rejouer l'étape 2"
}
# Les fichiers de consigne sur le disque d'un arbre (`.claude/chaine.json` à sa racine mis à part). Le `.claude` de
# la racine n'est mis à part que s'il est un vrai dossier : un lien de ce nom, comme tout lien `CLAUDE.md` ou
# `CLAUDE.local.md`, est une consigne. Une liste qui ne se calcule pas est un échec, jamais « aucune consigne ».
consignes_dans() {
  local d=$1 l
  l=$(cd "$d" && find . -path ./.git -prune -o \( -iname claude.md -o -iname claude.local.md -o -iname .claude \) -print) || return 1
  if [ -d "$d/.claude" ] && [ ! -L "$d/.claude" ]; then
    printf '%s\n' "$l" | { filtrer -vx './.claude'; } | { filtrer .; } | sort || return 1
    l=$(cd "$d" && find ./.claude -mindepth 1 -print) || return 1
    printf '%s\n' "$l" | { filtrer -vx './.claude/chaine.json'; } | { filtrer .; } | sort || return 1
    [ ! -L "$d/.claude/chaine.json" ] || dire './.claude/chaine.json, un lien'
  else
    printf '%s\n' "$l" | { filtrer .; } | sort || return 1
  fi
}
# L'empreinte d'un fichier de consigne : son contenu, ou ce que désigne un lien.
empreinte_de() {
  local t
  if [ -L "$1" ]; then t=$(readlink -- "$1") || return 1; printf 'lien:%s' "$t"; else git hash-object -- "$1"; fi
}
# Tout fichier de consigne que la session ou un axe peut charger : sous le dossier de la session et sous le
# scratchpad, et dans chaque dossier au-dessus d'eux. Un CLAUDE.md avec son empreinte, un `.claude/` par son nom.
consignes_autour() {
  local racine d f h
  for racine in "$S" "$(dirname -- "$(dirname -- "$B")")"; do
    find "$racine" \( -path "$S/.git" -o -path "$S/.relecture-securite" -o -path "$A/.git" \) -prune -o \
      \( -iname claude.md -o -iname claude.local.md \) \( -type f -o -type l \) -print0 | sort -z |
      while IFS= read -r -d '' d; do h=$(empreinte_de "$d") || exit 1; printf '%s %s\n' "$h" "$d"; done || return 1
    find "$racine" \( -path "$S/.git" -o -path "$S/.relecture-securite" \) -prune -o -iname .claude -print | sort || return 1
    d=$(dirname -- "$racine")
    while :; do
      for f in "$d/CLAUDE.md" "$d/CLAUDE.local.md" "$d/.claude/CLAUDE.md"; do
        if [ -f "$f" ] || [ -L "$f" ]; then h=$(empreinte_de "$f") || return 1; printf '%s %s\n' "$h" "$f"; fi
      done
      if [ -d "$d/.claude" ] || [ -L "$d/.claude" ]; then dire "$d/.claude"; fi
      [ "$d" != / ] || break
      d=$(dirname -- "$d")
    done
  done
}
# L'empreinte de ce que les axes recevront : les listes et les diffs du tour, le titre, le skill entier (prompts,
# critères, gabarit, ce script), les consignes autour, et l'état des deux dossiers. Appelée dans une liste `||`, où
# `set -e` ne joue pas : chaque commande y est lue par son code, et une empreinte qui ne se calcule pas est un échec,
# jamais un dossier « propre ».
# Copies conformes du plugin (défaut relevé en exploitation : la reprise des scripts du plugin dans un projet, relue
# ligne à ligne par les axes, a coûté 52 $ pour un code déjà relu dans le plugin). Un fichier changé sous un dossier que
# le plugin pose (scripts/chaine, agent, verify, docs, github, ci), et dont l'empreinte au sommet (`git rev-parse
# HEAD:<f>`) est celle d'un fichier du plugin qui joue ce script, est une copie conforme : il sort du diff relu, et le
# verdict le nomme. Une copie adaptée (un placeholder substitué, une ligne changée) n'a pas la même empreinte : relue.
# Sur la sortie standard, triés ; hors d'un plugin (aucun dossier `skills/` au-dessus du skill), rien.
copies_du_plugin() {
  local plugin f h empreintes
  plugin=$(cd "$KIT/../.." && pwd -P) || return 1
  [ "$(basename -- "$plugin")" = skills ] || return 0
  # Chemins absolus : dans un dépôt git, `git hash-object` lit les chemins relatifs depuis sa racine, pas d'ici.
  empreintes=$(find "$plugin" -type f -readable \( -path '*/scripts/*' -o -path '*/agent/*' \) ! -path '*/node_modules/*' |
    git hash-object --no-filters --stdin-paths | sort -u) || return 1
  { filtrer -E '^scripts/(chaine|agent|verify|docs|github|ci)/' "$B/fichiers.txt"; } | sort -u | while IFS= read -r f; do
    h=$(git -C "$A" rev-parse -q --verify "HEAD:$f" 2> /dev/null) || continue
    grep -Fxq -- "$h" <<< "$empreintes" && printf '%s\n' "$f"
    true
  done
}
# Copies reformatées (défaut relevé en exploitation : un `prettier --write` du projet avait reformaté les copies, faute du
# bloc `socle:poses-du-plugin` dans son `.prettierignore` ; environ 10 000 lignes de scripts sont entrées dans le diff
# relu). Un fichier changé sous les mêmes dossiers, qui n'est pas une copie conforme, et dont le contenu au sommet est
# celui d'un fichier du plugin de même nom à la mise en forme près : sans blancs ni fins de ligne, sans barre oblique
# inverse, guillemets doubles lus simples, sans point-virgule, sans virgule devant `)`, `]` ou `}`, sans parenthèses
# (Prettier en ajoute ou en retire autour d'une flèche). La comparaison est approchée : le fichier reste
# au diff relu, et il est seulement nommé, avec le remède. Sur la sortie standard, triés ; hors d'un plugin, rien.
mise_en_forme_ote() { tr -d ' \t\r\n\\' | tr '"' "'" | sed -e 's/;//g' -e 's/,\([])}]\)/\1/g' | tr -d '()'; }
reformatees_du_plugin() {
  local plugin f n s c sources
  plugin=$(cd "$KIT/../.." && pwd -P) || return 1
  [ "$(basename -- "$plugin")" = skills ] || return 0
  sources=$(find "$plugin" -type f -readable \( -path '*/scripts/*' -o -path '*/agent/*' \) ! -path '*/node_modules/*' | sort) || return 1
  { filtrer -E '^scripts/(chaine|agent|verify|docs|github|ci)/' "$B/fichiers.txt"; } | sort -u | { filtrer -Fxv -f "$B/copies.txt"; } | while IFS= read -r f; do
    git -C "$A" cat-file -e "HEAD:$f" 2> /dev/null || continue
    n=$(git -C "$A" cat-file blob "HEAD:$f" | mise_en_forme_ote) || exit 1
    [ -n "$n" ] || continue
    while IFS= read -r s; do
      [ -n "$s" ] || continue
      c=$(mise_en_forme_ote < "$s") || exit 1
      if [ "$c" = "$n" ]; then printf '%s\n' "$f"; break; fi
    done < <(printf '%s\n' "$sources" | { filtrer -E "/$(basename -- "$f" | sed 's/[][\.*^$/]/\\&/g')\$"; })
  done
}

empreinte() {
  local f h e
  for f in session.txt pr.txt fichiers.txt attendus.txt relus.txt diff.patch binaires.txt illisibles.txt sensibles.txt \
    binaires-sensibles.txt dispenses.txt index-supprimes.txt copies.txt reformatees.txt hors.txt sans-ecart.txt ticket.txt titre.txt resolution.patch resolution.txt; do
    if [ -f "$B/$f" ]; then h=$(git hash-object -- "$B/$f") || return 1; printf '%s %s\n' "$h" "$f"; else dire "absent $f"; fi
  done
  if [ -f "$B/delta.fait" ]; then h=$(git hash-object -- "$B/delta.fait") || return 1; printf '%s %s\n' "$h" delta.fait; fi
  if [ -d "$B/delta" ]; then
    find "$B/delta" -type f -print0 | sort -z | while IFS= read -r -d '' f; do h=$(git hash-object -- "$f") || exit 1; printf '%s %s\n' "$h" "${f#"$B"/}"; done || return 1
  fi
  if [ -d "$B/lots" ]; then
    find "$B/lots" -type f -print0 | sort -z | while IFS= read -r -d '' f; do h=$(git hash-object -- "$f") || exit 1; printf '%s %s\n' "$h" "${f#"$B"/}"; done || return 1
  fi
  find "$KIT" -type f -print0 | sort -z | while IFS= read -r -d '' f; do h=$(git hash-object -- "$f") || exit 1; printf '%s %s\n' "$h" "${f#"$KIT"/}"; done || return 1
  consignes_autour || return 1
  dire "état de la session :"
  e=$(git -C "$S" status --porcelain) || return 1
  [ -z "$e" ] || printf '%s\n' "$e"
  dire "état de l'arbre :"
  e=$(git -C "$A" status --porcelain --ignored) || return 1
  [ -z "$e" ] || printf '%s\n' "$e"
  dire "consignes de l'arbre :"
  e=$(consignes_dans "$A") || return 1
  [ -z "$e" ] || printf '%s\n' "$e"
}

etape2() {
  [ $# = 3 ] || quitter 12 "usage : etape2 '<brouillons>' '<base>' '<tête>' '<sommet>'"
  brouillons
  base=$1 tete=$2 sommet=$3
  nom_sur "$base"
  nom_sur "$tete"
  [[ $sommet =~ ^[0-9a-f]{40}$ ]] || quitter 12 "sommet hors de sa forme : 40 caractères hexadécimaux"
  S=$(git rev-parse --show-toplevel) || quitter 12 "le dossier courant n'est pas un dépôt git"
  S=$(cd "$S" && pwd -P)
  [ "$(basename -- "$S")" != .relecture-securite ] || quitter 12 "le dossier courant est le clone de C4 : revenir d'abord dans le dossier de la session"
  cd "$S"
  local etat
  etat=$(git status --porcelain) || quitter 12 "état du dossier de la session illisible"
  [ -z "$etat" ] || quitter 12 "dossier de la session pas propre"
  # Rien ne reste d'un tour ni d'une relance d'avant : ni brouillons, ni arbre, ni clone de C4.
  rm -rf -- "$(dirname -- "$B")" "$S/.relecture-securite"
  git worktree prune
  mkdir -p -- "$B"
  dire "$S" > "$B/session.txt"
  if [ "$(git rev-parse --is-shallow-repository)" != false ]; then git fetch -q --unshallow origin || quitter 12 "fetch impossible : le clone reste superficiel"; fi
  git fetch -q origin '+refs/heads/develop:refs/remotes/origin/develop' || quitter 12 "fetch de develop impossible"
  git fetch -q origin "+refs/heads/$base:refs/remotes/origin/$base" "+refs/heads/$tete:refs/remotes/origin/$tete" || quitter 12 "fetch de la base ou de la tête impossible"
  # L'interrupteur de la relecture (`relecture.mode` du contrat de la base, relue à l'instant ; décision du produit du
  # 2026-12-09) : suspendue, aucun tour ne se relit.
  if git show "origin/$base:.claude/chaine.json" 2> /dev/null | jq -e 'type == "object" and (.relecture | type) == "object" and .relecture.mode == "suspendue"' > /dev/null 2>&1; then
    quitter 16 "relecture suspendue sur origin/$base (\`relecture.mode\` de .claude/chaine.json) : aucun tour ne se relit ; le dire à qui a lancé la session, puis s'arrêter"
  fi
  # Les scripts joués sont ceux de la base.
  git switch -q --detach "origin/$base" || quitter 12 "la base ne se place pas dans le dossier de la session"
  git cat-file -e "$sommet^{commit}" 2> /dev/null || quitter 12 "sommet introuvable : $sommet"
  git worktree add -q --no-checkout --detach "$A" "$sommet" || quitter 12 "arbre à part non créé"
  git -C "$A" sparse-checkout set --no-cone "${SANS_CONSIGNES[@]}" || quitter 12 "arbre à part : l'extraction sans consignes a échoué"
  git -C "$A" checkout -q --detach "$sommet" || quitter 12 "arbre à part : le sommet ne s'extrait pas"
  [ "$(git -C "$A" rev-parse HEAD)" = "$sommet" ] || quitter 12 "l'arbre à part n'est pas au sommet distribué"
  local c
  c=$(consignes_dans "$A") || quitter 12 "consignes de l'arbre à part illisibles"
  [ -z "$c" ] || quitter 14 "consignes de la PR sur le disque de l'arbre à part :" "$c"
  printf '%s\n%s\n%s\n' "$base" "$tete" "$sommet" > "$B/pr.txt"
  dire "{{BASE}} : $S" "{{ARBRE}} : $A" "étape 2 : faite"
}

liste() {
  lire_pr
  cd "$S"
  # Chaque geste retire sa marque en partant ; la liste défait aussi ce qui se calcule sur elle.
  rm -rf -- "$B/liste.faite" "$B/fichiers.txt" "$B/a-juger.txt" "$B/maj" "$B/diff.fait" "$B/axes.fait" "$B/sensibles.txt" "$B/ticket.txt" "$B/binaires-sensibles.txt" "$B/c1" \
    "$B/delta.fait" "$B/delta" "$B"/lots/delta-*
  if [[ $base == sujet/* ]]; then
    if [ ! -d node_modules ]; then
      pnpm install --frozen-lockfile --prefer-offline > "$B/installation.log" 2>&1 || dire "installation en échec"
    fi
    local s=0
    bash "$S/scripts/chaine/sujet.sh" a-juger "$sommet" "$base" "$N" > "$B/a-juger.txt" 2> "$B/a-juger.err" || s=$?
    case $s in
      0) ;;
      4)
        if grep -q 'refusé par commitlint' "$B/a-juger.txt" "$B/a-juger.err"; then
          # Le témoin : le message du sommet de la base, qu'une fusion a déjà accepté.
          git log -1 --format=%B "origin/$base" | pnpm exec commitlint > /dev/null 2>&1 ||
            quitter 12 "commitlint ne tourne pas dans la session (le témoin est refusé) : C2 non exécuté"
        fi
        quitter 4 "forme refusée (C2) :" "$(cat "$B/a-juger.txt" "$B/a-juger.err")"
        ;;
      11) quitter 11 "refs absentes : refaire l'étape 2" ;;
      *) quitter 12 "a-juger en échec, sortie $s : aucune liste" ;;
    esac
    awk '/^$/ { n = 0; next } { l[++n] = $0 } END { for (i = 1; i <= n; i++) print l[i] }' "$B/a-juger.txt" > "$B/fichiers.txt"
    if grep -qx '' "$B/a-juger.txt"; then
      : > "$B/maj"
      dire "PR de mise à jour"
    fi
  else
    git -C "$A" -c core.quotePath=false diff --name-only --no-renames "origin/$base...HEAD" > "$B/fichiers.txt" ||
      quitter 12 "liste non écrite : git diff en échec (pas de base commune ?)"
  fi
  touch "$B/liste.faite"
  dire "liste : $(lignes "$B/fichiers.txt") fichiers"
}

# Le chemin d'un en-tête de diff, tel que la liste l'écrit (cité entre guillemets quand git le cite).
RELUS_SED=(-n -e 's/^diff --git a\/\(.*\) b\/\1$/\1/p' -e 's/^diff --git "a\/\(.*\)" "b\/\1"$/"\1"/p')
relus_de() { sed "${RELUS_SED[@]}" "$1" | sort -u; }

diff_relu() {
  lire_pr
  cd "$S"
  [ -f "$B/liste.faite" ] || quitter 12 "liste des fichiers absente"
  rm -rf -- "$B/lots" "$B/diff.fait" "$B/delta.fait" "$B/delta"
  rm -f -- "$B/diff.patch" "$B/index-supprimes.txt" "$B/supprimes-pr.txt" "$B/hors-zones.txt" "$B/copies.txt" "$B/reformatees.txt" "$B/stat.txt" "$B/attendus.txt" "$B/relus.txt" "$B/manquants.txt" "$B/binaires.txt" "$B/illisibles.txt" \
    "$B/resolution.patch" "$B/resolution.txt" "$B/fusion.txt"
  # Aucun attribut git ne joue (l'arbre vide pour source), les chemins sans citation des accents, sans renommages.
  export GIT_ATTR_SOURCE=$ARBRE_VIDE
  config_git core.quotePath false diff.renames false
  [ ! -f "$B/maj" ] || resolution
  # Les index à commande que la base ET la tête déclarent par un chemin littéral : la liste de chacune, lue par le
  # script de la base.
  local L='.index[] | objects | select((.commande // "") != "" and (.chemin | contains("*") | not)) | .chemin'
  bash -c '. "$1/scripts/chaine/github.sh" && index_json' _ "$S" > "$B/index-base.json" || quitter 12 "liste des index de la base illisible"
  jq -r "$L" < "$B/index-base.json" | sort -u > "$B/index-base.txt" || quitter 12 "liste des index de la base illisible"
  (cd "$A" && bash -c '. "$1/scripts/chaine/github.sh" && index_json' _ "$S") > "$B/index-tete.json" || quitter 12 "liste des index de la tête illisible"
  jq -r "$L" < "$B/index-tete.json" | sort -u > "$B/index-tete.txt" || quitter 12 "liste des index de la tête illisible"
  comm -12 "$B/index-base.txt" "$B/index-tete.txt" | { filtrer -Fxv scripts/docs/index-generes.json; } | { filtrer .; } > "$B/dispenses.txt"
  # Un index à commande que la base déclare et que la PR supprime sort aussi du diff relu, même si la tête ne le déclare
  # plus : il n'y a rien à régénérer ni à relire. Cas vécu : un index de 15 791 lignes supprimé, relu à chaque tour. Un
  # index que la PR modifie ou crée sans que la base le déclare reste relu.
  git -C "$A" -c core.quotePath=false diff --name-only --no-renames --diff-filter=D "origin/$base...HEAD" > "$B/supprimes-pr.txt" ||
    quitter 12 "liste des fichiers supprimés illisible"
  sort -u "$B/supprimes-pr.txt" | comm -12 - "$B/index-base.txt" | comm -23 - "$B/dispenses.txt" |
    { filtrer -Fxv scripts/docs/index-generes.json; } | { filtrer .; } > "$B/index-supprimes.txt"
  if [ ! -s "$B/fichiers.txt" ]; then
    : > "$B/attendus.txt"
    touch "$B/diff.fait"
    quitter 0 "aucun fichier à relire"
  fi
  git --attr-source="$ARBRE_VIDE" -C "$A" check-attr diff -- x > /dev/null 2>&1 || quitter 12 "git 2.40 ou plus est requis"
  local zones s=0
  copies_du_plugin > "$B/copies.txt" || quitter 12 "empreintes du plugin illisibles : copies non reconnues"
  reformatees_du_plugin > "$B/reformatees.txt" || quitter 12 "copies du plugin illisibles : copies reformatées non reconnues"
  cat "$B/copies.txt" "$B/index-supprimes.txt" > "$B/hors-zones.txt"
  mapfile -t zones < <(filtrer -Fxv -f "$B/hors-zones.txt" "$B/fichiers.txt")
  # Que des copies conformes : aucun diff à écrire, les listes qui suivent le disent.
  if [ "${#zones[@]}" -gt 0 ]; then
    (cd "$A" && REVUE_DIR="$B" bash "$S/scripts/chaine/diff-revue.sh" "origin/$base" "${zones[@]/#/:(literal)}") > "$B/diff-revue.out" 2> "$B/diff-revue.err" || s=$?
    cat "$B/diff-revue.err" >&2
    if [ "$s" != 0 ]; then
      [ "$s" = 1 ] && grep -q '^diff-revue : diff vide' "$B/diff-revue.err" || quitter 12 "diff non écrit, sortie $s"
    fi
  else
    : > "$B/diff.patch"
  fi
  [ -f "$B/diff.patch" ] || quitter 12 "diff non écrit : diff.patch absent"
  git -C "$A" diff --name-only --no-renames "origin/$base...HEAD" > "$B/ecarts-cites.txt" || quitter 12 "liste des écarts illisible"
  sort -u "$B/ecarts-cites.txt" > "$B/ecarts.txt"
  git -C "$A" diff --name-only --no-renames -z "origin/$base...HEAD" > "$B/ecarts.z" || quitter 12 "liste des écarts illisible"
  sort -u "$B/fichiers.txt" | comm -23 - "$B/dispenses.txt" | comm -23 - "$B/index-supprimes.txt" | comm -23 - "$B/copies.txt" > "$B/a-relire.txt"
  comm -23 "$B/a-relire.txt" "$B/ecarts.txt" > "$B/sans-ecart.txt"
  comm -12 "$B/a-relire.txt" "$B/ecarts.txt" > "$B/changes.txt"
  { filtrer -Ev '^pnpm-lock\.yaml$|\.snap$' "$B/changes.txt"; } > "$B/attendus.txt"
  [ -s "$B/attendus.txt" ] || cp "$B/changes.txt" "$B/attendus.txt"
  comm -23 "$B/changes.txt" "$B/attendus.txt" > "$B/hors.txt"
  relus_de "$B/diff.patch" > "$B/relus.txt"
  comm -23 "$B/attendus.txt" "$B/relus.txt" > "$B/manquants.txt"
  # Ce qui manque s'ajoute par la machine : le chemin lu octet pour octet dans la sortie -z de git, reconnu par son
  # rang dans la même liste telle que git la cite. La session n'écrit aucun chemin.
  local cites f i=0 g
  mapfile -t cites < "$B/ecarts-cites.txt"
  while IFS= read -r -d '' f; do
    [ "$i" -lt "${#cites[@]}" ] || quitter 12 "liste des écarts illisible : les deux formes ne s'accordent pas"
    g=0
    grep -Fxq -- "${cites[i]}" "$B/manquants.txt" || g=$?
    case $g in
      0) git -C "$A" diff --no-renames "origin/$base...HEAD" -- ":(literal)$f" >> "$B/diff.patch" || quitter 12 "diff non écrit : $f" ;;
      1) ;;
      *) quitter 12 "manquants.txt illisible" ;;
    esac
    i=$((i + 1))
  done < "$B/ecarts.z"
  [ "$i" = "${#cites[@]}" ] || quitter 12 "liste des écarts illisible : les deux formes ne s'accordent pas"
  relus_de "$B/diff.patch" > "$B/relus.txt"
  comm -23 "$B/attendus.txt" "$B/relus.txt" > "$B/manquants.txt"
  git -C "$A" diff --numstat --no-renames "origin/$base...HEAD" > "$B/numstat.txt" || quitter 12 "liste des binaires illisible"
  awk -F'\t' '$1 == "-" && $2 == "-" { print $3 }' "$B/numstat.txt" | sort -u | comm -12 - "$B/attendus.txt" > "$B/binaires.txt"
  # Les binaires que seule la résolution touche complètent la liste, avant le calcul des illisibles.
  if [ -s "$B/resolution.txt" ]; then binaires_resolution; fi
  # Un binaire qui n'est ni une image, ni une police, ni une archive de données : du code ou un texte que git ne lit
  # pas. Une archive qui porte du code exécutable (`.jar`, `.war`, `.whl`, `.nupkg`) est illisible.
  { filtrer -Eiv '\.(png|jpe?g|gif|webp|avif|ico|bmp|tiff?|heic|woff2?|ttf|otf|eot|zip|gz|tgz|tar|bz2|xz|7z)"?$' "$B/binaires.txt"; } > "$B/illisibles.txt"
  if [ -s "$B/manquants.txt" ]; then quitter 12 "manquent au diff relu :" "$(cat "$B/manquants.txt")"; fi
  lots "$B/diff.patch" "$B/relus.txt" lot
  if [ -s "$B/resolution.txt" ]; then lots "$B/resolution.patch" "$B/resolution.txt" resolution; fi
  touch "$B/diff.fait"
  [ -s "$B/attendus.txt" ] || [ -s "$B/resolution.txt" ] || dire "aucun axe"
  dire "diff relu : $(lignes "$B/relus.txt") fichiers, $(lignes "$B/diff.patch") lignes ; hors du diff : $(lignes "$B/hors.txt") ; sans écart : $(lignes "$B/sans-ecart.txt") ; binaires : $(lignes "$B/binaires.txt"), dont illisibles : $(lignes "$B/illisibles.txt")"
  if [ -s "$B/index-supprimes.txt" ]; then dire "index générés supprimés par la PR, hors du diff relu : $(lignes "$B/index-supprimes.txt")" "$(cat "$B/index-supprimes.txt")"; fi
  if [ -s "$B/copies.txt" ]; then dire "copies conformes du plugin, hors du diff relu : $(lignes "$B/copies.txt")" "$(cat "$B/copies.txt")"; fi
  if [ -s "$B/reformatees.txt" ]; then
    dire "copies reformatées du plugin, relues : $(lignes "$B/reformatees.txt")" "$(cat "$B/reformatees.txt")" \
      "remède : reposer ces copies, puis node scripts/docs/poses-du-plugin.mjs (bloc socle:poses-du-plugin de .prettierignore)"
  fi
  if [ -s "$B/illisibles.txt" ]; then dire "binaires illisibles (ni image, ni police, ni archive) :" "$(cat "$B/illisibles.txt")"; fi
  dire "{{DIFF}} : $B/diff.patch"
  if [ -s "$B/resolution.txt" ]; then
    dire "résolution de la fusion : $(lignes "$B/resolution.txt") fichiers"
    [ -d "$B/lots/resolution-1" ] || dire "{{DIFF}} de la résolution, pour l'axe Règles : $B/resolution.patch"
  fi
}

# Sur une PR de mise à jour, la résolution de la fusion se relit en entier : ce qu'elle change par rapport à la fusion
# automatique (`git show --remerge-diff`, git 2.36 ou plus), marqueurs de conflit compris. Ce que develop écrit et que
# la résolution retire n'est dans aucun autre diff relu : c'est le seul endroit où cela se lit.
resolution() {
  local f
  f=$(git -C "$A" rev-list --merges "$sommet" "^origin/$base" ^origin/develop) || quitter 12 "fusion illisible : la résolution ne se relit pas"
  [ -n "$f" ] && [ "$(printf '%s\n' "$f" | wc -l | tr -d ' ')" = 1 ] || quitter 12 "PR de mise à jour sans une fusion et une seule : la résolution ne se relit pas"
  git -C "$A" show --remerge-diff --format= --quiet "$f" > /dev/null 2>&1 ||
    quitter 12 "git 2.36 ou plus est requis (git show --remerge-diff) : la résolution de la fusion ne se relit pas"
  git -C "$A" show --remerge-diff --format= --no-renames --no-ext-diff "$f" > "$B/resolution.patch" || quitter 12 "diff de la résolution non écrit"
  relus_de "$B/resolution.patch" > "$B/resolution.txt"
  printf '%s\n' "$f" > "$B/fusion.txt"
}

# Un fichier de la résolution que git lit binaire contre l'un ou l'autre parent de la fusion, et que le diff relu ne
# porte pas (absent d'attendus.txt), est un binaire du tour : le premier parent voit la forme neuve que la résolution
# écrit, le second ce qu'elle jette de develop. Il complète binaires.txt, sans rien lui prendre.
binaires_resolution() {
  local f
  f=$(cat "$B/fusion.txt")
  git -C "$A" diff --numstat --no-renames "$f^1" "$f" > "$B/numstat-resolution-1.txt" || quitter 12 "liste des binaires de la résolution illisible"
  git -C "$A" diff --numstat --no-renames "$f^2" "$f" > "$B/numstat-resolution-2.txt" || quitter 12 "liste des binaires de la résolution illisible"
  cat "$B"/numstat-resolution-[12].txt | awk -F'\t' '$1 == "-" && $2 == "-" { print $3 }' | sort -u | comm -12 - "$B/resolution.txt" | comm -23 - "$B/attendus.txt" | sort -u - "$B/binaires.txt" -o "$B/binaires.txt"
}

# Les deux plafonds d'un lot. Un axe lit le diff de son lot et les fichiers entiers que ce diff touche (ses prompts le
# demandent) : 2 000 lignes de diff, et 200 000 octets de fichiers entiers au sommet (la somme des tailles des fichiers
# du lot). Défaut relevé en exploitation : un lot de moins de 2 000 lignes de diff portait de longs fichiers ; le
# sous-agent n'a jamais lu le dernier, et la relecture, incomplète, a été rejouée. Des octets, pas des lignes : une ligne
# de prose fait plusieurs centaines d'octets. 200 000 octets font de l'ordre de 60 000 jetons : il reste au sous-agent
# la place du diff du lot, de son prompt, des critères et des documents voisins qu'il lit.
PLAFOND_LIGNES=2000
PLAFOND_OCTETS=200000

# Au-delà de 2 000 lignes de diff ou de 200 000 octets de fichiers entiers, des lots : par zone (`apps/<x>`,
# `packages/<x>`, sinon le premier dossier, la racine à part), une zone entière dans un lot quand elle tient sous les deux
# plafonds, un fichier qui dépasse seul l'un des deux seul dans le sien. La taille d'un fichier entier est celle de son
# objet au sommet (`git ls-tree -l` de l'arbre à part, le chemin cité comme l'en-tête du diff le cite) ; un fichier
# supprimé, un binaire du tour (qu'aucun axe ne lit) ou un sous-module compte 0. La machine découpe le diff lui-même,
# en-tête par en-tête : l'union des lots est vérifiée, fichier pour fichier et ligne pour ligne. Trois appels : le diff
# relu (`lots diff.patch relus.txt lot`, lots `lots/lot-<i>/`), le delta d'un tour suivant (`lots delta/diff.patch
# delta/relus.txt delta`, lots `lots/delta-<j>/`) et, sur une PR de mise à jour, la résolution (`lots resolution.patch
# resolution.txt resolution`, lots `lots/resolution-<j>/`), chacun dans son dossier de travail : le cas « un seul lot »
# ne retire que le sien.
lots() {
  local patch=$1 liste=$2 nom=$3 total octets qui pre n i d W
  total=$(lignes "$patch")
  case $nom in
    lot) qui="le diff relu" pre=lots ;;
    delta) qui="le delta" pre="lots du delta" ;;
    *) qui="la résolution" pre="lots de la résolution" ;;
  esac
  mkdir -p "$B/lots"
  W=$(mktemp -d "$B/lots/travail-XXXXXX")
  # La taille de chaque fichier du sommet, sous son chemin cité ; les binaires du tour n'y sont pas (0).
  git -C "$A" -c core.quotePath=false ls-tree -r -l HEAD > "$W/arbre.txt" || quitter 12 "$pre : tailles des fichiers illisibles"
  awk -F'\t' 'FILENAME == ARGV[1] { b[$0] = 1; next } { split($1, m, " "); if (m[2] == "blob" && !($2 in b)) print m[4] "\t" $2 }' \
    "$B/binaires.txt" "$W/arbre.txt" > "$W/tailles.txt" || quitter 12 "$pre : tailles des fichiers illisibles"
  octets=$(awk -F'\t' 'FILENAME == ARGV[1] { l[$0] = 1; next } ($2 in l) { s += $1 } END { print s + 0 }' "$liste" "$W/tailles.txt") ||
    quitter 12 "$pre : tailles des fichiers illisibles"
  if [ "$total" -le "$PLAFOND_LIGNES" ] && [ "$octets" -le "$PLAFOND_OCTETS" ]; then
    rm -rf -- "$W"
    rmdir -- "$B/lots" 2> /dev/null || true
    return 0
  fi
  awk -v sortie="$W" -v plafond="$PLAFOND_LIGNES" -v plafond_o="$PLAFOND_OCTETS" -v tailles="$W/tailles.txt" '
    function cle(h,   r, n) {
      if (h ~ /^diff --git "a\//) { r = substr(h, 15); n = (length(r) - 5) / 2; return "\"" substr(r, 1, n) "\"" }
      r = substr(h, 14); n = (length(r) - 3) / 2; return substr(r, 1, n)
    }
    function zone(c,   p, n) {
      p = c; sub(/^"/, "", p); n = split(p, morceaux, "/")
      if (n == 1) return "."
      if ((morceaux[1] == "apps" || morceaux[1] == "packages") && n > 2) return morceaux[1] "/" morceaux[2]
      return morceaux[1]
    }
    FILENAME == tailles { t = index($0, "\t"); octet[substr($0, t + 1)] = substr($0, 1, t - 1) + 0; next }
    { if (/^diff --git /) { k = cle($0); ordre[++nf] = k } taille[k]++; texte[k] = texte[k] $0 "\n" }
    END {
      for (i = 1; i <= nf; i++) { z = zone(ordre[i]); if (!(z in tz)) zs[++nz] = z; tz[z] += taille[ordre[i]]; oz[z] += octet[ordre[i]]; fz[z] = fz[z] SUBSEP ordre[i] }
      lot = 0; plein = 0; plein_o = 0; dans = 0
      for (j = 1; j <= nz; j++) {
        z = zs[j]; m = split(substr(fz[z], 2), fichiers, SUBSEP)
        if (tz[z] <= plafond && oz[z] <= plafond_o) { ouvrir(tz[z], oz[z]); for (x = 1; x <= m; x++) place(fichiers[x]); plein += tz[z]; plein_o += oz[z]; dans++; continue }
        for (x = 1; x <= m; x++) { k = fichiers[x]; ouvrir(taille[k], octet[k]); place(k); plein += taille[k]; plein_o += octet[k]; dans++ }
      }
      print lot > (sortie "/nombre")
    }
    # Un lot neuf quand le lot courant ne reçoit pas t lignes et o octets de plus sans passer un plafond ; jamais un lot vide.
    function ouvrir(t, o) { if (lot == 0 || (dans > 0 && (plein + t > plafond || plein_o + o > plafond_o))) { lot++; plein = 0; plein_o = 0; dans = 0 } }
    function place(k,   d) { d = sortie "/" lot; printf "%s", texte[k] >> (d ".patch"); close(d ".patch"); print k >> (d ".attendus"); close(d ".attendus") }
  ' "$W/tailles.txt" "$patch"
  n=$(cat "$W/nombre")
  if [ "$n" = 1 ]; then
    rm -rf -- "$W"
    rmdir -- "$B/lots" 2> /dev/null || true
    [ "$nom" != lot ] || dire "un seul fichier, au-delà d'un plafond (2 000 lignes de diff, ou 200 000 octets de fichier entier) : un seul lot, le diff relu entier"
    return 0
  fi
  : > "$W/union.txt"
  for i in $(seq 1 "$n"); do
    d=$B/lots/$nom-$i
    mkdir -p -- "$d"
    mv -- "$W/$i.patch" "$d/diff.patch"
    mv -- "$W/$i.attendus" "$d/attendus.txt"
    [ -s "$d/diff.patch" ] || quitter 12 "$pre : le lot $i est vide"
    sort -u "$d/attendus.txt" -o "$d/attendus.txt"
    relus_de "$d/diff.patch" > "$d/relus.txt"
    cmp -s "$d/attendus.txt" "$d/relus.txt" || quitter 12 "$pre : le lot $i ne porte pas ses fichiers"
    comm -12 "$d/relus.txt" "$B/binaires.txt" > "$d/binaires.txt"
    cat "$d/relus.txt" >> "$W/union.txt"
  done
  [ -z "$(sort "$W/union.txt" | uniq -d)" ] || quitter 12 "$pre : un fichier est dans deux lots"
  sort -u "$W/union.txt" | cmp -s - "$liste" || quitter 12 "$pre : leur union n'est pas $qui"
  [ "$(cat "$B"/lots/"$nom"-*/diff.patch | wc -l | tr -d ' ')" = "$total" ] || quitter 12 "$pre : leurs lignes ne font pas $qui"
  rm -rf -- "$W"
  for i in $(seq 1 "$n"); do dire "lot $( [ "$nom" = lot ] && echo "$i" || echo "$nom-$i") : $(lignes "$B/lots/$nom-$i/relus.txt") fichiers, $(lignes "$B/lots/$nom-$i/diff.patch") lignes, {{DIFF}} : $B/lots/$nom-$i/diff.patch"; done
  dire "$pre : $n"
}

axes() {
  lire_pr
  cd "$S"
  [ -f "$B/liste.faite" ] || quitter 12 "liste des fichiers absente"
  [ -f "$B/diff.fait" ] || quitter 12 "diff relu absent : jouer diff d'abord"
  rm -f -- "$B/axes.fait" "$B/sensibles.txt" "$B/ticket.txt" "$B/binaires-sensibles.txt" "$B/sans-ligne.txt"
  if [ ! -s "$B/fichiers.txt" ] && [ ! -s "$B/resolution.txt" ]; then touch "$B/axes.fait"; quitter 0 "aucun fichier à relire : ni axe, ni C3, ni C4"; fi
  [ -s "$B/titre.txt" ] || quitter 12 "titre.txt absent : l'écrire par l'outil d'écriture de fichier"
  local s=0 ticket securite doc=non simple='' sd=0
  node "$S/scripts/chaine/revue-exigee.mjs" '' '' "origin/$base" < "$B/fichiers.txt" > /dev/null 2> "$B/revue-exigee.err" || s=$?
  case $s in
    0)
      # Un fichier du diff relu qu'aucune ligne de la table ne couvre (ni code pour revue-exigee.mjs, ni documentation : un
      # `.md` ; un `.mdx` exécute ses `export`, c'est du code) est du code : la revue est exigée, jamais aucun axe.
      { filtrer -Eiv '\.md"?$' "$B/attendus.txt"; } > "$B/sans-ligne.txt"
      if [ -s "$B/sans-ligne.txt" ]; then
        dire "revue exigée : oui, un fichier qu'aucune ligne de la table ne couvre est du code :"
        cat "$B/sans-ligne.txt"
      else
        dire "revue exigée : non"
        doc=oui
      fi
      ;;
    1) dire "revue exigée : oui" ;;
    *) quitter 12 "revue-exigee.mjs en échec, sortie $s" ;;
  esac
  (cd "$A" && node "$S/scripts/chaine/chemins-sensibles.mjs" "origin/$base" < "$B/fichiers.txt") > "$B/sensibles.txt" || quitter 12 "chemins-sensibles.mjs en échec : jamais « rien de sensible »"
  # Le moment de `/security-review` (`C4`), lu sur le contrat de la base : « par PR » (le défaut), ou « à la livraison
  # du sujet » quand `relecture.securityReview` vaut `livraison` et que la PR vise un sujet (`securityReviewExigee`). Un
  # contrat illisible, ou un revue-exigee.mjs posé d'avant, sans la fonction : « par PR ».
  # Le premier argument est un mot, jamais le chemin du module : `process.argv[1]` égal à ce chemin ferait jouer au
  # script son interface en ligne de commande (son point d'entrée), et la lecture sortirait en échec.
  securite=$({ git show "origin/$base:.claude/chaine.json" 2> /dev/null || true; } | node --input-type=module -e '
const m = await import(process.argv[2]);
const { readFileSync } = await import("node:fs");
const t = readFileSync(0, "utf8");
const c = typeof m.lireCleRelecture === "function" && t !== "" ? m.lireCleRelecture(t) : null;
const mode = c !== null && typeof c === "object" ? c.securityReview ?? "pr" : "pr";
const parPr = typeof m.securityReviewExigee !== "function" || m.securityReviewExigee({ sensible: true, securityReview: mode, base: process.argv[3] });
process.stdout.write(parPr ? "par PR" : "à la livraison du sujet");
' securite "$S/scripts/chaine/revue-exigee.mjs" "$base") || quitter 12 "revue-exigee.mjs en échec à la lecture de relecture.securityReview : jamais « à la livraison »"
  # La relecture simple (skill relecture, étape 4) : seulement après « revue exigée : non ». « oui » exige trois calculs,
  # avec les scripts de la base : le contrat lu par `lireCleRelecture` porte `documentationSimple` à `true` ;
  # `relectureSimple` rend vrai ; `double-relecture.mjs --documentation-simple` sort en 0. Chaque échec rend « non,
  # <cause> », jamais « oui », jamais une sortie en erreur. Le premier argument est un mot, jamais le chemin du module.
  if [ "$doc" = oui ]; then
    simple=$(node --input-type=module -e '
const m = await import(process.argv[2]);
const { readFileSync } = await import("node:fs");
const { spawnSync } = await import("node:child_process");
const g = spawnSync("git", ["show", `origin/${process.argv[3]}:.claude/chaine.json`], { encoding: "utf8" });
const t = g.status === 0 ? g.stdout : null;
const c = m.lireCleRelecture(t);
const dire = (x) => process.stdout.write(x);
if (c === null || c === "illisible" || typeof c !== "object") dire("contrat sans clé relecture ou illisible");
else if (c.documentationSimple !== true) dire("documentationSimple absent ou false");
else if (typeof m.relectureSimple !== "function") dire("revue-exigee.mjs sans relectureSimple");
else {
  const fichiers = readFileSync(process.argv[4], "utf8").split("\n").filter((f) => f !== "");
  dire(m.relectureSimple({ documentationSimple: true, fichiers, base: m.lireBase(`origin/${process.argv[3]}`) }) ? "oui" : "relectureSimple rend faux");
}
' simple "$S/scripts/chaine/revue-exigee.mjs" "$base" "$B/fichiers.txt" 2> /dev/null) || sd=$?
    if [ "$sd" != 0 ]; then
      simple="calcul de relectureSimple en échec (sortie $sd)"
    elif [ "$simple" = oui ]; then
      sd=0
      node "$S/scripts/chaine/double-relecture.mjs" --base "$base" --tete "$sommet" --titre "$(cat "$B/titre.txt")" --branche "$tete" --documentation-simple < "$B/fichiers.txt" > /dev/null 2>&1 || sd=$?
      case $sd in
        0) ;;
        20) simple="deux verdicts exigés" ;;
        *) simple="double-relecture.mjs en échec (sortie $sd)" ;;
      esac
    fi
  fi
  # Les tickets de la PR, un par ligne (une PR qui regroupe plusieurs tickets les cite tous dans son titre) ; un
  # identifiant.mjs posé d'avant, sans `tickets-de-pr` : le ticket seul de `ticket-de-pr`.
  ticket=$(node "$S/scripts/chaine/identifiant.mjs" tickets-de-pr "$(cat "$B/titre.txt")" "$tete" 2> /dev/null) ||
    ticket=$(node "$S/scripts/chaine/identifiant.mjs" ticket-de-pr "$(cat "$B/titre.txt")" "$tete") || quitter 12 "identifiant.mjs en échec : jamais « pas de ticket »"
  printf '%s' "${ticket:+$ticket$'\n'}" > "$B/ticket.txt"
  : > "$B/binaires-sensibles.txt"
  if [ -s "$B/binaires.txt" ]; then
    (cd "$A" && node "$S/scripts/chaine/chemins-sensibles.mjs" "origin/$base" < "$B/binaires.txt") > "$B/binaires-sensibles.txt" || quitter 12 "chemins-sensibles.mjs en échec sur les binaires"
  fi
  if [ -s "$B/resolution.txt" ]; then
    dire "résolution de la fusion : $(lignes "$B/resolution.txt") fichiers, que l'axe Règles lit"
    cat "$B/resolution.txt"
  fi
  dire "chemins sensibles : $(lignes "$B/sensibles.txt")"
  [ ! -s "$B/sensibles.txt" ] || cat "$B/sensibles.txt"
  [ ! -s "$B/sensibles.txt" ] || dire "/security-review : $securite"
  dire "ticket : $(paste -sd, "$B/ticket.txt" | sed 's/,/, /g' | grep . || echo aucun)" "binaires sous un chemin sensible : $(lignes "$B/binaires-sensibles.txt")"
  [ ! -s "$B/binaires-sensibles.txt" ] || cut -f1 "$B/binaires-sensibles.txt"
  dire "binaires illisibles : $(lignes "$B/illisibles.txt")"
  if [ "$doc" = oui ]; then
    if [ "$simple" = oui ]; then dire "relecture simple : oui"; else dire "relecture simple : non, $simple"; fi
  fi
  touch "$B/axes.fait"
}

# À partir du deuxième tour : le diff des seuls fichiers de la PR (ceux d'`attendus.txt`) changés depuis le sommet relu
# au tour précédent, `P`, dans `delta/`. Le diff entier n'est jamais touché : `axes`, `depuis`, `tri` et « Hors du diff
# relu » le lisent toujours. Tout ce qui ne se compare pas à `P` est un repli : une ligne « repli : <cause> », sortie 0,
# rien d'écrit, et le diff entier reste `{{DIFF}}`. Un échec d'une commande : sortie 12, rien d'écrit.
#
# La fusion de la base seule (défaut relevé en exploitation : un tour dont le seul changement était la mise à jour avec
# develop a relu toute la PR, 37 $) : quand le sommet ne diffère de `P` que par des fusions de la base, le delta ne
# porte pas ce que la base apporte. Il porte la résolution de chaque fusion (`git show --remerge-diff`, ce qu'elle
# change par rapport à la fusion automatique, vide sans résolution à la main), que l'axe Règles lit comme celle d'une PR
# de mise à jour, et les fichiers de la PR dont le diff propre a changé : le diff de la PR au sommet comparé à celui de
# la PR en `P`, aux numéros de ligne près. Le troisième argument `fusion` (après un tour validé) n'admet que ce mode.
delta() {
  lire_pr
  cd "$S"
  [ $# = 1 ] || [ $# = 2 ] && [ "${2-fusion}" = fusion ] || quitter 12 "usage : delta '<brouillons>' '<sommet précédent>' [fusion]"
  local P=$1 seule=${2:-} s=0 mbp mbs f
  [[ $P =~ ^[0-9a-f]{40}$ ]] || quitter 12 "sommet précédent hors de sa forme : 40 caractères hexadécimaux"
  [ -f "$B/diff.fait" ] || quitter 12 "diff relu absent : jouer diff d'abord"
  rm -rf -- "$B/delta.fait" "$B/delta" "$B/delta-travail" "$B"/lots/delta-*
  rmdir -- "$B/lots" 2> /dev/null || true
  # Aucun attribut git ne joue, les chemins sans citation des accents, sans renommages : comme le diff relu.
  export GIT_ATTR_SOURCE=$ARBRE_VIDE
  config_git core.quotePath false diff.renames false
  [ ! -f "$B/maj" ] || quitter 0 "repli : PR de mise à jour"
  # Hors d'une PR de mise à jour, la résolution relue vient du seul delta : celle d'un passage d'avant se retire.
  rm -rf -- "$B/resolution.patch" "$B/resolution.txt" "$B"/lots/resolution-*
  rmdir -- "$B/lots" 2> /dev/null || true
  git cat-file -e "$P^{commit}" 2> /dev/null || quitter 0 "repli : sommet précédent introuvable dans le clone"
  git merge-base --is-ancestor "$P" "$sommet" || s=$?
  case $s in
    0) ;;
    1) quitter 0 "repli : sommet précédent hors de l'histoire du sommet (push forcé ou rebase)" ;;
    *) quitter 12 "merge-base en échec" ;;
  esac
  mbp=$(git merge-base "$P" "origin/$base") && mbs=$(git merge-base "$sommet" "origin/$base") || quitter 0 "repli : base commune illisible"
  mkdir -p "$B/delta-travail"
  s=0
  fusion_seule "$B/delta-travail/fusions.txt" || s=$?
  case $s in
    0) delta_fusion ;;
    1) [ -z "$seule" ] || { rm -rf -- "$B/delta-travail"; quitter 0 "repli : le sommet ne diffère pas du sommet validé par la seule fusion de la base"; } ;;
    *) rm -rf -- "$B/delta-travail"; quitter 12 "chemin du sommet précédent au sommet illisible" ;;
  esac
  if [ "$mbp" != "$mbs" ]; then
    git diff --name-only --no-renames "$mbp" "$mbs" | sort -u > "$B/delta-travail/base.txt" || { rm -rf -- "$B/delta-travail"; quitter 12 "liste de la base fusionnée illisible"; }
    git diff --name-only --no-renames "$mbp" "$P" | sort -u - "$B/attendus.txt" > "$B/delta-travail/pr.txt" || { rm -rf -- "$B/delta-travail"; quitter 12 "liste des fichiers de la PR au sommet précédent illisible"; }
    comm -12 "$B/delta-travail/base.txt" "$B/delta-travail/pr.txt" > "$B/delta-travail/touches.txt"
    if [ -s "$B/delta-travail/touches.txt" ]; then
      f=$(cat "$B/delta-travail/touches.txt")
      rm -rf -- "$B/delta-travail"
      quitter 0 "repli : la base fusionnée depuis le sommet précédent touche des fichiers de la PR :" "$f"
    fi
  fi
  git diff --name-only --no-renames "$P" "$sommet" | sort -u > "$B/delta-travail/changes.txt" || { rm -rf -- "$B/delta-travail"; quitter 12 "liste des fichiers changés depuis le sommet précédent illisible"; }
  mkdir -p "$B/delta"
  comm -12 "$B/delta-travail/changes.txt" "$B/attendus.txt" > "$B/delta/attendus.txt"
  rm -rf -- "$B/delta-travail"
  dire "$P" > "$B/delta/sommet.txt"
  if [ ! -s "$B/delta/attendus.txt" ]; then
    touch "$B/delta.fait"
    quitter 0 "delta vide : aucun axe"
  fi
  ecrire_delta "$P"
  lots "$B/delta/diff.patch" "$B/delta/relus.txt" delta
  touch "$B/delta.fait"
  dire "delta : $(lignes "$B/delta/relus.txt") fichiers, $(lignes "$B/delta/diff.patch") lignes, depuis $P"
  [ -d "$B/lots/delta-1" ] || dire "{{DIFF}} : $B/delta/diff.patch"
}

# Le diff du delta, `git diff <de> <sommet>` des fichiers de `delta/attendus.txt`, vérifié fichier pour fichier.
ecrire_delta() {
  local reels=() fichier reel f
  while IFS= read -r fichier; do
    reel=$(chemin_reel "$fichier") || { rm -rf -- "$B/delta"; quitter 12 "chemin illisible : $fichier"; }
    reels+=(":(literal)$reel")
  done < "$B/delta/attendus.txt"
  git diff --no-renames --no-ext-diff "$1" "$sommet" -- "${reels[@]}" > "$B/delta/diff.patch" || { rm -rf -- "$B/delta"; quitter 12 "delta non écrit : git diff en échec"; }
  relus_de "$B/delta/diff.patch" > "$B/delta/relus.txt"
  if ! cmp -s "$B/delta/attendus.txt" "$B/delta/relus.txt"; then
    f=$(comm -23 "$B/delta/attendus.txt" "$B/delta/relus.txt")
    rm -rf -- "$B/delta"
    quitter 12 "delta : manquent au diff :" "$f"
  fi
}

# Le chemin de `P` au sommet, sur la ligne des premiers parents du sommet, ne porte-t-il que des fusions de la base et
# des commits d'index ? Une fusion de la base : deux parents, le premier sur ce chemin, le second dans `origin/<base>`
# (ce que la base a déjà fait entrer, donc déjà relu). Un commit d'index : un parent, et rien d'autre que des fichiers de
# `dispenses.txt`, que `C1` régénère. Au moins une fusion. Écrit les fusions, une par ligne, dans le fichier $1.
# Sortie 0 : oui ; 1 : non (un autre commit, un chemin qui ne part pas de `P`, aucune fusion) ; 2 : une commande en échec.
fusion_seule() {
  local sortie=$1 chemin c p1 p2 reste premier=1 n=0 s
  : > "$sortie" || return 2
  chemin=$(git rev-list --first-parent --parents --reverse "$P..$sommet") || return 2
  [ -n "$chemin" ] || return 1
  while read -r c p1 p2 reste; do
    [[ $c =~ ^[0-9a-f]{40}$ && $p1 =~ ^[0-9a-f]{40}$ ]] || return 2
    [ -z "$reste" ] || return 1
    if [ "$premier" = 1 ]; then
      [ "$p1" = "$P" ] || return 1
      premier=0
    fi
    if [ -n "$p2" ]; then
      s=0
      git merge-base --is-ancestor "$p2" "origin/$base" || s=$?
      case $s in 0) ;; 1) return 1 ;; *) return 2 ;; esac
      printf '%s\n' "$c" >> "$sortie" || return 2
      n=$((n + 1))
    else
      git diff --name-only --no-renames "$p1" "$c" > "$B/delta-travail/commit.txt" || return 2
      sort -u "$B/delta-travail/commit.txt" | comm -23 - "$B/dispenses.txt" > "$B/delta-travail/hors-index.txt" || return 2
      [ ! -s "$B/delta-travail/hors-index.txt" ] || return 1
    fi
  done <<< "$chemin"
  [ "$n" -gt 0 ] || return 1
}

# Le mode « fusion de la base seule » : la résolution de chaque fusion, et les fichiers de la PR dont le diff propre a
# changé entre `P` et le sommet. Un fichier de la PR que `P` ne changeait pas y entre toujours. Sort par `quitter`.
delta_fusion() {
  local fichier reel m n r
  local W=$B/delta-travail
  n=$(lignes "$W/fusions.txt")
  git diff --name-only --no-renames "$mbp" "$P" | sort -u > "$W/pr-avant.txt" || { rm -rf -- "$W"; quitter 12 "liste des fichiers de la PR au sommet précédent illisible"; }
  # Le diff propre d'un fichier, sans ses numéros de ligne ni ses empreintes : la base fusionnée déplace un passage sans
  # le changer, ou laisse un fichier intact, et le diff propre reste le même.
  normaliser() { sed -E -e '/^index [0-9a-f]+\.\.[0-9a-f]+/d' -e 's/^@@ -[0-9]+(,[0-9]+)? \+[0-9]+(,[0-9]+)? @@/@@/'; }
  mkdir -p "$B/delta"
  : > "$B/delta/attendus.txt"
  while IFS= read -r fichier; do
    if ! grep -Fxq -- "$fichier" "$W/pr-avant.txt"; then
      dire "$fichier" >> "$B/delta/attendus.txt"
      continue
    fi
    reel=$(chemin_reel "$fichier") || { rm -rf -- "$W" "$B/delta"; quitter 12 "chemin illisible : $fichier"; }
    git diff --no-renames --no-ext-diff "$mbp" "$P" -- ":(literal)$reel" > "$W/avant.patch" &&
      git diff --no-renames --no-ext-diff "$mbs" "$sommet" -- ":(literal)$reel" > "$W/apres.patch" ||
      { rm -rf -- "$W" "$B/delta"; quitter 12 "diff propre illisible : $fichier"; }
    normaliser < "$W/avant.patch" > "$W/avant.txt"
    normaliser < "$W/apres.patch" > "$W/apres.txt"
    cmp -s "$W/avant.txt" "$W/apres.txt" || dire "$fichier" >> "$B/delta/attendus.txt"
  done < "$B/attendus.txt"
  # La résolution de chaque fusion, bout à bout, comme celle d'une PR de mise à jour (git 2.36 ou plus).
  : > "$W/resolution.patch"
  while IFS= read -r m; do
    git show --remerge-diff --format= --quiet "$m" > /dev/null 2>&1 ||
      { rm -rf -- "$W" "$B/delta"; quitter 12 "git 2.36 ou plus est requis (git show --remerge-diff) : la résolution de la fusion ne se relit pas"; }
    git show --remerge-diff --format= --no-renames --no-ext-diff "$m" >> "$W/resolution.patch" || { rm -rf -- "$W" "$B/delta"; quitter 12 "diff de la résolution non écrit"; }
  done < "$W/fusions.txt"
  dire "$P" > "$B/delta/sommet.txt"
  cp "$W/fusions.txt" "$B/delta/fusions.txt"
  r=0
  if [ -s "$W/resolution.patch" ]; then
    mv -- "$W/resolution.patch" "$B/resolution.patch"
    relus_de "$B/resolution.patch" > "$B/resolution.txt"
    r=$(lignes "$B/resolution.txt")
  fi
  rm -rf -- "$W"
  dire "fusion de la base seule depuis $P : $n fusion(s), résolution : $r fichiers ; ce que la base apporte n'est pas au delta"
  if [ -s "$B/delta/attendus.txt" ]; then
    ecrire_delta "$mbs"
    lots "$B/delta/diff.patch" "$B/delta/relus.txt" delta
  fi
  if [ "$r" != 0 ]; then lots "$B/resolution.patch" "$B/resolution.txt" resolution; fi
  touch "$B/delta.fait"
  if [ -s "$B/delta/attendus.txt" ]; then
    dire "delta : $(lignes "$B/delta/relus.txt") fichiers, $(lignes "$B/delta/diff.patch") lignes, depuis $P"
    [ -d "$B/lots/delta-1" ] || dire "{{DIFF}} : $B/delta/diff.patch"
  fi
  if [ "$r" != 0 ]; then
    dire "résolution de la fusion : $r fichiers, que l'axe Règles lit"
    [ -d "$B/lots/resolution-1" ] || dire "{{DIFF}} de la résolution, pour l'axe Règles : $B/resolution.patch"
  fi
  [ -s "$B/delta/attendus.txt" ] || [ "$r" != 0 ] || quitter 0 "delta vide : aucun axe"
  [ -s "$B/delta/attendus.txt" ] || quitter 0 "delta vide hors de la résolution : l'axe Règles seul, sur la résolution"
  quitter 0
}

c1() {
  lire_pr
  cd "$S"
  [ -f "$B/liste.faite" ] && [ -f "$B/diff.fait" ] || quitter 12 "diff relu absent : jouer diff d'abord"
  rm -rf -- "$B/c1"
  mkdir -p "$B/c1"
  empreinte > "$B/c1/avant.txt" || quitter 12 "empreinte illisible"
  # Le sommet entier, consignes comprises, le temps des commandes d'index : elles se jouent comme chez le capitaine.
  git -C "$A" sparse-checkout disable || quitter 12 "arbre à part : l'extraction entière a échoué"
  local s=0 c=0 r=0
  (cd "$A" && { pnpm install --frozen-lockfile --prefer-offline || exit 12; } &&
    bash -c 'set -o pipefail; . "$1/scripts/chaine/github.sh" && { index_generes > /dev/null || exit 13; } && regenerer_index' _ "$S") > "$B/c1/regeneration.log" 2>&1 || s=$?
  git -C "$A" -c core.quotePath=false diff --name-only HEAD > "$B/c1/c1.txt" || c=$?
  { git -C "$A" reset -q --hard "$sommet" && git -C "$A" clean -fdqx && git -C "$A" sparse-checkout set --no-cone "${SANS_CONSIGNES[@]}" &&
    git -C "$A" reset -q --hard "$sommet"; } || r=$?
  empreinte > "$B/c1/apres.txt" || quitter 14 "empreinte illisible après C1 : aucun axe"
  [ "$r" = 0 ] || quitter 14 "l'arbre à part ne revient pas au sommet : aucun axe"
  if ! cmp -s "$B/c1/avant.txt" "$B/c1/apres.txt"; then
    quitter 14 "après C1, l'empreinte ou un état a changé : aucun axe" "$(diff "$B/c1/avant.txt" "$B/c1/apres.txt" || true)"
  fi
  local etat
  etat=$(sed -n '/^état de la session :$/,$p' "$B/c1/apres.txt" | filtrer -vx 'état de la session :' | filtrer -vx "état de l'arbre :" | filtrer -vx "consignes de l'arbre :")
  [ -z "$etat" ] || quitter 14 "un dossier n'est pas propre, ou une consigne est sur le disque : aucun axe" "$etat"
  case $s in
    0) ;;
    12) quitter 12 "installation en échec dans l'arbre à part : C1 non exécuté (c1/regeneration.log)" ;;
    13) quitter 13 "liste des index illisible : C1 non exécuté" ;;
  esac
  [ "$c" = 0 ] || quitter 12 "c1.txt non écrit : C1 non exécuté"
  sort -u "$B/c1/c1.txt" | comm -23 - "$B/dispenses.txt" > "$B/c1/perimes.txt"
  sort -u "$B/c1/c1.txt" | comm -12 - "$B/dispenses.txt" > "$B/c1/au-capitaine.txt"
  dire "index périmés : $(lignes "$B/c1/perimes.txt")"
  [ ! -s "$B/c1/perimes.txt" ] || cat "$B/c1/perimes.txt"
  dire "index à régénérer par le capitaine : $(lignes "$B/c1/au-capitaine.txt")"
  [ ! -s "$B/c1/au-capitaine.txt" ] || cat "$B/c1/au-capitaine.txt"
  [ "$s" = 0 ] || quitter 15 "régénération en échec, sortie $s : c1/regeneration.log dit quelle commande"
}

garde() {
  lire_pr
  [ -s "$B/c1/avant.txt" ] || quitter 12 "C1 absent : jouer c1 d'abord"
  empreinte > "$B/c1/garde.txt" || quitter 14 "empreinte illisible : aucun axe"
  cmp -s "$B/c1/avant.txt" "$B/c1/garde.txt" || quitter 14 "l'empreinte a changé depuis C1 : aucun axe" "$(diff "$B/c1/avant.txt" "$B/c1/garde.txt" || true)"
  dire "empreinte identique"
}

# Le contexte des tickets de la PR, par le script de la base, dans l'arbre à part : un bloc par ticket, dans l'ordre de
# `ticket.txt`, séparés par une ligne vide ; le chemin de chacun, lu dans sa sortie. Un ticket introuvable : sortie 2.
# `FICHIER_TICKET` les joint par « , » pour l'affichage ; `IDS_TICKETS` et `FICHIERS_TICKETS` les gardent un par un,
# dans le même ordre : un geste qui lit un ticket ne lit jamais la chaîne jointe comme un chemin.
contexte_ticket() {
  local id ids s=0 fichier
  [ -f "$B/axes.fait" ] || quitter 12 "ticket.txt absent : jouer axes d'abord"
  ids=$(cat "$B/ticket.txt" 2> /dev/null) || quitter 12 "ticket.txt absent : jouer axes d'abord"
  [ -n "$ids" ] || return 3
  : > "$B/contexte.txt"
  FICHIER_TICKET=''
  TICKET_EN_ECHEC=''
  IDS_TICKETS=()
  FICHIERS_TICKETS=()
  while IFS= read -r id; do
    [ -n "$id" ] || continue
    TICKET_EN_ECHEC=$id
    PROJET_RACINE="$A" node "$S/scripts/chaine/contexte-ticket.mjs" "$id" > "$B/contexte-un.txt" 2> "$B/contexte.err" || s=$?
    [ "$s" = 0 ] || return "$s"
    fichier=$(sed -n '3s/^## Ticket — //p' "$B/contexte-un.txt")
    [ -n "$fichier" ] || return 12
    TICKET_EN_ECHEC=''
    [ ! -s "$B/contexte.txt" ] || printf '\n' >> "$B/contexte.txt"
    cat "$B/contexte-un.txt" >> "$B/contexte.txt"
    FICHIER_TICKET="${FICHIER_TICKET:+$FICHIER_TICKET, }$fichier"
    IDS_TICKETS+=("$id")
    FICHIERS_TICKETS+=("$fichier")
  done <<< "$ids"
  rm -f -- "$B/contexte-un.txt"
  [ -n "$FICHIER_TICKET" ] || return 3
}
contexte() {
  lire_pr
  cd "$S"
  local s=0
  contexte_ticket || s=$?
  case $s in
    0) dire "ticket : $FICHIER_TICKET" "{{CONTEXTE}} : $B/contexte.txt" ;;
    2) quitter 2 "ticket $TICKET_EN_ECHEC introuvable dans l'arbre à part : l'axe Ticket est non exécuté" ;;
    3) quitter 12 "la PR n'a pas de ticket : l'axe Ticket est sans objet" ;;
    *) quitter 12 "contexte-ticket.mjs en échec, sortie $s : l'axe Ticket est non exécuté" ;;
  esac
}

accord() {
  lire_pr
  cd "$S"
  [ -f "$B/axes.fait" ] && [ -f "$B/sensibles.txt" ] || quitter 12 "sensibles.txt absent : jouer axes d'abord"
  [ -s "$B/sensibles.txt" ] || quitter 0 "aucun chemin sensible : C3 sans objet"
  dire "chemins sensibles :"
  cut -f1 "$B/sensibles.txt"
  if [ -f "$B/maj" ]; then
    dire "PR de mise à jour : un chemin sensible n'est couvert que s'il est dans la première liste d'a-juger, et sur la ligne Sensibles: d'un ticket du sujet ; la première liste :"
    sed '/^$/q' "$B/a-juger.txt"
    quitter 0
  fi
  local s=0 i id fichier nom ref lus=0
  local -A refs=()
  contexte_ticket || s=$?
  case $s in
    0) ;;
    3) quitter 0 "la PR n'a pas de ticket : chaque chemin sensible est un écart de C3" ;;
    *) quitter 12 "le ticket ${TICKET_EN_ECHEC:-de la PR} ne se lit pas dans l'arbre à part (sortie $s) : C3 non exécuté" ;;
  esac
  # Ticket par ticket : une PR qui en cite plusieurs a autant de lignes `Sensibles:`, chacune lue sur le sujet de son
  # ticket. Un chemin sensible est couvert si l'une d'elles le couvre ; un ticket absent est nommé, et ne couvre rien.
  : > "$B/accord-ticket.txt"
  rm -rf -- "$B/accord-par-ticket"
  mkdir -p "$B/accord-par-ticket"
  for i in "${!FICHIERS_TICKETS[@]}"; do
    id=${IDS_TICKETS[$i]}
    fichier=${FICHIERS_TICKETS[$i]}
    if [[ $base == sujet/* ]]; then
      nom=${base#sujet/}
    else
      # Tout ce qui suit « Sujet: », sans le préfixe sujet/ : un nom qui ne se lit pas entier est refusé, jamais « sans sujet ».
      nom=$(git -C "$A" show "HEAD:$fichier" | sed -n 's/^Sujet:[[:space:]]*//p' | sed -n 1p) || quitter 12 "le ticket $id ne se lit pas dans l'arbre à part : C3 non exécuté"
      nom=${nom%"${nom##*[![:space:]]}"}
      nom=${nom#sujet/}
      case $nom in —|-) nom='' ;; esac
    fi
    if [ -z "$nom" ]; then
      ref=origin/develop
    elif [ -n "${refs[$nom]:-}" ]; then
      ref=${refs[$nom]}
    else
      nom_sur "$nom"
      if git fetch -q origin "+refs/heads/sujet/$nom:refs/remotes/origin/sujet/$nom" 2> /dev/null; then
        ref=origin/sujet/$nom
      else
        s=0
        git ls-remote --exit-code origin "refs/heads/sujet/$nom" > /dev/null 2>&1 || s=$?
        [ "$s" = 2 ] || quitter 12 "le sujet sujet/$nom ne se rapatrie pas (distant, sortie $s) : C3 non exécuté"
        ref=origin/develop
        dire "sujet/$nom n'est plus sur le distant : le ticket se lit sur origin/develop"
      fi
      refs[$nom]=$ref
    fi
    if ! git show "$ref:$fichier" > "$B/accord-un.txt" 2> /dev/null; then
      dire "le ticket $id n'existe pas sur $ref : il ne couvre aucun chemin sensible"
      continue
    fi
    lus=$((lus + 1))
    [ ! -s "$B/accord-ticket.txt" ] || printf '\n' >> "$B/accord-ticket.txt"
    cat "$B/accord-un.txt" >> "$B/accord-ticket.txt"
    cp "$B/accord-un.txt" "$B/accord-par-ticket/$id.txt"
    dire "ticket lu sur $ref : $fichier ($id)"
    grep '^Sensibles:' "$B/accord-un.txt" || dire "aucune ligne Sensibles: sur $ref pour $id"
  done
  rm -f -- "$B/accord-un.txt"
  [ "$lus" -gt 0 ] || quitter 0 "aucun ticket de la PR n'existe sur sa branche : aucun chemin sensible n'est couvert"
  [ "${#FICHIERS_TICKETS[@]}" -lt 2 ] || dire "un chemin sensible est couvert si la ligne Sensibles: d'au moins un de ces tickets le couvre"
  # L'accord se donne par ticket (défaut relevé en exploitation) : pour chaque chemin sensible, le ou les tickets dont la
  # ligne Sensibles: le couvre, lus par le lecteur de la garde du capitaine (`chemins-sensibles.mjs` de la base).
  local lecteur="$S/scripts/chaine/chemins-sensibles.mjs"
  if [ ! -f "$lecteur" ]; then
    dire "accord par ticket non calculé : scripts/chaine/chemins-sensibles.mjs absent de la base ; lire chaque ligne Sensibles: ci-dessus"
    return 0
  fi
  dire "accord par ticket :"
  # Les chemins passent par l'environnement : en argument, le lecteur importé se croirait lancé en ligne de commande.
  cut -f1 "$B/sensibles.txt" | ACCORD_LECTEUR="$lecteur" ACCORD_DOSSIER="$B/accord-par-ticket" node --input-type=module -e '
    import { readFileSync, readdirSync } from "node:fs";
    import { join } from "node:path";
    import { pathToFileURL } from "node:url";
    const { ACCORD_LECTEUR: lecteur, ACCORD_DOSSIER: dossier } = process.env;
    const { lireSensibles, couvert } = await import(pathToFileURL(lecteur).href);
    const tickets = readdirSync(dossier).filter((f) => f.endsWith(".txt")).sort().map((f) => ({ id: f.slice(0, -4), lu: lireSensibles(readFileSync(join(dossier, f), "utf8")) }));
    const comparable = (s) => s.normalize("NFC").toUpperCase().toLowerCase();
    for (const chemin of readFileSync(0, "utf8").split(/\n/).filter(Boolean)) {
      const par = tickets.filter((t) => t.lu.chemins && couvert(comparable(chemin), [t.lu.chemins])).map((t) => t.id);
      console.log(`${chemin} : ${par.length ? `couvert par ${par.join(", ")}` : "couvert par aucun ticket"}`);
    }
    for (const t of tickets.filter((t) => t.lu.illisible)) console.log(`ligne Sensibles: de ${t.id} illisible : ${t.lu.illisible}`);
  ' || dire "accord par ticket non calculé (lecteur en échec) : lire chaque ligne Sensibles: ci-dessus"
}

lus() {
  brouillons
  local i=${3:-} lot=${4:-} d axe
  [[ $i =~ ^[1-6]$ ]] || quitter 12 "usage : lus '<brouillons>' <rang de l'axe, 1 à 6> [<lot> : un rang, delta-<j>, resolution ou resolution-<j>]"
  d=$B axe=$B/axe-$i.txt
  # En mode delta, sans lot, l'axe a lu le delta.
  if [ -z "$lot" ] && [ -f "$B/delta.fait" ] && [ -s "$B/delta/relus.txt" ]; then d=$B/delta; fi
  if [ "$lot" = resolution ]; then
    [ "$i" = 1 ] || quitter 12 "la résolution de la fusion se lit par l'axe Règles (1)"
    [ -s "$B/resolution.txt" ] || quitter 12 "aucune résolution à relire : jouer diff d'abord, sur une PR de mise à jour"
    mkdir -p "$B/lots/resolution"
    cp "$B/resolution.txt" "$B/lots/resolution/relus.txt"
    d=$B/lots/resolution axe=$B/axe-1-lot-resolution.txt
  elif [[ $lot =~ ^resolution-[0-9]+$ ]]; then
    [ "$i" = 1 ] || quitter 12 "la résolution de la fusion se lit par l'axe Règles (1)"
    [ -d "$B/lots/$lot" ] || quitter 12 "lot inconnu : $lot"
    d=$B/lots/$lot axe=$B/axe-1-lot-$lot.txt
  elif [[ $lot =~ ^delta-[0-9]+$ ]]; then
    [ -d "$B/lots/$lot" ] || quitter 12 "lot inconnu : $lot"
    d=$B/lots/$lot axe=$B/axe-$i-lot-$lot.txt
  elif [ -n "$lot" ]; then
    [[ $lot =~ ^[0-9]+$ ]] && [ -d "$B/lots/lot-$lot" ] || quitter 12 "lot inconnu : $lot"
    d=$B/lots/lot-$lot axe=$B/axe-$i-lot-$lot.txt
  fi
  [ -s "$d/relus.txt" ] || quitter 12 "relus.txt absent : jouer diff d'abord"
  [ -f "$B/binaires.txt" ] || quitter 12 "binaires.txt absent : jouer diff d'abord"
  [ -s "$axe" ] || quitter 12 "sortie de l'axe absente : $(basename -- "$axe")"
  grep -qx 'Fichiers du diff lus :' "$axe" || quitter 1 "la sortie de l'axe n'a pas la ligne « Fichiers du diff lus : » : aucun fichier n'est tenu pour lu"
  sed '1,/^Fichiers du diff lus :$/d' "$axe" | tr -d '\r' | sort -u > "${axe%.txt}.lus"
  comm -23 "$d/relus.txt" "$B/binaires.txt" | comm -23 - "${axe%.txt}.lus" > "${axe%.txt}.non-lus"
  [ ! -s "${axe%.txt}.non-lus" ] || quitter 1 "fichiers du diff relu que l'axe n'a pas lus :" "$(cat "${axe%.txt}.non-lus")"
  dire "l'axe a lu tout le diff relu"
}

# Le chemin réel d'un fichier du diff relu, à partir de sa forme dans la liste (citée ou non).
chemin_reel() {
  local cites f i=0
  mapfile -t cites < "$B/ecarts-cites.txt"
  while IFS= read -r -d '' f; do
    if [ "${cites[i]}" = "$1" ]; then printf '%s' "$f"; return 0; fi
    i=$((i + 1))
  done < "$B/ecarts.z"
  return 1
}

# Une ligne retirée ne vient de develop que si develop retire le même morceau, au même endroit : la ligne <l> de la
# base (le premier parent de la fusion), ramenée sur la base commune des deux parents par les en-têtes du diff du sujet,
# hors de tout ce que le sujet a changé ; un morceau que develop retire la couvre ; et rien de ce morceau n'a changé
# côté sujet. Jamais par son seul texte. Dans le doute (une commande en échec, une forme illisible), sortie non nulle :
# le constat se garde.
meme_retrait() {
  local f=$1 reel=$2 l=$3 texte=$4 n=$5 p1 mb lm m
  p1=$(git rev-parse "$f^1") || return 1
  [ "$(git rev-parse "origin/$base:$reel" 2> /dev/null)" = "$(git rev-parse "$p1:$reel" 2> /dev/null)" ] || return 1
  mb=$(git merge-base "$p1" "$f^2") || return 1
  git diff -U0 --no-renames --no-ext-diff "$mb" "$p1" -- ":(literal)$reel" > "$B/tri-$n-sujet.diff" || return 1
  git diff -U0 --no-renames --no-ext-diff "$mb" "$f^2" -- ":(literal)$reel" > "$B/tri-$n-develop.diff" || return 1
  # La place de la ligne sur la base commune ; hors d'un morceau que le sujet a écrit.
  lm=$(awk -v l="$l" '
    function bornes(x, t) { x = substr(x, 2); if (x !~ /,/) x = x ",1"; split(x, t, ","); return t[1] + 0 SUBSEP t[2] + 0 }
    /^@@ / { split(bornes($2), o, SUBSEP); split(bornes($3), w, SUBSEP)
      if (w[2] > 0 && l >= w[1] && l <= w[1] + w[2] - 1) { dedans = 1; exit }
      if (l > (w[2] > 0 ? w[1] + w[2] - 1 : w[1])) decale += o[2] - w[2] }
    END { if (dedans) exit 1; print l + decale }' "$B/tri-$n-sujet.diff") || return 1
  [[ $lm =~ ^[0-9]+$ ]] || return 1
  [ "$(git show "$mb:$reel" | sed -n "${lm}p")" = "$texte" ] || return 1
  # Le morceau que develop retire et qui couvre cette place ; rien de lui n'a changé côté sujet.
  m=$(awk -v l="$lm" '
    function bornes(x, t) { x = substr(x, 2); if (x !~ /,/) x = x ",1"; split(x, t, ","); return t[1] + 0 SUBSEP t[2] + 0 }
    /^@@ / { split(bornes($2), o, SUBSEP); split(bornes($3), w, SUBSEP); if (o[2] > 0 && l >= o[1] && l <= o[1] + o[2] - 1) { print o[1], o[1] + o[2] - 1, w[1], w[2]; exit } }' "$B/tri-$n-develop.diff") || return 1
  [ -n "$m" ] || return 1
  local md me mc mk
  read -r md me mc mk <<< "$m" || return 1
  [[ "$md $me $mc $mk" =~ ^[0-9]+\ [0-9]+\ [0-9]+\ [0-9]+$ ]] || return 1
  awk -v d="$md" -v e="$me" '
    function bornes(x, t) { x = substr(x, 2); if (x !~ /,/) x = x ",1"; split(x, t, ","); return t[1] + 0 SUBSEP t[2] + 0 }
    /^@@ / { split(bornes($2), o, SUBSEP)
      if (o[2] > 0 && o[1] <= e && o[1] + o[2] - 1 >= d) touche = 1
      if (o[2] == 0 && o[1] >= d && o[1] < e) touche = 1 }
    END { exit touche }' "$B/tri-$n-sujet.diff" || return 1
  # La résolution n'a ni récrit ni retiré ce que develop met à la place : si le morceau de develop écrit des lignes, aucun
  # morceau de `git diff -U0 <fusion>^2 <fusion>` ne les touche ; s'il ne fait que retirer, la fusion n'insère rien là.
  git diff -U0 --no-renames --no-ext-diff "$f^2" "$f" -- ":(literal)$reel" > "$B/tri-$n-fusion.diff" || return 1
  awk -v c="$mc" -v k="$mk" '
    function bornes(x, t) { x = substr(x, 2); if (x !~ /,/) x = x ",1"; split(x, t, ","); return t[1] + 0 SUBSEP t[2] + 0 }
    /^@@ / { split(bornes($2), o, SUBSEP)
      if (k > 0 && o[2] > 0 && o[1] <= c + k - 1 && o[1] + o[2] - 1 >= c) touche = 1
      if (k > 0 && o[2] == 0 && o[1] >= c && o[1] < c + k) touche = 1
      if (k == 0 && o[2] == 0 && o[1] == c) touche = 1 }
    END { exit touche }' "$B/tri-$n-fusion.diff" || return 1
}

tri() {
  lire_pr
  cd "$S"
  [ -s "$B/tri.txt" ] || quitter 12 "tri.txt absent : une ligne par constat, « ajoutée|retirée<TAB><ligne><TAB><fichier> »"
  [ -f "$B/maj" ] || quitter 0 "pas une PR de mise à jour : aucun constat ne vient de develop, tout se garde"
  local sens l fichier reel commit fusion texte s n=0
  fusion=$(git rev-list --merges "$sommet" "^origin/$base" ^origin/develop) || fusion=''
  while IFS=$'\t' read -r sens l fichier || [ -n "$sens" ]; do
    n=$((n + 1))
    if ! grep -Fxq -- "$fichier" "$B/attendus.txt"; then dire "$n : gardé, $fichier n'est pas au diff relu"; continue; fi
    if ! [[ $l =~ ^[0-9]+$ ]] || ! reel=$(chemin_reel "$fichier"); then dire "$n : gardé, ligne illisible"; continue; fi
    case $sens in
      ajoutée)
        commit=$(git -C "$A" blame -l -L "$l,$l" "$sommet" -- "$reel" 2> /dev/null | awk 'NR == 1 { sub(/^\^/, "", $1); print $1 }') || commit=''
        s=1
        [ -z "$commit" ] || { s=0; git merge-base --is-ancestor "$commit" origin/develop || s=$?; }
        case $s in
          0) dire "$n : écarté, la ligne vient de develop ($commit)" ;;
          1) dire "$n : gardé" ;;
          *) dire "$n : gardé, git merge-base en échec" ;;
        esac
        ;;
      retirée)
        if [ -z "$fusion" ] || [ "$(printf '%s\n' "$fusion" | wc -l | tr -d ' ')" != 1 ]; then dire "$n : gardé, la fusion ne se lit pas"; continue; fi
        texte=$(git show "origin/$base:$reel" 2> /dev/null | sed -n "${l}p") || texte=''
        [ -n "$texte" ] || { dire "$n : gardé, la ligne $l ne se lit pas sur la base"; continue; }
        s=0
        meme_retrait "$fusion" "$reel" "$l" "$texte" "$n" || s=$?
        if [ "$s" = 0 ]; then dire "$n : écarté, develop retire seul cette ligne"; else dire "$n : gardé"; fi
        ;;
      *) dire "$n : gardé, sens illisible ($sens)" ;;
    esac
  done < "$B/tri.txt"
}

# Les tours suivants d'une PR de documentation à périmètre déclaré (périmètre figé, ticket 3) : pour chaque constat de
# `depuis.txt` (« <ligne><TAB><fichier> », le fichier tel qu'`attendus.txt` l'écrit), sa ligne au sommet du tour est-elle
# modifiée depuis le sommet du tour précédent ? Le sommet précédent est une donnée lue sur les distributions : il entre en
# argument, vérifié à sa forme, jamais dans un chemin. Une ligne voisine d'un retrait compte modifiée : dans le doute, le
# constat reste bloquant. Toute entrée qui ne se lit pas arrête le geste, sortie 12 : la borne ne joue pas.
depuis() {
  [ $# = 1 ] || quitter 12 "usage : depuis '<brouillons>' '<sommet précédent>'"
  lire_pr
  cd "$S"
  local precedent=$1 l fichier reel n=0
  [[ $precedent =~ ^[0-9a-f]{40}$ ]] || quitter 12 "sommet précédent hors de sa forme : 40 caractères hexadécimaux"
  git cat-file -e "$precedent^{commit}" 2> /dev/null || quitter 12 "sommet précédent introuvable dans le clone : $precedent"
  [ -s "$B/depuis.txt" ] || quitter 12 "depuis.txt absent : une ligne par constat bloquant gardé, « <ligne><TAB><fichier> »"
  [ -f "$B/diff.fait" ] || quitter 12 "diff relu absent : jouer diff d'abord"
  # Tout se vérifie avant de rien écrire : un mot par constat, ou aucun.
  while IFS=$'\t' read -r l fichier || [ -n "$l" ]; do
    [[ $l =~ ^[1-9][0-9]*$ ]] || quitter 12 "ligne illisible : $l"
    grep -Fxq -- "$fichier" "$B/attendus.txt" || quitter 12 "$fichier n'est pas au diff relu"
    chemin_reel "$fichier" > /dev/null || quitter 12 "chemin illisible : $fichier"
  done < "$B/depuis.txt"
  local mots=()
  while IFS=$'\t' read -r l fichier || [ -n "$l" ]; do
    n=$((n + 1))
    reel=$(chemin_reel "$fichier")
    if ! git cat-file -e "$precedent:$reel" 2> /dev/null; then mots+=("$n : modifiée, fichier absent du sommet précédent"); continue; fi
    git diff -U0 --no-renames --no-ext-diff "$precedent" "$sommet" -- ":(literal)$reel" > "$B/depuis-$n.diff" || quitter 12 "git diff en échec : $fichier"
    if awk -v l="$l" '
      function bornes(x, t) { x = substr(x, 2); if (x !~ /,/) x = x ",1"; split(x, t, ","); return t[1] + 0 SUBSEP t[2] + 0 }
      /^@@ / { split(bornes($3), w, SUBSEP)
        if (w[2] > 0 && l >= w[1] && l <= w[1] + w[2] - 1) touche = 1
        if (w[2] == 0 && (l == w[1] || l == w[1] + 1)) touche = 1 }
      END { exit !touche }' "$B/depuis-$n.diff"; then
      mots+=("$n : modifiée")
    else
      mots+=("$n : inchangée")
    fi
  done < "$B/depuis.txt"
  printf '%s\n' "${mots[@]}"
}

montrer() {
  lire_pr
  cd "$S"
  local fichier reel
  [ -s "$B/montrer.txt" ] || quitter 12 "montrer.txt absent : le fichier, tel que attendus.txt l'écrit"
  fichier=$(head -n 1 "$B/montrer.txt")
  grep -Fxq -- "$fichier" "$B/attendus.txt" || quitter 12 "ce fichier n'est pas au diff relu"
  reel=$(chemin_reel "$fichier") || quitter 12 "chemin illisible"
  git -C "$A" show "HEAD:$reel" || quitter 12 "le fichier ne se lit pas au sommet (retiré par la PR ?)"
}

c4() {
  lire_pr
  cd "$S"
  local C=$S/.relecture-securite b x o
  x=$(git rev-parse --git-path info/exclude)
  mkdir -p -- "$(dirname -- "$x")"
  [ -f "$x" ] && grep -qxF '/.relecture-securite/' "$x" || dire '/.relecture-securite/' >> "$x"
  b=$(git rev-parse "origin/$base^{commit}") || quitter 12 "la base ne se lit pas"
  rm -rf -- "$C"
  git clone -q --shared --no-checkout "$S" "$C" || quitter 12 "clone de C4 non créé"
  git -C "$C" update-ref "refs/remotes/origin/$base" "$b"
  git -C "$C" symbolic-ref refs/remotes/origin/HEAD "refs/remotes/origin/$base"
  # Aucun attribut git de la PR ni de la base ne joue dans le clone : la commande intégrée y lit le diff comme les axes,
  # le contenu seul disant ce qui est binaire (ni `diff`, ni son `textconv`, ni `filter`).
  mkdir -p -- "$C/.git/info"
  printf '%s\n' '* !diff !filter' > "$C/.git/info/attributes"
  git -C "$C" sparse-checkout set --no-cone "${SANS_CONSIGNES[@]}" || quitter 12 "clone de C4 : l'extraction sans consignes a échoué"
  git -C "$C" checkout -q --detach "$sommet" || quitter 12 "clone de C4 : le sommet ne s'extrait pas"
  o=$(consignes_dans "$C") || quitter 12 "consignes du clone de C4 illisibles"
  [ -z "$o" ] || quitter 14 "consignes de la PR sur le disque du clone de C4 :" "$o"
  # La valeur d'origin/HEAD du dossier de la session, gardée une fois par tour : un second passage ne la perd pas.
  if [ ! -f "$B/origin-head.txt" ]; then
    o=$(git symbolic-ref -q refs/remotes/origin/HEAD) || o=''
    printf '%s' "${o:+$o$'\n'}" > "$B/origin-head.txt"
  fi
  if git symbolic-ref -q refs/remotes/origin/HEAD > /dev/null; then git symbolic-ref -d refs/remotes/origin/HEAD; fi
  C=$(cd "$C" && pwd -P)
  dire "$C" > "$B/c4-dossier.txt"
  dire "clone de C4 prêt : $C"
}

c4_verifier() {
  lire_pr
  local ici C
  ici=$(pwd -P)
  C=$(cat "$B/c4-dossier.txt" 2> /dev/null) || quitter 12 "c4-dossier.txt absent : jouer c4 d'abord"
  [ "$ici" = "$C" ] || quitter 1 "le dossier courant n'est pas le clone de C4 : $ici"
  [ "$(git rev-parse HEAD)" = "$sommet" ] || quitter 1 "HEAD n'est pas le sommet relu"
  [ "$(git rev-parse origin/HEAD 2> /dev/null)" = "$(git -C "$S" rev-parse "origin/$base")" ] || quitter 1 "origin/HEAD n'est pas la base de la PR"
  git -c core.quotePath=false diff --name-only --no-renames origin/HEAD... | sort -u > "$B/securite.txt" || quitter 1 "« git diff origin/HEAD... » ne se lit pas"
  # Un fichier sans écart contre la base n'est pas dans un diff à trois points : lui seul sort de la comparaison (aucun
  # tant que `diff` ne s'est pas joué). `sans-ecart.txt` le dit déjà ; une copie conforme ou un index à commande, que
  # `diff` a sortis avant ce classement, n'y entre que si git ne voit aucun écart entre la base et le sommet : être dans
  # `copies.txt` ou `dispenses.txt` ne suffit pas.
  local l
  git -c core.quotePath=false diff --name-only --no-renames origin/HEAD HEAD > "$B/securite-ecarts-bruts.txt" || quitter 1 "« git diff origin/HEAD HEAD » ne se lit pas"
  sort -u "$B/securite-ecarts-bruts.txt" > "$B/securite-ecarts.txt"
  for l in copies dispenses; do
    [ ! -f "$B/$l.txt" ] || cat "$B/$l.txt"
  done | sort -u | comm -23 - "$B/securite-ecarts.txt" > "$B/securite-sans-ecart.txt"
  [ ! -f "$B/sans-ecart.txt" ] || sort -u "$B/sans-ecart.txt" "$B/securite-sans-ecart.txt" -o "$B/securite-sans-ecart.txt"
  sort -u "$B/fichiers.txt" | comm -23 - "$B/securite.txt" | comm -23 - "$B/securite-sans-ecart.txt" > "$B/securite-manquants.txt"
  [ ! -s "$B/securite-manquants.txt" ] || quitter 1 "fichiers du diff relu que la commande ne lirait pas :" "$(cat "$B/securite-manquants.txt")"
  # Un fichier que le diff relu montre en texte ne doit pas être, pour la commande, un binaire dont elle ne lit que le nom.
  git -c core.quotePath=false diff --numstat --no-renames origin/HEAD... > "$B/securite-numstat.txt" || quitter 1 "« git diff --numstat origin/HEAD... » ne se lit pas"
  # Le texte du diff relu : la liste, moins ses binaires (aucun binaire tant que le diff relu ne les a pas nommés).
  sort -u "$B/fichiers.txt" > "$B/securite-liste.txt"
  if [ -f "$B/binaires.txt" ]; then cp "$B/binaires.txt" "$B/securite-binaires.txt"; else : > "$B/securite-binaires.txt"; fi
  awk -F'\t' '$1 == "-" && $2 == "-" { print $3 }' "$B/securite-numstat.txt" | sort -u | comm -12 - "$B/securite-liste.txt" | comm -23 - "$B/securite-binaires.txt" > "$B/securite-caches.txt" ||
    quitter 1 "les binaires de la commande ne se comparent pas au diff relu"
  [ ! -s "$B/securite-caches.txt" ] || quitter 1 "binaires pour la commande, texte pour le diff relu :" "$(cat "$B/securite-caches.txt")"
  ! git -C "$S" rev-parse -q --verify refs/remotes/origin/HEAD > /dev/null || quitter 1 "origin/HEAD se lit encore dans le dossier de la session"
  local o
  o=$(consignes_dans "$C") || quitter 1 "les consignes du clone ne se lisent pas"
  [ -z "$o" ] || quitter 1 "une consigne de la PR est sur le disque du clone"
  dire "vérification de C4 : faite, /security-review peut se lancer d'ici"
}

revenir() {
  lire_pr
  local ici o=''
  ici=$(pwd -P)
  cd "$S"
  [ ! -f "$B/origin-head.txt" ] || o=$(cat "$B/origin-head.txt")
  [ -z "$o" ] || git symbolic-ref refs/remotes/origin/HEAD "$o"
  rm -rf -- "$S/.relecture-securite"
  [ "$ici" = "$S" ] || quitter 1 "la session n'est pas revenue dans son dossier : elle est dans $ici"
  [ "$(git symbolic-ref -q refs/remotes/origin/HEAD || true)" = "$o" ] || quitter 1 "origin/HEAD n'est pas remis"
  o=$(git status --porcelain) || quitter 1 "l'état du dossier de la session ne se lit pas"
  [ -z "$o" ] || quitter 1 "le dossier de la session n'est pas propre"
  [ "$(git rev-parse HEAD)" = "$(git rev-parse "origin/$base")" ] || quitter 1 "le dossier de la session n'est plus sur la base"
  dire "revenue : le dossier de la session, sur la base, origin/HEAD remis, le clone retiré"
}

controle() {
  lire_pr
  local f
  case ${3:-} in
    verdict) f=$B/verdict.md ;;
    publie) f=$B/publie.md ;;
    *) quitter 12 "usage : controle '<brouillons>' verdict|publie" ;;
  esac
  [ -s "$f" ] || quitter 12 "$(basename -- "$f") absent"
  # La forme ne bloque à aucun tour (décision du produit du 2026-12-07, étape 7 de `SKILL.md`, « La forme ») : un bloquant
  # dont la cellule « Critère » cite `D7` (un commentaire de code), ou `S11` sur un fichier de test, est refusé ; il va
  # sous « Pour la passe de forme », ou reste au tableau en doute. Ce contrôle est dans le script du skill.
  node --input-type=module -e '
import { readFileSync } from "node:fs";
const TEST = /(^|\/)(tests?|__tests__|e2e|spec)\/|\.(test|spec)\.[^/]+$/i;
const cite = (cellule, critere) => new RegExp(`(^|[^A-Za-z0-9_-])${critere}(?![0-9A-Za-z_])`).test(cellule);
const forme = readFileSync(process.argv[1], "utf8").replace(/\r\n/g, "\n").split("\n").filter((l) => l.startsWith("| bloquant | ")).filter((l) => {
  const k = l.replace(/^\|/, "").replace(/(?<!\\)\|\s*$/, "").split(/(?<!\\)\|/).map((x) => x.trim());
  if (k.length !== 6) return false;
  const fichier = k[3].replace(/`/g, "").replace(/:[0-9]+(-[0-9]+)?$/, "");
  return cite(k[2], "D7") || (cite(k[2], "S11") && TEST.test(fichier));
}).length;
if (forme > 0) {
  console.log(`${forme} bloquant(s) de forme (\`D7\`, ou \`S11\` sur un fichier de test) : la forme ne bloque à aucun tour ; sous « Pour la passe de forme », ou en doute (SKILL.md, étape 7, « La forme »)`);
  process.exit(1);
}' "$f"
  # Après une décision de plafond finale ou le plafond d'office (`<brouillons>/plafond.txt`, que la session écrit à l'étape
  # 1), un cas manquant n'est pas un bloquant (décision de l'architecte du 2026-12-08, P-79) : un bloquant de l'axe Règles
  # métier admis « règle haute » dont la cellule « Critère » ne cite que des critères de complétude est refusé ; il va
  # sous « Relevés tardifs ». La liste des critères de complétude se lit dans la grille, jamais ici.
  if [ -s "$B/plafond.txt" ]; then
    node --input-type=module -e '
import { readFileSync } from "node:fs";
const grille = readFileSync(process.argv[2], "utf8").replace(/\r\n/g, "\n");
const ligne = grille.split("\n").find((l) => /^Critères de complétude des cas : .+\.$/.test(l));
if (ligne === undefined) { console.log("grille sans la ligne « Critères de complétude des cas : … » : le contrôle ne se joue pas"); process.exit(12); }
const completude = [...ligne.matchAll(/`([A-Z][0-9]+)`/g)].map((m) => m[1]);
const cites = (cellule) => [...cellule.matchAll(/(?<![A-Za-z0-9_-])([A-Z][0-9]+)(?![0-9A-Za-z_])/g)].map((m) => m[1]);
const cas = readFileSync(process.argv[1], "utf8").replace(/\r\n/g, "\n").split("\n").filter((l) => l.startsWith("| bloquant | ")).filter((l) => {
  const k = l.replace(/^\|/, "").replace(/(?<!\\)\|\s*$/, "").split(/(?<!\\)\|/).map((x) => x.trim());
  if (k.length !== 6 || !/Règles métier/.test(k[1]) || !/; admis : règle haute\s*$/.test(k[5])) return false;
  const c = cites(k[2]);
  return c.length > 0 && c.every((x) => completude.includes(x));
}).length;
if (cas > 0) {
  console.log(`${cas} bloquant(s) de complétude des cas (${completude.join(", ")}) admis « règle haute » après le plafond : un cas manquant part sous « Relevés tardifs » (SKILL.md, étape 7, « Après une décision de plafond finale »)`);
  process.exit(1);
}' "$f" "$KIT/references/criteres-regles-metier.md"
  fi
  node --input-type=module -e 'import{readFileSync}from"node:fs";import{pathToFileURL}from"node:url";const m=await import(pathToFileURL(process.argv[2]).href);const{corpsLu,lireVerdict}=m;const c=corpsLu(readFileSync(process.argv[1],"utf8"));const v=lireVerdict(c);const d=!v?["marque absente en première ligne"]:v.illisible?v.defauts:v.verdict==="incomplet"&&v.bloquants>0?["incomplet avec des bloquants : un bloquant gardé donne refusé"]:[];const n=v&&typeof m.fichiersNommes==="function"?m.fichiersNommes(c).illisibles:0;if(n>0)d.push(`${n} ligne(s) du corps hors de leur forme : la cellule « Fichier et ligne » d’un bloquant, ou une puce « Écartés au tri » (verdict.md)`);if(v&&typeof m.lireCorrections==="function"){const k=m.lireCorrections(c);if(k.illisibles>0)d.push(k.illisibles===1?"une puce « Pour la passe de forme » hors de sa forme (verdict.md)":`${k.illisibles} puces « Pour la passe de forme » hors de leur forme (verdict.md)`);const p=k.corrections.length+k.illisibles;if(k.annonce!==null&&k.annonce!==p)d.push(`« Pour la passe de forme » : ${k.annonce} annoncé, ${p} puces`)}const j=c.split("\n").filter((l)=>l.startsWith("| bloquant | ")).filter((l)=>{const k=l.replace(/^\|/,"").replace(/(?<!\\)\|\s*$/,"").split(/(?<!\\)\|/).map((x)=>x.trim());return k.length!==6||!/^si le constat restait : (?!—)\S.*? ; test : \S/.test(k[5])}).length;if(j>0)d.push(`${j} bloquant(s) sans « si le constat restait : <…> ; test : <…> » dans la dernière cellule (verdict.md)`);const L=c.split("\n");const r=L.findIndex((l)=>/^Relevés tardifs : (?:0|[1-9][0-9]*)\.$/.test(l.trimEnd()));if(r>=0){let t=0,h=0;for(let i=r+1;i<L.length&&L[i].trim()!=="";i++){if(/^- \S/.test(L[i]))t++;else h++}const a=Number(L[r].trimEnd().slice("Relevés tardifs : ".length,-1));if(h>0)d.push(`${h} ligne(s) sous « Relevés tardifs » hors de la forme d’une puce (verdict.md)`);if(a!==t)d.push(`« Relevés tardifs » : ${a} annoncé, ${t} puces`);const b=L.filter((l)=>l.startsWith("| bloquant | ")).filter((l)=>!/; admis : (?:repris|modifiée|sécurité|règle haute)\s*(?<!\\)\|\s*$/.test(l)).length;if(b>0)d.push(`${b} bloquant(s) d’un tour borné sans « ; admis : repris | modifiée | sécurité | règle haute » à la fin de la dernière cellule (verdict.md)`)}if(d.length){console.log(d.join(" ; "));process.exit(1)}console.log(v.verdict,v.bloquants,v.tour,v.sommet,v.session,v.securite)' "$f" "$S/scripts/chaine/verdict.mjs"
}

ranger() {
  lire_pr
  cd "$S"
  git worktree remove --force "$A" || quitter 12 "l'arbre à part ne se retire pas"
  local e
  e=$(git status --porcelain) || quitter 1 "l'état du dossier de la session ne se lit pas"
  [ -z "$e" ] || quitter 1 "le dossier de la session n'est pas propre"
  dire "arbre à part retiré"
}

case $SOUS in
  etape2) etape2 "${@:3}" ;;
  liste) liste ;;
  diff) diff_relu ;;
  axes) axes ;;
  delta) delta "${@:3}" ;;
  c1) c1 ;;
  garde) garde ;;
  contexte) contexte ;;
  accord) accord ;;
  lus) lus "$@" ;;
  tri) tri ;;
  depuis) depuis "${@:3}" ;;
  montrer) montrer ;;
  c4) c4 ;;
  c4-verifier) c4_verifier ;;
  revenir) revenir ;;
  controle) controle "$@" ;;
  ranger) ranger ;;
  *) quitter 12 "sous-commande inconnue : ${SOUS:-aucune} (etape2, liste, diff, axes, delta, c1, garde, contexte, accord, lus, tri, depuis, montrer, c4, c4-verifier, revenir, controle, ranger)" ;;
esac
