#!/usr/bin/env bash
# =============================================================================
# « Même contenu propre » : le sommet d'un verdict (V) et le sommet jugé (T) d'une PR ne sont-ils séparés que par
# des mises à jour avec la cible et des commits d'index générés, ou leurs changements propres sont-ils identiques
# (`git range-diff`, le second critère, plus bas) ? Un seul calcul, pour le capitaine et pour le Relecteur.
#
#   bash scripts/chaine/meme-contenu.sh <V> <T> <B>
#
#   <V>  sommet du verdict, sha de 40 caractères
#   <T>  sommet jugé, sha de 40 caractères
#   <B>  branche cible de la PR (`develop`, `sujet/<nom>`), lue dans `refs/remotes/origin/<B>` : qui appelle l'a
#        relue juste avant (`git fetch origin "+refs/heads/<B>:refs/remotes/origin/<B>"`) ; ce script ne lit pas
#        le réseau, ni aucun arbre de travail, et n'écrit rien dans le dépôt.
#
# De V à T, sur la ligne des premiers parents de T, chaque commit est :
#   - une mise à jour : une fusion à deux parents, dont le second est sur la ligne des premiers parents de
#     origin/<B> (il a été un jour le sommet de la cible) sans être un ancêtre du premier (elle apporte quelque
#     chose), et dont l'arbre est celui de la fusion calculée de ses deux parents (`git merge-tree --write-tree`,
#     fusion à trois voies nue, sans aucun attribut), aux index générés près ; la fusion calculée ne peut être en
#     conflit que sur des index générés : le capitaine ne résout aucun autre conflit, il renvoie ;
#   - ou un commit à un parent qui ne touche que des index générés.
# Les index générés sont ceux de `origin/<B>:scripts/docs/index-generes.json` (fichier absent : aucun). **Seul un
# index à `commande`, de chemin littéral, déclaré tel sur la cible et sur T, est dispensé** (son contenu se
# régénère), absent ou fichier ordinaire, jamais lien symbolique ni sous-module. Un chemin déclaré ne porte aucun
# caractère de contrôle (liste mal formée sinon). Un chemin déclaré plus d'une fois, ou couvert aussi par un motif,
# n'est pas dispensé ; le fichier de la liste ne l'est jamais, quoi qu'il déclare. Un index sans `commande`, ou déclaré par motif (`*`), se juge comme tout
# fichier, dans une fusion comme dans un commit à un parent : en écart, `différent`. Un chemin que git cite (il
# commence par un guillemet : caractère de contrôle, guillemet ou barre oblique inverse dans le nom) n'est jamais
# un index.
#
# Quatre règles de structure :
#   S1  tout calcul se fait dans un dépôt nu jetable, sous le dossier temporaire, qui emprunte les objets du dépôt
#       réel (`objects/info/alternates`) : ni sa configuration, ni celle de l'utilisateur ou du poste, ni ses
#       `info/attributes`, ses greffes ou ses `refs/replace`, ni le dossier courant, ni une variable `GIT_*` héritée,
#       ni aucun fichier de l'utilisateur (`HOME` et `XDG_CONFIG_HOME` y sont un dossier vide) n'y pèsent. Le dépôt réel ne dit que trois choses : où sont ses objets, le sha de la cible, s'il est
#       superficiel. Le dépôt propre ne se crée pas : `illisible` ;
#   S2  la fusion admise est celle que dit le premier tiret ci-dessus ;
#   S3  `même` se prouve : le nombre de commits de V à T, compté par git, est celui des commits examinés et
#       acceptés un à un. Toute commande en échec, toute lecture vide là où une ligne est attendue : `illisible`.
#       Aucun here-document, aucun fichier temporaire hors du dossier de S1 ;
#   S4  la fusion calculée ne lit aucun attribut (`--attr-source=<arbre vide>`, git ≥ 2.41) : une fusion faite
#       sous un pilote (`merge=union`, `merge=ours`) s'en écarte, donc `différent`.
#
# A-159 : le calcul ne refait pas la décision de git, il la lui demande. Avant toute lecture, il joue
# `git rev-parse --absolute-git-dir` dans le dossier courant, avec l'environnement de la session tel quel (sa
# configuration, ses variables `GIT_CONFIG_*` et les deux bornes de la recherche, `GIT_CEILING_DIRECTORIES` et
# `GIT_DISCOVERY_ACROSS_FILESYSTEM`, rien d'écarté ; seules les variables qui désignent un autre dépôt, `GIT_DIR` et
# voisines, sont retirées, comme pour tout le calcul). Toute autre issue qu'un succès : `illisible`, la sortie d'erreur
# de git en cause (dépôt d'un autre propriétaire, dépôt nu sous `safe.bareRepository = explicit`, configuration que
# git ne lit pas…). Admis, le dépôt réel se lit sans configuration d'utilisateur ni de poste, et reçoit seulement
# `safe.directory` pour le dossier git et l'arbre de travail que git vient d'admettre : la transmission de sa
# décision, rien de plus. Le dossier git que le calcul lit doit être celui que git a admis, sinon `illisible`.
# Deux limites, plus strictes que git, que la raison dit (m8) : la session pose `GIT_DIR`, `GIT_WORK_TREE` ou
# `GIT_COMMON_DIR` (la raison les nomme, et dit si git aurait admis avec elles) ; le dossier où git trouve le dépôt
# n'est ni le dossier git ni l'arbre de travail (sous `core.worktree`) : il n'est pas transmis, et la raison dit ce
# que le calcul a transmis et la cause du refus.
# Un dépôt partiel (`--filter` : `remote.<nom>.promisor` ou `extensions.partialclone` dans sa configuration, ses
# `include` et `config.worktree` compris) est `illisible`, et la raison le dit : le dépôt propre ne télécharge aucun
# objet manquant.
#
# Le second critère, quand le premier dit `différent` : ce que la PR change par rapport à la cible, en V et en T, est-il
# le même (`propres_identiques`) ? Oui : `même`, la raison commence par « changements propres identiques » et garde
# celle du premier critère. Une fusion de l'auteur en conflit, résolue, un rebasage, des commits qui s'annulent ne
# relancent plus la relecture quand la PR fait le même changement ; un conflit résolu autrement, un test modifié, une
# ligne voisine changée par la cible, si. `illisible` ne passe jamais par lui.
#
# V a une seule base commune avec la cible du moment, et elle est sur la ligne des premiers parents de origin/<B>, sinon
# `différent`, et le second critère ne s'applique pas : la liste des fichiers que le verdict a jugée pouvait en taire, ou ne
# dit plus ce que la fusion change, et fusionner la cible dans la branche suffirait à faire entrer la PR sur ce verdict. La
# même règle que `base_avec_cible` (github.sh), pour `develop` comme pour `sujet/<nom>`, calculée ici sans le sourcer (S1).
#
# Sortie standard : une seule ligne, le verdict. Sortie d'erreur : une ligne, sa raison. Un argument refusé n'est
# jamais recopié. Sorties : 0 `même` · 20 `différent` · 21 `illisible` (usage, dépôt, réf, liste, dossier
# temporaire, git en échec ou lecture vide : jamais `même`) · 69 `illisible`, outil absent (git, jq, mktemp, rm) ou
# git plus ancien que 2.41. Seul 0 vaut `même` : tout autre code (signal, erreur de bash) se lit `illisible`.
# =============================================================================
# Sans `set -e` : le statut de chaque commande est lu, et sa suite écrite (`différent`, `illisible`, ou on continue).
set -uo pipefail
export LC_ALL=C

