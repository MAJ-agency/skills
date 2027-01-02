// Banc de `renvois.mjs` : les renvois des tickets, des specs et des cartes d'une branche, vérifiés contre l'arbre du sommet.
// Chaque test pose un dépôt jouet (`depotJouet`), commite la base sur `develop`, puis la branche, et lance le script
// posé (`script`) avec `--base origin/develop` ; les fonctions pures s'importent par `module`.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { test } from 'node:test';
import { ENV, depotJouet, dossierTemporaire, module, script } from './depot-jouet.mjs';

const { bloquants, chercherIdentifiant, cheminDuSegment, nombreDeLignes, seRapporte } = await module('docs/renvois.mjs');

const SPEC = 'docs/features/socle/all/SPEC_ALL_SOC-1-socle.spec.md';
const TICKET = 'docs/features/socle/all/issues/SPEC_ALL_SOC-1-socle.03.issue.md';
const TROIS = 'un\ndeux\ntrois\n';
const ticket = (corps, entete = '') => `# Objet du ticket\n\nStatus: ready-for-agent\n${entete}\n## Où\n\n${corps}\n`;

function ecrire(d, fichiers) {
  for (const [chemin, contenu] of Object.entries(fichiers)) {
    mkdirSync(dirname(join(d.travail, chemin)), { recursive: true });
    writeFileSync(join(d.travail, chemin), contenu);
  }
}
const lancer = (d, args = ['--base', 'origin/develop']) => {
  const r = spawnSync(process.execPath, [script('docs/renvois.mjs'), ...args], { cwd: d.travail, env: { ...ENV, PATH: d.bin }, encoding: 'utf8' });
  const lignes = r.stdout.split('\n').filter(Boolean);
  return { ...r, lignes, faux: lignes.slice(0, -1), compte: lignes.at(-1) ?? '' };
};
/** La base sur `develop`, la branche par-dessus, commitée ; le script lancé sur la branche. */
function jouer(base, branche, args) {
  const d = depotJouet({ fichiers: base });
  d.git('checkout', '-q', '-b', 'travail');
  ecrire(d, branche);
  d.git('add', '-A');
  d.git('commit', '-q', '--allow-empty', '-m', 'branche');
  return { d, ...lancer(d, args) };
}
/** Le numéro de la ligne du texte qui contient `fragment`. */
const ligneDe = (texte, fragment) => {
  const i = texte.split('\n').findIndex((l) => l.includes(fragment));
  assert.ok(i >= 0, `« ${fragment} » absent du texte`);
  return i + 1;
};
const compte = (t, r, f, v) => `renvois : ${t} textes, ${r} renvois lus, ${f} faux, ${v} non vérifiés`;

test('un chemin absent du sommet est faux ; marqué « (à créer) », « (nouveau », « (neuf », « (retiré » ou « (hors du dépôt », il ne l\'est pas', () => {
  const texte = ticket(
    [
      '- `src/absent.mjs` — rien ne l\'annonce',
      '- `src/un.mjs` (à créer) — x',
      '- `src/deux.mjs` (nouveau fichier) — x',
      '- `src/trois.mjs` (neuf) — x',
      '- `src/quatre.mjs` (retiré par ce ticket) — x',
      '- `outils/cinq.mjs` (hors du dépôt, dans le plugin) — x',
    ].join('\n'),
  );
  const r = jouer({}, { [TICKET]: texte });
  assert.equal(r.status, 1, r.stderr);
  assert.deepEqual(r.faux, [`${TICKET}:${ligneDe(texte, 'src/absent.mjs')} — src/absent.mjs — fichier absent du sommet`]);
  assert.equal(r.compte, compte(1, 6, 1, 0));
});

test('une annonce se lit dans le texte entier, lignes inchangées comprises, dans sa spec, dans un ticket de sa spec et dans un ticket que sa ligne Blocked by: nomme ; spec et tickets se trouvent par leur identifiant, même rangés dans un autre dossier ; un texte d\'un même dossier sans lien d\'identifiant n\'annonce rien', () => {
  const base = {
    [TICKET]: ticket('- `src/x1.mjs` (à créer) — annoncé par une ligne que la branche ne touche pas', 'Blocked by: SPEC_ALL_ZZZ-2.01\n'),
    'docs/ailleurs/SPEC_ALL_SOC-1-socle.spec.md': '# Spec\n\n- `src/x2.mjs` (à créer)\n',
    'docs/rangement/issues/SPEC_ALL_SOC-1-socle.04.issue.md': '# .04\n\n- `src/x3.mjs` (nouveau)\n',
    'docs/autre/issues/SPEC_ALL_ZZZ-2-autre.01.issue.md': '# ZZZ .01\n\n- `src/x4.mjs` (neuf)\n',
    'docs/features/socle/all/issues/SPEC_ALL_QQQ-3-voisin.01.issue.md': '# QQQ .01\n\n- `src/x5.mjs` (à créer)\n',
  };
  const texte = `${base[TICKET]}- cite \`src/x1.mjs\`, \`src/x2.mjs\`, \`src/x3.mjs\`, \`src/x4.mjs\` et \`src/x5.mjs\`\n`;
  const r = jouer(base, { [TICKET]: texte });
  assert.equal(r.status, 1, r.stderr);
  assert.deepEqual(r.faux, [`${TICKET}:${ligneDe(texte, '- cite')} — src/x5.mjs — fichier absent du sommet`]);
});

test('une annonce se rapporte à un chemin cité sans regarder l\'arbre : quand une forme normalisée de l\'un, depuis la racine ou depuis le dossier de son texte, . et .. retirés, égale une forme de l\'autre, ou à défaut quand l\'une finit par l\'autre sur une limite de dossier ; ../x.mjs écrit dans issues/ et x.mjs écrit dans la spec se rapportent au même fichier ; a/x.mjs et b/x.mjs non', () => {
  const spec = 'docs/f/SPEC_ALL_SOC-1-socle.spec.md';
  const t = 'docs/f/issues/SPEC_ALL_SOC-1-socle.03.issue.md';
  assert.equal(seRapporte({ chemin: 'x.mjs', texte: spec }, { chemin: '../x.mjs', texte: t }), true);
  assert.equal(seRapporte({ chemin: './a/./b/../x.mjs', texte: spec }, { chemin: 'docs/f/a/x.mjs', texte: t }), true);
  assert.equal(seRapporte({ chemin: 'skills/chaine/x.mjs', texte: spec }, { chemin: 'chaine/x.mjs', texte: t }), true);
  assert.equal(seRapporte({ chemin: 'a/x.mjs', texte: spec }, { chemin: 'b/x.mjs', texte: t }), false);
  assert.equal(seRapporte({ chemin: 'ine/x.mjs', texte: spec }, { chemin: 'skills/chaine/x.mjs', texte: t }), false);
  const texte = ticket('- `../x.mjs` — annoncé par la spec\n- `a/y.mjs` — la spec annonce b/y.mjs');
  const r = jouer({ [spec]: '# Spec\n\n- `x.mjs` (à créer)\n- `b/y.mjs` (à créer)\n' }, { [t]: texte });
  assert.equal(r.status, 1, r.stderr);
  assert.deepEqual(r.faux, [`${t}:${ligneDe(texte, 'a/y.mjs')} — a/y.mjs — fichier absent du sommet`]);
});

