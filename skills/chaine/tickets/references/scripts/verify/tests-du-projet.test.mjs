// Banc de tests-du-projet.mjs (`check:tests-du-projet`) : quels tests il joue, ce qu'il écrit, et le code qu'il rend. Le
// projet jouet porte la commande et la liste des dossiers qu'elle lit ; chacun de ses tests note son passage.
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { DOSSIERS_POSES } from '../docs/poses-du-plugin.mjs';

const COMMANDE = 'scripts/verify/tests-du-projet.mjs';
const { NODE_TEST_CONTEXT, ...ENV } = process.env;
const dossiers = [];
after(() => {
  for (const d of dossiers) rmSync(d, { recursive: true, force: true });
});

/** Un projet jouet ; `fichiers` : `{ <chemin>: <texte> }`, `null` pour un test qui note son passage. */
function projet(fichiers = {}) {
  const base = realpathSync(mkdtempSync(join(tmpdir(), 'tests-du-projet-')));
  dossiers.push(base);
  const d = join(base, 'le projet');
  const passages = join(base, 'passages');
  const ecrire = (f, texte) => {
    mkdirSync(dirname(join(d, f)), { recursive: true });
    writeFileSync(join(d, f), texte ?? `import { appendFileSync } from 'node:fs';\nimport { test } from 'node:test';\ntest('passage', () => appendFileSync(process.env.PASSAGES, ${JSON.stringify(`${f}\n`)}));\n`);
  };
  for (const f of [COMMANDE, 'scripts/docs/poses-du-plugin.mjs']) {
    mkdirSync(dirname(join(d, f)), { recursive: true });
    copyFileSync(fileURLToPath(new URL(f.replace('scripts/', '../'), import.meta.url)), join(d, f));
  }
  for (const [f, texte] of Object.entries(fichiers)) ecrire(f, texte);
  const env = { ...ENV, PASSAGES: passages };
  const lus = () => (existsSync(passages) ? readFileSync(passages, 'utf8').split('\n').filter(Boolean).sort() : []);
  const jouer = (args = [], { cwd = d, plus = {} } = {}) => {
    rmSync(passages, { force: true });
    return spawnSync(process.execPath, [join(d, COMMANDE), ...args], { cwd, env: { ...env, ...plus }, encoding: 'utf8' });
  };
  return { d, base, env, ecrire, jouer, lus };
}
const annonce = (noms) => `check:tests-du-projet — ${noms.length} fichier(s) de test :\n${noms.join('\n')}\n`;
/** La commande joue exactement `noms`, une fois chacun, après les avoir annoncés. */
function joue(p, noms, args, options) {
  const r = p.jouer(args, options);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.ok(r.stdout.startsWith(annonce(noms)), r.stdout);
  assert.deepEqual(p.lus(), noms);
  assert.match(r.stdout, new RegExp(`(#|ℹ) tests ${noms.length}\\b`));
}

test('les tests du projet jouent : ceux des six dossiers, sans les sous-dossiers, puis les arguments, sans doublon, triés', () => {
  const directs = DOSSIERS_POSES.map((d) => `${d}a-moi.test.mjs`);
  assert.ok(directs.includes('scripts/github/a-moi.test.mjs') && directs.length === 6);
  const p = projet(Object.fromEntries([...directs, 'scripts/docs/sous/dedans.test.mjs', 'scripts/a-cote.test.mjs', 'apps/api/b.test.mjs', 'apps/[id]/{a}(b)/c.test.mjs'].map((f) => [f, null])));
  p.ecrire('scripts/docs/pas-un-test.mjs', 'throw new Error("joué");\n');
  mkdirSync(join(p.d, 'scripts/docs/dossier.test.mjs'));
  const noms = [...directs].sort();
  joue(p, noms);
  const deux = ['apps/[id]/{a}(b)/c.test.mjs', 'apps/api/b.test.mjs', ...noms];
  joue(p, deux, ['apps/api/b.test.mjs', './scripts/docs/a-moi.test.mjs', 'apps/api/b.test.mjs', join(p.d, 'apps/[id]/{a}(b)/c.test.mjs')]);
  joue(p, ['apps/api/b.test.mjs', ...noms], ['b.test.mjs'], { cwd: join(p.d, 'apps/api') });
});

