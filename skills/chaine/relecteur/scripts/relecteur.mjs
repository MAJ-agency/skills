#!/usr/bin/env node
// =============================================================================
// Le Relecteur d'un dépôt (skill relecteur) : la file, la décision et la veille, en sous-commandes. Lancé depuis le
// dossier du skill, dans le dossier de la session du Relecteur, une copie du dépôt du projet qui ne sert qu'à lui :
//
//   node '<dossier du skill>/scripts/relecteur.mjs' passe
//   node '<dossier du skill>/scripts/relecteur.mjs' jouer <n> [--sessions <fichier>]
//   node '<dossier du skill>/scripts/relecteur.mjs' distribuer <n> --sommet <sha> --couple <modele>/<effort> [--remplace <id>]
//        [<session>…] [--sessions <fichier>]
//   node '<dossier du skill>/scripts/relecteur.mjs' ecarter <n> <commentaire>
//   node '<dossier du skill>/scripts/relecteur.mjs' veille [--pause <s>] [--duree <min>] [--taire <n>:<geste>:<règle>:<tête>,…] [--sondes <k>]
//        [--attendre]
//
// Chaque sous-commande, sauf `veille`, prend d'abord le verrou du dossier (`flock` sur `<dossier git>/relecteur.verrou`,
// attendu 300 secondes au plus : deux préparations ne se croisent jamais), puis prépare le dossier : il doit être propre ; le clone est approfondi
// une fois (A-126), toutes les branches d'origin sont relues, le dossier est placé sur origin/develop (détaché), et
// les dépendances de develop sont installées quand son `pnpm-lock.yaml` a changé depuis la dernière installation.
// Chaque commande git, la sienne comme celle des scripts qu'il joue, porte `core.hooksPath` vide et `core.fsmonitor`
// à `false`, ajoutés aux `GIT_CONFIG_*` de la session, jamais à leur place. Une installation en échec écrit sa sortie
// d'erreur et ne se retente qu'au prochain changement du lockfile, ou dans un Relecteur neuf (un dossier neuf n'a
// pas de témoin). Les scripts joués sont ceux de develop, sous `scripts/chaine/` : la décision (`decision-relecteur.mjs`, la
// même que celle du capitaine), « double relecture exigée », « même contenu propre », les chemins sensibles,
// `sujet.sh a-juger`, et `github.sh`, dont `lire_github` est la seule lecture de GitHub (A-108).
//
// La file : les PR ouvertes en régime 8 (A-97) — leur base, `develop` ou `sujet/<nom>`, porte dans son
// `.claude/chaine.json` la clé `relecture` et sa date `depuis`, et la PR a été ouverte après elle. Pour chacune,
// les faits que `decider` reçoit : ses étiquettes, tous ses commentaires (toutes pages), sa tête, le nombre de
// verdicts exigés, le fait que son diff propre touche un chemin sensible, « même contenu propre » pour chaque sommet
// de tour, l'instant, `relecture.delai`, et l'état des sessions quand le modèle le donne (`--sessions`).
//   - le diff propre : pour une PR vers develop, le diff à trois points sans renommage ; vers un sujet, la sortie de
//     `sujet.sh a-juger` (sa seconde liste pour une PR de mise à jour). Quand il ne se lit pas, aucune règle ne joue :
//     le geste `illisible`, sa cause nommée — PR de fourche, tête introuvable (après une seconde lecture d'origin : un
//     push tombé entre la préparation et la lecture de la PR n'en est pas une), dépendances de develop (une installation
//     en échec), forme ou base commune refusée par `a-juger` (la ligne va à l'auteur, la seule cause qui soit à lui), `a-juger` ou le
//     diff en échec — et rien tant que cette trace est la plus récente et date de `relecture.delai` au plus (A-116) ;
//   - le périmètre (programme « périmètre figé », ticket 2), dans la clé `perimetre` : `documentation`, le diff propre
//     n'exige pas la revue (`exigeRevue` de `revue-exigee.mjs`, sur le contrat lu par `lireBase('origin/<base>')`) ;
//     `fichiers`, ce diff propre ; et, quand la PR porte une distribution, `delta` : les fichiers du diff propre de la
//     tête ou de celui du sommet du dernier tour distribué dont le contenu diffère entre ces deux sommets (`git diff
//     --no-renames --name-only`), une fusion de la base dans la branche n'y entrant pas ; un delta qui ne se calcule
//     pas vaut `illisible`, sa cause dite. Des scripts posés d'avant (sans `fichiersNommes` dans `verdict.mjs`, ou sans
//     `exigeRevue` et `lireBase`) : aucune clé, rien de contrôlé. `decider` rend alors le geste `perimetre`
//     (`Périmètre absent` ou `Périmètre dépassé — <fichiers>`, `à-reprendre`, aucune session) là où il distribuerait,
//     ou un `distribuer` qui porte `perimetre: 'verdict illisible'` (reporté dans `faits.perimetre`) quand la machine
//     ne lit pas une ligne du dernier verdict refusé : la chaîne ne refuse jamais sur ce qu'elle ne lit pas ;
//   - `--sessions <fichier>` : un objet JSON { <session>: vivante | morte | plafond | couple } que le modèle a lu
//     (get_session ; `couple` : la session tourne à un autre modèle ou un autre effort que `faits`, A-182) ; une autre
//     forme sort en 2, la cause dite.
//
// `passe` écrit une ligne JSON par PR ouverte : `{ pr, base, tete, branche, regle, geste, …, faits }`, `geste` valant
// `hors-regime` (régime 7, base hors de la chaîne, ou relecture suspendue sur la base : `relecture.mode` à `suspendue`,
// raison `relecture suspendue`), `contrat-illisible` (la clé `relecture` mal formée), `pause`
// (des commentaires que la décision ne lit pas), ou le geste de `decider`. `faits` : `sensible`, `exiges`, le couple
// `modele`/`effort` de la session à créer (A-128 : `relecture.sensible` quand le diff touche un chemin sensible ou
// que deux verdicts sont exigés, `relecture.ordinaire` sinon), et `auteur`, `conducteur`, lus sur la dernière demande
// intacte : une demande modifiée ne les donne jamais ; elle rend `signaler` (A-227, A-228).
// `jouer <n>` refait la décision de la PR n et joue ce qui s'écrit sur GitHub : une étiquette (la nouvelle posée avant
// que l'ancienne soit retirée, A-84), le commentaire du plafond, du périmètre (comme le plafond : l'étiquette
// `à-reprendre` d'abord, puis `Périmètre absent` ou `Périmètre dépassé — …`), de la panne, de l'illisible ou de `signaler` (la trace
// d'une demande `À relire` modifiée, `Demande écartée — commentaire <id> …`, et ses lignes à qui l'a écrite : la session
// les envoie, puis rejoue `jouer <n>` aussitôt, et le geste qu'il rend) ; au plafond, l'étiquette
// d'abord, puis le commentaire : un plafond à moitié écrit se rejoue entier, ses lignes avec lui. Rejoué après un retrait
// refusé, un plafond redit « décision de plafond attendue » à l'auteur et au conducteur : son étiquette s'est posée avant
// son commentaire, la marque la plus récente (A-189, point 1). Il écrit une ligne
// JSON : la décision, `joue` (vrai s'il a écrit), et `lignes`, ce que le modèle envoie (`send_message`). Quand « même
// contenu propre » garde le verdict ou le refus d'un tour au sommet d'avant, la décision porte `note` : `etiqueter` écrit
// la note de même contenu (`Même contenu — sommet <tête> — tour <k> <validé|refusé> au sommet <sha> — <raison>`, la
// raison étant la dernière ligne non vide de la sortie d'erreur du calcul, ou `sans raison écrite`) après la pose et
// avant le retrait ; refusée, la ligne JSON et ses lignes partent avant la sortie 7 (A-240 (1)). `noter` (règle 2,
// l'étiquette déjà en place) n'écrit que la note, ne touche à aucune étiquette, n'a aucune ligne. Une ligne ne
// part qu'au changement d'étiquette (A-85, A-118), ou avec le commentaire du plafond, qui ne s'écrit qu'une fois. Une
// étiquette déjà posée ne renvoie rien si les événements de la PR la disent posée après sa marque la plus récente (un
// passage rejoué) ; posée avant (restée d'un tour d'avant), à la même seconde, ou sans pose lisible, ses lignes
// partent (`marque` : la date de cette marque, rendue avec un geste `etiqueter`). Un geste de
// session (`distribuer`, `completer`, `remplacer`, `reecrire`) n'écrit rien : c'est au modèle de le jouer.
// `distribuer <n> --sommet <sha> --couple <modele>/<effort> [<session>…]` écrit la distribution d'un geste de session,
// après que le modèle a créé ou relancé les sessions (A-85, règle 6) : il refait la décision, refuse (sortie 3) si le
// geste, le sommet ou le couple ont changé depuis ce que le modèle a lu, et compose la liste. `--remplace <id>` : la
// session que le modèle tient pour hors service (morte), quand il n'a pas de fichier `--sessions`. `distribuer`
// (règle 4 ou 6) : les sessions du tour, autant que `nombre` ; `completer` : les sessions ajoutées, autant que
// `manque` ; `remplacer` : la session qui remplace ; `reecrire` : aucune (la distribution est redite, `(relance …)`).
// `veille` lance `passe` toutes les `--pause` secondes (120) pendant `--duree` minutes (25 : l'outil Bash arrête une
// tâche de fond à 30 minutes), sans jamais commencer une pause qui finirait après, et s'arrête dès qu'une
// PR, hors de sa sourdine, demande un geste : `VEILLE GESTE`, puis une ligne `GESTE <n> <geste> règle <r>` par PR. Les
// gestes `rien`, `hors-regime` et `pause` ne réveillent personne. GitHub illisible : `PAUSE`, la veille continue.
// Au bout de la durée : `VEILLE FINIE`. Toute autre sortie de `passe` : `VEILLE ARRÊTÉE sortie <c>`, avec son code.
// `--taire` : les sourdines, une clé `<n>:<geste>:<règle>:<tête>` par PR, recopiée de la ligne de `passe` qui a rendu
// le geste (`—` pour une règle nulle ; `<n>:contrat-illisible:—:*`, la tête en `*`, sa cause étant la base). Tant que la
// passe rend pour la PR la même clé, elle se tait ; un autre geste à jouer, une autre règle ou une autre tête lèvent
// la sourdine et la PR réveille ; `rien`, `hors-regime` ou une PR que la passe ne nomme plus la lèvent sans réveil ;
// `pause` la garde, comme une passe en `PAUSE`. Une sourdine levée ne revient pas dans la même veille (A-225, A-239 (2)).
// Un numéro seul, une clé mal formée, `*` hors de `contrat-illisible` ou deux clés pour une PR : sortie 2, aucune passe.
// Dernière ligne de toute fin (`VEILLE GESTE`, `VEILLE FINIE`, `VEILLE ARRÊTÉE`) : `SOURDINES <clé>,…` dans l'ordre
// reçu, celles qui tiennent après la dernière passe lue, ou `SOURDINES aucune` : la session relance la veille avec elle.
// La sortie d'erreur d'une passe sortie en 0 ou en 5 (une installation en échec, puis GitHub muet) passe sur celle de
// la veille, dans son journal. `--attendre` : une pause avant la première passe aussi (une veille relancée sur une
// sortie à rejouer, 9, 12 ou une autre, rejoue au réveil suivant, pas tout de suite).
//
// Sorties : 0 fait ; 2 usage ou entrée mal formée ; 3 la PR est fermée, ou le geste, le sommet ou le couple ont changé
// (rien n'est écrit) ; 5 GitHub illisible ; 6 le dossier n'est pas celui d'un projet de la chaîne, ou pas propre, ou
// `flock` ou `gh` (GitHub CLI) manque (`gh` absent du poste : sortie 6, jamais la sortie 5 (GitHub illisible) ni une
// pause sans fin, A-203 point 3), ou un calcul dit qu'un outil de la chaîne manque au poste (sa sortie 69 : git plus ancien que 2.41,
// `jq` absent, la grammaire des identifiants introuvable ; `jq` absent, `github.sh` le dit aussi, sa sortie 69 à son
// chargement), jamais une lecture illisible ni GitHub illisible (A-192, point 1) ; 7 une écriture sur GitHub refusée (la pose d'une étiquette ou un commentaire ; un retrait refusé ne
// l'est pas : `retirer_label` le tait) ; 9 le verrou du dossier pas obtenu en 300 secondes ; 12 git (fetch, switch) en
// échec. L'horloge est celle de la machine ; `RELECTEUR_HORLOGE_BANC` (millisecondes) la fixe,
// seulement quand `FAUX_GH` (le faux GitHub des bancs) est posé.
// =============================================================================
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ICI = fileURLToPath(import.meta.url);
const DOSSIER = process.cwd();
const CHAINE = join(DOSSIER, 'scripts/chaine');
const OUTILS = ['github.sh', 'decision-relecteur.mjs', 'verdict.mjs', 'double-relecture.mjs', 'meme-contenu.sh', 'chemins-sensibles.mjs', 'revue-exigee.mjs', 'sujet.sh'];
const ROUTE = 'repos/{owner}/{repo}';
const ID = /^[A-Za-z0-9][A-Za-z0-9_-]*$/;
const EFFORTS = ['low', 'medium', 'high', 'xhigh', 'max'];
const MODELES = ['opus', 'sonnet'];
const ETATS = ['vivante', 'morte', 'plafond', 'couple'];
// Les valeurs du gabarit d'avant `documentationSimple: true` et l'effort élevé : un contrat sans la sous-clé garde son comportement (spec `cout-relecture`, A-2).
// `double` et `plafondTours` (décision du produit du 2026-12-07) : leurs défauts appliquent la décision, sous-clé absente
// comprise ; `double` se lit dans `double-relecture.mjs`, ici seulement contrôlé, comme le capitaine le contrôle.
const DEFAUTS = { delai: 120, ordinaire: { modele: 'opus', effort: 'medium' }, sensible: { modele: 'opus', effort: 'xhigh' }, documentationSimple: false, securityReview: 'pr', double: 'sensibles', plafondTours: { documentation: 2, code: 3 } };
const MODES_DOUBLE = ['sensibles', 'criticite'];

