// Banc de preuves-cas.mjs : au pivot 3, les cas déclarés dans l'en-tête des règles, les tests étiquetés `[RULE_…#cas]`
// et le niveau de chaque preuve, lu par la grille posée à côté du script ; `--exigences`, `--controle`, la comparaison
// avec un index et `--reposer-grille`.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { cheminSur, compter, Illisible, lireGrille, reglesDuTicket, sourceDesCas, titresEtiquetes } from './preuves-cas.mjs';
import { ENV } from '../docs/depot-jouet.mjs';

const SCRIPT = fileURLToPath(new URL('./preuves-cas.mjs', import.meta.url));
const GRILLE_PLUGIN = fileURLToPath(new URL('./preuves-grille.json', import.meta.url));
// Le lecteur d'en-tête : posé à côté (`scripts/chaine/`) dans un projet, dans le skill fusionner dans le plugin.
const LECTEUR = ['../chaine/double-relecture.mjs', '../../../../fusionner/scripts/double-relecture.mjs'].map((c) => fileURLToPath(new URL(c, import.meta.url))).find((c) => existsSync(c));
const GRILLE = lireGrille(GRILLE_PLUGIN);
const DOSSIERS = [];
after(() => {
  for (const d of DOSSIERS) rmSync(d, { recursive: true, force: true });
});
const temporaire = (prefixe) => {
  const d = mkdtempSync(join(tmpdir(), prefixe));
  DOSSIERS.push(d);
  return d;
};
// L'environnement des bancs (sans les GIT_* hérités, qui sous un hook git viseraient le vrai dépôt).
const git = (racine, ...args) => execFileSync('git', args, { cwd: racine, env: ENV, encoding: 'utf8' });
const ecrire = (racine, fichiers) => {
  for (const [chemin, contenu] of Object.entries(fichiers)) {
    mkdirSync(dirname(join(racine, chemin)), { recursive: true });
    writeFileSync(join(racine, chemin), typeof contenu === 'string' ? contenu : JSON.stringify(contenu));
  }
};
/** Un projet jouet suivi par git : chaque fichier, chemin depuis la racine ; un objet s'écrit en JSON. */
function projet(fichiers) {
  const racine = temporaire('preuves-cas-');
  git(racine, 'init', '-q');
  ecrire(racine, fichiers);
  git(racine, 'add', '-A');
  return racine;
}
/** Le même, commité, la base `origin/develop` posée sur ce commit. */
function projetCommite(fichiers) {
  const racine = projet(fichiers);
  git(racine, 'commit', '-q', '-m', 'base', '--allow-empty');
  git(racine, 'update-ref', 'refs/remotes/origin/develop', 'HEAD');
  return racine;
}
/**
 * Le script posé seul dans un dossier `verify/`, avec la grille donnée (`null` : aucune) et le lecteur d'en-tête
 * donné à `chaine/` (`'plugin'`, un texte, ou `null`).
 */
function pose({ grille = GRILLE_PLUGIN, lecteur = 'plugin' } = {}) {
  const d = temporaire('pose-');
  mkdirSync(join(d, 'verify'), { recursive: true });
  mkdirSync(join(d, 'chaine'), { recursive: true });
  copyFileSync(SCRIPT, join(d, 'verify/preuves-cas.mjs'));
  if (grille !== null) writeFileSync(join(d, 'verify/preuves-grille.json'), typeof grille === 'string' ? (existsSync(grille) ? readFileSync(grille, 'utf8') : grille) : JSON.stringify(grille));
  if (lecteur === 'plugin') copyFileSync(LECTEUR, join(d, 'chaine/double-relecture.mjs'));
  else if (lecteur !== null) writeFileSync(join(d, 'chaine/double-relecture.mjs'), lecteur);
  return join(d, 'verify/preuves-cas.mjs');
}
const lancer = (racine, ...args) => spawnSync(process.execPath, [SCRIPT, ...args], { cwd: racine, env: ENV, encoding: 'utf8' });
const lancerPose = (script, racine, ...args) => spawnSync(process.execPath, [script, ...args], { cwd: racine, env: ENV, encoding: 'utf8' });
const grilleAvec = (changer) => {
  const g = JSON.parse(readFileSync(GRILLE_PLUGIN, 'utf8'));
  changer(g);
  return g;
};

// La criticité d'une entrée de l'index, écrite par une fonction : un texte du plugin ne montre jamais la forme en ligne.
const niveauDIndex = (level) => ({ level });
const ID = 'RULE_ALL_FAC-3';
const VOISINE = 'RULE_ALL_FAC-4';
/** Un fichier de règle : `cas` `[id, genre]` (un genre `null` : pas de `kind`). */
const regle = (id, { criticite = 'medium', cas = [['nominal', 'nominal'], ['montant-nul', 'refusal']], statut = null } = {}) =>
  [
    '---',
    `id: ${id}`,
    'title: Une facture à montant nul est refusée',
    ...(criticite ? ['criticality:', `  level: ${criticite}`, '  by: agent', '  reason: "Une facture fausse part chez le client."'] : []),
    ...(statut ? ['validation:', `  status: ${statut}`] : []),
    ...(cas.length ? ['cases:', ...cas.map(([c, g]) => `  - { id: ${c}, title: Le cas ${c}, ${g === null ? '' : `kind: ${g}, `}scope: business }`)] : []),
    '---',
    '',
    'Une facture à montant nul est refusée.',
    '',
  ].join('\n');
