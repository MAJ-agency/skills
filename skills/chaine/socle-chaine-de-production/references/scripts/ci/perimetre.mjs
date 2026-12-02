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
//   - push sur develop ou main : tout est vérifié ;
//   - PR prête vers develop, main ou `sujet/…` : vérifiée contre sa base ;
//   - PR en brouillon : ROUGE (seul un pipeline déclenché par l'API, `api`, à la main, la vérifie) ;
//   - branche sans PR : la PR est relue pendant au plus 3 minutes (`lirePr`) ; toujours aucune : ROUGE ;
//   - branche `sujet/…` ou `livraison/…` sans PR : vérifiée contre develop, sans attendre ;
//   - PR vers une autre base : arrêt vert (`pret` faux), seul vert sans vérification.
// Rouge, le script écrit quand même le JSON, puis sort en 1 : les autres jobs ne démarrent pas.
// Aucune valeur `pipeline.event.github.*` n'est interpolée dans une commande (gate circleci-durcie).
//
// Écrit SORTIE : { evenement, pr, base, base_sha, tete_sha, de, a, hors, pret, code, doc, titre, notes[] }
//   - code  : autre chose que de la documentation seule (`test-db`) ;
//   - doc   : documentation seule (`pnpm check` en CHECK_DOC_SEULE=1 dans `qualite`), d'après la liste
//             blanche de scripts/chemins-documentation.json ;
//   - titre : une PR lue vers develop ou un sujet (job `pr-titre`).
//
// Environnement : CIRCLE_BRANCH, CIRCLE_SHA1, EVENEMENT (`pipeline.event.name` : push, pull_request, api
// pour un déclenchement à la main), CIRCLE_PROJECT_USERNAME et CIRCLE_PROJECT_REPONAME (ou DEPOT,
// propriétaire/dépôt, ou le remote `origin`), GITHUB_TOKEN_LECTURE, GITHUB_API_URL (facultatif).
// Sous GitHub Actions (GITHUB_ACTIONS=true) : GITHUB_EVENT_NAME, GITHUB_EVENT_PATH (la PR, sa base, son sommet, son
// brouillon), GITHUB_SHA, GITHUB_REF_NAME, GITHUB_OUTPUT ; ni API, ni jeton, ni fetch (`executerActions`). Le JSON va à
// SORTIE_ACTIONS, et `pret`, `code`, `doc`, `titre` dans GITHUB_OUTPUT.
// Sorties : 0 vérifié ou arrêt vert · 1 rouge (rien ne serait vérifié, ou lecture impossible).
// =============================================================================
import { execFileSync } from 'node:child_process';
import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

/** Chemin fixe du JSON écrit, persisté par le job `perimetre` (racine /tmp/espace-sortie). */
export const SORTIE = '/tmp/espace-sortie/ci/perimetre.json';
/** Sous Actions, le JSON est écrit là où les jobs le lisent : chaque job joue le périmètre lui-même. */
export const SORTIE_ACTIONS = '/tmp/espace/ci/perimetre.json';
/** Relecture de la PR d'une branche qui n'en a pas encore : au plus 3 minutes, toutes les 15 s. */
export const ATTENTE_MS = 180_000;
export const PAS_MS = 15_000;
export const NOTE_SANS_PR = 'aucune PR : pousser après l’ouverture de la PR';

/**
 * Diff de documentation seule, d'après la liste blanche : chaque fichier sous un préfixe (ou d'une
 * extension) de documentation, hors exclus. Une liste vide n'est jamais de la documentation seule.
 */
export function documentationSeule(fichiers, chemins) {
  if (fichiers.length === 0) return false;
  return fichiers.every(
    (f) =>
      !chemins.exclus.some((p) => f.startsWith(p)) &&
      (chemins.prefixes.some((p) => f.startsWith(p)) || chemins.extensions.some((e) => f.endsWith(e))),
  );
}

/** Ce que les jobs vérifient d'un diff. Un diff vide ou illisible, ou sans liste, vérifie tout. */
export function decider(fichiers, chemins) {
  if (fichiers.length === 0) return { code: true, doc: false, note: 'Diff vide ou illisible : contrôle complet.' };
  const doc = chemins ? documentationSeule(fichiers, chemins) : false;
  return { code: !doc, doc, note: `${fichiers.length} fichier(s) modifié(s) ; documentation seule : ${doc}` };
}

