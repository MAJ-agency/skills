#!/usr/bin/env bash
# =============================================================================
# Passe la file de fusion jusqu'à ce qu'elle soit vide (skill /fusionner).
# Avant chaque passage, une PR dont la CI est rouge sur son sommet (`file.sh --rouges`) voit
# ses jobs rouges relancés une fois (instabilité), puis est renvoyée s'ils retombent. En régime 8 (A-243), avant cette
# relance, et dès qu'une PR « CI en cours » est dans la file (la sous-PR qui tient ou prend son sujet), son verdict est
# contrôlé une fois par sommet (`eligibilite`) : sans tour validé pour son sommet, renvoyée sans attendre sa CI.
# Dans les deux régimes (A-271, point 3), une PR illisible avant la relance (GitHub en panne) n'est ni relancée ni
# renvoyée : une ligne au journal le dit, reprise au tour suivant.
# Un refus corrigeable par l'auteur (sortie 4 : titre, revue…) renvoie la PR avec son motif
# (refus.sh) ; une PR non éligible sans correction possible (sortie 7) est sautée sans renvoi ; une PR sans CI déclenchée (sortie 3, déjà à jour,
# rien à pousser) est mise de côté jusqu'à la prochaine fusion, dont la mise à jour la poussera
# et lancera sa CI. La sortie 5 (develop ou la PR a bougé, ou GitHub illisible : passer.sh) a droit à un second
# essai immédiat ; un second 5 met la boucle en PAUSE (`BOUCLE_PAUSE` secondes, 120 par défaut), puis elle reprend au
# tour suivant, qui relit l'arrêt, l'échéance et les scripts de develop : une sortie 5 ne l'arrête jamais. Une file
# illisible (`file.sh` en 5) est une PAUSE aussi, jamais une file vide ; `file.sh` en échec sous un autre code arrête
# la boucle (sortie 6). Un conflit (sortie 2) renvoie la PR ; des checks rouges au
# passage (sortie 3) la laissent rouge dans la file : relance au tour suivant, puis renvoi. Un push refusé par le
# hook pre-push (sortie 3, trace de husky) renvoie la PR à sa session avec la sortie du hook ; un push refusé par le
# distant (sortie 3, sans trace) arrête la boucle, sans renvoi.
# Tout autre code arrête la boucle (gates des registres, install, CI bloquée) : le capitaine traite, puis relance.
#
# Branches de sujet : à chaque tour, avant la PR suivante vers develop,
# `traiter_sujets` regroupe d'office les séries par spec et les piles (`sujet.sh
# regrouper-series`, REGROUPÉE), fait passer les sous-PR (squash dans le sujet, quelques secondes), recible
# sur son sujet une PR dont le ticket en déclare un, et une PR empilée dont la parente est
# entrée dans un sujet. En dernier, dans un tour où aucune livraison vers develop n'est prête, `rafraichir_sujets`
# fusionne develop dans chaque sujet non livré SANS sous-PR ouverte : bouger la tête d'un sujet sous ses sous-PR les
# remettait en conflit avant leur passage (cas vécu). Chaque mise à jour rejoue le pre-push (7 à 15 minutes) : la file
# est relue entre deux sujets, et une livraison devenue prête passe avant les sujets restants (cas vécu : une
# vingtaine de sujets rafraîchis en tête de chaque lancement, plus de deux heures d'attente pour une livraison prête
# en tête de file). Une livraison prête attend au plus une mise à jour de sujet. Un sujet actif est mis à jour par sa livraison
# (passer.sh) ou par `sujet.sh fusionner` quand une sous-PR apporte du develop plus récent.
# Règle d'ascendance (skill `fusionner`) : une sous-PR en retard sur son sujet (documentation comprise, hors
# ascendance documentaire réglée par le projet : squashée sans mise à jour, la ligne FUSIONNÉE le dit), ou en
# conflit avec lui sur des index générés seuls, n'est pas renvoyée : `sujet.sh fusionner` la met à jour, régénère,
# pousse et attend la CI du nouveau sommet, puis la squashe ; si cette CI ne finit pas, sortie 8 (MISE À JOUR) :
# elle repasse au tour suivant. Une sous-PR sans CI, ou « prête (en conflit) » (GitHub ne lance pas la CI d'une PR en
# conflit), passe par `sujet.sh relancer`, qui lit la règle d'ascendance avant toute fusion : en retard ou en conflit
# sur des index générés seuls, mise à jour et poussée, CI relancée ; conflit hors index, renvoyée avec ses fichiers
# (sortie 2) ; mise à jour refusée par le pre-push (sortie 3, dernière ligne de relancer, A-22), renvoyée avec la sortie
# du hook ; contrôle illisible (sortie 11), laissée dans la file sans renvoi. Arbre du squash ≠ arbre testé, vers un sujet (`sujet.sh`, sortie 12) comme vers
# develop (`passer.sh`, sortie 12) : la PR porte le commentaire, la boucle s'arrête (ARRÊT, sortie 12) et le
# capitaine le dit à son lanceur.
# Un conflit est annulé et signalé (SUJET EN CONFLIT), jamais résolu ici : une session le
# résout dans une PR de mise à jour (skill sujet, § « Recevoir develop dans un sujet »), que `sujet.sh fusionner` fait entrer par
# avance rapide. Une fusion sans conflit refusée par un contrôle (hook, dépendances, gate des index, sortie 3)
# est annulée de même et dite SUJET NON MIS À JOUR, jamais SUJET EN CONFLIT : un pre-push rouge sur ce que
# develop apporte se corrige par une PR de mise à jour avec retouches. Une panne du capitaine (sortie 11) ou de
# sujet.sh (69, 1) se dit SUJET NON MIS À JOUR aussi, à corriger chez le capitaine, jamais par une session.
# Une sous-PR que `sujet.sh fusionner` refuse en sortie 3 (checks rouges, conflit avec le sujet, hook) est
# renvoyée avec le motif de `sujet.sh` (refus.sh) ; des checks encore en cours sortent en 5 (REPRISE, aucun
# renvoi) : la PR reste dans la file tant que sa CI ne finit pas.
# Un sujet « prêt à livrer » (plus de sous-PR, tickets faits) est livré par `sujet.sh
# livrer-prets` (LIVRÉ), sauf label `sujet-manuel` sur une de ses sous-PR, ou, sujet de chantier,
# correction de forme en attente (passe de forme due, ou compte illisible). La PR finale passe
# par un commit de merge (passer.sh) : develop garde un commit par sous-PR.
# Regroupement d'office (`regrouper-series`) : une série de PR vers develop qui citent la même
# spec rejoint le sujet qui en contient déjà une, ou ouvre `sujet/<spec>` à partir de 3 PR ; une
# pile de 2 PR ou plus ouvre `sujet/pile-<racine>`. Jamais une série qui compte une PR
# `prio:haute`, ni une PR `hors-sujet`, ni une PR de fourche ; une série dont aucune PR ne vise develop ne bouge pas.
# Sorties de `sujet.sh regrouper` lues par la boucle : 0 REGROUPÉE · 5 GitHub illisible, repris au tour suivant · 6 worktree à nettoyer, repris au tour
# suivant · 7 PR de fourche, jamais reciblée · le reste, « SUJET EN CONFLIT ? » ; aucun renvoi dans les cas 5 à 7.
#
# Lots (clé `lots` de .claude/chaine.json, désactivée par défaut ; skill fusionner, « Lots ») : quand la PR suivante
# vers develop est « prête », elle et les « prête » qui la suivent vont à `lot.sh`, qui en fusionne plusieurs dans une
# branche `lot/…`, attend UNE CI sur son sommet et la fait entrer par un commit de merge (arbre vérifié, sortie 12
# sinon). 0 : lot fusionné ; 8 : lot rouge, dichotomie au tour suivant, aucun renvoi ; 7 : la PR de `classique #<m>`
# passe seule (passer.sh) ; 5 : pause ; 3 : lots suspendus jusqu'à la fin de la boucle ; 9 : l'instant de la veille est
# atteint, le lot reste ouvert et la boucle finit comme à l'échéance ; autre : arrêt.
# Un lot ouvert finit toujours : à chaque tour, le premier compris, avant toute PR, `lot.sh --reprendre` reprend celui
# qu'un arrêt, une panne ou un autre capitaine a laissé (lu sur GitHub), même lots suspendus ou clé `lots` retirée.
# `--arreter` laisse donc le lot ouvert ; `lot.sh --abandonner <pr du lot> <motif>`, boucle arrêtée, le ferme.
#
# Ordre de la file (file.sh) : sous-PR de sujet (quelques secondes), livraisons de sujet (une PR
# qui en vaut N, `prio:haute` comprise), `prio:haute`, puis numéro.
# Fin de boucle : FILE VIDE, puis SUJETS (`sujet.sh etat`) et SÉRIES restantes (préfixe de
# branche, `prio:haute`), que le capitaine propose à l'utilisateur (`sujet.sh regrouper <nom>
# <pr>…`) : regrouper une série non déclarée retarde sa recette, l'utilisateur tranche.
#
# Scripts : à chaque tour, `git fetch origin develop` puis copie fraîche de `scripts/chaine`
# d'origin/develop dans `<git-common-dir>/boucle-outils` (hors de l'arbre de travail), avec
# `scripts/docs/identifiants.mjs`, la grammaire des identifiants que `identifiant.mjs` importe pour
# `file.sh` et `sujet.sh` ; la boucle n'appelle QUE cette copie, jamais les scripts du worktree (qui
# peut être sur une branche de sujet plus ancienne). Si `boucle.sh` a changé sur develop, elle se
# relance (`exec`) sur la nouvelle version. `origin/develop`, `scripts/chaine` ou
# `scripts/docs/identifiants.mjs` introuvable, ou fetch en échec trois fois : arrêt (sortie 6) avec
# un message, jamais de scripts périmés.
#
# Instance unique, arrêt d'un geste. Un verrou `flock` (`<git-common-dir>/boucle.verrou`,
# « pid pgid » de la boucle dedans) interdit deux boucles à la fois : une seconde s'arrête aussitôt,
# sortie 9. Le verrou est tenu par le descripteur 9, que l'`exec` de relance garde et que les fils
# (passer.sh, tee…) héritent : il reste tenu tant qu'un orphelin vit, même boucle morte (`kill -9`).
# Couplage fragile : `scripts/db/demarrer-local.sh` (socle API) ferme ce descripteur par hasard
# (il rouvre le 9 pour son propre verrou, puis le ferme pour PostgreSQL) ; tout script du projet
# qui lance un démon doit le fermer (`9>&-`), sinon le démon garde le verrou après la boucle.
# L'arrêt passe par un fichier (`<git-common-dir>/boucle-arret`), que ni un processus d'attente
# oublié ni `pgrep` ne contournent : la boucle le lit au démarrage, au début de chaque tour, avant
# `livrer-prets`, avant chaque `passer` et avant chaque mise à jour d'un sujet (sortie 10) ; une boucle
# relancée tant qu'il existe refuse de démarrer (sortie 10, message). `--arreter` interrompt aussi le
# passage en cours (TERM, puis KILL) : la trappe remet le worktree propre (`git merge --abort` ou
# `reset --hard`, puis `switch --detach origin/develop` ; le worktree du capitaine ne porte rien
# d'autre), sortie 143 (TERM) ou 130 (INT) ; le passage tué termine d'abord son commentaire de verrou (15 s au plus
# entre TERM et KILL). Option inconnue : sortie 64. `flock` (util-linux) requis.
#
# Plusieurs capitaines. Le verrou `flock` vaut pour un clone. Entre capitaines (un par personne, sur la même file),
# chaque passage (passer.sh, `sujet.sh fusionner`, `sujet.sh relancer`) pose sur sa PR un commentaire marqué
# (`prendre_passage` de github.sh) : un autre capitaine saute la PR (sortie 7) tant que ce passage n'est pas terminé.
# `CAPITAINE_ID`, l'id de la session du capitaine, est exigé au démarrage (sortie 64 sans lui, `--arreter` excepté).
#
# Passages interrompus (A-245). Un passage tué avec la machine ne laisse ni ligne `FUSIONNÉE` ni commentaire terminé :
# `prendre_passage` écrit donc un témoin `<git-common-dir>/capitaine-passages/<n>`, que `finir_passage` retire. Au
# démarrage, verrou pris, avant le premier tour, la boucle relit sur GitHub la PR de chaque témoin et dit au journal
# `FUSIONNÉE (passage interrompu…)` avec le sha de fusion, ou « rien n'est entré » ; elle termine le commentaire si le
# `CAPITAINE_ID` est le sien. Une PR illisible garde le témoin ; une PR prise dans un lot ouvert garde le témoin et son
# verrou, que la reprise du lot relaie. Pas d'action manuelle pendant ce démarrage.
#
# Échéance. La veille (`veille.sh`) pose `BOUCLE_ECHEANCE` (secondes depuis l'époque Unix) : au-delà,
# un passage commencé ne finirait pas avant la limite de 2 h de la tâche de fond qui la porte. La boucle
# la vérifie en tête de tour, avant chaque `passer`, avant chaque `sujet.sh fusionner` et avant chaque mise à jour
# d'un sujet ; passé l'échéance, plus aucun passage : `ÉCHÉANCE <hh:mm> : …, file laissée`, sortie 0, sans mettre
# les sujets restants à jour. Rien n'est alors en cours, aucune PR n'est touchée. Posée mais pas
# un entier positif : sortie 64, aucune lecture GitHub. Absente (boucle lancée à la main) : rien ne
# change. L'`exec` de relance garde l'environnement, donc l'échéance.
#
# Usage, depuis le worktree du capitaine (plus de copie manuelle à faire) :
#   bash scripts/chaine/boucle.sh > <journal> 2>&1
#   bash scripts/chaine/boucle.sh --arreter     pose le fichier d'arrêt, termine la boucle en cours
#                                               (détenteurs réels du verrou, descendants, groupe noté ;
#                                               la veille qui la porte n'est tuée que si elle est du
#                                               même groupe)
#   bash scripts/chaine/boucle.sh --reprendre   retire le fichier d'arrêt, puis lance la boucle
# À la main, pour une PR vers develop (la boucle arrêtée : deux processus dans le worktree le
# laissent en pleine fusion) :
#   1. `file.sh` montre la file ; `n=$(file.sh --next)` donne la suivante vers develop, jamais
#      une sous-PR de sujet (celles-ci passent par `sujet.sh fusionner <pr>`) ; file vide : fin ;
#   2. `passer.sh $n` en arrière-plan (10 à 15 min avec les E2E, quelques minutes pour de la
#      doc), attendre la notification sans sonder ; la suite selon le code de sortie est dans
#      l'en-tête de passer.sh ; reprendre en 1.
# =============================================================================
# Les scripts joués sont ceux d'origin/develop, recopiés à CHAQUE tour : un correctif
# de la chaîne fusionné pendant la boucle est vu au tour suivant. Dossier fixe hors du worktree
# (sous `.git`, partagé par les worktrees) ; `BOUCLE_COPIE` le remplace. Le dossier voisin
# `.nouveau` est extrait puis échangé d'un coup : un bash qui lit encore l'ancien fichier le garde.
empreinte=$(git hash-object "$0")
COMMUN=$(git rev-parse --path-format=absolute --git-common-dir 2>/dev/null)
COPIE=${BOUCLE_COPIE:-$COMMUN/boucle-outils}
case "$COPIE" in /boucle-outils) echo "ARRÊT : boucle.sh se lance depuis un dépôt git (worktree du capitaine)" >&2; exit 6 ;; esac
export BOUCLE_COPIE="$COPIE"
[ -n "$COMMUN" ] || { echo "ARRÊT : boucle.sh se lance depuis un dépôt git (worktree du capitaine)" >&2; exit 6; }
VERROU="$COMMUN/boucle.verrou"
ARRET="$COMMUN/boucle-arret"

