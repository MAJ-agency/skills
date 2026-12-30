#!/usr/bin/env node
// =============================================================================
// Périmètre d'un pipeline CircleCI (job `perimetre` de .circleci/config.yml) ou d'un run GitHub Actions (première
// étape de chaque job de .github/workflows/ci.yml et pr-titre.yml), skill socle-chaine-de-production, ADR « CI sur
// CircleCI ou GitHub Actions » : ce que la CI vérifie, écrit dans un JSON que les jobs lisent (commande `sauter-si`
// sous CircleCI, `if:` d'étape sous Actions). Sous Actions, voir `executerActions` plus bas.
//
// Un job exclu du pipeline ne publie AUCUN statut sur GitHub : les jobs tournent donc toujours, lisent ce
// fichier et s'arrêtent d'eux-mêmes, verts, quand ils n'ont rien à vérifier.
//
// Un vert prouve une vérification. L'organisation CircleCI est de type OAuth : chaque push crée un pipeline,
// qui ne sait rien de la PR ; ouvrir une PR ou la sortir du brouillon n'en crée aucun. La PR (numéro, base,
// brouillon) est lue dans l'API GitHub à partir de la branche, par un jeton en lecture seule
// (GITHUB_TOKEN_LECTURE, contexte CircleCI `<dépôt>-github-lecture`). Décision (`verdict`) :
//   - push sur develop, main ou staging : arrêt vert si le commit est déjà vérifié par sa PR
//     (scripts/ci/comparer-fusion.mjs), sinon tout est vérifié ; sur develop, tout aussi quand `ci.apresFusionDevelop`
//     vaut `tout`. Un pipeline lancé à la main (`api`, sous CircleCI) vérifie tout ;
//   - PR prête vers develop, main, staging ou `sujet/…` : vérifiée contre sa base ;
//   - PR en brouillon : arrêt vert immédiat, rien n'est vérifié (décision du produit du 2026-12-08, P-79 : ce vert ne
//     prouve rien et n'est jamais lu comme une preuve, le capitaine refuse un brouillon et GitHub n'en fusionne aucun ;
//     seul un pipeline déclenché par l'API, `api`, la vérifie ; la sortie du brouillon par le capitaine lance le pipeline
//     de la PR, par le déclencheur du projet ou par `relancer-circleci.yml`, jamais par un geste du capitaine) ; seuls les
//     jobs que nomme `ci.brouillon` jouent quand même, dans les mêmes cas que sur la PR prête ;
//   - branche sans PR : la PR est relue pendant au plus 3 minutes (`lirePr`) ; toujours aucune : ROUGE ;
//   - branche `sujet/…` ou `livraison/…` sans PR : vérifiée contre develop, sans attendre ;
//   - PR vers une autre base : arrêt vert (`pret` faux), seul vert sans vérification.
// Rouge, le script écrit quand même le JSON, puis sort en 1 : les autres jobs ne démarrent pas.
// Aucune valeur `pipeline.event.github.*` n'est interpolée dans une commande (gate circleci-durcie).
//
// Réglages : la clé `ci` de .claude/chaine.json (`REGLAGES_CI`, contrôlée par scripts/verify/ci.mjs, `check:ci`). Ce
// script y lit `testDb`, `brouillon` et `apresFusionDevelop`, et `prePush` pour le hook. Sans la clé, ou sans un réglage, son défaut.
//
// Écrit SORTIE : { evenement, pr, base, base_sha, tete_sha, de, a, hors, pret, brouillon, code, doc, titre, corps, notes[] }
//   - pret  : la PR ou le push se vérifie ; faux sur un brouillon ;
//   - brouillon : les jobs de `ci.brouillon` qui jouent sur ce brouillon, [] ailleurs. Sous CircleCI, `sauter-si` y
//     cherche CIRCLE_JOB ; sous Actions, chaque job joue ce script, qui rend `pret` vrai au job (GITHUB_JOB) de la liste ;
//   - corps : le corps de la PR vérifiée ('' sans PR ou sans corps), que lit scripts/verify/cas-criticite.mjs ;
//   - code  : autre chose que de la documentation seule (`test-db`) ;
//   - doc   : documentation seule (`pnpm check` en CHECK_DOC_SEULE=1 dans `qualite`),
//             d'après le classement de scripts/chemins-documentation.json, lu par `classer` du module
//             scripts/verify/documentation-seule.mjs (skill documentation-seule) : une seule définition pour le pre-push,
//             check.mjs et la CI. Module absent (dépôt non reposé) : aucun diff n'est de la documentation seule ;
//   - evenement, base : `pr`, le job qui joue `check:bancs` pose CHECK_BASE=origin/<base> ; `push`, jamais, et tout joue ;
//   - titre : une PR lue vers develop ou un sujet (job `pr-titre`).
// S'y ajoute un drapeau par job lourd de scripts/ci/jobs.json (`api` pour `test-db` dans le gabarit) : un job lourd
// ne tourne que si le diff touche un de ses chemins (`jobsLourds`), sauf vers main ou staging, où tout joue. Ce fichier est de la donnée propre au projet ; la
// fiche .claude/rules/perimetre-ci.md dit comment le tenir, et `node scripts/ci/perimetre.mjs --verifier` (gate
// `check:perimetre`) refuse un dossier de apps/ ou packages/ qu'il ne classe pas.
// `node scripts/ci/perimetre.mjs --pre-push [<base>]` : `test-db` si le diff de la branche le ferait jouer sur une PR
// vers develop, rien sinon ; lu par le hook .husky/pre-push quand `ci.prePush` vaut `qualite+test-db`.
//
// Environnement : CIRCLE_BRANCH, CIRCLE_SHA1, EVENEMENT (`pipeline.event.name` : push, pull_request, api
// pour un déclenchement à la main), CIRCLE_PROJECT_USERNAME et CIRCLE_PROJECT_REPONAME (ou DEPOT,
// propriétaire/dépôt, ou le remote `origin`), GITHUB_TOKEN_LECTURE, GITHUB_API_URL (facultatif).
// Sous GitHub Actions (GITHUB_ACTIONS=true) : GITHUB_EVENT_NAME, GITHUB_EVENT_PATH (la PR, sa base, son sommet, son
// brouillon), GITHUB_SHA, GITHUB_REF_NAME, GITHUB_OUTPUT ; ni API, ni jeton, ni fetch sur une PR (`executerActions`) ; à
// un push, la comparaison lit l'API par GITHUB_TOKEN_LECTURE, le jeton du run. Le JSON va à
// SORTIE_ACTIONS, et `pret`, `code`, `doc`, `titre` et les drapeaux des jobs lourds dans GITHUB_OUTPUT.
// Sorties : 0 vérifié ou arrêt vert · 1 rouge (rien ne serait vérifié, ou lecture impossible).
// =============================================================================
import { execFileSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RACINE = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

/**
 * `classer` du module du skill `documentation-seule` : posé à côté (`scripts/verify/`), sinon celui du plugin (les bancs
 * du plugin). Absent des deux : null, et aucun diff n'est de la documentation seule (contrôle complet).
 */
const MODULE_DOCUMENTATION_SEULE = [
  join(RACINE, 'scripts/verify/documentation-seule.mjs'),
  fileURLToPath(new URL('../../../../../monorepo/documentation-seule/references/scripts/verify/documentation-seule.mjs', import.meta.url)),
].find((c) => existsSync(c));
const documentationSeule = MODULE_DOCUMENTATION_SEULE ? await import(pathToFileURL(MODULE_DOCUMENTATION_SEULE).href).catch(() => null) : null;
const classer = typeof documentationSeule?.classer === 'function' ? documentationSeule.classer : null;

/**
 * Lue comme du texte par ce même module : elle annonce que `jobArrete` compte les tests des scripts installés
 * (`check:bancs`) que la PR a pu sauter. Sans cette ligne, `scripts/verify/jouer-les-bancs.mjs` les joue toujours.
 */
export const BANCS_SI_TOUCHES = true;
/** La décision de `check:bancs` ; module absent ou d'avant cette règle : ces tests jouent toujours, rien n'est sauté. */
const bancsSautes = (cas) => typeof documentationSeule?.deciderLesBancs === 'function' && !documentationSeule.deciderLesBancs(cas).joue;

/** Les réglages de la clé `ci` de .claude/chaine.json, avec leurs valeurs par défaut. */
export const REGLAGES_CI = Object.freeze({ prePush: 'qualite', brouillon: Object.freeze([]), testDb: 'si-concerne', apresFusionDevelop: 'comparer' });
/** Les valeurs admises des réglages qui en ont une liste fermée ; toutes ne font qu'ajouter des contrôles. */
export const VALEURS_CI = Object.freeze({
  prePush: ['qualite', 'qualite+test-db'],
  testDb: ['si-concerne', 'toujours'],
  apresFusionDevelop: ['comparer', 'tout'],
});

/**
 * Les réglages lus dans la clé `ci`, défauts compris. Une valeur illisible fait jouer plus, jamais moins : `testDb` hors
 * de ses valeurs vaut `toujours`, `apresFusionDevelop` hors des siennes vaut `tout` ; `check:ci` la refuse.
 */
export function reglagesCi(ci) {
  const lu = ci && typeof ci === 'object' && !Array.isArray(ci) ? ci : {};
  const testDb = lu.testDb ?? REGLAGES_CI.testDb;
  const apres = lu.apresFusionDevelop === undefined ? REGLAGES_CI.apresFusionDevelop : lu.apresFusionDevelop;
  return {
    testDb: VALEURS_CI.testDb.includes(testDb) ? testDb : 'toujours',
    brouillon: Array.isArray(lu.brouillon) ? lu.brouillon.filter((j) => typeof j === 'string') : [],
    apresFusionDevelop: VALEURS_CI.apresFusionDevelop.includes(apres) ? apres : 'tout',
  };
}

/** Chemin fixe du JSON écrit, persisté par le job `perimetre` (racine /tmp/espace-sortie). */
export const SORTIE = '/tmp/espace-sortie/ci/perimetre.json';
/** Sous Actions, le JSON est écrit là où les jobs le lisent : chaque job joue le périmètre lui-même. */
export const SORTIE_ACTIONS = '/tmp/espace/ci/perimetre.json';
/** Relecture de la PR d'une branche qui n'en a pas encore : au plus 3 minutes, toutes les 15 s. */
export const ATTENTE_MS = 180_000;
export const PAS_MS = 15_000;
/** Un appel de la comparaison qui ne répond pas dans ce délai fait jouer tout. */
const DELAI_API_MS = 30_000;
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
export const NOTE_SANS_PR = 'aucune PR : pousser après l’ouverture de la PR';
/** Un brouillon : arrêt vert, rien n'est vérifié ; ce vert ne prouve rien (P-79). */
export const NOTE_BROUILLON = (n) =>
  `PR #${n} en brouillon : arrêt immédiat, rien n'est vérifié. Ce vert ne prouve rien : le capitaine refuse un brouillon et GitHub n'en fusionne aucun. Le capitaine la sort du brouillon à sa validation, puis la CI la vérifie.`;

/** Un brouillon dont certains jobs jouent (`ci.brouillon`) ; le vert des autres ne prouve rien. */
export const NOTE_BROUILLON_JOBS = (n, jobs) =>
  `PR #${n} en brouillon : seuls jouent ${jobs.join(', ')} (\`ci.brouillon\` de .claude/chaine.json). Le vert des autres jobs ne prouve rien : la CI complète tourne à la sortie du brouillon.`;

/**
 * Diff de documentation seule : le classement du module `documentation-seule` (règle 1 de son en-tête). Une liste vide,
 * une liste absente ou un module absent ne sont jamais de la documentation seule.
 */
const estDocumentation = (fichiers, chemins) => classer !== null && !!chemins && classer(fichiers, chemins) === 'documentation';

/** Ce que les jobs vérifient d'un diff. Un diff vide ou illisible, ou sans liste, vérifie tout. */
export function decider(fichiers, chemins) {
  if (fichiers.length === 0) return { code: true, doc: false, note: 'Diff vide ou illisible : contrôle complet.' };
  const doc = estDocumentation(fichiers, chemins);
  return { code: !doc, doc, note: `${fichiers.length} fichier(s) modifié(s) ; documentation seule : ${doc}` };
}

/** Les drapeaux sans scripts/ci/jobs.json lisible : `api` (job `test-db`) suit `code`, comme avant ce fichier. */
export const DRAPEAUX_PAR_DEFAUT = ['api'];
/** Le drapeau du job `test-db`, que `ci.testDb` à `toujours` rend vrai. */
export const DRAPEAU_TEST_DB = 'api';
/** Un nom de drapeau : une clé du JSON du périmètre, et un nom de sortie d'étape sous Actions. */
export const NOM_DRAPEAU = /^[a-z][a-z0-9_]*$/;
/** Les branches de promotion : une PR qui les vise et un push qui y entre vérifient tout. */
export const PROMOTION = ['main', 'staging'];
const RESERVES = new Set(['evenement', 'pr', 'base', 'base_sha', 'tete_sha', 'de', 'a', 'hors', 'pret', 'brouillon', 'code', 'doc', 'titre', 'corps', 'notes']);

/** Les défauts de scripts/ci/jobs.json, une phrase chacun ; aucun : le fichier est utilisable. */
export function defautsJobs(jobs) {
  const liste = (v) => Array.isArray(v) && v.every((p) => typeof p === 'string' && p.length > 0);
  if (!jobs || typeof jobs !== 'object' || !jobs.drapeaux || typeof jobs.drapeaux !== 'object')
    return ['scripts/ci/jobs.json : objet `drapeaux` absent.'];
  const d = [];
  for (const [nom, chemins] of Object.entries(jobs.drapeaux)) {
    if (!NOM_DRAPEAU.test(nom) || RESERVES.has(nom)) d.push(`drapeau ${JSON.stringify(nom)} : nom refusé (minuscules, chiffres, _ ; pas une clé du périmètre).`);
    if (!liste(chemins) || chemins.length === 0) d.push(`drapeau ${JSON.stringify(nom)} : liste de chemins vide ou mal formée.`);
  }
  if (Object.keys(jobs.drapeaux).length === 0) d.push('scripts/ci/jobs.json : aucun drapeau.');
  if (!liste(jobs.sansJobLourd ?? [])) d.push('scripts/ci/jobs.json : `sansJobLourd` doit être une liste de chemins.');
  return d;
}

/**
 * Les drapeaux des jobs lourds d'un diff. Tous vrais vers une branche de promotion et à un push (`tout`), et quand le
 * doute existe : diff vide, fichier de jobs absent ou défectueux, ou un fichier qui n'est ni de la
 * documentation, ni sous un chemin d'un drapeau, ni sous `sansJobLourd` (garde-fou : un dossier inconnu joue tout).
 * Tous faux sur de la documentation seule. Sinon, un drapeau est vrai si un fichier est sous un de ses chemins ; celui
 * de `test-db` l'est toujours avec `testDb` à `toujours`.
 */
export function jobsLourds(fichiers, { code }, { jobs, chemins, tout = false, testDb = REGLAGES_CI.testDb } = {}) {
  const valide = jobs && defautsJobs(jobs).length === 0;
  const noms = valide ? Object.keys(jobs.drapeaux) : DRAPEAUX_PAR_DEFAUT;
  const tous = (v, note) => ({ drapeaux: Object.fromEntries(noms.map((n) => [n, v])), note });
  if (!code) return tous(false, 'Jobs lourds : aucun (rien à vérifier, ou documentation seule).');
  if (!valide) return tous(true, 'Jobs lourds : tous (scripts/ci/jobs.json absent ou défectueux).');
  if (tout) return tous(true, 'Jobs lourds : tous (PR vers main ou staging, ou push).');
  if (fichiers.length === 0) return tous(true, 'Jobs lourds : tous (diff vide ou illisible).');
  const sous = (f, prefixes) => prefixes.some((p) => f.startsWith(p));
  const lourds = Object.values(jobs.drapeaux).flat();
  const inconnus = fichiers.filter(
    (f) => !estDocumentation([f], chemins) && !sous(f, lourds) && !sous(f, jobs.sansJobLourd ?? []),
  );
  if (inconnus.length > 0) return tous(true, `Jobs lourds : tous (${inconnus.length} fichier(s) hors des chemins classés, dont ${inconnus[0]}).`);
  const drapeaux = Object.fromEntries(noms.map((n) => [n, fichiers.some((f) => sous(f, jobs.drapeaux[n]))]));
  if (testDb === 'toujours' && DRAPEAU_TEST_DB in drapeaux) drapeaux[DRAPEAU_TEST_DB] = true;
  const actifs = noms.filter((n) => drapeaux[n]);
  return { drapeaux, note: `Jobs lourds : ${actifs.length ? actifs.join(', ') : 'aucun'} (d'après scripts/ci/jobs.json${testDb === 'toujours' ? ' et `ci.testDb` : toujours' : ''}).` };
}

/** Les dossiers de apps/ et packages/ qu'aucun chemin de scripts/ci/jobs.json ne classe (gate `check:perimetre`). */
export function nonClasses(dossiers, jobs) {
  const classes = [...Object.values(jobs.drapeaux).flat(), ...(jobs.sansJobLourd ?? [])];
  return dossiers.filter((d) => !classes.some((p) => `${d}/`.startsWith(p) || p.startsWith(`${d}/`)));
}

const integreOuLivre = (branche) => branche === 'develop' || PROMOTION.includes(branche);

/** `push` pour develop, main ou staging hors événement de PR (fusion, ou pipeline lancé à la main), `pr` sinon. */
export function mode(evenement, branche) {
  if (evenement === 'pull_request') return 'pr';
  return integreOuLivre(branche) ? 'push' : 'pr';
}

/** Base d'une PR que la CI vérifie : develop, main, staging, un sujet. */
export function baseVerifiee(base) {
  return integreOuLivre(base) || base.startsWith('sujet/');
}

/** Une branche du capitaine (`sujet/…`, `livraison/…`) : sans PR, vérifiée contre develop, sans attendre. */
export function brancheDuCapitaine(branche) {
  return /^(sujet|livraison)\/./.test(branche);
}

/**
 * La décision sur la PR lue. `{ etat: 'verifier', base, pr }`, `{ etat: 'rouge', note }` ou
 * `{ etat: 'arret', note }`. Un brouillon s'arrête vert, sans vérification ; un pipeline déclenché par l'API (`manuel` :
 * `relancer-circleci.yml` à la sortie du brouillon, ou un lancement à la main) le vérifie, et les jobs de `brouillon`
 * (`ci.brouillon`) y jouent : `etat` vaut alors `brouillon`.
 */
export function verdict(pr, branche, manuel, brouillon = []) {
  if (!pr) {
    if (brancheDuCapitaine(branche))
      return { etat: 'verifier', base: 'develop', pr: null, note: `Branche ${branche} sans PR : vérifiée contre develop.` };
    return { etat: 'rouge', note: `Branche ${branche} : ${NOTE_SANS_PR} (aucun pipeline ne part à son ouverture).` };
  }
  const enBrouillon = pr.draft && !manuel;
  if (enBrouillon && brouillon.length === 0)
    return { etat: 'arret', note: NOTE_BROUILLON(pr.number) };
  if (!baseVerifiee(pr.base.ref))
    return { etat: 'arret', note: `PR #${pr.number} vers ${pr.base.ref} : base hors develop, main, staging et sujet/, rien à vérifier.` };
  if (enBrouillon) return { etat: 'brouillon', base: pr.base.ref, pr, note: NOTE_BROUILLON_JOBS(pr.number, brouillon) };
  return { etat: 'verifier', base: pr.base.ref, pr, note: `PR #${pr.number} vers ${pr.base.ref}.` };
}

/**
 * La PR ouverte de la branche, relue jusqu'à `delai` ms quand il n'y en a pas (sauf branche du capitaine).
 * `chercher` rend la PR ou null ; `attendre(ms)` rend une promesse : les deux sont injectés (tests).
 */
export async function lirePr({ branche, chercher, attendre, delai = ATTENTE_MS, pas = PAS_MS }) {
  let pr = await chercher();
  if (pr || brancheDuCapitaine(branche)) return pr;
  for (let ecoule = 0; ecoule < delai; ecoule += pas) {
    await attendre(Math.min(pas, delai - ecoule));
    pr = await chercher();
    if (pr) return pr;
  }
  return null;
}

const git = (...args) => execFileSync('git', args, { cwd: RACINE, encoding: 'utf8' }).trim();

/** `propriétaire/dépôt` : DEPOT, sinon les variables du projet CircleCI, sinon le remote `origin`. */
export function depot(env = process.env, remote = () => git('remote', 'get-url', 'origin')) {
  if (env.DEPOT) return env.DEPOT;
  if (env.CIRCLE_PROJECT_USERNAME && env.CIRCLE_PROJECT_REPONAME) return `${env.CIRCLE_PROJECT_USERNAME}/${env.CIRCLE_PROJECT_REPONAME}`;
  const m = remote().match(/github\.com[:/]([^/]+\/[^/]+?)(?:\.git)?$/);
  if (!m) throw new Error('dépôt GitHub introuvable : poser DEPOT=propriétaire/dépôt');
  return m[1];
}

/** Lecture de l'API GitHub par le jeton en lecture ; `chemin` relatif au dépôt. */
/** Un dépôt à la forme `propriétaire/dépôt` (lettres, chiffres, `.`, `_`, `-`, jamais `.` ni `..` seuls) : rien d'autre n'entre dans une URL. */
export const DEPOT_VALIDE = /^(?!\.\.?\/)[A-Za-z0-9_.-]+\/(?!\.\.?$)[A-Za-z0-9_.-]+$/;

/**
 * Lecture de l'API GitHub par le jeton en lecture ; `chemin` relatif au dépôt, bâti par l'appelant sur des valeurs
 * validées (numéro entier, branche encodée). L'hôte est api.github.com, ou GITHUB_API_URL (bancs) ; le dépôt est validé.
 */
export async function github(chemin, env = process.env) {
  return (await pageGithub(chemin, env)).corps;
}

/** Une page de l'API : `{ corps, suite }`, `suite` vrai si GitHub en annonce une autre. `signal` borne l'attente. */
async function pageGithub(chemin, env, signal) {
  const jeton = env.GITHUB_TOKEN_LECTURE;
  if (!jeton) throw new Error('GITHUB_TOKEN_LECTURE absent : le job doit porter le contexte <dépôt>-github-lecture');
  const d = depot(env);
  if (!DEPOT_VALIDE.test(d)) throw new Error(`dépôt mal formé : ${JSON.stringify(d)} (propriétaire/dépôt attendu)`);
  const r = await fetch(`${env.GITHUB_API_URL || 'https://api.github.com'}/repos/${d}/${chemin}`, {
    headers: { authorization: `Bearer ${jeton}`, accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28' },
    signal,
  });
  if (!r.ok) throw new Error(`API GitHub ${chemin} : ${r.status}`);
  return { corps: await r.json(), suite: /rel="next"/.test(r.headers.get('link') ?? '') };
}

function lireJobs() {
  try {
    return JSON.parse(readFileSync(join(RACINE, 'scripts/ci/jobs.json'), 'utf8'));
  } catch {
    return undefined; // fichier absent ou illisible : tous les jobs lourds tournent
  }
}

/** Le gate `check:perimetre` : scripts/ci/jobs.json bien formé, et chaque dossier de apps/ et packages/ classé. */
function verifier() {
  const jobs = lireJobs();
  if (jobs === undefined) return ['scripts/ci/jobs.json absent ou illisible : le reposer depuis le gabarit du socle de la chaîne.'];
  const defauts = defautsJobs(jobs);
  if (defauts.length) return defauts;
  const dossiers = ['apps', 'packages'].flatMap((racine) => {
    try {
      return readdirSync(join(RACINE, racine), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => `${racine}/${e.name}`);
    } catch {
      return [];
    }
  });
  return nonClasses(dossiers, jobs).map(
    (d) => `${d} : classé nulle part dans scripts/ci/jobs.json. L'ajouter sous le drapeau des jobs lourds qu'il exige, ou sous \`sansJobLourd\` (fiche .claude/rules/perimetre-ci.md).`,
  );
}

/** La clé `ci` de .claude/chaine.json ; contrat absent : les défauts ; illisible : `testDb` vaut `toujours`, `apresFusionDevelop` vaut `tout`. */
export function lireCi(racine = RACINE) {
  let texte;
  try {
    texte = readFileSync(join(racine, '.claude/chaine.json'), 'utf8');
  } catch {
    return undefined;
  }
  try {
    return JSON.parse(texte)?.ci;
  } catch {
    return { testDb: 'illisible', apresFusionDevelop: 'illisible' };
  }
}

/**
 * `ci.prePush` à `qualite+test-db` : le hook joue-t-il `test-db` ? Oui dans les cas d'une PR vers develop : le diff
 * touche un chemin du drapeau `api`, ou le doute existe ; jamais pour de la documentation seule.
 */
export function testDbAuPrePush({ fichiers, chemins, jobs, ci }) {
  const { testDb } = reglagesCi(ci);
  const { drapeaux } = jobsLourds(fichiers, decider(fichiers, chemins), { jobs, chemins, testDb });
  return drapeaux[DRAPEAU_TEST_DB] !== false;
}

function lireChemins() {
  try {
    return JSON.parse(readFileSync(join(RACINE, 'scripts/chemins-documentation.json'), 'utf8'));
  } catch {
    return undefined; // liste absente ou illisible : contrôle complet
  }
}

/**
 * Le périmètre a-t-il pu arrêter un job sur la PR fusionnée dans `branche`, ou `check:bancs` y sauter les tests des scripts
 * installés (A-31 de la spec strategie-de-ci) ? Recalculé sur `fichiers`, le diff du premier
 * parent au commit poussé. À code identique, ce diff est contenu dans celui de la PR : l'erreur ne va que vers « oui ».
 * Un diff vide lève : le contenu de la PR était déjà dans la branche, et ce diff ne dit plus rien de celui de la PR.
 */
export function jobArrete(fichiers, { branche, chemins, jobs, ci }) {
  if (fichiers.length === 0) throw new Error('le commit ne change rien au code de son premier parent');
  const d = decider(fichiers, chemins);
  const { drapeaux } = jobsLourds(fichiers, d, { jobs, chemins, tout: PROMOTION.includes(branche), testDb: reglagesCi(ci).testDb });
  return Object.values(drapeaux).some((v) => !v) || bancsSautes({ base: `origin/${branche}`, fichiers, chemins });
}

/**
 * Le périmètre d'un push sur develop, main ou staging, sous les deux CI. `comparer({ sha, branche, parent, arrete })` rend
 * `{ verifie, note }` (scripts/ci/comparer-fusion.mjs) ; null quand ce push ne se compare pas. Déjà vérifié : `pret`
 * faux, chaque job s'arrête vert. Dans tout autre cas, erreur comprise, tout est vérifié.
 */
async function apresPush({ branche, tete, git, chemins, jobs, ci, comparer }) {
  // La plage poussée, approchée par le premier parent (squash : le commit ; merge d'un sujet : ses commits).
  let de = '';
  try {
    de = git('rev-parse', `${tete}^1`);
  } catch {
    /* premier commit : rien à relire */
  }
  let lu;
  const arrete = () => jobArrete(git('diff', '--name-only', '--no-renames', de, tete).split('\n').filter(Boolean), { branche, chemins, jobs, ci });
  if (branche === 'develop' && reglagesCi(ci).apresFusionDevelop === 'tout') lu = { note: 'Contrôle complet : `ci.apresFusionDevelop` demande de tout rejouer.' };
  else if (!comparer) lu = { note: "Contrôle complet : ce pipeline n'est pas lancé par un push." };
  else
    try {
      lu = await comparer({ sha: tete, branche, parent: de, arrete });
    } catch (e) {
      lu = { note: `Contrôle complet : ${e?.message ?? e}.` };
    }
  const verifie = lu?.verifie === true;
  return {
    code: 0,
    resultat: {
      evenement: 'push', pr: null, base: branche, base_sha: de, tete_sha: tete, de, a: tete, hors: '',
      pret: !verifie, brouillon: [], code: !verifie, doc: false, titre: false, ...jobsLourds([], { code: !verifie }, { jobs, tout: true }).drapeaux,
      notes: [`Push sur ${branche}.`, lu?.note ?? 'Contrôle complet : comparaison illisible.'],
    },
  };
}

/** La comparaison, chargée à un push seulement : son fichier absent fait jouer tout, il n'arrête pas la CI. */
function comparateur(ci, env) {
  return async (cas) => {
    const { comparerFusion } = await import('./comparer-fusion.mjs');
    return comparerFusion({
      ...cas,
      ci,
      proprietaire: depot(env).split('/')[0],
      lire: (chemin) => pageGithub(chemin, env, AbortSignal.timeout(DELAI_API_MS)),
      attendre,
      config: () => readFileSync(join(RACINE, '.circleci/config.yml'), 'utf8'),
    });
  };
}

/**
 * Le périmètre du pipeline, toutes dépendances injectées (tests) : rend `{ code, resultat }`, `code` 1 quand rien ne
 * serait vérifié (rouge), 0 sinon. `git(...args)` rend la sortie de git ; `chercher()` la PR ouverte de la branche ou
 * null ; `attendre(ms)` une promesse ; `chemins` la liste de documentation (undefined : contrôle complet). Seul un
 * pipeline déclenché par l'API (`api`, à la main) vérifie un brouillon : un nom d'événement inconnu ou vide ne l'excuse pas.
 */
export async function executer({ env, git, chercher, attendre, chemins, jobs, ci, comparer = null, delai = ATTENTE_MS, pas = PAS_MS }) {
  const branche = env.CIRCLE_BRANCH ?? '';
  const tete = env.CIRCLE_SHA1 || git('rev-parse', 'HEAD');
  const evenement = env.EVENEMENT ?? '';
  const manuel = evenement === 'api';
  const reglages = reglagesCi(ci);

  if (mode(evenement, branche) === 'push') {
    // Un pipeline lancé à la main, ou d'un autre événement qu'un push, joue tout.
    return apresPush({ branche, tete, git, chemins, jobs, ci, comparer: evenement === 'push' ? comparer : null });
  }

  const pr = await lirePr({ branche, chercher, attendre, delai, pas });
  const v = verdict(pr, branche, manuel, reglages.brouillon);
  if (v.etat !== 'verifier' && v.etat !== 'brouillon')
    return {
      code: v.etat === 'rouge' ? 1 : 0,
      resultat: {
        evenement: 'pr', pr: pr?.number ?? null, base: pr?.base.ref ?? '', base_sha: '', tete_sha: tete, de: '', a: tete, hors: '',
        pret: false, brouillon: [], code: false, doc: false, titre: false, ...jobsLourds([], { code: false }, { jobs }).drapeaux, notes: [v.note],
      },
    };

  // La base devient un argument de git : elle est prise dans la liste fermée des branches de origin (`git ls-remote`),
  // jamais telle que l'API la donne. Absente du distant : rouge, rien n'est vérifié.
  const connues = git('ls-remote', '--heads', 'origin')
    .split('\n')
    .map((l) => l.split('\trefs/heads/')[1])
    .filter(Boolean);
  const base = connues.find((b) => b === v.base);
  if (base === undefined)
    return {
      code: 1,
      resultat: {
        evenement: 'pr', pr: v.pr?.number ?? null, base: '', base_sha: '', tete_sha: tete, de: '', a: tete, hors: '',
        pret: false, brouillon: [], code: false, doc: false, titre: false, ...jobsLourds([], { code: false }, { jobs }).drapeaux,
        notes: [`Base ${JSON.stringify(v.base)} absente des branches de origin : rien n'est vérifié.`],
      },
    };
  git('fetch', '--quiet', '--force', 'origin', `+refs/heads/${base}:refs/remotes/origin/${base}`);
  const fusion = git('merge-base', `origin/${base}`, tete);
  const fichiers = git('diff', '--name-only', '--no-renames', fusion, tete).split('\n').filter(Boolean);
  const d = decider(fichiers, chemins);
  const lourds = jobsLourds(fichiers, d, { jobs, chemins, tout: PROMOTION.includes(base), testDb: reglages.testDb });
  return {
    code: 0,
    resultat: {
      evenement: 'pr',
      pr: v.pr?.number ?? null,
      base,
      base_sha: v.pr?.base.sha ?? fusion,
      tete_sha: tete,
      de: v.pr?.base.sha ?? fusion,
      a: tete,
      hors: 'origin/develop',
      pret: v.etat === 'verifier',
      brouillon: v.etat === 'brouillon' ? reglages.brouillon : [],
      code: d.code,
      doc: d.doc,
      titre: v.pr !== null && (base === 'develop' || base.startsWith('sujet/')),
      corps: typeof v.pr?.body === 'string' ? v.pr.body : '',
      ...lourds.drapeaux,
      notes: [v.note, d.note, lourds.note],
    },
  };
}

/** Le sommet que l'événement donne n'est comparé à `HEAD` que s'il a la forme d'un sha complet. */
const SHA = /^[0-9a-f]{40}$/;

/** Le résultat rouge (ou d'arrêt) sous Actions : rien n'est vérifié. */
const nonVerifie = (code, evenement, tete, note, pr = null, jobs = undefined) => ({
  code,
  resultat: {
    evenement, pr, base: '', base_sha: '', tete_sha: tete, de: '', a: tete, hors: '', pret: false, brouillon: [], code: false, doc: false, titre: false,
    ...jobsLourds([], { code: false }, { jobs }).drapeaux, notes: [note],
  },
});

/**
 * Le périmètre d'un run GitHub Actions (`GITHUB_ACTIONS=true`), toutes dépendances injectées (tests) : rend
 * `{ code, resultat }` comme `executer`. Sur une PR, aucun appel à l'API, aucun jeton, aucun `git fetch` (A-48, A-49) : la PR
 * vient de l'événement (`evenement()`, le JSON de GITHUB_EVENT_PATH), le clone est celui de `actions/checkout`
 * (tête de la PR, `fetch-depth: 0`, branches de base sous `refs/remotes/origin/`).
 *   - `pull_request` en brouillon : arrêt vert immédiat, rien n'est vérifié (P-79) ; la sortie du brouillon
 *     (`ready_for_review`) relance un run sur le même sommet, qui la vérifie ; un job de `ci.brouillon` (GITHUB_JOB) y
 *     joue comme sur la PR prête ;
 *   - `pull_request` vers develop, main, staging ou `sujet/…` : vérifiée contre sa base ;
 *   - `pull_request` vers une autre base : arrêt vert (`pret` faux), comme sous CircleCI ;
 *   - `push` sur develop, main ou staging : comparé à sa PR, sinon tout (`apresPush`) ;
 *   - tout autre événement ou branche (aucun déclencheur de ci.yml ne les produit) : rouge, rien n'est vérifié.
 * Ce qui devient un argument de git ne vient jamais tel quel de l'événement : la base est prise dans la liste des
 * branches de origin que git connaît (`git for-each-ref`), la tête est `HEAD`, égale au `head.sha` de l'événement.
 */
export async function executerActions({ env, git, evenement, chemins, jobs, ci, comparer = null }) {
  const reglages = reglagesCi(ci);
  const nom = env.GITHUB_EVENT_NAME ?? '';
  const tete = git('rev-parse', 'HEAD');

  if (nom === 'push') {
    const branche = env.GITHUB_REF_NAME ?? '';
    if (!integreOuLivre(branche))
      return nonVerifie(1, 'push', tete, `Push sur ${JSON.stringify(branche)} : hors develop, main et staging, rien n'est vérifié.`);
    if (env.GITHUB_SHA && env.GITHUB_SHA !== tete)
      return nonVerifie(1, 'push', tete, `Le clone n'est pas au sommet poussé (${env.GITHUB_SHA}) : rien n'est vérifié.`);
    return apresPush({ branche, tete, git, chemins, jobs, ci, comparer });
  }

  if (nom !== 'pull_request') return nonVerifie(1, nom, tete, `Événement ${JSON.stringify(nom)} : hors pull_request et push, rien n'est vérifié.`);

  const pr = evenement()?.pull_request;
  const numero = Number.isInteger(pr?.number) && pr.number > 0 ? pr.number : null;
  if (numero === null || typeof pr?.base?.ref !== 'string' || !SHA.test(pr?.head?.sha ?? ''))
    return nonVerifie(1, 'pr', tete, "Événement pull_request illisible (numéro, base ou sommet) : rien n'est vérifié.");
  if (pr.head.sha !== tete)
    return nonVerifie(1, 'pr', tete, `Le clone n'est pas à la tête de la PR #${numero} (${pr.head.sha}) : rien n'est vérifié (actions/checkout, ref: head.sha).`, numero);
  const enBrouillon = pr.draft === true;
  if (enBrouillon && !reglages.brouillon.includes(env.GITHUB_JOB)) return nonVerifie(0, 'pr', tete, NOTE_BROUILLON(numero), numero);
  if (!baseVerifiee(pr.base.ref))
    return nonVerifie(0, 'pr', tete, `PR #${numero} vers ${pr.base.ref} : base hors develop, main, staging et sujet/, rien à vérifier.`, numero);

  const connues = git('for-each-ref', '--format=%(refname:lstrip=3)', 'refs/remotes/origin/').split('\n').filter(Boolean);
  const base = connues.find((b) => b === pr.base.ref);
  if (base === undefined)
    return nonVerifie(1, 'pr', tete, `Base ${JSON.stringify(pr.base.ref)} absente des branches de origin du clone : rien n'est vérifié (fetch-depth: 0).`, numero);
  const fusion = git('merge-base', `origin/${base}`, tete);
  const fichiers = git('diff', '--name-only', '--no-renames', fusion, tete).split('\n').filter(Boolean);
  const d = decider(fichiers, chemins);
  const lourds = jobsLourds(fichiers, d, { jobs, chemins, tout: PROMOTION.includes(base), testDb: reglages.testDb });
  return {
    code: 0,
    resultat: {
      evenement: 'pr', pr: numero, base, base_sha: fusion, tete_sha: tete, de: fusion, a: tete, hors: 'origin/develop',
      pret: true, brouillon: enBrouillon ? reglages.brouillon : [], code: d.code, doc: d.doc, titre: base === 'develop' || base.startsWith('sujet/'), corps: typeof pr.body === 'string' ? pr.body : '', ...lourds.drapeaux,
      notes: [enBrouillon ? NOTE_BROUILLON_JOBS(numero, reglages.brouillon) : `PR #${numero} vers ${base}.`, d.note, lourds.note],
    },
  };
}

async function principal(env = process.env) {
  if (process.argv.includes('--verifier')) {
    const defauts = verifier();
    for (const d of defauts) process.stderr.write(`✗ ${d}\n`);
    if (defauts.length) process.exit(1);
    process.stdout.write('✔ check:perimetre — scripts/ci/jobs.json classe chaque dossier de apps/ et packages/.\n');
    return;
  }
  const prePush = process.argv.indexOf('--pre-push');
  if (prePush !== -1) {
    const base = process.argv[prePush + 1] || null;
    const fichiers = documentationSeule?.lireDiff?.(RACINE, base) ?? [];
    if (testDbAuPrePush({ fichiers, chemins: lireChemins(), jobs: lireJobs(), ci: lireCi() })) process.stdout.write('test-db\n');
    return;
  }
  if (env.GITHUB_ACTIONS === 'true') {
    const evenement = () => JSON.parse(readFileSync(env.GITHUB_EVENT_PATH, 'utf8'));
    const { code, resultat } = await executerActions({ env, git, evenement, chemins: lireChemins(), jobs: lireJobs(), ci: lireCi(), comparer: comparateur('actions', { ...env, DEPOT: env.GITHUB_REPOSITORY }) });
    ecrire(resultat, SORTIE_ACTIONS, env.GITHUB_OUTPUT);
    if (code !== 0) {
      process.stderr.write(`perimetre : ROUGE — ${resultat.notes[0]}\n`);
      process.exit(code);
    }
    return;
  }
  const branche = env.CIRCLE_BRANCH ?? '';
  const chercher = async () => {
    const [proprietaire] = depot(env).split('/');
    const tete = env.CIRCLE_SHA1 || git('rev-parse', 'HEAD');
    const prs = await github(`pulls?state=open&head=${encodeURIComponent(`${proprietaire}:${branche}`)}`, env);
    return prs.find((p) => p.head.sha === tete) ?? prs[0] ?? null;
  };
  const { code, resultat } = await executer({ env, git, chercher, attendre, chemins: lireChemins(), jobs: lireJobs(), ci: lireCi(), comparer: comparateur('circleci', env) });
  ecrire(resultat);
  if (code !== 0) {
    process.stderr.write(`perimetre : ROUGE — ${resultat.notes[0]}\n`);
    process.exit(code);
  }
}

/** Le JSON au chemin `sortie` ; sous Actions, les booléens (`pret`, `code`, `doc`, `titre`, drapeaux) aussi dans `$GITHUB_OUTPUT`. */
function ecrire(resultat, sortie = SORTIE, sortieActions = '') {
  mkdirSync(dirname(sortie), { recursive: true });
  writeFileSync(sortie, `${JSON.stringify(resultat, null, 2)}\n`);
  const booleens = Object.keys(resultat).filter((c) => typeof resultat[c] === 'boolean');
  if (sortieActions) appendFileSync(sortieActions, booleens.map((c) => `${c}=${resultat[c] === true}\n`).join(''));
  for (const n of resultat.notes) process.stdout.write(`${n}\n`);
  process.stdout.write(`${JSON.stringify({ ...resultat, notes: undefined })}\n`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  principal().catch((e) => {
    process.stderr.write(`perimetre : ${e.message}\n`);
    process.exit(1);
  });
}
