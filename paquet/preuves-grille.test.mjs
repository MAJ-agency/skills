// Banc de preuves-grille.json, la grille commune du paquet, repris de celui du plugin : la grille reprend la CLI Anchorpost à l'identique.
// Référence : @maj-agency/anchorpost 2.0.4, commit 2a43e9031121fe23524562978bf52ebb34a3d21b du dépôt MAJ-agency/anchorpost.
// Cas copiés de apps/cli/src/build/cases.spec.ts : « une règle basse : chaque cas est prouvé par une preuve de tout
// niveau », « une règle à classer se lit comme une règle basse », « une règle moyenne : un refus prouvé en P0 seulement
// manque d'un niveau P1 ou P2 », « une règle haute : le cas normal n'est prouvé qu'en P2 », « une règle haute exige aussi
// P1 ou P2 pour un cas invalide », « un cas qu'aucune preuve ne nomme manque d'une preuve, de tout niveau pour une règle
// basse », « should accept any level for an edge case, whatever the criticality ».
// Cas copiés de apps/cli/src/proofs/categories.spec.ts : « should give %s the category %s at level %s » (les douze
// lignes), « un fichier .e2e-cli.spec.ts est une preuve de bout en bout, P2 », « [RULE_ALL_ANC-9] un fichier sans nom de
// test n'est pas une preuve, même sous un dossier P1 ou P2 », « un .e2e-spec.ts hors d'apps/api est une preuve P0 »,
// « should give a .e2e-spec under an end-to-end folder the level of its folder », « un motif proofs du manifeste décide
// seul du niveau », « should ignore a file no pattern recognises or with another extension », et les cas de matchesGlob.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { compter, correspond, lireGrille, lireGrilleCommune, niveauDuChemin } from './preuves.mjs';

// Un dossier sans fichier de projet : la grille lue est la grille commune, sans aucun chemin de projet.
const VIDE = mkdtempSync(join(tmpdir(), 'sans-grille-'));
after(() => rmSync(VIDE, { recursive: true, force: true }));
const GRILLE = lireGrille(VIDE);

/** `casesOf` de la CLI, rejoué par le compte du script : `cas` `[id, genre]`, preuves `[niveau, cas]`. */
function casDe(cas, preuves, criticite) {
  const regles = new Map([['RULE_ALL_ANC-28', { fichier: 'r.md', criticite, close: false, cas: cas.map(([id]) => id), genres: cas.map(([, g]) => g) }]]);
  const chemins = { P0: 'src/a.spec.ts', P1: 'apps/api/test/a.spec.ts', P2: 'e2e/a.spec.ts' };
  const tests = preuves.map(([niveau, c], i) => ({ chemin: chemins[niveau].replace('a.', `a${i}.`), texte: `it('[RULE_ALL_ANC-28#${c}] ${c} en ${niveau}', () => {});\n` }));
  return compter({ regles, tests, grille: GRILLE }).regles[0].cas;
}
const prouves = (cas) => Object.fromEntries(cas.map((c) => [c.id, c.prouve]));
const NOMINAL = ['nominal', 'nominal'];
const EDGE = ['au-bord', 'edge'];
const INVALID = ['mal-forme', 'invalid'];
const REFUSAL = ['refuse', 'refusal'];

test('la grille reprend requiredLevels de la CLI', () => {
  // Règle basse : tout niveau.
  assert.deepEqual(prouves(casDe([NOMINAL, EDGE, INVALID, REFUSAL], [['P0', 'nominal'], ['P0', 'au-bord'], ['P0', 'mal-forme'], ['P0', 'refuse']], 'low')), { nominal: true, 'au-bord': true, 'mal-forme': true, refuse: true });
  // À classer, lue comme basse.
  assert.deepEqual(prouves(casDe([REFUSAL], [['P0', 'refuse']], null)), { refuse: true });
  // Moyenne : un refus en P0 seul manque de P1 ou P2.
  const moyenne = casDe([NOMINAL, EDGE, INVALID, REFUSAL], [['P0', 'nominal'], ['P0', 'au-bord'], ['P1', 'mal-forme'], ['P0', 'refuse']], 'medium');
  assert.deepEqual(prouves(moyenne), { nominal: true, 'au-bord': true, 'mal-forme': true, refuse: false });
  assert.deepEqual(moyenne.find((c) => c.id === 'refuse').manque, { raison: 'level-too-low', niveaux: ['P1', 'P2'] });
  // Haute : le cas normal n'est prouvé qu'en P2.
  const dessous = casDe([NOMINAL, EDGE], [['P1', 'nominal'], ['P0', 'au-bord']], 'high');
  assert.deepEqual(prouves(dessous), { nominal: false, 'au-bord': true });
  assert.deepEqual(dessous[0].manque, { raison: 'level-too-low', niveaux: ['P2'] });
  const atteint = casDe([NOMINAL], [['P0', 'nominal'], ['P2', 'nominal']], 'high');
  assert.deepEqual(prouves(atteint), { nominal: true });
  assert.equal(atteint[0].manque, undefined);
  // Haute : un cas invalide en P0 n'est pas prouvé.
  assert.deepEqual(prouves(casDe([INVALID], [['P0', 'mal-forme']], 'high')), { 'mal-forme': false });
  // `edge` : tout niveau, quelle que soit la criticité.
  assert.deepEqual(GRILLE.grille.high.edge, ['P0', 'P1', 'P2']);
  // Aucune preuve : no-proof, de tout niveau pour une règle basse.
  assert.deepEqual(casDe([NOMINAL], [], 'low')[0].manque, { raison: 'no-proof', niveaux: ['P0', 'P1', 'P2'] });
  // La grille entière, telle que requiredLevels la calcule.
  const requiredLevels = (genre, c) => ((c === 'medium' || c === 'high') && (genre === 'invalid' || genre === 'refusal') ? ['P1', 'P2'] : genre === 'nominal' && c === 'high' ? ['P2'] : ['P0', 'P1', 'P2']);
  for (const c of ['low', 'medium', 'high', 'aClasser']) for (const g of ['nominal', 'edge', 'invalid', 'refusal']) assert.deepEqual(GRILLE.grille[c][g], requiredLevels(g, c), `${c}.${g}`);
});