test('un fichier absent du sommet, annoncé par un ticket que la ligne Blocked by: du texte nomme, n\'est pas faux ; Blocked by: écrit par numéro court (01, .03), en liste de tête, se rapporte à la spec du texte, comme le gate le lit ; un numéro court après du texte libre n\'est pas lu', () => {
  assert.deepEqual(bloquants('# T\n\nBlocked by: 01, .02 (raison) puis SPEC_ALL_ZZZ-2.01 et 04\n', 'SPEC_ALL_SOC-1.03'), [
    'SPEC_ALL_ZZZ-2.01',
    'SPEC_ALL_SOC-1.01',
    'SPEC_ALL_SOC-1.02',
  ]);
  assert.deepEqual(bloquants('Blocked by: 01, SPEC_ALL_ZZZ-2.01\n', null), ['SPEC_ALL_ZZZ-2.01']);
  assert.deepEqual(bloquants('Blocked by: 01\n', 'SPEC_ALL_SOC-1'), ['SPEC_ALL_SOC-1.01']);
  const texte = ticket('- `src/z1.mjs` — annoncé par le ticket bloquant\n- `src/z2.mjs` — annoncé par un ticket que la ligne ne nomme pas', 'Blocked by: SPEC_ALL_ZZZ-2.01\n');
  const r = jouer(
    {
      'docs/autre/issues/SPEC_ALL_ZZZ-2-autre.01.issue.md': '# ZZZ .01\n\n- `src/z1.mjs` (à créer)\n',
      'docs/autre/issues/SPEC_ALL_ZZZ-2-autre.02.issue.md': '# ZZZ .02\n\n- `src/z2.mjs` (à créer)\n',
    },
    { [TICKET]: texte },
  );
  assert.deepEqual(r.faux, [`${TICKET}:${ligneDe(texte, 'src/z2.mjs')} — src/z2.mjs — fichier absent du sommet`]);
});

test('un identifiant cité sur une ligne qui porte une marque d\'annonce, ou contenu dans un chemin annoncé, introuvable au sommet, n\'est pas faux', () => {
  const texte = ticket(
    [
      '- `docs/x/SPEC_ALL_NEW-1-neuf.spec.md` (à créer) — la spec neuve',
      '- la spec SPEC_ALL_NEW-1 décrit la suite',
      '- la règle RULE_ALL_NEW-2 (nouveau) naît ici',
      '- puis RULE_ALL_NEW-2 encore',
      '- mais RULE_ALL_ABS-3 n\'existe pas',
    ].join('\n'),
  );
  const r = jouer({}, { [TICKET]: texte });
  assert.deepEqual(r.faux, [`${TICKET}:${ligneDe(texte, 'RULE_ALL_ABS-3')} — RULE_ALL_ABS-3 — identifiant introuvable : docs/metier/regles/all/RULE_ALL_ABS-3.md`]);
});

test('un identifiant contenu dans un segment lu comme chemin n\'est pas lu comme identifiant : le chemin seul se vérifie, une seule ligne de renvoi s\'il est faux', () => {
  const texte = ticket('- `docs/x/SPEC_ALL_ABS-1-x.spec.md` — absent\n- `docs/metier/regles/all/RULE_ALL_LIC-3.md` — présent');
  const r = jouer({ 'docs/metier/regles/all/RULE_ALL_LIC-3.md': 'règle\n' }, { [TICKET]: texte });
  assert.deepEqual(r.faux, [`${TICKET}:${ligneDe(texte, 'SPEC_ALL_ABS-1')} — docs/x/SPEC_ALL_ABS-1-x.spec.md — fichier absent du sommet`]);
  assert.equal(r.compte, compte(1, 2, 1, 0));
});

test('un segment est un chemin s\'il finit par / ou porte une extension de la liste ; relecture.passeDeForme, import.meta.url, process.exit, une adresse avec :// et un fichier sans extension ne sont pas lus', () => {
  for (const ext of ['md', 'mjs', 'cjs', 'js', 'ts', 'tsx', 'json', 'yml', 'yaml', 'sh', 'sql', 'css', 'txt', 'toml'])
    assert.deepEqual(cheminDuSegment(`a/b.${ext}`), { chemin: `a/b.${ext}`, lignes: null }, ext);
  assert.deepEqual(cheminDuSegment('src/'), { chemin: 'src/', lignes: null });
  for (const s of ['relecture.passeDeForme', 'import.meta.url', 'process.exit', 'https://x.org/a.md', 'Dockerfile', 'a/b.png', 'a b.md'])
    assert.equal(cheminDuSegment(s), null, s);
  const r = jouer({}, { [TICKET]: ticket('- `relecture.passeDeForme`, `import.meta.url`, `process.exit`, `https://x.org/a.md`, `Dockerfile`, `image.png`') });
  assert.equal(r.status, 0, r.stdout);
  assert.equal(r.compte, compte(1, 0, 0, 0));
});

test('.issue.md, .spec.md et .md, un point en tête sans /, ne sont pas des chemins ; docs/x.issue.md en est un', () => {
  for (const s of ['.issue.md', '.spec.md', '.md']) assert.equal(cheminDuSegment(s), null, s);
  assert.deepEqual(cheminDuSegment('docs/x.issue.md'), { chemin: 'docs/x.issue.md', lignes: null });
  assert.deepEqual(cheminDuSegment('./a.md'), { chemin: './a.md', lignes: null });
  const texte = ticket('- les fichiers `.issue.md`, `.spec.md` et `.md`\n- `docs/x.issue.md`');
  const r = jouer({}, { [TICKET]: texte });
  assert.deepEqual(r.faux, [`${TICKET}:${ligneDe(texte, 'docs/x.issue.md')} — docs/x.issue.md — fichier absent du sommet`]);
  assert.equal(r.compte, compte(1, 1, 1, 0));
});

test('l\'extension de chemin:N et de chemin:N-M se lit après avoir retiré :N ou :N-M', () => {
  assert.deepEqual(cheminDuSegment('src/a.mjs:2'), { chemin: 'src/a.mjs', lignes: [2, 2] });
  assert.deepEqual(cheminDuSegment('src/a.mjs:2-3'), { chemin: 'src/a.mjs', lignes: [2, 3] });
  assert.equal(cheminDuSegment('Dockerfile:3'), null);
  const texte = ticket('- `src/a.mjs:2` et `src/a.mjs:2-3`\n- `src/a.mjs:9`');
  const r = jouer({ 'src/a.mjs': TROIS }, { [TICKET]: texte });
  assert.deepEqual(r.faux, [`${TICKET}:${ligneDe(texte, 'src/a.mjs:9')} — src/a.mjs l. 9 — ligne 9 au-delà de la fin (3 lignes)`]);
  assert.equal(r.compte, compte(1, 3, 1, 0));
});

