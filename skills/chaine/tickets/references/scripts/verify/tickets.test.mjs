import assert from 'node:assert/strict';
import { test } from 'node:test';
import { module } from '../docs/depot-jouet.mjs';

const {
  FICHIER_DE_TEST,
  cheminsChauds,
  controlerCarte,
  ecartsCouts,
  controlerTicket,
  migrationsReservees,
  reservationsEnDouble,
  ecartsFormatPret,
  ecartsRelecture,
  ecartsSensibles,
  estArchive,
  ficheNommeResponsableEtConducteur,
  identifiant,
  identifiantsEnDouble,
  lireCheminsSensibles,
  lirePlafonds,
  contexteEnTokens,
  motifSensibleTouche,
  statusValide,
  ticketsCites,
  ecartsFiches,
  ecartsPreuvesDesSurfaces,
  elementsCites,
  etatDuTest,
  optionDesactivee,
  reglesCitees,
  testsNommes,
  typeValide,
} = await module('verify/tickets-regles.mjs');

const NOM = 'SPEC_ALL_SOC-1-socle.06.issue.md';
const EXISTANTS = new Set(['SPEC_ALL_SOC-1.05', 'SPEC_ALL_SOC-1.06', 'SPEC_NORD_STR-6.01']);
const existe = (id) => EXISTANTS.has(id);
const PRET = `# SPEC_ALL_SOC-1.06 — Tableau\n\nStatus: ready-for-agent\nType: task\nBlocked by: 05\nModèle: sonnet\nFichiers chauds: —\n\n## Le besoin\n\nDu texte.\n\n## Où\n\n- \`scripts/docs/avancement.mjs\`\n\n## Décisions\n\n- Pourcentage = tickets faits.\n\n## Surfaces\n\n| surface | preuve |\n| --- | --- |\n| avancement | \`scripts/docs/avancement.test.mjs\` |\n\n## Vérification\n\n\`node --test\`\n`;

test("l'identifiant se lit dans le nom du fichier", () => {
  assert.equal(identifiant(NOM), 'SPEC_ALL_SOC-1.06');
  assert.equal(identifiant('SPEC_EST_STR-1-secteurs.01.issue.md'), 'SPEC_EST_STR-1.01');
  assert.equal(identifiant('notes.md'), null);
  assert.ok(estArchive('docs/x/all/issues/archive/SPEC_ALL_SOC-1-socle.01.issue.md'));
});

test('vocabulaire fermé de Status', () => {
  for (const v of ['ready-for-agent', 'needs-info — question n° 2', 'wontfix — renvoyé', 'en cours — chore/spec-all-soc-1-05-gate', 'Fait — PR #683', 'Fait — PR #552 (sous-PR de sujet/x)']) assert.equal(statusValide(v), true, v);
  for (const v of ['À faire', 'done — PR #466', 'resolved', 'Fait — lot B2b', 'ready-for-agent!', 'en cours', '']) assert.equal(statusValide(v), false, v);
});

test('Blocked by : identifiants complets partout, numéros courts en tête seulement', () => {
  assert.deepEqual(ticketsCites('05', 'SPEC_ALL_SOC-1.06'), ['SPEC_ALL_SOC-1.05']);
  assert.deepEqual(ticketsCites('01, .03 (raison)', 'SPEC_ALL_SOC-1.06'), ['SPEC_ALL_SOC-1.01', 'SPEC_ALL_SOC-1.03']);
  assert.deepEqual(ticketsCites('SPEC_NORD_STR-6.01 puis 10 adhérents', 'SPEC_ALL_SOC-1.06'), ['SPEC_NORD_STR-6.01']);
});

