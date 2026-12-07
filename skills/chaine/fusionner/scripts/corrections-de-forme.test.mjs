// Banc de `corrections-de-forme.mjs` (passe de forme, ticket 1) : un dépôt jouet, son origin nu et le faux `gh`.
// Posé dans un projet, il tourne dans `scripts/chaine/` (`scripts/poses.test.mjs`) : depot-jouet.mjs est alors à côté.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { PIED, ecrireSegment, ecrireVerdict } from './verdict.mjs';

const { depotJouet, dossierTemporaire } = await import(existsSync(new URL('./depot-jouet.mjs', import.meta.url)) ? './depot-jouet.mjs' : '../../sujet/scripts/depot-jouet.mjs');
const { appliquerA, retirerDe } = await import('./corrections-de-forme.mjs');
const SCRIPT = join(dirname(fileURLToPath(import.meta.url)), 'corrections-de-forme.mjs');

const DEPUIS = '2026-11-01T00:00:00Z';
const REGLE = 'docs/metier/regles/all/RULE_ALL_FAC-16.md';
const CONTRAT = { cheminsSensibles: ['docs/sensible/**'], relecture: { depuis: DEPUIS } };
const FICHIERS = {
  'docs/a.md': '# A\n\nles règle de la facture\n\n## Termes\n\nfin\n',
  'docs/b.md': 'deux fois\ndeux fois\n',
  'docs/crlf.md': 'titre\r\n## Termes\r\nfin\r\n',
  'scripts/outil.md': 'un outil\n',
  'docs/sensible/c.md': 'un secret\n',
  'docs/rep/x.md': 'x\n',
  // Une règle de criticité haute : son fichier seul exige deux verdicts (`double-relecture.mjs`).
  [REGLE]: `---\nid: RULE_ALL_FAC-16\ntitle: "Le total d'une facture est la somme de ses lignes"\nvalidation:\n  status: validated\n  date: 2026-11-16\ncriticality: high\nsources:\n  - { ref: "réunion du 2026-11-10, point 3", path: docs/metier/reunions/r.md }\n---\n\nLe total est la somme des ligne.\n`,
};
// Un verdict validé, tour 1, et sa rubrique « Pour la passe de forme ».
const verdict = (puces, n = puces.length) =>
  `${ecrireVerdict({ sommet: 'a'.repeat(40), tour: 1, verdict: 'validé', bloquants: 0, session: 'session_r1' })}\n\nPour la passe de forme : ${n}.\n${puces.join('\n')}`;
const remplacer = (fichier, ancien, nouveau) => `- \`${fichier}:1\` : \`D2\`, un défaut de forme — remplacer ${ecrireSegment(ancien)} par ${ecrireSegment(nouveau)}`;
const ajouter = (fichier, ancre, nouvelle) => `- \`${fichier}:1\` : \`D4\`, un terme manque — ajouter après ${ecrireSegment(ancre)} la ligne ${ecrireSegment(nouvelle)}`;
// Une correction distincte par PR : le texte neuf porte son rang.
const unique = (i) => remplacer('docs/a.md', 'les règle', `les règles ${i}`);
// Une PR fusionnée dans develop, ses commentaires (corps, ou objets du faux `gh`).
const fusionnee = (number, commentaires, plus = {}) => ({ number, title: `docs: ${number}`, base: 'develop', head: `docs/${number}`, state: 'closed', merged_at: '2026-11-18T00:00:00Z', commentaires, ...plus });
// L'id d'une correction : `<pr>-<id du commentaire>-<rang>` ; le faux `gh` donne au commentaire de rang r l'id pr × 1000 + r + 1.
const id = (pr, rang = 0, puce = 1) => `${pr}-${pr * 1000 + rang + 1}-${puce}`;