/** `push` pour develop ou main hors événement de PR (fusion, ou pipeline manuel qui la rejoue), `pr` sinon. */
export function mode(evenement, branche) {
  if (evenement === 'pull_request') return 'pr';
  return branche === 'develop' || branche === 'main' ? 'push' : 'pr';
}

/** Base d'une PR que la CI vérifie : develop, main, un sujet. */
export function baseVerifiee(base) {
  return base === 'develop' || base === 'main' || base.startsWith('sujet/');
}

/** Une branche du capitaine (`sujet/…`, `livraison/…`) : sans PR, vérifiée contre develop, sans attendre. */
export function brancheDuCapitaine(branche) {
  return /^(sujet|livraison)\/./.test(branche);
}

/**
 * La décision sur la PR lue. `{ etat: 'verifier', base, pr }`, `{ etat: 'rouge', note }` ou
 * `{ etat: 'arret', note }`. Un pipeline déclenché à la main (`manuel`) vérifie un brouillon.
 */
export function verdict(pr, branche, manuel) {
  if (!pr) {
    if (brancheDuCapitaine(branche))
      return { etat: 'verifier', base: 'develop', pr: null, note: `Branche ${branche} sans PR : vérifiée contre develop.` };
    return { etat: 'rouge', note: `Branche ${branche} : ${NOTE_SANS_PR} (aucun pipeline ne part à son ouverture).` };
  }
  if (pr.draft && !manuel)
    return {
      etat: 'rouge',
      note: `PR #${pr.number} en brouillon : rien n'est vérifié. La sortir du brouillon, puis pousser (aucun pipeline ne part à la sortie du brouillon) ; si GitHub refuse la sortie du brouillon : fermer la PR et la rouvrir hors brouillon (chaine-de-production.md § 5, étape 5).`,
    };
  if (!baseVerifiee(pr.base.ref))
    return { etat: 'arret', note: `PR #${pr.number} vers ${pr.base.ref} : base hors develop, main et sujet/, rien à vérifier.` };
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
  const jeton = env.GITHUB_TOKEN_LECTURE;
  if (!jeton) throw new Error('GITHUB_TOKEN_LECTURE absent : le job doit porter le contexte <dépôt>-github-lecture');
  const d = depot(env);
  if (!DEPOT_VALIDE.test(d)) throw new Error(`dépôt mal formé : ${JSON.stringify(d)} (propriétaire/dépôt attendu)`);
  const r = await fetch(`${env.GITHUB_API_URL || 'https://api.github.com'}/repos/${d}/${chemin}`, {
    headers: { authorization: `Bearer ${jeton}`, accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28' },
  });
  if (!r.ok) throw new Error(`API GitHub ${chemin} : ${r.status}`);
  return r.json();
}

function lireChemins() {
  try {
    return JSON.parse(readFileSync(join(RACINE, 'scripts/chemins-documentation.json'), 'utf8'));
  } catch {
    return undefined; // liste absente ou illisible : contrôle complet
  }
}

/**
 * Le périmètre du pipeline, toutes dépendances injectées (tests) : rend `{ code, resultat }`, `code` 1 quand rien ne
 * serait vérifié (rouge), 0 sinon. `git(...args)` rend la sortie de git ; `chercher()` la PR ouverte de la branche ou
 * null ; `attendre(ms)` une promesse ; `chemins` la liste de documentation (undefined : contrôle complet). Seul un
 * pipeline déclenché par l'API (`api`, à la main) vérifie un brouillon : un nom d'événement inconnu ou vide ne l'excuse pas.
 */
export async function executer({ env, git, chercher, attendre, chemins, delai = ATTENTE_MS, pas = PAS_MS }) {
  const branche = env.CIRCLE_BRANCH ?? '';
  const tete = env.CIRCLE_SHA1 || git('rev-parse', 'HEAD');
  const evenement = env.EVENEMENT ?? '';
  const manuel = evenement === 'api';

  if (mode(evenement, branche) === 'push') {
    // La plage poussée, approchée par le premier parent (squash : le commit ; merge d'un sujet : ses commits).
    let de = '';
    try {
      de = git('rev-parse', `${tete}^1`);
    } catch {
      /* premier commit : rien à relire */
    }
    return {
      code: 0,
      resultat: {
        evenement: 'push', pr: null, base: branche, base_sha: de, tete_sha: tete, de, a: tete, hors: '',
        pret: true, code: true, doc: false, titre: false, notes: [`Push sur ${branche} : contrôle complet.`],
      },
    };
  }

  const pr = await lirePr({ branche, chercher, attendre, delai, pas });
  const v = verdict(pr, branche, manuel);
  if (v.etat !== 'verifier')
    return {
      code: v.etat === 'rouge' ? 1 : 0,
      resultat: {
        evenement: 'pr', pr: pr?.number ?? null, base: pr?.base.ref ?? '', base_sha: '', tete_sha: tete, de: '', a: tete, hors: '',
        pret: false, code: false, doc: false, titre: false, notes: [v.note],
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
        pret: false, code: false, doc: false, titre: false, notes: [`Base ${JSON.stringify(v.base)} absente des branches de origin : rien n'est vérifié.`],
      },
    };
  git('fetch', '--quiet', '--force', 'origin', `+refs/heads/${base}:refs/remotes/origin/${base}`);
  const fusion = git('merge-base', `origin/${base}`, tete);
  const fichiers = git('diff', '--name-only', '--no-renames', fusion, tete).split('\n').filter(Boolean);
  const d = decider(fichiers, chemins);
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
      pret: true,
      code: d.code,
      doc: d.doc,
      titre: v.pr !== null && (base === 'develop' || base.startsWith('sujet/')),
      notes: [v.note, d.note],
    },
  };
}

