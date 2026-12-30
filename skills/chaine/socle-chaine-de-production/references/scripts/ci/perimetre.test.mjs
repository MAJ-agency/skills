// `node --test scripts/ci/perimetre.test.mjs` : décisions du job `perimetre` de CircleCI (scripts/ci/perimetre.mjs).
// Un vert prouve une vérification : branche sans PR rouge, branche du capitaine vérifiée contre develop sans attendre,
// base hors develop, main, staging et sujet/ arrêtée verte. Exception (décision du produit du 2026-12-08, P-79) : un brouillon
// s'arrête vert sans vérification, au lieu du rouge d'avant ; ce vert ne prouve rien, le capitaine refuse un brouillon.
// L'attente est injectée.
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  ATTENTE_MS,
  NOTE_SANS_PR,
  REGLAGES_CI,
  BANCS_SI_TOUCHES,
  baseVerifiee,
  brancheDuCapitaine,
  decider,
  defautsJobs,
  DEPOT_VALIDE,
  depot,
  github,
  executer,
  executerActions,
  jobArrete,
  jobsLourds,
  lirePr,
  nonClasses,
  reglagesCi,
  testDbAuPrePush,
  mode,
  verdict,
} from './perimetre.mjs';

const chemins = { exclus: ['docs/agents/gabarits/'], prefixes: ['docs/adr/', 'docs/agents/', 'README.md'], extensions: [] };
const pr = (draft, base = 'develop') => ({ number: 7, draft, base: { ref: base, sha: 'b'.repeat(40) } });

// Le classement du gabarit de `scripts/chemins-documentation.json` (skill documentation-seule) : tout `docs/` et tout
// `.md`, hors des préfixes exclus. `chemins`, plus haut, est une liste à l'ancienne forme, étroite, encore lue.
const gabarit = { prefixes: ['docs/'], extensions: ['.md'], exclus: ['scripts/', '.claude/', '.github/', '.husky/', '.circleci/', 'apps/', 'packages/'] };

test('documentation seule : le classement du module documentation-seule, ancienne liste comprise ; une liste vide jamais', () => {
  const doc = (fichiers, c) => decider(fichiers, c).doc;
  assert.equal(doc(['docs/adr/x.md', 'README.md'], chemins), true);
  assert.equal(doc(['docs/agents/gabarits/regle.md'], chemins), false);
  assert.equal(doc(['CLAUDE.md'], chemins), false);
  assert.equal(doc(['docs/adr/x.md', 'apps/api/src/a.ts'], chemins), false);
  assert.equal(doc([], chemins), false);
  // Le gabarit : un ticket seul est de la documentation ; un `.md` sous `apps/` n'en est pas (A-3) ; un diff mêlé non plus.
  const ticket = decider(['docs/issues/x/issues/1-a.issue.md'], gabarit);
  assert.deepEqual([ticket.code, ticket.doc], [false, true]);
  assert.equal(doc(['CLAUDE.md', 'docs/agents/gabarits/regle.md'], gabarit), true);
  assert.equal(doc(['apps/api/README.md'], gabarit), false);
  assert.equal(doc(['packages/contracts/CHANGELOG.md'], gabarit), false);
  assert.equal(doc(['docs/issues/x/issues/1-a.issue.md', 'scripts/check.mjs'], gabarit), false);
  assert.equal(doc(['.claude/rules/tests.md'], gabarit), false);
});

test('jobsLourds : un fichier de documentation au sens du gabarit ne fait pas tout tourner ; un `.md` sous apps/ suit son app', () => {
  const lourds = { drapeaux: { api: ['apps/api/', 'packages/'] }, sansJobLourd: ['apps/web/'] };
  const code = { code: true, doc: false };
  assert.deepEqual(jobsLourds(['apps/web/p.tsx', 'GLOSSARY.md'], code, { jobs: lourds, chemins: gabarit }).drapeaux, { api: false });
  assert.deepEqual(jobsLourds(['apps/api/README.md', 'docs/adr/x.md'], code, { jobs: lourds, chemins: gabarit }).drapeaux, { api: true });
});

test('decider : un diff vide, ou sans liste lisible, vérifie tout ; de la documentation seule saute le code', () => {
  assert.deepEqual([decider([], chemins).code, decider([], chemins).doc], [true, false]);
  assert.deepEqual([decider(['docs/adr/x.md']).code, decider(['docs/adr/x.md']).doc], [true, false]);
  const doc = decider(['docs/adr/x.md'], chemins);
  assert.deepEqual([doc.code, doc.doc], [false, true]);
  const code = decider(['.circleci/config.yml'], chemins);
  assert.deepEqual([code.code, code.doc], [true, false]);
});

test('mode : develop, main et staging hors événement de PR sont des fusions, toute autre branche une PR', () => {
  assert.equal(mode('push', 'develop'), 'push');
  assert.equal(mode('push', 'main'), 'push');
  assert.equal(mode('push', 'staging'), 'push');
  assert.equal(mode('api', 'develop'), 'push');
  assert.equal(mode('push', 'feat/x'), 'pr');
  assert.equal(mode('push', 'sujet/x'), 'pr');
  assert.equal(mode('pull_request', 'develop'), 'pr');
});

test('bases vérifiées : develop, main, staging et les sujets ; branches du capitaine : sujet/ et livraison/', () => {
  for (const b of ['develop', 'main', 'staging', 'sujet/refonte']) assert.equal(baseVerifiee(b), true, b);
  assert.equal(baseVerifiee('feat/x'), false);
  assert.equal(brancheDuCapitaine('sujet/refonte'), true);
  assert.equal(brancheDuCapitaine('livraison/refonte-20261129-1200'), true);
  assert.equal(brancheDuCapitaine('feat/sujet/x'), false);
  assert.equal(brancheDuCapitaine('sujet/'), false);
});

test('PR prête vers develop, main ou un sujet : vérifiée contre sa base', () => {
  for (const base of ['develop', 'main', 'sujet/a']) {
    const v = verdict(pr(false, base), 'feat/x', false);
    assert.equal(v.etat, 'verifier', base);
    assert.equal(v.base, base);
  }
});