function jouet({ contrat = CONTRAT, fichiers = FICHIERS, pulls = [] } = {}) {
  const j = depotJouet();
  if (contrat !== null) j.ecrire('.claude/chaine.json', typeof contrat === 'string' ? contrat : JSON.stringify(contrat));
  for (const [chemin, contenu] of Object.entries(fichiers)) j.ecrire(chemin, contenu);
  j.commit('docs: jouet de la passe de forme');
  j.git('push', '-q', 'origin', 'HEAD:develop');
  j.git('fetch', '-q', 'origin');
  j.github({ pulls });
  j.jouer = (...args) => {
    const r = spawnSync(process.execPath, [SCRIPT, ...args], { cwd: j.travail, env: j.env, encoding: 'utf8', timeout: 120_000 });
    return { ...r, sortie: `${r.stdout}${r.stderr}` };
  };
  j.lister = (base = 'develop') => {
    const r = j.jouer('lister', base);
    assert.equal(r.status, 0, r.sortie);
    return r.stdout.split('\n').filter(Boolean).map((l) => JSON.parse(l));
  };
  j.contrat = (c) => {
    j.ecrire('.claude/chaine.json', typeof c === 'string' ? c : JSON.stringify(c));
    j.commit('chore: contrat');
    j.git('push', '-q', 'origin', 'HEAD:develop');
    j.git('fetch', '-q', 'origin');
  };
  return j;
}
const ligne = (n, k, s, due) => `corrections de forme en attente sur develop : ${n} (${k} PR), seuil ${s} : ${due ? 'passe due' : 'passe non due'}\n`;

test('compter : le seuil du contrat, `--seuil`, 10 par défaut ; une valeur illisible sort en 21 ; un contrat sans `relecture` dit 0', () => {
  const pulls = Array.from({ length: 4 }, (_, i) => fusionnee(i + 1, [verdict([unique(i), unique(i + 10)])]));
  const j = jouet({ pulls });
  assert.deepEqual([j.jouer('compter', 'develop').status, j.jouer('compter', 'develop').stdout], [0, ligne(8, 4, 10, false)], 'défaut 10');
  assert.equal(j.jouer('compter', 'develop', '--seuil', '8').stdout, ligne(8, 4, 8, true), '--seuil, atteint dès l\'égalité');
  assert.equal(j.jouer('compter', 'develop', '--seuil', '9').stdout, ligne(8, 4, 9, false));
  j.contrat({ ...CONTRAT, relecture: { ...CONTRAT.relecture, passeDeForme: 5 } });
  assert.equal(j.jouer('compter', 'develop').stdout, ligne(8, 4, 5, true), 'le seuil du contrat');
  assert.equal(j.jouer('compter', 'develop', '--seuil', '9').stdout, ligne(8, 4, 9, false), '--seuil remplace celui du contrat');
  for (const valeur of [0, '10', 2.5, null, -1]) {
    j.contrat({ ...CONTRAT, relecture: { ...CONTRAT.relecture, passeDeForme: valeur } });
    const r = j.jouer('compter', 'develop');
    assert.equal(r.status, 21, `${JSON.stringify(valeur)} : ${r.sortie}`);
    assert.match(r.stdout, /passeDeForme/);
    assert.doesNotMatch(r.stdout, /corrections de forme en attente/, 'jamais un compte');
  }
  j.contrat({ ...CONTRAT, relecture: { depuis: 'hier' } });
  assert.equal(j.jouer('compter', 'develop').status, 21, 'la clé relecture mal formée');
  j.contrat({ cheminsSensibles: [] });
  assert.deepEqual([j.jouer('compter', 'develop').status, j.jouer('compter', 'develop').stdout], [0, ligne(0, 0, 10, false)], 'sans clé relecture : 0');
  for (const usage of [[], ['compter'], ['compter', 'main'], ['compter', 'develop', '--seuil', '0'], ['compter', 'develop', '--seuil'], ['lister', 'develop', '--seuil', '2'], ['autre', 'develop']])
    assert.equal(j.jouer(...usage).status, 2, usage.join(' '));
});

test('contrat absent ou sans clé `relecture` : 0, sans aucune lecture de GitHub', () => {
  // Chaque route que le script lirait est en panne, assez de fois pour toutes ses lectures : une seule le ferait sortir en 5.
  const pannes = [{ route: '^pulls', fois: 100 }, { route: '^issues/\\d+/comments', fois: 100 }, { route: '.', fois: 100 }];
  const pulls = [fusionnee(1, [verdict([unique(1)])])];
  for (const contrat of [null, { cheminsSensibles: [] }]) {
    const j = jouet({ contrat, pulls });
    j.github({ pannes });
    const r = j.jouer('compter', 'develop');
    assert.deepEqual([r.status, r.stdout], [0, ligne(0, 0, 10, false)], `${JSON.stringify(contrat)} : ${r.sortie}`);
    assert.deepEqual(j.etat().pannes, pannes, 'aucune lecture : les pannes sont intactes');
    assert.deepEqual(j.lister(), [], 'lister : aucune ligne');
  }
});

