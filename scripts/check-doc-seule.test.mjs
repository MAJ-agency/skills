// Le mode documentation seule de `scripts/check.mjs` (gabarit de `socle-monorepo`, CHECK_DOC_SEULE=1) : il ne suppose
// rien de la chaîne. Joué dans un monorepo posé sans elle (le gabarit et sa liste seuls), puis dans le dépôt « chaîne
// seule » (`poserLaChaineSeule`), où la pose a inséré check:tickets, check:settings, check:index-fusion, le gate de la CI choisie et check:perimetre
// (hors de la liste de documentation seule : un diff de documentation ne touche aucun workflow). Les outils sont de faux
// binaires qui notent leur appel : seul l'ordre des étapes est jugé.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { poserLaChaineSeule, RACINE } from './pose-du-socle.mjs';

const GABARIT = join(RACINE, 'skills/monorepo/socle-monorepo/references/racine/scripts');
const dossiers = [];
after(() => {
  for (const d of dossiers) rmSync(d, { recursive: true, force: true });
});
const temporaire = () => {
  const d = mkdtempSync(join(tmpdir(), 'check-doc-seule-'));
  dossiers.push(d);
  return d;
};

/** Joue `node scripts/check.mjs` dans `projet`, `turbo`, `eslint` et `pnpm` remplacés par des binaires qui notent leur appel. */
function jouer(projet, env = {}) {
  const bin = join(projet, '.faux-bin');
  const log = join(projet, '.appels.log');
  mkdirSync(bin, { recursive: true });
  for (const outil of ['turbo', 'eslint', 'pnpm']) {
    writeFileSync(join(bin, outil), `#!/bin/sh\necho "${outil} $*" >> ${JSON.stringify(log)}\n`);
    chmodSync(join(bin, outil), 0o755);
  }
  rmSync(log, { force: true });
  const r = spawnSync(process.execPath, ['scripts/check.mjs'], { cwd: projet, env: { PATH: `${bin}:/usr/bin:/bin`, HOME: projet, ...env }, encoding: 'utf8' });
  return { ...r, appels: existsSync(log) ? readFileSync(log, 'utf8').trim().split('\n') : [] };
}

const TOUTES = ['turbo run build', 'eslint .', 'pnpm check:contexte', 'turbo run typecheck', 'turbo run test', 'turbo run check:cycles', 'turbo run check:gates'];

test('monorepo posé sans la chaîne : CHECK_DOC_SEULE=1 ne joue que check:contexte ; sans lui, toutes les étapes', () => {
  const projet = temporaire();
  mkdirSync(join(projet, 'scripts'));
  for (const f of ['check.mjs', 'chemins-documentation.json']) copyFileSync(join(GABARIT, f), join(projet, 'scripts', f));
  const doc = jouer(projet, { CHECK_DOC_SEULE: '1' });
  assert.equal(doc.status, 0, doc.stdout + doc.stderr);
  assert.deepEqual(doc.appels, ['pnpm check:contexte']);
  assert.match(doc.stdout, /check — documentation seule : check:contexte\./);
  assert.match(doc.stdout, /✔ check — 1 étapes vertes/);
  for (const valeur of [undefined, '0']) {
    const tout = jouer(projet, valeur === undefined ? {} : { CHECK_DOC_SEULE: valeur });
    assert.equal(tout.status, 0, tout.stdout + tout.stderr);
    assert.deepEqual(tout.appels, TOUTES, `CHECK_DOC_SEULE=${valeur}`);
  }
});

test('liste absente ou illisible : CHECK_DOC_SEULE=1 joue toutes les étapes, et le dit', () => {
  const projet = temporaire();
  mkdirSync(join(projet, 'scripts'));
  copyFileSync(join(GABARIT, 'check.mjs'), join(projet, 'scripts/check.mjs'));
  const absente = jouer(projet, { CHECK_DOC_SEULE: '1' });
  assert.deepEqual(absente.appels, TOUTES);
  assert.match(absente.stdout, /illisible : toutes les étapes/);
  writeFileSync(join(projet, 'scripts/chemins-documentation.json'), '{ "etapes": ');
  assert.deepEqual(jouer(projet, { CHECK_DOC_SEULE: '1' }).appels, TOUTES);
  writeFileSync(join(projet, 'scripts/chemins-documentation.json'), '{ "etapes": "check:contexte" }\n');
  assert.deepEqual(jouer(projet, { CHECK_DOC_SEULE: '1' }).appels, TOUTES, '`etapes` qui n’est pas une liste');
});

test('une étape rouge en documentation seule arrête check et rend sa sortie', () => {
  const projet = temporaire();
  mkdirSync(join(projet, 'scripts'));
  for (const f of ['check.mjs', 'chemins-documentation.json']) copyFileSync(join(GABARIT, f), join(projet, 'scripts', f));
  jouer(projet);
  writeFileSync(join(projet, '.faux-bin/pnpm'), '#!/bin/sh\nexit 4\n');
  const r = spawnSync(process.execPath, ['scripts/check.mjs'], { cwd: projet, env: { PATH: `${join(projet, '.faux-bin')}:/usr/bin:/bin`, HOME: projet, CHECK_DOC_SEULE: '1' }, encoding: 'utf8' });
  assert.equal(r.status, 4, r.stdout + r.stderr);
  assert.match(r.stderr, /échec à l'étape « check:contexte »/);
});

for (const [ci, gate] of [['circleci', 'pnpm check:circleci'], ['actions', 'pnpm check:actions']])
  test(`dépôt « chaîne seule » sous ${ci} : CHECK_DOC_SEULE=1 joue les étapes de documentation que la pose a insérées, dans leur ordre`, () => {
    const projet = join(temporaire(), 'projet');
    poserLaChaineSeule(projet, { ci });
    const doc = jouer(projet, { CHECK_DOC_SEULE: '1' });
    assert.equal(doc.status, 0, doc.stdout + doc.stderr);
    // `check:circleci` lit de la documentation (la liste blanche le nomme) ; `check:actions` et `check:perimetre` non.
    assert.deepEqual(doc.appels, ['pnpm check:tickets', 'pnpm check:contexte', 'pnpm check:settings', ...(ci === 'circleci' ? [gate] : [])]);
    const tout = jouer(projet);
    // P-79 : sous CircleCI, `check:actions` s'ajoute après `check:circleci` (le workflow de relance de CircleCI).
    const gates = ci === 'circleci' ? [gate, 'pnpm check:actions'] : [gate];
    assert.deepEqual(tout.appels, ['turbo run build', 'eslint .', 'pnpm check:tickets', 'pnpm check:contexte', 'pnpm check:settings', 'pnpm check:index-fusion', ...gates, 'pnpm check:perimetre', 'turbo run typecheck', 'turbo run test', 'turbo run check:cycles', 'turbo run check:gates']);
  });