test('la table des chemins reprend DEFAULT_CATEGORY_PATTERNS', () => {
  const lignes = [
    ['apps/mobile/e2e/login.spec.ts', 'P2'],
    ['src/login.e2e.mobile.ts', 'P2'],
    ['e2e/parcours.spec.ts', 'P2'],
    ['apps/web/e2e/parcours.spec.ts', 'P2'],
    ['tests/parcours.spec.ts', 'P2'],
    ['apps/api/test/a.spec.ts', 'P1'],
    ['apps/api/src/a.e2e-spec.ts', 'P1'],
    ['src/a.property.spec.ts', 'P0'],
    ['src/a.db.spec.ts', 'P0'],
    ['src/a.spec.ts', 'P0'],
    ['src/a.test.ts', 'P0'],
    ['scripts/a.test.mjs', 'P0'],
  ];
  for (const [chemin, niveau] of lignes) assert.equal(niveauDuChemin(chemin, GRILLE), niveau, chemin);
  // Les cinq .e2e-cli.spec.ts en P2, sur le seul nom ; un autre suffixe reste sans niveau.
  for (const c of ['apps/cli/test/e2e/index.e2e-cli.spec.ts', 'src/x.e2e-cli.spec.ts', 'tests/x.e2e-cli.spec.ts', 'e2e/x.e2e-cli.spec.ts', 'apps/api/test/x.e2e-cli.spec.ts']) assert.equal(niveauDuChemin(c, GRILLE), 'P2', c);
  assert.equal(niveauDuChemin('src/x.e2e-cli.ts', GRILLE), null);
  // Les aides sans nom de test : sans niveau, même sous un dossier P1 ou P2.
  for (const c of ['tests/helpers.ts', 'e2e/aide.ts', 'apps/api/test/fabrique.ts', 'apps/mobile/e2e/aide.ts']) assert.equal(niveauDuChemin(c, GRILLE), null, c);
  // Un .e2e-spec hors d'apps/api : P0 ; sous un dossier de bout en bout, le niveau du dossier.
  for (const [c, n] of [['apps/web/src/refus.e2e-spec.ts', 'P0'], ['packages/x/a.e2e-spec.ts', 'P0'], ['apps/web/src/a.e2e-spec.mjs', 'P0'], ['apps/api/test/a.e2e-spec.ts', 'P1'], ['apps/api/src/a.e2e-spec.ts', 'P1'], ['e2e/a.e2e-spec.ts', 'P2'], ['tests/a.e2e-spec.mjs', 'P2'], ['apps/web/e2e/a.e2e-spec.tsx', 'P2']]) assert.equal(niveauDuChemin(c, GRILLE), n, c);
  // Rien ne range un autre fichier.
  assert.equal(niveauDuChemin('src/a.ts', GRILLE), null);
  assert.equal(niveauDuChemin('src/a.spec.md', GRILLE), null);
  // Un motif de cheminsDuProjet décide seul, sans nom de test.
  const projet = { ...GRILLE, cheminsDuProjet: [{ motif: 'tests/**', niveau: 'P2' }] };
  assert.equal(niveauDuChemin('tests/helpers.ts', projet), 'P2');
  // matchesGlob.
  for (const [c, m, attendu] of [
    ['e2e/a.spec.ts', 'e2e/**', true],
    ['e2e/x/y/a.spec.ts', 'e2e/**', true],
    ['a.spec.ts', '**/*.spec.ts', true],
    ['a/b/c.spec.ts', '**/*.spec.ts', true],
    ['xe2e/a.ts', 'e2e/**', false],
    ['a.e2e.mobile.ts', '**/*.e2e.mobile.*', true],
    ['x/y.db.spec.ts', 'x/*.db.spec.ts', true],
    ['x/z/y.db.spec.ts', 'x/*.db.spec.ts', false],
    ['aXspec.ts', 'a.spec.ts', false],
  ])
    assert.equal(correspond(c, m), attendu, `${c} ~ ${m}`);
});

test('reference du fichier de grille : la version 2.0.4 et le commit relevé', () => {
  assert.equal(GRILLE.reference.paquet, '@maj-agency/anchorpost');
  assert.equal(GRILLE.reference.version, '2.0.4');
  assert.equal(GRILLE.reference.commit, '2a43e9031121fe23524562978bf52ebb34a3d21b');
  assert.deepEqual(GRILLE.reference.fichiers, ['apps/cli/src/build/cases.ts', 'apps/cli/src/proofs/categories.ts']);
  assert.deepEqual(GRILLE.extensions, ['.ts', '.tsx', '.mts', '.js', '.mjs', '.cjs']);
  // La grille commune ne range aucun chemin de projet ; sans fichier du projet, `lireGrille` en rend une liste vide.
  assert.equal(Object.hasOwn(lireGrilleCommune(), 'cheminsDuProjet'), false);
  assert.deepEqual(GRILLE.cheminsDuProjet, []);
});
