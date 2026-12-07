import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { EXPRESSION, ajoutsDuDiff, ecartsGlossaire, ecartsS19, entreesDuGlossaire } from './criteres-diff.mjs';

const SCRIPT = join(dirname(fileURLToPath(import.meta.url)), 'criteres-diff.mjs');
const DOSSIERS = [];
after(() => {
  for (const d of DOSSIERS) rmSync(d, { recursive: true, force: true });
});

const ajouts = (objet) => new Map(Object.entries(objet).map(([c, lignes]) => [c, lignes.map((texte, i) => ({ ligne: i + 1, texte }))]));

test('EXPRESSION : un littéral ou RegExp( est vu ; une division, une URL en commentaire ne le sont pas', () => {
  for (const t of ['const r = /^a$/m;', 'texte.split(/\\r?\\n/)', 'return /x/.test(s)', 'new RegExp(motif)', 'if (!/^---$/.test(l)) {']) assert.ok(EXPRESSION.test(t), t);
  for (const t of ['const d = a / b / c;', '// voir http://exemple.fr/a/b', 'const moitie = total / 2;', "import x from './a/b.js';"]) assert.ok(!EXPRESSION.test(t), t);
});

test('ajoutsDuDiff : les lignes ajoutées par fichier, avec leur numéro au sommet ; un fichier supprimé est ignoré', () => {
  const diff = [
    'diff --git a/src/a.ts b/src/a.ts',
    '--- a/src/a.ts',
    '+++ b/src/a.ts',
    '@@ -3,0 +4,2 @@',
    '+const a = 1;',
    '+const b = 2;',
    'diff --git a/src/b.ts b/src/b.ts',
    '--- a/src/b.ts',
    '+++ /dev/null',
    '@@ -1 +0,0 @@',
    '-x',
  ].join('\n');
  const a = ajoutsDuDiff(diff);
  assert.deepEqual([...a.keys()], ['src/a.ts']);
  assert.deepEqual(a.get('src/a.ts'), [
    { ligne: 4, texte: 'const a = 1;' },
    { ligne: 5, texte: 'const b = 2;' },
  ]);
});

const LECTEUR = "import { readFileSync } from 'node:fs';\n";
test("S19 : une expression ajoutée dans un fichier qui lit un fichier, sans test CRLF dans le diff, est un écart nommé ; avec, elle passe", () => {
  const contenu = () => LECTEUR;
  const sans = ecartsS19(ajouts({ 'apps/api/src/lire.ts': ['const l = texte.split(/\\n/);'], 'apps/api/src/lire.test.ts': ["it('lit', () => {});"] }), contenu);
  assert.equal(sans.length, 1);
  assert.equal(sans[0].chemin, 'apps/api/src/lire.ts');
  assert.equal(sans[0].ligne, 1);
  assert.match(sans[0].message, /^S19 : .*entrée en CRLF/);
  const avec = ecartsS19(ajouts({ 'apps/api/src/lire.ts': ['const l = texte.split(/\\n/);'], 'apps/api/src/lire.test.ts': ["lire('a\\r\\nb');"] }), contenu);
  assert.deepEqual(avec, []);
});

test("S19 : un fichier qui ne lit aucun fichier, un test, un script posé par le plugin, ou la dispense écrite ne se jugent pas", () => {
  const expr = ['const ok = /^x$/.test(v);'];
  assert.deepEqual(ecartsS19(ajouts({ 'apps/api/src/valider.ts': expr }), () => 'export const v = 1;\n'), []);
  assert.deepEqual(ecartsS19(ajouts({ 'apps/api/src/lire.spec.ts': expr }), () => LECTEUR), []);
  assert.deepEqual(ecartsS19(ajouts({ 'scripts/verify/tickets.mjs': expr }), () => LECTEUR), []);
  assert.deepEqual(ecartsS19(ajouts({ 'apps/api/src/lire.ts': [...expr, '// S19 : sans objet — le motif lit le nom du fichier'] }), () => LECTEUR), []);
  assert.deepEqual(ecartsS19(ajouts({ 'docs/a.md': ['const x = /a/;'] }), () => LECTEUR), [], 'hors code : rien');
});

const GLOSSAIRE = { chemin: 'GLOSSARY.md', texte: '# G\n\n## Langage\n\n**licence** — licence :\nUne licence.\n\n**club_membership** — adhésion :\nUne adhésion.\n' };
test('glossaire : les entrées se lisent par leur ligne `**nom** — terme`', () => {
  assert.deepEqual(entreesDuGlossaire(GLOSSAIRE.texte), [
    { nom: 'licence', ligne: 5 },
    { nom: 'club_membership', ligne: 8 },
  ]);
});

