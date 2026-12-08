// Banc de poses-du-plugin.mjs : le bloc `socle:poses-du-plugin` de `.prettierignore` s'écrit, se met à jour sans rien
// toucher hors de lui, garde les fins de ligne, et ne change plus rien au second passage ; `--check` le juge.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { BlocMalForme, DEBUT, DOSSIERS_POSES, FIN, ecarts, ecrireBloc, lireBloc } from './poses-du-plugin.mjs';

const SCRIPT = fileURLToPath(new URL('./poses-du-plugin.mjs', import.meta.url));
const LISTE = DOSSIERS_POSES.map((d) => d.replace(/\/$/, ''));

test('ecrireBloc : écrit le bloc dans un fichier absent ou vide, puis ne change plus rien', () => {
  for (const depart of [null, '']) {
    const un = ecrireBloc(depart);
    assert.deepEqual(lireBloc(un), LISTE);
    assert.equal(ecrireBloc(un), un, 'second passage : rien ne change');
    assert.deepEqual(ecarts(un), []);
  }
});

test('ecrireBloc : ajoute le bloc en fin de fichier sans toucher aux lignes du projet, ni aux chemins ajoutés à la main', () => {
  const projet = 'node_modules\ndist\n# ajoutés à la main\nscripts/chaine/sujet.sh\n';
  const un = ecrireBloc(projet);
  assert.ok(un.startsWith(projet), 'le début du fichier est intact');
  assert.deepEqual(lireBloc(un), LISTE);
  assert.ok(un.endsWith(`${FIN}\n`));
  assert.equal(ecrireBloc(un), un);
});

test('ecrireBloc : met à jour la liste d’un bloc périmé, à sa place, et laisse ce qui l’entoure', () => {
  const avant = `a\n${DEBUT}\nscripts/chaine/\nscripts/ancien/\n${FIN}\nb\n`;
  const apres = ecrireBloc(avant);
  assert.equal(apres, `a\n${DEBUT}\n${DOSSIERS_POSES.join('\n')}\n${FIN}\nb\n`);
  assert.deepEqual(ecarts(avant), [
    ...LISTE.filter((d) => d !== 'scripts/chaine').map((d) => `.prettierignore : ${d}/ manque au bloc « ${DEBUT} »`),
    `.prettierignore : scripts/ancien/ est dans le bloc « ${DEBUT} » sans être posé par le plugin`,
  ]);
});

test('ecrireBloc : un fichier en CRLF reste en CRLF', () => {
  const un = ecrireBloc('node_modules\r\ndist\r\n');
  assert.ok(!/[^\r]\n/.test(un), 'aucune fin de ligne nue');
  assert.deepEqual(lireBloc(un), LISTE);
  assert.equal(ecrireBloc(un), un);
});

test('un bloc mal formé (marqueur seul, en double, inversé) n’est jamais réécrit', () => {
  for (const t of [`${DEBUT}\nx\n`, `${FIN}\n`, `${DEBUT}\n${FIN}\n${DEBUT}\n${FIN}\n`, `${FIN}\n${DEBUT}\n`]) {
    assert.throws(() => ecrireBloc(t), BlocMalForme, JSON.stringify(t));
    assert.throws(() => lireBloc(t), BlocMalForme, JSON.stringify(t));
  }
});

test('la ligne de commande : écrire, --check, et leurs sorties', () => {
  const d = mkdtempSync(join(tmpdir(), 'poses-du-plugin-'));
  try {
    const jouer = (...args) => spawnSync(process.execPath, [SCRIPT, ...args], { cwd: d, encoding: 'utf8' });
    const absent = jouer('--check');
    assert.equal(absent.status, 1);
    assert.match(absent.stderr, /le bloc « # socle:poses-du-plugin » manque \(pas de fichier\)/);
    assert.match(absent.stderr, /remède : node scripts\/docs\/poses-du-plugin\.mjs/);
    writeFileSync(join(d, '.prettierignore'), 'dist\n');
    assert.deepEqual([jouer().status, readFileSync(join(d, '.prettierignore'), 'utf8').startsWith('dist\n')], [0, true]);
    const premier = readFileSync(join(d, '.prettierignore'), 'utf8');
    const encore = jouer();
    assert.deepEqual([encore.status, encore.stdout], [0, 'poses-du-plugin : bloc déjà à jour\n']);
    assert.equal(readFileSync(join(d, '.prettierignore'), 'utf8'), premier);
    assert.deepEqual([jouer('--check').status, jouer('--check').stdout], [0, 'poses-du-plugin : bloc conforme\n']);
    writeFileSync(join(d, '.prettierignore'), `${DEBUT}\n`);
    const mal = jouer();
    assert.equal(mal.status, 2);
    assert.match(mal.stderr, /vont par paire/);
    assert.equal(readFileSync(join(d, '.prettierignore'), 'utf8'), `${DEBUT}\n`, 'rien d’écrit');
    assert.equal(jouer('--autre').status, 2);
  } finally {
    rmSync(d, { recursive: true, force: true });
  }
});