class Arret extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}
const arreter = (code, message) => {
  throw new Arret(code, message);
};
// `core.hooksPath` vide et `core.fsmonitor` coupé, pour chaque git que le Relecteur ou un script lancent : ajoutés aux
// `GIT_CONFIG_*` de la session (une réécriture d'URL, par exemple), jamais à leur place.
function environnementGit() {
  const env = { ...process.env };
  const n = Number(env.GIT_CONFIG_COUNT ?? 0);
  if (!Number.isSafeInteger(n) || n < 0) arreter(6, `GIT_CONFIG_COUNT illisible : ${env.GIT_CONFIG_COUNT}`);
  [['core.hooksPath', ''], ['core.fsmonitor', 'false']].forEach(([cle, valeur], i) => {
    env[`GIT_CONFIG_KEY_${n + i}`] = cle;
    env[`GIT_CONFIG_VALUE_${n + i}`] = valeur;
  });
  env.GIT_CONFIG_COUNT = String(n + 2);
  return env;
}
let ENV;
const jouer = (commande, args, options = {}) => spawnSync(commande, args, { cwd: DOSSIER, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, env: (ENV ??= environnementGit()), ...options });
const git = (...args) => jouer('git', args);
const gitOk = (...args) => {
  const r = git(...args);
  if (r.status !== 0) arreter(12, `git ${args.join(' ')} : ${(r.stderr || '').trim().split('\n').at(-1)}`);
  return r.stdout.trim();
};
// Une fonction de github.sh, sourcé depuis scripts/chaine/ de develop.
const github = (fonction, ...args) => jouer('bash', ['-c', 'set -o pipefail; source "$1"; shift; "$@"', '_', join(CHAINE, 'github.sh'), fonction, ...args]);