test('une lecture GitHub en échec sort en 5, jamais « 0 correction »', () => {
  const j = jouet({ pulls: [fusionnee(1, [verdict([unique(1)])])] });
  for (const route of ['^pulls', '^issues/1/comments']) {
    j.github({ pannes: [{ route, fois: 100 }] });
    for (const commande of ['compter', 'lister']) {
      const r = j.jouer(commande, 'develop');
      assert.equal(r.status, 5, `${route}, ${commande} : ${r.sortie}`);
      assert.doesNotMatch(r.stdout, /en attente sur develop : 0|"id"/);
    }
  }
});

test('une PR traitée ne compte plus, une PR `forme/…` non plus ; deux verdicts qui portent la même correction n\'en font qu\'une ; la marque se lit selon sa grammaire', () => {
  const marque = (corps, plus = {}) => ({ body: corps, ...plus });
  const pulls = [
    fusionnee(1, [verdict([unique(1)]), marque('Forme — passe #20')]),
    fusionnee(2, [verdict([unique(2)]), marque('Forme — passe #22')]),
    fusionnee(3, [verdict([unique(3)]), marque('Forme — passe sans PR')]),
    fusionnee(4, [verdict([unique(4)]), marque('Forme — passe #21')]),
    fusionnee(5, [verdict([unique(5)]), marque('Forme — passe #20', { updated_at: '2026-11-19T00:00:00Z' })]),
    fusionnee(6, [verdict([unique(6)]), marque('Forme — passe #20', { association: 'NONE' })]),
    fusionnee(7, [verdict([unique(7)])], { head: 'forme/develop-20261118-120000' }),
    fusionnee(8, [verdict([unique(8), unique(9)]), verdict([unique(8)]), verdict([unique(9)])]),
    fusionnee(9, [verdict([unique(19)]), marque(`Forme — passe #20\n\n---\n${PIED}`)]),
    fusionnee(10, [verdict([unique(110)]), marque('Forme — passe #20\nPasse de forme : 1 appliquée.\nMerci.')]),
    fusionnee(12, [verdict([unique(12)]), marque('Forme — passe #020')]),
    fusionnee(13, [verdict([unique(13)]), marque('Forme — passe #20 bis')]),
    fusionnee(14, [verdict([unique(14)]), marque('Passe faite.\nForme — passe #20')]),
    fusionnee(15, [marque('Forme — passe #20'), verdict([unique(15)])]),
    fusionnee(16, [verdict([unique(16)])], { created_at: '2026-10-31T23:59:59Z' }),
    fusionnee(17, [verdict([unique(17)]), marque('  Forme — passe sans PR  \nsuite')]),
    // Les PR de passe : #20 ouverte, #21 fermée sans fusion, #22 fusionnée ; une PR fermée sans fusion ne compte pas.
    { number: 20, title: 'docs: passe de forme develop', base: 'develop', head: 'forme/develop-20261118-000000', state: 'open', commentaires: [] },
    { number: 21, title: 'docs: passe de forme develop', base: 'develop', head: 'forme/develop-20261117-000000', state: 'closed', merged_at: null, commentaires: [verdict([unique(21)])] },
    fusionnee(22, [], { head: 'forme/develop-20261116-000000' }),
  ];
  const j = jouet({ pulls });
  const lues = j.lister();
  assert.deepEqual([...new Set(lues.map((c) => c.sources[0].pr))], [4, 5, 6, 8, 12, 13, 14, 15], 'en attente : #21 fermée sans fusion, une marque modifiée, d\'un compte NONE, hors grammaire, ou avant le verdict');
  const de8 = lues.filter((c) => c.sources[0].pr === 8);
  assert.deepEqual(de8.map((c) => [c.id, c.sources.map((s) => s.verdict)]), [[id(8, 0, 1), [8001, 8002]], [id(8, 0, 2), [8001, 8003]]], 'dédoublonnées, le premier verdict source donne l\'id');
  assert.equal(j.jouer('compter', 'develop').stdout, ligne(9, 8, 10, false));
});

