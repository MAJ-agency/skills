// `node --test scripts/verify/circleci-valider.test.mjs` : `pnpm check:circleci` (circleci-valider.mjs), joué dans un
// projet jouet contre un faux binaire `circleci` mis sur le PATH, ou sans lui. Aucun saut.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const ICI = fileURLToPath(new URL('.', import.meta.url));
const somme = 'a'.repeat(64);
const DURCIE = `version: 2.1\njobs:\n  a:\n    docker:\n      - image: cimg/node:24.22.3@sha256:${somme}\n    steps: [checkout]\n`;
const dossiers = [];
after(() => {
  for (const d of dossiers) rmSync(d, { recursive: true, force: true });
});

/** Un projet jouet : les deux scripts sous scripts/verify/, la config donnée, un PATH sans `circleci` (sauf `faux`). */
function projet(config = DURCIE, faux = null) {
  const d = mkdtempSync(join(tmpdir(), 'circleci-valider-'));
  dossiers.push(d);
  mkdirSync(join(d, 'scripts/verify'), { recursive: true });
  for (const f of ['circleci-valider.mjs', 'circleci-durcie.mjs']) copyFileSync(join(ICI, f), join(d, 'scripts/verify', f));
  mkdirSync(join(d, '.circleci'));
  writeFileSync(join(d, '.circleci/config.yml'), config);
  const bin = join(d, 'bin');
  mkdirSync(bin);
  if (faux !== null) {
    writeFileSync(join(bin, 'circleci'), `#!/bin/sh\necho "$PWD|$*" >> ${JSON.stringify(join(d, 'appels.log'))}\n${faux}\n`);
    chmodSync(join(bin, 'circleci'), 0o755);
  }
  return d;
}

function jouer(d, env = {}) {
  const base = { PATH: join(d, 'bin'), HOME: d };
  const r = spawnSync(process.execPath, [join(d, 'scripts/verify/circleci-valider.mjs')], { cwd: d, env: { ...base, ...env }, encoding: 'utf8' });
  const log = join(d, 'appels.log');
  return { ...r, appels: existsSync(log) ? readFileSync(log, 'utf8') : '' };
}

test('hors CI, sans `circleci` sur le PATH : saut annoncé, sortie 0', () => {
  const r = jouer(projet());
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /CLI circleci absente hors CI : `circleci config validate` sauté/);
});

test('sous CIRCLECI=true, sans la CLI : rouge', () => {
  const r = jouer(projet(), { CIRCLECI: 'true' });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stderr, /CLI circleci absente sous CircleCI/);
});

test('avec la CLI : `circleci config validate .circleci/config.yml` à la racine du projet ; son refus est rouge', () => {
  const d = projet(DURCIE, 'exit 0');
  const r = jouer(d, { CIRCLECI: 'true' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(r.appels, `${d}|config validate .circleci/config.yml\n`);
  const refus = jouer(projet(DURCIE, 'echo "Error: config invalide" >&2; exit 255'));
  assert.notEqual(refus.status, 0);
  assert.match(refus.stderr, /refuse \.circleci\/config\.yml/);
});

test('une config non durcie est rouge avant toute validation', () => {
  const d = projet('version: 2.1\norbs:\n  node: circleci/node@6.1.0\n', 'exit 0');
  const r = jouer(d);
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout, /orbe interdit/);
  assert.equal(r.appels, '', 'la CLI n’est pas appelée');
});