propre=''
menage() { case $propre in */meme-contenu.??????) rm -rf "$propre" ;; esac; }
trap menage EXIT
rendre() { # <code> <verdict> <raison> : la raison sur une ligne, puis le verdict, seul sur la sortie standard
  printf '%s\n' "${3//[[:cntrl:]]/ }" >&2
  printf '%s\n' "$2"
  exit "$1"
}
meme() { rendre 0 même "$1"; }
different() { rendre 20 différent "$1"; }
illisible() { rendre 21 illisible "$1"; }
SHA='^[0-9a-f]{40}$'
NOMBRE='^(0|[1-9][0-9]*)$'
court() { printf '%s' "${1:0:9}"; }
# Un texte en lignes, dans LIGNES, sans here-document (bash en écrirait un fichier sous le dossier temporaire).
decouper() {
  local IFS=$'\n'
  set -f
  # shellcheck disable=SC2206
  LIGNES=($1)
  set +f
}

[ "${BASH_VERSINFO[0]}" -ge 4 ] || illisible "bash ≥ 4 requis"
[ $# -eq 3 ] || illisible "usage : meme-contenu.sh <V> <T> <B>"
V=$1 T=$2 B=$3
[[ "$V" =~ $SHA ]] || illisible "V n'est pas un sha de 40 caractères"
[[ "$T" =~ $SHA ]] || illisible "T n'est pas un sha de 40 caractères"
for outil in git jq mktemp rm; do
  command -v "$outil" >/dev/null || rendre 69 illisible "$outil est requis par les scripts de la chaîne (jq : sudo apt install jq, ou brew install jq)"
done
# A-159 : les variables de configuration de la session, pour la seule question posée à git (`git_session`) ; toutes
# ses variables GIT_*, pour dire, quand le calcul refuse, si git aurait admis avec elles (`git_complet`) ; celles qui
# désignent un autre dépôt, que le calcul écarte, pour les nommer dans la raison.
SESSION=()
COMPLETE=()
ECARTEES=()
for variable in $(compgen -v GIT_); do
  COMPLETE+=("$variable=${!variable}")
  [[ "$variable" != GIT_CONFIG* ]] || SESSION+=("$variable=${!variable}")
  case $variable in GIT_DIR | GIT_WORK_TREE | GIT_COMMON_DIR) ECARTEES+=("$variable") ;; esac