test('lister : chaque `etat`, une ligne JSON par correction, dans l\'ordre des PR puis des puces ; décision du 2026-12-07 : une règle haute seule est `relecture-lourde` au seul réglage `relecture.double` `criticite`', () => {
  const j = jouet({
    pulls: [
      fusionnee(3, [verdict([remplacer('docs/b.md', 'deux fois', 'une fois'), remplacer('docs/a.md', 'absent du fichier', 'y')])]),
      fusionnee(2, [
        verdict([
          remplacer('docs/a.md', 'les règle', 'les règles'),
          ajouter('docs/a.md', '## Termes', '- **Avoir** : une facture négative.'),
          remplacer('scripts/outil.md', 'outil', 'outils'),
          remplacer('docs/sensible/c.md', 'secret', 'secrets'),
          remplacer('docs/absent.md', 'a', 'b'),
          remplacer('docs/rep', 'a', 'b'),
          remplacer(REGLE, 'des ligne', 'des lignes'),
          remplacer('../hors.md', 'a', 'b'),
        ]),
      ]),
    ],
  });
  const lues = j.lister();
  assert.deepEqual(
    lues.map((c) => [c.id, c.fichier, c.etat]),
    [
      [id(2, 0, 1), 'docs/a.md', 'applicable'],
      [id(2, 0, 2), 'docs/a.md', 'applicable'],
      [id(2, 0, 3), 'scripts/outil.md', 'hors-documentation'],
      [id(2, 0, 4), 'docs/sensible/c.md', 'hors-documentation'],
      [id(2, 0, 5), 'docs/absent.md', 'fichier-absent'],
      [id(2, 0, 6), 'docs/rep', 'fichier-absent'],
      [id(2, 0, 7), REGLE, 'applicable'],
      [id(2, 0, 8), '../hors.md', 'hors-documentation'],
      [id(3, 0, 1), 'docs/b.md', 'texte-introuvable'],
      [id(3, 0, 2), 'docs/a.md', 'texte-introuvable'],
    ],
  );
  // Au réglage `criticite`, la règle haute seule exige deux verdicts : `relecture-lourde`.
  const CRITICITE = { ...CONTRAT, relecture: { ...CONTRAT.relecture, double: 'criticite' } };
  j.contrat(CRITICITE);
  assert.equal(j.lister().find((c) => c.fichier === REGLE).etat, 'relecture-lourde', 'criticite : la règle haute exige deux verdicts');
  // `relecture.documentationSimple` : `double-relecture.mjs` reçoit `--documentation-simple`, la règle haute n'exige plus deux verdicts.
  j.contrat({ ...CRITICITE, relecture: { ...CRITICITE.relecture, documentationSimple: true } });
  assert.equal(j.lister().find((c) => c.fichier === REGLE).etat, 'applicable', 'documentationSimple : la règle haute, seule, se relit au couple ordinaire');
  assert.deepEqual(lues[1], {
    id: id(2, 0, 2),
    sources: [{ pr: 2, verdict: 2001, lien: '#2, commentaire 2001' }],
    fichier: 'docs/a.md',
    ligne: 1,
    forme: 'ajouter',
    ancien: '## Termes',
    nouveau: '- **Avoir** : une facture négative.',
    etat: 'applicable',
  });
});

test('lister et appliquer : un contrat de la base illisible, ou `double-relecture.mjs` illisible, sortent en 21 sans aucune ligne ni `etat`', () => {
  const pulls = [fusionnee(2, [verdict([remplacer('docs/a.md', 'les règle', 'les règles')])])];
  const corps = join(dossierTemporaire('corps-'), 'corps.md');
  // `cheminsSensibles` hors de sa forme : `lireBase` rend `illisible`, la clé `relecture` se lit.
  const contrat = jouet({ contrat: { ...CONTRAT, cheminsSensibles: 'docs/' }, pulls });
  // Un index Anchorpost illisible sur la base : `double-relecture.mjs` sort en 21.
  const index = jouet({ fichiers: { ...FICHIERS, 'anchorpost/anchorpost.json': '{' }, pulls });
  for (const [nom, j] of [['contrat', contrat], ['double-relecture', index]]) {
    const l = j.jouer('lister', 'develop');
    assert.equal(l.status, 21, `${nom} : ${l.sortie}`);
    assert.doesNotMatch(l.stdout, /"etat"/, nom);
    const a = j.jouer('appliquer', 'develop', id(2), '--corps', corps);
    assert.equal(a.status, 21, `${nom} : ${a.sortie}`);
    assert.equal(j.git('status', '--porcelain'), '', `${nom} : rien d'écrit`);
    assert.ok(!existsSync(corps), `${nom} : aucun corps`);
  }
  assert.equal(contrat.jouer('compter', 'develop').status, 0, 'compter ne juge pas les fichiers : il compte');
});