test('glossaire : un type exporté ajouté au domaine qui ne contient aucun nom en code est un écart ; couvert, il passe', () => {
  const ok = ecartsGlossaire(GLOSSAIRE, ajouts({ 'apps/api/src/domain/licence/licence.ts': ['export class LicenceId {}', 'export interface ClubMembershipRepository {}', 'export type Licence = {};'] }));
  assert.deepEqual(ok, []);
  const ko = ecartsGlossaire(GLOSSAIRE, ajouts({ 'apps/api/src/domain/saison/saison.ts': ['export class Season {}'] }));
  assert.equal(ko.length, 1);
  assert.equal(ko[0].chemin, 'apps/api/src/domain/saison/saison.ts');
  assert.match(ko[0].message, /« Season » ne contient le nom en code d'aucune entrée de GLOSSARY\.md/);
  const sansGlossaire = ecartsGlossaire(null, ajouts({ 'apps/api/src/domain/saison/saison.ts': ['export class Season {}'] }));
  assert.match(sansGlossaire[0].message, /ni GLOSSARY\.md ni CONTEXT\.md/);
});

test('glossaire : la dispense écrite au-dessus ou sur la ligne, domain/shared, un test, hors domaine ne se jugent pas', () => {
  const season = ['export class Season {}'];
  assert.deepEqual(ecartsGlossaire(GLOSSAIRE, ajouts({ 'apps/api/src/domain/x/x.ts': ['// hors glossaire : type technique de pagination', 'export class Page {}'] })), []);
  assert.deepEqual(ecartsGlossaire(GLOSSAIRE, ajouts({ 'apps/api/src/domain/x/x.ts': ['export class Page {} // hors glossaire : pagination'] })), []);
  assert.deepEqual(ecartsGlossaire(GLOSSAIRE, ajouts({ 'apps/api/src/domain/shared/errors/e.ts': season })), []);
  assert.deepEqual(ecartsGlossaire(GLOSSAIRE, ajouts({ 'apps/api/src/domain/x/x.spec.ts': season })), []);
  assert.deepEqual(ecartsGlossaire(GLOSSAIRE, ajouts({ 'apps/api/src/infrastructure/x.ts': season })), []);
});

test('glossaire : un nom en code ajouté en double (casse et `_` comprises) est un écart ; un doublon ancien que le diff ne touche pas, non', () => {
  const texte = `${GLOSSAIRE.texte}\n**ClubMembership** — adhésion bis :\nDoublon.\n`;
  const ligne = entreesDuGlossaire(texte).at(-1).ligne;
  const ajout = new Map([['GLOSSARY.md', [{ ligne, texte: '**ClubMembership** — adhésion bis :' }]]]);
  const ko = ecartsGlossaire({ chemin: 'GLOSSARY.md', texte }, ajout);
  assert.equal(ko.length, 1);
  assert.equal(ko[0].ligne, ligne);
  assert.match(ko[0].message, /« ClubMembership » a déjà une entrée, ligne 8/);
  assert.deepEqual(ecartsGlossaire({ chemin: 'GLOSSARY.md', texte }, new Map()), []);
});

test('ligne de commande : lit le diff contre la base, nomme chaque écart, sort en 1 ; conforme, 0 ; base introuvable, 2', () => {
  const d = mkdtempSync(join(tmpdir(), 'criteres-diff-'));
  DOSSIERS.push(d);
  const git = (...a) => execFileSync('git', a, { cwd: d, encoding: 'utf8' });
  git('init', '-q', '-b', 'develop');
  git('config', 'user.email', 'jouet@example.invalid');
  git('config', 'user.name', 'banc');
  writeFileSync(join(d, 'GLOSSARY.md'), GLOSSAIRE.texte);
  git('add', '-A');
  git('commit', '-q', '-m', 'base');
  git('checkout', '-q', '-b', 'feat/x');
  mkdirSync(join(d, 'apps/api/src/domain/saison'), { recursive: true });
  writeFileSync(join(d, 'apps/api/src/domain/saison/saison.ts'), `${LECTEUR}export class Season {}\nexport const l = (t: string) => t.split(/\\r?\\n/);\nreadFileSync('a');\n`);
  git('add', '-A');
  git('commit', '-q', '-m', 'x');
  const lancer = (...a) => spawnSync(process.execPath, [SCRIPT, ...a], { cwd: d, env: { ...process.env, PROJET_RACINE: d }, encoding: 'utf8' });
  const ko = lancer('--base', 'develop');
  assert.equal(ko.status, 1, ko.stdout + ko.stderr);
  assert.match(ko.stderr, /criteres-diff : 2 écart\(s\) contre develop/);
  assert.match(ko.stderr, /apps\/api\/src\/domain\/saison\/saison\.ts:2 : glossaire : le type du domaine « Season »/);
  assert.match(ko.stderr, /apps\/api\/src\/domain\/saison\/saison\.ts:3 : S19 : /);
  writeFileSync(join(d, 'GLOSSARY.md'), `${GLOSSAIRE.texte}\n**season** — saison :\nUne saison.\n`);
  mkdirSync(join(d, 'apps/api/test'), { recursive: true });
  writeFileSync(join(d, 'apps/api/test/saison.test.ts'), "l('a\\r\\nb');\n");
  git('add', '-A');
  git('commit', '-q', '-m', 'y');
  const ok = lancer('--base', 'develop');
  assert.equal(ok.status, 0, ok.stdout + ok.stderr);
  assert.match(ok.stdout, /criteres-diff : OK — 3 fichier\(s\) du diff contre develop/);
  const sans = lancer('--base', 'origin/absente');
  assert.equal(sans.status, 2);
  assert.match(sans.stderr, /base « origin\/absente » illisible/);
});
