import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';

// C1 en CI (défaut relevé en exploitation : C1 n'était joué que par la session de relecture). Le script lit
// scripts/chaine/github.sh : posé dans un projet à côté, dans le plugin dans le skill fusionner.
const ICI = dirname(fileURLToPath(import.meta.url));
const SCRIPT = join(ICI, 'index-a-jour.sh');
const GITHUB = [join(ICI, '../chaine/github.sh'), join(ICI, '../../../../fusionner/scripts/github.sh')].find(existsSync);
const DOSSIERS = [];
after(() => {
  for (const d of DOSSIERS) rmSync(d, { recursive: true, force: true });
});

// Un index « à commande » : `docs/index.md`, écrit par `node gen.mjs` à partir des fichiers de `docs/notes/`.
const GEN = "import { readdirSync, writeFileSync } from 'node:fs';\nwriteFileSync('docs/index.md', readdirSync('docs/notes').sort().join('\\n') + '\\n');\n";
const liste = (index) => `${JSON.stringify({ index })}\n`;
const ENTREE = { chemin: 'docs/index.md', commande: 'node gen.mjs' };

function depot() {
  const d = mkdtempSync(join(tmpdir(), 'index-a-jour-'));
  DOSSIERS.push(d);
  const git = (...a) => execFileSync('git', a, { cwd: d, encoding: 'utf8' });
  git('init', '-q', '-b', 'develop');
  git('config', 'user.email', 'jouet@example.invalid');
  git('config', 'user.name', 'banc');
  mkdirSync(join(d, 'scripts/chaine'), { recursive: true });
  mkdirSync(join(d, 'scripts/docs'), { recursive: true });
  mkdirSync(join(d, 'docs/notes'), { recursive: true });
  copyFileSync(GITHUB, join(d, 'scripts/chaine/github.sh'));
  writeFileSync(join(d, 'gen.mjs'), GEN);
  writeFileSync(join(d, 'docs/notes/a.md'), 'a\n');
  writeFileSync(join(d, 'docs/index.md'), 'a.md\n');
  return { d, git };
}
const ecrire = (d, chemin, texte) => writeFileSync(join(d, chemin), texte);
const lancer = (d, base = 'develop') => spawnSync('bash', [SCRIPT, base], { cwd: d, encoding: 'utf8' });

test("C1 en CI : un index que la PR déclare et laisse périmé est refusé, nommé ; régénéré et commité, la PR passe", () => {
  const { d, git } = depot();
  ecrire(d, 'scripts/docs/index-generes.json', liste([]));
  git('add', '-A');
  git('commit', '-q', '-m', 'base');
  git('checkout', '-q', '-b', 'feat/x');
  // La PR déclare l'index et ajoute une note sans régénérer : la base ne le déclare pas, il n'est pas dispensé.
  ecrire(d, 'scripts/docs/index-generes.json', liste([ENTREE]));
  ecrire(d, 'docs/notes/b.md', 'b\n');
  git('add', '-A');
  git('commit', '-q', '-m', 'x');
  const ko = lancer(d);
  assert.equal(ko.status, 1, ko.stdout + ko.stderr);
  assert.match(ko.stderr, /C1 : index périmés, à régénérer par leur commande .*\n docs\/index\.md|C1 : index périmés[^\n]*\ndocs\/index\.md/);
  git('checkout', '-q', '--', '.');
  ecrire(d, 'docs/index.md', 'a.md\nb.md\n');
  git('add', '-A');
  git('commit', '-q', '-m', 'y');
  const ok = lancer(d);
  assert.equal(ok.status, 0, ok.stdout + ok.stderr);
  assert.match(ok.stdout, /C1 : index générés à jour contre develop/);
});

test('C1 en CI : un index que la base et la tête déclarent est dispensé, régénéré par le capitaine, jamais refusé', () => {
  const { d, git } = depot();
  ecrire(d, 'scripts/docs/index-generes.json', liste([ENTREE]));
  git('add', '-A');
  git('commit', '-q', '-m', 'base');
  git('checkout', '-q', '-b', 'feat/x');
  ecrire(d, 'docs/notes/b.md', 'b\n');
  git('add', '-A');
  git('commit', '-q', '-m', 'x');
  const r = lancer(d);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /à régénérer par le capitaine \(dispensés\) :\ndocs\/index\.md/);
});

test('C1 en CI : une commande en échec est rouge, la commande dite ; une base introuvable, sortie 2', () => {
  const { d, git } = depot();
  ecrire(d, 'scripts/docs/index-generes.json', liste([{ chemin: 'docs/index.md', commande: 'node absent.mjs' }]));
  git('add', '-A');
  git('commit', '-q', '-m', 'base');
  const r = lancer(d);
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stderr, /\[node absent\.mjs\]/);
  assert.match(r.stderr, /C1 : régénération en échec/);
  const sans = lancer(d, 'origin/absente');
  assert.equal(sans.status, 2);
  assert.match(sans.stderr, /base « origin\/absente » introuvable/);
});