test('appliquer : les seuls `id` nommés, dans l\'ordre de `lister` ; une correction que la précédente a effacée devient `texte-introuvable` ; le brouillon du corps, hors du dépôt', () => {
  const j = jouet({
    pulls: [
      fusionnee(2, [
        verdict([
          remplacer('docs/a.md', 'les règle', 'les règles'),
          remplacer('docs/a.md', 'règle de la', 'règle pour la'),
          ajouter('docs/a.md', '## Termes', '- **Avoir** : une facture `négative`.'),
          ajouter('docs/crlf.md', '## Termes', '- **Avoir**'),
          remplacer('docs/a.md', 'fin', 'la fin'),
          remplacer('docs/b.md', 'deux fois', 'une fois'),
          remplacer('scripts/outil.md', 'outil', 'outils'),
        ]),
      ]),
    ],
  });
  const corps = join(dossierTemporaire('corps-'), 'passe', 'corps.md');
  const r = j.jouer('appliquer', 'develop', id(2, 0, 3), id(2, 0, 1), id(2, 0, 2), id(2, 0, 4), '--corps', corps);
  assert.equal(r.status, 0, r.sortie);
  assert.equal(j.lire('docs/a.md'), '# A\n\nles règles de la facture\n\n## Termes\n- **Avoir** : une facture `négative`.\n\nfin\n', 'nommées seules : « fin » n\'est pas remplacé');
  assert.equal(j.lire('docs/crlf.md'), 'titre\r\n## Termes\r\n- **Avoir**\r\nfin\r\n', 'un ajout garde les fins de ligne du fichier');
  assert.deepEqual([j.git('diff', '--name-only').split('\n'), j.git('ls-files', '--others', '--exclude-standard')], [['docs/a.md', 'docs/crlf.md'], ''], 'l\'arbre ne porte que les corrections nommées, et pas le corps');
  assert.equal(
    readFileSync(corps, 'utf8'),
    [
      'Passe de forme sur develop : 3 appliquées, 3 non appliquées.',
      '',
      '## Appliquées',
      '',
      `- \`${id(2, 0, 1)}\` \`docs/a.md:1\` remplacer \`les règle\` par \`les règles\``,
      `- \`${id(2, 0, 3)}\` \`docs/a.md:1\` ajouter après \`## Termes\` la ligne \`\`- **Avoir** : une facture \`négative\`.\`\``,
      `- \`${id(2, 0, 4)}\` \`docs/crlf.md:1\` ajouter après \`## Termes\` la ligne \`- **Avoir**\``,
      '',
      '## Non appliquées',
      '',
      `- \`${id(2, 0, 2)}\` \`docs/a.md:1\` remplacer \`règle de la\` par \`règle pour la\` — texte-introuvable`,
      `- \`${id(2, 0, 6)}\` \`docs/b.md:1\` remplacer \`deux fois\` par \`une fois\` — texte-introuvable`,
      `- \`${id(2, 0, 7)}\` \`scripts/outil.md:1\` remplacer \`outil\` par \`outils\` — hors-documentation`,
      '',
      '## Verdicts sources',
      '',
      '- #2 : #2, commentaire 2001',
      '',
    ].join('\n'),
    'chaque puce : l\'id, le lieu, la forme et les deux textes ; `— <etat>` sous « Non appliquées » ; l\'applicable non nommée n\'y est pas',
  );
});

