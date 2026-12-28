import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { ENV, depotJouet, script } from './depot-jouet.mjs';

const TABLE = '| Rôle | Ticket | Session | Modèle | Contexte max | Coût $ |\n| --- | --- | --- | --- | --- | --- |\n';
const carte = (sujet, phase, lignes, { suite = '', table = TABLE } = {}) =>
  `# X — Carte\n\nSujet: sujet/${sujet}\n\n## Fiche\n\nPhase: ${phase}\nConducteur: conducteur ${sujet} du 2026-11-29\n\n## Coût\n\n<!-- commentaire du gabarit -->\n\n${table}${lignes.map((l) => `| ${l.join(' | ')} |\n`).join('')}\n## Journal\n\n- fin\n${suite}`;
const LISTE = '{\n  "index": [\n    { "chemin": "docs/agents/couts.md", "commande": "node scripts/docs/couts.mjs" }\n  ]\n}\n';
const FINIE = 'docs/f/all/SPEC_ALL_SOC-1-a.map.md';
const EN_COURS = 'docs/f/all/SPEC_ALL_SOC-2-b.map.md';
const PROGRAMME = 'docs/programmes/a.programme.md';

function depot(fichiers) {
  const d = depotJouet({ fichiers: { 'scripts/docs/index-generes.json': LISTE, 'docs/agents/couts.md': 'ancien registre\n', ...fichiers } });
  const lancer = (nom, ...args) => spawnSync(process.execPath, [script(`docs/${nom}`), ...args], { cwd: d.travail, env: { ...ENV, PATH: d.bin }, encoding: 'utf8' });
  return { ...d, lire: (f) => readFileSync(join(d.travail, f), 'utf8'), existe: (f) => existsSync(join(d.travail, f)), ecrire: (f, t) => writeFileSync(join(d.travail, f), t), migrer: (...a) => lancer('migrer-couts.mjs', ...a), couts: (...a) => lancer('couts.mjs', ...a) };
}
const propre = (d) => d.git('status', '--porcelain') === '';