// La seule lecture de GitHub : `lire_github`, pages concaténées rendues en un tableau.
function lire(route, { pages = false } = {}) {
  const r = jouer('bash', ['-c', `set -o pipefail; source "$1"; lire_github "$2" ${pages ? '--paginate' : ''} | jq -cs 'if length == 1 then .[0] elif all(.[]; type == "array") then add else error("pages") end'`, '_', join(CHAINE, 'github.sh'), route]);
  // `github.sh` sort en 69 dès son chargement quand `jq` manque au poste : il le dirait de chaque lecture. Le poste ne
  // porte pas la chaîne, sortie 6, comme pour la sortie 69 d'un calcul ; jamais « GitHub illisible » (5), dont la veille
  // ferait une pause sans fin, sans une ligne à personne (A-192 point 1, A-197 point 1).
  sansOutil('github.sh', r);
  if (r.status !== 0) arreter(5, (r.stderr || '').trim() || `GitHub illisible (${route})`);
  return JSON.parse(r.stdout);
}

function preparer() {
  // Présence seule (`ENOENT`), comme `flock` : un `gh` présent qui répond mal reste une lecture, jugée par `lire`.
  if (spawnSync('gh', ['--version']).error) arreter(6, "gh (GitHub CLI) est requis par le Relecteur : l'installer sur le poste");
  const manque = OUTILS.filter((o) => !existsSync(join(CHAINE, o)));
  if (manque.length > 0) arreter(6, `scripts/chaine/ incomplet (${manque.join(', ')}) : rejouer l'étape 0 de fusionner, sujet et relecture`);
  const sale = git('status', '--porcelain');
  if (sale.status !== 0 || sale.stdout.trim() !== '') arreter(6, 'le dossier du Relecteur n\'est pas propre : il ne sert qu\'au Relecteur, rien ne s\'y écrit');
  if (gitOk('rev-parse', '--is-shallow-repository') !== 'false') gitOk('fetch', '-q', '--unshallow', 'origin');
  rapatrier();
  gitOk('switch', '-q', '--detach', 'refs/remotes/origin/develop');
  if (existsSync(join(DOSSIER, 'pnpm-lock.yaml'))) {
    const empreinte = gitOk('rev-parse', 'HEAD:pnpm-lock.yaml');
    const temoin = join(gitOk('rev-parse', '--absolute-git-dir'), 'relecteur-dependances');
    // Le témoin garde l'empreinte du lockfile essayé et l'issue : une installation en échec ne se retente qu'au
    // lockfile suivant, et les PR qui en ont besoin reçoivent la cause « dépendances de develop ».
    const lu = existsSync(temoin) ? readFileSync(temoin, 'utf8').trim().split(' ') : [];
    if (lu[0] === empreinte && (lu[1] === 'echec' || existsSync(join(DOSSIER, 'node_modules')))) DEPENDANCES = lu[1] !== 'echec';
    else {
      const r = jouer('pnpm', ['install', '--frozen-lockfile', '--prefer-offline'], { stdio: ['ignore', 'ignore', 'pipe'] });
      DEPENDANCES = r.status === 0;
      if (!DEPENDANCES) process.stderr.write(`relecteur : pnpm install en échec (sortie ${r.status}) :\n${(r.stderr || '').trim()}\n`);
      writeFileSync(temoin, `${empreinte} ${DEPENDANCES ? 'faite' : 'echec'}\n`);
    }
  }
}
let DEPENDANCES = true;
// Toutes les branches d'origin relues : à la préparation, et une seconde fois avant de dire une tête introuvable.
const rapatrier = () => gitOk('fetch', '-q', '--prune', 'origin', '+refs/heads/*:refs/remotes/origin/*');

// La clé `relecture` du contrat d'une base : `null` (pas de contrat, ou pas de clé : régime 7), `'illisible'`, ou
// la clé lue, ses valeurs par défaut complétées. `depuis` : UTC en `Z`, avec ou sans millisecondes ; un décalage
// (`+00:00`) n'est pas admis. `modele` : un alias, `opus` ou `sonnet`, jamais un identifiant daté. `documentationSimple` :
// un booléen, `false` par défaut ; une autre valeur rend la clé illisible. `double` : `sensibles` (le défaut) ou
// `criticite`. `plafondTours` : `{ documentation, code }`, chacun un entier, 1 ou plus (2 et 3 par défaut), aucune autre
// clé ; une autre forme rend la clé illisible.
function contrat(base) {
  if (git('cat-file', '-e', `refs/remotes/origin/${base}:.claude/chaine.json`).status !== 0) return null;
  let c;
  try {
    c = JSON.parse(gitOk('show', `refs/remotes/origin/${base}:.claude/chaine.json`));
  } catch {
    return 'illisible';
  }
  if (c === null || typeof c !== 'object' || !Object.hasOwn(c, 'relecture')) return null;
  const r = c.relecture;
  const couple = (x) => x === undefined || (x !== null && typeof x === 'object' && MODELES.includes(x.modele) && EFFORTS.includes(x.effort));
  if (r === null || typeof r !== 'object' || typeof r.depuis !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d(?:\.\d{1,3})?)?Z$/.test(r.depuis) || !Number.isFinite(Date.parse(r.depuis))) return 'illisible';
  if (r.delai !== undefined && !(Number.isSafeInteger(r.delai) && r.delai >= 1)) return 'illisible';
  if (!couple(r.ordinaire) || !couple(r.sensible)) return 'illisible';
  if (r.documentationSimple !== undefined && typeof r.documentationSimple !== 'boolean') return 'illisible';
  if (r.securityReview !== undefined && !['pr', 'livraison'].includes(r.securityReview)) return 'illisible';
  if (r.double !== undefined && !MODES_DOUBLE.includes(r.double)) return 'illisible';
  // `mode`, l'interrupteur de la relecture indépendante (décision du produit du 2026-12-09) : `active` (le défaut) ou
  // `suspendue` ; une autre valeur rend la clé illisible, comme chez le capitaine (`MODES_RELECTURE`).
  if (r.mode !== undefined && !['active', 'suspendue'].includes(r.mode)) return 'illisible';
  const tours = r.plafondTours;
  const entier = (x) => x === undefined || (Number.isSafeInteger(x) && x >= 1);
  if (tours !== undefined && (tours === null || typeof tours !== 'object' || Array.isArray(tours) || Object.keys(tours).some((k) => !['documentation', 'code'].includes(k)) || !entier(tours.documentation) || !entier(tours.code))) return 'illisible';
  // `tailleDocumentation`, facultatif, `{ fichiers }`, un entier, 1 ou plus, aucune autre clé ; sans elle, pas de contrôle
  // de taille (décision de l'architecte du 2026-12-08, P-79 : aucune valeur par défaut).
  const taille = r.tailleDocumentation;
  if (taille !== undefined && (taille === null || typeof taille !== 'object' || Array.isArray(taille) || Object.keys(taille).some((k) => k !== 'fichiers') || !(Number.isSafeInteger(taille.fichiers) && taille.fichiers >= 1))) return 'illisible';
  return {
    depuis: Date.parse(r.depuis),
    delai: r.delai ?? DEFAUTS.delai,
    ordinaire: r.ordinaire ?? DEFAUTS.ordinaire,
    sensible: r.sensible ?? DEFAUTS.sensible,
    documentationSimple: r.documentationSimple ?? DEFAUTS.documentationSimple,
    securityReview: r.securityReview ?? DEFAUTS.securityReview,
    double: r.double ?? DEFAUTS.double,
    plafondTours: { ...DEFAUTS.plafondTours, ...(tours ?? {}) },
    tailleDocumentation: taille?.fichiers ?? null,
    suspendue: r.mode === 'suspendue',
  };
}