command -v flock >/dev/null || { echo "ARRÊT : flock (util-linux) requis" >&2; exit 6; }
usage() { echo "usage : boucle.sh [--arreter | --reprendre]" >&2; exit 64; }

# `sleep` du PATH peut être factice (tests) : l'attente d'arrêt prend celui du système.
pause_reelle() { PATH=/usr/bin:/bin sleep "$1"; }
# Processus qui tiennent réellement le verrou : ceux qui ont le fichier ouvert (`-ef` : même inode).
# Le pid noté dans le fichier peut être mort ou recyclé : on ne tue que ce que /proc montre, ou `lsof` sans /proc
# (macOS). `BOUCLE_PROC` remplace /proc, pour les bancs seulement.
sans_proc() { [ ! -d "${BOUCLE_PROC:-/proc}/self/fd" ]; }
detenteurs() {
  local f p
  if sans_proc; then
    for p in $(lsof -t -- "$VERROU" 2>/dev/null); do [ "$p" = "$$" ] || echo "$p"; done | sort -un
    return 0
  fi
  for f in /proc/[0-9]*/fd/*; do
    [ "$f" -ef "$VERROU" ] || continue
    p=${f#/proc/}; p=${p%%/*}
    [ "$p" = "$$" ] || echo "$p"
  done 2>/dev/null | sort -un
}
descendants() { local p; for p in $(pgrep -P "$1" 2>/dev/null); do descendants "$p"; echo "$p"; done; }
pgid_de() { ps -o pgid= -p "$1" 2>/dev/null | tr -d ' '; }

# --arreter : fichier d'arrêt posé d'abord (une relance oubliée refusera), puis la boucle en cours
# est terminée : détenteurs réels du verrou et leurs descendants, et le groupe noté dans le verrou
# (même si son meneur est mort) à condition qu'un détenteur en soit membre. Jamais notre groupe.
arreter_boucle() {
  date +%FT%T > "$ARRET"
  local det pg moi cibles essai p
  if sans_proc && ! command -v lsof >/dev/null; then
    echo "[boucle] ni /proc ni lsof : une boucle en cours ne se voit pas ; fichier d'arrêt posé ($ARRET), elle s'arrêtera au tour suivant ; installer lsof pour l'arrêter tout de suite" >&2
    return 1
  fi
  det=$(detenteurs)
  if [ -z "$det" ]; then echo "[boucle] aucune boucle en cours ; fichier d'arrêt posé ($ARRET), --reprendre le retire"; return 0; fi
  pg=$(awk '{ print $2 }' "$VERROU" 2>/dev/null)
  moi=$(pgid_de $$)
  case "$pg" in ''|*[!0-9]*) pg= ;; esac
  if [ -n "$pg" ]; then
    local membre=
    for p in $det; do [ "$(pgid_de "$p")" = "$pg" ] && membre=1; done
    [ -n "$membre" ] || pg=
  fi
  for essai in TERM KILL; do
    cibles="$det"
    for p in $det; do cibles="$cibles $(descendants "$p")"; done
    [ -z "$pg" ] || [ "$pg" = "$moi" ] || kill -"$essai" -- "-$pg" 2>/dev/null
    # shellcheck disable=SC2086
    kill -"$essai" $cibles 2>/dev/null
    # Après TERM, 15 s au plus : la trappe du passage en cours termine son commentaire de verrou (un PATCH) avant de
    # sortir ; la boucle s'arrête dès qu'aucun détenteur ne reste.
    for _ in $(seq 1 60); do
      det=$(detenteurs)
      [ -n "$det" ] || { echo "[boucle] boucle arrêtée ; fichier d'arrêt posé ($ARRET), --reprendre le retire"; return 0; }
      pause_reelle 0.25
    done
  done
  echo "[boucle] processus ($det) tiennent encore le verrou après KILL : à arrêter à la main" >&2
  return 1
}

reprendre=0
case "${1:-}" in
  --arreter) arreter_boucle; exit $? ;;
  --reprendre) reprendre=1; shift ;;
  --*) usage ;;
esac
# L'id de la session du capitaine, pour le verrou de chaque passage (github.sh, prendre_passage) : après `--arreter`, qui
# doit marcher sans lui, avant le verrou de la boucle. L'`exec` de relance garde l'environnement.
[[ "${CAPITAINE_ID-}" =~ ^[A-Za-z0-9_-]{1,100}$ ]] || {
  echo "ARRÊT : CAPITAINE_ID requis (l'id de la session du capitaine, skill fusionner § « Mise en place »)" >&2
  exit 64
}

# Instance unique. Après un `exec` de relance (même pid), le descripteur 9 porte déjà le verrou.
if [ "${BOUCLE_VERROU_PID:-}" != "$$" ]; then
  exec 9>>"$VERROU"
  flock -n 9 || { echo "REFUS : une boucle tourne déjà (pid $(cut -d' ' -f1 "$VERROU" 2>/dev/null)) : une seule à la fois, '--arreter' d'abord" >&2; exit 9; }
  echo "$$ $(pgid_de $$)" > "$VERROU"
  export BOUCLE_VERROU_PID=$$
  # Un `git gc --auto` détaché hériterait du descripteur 9 et garderait le verrou : jamais détaché.
  n=${GIT_CONFIG_COUNT:-0}
  export "GIT_CONFIG_KEY_$n=gc.autoDetach" "GIT_CONFIG_VALUE_$n=false" \
    "GIT_CONFIG_KEY_$((n + 1))=maintenance.autoDetach" "GIT_CONFIG_VALUE_$((n + 1))=false" \
    "GIT_CONFIG_COUNT=$((n + 2))"
fi
[ "$reprendre" = 0 ] || rm -f "$ARRET"

# Fichier d'arrêt : lu au démarrage, à chaque tour, avant `livrer-prets`, avant chaque passage et chaque sujet.
verifier_arret() {
  [ ! -e "$ARRET" ] || { echo "ARRÊT demandé ($ARRET, posé le $(cat "$ARRET" 2>/dev/null)) : '--reprendre' pour relancer" >&2; exit 10; }
}
verifier_arret
# Échéance de la veille (en-tête). Dans le sous-shell du tube de `traiter_sujets`, `exit` ne sort que du
# sous-shell : il sort en ECHEANCE_TUBE, que la boucle relit après le tube (PIPESTATUS).
ECHEANCE_TUBE=86
if [ -n "${BOUCLE_ECHEANCE+x}" ] && ! [[ "$BOUCLE_ECHEANCE" =~ ^[1-9][0-9]*$ ]]; then
  echo "ARRÊT : BOUCLE_ECHEANCE (« $BOUCLE_ECHEANCE ») n'est pas un entier positif (secondes depuis l'époque Unix, posées par veille.sh)" >&2
  exit 64
fi
echeance_passee() { [ -n "${BOUCLE_ECHEANCE:-}" ] && [ "$(date +%s)" -ge "$BOUCLE_ECHEANCE" ]; }
finir_echeance() { echo "ÉCHÉANCE $(date +%H:%M) : plus de passage avant la fin de la veille, file laissée"; exit 0; }
verifier_echeance() { ! echeance_passee || finir_echeance; }
# Signal en plein passage : worktree remis propre (fusion commitée ou non, index régénérés).
arret_signal() {
  echo "[boucle] signal reçu : worktree remis propre, arrêt" >&2
  git merge --abort 2>/dev/null || git reset -q --hard 2>/dev/null
  git switch -q --detach origin/develop 2>/dev/null
  exit "$1"
}
trap 'arret_signal 143' TERM
trap 'arret_signal 130' INT

# Pause sur GitHub illisible (sortie 5) : `BOUCLE_PAUSE` secondes, entier, 120 par défaut (la sonde de la veille).
PAUSE=${BOUCLE_PAUSE:-120}
[[ "$PAUSE" =~ ^[0-9]+$ ]] || PAUSE=120
# La ligne PAUSE nomme la cause : la dernière ligne `GitHub illisible (<route>) : <cause>` de lire_github lue dans `<fichier>`
# (route et code HTTP tels que gh les écrit, `(HTTP 401)` d'un jeton expiré compris : décision A-51).
# Ancrée en début de ligne : lire_github l'écrit ainsi, et une sortie de hook relayée est préfixée `[git push …]`.
cause_lue() { grep -a '^GitHub illisible (' "$1" 2>/dev/null | tail -n 1 | tr -d '\r'; }
mettre_en_pause() { # <préfixe> <motif> [<fichier où lire la cause>]
  local cause=''
  [ -z "${3:-}" ] || cause=$(cause_lue "$3")
  echo "$1 $(date +%H:%M) $2${cause:+ ; cause : $cause}, reprise dans $PAUSE s"
  sleep "$PAUSE"
}

arret_outils() { echo "ARRÊT : $1 : jouer des scripts périmés est pire qu'attendre, le capitaine traite puis relance" >&2; exit 6; }

rafraichir_outils() {
  local essai
  for essai in 1 2 3; do
    git fetch -q origin develop 2>/dev/null && break
    [ "$essai" != 3 ] || arret_outils "git fetch origin develop impossible, ou origin/develop introuvable"
    sleep $((essai * 5))
  done
  git rev-parse --verify -q origin/develop >/dev/null || arret_outils "origin/develop introuvable"
  rm -rf "$COPIE.nouveau" && mkdir -p "$COPIE.nouveau" &&
    git archive origin/develop scripts/chaine 2>/dev/null | tar -x -C "$COPIE.nouveau" ||
    arret_outils "scripts/chaine absent d'origin/develop"
  [ -f "$COPIE.nouveau/scripts/chaine/boucle.sh" ] || arret_outils "scripts/chaine/boucle.sh absent d'origin/develop"
  # La grammaire des identifiants (skill `tickets`), que identifiant.mjs cherche dans ../docs/.
  # Son absence se lit dans git : le `tar` de macOS sort en 0 sur l'archive vide que rend alors `git archive`.
  { git cat-file -e origin/develop:scripts/docs/identifiants.mjs 2>/dev/null &&
    git archive origin/develop scripts/docs/identifiants.mjs 2>/dev/null | tar -x -C "$COPIE.nouveau" 2>/dev/null; } ||
    arret_outils "scripts/docs/identifiants.mjs absent d'origin/develop (skill tickets : /maj-skills:tickets poser)"
  rm -rf "$COPIE" && mv "$COPIE.nouveau" "$COPIE"
  outils="$COPIE/scripts/chaine"
  # `boucle.sh` lui-même a changé sur develop : on repart sur la nouvelle version, état gardé.
  if [ "$(git hash-object "$outils/boucle.sh")" != "$empreinte" ]; then
    echo "[boucle] boucle.sh a changé sur develop : relance sur la nouvelle version"
    rm -f "${sortie:-}"
    BOUCLE_SAUTEES="${sautees:- }" BOUCLE_ATTENTE="${attente_fusion:- }" exec bash "$outils/boucle.sh" "$@"
  fi
  SUJET="$outils/sujet.sh"
  [ -f "$SUJET" ] || SUJET="$outils/../../sujet/scripts/sujet.sh"
  . "$outils/github.sh"
}
sortie=
rafraichir_outils "$@"

# Éligibilité avant la CI (A-243, A-256), en régime 8 : le premier contrôle du verdict ne coûte qu'une lecture des
# commentaires, il se joue dès que la PR est dans la file, sans attendre sa CI. `eligibilite <n> <base> [memoire]` joue
# `passer.sh --eligibilite` (vers develop) ou `sujet.sh fusionner --eligibilite` (vers un sujet), seulement si la clé
# `relecture` est sur origin/<base> (lecture locale, comme renvoyer.sh), l'entrée sur /dev/null. Avec la mémoire (défaut),
# une fois par sommet : `ELIGIBLES`, une ligne « numéro sommet » par contrôle fait, comme `TENUS` ; le sommet lu par
# `pr_sommet`, illisible : aucun contrôle à ce tour, rien de noté. Chaque contrôle écrit `[#n] éligibilité avant la CI :
# sortie <k>` (et le motif sur 4). Sortie 4 : renvoi (refus.sh), noté, code 1 (la sous-PR rend son sujet). 0 et 7 : notées.
# 6, 64, 69 : dites, rien de noté, aucun renvoi. 5, 3, 11 et toute autre : rien de noté, rejouée au tour suivant.
ELIGIBLES="$COMMUN/boucle-eligibles"
eligibilite() {
  local n=$1 base=$2 memoire=${3:-1} sommet='' rc fin
  case $base in develop | sujet/*) ;; *) return 0 ;; esac
  cle_relecture_sur "origin/$base" || return 0
  if [ "$memoire" = 1 ]; then
    sommet=$(pr_sommet "$n") || return 0
    ! grep -qxF "$n $sommet" "$ELIGIBLES" 2>/dev/null || return 0
  fi
  if [[ "$base" == sujet/* ]]; then
    bash "$SUJET" fusionner --eligibilite "$n"
  else
    bash "$outils/passer.sh" --eligibilite "$n"
  fi >"$sortie" 2>&1 </dev/null && rc=0 || rc=$?
  fin=$({ grep . "$sortie" || true; } | tail -n 1 | tr -d '\r')
  fin=${fin#"[#$n] "}
  if [ "$rc" = 4 ]; then echo "[#$n] éligibilité avant la CI : sortie 4 : $fin"; else echo "[#$n] éligibilité avant la CI : sortie $rc"; fi
  case $rc in
    0 | 7) [ -z "$sommet" ] || echo "$n $sommet" >>"$ELIGIBLES" ;;
    4)
      bash "$outils/refus.sh" "$n" "$sortie" </dev/null
      [ -z "$sommet" ] || echo "$n $sommet" >>"$ELIGIBLES"
      return 1 ;;
    6 | 64 | 69) echo "[#$n] éligibilité avant la CI non jugée : $fin (aucun renvoi, rejouée au tour suivant)" ;;
  esac
  return 0
}

# CI figée (ticket 2 de defauts-capitaine-precontrole, décision A-2) : file.sh lit « CI figée : <contrôles> » (vers
# develop) ou « sujet/<nom> : CI figée : <contrôles> » (sous-PR) quand un contrôle exigé non conclu n'a pas été mis à
# jour depuis 60 minutes ou plus (`etat_ci` de github.sh). Cas vécu : un statut CircleCI resté « en attente » sur un
# workflow fini et vert ; la PR attendait sans fin, et rien ne le disait. `ci_figee <n>` le dit, une fois par sommet
# (`FIGEES`, une ligne « numéro sommet », comme `ELIGIBLES`) : une ligne `[#n] CI FIGÉE : …` et un commentaire marqué
# sur la PR, marqué `<!-- ci-figee-capitaine <sommet> -->`. La marque déjà sur la PR vaut la mémoire : une machine
# recyclée (mémoire perdue) ou un second capitaine ne reposent pas le commentaire. Ni passage, ni renvoi (aucun compte
# au plafond), ni relance de jobs : GitHub refuse la fusion tant qu'un statut exigé est en attente, et la relance se fait
# par la CI ou par un push de la session. Une sous-PR figée ne tient pas son sujet. Lecture illisible : rien de dit, rien
# de noté, au tour suivant.
FIGEES="$COMMUN/boucle-figees"
ci_figee() { # <n>
  local lu sommet noms minutes ligne marque commentaires
  lu=$(ci_figee_de "$1" 2>/dev/null) || return 0
  [ -n "$lu" ] || return 0
  IFS=$'\t' read -r sommet noms minutes <<<"$lu"
  ! grep -qxF "$1 $sommet" "$FIGEES" 2>/dev/null || return 0
  marque="<!-- ci-figee-capitaine $sommet -->"
  commentaires=$(lire_github "$DEPOT/issues/$1/comments?per_page=100" --paginate 2>/dev/null) || return 0
  if jq -es --arg m "$marque" 'any(.[][]; (.body // "") | contains($m))' <<<"$commentaires" >/dev/null 2>&1; then
    echo "$1 $sommet" >>"$FIGEES"
    return 0
  fi
  ligne="CI FIGÉE : $noms en attente depuis $minutes min sur le sommet ${sommet:0:7} : ni fusion ni renvoi ; relance : « Rerun workflow » dans la CI, ou un push de la session"
  echo "[#$1] $ligne"
  commenter "$1" "$marque"$'\n'"$ligne."$'\n\n'"Un contrôle exigé non conclu que rien n'a mis à jour depuis 60 minutes ou plus : le capitaine ne fusionne pas la PR tant qu'il n'est pas vert, et GitHub la refuse aussi. Ce commentaire n'est pas un renvoi : la PR reste dans la file.$PIED_DE_PAGE" &&
    echo "$1 $sommet" >>"$FIGEES"
}

# CI rouge sur le sommet d'une PR de la file : une relance des jobs rouges, puis renvoi.
# Tous les workflows du sommet comptent : « Secret Detection » vit dans « Security Scan », pas
# dans « CI » (cas vécu : quatre PR restées rouges, jamais relancées ni renvoyées).
# Régime 8 (A-243) : avant toute relance, l'éligibilité de la PR (`eligibilite`, sans mémoire, la clé `relecture` sur sa
# base) ; une sortie 4 la renvoie avec son motif, sans relance.
# Dans les deux régimes (A-271, point 3), une PR illisible avant la relance (GitHub en panne) n'est ni relancée ni
# renvoyée : une ligne au journal le dit, reprise au tour suivant.
traiter_rouges() {
  local n checks sommet runs id tentative relance pr
  bash "$outils/file.sh" --rouges | while IFS="$(printf '\t')" read -r n checks; do
    sommet=$(pr_sommet "$n") || continue
    runs=$(gh api "$DEPOT/actions/runs?head_sha=$sommet&per_page=50" \
      --jq '.workflow_runs[] | select(.conclusion == "failure") | "\(.id) \(.run_attempt)"' 2>/dev/null </dev/null) || continue
    [ -n "$runs" ] || continue # runs encore en cours, ou API muette : on reverra au prochain tour
    if pr=$(pr_json "$n" </dev/null); then
      eligibilite "$n" "$(jq -r '.base.ref // ""' <<<"$pr")" 0 </dev/null || continue
    else
      echo "[#$n] PR illisible avant la relance de ses jobs rouges (cause ci-dessus) : ni relance ni renvoi, reprise au tour suivant"
      continue
    fi
    relance=0
    while read -r id tentative; do
      if [ "${tentative:-1}" -lt 2 ]; then
        gh api -X POST "$DEPOT/actions/runs/$id/rerun-failed-jobs" >/dev/null 2>&1 && relance=1
      fi
    done <<<"$runs"
    if [ "$relance" = 1 ]; then
      echo "[#$n] RELANCE des jobs rouges ($checks)"
    elif jq -e '.head.ref | startswith("integration/")' <<<"$pr" >/dev/null 2>&1 && [ -f "$outils/integration.sh" ]; then
      # PR d'intégration (integration.sh) : jamais renvoyée au capitaine lui-même ; la fautive en sort, renvoyée à sa
      # session, et les autres retournent dans la file. Fautive indéterminée (sortie 8) : l'agent capitaine juge.
      bash "$outils/integration.sh" rouge "$n" </dev/null || echo "[#$n] intégration rouge : fautive à désigner (integration.sh sortir $n <pr> <motif>)"
    else
      bash "$outils/renvoyer.sh" "$n" "CI rouge sur le sommet de la PR, aussi à la relance : $checks"
    fi
  done
}

# La prochaine livraison vers develop de la file (la sortie de file.sh, lue en entrée) : la première ligne « prête… »
# qui ne vise pas un sujet, ni sautée ni mise de côté. Rien : aucune. file.sh range déjà `prio:haute`, puis le numéro.
prochaine_livraison() {
  awk -F '\t' -v s="$sautees$attente_fusion" '!t && $2 ~ /^prête/ && $2 !~ /sur sujet\// && index(s, " " $1 " ") == 0 { print $1; t = 1 }'
}

# develop dans chaque sujet ni livré (sa PR vers develop, passer.sh la tient à jour) ni actif
# (une sous-PR ouverte : la mise à jour la remettrait en conflit avec la nouvelle tête), en retard sur develop.
# Appelé seulement quand aucune livraison vers develop n'est prête, en dernier dans le tour. Chaque mise à jour rejoue
# le pre-push du projet (7 à 15 minutes sur un gros dépôt) : avant chaque sujet après le premier, la file est relue, et
# une livraison devenue prête pendant ce temps arrête le rafraîchissement (retour 1) ; la boucle la fait passer, puis
# reprend les sujets restants quand la file vers develop est de nouveau vide. Une livraison prête attend donc au plus
# UNE mise à jour de sujet, jamais toutes (cas vécu : une vingtaine de sujets rafraîchis en tête de chaque lancement de
# la boucle, plus de deux heures d'attente pour la livraison en tête de file). File illisible : retour 1 aussi, la
# boucle la relit et décide (PAUSE ou ARRÊT). Sujet à jour (retard 0) : aucune mise à jour, aucune lecture. Retour 0 :
# tous les sujets vus. Arrêt et échéance relus avant chaque sujet : passé l'échéance, plus aucune mise à jour.
rafraichir_sujets() {
  local nom retard sous verdict rc sujets liste prete un=''
  sujets=$(bash "$SUJET" etat 2>/dev/null </dev/null | tail -n +2)
  while IFS="$(printf '\t')" read -r nom _ retard sous _ verdict; do
    [ -n "$nom" ] || continue
    case "$verdict" in livré*) continue ;; esac
    [ "$sous" = "—" ] || continue
    [ "$retard" != 0 ] || continue
    verifier_arret
    verifier_echeance
    if [ -n "$un" ]; then
      liste=$(bash "$outils/file.sh" 2>/dev/null </dev/null) || {
        echo "[sujets] file illisible : sujets restants repris quand la file vers develop sera vide"
        git switch -q --detach origin/develop 2>/dev/null || true
        return 1
      }
      prete=$(prochaine_livraison <<<"$liste")
      if [ -n "$prete" ]; then
        echo "[sujets] #$prete prête vers develop : elle passe avant les sujets restants, repris quand la file vers develop sera vide"
        git switch -q --detach origin/develop 2>/dev/null || true
        return 1
      fi
    fi
    un=1
    bash "$SUJET" rafraichir "$nom" --abandon-si-conflit </dev/null 2>&1 | sed "s#^#[sujet/$nom] #"
    rc=${PIPESTATUS[0]}
    case "$rc" in
      0) ;;
      2) echo "[sujet/$nom] SUJET EN CONFLIT avec develop : à résoudre par une session, PR de mise à jour vers sujet/$nom (skill sujet, « Recevoir develop dans un sujet »)" ;;
      5) echo "[sujet/$nom] sujet bougé pendant la mise à jour : repris au tour suivant" ;;
      6) echo "[sujet/$nom] PAS PROPRE : worktree du capitaine à nettoyer, sujet laissé tel quel (aucun conflit)" ;;
      # Aucun conflit : la fusion de develop est refusée par un contrôle (hook, dépendances, gate des index).
      3) echo "[sujet/$nom] SUJET NON MIS À JOUR (sortie 3, aucun conflit) : cause ci-dessus ; un hook rouge sur ce que develop apporte (pre-push, formateur monté) se corrige par une PR de mise à jour avec retouches vers sujet/$nom (skill sujet, « Recevoir develop dans un sujet »)" ;;
      # Rien qu'une session puisse corriger : un outil du capitaine, ou sujet.sh lui-même (69 : jq absent ; 1 : erreur).
      11) echo "[sujet/$nom] SUJET NON MIS À JOUR (sortie 11, aucun conflit) : outil du capitaine en échec, cause ci-dessus : à corriger chez le capitaine, rien à faire par une session" ;;
      *) echo "[sujet/$nom] SUJET NON MIS À JOUR (sortie $rc, aucun conflit) : erreur de sujet.sh (69 : jq absent du poste ; 1 : erreur inattendue), cause ci-dessus : à corriger chez le capitaine, rien à faire par une session" ;;
    esac
  done <<<"$sujets"
  git switch -q --detach origin/develop 2>/dev/null || true
}

# Sous-PR et reciblages : rapides, faits avant chaque passage vers develop.
# Une sous-PR à la fois par sujet (décisions A-104 et A-142). Une sous-PR est « en route » quand file.sh la lit
# « prête », « prête (sans CI) », « prête (en conflit) » ou « CI en cours ». À chaque tour, une seule tient son sujet ;
# les autres sous-PR en route du même sujet attendent leur tour, sans mise à jour, ni CI, ni renvoi, et gardent leur
# étiquette (`[#n] attend son tour : #m passe d'abord dans sujet/<nom>`, que la veille lit).
# Qui tient le sujet le garde, avant tout ordre de numéro. Au début du tour, pour un sujet qui a plusieurs sous-PR en
# route, dans cet ordre : (1) une sous-PR qui porte la marque de passage vivante d'un autre capitaine
# (`verrou_d_un_autre`, lue sur chacune, la plus ancienne d'abord) : ce capitaine-ci ne prend alors aucune autre sous-PR
# du sujet à ce tour ; (2) sinon celle que cette boucle tenait à la fin du tour précédent, si elle est encore en route
# (`TENUS`, gardé d'un tour et d'une boucle à l'autre) ; (3) sinon une sous-PR « CI en cours », la plus ancienne ;
# (4) sinon personne : la plus ancienne en route (le plus petit numéro) prend le sujet. Celle qui tient déjà son sujet
# passe la première ; les autres lignes suivent dans l'ordre de file.sh.
# Le sujet est rendu dans le tour quand celle qui le tient n'est plus en route vers l'entrée (fusionnée, renvoyée, ou
# refusée par une sortie non classée) : la plus ancienne qui attend le prend aussitôt. Il reste tenu sur une sortie qui
# la laisse en route : 5, 6, 8, 11, `relancer` réussi, 7 (le verrou d'un autre capitaine) et toute sortie par signal
# (129 et plus : l'état du passage interrompu est inconnu, son verrou peut rester ; 128 est une erreur fatale de git,
# pas un signal : elle suit la table d'une erreur, A-161). Une sous-PR de fourche n'est jamais en route, quelle que soit
# sa CI : file.sh la dit « sujet/<nom> : fourche », la boucle la saute sans renvoi et sa ligne la nomme ; une fourche que
# seule la garde de `sujet.sh` verrait (sa sortie 7, lue par `fourche_sautee`) rend de même le sujet dans le tour, dans
# les deux régimes (A-201). Un sujet encore tenu après le
# passage de celle qui le tient est dit à chaque tour : `[sujet/<nom>] tenu par #n (<raison>)`, écrit par la boucle une
# fois la sortie de `sujet.sh` classée (son code, et sa dernière ligne dans `$sortie`), jamais dans `$sortie` : la ligne
# ne suit pas celle du `sortir`, et `refus.sh` ne la prend pas pour un motif. Sur une sortie 7, la raison porte la date
# du verrou de l'autre capitaine (`, verrou du <date>`), que la veille lit pour relancer la boucle à son expiration.
# `tenus` : « sujet/<nom>:<numéro> », entre espaces (un nom de branche ne contient ni espace ni deux-points) ; jamais
# un tableau associatif, dont l'indice, un nom de branche, serait évalué. `TENUS` : les mêmes, un par ligne.
TENUS="$COMMUN/boucle-tenus"
# Marque de passage vivante d'un autre capitaine sur la sous-PR `<n>`, lue sans rien écrire (`verrous_de` de
# github.sh). Écrit « <capitaine> <date
# du verrou> » ; rien : personne, ou une marque expirée (90 minutes) ; « illisible » : commentaires ou dates
# illisibles, et dans le doute elle tient. Son passage, lui, pose sa marque et tranche (`prendre_passage`). « panne » :
# la lecture GitHub elle-même a échoué ; elle ne donne jamais le sujet (A-161) : à ce tour, aucune sous-PR du sujet.
# La veille ne suit pas un sujet suspendu : il est repris au prochain changement de la file, ou à la veille suivante
# (au pire à la fin de la veille en cours, 75 minutes par défaut ; A-165).
verrou_d_un_autre() {
  local lus rc
  lus=$(verrous_de "$1") && rc=0 || rc=$?
  case $rc in
    0) jq -r '.tenu // ""' <<<"$lus" ;;
    5) echo panne ;;
    *) echo illisible ;;
  esac
}
# Date du verrou d'un autre capitaine, lue sur la DERNIÈRE ligne d'une sortie 7 de `sujet.sh` (son `sortir` :
# « #<n> en passage chez le capitaine <id> depuis <date> : … », `PASSAGE_MOTIF` de github.sh), jamais sur un motif cherché
# dans toute la sortie. Écrit « , verrou du <date> » ; rien quand la sortie 7 a une autre cause (fermée, en brouillon,
# sujet gelé, plus éligible une fois le verrou pris).
date_du_verrou() { # <n> <fichier de la sortie>
  local fin
  fin=$({ grep . "$2" || true; } | tail -n 1 | tr -d '\r')
  [[ "$fin" =~ ^"#$1 en passage chez le capitaine "[A-Za-z0-9_-]+" depuis "([0-9TZ:-]+)" : " ]] || return 0
  printf ', verrou du %s' "${BASH_REMATCH[1]}"
}
# Une sous-PR de fourche, lue sur la DERNIÈRE ligne d'une sortie 7 de `sujet.sh` (le `sortir` de sa garde de fourche :
# « #<n> : PR de fourche (<dépôt>) : sa tête vit hors du dépôt, le capitaine ne la lit pas ; sautée sans renvoi »), jamais
# sur un motif cherché dans toute la sortie. Sa cause ne passe pas d'elle-même, et n'importe qui ouvre une telle PR : elle
# ne tient pas son sujet (A-201), l'autre sous-PR en route le prend au même tour.
fourche_sautee() { # <n> <fichier de la sortie>
  local fin
  fin=$({ grep . "$2" || true; } | tail -n 1 | tr -d '\r')
  [[ "$fin" == "#$1 : PR de fourche ("*") : sa tête vit hors du dépôt, le capitaine ne la lit pas ; sautée sans renvoi" ]]
}
# Brouillons validés (décision du produit du 2026-12-08, P-79) : une PR reste en brouillon jusqu'à sa validation, que
# la CI ne vérifie pas (chaque job s'y arrête vert sans rien vérifier). file.sh la lit « brouillon validé » (vers
# develop) ou « sujet/<nom> : brouillon validé » (sous-PR). La boucle ne fait pas le geste : GitHub ne sort une PR du
# brouillon que par GraphQL, et l'agent capitaine le fait par l'outil MCP `update_pull_request` (skill fusionner, « Les
# brouillons validés »). Elle écrit la ligne `[#n] À SORTIR DU BROUILLON (<base>, validée le <date>) : …`, que le
# `Monitor` du capitaine suit. Une PR vers develop : chacune, sans limite. Une sous-PR : une par sujet à la fois. Aucune
# tant que le sujet a une sous-PR en route (hors brouillon) ; sinon la première validée (`date_de_validation`, la
# dernière pose de `à-fusionner`, puis le plus petit numéro), et les autres attendent leur tour
# (`[#n] brouillon validé, attend son tour : …`). Dates illisibles (GitHub en panne) : aucun brouillon du sujet à ce
# tour. `brouillons` : « sujet/<nom>:<numéro> », entre espaces, comme `tenus` ; « panne » à la place du numéro.
# La mise à jour d'abord (spec strategie-de-ci, règles 2 et 3) : la sortie du brouillon lance la CI complète, qui doit
# vérifier le code qui sera fusionné. `brouillon_a_jour` précède donc la ligne À SORTIR DU BROUILLON.
# `brouillon_a_jour <n> <base>` : sortie 0, le brouillon peut sortir (à jour, mis à jour à l'instant, ou base qui n'exige
# pas une branche à jour) ; 1, il ne sort pas à ce tour. La base décide par `exige_branche_a_jour` (github.sh) ; règle
# illisible : mise à jour. Le geste est `sujet.sh relancer --brouillon` : index régénérés, push en avance rapide. Un
# conflit hors index (2) ou un refus que l'auteur corrige (4, `refus.sh`) renvoie la PR, qui reste en brouillon ; tout autre échec la laisse en brouillon et dans la file,
# dit sur une ligne BROUILLON NON MIS À JOUR, repris au tour suivant, sans renvoi. L'échéance se relit avant la mise à
# jour, qui rejoue le pre-push. `exige_lue` (traiter_sujets) garde la réponse pour develop, lue une fois par tour.
brouillon_a_jour() {
  local n=$1 base=$2 exige rc fin fichiers
  if [[ "$base" == sujet/* ]]; then exige=$(exige_branche_a_jour "$base")
  else
    if [ -z "$exige_lue" ]; then
      exige_lue=$(exige_branche_a_jour "$base")
      [ "$exige_lue" != illisible ] || echo "[$base] règle de protection illisible (cause ci-dessus) : les brouillons validés sont mis à jour avant leur sortie"
    fi
    exige=$exige_lue
  fi
  [ "$exige" != non ] || return 0
  ! echeance_passee || exit "$ECHEANCE_TUBE"
  bash "$SUJET" relancer --brouillon "$n" 2>&1 | tee "$sortie" | sed "s#^#[\#$n] #"
  rc=${PIPESTATUS[0]}
  case "$rc" in
    0) return 0 ;;
    2)
      fichiers=$(fichiers_en_conflit "$base" "$sortie")
      bash "$outils/renvoyer.sh" "$n" "conflit avec $base hors index générés : ${fichiers:-voir la sortie de sujet.sh relancer}. Fusionner $base dans la branche et le résoudre ; la PR reste en brouillon" ;;
    4) bash "$outils/refus.sh" "$n" "$sortie" ;; # que l'auteur corrige (base commune, tête gardée) : renvoyée avec le motif
    *)
      fin=$({ grep . "$sortie" || true; } | tail -n 1 | tr -d '\r')
      echo "[#$n] BROUILLON NON MIS À JOUR (sortie $rc) : ${fin:-aucun motif écrit} ; laissée en brouillon et dans la file, reprise au tour suivant (aucun renvoi)" ;;
  esac
  return 1
}
# Les fichiers d'une sortie 2 de `sujet.sh relancer` : la ligne `conflit avec <base> hors index générés :`, puis les
# fichiers indentés de deux espaces ; la liste s'arrête à la première autre ligne (fin de ligne CRLF tolérée).
fichiers_en_conflit() { # <base> <fichier de la sortie>
  awk -v d="conflit avec $1 hors index générés :" '{ sub(/\r$/, "") } index($0, d) == 1 { f = 1; next } f && /^  [^ ]/ { sub(/^  /, ""); printf "%s`%s`", (k++ ? ", " : ""), $0; next } { f = 0 }' "$2"
}
choisir_brouillons() { # <file lue> <sous-PR en route>
  local sujet n d choix lignes
  while IFS= read -r sujet; do
    case "$2" in *"$sujet"$'\t'*) continue ;; esac
    lignes=''
    for n in $(awk -F '\t' -v e="$sujet : brouillon validé" '$2 == e { print $1 }' <<<"$1"); do
      d=$(date_de_validation "$n" </dev/null) || { lignes=panne; break; }
      lignes="$lignes${d:-9999}"$'\t'"$n"$'\n'
    done
    if [ "$lignes" = panne ]; then choix=panne
    else choix=$(printf '%s' "$lignes" | sort -t "$(printf '\t')" -k1,1 -k2,2n | head -n 1 | cut -f2); fi
    [ -z "$choix" ] || printf ' %s:%s' "$sujet" "$choix"
  done < <(awk -F '\t' 'match($2, /^sujet\/[^ ]+ : brouillon validé$/) { s = substr($2, 1, RLENGTH - length(" : brouillon validé")); if (!(s in v)) { v[s]; print s } }' <<<"$1")
  printf ' '
}
traiter_sujets() {
  local n etat sujet rc tient par liste lue enroute verrou geste tenus=' ' suspendus=' ' brouillons exige_lue=''
  verifier_arret
  # Séries par spec et piles : regroupées d'office (hors prio:haute et hors-sujet).
  bash "$SUJET" regrouper-series 2>&1 | sed 's#^série #[sujets] REGROUPÉE série #; s#^#  #'
  # La file, lue une fois. Illisible (file.sh en 5, rien sur sa sortie) : aucun geste, et `TENUS` reste tel quel.
  liste=$(bash "$outils/file.sh") && lue=1 || lue=''
  # La mémoire de l'éligibilité ne garde que les PR encore « CI en cours » de la file (file illisible : gardée telle quelle).
  if [ -n "$lue" ] && [ -f "$ELIGIBLES" ]; then
    awk -F '\t' 'NR == FNR { if ($2 == "CI en cours" || $2 ~ /^sujet\/[^ ]+ : CI en cours$/) k[$1]; next } { split($0, c, " ") } c[1] in k' \
      <(printf '%s\n' "$liste") "$ELIGIBLES" >"$ELIGIBLES.nouveau" && mv "$ELIGIBLES.nouveau" "$ELIGIBLES"
  fi
  # La mémoire de la CI figée ne garde que les PR encore dans la file.
  if [ -n "$lue" ] && [ -f "$FIGEES" ]; then
    awk -F '\t' 'NR == FNR { k[$1]; next } { split($0, c, " ") } c[1] in k' \
      <(printf '%s\n' "$liste") "$FIGEES" >"$FIGEES.nouveau" && mv "$FIGEES.nouveau" "$FIGEES"
  fi
  # Sous-PR en route, « sujet<TAB>numéro<TAB>état », dans l'ordre de file.sh (numéro croissant).
  enroute=$(awk -F '\t' -v s="$sautees" 'index(s, " " $1 " ") == 0 && match($2, /^sujet\/[^ ]+ : /) {
      e = substr($2, RLENGTH + 1)
      if (e == "prête" || e == "prête (sans CI)" || e == "prête (en conflit)" || e == "CI en cours") print substr($2, 1, RLENGTH - 3) "\t" $1 "\t" e
    }' <<<"$liste")
  # Le brouillon validé à sortir dans chaque sujet sans sous-PR en route (P-79).
  brouillons=$(choisir_brouillons "$liste" "$enroute")
  # Qui tient déjà chaque sujet qui a plusieurs sous-PR en route, au début du tour (en-tête : marque d'un autre
  # capitaine, mémoire, « CI en cours »).
  while IFS= read -r sujet; do
    par=''
    for n in $(awk -F '\t' -v s="$sujet" '$1 == s { print $2 }' <<<"$enroute"); do
      verrou=$(verrou_d_un_autre "$n" </dev/null)
      [ -n "$verrou" ] || continue
      if [ "$verrou" = panne ]; then
        echo "[#$n] REPRISE à la veille suivante : commentaires de #$n illisibles (GitHub), aucune sous-PR de $sujet n'est prise à ce tour"
        suspendus="$suspendus$sujet "
        break
      fi
      echo "[#$n] marque de passage d'un autre capitaine ($verrou) : elle tient $sujet"
      par=$n
      break
    done
    case "$suspendus" in
      # Suspendu : la mémoire est gardée (celle que la boucle tenait, encore en route), personne n'est pris.
      *" $sujet "*)
        par=$(awk -F ':' -v s="$sujet" '$1 == s { print $2; exit }' "$TENUS" 2>/dev/null)
        par=$(awk -F '\t' -v s="$sujet" -v m="$par" '$1 == s && $2 == m { print $2 }' <<<"$enroute") ;;
    esac
    if [ -z "$par" ] && [[ "$suspendus" != *" $sujet "* ]]; then
      par=$(awk -F ':' -v s="$sujet" '$1 == s { print $2; exit }' "$TENUS" 2>/dev/null)
      par=$(awk -F '\t' -v s="$sujet" -v m="$par" '$1 != s { next } $2 == m { g = $2 } $3 == "CI en cours" && !c { c = $2 } END { print (g ? g : c) }' <<<"$enroute")
    fi
    [ -z "$par" ] || tenus="$tenus$sujet:$par "
  done < <(awk -F '\t' '$1 != "" && ++k[$1] == 2 { print $1 }' <<<"$enroute")
  # Le corps lit /dev/null, jamais l'entrée de la boucle : un outil lancé qui lit son entrée (pnpm, un hook, `cat`)
  # mangeait les lignes suivantes de file.sh, et les sous-PR suivantes n'étaient pas traitées dans le tour.
  # Celles qui tiennent déjà leur sujet d'abord, puis les autres lignes dans l'ordre de file.sh. La file lue jusqu'au
  # bout, `tenus` est gardé dans `TENUS` pour le tour suivant (dans le sous-shell du tube, où il vit).
  awk -F '\t' -v t="$tenus" '$1 == "" { next } { s = $2; sub(/ : .*/, "", s) }
    index(t, " " s ":" $1 " ") { print; next } { reste = reste $0 "\n" } END { printf "%s", reste }' <<<"$liste" |
  while IFS="$(printf '\t')" read -r n etat _ livre || { [ -z "$lue" ] || tr ' ' '\n' <<<"$tenus" >"$TENUS"; false; }; do
    case " $sautees " in *" $n "*) continue ;; esac
    # Ticket d'un sujet déjà livré : PR directe vers develop, `hors-sujet` posé.
    if [ -n "$livre" ]; then
      poser_label "$n" hors-sujet &&
        commenter "$n" "$(printf 'Le sujet de ce ticket est déjà livré dans develop : PR laissée vers \`develop\` (label \`hors-sujet\`), jamais reciblée sur la branche de sujet.\n\n---\n_Generated by [Claude Code](https://claude.ai/code)_')" &&
        echo "[#$n] hors-sujet posé ($livre)"
    fi </dev/null
    tient='' geste=''
    case "$etat" in
      sujet/*' : prête' | sujet/*' : prête (sans CI)' | sujet/*' : prête (en conflit)' | sujet/*' : CI en cours')
        tient=${etat%% : *}
        case "$suspendus" in *" $tient "*) echo "[#$n] sautée à ce tour : $tient suspendu (lecture GitHub en panne)"; continue ;; esac
        case "$tenus" in
          *" $tient:$n "*) ;;
          *" $tient:"*)
            par=${tenus#*" $tient:"}
            echo "[#$n] attend son tour : #${par%% *} passe d'abord dans $tient"
            continue ;;
          *) tenus="$tenus$tient:$n " ;;
        esac ;;
    esac
    case "$etat" in
      # P-79 : la PR validée est mise à jour avec sa base (`brouillon_a_jour`), puis l'agent capitaine la sort du
      # brouillon, ce qui lance sa CI ; la boucle la reprend au tour suivant.
      'brouillon validé')
        ! brouillon_a_jour "$n" develop ||
          echo "[#$n] À SORTIR DU BROUILLON (develop, validée le $(date_de_validation "$n" || echo '?')) : l'agent capitaine la sort du brouillon (update_pull_request, draft: false)" ;;
      sujet/*' : brouillon validé')
        sujet=${etat%% : *}
        case "$brouillons" in
          *" $sujet:$n "*)
            ! brouillon_a_jour "$n" "$sujet" ||
              echo "[#$n] À SORTIR DU BROUILLON ($sujet, validée le $(date_de_validation "$n" || echo '?')) : l'agent capitaine la sort du brouillon (update_pull_request, draft: false)" ;;
          *" $sujet:panne "*) echo "[#$n] REPRISE à la veille suivante : événements illisibles (GitHub), aucun brouillon de $sujet n'est sorti à ce tour" ;;
          *" $sujet:"*)
            par=${brouillons#*" $sujet:"}
            echo "[#$n] brouillon validé, attend son tour : #${par%% *} sort d'abord du brouillon dans $sujet" ;;
          *)
            par=$(awk -F '\t' -v s="$sujet" '$1 == s { print $2; exit }' <<<"$enroute")
            echo "[#$n] brouillon validé, attend son tour : #${par:-?} passe d'abord dans $sujet" ;;
        esac ;;
      # Régime 8 (A-243) : une PR « CI en cours » vers develop, ou la sous-PR « CI en cours » qui tient ou prend son sujet
      # (les autres attendent leur tour, plus haut, sans lecture), voit son verdict contrôlé avant sa CI, une fois par
      # sommet ; renvoyée (sortie 4), elle rend son sujet.
      'CI en cours') eligibilite "$n" develop ;;
      'CI figée : '* | sujet/*' : CI figée : '*) ci_figee "$n" ;;
      sujet/*' : CI en cours')
        if ! eligibilite "$n" "$tient"; then
          geste='renvoyée'
          tenus=${tenus/" $tient:$n "/ }
        fi ;;
      'vers sujet/'*)
        sujet=${etat#vers sujet/}
        bash "$SUJET" regrouper "$sujet" "$n" 2>&1 | sed "s#^#[\#$n] #"
        rc=${PIPESTATUS[0]}
        case "$rc" in
          0) echo "[#$n] REGROUPÉE dans sujet/$sujet (son ticket le déclare)" ;;
          6) echo "[#$n] PAS PROPRE : worktree du capitaine à nettoyer, regroupement repris au tour suivant (aucun renvoi)" ;;
          5) echo "[#$n] GitHub illisible : regroupement dans sujet/$sujet repris au tour suivant (aucun renvoi)" ;;
          7) echo "[#$n] PR de fourche : jamais reciblée sur sujet/$sujet (aucun renvoi)" ;;
          *) echo "[#$n] regroupement dans sujet/$sujet impossible (SUJET EN CONFLIT ?)" ;;
        esac ;;
      # Une sous-PR de fourche (file.sh) : jamais prise, elle ne tient pas son sujet (A-201).
      sujet/*' : fourche') echo "[#$n] sous-PR de fourche, sautée (aucun renvoi) : elle ne tient pas ${etat%% :*}" ;;
      'prête (à recibler sur sujet/'*)
        sujet=${etat#prête (à recibler sur }
        sujet=${sujet%)}
        gh api -X PATCH "$DEPOT/pulls/$n" -f base="$sujet" >/dev/null && echo "[#$n] RECIBLÉE sur $sujet (parente fusionnée dedans)" ;;
      sujet/*': prête (sans CI)' | sujet/*': prête (en conflit)')
        bash "$SUJET" relancer "$n" 2>&1 | tee "$sortie" | sed "s#^#[\#$n] #"
        rc=${PIPESTATUS[0]}
        # Une sous-PR de fourche : classée à part, elle rend son sujet (`fourche_sautee`, A-201).
        [ "$rc" != 7 ] || ! fourche_sautee "$n" "$sortie" || rc=fourche
        geste="sortie $rc de relancer"
        [ "$rc" != 7 ] || geste="$geste$(date_du_verrou "$n" "$sortie")"
        case "$rc" in
          2)
            fichiers=$(fichiers_en_conflit "${etat%% :*}" "$sortie")
            bash "$outils/renvoyer.sh" "$n" "conflit avec ${etat%% :*} hors index générés : ${fichiers:-voir la sortie de sujet.sh relancer}. Fusionner ${etat%% :*} dans la branche et le résoudre" ;;
          # Classée sur la DERNIÈRE ligne de relancer (son `sortir`), jamais sur un motif cherché dans toute la sortie :
          # celle d'un hook relayée peut porter ces mots. Trace de husky (A-22) : le pre-push refuse la mise à jour,
          # la sous-PR est renvoyée avec la sortie du hook. Toute autre sortie 3 (rien à pousser, conflit apparu
          # entre le contrôle et la fusion, hook de commit) reste silencieuse : le tour suivant la rejuge.
          3)
            fin=$({ grep . "$sortie" || true; } | tail -n 1 | tr -d '\r')
            if [[ "$fin" == "mise à jour de #$n refusée par le hook pre-push"* ]]; then
              bash "$outils/renvoyer.sh" "$n" "le pre-push refuse le push de la mise à jour avec ${etat%% :*}. Sortie du hook : $(extrait_hook "$sortie")"
            fi ;;
          4) bash "$outils/refus.sh" "$n" "$sortie" ;; # tête gardée, base commune avec le sujet : renvoyée avec le motif
          6) echo "[#$n] PAS PROPRE : worktree du capitaine à nettoyer, sous-PR laissée dans la file (aucun renvoi)" ;;
          5) echo "[#$n] REPRISE au tour suivant (sous-PR bougée ou GitHub illisible), aucun renvoi" ;;
          fourche) echo "[#$n] sous-PR de fourche, sautée (aucun renvoi) : elle ne tient pas ${etat%% :*}" ;;
          7) echo "[#$n] en passage chez un autre capitaine : sautée (aucun renvoi)" ;;
          # Push refusé par le distant, sans trace du hook : côté capitaine ou du distant, jamais un renvoi.
          11) echo "[#$n] ÉCHEC DU CAPITAINE : sous-PR laissée dans la file (aucun renvoi), cause ci-dessus" ;;
          # Passage interrompu par un signal (129 et plus ; 128 est une erreur fatale de git, A-161) : état inconnu.
          129 | 1[3-9][0-9] | 2[0-9][0-9]) echo "[#$n] ÉCHEC DU CAPITAINE : passage interrompu par un signal (sortie $rc), état de la sous-PR inconnu : laissée dans la file (aucun renvoi)" ;;
        esac
        # Mise à jour poussée (0), reprise (5, 6, 11), verrou d'un autre capitaine (7) ou passage interrompu par un
        # signal (129 et plus) : le sujet reste tenu. Renvoyée (2, 4, 3 du pre-push), ou sortie 3 muette (rien de
        # poussé, et rien ne dit qu'elle passera un jour) : rendu.
        case "$rc" in 0 | 5 | 6 | 7 | 11 | 129 | 1[3-9][0-9] | 2[0-9][0-9]) ;; *) tenus=${tenus/" $tient:$n "/ } ;; esac ;;
      sujet/*': prête')
        # Passé l'échéance, aucun `sujet.sh fusionner` (il peut attendre une CI) : le code remonte du sous-shell.
        ! echeance_passee || exit "$ECHEANCE_TUBE"
        bash "$SUJET" fusionner "$n" 2>&1 | tee "$sortie" | sed "s#^#[\#$n] #"
        rc=${PIPESTATUS[0]}
        [ "$rc" != 7 ] || ! fourche_sautee "$n" "$sortie" || rc=fourche
        geste="sortie $rc de fusionner"
        [ "$rc" != 7 ] || geste="$geste$(date_du_verrou "$n" "$sortie")"
        case "$rc" in
          # Ascendance documentaire (skill fusionner) : la ligne dit ce qui a été sauté.
          0) if grep -q '^#[0-9]* fusionnée dans .* (ASCENDANCE DOCUMENTAIRE : ' "$sortie"; then
               echo "[#$n] FUSIONNÉE dans ${etat%% :*} (ASCENDANCE DOCUMENTAIRE : sans mise à jour ni nouvelle CI, le sujet n'apportait que de la documentation)"
             else echo "[#$n] FUSIONNÉE dans ${etat%%:*}"; fi ;;
          # Checks rouges, conflit avec le sujet, hook : le motif est celui de sujet.sh, jamais un conflit supposé.
          3) bash "$outils/refus.sh" "$n" "$sortie" 3 ;;
          4) bash "$outils/refus.sh" "$n" "$sortie" ;; # corrigeable (titre, revue, base) : renvoyée
          5) echo "[#$n] REPRISE au tour suivant (sous-PR ou sujet bougé, checks en cours, GitHub illisible), aucun renvoi" ;;
          # Worktree du capitaine sale : rien que l'auteur puisse corriger, jamais un renvoi.
          6) echo "[#$n] PAS PROPRE : worktree du capitaine à nettoyer, sous-PR laissée dans la file (aucun renvoi)" ;;
          fourche) echo "[#$n] sous-PR de fourche, sautée (aucun renvoi) : elle ne tient pas ${etat%% :*}" ;;
          7) echo "[#$n] sous-PR non éligible (fermée, en brouillon, ou en passage chez un autre capitaine)" ;;
          8) echo "[#$n] MISE À JOUR avec ${etat%% :*} poussée, CI pas finie : repasse au tour suivant" ;;
          # Arbre du squash ≠ arbre testé : arrêt. Le `while` tourne dans le sous-shell du tube : le code remonte
          # après lui (PIPESTATUS), et la boucle sort en 12.
          12) echo "ARRÊT sur #$n (sortie 12) : arbre du squash ≠ arbre testé"; exit 12 ;;
          # Outil du capitaine en échec, ou push refusé par le distant : rien que la session puisse corriger.
          11) echo "[#$n] ÉCHEC DU CAPITAINE : sous-PR laissée dans la file (aucun renvoi), cause ci-dessus" ;;
          # Passage interrompu par un signal (129 et plus ; 128 est une erreur fatale de git, A-161) : état inconnu.
          129 | 1[3-9][0-9] | 2[0-9][0-9]) echo "[#$n] ÉCHEC DU CAPITAINE : passage interrompu par un signal (sortie $rc), état de la sous-PR inconnu : laissée dans la file (aucun renvoi)" ;;
          *) echo "[#$n] sous-PR non éligible (sortie $rc)" ;;
        esac
        # Reprise (5, 6, 11), verrou d'un autre capitaine (7), CI de la mise à jour en cours (8) ou passage interrompu
        # par un signal (129 et plus) : le sujet reste tenu. Fusionnée (0), renvoyée (3, 4) ou sortie non classée (2,
        # le sujet en conflit avec develop : la PR de mise à jour qui le résout est plus loin dans la file) : rendu.
        case "$rc" in 5 | 6 | 7 | 8 | 11 | 129 | 1[3-9][0-9] | 2[0-9][0-9]) ;; *) tenus=${tenus/" $tient:$n "/ } ;; esac ;;
    esac </dev/null
    # Le sujet reste tenu après le passage de celle qui le tient : dit à chaque tour, avec la raison.
    case "$tenus" in *" ${tient:-?}:$n "*) echo "[$tient] tenu par #$n (${geste:-CI en cours})" ;; esac
  done
  rc=${PIPESTATUS[1]}
  [ "$rc" != 12 ] || exit 12
  [ "$rc" != "$ECHEANCE_TUBE" ] || finir_echeance
  # Sujets finis : PR finale ouverte, elle entre dans la file au tour suivant.
  verifier_arret
  bash "$SUJET" livrer-prets 2>&1 | sed 's#^#[sujets] #; s#PR \(\#[0-9]*\) ouverte#LIVRÉ : PR \1 ouverte#'
  git switch -q --detach origin/develop 2>/dev/null || true
}

# Extrait de la sortie du hook pre-push, pour le renvoi : les huit dernières lignes préfixées `[git push …]`
# (pousser, github.sh) avant « push refusé par le hook pre-push », préfixe et accents graves retirés, jointes par
# « ; », coupées à 1 500 caractères, repassées par masquer_url : le commentaire est public.
extrait_hook() {
  local extrait
  extrait=$(awk '/^push refusé par le hook pre-push/ { exit } /^\[git push [^]]*\] / { sub(/^\[git push [^]]*\] /, ""); l[++n] = $0 }
    END { for (i = (n > 8 ? n - 7 : 1); i <= n; i++) printf "%s%s", (i > (n > 8 ? n - 7 : 1) ? " ; " : ""), l[i] }' "$1" | tr -d '`\r')
  node -e 'process.stdout.write([...process.argv[1]].slice(0, 1500).join(""))' "$extrait" | masquer_url
}

# Sortie de passer.sh gardée pour lire la cause (fichiers en conflit, checks rouges).
sortie=$(mktemp)
erreurs_file=$(mktemp)
trap 'rm -f "$sortie" "$erreurs_file"' EXIT
passer() {
  verifier_arret
  verifier_echeance
  bash "$outils/passer.sh" "$1" 2>&1 | tee "$sortie"
  return "${PIPESTATUS[0]}"
}

sautees=${BOUCLE_SAUTEES:- }
# Sans CI déclenchée : mises de côté jusqu'à la prochaine fusion (develop aura bougé).
attente_fusion=${BOUCLE_ATTENTE:- }
# Lots suspendus par un lot impossible à juger (lot.sh, sortie 3) : les PR passent seules jusqu'à la fin de la boucle.
lots_suspendus=''
# Les passages interrompus (A-245) : au démarrage, verrou `flock` pris, un témoin de `<git-common-dir>/capitaine-passages`
# est celui d'un passage mort (github.sh, `prendre_passage`). La PR est relue sur GitHub et ce que le passage a fait se
# dit au journal. Du même `CAPITAINE_ID`, le commentaire est terminé (`finir_passage` retire le témoin si le PATCH
# réussit) ; d'un autre, la ligne seule, le commentaire expire comme avant, le témoin est retiré. PR illisible : le
# témoin reste, relue au prochain démarrage. PR prise dans un lot ouvert : son verrou reste vivant, la reprise du lot
# (`lot.sh --reprendre`) le relaie ; lots illisibles : aucun témoin n'est touché.
relire_passages_interrompus() {
  local dossier t n id capitaine reste pr base sha lots lot
  dossier="$COMMUN/capitaine-passages"
  [ -d "$dossier" ] || return 0
  ls "$dossier" 2>/dev/null | grep -qE '^[0-9]+$' || return 0
  lots=$(lots_ouverts) || { echo "[boucle] lots ouverts illisibles (cause ci-dessus) : passages interrompus relus au prochain démarrage"; return 0; }
  while read -r n; do
    t="$dossier/$n"
    [ -f "$t" ] || continue
    read -r id capitaine reste < "$t" || :
    [[ "$n" =~ ^[0-9]+$ && "$id" =~ ^[0-9]+$ ]] || { rm -f "$t"; continue; }
    lot=$(jq -r --argjson n "$n" 'first(.[] | select(.citees | index($n)) | .n) // ""' <<<"$lots")
    if [ -n "$lot" ]; then
      echo "[#$n] passage interrompu : prise dans le lot #$lot, encore ouvert ; verrou gardé, le lot est repris"
      continue
    fi
    if ! pr=$(pr_json "$n"); then
      echo "[#$n] passage interrompu : PR illisible (cause ci-dessus), relue au prochain démarrage"
      continue
    fi
    if [ "$(jq -r '.merged_at // empty' <<<"$pr" 2>/dev/null)" ]; then
      sha=$(jq -r '(.merge_commit_sha // "") | .[0:7]' <<<"$pr"); base=$(jq -r '.base.ref' <<<"$pr")
      echo "[#$n] FUSIONNÉE (passage interrompu, relue sur GitHub au démarrage de la boucle) : ${sha:-sha illisible} dans $base"
    else
      echo "[#$n] passage interrompu (machine redémarrée ou boucle tuée) : rien n'est entré, la file la reprend"
    fi
    if [ "$capitaine" = "$CAPITAINE_ID" ]; then
      PASSAGE_PR=$n PASSAGE_COMMENTAIRE=$id PASSAGE_ANCIENS='' PASSAGE_POSE_LANCEE=''
      finir_passage
    else
      rm -f "$t"
    fi
  done < <(ls "$dossier" 2>/dev/null | grep -E '^[0-9]+$' | sort -n)
}
relire_passages_interrompus
# La suite d'une sortie de lot.sh, construction ou reprise. Retour 0 : tour suivant ; 1 : les PR passent seules.
suite_du_lot() { # <code>
  local derniere
  derniere=$(grep -a '^\[lot\] ' "$sortie" | tail -n 1 | tr -d '\r')
  echo "[lot] sortie=$1 $(date +%H:%M)"
  case "$1" in
    0) attente_fusion=' ' ;;
    8) echo "[lot] LOT ROUGE : dichotomie au tour suivant (aucun renvoi)" ;;
    5) mettre_en_pause "[lot] PAUSE" "(sortie 5) : $derniere" "$sortie" ;;
    9) finir_echeance ;;
    3) lots_suspendus=1
       echo "[lot] LOTS SUSPENDUS jusqu'à la fin de cette boucle (sortie 3 : $derniere) : les PR passent seules"
       return 1 ;;
    12) echo "ARRÊT sur le lot (sortie 12) : arbre du merge ≠ arbre testé"; exit 12 ;;
    *) echo "ARRÊT sur le lot (sortie $1)"; exit "$1" ;;
  esac
}
# Ordre d'un tour : un lot laissé ouvert repris (`lot.sh --reprendre`), jobs rouges relancés, sous-PR (quelques secondes chacune), puis UNE livraison vers develop (ou un
# lot, lot.sh) ; les sujets ne reçoivent develop que dans un tour où aucune livraison n'est prête (`rafraichir_sujets`,
# interrompu dès qu'une le devient), jamais en tête de lancement.
while :; do
  verifier_arret
  verifier_echeance
  rafraichir_outils "$@"
  # Un lot laissé ouvert passe avant tout (en-tête). Sortie 7 : aucun lot à reprendre.
  if [ -f "$outils/lot.sh" ]; then
    bash "$outils/lot.sh" --reprendre </dev/null 2>&1 | tee "$sortie"
    rc=${PIPESTATUS[0]}
    if [ "$rc" != 7 ]; then suite_du_lot "$rc" || :; continue; fi
  fi
  traiter_rouges
  traiter_sujets
  # La file se lit avec son code : illisible (5), une pause puis le tour suivant ; un autre échec arrête la boucle.
  # Jamais FILE VIDE sur un échec.
  liste=$(bash "$outils/file.sh" 2>"$erreurs_file") && rc=0 || rc=$?
  cat "$erreurs_file" >&2
  case "$rc" in
    0) ;;
    5) mettre_en_pause PAUSE "(file.sh, sortie 5) : file illisible" "$erreurs_file"; continue ;;
    # Une règle de checks exigés vide sur develop (ticket 91) : un réglage du dépôt, dit tel quel (motif ci-dessus).
    6) echo "ARRÊT : réglage du dépôt (file.sh, sortie 6, motif ci-dessus) : un admin le fait, puis le capitaine relance"; exit 6 ;;
    *) echo "ARRÊT : file.sh en échec (sortie $rc) : le capitaine traite, puis relance"; exit 6 ;;
  esac
  n=$(prochaine_livraison <<<"$liste")
  if [ -z "$n" ]; then
    # Aucune livraison prête : les sujets reçoivent develop, en dernier. Une livraison devenue prête entre-temps
    # (retour 1) passe d'abord, au tour suivant ; les sujets restants sont repris quand la file sera de nouveau vide.
    rafraichir_sujets && break
    continue
  fi
  # Intégration (skill fusionner, « Intégration » ; integration.sh) : la clé `integration` sur origin/develop, et plus
  # de `seuil` PR « prête » vers develop (ni sautées, ni mises de côté) : elles sont réunies dans UNE PR d'intégration,
  # qui passe ensuite comme une PR. Sortie 7 : pas d'intégration, la boucle continue (lot ou PR seule). Un
  # integration.sh absent de develop : rien.
  if [ -f "$outils/integration.sh" ] && seuil=$(bash "$outils/integration.sh" --seuil 2>/dev/null) && [ "${seuil:-0}" -ge 1 ]; then
    pretes=$(printf '%s\n' "$liste" | awk -F '\t' -v s="$sautees$attente_fusion" '$2 == "prête" && index(s, " " $1 " ") == 0 { printf "%s ", $1 }')
    if [ "$(wc -w <<<"$pretes")" -gt "$seuil" ]; then
      verifier_arret
      verifier_echeance
      echo "[intégration] DÉBUT $(date +%H:%M) : candidates $pretes"
      # shellcheck disable=SC2086
      bash "$outils/integration.sh" reunir $pretes </dev/null 2>&1 | tee "$sortie"
      rc=${PIPESTATUS[0]}
      echo "[intégration] sortie=$rc $(date +%H:%M)"
      case "$rc" in
        0) continue ;;
        7) ;;
        5) mettre_en_pause "[intégration] PAUSE" "(sortie 5)" "$sortie"; continue ;;
        *) echo "[intégration] en échec (sortie $rc) : les PR passent comme avant à ce tour" ;;
      esac
    fi
  fi
  # Lots (skill fusionner, « Lots » ; lot.sh) : la clé `lots` sur origin/develop, et la PR suivante « prête » (CI verte
  # sur son sommet) : elle et les « prête » qui la suivent sont proposées à lot.sh, qui en fait passer plusieurs sur une
  # seule CI. Sortie 7 : aucun lot, la PR que nomme `classique #<m>` passe seule (passer.sh, ci-dessous). Un lot
  # impossible à juger (sortie 3) suspend les lots jusqu'à la fin de cette boucle. Un lot.sh absent de develop : rien.
  if [ -z "$lots_suspendus" ] && [ -f "$outils/lot.sh" ] && [ "$(bash "$outils/lot.sh" --taille 2>/dev/null || echo 0)" -ge 2 ] &&
    [ "$(printf '%s\n' "$liste" | awk -F '\t' -v n="$n" '$1 == n { print $2 }')" = prête ]; then
    candidates=$(printf '%s\n' "$liste" | awk -F '\t' -v s="$sautees$attente_fusion" -v n="$n" '$1 == n { v = 1 }
      v && $2 == "prête" && index(s, " " $1 " ") == 0 { printf "%s ", $1 }')
    verifier_arret
    verifier_echeance
    echo "[lot] DÉBUT $(date +%H:%M) : candidates $candidates"
    # shellcheck disable=SC2086
    bash "$outils/lot.sh" $candidates </dev/null 2>&1 | tee "$sortie"
    rc=${PIPESTATUS[0]}
    if [ "$rc" = 7 ]; then
      echo "[lot] sortie=7 $(date +%H:%M)"
      m=$(grep -a '^\[lot\] ' "$sortie" | tail -n 1 | tr -d '\r' | sed -n 's/^.*classique #\([0-9][0-9]*\)$/\1/p')
      [ -z "$m" ] || n=$m
    elif suite_du_lot "$rc"; then
      continue
    fi
  fi
  echo "[#$n] DÉBUT $(date +%H:%M)"
  passer "$n"
  rc=$?
  if [ "$rc" = 1 ]; then
    # Erreur inattendue (souvent un 502 passager de l'API GitHub) : un second essai.
    echo "[#$n] erreur inattendue, second essai dans 30 s"
    sleep 30
    passer "$n"
    rc=$?
  fi
  if [ "$rc" = 5 ]; then
    echo "[#$n] a bougé ou GitHub illisible, second essai"
    passer "$n"
    rc=$?
  fi
  # La dernière ligne de passer.sh, préfixée `[#<n>] ` (son `sortir`) : seule elle décide de la suite.
  derniere=$(grep -a "^\[#$n\] " "$sortie" | tail -n 1 | tr -d '\r')
  echo "[#$n] sortie=$rc $(date +%H:%M)"
  case "$rc" in
    0) attente_fusion=' ' ;;
    # Develop ou la PR a bougé deux fois, ou GitHub illisible : pause, puis le tour suivant. Jamais un arrêt.
    5) mettre_en_pause "[#$n] PAUSE" "(sortie 5) : $derniere" "$sortie" ;;
    2)
      fichiers=$(awk -v d="[#$n] conflit avec develop hors index générés" 'index($0, d) == 1 { f = 1; next } f && /^  / { sub(/^  /, ""); printf "%s`%s`", (n++ ? ", " : ""), $0 }' "$sortie")
      # Renvoyée, la PR perd `à-fusionner` : elle sort de la file d'elle-même et y revient,
      # dans ce même tour, dès que sa session la corrige. Sautée seulement si le renvoi échoue.
      bash "$outils/renvoyer.sh" "$n" "conflit avec develop à la mise à jour (hors index générés et hors règle de pile) : $fichiers. Fusionner develop dans la branche et le résoudre" ||
        sautees="$sautees$n " ;;
    3)
      # Classée sur la dernière ligne `[#<n>] ` (le `sortir` de passer.sh), jamais sur un motif cherché dans toute la
      # sortie : celle d'un hook relayée peut porter ces messages (un pre-push qui joue les bancs en écrit les titres).
      if [[ "$derniere" == "[#$n] checks exigés rouges"* ]]; then
        # Rouge sur le sommet poussé : `traiter_rouges` relance, puis renvoie au second échec.
        echo "[#$n] checks rouges au passage : relance au prochain tour"
      elif [[ "$derniere" == *"CI non déclenchée"* ]]; then
        echo "[#$n] sans CI : de côté jusqu'à la prochaine fusion"
        attente_fusion="$attente_fusion$n "
      elif [[ "$derniere" == "[#$n] checks exigés toujours en attente après "* ]]; then
        # Un contrôle exigé encore en attente au bout de l'attente du passage (A-2) : la PR est mise de côté, jamais un
        # ARRÊT de toute la boucle ; la file la dira « CI figée » si rien ne le met à jour.
        echo "[#$n] CI toujours en attente : de côté jusqu'à la prochaine fusion"
        attente_fusion="$attente_fusion$n "
      elif [[ "$derniere" == "[#$n] push refusé par le hook pre-push"* ]]; then
        # Trace de husky : le hook refuse la mise à jour, la PR est à corriger. Renvoyée avec la sortie du hook ;
        # sautée si le renvoi échoue. Un refus du distant (sans trace) tombe dans l'ARRÊT ci-dessous.
        bash "$outils/renvoyer.sh" "$n" "le pre-push refuse le push de la mise à jour avec develop. Sortie du hook : $(extrait_hook "$sortie")" ||
          sautees="$sautees$n "
      else
        echo "ARRÊT sur #$n (sortie $rc)"; exit "$rc"
      fi ;;
    4)
      # Refus que l'auteur peut corriger (titre, revue adversariale…) : la session est prévenue
      # avec le motif, la PR ne reste pas en file muette (#1414). Sautée si le renvoi échoue.
      bash "$outils/refus.sh" "$n" "$sortie" || sautees="$sautees$n " ;;
    7) sautees="$sautees$n " ;; # rien à corriger côté auteur (empilée, brouillon, déjà renvoyée)
    # Fusionnée, mais le code entré n'est pas celui que la CI a jugé : passer.sh a commenté la PR ; un humain examine.
    12) echo "ARRÊT sur #$n (sortie 12) : arbre du squash ≠ arbre testé"; exit 12 ;;
    *) echo "ARRÊT sur #$n (sortie $rc)"; exit "$rc" ;;
  esac
done
fin_file=$(bash "$outils/file.sh") || fin_file=''
attente=$(awk -F '\t' '$2 ~ /CI en cours$/ { printf " #%s", $1 }' <<<"$fin_file")
figees=$(awk -F '\t' '$2 ~ /CI figée : / { printf " #%s", $1 }' <<<"$fin_file")
echo "FILE VIDE $(date +%H:%M)${attente:+ (CI en cours :$attente)}${figees:+ (CI figée :$figees)}"
# Pour le compte rendu : sujets prêts à livrer, et séries de la file à proposer au regroupement.
echo "SUJETS"; bash "$SUJET" etat 2>/dev/null || true
echo "SÉRIES restantes (préfixe de branche ou prio:haute : à proposer, sujet.sh regrouper <nom> <pr>…)"; bash "$SUJET" series 2>/dev/null || true