test('aucun test : la commande le dit et sort en 0, sans lancer node --test', () => {
  const p = projet({ 'scripts/docs/sous/dedans.test.mjs': null });
  const r = p.jouer();
  assert.deepEqual([r.status, r.stdout, r.stderr], [0, 'check:tests-du-projet — aucun test du projet\n', '']);
  joue(p, ['scripts/docs/sous/dedans.test.mjs'], ['scripts/docs/sous/dedans.test.mjs']);
});

test('un argument est un fichier : absent, dossier, motif non développé ou option, rien n’est joué', () => {
  const p = projet({ 'scripts/docs/a-moi.test.mjs': null, 'apps/api/b.test.mjs': null });
  for (const faux of ['apps/api/absent.test.mjs', 'apps/api', 'apps/*/b.test.mjs', '']) {
    const r = p.jouer(['apps/api/b.test.mjs', faux]);
    assert.deepEqual([r.status, r.stdout, r.stderr], [2, '', `check:tests-du-projet — ${faux} : aucun fichier de ce nom\n`]);
    assert.deepEqual(p.lus(), []);
  }
  for (const option of ['--test-only', '-h', '--']) {
    const r = p.jouer(['apps/api/b.test.mjs', option]);
    assert.deepEqual([r.status, r.stdout, r.stderr], [2, '', 'usage : node scripts/verify/tests-du-projet.mjs [fichier de test…]\n']);
    assert.deepEqual(p.lus(), []);
  }
});

test('le code est celui des tests : un test rouge, un test arrêté par un signal, NODE_TEST_CONTEXT hérité', () => {
  const rouge = "import { test } from 'node:test';\ntest('raison du rouge', () => { throw new Error('rouge'); });\n";
  const p = projet({ 'scripts/docs/a-moi.test.mjs': null, 'scripts/verify/rouge.test.mjs': rouge });
  for (const plus of [{}, { NODE_TEST_CONTEXT: 'child-v8' }]) {
    const r = p.jouer([], { plus });
    assert.equal(r.status, 1, r.stdout);
    assert.match(r.stdout, /raison du rouge/);
    assert.deepEqual(p.lus(), ['scripts/docs/a-moi.test.mjs'], 'les autres jouent');
  }
  p.ecrire('scripts/verify/rouge.test.mjs', "process.kill(process.pid, 'SIGKILL');\n");
  assert.equal(p.jouer().status, 1, 'un fichier de test arrêté par un signal');
  p.ecrire('scripts/verify/rouge.test.mjs', "process.kill(process.ppid, 'SIGKILL');\n");
  assert.equal(p.jouer().status, 137, 'node --test arrêté par un signal');
});

test('un signal arrête les tests : SIGTERM envoyé à la commande arrête le test en cours, code 143', async () => {
  const p = projet({ 'scripts/docs/long.test.mjs': "import { writeFileSync } from 'node:fs';\nimport { test } from 'node:test';\ntest('long', async () => {\n  writeFileSync(process.env.PASSAGES, String(process.pid));\n  await new Promise((fin) => setTimeout(fin, 60_000));\n});\n" });
  const enfant = spawn(process.execPath, [join(p.d, COMMANDE)], { cwd: p.d, env: p.env, stdio: 'ignore' });
  const fini = new Promise((fin) => enfant.on('exit', (code, signal) => fin([code, signal])));
  const attendre = async (condition, quoi) => {
    const limite = Date.now() + 20_000;
    while (!condition()) {
      assert.ok(Date.now() < limite, quoi);
      await new Promise((fin) => setTimeout(fin, 50));
    }
  };
  const vivant = (pid) => {
    try {
      process.kill(pid, 0);
      return !/^\d+ \(.*\) Z/.test(existsSync(`/proc/${pid}/stat`) ? readFileSync(`/proc/${pid}/stat`, 'utf8') : '');
    } catch {
      return false;
    }
  };
  let pid;
  try {
    await attendre(() => p.lus().length > 0, 'le test long a commencé');
    pid = Number(p.lus()[0]);
    enfant.kill('SIGTERM');
    assert.deepEqual(await fini, [143, null]);
    await attendre(() => !vivant(pid), 'le test long est arrêté');
  } finally {
    enfant.kill('SIGKILL');
    if (pid && vivant(pid)) process.kill(pid, 'SIGKILL');
  }
});