test('un ticket prêt conforme passe ; sans section ou sans modèle, il est refusé', () => {
  assert.deepEqual(controlerTicket({ nom: NOM, texte: PRET, existe }).erreurs, []);
  assert.deepEqual(ecartsFormatPret(PRET.replace('Modèle: sonnet\n', '').replace(/## Surfaces\n\n(\|.*\n)+/, '')), ['ligne `Modèle: sonnet|opus` (avec la raison pour opus) absente', 'section `## Surfaces` absente']);
  const r = controlerTicket({ nom: NOM, texte: '# x\n\nStatus: À faire\nType: task\nBlocked by: 09\nSujet: Socle\n', existe });
  assert.deepEqual(r.erreurs.map((e) => e.message.split(' ')[0]), ['Status', 'Blocked', 'Sujet']);
  assert.deepEqual(controlerTicket({ nom: NOM, texte: '# x\n\nStatus: ready-for-agent\nType: task\n', existe, gele: true }).erreurs, []);
});

test('identifiants en double : deux specs, ou un ticket au nom d’une autre spec', () => {
  assert.deepEqual(identifiantsEnDouble(['docs/a/all/SPEC_ALL_SOC-1-socle.spec.md', 'docs/a/all/issues/SPEC_ALL_SOC-1-socle.01.issue.md', 'docs/b/all/SPEC_ALL_SOC-1-autre.spec.md']), [{ id: 'SPEC_ALL_SOC-1', fichiers: ['docs/a/all/SPEC_ALL_SOC-1-socle.spec.md', 'docs/a/all/issues/SPEC_ALL_SOC-1-socle.01.issue.md', 'docs/b/all/SPEC_ALL_SOC-1-autre.spec.md'] }]);
  assert.deepEqual(identifiantsEnDouble(['docs/a/all/SPEC_ALL_SOC-1-socle.spec.md', 'docs/a/all/SPEC_ALL_SOC-1-socle.map.md', 'docs/a/all/issues/SPEC_ALL_SOC-1-socle.01.issue.md']), []);
});

test('carte de chantier en transition : fiche, phase, responsable et conducteur, coût dès la vague 1 ; à fini, aucune section `## Rétro` n’est exigée', () => {
  const carte = (phase, extra = '') => controlerCarte({ transition: true, nom: 'SPEC_ALL_SOC-1-socle.map.md', texte: `# Carte\n\nSujet: sujet/socle\n\n## Fiche\n\nPhase: ${phase}\nResponsable: Camille Martin\nConducteur: conducteur socle du 2026-11-29\n${extra}` });
  assert.deepEqual(carte('1-grilling').erreurs, [], 'sans programme, la ligne `Architecte:` est facultative');
  assert.deepEqual(carte('2-decoupage', 'Architecte: architecte demo du 2026-11-29\n').erreurs, []);
  assert.match(carte('4-vague-1').erreurs[0].message, /Coût/);
  assert.deepEqual(carte('4-vague-2', '\n## Coût\n\n| a |\n').erreurs, []);
  assert.deepEqual(carte('fini', '\n## Coût\n\n| a |\n').erreurs, [], 'le bilan de fin de chantier est supprimé : `fini` sans `## Rétro` passe');
  assert.deepEqual(carte('fini', '\n## Coût\n\n| a |\n\n## Rétro\n\nRien.\n').erreurs, [], 'une carte d’avant garde sa section, sans effet');
  assert.match(carte('fini').erreurs[0].message, /Coût/, '`## Coût` reste exigée à `fini`');
  assert.match(carte('7-x').erreurs[0].message, /hors vocabulaire/);
  assert.equal(controlerCarte({ nom: 'x.map.md', texte: '# sans sujet\n' }).carte, false);
});

test('hors transition, la fiche nomme par `Coûts:` le fichier de coûts de son chantier dès 4-vague-1 ; la section `## Coût` ne la remplace plus', () => {
  const fichiersDeCouts = [{ chemin: 'docs/couts/socle.md', sujets: ['socle'] }, { chemin: 'docs/couts/autre.md', sujets: ['autre'] }];
  const messages = (phase, couts = '', extra = '', options = {}) =>
    controlerCarte({ nom: 'x.map.md', fichiersDeCouts, ...options, texte: `# Carte\n\nSujet: sujet/a, sujet/socle\n\n## Fiche\n\nPhase: ${phase}\nResponsable: Camille Martin\nConducteur: conducteur socle du 2026-11-29\n${couts}${extra}` }).erreurs.map((e) => e.message);
  assert.deepEqual(messages('2-decoupage'), []);
  assert.deepEqual(messages('4-vague-1', 'Coûts: docs/couts/socle.md\n'), []);
  assert.deepEqual(messages('4-vague-1', 'Coûts: `docs/couts/socle.md`\n', '', { transition: true }), []);
  assert.match(messages('4-vague-1')[0], /ligne `Coûts:` absente de la fiche/);
  assert.match(messages('fini', '', '\n## Coût\n\n| a |\n')[0], /ligne `Coûts:` absente/);
  assert.match(messages('4-vague-1', 'Coûts: docs/couts/index.md\n')[0], /attendu docs\/couts\/<nom du sujet>\.md/);
  assert.match(messages('4-vague-1', 'Coûts: docs/agents/couts.md\n')[0], /attendu docs\/couts\//);
  assert.match(messages('4-vague-1', 'Coûts: docs/couts/absent.md\n')[0], /absent des fichiers suivis/);
  assert.match(messages('4-vague-1', 'Coûts: docs/couts/autre.md\n')[0], /celui d'un autre chantier/);
});

test('ecartsCouts : plafonds jugés contre les cartes du sujet, fichier sans carte, section restée hors transition, session écrite deux fois', () => {
  const fichier = (session, tokens, sujets = ['socle']) => ({ chemin: 'docs/couts/socle.md', sujets, erreurs: [], lignes: [{ ligne: 7, session, role: 'fille', ticket: 't', tokens, cout: 1 }] });
  const carte = (suite = '') => ({ chemin: 'docs/a.map.md', texte: `Sujet: sujet/socle\n\n## Fiche\n${suite}` });
  const messages = (o) => ecartsCouts({ plafonds: PLAFONDS, ...o }).map((e) => `${e.chemin}:${e.ligne} ${e.message}`);
  const f = fichier('fille 3 du 2026-11-29', '400 k');
  assert.match(messages({ fichiers: [f], cartes: [carte()] })[0], /^docs\/couts\/socle\.md:7 carte docs\/a\.map\.md, session « fille 3 du 2026-11-29 » \(fille\) : contexte 400000 tokens ≥ plafond 400000/);
  assert.deepEqual(messages({ fichiers: [f], cartes: [carte(DEPASSEMENTS('| fille 3 du 2026-11-29 | t | 400 k | accepté | 2026-11-29 |'))] }), []);
  assert.deepEqual(messages({ fichiers: [fichier('fille 3 du 2026-11-29', '399 k')], cartes: [carte()] }), []);
  assert.deepEqual(messages({ fichiers: [f], cartes: [{ ...carte(), gelee: true }] }), [], 'carte gelée d’avant les rôles');
  assert.deepEqual(messages({ fichiers: [f], cartes: [carte()], plafonds: null }), [], 'sans contrat, aucun plafond');
  assert.match(messages({ fichiers: [f], cartes: [] })[0], /aucune carte de chantier ne nomme sujet\/socle/);
  const ancienne = carte('\n## Coût\n\n| R | T | S | M | C | Coût $ |\n| - | - | - | - | - | - |\n| fille | t | fille 3 du 2026-11-29 | opus | 1 k | 2,00 |\n');
  const petit = fichier('fille 3 du 2026-11-29', '1 k');
  assert.match(messages({ fichiers: [], cartes: [ancienne] })[0], /^docs\/a\.map\.md:5 la section `## Coût` porte encore des lignes/);
  assert.match(messages({ fichiers: [], cartes: [], programmes: [{ ...ancienne, chemin: 'docs/programmes/p.programme.md' }] })[0], /^docs\/programmes\/p\.programme\.md:5 la section/);
  assert.deepEqual(messages({ fichiers: [], cartes: [ancienne], transition: true }), []);
  assert.match(messages({ fichiers: [petit], cartes: [ancienne], transition: true })[0], /l'index la compterait deux fois/);
  const vide = carte('\n## Coût\n\n| R | T | S | M | C | Coût $ |\n| - | - | - | - | - | - |\n');
  assert.deepEqual(messages({ fichiers: [], cartes: [vide] }), [], 'une section sans ligne ne perd aucun coût');
});

test('une carte peut nommer plusieurs sujets séparés par des virgules ; une liste mal formée est refusée, le message dit la forme attendue', () => {
  const carte = (sujet) => controlerCarte({ nom: 'c.map.md', texte: `# Carte\n\nSujet: ${sujet}\n\n## Fiche\n\nPhase: 2-decoupage\nResponsable: Camille Martin\nConducteur: conducteur socle du 2026-11-29\n` });
  assert.deepEqual(carte('sujet/a, sujet/b, sujet/c').erreurs, []);
  assert.deepEqual(carte('sujet/a,sujet/b').erreurs, []);
  for (const mal of ['sujet/a sujet/b', 'sujet/a,', 'sujet/a, b', 'sujet/A']) {
    const erreurs = carte(mal).erreurs;
    assert.equal(erreurs.length, 1, mal);
    assert.match(erreurs[0].message, /carte c\.map\.md : Sujet « .* » : attendu `sujet\/<nom-en-kebab>`, ou plusieurs séparés par des virgules/, mal);
    assert.equal(erreurs[0].ligne, 3);
  }
});


const FICHE = (lignes) => `# Carte\n\nSujet: sujet/socle\n\n## Fiche\n\nPhase: 2-decoupage\n${lignes}`;

test('une carte sans `Responsable:`, ou dont le responsable est un identifiant de session, est refusée, la ligne nommée', () => {
  const sans = controlerCarte({ nom: 'c.map.md', texte: FICHE('Conducteur: conducteur socle du 2026-11-29\n') }).erreurs;
  assert.equal(sans.length, 1);
  assert.match(sans[0].message, /carte c\.map\.md : `Responsable:` absent ou vide/);
  const vide = controlerCarte({ nom: 'c.map.md', texte: FICHE('Responsable:\nConducteur: conducteur socle du 2026-11-29\n') }).erreurs;
  assert.match(vide[0].message, /`Responsable:` absent ou vide/);
  assert.equal(vide[0].ligne, 8);
  const session = controlerCarte({ nom: 'c.map.md', texte: FICHE('Responsable: session_017abc\nConducteur: conducteur socle du 2026-11-29\n') }).erreurs;
  assert.equal(session.length, 1);
  assert.match(session[0].message, /`Responsable:` « session_017abc » : un identifiant de session ; attendu une personne/);
  assert.equal(session[0].ligne, 8);
  const crlf = FICHE('Responsable: Camille Martin\nConducteur: conducteur socle du 2026-11-29').replaceAll('\n', '\r\n');
  assert.deepEqual(controlerCarte({ nom: 'c.map.md', texte: crlf }).erreurs, [], 'CRLF, dernière ligne sans fin de ligne');
  assert.equal(ficheNommeResponsableEtConducteur(crlf), true);
  assert.match(controlerCarte({ nom: 'c.map.md', texte: FICHE('Responsable: session_017abc\r\nConducteur: conducteur socle du 2026-11-29') }).erreurs[0].message, /identifiant de session/);
  assert.match(controlerCarte({ nom: 'c.map.md', texte: FICHE('Responsable:  session_017abc\nConducteur: conducteur socle du 2026-11-29\n') }).erreurs[0].message, /identifiant de session/, 'espaces avant la valeur');
  assert.deepEqual(controlerCarte({ nom: 'c.map.md', texte: FICHE('Responsable: Camille session_x\nConducteur: conducteur socle du 2026-11-29\n') }).erreurs, [], 'seule une valeur qui commence par session_ est refusée');
  assert.match(controlerCarte({ nom: 'c.map.md', texte: FICHE('Responsable: Camille\nConducteur:\r\n') }).erreurs[0].message, /`Conducteur:` absent ou vide/);
  const sansConducteur = controlerCarte({ nom: 'c.map.md', texte: FICHE('Responsable: Camille Martin\nArchitecte: architecte demo du 2026-11-29\n') }).erreurs;
  assert.equal(sansConducteur.length, 1);
  assert.match(sansConducteur[0].message, /`Conducteur:` absent ou vide/);
});

test('carte de chantier : la ligne Gel:, vide, datée ou écrite à la main, ne crée aucune erreur', () => {
  // Le « gel » du chantier (ligne `Gel:`) n'a rien à voir avec `ficheGelee`, la carte d'avant les rôles.
  const base = 'Responsable: Camille Martin\nConducteur: conducteur socle du 2026-11-29\n';
  for (const gel of ['Gel:', 'Gel: 2026-11-13 — le produit change d\'avis', 'Gel: pause', '- **Gel :** à la main'])
    assert.deepEqual(controlerCarte({ nom: 'c.map.md', texte: FICHE(`${base}${gel}\n`) }).erreurs, [], gel);
  assert.deepEqual(controlerCarte({ nom: 'c.map.md', texte: FICHE(`${base}Gel:\r\n`) }).erreurs, [], 'CRLF');
});

test('une carte gelée passe avec `Architecte:` seul ; non gelée, la même carte est refusée', () => {
  const ancienne = FICHE('Architecte: architecte demo du 2026-11-29\nConducteur: conducteur socle du 2026-11-28\n');
  assert.deepEqual(controlerCarte({ nom: 'c.map.md', texte: ancienne, ficheGelee: true }).erreurs, []);
  const refus = controlerCarte({ nom: 'c.map.md', texte: ancienne }).erreurs;
  assert.equal(refus.length, 1);
  assert.match(refus[0].message, /`Responsable:` absent ou vide/);
  const gelee = controlerCarte({ nom: 'c.map.md', texte: FICHE('Conducteur: conducteur socle du 2026-11-28\n'), ficheGelee: true }).erreurs;
  assert.match(gelee[0].message, /`Architecte:` absent ou vide/);
  assert.equal(ficheNommeResponsableEtConducteur(ancienne), false);
  assert.equal(ficheNommeResponsableEtConducteur(FICHE('Responsable: Camille Martin\nConducteur: conducteur socle du 2026-11-29\n')), true);
});

test('les fiches du skill passent ; une fiche réécrite par setup-matt-pocock-skills, ou absente, est nommée avec son remède', () => {
  const tracker = '# Suivi\n\n## Conventions\n\n## Réserver un ticket (sessions parallèles)\n\n## Un ticket prêt pour agent\n\n## Archivage\n';
  const triage = '| `en cours — <branche>` | … |\n| `Fait — PR #<n>` | … |\n';
  assert.deepEqual(ecartsFiches({ issueTracker: tracker, triageLabels: triage }), []);
  const ancien = '# Issue tracker\n\n## Conventions\n\n## Quand une skill dit « publish to the issue tracker »\n';
  const e = ecartsFiches({ issueTracker: ancien, triageLabels: '| needs-triage |\n' });
  assert.equal(e.length, 5);
  assert.match(e[0], /issue-tracker\.md : section « Réserver un ticket » absente — rejouer `\/maj-skills:tickets poser`/);
  assert.match(e[3], /triage-labels\.md : valeur « en cours — <branche> » absente/);
  assert.deepEqual(ecartsFiches({ issueTracker: null, triageLabels: null }).length, 2);
});

const SENSIBLES = ['apps/api/src/**/auth/**', 'apps/api/src/db/migrations/**', 'packages/contracts/src/auth*.ts'];
const sur = (chauds, label = '') =>
  PRET.replace('Fichiers chauds: —', `Fichiers chauds: ${chauds}`).replace('Modèle: sonnet\n', `Modèle: sonnet\n${label}`);

test("un ticket prêt sur un chemin sensible sans `Label: contre-revue` est refusé ; avec, accepté ; l'ancienne valeur `architecte` reste acceptée ; hors chemin sensible, rien n'est exigé", () => {
  const refus = ecartsFormatPret(sur('`apps/api/src/infrastructure/auth/jwt.ts`'), SENSIBLES);
  assert.equal(refus.length, 1);
  assert.match(refus[0], /Label: contre-revue.*absente.*apps\/api\/src\/\*\*\/auth\/\*\*/);
  assert.doesNotMatch(refus[0], /architecte|conducteur/i, 'le message ne nomme aucun rôle');
  assert.deepEqual(ecartsFormatPret(sur('`apps/api/src/infrastructure/auth/jwt.ts`', 'Label: contre-revue\n'), SENSIBLES), []);
  assert.deepEqual(ecartsFormatPret(sur('`apps/api/src/infrastructure/auth/jwt.ts`', 'Label: architecte\n'), SENSIBLES), []);
  assert.equal(ecartsFormatPret(sur('`apps/api/src/infrastructure/auth/jwt.ts`', 'Label: contre-revues\n'), SENSIBLES).length, 1);
  assert.equal(ecartsFormatPret(sur('`apps/api/src/infrastructure/auth/jwt.ts`', 'Label: architectes\n'), SENSIBLES).length, 1);
  const crlf = sur('`apps/api/src/infrastructure/auth/jwt.ts`', 'Label: contre-revue\n').replaceAll('\n', '\r\n');
  assert.deepEqual(ecartsFormatPret(crlf, SENSIBLES), [], 'CRLF');
  assert.deepEqual(ecartsFormatPret(`${sur('`apps/api/src/infrastructure/auth/jwt.ts`')}Label: contre-revue`, SENSIBLES), [], 'dernière ligne sans fin de ligne');
  assert.deepEqual(ecartsFormatPret(sur('`scripts/docs/avancement.mjs`'), SENSIBLES), []);
  assert.deepEqual(ecartsFormatPret(sur('—'), SENSIBLES), []);
  const r = controlerTicket({ nom: NOM, texte: sur('`packages/contracts/src/auth.ts`'), existe, cheminsSensibles: SENSIBLES });
  assert.match(r.erreurs[0].message, /ready-for-agent : ligne `Label: contre-revue` absente/);
  assert.deepEqual(controlerTicket({ nom: NOM, texte: sur('`packages/contracts/src/auth.ts`'), existe, gele: true, cheminsSensibles: SENSIBLES }).erreurs, []);
});

const ACCORD = 'accord de Camille Martin, 2026-11-18';

test('Sensibles: `—`, ou des chemins puis l’accord (nom, date), passe ; toute autre forme est refusée, en temps borné', () => {
  for (const v of [
    '—',
    '— # aucun chemin sensible',
    `\`scripts/chaine/passer.sh\`, \`scripts/chaine/passer*.test.mjs\` — ${ACCORD}`,
    `scripts/agent/**, .claude/chaine.json — ${ACCORD}`,
    'apps/api/src/paiement/ — accord de Martin, Camille, 2026-11-18 # un dossier qu’un ticket précédent rend sensible',
    // A-175 : `trim()` retire la tabulation du bout, le nom lu est `la MOA`.
    'scripts/chaine/passer.sh — accord de la MOA\t, 2026-11-19',
  ])
    assert.deepEqual(ecartsSensibles(v), [], v);
  const FORME = /^Sensibles « .* » : attendu `—`, ou des chemins séparés par des virgules puis ` — accord de <nom>, <AAAA-MM-JJ>`$/;
  for (const v of ['', 'scripts/chaine/passer.sh', 'scripts/chaine/passer.sh, scripts/agent/regles.mjs', 'scripts/chaine/passer.sh — accord de Camille Martin', `— ${ACCORD}`, `scripts/chaine/passer.sh - ${ACCORD}`, `scripts/chaine/passer.sh —  ${ACCORD}`, '— —', '—#x' /* A-161 (6) : un `#` collé n'est pas un commentaire */]) {
    const e = ecartsSensibles(v);
    assert.equal(e.length, 1, v);
    assert.match(e[0], FORME, v);
  }
  const refus = [
    ['scripts/chaine/passer.sh — accord de Camille Martin, 18/11/2026', /date « 18\/11\/2026 »/],
    ['scripts/chaine/passer.sh — accord de Camille Martin, 2026-02-30', /date « 2026-02-30 »/],
    ['scripts/chaine/passer.sh — accord de session_01Abc, 2026-11-18', /accord de « session_01Abc » : attendu la personne qui a accordé/],
    ['scripts/chaine/passer.sh — accord de <nom>, 2026-11-18', /accord de « <nom> »/],
    [`\`{{chemin ou motif}}\` — ${ACCORD}`, /n'est pas un chemin/],
    [`scripts/chaine/passer.sh,, scripts/agent/regles.mjs — ${ACCORD}`, /«  » n'est pas un chemin/],
    [`/scripts/chaine/passer.sh — ${ACCORD}`, /« \/scripts\/chaine\/passer\.sh » n'est pas un chemin/],
    [`scripts/../.claude/chaine.json — ${ACCORD}`, /n'est pas un chemin/],
    [`scripts/chaine/mon script.sh — ${ACCORD}`, /« scripts\/chaine\/mon script\.sh » n'est pas un chemin/],
    [`scripts/chaine/passer.sh, — — ${ACCORD}`, /« — » n'est pas un chemin/],
    // Retouches A-156 (relecture du ticket 55) : une accolade sans blanc (C3, K2), puis ce que la décision 3 dit
    // refuser et que la grammaire laissait passer (C4) : `\`, `~`, un accord sans personne, un identifiant ou une URL
    // de session, deux accords, une date hors de l'ère de la chaîne.
    [`{{chemin}} — ${ACCORD}`, /« \{\{chemin\}\} » n'est pas un chemin/],
    [`scripts\\..\\.claude\\chaine.json — ${ACCORD}`, /n'est pas un chemin/],
    [`C:\\x — ${ACCORD}`, /« C:\\x » n'est pas un chemin/],
    [`~/x — ${ACCORD}`, /« ~\/x » n'est pas un chemin/],
    ['scripts/chaine/passer.sh — accord de —, 2026-11-18', /accord de « — » : attendu la personne qui a accordé/],
    ['scripts/chaine/passer.sh — accord de Session_01Abc, 2026-11-18', /accord de « Session_01Abc » : attendu la personne qui a accordé/],
    ['scripts/chaine/passer.sh — accord de https://claude.ai/code/session_01Abc, 2026-11-18', /attendu la personne qui a accordé/],
    ['scripts/chaine/passer.sh — accord de Camille Martin — accord de Paul Durand, 2026-11-18', /attendu la personne qui a accordé/],
    ['scripts/chaine/passer.sh — accord de Camille Martin, 0000-01-01', /date « 0000-01-01 »/],
    ['scripts/chaine/passer.sh — accord de Camille Martin, 9999-12-31', /date « 9999-12-31 »/],
    // A-161 (5) : un nom fait de seuls tirets ou ponctuation, `session_` où qu'il soit dans le nom, une URL.
    // A-165 (2, 3) : un nom de seuls symboles (`~`, `−`), ou qui porte un caractère invisible ou une espace Unicode.
    ...['-', '–', '?', 'la MOA session_01AbC', 'la MOA (session_01AbC)', 'x,session_01AbC', 'https://claude.ai/code/01AbCdEfGhIj', '~', '−'].map((nom) => [
      `scripts/chaine/passer.sh — accord de ${nom}, 2026-11-19`,
      /attendu la personne qui a accordé, pas un identifiant de session ni un gabarit/,
    ]),
    // A-170 : un caractère invisible ou une espace Unicode reçoit son propre message, qui dit la cause ; U+200C et
    // U+200D (antiliant, liant) restent refusés : un nom s'écrit sans eux.
    ...['\u200b', 'Camille\u200bMartin', 'Camille\u00a0Martin', 'Camille\u2009Martin', '\u2060', 'Camille\u200cMartin', 'Camille\u200dMartin',
      // A-175 : un caractère de contrôle (`\p{Cc}`) aussi. Des contrôles, `trim()` n'ôte aux bouts que tabulation, `\n`, `\v`,
      // `\f` et `\r`, jamais U+0085, NUL ni DEL ; au milieu du nom, aucun.
      'la\tMOA', 'la\vMOA', 'la\fMOA', 'la\u0085MOA', 'la\u0000MOA', 'la\u007fMOA', 'la MOA\u0085'].map((nom) => [
      `scripts/chaine/passer.sh — accord de ${nom}, 2026-11-19`,
      /accord de « .* » : nom d'accord avec un caractère invisible ou une espace autre que l'espace ordinaire$/su,
    ]),
  ];
  for (const [v, motif] of refus) {
    const e = ecartsSensibles(v);
    assert.equal(e.length, 1, `${v} : ${e.join(' | ')}`);
    assert.match(e[0], motif, v);
  }
  assert.equal(ecartsSensibles('/a, b c — accord de session_x, 2026-13-01').length, 4, 'chaque écart est rendu');
  const debut = performance.now();
  ecartsSensibles(`${'a, '.repeat(100_000)}b — ${ACCORD}`);
  ecartsSensibles(`${' \t'.repeat(150_000)}x`);
  ecartsSensibles(`a${' — accord de '.repeat(20_000)}x, 2026-11-18`);
  assert.ok(performance.now() - debut < 2000, 'trois valeurs hostiles de 300 000 caractères lues en moins de 2 s');
});

test('Relecture: `double` passe ; toute autre valeur est refusée, la valeur nommée', () => {
  for (const v of ['double', 'double # règle de criticité haute']) assert.deepEqual(ecartsRelecture(v), [], v);
  for (const v of ['', 'simple', 'Double', 'double double', 'doubles', '2', 'oui', 'double#x' /* A-161 (6) */]) {
    const e = ecartsRelecture(v);
    assert.equal(e.length, 1, v);
    assert.match(e[0], /^Relecture « .* » : seule valeur `double` ; sinon retirer la ligne$/, v);
  }
});

test('`Sensibles:` et `Relecture:` ne se lisent que dans l’en-tête, ne sont jamais exigées, et `Label: contre-revue` reste exigé à côté d’elles', () => {
  const avec = (enTete) => PRET.replace('Modèle: sonnet\n', `Modèle: sonnet\n${enTete}`);
  assert.deepEqual(controlerTicket({ nom: NOM, texte: PRET, existe }).erreurs, [], 'absentes : rien n’est exigé');
  assert.deepEqual(controlerTicket({ nom: NOM, texte: avec('Sensibles: —\nRelecture: double\n'), existe }).erreurs, []);
  assert.deepEqual(controlerTicket({ nom: NOM, texte: avec(`Sensibles: scripts/chaine/passer.sh — ${ACCORD}\r\nRelecture: double\r\n`), existe }).erreurs, [], 'CRLF');
  assert.deepEqual(controlerTicket({ nom: NOM, texte: avec('Relecture: triple\r\n'), existe }).erreurs.map((e) => e.ligne), [7], 'CRLF, mal formée');
  const ko = controlerTicket({ nom: NOM, texte: avec('Sensibles: scripts/chaine/passer.sh\nRelecture: triple\n'), existe });
  assert.deepEqual(ko.erreurs.map((e) => [e.ligne, e.message.split(' ')[0]]), [[7, 'Sensibles'], [8, 'Relecture']]);
  // Toutes les formes que lit le calcul « double relecture exigée » sont jugées, chaque ligne de l'en-tête.
  const formes = controlerTicket({ nom: NOM, texte: avec('- Relecture: triple\n**Sensibles:** scripts/chaine/passer.sh\n* relecture : simple\nRelecture: double\nRelecture: Double\n-\tRelecture: triple\nSensibles: a\nSENSIBLES: a\n'), existe });
  // Retouches A-156 (C3 : K13, K8, K14) : une puce suivie d'une tabulation, une seconde ligne `Sensibles:`, la clé en capitales.
  assert.deepEqual(formes.erreurs.map((e) => e.ligne), [7, 8, 9, 11, 12, 13, 14]);
  assert.deepEqual(controlerTicket({ nom: NOM, texte: avec('- **Relecture:** double\nsensibles: —\n'), existe }).erreurs, [], 'puce, gras, casse de la clé');
  // Revue de ticket (S19) : les clés voisines ne sont pas lues ; la ligne en dernière ligne, sans fin de ligne, l'est.
  assert.deepEqual(controlerTicket({ nom: NOM, texte: avec('Relectures: triple\nSensibles chauds: x\nRelecture triple\n'), existe }).erreurs, [], 'clés voisines');
  assert.deepEqual(controlerTicket({ nom: NOM, texte: '# x\n\nStatus: needs-triage\nType: task\nRelecture: triple', existe }).erreurs.map((e) => e.ligne), [5], 'dernière ligne sans fin de ligne');
  assert.deepEqual(controlerTicket({ nom: NOM, texte: '# x\n\nStatus: needs-triage\nType: task\r\nSensibles: a\r\n', existe }).erreurs.map((e) => e.ligne), [5], 'CRLF partout');
  // Dans le corps (un exemple cité par le ticket), la ligne n'est pas lue.
  assert.deepEqual(controlerTicket({ nom: NOM, texte: `${PRET}\nSensibles: scripts/chaine/passer.sh\nRelecture: triple\n`, existe }).erreurs, []);
  // Un ticket qui n'est pas prêt, ou gelé dans la dette, est jugé de même : la forme vaut pour tout ticket.
  assert.equal(controlerTicket({ nom: NOM, texte: '# x\n\nStatus: needs-triage\nType: task\nRelecture: simple\n', existe }).erreurs.length, 1);
  assert.equal(controlerTicket({ nom: NOM, texte: '# x\n\nStatus: ready-for-agent\nType: task\nSensibles: a\n', existe, gele: true }).erreurs.length, 1);
  // `Label: contre-revue` reste exigé sur un chemin sensible : `Sensibles:` ne le remplace pas.
  const accorde = `Sensibles: apps/api/src/infrastructure/auth/jwt.ts — ${ACCORD}\n`;
  const sans = controlerTicket({ nom: NOM, texte: sur('`apps/api/src/infrastructure/auth/jwt.ts`', accorde), existe, cheminsSensibles: SENSIBLES });
  assert.equal(sans.erreurs.length, 1);
  assert.match(sans.erreurs[0].message, /ready-for-agent : ligne `Label: contre-revue` absente/);
  assert.deepEqual(controlerTicket({ nom: NOM, texte: sur('`apps/api/src/infrastructure/auth/jwt.ts`', `Label: contre-revue\n${accorde}`), existe, cheminsSensibles: SENSIBLES }).erreurs, []);
});

test('les chemins chauds se lisent entre accents graves ou en liste, et un motif `**/` accepte zéro dossier', () => {
  assert.deepEqual(cheminsChauds('`a/b.ts`, `c/*` — raison'), ['a/b.ts', 'c/*']);
  assert.deepEqual(cheminsChauds('a/b.ts, c/d.ts'), ['a/b.ts', 'c/d.ts']);
  assert.deepEqual(cheminsChauds('—'), []);
  assert.equal(motifSensibleTouche('apps/api/src/auth/x.ts', SENSIBLES), SENSIBLES[0]);
  assert.equal(motifSensibleTouche('apps/api/src/db/migrations/*', SENSIBLES), SENSIBLES[1]);
  assert.equal(motifSensibleTouche('apps/api/src/application/users/u.ts', SENSIBLES), null);
  const dossier = ['apps/api/src/infrastructure/**/auth/'];
  assert.equal(motifSensibleTouche('apps/api/src/infrastructure/auth/jwt.ts', dossier), dossier[0], 'un motif à barre finale désigne le dossier entier');
  assert.equal(motifSensibleTouche('apps/api/src/infrastructure/http/auth/guard.ts', dossier), dossier[0]);
  assert.equal(motifSensibleTouche('apps/api/src/infrastructure/authz/x.ts', dossier), null);
});

test('cheminsSensibles : contrat absent → aucun motif ; présent mais illisible ou mal formé → le gate échoue fermé', () => {
  assert.deepEqual(lireCheminsSensibles(null), []);
  assert.deepEqual(lireCheminsSensibles('{}'), []);
  assert.deepEqual(lireCheminsSensibles('{"cheminsSensibles":["a/**"]}'), ['a/**']);
  assert.throws(() => lireCheminsSensibles('{ pas du json'), /chaine\.json illisible/);
  assert.throws(() => lireCheminsSensibles('{"cheminsSensibles":"a/**"}'), /liste de motifs/);
});

const carteAvec = (migrations, phase = '4-vague-1') =>
  `# X — Carte\n\nSujet: sujet/x\n\n## Fiche\n\nPhase: ${phase}\nResponsable: Camille Martin\nConducteur: s\n${migrations === undefined ? '' : `Migrations: ${migrations}\n`}\n## Coût\n`;

test('Migrations: se lit en liste d’horodatages ; « — » et l’absence de ligne ne réservent rien', () => {
  assert.deepEqual(migrationsReservees(carteAvec('202611271000, 202611271100')), ['202611271000', '202611271100']);
  assert.deepEqual(migrationsReservees(carteAvec('—')), []);
  assert.deepEqual(migrationsReservees(carteAvec(undefined)), []);
});

test('Migrations: de forme fausse est une erreur de la carte', () => {
  const r = controlerCarte({ nom: 'x.map.md', texte: carteAvec('2026-11-27'), transition: true });
  assert.match(r.erreurs[0].message, /Migrations.*12 chiffres/);
  assert.equal(controlerCarte({ nom: 'x.map.md', texte: carteAvec('202611271000'), transition: true }).erreurs.length, 0);
});

test('Migrations: accepte 12 ou 14 chiffres, rien d’autre', () => {
  const ok = controlerCarte({ nom: 'x.map.md', texte: carteAvec('20261127100000'), transition: true });
  assert.equal(ok.erreurs.length, 0);
  assert.deepEqual(migrationsReservees(carteAvec('20261127100000')), ['20261127100000']);
  const ko = controlerCarte({ nom: 'x.map.md', texte: carteAvec('2026112710'), transition: true });
  assert.match(ko.erreurs[0].message, /12 chiffres.*14/);
});

test('deux cartes ouvertes qui réservent le même horodatage : écart ; une carte finie ne réserve plus', () => {
  const cartes = [
    { chemin: 'a.map.md', texte: carteAvec('202611271000') },
    { chemin: 'b.map.md', texte: carteAvec('202611281000, 202611271000') },
    { chemin: 'c.map.md', texte: carteAvec('202611281000', 'fini') },
  ];
  const e = reservationsEnDouble(cartes);
  assert.equal(e.length, 1);
  assert.match(e[0], /202611271000.*a\.map\.md.*b\.map\.md/);
});

const ticket = (entetes, corps = '') => `# x\n\n${entetes}\n${corps}`;
const messages = (r) => r.erreurs.map((e) => e.message);

test('Type: absent, hors vocabulaire ou vide est refusé ; gelé dans la dette, l’absence seule est tolérée', () => {
  for (const v of ['task', 'défaut', 'grilling', 'research', 'task # task | défaut | grilling | research']) assert.equal(typeValide(v), true, v);
  for (const v of ['bug', 'defaut', 'Task', 'task, défaut', '']) assert.equal(typeValide(v), false, v);
  assert.match(messages(controlerTicket({ nom: NOM, texte: ticket('Status: needs-triage'), existe }))[0], /ligne `Type:` absente \(attendu : task, défaut, grilling, research\)/);
  const hors = controlerTicket({ nom: NOM, texte: ticket('Status: needs-triage\nType: bug'), existe });
  assert.deepEqual(hors.erreurs, [{ ligne: 4, message: 'Type « bug » hors vocabulaire (attendu : task, défaut, grilling, research)' }]);
  assert.deepEqual(controlerTicket({ nom: NOM, texte: ticket('Status: needs-triage'), existe, typeGele: true }).erreurs, []);
  assert.equal(controlerTicket({ nom: NOM, texte: ticket('Status: needs-triage\nType: bug'), existe, typeGele: true }).erreurs.length, 1, 'la dette ne couvre que l’absence');
  assert.equal(controlerTicket({ nom: NOM, texte: ticket('Status: needs-triage', '## Décisions\n\nType: task\n'), existe }).erreurs.length, 1, 'le corps n’est pas un en-tête');
});

const REGISTRE = new Set(['RULE_ALL_LIC-3', 'RULE_NORD_LIC-05']);
const regleExiste = (id) => REGISTRE.has(id);
const NOM_NORD = 'SPEC_NORD_STR-6-secteurs.02.issue.md';
const avecRegles = (ligne, nom = NOM_NORD) => messages(controlerTicket({ nom, texte: ticket(`Status: needs-triage\nType: task\n${ligne}`), existe, regleExiste }));

test('Règles: virgules ou espaces, accents graves ou non ; seuls des identifiants de règle complets', () => {
  assert.deepEqual(reglesCitees('RULE_ALL_LIC-3, RULE_NORD_LIC-05'), { cites: ['RULE_ALL_LIC-3', 'RULE_NORD_LIC-05'], malformes: [] });
  assert.deepEqual(reglesCitees('`RULE_ALL_LIC-3` `RULE_NORD_LIC-05`,RULE_ALL_LIC-3'), { cites: ['RULE_ALL_LIC-3', 'RULE_NORD_LIC-05'], malformes: [] });
  assert.deepEqual(reglesCitees('LIC-3, SPEC_ALL_SOC-1 voir rule_all_lic-3').malformes, ['LIC-3', 'SPEC_ALL_SOC-1', 'voir', 'rule_all_lic-3']);
});

test('Règles: existante passe ; absente, d’un autre contexte, mal formée ou vide est refusée', () => {
  assert.deepEqual(avecRegles('Règles: RULE_ALL_LIC-3, `RULE_NORD_LIC-05`'), []);
  assert.deepEqual(avecRegles('Règles : RULE_ALL_LIC-3'), [], 'la typographie française « Règles : » est un en-tête');
  assert.deepEqual(avecRegles('Règles: RULE_NORD_LIC-7'), ["Règles cite RULE_NORD_LIC-7, absente du registre (docs/metier/regles/nord/RULE_NORD_LIC-7.md)"]);
  assert.deepEqual(avecRegles('Règles: RULE_NORD_LIC-5'), ["Règles cite RULE_NORD_LIC-5, absente du registre (docs/metier/regles/nord/RULE_NORD_LIC-5.md)"], 'un identifiant s’écrit avec ses zéros');
  assert.deepEqual(avecRegles('Règles: RULE_NORD_LIC-05', NOM), ['Règles cite RULE_NORD_LIC-05, du contexte NORD : un ticket du contexte ALL ne cite que des règles de ALL']);
  assert.match(avecRegles('Règles: RULE_SUD_LIC-1')[0], /du contexte SUD : un ticket du contexte NORD ne cite que des règles de NORD ou de ALL/);
  assert.match(avecRegles('Règles: LIC-3')[0], /Règles cite « LIC-3 », qui n'est pas un identifiant de règle complet/);
  assert.match(avecRegles('Règles: RULE_ALL_LIC-3, voir la section 3')[0], /« voir »/);
  assert.deepEqual(avecRegles('Règles:'), ['ligne `Règles:` vide : citer au moins une règle, ou retirer la ligne']);
  assert.deepEqual(avecRegles(''), [], 'sans ligne `Règles:`, rien à vérifier');
  assert.match(avecRegles('Règles: RULE_NORD_LIC-05', 'notes.issue.md')[0], /pas d'identifiant lisible, seules les règles de ALL/);
  assert.deepEqual(avecRegles('Règles: RULE_ALL_LIC-3', 'notes.issue.md'), []);
});

test('Règles: `—` seul dit que le ticket ne réalise aucune règle et passe ; mêlé à une règle, ou un autre tiret, est refusé', () => {
  assert.deepEqual(avecRegles('Règles: —'), []);
  assert.deepEqual(avecRegles('Règles:   —  '), [], 'les blancs autour ne comptent pas');
  assert.deepEqual(avecRegles('- **Règles:** —'), [], 'sous les trois formes d’en-tête');
  for (const [ligne, motif] of [
    ['Règles: —, RULE_ALL_LIC-3', /« — »/],
    ['Règles: RULE_ALL_LIC-3 —', /« — »/],
    ['Règles: -', /« - »/],
    ['Règles: –', /« – »/],
    ['Règles: — —', /« — »/],
    ['Règles: `—`', /« `—` »/],
  ])
    assert.match(avecRegles(ligne).join(' | '), motif, ligne);
  // A-161 (4) : chaque ligne `Règles:` de l'en-tête est jugée, comme le calcul « double relecture exigée » les lit
  // toutes ; `Règles: —` avec une autre ligne `Règles:` se contredit.
  assert.match(avecRegles('Règles: —\nRègles: RULE_ALL_LIC-3').join(' | '), /Règles: — .*une autre ligne `Règles:`/);
  assert.match(avecRegles('Règles: RULE_ALL_LIC-3\nRègles: —').join(' | '), /Règles: — .*une autre ligne `Règles:`/);
  assert.match(avecRegles('Règles: RULE_ALL_LIC-3\nRègles: voir plus bas').join(' | '), /« voir »/, 'la seconde ligne est jugée');
  assert.match(avecRegles('Règles: RULE_ALL_LIC-3\nRègles: RULE_NORD_LIC-7').join(' | '), /RULE_NORD_LIC-7, absente du registre/);
  assert.deepEqual(avecRegles('Règles: RULE_ALL_LIC-3\nRègles: RULE_NORD_LIC-05'), [], 'deux lignes bien formées passent');
  // A-165 (1, 3) : `Règles:` se lit comme `Sensibles:`, puce étoile comprise, dans l'en-tête seul, fin de ligne CRLF ôtée.
  assert.match(avecRegles('Règles: —\n* Règles: RULE_ALL_LIC-3').join(' | '), /Règles: — .*une autre ligne `Règles:`/, 'puce étoile');
  assert.match(avecRegles('* Règles: voir plus bas').join(' | '), /« voir »/);
  const corps = messages(controlerTicket({ nom: NOM_NORD, texte: ticket('Status: needs-triage\nType: task\nRègles: RULE_ALL_LIC-3', '\n## Contexte\n\nRègles: pas une ligne d’en-tête\n'), existe, regleExiste }));
  assert.deepEqual(corps, [], 'une ligne `Règles:` du corps n’est pas jugée');
  const crlf = controlerTicket({ nom: NOM_NORD, texte: '# x\r\n\r\nStatus: needs-triage\r\nType: task\r\nRègles: pas une règle\r\n', existe, regleExiste });
  assert.ok(crlf.erreurs.length > 0 && crlf.erreurs.every((e) => e.ligne === 5), `CRLF : la ligne mal formée est lue et refusée, à sa ligne : ${JSON.stringify(crlf.erreurs)}`);
  assert.match(crlf.erreurs[0].message, /« pas »/);
});

const SPEC_TS = [
  "import { describe, it } from 'vitest';",
  '',
  "describe('licences', () => {",
  // Ce titre s'écrit en deux morceaux : ce banc est posé dans des projets, où `maj-preuves` le lirait comme une preuve.
  "  it('[" + "RULE_ALL_LIC-3] refuse une licence expirée', () => {",
  '    expect(1).toBe(1);',
  '  });',
  '  // skip: SPEC_ALL_SOC-1.04 — rouge de recette',
  "  it.skip('recette.licence accepte un mineur', () => {});",
  "  describe.skip('en attente', () => {",
  "    it('accepte un renouvellement', () => {});",
  '  });',
  "  it('après un bloc désactivé', () => {});",
  "  xit('ancienne forme', () => {});",
  "  it.todo('à écrire');",
  "  it.each([[1], [2]])('table %s', (n) => {});",
  "  // it('commenté', () => {});",
  '});',
  "test('node:test désactivé', { skip: 'ticket' }, () => {});",
  'test("guillemets doubles", () => {});',
].join('\n');

test('état d’un test : actif, désactivé sur la ligne ou par un bloc englobant, absent', () => {
  for (const t of ['[RULE_ALL_LIC-3] refuse une licence expirée', 'après un bloc désactivé', 'table %s', 'guillemets doubles']) assert.equal(etatDuTest(SPEC_TS, t), 'actif', t);
  for (const t of ['recette.licence accepte un mineur', 'accepte un renouvellement', 'ancienne forme', 'à écrire', 'node:test désactivé']) assert.equal(etatDuTest(SPEC_TS, t), 'désactivé', t);
  for (const t of ['commenté', 'refuse une licence', 'licence (expirée)', 'inexistant']) assert.equal(etatDuTest(SPEC_TS, t), 'absent', t);
});

const DEFAUT = (status, preuve) =>
  `# x\n\nStatus: ${status}\nType: défaut\nRègles: RULE_ALL_LIC-3\n\n## Surfaces\n\n| Surface | Preuve |\n| ------- | ------ |\n| licence | ${preuve} |\n`;
const ETATS = { 'refuse une licence expirée': 'actif', 'accepte un mineur': 'désactivé' };
const testExiste = (fichier, titre) => (fichier.endsWith('licence.spec.ts') ? (ETATS[titre] ?? 'absent') : 'absent');
const defaut = (status, preuve) => messages(controlerTicket({ nom: NOM, texte: DEFAUT(status, preuve), existe, regleExiste, testExiste }));

test('Surfaces : la colonne Preuve nomme un fichier de test entre accents graves puis ses titres', () => {
  const lignes = DEFAUT('Fait — PR #9', '`apps/api/src/licence.spec.ts` « a », "b", couvre `src/licence.ts` ; `e2e/x.e2e-spec.ts` « d » \\| e').split('\n');
  assert.deepEqual(testsNommes(lignes).tests, [
    { fichier: 'apps/api/src/licence.spec.ts', titre: 'a' },
    { fichier: 'apps/api/src/licence.spec.ts', titre: 'b' },
    { fichier: 'e2e/x.e2e-spec.ts', titre: 'd' },
  ]);
  assert.deepEqual(testsNommes(DEFAUT('Fait — PR #9', '`x.spec.md` « une spec de doc »').split('\n')).tests, []);
});

// Cas vécu : un projet aux tests de bout en bout nommés `*.e2e.ts` (Playwright) ; leur preuve n'était pas reconnue.
test('Surfaces : un test `*.e2e.ts` est un fichier de test, comme `*.e2e-spec.ts` ; `*.e2e.md` ne l’est pas', () => {
  const lignes = DEFAUT('Fait — PR #9', '`e2e/licence.e2e.ts` « parcours complet » ; `web/x.e2e.tsx` « y »').split('\n');
  assert.deepEqual(testsNommes(lignes).tests, [
    { fichier: 'e2e/licence.e2e.ts', titre: 'parcours complet' },
    { fichier: 'web/x.e2e.tsx', titre: 'y' },
  ]);
  assert.notEqual('apps/web/e2e/connexion.e2e.ts'.match(FICHIER_DE_TEST), null);
  assert.equal('docs/recette/connexion.e2e.md'.match(FICHIER_DE_TEST), null);
});

test('défaut Fait : test actif passe ; test it.skip, introuvable ou non nommé est refusé ; avant Fait, rien n’est exigé', () => {
  assert.deepEqual(defaut('Fait — PR #9', '`licence.spec.ts` « refuse une licence expirée »'), []);
  assert.deepEqual(defaut('Fait — PR #9', '`licence.spec.ts` « accepte un mineur »'), [
    'défaut Fait : le test « accepte un mineur » de `licence.spec.ts` est désactivé (skip, todo, x) : il ne prouve pas la correction',
  ]);
  assert.deepEqual(defaut('Fait — PR #9', '`licence.spec.ts` « inventé »'), ['défaut Fait : le test « inventé » est introuvable dans `licence.spec.ts`']);
  assert.match(defaut('Fait — PR #9', 'vérifié à la main')[0], /défaut Fait : aucun test nommé dans la colonne « Preuve »/);
  assert.match(defaut('Fait — PR #9', '`licence.spec.ts` seul')[0], /nomme `licence.spec.ts` sans titre de test/);
  assert.deepEqual(defaut('en cours — fix/spec-all-soc-1-06-x', '`licence.spec.ts` « accepte un mineur »'), []);
  const tache = DEFAUT('Fait — PR #9', '`licence.spec.ts` « inventé »').replace('Type: défaut', 'Type: task');
  assert.deepEqual(controlerTicket({ nom: NOM, texte: tache, existe, regleExiste, testExiste }).erreurs, []);
});

// Entrées hostiles : une ligne de fichier de test ou une cellule de ticket est de la donnée, pas du code de confiance.
const ENOUGH_MS = 3000; // la forme linéaire rend en quelques millisecondes ; les anciennes expressions, en minutes
const duree = (f) => {
  const t0 = process.hrtime.bigint();
  const r = f();
  return { r, ms: Number(process.hrtime.bigint() - t0) / 1e6 };
};

test('Surfaces : « titre » entre chevrons français, rogné, en temps borné sur une cellule hostile', () => {
  const lignes = DEFAUT('Fait — PR #9', '`a.spec.ts` «   un titre rogné   »').split('\n');
  assert.deepEqual(testsNommes(lignes).tests, [{ fichier: 'a.spec.ts', titre: 'un titre rogné' }]);
  // « suivi de 4 000 espaces, jamais fermé : l'ancienne expression `«\s*([^»]+?)\s*»` y était cubique.
  const hostile = DEFAUT('Fait — PR #9', '`a.spec.ts` «' + ' '.repeat(4000) + 'x').split('\n');
  const { r, ms } = duree(() => testsNommes(hostile));
  assert.deepEqual(r.tests, []);
  assert.ok(ms < ENOUGH_MS, `${ms} ms`);
  // « répétés, jamais fermés : `[^»]+` acceptait aussi « et rescannait à chaque départ (quadratique).
  const chevrons = DEFAUT('Fait — PR #9', '`a.spec.ts` ' + '«'.repeat(150000)).split('\n');
  const c = duree(() => testsNommes(chevrons));
  assert.deepEqual(c.r.tests, []);
  assert.ok(c.ms < ENOUGH_MS, `${c.ms} ms`);
});

test("option { skip } / { todo } de node:test : même verdict que l'ancienne expression, en temps borné", () => {
  const ANCIENNE = /\{\s*(?:[^}]*,\s*)?(?:skip|todo)\s*:/;
  const lignes = [
    "test('x', { skip: true }, () => {})",
    "test('x', {skip:'raison'}, () => {})",
    "test('x', { todo : true }, () => {})",
    "test('x', { timeout: 5, skip: true }, () => {})",
    "test('x', { timeout: 5,\n skip: true }, () => {})",
    "test('x', { timeout: 5 }, () => { return { skip: 1 }; })",
    "test('x', { a: { b: 1 }, skip: true }, () => {})",
    "test('x', { a: {b}, skip: true }, () => {})",
    "test('x', { noskip: true }, () => {})",
    "test('x', { skipped: true }, () => {})",
    "test('x', () => { const skip = 1; })",
    "test('x', { a: 1 }) // skip: ",
    "{ skip",
    "}, skip:",
    "{ a, b, todo: 1 }",
  ];
  for (const l of lignes) assert.equal(optionDesactivee(l), ANCIENNE.test(l), JSON.stringify(l));
  for (const hostile of ['{'.repeat(100000), '{' + ' '.repeat(100000) + 'x', '{' + ', '.repeat(50000) + 'x', '{ a,'.repeat(25000)]) {
    const { r, ms } = duree(() => optionDesactivee(hostile));
    assert.equal(r, false);
    assert.ok(ms < ENOUGH_MS, `${ms} ms`);
  }
});

test("Surfaces : la lecture d'une cellule garde la sémantique de l'ancienne expression (« isolé dans un titre compris)", () => {
  const ANCIENNE = /`([^`]+)`|«\s*([^»]+?)\s*»|"([^"]+)"/g;
  const lire = (c) => [...c.matchAll(ANCIENNE)].map((m) => ({ fichier: m[1] !== undefined, texte: m[1] ?? m[2] ?? m[3] }));
  for (const c of ['« aa« »', '« voir « seul»', '`a.spec.ts` «   un titre   », "b"', '«« x »»', '» « y »', '« z', '`x` «', '"a" `b.test.ts` « c »']) {
    assert.deepEqual(elementsCites(c), lire(c), JSON.stringify(c));
  }
  // Fuzz déterministe : mêmes éléments que l'ancienne expression (hors titre fait d'espaces seuls, rogné à vide).
  let graine = 12345;
  const alea = (n) => ((graine = (graine * 1103515245 + 12345) % 2147483648) % n);
  const alphabet = ['«', '»', '`', '"', ' ', 'a', 'b', 'x.spec.ts', '\\', '|'];
  for (let i = 0; i < 3000; i++) {
    const c = Array.from({ length: 1 + alea(14) }, () => alphabet[alea(alphabet.length)]).join('');
    const attendu = lire(c).map((e) => (e.texte.trim() === '' && !e.fichier ? { ...e, texte: '' } : e));
    assert.deepEqual(elementsCites(c), attendu, JSON.stringify(c));
  }
});

const PLAFONDS = { contexteFille: 400000, contextePilote: 400000, renvoisParPR: 3 };
const COUT = (...lignes) =>
  `${FICHE('Responsable: Camille Martin\nConducteur: conducteur socle du 2026-11-28\n')}\n## Coût\n\n| Rôle | Ticket | Session | Modèle | Contexte max | Coût $ |\n| ---- | ------ | ------- | ------ | ------------ | ------ |\n${lignes.join('\n')}\n`;
const DEPASSEMENTS = (...lignes) =>
  `\n## Dépassements\n\n| Session | Ticket | Mesure | Décision du produit | Date |\n| ------- | ------ | ------ | ------------------- | ---- |\n${lignes.join('\n')}\n`;
const juger = (texte, extra = {}) => controlerCarte({ nom: 'c.map.md', texte, plafonds: PLAFONDS, transition: true, ...extra }).erreurs;

test('une ligne de coût au-delà du plafond de son rôle est refusée sans ligne de dépassement pour sa session ; avec, elle passe', () => {
  const fille = '| fille | SPEC_ALL_SOC-1.02 | fille 3 du 2026-11-29 | sonnet | 410 k | 4,10 |';
  const refus = juger(COUT(fille));
  assert.equal(refus.length, 1);
  assert.match(refus[0].message, /session « fille 3 du 2026-11-29 » \(fille\) : contexte 410000 tokens ≥ plafond 400000, sans ligne dans `## Dépassements`/);
  assert.equal(refus[0].ligne, COUT(fille).split('\n').indexOf(fille) + 1);
  assert.deepEqual(juger(COUT(fille) + DEPASSEMENTS('| fille 3 du 2026-11-29 | SPEC_ALL_SOC-1.02 | 410 k | accepté par écrit | 2026-11-13 |')), []);
  // Une ligne pour une autre session ne couvre pas celle-ci.
  assert.equal(juger(COUT(fille) + DEPASSEMENTS('| fille 4 du 2026-11-29 | x | 1 | x | x |')).length, 1);
  // Le coût ne se juge pas, même énorme ou illisible ; le plafond de contexte est atteint à l'égalité.
  assert.equal(juger(COUT('| fille | t | fille 1 du 2026-11-29 | sonnet | 100 k | 500,00 |', '| fille | t | fille 8 du 2026-11-29 | sonnet | 100 k | beaucoup |')).length, 0);
  assert.equal(juger(COUT('| fille | t | fille 1 du 2026-11-29 | sonnet | 399 999 | 19,99 |')).length, 0);
  assert.match(juger(COUT('| fille | t | fille 9 du 2026-11-29 | sonnet | 400 000 | 1,00 |'))[0].message, /« fille 9 du 2026-11-29 » \(fille\) : contexte 400000 tokens ≥ plafond 400000/);
  assert.match(juger(COUT('| conducteur | t | conducteur 2 du 2026-11-29 | opus | 400 k | 50,00 |'))[0].message, /« conducteur 2 du 2026-11-29 » \(conducteur\) : contexte 400000 tokens ≥ plafond 400000/);
  assert.equal(juger(COUT('| conducteur | t | conducteur 3 du 2026-11-29 | opus | 399 k | 50,00 |')).length, 0);
  // L'architecte n'a pas de plafond (P-25) : jamais jugé, même illisible.
  assert.equal(juger(COUT('| architecte | t | architecte 6 du 2026-11-29 | opus | 900 k | 90,00 |', '| architecte | t | architecte 7 du 2026-11-29 | opus | beaucoup | 90,00 |')).length, 0);
  // Un conducteur n'est jugé que sur son contexte, un capitaine ou un rôle libre n'est pas jugé.
  assert.equal(juger(COUT('| capitaine | t | capitaine 4 du 2026-11-29 | opus | 900 k | 90,00 |', '| ticket | t | ticket 5 du 2026-11-29 | opus | 900 k | 90,00 |')).length, 0);
  // Une session de relecture d'une PR (rôle `relecture`) n'est pas jugée non plus, même illisible.
  assert.equal(juger(COUT('| relecture | SPEC_ALL_SOC-1.02 | relecture PR 10 du 2026-11-29 | sonnet | 900 k | 9,00 |', '| relecture | t | relecture PR 11 du 2026-11-29 | sonnet | beaucoup | 9,00 |')).length, 0);
  // Sans contrat (plafonds null), rien n'est jugé.
  assert.deepEqual(controlerCarte({ nom: 'c.map.md', texte: COUT(fille), transition: true }).erreurs, []);
});

test('la clé de `## Dépassements` est le libellé : de deux filles du même jour au plafond, seule celle sans sa ligne est refusée (A-275 (2))', () => {
  const trois = '| fille | 3 | fille 3 du 2026-11-29 | sonnet | 410 k | 4,10 |';
  const quatre = '| fille | 4 | fille 4 du 2026-11-29 | sonnet | 420 k | 4,20 |';
  const refus = juger(COUT(trois, quatre) + DEPASSEMENTS('| fille 3 du 2026-11-29 | 3 | 410 k | accepté | 2026-11-29 |'));
  assert.equal(refus.length, 1);
  assert.match(refus[0].message, /session « fille 4 du 2026-11-29 » \(fille\) : contexte 420000 tokens ≥ plafond 400000, sans ligne dans `## Dépassements` sous ce libellé/);
  assert.equal(refus[0].ligne, COUT(trois, quatre).split('\n').indexOf(quatre) + 1);
  // La clé est une égalité de cellules : chaque fille couverte par sa propre ligne, le même jour n'en confond aucune.
  assert.deepEqual(juger(COUT(trois, quatre) + DEPASSEMENTS('| fille 3 du 2026-11-29 | 3 | 410 k | accepté | 2026-11-29 |', '| fille 4 du 2026-11-29 | 4 | 420 k | accepté | 2026-11-29 |')), []);
});

test('le contexte se lit en milliers (`174 k`), une cellule vide ou à relever n\'est pas jugée, une autre forme est une erreur', () => {
  assert.equal(contexteEnTokens('174 k'), 174000);
  assert.equal(contexteEnTokens('726 k (compactée)'), 726000);
  assert.equal(contexteEnTokens('121 835'), 121835);
  assert.equal(contexteEnTokens('174k'), 174000);
  for (const vu of ['beaucoup', '1,5 M', '12 k k', '-3']) assert.equal(contexteEnTokens(vu), null, vu);
  for (const cellule of ['', '—', 'à relever', '{{tokens}}'])
    assert.deepEqual(juger(COUT(`| fille | t | fille t du 2026-11-29 | sonnet | ${cellule} | — |`)), [], cellule);
  const erreur = juger(COUT('| fille | t | fille t du 2026-11-29 | sonnet | beaucoup | 2,20 |'));
  assert.equal(erreur.length, 1);
  assert.match(erreur[0].message, /« Contexte max » « beaucoup » illisible/);
  assert.equal(juger(COUT('| capitaine | t | capitaine t du 2026-11-29 | sonnet | beaucoup | 2,20 |')).length, 0);
  assert.equal(juger(COUT('| fille | t | fille t du 2026-11-29 | sonnet | 726 k (compactée) | 2,20 |')).length, 1);
});

test('une carte gelée d\'avant les rôles n\'est pas jugée sur ses dépassements', () => {
  const ancienne = `${FICHE('Architecte: architecte demo du 2026-11-29\nConducteur: conducteur socle du 2026-11-28\n')}\n## Coût\n\n| Rôle | Ticket | Session | Modèle | Contexte max | Coût $ |\n| --- | --- | --- | --- | --- | --- |\n| conducteur | t | conducteur t du 2026-11-29 | opus | 726 k (compactée) | 30,72 |\n`;
  assert.deepEqual(juger(ancienne, { ficheGelee: true }), []);
  assert.equal(juger(ancienne).filter((e) => /Dépassements/.test(e.message)).length, 1);
});

test('plafonds : contrat absent → aucun ; sans clé → défauts ; mal formée → le gate échoue fermé', () => {
  assert.equal(lirePlafonds(null), null);
  assert.deepEqual(lirePlafonds('{}'), PLAFONDS);
  assert.deepEqual(lirePlafonds('{"plafonds":{"contexteFille":5}}'), { ...PLAFONDS, contexteFille: 5 });
  // `coutFille`, seuil abandonné : un contrat déjà posé le porte encore, il est ignoré quelle que soit sa valeur.
  assert.deepEqual(lirePlafonds('{"plafonds":{"coutFille":20,"contextePilote":9}}'), { ...PLAFONDS, contextePilote: 9 });
  assert.deepEqual(lirePlafonds('{"plafonds":{"coutFille":"vingt"}}'), PLAFONDS);
  assert.throws(() => lirePlafonds('{ pas du json'), /illisible/);
  assert.throws(() => lirePlafonds('{"plafonds":3}'), /objet/);
  assert.throws(() => lirePlafonds('{"plafonds":{"contexteFille":"400000"}}'), /contexteFille/);
  assert.throws(() => lirePlafonds('{"plafonds":{"coutFile":20}}'), /inconnu/);
});

test('le coût d’une fille ne se juge plus ici : une cellule illisible relève de `couts.mjs --verify`, pas des plafonds', () => {
  assert.deepEqual(juger(COUT('| fille | t | fille t du 2026-11-29 | sonnet | 100 k | 25 $ |')), []);
});

// ── Lot 5c : le gate en régime 8 ───────────────────────────────────────────────────────────────────────────────
test('lot 5c, régime 8 : `Label: contre-revue` n’est plus exigé ; un ticket ouvert qui cite une règle haute porte `Relecture: double`', async () => {
  const { ecartsRelectureDouble } = await module('verify/tickets-regles.mjs');
  const pret = (label, regles = '', relecture = '') =>
    `# x\n\nStatus: ready-for-agent\nType: task\nModèle: sonnet\nFichiers chauds: \`apps/auth/a.ts\`\n${label}${regles}${relecture}\n## Où\n\n- a\n\n## Décisions\n\n- b\n\n## Surfaces\n\n| Surface | Preuve |\n| --- | --- |\n| c | \`c.test.ts\` |\n\n## Vérification\n\n- d\n`;
  assert.equal(ecartsFormatPret(pret(''), ['apps/auth/**']).length, 1, 'régime 7 : exigé');
  assert.deepEqual(ecartsFormatPret(pret(''), ['apps/auth/**'], { regime: 8 }), [], 'régime 8 : plus exigé');
  const niveauDe = (id) => (id === 'RULE_ALL_SOC-1' ? 'high' : id === 'RULE_ALL_SOC-2' ? 'medium' : id === 'RULE_ALL_SOC-3' ? { illisible: 'ligne 2 : x' } : null);
  const nom = 'SPEC_ALL_SOC-1-socle.01.issue.md';
  const existe = () => true;
  const regleExiste = () => true;
  const erreurs = (texte, regime = 8) => controlerTicket({ nom, texte, existe, regleExiste, regime, niveauDe }).erreurs.map((e) => e.message);
  assert.deepEqual(erreurs(pret('', 'Règles: RULE_ALL_SOC-1\n')), ['régime 8 : ligne `Relecture: double` absente alors que le ticket cite RULE_ALL_SOC-1, règle de criticité haute (deux relectures indépendantes, A-90)']);
  assert.deepEqual(erreurs(pret('', 'Règles: RULE_ALL_SOC-1\n'), 7), [], 'régime 7 : jamais exigée');
  assert.deepEqual(erreurs(pret('', 'Règles: RULE_ALL_SOC-1\n', 'Relecture: double\n')), []);
  assert.deepEqual(erreurs(pret('', 'Règles: RULE_ALL_SOC-2\n')), [], 'moyenne');
  assert.deepEqual(erreurs(pret('', 'Règles: —\n')), []);
  // `Prouve:` (A-262) : une règle haute prouvée, sans être réalisée, exige la même ligne.
  const HAUTE_ABSENTE = ['régime 8 : ligne `Relecture: double` absente alors que le ticket cite RULE_ALL_SOC-1, règle de criticité haute (deux relectures indépendantes, A-90)'];
  assert.deepEqual(erreurs(pret('', 'Prouve: RULE_ALL_SOC-1\n')), HAUTE_ABSENTE, 'Prouve: haute, refusée');
  // Sans ligne `Règles:`, l'écart se pose sur la ligne `Prouve:` (la 7e), pas sur la première ligne du fichier.
  assert.deepEqual(controlerTicket({ nom, texte: pret('', 'Prouve: RULE_ALL_SOC-1\n'), existe, regleExiste, regime: 8, niveauDe }).erreurs.map((e) => e.ligne), [7], 'ligne de `Prouve:`');
  assert.deepEqual(erreurs(pret('', 'Règles: RULE_ALL_SOC-2\nProuve: RULE_ALL_SOC-1\n')), HAUTE_ABSENTE, 'Règles: moyenne, Prouve: haute');
  assert.deepEqual(erreurs(pret('', 'Prouve: RULE_ALL_SOC-1\n'), 7), [], 'Prouve: en régime 7');
  assert.deepEqual(erreurs(pret('', 'Prouve: RULE_ALL_SOC-1\n', 'Relecture: double\n')), [], 'Prouve: avec la ligne');
  assert.deepEqual(erreurs(pret('', 'Prouve: RULE_ALL_SOC-2\n')), [], 'Prouve: moyenne');
  for (const status of ['Fait — PR #12', 'wontfix']) assert.deepEqual(erreurs(pret('', 'Prouve: RULE_ALL_SOC-1\n').replace('ready-for-agent', status)), [], `Prouve:, ${status}`);
  assert.match(erreurs(pret('', 'Règles: RULE_ALL_SOC-3\n'))[0], /la criticité de RULE_ALL_SOC-3 ne se lit pas \(ligne 2 : x\) : lue comme haute/);
  for (const status of ['Fait — PR #12', 'wontfix'])
    assert.deepEqual(erreurs(pret('', 'Règles: RULE_ALL_SOC-1\n').replace('ready-for-agent', status)), [], `${status} : fermé`);
  assert.deepEqual(ecartsRelectureDouble({ status: 'needs-triage', valeursRegles: ['`RULE_ALL_SOC-1`, RULE_ALL_SOC-2'], relecture: false, niveauDe }).length, 1);
  // Un ticket gelé dans la dette (format « prêt » dispensé) n'en est pas dispensé (A-185, point 5).
  const gele = controlerTicket({ nom, texte: pret('', 'Règles: RULE_ALL_SOC-1\n'), existe, regleExiste, regime: 8, niveauDe, gele: true }).erreurs.map((e) => e.message);
  assert.deepEqual(gele, ['régime 8 : ligne `Relecture: double` absente alors que le ticket cite RULE_ALL_SOC-1, règle de criticité haute (deux relectures indépendantes, A-90)'], 'gelé : exigée quand même');
});

// ── K3 de la preuve suffisante : la ligne `Prouve:`, la criticité et les cas des règles citées ─────────────────────
const K3_NOM = 'SPEC_ALL_SOC-1-socle.07.issue.md';
// Chaque ligne de surfaces reçoit une colonne « Preuve » qui nomme un test : ces bancs jugent la preuve suffisante, pas
// la preuve de chaque comportement (bancs de la fin du fichier).
const avecPreuve = (surfaces) => `| Surface | Cas | Preuve |\n| --- | --- | --- |\n${surfaces.replace(/^(\|.*\|)$/gm, '$1 `a.test.ts` |')}`;
const k3 = ({ regles = '', prouve = '', surfaces = '| surface | preuve |\n', status = 'ready-for-agent' } = {}) =>
  `# x\n\nStatus: ${status}\nType: task\n${regles}${prouve}Modèle: sonnet\nFichiers chauds: —\n\n## Où\n\n- a\n\n## Décisions\n\n- b\n\n## Surfaces\n\n${avecPreuve(surfaces)}\n## Vérification\n\n- d\n`;
const K3_INDEX = {
  'RULE_ALL_SOC-1': { criticite: 'medium', cas: ['nominal', 'lien-expire'], close: false },
  'RULE_ALL_SOC-2': { criticite: null, cas: ['nominal'], close: false },
  'RULE_ALL_SOC-3': { criticite: 'high', cas: [], close: false },
  'RULE_ALL_SOC-4': { criticite: null, cas: [], close: true },
};
const suffisance = (mode) => ({ mode, regle: (id) => K3_INDEX[id] ?? null });
const k3Juger = (texte, s = null) => {
  const r = controlerTicket({ nom: K3_NOM, texte, existe, regleExiste: (id) => /^RULE_ALL_SOC-[1-5]$/.test(id), suffisance: s });
  return { erreurs: r.erreurs.map((e) => e.message), avertissements: r.avertissements.map((e) => e.message) };
};
const TOUS_LES_CAS = '| nominal | `a.spec.ts` « [RULE_ALL_SOC-1#nominal] … » |\n| lien expiré | [RULE_ALL_SOC-1#lien-expire] porté par .08 |\n';

test('K3 : la ligne Prouve: se lit comme Règles: (identifiant complet, registre, contexte), et jamais pour une règle de Règles:', () => {
  assert.deepEqual(k3Juger(k3({ prouve: 'Prouve: RULE_ALL_SOC-1, `RULE_ALL_SOC-2`\n' })).erreurs, []);
  assert.deepEqual(k3Juger(k3({ prouve: '- **Prouve:** RULE_ALL_SOC-1\n' })).erreurs, [], 'les formes de Règles: : puce, gras');
  assert.deepEqual(k3Juger(k3({ prouve: 'Prouve: LIC-3, RULE_ALL_SOC-9\n' })).erreurs, [
    "Prouve cite « LIC-3 », qui n'est pas un identifiant de règle complet (`RULE_<CTX>_<TRI>-<n>`, `RULE_ALL_LIC-3`) ; rien d'autre sur la ligne",
    'Prouve cite RULE_ALL_SOC-9, absente du registre (docs/metier/regles/all/RULE_ALL_SOC-9.md)',
  ]);
  assert.deepEqual(k3Juger(k3({ prouve: 'Prouve: RULE_NORD_SOC-1\n' })).erreurs, ['Prouve cite RULE_NORD_SOC-1, du contexte NORD : un ticket du contexte ALL ne cite que des règles de ALL']);
  assert.deepEqual(k3Juger(k3({ prouve: 'Prouve:\n' })).erreurs, ['ligne `Prouve:` vide : citer au moins une règle, ou retirer la ligne']);
  assert.deepEqual(k3Juger(k3({ prouve: 'Prouve: —\n' })).erreurs, ["Prouve: — ne dit rien : citer les règles que le ticket prouve sans les réaliser, ou retirer la ligne"]);
  assert.deepEqual(k3Juger(k3({ regles: 'Règles: RULE_ALL_SOC-1, RULE_ALL_SOC-3\n', prouve: 'Prouve: RULE_ALL_SOC-2, RULE_ALL_SOC-1\n' })).erreurs, [
    "RULE_ALL_SOC-1 est sur `Règles:` et sur `Prouve:` : une règle que le ticket réalise va sur `Règles:` seule ; `Prouve:` nomme celles qu'il prouve sans les réaliser",
  ]);
  assert.deepEqual(k3Juger(k3({ prouve: 'Prouve: RULE_ALL_SOC-9\n', status: 'needs-triage' })).erreurs, ['Prouve cite RULE_ALL_SOC-9, absente du registre (docs/metier/regles/all/RULE_ALL_SOC-9.md)'], 'quel que soit le statut, comme Règles:');
  assert.deepEqual(k3Juger('# x\n\nStatus: needs-triage\nType: task\n\n## Le besoin\n\nProuve: RULE_ALL_SOC-9\n').erreurs, [], 'dans le corps, la ligne ne se lit pas');
});

test("K3 : sans index au pivot 3, rien ; en observe, un avertissement ; en enforce, un refus, pour une règle sans criticité, sans cas ou absente de l'index", () => {
  const sansCriticite = k3({ regles: 'Règles: RULE_ALL_SOC-2\n', surfaces: '| nominal | [RULE_ALL_SOC-2#nominal] |\n' });
  assert.deepEqual(k3Juger(sansCriticite), { erreurs: [], avertissements: [] }, 'sans index au pivot 3 : rien, le régime de main');
  const attendu = "ready-for-agent : preuve suffisante (MODE) : RULE_ALL_SOC-2 n'a pas de criticité dans l'index (« à classer ») : la classer par le skill criticite (/maj-skills:criticite) avant de lancer le ticket";
  assert.deepEqual(k3Juger(sansCriticite, suffisance('observe')), { erreurs: [], avertissements: [attendu.replace('MODE', 'observe')] });
  assert.deepEqual(k3Juger(sansCriticite, suffisance('enforce')), { erreurs: [attendu.replace('MODE', 'enforce')], avertissements: [] });
  const deuxLignes = k3({ regles: 'Règles: RULE_ALL_SOC-2\nRègles: RULE_ALL_SOC-2\n', surfaces: '| nominal | [RULE_ALL_SOC-2#nominal] |\n' });
  assert.deepEqual(k3Juger(deuxLignes, suffisance('observe')).avertissements, [attendu.replace('MODE', 'observe')], 'une règle citée sur deux lignes se juge une fois');
  assert.deepEqual(k3Juger(k3({ prouve: 'Prouve: RULE_ALL_SOC-3\n' }), suffisance('enforce')).erreurs, [
    "ready-for-agent : preuve suffisante (enforce) : RULE_ALL_SOC-3 ne déclare aucun cas attendu dans l'index : les écrire par le skill criticite (/maj-skills:criticite) avant de lancer le ticket",
  ], 'Prouve: se juge comme Règles:');
  assert.deepEqual(k3Juger(k3({ regles: 'Règles: RULE_ALL_SOC-5\n' }), suffisance('enforce')).erreurs, [
    "ready-for-agent : preuve suffisante (enforce) : RULE_ALL_SOC-5 est absente de l'index anchorpost/anchorpost.json : régénérer l'index (la commande que nomme scripts/docs/index-generes.json), puis classer la règle par le skill criticite",
  ]);
  assert.deepEqual(k3Juger(k3({ regles: 'Règles: RULE_ALL_SOC-4\n' }), suffisance('enforce')).erreurs, [], 'une règle rejetée ou obsolète ne se juge pas');
  assert.deepEqual(k3Juger(k3({ regles: 'Règles: —\n' }), suffisance('enforce')).erreurs, [], 'Règles: — : aucune règle');
  assert.deepEqual(k3Juger(k3({ regles: 'Règles: RULE_ALL_SOC-9\n' }), suffisance('enforce')).erreurs, ['Règles cite RULE_ALL_SOC-9, absente du registre (docs/metier/regles/all/RULE_ALL_SOC-9.md)'], 'absente du registre : le refus du registre seul');
  for (const status of ['needs-triage', 'en cours — feat/x', 'Fait — PR #3'])
    assert.deepEqual(k3Juger(k3({ regles: 'Règles: RULE_ALL_SOC-2\n', status }), suffisance('enforce')).erreurs, [], `${status} : pas prêt, pas jugé`);
  const gele = controlerTicket({ nom: K3_NOM, texte: sansCriticite, existe, regleExiste: () => true, suffisance: suffisance('enforce'), gele: true });
  assert.deepEqual([gele.erreurs, gele.avertissements], [[], []], 'un ticket prêt gelé dans la dette ne se juge pas, comme le format');
});

test('K3 : `## Surfaces` nomme chaque cas attendu des règles citées, `RULE_…#<cas>`, où que ce soit dans la section', () => {
  const sans = k3({ regles: 'Règles: RULE_ALL_SOC-1\n', surfaces: '| nominal | [RULE_ALL_SOC-1#nominal] |\n' });
  assert.deepEqual(k3Juger(sans, suffisance('enforce')).erreurs, [
    'ready-for-agent : preuve suffisante (enforce) : `## Surfaces` ne nomme pas le cas RULE_ALL_SOC-1#lien-expire : une ligne par cas attendu des règles citées, avec la preuve qui le portera, ou le ticket qui la portera',
  ]);
  assert.deepEqual(k3Juger(k3({ regles: 'Règles: RULE_ALL_SOC-1\n', surfaces: TOUS_LES_CAS }), suffisance('enforce')), { erreurs: [], avertissements: [] });
  const voisin = k3({ regles: 'Règles: RULE_ALL_SOC-1\n', surfaces: '| a | RULE_ALL_SOC-1#nominal-bis, RULE_ALL_SOC-10#lien-expire |\n' });
  assert.equal(k3Juger(voisin, suffisance('enforce')).erreurs.length, 2, 'un cas voisin ou une règle voisine ne nomme pas le cas');
  const ailleurs = `${k3({ regles: 'Règles: RULE_ALL_SOC-1\n' })}\n## Comments\n\n${TOUS_LES_CAS}`;
  assert.equal(k3Juger(ailleurs, suffisance('enforce')).erreurs.length, 2, 'hors de `## Surfaces`, un cas ne compte pas');
});

// Contre-relecture de la PR 155 : la décision 1 du ticket 84 lit `Prouve:` sous les formes de `Règles:` ; le banc
// d'au-dessus n'y citait qu'une règle valide, qui ne dit rien qu'elle soit lue ou non.
test('K3 : la ligne Prouve: se lit et se juge sous chacune des formes de Règles: (`X:`, `**X:**`, `- X:`, `* X:`)', () => {
  for (const ligne of ['Prouve: RULE_ALL_SOC-9', '**Prouve:** RULE_ALL_SOC-9', '- Prouve: RULE_ALL_SOC-9', '* **Prouve:** RULE_ALL_SOC-9', 'prouve: RULE_ALL_SOC-9'])
    assert.deepEqual(k3Juger(k3({ prouve: `${ligne}\n` })).erreurs, ['Prouve cite RULE_ALL_SOC-9, absente du registre (docs/metier/regles/all/RULE_ALL_SOC-9.md)'], ligne);
});

// Mesure du ticket prêt : chaque comportement attendu dit le test qui le prouve, avant le code.
const surfaces = (lignes, status = 'ready-for-agent') =>
  `# x\n\nStatus: ${status}\nType: task\nModèle: sonnet\nFichiers chauds: —\n\n## Où\n\n- a\n\n## Décisions\n\n- b\n\n## Surfaces\n\n| Surface | Preuve |\n| ------- | ------ |\n${lignes}\n## Vérification\n\n- d\n`;
const erreursDe = (texte, options = {}) => controlerTicket({ nom: NOM, texte, existe, ...options }).erreurs;

test('ticket prêt : un comportement dont la preuve nomme un fichier de test, ou le titre exact d’un test, passe', () => {
  for (const preuve of ['`apps/api/src/licence.spec.ts`', '« refuse une licence expirée »', '"refuse une licence expirée"', '`e2e/licence.e2e-spec.ts` « parcours complet », couvre `src/licence.ts`'])
    assert.deepEqual(erreursDe(surfaces(`| licence | ${preuve} |\n`)), [], preuve);
});

test('ticket prêt : un comportement sans test qui le prouve est refusé ; le message nomme le comportement, à sa ligne', () => {
  const texte = surfaces('| licence expirée | `apps/api/src/licence.spec.ts` |\n| export CSV | à écrire |\n| écran | `apps/web/src/ecran.tsx` |\n| vide |  |\n');
  const r = erreursDe(texte);
  assert.equal(r.length, 3, JSON.stringify(r));
  const lignes = texte.split('\n');
  for (const [e, comportement] of r.map((e, k) => [e, ['export CSV', 'écran', 'vide'][k]])) {
    assert.match(e.message, new RegExp(`^ready-for-agent : le comportement « ${comportement} » n'indique pas le test qui le prouve`));
    assert.ok(lignes[e.ligne - 1].startsWith(`| ${comportement} `), `ligne ${e.ligne} : ${lignes[e.ligne - 1]}`);
  }
});

test('ticket prêt : `sans test : <raison>` est l’exception écrite ; sans raison, elle est refusée ; jamais implicite', () => {
  assert.deepEqual(erreursDe(surfaces('| rendu imprimé | sans test : vérifié à la main par le produit sur l’environnement d’essai |\n')), []);
  assert.deepEqual(erreursDe(surfaces('| [RULE_ALL_LIC-3#expire] | Sans test : prouvé par SPEC_ALL_SOC-1.05, qui porte le test |\n')), []);
  for (const vide of ['sans test :', 'sans test : —', 'sans test:  ...'])
    assert.match(erreursDe(surfaces(`| rendu | ${vide} |\n`))[0]?.message ?? '', /« rendu » porte `sans test :` sans raison/, vide);
  assert.match(erreursDe(surfaces('| rendu | manuel |\n'))[0]?.message ?? '', /« rendu » n'indique pas le test/, 'aucune exception par défaut');
});

test('ticket prêt : `## Surfaces` sans tableau à colonne « Preuve », ou sans aucun comportement, est refusé', () => {
  const sansTableau = surfaces('').replace(/\| Surface \| Preuve \|\n\| -+ \| -+ \|\n/, '- une surface\n');
  assert.match(erreursDe(sansTableau).map((e) => e.message).join('\n'), /`## Surfaces` sans tableau à colonne « Preuve »/);
  assert.match(erreursDe(surfaces('')).map((e) => e.message).join('\n'), /`## Surfaces` ne liste aucun comportement/);
});

test('les preuves des comportements ne se jugent que sur un ticket prêt : needs-triage, needs-info, en cours et gelé dans la dette passent', () => {
  const sansPreuve = '| export CSV | à écrire |\n';
  for (const status of ['needs-triage', 'needs-info', 'en cours — feat/x', 'Fait — PR #3']) assert.deepEqual(erreursDe(surfaces(sansPreuve, status)), [], status);
  assert.deepEqual(erreursDe(surfaces(sansPreuve), { gele: true }), [], 'un ticket prêt d’avant le gate, gelé dans la dette');
  assert.equal(ecartsPreuvesDesSurfaces(surfaces(sansPreuve).split('\n')).length, 1);
});