test('un dossier cité en / existe s\'il a un fichier au sommet ; absent, il est faux', () => {
  const texte = ticket('- `src/` et `src/sous/`\n- `absent/`');
  const r = jouer({ 'src/sous/a.mjs': TROIS }, { [TICKET]: texte });
  assert.deepEqual(r.faux, [`${TICKET}:${ligneDe(texte, 'absent/')} — absent/ — fichier absent du sommet`]);
});

test('un segment qui porte <, {, * ou … n\'est pas lu', () => {
  const r = jouer({}, { [TICKET]: ticket('- `docs/<ctx>/x.md`, `{{fichier}}.md`, `docs/*.md`, `docs/…/x.md`') });
  assert.equal(r.status, 0, r.stdout);
  assert.equal(r.compte, compte(1, 0, 0, 0));
});

test('une cible de lien Markdown, sans http, l\'ancre retirée, passe le même filtre que les segments et se résout dans le même ordre : la racine, le dossier du texte, la fin ; une cible sans extension de la liste n\'est pas lue', () => {
  const texte = ticket(
    [
      '- [a](src/a.mjs#l2) depuis la racine, [spec](../SPEC_ALL_SOC-1-socle.spec.md) depuis le dossier du texte, [fin](sous/b.mjs) par la fin',
      '- [absent](absent.md#titre)',
      '- [web](https://x.org/y.md), [ancre](#titre), [image](logo.png), [docker](Dockerfile)',
    ].join('\n'),
  );
  const r = jouer({ 'src/a.mjs': TROIS, 'lib/sous/b.mjs': TROIS, [SPEC]: '# Spec\n' }, { [TICKET]: texte });
  assert.deepEqual(r.faux, [`${TICKET}:${ligneDe(texte, '[absent]')} — absent.md — fichier absent du sommet`]);
  assert.equal(r.compte, compte(1, 4, 1, 0));
});

test('une carte *.map.md du diff est lue comme une spec ; ses .NN désignent les tickets de la spec que son nom porte', () => {
  const carte = 'docs/features/socle/all/SPEC_ALL_SOC-1-socle.map.md';
  const texte = '# Carte\n\n- `.03` en vague 1, puis `.07`\n';
  const r = jouer({ [TICKET]: ticket('rien') }, { [carte]: texte });
  assert.deepEqual(r.faux, [`${carte}:3 — SPEC_ALL_SOC-1.07 — ticket SPEC_ALL_SOC-1.07 introuvable : docs/**/issues/SPEC_ALL_SOC-1-<slug>.07.issue.md`]);
  assert.equal(r.compte, compte(1, 2, 1, 0));
});

test('ni A-n, ni P-n, ni #258, ni une commande avec des espaces, ni § 5 ne sont lus', () => {
  const r = jouer({}, { [TICKET]: ticket('- A-3, P-17 et Q-1 ; la PR #258 ; `node scripts/x.mjs --base y` ; § 5 et « Où »') });
  assert.equal(r.status, 0, r.stdout);
  assert.equal(r.compte, compte(1, 0, 0, 0));
});

test('dans un segment entre accents graves qui contient une espace ou ://, rien n\'est lu : node scripts/docs/avancement.mjs SPEC_ALL_SOC-1, entre accents graves, avec SPEC_ALL_SOC-1 introuvable, ne rend aucun renvoi faux et ne compte aucun renvoi lu ; le même identifiant hors des accents graves est faux', () => {
  const t = 'docs/x/issues/notes.issue.md';
  const seul = jouer({}, { [t]: '# Notes\n\n- `node scripts/docs/avancement.mjs SPEC_ALL_SOC-1` et `https://x.org/SPEC_ALL_SOC-1/a.md` et `src/a.mjs .03`\n' });
  assert.equal(seul.status, 0, seul.stdout);
  assert.equal(seul.compte, compte(1, 0, 0, 0));
  const hors = jouer({}, { [t]: '# Notes\n\n- la spec SPEC_ALL_SOC-1\n' });
  assert.deepEqual(hors.faux, [`${t}:3 — SPEC_ALL_SOC-1 — identifiant introuvable : docs/**/SPEC_ALL_SOC-1-<slug>.spec.md`]);
});

test('l. N et l. N-M se rattachent au dernier chemin de la même ligne du texte ; sans chemin avant eux, ils ne sont pas lus', () => {
  const texte = ticket('- `src/a.mjs` l. 2 et (l. 1–3)\n- voir l. 99, sans chemin avant\n- l. 98 avant `src/a.mjs`, puis l. 9');
  const r = jouer({ 'src/a.mjs': TROIS }, { [TICKET]: texte });
  assert.deepEqual(r.faux, [`${TICKET}:${ligneDe(texte, 'l. 98')} — src/a.mjs l. 9 — ligne 9 au-delà de la fin (3 lignes)`]);
  assert.equal(r.compte, compte(1, 3, 1, 0));
});

test('une ligne au-delà de la fin est fausse, avec le nombre de lignes du fichier ; dans l. N-M, la ligne nommée est la première citée hors du fichier ; un intervalle à l\'envers aussi, et l. 0 prend la cause intervalle à l\'envers ; chemin:N et chemin:N-M se lisent pareil', () => {
  assert.equal(nombreDeLignes('a\nb\n'), 2);
  assert.equal(nombreDeLignes('a\nb'), 2);
  assert.equal(nombreDeLignes(''), 0);
  const texte = ticket(
    [
      '- `src/a.mjs` l. 5',
      '- `src/a.mjs` l. 2-6',
      '- `src/a.mjs` l. 3-2',
      '- `src/a.mjs` l. 0',
      '- `src/a.mjs:5`',
      '- `src/a.mjs:2-6`',
      '- `src/b.mjs` l. 3, sans saut de ligne final',
    ].join('\n'),
  );
  const r = jouer({ 'src/a.mjs': TROIS, 'src/b.mjs': 'un\ndeux' }, { [TICKET]: texte });
  const l = (f) => ligneDe(texte, f);
  assert.deepEqual(r.faux, [
    `${TICKET}:${l('l. 5')} — src/a.mjs l. 5 — ligne 5 au-delà de la fin (3 lignes)`,
    `${TICKET}:${l('l. 2-6')} — src/a.mjs l. 2-6 — ligne 4 au-delà de la fin (3 lignes)`,
    `${TICKET}:${l('l. 3-2')} — src/a.mjs l. 3-2 — intervalle à l'envers`,
    `${TICKET}:${l('l. 0')} — src/a.mjs l. 0 — intervalle à l'envers`,
    `${TICKET}:${l('a.mjs:5')} — src/a.mjs l. 5 — ligne 5 au-delà de la fin (3 lignes)`,
    `${TICKET}:${l('a.mjs:2-6')} — src/a.mjs l. 2-6 — ligne 4 au-delà de la fin (3 lignes)`,
    `${TICKET}:${l('src/b.mjs')} — src/b.mjs l. 3 — ligne 3 au-delà de la fin (2 lignes)`,
  ]);
});

