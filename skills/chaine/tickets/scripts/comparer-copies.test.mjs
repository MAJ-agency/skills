// Banc de `comparer-copies.mjs` : la commande se joue dans un projet jouet, contre le relevé du plugin, ou contre un relevé
// écrit par le banc dans une copie du script (`pluginJouet`).
import assert from 'node:assert/strict';
import { execFile, execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { availableParallelism, tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { environnementDeBanc } from '../../../monorepo/socle-monorepo/references/scripts/docs/environnement-de-banc.mjs';
import { comparer, comparerLesVersions, empreinteDesLexemes, empreinteDuContenu, objetGit } from './comparer-copies.mjs';

const PLUGIN = realpathSync(fileURLToPath(new URL('../../../..', import.meta.url)));
const COMMANDE = join(PLUGIN, 'skills/chaine/tickets/scripts/comparer-copies.mjs');
const RELEVE = JSON.parse(readFileSync(join(PLUGIN, 'skills/chaine/tickets/scripts/empreintes.json'), 'utf8'));
const ACTUELS = Object.entries(RELEVE).filter(([, f]) => f.original !== null);
const ENV = { ...environnementDeBanc(), GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' };

const tmp = realpathSync(mkdtempSync(join(tmpdir(), 'comparer-')));
after(() => rmSync(tmp, { recursive: true, force: true }));
let rang = 0;
const dossier = () => {
  const d = join(tmp, String(++rang));
  mkdirSync(d);
  return d;
};
const ecrire = (racine, fichiers) => {
  for (const [chemin, contenu] of Object.entries(fichiers)) {
    mkdirSync(dirname(join(racine, chemin)), { recursive: true });
    writeFileSync(join(racine, chemin), contenu);
  }
};
const git = (cwd, ...args) => execFileSync('git', args, { cwd, env: ENV, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
/** Un projet jouet : un dépôt git, avec `fichiers`. */
const projet = (fichiers = {}) => {
  const d = dossier();
  git(d, 'init', '-q', '-b', 'main');
  ecrire(d, fichiers);
  return d;
};
/** Un projet jouet qui a toutes les copies actuelles du plugin. */
const projetPose = () => {
  const d = projet();
  for (const [chemin, { original }] of ACTUELS) {
    mkdirSync(dirname(join(d, chemin)), { recursive: true });
    copyFileSync(join(PLUGIN, original), join(d, chemin));
  }
  return d;
};
/**
 * Une copie de la commande, avec un relevé écrit ici : `{ <chemin>: { original, versions: { <version>: <contenu> } } }`.
 * Un original est écrit dans la copie avec le contenu de sa dernière version. Rend le chemin de la commande et sa racine.
 */
const pluginJouet = (fichiers) => {
  const racine = dossier();
  const scripts = join(racine, 'skills/chaine/tickets/scripts');
  mkdirSync(scripts, { recursive: true });
  copyFileSync(COMMANDE, join(scripts, 'comparer-copies.mjs'));
  const releve = {};
  for (const [chemin, { original, versions }] of Object.entries(fichiers)) {
    releve[chemin] = {
      original,
      versions: Object.entries(versions).map(([plugin, contenu]) => ({
        contenu: empreinteDuContenu(contenu),
        ...(chemin.endsWith('.sh') ? {} : { lexemes: empreinteDesLexemes(contenu) }),
        objet: objetGit(contenu),
        plugin,
      })),
    };
    if (original !== null) ecrire(racine, { [original]: Object.values(versions).at(-1) });
  }
  writeFileSync(join(scripts, 'empreintes.json'), JSON.stringify(releve));
  return { racine, scripts, releve, commande: join(scripts, 'comparer-copies.mjs') };
};
const jouer = (cwd, { commande = COMMANDE, args = [], env = {} } = {}) => {
  const r = spawnSync(process.execPath, [commande, ...args], { cwd, env: { ...ENV, ...env }, encoding: 'utf8' });
  return { code: r.status, sortie: r.stdout, erreur: r.stderr };
};
const compte = (conformes, aVerifier, differentes, absentes) => `comparer-copies : ${conformes} conforme(s), ${aVerifier} à vérifier, ${differentes} différente(s), ${absentes} absente(s)\n`;
const lignes = (r) => r.sortie.split('\n').slice(0, -2);
const TOTAL = Object.keys(RELEVE).length;
const MJS = 'scripts/docs/essai.mjs';
const ORIGINAL = 'skills/a/b/references/scripts/docs/essai.mjs';

test('un projet conforme sort en 0', () => {
  const d = projetPose();
  const attendu = { code: 0, sortie: compte(ACTUELS.length, 0, 0, TOTAL - ACTUELS.length), erreur: '' };
  assert.ok(ACTUELS.length > 150, `trop peu de copies : ${ACTUELS.length}`);
  assert.deepEqual(jouer(d), attendu);
  for (const [chemin] of ACTUELS) writeFileSync(join(d, chemin), readFileSync(join(d, chemin), 'latin1').replaceAll('\n', '\r\n'), 'latin1');
  assert.deepEqual(jouer(d), attendu, 'les mêmes en CRLF');

  const { commande } = pluginJouet({ [MJS]: { original: ORIGINAL, versions: { '1.0.0': 'a(1);\n', '1.1.0': 'a(2);\n' } } });
  assert.deepEqual(jouer(projet({ [MJS]: 'a(1);\n' }), { commande }), { code: 0, sortie: compte(1, 0, 0, 0), erreur: '' }, 'une version ancienne');
});

test('une mise en forme changée est à vérifier', () => {
  const { commande } = pluginJouet({ [MJS]: { original: ORIGINAL, versions: { '1.2.0': "const a = f('x', 1);\n" } } });
  for (const contenu of ['const a = f("x", 1);\n', "const a = f(\n  'x',\n  1,\n)\n", "// un commentaire\nconst a = f('x', 1);\n", "const a = f('x', 1);"])
    assert.deepEqual(
      jouer(projet({ [MJS]: contenu }), { commande }),
      { code: 1, sortie: `à vérifier : ${MJS}, à comparer à la version 1.2.0 du plugin (objet ${objetGit("const a = f('x', 1);\n")}) : la mise en forme diffère et le code peut différer\n${compte(0, 1, 0, 0)}`, erreur: '' },
      contenu,
    );
});

test('les mêmes lexèmes ne sont jamais conformes', () => {
  for (const [version, copie] of [
    ['x = (a + b) * c;\n', 'x = a + (b * c);\n'],
    ['function f() {\n  return 1;\n}\n', 'function f() {\n  return\n  1;\n}\n'],
  ]) {
    assert.equal(empreinteDesLexemes(version), empreinteDesLexemes(copie), copie);
    const { commande } = pluginJouet({ [MJS]: { original: ORIGINAL, versions: { '1.0.0': version } } });
    const r = jouer(projet({ [MJS]: copie }), { commande });
    assert.equal(r.code, 1);
    assert.match(r.sortie, /^à vérifier : /);
    assert.ok(r.sortie.endsWith(compte(0, 1, 0, 0)));
  }
});

test('la version la plus haute, numéro par numéro', () => {
  const versions = { '10.12.0': 'a(1);\n', '10.9.0': 'a(1)\n', '10.13.0': 'a(2);\n', '9.99.99': 'a( 1 );\n' };
  const { commande } = pluginJouet({ [MJS]: { original: ORIGINAL, versions } });
  assert.match(jouer(projet({ [MJS]: 'a(\n1)\n' }), { commande }).sortie, new RegExp(`à comparer à la version 10\\.12\\.0 du plugin \\(objet ${objetGit('a(1);\n')}\\)`));
  const ancien = pluginJouet({ [MJS]: { original: null, versions } });
  assert.match(jouer(projet({ [MJS]: 'b();\n' }), ancien).sortie, /dernière version connue 10\.13\.0 \(objet /);
  assert.deepEqual(['2.0.10', '10.0.0', '2.0.9', '2.1.0'].sort(comparerLesVersions), ['2.0.9', '2.0.10', '2.1.0', '10.0.0']);
});

// Les réglages de Prettier du ticket, le reste par défaut.
const REGLAGES = [
  {},
  { singleQuote: true },
  { singleQuote: true, printWidth: 100 },
  { singleQuote: true, printWidth: 160 },
  { semi: false },
  { trailingComma: 'none', arrowParens: 'avoid' },
  { useTabs: true, printWidth: 120 },
  { singleQuote: true, quoteProps: 'consistent', bracketSpacing: false, trailingComma: 'es5' },
];
test("une copie reformatée n'est jamais différente", async () => {
  const prettier = join(dirname(createRequire(import.meta.url).resolve('prettier/package.json')), 'bin/prettier.cjs');
  const modules = ACTUELS.map(([chemin]) => chemin).filter((c) => /\.[mc]js$/.test(c));
  assert.ok(modules.length > 140, `trop peu de modules : ${modules.length}`);
  const suite = REGLAGES.entries();
  // Un Prettier par réglage, autant à la fois que de processeurs.
  const file = async () => {
    for (const [i, reglage] of suite) {
      const d = projetPose();
      const config = join(tmp, `prettier-${i}.json`);
      writeFileSync(config, JSON.stringify(reglage));
      await promisify(execFile)(process.execPath, [prettier, '--write', '--log-level', 'warn', '--config', config, '--no-editorconfig', '--ignore-path', '/dev/null', ...modules], { cwd: d, env: ENV });
      const copies = comparer(d, RELEVE);
      assert.deepEqual(copies.filter((c) => c.etat === 'différente').map((c) => c.chemin), [], JSON.stringify(reglage));
      assert.ok(copies.some((c) => c.etat === 'à vérifier'), `${JSON.stringify(reglage)} : rien n'a été reformaté`);
    }
  };
  await Promise.all(Array.from({ length: Math.min(availableParallelism(), REGLAGES.length) }, file));
});

test('une copie modifiée est différente', () => {
  const d = projetPose();
  const nombres = { 'scripts/chaine/titre-court.mjs': 'un script', 'scripts/chaine/titre-court.test.mjs': 'un test', 'scripts/chaine/faux-gh.mjs': 'une aide' };
  for (const [chemin, quoi] of Object.entries(nombres)) {
    const texte = readFileSync(join(d, chemin), 'utf8');
    // Un nombre du code : hors d'une ligne de commentaire et d'une chaîne.
    const change = texte.replace(/^(?!\s*(?:\/\/|\*|\/\*))([^'"`/\n]*[ (])(\d+)(?=[);, ])/m, (_, avant, n) => `${avant}${Number(n) + 1}`);
    assert.notEqual(change, texte, `${quoi} : aucun nombre changé`);
    writeFileSync(join(d, chemin), change);
  }
  const r = jouer(d);
  assert.equal(r.code, 1);
  const attendues = Object.keys(RELEVE).filter((c) => c in nombres);
  assert.equal(attendues.length, 3);
  assert.deepEqual(lignes(r), attendues.map((c) => `différente : ${c}, à comparer à ${join(PLUGIN, RELEVE[c].original)}`));
  for (const c of attendues) assert.ok(existsSync(join(PLUGIN, RELEVE[c].original)));
});

test('un script shell est conforme ou différent', () => {
  const chemin = 'scripts/chaine/essai.sh';
  const original = 'skills/chaine/fusionner/scripts/essai.sh';
  const { commande, racine } = pluginJouet({ [chemin]: { original, versions: { '1.0.0': 'echo "a  b"\n' } } });
  assert.deepEqual(jouer(projet({ [chemin]: 'echo "a  b"\r\n' }), { commande }), { code: 0, sortie: compte(1, 0, 0, 0), erreur: '' });
  for (const contenu of ['echo "a  c"\n', 'echo "a b"\n', 'echo  "a  b"\n'])
    assert.deepEqual(jouer(projet({ [chemin]: contenu }), { commande }), { code: 1, sortie: `différente : ${chemin}, à comparer à ${join(racine, original)}\n${compte(0, 0, 1, 0)}`, erreur: '' }, contenu);
});

test('un ancien fichier du plugin est reconnu', () => {
  const { commande } = pluginJouet({ [MJS]: { original: null, versions: { '1.4.0': 'a(1);\n', '1.5.0': 'a(2);\n' } } });
  assert.deepEqual(jouer(projet({ [MJS]: 'a(1);\n' }), { commande }), { code: 0, sortie: compte(1, 0, 0, 0), erreur: '' });
  assert.deepEqual(jouer(projet({ [MJS]: 'a(1)\n' }), { commande }), {
    code: 1,
    sortie: `à vérifier : ${MJS}, à comparer à la version 1.4.0 du plugin (objet ${objetGit('a(1);\n')}) : la mise en forme diffère et le code peut différer ; plus posé par le plugin\n${compte(0, 1, 0, 0)}`,
    erreur: '',
  });
  assert.deepEqual(jouer(projet({ [MJS]: 'a(3);\n' }), { commande }), {
    code: 1,
    sortie: `différente : ${MJS}, plus posé par le plugin, dernière version connue 1.5.0 (objet ${objetGit('a(2);\n')})\n${compte(0, 0, 1, 0)}`,
    erreur: '',
  });
});

test('ce qui ne se lit pas est différent', () => {
  const contenu = "a('x');\n";
  const { commande, racine } = pluginJouet({ [MJS]: { original: ORIGINAL, versions: { '1.0.0': contenu } } });
  const attendu = { code: 1, sortie: `différente : ${MJS}, à comparer à ${join(racine, ORIGINAL)}\n${compte(0, 0, 1, 0)}`, erreur: '' };
  assert.deepEqual(jouer(projet({ [MJS]: "a('x);\n" }), { commande }), attendu, 'une chaîne non refermée');
  assert.deepEqual(jouer(projet({ [MJS]: Buffer.from([0x61, 0xff, 0x0a]) }), { commande }), attendu, "un fichier hors de l'UTF-8");
  assert.deepEqual(jouer(projet({ [`${MJS}/x`]: contenu }), { commande }), attendu, 'un dossier');
  const lie = projet({ 'ailleurs.mjs': contenu, 'scripts/docs/autre.mjs': '' });
  symlinkSync(join(lie, 'ailleurs.mjs'), join(lie, MJS));
  assert.deepEqual(jouer(lie, { commande }), attendu, 'un lien symbolique vers un contenu conforme');
  const casse = projet({ 'scripts/docs/autre.mjs': '' });
  symlinkSync('nulle-part', join(casse, MJS));
  assert.deepEqual(jouer(casse, { commande }), attendu, 'un lien symbolique cassé');
});

const PLUSIEURS = {
  'scripts/docs/z.mjs': { original: 'skills/a/b/references/scripts/docs/z.mjs', versions: { '1.0.0': 'z(1);\n' } },
  'scripts/chaine/a.sh': { original: 'skills/chaine/sujet/scripts/a.sh', versions: { '1.0.0': 'echo a\n' } },
  'scripts/docs/m.mjs': { original: null, versions: { '1.0.0': 'm(1);\n' } },
  'scripts/docs/b.mjs': { original: 'skills/a/b/references/scripts/docs/b.mjs', versions: { '1.0.0': 'b(1);\n' } },
  'scripts/docs/n.mjs': { original: null, versions: { '1.0.0': 'n(1);\n' } },
};
const COPIES = { 'scripts/docs/b.mjs': 'b(1);\n', 'scripts/docs/m.mjs': 'm(2);\n', 'scripts/chaine/a.sh': 'echo b\n', 'scripts/docs/z.mjs': 'z(1)\n' };

test("les lignes suivent l'ordre du relevé", () => {
  const { commande, racine } = pluginJouet(PLUSIEURS);
  assert.deepEqual(jouer(projet(COPIES), { commande }), {
    code: 1,
    sortie: [
      `à vérifier : scripts/docs/z.mjs, à comparer à la version 1.0.0 du plugin (objet ${objetGit('z(1);\n')}) : la mise en forme diffère et le code peut différer`,
      `différente : scripts/chaine/a.sh, à comparer à ${join(racine, 'skills/chaine/sujet/scripts/a.sh')}`,
      `différente : scripts/docs/m.mjs, plus posé par le plugin, dernière version connue 1.0.0 (objet ${objetGit('m(1);\n')})`,
      compte(1, 1, 2, 1),
    ].join('\n'),
    erreur: '',
  });
});

test('le module exporte la comparaison', () => {
  const { commande, scripts } = pluginJouet(PLUSIEURS);
  const d = projet(COPIES);
  const importeur = `const { comparer } = await import(${JSON.stringify(pathToFileURL(commande).href)});
    const { readFileSync } = await import('node:fs');
    console.log(JSON.stringify(comparer(${JSON.stringify(d)}, JSON.parse(readFileSync(${JSON.stringify(join(scripts, 'empreintes.json'))}, 'utf8')))));`;
  const r = spawnSync(process.execPath, ['--input-type=module', '-e', importeur], { cwd: d, env: ENV, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  // Une seule ligne : rien n'est joué à l'import.
  assert.equal(r.stdout.split('\n').length, 2, r.stdout);
  assert.deepEqual(JSON.parse(r.stdout), [
    { chemin: 'scripts/docs/z.mjs', etat: 'à vérifier', version: '1.0.0', objet: objetGit('z(1);\n'), original: PLUSIEURS['scripts/docs/z.mjs'].original },
    { chemin: 'scripts/chaine/a.sh', etat: 'différente', version: '1.0.0', objet: objetGit('echo a\n'), original: PLUSIEURS['scripts/chaine/a.sh'].original },
    { chemin: 'scripts/docs/m.mjs', etat: 'différente', version: '1.0.0', objet: objetGit('m(1);\n'), original: null },
    { chemin: 'scripts/docs/b.mjs', etat: 'conforme', version: '1.0.0', objet: objetGit('b(1);\n'), original: PLUSIEURS['scripts/docs/b.mjs'].original },
    { chemin: 'scripts/docs/n.mjs', etat: 'absente', version: null, objet: null, original: null },
  ]);
});

test('un projet sans copie sort en 0', () => {
  assert.deepEqual(jouer(projet({ 'README.md': 'x\n' })), { code: 0, sortie: compte(0, 0, 0, TOTAL), erreur: '' });
  assert.deepEqual(jouer(projet({ scripts: 'un fichier\n' })), { code: 0, sortie: compte(0, 0, 0, TOTAL), erreur: '' }, 'scripts est un fichier');
});

test("un fichier du projet n'est pas nommé", () => {
  const d = projetPose();
  ecrire(d, { 'scripts/verify/tickets-dette.json': '{ "du": "projet" }\n', 'scripts/ci/jobs.json': '{}\n', 'scripts/chaine/a-moi.mjs': 'x();\n', 'scripts/docs/a-moi.test.mjs': 'x();\n' });
  assert.deepEqual(jouer(d), { code: 0, sortie: compte(ACTUELS.length, 0, 0, TOTAL - ACTUELS.length), erreur: '' });
});

test('la racine est celle du dossier courant', () => {
  const { commande } = pluginJouet({ [MJS]: { original: ORIGINAL, versions: { '1.0.0': 'a(1);\n' } } });
  const conforme = { code: 0, sortie: compte(1, 0, 0, 0), erreur: '' };
  const d = projet({ [MJS]: 'a(1);\n', 'apps/api/x': '' });
  assert.deepEqual(jouer(join(d, 'apps/api'), { commande }), conforme, "d'un sous-dossier");

  git(d, 'add', '-A');
  git(d, '-c', 'user.email=jouet@example.org', '-c', 'user.name=jouet', 'commit', '-q', '-m', 'x');
  const worktree = join(tmp, 'worktree');
  git(d, 'worktree', 'add', '-q', worktree);
  writeFileSync(join(worktree, MJS), 'a(2);\n');
  assert.equal(jouer(worktree, { commande }).code, 1, "d'un worktree : sa copie est modifiée");
  assert.deepEqual(jouer(d, { commande }), conforme, 'le dépôt du worktree reste conforme');

  const autre = projet({ [MJS]: 'a(3);\n' });
  assert.deepEqual(jouer(d, { commande, env: { GIT_DIR: join(autre, '.git'), GIT_WORK_TREE: autre } }), conforme, 'GIT_DIR hérité');

  const lien = join(tmp, 'lien.mjs');
  symlinkSync(commande, lien);
  assert.deepEqual(jouer(d, { commande: lien }), conforme, 'par un lien symbolique');
});

test("l'usage et les pannes sortent en 2", () => {
  const d = projet();
  const refus = (r, motif) => {
    assert.equal(r.code, 2);
    assert.equal(r.sortie, '');
    assert.match(r.erreur, motif);
    assert.equal(r.erreur.trimEnd().split('\n').length, 1, r.erreur);
  };
  refus(jouer(d, { args: ['.'] }), /^usage : node comparer-copies\.mjs, sans argument/);
  refus(jouer(dossier()), /n'est pas dans l'arbre de travail d'un dépôt git/);
  const { commande, scripts } = pluginJouet({});
  const releve = join(scripts, 'empreintes.json');
  for (const contenu of ['{', '[]', '{}', '{ "a.mjs": null }', '{ "a.mjs": { "original": null, "versions": [] } }', '{ "a.mjs": { "original": null, "versions": [{ "contenu": "x", "objet": "0123456789abcdef0123456789abcdef01234567", "plugin": "1" }] } }', '{ "a.mjs": { "original": null, "versions": [{ "contenu": "x", "plugin": "1.0.0" }] } }', '{ "a.mjs": { "original": null, "versions": [{ "contenu": "x", "objet": "0123", "plugin": "1.0.0" }] } }']) {
    writeFileSync(releve, contenu);
    refus(jouer(d, { commande }), /^comparer-copies : relevé illisible : .*empreintes\.json \(/);
  }
  // Un dossier qui est un lien vers lui-même (ELOOP) : le chemin n'est ni lu, ni absent.
  const boucle = projet({ 'scripts/x': '' });
  symlinkSync('docs', join(boucle, 'scripts/docs'));
  refus(jouer(boucle, pluginJouet({ [MJS]: { original: ORIGINAL, versions: { '1.0.0': 'a();\n' } } })), /^comparer-copies : scripts\/docs\/essai\.mjs : illisible \(ELOOP\)$/m);
  rmSync(releve);
  refus(jouer(d, { commande }), /^comparer-copies : relevé absent : .*empreintes\.json$/m);
});

test("la comparaison n'écrit rien", () => {
  const { commande, racine } = pluginJouet(PLUSIEURS);
  const d = projet(COPIES);
  const photo = (dir) =>
    readdirSync(dir, { recursive: true })
      .sort()
      .map((n) => {
        const e = lstatSync(join(dir, n));
        return [n, e.mode, e.mtimeMs, e.isFile() ? empreinteDuContenu(readFileSync(join(dir, n))) : null];
      });
  const avant = [photo(d), photo(racine)];
  assert.equal(jouer(d, { commande }).code, 1);
  assert.deepEqual([photo(d), photo(racine)], avant);
});

test('les empreintes', () => {
  assert.equal(empreinteDuContenu('a\r\nb'), empreinteDuContenu('a\nb'));
  assert.equal(empreinteDuContenu('abc'), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad', 'un SHA-256 en hexadécimal');
  assert.notEqual(empreinteDuContenu('a\rb'), empreinteDuContenu('a\nb'), 'un \\r seul compte');
  assert.notEqual(empreinteDuContenu(Buffer.from([0xff])), empreinteDuContenu(Buffer.from([0xfe])), "deux octets hors de l'UTF-8");
  for (const contenu of ['abc', 'é\r\n', '']) assert.equal(objetGit(contenu), execFileSync('git', ['hash-object', '--stdin'], { input: contenu, env: ENV, encoding: 'utf8' }).trim());
  assert.match(empreinteDesLexemes('a'), /^[\da-f]{64}$/);

  const memes = {
    'la ligne #!': ['#!/usr/bin/env node\na()', 'a()'],
    'les blancs': ['a  (  b  )', 'a(\n\tb\n)'],
    'les commentaires': ['a /* x */ (b) // y\n', 'a(b)'],
    'les fins de ligne': ['a(`x\r\ny`)\r\n', 'a(`x\ny`)\n'],
    'les guillemets': ["a('x')", 'a("x")'],
    "l'apostrophe échappée": ["a('l\\'x')", 'a("l\'x")'],
    'le guillemet échappé': ['a("\\"x")', "a('\"x')"],
    'un nom de propriété': ["x = { 'a': 1, 'b': 2 }", 'x = { a: 1, b: 2 }'],
    'un nom de propriété accentué': ["x = { 'retiré': 1 }", 'x = { retiré: 1 }'],
    'un nom de méthode': ["class A { get 'a'() {} static async 'b'() {} }", 'class A { get a() {} static async b() {} }'],
    'un nombre en nom de propriété': ["x = { '1': 1 }", 'x = { 1: 1 }'],
    'les points-virgules': ['a();\nb();', 'a()\nb()'],
    'les parenthèses': ['x = (a) => (b)', 'x = a => b'],
    'la virgule finale': ['f([a, b,], { c, }, d,)', 'f([a, b], { c }, d)'],
    'le code d’un gabarit': ["`a${ f( 'x' ) }b`", '`a${f("x")}b`'],
    'une barre qui divise': ['x = (a) / b / c', 'x = a / b / c'],
  };
  for (const [quoi, [a, b]] of Object.entries(memes)) assert.equal(empreinteDesLexemes(a), empreinteDesLexemes(b), quoi);

  const autres = {
    'un nom': ['a', 'b'],
    'un nombre': ['a(1)', 'a(2)'],
    'un opérateur': ['a < b', 'a <= b'],
    'deux signes ou un seul': ['a + +b', 'a++ b'],
    'deux noms ou un seul': ['a b', 'ab'],
    'une chaîne ou un nom': ["f('a')", 'f(a)'],
    'une chaîne ou un gabarit': ["f('a')", 'f(`a`)'],
    'le texte d’une chaîne': ["f('a b')", "f('a  b')"],
    'une adresse dans une chaîne': ["f('http://a')", "f('http://b')"],
    'un autre échappement': ["f('\\u0061')", "f('a')"],
    'une barre inverse, puis une fin de chaîne': ["f('\\\\')", "f('\\\\n')"],
    'une valeur qui n’est pas un nom de propriété': ["x = a ? 'b' : c", 'x = a ? b : c'],
    'un cas de switch': ["switch (x) { case 'a': b() }", 'switch (x) { case a: b() }'],
    'un nom de propriété qui ne s’écrit pas nu': ["x = { 'a-b': 1 }", 'x = { a-b: 1 }'],
    'le texte d’un gabarit': ['`a  b`', '`a b`'],
    'le code d’un gabarit': ['`${a + 1}`', '`${a + 2}`'],
    'la suite d’un gabarit': ['`${a}//x`', '`${a}//y`'],
    'un gabarit dans un gabarit': ['`${`a${b}` + c}d`', '`${`a${b}` + c}e`'],
    'une expression régulière': ['x = /a  b/', 'x = /a b/'],
    'une barre dans une classe': ["x = /[/'\"]/g; y('a')", "x = /[/'\"]/g; y('b')"],
    'les drapeaux': ['x = /a/g', 'x = /a/i'],
    'une expression régulière après une condition': ["if (a) /'/.test(b)", 'if (a) /"/.test(b)'],
    'une expression régulière après un bloc': ["{ a }\n/'/.test(b)", '{ a }\n/"/.test(b)'],
    'une virgule qui sépare': ['[a, , b]', '[a, b]'],
  };
  for (const [quoi, [a, b]] of Object.entries(autres)) assert.notEqual(empreinteDesLexemes(a), empreinteDesLexemes(b), quoi);

  for (const [quoi, texte] of Object.entries({
    'chaîne non refermée': "a\nb('x\n)",
    'gabarit non refermé': 'a\nb(`x',
    'gabarit non refermé, dans son code': 'a\nb(`x${c',
    'commentaire non refermé': 'a\n/* x',
    'expression régulière non refermée': 'a\nb(/x\n)',
  }))
    assert.throws(() => empreinteDesLexemes(texte), { name: 'SyntaxError', message: `${quoi.split(',')[0]}, ligne 2` }, quoi);
  assert.doesNotThrow(() => empreinteDesLexemes('a) } ]'), 'les parenthèses, crochets et accolades ne sont pas vérifiés');
  assert.doesNotThrow(() => empreinteDesLexemes('((`${ ( }`'), 'ni dans le code d’un gabarit');
});
