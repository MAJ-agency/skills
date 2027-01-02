// Le contrôle `documentation` : le glossaire (mots interdits lus dans la fiche, renvois, dette reprise du gate
// `glossaire`) et les redites d'un énoncé de règle. Règles pures, puis le contrôle lancé sur un dépôt jouet. Banc
// autonome : posé dans un projet sous `scripts/verify/`, il n'a besoin de rien d'autre ; dans le plugin, il lit aussi
// le gabarit de fiche du skill `documenter` et le gabarit de glossaire de `socle-monorepo`.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, test } from 'node:test';
import {
  ecartsDuGlossaire,
  entreesTouchees,
  fichiersGlossaire,
  regleRetiree,
  indexRegles,
  lireSousRacine,
  lignesJugees,
  lignesTouchees,
  marqueurs,
  message,
  mots,
  documentsHorsFiche,
  endroitDe,
  endroitsDisparus,
  destination,
  endroitsNommes,
  motifsHorsFiche,
  motifsHorsRedites,
  motifsRegles,
  motsInterdits,
  decompte,
  ecartsDeRedites,
  redites,
  reditesRefusees,
  renvois,
  SEUIL,
  statutRegle,
} from './documentation-regles.mjs';

// La liste fermée du gate `glossaire` qu'il remplace : elle passe dans la fiche, ligne « Interdit dans une entrée ».
const ANCIENS = [
  'doit', 'doivent', 'devra', 'devront', 'obligatoire', 'obligatoires', 'obligatoirement',
  'interdit', 'interdite', 'interdits', 'interdites', 'interdiction', 'autorisé', 'autorisée', 'autorisés', 'autorisées',
  'est permis', 'est permise', 'sont permis', 'sont permises', 'ne peut', 'ne peuvent', 'jamais', 'toujours',
  'bloque', 'bloquent', 'bloquant', 'bloquante', 'bloquants', 'bloquantes',
  'refus', 'refuse', 'refusent', 'refusé', 'refusée', 'refusés', 'refusées',
  'seulement si', 'uniquement si', 'sauf si', 'à condition que', 'à condition de', 'au moins', 'au plus', 'au minimum', 'au maximum',
  'par défaut',
];

/** Une fiche de même forme que celle qu'un dépôt tire du gabarit. */
const fiche = ({ interdits = ANCIENS, regles = 'docs/metier/regles/**/RULE_*.md', glossaire = true, nomme = null } = {}) => `---
paths:
  - "docs/**"
  - "GLOSSARY.md"
  - "CONTEXT.md"
  - "**/README.md"
---

# Documenter : une information, un seul endroit

## Quelle information va où

Fichiers de règle : \`${regles}\`.

Hors du contrôle des redites : \`docs/sources/**\`.

Hors de la fiche : \`apps/**/notes.md\`, \`.claude/rules/**\`.
${glossaire ? `\n## Le glossaire\n\n${nomme === null ? '' : `Glossaire : ${nomme}\n\n`}Interdit dans une entrée : ${interdits.map((m) => `« ${m} »`).join(', ')}.\n\nNi un renvoi : un identifiant \`RULE_\`, une décision \`A-n\`.\n` : ''}
## Ce qu'on ne fait jamais

- Recopier un énoncé.
`;
const ICI = dirname(new URL(import.meta.url).pathname);

// ── La fiche ──

test('fiche : les mots interdits se lisent entre « » sur la ligne « Interdit dans une entrée » ; ligne ou section absente : null', () => {
  assert.deepEqual(motsInterdits(fiche()), ANCIENS);
  assert.deepEqual(motsInterdits(fiche({ interdits: ['doit', 'sauf si'] })), ['doit', 'sauf si']);
  assert.equal(motsInterdits(fiche({ glossaire: false })), null);
  assert.equal(motsInterdits('## Le glossaire\n\nUne entrée définit un mot.\n'), null);
  assert.equal(motsInterdits('## Autre\n\nInterdit dans une entrée : « doit ».\n'), null, 'hors de la section « Le glossaire »');
  assert.equal(new Set(ANCIENS).size, ANCIENS.length, 'aucun mot en double');
});

test('fiche : le motif des fichiers de règle et ce qui sort du contrôle des redites', () => {
  assert.deepEqual(motifsRegles(fiche()), ['docs/metier/regles/**/RULE_*.md']);
  assert.equal(motifsRegles('# Fiche\n'), null);
  assert.deepEqual(motifsHorsRedites(fiche()), ['docs/sources/**']);
  assert.deepEqual(motifsHorsRedites('# Fiche\n'), []);
});

// Que le gabarit de fiche du skill porte cette liste, sans un mot de plus ni de moins : `scripts/documenter.test.mjs`
// du plugin (le gabarit n'est pas posé dans un projet).

test('lecture : un chemin qui sort de la racine (`../x`, absolu) ou un lien symbolique n’est jamais lu', () => {
  const d = mkdtempSync(join(tmpdir(), 'documentation-lire-'));
  DOSSIERS.push(d);
  mkdirSync(join(d, 'depot/docs'), { recursive: true });
  writeFileSync(join(d, 'depot/docs/a.md'), 'dedans');
  writeFileSync(join(d, 'dehors.md'), 'dehors');
  symlinkSync(join(d, 'dehors.md'), join(d, 'depot/docs/lien.md'));
  const racine = join(d, 'depot');
  assert.equal(lireSousRacine(racine, 'docs/a.md'), 'dedans');
  assert.equal(lireSousRacine(racine, '../dehors.md'), null);
  assert.equal(lireSousRacine(racine, join(d, 'dehors.md')), null);
  assert.equal(lireSousRacine(racine, 'docs/lien.md'), null);
  assert.equal(lireSousRacine(racine, 'docs/absent.md'), null);
});

// ── Le glossaire (chaque cas de l'ancien glossaire.test.mjs) ──

const GLOSSAIRE = `# Contexte