// Le diff propre de la PR : `{ fichiers }`, un chemin par élément, ou `{ cause, a }` quand il ne se lit pas, `a` étant
// le destinataire de la ligne (`auteur` pour un refus d'`a-juger`, seule cause qui soit à lui ; `architecte` sinon).
// La dernière ligne qu'une commande a écrite, sur sa sortie d'erreur ou sinon sur sa sortie standard (`sujet.sh` écrit
// son motif sur la seconde) ; jamais vide : une trace vide ne se reconnaîtrait plus (`corpsLu` retire les blancs).
const derniere = (r) => `${r.stderr ?? ''}\n${r.stdout ?? ''}`.split('\n').map((l) => l.trim()).filter(Boolean).at(-1) ?? `sortie ${r.status}`;
function liste(pr, json) {
  const { base, tete, n } = pr;
  if ((json.head.repo?.full_name ?? null) !== (json.base.repo?.full_name ?? null)) return { cause: 'PR de fourche : sa tête vit hors du dépôt, le Relecteur ne la lit pas', a: 'architecte' };
  // Un push entre la préparation et la lecture de la PR : la tête n'est pas encore là. Origin relu une fois, avant
  // de la dire introuvable (un commentaire et une ligne à l'architecte pour rien, sinon).
  const presente = () => git('cat-file', '-e', `${tete}^{commit}`).status === 0;
  if (!presente()) rapatrier();
  if (!presente()) return { cause: `tête introuvable : ${tete} n'est sur aucune branche d'origin`, a: 'architecte' };
  if (base === 'develop') {
    const depart = git('merge-base', 'refs/remotes/origin/develop', tete);
    const d = depart.status === 0 ? git('-c', 'core.quotePath=false', 'diff', '--no-renames', '--name-only', depart.stdout.trim(), tete) : depart;
    return d.status === 0 ? { fichiers: d.stdout.split('\n').filter(Boolean) } : { cause: `diff illisible : ${derniere(d)}`, a: 'architecte' };
  }
  const a = jouer('bash', [join(CHAINE, 'sujet.sh'), 'a-juger', tete, base, String(n)]);
  if (a.status !== 0 && !DEPENDANCES) return { cause: 'dépendances de develop : pnpm install en échec, `sujet.sh a-juger` ne juge pas les retouches ; retentée au prochain lockfile de develop, ou par un Relecteur neuf', a: 'architecte' };
  // La sortie 4 dit une forme de PR de mise à jour refusée, ou la règle des bases communes (`base_avec_cible` de github.sh).
  if (a.status === 4) return { cause: `${/bases? communes? avec /.test(derniere(a)) ? 'base commune' : 'forme'} refusée par \`sujet.sh a-juger\` : ${derniere(a)}`, a: 'auteur' };
  if (a.status !== 0) return { cause: `\`sujet.sh a-juger\` en échec (sortie ${a.status}) : ${derniere(a)}`, a: 'architecte' };
  const [premiere, seconde] = a.stdout.replace(/\n$/, '').split(/\n\n/);
  return { fichiers: (seconde ?? premiere ?? '').split('\n').filter(Boolean) };
}

// Les index générés dispensés de la base : `lireBase(origin/<base>).generes` (pour un sujet, ceux que develop déclare
// aussi). Un revue-exigee.mjs posé d'avant, sans `lireBase`, ou une liste illisible : aucun (le diff propre reste entier).
function indexDispenses({ revue: r }, base) {
  if (typeof r.lireBase !== 'function') return [];
  const b = r.lireBase(`origin/${base}`);
  return Array.isArray(b?.generes) ? b.generes : [];
}
const sansIndex = (fichiers, generes) => (generes.length === 0 ? fichiers : fichiers.filter((f) => !generes.includes(f)));

function sensible(fichiers, base) {
  if (fichiers.length === 0) return false;
  const r = jouer('node', [join(CHAINE, 'chemins-sensibles.mjs'), `origin/${base}`], { input: `${fichiers.join('\n')}\n` });
  return r.status !== 0 || r.stdout.trim() !== '';
}

