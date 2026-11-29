// `node --test scripts/verify/circleci-durcie.test.mjs` : règles du gate circleci-durcie, et la config posée.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { ecarts } from './circleci-durcie.mjs';

// Posé dans un projet, la config est `.circleci/config.yml` ; dans le plugin, le gabarit du socle de la chaîne.
const POSEE = new URL('../../.circleci/config.yml', import.meta.url);
const CONFIG = existsSync(POSEE) ? POSEE : new URL('../../circleci/config.yml', import.meta.url);
const somme = 'a'.repeat(64);

test('la config CircleCI (posée, ou le gabarit du plugin) passe le gate', () => {
  assert.deepEqual(ecarts(readFileSync(CONFIG, 'utf8')), []);
});

test('image sans empreinte refusée, avec empreinte acceptée, commentaire de fin de ligne permis', () => {
  assert.equal(ecarts('    docker:\n      - image: cimg/node:24.22.3\n').length, 1);
  assert.equal(ecarts('      - image: cimg/node:24.22.3 # @sha256:' + somme + '\n').length, 1, "l'empreinte en commentaire ne compte pas");
  assert.deepEqual(ecarts(`      - image: cimg/node:24.22.3@sha256:${somme}\n`), []);
  assert.deepEqual(ecarts(`      - image: postgres:16@sha256:${somme} # commentaire\n`), []);
});

test('orbe refusé', () => {
  assert.equal(ecarts('orbs:\n  node: circleci/node@6.1.0\n').length, 1);
});

test('valeur de la PR interpolée dans une commande refusée, expression et nom d’événement permis', () => {
  assert.equal(ecarts('          command: echo << pipeline.event.github.pull_request.title >>\n').length, 1);
  assert.equal(ecarts('          BRANCHE: << pipeline.git.branch >>\n').length, 1);
  assert.equal(ecarts('          ETIQUETTE: <<pipeline.git.tag>>\n').length, 1);
  assert.deepEqual(ecarts('    when: pipeline.git.branch == "develop"\n'), []);
  assert.deepEqual(ecarts('          EVENEMENT: << pipeline.event.name >>\n'), []);
});

test('téléchargement vérifié par sha256sum -c exigé, dans le même bloc de commande ; une sonde vers /dev/null permise', () => {
  const sans = '      - run:\n          command: |\n            curl -fsSL -o /tmp/x.tgz https://exemple/x.tgz\n            tar xzf /tmp/x.tgz\n';
  assert.equal(ecarts(sans).length, 1);
  const avec = `${sans.trimEnd()}\n            echo "${somme}  /tmp/x.tgz" | sha256sum -c -\n`;
  assert.deepEqual(ecarts(avec), []);
  const ailleurs = `${sans}      - run:\n          command: |\n            echo "${somme}  /tmp/x.tgz" | sha256sum -c -\n`;
  assert.equal(ecarts(ailleurs).length, 1, 'la vérification dans un autre bloc ne compte pas');
  const sonde = '      - run:\n          command: |\n            curl -sf -o /dev/null http://localhost:3000/login\n';
  assert.deepEqual(ecarts(sonde), []);
});

test('fins de ligne CRLF, dernière ligne sans fin, options groupées et --output : les règles tiennent', () => {
  const crlf = (t) => t.replace(/\n/g, '\r\n');
  assert.equal(ecarts(crlf('    docker:\n      - image: cimg/node:24.22.3\n')).length, 1, 'image sans empreinte en CRLF');
  assert.deepEqual(ecarts(crlf(`      - image: cimg/node:24.22.3@sha256:${somme}\n`)), [], 'empreinte acceptée en CRLF');
  assert.equal(ecarts('orbs:\r\n  node: circleci/node@6.1.0').length, 1, 'orbe en CRLF, sans fin de ligne');
  assert.equal(ecarts('      - image: cimg/node:24.22.3').length, 1, 'dernière ligne sans fin de ligne');
  const suite = '      - run:\n          command: |\n            curl -fsSL \\\n              -o /tmp/x.tgz https://exemple/x.tgz\n';
  assert.equal(ecarts(suite).length, 1, '-o sur une ligne de suite');
  assert.equal(ecarts(crlf(suite)).length, 1, '-o sur une ligne de suite, en CRLF');
  for (const option of ['-fsSLo /tmp/x.tgz', '--output /tmp/x.tgz', '--output=/tmp/x.tgz']) {
    const bloc = `      - run:\n          command: |\n            curl ${option} https://exemple/x.tgz\n`;
    assert.equal(ecarts(bloc).length, 1, option);
    assert.deepEqual(ecarts(`${bloc}            echo "${somme}  /tmp/x.tgz" | sha256sum -c -\n`), [], `${option} vérifié`);
  }
});

test('curl : -o collé, plusieurs -o, dernière ligne sans fin vérifiés ; --output-dir et une option sans o ne sont pas des sorties', () => {
  const bloc = (cmd) => `      - run:\n          command: |\n            ${cmd}`;
  const verifie = (f) => `\n            echo "${somme}  ${f}" | sha256sum -c -`;
  for (const cmd of ['curl -o/tmp/x.tgz https://e/x', 'curl -fsSLo/tmp/x.tgz https://e/x']) {
    assert.equal(ecarts(bloc(cmd)).length, 1, `${cmd}, dernière ligne sans fin`);
    assert.deepEqual(ecarts(bloc(cmd) + verifie('/tmp/x.tgz')), [], `${cmd} vérifié`);
  }
  const deux = bloc('curl -o /tmp/a.tgz https://e/a -o /tmp/b.tgz https://e/b') + verifie('/tmp/a.tgz');
  assert.deepEqual(ecarts(deux).map((e) => e.replace(/^ligne \d+ : /, '')), ['/tmp/b.tgz téléchargé sans vérification sha256sum -c'], 'le second -o compte');
  assert.deepEqual(ecarts(bloc('curl -fsSL --output-dir /tmp -O https://e/x')), [], '--output-dir n’est pas un fichier de sortie');
  assert.deepEqual(ecarts(bloc('curl -fsSL https://e/x | tar xz')), [], 'aucune option de sortie');
});