test('un chemin ambigu dont la ligne dépasse la fin de chaque cible : la cause nomme le nombre de lignes de la plus longue cible et la première ligne citée hors de celle-ci', () => {
  const texte = ticket('- `b.mjs` l. 4\n- `b.mjs` l. 7\n- `b.mjs` l. 4-9');
  const r = jouer({ 'x/b.mjs': TROIS, 'y/b.mjs': '1\n2\n3\n4\n5\n' }, { [TICKET]: texte });
  assert.deepEqual(r.faux, [
    `${TICKET}:${ligneDe(texte, 'l. 7')} — b.mjs l. 7 — ligne 7 au-delà de la fin (5 lignes)`,
    `${TICKET}:${ligneDe(texte, 'l. 4-9')} — b.mjs l. 4-9 — ligne 6 au-delà de la fin (5 lignes)`,
  ]);
});

test('un chemin se résout d\'abord depuis la racine, puis depuis le dossier du texte, puis par la fin : trouvé à la racine, la fin n\'est pas cherchée', () => {
  const texte = ticket('- `c.mjs` l. 5\n- `d.mjs` l. 5\n- `e.mjs` l. 5');
  const r = jouer(
    {
      'c.mjs': 'un\n',
      'z/c.mjs': '1\n2\n3\n4\n5\n6\n',
      'docs/features/socle/all/issues/d.mjs': 'un\n',
      'z/d.mjs': '1\n2\n3\n4\n5\n6\n',
      'z/e.mjs': '1\n2\n3\n4\n5\n6\n',
    },
    { [TICKET]: texte },
  );
  assert.deepEqual(r.faux, [
    `${TICKET}:${ligneDe(texte, '`c.mjs`')} — c.mjs l. 5 — ligne 5 au-delà de la fin (1 lignes)`,
    `${TICKET}:${ligneDe(texte, '`d.mjs`')} — d.mjs l. 5 — ligne 5 au-delà de la fin (1 lignes)`,
  ]);
});

test('un chemin abrégé se résout par la fin ; ambigu, sa ligne n\'est fausse que si elle dépasse la fin de chaque cible', () => {
  const texte = ticket('- `chaine/x.mjs` l. 2\n- `ine/x.mjs`\n- `y.mjs` l. 5\n- `y.mjs` l. 9');
  const r = jouer({ 'skills/chaine/x.mjs': TROIS, 'p/y.mjs': TROIS, 'q/y.mjs': '1\n2\n3\n4\n5\n6\n' }, { [TICKET]: texte });
  assert.deepEqual(r.faux, [
    `${TICKET}:${ligneDe(texte, '`ine/x.mjs`')} — ine/x.mjs — fichier absent du sommet`,
    `${TICKET}:${ligneDe(texte, 'l. 9')} — y.mjs l. 9 — ligne 9 au-delà de la fin (6 lignes)`,
  ]);
});

const CODE = 'const run = 1;\nfunction runAll() {}\nrun_x();\nrun();\n(run)\n';

test('un nom suivi de l. N-M, avec ou sans espace avant l. ou (, absent de ces lignes, est faux : nom absent des lignes N-M ; présent, il ne l\'est pas ; un chemin n\'est jamais lu comme un nom ; ambigu, faux seulement s\'il manque dans chaque cible dont l\'intervalle existe', () => {
  const texte = ticket(
    [
      '- `src/n.mjs` : `runAll` l. 2, `run`(l. 4), `run` (l. 5), `run`, l. 1-1, `run`l. 4',
      '- `src/n.mjs` : `runAll` l. 3-4',
      '- `src/n.mjs` puis `src/a.mjs` l. 2',
      '- `m.mjs` : `bar` l. 1',
      '- `m.mjs` : `qux` l. 1',
      '- `m.mjs` : `foo` l. 2',
    ].join('\n'),
  );
  const r = jouer({ 'src/n.mjs': CODE, 'src/a.mjs': TROIS, 'p/m.mjs': 'foo\n', 'q/m.mjs': 'bar\nbaz\n' }, { [TICKET]: texte });
  assert.deepEqual(r.faux, [
    `${TICKET}:${ligneDe(texte, 'l. 3-4')} — src/n.mjs l. 3-4 : runAll — nom absent des lignes 3-4`,
    `${TICKET}:${ligneDe(texte, '`qux`')} — m.mjs l. 1 : qux — nom absent des lignes 1-1`,
    `${TICKET}:${ligneDe(texte, '`foo`')} — m.mjs l. 2 : foo — nom absent des lignes 2-2`,
  ]);
  // Un chemin et cinq noms sur la première ligne ; puis un chemin et un nom ; deux chemins ; un chemin et un nom sur chacune des autres.
  assert.equal(r.compte, compte(1, 6 + 2 + 2 + 6, 3, 0));
});

test('un nom se cherche comme mot entier : run est absent d\'une ligne qui ne porte que runAll ou run_x, présent dans run( ou (run) ; le renvoi s\'écrit chemin l. N-M : nom, ou chemin l. N : nom pour une ligne seule', () => {
  const texte = ticket('- `src/n.mjs` : `run` l. 2-3\n- `src/n.mjs` : `run` l. 2\n- `src/n.mjs` : `run` l. 4-5');
  const r = jouer({ 'src/n.mjs': CODE }, { [TICKET]: texte });
  const exacte = (l) => texte.split('\n').indexOf(l) + 1;
  assert.deepEqual(r.faux, [
    `${TICKET}:${exacte('- `src/n.mjs` : `run` l. 2-3')} — src/n.mjs l. 2-3 : run — nom absent des lignes 2-3`,
    `${TICKET}:${exacte('- `src/n.mjs` : `run` l. 2')} — src/n.mjs l. 2 : run — nom absent des lignes 2-2`,
  ]);
});

test('un nom suivi d\'un intervalle qui dépasse la fin rend une seule ligne, ligne N au-delà de la fin, et jamais nom absent des lignes', () => {
  const texte = ticket('- `src/n.mjs` : `run` l. 9-12\n- `src/n.mjs` : `run` l. 4-8');
  const r = jouer({ 'src/n.mjs': CODE }, { [TICKET]: texte });
  assert.deepEqual(r.faux, [
    `${TICKET}:${ligneDe(texte, 'l. 9-12')} — src/n.mjs l. 9-12 : run — ligne 9 au-delà de la fin (5 lignes)`,
    `${TICKET}:${ligneDe(texte, 'l. 4-8')} — src/n.mjs l. 4-8 : run — ligne 6 au-delà de la fin (5 lignes)`,
  ]);
});