test('appliquer refuse sans rien écrire : un `id` non `applicable` ou inconnu, un `--corps` dans le dépôt, un arbre pas propre, HEAD hors de origin/<base>', () => {
  const j = jouet({ pulls: [fusionnee(2, [verdict([remplacer('docs/a.md', 'les règle', 'les règles'), remplacer('docs/b.md', 'deux fois', 'une fois')])])] });
  const corps = join(dossierTemporaire('corps-'), 'corps.md');
  const refus = (nom, ...args) => {
    const r = j.jouer('appliquer', 'develop', ...args);
    assert.equal(r.status, 4, `${nom} : ${r.sortie}`);
    assert.equal(j.lire('docs/a.md'), FICHIERS['docs/a.md'], `${nom} : rien d'écrit`);
    assert.ok(!existsSync(corps), `${nom} : aucun corps`);
    return r;
  };
  assert.match(refus('non applicable', id(2, 0, 1), id(2, 0, 2), '--corps', corps).stdout, /texte-introuvable, pas applicable/);
  assert.match(refus('inconnu', id(2, 0, 1), id(9), '--corps', corps).stdout, /aucune correction en attente/);
  assert.match(refus('corps dans le dépôt', id(2, 0, 1), '--corps', join(j.travail, 'corps.md')).stdout, /dans le dépôt/);
  assert.match(refus('corps dans le dépôt, relatif', id(2, 0, 1), '--corps', 'docs/corps.md').stdout, /dans le dépôt/);
  assert.ok(!existsSync(join(j.travail, 'corps.md')) && !existsSync(join(j.travail, 'docs/corps.md')));
  assert.match(refus('corps, un dossier', id(2, 0, 1), '--corps', dirname(corps)).stdout, /est un dossier/);
  j.ecrire('docs/brouillon.md', 'x\n');
  assert.match(refus('arbre pas propre', id(2, 0, 1), '--corps', corps).stdout, /pas propre/);
  j.git('clean', '-fdq');
  j.git('switch', '-q', '-c', 'autre');
  j.ecrire('docs/z.md', 'z\n');
  j.commit('docs: z');
  assert.match(refus('HEAD autre', id(2, 0, 1), '--corps', corps).stdout, /HEAD n'est pas origin\/develop/);
});

test('retirer : remet le texte d\'avant (remplacement et ajout) ; refuse un `id` hors de la marque de <p> et un texte neuf introuvable ; un compte ultérieur ne compte plus la correction retirée', () => {
  const corrections = [remplacer('docs/a.md', 'les règle', 'les règles'), ajouter('docs/a.md', '## Termes', '- **Avoir**'), remplacer('docs/a.md', 'fin', 'la fin')];
  const outil = remplacer('scripts/outil.md', 'un outil', 'un outils');
  const pulls = [fusionnee(2, [verdict(corrections)]), fusionnee(3, [verdict([remplacer('docs/b.md', 'deux fois', 'trois fois')])]), fusionnee(4, [verdict([outil])])];
  const j = jouet({ pulls });
  // La passe : les deux premières appliquées et commitées sur sa branche, la PR #30 ouverte, la marque posée sur #2.
  const corps = join(dossierTemporaire('corps-'), 'corps.md');
  j.git('switch', '-q', '-c', 'forme/develop-20261120-000000');
  assert.equal(j.jouer('appliquer', 'develop', id(2, 0, 1), id(2, 0, 2), '--corps', corps).status, 0);
  j.commit('docs: passe de forme develop');
  const applique = j.lire('docs/a.md');
  j.github({
    pulls: [
      fusionnee(2, [verdict(corrections), 'Forme — passe #30']),
      pulls[1],
      fusionnee(4, [verdict([outil]), 'Forme — passe #30']),
      { number: 30, title: 'docs: passe de forme develop', base: 'develop', head: 'forme/develop-20261120-000000', state: 'open', commentaires: [] },
    ],
  });
  const refus = (nom, ...args) => {
    const r = j.jouer('retirer', ...args);
    assert.equal(r.status, 4, `${nom} : ${r.sortie}`);
    assert.equal(j.lire('docs/a.md'), applique, `${nom} : rien d'écrit`);
    assert.equal(j.git('status', '--porcelain'), '', `${nom} : l'arbre reste propre`);
    return r;
  };
  assert.match(refus('id d\'une PR sans la marque', id(2, 0, 1), id(3), '--pr', '30').stdout, /#3 ne porte pas la marque « Forme — passe #30 »/);
  assert.match(refus('marque d\'une autre passe', id(2, 0, 1), '--pr', '31').stdout, /ne porte pas la marque « Forme — passe #31 »/);
  assert.match(refus('rang absent', id(2, 0, 9), '--pr', '30').stdout, /aucune correction de ce rang/);
  assert.match(refus('texte neuf absent', id(2, 0, 1), id(2, 0, 3), '--pr', '30').stdout, /texte neuf est introuvable/);
  j.ecrire('docs/a.md', `${applique}les règles\n`);
  j.commit('docs: un doublon du texte neuf');
  const doublon = j.jouer('retirer', id(2, 0, 1), '--pr', '30');
  assert.equal(doublon.status, 4, doublon.sortie);
  assert.match(doublon.stdout, /présent plus d'une fois/);
  j.git('reset', '-q', '--hard', 'HEAD~1');
  // Un fichier qui exige la revue n'est jamais réécrit, même marqué, même son texte neuf présent une fois.
  j.ecrire('scripts/outil.md', 'un outils\n');
  j.commit('chore: outil');
  const horsDoc = j.jouer('retirer', id(4), '--pr', '30');
  assert.deepEqual([horsDoc.status, j.lire('scripts/outil.md')], [4, 'un outils\n'], horsDoc.sortie);
  assert.match(horsDoc.stdout, /exige la revue/);
  j.git('reset', '-q', '--hard', 'HEAD~1');
  j.ecrire('docs/brouillon.md', 'x\n');
  const sale = j.jouer('retirer', id(2, 0, 1), '--pr', '30');
  assert.deepEqual([sale.status, j.lire('docs/a.md')], [4, applique], `arbre pas propre : ${sale.sortie}`);
  j.git('clean', '-fdq');
  // Le retrait : les deux formes, le texte d'avant remis.
  const r = j.jouer('retirer', id(2, 0, 1), id(2, 0, 2), '--pr', '30');
  assert.equal(r.status, 0, r.sortie);
  assert.match(r.stdout, /fichiers modifiés : docs\/a\.md ;/, 'la sortie nomme chaque fichier modifié');
  assert.equal(j.lire('docs/a.md'), FICHIERS['docs/a.md'], 'le remplacement et l\'ajout défaits');
  j.commit('docs: corrections retirées');
  // La marque de #2 la ferme : seule la correction de #3 (dont le texte est introuvable) reste en attente.
  assert.equal(j.jouer('compter', 'develop').stdout, ligne(1, 1, 10, false));
  assert.deepEqual(j.lister().map((c) => c.id), [id(3)]);
});

test('appliquerA et retirerDe sur les entrées piégées : CRLF, dernière ligne sans fin de ligne, la variante la plus proche', () => {
  const ajout = { forme: 'ajouter', ancien: '## Termes', nouveau: '- **Avoir**' };
  const remplacement = { forme: 'remplacer', ancien: 'les règle', nouveau: 'les règles' };
  const A = '- **Avoir**';
  const table = [
    ['titre\r\n## Termes\r\nfin\r\n', ajout, 'titre\r\n## Termes\r\n' + A + '\r\nfin\r\n'],
    ['titre\r\n## Termes\r\nfin\r\n', remplacement, null],
    ['titre\n## Termes', ajout, 'titre\n## Termes\n' + A],
    ['titre\n## Termes', remplacement, null],
    ['titre\r\n## Termes', ajout, 'titre\r\n## Termes\n' + A],
    ['titre\r\n## Termes', remplacement, null],
    ['les règle\r\n', ajout, null],
    ['les règle\r\n', remplacement, 'les règles\r\n'],
    ['les règle', ajout, null],
    ['les règle', remplacement, 'les règles'],
  ];
  for (const [texte, c, attendu] of table) {
    if (attendu === null) {
      assert.equal(appliquerA(texte, c), null, `${JSON.stringify(texte)}, ${c.forme} : ancre absente`);
    } else {
      assert.equal(appliquerA(texte, c), attendu, `${JSON.stringify(texte)}, ${c.forme} : appliqué`);
      assert.equal(retirerDe(attendu, c), texte, `${JSON.stringify(texte)}, ${c.forme} : l'aller et le retour rendent le texte d'avant`);
    }
  }
  assert.equal(appliquerA('titre\r\n## Termes\r\nfin\r\n', ajout), 'titre\r\n## Termes\r\n- **Avoir**\r\nfin\r\n', 'CRLF gardé');
  assert.equal(appliquerA('titre\n## Termes', ajout), 'titre\n## Termes\n- **Avoir**', 'dernière ligne sans fin de ligne');
  // La variante la plus proche : la ligne qui suit l'ancre diffère d'une espace, ou n'existe pas ; un texte neuf deux fois.
  assert.equal(retirerDe('titre\n## Termes\n- **Avoir** \nfin\n', ajout), null);
  assert.equal(retirerDe('titre\r\n## Termes\r\n- **Avoir** \r\n', ajout), null);
  assert.equal(retirerDe('titre\n## Termes', ajout), null);
  assert.equal(retirerDe('les règles, les règles\n', remplacement), null);
  assert.equal(appliquerA('les règle, les règle\n', remplacement), null);
});
