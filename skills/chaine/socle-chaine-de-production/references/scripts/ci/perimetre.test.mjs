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
  depot,
  documentationSeule,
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

test('lirePr : toujours aucune PR après 3 minutes au plus : null, puis rouge', async () => {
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