/** Le sommet que l'événement donne n'est comparé à `HEAD` que s'il a la forme d'un sha complet. */
const SHA = /^[0-9a-f]{40}$/;

/** Le résultat rouge (ou d'arrêt) sous Actions : rien n'est vérifié. */
const nonVerifie = (code, evenement, tete, note, pr = null) => ({
  code,
  resultat: { evenement, pr, base: '', base_sha: '', tete_sha: tete, de: '', a: tete, hors: '', pret: false, code: false, doc: false, titre: false, notes: [note] },
});

/**
 * Le périmètre d'un run GitHub Actions (`GITHUB_ACTIONS=true`), toutes dépendances injectées (tests) : rend
 * `{ code, resultat }` comme `executer`. Aucun appel à l'API, aucun jeton, aucun `git fetch` (A-48, A-49) : la PR
 * vient de l'événement (`evenement()`, le JSON de GITHUB_EVENT_PATH), le clone est celui de `actions/checkout`
 * (tête de la PR, `fetch-depth: 0`, branches de base sous `refs/remotes/origin/`).
 *   - `pull_request` vers develop, main ou `sujet/…` : vérifiée contre sa base, brouillon compris (A-41 : sous
 *     Actions, la sortie du brouillon relance un run sur le même sommet) ;
 *   - `pull_request` vers une autre base : arrêt vert (`pret` faux), comme sous CircleCI ;
 *   - `push` sur develop ou main : tout ;
 *   - tout autre événement ou branche (aucun déclencheur de ci.yml ne les produit) : rouge, rien n'est vérifié.
 * Ce qui devient un argument de git ne vient jamais tel quel de l'événement : la base est prise dans la liste des
 * branches de origin que git connaît (`git for-each-ref`), la tête est `HEAD`, égale au `head.sha` de l'événement.
 */
