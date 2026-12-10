// Banc de preuves-cas.mjs : sans l'outil Anchorpost, au pivot 3 par la clé du contrat, les cas déclarés dans l'en-tête
// des règles et les tests étiquetés `[RULE_…#cas]` se comptent ici ; avec un index au pivot 3, l'index fait foi.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { compter, sourceDesCas, titresEtiquetes } from './preuves-cas.mjs';

const SCRIPT = fileURLToPath(new URL('./preuves-cas.mjs', import.meta.url));
const DOSSIERS = [];
after(() => {
  for (const d of DOSSIERS) rmSync(d, { recursive: true, force: true });
});
// Sans les GIT_* hérités : sous un hook git, ils viseraient le vrai dépôt.
const ENV = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('GIT_')));
const git = (racine, ...args) => execFileSync('git', args, { cwd: racine, env: { ...ENV, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' }, encoding: 'utf8' });
/** Un projet jouet suivi par git : chaque fichier, chemin depuis la racine ; un objet s'écrit en JSON. */
function projet(fichiers) {
  const racine = mkdtempSync(join(tmpdir(), 'preuves-cas-'));
  DOSSIERS.push(racine);
  git(racine, 'init', '-q');
  for (const [chemin, contenu] of Object.entries(fichiers)) {
    mkdirSync(dirname(join(racine, chemin)), { recursive: true });
    writeFileSync(join(racine, chemin), typeof contenu === 'string' ? contenu : JSON.stringify(contenu));
  }
  git(racine, 'add', '-A');
  return racine;
}
const lancer = (racine, ...args) => spawnSync(process.execPath, [SCRIPT, ...args], { cwd: racine, env: ENV, encoding: 'utf8' });

const ID = 'RULE_ALL_FAC-3';
const REGLE = [
  '---',
  `id: ${ID}`,
  'title: Une facture à montant nul est refusée',
  'criticality:',
  '  level: high',
  '  by: agent',
  '  reason: "Une facture fausse part chez le client."',
  'cases:',
  '  - id: nominal',
  '    title: Une facture au montant positif est émise',
  '    kind: nominal',
  '    scope: business',
  '  - { id: montant-nul, title: Un montant nul est refusé, kind: refusal, scope: business }',
  '---',
  '',
  'Une facture à montant nul est refusée.',
  '',
].join('\n');
const TESTS = [
  "describe('facturation', () => {",
  `  it('[${ID}#nominal] émet une facture au montant positif', () => {});`,
  `  test.skip("[${ID}#montant-nul][RULE_ALL_FAC-9#x] refuse un montant nul", () => {});`,
  `  it(\`[${ID}#inconnu] un cas que la règle ne déclare pas\`, () => {});`,
  `  it('un titre qui cite [${ID}#nominal] ailleurs qu\\'en tête', () => {});`,
  `  it('[${ID}] prouve la règle sans cas', () => {});`,
  '});',
  '',
].join('\n');
const PROJET = {
  [`docs/metier/regles/all/${ID}.md`]: REGLE,
  'apps/api/src/facture.spec.ts': TESTS,
  // Une spec markdown n'est pas un fichier de test.
  'docs/features/x/all/SPEC_ALL_FAC-1-x.spec.md': `# x\n\nit('[${ID}#nominal] pas un test')\n`,
};
const AU_CONTRAT = { '.claude/chaine.json': { fillesParVague: 6, regles: { schema: 3 } } };

test('titresEtiquetes : les étiquettes en tête du titre, juxtaposées, sous it, test.skip, describe et chaîne à accents graves ; ailleurs, rien', () => {
  const lus = titresEtiquetes(TESTS);
  assert.deepEqual(
    lus.map((l) => l.etiquettes.map((e) => `${e.regle}#${e.cas}`)),
    [[`${ID}#nominal`], [`${ID}#montant-nul`, 'RULE_ALL_FAC-9#x'], [`${ID}#inconnu`], [`${ID}#null`]],
  );
  assert.equal(lus[0].titre, `[${ID}#nominal] émet une facture au montant positif`);
  assert.deepEqual(titresEtiquetes("describe('[RULE_NORD_LIC-12#lien-expire] invitations', () => {})")[0].etiquettes, [{ regle: 'RULE_NORD_LIC-12', cas: 'lien-expire' }]);
  assert.deepEqual(titresEtiquetes("it('[pas une règle] x')"), []);
});

test('compter : un cas prouvé, un cas sans preuve, une étiquette vers un cas inexistant ou une règle absente', () => {
  const regles = new Map([[ID, { fichier: 'r.md', criticite: 'high', close: false, cas: ['nominal', 'montant-nul', 'arrondi'] }]]);
  const r = compter({ regles, tests: [{ chemin: 'a.test.ts', texte: TESTS }] });
  assert.deepEqual(r.regles[0].cas, [
    { id: 'nominal', preuves: [{ chemin: 'a.test.ts', titre: `[${ID}#nominal] émet une facture au montant positif` }] },
    { id: 'montant-nul', preuves: [{ chemin: 'a.test.ts', titre: `[${ID}#montant-nul][RULE_ALL_FAC-9#x] refuse un montant nul` }] },
    { id: 'arrondi', preuves: [] },
  ]);
  assert.deepEqual(
    r.etiquettesSansCas.map((e) => [e.etiquette, e.raison]),
    [
      ['RULE_ALL_FAC-9#x', 'règle absente du registre'],
      [`${ID}#inconnu`, "cas que l'en-tête de la règle ne déclare pas"],
    ],
  );
});

test('au pivot 3 par la clé du contrat, sans index : le compte lit les en-têtes et les tests suivis, en JSON', () => {
  const racine = projet({ ...PROJET, ...AU_CONTRAT });
  assert.equal(sourceDesCas(racine), 'en-têtes');
  const r = lancer(racine);
  assert.equal(r.status, 0, r.stderr);
  const sortie = JSON.parse(r.stdout);
  assert.equal(sortie.source, 'en-têtes');
  assert.deepEqual(sortie.regles.map((x) => [x.regle, x.fichier, x.criticite, x.enVigueur]), [[ID, `docs/metier/regles/all/${ID}.md`, 'high', true]]);
  assert.deepEqual(
    sortie.regles[0].cas.map((c) => [c.id, c.preuves.map((p) => p.chemin)]),
    [
      ['nominal', ['apps/api/src/facture.spec.ts']],
      ['montant-nul', ['apps/api/src/facture.spec.ts']],
    ],
  );
  assert.deepEqual(sortie.etiquettesSansCas.map((e) => e.etiquette), ['RULE_ALL_FAC-9#x', `${ID}#inconnu`]);
  // La règle nommée seule : ses cas, et les seules étiquettes qui la visent.
  const seule = JSON.parse(lancer(racine, ID).stdout);
  assert.deepEqual(seule.etiquettesSansCas.map((e) => e.etiquette), [`${ID}#inconnu`]);
});

test('un cas sans preuve est rendu avec une liste vide', () => {
  const racine = projet({ ...AU_CONTRAT, [`docs/metier/regles/all/${ID}.md`]: REGLE, 'a.test.mjs': `it('[${ID}#nominal] émet', () => {});\n` });
  const sortie = JSON.parse(lancer(racine).stdout);
  assert.deepEqual(sortie.regles[0].cas, [
    { id: 'nominal', preuves: [{ chemin: 'a.test.mjs', titre: `[${ID}#nominal] émet` }] },
    { id: 'montant-nul', preuves: [] },
  ]);
  assert.deepEqual(sortie.etiquettesSansCas, []);
});

test("avec un index au pivot 3, l'index fait foi : rien n'est compté ici ; hors du pivot 3, rien non plus", () => {
  for (const [quoi, fichiers, source] of [
    ['index seul au pivot 3', { 'anchorpost/anchorpost.json': { schema: '3', rules: [] } }, 'index'],
    ['contrat au pivot 3 et index au pivot 3', { ...AU_CONTRAT, 'anchorpost/anchorpost.json': { schema: '3', rules: [] } }, 'index'],
    ['contrat au pivot 3, index au schéma 2', { ...AU_CONTRAT, 'anchorpost/anchorpost.json': { schema: '2', rules: [] } }, 'en-têtes'],
    ['ni clé ni index', {}, 'hors-pivot'],
    ['index au schéma 2 seul', { 'anchorpost/anchorpost.json': { schema: '2', rules: [] } }, 'hors-pivot'],
    ['contrat au pivot 2, index au pivot 3', { '.claude/chaine.json': { regles: { schema: 2 } }, 'anchorpost/anchorpost.json': { schema: '3', rules: [] } }, 'hors-pivot'],
  ]) {
    const racine = projet({ ...PROJET, ...fichiers });
    const r = lancer(racine);
    assert.equal(r.status, 0, `${quoi} : ${r.stderr}`);
    const sortie = JSON.parse(r.stdout);
    assert.equal(sortie.source, source, quoi);
    if (source !== 'en-têtes') assert.deepEqual([sortie.regles, sortie.etiquettesSansCas], [[], []], quoi);
  }
});

test('refus, sortie 2 : usage, règle introuvable, contrat illisible, en-tête illisible', () => {
  const racine = projet({ ...PROJET, ...AU_CONTRAT });
  for (const args of [['pas-une-regle'], [ID, ID]]) {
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
  const entete = lancer(projet({ ...AU_CONTRAT, [`docs/metier/regles/all/${ID}.md`]: '---\nid: x\n  mal: aligné\n---\n' }));
  assert.equal(entete.status, 2);
  assert.match(entete.stderr, /en-tête illisible/);
});