const REGLE = regle(ID);
const AU_CONTRAT = (preuves) => ({ '.claude/chaine.json': { fillesParVague: 6, regles: { schema: 3, ...(preuves === undefined ? {} : { preuves }) } } });
const FICHIER_REGLE = `docs/metier/regles/all/${ID}.md`;
const TESTS = [
  "describe('facturation', () => {",
  `  it('[${ID}#nominal] émet une facture au montant positif', () => {});`,
  `  test("refuse un montant nul [${ID}#montant-nul][RULE_ALL_FAC-9#x]", () => {});`,
  `  it(\`[${ID}#inconnu] un cas que la règle ne déclare pas\`, () => {});`,
  `  it('[${ID}] prouve la règle sans cas', () => {});`,
  '});',
  '',
].join('\n');
const PROJET = {
  [FICHIER_REGLE]: REGLE,
  'apps/api/test/facture.spec.ts': TESTS,
  // Une spec markdown n'est pas un fichier de test.
  'docs/features/x/all/SPEC_ALL_FAC-1-x.spec.md': `# x\n\nit('[${ID}#nominal] pas un test')\n`,
};

// ── Le compte ─────────────────────────────────────────────────────────────────────────────────────────────────────
test("titresEtiquetes : l'étiquette se lit partout dans le titre, sous it, test, describe et chaîne à accents graves", () => {
  const lus = titresEtiquetes(TESTS);
  assert.deepEqual(
    lus.map((l) => l.etiquettes.map((e) => `${e.regle}#${e.cas}`)),
    [[`${ID}#nominal`], [`${ID}#montant-nul`, 'RULE_ALL_FAC-9#x'], [`${ID}#inconnu`], [`${ID}#null`]],
  );
  assert.equal(lus[1].titre, `refuse un montant nul [${ID}#montant-nul][RULE_ALL_FAC-9#x]`);
  assert.deepEqual(titresEtiquetes("describe('[RULE_NORD_LIC-12#lien-expire] invitations', () => {})")[0].etiquettes, [{ regle: 'RULE_NORD_LIC-12', cas: 'lien-expire' }]);
  assert.deepEqual(titresEtiquetes("it('[pas une règle] x')"), []);
  assert.deepEqual(titresEtiquetes(`// it('[${ID}#nominal] commenté')`), []);
  // Un fichier aux fins de ligne CRLF se lit comme le même en LF, titre seul sur sa ligne compris ; une dernière ligne
  // sans fin de ligne aussi.
  const lf = [`describe.skip('bloc', () => {`, `  it('[${ID}#nominal] mort', () => {});`, '});', 'it(', `  "[${ID}#montant-nul] long",`, '  () => {},', ');', `it('[${ID}#nominal] dernier', () => {})`].join('\n');
  assert.deepEqual(titresEtiquetes(lf.replace(/\n/g, '\r\n')), titresEtiquetes(lf));
  assert.deepEqual(titresEtiquetes(lf).map((l) => [l.titre, l.mort]), [[`[${ID}#nominal] mort`, true], [`[${ID}#montant-nul] long`, false], [`[${ID}#nominal] dernier`, false]]);
  assert.deepEqual(reglesDuTicket(`# x\r\nRègles: ${ID}\r\nProuve: ${VOISINE}`), [ID, VOISINE]);
  // Le titre seul sur sa ligne, l'appel ouvert à la ligne d'avant (la forme que Prettier rend pour un titre long), sous
  // `it(` comme sous un `it.each([…])(` écrit sur plusieurs lignes ; un appel qui n'est pas un test ne compte pas.
  const long = ['  it.each([', '    ["a", 1],', '  ])(', `    "[${ID}#nominal] un titre long (%s)",`, '    () => {},', '  );', '  it.skip(', `    '[${ID}#montant-nul] mort',`, '  () => {});', '  journal(', `    "[${ID}#nominal] pas un test",`, '  );'].join('\n');
  assert.deepEqual(
    titresEtiquetes(long).map((l) => [l.titre, l.mort]),
    [
      [`[${ID}#nominal] un titre long (%s)`, false],
      [`[${ID}#montant-nul] mort`, true],
    ],
  );
});

test("le niveau et le verdict de chaque cas : level-too-low avec les niveaux acceptés, no-proof, prouvé au niveau ; à classer lu comme basse ; une règle rejetée rendue sans écart", () => {
  const regles = new Map([
    [ID, { fichier: 'r.md', criticite: 'medium', close: false, cas: ['nominal', 'montant-nul', 'arrondi'], genres: ['nominal', 'refusal', 'invalid'] }],
    [VOISINE, { fichier: 'v.md', criticite: null, close: false, cas: ['refus'], genres: ['refusal'] }],
    ['RULE_ALL_FAC-5', { fichier: 'w.md', criticite: 'high', close: true, cas: ['nominal'], genres: ['nominal'] }],
  ]);
  const tests = [
    { chemin: 'src/a.spec.ts', texte: `it('[${ID}#nominal] émet', () => {});\nit('[${ID}#montant-nul] refuse', () => {});\nit('[${VOISINE}#refus] refuse', () => {});\n` },
    { chemin: 'apps/api/test/b.spec.ts', texte: `it('[${ID}#arrondi] arrondit', () => {});\n` },
  ];
  const r = compter({ regles, tests, grille: GRILLE });
  const [fac3, fac4, fac5] = r.regles;
  assert.deepEqual(fac3.cas, [
    { id: 'nominal', genre: 'nominal', niveaux: ['P0', 'P1', 'P2'], preuves: [{ chemin: 'src/a.spec.ts', titre: `[${ID}#nominal] émet`, niveau: 'P0' }], prouve: true },
    { id: 'montant-nul', genre: 'refusal', niveaux: ['P1', 'P2'], preuves: [{ chemin: 'src/a.spec.ts', titre: `[${ID}#montant-nul] refuse`, niveau: 'P0' }], prouve: false, manque: { raison: 'level-too-low', niveaux: ['P1', 'P2'] } },
    { id: 'arrondi', genre: 'invalid', niveaux: ['P1', 'P2'], preuves: [{ chemin: 'apps/api/test/b.spec.ts', titre: `[${ID}#arrondi] arrondit`, niveau: 'P1' }], prouve: true },
  ]);
  // À classer : comme basse, un refus en P0 suffit.
  assert.equal(fac4.cas[0].prouve, true);
  assert.equal(fac4.criticite, null);
  // Rejetée : rendue, hors vigueur ; son cas sans preuve reste rendu tel quel, sans en faire un écart.
  assert.equal(fac5.enVigueur, false);
  assert.deepEqual(fac5.cas[0].manque, { raison: 'no-proof', niveaux: ['P2'] });
});