// Un calcul sorti en 69 dit qu'un outil de la chaîne manque au poste (git plus ancien que 2.41, `jq` absent, la grammaire
// des identifiants introuvable) : il le dirait de chaque PR. Le poste ne porte pas la chaîne, sortie 6, comme des
// calculs absents ; jamais « illisible », qui tracerait chaque PR et le redirait à chaque délai (A-192, point 1). La
// cause : la première ligne qui n'est pas le seul mot du verdict, sur la sortie d'erreur puis sur la sortie standard
// (`double-relecture.mjs` écrit la sienne en `# illisible : …`).
function sansOutil(calcul, r) {
  if (r.status !== 69) return;
  const cause = `${r.stderr ?? ''}\n${r.stdout ?? ''}`.split('\n').map((l) => l.replace(/^#\s*(?:illisible\s*:\s*)?/, '').trim()).find((l) => l !== '' && l !== 'illisible');
  arreter(6, `${calcul} : un outil de la chaîne manque au poste (sortie 69) : ${cause ?? 'sans cause écrite'}`);
}

// `simple` : une PR de pure documentation en relecture simple (`relectureSimple`) : `--documentation-simple`.
function exiges(fichiers, pr, simple = false) {
  const r = jouer('node', [join(CHAINE, 'double-relecture.mjs'), '--base', pr.base, '--tete', pr.tete, '--titre', pr.titre, '--branche', pr.branche, ...(simple ? ['--documentation-simple'] : [])], { input: fichiers.length ? `${fichiers.join('\n')}\n` : '' });
  sansOutil('double-relecture.mjs', r);
  return r.status === 0 ? 1 : r.status === 20 ? 2 : 'illisible';
}

// Le découpage proposé d'une PR de documentation trop grande : un groupe par fichier de règle du diff (son identifiant),
// avec chaque spec ou ticket du diff dont la ligne `Règles:` le cite (au sommet), le premier cité l'emportant ; le
// reste, « hors règle ». Un fichier qui ne se lit pas va au reste.
const REGLE = /(?:^|\/)(RULE_[A-Z0-9]+_[A-Z0-9]+-[0-9]+)[^/]*\.md$/;
function decoupage(pr, fichiers) {
  const groupes = new Map();
  const ajouter = (g, f) => groupes.set(g, [...(groupes.get(g) ?? []), f]);
  const regles = new Set(fichiers.map((f) => REGLE.exec(f)?.[1]).filter(Boolean));
  for (const f of fichiers) {
    const id = REGLE.exec(f)?.[1];
    if (id !== undefined) {
      ajouter(id, f);
      continue;
    }
    const lu = f.endsWith('.md') ? git('show', `${pr.tete}:${f}`) : { status: 1 };
    const ligne = lu.status === 0 ? /^Règles:\s*(.+)$/m.exec(lu.stdout) : null;
    const cite = ligne ? (ligne[1].match(/RULE_[A-Z0-9]+_[A-Z0-9]+-[0-9]+/g) ?? []).find((x) => regles.has(x)) : undefined;
    ajouter(cite ?? 'hors règle', f);
  }
  return [...groupes.entries()].sort(([a], [b]) => (a === 'hors règle') - (b === 'hors règle') || a.localeCompare(b)).map(([groupe, fs]) => ({ groupe, fichiers: fs }));
}

// La relecture simple d'une PR de pure documentation (`relecture.documentationSimple`) : `relectureSimple` de
// `revue-exigee.mjs`, la fonction que le capitaine joue. Des scripts posés d'avant, sans elle : jamais simple.
function simple({ revue: r }, cle, fichiers, pr) {
  if (!cle.documentationSimple || typeof r.relectureSimple !== 'function' || typeof r.lireBase !== 'function') return false;
  return r.relectureSimple({ documentationSimple: true, fichiers, base: r.lireBase(`origin/${pr.base}`) });
}

// La ligne `/security-review: lancée` exigée dans le verdict (`securityReviewExigee` de `revue-exigee.mjs`) : une PR
// sensible, sauf une sous-PR de sujet quand `relecture.securityReview` vaut `livraison`. Un `revue-exigee.mjs` posé
// d'avant, sans la fonction : exigée dès que la PR est sensible, comme avant le réglage.
function securite({ revue: r }, cle, estSensible, pr) {
  if (typeof r.securityReviewExigee !== 'function') return estSensible;
  return r.securityReviewExigee({ sensible: estSensible, securityReview: cle.securityReview, base: pr.base });
}

function horloge() {
  const banc = process.env.RELECTEUR_HORLOGE_BANC;
  return banc !== undefined && (process.env.FAUX_GH ?? '') !== '' ? Number(banc) : Date.now();
}

const MODULES = {};
async function modules() {
  if (!MODULES.decision) {
    MODULES.decision = await import(pathToFileURL(join(CHAINE, 'decision-relecteur.mjs')).href);
    MODULES.verdict = await import(pathToFileURL(join(CHAINE, 'verdict.mjs')).href);
    MODULES.revue = await import(pathToFileURL(join(CHAINE, 'revue-exigee.mjs')).href);
  }
  return MODULES;
}

function lireSessions(argv) {
  const i = argv.indexOf('--sessions');
  if (i === -1) return {};
  const fichier = argv.splice(i, 2)[1];
  let etats;
  try {
    etats = JSON.parse(readFileSync(fichier ?? '', 'utf8'));
  } catch (e) {
    return arreter(2, `--sessions : ${fichier} ne se lit pas en JSON (${e.message})`);
  }
  if (etats === null || typeof etats !== 'object' || Array.isArray(etats)) arreter(2, `--sessions : ${fichier} n'est pas un objet { <session>: vivante | morte | plafond | couple }`);
  for (const [id, etat] of Object.entries(etats)) {
    if (!ID.test(id)) arreter(2, `--sessions : « ${id} » n'est pas un identifiant de session`);
    if (!ETATS.includes(etat)) arreter(2, `--sessions : ${id} vaut « ${etat} », attendu ${ETATS.join(', ')}`);
  }
  return etats;
}
const option = (argv, nom) => {
  const i = argv.indexOf(nom);
  return i === -1 ? null : argv.splice(i, 2)[1] ?? arreter(2, `${nom} : une valeur est attendue`);
};

// La décision d'une PR (son JSON REST), avec les faits que la session à créer demande.
async function decision(json, sessions) {
  const { decision: d, verdict: v } = await modules();
  const pr = { n: json.number, base: json.base.ref, tete: json.head.sha, branche: json.head.ref, titre: json.title ?? '' };
  const tete = { pr: pr.n, base: pr.base, tete: pr.tete, branche: pr.branche };
  if (pr.base !== 'develop' && !/^sujet\/[A-Za-z0-9._-]+$/.test(pr.base)) return { ...tete, regle: null, geste: 'hors-regime', raison: 'base hors de la chaîne' };
  const cle = contrat(pr.base);
  if (cle === 'illisible') return { ...tete, regle: null, geste: 'contrat-illisible', raison: `clé relecture de origin/${pr.base}:.claude/chaine.json mal formée` };
  if (cle === null || !(Date.parse(json.created_at) > cle.depuis)) return { ...tete, regle: null, geste: 'hors-regime', raison: 'régime 7' };
  // Relecture suspendue sur la base (`relecture.mode`) : rien à distribuer, aucun commentaire lu ; la session qui livre
  // pose `à-fusionner` elle-même, le capitaine fusionne sans verdict.
  if (cle.suspendue) return { ...tete, regle: null, geste: 'hors-regime', raison: 'relecture suspendue' };
  const etiquettes = (json.labels ?? []).map((l) => l.name);
  const commun = { numero: pr.n, etiquettes, branche: pr.branche, tete: pr.tete, maintenant: horloge(), delaiMs: cle.delai * 60_000, sessions };
  // La file d'abord : hors d'elle, aucun commentaire n'est lu.
  const avant = d.decider({ ...commun, commentaires: [], exiges: 1, sensible: false });
  if (['hors-file', 'livraison', 'renvoi-du-capitaine'].includes(avant.raison)) return { ...tete, ...avant };
  const commentaires = lire(`${ROUTE}/issues/${pr.n}/comments?per_page=100`, { pages: true });
  try {
    const lue = liste(pr, json);
    if (lue.cause !== undefined) return { ...tete, ...illisible(d, commentaires, commun, lue) };
    // Les index générés que la base déclare (chemin littéral et `commande`, `lireBase` de revue-exigee.mjs, la liste que
    // C1 et le capitaine régénèrent) sortent du diff propre, pour toute base : une PR de documentation qui régénère un
    // index pour passer son hook pre-push ne dépasse pas son périmètre par lui (défaut relevé en exploitation).
    const generes = indexDispenses(await modules(), pr.base);
    const fichiers = sansIndex(lue.fichiers, generes);
    const faits = { sensible: sensible(fichiers, pr.base), exiges: exiges(fichiers, pr, simple(await modules(), cle, fichiers, pr)) };
    const memeContenu = {};
    // La raison de chaque calcul : la dernière ligne non vide de sa sortie d'erreur (la sortie standard est le mot du
    // verdict), pour la note de même contenu (A-224) ; la décision, pure, ne la reçoit pas.
    const raisons = {};
    for (const s of d.sommetsDesTours(commentaires)) {
      if (s === pr.tete) continue;
      const r = jouer('bash', [join(CHAINE, 'meme-contenu.sh'), s, pr.tete, pr.base]);
      sansOutil('meme-contenu.sh', r);
      memeContenu[s] = r.status === 0 ? true : r.status === 20 ? false : 'illisible';
      raisons[s] = (r.stderr ?? '').split('\n').map((l) => l.trim()).filter(Boolean).at(-1) ?? 'sans raison écrite';
    }
    const perimetre = faitsDuPerimetre(await modules(), pr, json, fichiers, commentaires, generes, cle.tailleDocumentation ?? null);
    // Le plafond de tours par type de PR (`relecture.plafondTours`) : `documentation` quand le diff propre n'exige pas la
    // revue (la définition du périmètre), `code` sinon, et pour des scripts posés d'avant, sans les faits du périmètre.
    const plafond = perimetre?.documentation === true ? cle.plafondTours.documentation : cle.plafondTours.code;
    const decide = d.decider({ ...commun, commentaires, exiges: faits.exiges, sensible: securite(await modules(), cle, faits.sensible, pr), memeContenu, plafond, ...(perimetre === undefined ? {} : { perimetre }) });
    const geste = decide.note === undefined ? decide : { ...decide, note: { ...decide.note, raison: raisons[decide.note.sommet] ?? 'sans raison écrite' } };
    const marques = d.lireMarques(commentaires, { tolerant: true });
    const demande = marques.demandes.at(-1) ?? { auteur: null, conducteur: null };
    const couple = faits.sensible || faits.exiges === 'illisible' || faits.exiges >= 2 ? cle.sensible : cle.ordinaire;
    // Pour `jouer` : la date de la marque la plus récente (`dernier`), que la pose d'une étiquette déjà là doit suivre.
    const marque = geste.geste === 'etiqueter' ? { marque: commentaires[marques.dernier]?.created_at ?? null } : {};
    // `faits` s'écrit après `...geste` et l'écrase : le champ `perimetre` du geste (un contrôle qui n'a pas joué) y est reporté.
    const pourquoi = geste.perimetre === undefined ? {} : { perimetre: geste.perimetre };
    return { ...tete, ...geste, ...marque, faits: { ...faits, modele: couple.modele, effort: couple.effort, auteur: demande.auteur, conducteur: demande.conducteur, ...pourquoi } };
  } catch (e) {
    if (e instanceof v.LectureIllisible) return { ...tete, regle: null, geste: 'pause', raison: `commentaires illisibles : ${e.message}` };
    throw e;
  }
}

// Les faits du périmètre (ticket perimetre-fige 2), ou `undefined` quand les scripts posés sont d'avant : `decider`
// rend alors ce qu'il rendait. Le delta : les fichiers du diff propre de la tête ou du sommet du dernier tour distribué
// dont le contenu diffère entre les deux sommets ; une fusion de la base dans la branche n'y entre pas.
function faitsDuPerimetre({ decision: d, verdict: v, revue: r }, pr, json, fichiers, commentaires, generes = [], taille = null) {
  if (typeof v.fichiersNommes !== 'function' || typeof r.exigeRevue !== 'function' || typeof r.lireBase !== 'function') return undefined;
  const faits = { documentation: !r.exigeRevue(fichiers, r.lireBase(`origin/${pr.base}`)), fichiers };
  // La taille (`relecture.tailleDocumentation`, P-79) : seulement quand la clé est posée ; au-delà, le découpage proposé.
  // Une version de `decision-relecteur.mjs` d'avant, qui ne lit pas `taille`, ne la reçoit pas.
  if (taille !== null && typeof d.ecrireTaille === 'function') {
    faits.taille = taille;
    if (faits.documentation && fichiers.length > taille) faits.decoupage = decoupage(pr, fichiers);
  }
  const { distributions } = d.lireMarques(commentaires, { tolerant: true });
  if (distributions.length === 0 || !faits.documentation || fichiers.length === 0) return faits;
  // Le sommet du dernier tour distribué : la première distribution du plus grand numéro.
  const dernier = Math.max(...distributions.map((x) => x.tour));
  const precedent = distributions.find((x) => x.tour === dernier).sommet;
  const avant = liste({ ...pr, tete: precedent }, json);
  if (avant.cause !== undefined) return { ...faits, delta: d.ILLISIBLE, cause: `diff propre du sommet ${precedent} : ${avant.cause}` };
  const change = git('-c', 'core.quotePath=false', 'diff', '--no-renames', '--name-only', precedent, pr.tete);
  if (change.status !== 0) return { ...faits, delta: d.ILLISIBLE, cause: `git diff ${precedent} ${pr.tete} : ${derniere(change)}` };
  const cle = (f) => r.cheminLu?.(f) ?? f;
  const propres = new Set([...fichiers, ...sansIndex(avant.fichiers, generes)].map(cle));
  return { ...faits, delta: change.stdout.split('\n').filter(Boolean).filter((f) => propres.has(cle(f))) };
}

// Un diff propre qui ne se lit pas : le geste `illisible` de la décision, avec sa cause propre (A-113, A-116) ; « rien »
// tant que la trace de cette cause est le plus récent des commentaires à marque et date de `relecture.delai` au plus.
function illisible(d, commentaires, commun, { cause, a }) {
  const marques = d.lireMarques(commentaires, { tolerant: true });
  const commentaire = `${d.TEXTE_ILLISIBLE}${cause}`;
  const signale = marques.illisibles.some((t) => t.rang > marques.dernier && t.texte.startsWith(commentaire) && commun.maintenant - Date.parse(t.date) <= commun.delaiMs);
  if (signale) return { regle: null, geste: 'rien', raison: 'illisible-signale' };
  const demande = marques.demandes.at(-1) ?? { auteur: null };
  const texte = `PR ${commun.numero} : lecture illisible : ${cause}`;
  const lignes = a === 'auteur' && demande.auteur !== null ? [{ a: 'auteur', session: demande.auteur, texte }] : [{ a: 'architecte', session: null, texte }];
  return { regle: null, geste: 'illisible', commentaire, lignes };
}

// Vrai quand la dernière pose de l'étiquette `nom` sur la PR `n` (ses événements, toutes pages) est plus récente que
// `marque` : `jouer` rejoue un passage qui l'a posée, ses lignes sont parties ou perdues avec lui (A-118). Faux quand
// elle est plus ancienne (une étiquette restée d'un tour d'avant, que l'auteur n'a pas retirée), à la même seconde,
// sans marque ou sans pose lue : dans le doute, la ligne part.
function poseeApres(n, nom, marque) {
  if (marque === null || !Number.isFinite(Date.parse(marque))) return false;
  const evenements = lire(`${ROUTE}/issues/${n}/events?per_page=100`, { pages: true });
  if (!Array.isArray(evenements)) arreter(5, `GitHub illisible (événements de la PR ${n})`);
  const pose = evenements.findLast((e) => e?.event === 'labeled' && typeof e.label?.name === 'string' && e.label.name.normalize('NFC') === nom);
  return pose !== undefined && Date.parse(pose.created_at) > Date.parse(marque);
}

const ecrire = (fonction, ...args) => {
  const r = github(fonction, ...args);
  if (r.status !== 0) arreter(7, `écriture refusée (${fonction} ${args[0]}) : ${(r.stderr || '').trim().split('\n').at(-1)}`);
};

// `ecarter <n> <id>` : le remède écrit d'un arbitrage abîmé (défaut relevé en exploitation : un tel commentaire rendait
// la PR illisible pour toujours). Le commentaire doit être un arbitrage que la lecture des marques dit presque à la
// forme ; l'arbitrage se réécrit d'abord dans un commentaire neuf. Écrit la marque `Marque écartée — …`, rien d'autre.
async function ecarter(argv) {
  const n = numero(argv[0]);
  const id = /^[1-9][0-9]*$/.test(argv[1] ?? '') ? argv[1] : arreter(2, "l'identifiant du commentaire à écarter est attendu");
  preparer();
  const { decision: d } = await modules();
  const commentaires = lire(`${ROUTE}/issues/${n}/comments?per_page=100`, { pages: true });
  const abime = d.lireMarques(commentaires, { tolerant: true }).presque.find((p) => String(p.id) === id && p.prefixe === 'Arbitrage —');
  if (!abime) arreter(2, `le commentaire ${id} de la PR ${n} n'est pas un arbitrage illisible : rien n'est écarté`);
  ecrire('commenter', String(n), d.ecrireMarqueEcartee(id));
  process.stdout.write(`PR ${n} : arbitrage ${id} écarté\n`);
}

async function passe() {
  preparer();
  const pulls = lire(`${ROUTE}/pulls?state=open&per_page=100`, { pages: true });
  for (const json of [...pulls].sort((a, b) => a.number - b.number)) process.stdout.write(`${JSON.stringify(await decision(json, {}))}\n`);
}

const numero = (texte) => (/^[1-9][0-9]*$/.test(texte ?? '') ? Number(texte) : arreter(2, 'un numéro de PR est attendu'));

async function jouerGeste(argv) {
  const sessions = lireSessions(argv);
  const n = numero(argv[0]);
  preparer();
  const json = lire(`${ROUTE}/pulls/${n}`);
  if (json.state !== 'open') arreter(3, `PR ${n} fermée : aucun geste`);
  const g = await decision(json, sessions);
  const avant = (json.labels ?? []).map((l) => l.name.normalize('NFC'));
  let joue = false;
  let lignes = g.lignes ?? [];
  if (g.geste === 'etiqueter' || g.geste === 'plafonner' || g.geste === 'perimetre') {
    // La nouvelle avant l'ancienne (A-84) : jamais une PR sans étiquette. Déjà posée après la marque la plus récente :
    // un passage rejoué, aucune ligne ne repart ; posée avant, une étiquette restée : ses lignes partent.
    // Un plafond ne rend pas de `marque` : son commentaire, celui que porte le geste (`Plafond — régime restreint — …`
    // au premier plafond d'une PR, `Plafond — décision attendue` ensuite), est neuf par construction, ses lignes partent
    // toujours, même sur une étiquette `à-reprendre` restée (le plafond ne se décide que sans commentaire de plafond
    // depuis la dernière décision).
    if (!avant.includes(g.poser)) ecrire('poser_label', String(n), g.poser);
    else if (poseeApres(n, g.poser, g.marque ?? null)) lignes = [];
    joue = true;
  }
  // Au plafond, après l'étiquette : un commentaire refusé laisse le plafond à décider de nouveau, ses lignes entières.
  if (g.geste === 'plafonner' || g.geste === 'perimetre' || g.geste === 'panne' || g.geste === 'illisible' || g.geste === 'signaler') {
    ecrire('commenter', String(n), g.commentaire);
    joue = true;
  }
  // La note de même contenu (A-224, A-239 (1)) : après la pose, avant le retrait. Refusée, la ligne JSON part d'abord,
  // ses lignes avec elle, puis la sortie 7 (A-240 (1)) : `à-relire` reste, le rejeu écrit la note sans renvoyer de
  // ligne (l'étiquette est posée après la marque la plus récente, la note n'en est pas une).
  if (g.note !== undefined) {
    const { decision: d } = await modules();
    try {
      ecrire('commenter', String(n), d.ecrireNote({ tete: g.tete, ...g.note }));
    } catch (e) {
      if (e instanceof Arret && e.code === 7) process.stdout.write(`${JSON.stringify({ ...g, joue: true, lignes })}\n`);
      throw e;
    }
    joue = true;
  }
  // La ligne de validation (P-79) : le tour est validé avec un nombre exigé autre que le dernier qu'il porte ; le
  // capitaine lit la plus récente. Après la pose, comme la note ; refusée, même suite que la note.
  if (g.validation !== undefined) {
    const { decision: d } = await modules();
    try {
      ecrire('commenter', String(n), d.ecrireValidation(g.validation));
    } catch (e) {
      if (e instanceof Arret && e.code === 7) process.stdout.write(`${JSON.stringify({ ...g, joue: true, lignes })}\n`);
      throw e;
    }
    joue = true;
  }
  for (const e of g.retirer ?? []) ecrire('retirer_label', String(n), e);
  process.stdout.write(`${JSON.stringify({ ...g, joue, lignes })}\n`);
}

async function distribuer(argv) {
  const sessions = lireSessions(argv);
  const sommet = option(argv, '--sommet') ?? arreter(2, '--sommet <sha> est attendu : le sommet que le geste nommait');
  const couple = option(argv, '--couple') ?? arreter(2, '--couple <modele>/<effort> est attendu : celui des sessions créées ou réemployées');
  const remplace = option(argv, '--remplace');
  if (remplace !== null) {
    if (!ID.test(remplace)) arreter(2, '--remplace : un identifiant de session est attendu');
    sessions[remplace] ??= 'morte';
  }
  const n = numero(argv[0]);
  const ids = argv.slice(1);
  if (ids.some((s) => !ID.test(s)) || new Set(ids).size !== ids.length) arreter(2, 'des identifiants de session distincts sont attendus');
  preparer();
  const { decision: d } = await modules();
  const json = lire(`${ROUTE}/pulls/${n}`);
  if (json.state !== 'open') arreter(3, `PR ${n} fermée : aucune distribution écrite`);
  const g = await decision(json, sessions);
  const attendu = { distribuer: g.nombre, completer: g.manque, remplacer: 1, reecrire: 0 }[g.geste];
  if (attendu === undefined) arreter(3, `PR ${n} : le geste est maintenant « ${g.geste} » : aucune distribution écrite`);
  if (g.sommet !== sommet) arreter(3, `PR ${n} : le sommet est maintenant ${g.sommet} : aucune distribution écrite`);
  const voulu = `${g.faits.modele}/${g.faits.effort}`;
  if (couple !== voulu) arreter(3, `PR ${n} : le couple est maintenant ${voulu}, pas ${couple} : aucune distribution écrite`);
  if (ids.length !== attendu) arreter(2, `PR ${n} : ${g.geste} attend ${attendu} session(s), ${ids.length} reçue(s)`);
  if (g.geste !== 'distribuer' && ids.some((s) => g.sessions.includes(s))) arreter(2, `PR ${n} : une session ajoutée est déjà du tour`);
  // Une session neuve à chaque tour : celles de `archiver` ne se réemploient pas, les sessions du tour clos en règle 6, et en
  // règle 4, sur une PR qui exige deux relectures, celle qui a validé au tour refusé (spec second-avis, A-13).
  if (g.geste === 'distribuer' && ids.some((s) => (g.archiver ?? []).includes(s))) arreter(2, `PR ${n} : une session du tour clos ne relit pas le tour neuf`);
  const forme = {
    // La mention du geste (`après arbitrage, non compté` ou `après décision finale, non compté` en règle 4) ; une décision
    // posée d'avant qui ne la rendrait pas : celle de l'arbitrage en règle 4.
    distribuer: () => ({ sessions: ids, mention: g.mention ?? (g.regle === 4 ? d.MENTION_ARBITRAGE : null), cible: null }),
    completer: () => ({ sessions: [...g.sessions, ...ids], mention: 'complète', cible: null }),
    remplacer: () => ({ sessions: g.sessions.map((s) => (s === g.session ? ids[0] : s)), mention: 'remplace', cible: g.session }),
    reecrire: () => ({ sessions: g.sessions, mention: 'relance', cible: g.session }),
  }[g.geste]();
  // La mention ` (double)` : à la demande du geste d'une PR qui exige deux relectures (spec second-avis, A-14). Puis
  // ` — exigés <n>`, le nombre de verdicts validés que ce calcul exige pour ce sommet : le capitaine le lit au lieu de le
  // recalculer (une seule source, 9.37.0). Un `exigesEcrits` absent (scripts posés d'avant) : la distribution d'avant.
  const exiges = typeof d.exigesEcrits === 'function' && Number.isSafeInteger(g.faits.exiges) ? { exiges: g.faits.exiges } : {};
  const texte = d.ecrireDistribution({ tour: g.tour, sommet: g.sommet, ...forme, double: g.double === true, ...exiges });
  ecrire('commenter', String(n), texte);
  process.stdout.write(`${JSON.stringify({ pr: n, geste: g.geste, tour: g.tour, sommet: g.sommet, sessions: forme.sessions, distribution: texte, faits: g.faits })}\n`);
}

// La clé d'une ligne de `passe` : `<n>:<geste>:<règle>:<tête>`, `—` pour une règle nulle, `*` pour la tête de
// `contrat-illisible`, dont la cause est la base.
const cleDe = (g) => `${g.pr}:${g.geste}:${g.regle ?? '—'}:${g.geste === 'contrat-illisible' ? '*' : g.tete}`;
const FORME_CLE = /^([1-9][0-9]*):([a-z][a-z-]*):([1-9][0-9]*|—):([0-9a-f]{40}|\*)$/;
// `--taire` : une clé par PR, dans l'ordre reçu (une table numéro → clé). Toute autre forme sort en 2 (A-225).
function lireSourdines(texte) {
  const taire = new Map();
  for (const cle of texte.split(',').filter(Boolean)) {
    const m = FORME_CLE.exec(cle);
    if (m === null) arreter(2, `--taire : « ${cle} » n'est pas une clé <n>:<geste>:<règle>:<tête>, recopiée de la ligne de passe`);
    if ((m[4] === '*') !== (m[2] === 'contrat-illisible')) arreter(2, `--taire : « ${cle} » : la tête \`*\` est celle de contrat-illisible, et d'elle seule`);
    const pr = Number(m[1]);
    if (taire.has(pr)) arreter(2, `--taire : deux clés pour la PR ${pr}`);
    taire.set(pr, cle);
  }
  return taire;
}

function veille(argv) {
  const lireOption = (nom, defaut) => {
    const i = argv.indexOf(nom);
    return i === -1 ? defaut : argv[i + 1];
  };
  const pause = Number(lireOption('--pause', '120'));
  const duree = Number(lireOption('--duree', '25'));
  const sondes = Number(lireOption('--sondes', 'Infinity'));
  const taire = lireSourdines(String(lireOption('--taire', '')));
  const sourdines = () => `SOURDINES ${taire.size === 0 ? 'aucune' : [...taire.values()].join(',')}\n`;
  const differee = argv.includes('--attendre');
  if (![pause, duree].every((x) => Number.isFinite(x) && x >= 0)) arreter(2, '--pause et --duree : des nombres');
  const fin = Date.now() + duree * 60_000;
  const attendre = (s) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, s * 1000);
  for (let k = 0; k < sondes && Date.now() <= fin; k++) {
    // Jamais une pause qui finirait après la durée : la veille finit sous le plafond de l'outil Bash (A-180). Avec
    // `--attendre`, la première passe aussi vient après une pause : rejouer au réveil suivant, pas tout de suite.
    if (k > 0 || differee) {
      if (Date.now() + pause * 1000 > fin) break;
      attendre(pause);
    }
    const r = jouer(process.execPath, [ICI, 'passe']);
    // Ce que la passe écrit sur sa sortie d'erreur (une installation en échec) va au journal de la veille, même quand
    // GitHub la fait ensuite sortir en 5 : le témoin dit « echec », l'installation ne se retentera pas.
    if ((r.status === 0 || r.status === 5) && r.stderr) process.stderr.write(r.stderr);
    if (r.status === 5) {
      process.stdout.write(`PAUSE GitHub illisible : ${(r.stderr || '').trim().split('\n').at(-1)}\n`);
      continue;
    }
    if (r.status !== 0) {
      process.stdout.write(`${(r.stderr || '').trim()}\nVEILLE ARRÊTÉE sortie ${r.status}\n${sourdines()}`);
      process.exit(r.status ?? 1);
    }
    const lignes = r.stdout.split('\n').filter(Boolean).map((l) => JSON.parse(l));
    // La levée : la PR absente de la passe, à `rien` ou `hors-regime`, ou sous une autre clé ; `pause` garde.
    for (const [pr, cle] of taire) {
      const g = lignes.find((x) => x.pr === pr);
      if (g === undefined || g.geste === 'rien' || g.geste === 'hors-regime') taire.delete(pr);
      else if (g.geste !== 'pause' && cleDe(g) !== cle) taire.delete(pr);
    }
    const aJouer = lignes.filter((g) => !['rien', 'hors-regime', 'pause'].includes(g.geste) && !taire.has(g.pr));
    if (aJouer.length > 0) {
      process.stdout.write(`VEILLE GESTE\n${aJouer.map((g) => `GESTE ${g.pr} ${g.geste} règle ${g.regle ?? '—'}`).join('\n')}\n${sourdines()}`);
      return;
    }
  }
  process.stdout.write(`VEILLE FINIE\n${sourdines()}`);
}

/** Vrai quand ce fichier est lancé en ligne de commande : lien symbolique, chemin à espace ou à accent, `--preserve-symlinks-main` compris. */
function estPointEntree() {
  try {
    return realpathSync(ICI) === realpathSync(process.argv[1]);
  } catch {
    return false;
  }
}

// Le verrou du dossier : la sous-commande se relance sous `flock`, qui attend 300 secondes au plus (sortie 9 sinon). La
// veille ne le prend pas : chaque passe qu'elle lance le prend, et un geste du modèle attend la fin de la passe en cours.
function sousVerrou(argv) {
  if (process.env.RELECTEUR_VERROU) return null;
  const dossierGit = spawnSync('git', ['rev-parse', '--absolute-git-dir'], { cwd: DOSSIER, encoding: 'utf8' });
  if (dossierGit.status !== 0) arreter(6, 'le dossier courant n\'est pas un dépôt git');
  if (spawnSync('flock', ['-V']).error) arreter(6, 'flock (util-linux) est requis');
  const verrou = join(dossierGit.stdout.trim(), 'relecteur.verrou');
  const r = spawnSync('flock', ['-w', '300', '-E', '9', verrou, process.execPath, ICI, ...argv], { cwd: DOSSIER, stdio: 'inherit', env: { ...process.env, RELECTEUR_VERROU: verrou } });
  if (r.status === 9) process.stderr.write('relecteur : le dossier est tenu par une autre sous-commande depuis 300 secondes\n');
  return r.status ?? 1;
}

const [sous, ...reste] = process.argv.slice(2);
if (estPointEntree()) {
  try {
    if (['passe', 'jouer', 'distribuer', 'ecarter'].includes(sous)) {
      const code = sousVerrou(process.argv.slice(2));
      if (code !== null) process.exit(code);
    }
    if (sous === 'passe') await passe();
    else if (sous === 'jouer') await jouerGeste(reste);
    else if (sous === 'distribuer') await distribuer(reste);
    else if (sous === 'ecarter') await ecarter(reste);
    else if (sous === 'veille') veille(reste);
    else arreter(2, 'usage : relecteur.mjs passe | jouer <n> [--sessions <fichier>] | ecarter <n> <commentaire> | distribuer <n> --sommet <sha> --couple <modele>/<effort> [--remplace <id>] [<session>…] [--sessions <fichier>] | veille [--pause <s>] [--duree <min>] [--taire <n>:<geste>:<règle>:<tête>,…] [--sondes <k>] [--attendre]');
  } catch (e) {
    if (!(e instanceof Arret)) throw e;
    process.stderr.write(`relecteur : ${e.message}\n`);
    process.exit(e.code);
  }
}