Ce que le contexte est. Le préambule n'est jamais jugé : RULE_ALL_LIC-2, A-3.

## Règles de tenue

- Une entrée ne porte jamais un énoncé de règle, ni un renvoi (\`ADR_ALL_ARC-4\`, P-9) : la tenue n'est pas jugée.

### Sous-titre de la tenue

- Toujours en ligne.

## Langage

<!-- Format :
**code_name** — terme : doit être tranchant, RULE_ALL_X-1.
-->

**licence** — licence :
Le titre annuel délivré à une personne.
_Éviter_ : carte, permis

**holder** — titulaire :
La personne qui doit être majeure (RULE_ALL_LIC-2).

**season** — saison :
Une période d'activité, d'un an au plus, voir A-12.

| Terme | Nom en code |
| ----- | ----------- |
| **club** | Structure qui refuse un dossier incomplet |
`;

test('glossaire : le préambule, la section « Règles de tenue » (sous-titres compris) et les commentaires HTML ne sont pas jugés', () => {
  const jugees = lignesJugees(GLOSSAIRE);
  assert.ok(jugees.every((l) => l.ligne >= 13), 'rien avant « ## Langage »');
  assert.ok(!jugees.some((l) => /code_name/.test(l.texte)), 'le commentaire HTML est retiré');
  assert.deepEqual(jugees[0], { ligne: 13, texte: '## Langage', entree: '§ Langage' });
});

test('glossaire : entrée avec identifiant, avec décision, avec mot interdit, par entrée et avec leur ligne ; une définition seule passe', () => {
  const e = ecartsDuGlossaire(GLOSSAIRE, ANCIENS);
  assert.deepEqual(
    e.map(({ ligne, entree, nature, trouves }) => [ligne, entree, nature, trouves.join(',')]),
    [
      [24, 'holder', 'renvoi', 'RULE_ALL_LIC-2'],
      [24, 'holder', 'règle', 'doit'],
      [27, 'season', 'renvoi', 'A-12'],
      [27, 'season', 'règle', 'au plus'],
      [31, 'club', 'règle', 'refuse'],
    ],
  );
  assert.ok(!e.some((x) => x.entree === 'licence'), 'une définition, « Éviter » compris (« permis » est un nom), passe');
  assert.deepEqual(ecartsDuGlossaire('# G\n\n## Langage\n\n**licence** — licence :\nLe titre annuel.\n', ANCIENS), [], 'un glossaire propre passe');
});

test('glossaire : les mots interdits sont ceux de la fiche, rien d’autre', () => {
  const e = ecartsDuGlossaire(GLOSSAIRE, ['majeure']);
  assert.deepEqual(e.filter((x) => x.nature === 'règle').map((x) => [x.entree, x.trouves.join(',')]), [['holder', 'majeure']]);
});

test('renvois : les types de la nomenclature, A-<n> et P-<n> ; pas un trigramme ni un mot composé', () => {
  assert.deepEqual(renvois('voir SPEC_ALL_SOC-1, ADR_NORD_ARC-3, SCR_ALL_LIC-3, DOC_ALL_X-2, P-79 et A-1.'), ['SPEC_ALL_SOC-1', 'ADR_NORD_ARC-3', 'SCR_ALL_LIC-3', 'DOC_ALL_X-2', 'P-79', 'A-1']);
  assert.deepEqual(renvois('ARC-4, LIC-05, SPA-3, Wi-Fi, type-A-1, AP-2, A-b'), []);
});

test('marqueurs : comparés entiers, sans casse, accents et apostrophe typographique compris', () => {
  assert.deepEqual(marqueurs('Il DOIT être fourni, sauf  si absent ; Par défaut vide.', ANCIENS), ['doit', 'sauf si', 'par défaut']);
  assert.deepEqual(marqueurs('Une demande refusée ; un dossier bloquant ; à condition qu’il paie.', ANCIENS), ['bloquant', 'refusée']);
  assert.deepEqual(marqueurs('Le doigté, les refusniks, toujoursx, déjà, interdits', ANCIENS), ['interdits']);
  assert.deepEqual(marqueurs('Un permis, une adhésion, la date de début.', ANCIENS), []);
});

test('glossaire : fin de ligne CRLF, même lecture ; la dernière ligne sans fin de ligne est jugée', () => {
  const crlf = '# T\r\n\r\n## Langage\r\n\r\n**a** — a :\r\nCe qui doit être.';
  assert.deepEqual(ecartsDuGlossaire(crlf, ANCIENS).map((e) => [e.ligne, e.entree, e.nature]), [[6, 'a', 'règle']]);
});

test('message : la ligne, l’entrée, ce qui est trouvé et la correction, en français', () => {
  const [renvoi, regle] = ecartsDuGlossaire(GLOSSAIRE, ANCIENS);
  assert.equal(message('GLOSSARY.md', regle), "GLOSSARY.md:24 — entrée « holder » : énoncé de règle (« doit »). Déplacer l'énoncé dans le fichier de la règle, le glossaire ne garde que la définition.");
  assert.match(message('GLOSSARY.md', renvoi), /renvoi « RULE_ALL_LIC-2 »\. Retirer le renvoi : le glossaire ne cite ni décision, ni règle, ni ADR, ni spec/);
});

test('lignes touchées par un diff, et les entrées qu’elles touchent', () => {
  const diff = ['diff --git a/GLOSSARY.md b/GLOSSARY.md', '--- a/GLOSSARY.md', '+++ b/GLOSSARY.md', '@@ -23,0 +24,1 @@', '+La personne', '@@ -40 +41,0 @@', '-x'].join('\n');
  const t = lignesTouchees(diff);
  assert.deepEqual([...t.get('GLOSSARY.md')], [24]);
  assert.deepEqual([...entreesTouchees(GLOSSAIRE, t.get('GLOSSARY.md'))], ['holder']);
});

// ── Les redites ──

const REGLE = `---
id: RULE_NORD_LIC-4
title: Licence expirée
---

Une licence dont la date de fin est passée ne permet plus de s'inscrire à une compétition de la saison en cours.
Le libellé affiché est « Votre licence a expiré, renouvelez-la avant de vous inscrire à une compétition ».
<!-- Une note de rédaction qui ne fait pas partie de l'énoncé et que personne ne cite ailleurs dans le dépôt. -->
`;
const INDEX = indexRegles([{ chemin: 'docs/metier/regles/nord/RULE_NORD_LIC-4.md', texte: REGLE }]);
const ENONCE = "Une licence dont la date de fin est passée ne permet plus de s'inscrire à une compétition de la saison en cours.";
const mots12 = 'une licence dont la date de fin est passée ne permet plus';

test('redite : une suite de 12 mots du corps d’une règle est refusée, avec les deux fichiers et leurs lignes', () => {
  assert.equal(SEUIL, 12);
  const e = redites('docs/features/x/SPEC.md', `# Spec\n\n${mots12} de rien.\n`, INDEX);
  assert.deepEqual(e, ["docs/features/x/SPEC.md:3 : recopie l'énoncé de docs/metier/regles/nord/RULE_NORD_LIC-4.md:6 (12 mots ou plus) ; citer la règle par son identifiant à la place."]);
  assert.equal(redites('a.md', ENONCE, INDEX).length, 1, 'un passage recopié ne compte qu’une fois');
});

test('redite : une suite de 11 mots passe', () => {
  assert.deepEqual(redites('a.md', 'une licence dont la date de fin est passée ne permet', INDEX), []);
});

test('redite : la casse, la ponctuation et les espaces ne la cachent pas', () => {
  const deguisee = "UNE   licence, dont la date de fin — est passée ; ne permet\nplus de S’inscrire à une compétition.";
  assert.equal(redites('a.md', deguisee, INDEX).length, 1);
});

test('redite : une citation par identifiant passe, cas compris', () => {
  assert.deepEqual(redites('a.md', 'Une licence expirée bloque l’inscription : voir `RULE_NORD_LIC-4#licence-expiree`.', INDEX), []);
  assert.deepEqual(redites('a.md', '(`RULE_NORD_LIC-4`)', INDEX), []);
});

test('redite : un passage entre « » ou en commentaire HTML dans la règle n’est pas son énoncé', () => {
  assert.deepEqual(redites('a.md', 'Votre licence a expiré, renouvelez-la avant de vous inscrire à une compétition.', INDEX), []);
  assert.deepEqual(redites('a.md', "Une note de rédaction qui ne fait pas partie de l'énoncé et que personne ne cite.", INDEX), []);
});

// ── Une suite d'identifiants entiers est une citation, pas un énoncé ──
const indexDuCorps = (corps) => indexRegles([{ chemin: 'docs/metier/regles/nord/RULE_NORD_FIN-9.md', texte: `---\nid: RULE_NORD_FIN-9\n---\n\n${corps}\n` }]);
const TROIS = 'RULE_NORD_LIC-1, RULE_NORD_LIC-2, RULE_NORD_LIC-3';

test('redite : une suite de trois identifiants entiers passe, séparés par des virgules, entre accents graves ou en cellules de tableau', () => {
  const index = indexDuCorps(TROIS);
  for (const texte of [TROIS, '`RULE_NORD_LIC-1`, `RULE_NORD_LIC-2`, `RULE_NORD_LIC-3`', '| RULE_NORD_LIC-1 | RULE_NORD_LIC-2 | RULE_NORD_LIC-3 |', 'RULE_NORD_LIC-1\nRULE_NORD_LIC-2\nRULE_NORD_LIC-3'])
    assert.deepEqual(redites('a.md', texte, index), [], texte);
});

test('redite : une suite d’identifiants passe avec un ticket et un cas, et coupée au milieu d’un identifiant', () => {
  const suite = 'SPEC_ALL_SOC-1.02, RULE_NORD_LIC-4#licence-expiree, ADR_ALL_ARC-11';
  assert.deepEqual(redites('a.md', suite, indexDuCorps(suite)), []);
  // La suite commune commence et finit au milieu d'un identifiant : « nord lic 1 rule … rule », douze mots.
  const index = indexDuCorps('RULE_NORD_LIC-1, RULE_NORD_LIC-2, RULE_NORD_LIC-3, RULE_NORD_LIC-4');
  assert.deepEqual(redites('a.md', 'SPEC_NORD_LIC-1, RULE_NORD_LIC-2, RULE_NORD_LIC-3, RULE_SUD_LIC-4', index), []);
});

test('redite : des identifiants et un seul mot d’énoncé recopiés sont refusés, le mot après ou avant', () => {
  for (const suite of [`${TROIS} bloquent`, `selon ${TROIS}`]) assert.equal(redites('a.md', suite, indexDuCorps(suite)).length, 1, suite);
});

test('redite : un énoncé recopié qui contient des identifiants est refusé, et compté une fois', () => {
  const autour = `une licence expirée selon ${TROIS} bloque l’inscription à la compétition`;
  assert.equal(redites('a.md', autour, indexDuCorps(autour)).length, 1);
  // Assez d'identifiants pour que des fenêtres entières n'aient aucun mot d'énoncé : elles prolongent le passage ouvert.
  const long = `selon ${TROIS}, RULE_NORD_LIC-4, RULE_NORD_LIC-5, RULE_NORD_LIC-6, RULE_NORD_LIC-7 la licence est refusée`;
  assert.equal(redites('a.md', long, indexDuCorps(long)).length, 1);
});

test('redite : fin de ligne CRLF, dernière ligne sans fin de ligne, même jugement d’une suite d’identifiants', () => {
  const lignes = TROIS.split(', ').join('\r\n');
  for (const texte of [lignes, `${lignes}\r\n`]) assert.deepEqual(redites('a.md', texte, indexDuCorps(texte)), [], JSON.stringify(texte));
  const avecMot = `${lignes}\r\nbloquent`;
  assert.equal(redites('a.md', avecMot, indexDuCorps(avecMot)).length, 1);
});

test('redite : un identifiant abrégé, sans type, ou collé à une lettre n’est pas un identifiant entier : la suite reste jugée', () => {
  for (const suite of [
    'FIN-01, FIN-02, FIN-03, FIN-04, FIN-05, FIN-06',
    'NORD_LIC-1, NORD_LIC-2, NORD_LIC-3, NORD_LIC-4',
    'RULE_NORD_LIC-1a, RULE_NORD_LIC-2a, RULE_NORD_LIC-3a',
    'éRULE_NORD_LIC-1, éRULE_NORD_LIC-2, éRULE_NORD_LIC-3',
    'RULE_NORD_LIC-1.02, RULE_NORD_LIC-2.02, RULE_NORD_LIC-3.02',
  ])
    assert.equal(redites('a.md', suite, indexDuCorps(suite)).length, 1, suite);
});

test('mots : chaque mot dit s’il vient d’un identifiant entier ; les mots eux-mêmes ne changent pas', () => {
  assert.deepEqual(mots('Voir `RULE_NORD_LIC-4#licence-expiree`,\nl’ADR LIC-3.'), [
    { mot: 'voir', ligne: 1, identifiant: false },
    ...['rule', 'nord', 'lic', '4', 'licence', 'expiree'].map((mot) => ({ mot, ligne: 1, identifiant: true })),
    ...['l', 'adr', 'lic', '3'].map((mot) => ({ mot, ligne: 2, identifiant: false })),
  ]);
});

// ── Une règle obsolète ou rejetée : son texte n'est plus une règle ──
const avecStatut = (statut, enTete = 'validation') =>
  enTete === 'validation'
    ? REGLE.replace('title: Licence expirée\n', `title: Licence expirée\nvalidation:\n  status: ${statut}\n  date: 2026-01-15\n`)
    : REGLE.replace('title: Licence expirée\n', `title: Licence expirée\nstatus: ${statut}\n`);
const indexDe = (texte) => indexRegles([{ chemin: 'docs/metier/regles/nord/RULE_NORD_LIC-4.md', texte }]);

test('statut : lu sous validation:, sinon au premier niveau ; null sans en-tête ni statut', () => {
  assert.equal(statutRegle(avecStatut('obsolete')), 'obsolete');
  assert.equal(statutRegle(avecStatut('"rejected"')), 'rejected');
  assert.equal(statutRegle(avecStatut('obsolete', 'haut')), 'obsolete');
  assert.equal(statutRegle(REGLE), null);
  assert.equal(statutRegle(ENONCE), null);
  const deux = REGLE.replace('title: Licence expirée\n', 'title: Licence expirée\nstatus: validated\nvalidation:\n  status: obsolete\n');
  assert.equal(statutRegle(deux), 'obsolete', 'le statut de validation: l’emporte');
  const autreBloc = REGLE.replace('title: Licence expirée\n', 'title: Licence expirée\nsources:\n  status: obsolete\n');
  assert.equal(statutRegle(autreBloc), null, 'un status: sous un autre bloc ne compte pas');
});

test('redite : une règle obsolète ou rejetée recopiée passe', () => {
  for (const statut of ['obsolete', 'rejected']) {
    assert.ok(regleRetiree(avecStatut(statut)), statut);
    assert.equal(indexDe(avecStatut(statut)).size, 0, statut);
    assert.deepEqual(redites('a.md', ENONCE, indexDe(avecStatut(statut))), [], statut);
  }
});

test('redite : une règle validée, candidate ou sans statut lisible recopiée reste refusée', () => {
  for (const texte of [avecStatut('validated'), avecStatut('candidate'), REGLE, `---\nid: RULE_NORD_LIC-4\nvalidation: [obsolete\n---\n\n${ENONCE}\n`]) {
    assert.equal(regleRetiree(texte), false);
    assert.equal(redites('a.md', ENONCE, indexDe(texte)).length, 1);
  }
});

// ── Le contrôle, sur un dépôt jouet : la fiche lue, la dette gelée une fois, élaguée, et `--base` ──
const DOSSIERS = [];
after(() => {
  for (const d of DOSSIERS) rmSync(d, { recursive: true, force: true });
});
const env = {
  ...process.env,
  GIT_CONFIG_GLOBAL: '/dev/null',
  GIT_CONFIG_NOSYSTEM: '1',
  GIT_AUTHOR_NAME: 'banc',
  GIT_AUTHOR_EMAIL: 'banc@exemple.invalid',
  GIT_COMMITTER_NAME: 'banc',
  GIT_COMMITTER_EMAIL: 'banc@exemple.invalid',
};
delete env.PROJET_RACINE;
function jouet({ glossaire = '', laFiche = fiche(), fichiers = {} } = {}) {
  const racine = mkdtempSync(join(tmpdir(), 'documentation-'));
  DOSSIERS.push(racine);
  const git = (...a) => execFileSync('git', a, { cwd: racine, env, encoding: 'utf8' });
  git('init', '-q', '-b', 'main');
  mkdirSync(join(racine, 'scripts/verify'), { recursive: true });
  for (const f of ['documentation.mjs', 'documentation-regles.mjs']) writeFileSync(join(racine, 'scripts/verify', f), readFileSync(join(ICI, f)));
  // La dette du jouet part vierge, jamais de celle du projet, gelée chez lui : seul son commentaire est repris.
  const { $comment } = JSON.parse(readFileSync(join(ICI, 'glossaire-dette.json'), 'utf8'));
  writeFileSync(join(racine, 'scripts/verify/glossaire-dette.json'), `${JSON.stringify({ $comment }, null, 2)}\n`);
  const tout = { 'GLOSSARY.md': glossaire, ...(laFiche === null ? {} : { '.claude/rules/documentation.md': laFiche }), ...fichiers };
  for (const [f, t] of Object.entries(tout)) {
    mkdirSync(dirname(join(racine, f)), { recursive: true });
    writeFileSync(join(racine, f), t);
  }
  git('add', '-A');
  git('commit', '-q', '-m', 'départ');
  return { racine, git };
}
const controle = (racine, ...a) => spawnSync(process.execPath, [join(racine, 'scripts/verify/documentation.mjs'), ...a], { env: { ...env, PROJET_RACINE: racine }, encoding: 'utf8' });
const lireDette = (racine) => JSON.parse(readFileSync(join(racine, 'scripts/verify/glossaire-dette.json'), 'utf8'));

// Le gabarit de glossaire du socle dans le plugin ; posé dans un projet, un extrait de même forme le remplace.
const GABARIT_GLOSSAIRE = join(ICI, '../../../../../monorepo/socle-monorepo/references/racine/GLOSSARY.md');
const EXTRAIT = '# Projet\n\n> Se construit au grilling.\n\n## Règles de tenue\n\n- Jamais un énoncé de règle, jamais un renvoi (`ADR_ALL_ARC-4`, `A-n`, `RULE_…`).\n\n## Langage\n\n<!-- Format :\n**code_name** — terme français :\n-->\n\n_À remplir pendant le grilling._\n';
test('contrôle : le glossaire posé par le socle passe', () => {
  const { racine } = jouet({ glossaire: existsSync(GABARIT_GLOSSAIRE) ? readFileSync(GABARIT_GLOSSAIRE, 'utf8') : EXTRAIT });
  const r = controle(racine);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /documentation : OK — 1 glossaire\(s\), 0 entrée\(s\) gelée\(s\) ; 0 règle\(s\), 1 document\(s\) sans redite/);
});

