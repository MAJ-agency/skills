import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir as tmpdirDuBanc } from 'node:os';
import { after, test } from 'node:test';
import { ENV, depotJouet, dossierDuPaquet, lierLePaquet, script } from '../docs/depot-jouet.mjs';

// Chaque dossier créé par le banc est retiré à la fin (A-258).
const DOSSIERS = [];
after(() => {
  for (const d of DOSSIERS) rmSync(d, { recursive: true, force: true });
});

const SCRIPT = script('verify/tickets.mjs');
const DETTE = {
  'scripts/verify/tickets-dette.json': '{"tickets":[],"cartes":[],"identifiants":[]}\n',
  'docs/agents/issue-tracker.md': '# Suivi\n\n## Réserver un ticket (sessions parallèles)\n\n## Un ticket prêt pour agent\n\n## Archivage\n',
  'docs/agents/triage-labels.md': '`en cours — <branche>` · `Fait — PR #<n>`\n',
};
const lancer = (d, ...args) => spawnSync(process.execPath, [SCRIPT, ...args], { cwd: d.travail, env: { ...ENV, PATH: d.bin, PROJET_RACINE: d.travail }, encoding: 'utf8' });

test('un dépôt conforme passe, un Status hors vocabulaire échoue avec le chemin et la ligne', () => {
  const ok = depotJouet({ fichiers: { ...DETTE, 'docs/features/socle/all/SPEC_ALL_SOC-1-socle.spec.md': '# s\n', 'docs/features/socle/all/issues/SPEC_ALL_SOC-1-socle.01.issue.md': '# x\n\nStatus: needs-triage\nType: task\n' } });
  const r = lancer(ok);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /tickets : OK — 1 tickets/);
  const ko = depotJouet({ fichiers: { ...DETTE, 'docs/features/socle/all/issues/SPEC_ALL_SOC-1-socle.01.issue.md': '# x\n\nStatus: À faire\n' } });
  const r2 = lancer(ko);
  assert.equal(r2.status, 1);
  assert.match(r2.stderr, /SPEC_ALL_SOC-1-socle\.01\.issue\.md:3 : Status « À faire » hors vocabulaire/);
});

test('un identifiant porté par deux specs est refusé, avec la commande next-id à trois segments', () => {
  const d = depotJouet({
    fichiers: {
      ...DETTE,
      'docs/features/socle/all/SPEC_ALL_SOC-1-socle.spec.md': '# s\n',
      'docs/features/autre/all/SPEC_ALL_SOC-1-autre.spec.md': '# a\n',
      'docs/features/autre/nord/SPEC_NORD_SOC-1-autre.spec.md': '# un autre contexte : un autre identifiant\n',
    },
  });
  const r = lancer(d);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /tickets : 1 écart\(s\)/);
  assert.match(r.stderr, /SPEC_ALL_SOC-1 : identifiant porté par plusieurs specs .* `node scripts\/docs\/next-id\.mjs SPEC ALL SOC`/);
});

const PRET_SENSIBLE = (label) =>
  `# x\n\nStatus: ready-for-agent\nType: task\nModèle: sonnet\nFichiers chauds: \`apps/api/src/infrastructure/auth/jwt.ts\`\n${label}\n## Où\n\n- a\n\n## Décisions\n\n- b\n\n## Surfaces\n\n| Surface | Preuve |\n| --- | --- |\n| c | \`c.test.ts\` |\n\n## Vérification\n\n- d\n`;
const CHAINE = { '.claude/chaine.json': '{"cheminsSensibles":["apps/api/src/**/auth/**"]}\n' };

test("un ticket prêt dont `Fichiers chauds` touche `cheminsSensibles` sans `Label: contre-revue` est refusé ; avec, ou avec l'ancienne valeur, il passe", () => {
  const ko = depotJouet({ fichiers: { ...DETTE, ...CHAINE, 'docs/features/socle/all/issues/SPEC_ALL_SOC-1-socle.01.issue.md': PRET_SENSIBLE('') } });
  const r = lancer(ko);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /SPEC_ALL_SOC-1-socle\.01\.issue\.md:3 : ready-for-agent : ligne `Label: contre-revue` absente : `Fichiers chauds` touche `apps\/api\/src\/infrastructure\/auth\/jwt\.ts`/);
  for (const label of ['Label: contre-revue\n', 'Label: architecte\n']) {
    const ok = depotJouet({ fichiers: { ...DETTE, ...CHAINE, 'docs/features/socle/all/issues/SPEC_ALL_SOC-1-socle.01.issue.md': PRET_SENSIBLE(label) } });
    const r2 = lancer(ok);
    assert.equal(r2.status, 0, `${label}${r2.stderr}`);
  }
});

test('un `.claude/chaine.json` illisible fait sortir le gate en erreur, au lieu de cesser d\'exiger', () => {
  const d = depotJouet({ fichiers: { ...DETTE, '.claude/chaine.json': '{ cassé', 'docs/features/socle/all/issues/SPEC_ALL_SOC-1-socle.01.issue.md': '# x\n\nStatus: needs-triage\n' } });
  const r = lancer(d);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /tickets : \.claude\/chaine\.json illisible/);
});

const REGISTRE = {
  'docs/metier/regles/all/RULE_ALL_LIC-3.md': '---\nid: RULE_ALL_LIC-3\n---\n',
  'docs/metier/regles/nord/RULE_NORD_LIC-05.md': '---\nid: RULE_NORD_LIC-05\n---\n',
  'docs/metier/regles/all/RULE_NORD_LIC-7.md': '---\nhors du dossier de son contexte : pas au registre\n---\n',
  // Ces titres s'écrivent en deux morceaux : ce banc est posé dans des projets, où `maj-preuves` les lirait comme des preuves.
  'apps/api/src/licence.spec.ts': "describe('licence', () => {\n  it('[" + "RULE_NORD_LIC-05] refuse une licence expirée', () => {});\n  it.skip('accepte un mineur', () => {});\n});\n",
};
const NORD = 'docs/features/structures/nord/issues/SPEC_NORD_STR-6-structures.01.issue.md';
const DEFAUT_FAIT = (regles, titre) =>
  `# Défaut\n\nStatus: Fait — PR #12\nType: défaut\nRègles: ${regles}\n\n## Surfaces\n\n| Surface | Preuve |\n| --- | --- |\n| licence | \`apps/api/src/licence.spec.ts\` « ${titre} » |\n`;

test('gate complet : un défaut Fait du contexte NORD, ses deux règles au registre et son test actif passent', () => {
  const d = depotJouet({ fichiers: { ...DETTE, ...REGISTRE, [NORD]: DEFAUT_FAIT('RULE_ALL_LIC-3, `RULE_NORD_LIC-05`', '[RULE_NORD_LIC-05] refuse une licence expirée') } });
  const r = lancer(d);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /tickets : OK — 1 tickets/);
});

test('gate complet : test désactivé, règle hors registre ou d’un autre contexte, Type absent sont refusés, chacun nommé', () => {
  const d = depotJouet({
    fichiers: {
      ...DETTE,
      ...REGISTRE,
      [NORD]: DEFAUT_FAIT('RULE_NORD_LIC-7', 'accepte un mineur'),
      'docs/features/socle/all/issues/SPEC_ALL_SOC-1-socle.01.issue.md': '# x\n\nStatus: needs-triage\nType: task\nRègles: RULE_NORD_LIC-05\n',
      'docs/features/socle/all/issues/SPEC_ALL_SOC-1-socle.02.issue.md': '# x\n\nStatus: needs-triage\n',
    },
  });
  const r = lancer(d);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /tickets : 4 écart\(s\)/);
  assert.match(r.stderr, /SPEC_NORD_STR-6-structures\.01\.issue\.md:5 : Règles cite RULE_NORD_LIC-7, absente du registre \(docs\/metier\/regles\/nord\/RULE_NORD_LIC-7\.md\)/);
  assert.match(r.stderr, /SPEC_NORD_STR-6-structures\.01\.issue\.md:4 : défaut Fait : le test « accepte un mineur » de `apps\/api\/src\/licence\.spec\.ts` est désactivé/);
  assert.match(r.stderr, /SPEC_ALL_SOC-1-socle\.01\.issue\.md:5 : Règles cite RULE_NORD_LIC-05, du contexte NORD : un ticket du contexte ALL ne cite que des règles de ALL/);
  assert.match(r.stderr, /SPEC_ALL_SOC-1-socle\.02\.issue\.md:1 : ligne `Type:` absente/);
});