test('le chemin cherché a la forme de contexte-ticket.mjs, par type : docs/metier/regles/<ctx>/<ID>.md, docs/**/<ID>-<slug>.spec.md, docs/**/issues/<SPEC>-<slug>.<NN>.issue.md, docs/demandes/<ctx>/<ID>-<slug>.md, docs/**/<ID>-*', () => {
  const attendus = {
    'RULE_NORD_LIC-05': 'docs/metier/regles/nord/RULE_NORD_LIC-05.md',
    'SPEC_ALL_SOC-9': 'docs/**/SPEC_ALL_SOC-9-<slug>.spec.md',
    'SPEC_ALL_SOC-9.04': 'docs/**/issues/SPEC_ALL_SOC-9-<slug>.04.issue.md',
    'REQ_ALL_LIC-7': 'docs/demandes/all/REQ_ALL_LIC-7-<slug>.md',
    'ADR_ALL_ARC-1': 'docs/**/ADR_ALL_ARC-1-*',
    'DSG_ALL_ECR-2': 'docs/**/DSG_ALL_ECR-2-*',
    'SCR_ALL_LIC-3': 'docs/**/SCR_ALL_LIC-3-*',
    'DOC_ALL_GUI-3': 'docs/**/DOC_ALL_GUI-3-*',
  };
  for (const [id, cherche] of Object.entries(attendus)) assert.deepEqual(chercherIdentifiant(id, []), { etat: 'introuvable', cherche }, id);
  const texte = ticket(Object.keys(attendus).map((id) => `- ${id}`).join('\n'));
  const r = jouer({}, { [TICKET]: texte });
  assert.deepEqual(
    r.faux,
    Object.entries(attendus).map(([id, cherche]) => `${TICKET}:${ligneDe(texte, `- ${id}`)} — ${id} — ${id.includes('.') ? `ticket ${id} introuvable` : 'identifiant introuvable'} : ${cherche}`),
  );
});

test('chercherIdentifiant, importée, rend trouve avec le chemin, introuvable avec le chemin cherché, ou candidats avec les chemins ; importé par le banc, renvois.mjs ne lit rien, n\'écrit rien et ne sort pas', async () => {
  const chemins = ['docs/a/ADR_ALL_ARC-1-un.md', 'docs/b/ADR_ALL_ARC-2-x.md', 'docs/a/ADR_ALL_ARC-2-y.md', '.cache/docs/ADR_ALL_ARC-3-z.md', 'src/ADR_ALL_ARC-4-z.md'];
  assert.deepEqual(chercherIdentifiant('ADR_ALL_ARC-1', chemins), { etat: 'trouve', chemin: 'docs/a/ADR_ALL_ARC-1-un.md' });
  const planche = 'docs/design/planches/SCR_ALL_LIC-3.normal.html';
  const fiche = 'docs/design/ecrans/all/SCR_ALL_LIC-3-contrat.md';
  assert.deepEqual(chercherIdentifiant('SCR_ALL_LIC-3', [planche, fiche]), { etat: 'trouve', chemin: fiche });
  assert.deepEqual(chercherIdentifiant('SCR_ALL_LIC-3', [planche]), { etat: 'introuvable', cherche: 'docs/**/SCR_ALL_LIC-3-*' }, 'une planche n’est pas la fiche');
  assert.deepEqual(chercherIdentifiant('ADR_ALL_ARC-2', chemins), { etat: 'candidats', chemins: ['docs/a/ADR_ALL_ARC-2-y.md', 'docs/b/ADR_ALL_ARC-2-x.md'] });
  assert.deepEqual(chercherIdentifiant('ADR_ALL_ARC-3', chemins), { etat: 'introuvable', cherche: 'docs/**/ADR_ALL_ARC-3-*' });
  assert.deepEqual(chercherIdentifiant('ADR_ALL_ARC-4', chemins), { etat: 'introuvable', cherche: 'docs/**/ADR_ALL_ARC-4-*' });
  // Un second import, frais, sous surveillance : ni écriture, ni sortie du processus.
  const ecrits = [];
  const { write: out } = process.stdout;
  const { write: err } = process.stderr;
  const { exit } = process;
  process.stdout.write = (s) => ecrits.push(String(s));
  process.stderr.write = (s) => ecrits.push(String(s));
  process.exit = (code) => {
    throw new Error(`process.exit(${code}) à l'import`);
  };
  try {
    const m = await import(`${pathToFileURL(script('docs/renvois.mjs')).href}?import-surveille`);
    assert.equal(typeof m.chercherIdentifiant, 'function');
  } finally {
    process.stdout.write = out;
    process.stderr.write = err;
    process.exit = exit;
  }
  assert.deepEqual(ecrits, []);
  assert.equal(process.exitCode, undefined);
});

test('un identifiant introuvable et un ticket `.NN` absent de sa spec sont faux, avec le chemin cherché ; un ticket écrit en entier et introuvable prend la cause du ticket ; un ticket archivé est trouvé ; un .NN hors des accents graves n\'est pas lu ; un .NN d\'un texte hors grammaire est non vérifié', () => {
  const texte = ticket(['- RULE_ALL_ABS-1', '- `.08`', '- SPEC_ALL_SOC-1.09', '- SPEC_ALL_SOC-1.05 archivé et `.05`', '- .08 hors des accents graves'].join('\n'));
  const hors = 'docs/x/issues/notes.issue.md';
  const r = jouer(
    { 'docs/features/socle/all/issues/archive/SPEC_ALL_SOC-1-socle.05.issue.md': '# .05\n' },
    { [TICKET]: texte, [hors]: '# Notes\n\n- `.04`\n' },
  );
  assert.deepEqual(r.faux, [
    `${TICKET}:${ligneDe(texte, 'RULE_ALL_ABS-1')} — RULE_ALL_ABS-1 — identifiant introuvable : docs/metier/regles/all/RULE_ALL_ABS-1.md`,
    `${TICKET}:${ligneDe(texte, '`.08`')} — SPEC_ALL_SOC-1.08 — ticket SPEC_ALL_SOC-1.08 introuvable : docs/**/issues/SPEC_ALL_SOC-1-<slug>.08.issue.md`,
    `${TICKET}:${ligneDe(texte, '.09')} — SPEC_ALL_SOC-1.09 — ticket SPEC_ALL_SOC-1.09 introuvable : docs/**/issues/SPEC_ALL_SOC-1-<slug>.09.issue.md`,
  ]);
  assert.equal(r.compte, compte(2, 6, 3, 1));
});