test('contrôle : fiche absente, ligne « Interdit » absente, motif de règle absent ou marque non remplie : échoue en le disant', () => {
  const cas = [
    [null, /documentation\.md absente/],
    [fiche({ glossaire: false }), /la ligne « Interdit dans une entrée : « … », … » de la section « ## Le glossaire » ne se lit pas/],
    [fiche().replace(/^Fichiers de règle.*$/m, ''), /« Fichiers de règle : `<motif>` » ne se lit pas/],
    [fiche({ regles: '{{le motif des fichiers de règle}}' }), /une marque \{\{…\}\} n'est pas remplie/],
  ];
  for (const [laFiche, attendu] of cas) {
    const r = controle(jouet({ laFiche }).racine);
    assert.equal(r.status, 1, r.stdout);
    assert.match(r.stderr, attendu);
  }
});

const ENTREE_FAUTIVE = '# Projet\n\n## Langage\n\n**holder** — titulaire : la personne qui doit renouveler.\n';

test('fiche : la ligne « Glossaire : » donne un ou plusieurs chemins ; ligne absente : null', () => {
  assert.equal(fichiersGlossaire(fiche()), null);
  assert.deepEqual(fichiersGlossaire(fiche({ nomme: '`CONTEXT.md`.' })), ['CONTEXT.md']);
  assert.deepEqual(fichiersGlossaire(fiche({ nomme: '`CONTEXT.md`, `docs/LANGAGE.md`.' })), ['CONTEXT.md', 'docs/LANGAGE.md']);
  assert.deepEqual(fichiersGlossaire(fiche({ nomme: 'aucun.' })), []);
});

test('contrôle : sans ligne « Glossaire : », chaque GLOSSARY.md est jugé comme avant', () => {
  const r = controle(jouet({ glossaire: ENTREE_FAUTIVE }).racine);
  assert.equal(r.status, 1, r.stdout);
  assert.match(r.stderr, /GLOSSARY\.md:\d+ — entrée « holder » : énoncé de règle \(« doit »\)/);
});

test('contrôle : un glossaire nommé « CONTEXT.md » est jugé, et GLOSSARY.md n\'est plus cherché', () => {
  const nomme = jouet({ glossaire: '', laFiche: fiche({ nomme: '`CONTEXT.md`.' }), fichiers: { 'CONTEXT.md': ENTREE_FAUTIVE } });
  const r = controle(nomme.racine);
  assert.equal(r.status, 1, r.stdout);
  assert.match(r.stderr, /CONTEXT\.md:\d+ — entrée « holder » : énoncé de règle \(« doit »\)/);
  const propre = jouet({ glossaire: ENTREE_FAUTIVE, laFiche: fiche({ nomme: '`CONTEXT.md`.' }), fichiers: { 'CONTEXT.md': '# Projet\n\n## Langage\n\n**holder** — titulaire.\n' } });
  const ok = controle(propre.racine);
  assert.equal(ok.status, 0, ok.stderr);
  assert.match(ok.stdout, /1 glossaire\(s\)/);
});

test('contrôle : ligne « Glossaire : » avec une marque non remplie, sans chemin, ou vers un fichier absent : échoue en le disant', () => {
  const cas = [
    [fiche({ nomme: '`{{le fichier du glossaire}}`.' }), /une marque \{\{…\}\} n'est pas remplie/],
    [fiche({ nomme: 'aucun.' }), /la ligne « Glossaire : `<fichier>` » .* ne porte aucun chemin lisible/],
    [fiche({ nomme: '`docs/ABSENT.md`.' }), /le glossaire « docs\/ABSENT\.md », nommé par la ligne « Glossaire : », n'existe pas/],
  ];
  for (const [laFiche, attendu] of cas) {
    const r = controle(jouet({ laFiche }).racine);
    assert.equal(r.status, 1, r.stdout);
    assert.match(r.stderr, attendu);
  }
});

test('contrôle : une redite dans un document des paths: est refusée ; une règle, un document hors paths: ou hors du contrôle passent', () => {
  const fichiers = {
    'docs/metier/regles/nord/RULE_NORD_LIC-4.md': REGLE,
    'docs/metier/regles/nord/RULE_NORD_LIC-5.md': `---\nid: RULE_NORD_LIC-5\n---\n\n${ENONCE}\n`,
    'docs/sources/compte-rendu.md': ENONCE,
    'apps/api/notes.md': ENONCE,
    'docs/features/x/SPEC_ALL_SOC-1-x.spec.md': `# Spec\n\nRègles : \`RULE_NORD_LIC-4#licence-expiree\`.\n`,
  };
  const propre = controle(jouet({ fichiers }).racine);
  assert.equal(propre.status, 0, propre.stderr);
  assert.match(propre.stdout, /2 règle\(s\), 2 document\(s\) sans redite/);
  const r = controle(jouet({ fichiers: { ...fichiers, 'README.md': `# Projet\n\n${ENONCE}\n` } }).racine);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /README\.md:3 : recopie l'énoncé de docs\/metier\/regles\/nord\/RULE_NORD_LIC-4\.md:6 \(12 mots ou plus\)/);
});

test('contrôle : une règle obsolète ou rejetée recopiée passe, et la ligne OK les compte', () => {
  const obsolete = `---\nid: RULE_NORD_LIC-6\nvalidation:\n  status: obsolete\n---\n\n${ENONCE}\n`;
  const rejetee = obsolete.replace('LIC-6', 'LIC-7').replace('obsolete', 'rejected');
  const fichiers = {
    'docs/metier/regles/nord/RULE_NORD_LIC-6.md': obsolete,
    'docs/metier/regles/nord/RULE_NORD_LIC-7.md': rejetee,
    'README.md': `# Projet\n\n${ENONCE}\n`,
  };
  const r = controle(jouet({ fichiers }).racine);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /2 règle\(s\), dont 2 obsolète\(s\) ou rejetée\(s\) non lue\(s\), 2 document\(s\) sans redite/);
  const v = controle(jouet({ fichiers: { ...fichiers, 'docs/metier/regles/nord/RULE_NORD_LIC-4.md': REGLE } }).racine);
  assert.equal(v.status, 1, 'la règle en vigueur reste protégée');
  assert.match(v.stderr, /README\.md:3 : recopie l'énoncé de docs\/metier\/regles\/nord\/RULE_NORD_LIC-4\.md:6/);
});

test('contrôle : dette reprise — écart nommé ; gelé une seule fois ; une entrée gelée touchée par la PR est refusée sous --base ; élaguée une fois corrigée', () => {
  const { racine, git } = jouet({ glossaire: GLOSSAIRE });
  const r1 = controle(racine);
  assert.equal(r1.status, 1);
  assert.match(r1.stderr, /GLOSSARY\.md:24 — entrée « holder » : énoncé de règle \(« doit »\)\. Déplacer l'énoncé dans le fichier de la règle/);
  assert.equal(controle(racine, '--geler').status, 0);
  assert.deepEqual(lireDette(racine).entrees, ['GLOSSARY.md#club', 'GLOSSARY.md#holder', 'GLOSSARY.md#season']);
  assert.match(lireDette(racine).$comment, /contrôle documentation/);
  assert.equal(controle(racine, '--geler').status, 2, 'la dette ne se gèle qu’une fois');
  assert.equal(controle(racine).status, 0);
  git('add', '-A');
  git('commit', '-q', '-m', 'dette');
  git('switch', '-q', '-c', 'pr');
  // La PR touche l'entrée « season » sans en retirer le renvoi : la dette ne la couvre plus.
  writeFileSync(join(racine, 'GLOSSARY.md'), GLOSSAIRE.replace("Une période d'activité", "Une période d'activité sportive"));
  git('commit', '-q', '-am', 'touche season');
  const r2 = controle(racine, '--base', 'main');
  assert.equal(r2.status, 1);
  assert.match(r2.stderr, /entrée « season » : renvoi « A-12 ».*touchée par la PR : la dette ne la couvre plus/);
  assert.doesNotMatch(r2.stderr, /holder|club/);
  assert.equal(controle(racine).status, 0, 'sans --base, la dette couvre encore l’entrée');
  assert.equal(controle(racine, '--base', 'inconnue').status, 2);
  assert.equal(controle(racine, '--base').status, 2);
  // La PR corrige « season » : passe, et l'entrée s'éteint.
  writeFileSync(join(racine, 'GLOSSARY.md'), GLOSSAIRE.replace(", d'un an au plus, voir A-12.", '.'));
  git('commit', '-q', '-am', 'corrige season');
  assert.equal(controle(racine, '--base', 'main').status, 0);
  assert.match(controle(racine).stdout, /2 entrée\(s\) gelée\(s\) ; 1 entrée\(s\) éteinte\(s\), à retirer par --elaguer/);
  assert.equal(controle(racine, '--elaguer').status, 0);
  assert.deepEqual(lireDette(racine).entrees, ['GLOSSARY.md#club', 'GLOSSARY.md#holder']);
});

test('contrôle : une dette déjà gelée par le gate glossaire se lit telle quelle', () => {
  const { racine } = jouet({ glossaire: GLOSSAIRE });
  writeFileSync(join(racine, 'scripts/verify/glossaire-dette.json'), `${JSON.stringify({ $comment: 'ancienne', entrees: ['GLOSSARY.md#club', 'GLOSSARY.md#holder', 'GLOSSARY.md#season'] }, null, 2)}\n`);
  const r = controle(racine);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /3 entrée\(s\) gelée\(s\)/);
});

// ── La dette des redites : gelée par couple document-règle, décroissante, levée sur les lignes que la PR touche ──
test('redite : la clé de dette est le couple document-règle, stable quand les lignes bougent', () => {
  const e = ecartsDeRedites('docs/a.md', `# A\n\n${ENONCE}\n\n${ENONCE}\n`, INDEX);
  assert.deepEqual(e.map((x) => [x.ligne, x.cle]), [[3, 'docs/a.md#docs/metier/regles/nord/RULE_NORD_LIC-4.md'], [5, 'docs/a.md#docs/metier/regles/nord/RULE_NORD_LIC-4.md']]);
  assert.deepEqual(decompte(e), { 'docs/a.md#docs/metier/regles/nord/RULE_NORD_LIC-4.md': 2 });
  const decale = ecartsDeRedites('docs/a.md', `# A\n\nUne ligne ajoutée.\n\n${ENONCE}\n\n${ENONCE}\n`, INDEX);
  assert.deepEqual(reditesRefusees(decale, decompte(e), () => false), [], 'des lignes décalées restent couvertes');
});

test('redite : couverte jusqu’au nombre gelé, refusée au-delà et sur une ligne que la PR touche', () => {
  const e = ecartsDeRedites('docs/a.md', `${ENONCE}\n\n${ENONCE}\n`, INDEX);
  const cle = e[0].cle;
  assert.equal(reditesRefusees(e, { [cle]: 1 }, () => false).length, 1, 'une redite de plus que la dette est refusée');
  assert.deepEqual(reditesRefusees(e, { [cle]: 2 }, () => false), []);
  const touchee = reditesRefusees(e, { [cle]: 2 }, (x) => x.ligne === 3);
  assert.equal(touchee.length, 1);
  assert.match(touchee[0], /docs\/a\.md:3 .*redite gelée, touchée par la PR : la dette ne la couvre plus/);
  assert.equal(reditesRefusees(e, null, () => false).length, 2, 'sans dette, tout est refusé');
});

test('contrôle : redites gelées une seule fois avec le glossaire ; une de plus est refusée ; touchée sous --base, refusée ; élaguée une fois corrigée', () => {
  const regle = { 'docs/metier/regles/nord/RULE_NORD_LIC-4.md': REGLE };
  const { racine, git } = jouet({ glossaire: GLOSSAIRE, fichiers: { ...regle, 'README.md': `# Projet\n\n${ENONCE}\n\nAutre.\n\n${ENONCE}\n` } });
  assert.equal(controle(racine).status, 1);
  const g = controle(racine, '--geler');
  assert.equal(g.status, 0, g.stderr);
  assert.match(g.stdout, /dette gelée — 3 entrée\(s\) du glossaire ; 2 redite\(s\) dans 1 couple\(s\) document-règle/);
  assert.deepEqual(lireDette(racine).redites, { 'README.md#docs/metier/regles/nord/RULE_NORD_LIC-4.md': 2 });
  assert.equal(controle(racine, '--geler').status, 2, 'la dette ne se gèle qu’une fois');
  const ok = controle(racine);
  assert.equal(ok.status, 0, ok.stderr);
  assert.match(ok.stdout, /sans redite hors 2 redite\(s\) gelée\(s\)/);
  git('add', '-A');
  git('commit', '-q', '-m', 'dette');
  git('switch', '-q', '-c', 'pr');
  // Une redite de plus dans le même document : au-delà de la dette.
  writeFileSync(join(racine, 'README.md'), `# Projet\n\n${ENONCE}\n\nAutre.\n\n${ENONCE}\n\n${ENONCE}\n`);
  assert.equal(controle(racine).status, 1);
  // La PR réécrit la ligne 3 en gardant la redite : touchée, elle n'est plus couverte.
  writeFileSync(join(racine, 'README.md'), `# Projet\n\nAinsi : ${ENONCE}\n\nAutre.\n\n${ENONCE}\n`);
  git('commit', '-q', '-am', 'touche la redite');
  const r = controle(racine, '--base', 'main');
  assert.equal(r.status, 1);
  assert.match(r.stderr, /README\.md:3 : recopie l'énoncé .*redite gelée, touchée par la PR/);
  assert.doesNotMatch(r.stderr, /README\.md:7/);
  assert.equal(controle(racine).status, 0, 'sans --base, la dette couvre encore la redite');
  // La PR corrige la ligne 3 : passe, une redite s'éteint, --elaguer la retire.
  writeFileSync(join(racine, 'README.md'), '# Projet\n\nVoir `RULE_NORD_LIC-4`.\n\nAutre.\n\n' + ENONCE + '\n');
  git('commit', '-q', '-am', 'corrige');
  assert.equal(controle(racine, '--base', 'main').status, 0);
  assert.match(controle(racine).stdout, /1 redite\(s\) éteinte\(s\), à retirer par --elaguer/);
  assert.equal(controle(racine, '--elaguer').status, 0);
  assert.deepEqual(lireDette(racine).redites, { 'README.md#docs/metier/regles/nord/RULE_NORD_LIC-4.md': 1 });
});

test('contrôle : une dette du glossaire déjà gelée sans redites gèle les redites seules', () => {
  const { racine } = jouet({ glossaire: GLOSSAIRE, fichiers: { 'docs/metier/regles/nord/RULE_NORD_LIC-4.md': REGLE, 'README.md': `${ENONCE}\n` } });
  writeFileSync(join(racine, 'scripts/verify/glossaire-dette.json'), `${JSON.stringify({ $comment: 'ancienne', entrees: ['GLOSSARY.md#club'] }, null, 2)}\n`);
  const g = controle(racine, '--geler');
  assert.equal(g.status, 0, g.stderr);
  assert.doesNotMatch(g.stdout, /entrée\(s\) du glossaire/);
  assert.deepEqual(lireDette(racine).entrees, ['GLOSSARY.md#club'], 'la dette du glossaire ne grandit pas');
  assert.equal(Object.keys(lireDette(racine).redites).length, 1);
});

// ── La fiche suit la structure du dépôt ──

const TABLE = `## Quelle information va où

| Information | Son seul endroit | Ne contient jamais |
| --- | --- | --- |
| Une spec | \`docs/features/<feature>/<ctx>/<ID>.spec.md\` | une tâche |
| Une ADR | \`docs/adr/\` | une règle |
| Démarrer | \`README.md\` (pour un humain), \`CLAUDE.md\` | un renvoi |
| Une décision | \`P-n\` dans \`## Decisions-so-far\` de la carte | le contenu |
`;

test('fiche : les endroits nommés se lisent dans la colonne « Son seul endroit » et la ligne « Fichiers de règle »', () => {
  const laFiche = fiche().replace('## Quelle information va où\n', TABLE);
  assert.deepEqual(endroitsNommes(laFiche), ['docs/features/', 'docs/adr/', 'README.md', 'CLAUDE.md', 'docs/metier/regles/']);
  assert.equal(endroitDe('docs/issues/*/sources/'), 'docs/issues/');
  assert.equal(endroitDe('…/issues/x.md'), null, 'rien de littéral avant la partie variable');
  assert.equal(endroitDe('./docs/adr/'), 'docs/adr/', 'le ./ de tête retiré');
  const sansBarreDeTete = fiche().replace('## Quelle information va où\n', `## Quelle information va où\n\nInformation | Son seul endroit\n--- | ---\nUne ADR | \`docs/adr/\`\nUn choix \\| une option | \`docs/choix/\`\n`);
  assert.deepEqual(endroitsNommes(sansBarreDeTete).slice(0, 2), ['docs/adr/', 'docs/choix/'], 'table sans | de tête, | échappé dans une cellule');
  for (const pasUnChemin of ['P-n', '## Decisions-so-far', 'MAJ-agency/skills#<n>', 'sans objet', '/etc/x', '../x']) assert.equal(endroitDe(pasUnChemin), null, pasUnChemin);
});

test('fiche : la ligne « Hors de la fiche : » donne des motifs ; absente : aucun', () => {
  assert.deepEqual(motifsHorsFiche(fiche()), ['apps/**/notes.md', '.claude/rules/**']);
  assert.deepEqual(motifsHorsFiche('# Fiche\n'), []);
  assert.deepEqual(documentsHorsFiche(['docs/a.md', 'apps/api/notes.md', 'AGENTS.md', 'src/a.ts'], ['docs/**'], ['apps/**/notes.md']), ['AGENTS.md']);
});

test('endroits disparus : absent et déplacé dans l’historique, refusé ; absent sans déplacement, ou présent, passe', () => {
  const suivis = ['docs/fonctionnalites/a.md', 'README.md'];
  const deplacement = (e) => (e === 'docs/features/' ? { commit: 'a1b2c3d', vers: 'docs/fonctionnalites/' } : null);
  assert.deepEqual(endroitsDisparus(['docs/features/', 'docs/adr/', 'README.md'], suivis, deplacement), [{ endroit: 'docs/features/', commit: 'a1b2c3d', vers: 'docs/fonctionnalites/' }]);
  assert.equal(destination('docs/features/', [['src/a.ts', 'src/b.ts'], ['docs/features/x/a.md', 'docs/fonctionnalites/x/a.md']]), 'docs/fonctionnalites/');
  assert.equal(destination('docs/questions.md', [['docs/questions.md', 'docs/archives/questions.md']]), 'docs/archives/questions.md');
  assert.equal(destination('docs/programmes/', [['docs/adr/a.md', 'docs/adr/b.md']]), null, 'vidé, pas déplacé');
});

test('contrôle : un dossier nommé par la fiche puis déplacé est refusé, avec le commit ; un dossier jamais créé passe', () => {
  const laFiche = fiche().replace('## Quelle information va où\n', TABLE);
  const { racine, git } = jouet({ laFiche, fichiers: { 'docs/features/x/all/SPEC_ALL_SOC-1-x.spec.md': '# Spec\n', 'README.md': '# Projet\n' } });
  const avant = controle(racine);
  assert.equal(avant.status, 0, avant.stderr);
  git('mv', 'docs/features', 'docs/fonctionnalites');
  git('commit', '-q', '-m', 'renomme le dossier des specs');
  const commit = git('rev-parse', '--short', 'HEAD').trim();
  const r = controle(racine);
  assert.equal(r.status, 1, r.stdout);
  assert.match(r.stderr, new RegExp(`nomme \`docs/features/\` comme endroit de la documentation, déplacé vers \`docs/fonctionnalites/\` au commit ${commit}`));
  assert.doesNotMatch(r.stderr, /docs\/adr\//, 'docs/adr/ n’a jamais existé : il naîtra avec la première ADR');
});

test('contrôle : un dossier nommé par la fiche et vidé sans être déplacé passe', () => {
  const laFiche = fiche().replace('## Quelle information va où\n', TABLE);
  const { racine, git } = jouet({ laFiche, fichiers: { 'docs/features/x/all/SPEC_ALL_SOC-1-x.spec.md': '# Spec\n', 'README.md': '# Projet\n' } });
  git('rm', '-q', '-r', 'docs/features');
  git('commit', '-q', '-m', 'archive les specs');
  const r = controle(racine);
  assert.equal(r.status, 0, r.stderr);
});

test('contrôle : un document .md hors des paths: est refusé ; couvert par « Hors de la fiche : », il passe', () => {
  const r = controle(jouet({ fichiers: { 'docs/guides/demarrer.md': '# Démarrer\n', 'AGENTS.md': '# Agents\n', 'apps/api/notes.md': '# Notes\n' } }).racine);
  assert.equal(r.status, 1, r.stdout);
  assert.match(r.stderr, /AGENTS\.md : document hors de la fiche, aucun motif des paths: de \.claude\/rules\/documentation\.md ne le couvre/);
  assert.doesNotMatch(r.stderr, /docs\/guides|apps\/api\/notes/);
  const marque = controle(jouet({ laFiche: fiche().replace('`apps/**/notes.md`, `.claude/rules/**`', '{{les motifs, entre accents graves, des fichiers `.md` suivis qui ne sont pas de la documentation, ou « aucun »}}') }).racine);
  assert.equal(marque.status, 1, 'la marque du gabarit, accents graves dedans');
  assert.match(marque.stderr, /une marque \{\{…\}\} n'est pas remplie \(paths:, « Fichiers de règle : », « Hors du contrôle des redites : », « Hors de la fiche : »/);
});