test('dette `types` : gelée une fois par --geler-types, jamais agrandie, élaguée quand le ticket reçoit son Type', () => {
  const ancien = 'docs/features/socle/all/issues/SPEC_ALL_SOC-1-socle.01.issue.md';
  const d = depotJouet({ fichiers: { ...DETTE, [ancien]: '# x\n\nStatus: needs-triage\n' } });
  assert.equal(lancer(d).status, 1);
  const gel = lancer(d, '--geler-types');
  assert.equal(gel.status, 0, gel.stderr);
  assert.deepEqual(JSON.parse(readFileSync(join(d.travail, 'scripts/verify/tickets-dette.json'), 'utf8')).types, [ancien]);
  const r = lancer(d);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /1 sans Type: gelé\(s\)/);
  const encore = lancer(d, '--geler-types');
  assert.equal(encore.status, 1);
  assert.match(encore.stderr, /dette `types` est déjà gelée/);
  const nouveau = 'docs/features/socle/all/issues/SPEC_ALL_SOC-1-socle.02.issue.md';
  writeFileSync(join(d.travail, nouveau), '# x\n\nStatus: needs-triage\n');
  d.git('add', '-A');
  const r2 = lancer(d);
  assert.equal(r2.status, 1);
  assert.match(r2.stderr, /SPEC_ALL_SOC-1-socle\.02\.issue\.md:1 : ligne `Type:` absente/);
  writeFileSync(join(d.travail, nouveau), '# x\n\nStatus: needs-triage\nType: task\n');
  writeFileSync(join(d.travail, ancien), '# x\n\nStatus: needs-triage\nType: research\n');
  const r3 = lancer(d);
  assert.equal(r3.status, 0, r3.stderr);
  assert.match(r3.stdout, /1 entrée\(s\) éteinte\(s\)/);
  lancer(d, '--elaguer');
  assert.deepEqual(JSON.parse(readFileSync(join(d.travail, 'scripts/verify/tickets-dette.json'), 'utf8')).types, []);
});

const FICHE_CARTE = (lignes) => `# Carte\n\nSujet: sujet/socle\n\n## Fiche\n\nPhase: 2-decoupage\n${lignes}`;

test('dette des fiches : gelée une fois, jamais agrandie, élaguée quand la carte nomme son responsable et son conducteur', () => {
  const ancienne = 'docs/features/socle/all/SPEC_ALL_SOC-1-socle.map.md';
  const d = depotJouet({ fichiers: { ...DETTE, [ancienne]: FICHE_CARTE('Architecte: architecte demo du 2026-11-29\nConducteur: conducteur socle du 2026-11-28\n') } });
  const lireDette = () => JSON.parse(readFileSync(join(d.travail, 'scripts/verify/tickets-dette.json'), 'utf8'));
  const avant = lancer(d);
  assert.equal(avant.status, 1);
  assert.match(avant.stderr, /SPEC_ALL_SOC-1-socle\.map\.md:1 : carte SPEC_ALL_SOC-1-socle\.map\.md : `Responsable:` absent ou vide/);
  const gel = lancer(d, '--geler-fiches');
  assert.equal(gel.status, 0, gel.stderr);
  assert.deepEqual(lireDette().fiches, [ancienne]);
  const r = lancer(d);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /1 fiche\(s\) d'avant Responsable:\/Conducteur:/);
  const encore = lancer(d, '--geler-fiches');
  assert.equal(encore.status, 1);
  assert.match(encore.stderr, /dette `fiches` est déjà gelée/);
  // Gelée, la carte garde l'ancienne règle : `Architecte:` non vide.
  writeFileSync(join(d.travail, ancienne), FICHE_CARTE('Architecte:\n'));
  assert.match(lancer(d).stderr, /`Architecte:` absent ou vide/);
  // Une carte nouvelle n'entre jamais dans la dette.
  const nouvelle = 'docs/features/socle/all/SPEC_ALL_SOC-2-autre.map.md';
  writeFileSync(join(d.travail, ancienne), FICHE_CARTE('Architecte: architecte demo du 2026-11-29\n'));
  writeFileSync(join(d.travail, nouvelle), FICHE_CARTE('Architecte: architecte demo du 2026-11-29\n'));
  d.git('add', '-A');
  const r2 = lancer(d);
  assert.equal(r2.status, 1);
  assert.match(r2.stderr, /SPEC_ALL_SOC-2-autre\.map\.md:1 : carte SPEC_ALL_SOC-2-autre\.map\.md : `Responsable:` absent ou vide/);
  assert.doesNotMatch(r2.stderr, /SPEC_ALL_SOC-1-socle\.map\.md/);
  writeFileSync(join(d.travail, nouvelle), FICHE_CARTE('Responsable: Camille Martin\nConducteur: conducteur socle du 2026-11-29\n'));
  writeFileSync(join(d.travail, ancienne), FICHE_CARTE('Responsable: Camille Martin\nConducteur: conducteur socle du 2026-11-28\n'));
  const r3 = lancer(d);
  assert.equal(r3.status, 0, r3.stderr);
  assert.match(r3.stdout, /1 entrée\(s\) éteinte\(s\)/);
  lancer(d, '--elaguer');
  assert.deepEqual(lireDette().fiches, []);
});

test('scripts/docs/identifiants.mjs absent : sortie 2, la grammaire du socle nommée', async () => {
  const { tmpdir } = await import('node:os');
  const { dirname } = await import('node:path');
  const d = depotJouet();
  const hors = mkdtempSync(join(tmpdir(), 'tickets-sans-grammaire-'));
  DOSSIERS.push(hors);
  const sans = join(hors, 'scripts/verify');
  cpSync(dirname(SCRIPT), sans, { recursive: true });
  const r = spawnSync(process.execPath, [join(sans, 'tickets.mjs')], { cwd: d.travail, env: { ...ENV, PATH: d.bin, PROJET_RACINE: d.travail }, encoding: 'utf8' });
  assert.equal(r.status, 2, r.stderr);
  assert.match(r.stderr, /scripts\/docs\/identifiants\.mjs introuvable .*socle-monorepo/);
});

test('gate complet, en transition : une fille au-delà du plafond sans dépassement écrit est refusée, la carte et la session nommées', () => {
  const carte = 'docs/features/socle/all/SPEC_ALL_SOC-1-socle.map.md';
  const cout = (suite = '') =>
    `# Carte\n\nSujet: sujet/socle\n\n## Fiche\n\nPhase: 4-vague-1\nResponsable: Camille Martin\nConducteur: conducteur socle du 2026-11-28\n\n## Coût\n\n| Rôle | Ticket | Session | Modèle | Contexte max | Coût $ |\n| --- | --- | --- | --- | --- | --- |\n| fille | SPEC_ALL_SOC-1.01 | fille 3 du 2026-11-29 | sonnet | 410 k | 25,00 |\n${suite}`;
  const d = depotJouet({ fichiers: { ...DETTE, '.claude/chaine.json': '{"couts":{"transition":true}}\n', [carte]: cout() } });
  const r = lancer(d);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /SPEC_ALL_SOC-1-socle\.map\.md:\d+ : carte SPEC_ALL_SOC-1-socle\.map\.md : `## Coût`, session « fille 3 du 2026-11-29 » \(fille\) : contexte 410000 tokens ≥ plafond 400000/);
  writeFileSync(join(d.travail, carte), cout('\n## Dépassements\n\n| Session | Ticket | Mesure | Décision du produit | Date |\n| --- | --- | --- | --- | --- |\n| fille 3 du 2026-11-29 | SPEC_ALL_SOC-1.01 | 410 k | accepté | 2026-11-13 |\n'));
  d.git('add', '-A');
  const ok = lancer(d);
  assert.equal(ok.status, 0, ok.stderr);
  // Contrat mal formé : le gate échoue fermé ; sans contrat, aucun plafond.
  writeFileSync(join(d.travail, '.claude/chaine.json'), '{"plafonds":{"contexteFille":0}}\n');
  const mal = lancer(d);
  assert.equal(mal.status, 1);
  assert.match(mal.stderr, /plafonds\.contexteFille/);
  // Un contrat posé avant l'abandon du seuil de coût porte encore `coutFille` : il passe.
  writeFileSync(join(d.travail, '.claude/chaine.json'), '{"plafonds":{"coutFille":20},"couts":{"transition":true}}\n');
  assert.equal(lancer(d).status, 0);
  // Sans la clé de transition, la section restée dans la carte est refusée ; une clé mal formée aussi.
  writeFileSync(join(d.travail, '.claude/chaine.json'), '{}\n');
  const hors = lancer(d);
  assert.equal(hors.status, 1);
  assert.match(hors.stderr, /SPEC_ALL_SOC-1-socle\.map\.md:\d+ : la section `## Coût` porte encore des lignes, que l'index ne lit plus : .*migrer-couts\.mjs/);
  writeFileSync(join(d.travail, '.claude/chaine.json'), '{"couts":{"transition":"oui"}}\n');
  const cle = lancer(d);
  assert.equal(cle.status, 1);
  assert.match(cle.stderr, /`couts` doit être/);
});