test('un ticket ou une spec à deux fichiers, l\'un archivé : celui hors archive l\'emporte, trouvé ; deux fichiers hors archive : non vérifié, jamais faux', () => {
  const r = jouer(
    {
      'docs/a/issues/SPEC_ALL_DUP-1-x.05.issue.md': '# .05\n',
      'docs/a/issues/archive/SPEC_ALL_DUP-1-x.05.issue.md': '# .05 ancien\n',
      'docs/a/issues/SPEC_ALL_DUP-1-x.06.issue.md': '# .06\n',
      'docs/b/issues/SPEC_ALL_DUP-1-y.06.issue.md': '# .06 bis\n',
      'docs/a/SPEC_ALL_DUP-2-x.spec.md': '# Spec\n',
      'docs/a/issues/archive/SPEC_ALL_DUP-2-x.spec.md': '# Spec ancienne\n',
      'docs/a/SPEC_ALL_DUP-3-x.spec.md': '# Spec\n',
      'docs/b/SPEC_ALL_DUP-3-y.spec.md': '# Spec bis\n',
    },
    { [TICKET]: ticket('- SPEC_ALL_DUP-1.05, SPEC_ALL_DUP-1.06, SPEC_ALL_DUP-2 et SPEC_ALL_DUP-3') },
  );
  assert.equal(r.status, 0, r.stdout);
  assert.equal(r.compte, compte(1, 4, 0, 2));
});

test('un ADR, un DSG, un SCR et un DOC à deux candidats sont non vérifiés, jamais faux ; à un seul fichier, trouvés', () => {
  const r = jouer(
    {
      'docs/adr/ADR_ALL_ARC-1-un.md': '#\n',
      'docs/autre/ADR_ALL_ARC-1-deux.md': '#\n',
      'docs/design/DSG_ALL_ECR-2-un.md': '#\n',
      'docs/design/DSG_ALL_ECR-2-deux.html': '#\n',
      'docs/design/ecrans/all/SCR_ALL_LIC-2-un.md': '#\n',
      'docs/autre/SCR_ALL_LIC-2-deux.md': '#\n',
      'docs/design/ecrans/all/SCR_ALL_LIC-1-seul.md': '#\n',
      'docs/guides/DOC_ALL_GUI-3-un.md': '#\n',
      'docs/guides/DOC_ALL_GUI-3-deux.md': '#\n',
      'docs/adr/ADR_ALL_ARC-4-seul.md': '#\n',
      'docs/design/DSG_ALL_ECR-5-seul.md': '#\n',
      'docs/guides/DOC_ALL_GUI-6-seul.md': '#\n',
    },
    { [TICKET]: ticket('- ADR_ALL_ARC-1, DSG_ALL_ECR-2, SCR_ALL_LIC-2, DOC_ALL_GUI-3\n- ADR_ALL_ARC-4, DSG_ALL_ECR-5, SCR_ALL_LIC-1, DOC_ALL_GUI-6') },
  );
  assert.equal(r.status, 0, r.stdout);
  assert.equal(r.compte, compte(1, 8, 0, 4));
});

test('seules les lignes ajoutées depuis la base commune sont lues ; ni Status:, ni ## Comments, ni un bloc de code, ni un gabarit, ni un ticket archivé', () => {
  const avant = ticket('- RULE_ALL_ABS-1 sur une ligne que la branche ne touche pas');
  const apres = `${avant.replace('Status: ready-for-agent', 'Status: en cours — RULE_ALL_ABS-2')}- RULE_ALL_ABS-7 ajoutée\n\n\`\`\`text\nRULE_ALL_ABS-4\n\`\`\`\n\n## Comments\n\n- RULE_ALL_ABS-3\n`;
  const d = depotJouet({ fichiers: { [TICKET]: avant } });
  // La base avance après le départ de la branche : seule la base commune borne les lignes lues.
  d.git('checkout', '-q', '-b', 'travail');
  ecrire(d, {
    [TICKET]: apres,
    'docs/agents/gabarits/SPEC_ALL_SOC-1-x.spec.md': '- RULE_ALL_ABS-5\n',
    'docs/features/socle/all/issues/archive/SPEC_ALL_SOC-1-socle.09.issue.md': '- RULE_ALL_ABS-6\n',
  });
  d.git('add', '-A');
  d.git('commit', '-q', '-m', 'branche');
  d.git('checkout', '-q', 'develop');
  // develop modifie, après le départ, une ligne du ticket que la branche garde telle quelle : contre develop pris tel
  // quel, cette ligne serait lue ; contre la base commune, elle ne l'est pas.
  ecrire(d, {
    [TICKET]: avant.replace('- RULE_ALL_ABS-1 sur une ligne', '- RULE_ALL_ABS-9 changée sur develop, sur une ligne'),
    'docs/z/SPEC_ALL_ZZZ-1-z.spec.md': '- RULE_ALL_ABS-8\n',
  });
  d.git('add', '-A');
  d.git('commit', '-q', '-m', 'develop avance');
  d.git('push', '-q', 'origin', 'develop');
  d.git('checkout', '-q', 'travail');
  assert.match(d.git('diff', '-U0', 'origin/develop', 'HEAD', '--', TICKET), /^\+- RULE_ALL_ABS-1 sur une ligne/m, 'contre develop tel quel, la ligne gardée paraît ajoutée');
  const r = lancer(d);
  assert.deepEqual(r.faux, [`${TICKET}:${ligneDe(apres, 'RULE_ALL_ABS-7')} — RULE_ALL_ABS-7 — identifiant introuvable : docs/metier/regles/all/RULE_ALL_ABS-7.md`]);
  assert.equal(r.compte, compte(1, 1, 1, 0));
});

test('l\'arbre lu est celui du sommet : un fichier présent au sommet et absent du disque existe ; un fichier présent sur le disque et absent du sommet est faux', () => {
  const texte = ticket('- `src/commite.mjs` l. 2\n- `src/disque.mjs`');
  const d = depotJouet({ fichiers: { 'src/commite.mjs': TROIS } });
  d.git('checkout', '-q', '-b', 'travail');
  ecrire(d, { [TICKET]: texte });
  d.git('add', '-A');
  d.git('commit', '-q', '-m', 'branche');
  rmSync(join(d.travail, 'src/commite.mjs'));
  ecrire(d, { 'src/disque.mjs': TROIS });
  const r = lancer(d);
  assert.deepEqual(r.faux, [`${TICKET}:${ligneDe(texte, 'src/disque.mjs')} — src/disque.mjs — fichier absent du sommet`]);
});

