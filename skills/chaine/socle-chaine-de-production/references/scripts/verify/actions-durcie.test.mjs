// `node --test scripts/verify/actions-durcie.test.mjs` : règles du gate actions-durcie, et les workflows posés.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { ecarts } from './actions-durcie.mjs';

// Posés dans un projet, les workflows sont sous `.github/workflows/` : ceux de la CI GitHub Actions, ou, sous CircleCI, le
// seul workflow de relance (P-79) ; dans le plugin, les trois gabarits du socle de la chaîne.
const NOMS = ['ci.yml', 'pr-titre.yml', 'relancer-circleci.yml'];
const PROJET = NOMS.some((f) => existsSync(new URL(`../../.github/workflows/${f}`, import.meta.url)));
const WORKFLOWS = PROJET
  ? NOMS.map((f) => new URL(`../../.github/workflows/${f}`, import.meta.url)).filter((u) => existsSync(u))
  : NOMS.map((f) => new URL(`../../ci/${f}`, import.meta.url));
const SHA = 'a'.repeat(40);
const tete = 'name: x\non: [pull_request]\npermissions:\n  contents: read\njobs:\n  j:\n    runs-on: ubuntu-24.04\n    steps:\n';
const checkout = `      - uses: actions/checkout@${SHA} # v4.4.0\n        with:\n          persist-credentials: false\n`;

test('les workflows Actions (posés, ou les gabarits du plugin) passent le gate', () => {
  for (const w of WORKFLOWS) assert.deepEqual(ecarts(readFileSync(w, 'utf8')), [], String(w));
});

test('un workflow minimal durci passe', () => {
  assert.deepEqual(ecarts(`${tete}${checkout}      - run: echo ok\n`), []);
});

test('expression dans un run: refusée, en ligne comme en bloc, quel que soit le contexte ; permise dans env:, if: et with:', () => {
  assert.equal(ecarts(`${tete}${checkout}      - run: echo \${{ github.event.pull_request.title }}\n`).length, 1);
  assert.equal(ecarts(`${tete}${checkout}      - run: echo \${{ github.head_ref }}\n`).length, 1);
  assert.equal(ecarts(`${tete}${checkout}      - name: x\n        run: |\n          echo un\n          echo \${{ steps.p.outputs.code }}\n`).length, 1);
  assert.equal(ecarts(`${tete}${checkout}      - run: >-\n          echo \${{ secrets.X }}\n`).length, 1);
  const permis = `${tete}${checkout}      - name: x\n        if: steps.p.outputs.pret == 'true' && \${{ true }}\n        env:\n          T: \${{ github.event.pull_request.title }}\n        run: echo "$T"\n`;
  assert.deepEqual(ecarts(permis), []);
  // Le bloc s'arrête à la clé suivante de l'étape : une expression dans son env: après le run ne compte pas.
  assert.deepEqual(ecarts(`${tete}${checkout}      - run: |\n          echo "$T"\n        env:\n          T: \${{ github.head_ref }}\n`), []);
});

test('permissions absentes ou en écriture refusées', () => {
  assert.equal(ecarts(`name: x\non: [push]\njobs:\n  j:\n    runs-on: ubuntu-24.04\n    steps:\n${checkout}`).length, 1);
  assert.equal(ecarts(`${tete.replace('contents: read', 'contents: write')}${checkout}`).length, 1);
  assert.equal(ecarts(`${tete.replace('  contents: read\n', '  contents: read\n  pull-requests: write\n')}${checkout}`).length, 1);
  assert.equal(ecarts(`${tete.replace('permissions:\n  contents: read', 'permissions: write-all')}${checkout}`).length, 1);
  assert.equal(ecarts(`${tete.replace('permissions:\n  contents: read', 'permissions: { contents: write }')}${checkout}`).length, 1);
  // Une permission de job en écriture aussi.
  assert.equal(ecarts(`${tete.replace('    runs-on', '    permissions:\n      issues: write\n    runs-on')}${checkout}`).length, 1);
});