test('gate complet : un fichier de docs/couts/ se juge avec la carte de son chantier (forme, ligne `Coûts:`, plafonds)', () => {
  const CARTE = 'docs/features/socle/all/SPEC_ALL_SOC-1-socle.map.md';
  const COUTS = 'docs/couts/socle.md';
  const carte = (suite = '') =>
    `# Carte\n\nSujet: sujet/socle\n\n## Fiche\n\nPhase: 4-vague-1\nResponsable: Camille Martin\nConducteur: conducteur socle du 2026-11-28\nCoûts: docs/couts/socle.md\n${suite}`;
  const couts = (...lignes) => `# Coûts : socle\n\nSujet: sujet/socle\n\n| Session | Rôle | Ticket | Tokens | Coût $ |\n| --- | --- | --- | --- | --- |\n${lignes.map((l) => `${l}\n`).join('')}`;
  const d = depotJouet({ fichiers: { ...DETTE, '.claude/chaine.json': '{}\n', [CARTE]: carte(), [COUTS]: couts('| fille 3 du 2026-11-29 | fille | SPEC_ALL_SOC-1.01 | 210 k | 5,00 |'), 'docs/couts/index.md': 'généré, jamais lu par le gate\n' } });
  const vert = lancer(d);
  assert.equal(vert.status, 0, vert.stderr);
  writeFileSync(join(d.travail, COUTS), couts('| session_01abc | fille | SPEC_ALL_SOC-1.01 | 210 k | 5 $ |'));
  const mal = lancer(d);
  assert.equal(mal.status, 1);
  assert.match(mal.stderr, /docs\/couts\/socle\.md:7 : session « session_01abc » : un identifiant/);
  assert.match(mal.stderr, /docs\/couts\/socle\.md:7 : coût illisible « 5 \$ »/);
  writeFileSync(join(d.travail, COUTS), couts('| fille 3 du 2026-11-29 | fille | SPEC_ALL_SOC-1.01 | 410 k | 25,00 |'));
  const plafond = lancer(d);
  assert.equal(plafond.status, 1);
  assert.match(plafond.stderr, /docs\/couts\/socle\.md:7 : carte .*, session « fille 3 du 2026-11-29 » \(fille\) : contexte 410000 tokens ≥ plafond 400000/);
  writeFileSync(join(d.travail, CARTE), carte('\n## Dépassements\n\n| Session | Ticket | Mesure | Décision du produit | Date |\n| --- | --- | --- | --- | --- |\n| fille 3 du 2026-11-29 | SPEC_ALL_SOC-1.01 | 410 k | accepté | 2026-11-30 |\n'));
  assert.equal(lancer(d).status, 0);
  d.git('rm', '-q', '--cached', COUTS);
  const absent = lancer(d);
  assert.equal(absent.status, 1);
  assert.match(absent.stderr, /`Coûts:` nomme docs\/couts\/socle\.md, absent des fichiers suivis/);
});

test('gate complet : `Sensibles:` ou `Relecture:` mal formée est refusée avec le chemin et la ligne ; bien formées, avec `Règles: —`, le ticket passe ; une carte `fini` sans `## Rétro`, avec une session de relecture, passe', () => {
  const ticket = 'docs/features/socle/all/issues/SPEC_ALL_SOC-1-socle.01.issue.md';
  const corps = (enTete) => `# x\n\nStatus: needs-triage\nType: task\n${enTete}`;
  const carte = 'docs/features/socle/all/SPEC_ALL_SOC-1-socle.map.md';
  const finie =
    '# Carte\n\nSujet: sujet/socle\n\n## Fiche\n\nPhase: fini\nResponsable: Camille Martin\nConducteur: conducteur socle du 2026-11-28\n\n## Coût\n\n| Rôle | Ticket | Session | Modèle | Contexte max | Coût $ |\n| --- | --- | --- | --- | --- | --- |\n| relecture | SPEC_ALL_SOC-1.01 | relecture PR 7 du 2026-11-29 | sonnet | 900 k | 2,00 |\n';
  const ok = depotJouet({ fichiers: { ...DETTE, '.claude/chaine.json': '{"couts":{"transition":true}}\n', [carte]: finie, [ticket]: corps('Sensibles: scripts/chaine/passer.sh, scripts/agent/** — accord de Camille Martin, 2026-11-18\nRelecture: double\nRègles: —\n') } });
  const r = lancer(ok);
  assert.equal(r.status, 0, r.stderr);
  const ko = depotJouet({ fichiers: { ...DETTE, [ticket]: corps('Sensibles: scripts/chaine/passer.sh\nRelecture: triple\n') } });
  const r2 = lancer(ko);
  assert.equal(r2.status, 1);
  assert.match(r2.stderr, /SPEC_ALL_SOC-1-socle\.01\.issue\.md:5 : Sensibles « scripts\/chaine\/passer\.sh » : attendu `—`, ou des chemins/);
  assert.match(r2.stderr, /SPEC_ALL_SOC-1-socle\.01\.issue\.md:6 : Relecture « triple » : seule valeur `double`/);
});

// Lot 5c : en régime 8, le gate lit la criticité des règles citées par les lecteurs de `double-relecture.mjs`, posé à
// `scripts/chaine/` avec la grammaire à `scripts/docs/` ; sans lui, il s'arrête en le disant.
test('régime 8, réglage `criticite` : sans `Label: contre-revue` un ticket prêt sensible passe ; un ticket ouvert qui cite une règle haute sans `Relecture: double` est refusé ; sans double-relecture.mjs, sortie 2', () => {
  // Posé dans un projet, à côté (scripts/chaine/, scripts/docs/) ; dans le plugin, dans les skills fusionner et socle-monorepo.
  const premier = (...chemins) => readFileSync(chemins.map((c) => new URL(c, import.meta.url)).find((u) => existsSync(u)), 'utf8');
  const OUTILS = {
    'scripts/chaine/double-relecture.mjs': premier('../chaine/double-relecture.mjs', '../../../../fusionner/scripts/double-relecture.mjs'),
    'scripts/docs/identifiants.mjs': premier('../docs/identifiants.mjs', '../../../../../monorepo/socle-monorepo/references/scripts/docs/identifiants.mjs'),
  };
  const REGLE = (niveau) => `---\nkey: RULE_ALL_SOC-1\ncriticality:\n  level: ${niveau}\n---\n# Règle\n`;
  const HUIT = { '.claude/chaine.json': '{"cheminsSensibles":["apps/api/src/**/auth/**"],"relecture":{"depuis":"2026-11-21T09:00:00Z","double":"criticite"}}\n' };
  const ticket = (relecture, ligne = 'Règles') => PRET_SENSIBLE('').replace('Type: task\n', `Type: task\n${ligne}: RULE_ALL_SOC-1\n${relecture}`);
  const depot = (niveau, relecture, outils = OUTILS, ligne = 'Règles') =>
    depotJouet({ fichiers: { ...DETTE, ...HUIT, ...outils, 'docs/metier/regles/all/RULE_ALL_SOC-1.md': REGLE(niveau), 'docs/features/socle/all/issues/SPEC_ALL_SOC-1-socle.01.issue.md': ticket(relecture, ligne) } });
  const ok = lancer(depot('medium', ''));
  assert.equal(ok.status, 0, ok.stderr);
  const haute = lancer(depot('high', ''));
  assert.equal(haute.status, 1, haute.stdout + haute.stderr);
  assert.match(haute.stderr, /SPEC_ALL_SOC-1-socle\.01\.issue\.md:\d+ : régime 8 : ligne `Relecture: double` absente alors que le ticket cite RULE_ALL_SOC-1, règle de criticité haute/);
  assert.doesNotMatch(haute.stderr, /Label: contre-revue/);
  const double = lancer(depot('high', 'Relecture: double\n'));
  assert.equal(double.status, 0, double.stderr);
  // `Prouve:` (A-262) : lue par le gate en ligne de commande comme `Règles:`.
  const prouveHaute = lancer(depot('high', '', OUTILS, 'Prouve'));
  assert.equal(prouveHaute.status, 1, prouveHaute.stdout + prouveHaute.stderr);
  assert.match(prouveHaute.stderr, /SPEC_ALL_SOC-1-socle\.01\.issue\.md:\d+ : régime 8 : ligne `Relecture: double` absente alors que le ticket cite RULE_ALL_SOC-1, règle de criticité haute/);
  const prouveDouble = lancer(depot('high', 'Relecture: double\n', OUTILS, 'Prouve'));
  assert.equal(prouveDouble.status, 0, prouveDouble.stderr);
  const sans = lancer(depot('high', '', {}));
  assert.equal(sans.status, 2, sans.stdout + sans.stderr);
  assert.match(sans.stderr, /régime 8 et scripts\/chaine\/double-relecture\.mjs introuvable/);
  // Comme le calcul « double relecture exigée » (`hautes`, A-113, A-134) : le plus haut des deux niveaux, et l'un des deux
  // suffit à dire la règle en vigueur ; rejetée dans l'index comme dans son en-tête, elle ne compte pas, même haute.
  // La criticité de l'entrée posée par une variable : aucun texte du plugin ne la montre en ligne (scripts/depot.test.mjs).
  const niveauHaut = { level: 'high' };
  const index = (statut) => ({ 'anchorpost/anchorpost.json': `${JSON.stringify({ schema: '3', rules: [{ key: 'RULE_ALL_SOC-1', criticality: niveauHaut, validation: { status: statut } }] })}\n` });
  const rejetee = lancer(depot('medium', '', { ...OUTILS, ...index('rejected') }));
  assert.equal(rejetee.status, 1, `rejetée dans l'index, en vigueur dans son en-tête : le calcul l'exige (contre-relecture de la PR 149) : ${rejetee.stderr}`);
  assert.match(rejetee.stderr, /régime 8 : ligne `Relecture: double` absente alors que le ticket cite RULE_ALL_SOC-1/);
  const horsVigueur = (statut) => REGLE('medium').replace('criticality:', `validation:\n  status: ${statut}\ncriticality:`);
  const rejeteePartout = depotJouet({ fichiers: { ...DETTE, ...HUIT, ...OUTILS, ...index('rejected'), 'docs/metier/regles/all/RULE_ALL_SOC-1.md': horsVigueur('rejected'), 'docs/features/socle/all/issues/SPEC_ALL_SOC-1-socle.01.issue.md': ticket('') } });
  const rp = lancer(rejeteePartout);
  assert.equal(rp.status, 0, `rejetée dans l'index et dans son en-tête : ${rp.stderr}`);
  const enVigueur = lancer(depot('medium', '', { ...OUTILS, ...index('validated') }));
  assert.equal(enVigueur.status, 1, "règle haute en vigueur dans l'index : Relecture: double exigée");
  assert.match(enVigueur.stderr, /régime 8 : ligne `Relecture: double` absente alors que le ticket cite RULE_ALL_SOC-1/);
});