// P-79 : l'ancienne attente (rouge, « sortir du brouillon puis pousser ») décrivait le circuit d'avant ; un brouillon
// s'arrête désormais vert, et la relance du capitaine par l'API (`manuel`) le vérifie.
test('PR en brouillon : arrêt vert, rien n’est vérifié, la note dit que ce vert ne prouve rien ; un pipeline manuel la vérifie', () => {
  const v = verdict(pr(true), 'feat/x', false);
  assert.equal(v.etat, 'arret');
  assert.match(v.note, /PR #7 en brouillon : arrêt immédiat, rien n'est vérifié/);
  assert.match(v.note, /Ce vert ne prouve rien/);
  assert.equal(verdict(pr(true), 'feat/x', true).etat, 'verifier');
});

test('branche sans PR : rouge, note « aucune PR : pousser après l’ouverture de la PR »', () => {
  const v = verdict(null, 'feat/x', false);
  assert.equal(v.etat, 'rouge');
  assert.ok(v.note.includes(NOTE_SANS_PR), v.note);
  assert.equal(NOTE_SANS_PR, 'aucune PR : pousser après l’ouverture de la PR');
});

test('branche sujet/<nom> ou livraison/<nom> sans PR : vérifiée contre develop', () => {
  for (const b of ['sujet/refonte', 'livraison/refonte-20261129-1200']) {
    const v = verdict(null, b, false);
    assert.equal(v.etat, 'verifier', b);
    assert.equal(v.base, 'develop');
    assert.equal(v.pr, null);
  }
});

test('PR vers une base hors develop, main, staging et sujet/ : arrêt vert, seul vert sans vérification', () => {
  const v = verdict(pr(false, 'feat/y'), 'feat/x', false);
  assert.equal(v.etat, 'arret');
  assert.match(v.note, /base hors develop, main, staging et sujet\//);
});

/** Une horloge injectée : `attendre` avance le temps sans dormir ; `chercher` rend la PR à partir de `apres` ms. */
function horloge({ apres = Infinity, valeur = pr(false) } = {}) {
  const h = { maintenant: 0, appels: 0, attentes: [] };
  h.attendre = async (ms) => {
    h.attentes.push(ms);
    h.maintenant += ms;
  };
  h.chercher = async () => {
    h.appels++;
    return h.maintenant >= apres ? valeur : null;
  };
  return h;
}

test('lirePr : une PR déjà ouverte est lue sans attendre', async () => {
  const h = horloge({ apres: 0 });
  assert.deepEqual(await lirePr({ branche: 'feat/x', chercher: h.chercher, attendre: h.attendre }), pr(false));
  assert.deepEqual(h.attentes, []);
});

test('lirePr : la PR ouverte pendant l’attente est trouvée, avant la fin du délai', async () => {
  const h = horloge({ apres: 40_000 });
  const lue = await lirePr({ branche: 'feat/x', chercher: h.chercher, attendre: h.attendre });
  assert.deepEqual(lue, pr(false));
  assert.ok(h.maintenant >= 40_000 && h.maintenant < ATTENTE_MS, `${h.maintenant}`);
});

test('lirePr : toujours aucune PR après 3 minutes au plus : null, et le verdict est rouge', async () => {
  const h = horloge();
  assert.equal(await lirePr({ branche: 'feat/x', chercher: h.chercher, attendre: h.attendre }), null);
  assert.equal(h.maintenant, ATTENTE_MS);
  assert.equal(ATTENTE_MS, 180_000);
  assert.equal(verdict(null, 'feat/x', false).etat, 'rouge');
  // Le délai est un paramètre : un délai qui n'est pas un multiple du pas est tenu exactement.
  const court = horloge();
  await lirePr({ branche: 'feat/x', chercher: court.chercher, attendre: court.attendre, delai: 20_000, pas: 15_000 });
  assert.equal(court.maintenant, 20_000);
});

test('lirePr : une branche sujet/<nom> sans PR n’attend pas', async () => {
  for (const branche of ['sujet/refonte', 'livraison/refonte-20261129-1200']) {
    const h = horloge();
    assert.equal(await lirePr({ branche, chercher: h.chercher, attendre: h.attendre }), null);
    assert.deepEqual(h.attentes, [], branche);
    assert.equal(h.appels, 1);
    assert.equal(verdict(null, branche, false).etat, 'verifier');
  }
});

test('dépôt lu dans DEPOT, sinon dans les variables du projet CircleCI, sinon sur le remote origin', () => {
  assert.equal(depot({ DEPOT: 'a/b' }), 'a/b');
  assert.equal(depot({ CIRCLE_PROJECT_USERNAME: 'o', CIRCLE_PROJECT_REPONAME: 'd' }), 'o/d');
  assert.equal(depot({}, () => 'https://github.com/o/d.git'), 'o/d');
  assert.equal(depot({}, () => 'git@github.com:o/x.git'), 'o/x');
  assert.throws(() => depot({}, () => 'https://exemple.org/x'));
});

/** Un faux git : `rev-parse`, `fetch`, `merge-base` et `diff` répondus, chaque appel noté. */
function fauxGit(fichiers = ['apps/a.ts']) {
  const appels = [];
  const git = (...args) => {
    appels.push(args.join(' '));
    if (args[0] === 'rev-parse') return args[1] === 'HEAD' ? 't'.repeat(40) : 'p'.repeat(40);
    if (args[0] === 'merge-base') return 'm'.repeat(40);
    if (args[0] === 'diff') return fichiers.join('\n');
    if (args[0] === 'ls-remote') return ['develop', 'main', 'staging', 'sujet/a', 'sujet/refonte'].map((b) => `${'0'.repeat(40)}\trefs/heads/${b}`).join('\n');
    return '';
  };
  return { git, appels };
}
const sansPr = async () => null;
const immediat = async () => {};
const env = (e) => ({ CIRCLE_SHA1: 't'.repeat(40), ...e });

test('executer : PR en brouillon poussée : code 0 (arrêt vert, P-79), JSON écrit avec pret faux et la note', async () => {
  const g = fauxGit();
  const r = await executer({ env: env({ CIRCLE_BRANCH: 'feat/x', EVENEMENT: 'push' }), git: g.git, chercher: async () => pr(true), attendre: immediat, chemins });
  assert.equal(r.code, 0);
  assert.equal(r.resultat.pret, false);
  assert.equal(r.resultat.titre, false);
  assert.match(r.resultat.notes[0], /brouillon/);
  assert.deepEqual(g.appels, [], 'aucun diff lu : rien n’est vérifié');
});

test('executer : seul un pipeline `api` vérifie un brouillon ; un événement vide, inconnu ou planifié l’arrête vert sans rien vérifier', async () => {
  for (const [evenement, pret] of [['api', true], ['', false], ['schedule', false], ['custom_webhook', false], [undefined, false]]) {
    const r = await executer({ env: env({ CIRCLE_BRANCH: 'feat/x', EVENEMENT: evenement }), git: fauxGit().git, chercher: async () => pr(true), attendre: immediat, chemins });
    assert.deepEqual([r.code, r.resultat.pret], [0, pret], `EVENEMENT=${evenement}`);
  }
});

// P-79, cas (a) : une organisation CircleCI GitHub App relance la CI à la sortie du brouillon par le déclencheur
// « PR marked ready for review » (https://circleci.com/docs/guides/orchestrate/github-trigger-event-options/) ; son
// pipeline porte `pipeline.event.name` = `pull_request` et `pipeline.event.action` = `ready_for_review`
// (https://circleci.com/docs/guides/orchestrate/pipeline-variables/). `perimetre` le lit comme une PR, d'après l'API.
test('executer : pipeline `pull_request` (sortie du brouillon, déclencheur « PR marked ready for review ») : la PR, prête, est vérifiée contre sa base ; encore lue en brouillon, arrêt vert', async () => {
  for (const branche of ['feat/x', 'develop']) {
    const e = env({ CIRCLE_BRANCH: branche, EVENEMENT: 'pull_request', ACTION: 'ready_for_review' });
    const prete = await executer({ env: e, git: fauxGit().git, chercher: async () => pr(false, 'sujet/a'), attendre: immediat, chemins });
    assert.equal(prete.code, 0, branche);
    assert.deepEqual([prete.resultat.pret, prete.resultat.base, prete.resultat.evenement], [true, 'sujet/a', 'pr'], branche);
    const encore = await executer({ env: e, git: fauxGit().git, chercher: async () => pr(true, 'sujet/a'), attendre: immediat, chemins });
    assert.deepEqual([encore.code, encore.resultat.pret], [0, false], `${branche} : lue encore en brouillon`);
  }
});

test('executer : branche sans PR après l’attente : code 1, note « aucune PR : pousser après l’ouverture de la PR »', async () => {
  const h = horloge();
  const r = await executer({ env: env({ CIRCLE_BRANCH: 'feat/x', EVENEMENT: 'push' }), git: fauxGit().git, chercher: h.chercher, attendre: h.attendre, chemins });
  assert.equal(r.code, 1);
  assert.equal(h.maintenant, ATTENTE_MS);
  assert.ok(r.resultat.notes[0].includes(NOTE_SANS_PR));
  assert.equal(r.resultat.pret, false);
});

test('executer : PR prête vers develop : code 0, diff depuis le merge-base, titre vrai, hors origin/develop ; documentation seule saute le code', async () => {
  const g = fauxGit(['docs/adr/x.md']);
  const r = await executer({ env: env({ CIRCLE_BRANCH: 'feat/x', EVENEMENT: 'push' }), git: g.git, chercher: async () => pr(false), attendre: immediat, chemins });
  assert.equal(r.code, 0);
  assert.deepEqual([r.resultat.pret, r.resultat.code, r.resultat.doc, r.resultat.titre], [true, false, true, true]);
  assert.equal(r.resultat.pr, 7);
  assert.equal(r.resultat.de, 'b'.repeat(40));
  assert.equal(r.resultat.hors, 'origin/develop');
  assert.ok(g.appels.includes(`merge-base origin/develop ${'t'.repeat(40)}`), g.appels.join(' ; '));
  const main = await executer({ env: env({ CIRCLE_BRANCH: 'feat/x', EVENEMENT: 'push' }), git: fauxGit().git, chercher: async () => pr(false, 'main'), attendre: immediat, chemins });
  assert.equal(main.resultat.titre, false, 'pas de pr-titre vers main');
});

test('executer : branche sujet/<nom> sans PR : vérifiée contre develop sans attendre, code 0, pr nulle, pas de titre', async () => {
  const h = horloge();
  const g = fauxGit();
  const r = await executer({ env: env({ CIRCLE_BRANCH: 'sujet/refonte', EVENEMENT: 'push' }), git: g.git, chercher: h.chercher, attendre: h.attendre, chemins });
  assert.equal(r.code, 0);
  assert.equal(h.maintenant, 0);
  assert.deepEqual([r.resultat.pret, r.resultat.code, r.resultat.pr, r.resultat.base, r.resultat.titre], [true, true, null, 'develop', false]);
  assert.equal(r.resultat.de, 'm'.repeat(40), 'la plage part du merge-base avec develop');
});

test('executer : PR vers une autre base : code 0, pret faux (arrêt vert) ; push sur develop ou main : tout, sans lire de PR', async () => {
  const autre = await executer({ env: env({ CIRCLE_BRANCH: 'feat/x', EVENEMENT: 'push' }), git: fauxGit().git, chercher: async () => pr(false, 'feat/y'), attendre: immediat, chemins });
  assert.deepEqual([autre.code, autre.resultat.pret], [0, false]);
  let lue = false;
  const push = await executer({ env: env({ CIRCLE_BRANCH: 'develop', EVENEMENT: 'push' }), git: fauxGit().git, chercher: async () => ((lue = true), null), attendre: immediat, chemins });
  assert.equal(lue, false);
  assert.deepEqual([push.code, push.resultat.evenement, push.resultat.pret, push.resultat.code, push.resultat.de], [0, 'push', true, true, 'p'.repeat(40)]);
});

test('github : un dépôt mal formé n’entre dans aucune URL, refusé avant tout appel', async () => {
  assert.ok(DEPOT_VALIDE.test('MAJ-agency/skills.x_y'));
  for (const d of ['a', 'a/b/c', 'a/b?x=1', 'a/../b', '../b', './b', 'a/..', 'a/.', 'a/b#c', 'a b/c', 'a/b\n', 'a%2Fb/c'])
    assert.equal(DEPOT_VALIDE.test(d), false, d);
  await assert.rejects(github('pulls/1', { GITHUB_TOKEN_LECTURE: 'j', DEPOT: 'a/b?x=1', GITHUB_API_URL: 'http://127.0.0.1:9' }), /dépôt mal formé/);
  await assert.rejects(github('pulls/1', { DEPOT: 'a/b' }), /GITHUB_TOKEN_LECTURE absent/);
});

test('executer : la base que l’API donne n’entre dans git que si origin la connaît ; sinon rouge, aucun fetch', async () => {
  const g = fauxGit();
  const r = await executer({ env: env({ CIRCLE_BRANCH: 'feat/x', EVENEMENT: 'push' }), git: g.git, chercher: async () => pr(false, 'sujet/x; rm -rf /'), attendre: immediat, chemins });
  assert.equal(r.code, 1);
  assert.match(r.resultat.notes[0], /absente des branches de origin/);
  assert.ok(!g.appels.some((a) => a.startsWith('fetch') || a.startsWith('merge-base')), g.appels.join(' ; '));
  const connue = fauxGit();
  const ok = await executer({ env: env({ CIRCLE_BRANCH: 'feat/x', EVENEMENT: 'push' }), git: connue.git, chercher: async () => pr(false, 'sujet/a'), attendre: immediat, chemins });
  assert.equal(ok.code, 0);
  assert.ok(connue.appels.includes('fetch --quiet --force origin +refs/heads/sujet/a:refs/remotes/origin/sujet/a'));
});

// Sous GitHub Actions (A-41, A-42, A-48, A-49) : la PR vient de l'événement, la base des branches de origin du clone ;
// ni API, ni jeton, ni fetch. Un brouillon s'arrête vert sans vérification (P-79) ; un événement hors des déclencheurs de ci.yml est rouge.
const TETE = 'a'.repeat(40);
function fauxGitActions(fichiers = ['apps/api/src/a.ts'], { tete = TETE } = {}) {
  const appels = [];
  const git = (...args) => {
    appels.push(args.join(' '));
    if (args[0] === 'rev-parse') return args[1] === 'HEAD' ? tete : 'p'.repeat(40);
    if (args[0] === 'for-each-ref') return ['HEAD', 'develop', 'main', 'staging', 'sujet/a'].join('\n');
    if (args[0] === 'merge-base') return 'm'.repeat(40);
    if (args[0] === 'diff') return fichiers.join('\n');
    return '';
  };
  return { git, appels };
}
const evenementPr = (draft, base = 'develop', sha = TETE) => () => ({ pull_request: { number: 9, draft, base: { ref: base, sha: 'b'.repeat(40) }, head: { ref: 'feat/x', sha } } });
const actions = (e) => ({ GITHUB_ACTIONS: 'true', ...e });

test('Actions : PR prête vers develop : vérifiée contre sa base lue dans les branches de origin, sans fetch ni API', async () => {
  const g = fauxGitActions(['docs/adr/x.md']);
  const r = await executerActions({ env: actions({ GITHUB_EVENT_NAME: 'pull_request' }), git: g.git, evenement: evenementPr(false), chemins });
  assert.equal(r.code, 0);
  assert.deepEqual([r.resultat.pret, r.resultat.code, r.resultat.doc, r.resultat.titre, r.resultat.pr, r.resultat.base], [true, false, true, true, 9, 'develop']);
  assert.deepEqual([r.resultat.de, r.resultat.a, r.resultat.hors], ['m'.repeat(40), TETE, 'origin/develop']);
  assert.ok(g.appels.includes(`merge-base origin/develop ${TETE}`), g.appels.join(' ; '));
  assert.ok(!g.appels.some((a) => a.startsWith('fetch') || a.startsWith('ls-remote')), g.appels.join(' ; '));
  const main = await executerActions({ env: actions({ GITHUB_EVENT_NAME: 'pull_request' }), git: fauxGitActions().git, evenement: evenementPr(false, 'main'), chemins });
  assert.deepEqual([main.code, main.resultat.pret, main.resultat.code, main.resultat.titre], [0, true, true, false]);
});

// P-79 : l'ancienne attente (brouillon vérifié comme une PR prête, A-41) change avec la décision du produit.
test('Actions : PR en brouillon : arrêt vert immédiat, rien n’est vérifié (P-79) ; la sortie du brouillon relance un run qui la vérifie', async () => {
  const g = fauxGitActions();
  const r = await executerActions({ env: actions({ GITHUB_EVENT_NAME: 'pull_request' }), git: g.git, evenement: evenementPr(true, 'sujet/a'), chemins });
  assert.equal(r.code, 0);
  assert.deepEqual([r.resultat.pret, r.resultat.code, r.resultat.titre], [false, false, false]);
  assert.match(r.resultat.notes[0], /PR #9 en brouillon : arrêt immédiat, rien n'est vérifié/);
  const prete = await executerActions({ env: actions({ GITHUB_EVENT_NAME: 'pull_request' }), git: fauxGitActions().git, evenement: evenementPr(false, 'sujet/a'), chemins });
  assert.deepEqual([prete.resultat.pret, prete.resultat.base], [true, 'sujet/a']);
});

test('Actions : push sur develop ou main : tout, sans lire d’événement ; push ailleurs ou autre événement : rouge', async () => {
  let lu = false;
  const evenement = () => ((lu = true), {});
  for (const branche of ['develop', 'main']) {
    const r = await executerActions({ env: actions({ GITHUB_EVENT_NAME: 'push', GITHUB_REF_NAME: branche, GITHUB_SHA: TETE }), git: fauxGitActions().git, evenement, chemins });
    assert.deepEqual([r.code, r.resultat.evenement, r.resultat.pret, r.resultat.code, r.resultat.de, r.resultat.base], [0, 'push', true, true, 'p'.repeat(40), branche]);
  }
  assert.equal(lu, false);
  const ailleurs = await executerActions({ env: actions({ GITHUB_EVENT_NAME: 'push', GITHUB_REF_NAME: 'feat/x', GITHUB_SHA: TETE }), git: fauxGitActions().git, evenement, chemins });
  assert.deepEqual([ailleurs.code, ailleurs.resultat.pret], [1, false]);
  const decale = await executerActions({ env: actions({ GITHUB_EVENT_NAME: 'push', GITHUB_REF_NAME: 'develop', GITHUB_SHA: 'c'.repeat(40) }), git: fauxGitActions().git, evenement, chemins });
  assert.deepEqual([decale.code, decale.resultat.pret], [1, false]);
  for (const nom of ['workflow_dispatch', 'pull_request_target', '', undefined]) {
    const r = await executerActions({ env: actions({ GITHUB_EVENT_NAME: nom }), git: fauxGitActions().git, evenement, chemins });
    assert.deepEqual([r.code, r.resultat.pret], [1, false], `GITHUB_EVENT_NAME=${nom}`);
  }
});

test('Actions : PR vers une autre base : arrêt vert ; base inconnue du clone, sommet différent ou événement illisible : rouge, aucun diff', async () => {
  const autre = await executerActions({ env: actions({ GITHUB_EVENT_NAME: 'pull_request' }), git: fauxGitActions().git, evenement: evenementPr(false, 'feat/y'), chemins });
  assert.deepEqual([autre.code, autre.resultat.pret], [0, false]);
  const cas = [
    [evenementPr(false, 'sujet/x; rm -rf /'), /absente des branches de origin/],
    [evenementPr(false, 'develop', 'c'.repeat(40)), /pas à la tête de la PR/],
    [() => ({ pull_request: { number: '9', base: { ref: 'develop' }, head: { sha: TETE } } }), /illisible/],
    [() => ({ pull_request: { number: 9, base: { ref: 'develop' }, head: { sha: '$(id)' } } }), /illisible/],
    [() => ({}), /illisible/],
  ];
  for (const [evenement, note] of cas) {
    const g = fauxGitActions();
    const r = await executerActions({ env: actions({ GITHUB_EVENT_NAME: 'pull_request' }), git: g.git, evenement, chemins });
    assert.deepEqual([r.code, r.resultat.pret], [1, false]);
    assert.match(r.resultat.notes[0], note);
    assert.ok(!g.appels.some((a) => a.startsWith('merge-base') || a.startsWith('diff') || a.startsWith('fetch')), g.appels.join(' ; '));
  }
});

// Jobs lourds (scripts/ci/jobs.json) : `test-db` ne tourne sur une sous-PR de sujet que si elle touche l'API ou un paquet.
const jobs = { drapeaux: { api: ['apps/api/', 'packages/'] }, sansJobLourd: ['apps/web/', 'apps/mobile/'] };
const code = { code: true, doc: false };

test('jobsLourds : vrai si le diff touche un chemin du drapeau, faux sous sansJobLourd ou en documentation seule', () => {
  assert.deepEqual(jobsLourds(['apps/api/src/a.ts'], code, { jobs, chemins }).drapeaux, { api: true });
  assert.deepEqual(jobsLourds(['packages/contracts/x.ts', 'apps/web/p.tsx'], code, { jobs, chemins }).drapeaux, { api: true });
  assert.deepEqual(jobsLourds(['apps/web/p.tsx', 'docs/adr/x.md'], code, { jobs, chemins }).drapeaux, { api: false });
  assert.deepEqual(jobsLourds(['docs/adr/x.md'], { code: false, doc: true }, { jobs, chemins }).drapeaux, { api: false });
});

test('jobsLourds : dans le doute tout tourne — fichier hors des chemins classés, base main ou staging, diff vide, fichier de jobs absent ou défectueux', () => {
  const r = jobsLourds(['apps/web/p.tsx', 'pnpm-lock.yaml'], code, { jobs, chemins });
  assert.deepEqual(r.drapeaux, { api: true });
  assert.match(r.note, /hors des chemins classés, dont pnpm-lock\.yaml/);
  assert.deepEqual(jobsLourds(['apps/nouvelle/a.ts'], code, { jobs, chemins }).drapeaux, { api: true });
  assert.deepEqual(jobsLourds(['apps/web/p.tsx'], code, { jobs, chemins, tout: true }).drapeaux, { api: true });
  assert.deepEqual(jobsLourds([], code, { jobs, chemins }).drapeaux, { api: true });
  assert.deepEqual(jobsLourds(['apps/web/p.tsx'], code, { chemins }).drapeaux, { api: true }, 'sans fichier : `api` suit `code`');
  assert.deepEqual(jobsLourds(['apps/web/p.tsx'], code, { jobs: { drapeaux: { pret: ['x/'] } }, chemins }).drapeaux, { api: true });
});

test('defautsJobs : noms de drapeau réservés ou mal formés, listes vides, objet absent', () => {
  assert.deepEqual(defautsJobs(jobs), []);
  assert.equal(defautsJobs(undefined).length, 1);
  assert.equal(defautsJobs({ drapeaux: {} }).length, 1);
  assert.equal(defautsJobs({ drapeaux: { code: ['apps/api/'] } }).length, 1);
  assert.equal(defautsJobs({ drapeaux: { 'test-db': ['apps/api/'] } }).length, 1);
  assert.equal(defautsJobs({ drapeaux: { api: [] } }).length, 1);
  assert.equal(defautsJobs({ drapeaux: { api: ['apps/api/'] }, sansJobLourd: 'apps/web/' }).length, 1);
});

test('nonClasses : un dossier de apps/ ou packages/ sous aucun chemin est nommé (gate check:perimetre)', () => {
  assert.deepEqual(nonClasses(['apps/api', 'apps/web', 'packages/contracts', 'apps/admin'], jobs), ['apps/admin']);
  assert.deepEqual(nonClasses(['packages/ui'], { drapeaux: { api: ['packages/ui/src/'] } }), [], 'un chemin plus fin classe le dossier');
});

// Ticket 4 de strategie-de-ci (règle 7) : l'ancienne attente (PR vers develop : tout joue) change ; `jobs.json` y décide.
test('executer : hors API, vers un sujet comme vers develop : test-db arrêté ; push : joué ; brouillon : arrêté', async () => {
  const web = await executer({ env: env({ CIRCLE_BRANCH: 'feat/x', EVENEMENT: 'push' }), git: fauxGit(['apps/web/p.tsx']).git, chercher: async () => pr(false, 'sujet/a'), attendre: immediat, chemins, jobs });
  assert.equal(web.resultat.api, false);
  const develop = await executer({ env: env({ CIRCLE_BRANCH: 'feat/x', EVENEMENT: 'push' }), git: fauxGit(['apps/web/p.tsx']).git, chercher: async () => pr(false), attendre: immediat, chemins, jobs });
  assert.equal(develop.resultat.api, false);
  const push = await executer({ env: env({ CIRCLE_BRANCH: 'develop', EVENEMENT: 'push' }), git: fauxGit().git, chercher: async () => null, attendre: immediat, chemins, jobs });
  assert.equal(push.resultat.api, true);
  const brouillon = await executer({ env: env({ CIRCLE_BRANCH: 'feat/x', EVENEMENT: 'push' }), git: fauxGit().git, chercher: async () => pr(true), attendre: immediat, chemins, jobs });
  assert.equal(brouillon.resultat.api, false);
});

test('Actions : hors API, vers un sujet comme vers develop : api faux', async () => {
  const g = () => fauxGitActions(['apps/web/p.tsx']).git;
  const sujet = await executerActions({ env: actions({ GITHUB_EVENT_NAME: 'pull_request' }), git: g(), evenement: evenementPr(false, 'sujet/a'), chemins, jobs });
  assert.equal(sujet.resultat.api, false);
  const develop = await executerActions({ env: actions({ GITHUB_EVENT_NAME: 'pull_request' }), git: g(), evenement: evenementPr(false), chemins, jobs });
  assert.equal(develop.resultat.api, false);
});

// Ticket 4 de strategie-de-ci : la clé `ci` du contrat (`testDb`, `brouillon`), la branche staging, le pre-push.
/** Le même cas sous les deux CI : `{ code, resultat }`. `job` : le job qui joue le périmètre sous Actions. */
const CI_JOUEES = {
  CircleCI: ({ base = 'develop', draft = false, fichiers, ci, push, comparer, liste = chemins }) =>
    executer({ env: env({ CIRCLE_BRANCH: push ?? 'feat/x', EVENEMENT: 'push' }), git: fauxGit(fichiers).git, chercher: async () => pr(draft, base), attendre: immediat, chemins: liste, jobs, ci, comparer }),
  'GitHub Actions': async ({ base = 'develop', draft = false, fichiers, ci, push, job = 'test-db', comparer, liste = chemins }) =>
    executerActions({
      env: actions(push ? { GITHUB_EVENT_NAME: 'push', GITHUB_REF_NAME: push, GITHUB_SHA: TETE } : { GITHUB_EVENT_NAME: 'pull_request', GITHUB_JOB: job }),
      git: fauxGitActions(fichiers).git, evenement: evenementPr(draft, base), chemins: liste, jobs, ci, comparer,
    }),
};
const WEB = ['apps/web/p.tsx'];
const API = ['apps/api/src/a.ts'];
const DOC = ['docs/adr/x.md'];
const DEFAUTS = [undefined, null, {}, { prePush: 'qualite' }];

for (const [nom, jouer] of Object.entries(CI_JOUEES)) {
  const api = async (cas) => (await jouer(cas)).resultat.api;

  test(`${nom}, test-db vers develop : un diff sans API le saute, un diff d’API et un diff illisible le jouent ; la clé absente ou partielle vaut le défaut`, async () => {
    for (const ci of DEFAUTS)
      for (const base of ['develop', 'sujet/a']) {
        const dire = `${JSON.stringify(ci)} vers ${base}`;
        assert.equal(await api({ base, fichiers: WEB, ci }), false, dire);
        assert.equal(await api({ base, fichiers: API, ci }), true, dire);
        assert.equal(await api({ base, fichiers: [], ci }), true, `${dire}, diff illisible`);
        assert.equal(await api({ base, fichiers: DOC, ci }), false, `${dire}, documentation seule`);
      }
  });

  test(`${nom}, testDb à toujours : test-db joue vers develop et vers un sujet, jamais sur de la documentation seule ni sur un brouillon ; une valeur inconnue fait jouer`, async () => {
    for (const testDb of ['toujours', 'parfois'])
      for (const base of ['develop', 'sujet/a']) {
        assert.equal(await api({ base, fichiers: WEB, ci: { testDb } }), true, `${testDb} vers ${base}`);
        assert.equal(await api({ base, fichiers: DOC, ci: { testDb } }), false, `${testDb} vers ${base}, documentation seule`);
        assert.equal(await api({ base, draft: true, fichiers: API, ci: { testDb } }), false, `${testDb} vers ${base}, brouillon`);
      }
  });

  test(`${nom}, main et staging : tout joue sur une PR et à un push, la documentation seule saute test-db`, async () => {
    for (const branche of ['main', 'staging']) {
      const lue = await jouer({ base: branche, fichiers: WEB });
      assert.deepEqual([lue.code, lue.resultat.pret, lue.resultat.api, lue.resultat.titre], [0, true, true, false], branche);
      assert.equal(await api({ base: branche, fichiers: DOC }), false, `${branche}, documentation seule`);
      const push = await jouer({ push: branche, fichiers: WEB });
      assert.deepEqual([push.code, push.resultat.evenement, push.resultat.pret, push.resultat.api, push.resultat.base], [0, 'push', true, true, branche]);
    }
  });

  // Ticket 10 de strategie-de-ci : un push se compare à sa PR (scripts/ci/comparer-fusion.mjs, qui a son banc).
  const VERIFIE = { verifie: true, note: 'Code identique' };
  test(`${nom}, après une fusion : déjà vérifié, chaque job s'arrête vert ; sinon, ou sur une erreur, tout joue`, async () => {
    for (const branche of ['develop', 'main', 'staging']) {
      const recus = [];
      const vert = await jouer({ push: branche, comparer: async (cas) => (recus.push(cas), VERIFIE) });
      assert.deepEqual([vert.code, vert.resultat.evenement, vert.resultat.pret, vert.resultat.code, vert.resultat.api], [0, 'push', false, false, false], branche);
      assert.deepEqual(vert.resultat.notes, [`Push sur ${branche}.`, 'Code identique']);
      assert.deepEqual(recus.map(({ arrete, ...cas }) => cas), [{ sha: vert.resultat.tete_sha, branche, parent: 'p'.repeat(40) }]);
      const leve = async () => {
        throw new Error('module absent');
      };
      for (const [comparer, note] of [[async () => ({ verifie: false, note: 'Contrôle complet : x.' }), /x/], [leve, /^Contrôle complet : module absent\.$/], [async () => undefined, /^Contrôle complet/], [async () => ({ verifie: 'oui', note: 'x' }), /x/]]) {
        const { code: sortie, resultat } = await jouer({ push: branche, comparer });
        assert.deepEqual([sortie, resultat.pret, resultat.code, resultat.api], [0, true, true, true], branche);
        assert.match(resultat.notes[1], note);
      }
    }
  });

  test(`${nom}, apresFusionDevelop : absent ou comparer, develop compare ; tout ou une valeur inconnue, develop joue tout ; main et staging comparent toujours`, async () => {
    const compare = async (push, ci) => {
      let appels = 0;
      const { resultat } = await jouer({ push, ci, comparer: async () => (appels++, VERIFIE) });
      assert.equal(resultat.pret, appels === 0);
      return appels === 1;
    };
    for (const ci of [...DEFAUTS, { apresFusionDevelop: 'comparer' }]) assert.equal(await compare('develop', ci), true, JSON.stringify(ci));
    for (const apresFusionDevelop of ['tout', 'rien', 'autre', null, false]) {
      assert.equal(await compare('develop', { apresFusionDevelop }), false, String(apresFusionDevelop));
      for (const branche of ['main', 'staging']) assert.equal(await compare(branche, { apresFusionDevelop }), true, `${branche}, ${apresFusionDevelop}`);
    }
  });

  // A-29 : le périmètre a-t-il pu arrêter un job sur la PR ? Recalculé sur le diff du premier parent au commit poussé.
  test(`${nom}, après une fusion : un job arrêté par le diff se recalcule comme sur la PR ; un diff vide ou illisible lève`, async () => {
    const arrete = async (push, fichiers, ci) => {
      let cas;
      await jouer({ push, fichiers, ci, comparer: async (c) => ((cas = c), VERIFIE) });
      return cas.arrete();
    };
    for (const [fichiers, surDevelop, surMain] of [[WEB, true, false], [API, false, false], [[...WEB, ...API], false, false], [DOC, true, true], [['pnpm-lock.yaml'], false, false]]) {
      assert.equal(await arrete('develop', fichiers), surDevelop, `develop, ${fichiers}`);
      for (const branche of ['main', 'staging']) assert.equal(await arrete(branche, fichiers), surMain, `${branche}, ${fichiers}`);
    }
    assert.equal(await arrete('develop', WEB, { testDb: 'toujours' }), false, 'testDb à toujours : test-db a joué');
    await assert.rejects(arrete('develop', []), /ne change rien/);
  });

  test(`${nom}, une PR n'appelle pas la comparaison`, async () => {
    const comparer = async () => assert.fail('comparaison appelée sur une PR');
    for (const base of ['develop', 'main', 'sujet/a']) for (const draft of [false, true]) assert.equal((await jouer({ base, draft, fichiers: API, comparer })).code, 0);
  });
}

// Ticket 15 de strategie-de-ci (A-31) : la PR a pu sauter les tests des scripts installés (`check:bancs`).
const AVEC_BANCS = { ...chemins, controles: [{ nom: 'check:bancs', lit: [], horsDocumentation: ['scripts/', 'package.json'] }] };

test('le périmètre porte, comme du texte, la ligne qui annonce qu’il compte les tests des scripts installés', () => {
  assert.equal(BANCS_SI_TOUCHES, true);
  assert.match(readFileSync(new URL('./perimetre.mjs', import.meta.url), 'utf8'), /^export const BANCS_SI_TOUCHES = true;$/m);
});

test('jobArrete : vrai aussi quand la PR a sauté les tests des scripts installés ; vers main et staging, seulement en documentation seule', () => {
  const arrete = (branche, fichiers, liste = AVEC_BANCS) => jobArrete(fichiers, { branche, chemins: liste, jobs });
  assert.equal(arrete('develop', API), true, 'test-db a joué, les tests des scripts non');
  assert.equal(arrete('develop', [...API, 'scripts/chaine/passer.sh']), false, 'tout a joué');
  assert.equal(arrete('develop', API, chemins), false, 'sans `horsDocumentation`, ces tests jouent toujours');
  for (const branche of ['main', 'staging']) assert.equal(arrete(branche, API), false, branche);
  for (const branche of ['develop', 'main', 'staging']) assert.equal(arrete(branche, DOC), true, `${branche}, documentation seule`);
});

/** L'API GitHub d'une PR fusionnée, verte, au commit `sha` ; la CI du commit précédent rend `parentVert`. Pour `comparerFusion`. */
function apiDUneFusion(sousActions, { sha, parent, branche, parentVert }) {
  const tete = 'd'.repeat(40);
  const h = (heure) => `2026-01-05T${heure}:00Z`;
  const laPr = { number: 12, merged_at: h('12:00'), merge_commit_sha: sha, created_at: h('08:00'), draft: false, base: { ref: branche }, head: { sha: tete, label: 'o:feat/x' } };
  const jobsCi = ['perimetre', 'qualite', 'test-db'];
  const app = { id: 1, slug: 'github-actions' };
  const run = (event, conclusion) => ({ total_count: 1, workflow_runs: [{ id: 1, check_suite_id: 1, event, path: '.github/workflows/ci.yml', head_branch: event === 'push' ? branche : 'feat/x', created_at: h('09:00'), status: 'completed', conclusion }] });
  const checks = (conclusion) => ({ total_count: 2, check_runs: ['qualite', 'test-db'].map((name, i) => ({ id: i + 1, name, app, check_suite: { id: 1 }, status: 'completed', conclusion, started_at: h('09:01') })) });
  const statuts = (state) => jobsCi.flatMap((j, i) => ['pending', state].map((s, k) => ({ id: 2 * i + k + 1, context: `ci/circleci: ${j}`, state: s, created_at: h(k ? '09:20' : '09:01'), target_url: `https://app.circleci.com/workflow/${'0'.repeat(36)}/job/${j}` })));
  const duParent = parentVert ? 'success' : 'failure';
  return async (chemin) => {
    const { pathname, searchParams } = new URL(chemin, 'http://x/');
    const reponses = {
      pulls: [],
      [`commits/${sha}/pulls`]: [laPr],
      [`commits/${tete}/pulls`]: [laPr],
      [`git/commits/${sha}`]: { tree: { sha: 'c'.repeat(40) } },
      [`git/commits/${tete}`]: { tree: { sha: 'c'.repeat(40) } },
      [`rules/branches/${branche}`]: [{ type: 'required_status_checks', parameters: { required_status_checks: [{ context: sousActions ? 'qualite' : 'ci/circleci: qualite' }] } }],
      [`branches/${branche}`]: { protection: { enabled: false } },
      'issues/12/events': [],
      'actions/runs': searchParams.get('head_sha') === parent ? run('push', duParent) : run('pull_request', 'success'),
      [`commits/${parent}/check-runs`]: checks(duParent),
      [`commits/${tete}/check-runs`]: sousActions ? checks('success') : { total_count: 0, check_runs: [] },
      [`commits/${parent}/statuses`]: sousActions ? [] : statuts(duParent),
      [`commits/${tete}/statuses`]: sousActions ? [] : statuts('success'),
    };
    const cle = pathname.slice(1);
    if (!(cle in reponses)) throw new Error(`appel inattendu : ${chemin}`);
    return { corps: reponses[cle], suite: false };
  };
}

for (const [nom, jouer] of Object.entries(CI_JOUEES))
  test(`${nom}, après la fusion d’une PR d’API qui a sauté les tests des scripts installés : commit précédent rouge, contrôle complet ; vert, arrêt ; décision en erreur, contrôle complet même vert`, async () => {
    const { comparerFusion } = await import('./comparer-fusion.mjs');
    const sousActions = nom === 'GitHub Actions';
    // Les sha du faux git ne sont pas hexadécimaux : la comparaison les refuserait.
    const vrais = { sha: 'a'.repeat(40), parent: 'e'.repeat(40) };
    const comparer = (parentVert) => (cas) =>
      comparerFusion({
        ...cas, ...vrais, ci: sousActions ? 'actions' : 'circleci', proprietaire: 'o', attendre: immediat,
        lire: apiDUneFusion(sousActions, { ...cas, ...vrais, parentVert }),
        config: () => 'workflows:\n  push:\n    jobs:\n      - perimetre\n      - qualite\n      - test-db\n',
      });
    const pret = async (cas) => (await jouer({ push: 'develop', fichiers: API, liste: AVEC_BANCS, ...cas })).resultat;
    const rouge = await pret({ comparer: comparer(false) });
    assert.equal(rouge.pret, true, rouge.notes[1]);
    assert.match(rouge.notes[1], /^Contrôle complet : .*rouge.*commit précédent de develop/);
    const vert = await pret({ comparer: comparer(true) });
    assert.equal(vert.pret, false, vert.notes[1]);
    // Une PR qui a tout joué n'a pas besoin du commit précédent.
    assert.equal((await pret({ fichiers: [...API, 'scripts/x.mjs'], comparer: comparer(false) })).pret, false);
    const enErreur = { ...chemins, get controles() { throw new Error('liste cassée'); } };
    const erreur = await pret({ liste: enErreur, comparer: comparer(true) });
    assert.equal(erreur.pret, true);
    assert.match(erreur.notes[1], /^Contrôle complet : .*liste cassée/);
  });

test('CircleCI : un pipeline lancé à la main, ou par un autre événement qu’un push, joue tout sans comparer', async () => {
  for (const evenement of ['api', 'schedule', '', undefined])
    for (const branche of ['develop', 'main', 'staging']) {
      const comparer = async () => assert.fail('comparaison appelée');
      const { resultat } = await executer({ env: env({ CIRCLE_BRANCH: branche, EVENEMENT: evenement }), git: fauxGit().git, chercher: sansPr, attendre: immediat, chemins, jobs, comparer });
      assert.deepEqual([resultat.pret, resultat.api], [true, true], `${evenement} sur ${branche}`);
      assert.match(resultat.notes[1], /^Contrôle complet : ce pipeline n'est pas lancé par un push/);
    }
});

// Le script joué en entier, l'API GitHub remplacée par un serveur local : le jeton, les pages, la sortie, sous les deux CI.
test('en ligne de commande, à un push : arrêt vert, puis contrôle complet sans jeton ou sur une erreur de l’API ; sous CircleCI, une PR ouverte de develop vers main ou staging fait tout jouer, un brouillon non', async () => {
  const dossier = mkdtempSync(join(tmpdir(), 'perimetre-'));
  const g = (...args) => execFileSync('git', ['-C', dossier, '-c', 'user.name=a', '-c', 'user.email=a@exemple.test', '-c', 'commit.gpgsign=false', ...args], { encoding: 'utf8' }).trim();
  const tete = 'b'.repeat(40);
  const h = (heure) => `2026-01-05T${heure}:00Z`;
  let ouvertes = [];
  let panne = false;
  const recus = [];
  let sha;
  let parent;
  const serveur = createServer((req, res) => {
    const { pathname, searchParams } = new URL(req.url, 'http://x');
    recus.push(req.headers.authorization);
    const chemin = pathname.replace('/repos/o/d/', '');
    const laPr = { number: 12, merged_at: h('12:00'), merge_commit_sha: sha, created_at: h('08:00'), draft: false, base: { ref: 'develop' }, head: { sha: tete, label: 'o:feat/x' } };
    const app = { id: 1, slug: 'github-actions' };
    const statut = (id, context, state, heure) => ({ id, context, state, created_at: h(heure), target_url: `https://app.circleci.com/workflow/${'0'.repeat(36)}/job/${context.slice(13)}` });
    const reponses = {
      pulls: searchParams.get('state') === 'open' ? ouvertes : [],
      [`commits/${sha}/pulls`]: [laPr],
      [`commits/${tete}/pulls`]: [laPr],
      // Le parent, un push direct dont la CI est rouge.
      [`commits/${parent}/statuses`]: ['perimetre', 'qualite', 'test-db'].map((j, i) => statut(i + 90, `ci/circleci: ${j}`, 'failure', '07:00')),
      [`git/commits/${sha}`]: { tree: { sha: 'c'.repeat(40) } },
      [`git/commits/${tete}`]: { tree: { sha: 'c'.repeat(40) } },
      'rules/branches/develop': [{ type: 'required_status_checks', parameters: { required_status_checks: [{ context: exige }] } }],
      'branches/develop': { protection: { enabled: false } },
      'issues/12/events': [],
      'actions/runs': searchParams.get('head_sha') === parent ? { total_count: 0, workflow_runs: [] } : { total_count: 1, workflow_runs: [{ id: 1, check_suite_id: 1, event: 'pull_request', path: '.github/workflows/ci.yml', created_at: h('09:00'), status: 'completed', conclusion: 'success' }] },
      [`commits/${tete}/check-runs`]: { total_count: 1, check_runs: [{ id: 1, name: 'qualite', app, check_suite: { id: 1 }, status: 'completed', conclusion: 'success', started_at: h('09:01') }] },
      [`commits/${tete}/statuses`]: ['perimetre', 'qualite', 'test-db'].flatMap((j, i) => [statut(2 * i + 1, `ci/circleci: ${j}`, 'pending', '09:01'), statut(2 * i + 2, `ci/circleci: ${j}`, 'success', '09:20')]),
    };
    res.writeHead(panne || !(chemin in reponses) ? 500 : 200, { 'content-type': 'application/json' });
    res.end(JSON.stringify(reponses[chemin] ?? {}));
  });
  let exige = 'qualite';
  await new Promise((r) => serveur.listen(0, '127.0.0.1', r));
  try {
    for (const f of ['ci/perimetre.mjs', 'ci/comparer-fusion.mjs', 'verify/ci.mjs']) {
      mkdirSync(dirname(join(dossier, 'scripts', f)), { recursive: true });
      copyFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', f), join(dossier, 'scripts', f));
    }
    mkdirSync(join(dossier, '.circleci'));
    writeFileSync(join(dossier, '.circleci/config.yml'), 'workflows:\n  push:\n    jobs:\n      - perimetre\n      - qualite\n      - test-db\n');
    g('init', '--quiet');
    g('add', '.');
    g('commit', '--quiet', '--no-gpg-sign', '-m', 'a');
    parent = g('rev-parse', 'HEAD');
    // Une PR de code, qui n'a arrêté aucun job.
    mkdirSync(join(dossier, 'packages'));
    writeFileSync(join(dossier, 'packages/a.ts'), 'a');
    g('add', '.');
    g('commit', '--quiet', '-m', 'b');
    sha = g('rev-parse', 'HEAD');
    const jouer = (plus) =>
      new Promise((fini) => {
        const enfant = spawn(process.execPath, ['scripts/ci/perimetre.mjs'], {
          cwd: dossier,
          env: { PATH: process.env.PATH, GITHUB_API_URL: `http://127.0.0.1:${serveur.address().port}`, GITHUB_TOKEN_LECTURE: 'jeton', ...plus },
        });
        let sortie = '';
        for (const flux of [enfant.stdout, enfant.stderr]) flux.on('data', (d) => (sortie += d));
        enfant.on('close', (code) => fini({ code, sortie }));
      });
    const enActions = { GITHUB_ACTIONS: 'true', GITHUB_EVENT_NAME: 'push', GITHUB_REF_NAME: 'develop', GITHUB_SHA: sha, GITHUB_REPOSITORY: 'o/d', GITHUB_OUTPUT: join(dossier, 'sorties') };
    const enCircleci = { CIRCLE_BRANCH: 'develop', CIRCLE_SHA1: sha, EVENEMENT: 'push', CIRCLE_PROJECT_USERNAME: 'o', CIRCLE_PROJECT_REPONAME: 'd' };
    const arret = async (plus) => {
      const { code: lu, sortie } = await jouer(plus);
      assert.equal(lu, 0, sortie);
      assert.match(sortie, /Code identique à celui de la PR #12, contrôles verts : rien à rejouer\./);
      assert.match(sortie, /"pret":false/);
    };
    const complet = async (plus, motif) => {
      const { code: lu, sortie } = await jouer(plus);
      assert.equal(lu, 0, sortie);
      assert.match(sortie, motif);
      assert.match(sortie, /"pret":true/);
    };
    await arret(enActions);
    assert.match(readFileSync(enActions.GITHUB_OUTPUT, 'utf8'), /^pret=false$/m);
    assert.deepEqual([...new Set(recus)], ['Bearer jeton']);
    await complet({ ...enActions, GITHUB_TOKEN_LECTURE: '' }, /Contrôle complet : GITHUB_TOKEN_LECTURE absent/);
    exige = 'ci/circleci: qualite';
    await arret(enCircleci);
    for (const ref of ['main', 'staging']) {
      ouvertes = [{ number: 20, draft: false, base: { ref }, head: { sha } }];
      await complet(enCircleci, new RegExp(`Contrôle complet : la PR #20, de develop vers ${ref}`));
      ouvertes[0].draft = true;
      await arret(enCircleci);
    }
    // Une PR qui a pu arrêter test-db : la CI du parent compte.
    mkdirSync(join(dossier, 'scripts/ci'), { recursive: true });
    writeFileSync(join(dossier, 'scripts/ci/jobs.json'), JSON.stringify({ drapeaux: { api: ['apps/api/'] }, sansJobLourd: ['packages/'] }));
    await complet(enActions, /Contrôle complet : aucun run de \.github\/workflows\/ci\.yml n'a vérifié le commit précédent de develop/);
    await complet(enCircleci, /Contrôle complet : le contrôle « ci\/circleci: qualite » est rouge sur le commit précédent de develop/);
    panne = true;
    await complet(enCircleci, /Contrôle complet : API GitHub .* : 500/);
    await complet(enActions, /Contrôle complet : API GitHub .* : 500/);
  } finally {
    serveur.close();
    rmSync(dossier, { recursive: true, force: true });
  }
});

test('brouillon, CircleCI : `ci.brouillon` nomme les jobs qui jouent ; `pret` reste faux, et le diff est lu comme sur la PR prête', async () => {
  const jouer = (cas) => CI_JOUEES.CircleCI({ draft: true, ci: { brouillon: ['test-db'] }, ...cas });
  for (const [fichiers, attendu] of [[API, true], [WEB, false], [DOC, false], [[], true]]) {
    const { code: sortie, resultat } = await jouer({ fichiers });
    assert.deepEqual([sortie, resultat.pret, resultat.brouillon, resultat.api], [0, false, ['test-db'], attendu], fichiers.join());
    assert.equal(resultat.base, 'develop');
    assert.match(resultat.notes[0], /en brouillon : seuls jouent test-db .*Le vert des autres jobs ne prouve rien/);
  }
  assert.equal((await jouer({ fichiers: WEB, ci: { brouillon: ['test-db'], testDb: 'toujours' } })).resultat.api, true, 'test-db y suit testDb');
  assert.deepEqual((await jouer({ fichiers: API, base: 'feat/y' })).resultat.brouillon, [], 'une base non vérifiée : rien ne joue');
  for (const ci of [...DEFAUTS, { brouillon: 'test-db' }]) {
    const { code: sortie, resultat } = await jouer({ fichiers: API, ci });
    assert.deepEqual([sortie, resultat.pret, resultat.brouillon, resultat.api], [0, false, [], false], JSON.stringify(ci));
  }
  assert.deepEqual((await CI_JOUEES.CircleCI({ fichiers: API, ci: { brouillon: ['test-db'] } })).resultat.brouillon, [], 'hors brouillon');
});

test('brouillon, GitHub Actions : le job que nomme `ci.brouillon` joue, les autres s’arrêtent verts', async () => {
  const jouer = (cas) => CI_JOUEES['GitHub Actions']({ draft: true, ci: { brouillon: ['test-db'] }, ...cas });
  for (const [fichiers, attendu] of [[API, true], [WEB, false], [DOC, false]]) {
    const { code: sortie, resultat } = await jouer({ fichiers });
    assert.deepEqual([sortie, resultat.pret, resultat.api], [0, true, attendu], fichiers.join());
  }
  for (const cas of [{ job: 'qualite' }, { job: undefined, ci: { brouillon: ['qualite'] } }, { ci: undefined }, { ci: {} }]) {
    const { code: sortie, resultat } = await jouer({ fichiers: API, ...cas });
    assert.deepEqual([sortie, resultat.pret, resultat.api], [0, false, false], JSON.stringify(cas));
  }
});

test('reglagesCi : les défauts du gabarit ; testDbAuPrePush : les cas d’une PR vers develop', () => {
  assert.deepEqual(REGLAGES_CI, { prePush: 'qualite', brouillon: [], testDb: 'si-concerne', apresFusionDevelop: 'comparer' });
  for (const ci of [...DEFAUTS, 'x', []]) assert.deepEqual(reglagesCi(ci), { testDb: 'si-concerne', brouillon: [], apresFusionDevelop: 'comparer' }, JSON.stringify(ci));
  const joue = (fichiers, ci) => testDbAuPrePush({ fichiers, chemins, jobs, ci });
  assert.deepEqual([joue(API), joue(WEB), joue(DOC), joue([])], [true, false, false, true]);
  assert.deepEqual([joue(WEB, { testDb: 'toujours' }), joue(DOC, { testDb: 'toujours' })], [true, false]);
  assert.equal(testDbAuPrePush({ fichiers: WEB, chemins }), true, 'sans jobs.json : il joue');
});