test('action non épinglée par empreinte de 40 caractères refusée ; action locale permise', () => {
  assert.equal(ecarts(`${tete}${checkout}      - uses: actions/setup-node@v4\n`).length, 1);
  assert.equal(ecarts(`${tete}${checkout}      - uses: actions/setup-node@${'a'.repeat(39)}\n`).length, 1);
  assert.equal(ecarts(`${tete}${checkout}      - uses: actions/setup-node@main # ${SHA}\n`).length, 1, "l'empreinte en commentaire ne compte pas");
  assert.deepEqual(ecarts(`${tete}${checkout}      - uses: actions/setup-node@${SHA} # v4.4.0\n`), []);
  assert.deepEqual(ecarts(`${tete}${checkout}      - uses: ./.github/actions/x\n`), []);
});

test('actions/checkout sans persist-credentials: false refusé, en bloc comme en ligne', () => {
  assert.equal(ecarts(`${tete}      - uses: actions/checkout@${SHA}\n      - run: echo ok\n`).length, 1);
  assert.equal(ecarts(`${tete}      - uses: actions/checkout@${SHA}\n        with:\n          persist-credentials: true\n`).length, 1);
  assert.equal(ecarts(`${tete}      - uses: actions/checkout@${SHA}\n        with:\n          fetch-depth: 0 # persist-credentials: false\n`).length, 1);
  assert.deepEqual(ecarts(`${tete}      - uses: actions/checkout@${SHA}\n        with: { fetch-depth: 0, persist-credentials: false }\n`), []);
  assert.deepEqual(ecarts(`${tete}      - name: clone\n        uses: actions/checkout@${SHA}\n        with:\n          persist-credentials: false\n`), []);
  // L'option d'une étape voisine ne couvre pas le checkout.
  assert.equal(ecarts(`${tete}      - uses: actions/checkout@${SHA}\n      - uses: actions/checkout@${SHA}\n        with:\n          persist-credentials: false\n`).length, 1);
});

test('pull_request_target refusé', () => {
  assert.equal(ecarts(`${tete.replace('on: [pull_request]', 'on: [pull_request_target]')}${checkout}`).length, 1);
});

test('fins de ligne CRLF lues comme LF', () => {
  assert.equal(ecarts(`${tete}${checkout}      - run: |\n          echo \${{ github.head_ref }}\n`.replace(/\n/g, '\r\n')).length, 1);
  assert.deepEqual(ecarts(`${tete}${checkout}      - run: echo ok\n`.replace(/\n/g, '\r\n')), []);
});

test('expression sur une ligne de suite d’un scalaire simple ou entre guillemets refusée ; étape en style flux refusée', () => {
  assert.equal(ecarts(`${tete}${checkout}      - run: echo un\n          \${{ github.head_ref }}\n`).length, 1);
  assert.equal(ecarts(`${tete}${checkout}      - run: "echo un\n          \${{ github.head_ref }}"\n`).length, 1);
  assert.equal(ecarts(`${tete}${checkout}      - { run: "echo ok" }\n`).length, 1);
  assert.equal(ecarts(`${tete}${checkout}      - { name: x, uses: actions/setup-node@v4 }\n`).length, 1, 'le style flux refusé, l’action comprise');
  // La variante voisine : une clé de l'étape suivante au même retrait que run ne fait pas partie de son scalaire.
  assert.deepEqual(ecarts(`${tete}${checkout}      - run: echo un\n        env:\n          T: \${{ github.head_ref }}\n`), []);
});

test('dernière ligne sans fin de ligne lue ; permissions déclarées au seul niveau d’un job refusées', () => {
  assert.equal(ecarts(`${tete}${checkout}      - run: echo \${{ github.head_ref }}`).length, 1);
  assert.deepEqual(ecarts(`${tete}${checkout}      - run: echo ok`), []);
  const job = `name: x\non: [pull_request]\njobs:\n  j:\n    permissions:\n      contents: read\n    runs-on: ubuntu-24.04\n    steps:\n${checkout}`;
  assert.deepEqual(ecarts(job), ['ligne 1 : permissions non déclarées au niveau du workflow (`permissions:` attendu)']);
});
