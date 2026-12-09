// Banc de cas-criticite.mjs (décision de l'architecte du 2026-12-08, P-79) : chaque cas rendu par la dernière sortie du
// classeur de criticité est écrit dans la règle, ou écarté sous `extensions.casNonRetenus` avec sa raison.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { casRendus, dernieresSorties, ecarts, section } from './cas-criticite.mjs';

const ICI = dirname(fileURLToPath(import.meta.url));
const SCRIPT = join(ICI, 'cas-criticite.mjs');
// Le lecteur d'en-tête : posé dans un projet sous `scripts/chaine/`, à côté de `scripts/verify/` ; dans le plugin, chez `fusionner`.
const LECTEUR = [join(ICI, '../chaine/double-relecture.mjs'), join(ICI, '../../../../fusionner/scripts/double-relecture.mjs')].find(existsSync);
const { casDeRegle } = await import(pathToFileURL(LECTEUR).href);
const ID = 'RULE_ALL_FAC-16';
const sortie = (...ids) => ['```yaml', 'criticality:', '  level: high', '  by: agent', '  reason: "Une facture fausse."', 'cases:', ...ids.flatMap((i) => [`  - id: ${i}`, `    title: "Le cas ${i}"`, '    kind: edge', '    scope: business']), 'notApplicableFamilies: []', '```', '', 'Questions :', 'aucune'].join('\n');
const corps = (...sorties) => ['Le résumé.', '', '## Criticité', '', `\`node ~/.claude/plugins/marketplaces/maj/skills/chaine/criticite/scripts/contexte-regle.mjs ${ID} > /tmp/x.md\``, '', ...sorties.flatMap((s, i) => [i === 0 ? '`maj-skills:classeur-de-criticite` :' : 'agent générique (repli) :', '', s, '']), '## Tests', '', '- rien'].join('\n');
const regle = ({ cas = [], extensions = null }) =>
  ['---', `id: ${ID}`, 'title: Le total est la somme des lignes', 'criticality:', '  level: high', '  by: agent', '  reason: "Une facture fausse."', 'cases:', ...cas.flatMap((i) => [`  - id: ${i}`, `    title: Le cas ${i}`, '    kind: edge', '    scope: business']), ...(extensions === null ? [] : ['extensions:', '  casNonRetenus:', ...extensions.flatMap(([i, r]) => [`    - id: ${i}`, `      reason: "${r}"`])]), '---', '', 'Le total est la somme des lignes.', ''].join('\n');

function projet(contenu) {
  const racine = mkdtempSync(join(tmpdir(), 'cas-criticite-'));
  mkdirSync(join(racine, 'docs/metier/regles/all'), { recursive: true });
  if (contenu !== null) writeFileSync(join(racine, `docs/metier/regles/all/${ID}.md`), contenu);
  return racine;
}
const juger = (contenu, texte) => {
  const racine = projet(contenu);
  try {
    return ecarts({ corps: texte, racine, casDeRegle });
  } finally {
    rmSync(racine, { recursive: true, force: true });
  }
};

test('lecteurs : la section, la dernière sortie d’un sous-agent par règle, les cas rendus en bloc ou en ligne', () => {
  assert.equal(section('## Tests\n- rien\n'), null);
  const s = dernieresSorties(section(corps(sortie('a', 'b'), sortie('a'))));
  assert.deepEqual([...s.keys()], [ID]);
  assert.deepEqual(casRendus(s.get(ID)), ['a'], 'la dernière sortie compte, pas la première');
  // Un bloc YAML qu’aucune ligne d’agent ne précède (ce que la session écrit) ne compte pas.
  const session = corps(sortie('a')).replace('## Tests', `La session écrit :\n\n${sortie('a', 'b', 'c')}\n\n## Tests`);
  assert.deepEqual(casRendus(dernieresSorties(section(session)).get(ID)), ['a']);
  assert.deepEqual(casRendus('cases:\n  - { id: x, title: X, kind: edge, scope: business }\n  - id: "y"\nautre: 1\n  - id: z'), ['x', 'y']);
});