test('un sha est de 7 à 40 caractères hexadécimaux avec au moins une lettre de a à f : 1234567 n\'en est pas un ; une ligne qui porte un sha n\'est pas vérifiée, que le commit soit dans le clone ou non : un chemin absent sur cette ligne n\'est pas faux, et chacun de ses renvois compte en non vérifié', () => {
  const d = depotJouet();
  const connu = d.git('rev-parse', 'HEAD').trim();
  d.git('checkout', '-q', '-b', 'travail');
  const texte = ticket(
    [
      `- au commit \`${connu}\`, \`src/absent1.mjs\` l. 3 et RULE_ALL_ABS-1`,
      '- au commit `abc1234`, `src/absent2.mjs` et `.08`',
      '- au commit `1234567`, `src/absent3.mjs`',
      `- \`${'a'.repeat(41)}\`, \`src/absent4.mjs\``,
    ].join('\n'),
  );
  ecrire(d, { [TICKET]: texte });
  d.git('add', '-A');
  d.git('commit', '-q', '-m', 'branche');
  const r = lancer(d);
  assert.deepEqual(r.faux, [
    `${TICKET}:${ligneDe(texte, 'absent3')} — src/absent3.mjs — fichier absent du sommet`,
    `${TICKET}:${ligneDe(texte, 'absent4')} — src/absent4.mjs — fichier absent du sommet`,
  ]);
  assert.equal(r.compte, compte(1, 6, 2, 4));
});

test('faux positifs connus, tels que l\'en-tête les nomme : un fichier d\'un autre dépôt sans marque est faux ; un fichier à créer qu\'aucun texte n\'annonce est faux ; un l. N après deux chemins se rattache au second, et il est faux quand le second est trop court, même si le premier porte la ligne ; un identifiant donné en exemple hors d\'un bloc de code est lu ; un libellé suivi de l. N-M est cherché comme un nom', () => {
  const texte = ticket(
    [
      '- `outils/plugin/x.mjs`, dans un autre dépôt',
      '- `src/neuf.mjs`, à écrire',
      '- `src/long.mjs` et `src/a.mjs` l. 5',
      '- par exemple SPEC_ALL_EXE-1',
      '- `src/long.mjs` : `Modèle` l. 1-2',
    ].join('\n'),
  );
  const r = jouer({ 'src/long.mjs': '1\n2\n3\n4\n5\n6\n', 'src/a.mjs': TROIS }, { [TICKET]: texte });
  assert.deepEqual(r.faux, [
    `${TICKET}:${ligneDe(texte, 'outils/plugin')} — outils/plugin/x.mjs — fichier absent du sommet`,
    `${TICKET}:${ligneDe(texte, 'src/neuf.mjs')} — src/neuf.mjs — fichier absent du sommet`,
    `${TICKET}:${ligneDe(texte, 'src/long.mjs` et')} — src/a.mjs l. 5 — ligne 5 au-delà de la fin (3 lignes)`,
    `${TICKET}:${ligneDe(texte, 'SPEC_ALL_EXE-1')} — SPEC_ALL_EXE-1 — identifiant introuvable : docs/**/SPEC_ALL_EXE-1-<slug>.spec.md`,
    `${TICKET}:${ligneDe(texte, 'Modèle')} — src/long.mjs l. 1-2 : Modèle — nom absent des lignes 1-2`,
  ]);
});

test('sortie 0 sans faux, 1 avec, 2 sans --base, sans identifiants.mjs (vérifié avant l\'import, jamais une sortie 1 sur un module introuvable), ou quand git échoue, sans ligne de compte ; la dernière ligne compte les textes à au moins une ligne lue, les renvois, les faux et les non vérifiés ; un renvoi s\'écrit sans accents graves, chemin:N en chemin l. N', () => {
  const ok = jouer({ 'src/a.mjs': TROIS }, { [TICKET]: ticket('- `src/a.mjs:2`') });
  assert.equal(ok.status, 0, ok.stderr);
  assert.deepEqual(ok.lignes, [compte(1, 1, 0, 0)]);
  const faux = jouer({ 'src/a.mjs': TROIS }, { [TICKET]: ticket('- `src/a.mjs:7`') });
  assert.equal(faux.status, 1);
  assert.deepEqual(faux.lignes, [`${TICKET}:${ligneDe(ticket('- `src/a.mjs:7`'), 'src/a.mjs:7')} — src/a.mjs l. 7 — ligne 7 au-delà de la fin (3 lignes)`, compte(1, 1, 1, 0)]);
  // Un texte du diff sans ligne lue ne compte pas.
  const sansLigne = jouer({ [TICKET]: ticket('rien') }, { [TICKET]: ticket('rien').replace('ready-for-agent', 'en cours — travail') });
  assert.deepEqual(sansLigne.lignes, [compte(0, 0, 0, 0)]);
  for (const args of [[], ['--base'], ['--sommet', 'HEAD'], ['--base', 'origin/develop', '--autre']]) {
    const r = lancer(ok.d, args);
    assert.equal(r.status, 2, args.join(' '));
    assert.equal(r.stdout, '');
    assert.match(r.stderr, /^Usage : node scripts\/docs\/renvois\.mjs --base <ref>/);
  }
  const gitEnEchec = lancer(ok.d, ['--base', 'origin/inexistante']);
  assert.equal(gitEnEchec.status, 2);
  assert.equal(gitEnEchec.stdout, '');
  assert.match(gitEnEchec.stderr, /^renvois : git merge-base origin\/inexistante \S+ en échec/);
  const sommetInconnu = lancer(ok.d, ['--base', 'origin/develop', '--sommet', 'inconnu']);
  assert.equal(sommetInconnu.status, 2);
  assert.equal(sommetInconnu.stdout, '');
  // Sans la grammaire du socle : le script posé seul, à côté de `verify/`, sans `identifiants.mjs`.
  const sans = join(dossierTemporaire('renvois-sans-grammaire-'), 'scripts');
  cpSync(join(dirname(script('docs/renvois.mjs')), '..', 'verify'), join(sans, 'verify'), { recursive: true });
  mkdirSync(join(sans, 'docs'));
  cpSync(script('docs/renvois.mjs'), join(sans, 'docs/renvois.mjs'));
  const r = spawnSync(process.execPath, [join(sans, 'docs/renvois.mjs'), '--base', 'origin/develop'], { cwd: ok.d.travail, env: { ...ENV, PATH: ok.d.bin }, encoding: 'utf8' });
  assert.equal(r.status, 2, r.stderr);
  assert.equal(r.stdout, '');
  assert.match(r.stderr, /scripts\/docs\/identifiants\.mjs introuvable .*socle-monorepo/);
});