// Décision du produit du 2026-12-07 : au défaut `sensibles` de `relecture.double`, une règle haute ne demande plus
// qu'une relecture ; le gate n'exige plus la ligne `Relecture: double`, et ne lit pas la criticité.
test('régime 8, défaut `sensibles` : un ticket ouvert qui cite une règle haute, sans `Relecture: double`, passe ; la ligne reste admise ; la criticité ne se lit pas, double-relecture.mjs n’est pas exigé', () => {
  const REGLE = '---\nkey: RULE_ALL_SOC-1\ncriticality:\n  level: high\n---\n# Règle\n';
  const ticket = (relecture, ligne = 'Règles') => PRET_SENSIBLE('').replace('Type: task\n', `Type: task\n${ligne}: RULE_ALL_SOC-1\n${relecture}`);
  for (const relecture of [{ depuis: '2026-11-21T09:00:00Z' }, { depuis: '2026-11-21T09:00:00Z', double: 'sensibles' }])
    for (const [ligne, double] of [['Règles', ''], ['Prouve', ''], ['Règles', 'Relecture: double\n']]) {
      const contrat = { '.claude/chaine.json': `${JSON.stringify({ cheminsSensibles: ['apps/api/src/**/auth/**'], relecture })}\n` };
      const r = lancer(depotJouet({ fichiers: { ...DETTE, ...contrat, 'docs/metier/regles/all/RULE_ALL_SOC-1.md': REGLE, 'docs/features/socle/all/issues/SPEC_ALL_SOC-1-socle.01.issue.md': ticket(double, ligne) } }));
      assert.equal(r.status, 0, `${JSON.stringify(relecture)} ${ligne} ${double} : ${r.stdout}${r.stderr}`);
    }
});

// ── K3 de la preuve suffisante : l'index commis au pivot 3 décide, son `project.sufficiency` dit refus ou avertissement ─
const K3_TICKET = 'docs/features/socle/all/issues/SPEC_ALL_SOC-1-socle.01.issue.md';
// Chaque ligne de surfaces reçoit une colonne « Preuve » qui nomme un test : ces bancs jugent la preuve suffisante.
const avecPreuve = (surfaces) => `| Surface | Cas | Preuve |\n| --- | --- | --- |\n${surfaces.replace(/^(\|.*\|)$/gm, '$1 `a.test.ts` |')}`;
const K3_PRET = (surfaces) =>
  `# x\n\nStatus: ready-for-agent\nType: task\nRègles: RULE_ALL_SOC-1\nProuve: RULE_ALL_SOC-2\nModèle: sonnet\nFichiers chauds: —\n\n## Où\n\n- a\n\n## Décisions\n\n- b\n\n## Surfaces\n\n${avecPreuve(surfaces)}\n## Vérification\n\n- d\n`;
const K3_REGLES = { 'docs/metier/regles/all/RULE_ALL_SOC-1.md': '---\nid: RULE_ALL_SOC-1\n---\n', 'docs/metier/regles/all/RULE_ALL_SOC-2.md': '---\nid: RULE_ALL_SOC-2\n---\n' };
// La criticité d'une entrée de l'index, écrite par une fonction : un texte du plugin ne montre jamais la forme en ligne.
const niveauDIndex = (level) => ({ level });
const k3Niveau = { level: 'medium', origin: 'declared' };
const k3Index = (schema, sufficiency) => ({
  'anchorpost/anchorpost.json': `${JSON.stringify({
    schema,
    ...(sufficiency ? { project: { name: 'p', sufficiency } } : {}),
    rules: [
      { key: 'RULE_ALL_SOC-1', criticality: k3Niveau, cases: [{ id: 'nominal' }] },
      { key: 'RULE_ALL_SOC-2', cases: [] },
    ],
  })}\n`,
});
const k3Lancer = (index, surfaces = '| nominal | [RULE_ALL_SOC-1#nominal] |\n') =>
  lancer(depotJouet({ fichiers: { ...DETTE, ...K3_REGLES, ...index, [K3_TICKET]: K3_PRET(surfaces) } }));