test("l'étiquette et le test mort : au milieu du titre, sur un describe ; chaque modificateur, sur le test et sur un describe englobant, ne prouve rien ; un fichier de recette non plus", () => {
  const regles = new Map([[ID, { fichier: 'r.md', criticite: 'low', close: false, cas: ['nominal'], genres: ['nominal'] }]]);
  const prouvePar = (texte, chemin = 'src/a.spec.ts') => compter({ regles, tests: [{ chemin, texte }], grille: GRILLE }).regles[0].cas[0];
  assert.equal(prouvePar(`it('émet [${ID}#nominal] une facture', () => {});\n`).prouve, true, 'au milieu du titre');
  const parDescribe = prouvePar(`describe('[${ID}#nominal] émission', () => {\n  it('émet', () => {});\n});\n`);
  assert.equal(parDescribe.prouve, true, 'sur un describe');
  assert.equal(parDescribe.preuves[0].titre, `[${ID}#nominal] émission`);
  const morts = [
    `xit('[${ID}#nominal] t', () => {});`,
    `xtest('[${ID}#nominal] t', () => {});`,
    `xdescribe('[${ID}#nominal] t', () => {});`,
    ...['skip', 'todo', 'fixme', 'fail', 'fails'].map((m) => `it.${m}('[${ID}#nominal] t', () => {});`),
    `it.skipIf(process.env.CI)('[${ID}#nominal] t', () => {});`,
    `it.runIf(process.env.CI)('[${ID}#nominal] t', () => {});`,
    `test('[${ID}#nominal] t', { skip: true }, () => {});`,
    `test('[${ID}#nominal] t', { todo: 'plus tard' }, () => {});`,
  ];
  for (const l of morts) assert.equal(prouvePar(`${l}\n`).prouve, false, l);
  const blocs = ['xdescribe(', 'describe.skip(', 'describe.todo(', 'describe.fixme(', 'describe.fail(', 'describe.fails(', 'describe.skipIf(x)(', 'describe.runIf(x)('];
  for (const b of blocs) assert.equal(prouvePar(`${b}'bloc', () => {\n  it('[${ID}#nominal] t', () => {});\n});\n`).prouve, false, b);
  assert.equal(prouvePar(`describe('bloc', { skip: true }, () => {\n  it('[${ID}#nominal] t', () => {});\n});\n`).prouve, false, 'describe { skip }');
  assert.equal(prouvePar(`describe('bloc', { todo: true }, () => {\n  it('[${ID}#nominal] t', () => {});\n});\n`).prouve, false, 'describe { todo }');
  assert.equal(prouvePar(`it('[${ID}#nominal] t', () => {});\n`, 'src/recette.facture.spec.ts').prouve, false, 'fichier de recette');
  assert.equal(prouvePar(`it('[${ID}#nominal] t', () => {});\n`, 'src/facture.recette.spec.ts').prouve, false, 'fichier .recette.');
});

test('un test hors table : un src/a.spec.tsx étiqueté laisse le cas no-proof et paraît dans horsTable', () => {
  const regles = new Map([[ID, { fichier: 'r.md', criticite: 'low', close: false, cas: ['nominal'], genres: ['nominal'] }]]);
  const r = compter({ regles, tests: [{ chemin: 'src/a.spec.tsx', texte: `it('[${ID}#nominal] t', () => {});\n` }], grille: GRILLE });
  assert.equal(r.regles[0].cas[0].manque.raison, 'no-proof');
  assert.deepEqual(r.horsTable, [{ chemin: 'src/a.spec.tsx', titre: `[${ID}#nominal] t`, etiquettes: [`${ID}#nominal`] }]);
});

test('au pivot 3 par la clé du contrat, sans index : le compte en JSON, avec les étiquettes sans cas', () => {
  const racine = projet({ ...PROJET, ...AU_CONTRAT() });
  assert.equal(sourceDesCas(racine), 'en-têtes');
  const r = lancer(racine);
  assert.equal(r.status, 0, r.stderr);
  const sortie = JSON.parse(r.stdout);
  assert.equal(sortie.source, 'en-têtes');
  assert.deepEqual(sortie.regles.map((x) => [x.regle, x.fichier, x.criticite, x.enVigueur]), [[ID, FICHIER_REGLE, 'medium', true]]);
  assert.deepEqual(
    sortie.regles[0].cas.map((c) => [c.id, c.genre, c.prouve, c.preuves.map((p) => `${p.chemin} ${p.niveau}`)]),
    [
      ['nominal', 'nominal', true, ['apps/api/test/facture.spec.ts P1']],
      ['montant-nul', 'refusal', true, ['apps/api/test/facture.spec.ts P1']],
    ],
  );
  assert.deepEqual(sortie.etiquettesSansCas.map((e) => e.etiquette), ['RULE_ALL_FAC-9#x', `${ID}#inconnu`]);
  assert.deepEqual(sortie.horsTable, []);
  assert.equal(sortie.comparaison, undefined);
  const seule = JSON.parse(lancer(racine, ID).stdout);
  assert.deepEqual(seule.etiquettesSansCas.map((e) => e.etiquette), [`${ID}#inconnu`]);
});