export function executerActions({ env, git, evenement, chemins }) {
  const nom = env.GITHUB_EVENT_NAME ?? '';
  const tete = git('rev-parse', 'HEAD');

  if (nom === 'push') {
    const branche = env.GITHUB_REF_NAME ?? '';
    if (branche !== 'develop' && branche !== 'main')
      return nonVerifie(1, 'push', tete, `Push sur ${JSON.stringify(branche)} : hors develop et main, rien n'est vérifié.`);
    if (env.GITHUB_SHA && env.GITHUB_SHA !== tete)
      return nonVerifie(1, 'push', tete, `Le clone n'est pas au sommet poussé (${env.GITHUB_SHA}) : rien n'est vérifié.`);
    let de = '';
    try {
      de = git('rev-parse', `${tete}^1`);
    } catch {
      /* premier commit : rien à relire */
    }
    return {
      code: 0,
      resultat: {
        evenement: 'push', pr: null, base: branche, base_sha: de, tete_sha: tete, de, a: tete, hors: '',
        pret: true, code: true, doc: false, titre: false, notes: [`Push sur ${branche} : contrôle complet.`],
      },
    };
  }

  if (nom !== 'pull_request') return nonVerifie(1, nom, tete, `Événement ${JSON.stringify(nom)} : hors pull_request et push, rien n'est vérifié.`);

  const pr = evenement()?.pull_request;
  const numero = Number.isInteger(pr?.number) && pr.number > 0 ? pr.number : null;
  if (numero === null || typeof pr?.base?.ref !== 'string' || !SHA.test(pr?.head?.sha ?? ''))
    return nonVerifie(1, 'pr', tete, "Événement pull_request illisible (numéro, base ou sommet) : rien n'est vérifié.");
  if (pr.head.sha !== tete)
    return nonVerifie(1, 'pr', tete, `Le clone n'est pas à la tête de la PR #${numero} (${pr.head.sha}) : rien n'est vérifié (actions/checkout, ref: head.sha).`, numero);
  if (!baseVerifiee(pr.base.ref))
    return nonVerifie(0, 'pr', tete, `PR #${numero} vers ${pr.base.ref} : base hors develop, main et sujet/, rien à vérifier.`, numero);

  const connues = git('for-each-ref', '--format=%(refname:lstrip=3)', 'refs/remotes/origin/').split('\n').filter(Boolean);
  const base = connues.find((b) => b === pr.base.ref);
  if (base === undefined)
    return nonVerifie(1, 'pr', tete, `Base ${JSON.stringify(pr.base.ref)} absente des branches de origin du clone : rien n'est vérifié (fetch-depth: 0).`, numero);
  const fusion = git('merge-base', `origin/${base}`, tete);
  const fichiers = git('diff', '--name-only', '--no-renames', fusion, tete).split('\n').filter(Boolean);
  const d = decider(fichiers, chemins);
  const brouillon = pr.draft === true ? ' (brouillon : vérifié aussi, A-41)' : '';
  return {
    code: 0,
    resultat: {
      evenement: 'pr', pr: numero, base, base_sha: fusion, tete_sha: tete, de: fusion, a: tete, hors: 'origin/develop',
      pret: true, code: d.code, doc: d.doc, titre: base === 'develop' || base.startsWith('sujet/'),
      notes: [`PR #${numero} vers ${base}${brouillon}.`, d.note],
    },
  };
}

async function principal(env = process.env) {
  if (env.GITHUB_ACTIONS === 'true') {
    const evenement = () => JSON.parse(readFileSync(env.GITHUB_EVENT_PATH, 'utf8'));
    const { code, resultat } = executerActions({ env, git, evenement, chemins: lireChemins() });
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
  const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
  const { code, resultat } = await executer({ env, git, chercher, attendre, chemins: lireChemins() });
  ecrire(resultat);
  if (code !== 0) {
    process.stderr.write(`perimetre : ROUGE — ${resultat.notes[0]}\n`);
    process.exit(code);
  }
}

/** Le JSON au chemin `sortie` ; sous Actions, `pret`, `code`, `doc` et `titre` aussi dans `$GITHUB_OUTPUT` (`if:` d'étape). */
function ecrire(resultat, sortie = SORTIE, sortieActions = '') {
  mkdirSync(dirname(sortie), { recursive: true });
  writeFileSync(sortie, `${JSON.stringify(resultat, null, 2)}\n`);
  if (sortieActions) appendFileSync(sortieActions, ['pret', 'code', 'doc', 'titre'].map((c) => `${c}=${resultat[c] === true}\n`).join(''));
  for (const n of resultat.notes) process.stdout.write(`${n}\n`);
  process.stdout.write(`${JSON.stringify({ ...resultat, notes: undefined })}\n`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  principal().catch((e) => {
    process.stderr.write(`perimetre : ${e.message}\n`);
    process.exit(1);
  });
}