test('un renvoi se compte par chemin, avec ou sans lignes, deux l. sur une ligne comptant deux renvois, par identifiant, par .NN et par nom ; un renvoi annoncé compte ; un fichier absent cité avec deux l. N sur une ligne rend une seule ligne de renvoi faux, le chemin seul ; les lignes sortent dans l\'ordre des textes, chemin croissant, puis de la ligne du texte, puis de la colonne', () => {
  const texte = ticket(
    [
      '- `src/a.mjs` l. 1, l. 2 ; `src/a.mjs`',
      '- `src/absent.mjs` l. 1 et l. 2, puis RULE_ALL_ABS-1',
      '- SPEC_ALL_SOC-1, `.03`, `src/n.mjs` : `run` l. 1',
      '- `src/neuf.mjs` (à créer)',
      '- RULE_ALL_ABS-3 puis `src/autre.mjs` puis RULE_ALL_ABS-2',
    ].join('\n'),
  );
  const premier = 'docs/a/issues/notes.issue.md';
  const r = jouer({ 'src/a.mjs': TROIS, 'src/n.mjs': CODE, [SPEC]: '# Spec\n' }, { [TICKET]: texte, [premier]: '# Notes\n\n- `src/x.mjs`\n' });
  const l = (f) => ligneDe(texte, f);
  assert.deepEqual(r.faux, [
    `${premier}:3 — src/x.mjs — fichier absent du sommet`,
    `${TICKET}:${l('src/absent.mjs')} — src/absent.mjs — fichier absent du sommet`,
    `${TICKET}:${l('src/absent.mjs')} — RULE_ALL_ABS-1 — identifiant introuvable : docs/metier/regles/all/RULE_ALL_ABS-1.md`,
    `${TICKET}:${l('RULE_ALL_ABS-3')} — RULE_ALL_ABS-3 — identifiant introuvable : docs/metier/regles/all/RULE_ALL_ABS-3.md`,
    `${TICKET}:${l('RULE_ALL_ABS-3')} — src/autre.mjs — fichier absent du sommet`,
    `${TICKET}:${l('RULE_ALL_ABS-3')} — RULE_ALL_ABS-2 — identifiant introuvable : docs/metier/regles/all/RULE_ALL_ABS-2.md`,
  ]);
  // Ligne 1 : 2 + 1 ; ligne 2 : 2 + 1 ; ligne 3 : 1 + 1 + 1 + 1 ; ligne 4 : 1 ; ligne 5 : 3 ; et le chemin du premier texte.
  assert.equal(r.compte, compte(2, 3 + 3 + 4 + 1 + 3 + 1, 6, 0));
});

test('un texte en fin de ligne CRLF, dont la dernière ligne n\'a pas de saut de ligne, se lit comme un autre : Status:, bloc de code et ## Comments exclus, la dernière ligne lue', () => {
  const lignes = [
    '# Objet du ticket',
    '',
    'Status: en cours — RULE_ALL_ABS-1',
    'Blocked by: SPEC_ALL_ZZZ-2.01',
    '',
    '## Où',
    '',
    '- `src/a.mjs` l. 2 et `src/absent.mjs`',
    '- `src/annonce.mjs`',
    '',
    '```text',
    'RULE_ALL_ABS-2',
    '```',
    '',
    '## Comments',
    '',
    '- RULE_ALL_ABS-3',
    '',
    '## Décisions',
    '',
    '- `src/a.mjs` l. 9',
  ];
  const texte = lignes.join('\r\n');
  const r = jouer(
    { 'src/a.mjs': 'un\r\ndeux\r\ntrois', 'docs/autre/issues/SPEC_ALL_ZZZ-2-autre.01.issue.md': '# ZZZ .01\r\n\r\n- `src/annonce.mjs` (à créer)' },
    { [TICKET]: texte },
  );
  assert.equal(r.status, 1, r.stderr);
  assert.deepEqual(r.faux, [
    `${TICKET}:8 — src/absent.mjs — fichier absent du sommet`,
    `${TICKET}:21 — src/a.mjs l. 9 — ligne 9 au-delà de la fin (3 lignes)`,
  ]);
  // Blocked by:, ligne 4, cite SPEC_ALL_ZZZ-2.01, trouvé ; puis deux renvois ligne 8, un ligne 9, un ligne 21.
  assert.equal(r.compte, compte(1, 5, 2, 0));
});

test('un fichier absent cité avec une seule ligne rend son renvoi avec la ligne : chemin l. N, chemin:N écrit chemin l. N ; cité avec un nom, ou avec plusieurs lignes, il rend le chemin seul', () => {
  const texte = ticket('- `src/x.mjs` l. 3\n- `src/y.mjs:4-5`\n- `src/z.mjs` : `run` l. 2\n- `src/w.mjs` l. 1 et l. 2');
  const r = jouer({}, { [TICKET]: texte });
  assert.deepEqual(r.faux, [
    `${TICKET}:${ligneDe(texte, 'src/x.mjs')} — src/x.mjs l. 3 — fichier absent du sommet`,
    `${TICKET}:${ligneDe(texte, 'src/y.mjs')} — src/y.mjs l. 4-5 — fichier absent du sommet`,
    `${TICKET}:${ligneDe(texte, 'src/z.mjs')} — src/z.mjs — fichier absent du sommet`,
    `${TICKET}:${ligneDe(texte, 'src/w.mjs')} — src/w.mjs — fichier absent du sommet`,
  ]);
  const seulNom = ticket('- `src/z.mjs` puis `run` l. 2');
  assert.deepEqual(jouer({}, { [TICKET]: seulNom }).faux, [`${TICKET}:${ligneDe(seulNom, 'src/z.mjs')} — src/z.mjs — fichier absent du sommet`]);
});

test('les tickets de la spec qui annoncent sont départagés comme en A-9 : la copie archivée d\'un ticket qui a un fichier hors archive n\'annonce rien ; un ticket seul archivé annonce', () => {
  const texte = ticket('- `src/vieux.mjs` et `src/archive.mjs`');
  const r = jouer(
    {
      'docs/features/socle/all/issues/SPEC_ALL_SOC-1-socle.04.issue.md': '# .04\n',
      'docs/features/socle/all/issues/archive/SPEC_ALL_SOC-1-socle.04.issue.md': '# .04 ancien\n\n- `src/vieux.mjs` (à créer)\n',
      'docs/features/socle/all/issues/archive/SPEC_ALL_SOC-1-socle.05.issue.md': '# .05\n\n- `src/archive.mjs` (à créer)\n',
    },
    { [TICKET]: texte },
  );
  assert.deepEqual(r.faux, [`${TICKET}:${ligneDe(texte, 'src/vieux.mjs')} — src/vieux.mjs — fichier absent du sommet`]);
});

test('un chemin qui, joint au dossier de son texte, sort de la racine par un `..` ne se résout pas à la racine : non vérifié, jamais faux ni trouvé', () => {
  const texte = ticket('- `../../../../../../x.mjs` l. 9\n- `../../../../../../absent.mjs`\n- `../SPEC_ALL_SOC-1-socle.spec.md`');
  const r = jouer({ 'x.mjs': TROIS, [SPEC]: '# Spec\n' }, { [TICKET]: texte });
  assert.equal(r.status, 0, r.stdout);
  assert.equal(r.compte, compte(1, 3, 0, 2));
});