test('P5 : un cas rendu absent de la règle est refusé ; écrit dans `cases`, ou écarté sous `extensions.casNonRetenus` avec sa raison, il passe ; une raison vide, une règle introuvable ou illisible sont refusées ; sans section, rien', () => {
  const texte = corps(sortie('nominal', 'vide', 'arrondi'));
  assert.deepEqual(juger(regle({ cas: ['nominal', 'vide'] }), texte), [`docs/metier/regles/all/${ID}.md : cas rendu \`arrondi\` absent de \`cases\`, et pas écarté sous \`extensions.casNonRetenus\` avec sa raison`]);
  assert.deepEqual(juger(regle({ cas: ['nominal', 'vide', 'arrondi'] }), texte), []);
  assert.deepEqual(juger(regle({ cas: ['nominal', 'vide'], extensions: [['arrondi', "L'arrondi relève de la règle des taxes."]] }), texte), []);
  const vide = juger(regle({ cas: ['nominal', 'vide'], extensions: [['arrondi', '']] }), texte);
  assert.equal(vide.length, 2, vide.join('\n'));
  assert.match(vide[0], /une entrée de `extensions.casNonRetenus` sans `id` ou sans `reason` non vide/);
  assert.match(juger(null, texte)[0], /fichier de règle introuvable sous docs\/metier\/regles\//);
  assert.match(juger('pas d’en-tête\n', texte)[0], /en-tête illisible : ligne 1/);
  assert.deepEqual(juger(regle({ cas: [] }), 'Le résumé, sans section.'), []);
});

test('la commande : --corps et --perimetre (le champ `corps` que perimetre.mjs écrit), sortie 1 sur un cas manquant, 0 sinon, 2 sans entrée', () => {
  const racine = projet(regle({ cas: ['nominal'] }));
  try {
    const jouer = (...args) => spawnSync(process.execPath, [SCRIPT, ...args], { cwd: racine, encoding: 'utf8' });
    writeFileSync(join(racine, 'corps.md'), corps(sortie('nominal', 'vide')));
    const r = jouer('--corps', 'corps.md');
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stdout, /cas rendu `vide` absent de `cases`/);
    writeFileSync(join(racine, 'perimetre.json'), JSON.stringify({ evenement: 'pr', corps: corps(sortie('nominal')) }));
    const p = jouer('--perimetre', 'perimetre.json');
    assert.equal(p.status, 0, p.stdout + p.stderr);
    assert.equal(jouer().status, 2);
  } finally {
    rmSync(racine, { recursive: true, force: true });
  }
});

test('posé et joué : `tickets poser` le pose, les deux CI le jouent dans `qualite` sur une PR, documentation seule comprise ; le skill criticite et la fiche anchorpost renvoient à `extensions.casNonRetenus`', () => {
  const RACINE = join(ICI, '../../../../../..');
  const lire = (f) => readFileSync(join(RACINE, f), 'utf8');
  assert.ok(existsSync(SCRIPT));
  assert.match(lire('skills/chaine/tickets/SKILL.md'), /cas-criticite/);
  for (const ci of ['skills/chaine/socle-chaine-de-production/references/ci/ci.yml', 'skills/chaine/socle-chaine-de-production/references/circleci/config.yml']) {
    const t = lire(ci);
    assert.match(t, /name: Cas rendus par le classeur de criticité \(PR\)/, ci);
    assert.match(t, /node scripts\/verify\/cas-criticite\.mjs --perimetre \/tmp\/espace\/ci\/perimetre\.json/, ci);
  }
  for (const f of ['skills/chaine/criticite/SKILL.md', 'skills/chaine/anchorpost/references/rules/anchorpost.md']) assert.match(lire(f), /extensions\.casNonRetenus/, f);
});