done
# Aucune variable GIT_* héritée, sauf les deux qui bornent la recherche du dépôt sans en désigner un autre.
for variable in $(compgen -v GIT_); do
  case $variable in GIT_CEILING_DIRECTORIES | GIT_DISCOVERY_ACROSS_FILESYSTEM) ;; *) unset "$variable" ;; esac
done
version=$(git version 2>/dev/null) || rendre 69 illisible "git version en échec"
[[ "$version" =~ ^git\ version\ ([0-9]+)\.([0-9]+) ]] || rendre 69 illisible "version de git illisible"
[ "${BASH_REMATCH[1]}" -gt 2 ] || { [ "${BASH_REMATCH[1]}" = 2 ] && [ "${BASH_REMATCH[2]}" -ge 41 ]; } ||
  rendre 69 illisible "git ≥ 2.41 requis, ici ${BASH_REMATCH[1]}.${BASH_REMATCH[2]}"

# ── A-159 : git lui-même dit s'il admet ce dépôt ────────────────────────────────────────────────────────────
# Dans le dossier courant, avec l'environnement de la session : seules ses variables GIT_CONFIG_* lui sont rendues
# (les autres GIT_*, qui désignent un autre dépôt, restent retirées).
git_session() {
  (
    for kv in ${SESSION[@]+"${SESSION[@]}"}; do export "${kv%%=*}=${kv#*=}"; done
    exec git "$@"
  )
}
git_complet() {
  (
    for kv in ${COMPLETE[@]+"${COMPLETE[@]}"}; do export "${kv%%=*}=${kv#*=}"; done
    exec git "$@"
  )
}
# La cause d'un refus, dans CAUSE : la première ligne `fatal:` de la sortie d'erreur de la commande, ou à défaut sa
# première ligne.
cause_de() {
  local erreur l
  erreur=$("$@" 2>&1 >/dev/null) || :
  decouper "$erreur"
  CAUSE=${LIGNES[0]:-git a échoué sans rien dire}
  for l in ${LIGNES[@]+"${LIGNES[@]}"}; do
    if [[ "$l" == fatal:* ]]; then CAUSE=$l; break; fi
  done
}
if ! gitdir=$(git_session rev-parse --absolute-git-dir 2>/dev/null); then
  cause_de git_session rev-parse --absolute-git-dir
  if [ "${#ECARTEES[@]}" -gt 0 ]; then
    # m8 : la réponse est celle de git sans les variables que le calcul écarte ; la raison les nomme, et dit si git
    # aurait admis avec elles.
    noms=${ECARTEES[*]}
    noms=${noms// /, }
    CAUSE="$CAUSE (sans $noms, que ce calcul écarte : il ne lit que le dépôt du dossier courant"
    if git_complet rev-parse --absolute-git-dir >/dev/null 2>&1; then
      CAUSE="$CAUSE ; git admet avec $noms, ce refus est plus strict que git)"
    else
      CAUSE="$CAUSE)"
    fi
  fi
  illisible "pas dans un dépôt git que git admet : $CAUSE"
fi
[[ "$gitdir" == /* ]] && [[ "$gitdir" != *$'\n'* ]] || illisible "dossier git du dépôt illisible"
haut=$(git_session rev-parse --show-toplevel 2>/dev/null) && [[ "$haut" == /* ]] && [[ "$haut" != *$'\n'* ]] || haut=''
# Les lectures du dépôt réel : sans configuration d'utilisateur ni de poste ; `safe.directory` pour le seul dossier git
# et le seul arbre de travail que git vient d'admettre (sans lui, le dépôt d'un autre propriétaire serait refusé).
r() {
  local -a reports=(safe.directory "$gitdir")
  [ -z "$haut" ] || reports+=(safe.directory "$haut")
  local -a vars=(GIT_CONFIG_GLOBAL=/dev/null GIT_CONFIG_SYSTEM=/dev/null GIT_CONFIG_NOSYSTEM=1 "GIT_CONFIG_COUNT=$((${#reports[@]} / 2))")
  local i
  for ((i = 0; i < ${#reports[@]} / 2; i++)); do vars+=("GIT_CONFIG_KEY_$i=${reports[2 * i]}" "GIT_CONFIG_VALUE_$i=${reports[2 * i + 1]}"); done
  (
    export "${vars[@]}"
    exec git "$@"
  )
}

# ── Le dépôt réel : où sont ses objets, le sha de la cible, s'il est superficiel ou partiel. Rien d'autre. ──────
if ! lu=$(r rev-parse --absolute-git-dir 2>/dev/null); then
  # m8 : git admet, mais pas sous ce que le calcul lui transmet (le dossier où git a trouvé le dépôt n'est pas
  # transmis quand il n'est ni le dossier git ni l'arbre de travail, sous `core.worktree` par exemple).
  cause_de r rev-parse --absolute-git-dir
  illisible "plus strict que git : git admet ce dépôt ($gitdir), mais sans configuration d'utilisateur ni de poste, avec safe.directory pour ce seul dossier git${haut:+ et le seul arbre de travail $haut}, git le refuse : $CAUSE"
fi
[ "$lu" = "$gitdir" ] || illisible "le dépôt que ce calcul lirait n'est pas celui que git admet ($gitdir)"
[[ "$B" != *[[:cntrl:][:space:]]* ]] && [ "$B" != HEAD ] && r check-ref-format "refs/remotes/origin/$B" 2>/dev/null ||
  illisible "nom de branche cible invalide"
! r symbolic-ref -q "refs/remotes/origin/$B" >/dev/null 2>&1 || illisible "origin/$B est une réf symbolique, pas une branche"
objets=$(r rev-parse --path-format=absolute --git-path objects 2>/dev/null) && [[ "$objets" == /* ]] && [[ "$objets" != *$'\n'* ]] && [ -d "$objets" ] ||
  illisible "dossier des objets du dépôt illisible"

# ── S1 : le dépôt propre ────────────────────────────────────────────────────────────────────────────────────
propre=$(mktemp -d "${TMPDIR:-/tmp}/meme-contenu.XXXXXX" 2>/dev/null) && [ -n "$propre" ] && [ -d "$propre" ] ||
  { propre=''; illisible "dossier temporaire impossible à créer (plein ou absent)"; }
# Un dossier vide tient lieu de HOME et de XDG_CONFIG_HOME : git lit ~/.config/git/attributes sans passer par la
# configuration, et aucun fichier de l'utilisateur ne doit peser.
maison=$(mktemp -d "$propre/maison.XXXXXX" 2>/dev/null) && [ -n "$maison" ] && [ -d "$maison" ] ||
  illisible "dépôt propre impossible à créer sous le dossier temporaire"
p() {
  HOME="$maison" XDG_CONFIG_HOME="$maison" GIT_CONFIG_GLOBAL=/dev/null GIT_CONFIG_SYSTEM=/dev/null GIT_CONFIG_NOSYSTEM=1 GIT_ATTR_NOSYSTEM=1 \
    git --git-dir="$propre/depot" -c core.quotePath=false -c core.attributesFile=/dev/null "$@"
}
HOME="$maison" XDG_CONFIG_HOME="$maison" GIT_CONFIG_GLOBAL=/dev/null GIT_CONFIG_SYSTEM=/dev/null GIT_CONFIG_NOSYSTEM=1 \
  git init -q --bare --template= "$propre/depot" >/dev/null 2>&1 || illisible "dépôt propre impossible à créer sous le dossier temporaire"
printf '%s\n' "$objets" >"$propre/depot/objects/info/alternates" 2>/dev/null || illisible "dépôt propre impossible à écrire sous le dossier temporaire"
VIDE=$(p hash-object -w -t tree --stdin </dev/null 2>/dev/null) && [[ "$VIDE" =~ $SHA ]] || illisible "dépôt propre impossible à écrire sous le dossier temporaire"
# Le bruit de fond : ce qu'une commande qui réussit écrit sur sa sortie d'erreur dans ce dépôt (rien, ou
# l'avertissement d'un `alternates` périmé du dépôt réel). La sortie d'erreur de `git merge-tree` lui sera comparée.
BRUIT=$(p cat-file -e "$T^{commit}" 2>&1) || illisible "T introuvable dans ce dépôt : $T"
[ "$V" != "$T" ] || meme "V est T"

superficiel=$(r rev-parse --is-shallow-repository 2>/dev/null) || illisible "git rev-parse --is-shallow-repository en échec"
[ "$superficiel" = false ] || illisible "dépôt superficiel : l'historique est tronqué, à approfondir avant d'appeler ce calcul (git fetch --unshallow origin)"
# Un clone partiel : git le marque dans la configuration du dépôt, par un dépôt distant « promisor » ; lue avec ses
# `include` et `config.worktree` (le dépôt réel n'a ni configuration d'utilisateur ni de poste). Sortie 1 : aucune clé
# ne répond ; toute autre sortie en échec : illisible.
partiel=$(r config --includes --get-regexp '^(extensions\.partialclone|remote\..+\.promisor)$' 2>/dev/null) && rc=0 || rc=$?
case $rc in
  0)
    decouper "$partiel"
    for l in ${LIGNES[@]+"${LIGNES[@]}"}; do
      [[ "$l" == *' false' ]] ||
        illisible "dépôt partiel : des objets manquent et ce calcul ne télécharge rien, à cloner en entier avant de l'appeler (git clone sans --filter)"
    done
    ;;
  1) ;;
  *) illisible "configuration du dépôt illisible (git config en échec, $rc)" ;;
esac
cible=$(r rev-parse -q --verify "refs/remotes/origin/$B" 2>/dev/null) && [[ "$cible" =~ $SHA ]] ||
  illisible "origin/$B introuvable : relire la cible d'abord"
p cat-file -e "$cible^{commit}" 2>/dev/null || illisible "origin/$B n'est pas un commit lisible"
# ── Le second critère : les changements propres identiques ───────────────────────────────────────────────────
# Ce que la PR change par rapport à la cible, au sommet V et au sommet T : l'arbre de chacun, posé dans le dépôt propre
# sur sa base de fusion avec origin/<B> (une seule, et celle de V ancêtre de celle de T : la cible n'a fait qu'avancer),
# puis les deux commits comparés par `git range-diff`. Identiques (`=`), la relecture de V vaut pour T, quel que soit le
# chemin de V à T (fusion en conflit résolue, rebasage, commits qui s'annulent) : seule la CI repasse. `range-diff` ne
# compare pas le contenu d'un binaire : chaque binaire changé porte, en T et sur sa base, les mêmes objets qu'en V et sur la
# sienne (une PR qui écraserait le binaire que la cible a changé entre-temps ne fait plus le même changement). Tout échec, toute
# lecture hors de sa forme, ou un chemin cité par git : pas identiques, et le verdict du premier critère tient.
propres_identiques() {
  local base_v base_t c_v c_t sortie l f
  local -a id=(GIT_AUTHOR_NAME=meme-contenu GIT_AUTHOR_EMAIL=meme-contenu@invalid GIT_AUTHOR_DATE='@0 +0000'
    GIT_COMMITTER_NAME=meme-contenu GIT_COMMITTER_EMAIL=meme-contenu@invalid GIT_COMMITTER_DATE='@0 +0000')
  base_v=$(p merge-base --all "$V" "$cible" 2>/dev/null) && [[ "$base_v" =~ $SHA ]] || return 1
  base_t=$(p merge-base --all "$T" "$cible" 2>/dev/null) && [[ "$base_t" =~ $SHA ]] || return 1
  p merge-base --is-ancestor "$base_v" "$base_t" 2>/dev/null || return 1
  c_v=$(export "${id[@]}" && p commit-tree "$V^{tree}" -p "$base_v" -m propre 2>/dev/null) && [[ "$c_v" =~ $SHA ]] || return 1
  c_t=$(export "${id[@]}" && p commit-tree "$T^{tree}" -p "$base_t" -m propre 2>/dev/null) && [[ "$c_t" =~ $SHA ]] || return 1
  sortie=$(p range-diff --no-color --no-notes --no-renames "$base_v..$c_v" "$base_t..$c_t" 2>/dev/null) || return 1
  decouper "$sortie"
  [ "${#LIGNES[@]}" = 1 ] && [[ "${LIGNES[0]}" =~ ^1:\ +[0-9a-f]+\ =\ 1:\ +[0-9a-f]+\ propre$ ]] || return 1
  sortie=$(p diff --numstat --no-renames "$base_v" "$c_v" 2>/dev/null) || return 1
  decouper "$sortie"
  for l in ${LIGNES[@]+"${LIGNES[@]}"}; do
    [[ "$l" =~ ^(-|[0-9]+)$'\t'(-|[0-9]+)$'\t'(.+)$ ]] || return 1
    [ "${BASH_REMATCH[1]}" = - ] || continue
    f=${BASH_REMATCH[3]}
    [[ "$f" != '"'* ]] || return 1
    [ "$(p rev-parse -q --verify "$V:$f" 2>/dev/null)" = "$(p rev-parse -q --verify "$T:$f" 2>/dev/null)" ] || return 1
    [ "$(p rev-parse -q --verify "$base_v:$f" 2>/dev/null)" = "$(p rev-parse -q --verify "$base_t:$f" 2>/dev/null)" ] || return 1
  done
}
different() {
  if propres_identiques; then meme "changements propres identiques de V à T (git range-diff, base origin/$B) : $1"; fi
  rendre 20 différent "$1"
}
p cat-file -e "$V^{commit}" 2>/dev/null || different "V introuvable dans ce dépôt (branche réécrite ?) : $(court "$V")"

# La ligne des premiers parents de T, du plus ancien au plus récent.
ligne_t=$(p rev-list --first-parent --reverse "$T" 2>/dev/null) || illisible "git rev-list --first-parent en échec"
decouper "$ligne_t"
[ "${#LIGNES[@]}" -ge 1 ] && [ "${LIGNES[${#LIGNES[@]} - 1]}" = "$T" ] || illisible "ligne des premiers parents de T illisible"
# S2 : la ligne des premiers parents de la cible, entre deux sauts de ligne pour y chercher un sha entier.
sortie=$(p rev-list --first-parent "$cible" 2>/dev/null) && [[ "$sortie" == "$cible"* ]] || illisible "ligne des premiers parents de origin/$B illisible"
LIGNE_CIBLE=$'\n'$sortie$'\n'

# Un verdict rendu sans une seule base commune avec la cible, sur sa ligne principale, ne vaut que pour son sommet :
# `rendre`, jamais `different`, qui essaierait le second critère. Sortie 1 : aucune base, ou, selon la version de git, un objet manquant, que
# `git rev-list` dit alors par un échec.
sortie=$(p merge-base --all "$V" "$cible" 2>/dev/null) && rc=0 || rc=$?
decouper "$sortie"
case $rc in
  0)
    [ "${#LIGNES[@]}" -ge 1 ] || illisible "bases communes de V ($(court "$V")) avec origin/$B illisibles"
    for l in "${LIGNES[@]}"; do [[ "$l" =~ $SHA ]] || illisible "bases communes de V ($(court "$V")) avec origin/$B illisibles"; done
    [ "${#LIGNES[@]}" = 1 ] || rendre 20 différent "V ($(court "$V")) a plusieurs bases communes avec origin/$B : son verdict ne vaut que pour lui"
    [[ "$LIGNE_CIBLE" == *$'\n'"${LIGNES[0]}"$'\n'* ]] ||
      rendre 20 différent "la base commune de V ($(court "$V")) avec origin/$B n'est pas sur sa ligne principale : son verdict ne vaut que pour lui"
    ;;
  1)
    p rev-list --count "$V" "$cible" >/dev/null 2>&1 || illisible "histoire de V ($(court "$V")) ou de origin/$B illisible (objet manquant ?)"
    rendre 20 différent "V ($(court "$V")) n'a aucune base commune avec origin/$B : son verdict ne vaut que pour lui"
    ;;
  *) illisible "git merge-base --all en échec ($rc) sur V ($(court "$V"))" ;;
esac

# Le chemin est ce qui suit V.
decouper "$ligne_t"
chemin=()
vu=0
for c in "${LIGNES[@]}"; do
  [[ "$c" =~ $SHA ]] || illisible "ligne des premiers parents de T illisible"
  if [ "$vu" = 1 ]; then chemin+=("$c"); elif [ "$c" = "$V" ]; then vu=1; fi
done
[ "$vu" = 1 ] || different "V ($(court "$V")) n'est pas sur la ligne des premiers parents de T ($(court "$T"))"
# S3 : le nombre de commits à examiner, compté par une autre commande.
attendu=$(p rev-list --count --first-parent "$V..$T" 2>/dev/null) && [[ "$attendu" =~ $NOMBRE ]] && [ "$attendu" -ge 1 ] && [ "$attendu" = "${#chemin[@]}" ] ||
  illisible "compte des commits de V à T incohérent"

# La liste des index, sur la cible. Trois expressions régulières (ERE) : tous, ceux à `commande`, ceux à
# `commande` déclarés par motif. `*` vaut `[^/]+` ; tout autre caractère est pris à la lettre.
FORME='def net: . != "" and (explode | all(. >= 32 and . != 127));
  (.index | type == "array") and all(.index[];
  if type == "string" then net
  elif type == "object" then (.chemin | type) == "string" and (.chemin | net) and ((.commande // "") | type) == "string"
  else false end)'
REGEX='def lettre: gsub("(?<c>[\\[\\]\\\\.^$+?(){}|])"; "\\\(.c)");
  def regex: map(split("*") | map(lettre) | join("[^/]+")) | "^(" + join("|") + ")$";
  def liste: [.index[] | if type == "string" then {chemin: ., commande: ""} else {chemin, commande: (.commande // "")} end];
  def litteraux: map(select(.commande != "" and (.chemin | contains("*") | not)) | .chemin);
  # Sans ambiguïté : un chemin littéral à commande, déclaré une seule fois dans sa liste, qu aucun motif ne couvre.
  def surs: . as $l | (map(select(.chemin | contains("*")) | .chemin) | if length == 0 then null else regex end) as $m |
    litteraux | map(select(. as $c | ([$l[] | select(.chemin == $c)] | length) == 1 and ($m == null or ($c | test($m) | not))));
  (liste | (map(.chemin) | regex), (map(select(.commande != "") | .chemin) | regex),
    (map(select(.commande != "" and (.chemin | contains("*"))) | .chemin) | regex), (surs | regex)),
  ($t[0] | liste | (litteraux | regex), (surs | regex))'
# La liste d'un commit, écrite dans un fichier du dépôt propre et relue dans sa forme. Absente : liste vide.
lire_liste() { # <commit> <fichier> <qui>
  local lu forme
  lu=$(p ls-tree --full-tree "$1" -- scripts/docs/index-generes.json 2>/dev/null) || illisible "arbre de $3 illisible"
  if [ -z "$lu" ]; then
    # Absente pour de bon, ou lecture vide ? Une seconde lecture, d'une autre commande, doit dire « absente » aussi.
    ! p cat-file -e "$1:scripts/docs/index-generes.json" 2>/dev/null || illisible "arbre de $3 illisible"
    printf '%s\n' '{"index":[]}' >"$2" 2>/dev/null || illisible "dépôt propre impossible à écrire sous le dossier temporaire"
  else
    p cat-file blob "$1:scripts/docs/index-generes.json" >"$2" 2>/dev/null && [ -s "$2" ] ||
      illisible "scripts/docs/index-generes.json de $3 illisible"
  fi
  forme=$(jq -r "$FORME" "$2" 2>/dev/null) && [ "$forme" = true ] || illisible "scripts/docs/index-generes.json de $3 mal formé"
}
LISTE=$propre/index-generes.json
LISTE_T=$propre/index-generes-T.json
lire_liste "$cible" "$LISTE" "origin/$B"
# A-125 : un index n'est dispensé que s'il est déclaré à commande sur la cible et sur T. La liste de T ne donne
# aucune dispense de plus : elle ne fait qu'en retirer.
lire_liste "$T" "$LISTE_T" "T ($(court "$T"))"
sortie=$(jq -r --slurpfile t "$LISTE_T" "$REGEX" "$LISTE" 2>/dev/null) || illisible "scripts/docs/index-generes.json de origin/$B : liste des index illisible"
decouper "$sortie"
[ "${#LIGNES[@]}" = 6 ] || illisible "scripts/docs/index-generes.json de origin/$B : liste des index illisible"
for r in "${LIGNES[@]}"; do
  [[ "$r" == '^('*')$' ]] || illisible "scripts/docs/index-generes.json de origin/$B : liste des index illisible"
done
GENERES=${LIGNES[0]} REGENERES=${LIGNES[1]} MOTIFS=${LIGNES[2]} SURS=${LIGNES[3]} REGENERES_T=${LIGNES[4]} SURS_T=${LIGNES[5]}

# Classe d'un chemin : la liste elle-même (jamais dispensée, quoi qu'elle déclare), puis, dans l'ordre de
# `livraison_intermediaire`, hors, motif, sans-commande ; puis retiré (à commande sur la cible, plus sur T), ambigu
# (déclaré plus d'une fois, ou couvert aussi par un motif, sur la cible ou sur T), régénéré. Seule la dernière est
# dispensée.
classe() {
  if [ "$1" = scripts/docs/index-generes.json ]; then echo liste
  elif [[ "$1" == '"'* ]] || ! [[ "$1" =~ $GENERES ]]; then echo hors
  elif [[ "$1" =~ $MOTIFS ]]; then echo motif
  elif ! [[ "$1" =~ $REGENERES ]]; then echo sans-commande
  elif ! [[ "$1" =~ $REGENERES_T ]]; then echo retiré
  elif ! [[ "$1" =~ $SURS ]] || ! [[ "$1" =~ $SURS_T ]]; then echo ambigu
  else echo régénéré; fi
}
ordinaire() { [ "$1" = 100644 ] || [ "$1" = 100755 ]; }
# Écart entre deux arbres, une ligne par chemin : « :mode mode sha sha lettre<TAB>chemin ». Vide si, et seulement
# si, les deux arbres sont le même : une lecture vide entre deux arbres différents est une lecture en échec.
ECART=$'^:[0-7]{6} ([0-7]{6}) [0-9a-f]{40} ([0-9a-f]{40}) [A-Z][0-9]*\t(.+)$'
ecart_de() {
  local a=$1 b=$2 lu
  [[ "$a" =~ $SHA ]] && [[ "$b" =~ $SHA ]] || return 1
  lu=$(p diff-tree -r --raw --no-abbrev --no-renames "$a" "$b" 2>/dev/null) || return 1
  if [ "$a" = "$b" ]; then [ -z "$lu" ] || return 1; else [ -n "$lu" ] || return 1; fi
  printf '%s' "$lu"
}
PARENTS='^([0-9a-f]{40}) ([0-9a-f]{40})( ([0-9a-f]{40}))?( .+)?$'

ERREURS=$propre/erreurs
acceptes=0
fusions=0
index=0
for c in "${chemin[@]}"; do
  sortie=$(p rev-list --parents -n 1 "$c" 2>/dev/null) && [[ "$sortie" =~ $PARENTS ]] && [ "${BASH_REMATCH[1]}" = "$c" ] ||
    illisible "parents de $(court "$c") illisibles"
  p1=${BASH_REMATCH[2]} p2=${BASH_REMATCH[4]} reste=${BASH_REMATCH[5]}
  [ -z "$reste" ] || different "$(court "$c") est une fusion à plus de deux parents"
  arbre_c=$(p rev-parse -q --verify "$c^{tree}" 2>/dev/null) && [[ "$arbre_c" =~ $SHA ]] || illisible "arbre de $(court "$c") illisible"
  conflits=()
  if [ -n "$p2" ]; then
    # S2 : le second parent a été un jour le sommet de la cible, et la fusion apporte quelque chose.
    [[ "$LIGNE_CIBLE" == *$'\n'"$p2"$'\n'* ]] ||
      different "la fusion $(court "$c") a pour second parent $(court "$p2"), qui n'est pas sur la ligne des premiers parents de origin/$B"
    p merge-base --is-ancestor "$p2" "$p1" 2>/dev/null && rc=0 || rc=$?
    case $rc in
      1) ;;
      0) different "la fusion $(court "$c") a pour second parent $(court "$p2"), déjà ancêtre de son premier parent : elle n'apporte rien de la cible" ;;
      *) illisible "git merge-base --is-ancestor en échec ($rc) sur $(court "$c")" ;;
    esac
    # S4 : la fusion à trois voies nue, sans aucun attribut.
    sortie=$(p --attr-source="$VIDE" merge-tree --write-tree --name-only --no-messages "$p1" "$p2" 2>"$ERREURS") && rc=0 || rc=$?
    [ "$rc" -le 1 ] || illisible "git merge-tree --write-tree en échec ($rc) sur $(court "$c")"
    # Un vrai conflit n'écrit rien de plus que le bruit de fond sur la sortie d'erreur : un objet illisible, si, et
    # sort en 1 lui aussi.
    [ -e "$ERREURS" ] && ecrit=$(<"$ERREURS") && [ "$ecrit" = "$BRUIT" ] ||
      illisible "git merge-tree --write-tree a écrit une erreur sur $(court "$c")"
    decouper "$sortie"
    depart=${LIGNES[0]:-}
    [[ "$depart" =~ $SHA ]] || illisible "arbre de la fusion calculée de $(court "$c") illisible"
    # Sortie 1 : un conflit, donc au moins un fichier en conflit ; sortie 0 : aucun.
    if [ "$rc" = 1 ]; then [ "${#LIGNES[@]}" -ge 2 ]; else [ "${#LIGNES[@]}" = 1 ]; fi ||
      illisible "fichiers en conflit de la fusion calculée de $(court "$c") illisibles"
    conflits=("${LIGNES[@]:1}")
    sorte="la fusion $(court "$c") s'écarte de la fusion calculée de ses parents"
  else
    depart=$(p rev-parse -q --verify "$p1^{tree}" 2>/dev/null) && [[ "$depart" =~ $SHA ]] || illisible "arbre de $(court "$p1") illisible"
    sorte="le commit $(court "$c") n'est ni une fusion de la cible ni un commit d'index"
  fi
  ecart=$(ecart_de "$depart" "$arbre_c") || illisible "écart de $(court "$c") illisible"
  decouper "$ecart"
  juges=0
  for l in ${LIGNES[@]+"${LIGNES[@]}"}; do
    [[ "$l" =~ $ECART ]] || illisible "écart de $(court "$c") illisible"
    mode=${BASH_REMATCH[1]} f=${BASH_REMATCH[3]}
    case $(classe "$f") in
      hors) different "$sorte : $f n'est pas un index généré de origin/$B" ;;
      régénéré)
        [ "$mode" = 000000 ] || ordinaire "$mode" || different "$sorte : $f, index généré, n'est plus un fichier ordinaire"
        ;;
      motif | sans-commande)
        different "$sorte : $f, index sans commande ou déclaré par motif, se juge comme tout fichier"
        ;;
      retiré) different "$sorte : $f, index à commande de origin/$B, n'est plus déclaré à commande sur T" ;;
      ambigu) different "$sorte : $f est déclaré plus d'une fois, ou couvert aussi par un motif, sur origin/$B ou sur T : il se juge comme tout fichier" ;;
      liste) different "$sorte : $f, la liste des index, ne se dispense jamais elle-même" ;;
      *) illisible "classe de $f illisible" ;;
    esac
    juges=$((juges + 1))
  done
  # S3 : chaque ligne de l'écart a été jugée, le commit est accepté, et compté.
  [ "$juges" = "${#LIGNES[@]}" ] || illisible "écart de $(court "$c") jugé à moitié"
  # A-125 : le capitaine ne résout jamais un conflit de code, il renvoie. Une fusion dont la fusion calculée est en
  # conflit ailleurs que sur un index à commande n'est pas la sienne, quel que soit l'arbre qu'elle porte.
  for f in ${conflits[@]+"${conflits[@]}"}; do
    [ "$(classe "$f")" = régénéré ] ||
      different "la fusion $(court "$c") conclut un conflit sur $f, qui n'est pas un index à commande : ce n'est pas une mise à jour du capitaine"
  done
  if [ -n "$p2" ]; then fusions=$((fusions + 1)); else index=$((index + 1)); fi
  acceptes=$((acceptes + 1))
done
# S3 : « même » ne sort que si chaque commit compté par git a été examiné et accepté.
[ "$acceptes" = "$attendu" ] && [ "$acceptes" -ge 1 ] && [ $((fusions + index)) = "$acceptes" ] ||
  illisible "$acceptes commit(s) examiné(s) pour $attendu de V à T"
meme "de V à T : $fusions fusion(s) de origin/$B, $index commit(s) d'index générés"
