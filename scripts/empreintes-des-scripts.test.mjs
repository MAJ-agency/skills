// Banc de `empreintes-des-scripts.mjs` : le relevé du dépôt est à jour et complet ; ce que le relevé lit, sur un dépôt
// jouet qui porte une copie de la commande, un `origin/main` et des versions du plugin écrites par le banc.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, test } from 'node:test';
import { FICHIERS_POSES, FICHIERS_RETIRES, JOUER_LES_BANCS } from '../skills/chaine/tickets/references/scripts/docs/poses-du-plugin.mjs';
import { empreinteDesLexemes, empreinteDuContenu, objetGit } from '../skills/chaine/tickets/scripts/comparer-copies.mjs';
import { environnementDeBanc } from '../skills/monorepo/socle-monorepo/references/scripts/docs/environnement-de-banc.mjs';
import { calculerLeReleve, COMMANDE, ecrireLeReleve, RELEVE } from './empreintes-des-scripts.mjs';
import { RACINE } from './pose-du-socle.mjs';

const ENV = { ...environnementDeBanc(), GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' };
const tmp = realpathSync(mkdtempSync(join(tmpdir(), 'empreintes-')));
after(() => rmSync(tmp, { recursive: true, force: true }));

// Les fichiers que le plugin a posés et ne pose plus. Un script retiré de la pose s'y ajoute.
const ANCIENS = [
  'scripts/chaine/plafonds.mjs', 'scripts/chaine/plafonds.test.mjs', 'scripts/github/codeowners.mjs', 'scripts/github/codeowners.test.mjs',
  'scripts/github/develop.test.mjs', 'scripts/verify/glossaire-regles.mjs', 'scripts/verify/glossaire.mjs', 'scripts/verify/glossaire.test.mjs',
  'scripts/verify/preuves-cas.mjs', 'scripts/verify/preuves-cas.test.mjs', 'scripts/verify/preuves-grille.test.mjs',
  'scripts/verify/skills-recopies-regles.mjs', 'scripts/verify/skills-recopies.mjs', 'scripts/verify/skills-recopies.test.mjs',
  ...JOUER_LES_BANCS,
];

test('le relevé est à jour', () => {
  const attendu = ecrireLeReleve(calculerLeReleve());
  assert.ok(attendu === readFileSync(join(RACINE, RELEVE), 'utf8'), `${RELEVE} n'est pas à jour : jouer ${COMMANDE}, après la montée de version, puis commiter`);
});

test('le relevé couvre les fichiers posés et les anciens', () => {
  const releve = JSON.parse(readFileSync(join(RACINE, RELEVE), 'utf8'));
  const poses = Object.entries(FICHIERS_POSES).flatMap(([d, noms]) => noms.map((n) => d + n)).filter((c) => !c.endsWith('.json'));
  assert.ok(poses.length > 0);
  const chemins = Object.keys(releve);
  assert.equal(ANCIENS.length, 17);
  assert.deepEqual([...poses, ...FICHIERS_RETIRES, ...ANCIENS].filter((c) => !chemins.includes(c)), [], 'fichiers absents du relevé');
  assert.deepEqual(chemins.filter((c) => releve[c].original === null), [...ANCIENS].sort(), 'fichiers que le plugin ne pose plus');
  assert.deepEqual(chemins.filter((c) => c.endsWith('.json')), []);
  for (const [chemin, { original, versions }] of Object.entries(releve)) {
    if (original !== null) assert.ok(existsSync(join(RACINE, original)), `${chemin} : ${original} n'existe pas`);
    for (const v of versions) assert.equal('lexemes' in v, !chemin.endsWith('.sh'), chemin);
  }
});

test("l'objet de chaque version rend son contenu", () => {
  const releve = JSON.parse(readFileSync(join(RACINE, RELEVE), 'utf8'));
  const toutes = Object.entries(releve).flatMap(([chemin, f]) => f.versions.map((v) => ({ chemin, original: f.original, ...v })));
  const sortie = execFileSync('git', ['cat-file', '--batch'], { cwd: RACINE, env: ENV, input: toutes.map((v) => v.objet).join('\n'), maxBuffer: 1024 ** 3 });
  let i = 0;
  for (const v of toutes) {
    const fin = sortie.indexOf('\n', i);
    const [objet, genre, taille] = sortie.toString('utf8', i, fin).split(' ');
    assert.equal(objet, v.objet);
    i = fin + 1;
    // Un script changé et pas encore commité : git n'a pas son objet, le contenu se lit dans l'arbre de travail.
    if (genre === 'missing') {
      assert.equal(objetGit(readFileSync(join(RACINE, v.original))), v.objet, `${v.chemin}, version ${v.plugin} : objet introuvable`);
      continue;
    }
    assert.equal(genre, 'blob');
    assert.equal(empreinteDuContenu(sortie.subarray(i, i + Number(taille))), v.contenu, `${v.chemin}, version ${v.plugin}`);
    i += Number(taille) + 1;
  }
  // Un numéro de version ne suffit pas : deux contenus publiés sous le même numéro ont chacun leur objet.
  const memeNumero = releve['scripts/agent/regles.mjs'].versions.filter((v) => v.plugin === '3.9.0');
  assert.equal(memeNumero.length, 2);
  assert.equal(new Set(memeNumero.map((v) => v.objet)).size, 2);
});

// Les fichiers dont la commande a besoin, copiés dans chaque dépôt jouet.
const OUTILS = [
  'scripts/empreintes-des-scripts.mjs', 'scripts/pose-du-socle.mjs', 'skills/chaine/tickets/scripts/comparer-copies.mjs',
  'skills/chaine/tickets/references/scripts/docs/poses-du-plugin.mjs', 'skills/monorepo/socle-monorepo/references/scripts/docs/environnement-de-banc.mjs',
];
const DOCS = 'skills/chaine/tickets/references/scripts/docs';
const plugin = (version) => ({ '.claude-plugin/plugin.json': `{ "name": "jouet", "version": "${version}" }\n` });
let rang = 0;

/** Un dépôt jouet à la version 1.0.0, `origin/main` au même commit. */
function jouet(fichiers = {}) {
  const racine = join(tmp, String(++rang));
  const git = (...args) => execFileSync('git', ['-c', 'user.email=jouet@example.org', '-c', 'user.name=jouet', ...args], { cwd: racine, env: ENV, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  const ecrire = (textes) => {
    for (const [chemin, texte] of Object.entries(textes)) {
      if (texte === null) rmSync(join(racine, chemin));
      else {
        mkdirSync(dirname(join(racine, chemin)), { recursive: true });
        writeFileSync(join(racine, chemin), texte);
      }
    }
  };
  const commiter = (textes = {}) => {
    ecrire(textes);
    git('add', '-A');
    git('commit', '-q', '--allow-empty', '-m', 'x');
  };
  const publier = () => git('update-ref', 'refs/remotes/origin/main', 'HEAD');
  const jouer = () => spawnSync(process.execPath, ['scripts/empreintes-des-scripts.mjs'], { cwd: racine, env: ENV, encoding: 'utf8' });
  const texte = () => readFileSync(join(racine, RELEVE), 'utf8');
  /** Joue la commande et rend le relevé, chaque version lisible : `{ <chemin>: { original, versions: { <empreinte du contenu>: <version> } } }`. */
  const relever = () => {
    const r = jouer();
    assert.equal(r.status, 0, r.stderr);
    return Object.fromEntries(Object.entries(JSON.parse(texte())).map(([c, f]) => [c, { original: f.original, versions: Object.fromEntries(f.versions.map((v) => [v.contenu, v.plugin])) }]));
  };
  mkdirSync(racine);
  git('init', '-q', '-b', 'main');
  for (const f of OUTILS) {
    mkdirSync(dirname(join(racine, f)), { recursive: true });
    copyFileSync(join(RACINE, f), join(racine, f));
  }
  commiter({ ...plugin('1.0.0'), ...fichiers });
  publier();
  return { racine, git, ecrire, commiter, publier, jouer, texte, relever };
}
const versions = (parContenu) => Object.fromEntries(Object.entries(parContenu).map(([contenu, v]) => [empreinteDuContenu(contenu), v]));

test('ce que le relevé lit', () => {
  const TESTS = 'skills/monorepo/socle-tests/references/scripts/verify';
  const j = jouet({ [`${DOCS}/a.mjs`]: 'a(1);\n', [`${DOCS}/s.sh`]: 'echo 1\n', [`${DOCS}/d.json`]: '{}\n', [`${DOCS}/sous/x.mjs`]: 'x();\n', 'skills/chaine/chantier/scripts/p.mjs': 'p();\n', 'skills/chaine/tickets/SKILL.md': 'x\n', 'skills/backend/x/references/scripts/db/y.sh': 'y\n' });
  let r = j.relever();
  assert.deepEqual(r['scripts/docs/a.mjs'], { original: `${DOCS}/a.mjs`, versions: versions({ 'a(1);\n': '1.0.0' }) });
  assert.deepEqual(r['scripts/chaine/p.mjs'], { original: 'skills/chaine/chantier/scripts/p.mjs', versions: versions({ 'p();\n': '1.0.0' }) });
  assert.deepEqual(Object.keys(r), ['scripts/chaine/p.mjs', 'scripts/docs/a.mjs', 'scripts/docs/environnement-de-banc.mjs', 'scripts/docs/poses-du-plugin.mjs', 'scripts/docs/s.sh'], 'ni JSON, ni sous-dossier, ni scripts/db, chemins triés');

  // La forme du fichier : une version par ligne, triées par contenu, sans lexèmes pour un script shell.
  assert.ok(j.texte().includes(`  "scripts/docs/s.sh": {\n    "original": "${DOCS}/s.sh",\n    "versions": [\n      { "contenu": "${empreinteDuContenu('echo 1\n')}", "objet": "${objetGit('echo 1\n')}", "plugin": "1.0.0" }\n    ]\n  }`));
  assert.ok(j.texte().includes(`      { "contenu": "${empreinteDuContenu('a(1);\n')}", "lexemes": "${empreinteDesLexemes('a(1);\n')}", "objet": "${objetGit('a(1);\n')}", "plugin": "1.0.0" }\n`));

  // Un original changé sans commit, et un script neuf hors de l'index.
  j.ecrire({ ...plugin('1.1.0'), [`${DOCS}/a.mjs`]: 'a(2);\n', [`${DOCS}/neuf.mjs`]: 'n();\n' });
  r = j.relever();
  assert.deepEqual(r['scripts/docs/a.mjs'].versions, versions({ 'a(1);\n': '1.0.0', 'a(2);\n': '1.1.0' }));
  const cles = JSON.parse(j.texte())['scripts/docs/a.mjs'].versions.map((v) => v.contenu);
  assert.deepEqual(cles, [...cles].sort());
  assert.deepEqual(r['scripts/docs/neuf.mjs'], { original: `${DOCS}/neuf.mjs`, versions: versions({ 'n();\n': '1.1.0' }) });
  j.commiter();
  j.publier();

  // Un script qui change de skill garde son chemin et ses versions ; un script retiré n'a plus d'original.
  const AUTRE = 'skills/monorepo/socle-monorepo/references/scripts/docs';
  j.commiter({ ...plugin('1.2.0'), [`${DOCS}/a.mjs`]: null, [`${AUTRE}/a.mjs`]: 'a(3);\n', 'skills/chaine/chantier/scripts/p.mjs': null });
  r = j.relever();
  assert.deepEqual(r['scripts/docs/a.mjs'], { original: `${AUTRE}/a.mjs`, versions: versions({ 'a(1);\n': '1.0.0', 'a(2);\n': '1.1.0', 'a(3);\n': '1.2.0' }) });
  assert.deepEqual(r['scripts/chaine/p.mjs'], { original: null, versions: versions({ 'p();\n': '1.0.0' }) });
  j.publier();

  // Un chemin de pose changé : l'ancien chemin garde ses versions, sans original.
  j.commiter({ ...plugin('1.3.0'), [`${AUTRE}/a.mjs`]: null, [`${TESTS}/a.mjs`]: 'a(3);\n' });
  r = j.relever();
  assert.equal(r['scripts/docs/a.mjs'].original, null);
  assert.equal(Object.keys(r['scripts/docs/a.mjs'].versions).length, 3);
  assert.deepEqual(r['scripts/verify/a.mjs'], { original: `${TESTS}/a.mjs`, versions: versions({ 'a(3);\n': '1.3.0' }) });

  // Deux originaux pour un même chemin, un script illisible : refusés, rien d'écrit.
  const avant = j.texte();
  for (const [fichiers, motif] of [
    [{ [`${DOCS}/b.mjs`]: 'b();\n', [`${AUTRE}/b.mjs`]: 'b();\n' }, /^scripts\/docs\/b\.mjs : deux originaux/],
    [{ [`${AUTRE}/b.mjs`]: null, [`${DOCS}/b.mjs`]: "b('x);\n" }, /^scripts\/docs\/b\.mjs, version 1\.3\.0 : chaîne non refermée, ligne 1/],
  ]) {
    j.ecrire(fichiers);
    const refus = j.jouer();
    assert.equal(refus.status, 2);
    assert.match(refus.stderr, motif);
    assert.equal(j.texte(), avant);
  }
});

test("une version jamais publiée n'est pas lue", () => {
  const A = `${DOCS}/a.mjs`;
  const j = jouet({ [A]: 'a(1);\n' });
  j.git('checkout', '-q', '-b', 'branche');
  j.commiter({ ...plugin('1.1.0'), [A]: 'a(2);\n' });
  assert.equal(Object.keys(j.relever()['scripts/docs/a.mjs'].versions).length, 2, "l'arbre de travail compte");
  j.commiter({ [A]: 'a(3);\n' });
  const attendues = versions({ 'a(1);\n': '1.0.0', 'a(3);\n': '1.1.0' });
  assert.deepEqual(j.relever()['scripts/docs/a.mjs'].versions, attendues, 'dans la branche, a(2) remplacé');
  j.git('checkout', '-q', '-f', 'main');
  j.git('merge', '-q', '--no-ff', '-m', 'fusion', 'branche');
  j.publier();
  assert.deepEqual(j.relever()['scripts/docs/a.mjs'].versions, attendues, 'après une fusion par commit de merge');
});

test('la version du plugin de chaque contenu', () => {
  const A = `${DOCS}/a.mjs`;
  const j = jouet({ [A]: 'a(1);\n' });
  for (const [version, contenu] of [['1.1.0', 'a(2);\n'], ['1.2.0', 'a(1);\n'], ['1.3.0', 'a(1);\r\n'], ['1.4.0', 'a(3);\n']]) {
    j.commiter({ ...plugin(version), [A]: contenu });
    j.publier();
  }
  const attendues = versions({ 'a(1);\n': '1.0.0', 'a(2);\n': '1.1.0', 'a(3);\n': '1.4.0' });
  assert.deepEqual(j.relever()['scripts/docs/a.mjs'].versions, attendues, 'un retour à un contenu ancien garde sa première version');
  const avant = j.texte();
  // Une version montée sans toucher au script, puis le script changé dans un commit qui ne monte pas la version.
  j.commiter(plugin('1.5.0'));
  j.relever();
  assert.equal(j.texte(), avant, 'une montée de version seule laisse le relevé à jour');
  j.publier();
  j.commiter({ [A]: 'a(4);\n' });
  j.publier();
  assert.deepEqual(j.relever()['scripts/docs/a.mjs'].versions, { ...attendues, ...versions({ 'a(4);\n': '1.5.0' }) });
});

test('un historique incomplet est refusé', () => {
  const j = jouet({ [`${DOCS}/a.mjs`]: 'a(1);\n' });
  j.relever();
  j.commiter({ ...plugin('1.1.0'), [`${DOCS}/a.mjs`]: 'a(2);\n' });
  const avant = j.texte();
  const refuse = (racine) => {
    const r = spawnSync(process.execPath, ['scripts/empreintes-des-scripts.mjs'], { cwd: racine, env: ENV, encoding: 'utf8' });
    assert.deepEqual([r.status, r.stdout, r.stderr], [2, '', 'historique incomplet : git fetch --unshallow origin, puis git fetch origin main\n']);
    assert.equal(readFileSync(join(racine, RELEVE), 'utf8'), avant);
  };
  const clone = join(tmp, 'superficiel');
  j.git('clone', '-q', '--depth', '1', `file://${j.racine}`, clone);
  refuse(clone);
  j.git('update-ref', '-d', 'refs/remotes/origin/main');
  refuse(j.racine);
});

test('deux PR en parallèle', () => {
  const [A, B] = [`${DOCS}/a.mjs`, `${DOCS}/b.mjs`];
  // `a` et `b` se suivent dans le relevé : le cas le plus serré.
  const j = jouet({ [A]: 'a(1);\n', [B]: 'b(1);\n' });
  j.relever();
  j.commiter();
  j.publier();
  for (const [branche, fichier, contenu] of [['une', A, 'a(2);\n'], ['deux', B, 'b(2);\n']]) {
    j.git('checkout', '-q', '-b', branche, 'main');
    j.ecrire({ ...plugin('1.1.0'), [fichier]: contenu });
    j.relever();
    j.commiter();
  }
  // La première est fusionnée, en un seul commit ; la seconde se met à jour : `git merge` échouerait sur un conflit.
  j.git('checkout', '-q', 'main');
  j.git('merge', '-q', '--squash', 'une');
  j.commiter();
  j.publier();
  j.git('checkout', '-q', 'deux');
  j.git('merge', '-q', '-m', 'à jour', 'main');
  j.ecrire(plugin('1.2.0'));
  const r = j.relever();
  assert.deepEqual(r['scripts/docs/a.mjs'].versions, versions({ 'a(1);\n': '1.0.0', 'a(2);\n': '1.1.0' }));
  assert.deepEqual(r['scripts/docs/b.mjs'].versions, versions({ 'b(1);\n': '1.0.0', 'b(2);\n': '1.2.0' }));
  // Fusionnée à son tour, le relevé de `main` est à jour sans rien rejouer.
  j.commiter();
  const avant = j.texte();
  j.git('checkout', '-q', 'main');
  j.git('merge', '-q', '--squash', 'deux');
  j.commiter();
  j.publier();
  j.relever();
  assert.equal(j.texte(), avant);
});
