// `node --test scripts/ci/perimetre.test.mjs` : décisions du job `perimetre` de CircleCI (scripts/ci/perimetre.mjs).
// Un vert prouve une vérification : brouillon et branche sans PR rouges, branche du capitaine vérifiée contre
// develop sans attendre, base hors develop, main et sujet/ seule arrêtée verte. L'attente est injectée.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  ATTENTE_MS,
  NOTE_SANS_PR,
  baseVerifiee,
  brancheDuCapitaine,
  decider,
  DEPOT_VALIDE,
  depot,
  documentationSeule,
  github,
  executer,
  lirePr,
  mode,
  verdict,
} from './perimetre.mjs';

const chemins = { exclus: ['docs/agents/gabarits/'], prefixes: ['docs/adr/', 'docs/agents/', 'README.md'], extensions: [] };
const pr = (draft, base = 'develop') => ({ number: 7, draft, base: { ref: base, sha: 'b'.repeat(40) } });

test('documentation seule : sous un préfixe de la liste, hors exclus ; une liste vide jamais', () => {
  assert.equal(documentationSeule(['docs/adr/x.md', 'README.md'], chemins), true);
  assert.equal(documentationSeule(['docs/agents/gabarits/regle.md'], chemins), false);
  assert.equal(documentationSeule(['CLAUDE.md'], chemins), false);
  assert.equal(documentationSeule(['docs/adr/x.md', 'apps/api/src/a.ts'], chemins), false);
  assert.equal(documentationSeule([], chemins), false);
});

test('decider : un diff vide, ou sans liste lisible, vérifie tout ; de la documentation seule saute le code', () => {
  assert.deepEqual([decider([], chemins).code, decider([], chemins).doc], [true, false]);
  assert.deepEqual([decider(['docs/adr/x.md']).code, decider(['docs/adr/x.md']).doc], [true, false]);
  const doc = decider(['docs/adr/x.md'], chemins);
  assert.deepEqual([doc.code, doc.doc], [false, true]);
  const code = decider(['.circleci/config.yml'], chemins);
  assert.deepEqual([code.code, code.doc], [true, false]);
});

test('mode : develop et main hors événement de PR sont des fusions, toute autre branche une PR', () => {
  assert.equal(mode('push', 'develop'), 'push');
  assert.equal(mode('push', 'main'), 'push');
  assert.equal(mode('api', 'develop'), 'push');
  assert.equal(mode('push', 'feat/x'), 'pr');
  assert.equal(mode('push', 'sujet/x'), 'pr');
  assert.equal(mode('pull_request', 'develop'), 'pr');
});

test('bases vérifiées : develop, main et les sujets ; branches du capitaine : sujet/ et livraison/', () => {
  for (const b of ['develop', 'main', 'sujet/refonte']) assert.equal(baseVerifiee(b), true, b);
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

test('PR en brouillon : rouge, la note dit de sortir du brouillon puis pousser ; un pipeline manuel la vérifie', () => {
  const v = verdict(pr(true), 'feat/x', false);
  assert.equal(v.etat, 'rouge');
  assert.match(v.note, /PR #7 en brouillon/);
  assert.match(v.note, /sortir du brouillon, puis pousser/);
  assert.match(v.note, /fermer la PR et la rouvrir hors brouillon/);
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

test('PR vers une base hors develop, main et sujet/ : arrêt vert, seul vert sans vérification', () => {
  const v = verdict(pr(false, 'feat/y'), 'feat/x', false);
  assert.equal(v.etat, 'arret');
  assert.match(v.note, /base hors develop, main et sujet\//);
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
    if (args[0] === 'ls-remote') return ['develop', 'main', 'sujet/a', 'sujet/refonte'].map((b) => `${'0'.repeat(40)}\trefs/heads/${b}`).join('\n');
    return '';
  };
  return { git, appels };
}
const sansPr = async () => null;
const immediat = async () => {};
const env = (e) => ({ CIRCLE_SHA1: 't'.repeat(40), ...e });

test('executer : PR en brouillon poussée : code 1 (job rouge), JSON écrit avec pret faux et la note', async () => {
  const g = fauxGit();
  const r = await executer({ env: env({ CIRCLE_BRANCH: 'feat/x', EVENEMENT: 'push' }), git: g.git, chercher: async () => pr(true), attendre: immediat, chemins });
  assert.equal(r.code, 1);
  assert.equal(r.resultat.pret, false);
  assert.equal(r.resultat.titre, false);
  assert.match(r.resultat.notes[0], /brouillon/);
  assert.deepEqual(g.appels, [], 'aucun diff lu : rien n’est vérifié');
});

test('executer : seul un pipeline `api` vérifie un brouillon ; un événement vide, inconnu ou planifié le laisse rouge', async () => {
  for (const [evenement, code] of [['api', 0], ['', 1], ['schedule', 1], ['custom_webhook', 1], [undefined, 1]]) {
    const r = await executer({ env: env({ CIRCLE_BRANCH: 'feat/x', EVENEMENT: evenement }), git: fauxGit().git, chercher: async () => pr(true), attendre: immediat, chemins });
    assert.equal(r.code, code, `EVENEMENT=${evenement}`);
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
