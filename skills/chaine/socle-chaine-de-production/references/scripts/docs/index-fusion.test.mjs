// Banc de index-fusion.mjs : le pilote de fusion `index-genere`, sur des dépôts jouets (git seul, aucun réseau).
// Deux branches ajoutent chacune une ADR et réécrivent l'index généré `docs/adr/README.md` : sans le pilote, git y voit un
// conflit ; avec lui, la fusion passe et l'index est régénéré dans le commit de fusion (hook post-merge), ou au commit qui
// conclut une fusion arrêtée par un autre conflit (hook pre-commit). Chez le capitaine, le conflit reste.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { test } from 'node:test';

const ICI = dirname(fileURLToPath(import.meta.url));
const SCRIPT = join(ICI, 'index-fusion.mjs');
// L'environnement des bancs : à côté dans un projet (scripts/docs/), dans le skill socle-monorepo du plugin.
const ENVIRONNEMENT = [join(ICI, 'environnement-de-banc.mjs'), join(ICI, '../../../../../monorepo/socle-monorepo/references/scripts/docs/environnement-de-banc.mjs')].find(existsSync);
const { environnementDeBanc } = await import(pathToFileURL(ENVIRONNEMENT).href);
const { attributsEcrits, chezLeCapitaine, ecartsAttributs, indexACommande } = await import(pathToFileURL(SCRIPT).href);

const DOSSIERS = [];
process.on('exit', () => {
  if (!process.env.GARDER_JOUETS) for (const d of DOSSIERS) rmSync(d, { recursive: true, force: true });
});