test("K3, gate : sans index ou d'un autre schéma que 3, rien ne change ; un index au pivot 3 en observe signale, en enforce refuse", () => {
  for (const [quoi, index] of [['sans index', {}], ['index au schéma 2', k3Index('2', 'enforce')]]) {
    const r = k3Lancer(index, '| surface | à écrire |\n');
    assert.equal(r.status, 0, `${quoi} : ${r.stderr}`);
    assert.doesNotMatch(r.stdout, /avertissement/, quoi);
    assert.match(r.stdout, /tickets : OK — 1 tickets/, quoi);
  }
  const message = "SPEC_ALL_SOC-1-socle.01.issue.md:3 : ready-for-agent : preuve suffisante (MODE) : RULE_ALL_SOC-2 n'a pas de criticité dans l'index (« à classer »)";
  for (const index of [k3Index('3', 'observe'), k3Index('3')]) {
    const r = k3Lancer(index);
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /tickets : 2 avertissement\(s\) de la preuve suffisante \(observe : rien n'est refusé\) :/);
    assert.ok(r.stdout.includes(message.replace('MODE', 'observe')), r.stdout);
    assert.match(r.stdout, /RULE_ALL_SOC-2 ne déclare aucun cas attendu dans l'index/);
    assert.match(r.stdout, /tickets : OK — 1 tickets/);
  }
  const e = k3Lancer(k3Index('3', 'enforce'));
  assert.equal(e.status, 1);
  assert.match(e.stderr, /tickets : 2 écart\(s\) :/);
  assert.ok(e.stderr.includes(message.replace('MODE', 'enforce')), e.stderr);
  const surfaces = k3Lancer(k3Index('3', 'enforce'), '| nominal | à écrire |\n');
  assert.match(surfaces.stderr, /tickets : 3 écart\(s\) :/);
  assert.match(surfaces.stderr, /`## Surfaces` ne nomme pas le cas RULE_ALL_SOC-1#nominal/);
});

// Sans l'outil Anchorpost : au pivot 3 par la clé `regles.schema` du contrat, sans index, la criticité et les cas se lisent
// dans l'en-tête de chaque règle (paquet `@maj-agency/skills`), en observe ; une étiquette de test qui
// vise un cas non déclaré est signalée.
test("K3, gate : au pivot 3 par la clé du contrat, sans index, l'en-tête de la règle remplace l'index, en observe ; une étiquette vers un cas non déclaré est signalée", () => {
  const CONTRAT = { '.claude/chaine.json': '{"regles":{"schema":3}}\n' };
  const REGLES = {
    'docs/metier/regles/all/RULE_ALL_SOC-1.md': '---\nid: RULE_ALL_SOC-1\ncriticality:\n  level: medium\n  by: agent\n  reason: "Une erreur se voit."\ncases:\n  - id: nominal\n    title: Le cas normal\n    kind: nominal\n    scope: business\n---\n',
    'docs/metier/regles/all/RULE_ALL_SOC-2.md': '---\nid: RULE_ALL_SOC-2\n---\n',
  };
  // Ces titres s'écrivent en deux morceaux : ce banc est posé dans des projets, où `maj-preuves` les lirait comme des preuves.
  const TEST = { 'apps/api/a.test.ts': "it('[" + "RULE_ALL_SOC-1#nominal] le cas normal', () => {});\nit('[" + "RULE_ALL_SOC-1#fantome] un cas inconnu', () => {});\n" };
  const jouer = (fichiers, surfaces = '| nominal | [RULE_ALL_SOC-1#nominal] |\n') => lancer(depotJouet({ fichiers: { ...DETTE, ...REGLES, ...TEST, ...fichiers, [K3_TICKET]: K3_PRET(surfaces) } }));
  const r = jouer(CONTRAT);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /tickets : 3 avertissement\(s\) de la preuve suffisante \(observe : rien n'est refusé\) :/, r.stdout);
  assert.ok(r.stdout.includes("SPEC_ALL_SOC-1-socle.01.issue.md:3 : ready-for-agent : preuve suffisante (observe) : RULE_ALL_SOC-2 n'a pas de criticité dans l'en-tête de la règle (« à classer »)"), r.stdout);
  assert.match(r.stdout, /RULE_ALL_SOC-2 ne déclare aucun cas attendu dans l'en-tête de la règle/);
  assert.match(r.stdout, /apps\/api\/a\.test\.ts : preuve suffisante \(observe\) : l'étiquette \[RULE_ALL_SOC-1#fantome\] de « \[RULE_ALL_SOC-1#fantome\] un cas inconnu » vise un cas que l'en-tête de la règle ne déclare pas/);
  assert.doesNotMatch(r.stdout, /RULE_ALL_SOC-1 n'a pas de criticité/, "la criticité et le cas de RULE_ALL_SOC-1 se lisent dans son en-tête");
  const surfaces = jouer(CONTRAT, '| nominal | à écrire |\n');
  assert.equal(surfaces.status, 0, 'observe : rien n\'est refusé');
  assert.match(surfaces.stdout, /`## Surfaces` ne nomme pas le cas RULE_ALL_SOC-1#nominal/);
  // Sans la clé du contrat ni index, rien ne se juge ; avec un index au pivot 3, l'index fait foi.
  const sans = jouer({});
  assert.equal(sans.status, 0, sans.stderr);
  assert.doesNotMatch(sans.stdout, /avertissement/);
  const index = jouer({ ...CONTRAT, ...k3Index('3', 'observe') });
  assert.match(index.stdout, /RULE_ALL_SOC-2 n'a pas de criticité dans l'index/);
  assert.doesNotMatch(index.stdout, /fantome/, "avec un index, les étiquettes sont le travail de la CLI");
  // Un contrat mal formé est une pièce mal formée (décision 18 du ticket 3) : sortie 2.
  const casse = jouer({ '.claude/chaine.json': '{"regles":{"schema":"trois"}}\n' });
  assert.equal(casse.status, 2);
  assert.match(casse.stderr, /tickets : \.claude\/chaine\.json : `regles\.schema` illisible/);
});

// Le niveau du fichier prévu (ticket 3 de criticite-sans-anchorpost) : au pivot 3, la grille commune du paquet, et les
// `cheminsDuProjet` du projet qui porte le gate, rangent le premier chemin entre accents graves de la colonne « Preuve » de la ligne de chaque cas ; un
// niveau refusé, un fichier hors table, une ligne sans fichier prévu sont des écarts, au mode `regles.preuves` du contrat.
const N_REGLE = '---\nid: RULE_ALL_SOC-1\ncriticality:\n  level: medium\n  by: agent\n  reason: "Une erreur se voit."\ncases:\n  - { id: nominal, title: Le cas normal, kind: nominal, scope: business }\n  - { id: refus, title: Un refus, kind: refusal, scope: business }\n---\n';
const N_TICKET = (lignes) =>
  `# x\n\nStatus: ready-for-agent\nType: task\nRègles: RULE_ALL_SOC-1\nModèle: sonnet\nFichiers chauds: —\n\n## Où\n\n- a\n\n## Décisions\n\n- b\n\n## Surfaces\n\n| Surface | Preuve |\n| --- | --- |\n${lignes.join('\n')}\n\n## Vérification\n\n- d\n`;
const N_CONTRAT = (preuves) => ({ '.claude/chaine.json': `${JSON.stringify({ regles: { schema: 3, ...(preuves ? { preuves } : {}) } })}\n` });
const N_BIEN = ['| RULE_ALL_SOC-1#nominal | `apps/api/src/a.spec.ts` « [RULE_ALL_SOC-1#nominal] émet » — nominal, niveau exigé : tout niveau |', '| RULE_ALL_SOC-1#refus | `apps/api/test/a.spec.ts` « [RULE_ALL_SOC-1#refus] refuse » — refusal, niveau exigé : P1 ou P2 |'];
const nJouer = (lignes, { preuves = null, fichiers = {}, gate = SCRIPT, crlf = false, surfacesEnDernier = false, env = {} } = {}) => {
  const texte = surfacesEnDernier ? N_TICKET(lignes).replace('\n\n## Vérification\n\n- d\n', '').replace('## Surfaces', '## Vérification\n\n- d\n\n## Surfaces') : N_TICKET(lignes);
  const ticket = crlf ? texte.replace(/\n/g, '\r\n') : texte;
  const d = depotJouet({ fichiers: { ...DETTE, ...N_CONTRAT(preuves), 'docs/metier/regles/all/RULE_ALL_SOC-1.md': N_REGLE, ...fichiers, [K3_TICKET]: ticket } });
  return spawnSync(process.execPath, [gate, ...[]], { cwd: d.travail, env: { ...ENV, PATH: d.bin, PROJET_RACINE: d.travail, ...env }, encoding: 'utf8' });
};
/** Le gate dans une copie des scripts posés, avec sa grille du projet (`null` : sans ce fichier). */
const nPose = (grille) => {
  const d = mkdtempSync(join(tmpdirDuBanc(), 'tickets-grille-'));
  DOSSIERS.push(d);
  cpSync(join(SCRIPT, '../..'), join(d, 'scripts'), { recursive: true });
  lierLePaquet(d);
  const cible = join(d, 'scripts/verify/preuves-grille.json');
  rmSync(cible, { force: true });
  if (grille !== null) writeFileSync(cible, JSON.stringify(grille));
  return join(d, 'scripts/verify/tickets.mjs');
};
/** Ce gate, avec la clé `paquet` dans le contrat du projet qui le porte ; `dans` : où le paquet est installé. */
const nAPart = (paquet, dans) => {
  const gate = nPose(null);
  const d = join(gate, '../../..');
  rmSync(join(d, 'node_modules'), { recursive: true });
  if (dans) lierLePaquet(join(d, dans));
  mkdirSync(join(d, '.claude'), { recursive: true });
  writeFileSync(join(d, '.claude/chaine.json'), JSON.stringify({ paquet }));
  return gate;
};
/** Une grille entière, comme celle qu'un projet non réduit porte encore : la grille commune et `cheminsDuProjet`. */
const grilleEntiere = () => ({ ...JSON.parse(readFileSync(join(dossierDuPaquet(), 'preuves-grille.json'), 'utf8')), cheminsDuProjet: [] });

test('K3 sans index : le paquet est lu dans le dossier que nomme `paquet.dossier` du projet qui porte le gate ; ailleurs, absent et dit avec sa commande ; un réglage mal formé, ou le module absent, sort en 2', () => {
  const lu = nJouer(N_BIEN, { gate: nAPart({ dossier: 'outils' }, 'outils') });
  assert.equal(lu.status, 0, lu.stderr);
  assert.doesNotMatch(lu.stdout, /avertissement/);
  const ailleurs = nJouer(N_BIEN, { gate: nAPart({ dossier: 'outils' }, '.') });
  assert.equal(ailleurs.status, 0, ailleurs.stderr);
  assert.match(ailleurs.stdout, /@maj-agency\/skills absent .* installer : pnpm --dir outils add -D @maj-agency\/skills@\^0\.1\.0 \(par une personne\)/);
  const mal = nJouer(N_BIEN, { gate: nAPart({ dossier: '../outils' }, 'outils') });
  assert.equal(mal.status, 2, mal.stdout);
  assert.match(mal.stderr, /^tickets : \.claude\/chaine\.json : `paquet` illisible/m);
  const partielle = nPose(null);
  rmSync(join(partielle, '../../docs/paquet-des-skills.mjs'));
  const sans = nJouer(N_BIEN, { gate: partielle });
  assert.equal(sans.status, 2, sans.stdout);
  assert.match(sans.stderr, /^tickets : scripts\/docs\/paquet-des-skills\.mjs introuvable/m);
});

// Ticket 15 de strategie-de-ci : `check:bancs` refuse un banc qui liste la racine du projet.
test('la commande d’installation du paquet ne se cherche que s’il manque : présent, le gate ne liste pas la racine de son projet ; absent, la même commande qu’avant', () => {
  const listees = (gate) => {
    const d = join(gate, '../../..');
    const journal = join(d, 'listes.txt');
    writeFileSync(join(d, 'noter-les-listes.cjs'), `const fs = require('node:fs');\nconst lister = fs.readdirSync;\nfs.readdirSync = (c, ...r) => {\n  fs.appendFileSync(${JSON.stringify(journal)}, require('node:path').resolve(String(c)) + '\\n');\n  return lister(c, ...r);\n};\nrequire('node:module').syncBuiltinESMExports();\n`);
    const r = nJouer(N_BIEN, { gate, env: { NODE_OPTIONS: `--require "${join(d, 'noter-les-listes.cjs')}"` } });
    assert.equal(r.status, 0, r.stderr);
    const racine = realpathSync(d);
    const lignes = existsSync(journal) ? readFileSync(journal, 'utf8').split('\n').filter(Boolean) : [];
    return { stdout: r.stdout, racine: lignes.some((l) => realpathSync(l) === racine) };
  };
  const present = listees(nPose(null));
  assert.equal(present.racine, false, 'paquet présent');
  assert.doesNotMatch(present.stdout, /installer :/);
  const sans = (fichiers = {}) => {
    const gate = nPose(null);
    const d = join(gate, '../../..');
    rmSync(join(d, 'node_modules'), { recursive: true });
    for (const [f, texte] of Object.entries(fichiers)) {
      mkdirSync(join(d, f, '..'), { recursive: true });
      writeFileSync(join(d, f), texte);
    }
    return listees(gate);
  };
  const absent = sans();
  assert.equal(absent.racine, true, 'paquet absent : la racine se lit pour dire où l’installer');
  assert.match(absent.stdout, /@maj-agency\/skills absent ou antérieur à 0\.1\.0 : .* ; installer : pnpm add -D -w @maj-agency\/skills@\^0\.1\.0 \(accès au registre : docs\/agents\/chaine-admin\.md\)/);
  const aPart = sans({ 'outils/package.json': '{ "devDependencies": { "@maj-agency/skills": "^0.1.0" } }' });
  assert.match(aPart.stdout, /installer : écrire "paquet": \{ "dossier": "outils" \} dans \.claude\/chaine\.json, puis node scripts\/docs\/paquet-des-skills\.mjs installer/);
});

test('K3 sans index, niveau prévu : les lignes rendues par --exigences, chemin et titre remplis, passent ; {{fichier de test prévu}} laissé, un fichier P0 pour un refus moyen, un fichier hors table, une ligne sans fichier sont des écarts', () => {
  const ok = nJouer(N_BIEN);
  assert.equal(ok.status, 0, ok.stderr);
  assert.doesNotMatch(ok.stdout, /avertissement/, ok.stdout);
  const exigences = spawnSync(process.execPath, [join(dossierDuPaquet(), 'maj-preuves.mjs'), '--exigences', K3_TICKET], { cwd: depotJouet({ fichiers: { ...N_CONTRAT(), 'docs/metier/regles/all/RULE_ALL_SOC-1.md': N_REGLE, [K3_TICKET]: N_TICKET([]) } }).travail, env: ENV, encoding: 'utf8' });
  assert.equal(exigences.status, 0, exigences.stderr);
  const rendues = exigences.stdout.trim().split('\n');
  assert.deepEqual(rendues.map((l) => l.replace(/`\{\{fichier de test prévu\}\}` « \[([^\]]+)\] … »/, (_, cas) => (cas.endsWith('#refus') ? `\`apps/api/test/a.spec.ts\` « [${cas}] refuse »` : `\`apps/api/src/a.spec.ts\` « [${cas}] émet »`))), N_BIEN);
  const laissee = nJouer(rendues);
  assert.equal(laissee.status, 0);
  assert.match(laissee.stdout, /le fichier prévu \{\{fichier de test prévu\}\} n'est rangé par aucun motif de la grille/);
  const bas = ['| RULE_ALL_SOC-1#nominal | `apps/api/src/a.spec.ts` |', '| RULE_ALL_SOC-1#refus | `apps/api/src/x.spec.ts` « [RULE_ALL_SOC-1#refus] refuse » |'];
  const observe = nJouer(bas);
  assert.equal(observe.status, 0);
  assert.ok(observe.stdout.includes('preuve suffisante (observe) : le fichier prévu apps/api/src/x.spec.ts est P0 ; RULE_ALL_SOC-1#refus exige P1 ou P2'), observe.stdout);
  const enforce = nJouer(bas, { preuves: 'enforce' });
  assert.equal(enforce.status, 1);
  assert.ok(enforce.stderr.includes('preuve suffisante (enforce) : le fichier prévu apps/api/src/x.spec.ts est P0 ; RULE_ALL_SOC-1#refus exige P1 ou P2'), enforce.stderr);
  const horsTable = nJouer([N_BIEN[0], '| RULE_ALL_SOC-1#refus | `src/a.spec.tsx` |'], { preuves: 'enforce' });
  assert.equal(horsTable.status, 1);
  assert.match(horsTable.stderr, /le fichier prévu src\/a\.spec\.tsx n'est rangé par aucun motif de la grille/);
  const sansFichier = nJouer([N_BIEN[0], '| RULE_ALL_SOC-1#refus | « [RULE_ALL_SOC-1#refus] refuse » |'], { preuves: 'enforce' });
  assert.equal(sansFichier.status, 1);
  assert.match(sansFichier.stderr, /la ligne de RULE_ALL_SOC-1#refus ne nomme aucun fichier de test prévu/);
  const sansTest = nJouer([N_BIEN[0], '| RULE_ALL_SOC-1#refus | sans test : prouvé par .02 |'], { preuves: 'enforce' });
  assert.equal(sansTest.status, 0, sansTest.stderr);
  // Un ticket aux fins de ligne CRLF : même jugement.
  const crlf = nJouer(bas, { preuves: 'enforce', crlf: true });
  assert.equal(crlf.status, 1);
  assert.ok(crlf.stderr.includes('le fichier prévu apps/api/src/x.spec.ts est P0 ; RULE_ALL_SOC-1#refus exige P1 ou P2'), crlf.stderr);
  assert.doesNotMatch(crlf.stderr, /RULE_ALL_SOC-1#nominal/, 'la ligne de nominal se lit en CRLF');
  // `sans test :` ne dispense du fichier prévu que suivi de `prouvé par` : une autre raison est un écart, en LF comme en CRLF.
  for (const crlfAussi of [false, true]) {
    const autre = nJouer([N_BIEN[0], '| RULE_ALL_SOC-1#refus | sans test : laissé à .02 |'], { preuves: 'enforce', crlf: crlfAussi });
    assert.equal(autre.status, 1, `crlf ${crlfAussi}`);
    assert.match(autre.stderr, /la ligne de RULE_ALL_SOC-1#refus ne nomme aucun fichier de test prévu/);
    const prouvee = nJouer([N_BIEN[0], '| RULE_ALL_SOC-1#refus | sans test : prouvé par .02 |'], { preuves: 'enforce', crlf: crlfAussi });
    assert.equal(prouvee.status, 0, `crlf ${crlfAussi} : ${prouvee.stderr}`);
  }
  // `## Surfaces` en dernière section, sa dernière ligne de tableau sans fin de ligne : le fichier prévu se juge encore.
  const finSansFinDeLigne = nJouer(bas, { preuves: 'enforce', surfacesEnDernier: true });
  assert.equal(finSansFinDeLigne.status, 1);
  assert.ok(finSansFinDeLigne.stderr.includes('le fichier prévu apps/api/src/x.spec.ts est P0 ; RULE_ALL_SOC-1#refus exige P1 ou P2'), finSansFinDeLigne.stderr);
  const manque = nJouer([N_BIEN[0]], { preuves: 'enforce' });
  assert.equal(manque.status, 1);
  assert.match(manque.stderr, /`## Surfaces` ne nomme pas le cas RULE_ALL_SOC-1#refus/);
});

test('K3 sans index, niveau prévu : grille mal formée et regles.preuves illisible, sortie 2 ; avec un index, le niveau se juge aussi, mode de l\'index', () => {
  const malFormee = nJouer(N_BIEN, { gate: nPose({ cheminsDuProjet: 'src/**' }) });
  assert.equal(malFormee.status, 2);
  assert.match(malFormee.stderr, /tickets : scripts\/verify\/preuves-grille\.json : .*cheminsDuProjet/);
  const preuves = nJouer(N_BIEN, { preuves: 'strict' });
  assert.equal(preuves.status, 2);
  assert.match(preuves.stderr, /\.claude\/chaine\.json : regles\.preuves illisible \("strict"\)/);
  const index = { 'anchorpost/anchorpost.json': `${JSON.stringify({ schema: '3', project: { name: 'p', sufficiency: 'enforce' }, rules: [{ key: 'RULE_ALL_SOC-1', criticality: niveauDIndex('high'), cases: [{ id: 'nominal', kind: 'nominal' }, { id: 'refus', kind: 'refusal' }] }] })}\n` };
  const avecIndex = nJouer(N_BIEN, { fichiers: index });
  assert.equal(avecIndex.status, 1, avecIndex.stdout);
  assert.ok(avecIndex.stderr.includes('preuve suffisante (enforce) : le fichier prévu apps/api/src/a.spec.ts est P0 ; RULE_ALL_SOC-1#nominal exige P2'), avecIndex.stderr);
});

test("K3 sans index : un cas sans genre, sortie 2, sans double-relecture.mjs posé", () => {
  // Un cas sans genre, ou d'un genre hors des quatre : en-tête mal formé, la règle, le cas et la valeur nommés.
  for (const [regle, attendu] of [
    [N_REGLE.replace('kind: refusal, ', ''), /RULE_ALL_SOC-1\.md : en-tête illisible \(le cas refus n'a pas de genre/],
    [N_REGLE.replace('kind: refusal', 'kind: refus'), /RULE_ALL_SOC-1\.md : en-tête illisible \(le cas refus a un genre illisible \("refus"\)/],
  ]) {
    const r = nJouer(N_BIEN, { fichiers: { 'docs/metier/regles/all/RULE_ALL_SOC-1.md': regle } });
    assert.equal(r.status, 2, r.stdout);
    assert.match(r.stderr, attendu);
    assert.doesNotMatch(r.stderr, /double-relecture/);
  }
});

test('K3 sans index : chaque règle illisible est nommée avant la sortie 2, pas la première seule', () => {
  const MAL = '---\nid: x\n  mal: aligné\n---\n';
  const r = nJouer(N_BIEN, { fichiers: { 'docs/metier/regles/all/RULE_ALL_SOC-1.md': MAL, 'docs/metier/regles/all/RULE_ALL_SOC-2.md': MAL } });
  assert.equal(r.status, 2, r.stdout);
  for (const id of ['RULE_ALL_SOC-1', 'RULE_ALL_SOC-2']) assert.match(r.stderr, new RegExp(`${id}\\.md : en-tête illisible \\(ligne 3 : `));
});

test("K3, la grille : cheminsDuProjet du dossier du gate, jamais ceux de l'arbre lu", () => {
  // Le dossier du gate range src/** en P2, l'arbre lu en P0 : P2 l'emporte, le refus moyen passe ; et l'inverse refuse.
  const ligne = [N_BIEN[0], '| RULE_ALL_SOC-1#refus | `src/a.spec.ts` |'];
  const chemins = (niveau) => ({ cheminsDuProjet: [{ motif: 'src/**', niveau }] });
  const jouer = (duGate, deLArbre) => nJouer(ligne, { preuves: 'enforce', gate: nPose(chemins(duGate)), fichiers: { 'scripts/verify/preuves-grille.json': JSON.stringify(chemins(deLArbre)) } });
  const passe = jouer('P2', 'P0');
  assert.equal(passe.status, 0, passe.stderr);
  const refuse = jouer('P0', 'P2');
  assert.equal(refuse.status, 1);
  assert.match(refuse.stderr, /le fichier prévu src\/a\.spec\.ts est P0 ; RULE_ALL_SOC-1#refus exige P1 ou P2/);
});

test("K3, la grille : une grille entière refuse en 2 au pivot 3, et n'est pas lue hors du pivot 3", () => {
  const gate = nPose(grilleEntiere());
  const au3 = nJouer(N_BIEN, { gate });
  assert.equal(au3.status, 2);
  assert.match(au3.stderr, /tickets : scripts\/verify\/preuves-grille\.json : porte .* : le projet n'y garde que cheminsDuProjet, la grille commune vient de @maj-agency\/skills/);
  const avecIndex = nJouer(N_BIEN, { gate, fichiers: k3Index('3', 'observe') });
  assert.equal(avecIndex.status, 2, "au pivot 3 par l'index aussi");
  const hors = nJouer(N_BIEN, { gate, fichiers: { '.claude/chaine.json': '{}\n' } });
  assert.equal(hors.status, 0, hors.stderr);
  assert.doesNotMatch(hors.stdout + hors.stderr, /grille|avertissement/);
});

test('K3 : un index au schéma 3 suffit, même quand le contrat dit un autre schéma', () => {
  const r = k3Lancer({ '.claude/chaine.json': '{"regles":{"schema":2}}\n', ...k3Index('3', 'enforce') });
  assert.equal(r.status, 1, r.stdout);
  assert.match(r.stderr, /RULE_ALL_SOC-2 n'a pas de criticité dans l'index/);
});

test('K3, niveau prévu : les messages nomment maj-preuves --exigences et la grille du paquet', () => {
  const sansFichier = nJouer([N_BIEN[0], '| RULE_ALL_SOC-1#refus | « [RULE_ALL_SOC-1#refus] refuse » |'], { preuves: 'enforce' });
  assert.ok(sansFichier.stderr.includes('RULE_ALL_SOC-1#refus exige P1 ou P2 (pnpm exec maj-preuves --exigences <ticket>)'), sansFichier.stderr);
  const horsTable = nJouer([N_BIEN[0], '| RULE_ALL_SOC-1#refus | `src/a.spec.tsx` |'], { preuves: 'enforce' });
  assert.ok(horsTable.stderr.includes("le fichier prévu src/a.spec.tsx n'est rangé par aucun motif de la grille (`@maj-agency/skills`, et `cheminsDuProjet` de scripts/verify/preuves-grille.json) : il ne prouve rien"), horsTable.stderr);
});

test("K3, gate : un index présent qui n'est pas du JSON fait sortir le gate en erreur, la cause dite, au lieu de cesser de juger", () => {
  const r = k3Lancer({ 'anchorpost/anchorpost.json': '{ cassé' });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /tickets : anchorpost\/anchorpost\.json illisible \(.+\) : la criticité et les cas des règles citées ne se lisent pas ; régénérer l'index/);
});

test("K3, gate : une règle rejetée ou obsolète dans l'index ne se juge pas ; un niveau ou un cas hors de la forme de l'index ne compte pas", () => {
  const regles = Object.fromEntries([1, 2, 3, 4].map((n) => [`docs/metier/regles/all/RULE_ALL_SOC-${n}.md`, `---\nid: RULE_ALL_SOC-${n}\n---\n`]));
  const index = (rules) => ({ 'anchorpost/anchorpost.json': `${JSON.stringify({ schema: '3', project: { name: 'p', sufficiency: 'enforce' }, rules })}\n` });
  const ticket = (cites) =>
    `# x\n\nStatus: ready-for-agent\nType: task\nRègles: ${cites}\nModèle: sonnet\nFichiers chauds: —\n\n## Où\n\n- a\n\n## Décisions\n\n- b\n\n## Surfaces\n\n${avecPreuve('| nominal | [RULE_ALL_SOC-1#nominal] |\n')}\n## Vérification\n\n- d\n`;
  const jouer = (rules, cites) => lancer(depotJouet({ fichiers: { ...DETTE, ...regles, ...index(rules), [K3_TICKET]: ticket(cites) } }));
  const classee = { key: 'RULE_ALL_SOC-1', criticality: k3Niveau, cases: [{ id: 'nominal' }] };
  const closes = jouer(
    [classee, { key: 'RULE_ALL_SOC-2', cases: [], validation: { status: 'rejected' } }, { key: 'RULE_ALL_SOC-3', cases: [], validation: { status: 'obsolete' } }],
    'RULE_ALL_SOC-1, RULE_ALL_SOC-2, RULE_ALL_SOC-3',
  );
  assert.equal(closes.status, 0, `rejetée et obsolète : rien n'est jugé, même en enforce\n${closes.stderr}`);
  assert.doesNotMatch(closes.stdout + closes.stderr, /preuve suffisante/);
  const niveauHorsVocabulaire = { level: 'critique' };
  const horsForme = jouer([classee, { key: 'RULE_ALL_SOC-4', criticality: niveauHorsVocabulaire, cases: [{ titre: 'sans id' }] }], 'RULE_ALL_SOC-1, RULE_ALL_SOC-4');
  assert.equal(horsForme.status, 1);
  assert.match(horsForme.stderr, /tickets : 2 écart\(s\) :/, horsForme.stderr);
  assert.match(horsForme.stderr, /RULE_ALL_SOC-4 n'a pas de criticité dans l'index \(« à classer »\)/, 'un niveau hors de low, medium, high : à classer');
  assert.match(horsForme.stderr, /RULE_ALL_SOC-4 ne déclare aucun cas attendu dans l'index/, 'un cas sans identifiant ne compte pas');
  const nombre = lancer(depotJouet({ fichiers: { ...DETTE, ...regles, 'anchorpost/anchorpost.json': `${JSON.stringify({ schema: 3, project: { sufficiency: 'enforce' }, rules: [] })}\n`, [K3_TICKET]: ticket('RULE_ALL_SOC-4') } }));
  assert.equal(nombre.status, 0, `un schema 3 en nombre n'est pas le pivot 3 (la CLI écrit "3") : rien n'est jugé\n${nombre.stderr}`);
});

// Contre-relecture de la PR 155 : la décision 3 du ticket 84 dit le régime de la chaîne sans effet sur K3, et l'index
// illisible en sortie 1 « quel que soit le pivot ou le régime, `--elaguer` et `--geler-*` compris » ; rien ne le tenait.
test("K3, gate : le régime 8 juge la preuve suffisante comme le régime 7 ; un index qui n'est pas du JSON sort en 1 en régime 8, sous --elaguer et sous --geler-*, sans rien écrire", () => {
  const premier = (...chemins) => readFileSync(chemins.map((c) => new URL(c, import.meta.url)).find((u) => existsSync(u)), 'utf8');
  const HUIT = {
    '.claude/chaine.json': '{"cheminsSensibles":[],"relecture":{"depuis":"2026-11-21T09:00:00Z"}}\n',
    'scripts/chaine/double-relecture.mjs': premier('../chaine/double-relecture.mjs', '../../../../fusionner/scripts/double-relecture.mjs'),
    'scripts/docs/identifiants.mjs': premier('../docs/identifiants.mjs', '../../../../../monorepo/socle-monorepo/references/scripts/docs/identifiants.mjs'),
  };
  const enforce = lancer(depotJouet({ fichiers: { ...DETTE, ...HUIT, ...K3_REGLES, ...k3Index('3', 'enforce'), [K3_TICKET]: K3_PRET('| nominal | à écrire |\n') } }));
  assert.equal(enforce.status, 1, `régime 8, enforce : refus\n${enforce.stdout}${enforce.stderr}`);
  assert.match(enforce.stderr, /tickets : 3 écart\(s\) :/, enforce.stderr);
  assert.match(enforce.stderr, /preuve suffisante \(enforce\) : `## Surfaces` ne nomme pas le cas RULE_ALL_SOC-1#nominal/);
  const observe = lancer(depotJouet({ fichiers: { ...DETTE, ...HUIT, ...K3_REGLES, ...k3Index('3', 'observe'), [K3_TICKET]: K3_PRET('| nominal | [RULE_ALL_SOC-1#nominal] |\n') } }));
  assert.equal(observe.status, 0, `régime 8, observe : sortie 0\n${observe.stderr}`);
  assert.match(observe.stdout, /tickets : 2 avertissement\(s\) de la preuve suffisante \(observe : rien n'est refusé\) :/);
  // Un ticket qui ne cite aucune règle : seul l'index illisible peut faire sortir le gate en 1.
  const sansRegle = '# x\n\nStatus: needs-triage\nType: task\n';
  const CASSE = { 'anchorpost/anchorpost.json': '{ cassé' };
  const illisible = /tickets : anchorpost\/anchorpost\.json illisible \(.+\) : la criticité et les cas des règles citées ne se lisent pas ; régénérer l'index/;
  const huit = lancer(depotJouet({ fichiers: { ...DETTE, ...HUIT, ...CASSE, [K3_TICKET]: sansRegle } }));
  assert.equal(huit.status, 1, `régime 8 : ${huit.stdout}`);
  assert.match(huit.stderr, illisible);
  for (const option of ['--elaguer', '--geler-types', '--geler-fiches']) {
    const d = depotJouet({ fichiers: { ...DETTE, ...CASSE, [K3_TICKET]: sansRegle } });
    const r = lancer(d, option);
    assert.equal(r.status, 1, `${option} : ${r.stdout}`);
    assert.match(r.stderr, illisible, option);
    assert.equal(readFileSync(join(d.travail, 'scripts/verify/tickets-dette.json'), 'utf8'), DETTE['scripts/verify/tickets-dette.json'], `${option} : la dette n'est pas récrite`);
  }
});

test("K3, gate : un index JSON qui n'est pas un objet ne juge rien ; au pivot 3 sans liste `rules`, chaque règle citée est absente de l'index", () => {
  const nul = lancer(depotJouet({ fichiers: { ...DETTE, ...K3_REGLES, 'anchorpost/anchorpost.json': 'null\n', [K3_TICKET]: K3_PRET('| surface | à écrire |\n') } }));
  assert.equal(nul.status, 0, `null : rien n'est jugé\n${nul.stderr}`);
  assert.doesNotMatch(nul.stdout + nul.stderr, /preuve suffisante/);
  const sansRules = lancer(
    depotJouet({ fichiers: { ...DETTE, ...K3_REGLES, 'anchorpost/anchorpost.json': `${JSON.stringify({ schema: '3', project: { sufficiency: 'enforce' } })}\n`, [K3_TICKET]: K3_PRET('| nominal | [RULE_ALL_SOC-1#nominal] |\n') } }),
  );
  assert.equal(sansRules.status, 1, sansRules.stderr);
  assert.match(sansRules.stderr, /tickets : 2 écart\(s\) :/, sansRules.stderr);
  assert.match(sansRules.stderr, /RULE_ALL_SOC-1 est absente de l'index anchorpost\/anchorpost\.json/);
  assert.match(sansRules.stderr, /RULE_ALL_SOC-2 est absente de l'index anchorpost\/anchorpost\.json/);
});

// Mesure du ticket prêt : un comportement attendu sans le test qui le prouve est refusé avant le code ; le message
// nomme le ticket, sa ligne et le comportement.
test('gate : un ticket prêt dont un comportement n’indique pas son test est refusé, le ticket et le comportement nommés ; needs-triage passe', () => {
  const ticket = (status, preuve) =>
    `# x\n\nStatus: ${status}\nType: task\nModèle: sonnet\nFichiers chauds: —\n\n## Où\n\n- a\n\n## Décisions\n\n- b\n\n## Surfaces\n\n| Surface | Preuve |\n| --- | --- |\n| export CSV | ${preuve} |\n\n## Vérification\n\n- d\n`;
  const chemin = 'docs/features/socle/all/issues/SPEC_ALL_SOC-1-socle.01.issue.md';
  const ko = lancer(depotJouet({ fichiers: { ...DETTE, [chemin]: ticket('ready-for-agent', 'à écrire') } }));
  assert.equal(ko.status, 1, ko.stdout);
  assert.match(ko.stderr, /SPEC_ALL_SOC-1-socle\.01\.issue\.md:20 : ready-for-agent : le comportement « export CSV » n'indique pas le test qui le prouve/);
  for (const [status, preuve] of [
    ['needs-triage', 'à écrire'],
    ['ready-for-agent', '`apps/api/src/export.spec.ts` « exporte les lignes filtrées »'],
    ['ready-for-agent', 'sans test : vérifié à la main par le produit, le fichier ouvert dans un tableur'],
  ]) {
    const r = lancer(depotJouet({ fichiers: { ...DETTE, [chemin]: ticket(status, preuve) } }));
    assert.equal(r.status, 0, `${status}, ${preuve} : ${r.stderr}`);
  }
});

// Recommandation 7 de l'audit de la relecture : un en-tête de règle que le calcul de la double relecture ne lit pas
// faisait seulement exiger deux relectures, PR après PR ; la CI échoue désormais, le fichier et la ligne nommés.
test('règle 18, régime 8 : un en-tête de règle illisible fait échouer le gate, le fichier et la ligne nommés ; lisible, il passe ; en régime 7, rien', () => {
  const ticket = '# x\n\nStatus: needs-triage\nType: task\nRègles: RULE_ALL_SOC-1\n';
  const contrat = (relecture) => ({ '.claude/chaine.json': `${JSON.stringify({ cheminsSensibles: [], ...relecture })}\n` });
  const premier = (...chemins) => readFileSync(chemins.map((c) => new URL(c, import.meta.url)).find((u) => existsSync(u)), 'utf8');
  const OUTILS = {
    'scripts/chaine/double-relecture.mjs': premier('../chaine/double-relecture.mjs', '../../../../fusionner/scripts/double-relecture.mjs'),
    'scripts/docs/identifiants.mjs': premier('../docs/identifiants.mjs', '../../../../../monorepo/socle-monorepo/references/scripts/docs/identifiants.mjs'),
  };
  const depot = (regle, relecture, outils = OUTILS) =>
    depotJouet({ fichiers: { ...DETTE, ...outils, ...contrat(relecture), 'docs/metier/regles/all/RULE_ALL_SOC-1.md': regle, 'docs/features/socle/all/issues/SPEC_ALL_SOC-1-socle.01.issue.md': ticket } });
  const HUIT = { relecture: { depuis: '2026-11-21T09:00:00Z' } };
  const lisible = '---\nkey: RULE_ALL_SOC-1\ncriticality:\n  level: medium\n---\n# Règle\n';
  const ok = lancer(depot(lisible, HUIT));
  assert.equal(ok.status, 0, ok.stdout + ok.stderr);
  // Une criticité hors vocabulaire, puis un fichier sans en-tête : deux formes que le calcul refuse.
  for (const [regle, ligne] of [
    [lisible.replace('level: medium', 'level: haute'), /ligne 3 : criticité « haute »/],
    ['# Règle sans en-tête\n', /ligne 1 : pas d'en-tête YAML/],
  ]) {
    const ko = lancer(depot(regle, HUIT));
    assert.equal(ko.status, 1, ko.stdout + ko.stderr);
    assert.match(ko.stderr, /docs\/metier\/regles\/all\/RULE_ALL_SOC-1\.md : en-tête de règle illisible \(/);
    assert.match(ko.stderr, ligne);
    const sept = lancer(depot(regle, {}));
    assert.equal(sept.status, 0, `régime 7 : le calcul ne lit pas les en-têtes : ${sept.stderr}`);
  }
  // Sans le calcul au défaut `sensibles` : le gate le dit et ne juge pas (au réglage `criticite`, sortie 2, règle 14).
  const sans = lancer(depot('# Règle sans en-tête\n', HUIT, {}));
  assert.equal(sans.status, 0, sans.stdout + sans.stderr);
  assert.match(sans.stdout, /double-relecture\.mjs introuvable .* les en-têtes des règles ne sont pas lus \(règle 18\)/);
});