test("les cartes finies et les programmes passent dans docs/couts/, au même total ; à blanc, rien n'est écrit", () => {
  const d = depot({
    [FINIE]: carte('a', 'fini', [
      ['fille', 'SPEC_ALL_SOC-1.01', 'fille 1 du 2026-11-29', 'sonnet', '726 k (compactée)', '0,10'],
      ['fille', 'SPEC_ALL_SOC-1.02', 'fille 2 du 2026-11-29', 'sonnet', '—', 'à relever'],
      ['conducteur', '—', 'conducteur a du 2026-11-29', 'opus', '300 k', '10.205'],
      ['{{rôle}}', '', '', '', '', '{{coût}}'],
    ]),
    [PROGRAMME]: `# A — carte du programme\n\n## Fiche\n\nPhase: suivi\nArchitecte: architecte a du 2026-11-29\n\n## Coût\n\nRelevés du soir.\n\n${TABLE}| architecte | — | architecte a du 2026-11-29 | opus | 400 k | 0,20 |\n\n## Journal\n`,
  });
  const blanc = d.migrer();
  assert.equal(blanc.status, 0, blanc.stderr);
  assert.match(blanc.stdout, /total avant : 10,51 \$ sur 3 ligne\(s\) chiffrée\(s\) ; après : 10,51 \$ sur 3 ligne\(s\) chiffrée\(s\)/);
  assert.ok(propre(d), 'à blanc');

  const r = d.migrer('--appliquer');
  assert.equal(r.status, 0, r.stderr);
  const a = d.lire('docs/couts/a.md');
  assert.match(a, /^# Coûts : a\n\nSujet: sujet\/a\n\n\| Session /);
  assert.match(a, /\| fille 1 du 2026-11-29 +\| fille +\| SPEC_ALL_SOC-1\.01 +\| 726 k \(compactée\) +\| 0,10 +\|/);
  assert.match(a, /\| fille 2 du 2026-11-29 .*\| à relever +\|/);
  assert.match(a, /\| 10\.205 +\|/, 'le montant est recopié tel quel');
  assert.doesNotMatch(a, /\{\{|commentaire/);
  // Un programme qui porte le nom d'un sujet prend l'autre nom, et garde son texte libre.
  const p = d.lire('docs/couts/a-programme.md');
  assert.match(p, /\nProgramme: a\n/);
  assert.match(p, /\nRelevés du soir\.\n$/);
  const c = d.lire(FINIE);
  assert.doesNotMatch(c, /## Coût/);
  assert.match(c, /Conducteur: conducteur a du 2026-11-29\nCoûts: docs\/couts\/a\.md\n\n## Journal\n\n- fin\n$/);
  assert.match(d.lire(PROGRAMME), /Architecte: architecte a du 2026-11-29\nCoûts: docs\/couts\/a-programme\.md\n\n## Journal\n$/);
  assert.ok(!d.existe('docs/agents/couts.md'), "l'ancien registre est supprimé");
  assert.match(d.lire('scripts/docs/index-generes.json'), /\{ "chemin": "docs\/couts\/index\.md", "commande": "node scripts\/docs\/couts\.mjs" \}/);
  const v = d.couts('--verify');
  assert.equal(v.status, 0, v.stderr);
  // Un second passage n'a plus rien à déplacer et ne change rien.
  d.git('add', '-A');
  d.git('commit', '-q', '-m', 'reprise');
  const encore = d.migrer('--appliquer');
  assert.equal(encore.status, 0, encore.stderr);
  assert.match(encore.stdout, /total avant : 10,51 \$ .* après : 10,51 \$/);
  assert.ok(propre(d), 'second passage');
});

test('une carte en cours garde sa section : la clé de transition est exigée, puis retirable une fois tout déplacé', () => {
  const d = depot({
    [FINIE]: carte('a', '6-nettoyage', [['fille', 'SPEC_ALL_SOC-1.01', 'fille 1 du 2026-11-29', 'sonnet', '1 k', '1,00']]),
    [EN_COURS]: carte('b', '4-vague-2', [['fille', 'SPEC_ALL_SOC-2.01', 'fille 2 du 2026-11-29', 'sonnet', '1 k', '2,00']]),
    '.claude/chaine.json': '{}\n',
  });
  const sans = d.migrer('--appliquer');
  assert.equal(sans.status, 1);
  assert.match(sans.stderr, /1 carte\(s\) en cours gardent leurs coûts .*SPEC_ALL_SOC-2-b\.map\.md.*"couts": \{ "transition": true \}/);
  assert.ok(propre(d), "rien n'est écrit");
  d.ecrire('.claude/chaine.json', '{"couts":{"transition":true}}\n');
  const r = d.migrer('--appliquer');
  assert.equal(r.status, 0, r.stderr);
  assert.match(d.lire(EN_COURS), /## Coût/);
  assert.match(d.lire('docs/couts/index.md'), /\*\*Total : 3,00 \$\*\* sur 2 session\(s\)/, "l'index compte aussi la carte en cours");
  const tout = d.migrer('--en-cours', '--appliquer');
  assert.equal(tout.status, 0, tout.stderr);
  assert.match(tout.stdout, /retirer la clé `couts`/);
  d.ecrire('.claude/chaine.json', '{}\n');
  assert.equal(d.couts('--verify').status, 0);
  assert.match(d.lire('docs/couts/index.md'), /\*\*Total : 3,00 \$\*\* sur 2 session\(s\)/);
});

test('un coût ou un contexte illisible, un en-tête inattendu, un sujet mal formé : tout est nommé, rien n’est écrit', () => {
  const ligne = (contexte, cout) => [['fille', 't', 'fille 1 du 2026-11-29', 'sonnet', contexte, cout]];
  const d = depot({
    [FINIE]: carte('a', 'fini', ligne('1 k', '4,08 $')),
    'docs/f/all/C.map.md': carte('c', 'fini', ligne('beaucoup', '1,00')),
    'docs/f/all/D.map.md': carte('d', 'fini', [['s', 'fille', '3,00']], { table: '| Session | Rôle | Coût relevé |\n| --- | --- | --- |\n' }),
    'docs/f/all/E.map.md': carte('E e', 'fini', ligne('1 k', '1,00')),
    'docs/f/all/F.map.md': carte('f', 'fini', ligne('1 k', '1,00')).replace('gabarit -->', 'gabarit'),
  });
  const r = d.migrer('--appliquer');
  assert.equal(r.status, 1);
  assert.match(r.stderr, /SPEC_ALL_SOC-1-a\.map\.md : coût illisible « 4,08 \$ »/);
  assert.match(r.stderr, /C\.map\.md : « Contexte max » « beaucoup » illisible/);
  assert.match(r.stderr, /D\.map\.md : en-tête du tableau/);
  assert.match(r.stderr, /E\.map\.md : ligne `Sujet:` absente ou mal formée/);
  assert.match(r.stderr, /F\.map\.md : commentaire `<!--` jamais fermé/);
  assert.match(r.stderr, /5 point\(s\) à corriger ; rien n'est écrit/);
  assert.ok(propre(d));
});

test("deux cartes d'un même sujet partagent un fichier ; un libellé absent, en double ou qui porte un identifiant est remplacé, dans `## Dépassements` aussi", () => {
  const l = (session, cout) => ['fille', 'SPEC_ALL_SOC-1.01', session, 'sonnet', '1 k', cout];
  const d = depot({
    [FINIE]: carte('a', 'fini', [l('session_01abc', '1,00'), l('—', '2,00'), l('fille 1 du 2026-11-29', '3,00')], {
      suite: '\n## Dépassements\n\n| Session | Ticket |\n| --- | --- |\n| session_01abc | t |\n',
    }),
    [EN_COURS]: carte('a, sujet/b', 'fini', [l('fille 1 du 2026-11-29', '4,00')]),
  });
  const r = d.migrer('--appliquer');
  assert.equal(r.status, 0, r.stderr);
  const a = d.lire('docs/couts/a.md');
  assert.match(a, /\nSujet: sujet\/a, sujet\/b\n/);
  for (const libelle of ['fille SPEC_ALL_SOC-1.01 (reprise)', 'fille SPEC_ALL_SOC-1.01 (reprise) (2)', 'fille 1 du 2026-11-29', 'fille 1 du 2026-11-29 (2)'])
    assert.ok(a.includes(`| ${libelle} `), libelle);
  assert.equal(r.stdout.match(/^libellé remplacé — /gm).length, 3);
  assert.match(d.lire(FINIE), /\| fille SPEC_ALL_SOC-1\.01 \(reprise\) \| t \|/);
  assert.match(d.lire('docs/couts/index.md'), /\*\*Total : 10,00 \$\*\* sur 4 session\(s\) et 1 chantier/);
});

test('une option inconnue : sortie 2', () => {
  const r = depot({}).migrer('--force');
  assert.equal(r.status, 2);
  assert.match(r.stderr, /option inconnue « --force »/);
});