const ENV = (() => {
  const e = { ...environnementDeBanc(), GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1', GIT_AUTHOR_NAME: 'test', GIT_AUTHOR_EMAIL: 'test@example.org', GIT_COMMITTER_NAME: 'test', GIT_COMMITTER_EMAIL: 'test@example.org' };
  delete e.CAPITAINE_ID;
  return e;
})();
const ADR_INDEX = `import { readdirSync, writeFileSync } from 'node:fs';
writeFileSync('docs/adr/README.md', readdirSync('docs/adr').filter((f) => f.startsWith('ADR_')).sort().map((f) => '- ' + f + '\\n').join(''));
`;
const LISTE = { index: ['docs/*.md', { chemin: 'docs/adr/README.md', commande: 'node scripts/docs/adr-index.mjs' }, { chemin: 'docs/sans-commande.md' }] };
const index = (...adr) => adr.map((f) => `- ${f}\n`).join('');

/** Un dépôt jouet posé (script, liste, `.gitattributes`, pilote installé, hooks), une ADR sur la branche `develop`. */
function jouet({ hooks = true, installer = true } = {}) {
  const d = mkdtempSync(join(tmpdir(), 'index-fusion-'));
  DOSSIERS.push(d);
  const git = (...a) => execFileSync('git', a, { cwd: d, env: ENV, encoding: 'utf8' }).trim();
  const ecrire = (f, c) => {
    mkdirSync(dirname(join(d, f)), { recursive: true });
    writeFileSync(join(d, f), c);
  };
  git('init', '-q', '-b', 'develop');
  ecrire('scripts/docs/index-fusion.mjs', readFileSync(SCRIPT, 'utf8'));
  ecrire('scripts/docs/adr-index.mjs', ADR_INDEX);
  ecrire('scripts/docs/index-generes.json', `${JSON.stringify(LISTE, null, 2)}\n`);
  ecrire('docs/adr/ADR_1.md', '# 1\n');
  ecrire('docs/adr/README.md', index('ADR_1.md'));
  ecrire('docs/f.md', '0\n');
  const lancer = (...a) => spawnSync('node', ['scripts/docs/index-fusion.mjs', ...a], { cwd: d, env: ENV, encoding: 'utf8' });
  assert.equal(lancer('ecrire').status, 0);
  if (hooks) {
    // Les hooks du socle, réduits à leur appel : pre-commit avant lint-staged, post-merge.
    ecrire('.hooks/pre-commit', '#!/bin/sh\n[ ! -f scripts/docs/index-fusion.mjs ] || node scripts/docs/index-fusion.mjs regenerer\n');
    ecrire('.hooks/post-merge', '#!/bin/sh\n[ ! -f scripts/docs/index-fusion.mjs ] || node scripts/docs/index-fusion.mjs apres-fusion "${1:-0}"\n');
    chmodSync(join(d, '.hooks/pre-commit'), 0o755);
    chmodSync(join(d, '.hooks/post-merge'), 0o755);
    git('config', 'core.hooksPath', '.hooks');
  }
  if (installer) assert.equal(lancer('installer').status, 0);
  git('add', '-A');
  git('commit', '-q', '-m', 'initial');
  // Deux branches : chacune ajoute son ADR et régénère l'index.
  const adr = (branche, n, autres = {}) => {
    git('switch', '-q', '-c', branche, 'develop');
    ecrire(`docs/adr/ADR_${n}.md`, `# ${n}\n`);
    ecrire('docs/adr/README.md', index('ADR_1.md', `ADR_${n}.md`));
    for (const [f, c] of Object.entries(autres)) ecrire(f, c);
    git('add', '-A');
    git('commit', '-q', '-m', `docs: adr ${n}`);
  };
  adr('feat/deux', 2);
  git('switch', '-q', 'develop');
  return { d, git, ecrire, lancer, adr, lire: (f) => readFileSync(join(d, f), 'utf8') };
}
const fusionner = (j, ...a) => spawnSync('git', ['merge', '--no-edit', ...a], { cwd: j.d, env: j.envFusion ?? ENV, encoding: 'utf8' });

test("les index à commande se lisent dans la liste ; un motif `*` ou une entrée sans commande n'en est pas", () => {
  assert.deepEqual(indexACommande(JSON.stringify(LISTE)).map((e) => e.chemin), ['docs/adr/README.md']);
  assert.throws(() => indexACommande('{}'));
});

test("--check : une ligne par index à commande, ni manquante, ni en trop, ni en double ; `ecrire` garde les autres lignes", () => {
  const liste = indexACommande(JSON.stringify(LISTE));
  assert.deepEqual(ecartsAttributs('*.png binary\ndocs/adr/README.md merge=index-genere\n', liste), []);
  assert.match(ecartsAttributs('', liste)[0], /docs\/adr\/README\.md merge=index-genere » manque/);
  assert.match(ecartsAttributs('docs/adr/README.md merge=index-genere\ndocs/x.md merge=index-genere\n', liste)[0], /docs\/x\.md merge=index-genere » en trop/);
  assert.match(ecartsAttributs('docs/adr/README.md merge=index-genere\ndocs/adr/README.md merge=index-genere\n', liste)[0], /en double/);
  assert.equal(attributsEcrits('*.png binary\ndocs/vieux.md merge=index-genere\n', liste), '*.png binary\n\ndocs/adr/README.md merge=index-genere\n');
  const j = jouet();
  assert.equal(j.lancer('--check').status, 0);
  j.ecrire('.gitattributes', '*.png binary\n');
  const r = j.lancer('--check');
  assert.equal(r.status, 1);
  assert.match(r.stderr, /manque.*\n.*Corriger : node scripts\/docs\/index-fusion\.mjs ecrire/s);
  assert.match(r.stderr, /puis committer \.gitattributes dans la même PR : une PR qui ajoute, renomme ou retire un index à commande de scripts\/docs\/index-generes\.json change sa ligne `merge=index-genere` avec lui/);
});

test("la ligne que graphify écrit dans .gitattributes ne gêne pas --check, et `ecrire` la garde", () => {
  const j = jouet();
  const graphify = 'graphify-out/graph.json merge=graphify';
  j.ecrire('.gitattributes', `${graphify}\n${j.lire('.gitattributes')}`);
  const r = j.lancer('--check');
  assert.equal(r.status, 0, r.stderr);
  assert.equal(j.lancer('ecrire').status, 0);
  assert.match(j.lire('.gitattributes'), /^graphify-out\/graph\.json merge=graphify$/m);
});

test("installer déclare le pilote dans la configuration du dépôt ; hors d'un dépôt git, rien et sortie 0", () => {
  const j = jouet();
  assert.equal(j.git('config', 'merge.index-genere.driver'), `sh -c 'p=scripts/docs/index-fusion.mjs; if [ -f "$p" ]; then exec node "$p" pilote "$@"; fi; exec git merge-file -L ours -L base -L theirs "$2" "$1" "$3"' index-fusion %O %A %B %P`);
  const hors = mkdtempSync(join(tmpdir(), 'index-fusion-hors-'));
  DOSSIERS.push(hors);
  copyFileSync(SCRIPT, join(hors, 'index-fusion.mjs'));
  const r = spawnSync('node', ['index-fusion.mjs', 'installer'], { cwd: hors, env: { ...ENV, GIT_CEILING_DIRECTORIES: tmpdir() }, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
});

test("fusion sans autre conflit : aucun conflit sur l'index, régénéré dans le commit de fusion lui-même (mêmes parents, même message)", () => {
  const j = jouet();
  j.adr('feat/trois', 3);
  const avant = j.git('rev-parse', 'HEAD');
  const r = fusionner(j, 'feat/deux');
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(j.git('show', 'HEAD:docs/adr/README.md') + '\n', index('ADR_1.md', 'ADR_2.md', 'ADR_3.md'));
  assert.equal(j.git('rev-parse', 'HEAD^1'), avant);
  assert.equal(j.git('rev-parse', 'HEAD^2'), j.git('rev-parse', 'feat/deux'));
  assert.match(j.git('log', '-1', '--format=%s'), /^Merge branch 'feat\/deux' into feat\/trois$/);
  assert.equal(j.git('status', '--porcelain'), '');
  assert.equal(existsSync(join(j.d, '.git/index-generes-a-regenerer')), false, 'note retirée');
});

test("fusion arrêtée par un autre conflit : seul ce fichier se résout, l'index est régénéré au commit qui conclut", () => {
  const j = jouet();
  j.git('switch', '-q', 'feat/deux');
  j.ecrire('docs/f.md', 'deux\n');
  j.git('commit', '-qam', 'docs: f deux');
  j.adr('feat/trois', 3, { 'docs/f.md': 'trois\n' });
  const r = fusionner(j, 'feat/deux');
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.deepEqual(j.git('diff', '--name-only', '--diff-filter=U').split('\n'), ['docs/f.md']);
  j.ecrire('docs/f.md', 'résolu\n');
  j.git('add', 'docs/f.md');
  j.git('commit', '-q', '--no-edit');
  assert.equal(j.git('show', 'HEAD:docs/adr/README.md') + '\n', index('ADR_1.md', 'ADR_2.md', 'ADR_3.md'));
  assert.equal(j.git('status', '--porcelain'), '');
});

test("chez le capitaine (CAPITAINE_ID, ou branche capitaine/<n>), le conflit sur l'index reste, comme avant", () => {
  const j = jouet();
  j.adr('feat/trois', 3);
  j.envFusion = { ...ENV, CAPITAINE_ID: 'capitaine-banc' };
  const r = fusionner(j, 'feat/deux');
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.deepEqual(j.git('diff', '--name-only', '--diff-filter=U').split('\n'), ['docs/adr/README.md']);
  assert.equal(chezLeCapitaine({}, () => 'capitaine/42'), true);
  assert.equal(chezLeCapitaine({}, () => 'feat/x'), false);
  assert.equal(chezLeCapitaine({ PASSER_OUTILS: '/x' }, () => 'feat/x'), true);
});

test("une branche sans le script : la commande du pilote fait une fusion à trois voies ordinaire (le conflit reste)", () => {
  const j = jouet();
  j.adr('feat/trois', 3);
  j.git('rm', '-q', 'scripts/docs/index-fusion.mjs');
  j.git('commit', '-q', '-m', 'retire le script');
  const r = fusionner(j, 'feat/deux');
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(j.lire('docs/adr/README.md'), /^<<<<<<< ours/m);
});

test("un générateur en échec : la fusion passe, la note reste et la commande à relancer est dite", () => {
  const j = jouet();
  j.adr('feat/trois', 3, { 'scripts/docs/adr-index.mjs': 'process.exit(3);\n' });
  const r = fusionner(j, 'feat/deux');
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stderr, /régénération en échec, à relancer : node scripts\/docs\/adr-index\.mjs/);
  assert.equal(readFileSync(join(j.d, '.git/index-generes-a-regenerer'), 'utf8'), 'docs/adr/README.md\n');
});

test("sans le pilote installé, la fusion garde son conflit sur l'index (ce qu'il évite)", () => {
  const j = jouet({ installer: false });
  j.adr('feat/trois', 3);
  const r = fusionner(j, 'feat/deux');
  assert.equal(r.status, 1);
  assert.deepEqual(j.git('diff', '--name-only', '--diff-filter=U').split('\n'), ['docs/adr/README.md']);
});
