// Banc de poses-du-plugin.mjs : le bloc `socle:poses-du-plugin` de `.prettierignore` s'écrit, se met à jour sans rien
// toucher hors de lui, garde les fins de ligne, et ne change plus rien au second passage ; `--check` le juge.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { BlocMalForme, DEBUT, FIN, LIGNES, ecarts, ecrireBloc, lireBloc } from './poses-du-plugin.mjs';

const SCRIPT = fileURLToPath(new URL('./poses-du-plugin.mjs', import.meta.url));
const LISTE = LIGNES;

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
  const avant = `a\n${DEBUT}\nscripts/chaine/sujet.sh\nscripts/chaine/ancien.sh\n${FIN}\nb\n`;
  const apres = ecrireBloc(avant);
  assert.equal(apres, `a\n${DEBUT}\n${LIGNES.join('\n')}\n${FIN}\nb\n`);
  assert.deepEqual(ecarts(avant), [
    ...LISTE.filter((d) => d !== 'scripts/chaine/sujet.sh').map((d) => `.prettierignore : ${d} manque au bloc « ${DEBUT} »`),
    `.prettierignore : scripts/chaine/ancien.sh est dans le bloc « ${DEBUT} » sans être posé par le plugin`,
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

test('un bloc aux dossiers entiers est refusé, en disant qu’il exclut les scripts du projet ; l’outil le remplace par la liste des fichiers', () => {
  const vieux = `${DEBUT}\nscripts/agent/\nscripts/docs/\n${FIN}\n`;
  assert.deepEqual(ecarts(vieux), ['.prettierignore : le bloc « # socle:poses-du-plugin » liste des dossiers entiers (scripts/agent/, scripts/docs/), donc aussi les scripts du projet : il liste les fichiers posés']);
  assert.deepEqual(lireBloc(ecrireBloc(vieux)), LISTE);
  const [un, ...reste] = LISTE;
  assert.deepEqual(ecarts(`${DEBUT}\n${reste.join('\n')}\nscripts/docs/a-moi.mjs\n${FIN}\n`), [
    `.prettierignore : ${un} manque au bloc « ${DEBUT} »`,
    `.prettierignore : scripts/docs/a-moi.mjs est dans le bloc « ${DEBUT} » sans être posé par le plugin`,
  ]);
});

test('une eslint.config.mjs qui lit le bloc comme des dossiers est refusée par --check, et dite à l’écriture : elle relirait les fichiers posés', () => {
  const d = mkdtempSync(join(tmpdir(), 'poses-du-plugin-'));
  try {
    const jouer = (...args) => spawnSync(process.execPath, [SCRIPT, ...args], { cwd: d, encoding: 'utf8' });
    const config = (lecture) => writeFileSync(join(d, 'eslint.config.mjs'), `// # socle:poses-du-plugin\nconst posesDuPlugin = lignes\n  .map(${lecture});\n`);
    for (const lecture of ['(dossier) => `${dossier.replace(/\\/$/, "")}/**`', "(dossier) => `${dossier.replace(/\\/$/, '')}/**`"]) {
      config(lecture);
      const ecrit = jouer();
      assert.equal(ecrit.status, 0, ecrit.stderr);
      assert.match(ecrit.stderr, /^eslint\.config\.mjs : lit le bloc comme des dossiers/m);
      const r = jouer('--check');
      assert.equal(r.status, 1);
      assert.doesNotMatch(r.stderr, /remède/, 'rejouer l’outil n’y change rien');
      assert.match(r.stderr, /^eslint\.config\.mjs : lit le bloc comme des dossiers, .*\.map\(\(ligne\) => \(ligne\.endsWith\("\/"\) \? `\$\{ligne\}\*\*` : ligne\)\)/m);
    }
    config('(ligne) => (ligne.endsWith("/") ? `${ligne}**` : ligne)');
    assert.equal(jouer('--check').status, 0);
  } finally {
    rmSync(d, { recursive: true, force: true });
  }
});