test('le genre lu dans l\'en-tête : un cas sans kind ou d\'un genre inconnu refuse, sortie 2, règle, cas et valeur nommés', () => {
  for (const [genre, attendu] of [
    [null, /docs\/metier\/regles\/all\/RULE_ALL_FAC-3\.md : le cas montant-nul n'a pas de genre/],
    ['mauvais', /docs\/metier\/regles\/all\/RULE_ALL_FAC-3\.md : le cas montant-nul a un genre illisible \("mauvais"\)/],
  ]) {
    const racine = projet({ ...AU_CONTRAT(), [FICHIER_REGLE]: regle(ID, { cas: [['nominal', 'nominal'], ['montant-nul', genre]] }) });
    const r = lancer(racine);
    assert.equal(r.status, 2, String(genre));
    assert.match(r.stderr, attendu);
  }
});

test('avec un index au pivot 3, le compte se fait aussi : source index, cas comptés, comparaison ; hors du pivot 3, rien', () => {
  const index = { schema: '3', rules: [{ key: ID, criticality: niveauDIndex('medium'), cases: [{ id: 'nominal', proven: true, proofs: [{ file: 'apps/api/test/facture.spec.ts' }] }, { id: 'montant-nul', proven: true, proofs: [{ file: 'apps/api/test/facture.spec.ts' }] }] }] };
  const avec = JSON.parse(lancer(projet({ ...PROJET, ...AU_CONTRAT(), 'anchorpost/anchorpost.json': index })).stdout);
  assert.equal(avec.source, 'index');
  assert.deepEqual(avec.regles[0].cas.map((c) => [c.id, c.prouve]), [['nominal', true], ['montant-nul', true]]);
  assert.deepEqual(avec.comparaison, []);
  for (const [quoi, fichiers, source] of [
    ['index seul au pivot 3', { 'anchorpost/anchorpost.json': { schema: '3', rules: [] } }, 'index'],
    ['contrat au pivot 3, index au schéma 2', { ...AU_CONTRAT(), 'anchorpost/anchorpost.json': { schema: '2', rules: [] } }, 'en-têtes'],
    ['ni clé ni index', {}, 'hors-pivot'],
    ['contrat au pivot 2, index au pivot 3', { '.claude/chaine.json': { regles: { schema: 2 } }, 'anchorpost/anchorpost.json': { schema: '3', rules: [] } }, 'hors-pivot'],
  ]) {
    const r = lancer(projet({ ...PROJET, ...fichiers }));
    assert.equal(r.status, 0, `${quoi} : ${r.stderr}`);
    const sortie = JSON.parse(r.stdout);
    assert.equal(sortie.source, source, quoi);
    assert.equal(sortie.regles.length === 0, source === 'hors-pivot', quoi);
  }
});

test('refus, sortie 2 : usage, règle introuvable, contrat illisible, en-tête illisible', () => {
  const racine = projet({ ...PROJET, ...AU_CONTRAT() });
  for (const args of [['pas-une-regle'], [ID, ID], ['--exigences'], ['--controle', '--base'], ['--reposer-grille']]) {
    const r = lancer(racine, ...args);
    assert.equal(r.status, 2, JSON.stringify(args));
    assert.match(r.stderr, /usage/);
  }
  const absente = lancer(racine, 'RULE_ALL_FAC-99');
  assert.equal(absente.status, 2);
  assert.match(absente.stderr, /RULE_ALL_FAC-99 : règle introuvable/);
  const contrat = lancer(projet({ ...PROJET, '.claude/chaine.json': '{ cassé' }));
  assert.equal(contrat.status, 2);
  assert.match(contrat.stderr, /\.claude\/chaine\.json illisible/);
  const entete = lancer(projet({ ...AU_CONTRAT(), [FICHIER_REGLE]: '---\nid: x\n  mal: aligné\n---\n' }));
  assert.equal(entete.status, 2);
  assert.match(entete.stderr, /en-tête illisible/);
});

// ── La grille posée ───────────────────────────────────────────────────────────────────────────────────────────────
test("la grille lue à côté du script, jamais dans l'arbre lu", () => {
  const script = pose({ grille: grilleAvec((g) => (g.cheminsDuProjet = [{ motif: 'src/**', niveau: 'P2' }])) });
  const racine = projet({ ...AU_CONTRAT(), [FICHIER_REGLE]: REGLE, 'src/a.spec.ts': `it('[${ID}#nominal] t', () => {});\n`, 'scripts/verify/preuves-grille.json': grilleAvec((g) => (g.cheminsDuProjet = [{ motif: 'src/**', niveau: 'P0' }])) });
  const sortie = JSON.parse(lancerPose(script, racine).stdout);
  assert.equal(sortie.regles[0].cas[0].preuves[0].niveau, 'P2');
});

test('grille mal formée : chaque forme rend la sortie 2 dans le compte, --exigences et --controle, le fichier et la cause nommés', () => {
  const formes = [
    ['{ cassé', /preuves-grille\.json : JSON illisible/],
    [grilleAvec((g) => delete g.reference), /preuves-grille\.json : reference absent/],
    [grilleAvec((g) => delete g.grille.medium.refusal), /preuves-grille\.json : grille\.medium\.refusal absent/],
    [grilleAvec((g) => delete g.grille.aClasser), /preuves-grille\.json : grille\.aClasser absent/],
    [grilleAvec((g) => (g.grille.high.nominal = ['P3'])), /preuves-grille\.json : grille\.high\.nominal : niveau "P3" hors de P0, P1, P2/],
    [grilleAvec((g) => (g.chemins[0].motif = '')), /preuves-grille\.json : chemins\[0\] : motif vide/],
    [grilleAvec((g) => (g.cheminsDuProjet = {})), /preuves-grille\.json : cheminsDuProjet n'est pas une liste/],
  ];
  const racine = projetCommite({ ...PROJET, ...AU_CONTRAT(), 'docs/issues/x/issues/1-x.issue.md': `# x\n\nRègles: ${ID}\n` });
  for (const [grille, attendu] of formes) {
    const script = pose({ grille: typeof grille === 'string' ? grille : JSON.stringify(grille) });
    for (const args of [[], ['--exigences', 'docs/issues/x/issues/1-x.issue.md'], ['--controle']]) {
      const r = lancerPose(script, racine, ...args);
      assert.equal(r.status, 2, `${attendu} ${args}`);
      assert.match(r.stderr, attendu, `${args}`);
    }
  }
});

test('--reposer-grille : garde cheminsDuProjet, prend le reste du plugin ; sans copie, celle du plugin ; copie mal formée, refus et fichier inchangé ; un second passage ne change rien', () => {
  const ancienne = grilleAvec((g) => {
    g.cheminsDuProjet = [{ motif: 'specs/**', niveau: 'P1' }];
    g.grille.low.nominal = ['P2'];
  });
  const racine = projet({ 'scripts/verify/preuves-grille.json': ancienne });
  const cible = join(racine, 'scripts/verify/preuves-grille.json');
  const r = lancer(racine, '--reposer-grille', GRILLE_PLUGIN);
  assert.equal(r.status, 0, r.stderr);
  const reposee = JSON.parse(readFileSync(cible, 'utf8'));
  assert.deepEqual(reposee.cheminsDuProjet, [{ motif: 'specs/**', niveau: 'P1' }]);
  assert.deepEqual(reposee.grille, GRILLE.grille);
  const premier = readFileSync(cible, 'utf8');
  assert.equal(lancer(racine, '--reposer-grille', GRILLE_PLUGIN).status, 0);
  assert.equal(readFileSync(cible, 'utf8'), premier, 'second passage');
  const vide = projet({ 'a.txt': 'x' });
  assert.equal(lancer(vide, '--reposer-grille', GRILLE_PLUGIN).status, 0);
  assert.equal(readFileSync(join(vide, 'scripts/verify/preuves-grille.json'), 'utf8'), readFileSync(GRILLE_PLUGIN, 'utf8'));
  const cassee = projet({ 'scripts/verify/preuves-grille.json': grilleAvec((g) => delete g.grille.low) });
  const avant = readFileSync(join(cassee, 'scripts/verify/preuves-grille.json'), 'utf8');
  const refus = lancer(cassee, '--reposer-grille', GRILLE_PLUGIN);
  assert.equal(refus.status, 2);
  assert.match(refus.stderr, /scripts\/verify\/preuves-grille\.json : grille\.low absent/);
  assert.equal(readFileSync(join(cassee, 'scripts/verify/preuves-grille.json'), 'utf8'), avant);
});

// ── --exigences ───────────────────────────────────────────────────────────────────────────────────────────────────
const TICKET = 'docs/issues/x/issues/1-x.issue.md';
const ticket = (regles, prouve = null) => `# x\n\nStatus: ready-for-agent\nRègles: ${regles}\n${prouve ? `Prouve: ${prouve}\n` : ''}\n## Surfaces\n`;

test('--exigences : les lignes exactes pour une règle haute à quatre genres', () => {
  const haute = regle(ID, { criticite: 'high', cas: [['nominal', 'nominal'], ['au-bord', 'edge'], ['mal-forme', 'invalid'], ['lien-expire', 'refusal']] });
  const racine = projet({ ...AU_CONTRAT(), [FICHIER_REGLE]: haute, [TICKET]: ticket(ID) });
  const r = lancer(racine, '--exigences', TICKET);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(
    r.stdout,
    [
      `| ${ID}#nominal | \`{{fichier de test prévu}}\` « [${ID}#nominal] … » — nominal, niveau exigé : P2 |`,
      `| ${ID}#au-bord | \`{{fichier de test prévu}}\` « [${ID}#au-bord] … » — edge, niveau exigé : tout niveau |`,
      `| ${ID}#mal-forme | \`{{fichier de test prévu}}\` « [${ID}#mal-forme] … » — invalid, niveau exigé : P1 ou P2 |`,
      `| ${ID}#lien-expire | \`{{fichier de test prévu}}\` « [${ID}#lien-expire] … » — refusal, niveau exigé : P1 ou P2 |`,
      '',
    ].join('\n'),
  );
});

test('--exigences : une règle à classer rend ses lignes et sort en 1 ; une règle sans cas, aucune ligne et sortie 1 ; une règle rejetée, rien', () => {
  const racine = projet({
    ...AU_CONTRAT(),
    [FICHIER_REGLE]: regle(ID, { criticite: null }),
    [`docs/metier/regles/all/${VOISINE}.md`]: regle(VOISINE, { cas: [] }),
    'docs/metier/regles/all/RULE_ALL_FAC-5.md': regle('RULE_ALL_FAC-5', { statut: 'rejected' }),
    [TICKET]: ticket(`${ID}, RULE_ALL_FAC-5`, VOISINE),
  });
  const r = lancer(racine, '--exigences', TICKET);
  assert.equal(r.status, 1);
  assert.equal(r.stdout.trim().split('\n').length, 2);
  assert.match(r.stdout, /montant-nul .* refusal, niveau exigé : tout niveau/);
  assert.match(r.stderr, new RegExp(`${ID} est à classer .*/maj-skills:criticite`));
  assert.match(r.stderr, new RegExp(`${VOISINE} ne déclare aucun cas .*/maj-skills:criticite`));
  assert.doesNotMatch(r.stdout, /RULE_ALL_FAC-5/);
});

test('--exigences, sortie 2 : grille absente, ticket illisible, règle introuvable ; avec un index, la criticité lue dans l\'index', () => {
  const racine = projet({ ...AU_CONTRAT(), [FICHIER_REGLE]: REGLE, [TICKET]: ticket(ID), 'docs/issues/x/issues/2-y.issue.md': '# y\n\nStatus: ready-for-agent\n', 'docs/issues/x/issues/3-z.issue.md': ticket('RULE_ALL_FAC-99') });
  const sansGrille = lancerPose(pose({ grille: null }), racine, '--exigences', TICKET);
  assert.equal(sansGrille.status, 2);
  assert.match(sansGrille.stderr, /preuves-grille\.json absente.*\.claude\/rules\/tests\.md/);
  for (const [fichier, attendu] of [
    ['docs/issues/x/issues/9-absent.issue.md', /9-absent\.issue\.md : ticket illisible/],
    ['docs/issues/x/issues/2-y.issue.md', /2-y\.issue\.md : ticket illisible/],
    ['docs/issues/x/issues/3-z.issue.md', /RULE_ALL_FAC-99 : règle introuvable/],
  ]) {
    const r = lancer(racine, '--exigences', fichier);
    assert.equal(r.status, 2, fichier);
    assert.match(r.stderr, attendu);
  }
  const indexee = projet({ [FICHIER_REGLE]: regle(ID, { criticite: 'low' }), [TICKET]: ticket(ID), 'anchorpost/anchorpost.json': { schema: '3', rules: [{ key: ID, criticality: niveauDIndex('high'), cases: [] }] } });
  const r = lancer(indexee, '--exigences', TICKET);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /nominal, niveau exigé : P2/);
});

// ── --controle ────────────────────────────────────────────────────────────────────────────────────────────────────
const TROP_BAS = `it('[${ID}#nominal] émet', () => {});\nit('[${ID}#montant-nul] refuse', () => {});\n`;

test('--controle, observe et enforce : un cas level-too-low d\'une règle touchée avertit en observe, refuse en enforce ; une étiquette sans cas refuse en enforce', () => {
  for (const [mode, sortie] of [[undefined, 0], ['observe', 0], ['enforce', 1]]) {
    const racine = projetCommite({ ...AU_CONTRAT(mode), 'a.txt': 'x' });
    ecrire(racine, { [FICHIER_REGLE]: REGLE, 'apps/api/src/x.spec.ts': TROP_BAS });
    const r = lancer(racine, '--controle');
    assert.equal(r.status, sortie, `${mode} : ${r.stdout}${r.stderr}`);
    assert.match(r.stdout, new RegExp(`${ID}#montant-nul — refusal — exige P1 ou P2 — level-too-low : apps/api/src/x\\.spec\\.ts \\(P0\\)`));
  }
  const racine = projetCommite({ ...AU_CONTRAT('enforce'), [FICHIER_REGLE]: REGLE, 'apps/api/test/x.spec.ts': TROP_BAS });
  ecrire(racine, { 'apps/api/test/x.spec.ts': `${TROP_BAS}it('[${ID}#inconnu] x', () => {});\n` });
  const r = lancer(racine, '--controle');
  assert.equal(r.status, 1, r.stdout);
  assert.match(r.stdout, /l'étiquette \[RULE_ALL_FAC-3#inconnu\]/);
});

test('--controle : les trois portes d\'entrée, une règle voisine non touchée non jugée ; fichiers non suivis jugés, ignorés non', () => {
  const base = { ...AU_CONTRAT('enforce'), [FICHIER_REGLE]: REGLE, [`docs/metier/regles/all/${VOISINE}.md`]: regle(VOISINE), 'apps/api/src/x.spec.ts': TROP_BAS, 'docs/issues/x/issues/1-x.issue.md': '# x\n\nStatus: needs-triage\n', '.gitignore': 'ignores/\n' };
  const jugees = (r) => [...new Set([...r.stdout.matchAll(/(RULE_ALL_FAC-\d)#/g)].map((m) => m[1]))];
  const portes = [
    ['le fichier de la règle', { [FICHIER_REGLE]: `${REGLE}\nUne phrase de plus.\n` }],
    ['un fichier de test étiqueté', { 'apps/api/src/x.spec.ts': `${TROP_BAS}// changé\n` }],
    ['Règles: d\'un ticket', { 'docs/issues/x/issues/1-x.issue.md': `# x\n\nStatus: needs-triage\nRègles: ${ID}\n` }],
    ['Prouve: d\'un ticket', { 'docs/issues/x/issues/1-x.issue.md': `# x\n\nStatus: needs-triage\nProuve: ${ID}\n` }],
  ];
  for (const [porte, changement] of portes) {
    const racine = projetCommite(base);
    ecrire(racine, changement);
    const r = lancer(racine, '--controle');
    assert.deepEqual(jugees(r), [ID], porte);
    assert.equal(r.status, 1, porte);
  }
  // Rien de touché : rien de jugé.
  const calme = lancer(projetCommite(base), '--controle');
  assert.equal(calme.status, 0);
  assert.equal(calme.stdout, '');
  // Non suivis, non ignorés : jugés ; ignorés : non.
  const neuf = projetCommite({ ...AU_CONTRAT('enforce'), '.gitignore': 'ignores/\n' });
  ecrire(neuf, { [FICHIER_REGLE]: REGLE, 'apps/api/src/x.spec.ts': TROP_BAS });
  assert.equal(lancer(neuf, '--controle').status, 1);
  const ignore = projetCommite({ ...AU_CONTRAT('enforce'), '.gitignore': 'ignores/\n', [FICHIER_REGLE]: REGLE, 'apps/api/test/x.spec.ts': TROP_BAS });
  ecrire(ignore, { 'ignores/y.spec.ts': `it('[${ID}#inconnu] x', () => {});\n` });
  const r = lancer(ignore, '--controle');
  assert.equal(r.status, 0, r.stdout);
  assert.equal(r.stdout, '');
});

test('--controle : un test hors table qui étiquette une règle jugée avertit dans les deux modes ; celui d\'une règle non jugée n\'est pas rendu', () => {
  for (const mode of ['observe', 'enforce']) {
    const racine = projetCommite({ ...AU_CONTRAT(mode), [FICHIER_REGLE]: REGLE, [`docs/metier/regles/all/${VOISINE}.md`]: regle(VOISINE), 'apps/api/test/x.spec.ts': `it('[${ID}#nominal] a', () => {});\nit('[${ID}#montant-nul] b', () => {});\n`, 'src/v.spec.tsx': `it('[${VOISINE}#nominal] v', () => {});\n` });
    ecrire(racine, { 'src/a.spec.tsx': `it('[${ID}#nominal] t', () => {});\n` });
    const r = lancer(racine, '--controle');
    assert.equal(r.status, 0, `${mode} : ${r.stdout}`);
    assert.match(r.stdout, /src\/a\.spec\.tsx : aucun motif de la grille ne range ce fichier/);
    assert.doesNotMatch(r.stdout, /src\/v\.spec\.tsx/);
  }
});

test('--controle, sorties : regles.preuves illisible 2 ; --base illisible 2 ; base par défaut absente 0 ; hors du pivot 3 0 ; grille absente 0', () => {
  const illisible = lancer(projetCommite({ ...AU_CONTRAT('strict'), [FICHIER_REGLE]: REGLE }), '--controle');
  assert.equal(illisible.status, 2);
  assert.match(illisible.stderr, /\.claude\/chaine\.json : regles\.preuves illisible \("strict"\) : observe ou enforce/);
  const racine = projetCommite({ ...AU_CONTRAT(), [FICHIER_REGLE]: REGLE });
  const base = lancer(racine, '--controle', '--base', 'origin/nulle-part');
  assert.equal(base.status, 2);
  assert.match(base.stderr, /base origin\/nulle-part illisible/);
  git(racine, 'update-ref', '-d', 'refs/remotes/origin/develop');
  const defaut = lancer(racine, '--controle');
  assert.equal(defaut.status, 0);
  assert.match(defaut.stdout, /base origin\/develop illisible : contrôle sauté/);
  const hors = lancer(projetCommite({ [FICHIER_REGLE]: REGLE }), '--controle');
  assert.equal(hors.status, 0);
  assert.match(hors.stdout, /hors du pivot 3 : rien à contrôler/);
  const sansGrille = lancerPose(pose({ grille: null }), projetCommite({ ...AU_CONTRAT('enforce'), [FICHIER_REGLE]: REGLE }), '--controle');
  assert.equal(sansGrille.status, 0);
  assert.match(sansGrille.stdout, /preuves-grille\.json absente : contrôle des preuves sauté/);
});

// ── La comparaison avec un index ──────────────────────────────────────────────────────────────────────────────────
/**
 * Un projet au pivot 3 avec index, une règle basse à un cas `nominal`, les tests donnés, l'index qui rend `casIndex`
 * pour ce cas (`null` : absent). Rend la comparaison du compte, et la sortie de `--controle` sur la règle touchée.
 */
function comparaison({ tests, casIndex, manifeste = null, cheminsDuProjet = null }) {
  const fichiers = { ...AU_CONTRAT('enforce'), [FICHIER_REGLE]: regle(ID, { criticite: 'medium', cas: [['nominal', 'refusal']] }), ...tests, 'anchorpost/anchorpost.json': { schema: '3', rules: [{ key: ID, cases: casIndex === null ? [] : [{ id: 'nominal', ...casIndex }] }] } };
  if (manifeste) fichiers['anchorpost/manifest.json'] = { proofs: manifeste.map((pattern) => ({ pattern, level: 'P1' })) };
  const script = cheminsDuProjet ? pose({ grille: grilleAvec((g) => (g.cheminsDuProjet = cheminsDuProjet)) }) : SCRIPT;
  const racine = projetCommite(fichiers);
  ecrire(racine, { [FICHIER_REGLE]: `${fichiers[FICHIER_REGLE]}\nTouchée.\n` });
  const compte = JSON.parse(lancerPose(script, racine).stdout);
  const controle = lancerPose(script, racine, '--controle');
  assert.equal(controle.status, 0, `avec un index, --controle ne refuse jamais : ${controle.stdout}`);
  return { ecarts: compte.comparaison, controle: controle.stdout };
}
const P1 = (titre = 'refuse') => ({ 'apps/api/test/a.spec.ts': `it('[${ID}#nominal] ${titre}', () => {});\n` });
const P0 = (prefixe = 'it') => ({ 'src/a.spec.ts': `${prefixe}('[${ID}#nominal] refuse', () => {});\n` });

test('la comparaison : une cause par test, la première vraie de la liste ; aucun écart pour des fichiers différents au même verdict', () => {
  const cas = (r) => r.ecarts.map((e) => [e.cas, e.script, e.index, e.cause]);
  // Test à condition.
  assert.deepEqual(cas(comparaison({ tests: { 'apps/api/test/a.spec.ts': `it.skipIf(x)('[${ID}#nominal] refuse', () => {});\n` }, casIndex: { proven: true, proofs: [{ file: 'apps/api/test/a.spec.ts' }] } })), [[`${ID}#nominal`, 'no-proof', 'prouvé', 'test à condition (`skipIf` ou `runIf`) : la CLI le compte, ce script non']]);
  // Motif proofs[] du manifeste.
  assert.deepEqual(cas(comparaison({ tests: P0(), casIndex: { proven: true, proofs: [{ file: 'src/a.spec.ts' }] }, manifeste: ['src/**'] })), [[`${ID}#nominal`, 'level-too-low (P0)', 'prouvé', 'fichier rangé par un motif `proofs[]` du manifeste Anchorpost']]);
  // cheminsDuProjet qui range la preuve à un autre niveau que chemins.
  assert.deepEqual(cas(comparaison({ tests: P0(), casIndex: { proven: false, missing: { reason: 'level-too-low' }, proofs: [{ file: 'src/a.spec.ts' }] }, cheminsDuProjet: [{ motif: 'src/**', niveau: 'P2' }] })), [[`${ID}#nominal`, 'prouvé', 'level-too-low', 'table des chemins du projet (`cheminsDuProjet`) différente de la CLI']]);
  // Une preuve que l'index nomme et que le script n'a pas.
  assert.deepEqual(cas(comparaison({ tests: { 'apps/api/test/b.spec.ts': "it('sans étiquette', () => {});\n" }, casIndex: { proven: true, proofs: [{ file: 'apps/api/test/b.spec.ts' }] } })), [[`${ID}#nominal`, 'no-proof', 'prouvé', 'la CLI lit une forme que ce script ne lit pas (aide de test importée, titre calculé, ré-export)']]);
  // Une preuve que le script a et que l'index n'a pas.
  assert.deepEqual(cas(comparaison({ tests: P1(), casIndex: { proven: false, missing: { reason: 'no-proof' }, proofs: [] } })), [[`${ID}#nominal`, 'prouvé', 'no-proof', 'ce script compte un test que la CLI écarte (test sauté par une aide importée, CLI construite non lancée par un `.e2e-cli.spec.ts`)']]);
  // Un cas absent de l'index ; et absent alors que le script a une preuve : « index à régénérer » d'abord.
  assert.deepEqual(cas(comparaison({ tests: {}, casIndex: null })), [[`${ID}#nominal`, 'no-proof', 'absent', "cas ou règle absents de l'index : index à régénérer"]]);
  assert.deepEqual(cas(comparaison({ tests: P1(), casIndex: null })), [[`${ID}#nominal`, 'prouvé', 'absent', "cas ou règle absents de l'index : index à régénérer"]]);
  // Mêmes preuves, même niveau, verdicts différents.
  assert.deepEqual(cas(comparaison({ tests: P1(), casIndex: { proven: false, missing: { reason: 'level-too-low' }, proofs: [{ file: 'apps/api/test/a.spec.ts' }] } })), [[`${ID}#nominal`, 'prouvé', 'level-too-low', 'cause inconnue']]);
  // Ordre : skipIf et motif proofs[] vrais tous deux, la cause du skipIf.
  assert.equal(comparaison({ tests: { 'src/a.spec.ts': `it.skipIf(x)('[${ID}#nominal] refuse', () => {});\n` }, casIndex: { proven: true, proofs: [{ file: 'src/a.spec.ts' }] }, manifeste: ['src/**'] }).ecarts[0].cause, 'test à condition (`skipIf` ou `runIf`) : la CLI le compte, ce script non');
  // Fichiers différents, même verdict : aucun écart.
  assert.deepEqual(comparaison({ tests: P1(), casIndex: { proven: true, proofs: [{ file: 'apps/api/test/autre.spec.ts' }] } }).ecarts, []);
  // L'avertissement de --controle nomme le cas, les deux résultats et la cause.
  assert.match(comparaison({ tests: P0(), casIndex: { proven: true, proofs: [{ file: 'src/a.spec.ts' }] }, manifeste: ['src/**'] }).controle, /comparaison avec l'index \(avertissement\) : RULE_ALL_FAC-3#nominal — script : level-too-low \(P0\) ; index : prouvé — fichier rangé par un motif `proofs\[\]`/);
});

// ── La garde des lectures ─────────────────────────────────────────────────────────────────────────────────────────
test("cheminSur : un fichier ordinaire du projet se lit ; un lien symbolique, un dossier, un chemin hors du projet ne se lisent pas ; un test étiqueté derrière un lien symbolique ne compte pas", () => {
  const dehors = temporaire('dehors-');
  writeFileSync(join(dehors, 'secret.spec.ts'), `it('[${ID}#nominal] dehors', () => {});\n`);
  const racine = projet({ ...AU_CONTRAT(), [FICHIER_REGLE]: REGLE, 'apps/api/test/a.spec.ts': `it('[${ID}#montant-nul] dedans', () => {});\n` });
  symlinkSync(join(dehors, 'secret.spec.ts'), join(racine, 'apps/api/test/lien.spec.ts'));
  symlinkSync(dehors, join(racine, 'apps/api/test/dossier-lie'));
  git(racine, 'add', '-A');
  assert.ok(cheminSur(racine, 'apps/api/test/a.spec.ts').endsWith('a.spec.ts'));
  for (const chemin of ['apps/api/test/lien.spec.ts', 'apps/api/test/dossier-lie', '../' + dehors.split('/').pop() + '/secret.spec.ts', join(dehors, 'secret.spec.ts')])
    assert.throws(() => cheminSur(racine, chemin), Illisible, chemin);
  const sortie = JSON.parse(lancer(racine).stdout);
  assert.deepEqual(sortie.regles[0].cas.map((c) => [c.id, c.preuves.map((p) => p.chemin)]), [['nominal', []], ['montant-nul', ['apps/api/test/a.spec.ts']]]);
  // Un ticket hors du projet n'est pas lu par --exigences.
  writeFileSync(join(dehors, 't.issue.md'), `# t\n\nRègles: ${ID}\n`);
  const r = lancer(racine, '--exigences', join(dehors, 't.issue.md'));
  assert.equal(r.status, 2);
  assert.match(r.stderr, /ticket illisible/);
});

