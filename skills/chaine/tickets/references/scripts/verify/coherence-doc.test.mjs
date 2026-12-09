import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, symlinkSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { ENV, depotJouet, module, script } from '../docs/depot-jouet.mjs';
// La CI qui joue ces bancs nomme sa propre branche (`GITHUB_HEAD_REF` sous GitHub Actions, `CIRCLE_BRANCH` sous CircleCI) :
// le script la lirait à la place de la branche du dépôt jouet. Le banc ne les transmet jamais.
const SANS_BRANCHE_DE_CI = Object.fromEntries(Object.entries(ENV).filter(([k]) => k !== 'GITHUB_HEAD_REF' && k !== 'CIRCLE_BRANCH'));

const {
  avertissementsGlossaire,
  ecartsBarres,
  ecartsCas,
  ecartsChaine,
  ecartsDecisions,
  ecartsRegistre,
  ecartsRenvoisRegistre,
  ecartsTableSpec,
  ecartsTermes,
  ecartsUnePrUnTicket,
  grapheBloquants,
  lireSousRacine,
  renvoiDeCas,
  termesDuGlossaire,
} = await module('verify/coherence-doc.mjs');
const { controlerTicket, groupesDeRegles } = await module('verify/tickets-regles.mjs');

const REGLE = 'docs/metier/regles/all/RULE_ALL_CHF-3.md';
const regle = (enonce) => ({ chemin: REGLE, texte: `---\nid: RULE_ALL_CHF-3\ntitle: Le chiffre d'une licence\n---\n\n${enonce}\n` });
const GLOSSAIRE = {
  chemin: 'GLOSSARY.md',
  texte: '# Glossaire\n\n## Langage\n\n**licence** — licence familiale :\nUne licence prise pour un foyer.\n_Éviter_ : abonnement\n\n**member** — adhérent :\nUne personne inscrite. Voir RULE_ALL_CHF-3.\n',
};
const DOSSIER = 'docs/features/licence/all/issues';
const ticket = (nn, entete, corps = '') => ({
  chemin: `${DOSSIER}/SPEC_ALL_CHF-1-licence.${nn}.issue.md`,
  texte: `# SPEC_ALL_CHF-1.${nn} — Objet\n\nStatus: ready-for-agent\nType: task\n${entete}\n\n## Le besoin\n\n${corps}\n\n## Surfaces\n\n| Surface | Preuve |\n| --- | --- |\n| écran | \`a.spec.ts\` |\n`,
});
const avecSurfaces = (t, lignes) => ({ ...t, texte: t.texte.replace('| écran | `a.spec.ts` |\n', lignes.map((l) => `${l}\n`).join('')) });
const parId = (...ts) => new Map(ts.map((t) => [/(SPEC_ALL_CHF-1)-licence\.(\d{2})/.exec(t.chemin).slice(1).join('.'), t]));

test('1. un terme en gras de l’énoncé absent du glossaire est une erreur ; un terme du glossaire (terme, nom en code, pluriel) passe ; un nom en code n’est pas un terme', () => {
  assert.ok(termesDuGlossaire(GLOSSAIRE.texte).has('licence familiale'));
  assert.deepEqual(ecartsTermes(regle('Une **licence familiale** couvre les **adhérents** du foyer, `member_id` compris.'), GLOSSAIRE), []);
  const e = ecartsTermes(regle('Une **cotisation annuelle** est due par **licence**.'), GLOSSAIRE);
  assert.equal(e.length, 1);
  assert.match(e[0].message, /« cotisation annuelle » absent du glossaire/);
  assert.equal(e[0].ligne, 6, 'la ligne dans le fichier de la règle, en-tête compris');
  assert.match(ecartsTermes(regle('Un **terme**.'), null)[0].message, /ni GLOSSARY\.md ni CONTEXT\.md/);
});

test('2. un passage barré encore écrit, non barré, dans une spec ou un ticket est une erreur ; barré là aussi, il passe', () => {
  const r = regle('Le chiffre ~~est arrondi à l’euro inférieur~~ est arrondi au centime (revue du 2026-11-02).');
  const spec = { chemin: 'docs/features/licence/all/SPEC_ALL_CHF-1-licence.spec.md', texte: '# Spec\n\nLe chiffre est **arrondi à l’euro inférieur**, puis affiché.\n' };
  const e = ecartsBarres(r, [spec, r]);
  assert.equal(e.length, 1);
  assert.match(e[0].message, /encore écrit, non barré, dans docs\/features\/licence\/all\/SPEC_ALL_CHF-1-licence\.spec\.md/);
  assert.deepEqual(ecartsBarres(r, [{ ...spec, texte: 'Le chiffre ~~est arrondi à l’euro inférieur~~.' }]), []);
  assert.deepEqual(ecartsBarres(regle('Un ~~mot~~ seul.'), [{ chemin: 'x.md', texte: 'mot' }]), [], 'moins de trois mots : pas cherché');
});

test('3. une entrée du glossaire liée à une règle modifiée, laissée telle quelle, est un avertissement ; modifiée, rien', () => {
  const a = avertissementsGlossaire(GLOSSAIRE, ['RULE_ALL_CHF-3'], new Set());
  assert.equal(a.length, 1);
  assert.match(a[0].message, /liée à RULE_ALL_CHF-3/);
  assert.equal(a[0].ligne, 9);
  assert.deepEqual(avertissementsGlossaire(GLOSSAIRE, ['RULE_ALL_CHF-3'], new Set([10])), []);
  assert.deepEqual(avertissementsGlossaire(GLOSSAIRE, ['RULE_ALL_CHF-9'], new Set()), []);
});

test('4. un cas d’une règle ni sur Règles: ni sur Prouve: est une erreur ; un cas laissé à un ticket qui ne le cite pas aussi', () => {
  const t1 = avecSurfaces(ticket('01', 'Règles: RULE_ALL_CHF-3'), ['| RULE_ALL_CHF-3#nominal | `a.spec.ts` |', '| RULE_ALL_CHF-4#refus | `b.spec.ts` |']);
  const e = ecartsCas(t1, parId(t1));
  assert.equal(e.length, 1);
  assert.match(e[0].message, /RULE_ALL_CHF-4 n'est ni sur `Règles:` ni sur `Prouve:`/);
  const t1b = { ...t1, texte: t1.texte.replace('Règles: RULE_ALL_CHF-3', 'Règles: RULE_ALL_CHF-3\nProuve: RULE_ALL_CHF-4') };
  assert.deepEqual(ecartsCas(t1b, parId(t1b)), []);
  assert.equal(renvoiDeCas('sans test : prouvé par .02', 'SPEC_ALL_CHF-1.01'), 'SPEC_ALL_CHF-1.02');
  assert.equal(renvoiDeCas('laissé à `SPEC_ALL_CHF-1.03`', 'SPEC_ALL_CHF-1.01'), 'SPEC_ALL_CHF-1.03');
  const t2 = avecSurfaces(ticket('02', 'Règles: RULE_ALL_CHF-3'), ['| écran | `c.spec.ts` |']);
  const t3 = avecSurfaces(ticket('03', 'Règles: RULE_ALL_CHF-3'), ['| RULE_ALL_CHF-3#limite | sans test : laissé à .02 |']);
  const e3 = ecartsCas(t3, parId(t2, t3));
  assert.equal(e3.length, 1);
  assert.match(e3[0].message, /laissé à SPEC_ALL_CHF-1\.02, qui ne le cite pas/);
  const t2b = avecSurfaces(ticket('02', 'Règles: RULE_ALL_CHF-3'), ['| RULE_ALL_CHF-3#limite | `c.spec.ts` |']);
  assert.deepEqual(ecartsCas(t3, parId(t2b, t3)), []);
  assert.match(ecartsCas(avecSurfaces(t3, ['| RULE_ALL_CHF-3#limite | sans test : prouvé par .07 |']), parId(t3))[0].message, /qui n'existe pas/);
});

test('5. un ticket cité hors de la chaîne Blocked by: est une erreur ; en amont ou en aval, de proche en proche, il passe ; le ## Comments n’est pas lu', () => {
  const t1 = ticket('01', 'Blocked by: —');
  const t2 = ticket('02', 'Blocked by: 01');
  const t3 = ticket('03', 'Blocked by: 02', 'Reprend la forme de .01 ; la suite est en SPEC_ALL_CHF-1.04.');
  const t4 = ticket('04', 'Blocked by: 03');
  const t5 = ticket('05', 'Blocked by: 01', 'Voir .03 pour le contexte.');
  const g = grapheBloquants(parId(t1, t2, t3, t4, t5));
  assert.deepEqual(ecartsChaine(t3, g), [], '.01 en amont, .04 en aval');
  const e = ecartsChaine(t5, g);
  assert.equal(e.length, 1);
  assert.match(e[0].message, /SPEC_ALL_CHF-1\.03 est cité, mais n'est pas sur la chaîne/);
  const commente = { ...t5, texte: `${t5.texte.replace('Voir .03 pour le contexte.', '')}\n## Comments\n\n- Voir .03.\n` };
  assert.deepEqual(ecartsChaine(commente, g), []);
});

test('6. la colonne « Bloqué par » de la spec qui diffère de la ligne Blocked by: du ticket est une erreur', () => {
  const t1 = ticket('01', 'Blocked by: —');
  const t2 = ticket('02', 'Blocked by: 01');
  const spec = (cellule) => ({
    chemin: 'docs/features/licence/all/SPEC_ALL_CHF-1-licence.spec.md',
    texte: `# SPEC_ALL_CHF-1 — Licence\n\n## Tickets\n\n| Ticket | Objet | Bloqué par |\n| --- | --- | --- |\n| SPEC_ALL_CHF-1.01 | a | — |\n| SPEC_ALL_CHF-1.02 | b | ${cellule} |\n`,
  });
  assert.deepEqual(ecartsTableSpec(spec('01'), parId(t1, t2)), []);
  const e = ecartsTableSpec(spec('—'), parId(t1, t2));
  assert.equal(e.length, 1);
  assert.match(e[0].message, /SPEC_ALL_CHF-1\.02 : la colonne « Bloqué par » dit —, sa ligne `Blocked by:` dit 01/);
});

test('7. une entrée du registre qui n’est pas une question, ou tranchée sans réponse, est une erreur ; une question renvoyée sans entrée aussi', () => {
  const registre = {
    chemin: 'docs/questions-ouvertes.md',
    texte:
      '# Questions ouvertes\n\n## Questions\n\n### Le foyer compte-t-il les mineurs ?\n- Ouverte le : 2026-11-02\n- Tranchée le : —\n\n### Le plafond du foyer\n- Ouverte le : 2026-11-03\n- Tranchée le : 2026-11-20\n\n### Le tarif réduit vaut-il hors saison ?\n- Tranchée le : 2026-11-21 — RULE_ALL_CHF-3\n',
  };
  const e = ecartsRegistre(registre);
  assert.deepEqual(
    e.map((x) => [x.ligne, /pas une question/.test(x.message) ? 'question' : 'réponse']),
    [
      [9, 'question'],
      [11, 'réponse'],
    ],
  );
  assert.deepEqual(ecartsRegistre(registre, new Set([5, 6])), [], 'seules les entrées changées sont jugées');
  const t = ticket('01', 'Blocked by: —', 'Renvoyé au registre (`docs/questions-ouvertes.md`) : « Le foyer compte-t-il les mineurs ? » et « Le parrain paie-t-il ? »');
  const r = ecartsRenvoisRegistre(t, registre);
  assert.equal(r.length, 1);
  assert.match(r[0].message, /« Le parrain paie-t-il \? » renvoyée au registre sans entrée/);
  const ancre = ticket('01', 'Blocked by: —', 'Voir [la question](../../../../questions-ouvertes.md#le-plafond-du-foyer) et [l’autre](questions-ouvertes.md#absente).');
  assert.deepEqual(
    ecartsRenvoisRegistre(ancre, registre).map((x) => x.message.slice(0, 32)),
    ['renvoi au registre (#absente) sa'],
  );
});

test('9. une décision que la carte du sujet marque remplacée, encore citée par un ticket, est une erreur', () => {
  const carte = {
    chemin: 'docs/features/licence/all/SPEC_ALL_CHF-1-licence.map.md',
    texte: '# Carte\n\nSujet: sujet/licence\n\n## Decisions-so-far\n\n- ~~A-1 — le chiffre est arrondi à l’euro~~\n- A-2 — un foyer a un titulaire (remplacée par A-4)\n- A-3 — le chiffre est arrondi au centime\n- A-4 — remplace A-2 : un foyer a deux titulaires au plus\n',
  };
  const t = ticket('01', 'Blocked by: —', 'Suivre A-1 et A-2, puis A-3 et A-4.');
  assert.deepEqual(
    ecartsDecisions(t, [carte]).map((x) => x.message.slice(0, 4)),
    ['A-1 ', 'A-2 '],
  );
  assert.deepEqual(ecartsDecisions(ticket('01', 'Blocked by: —', 'Suivre A-3.'), [carte]), []);
});

test('une PR, un ticket : un fichier de documentation hors du ticket est une erreur, un fichier de code un avertissement ; le gate refuse un ticket ouvert sur deux groupes de règles', () => {
  const t = ticket('01', 'Règles: RULE_ALL_CHF-3\nFichiers chauds: `apps/api/src/licence/`, `docs/metier/glossaire-licence.md`');
  const r = ecartsUnePrUnTicket({
    fichiers: [t.chemin, REGLE, 'apps/api/src/licence/chiffre.ts', 'docs/metier/glossaire-licence.md', 'docs/adr/ADR_ALL_ARC-9-x.md', 'apps/web/src/page.ts', 'docs/index.json'],
    ticket: t,
    annexes: [REGLE],
    generes: ['docs/index.json'],
  });
  assert.deepEqual(r.erreurs.map((e) => e.chemin), ['docs/adr/ADR_ALL_ARC-9-x.md']);
  assert.deepEqual(r.avertissements.map((e) => e.chemin), ['apps/web/src/page.ts']);
  assert.deepEqual(groupesDeRegles(['RULE_ALL_CHF-3', 'RULE_ALL_CHF-4', 'RULE_ALL_LIC-1']), ['ALL_CHF', 'ALL_LIC']);
  assert.deepEqual(groupesDeRegles(['RULE_ALL_LIC-3', 'RULE_NORD_LIC-5']), ['NORD_LIC'], 'une règle de socle rejoint le groupe de son instance');
  assert.deepEqual(groupesDeRegles(['RULE_NORD_LIC-5', 'RULE_SUD_LIC-1']), ['NORD_LIC', 'SUD_LIC'], 'jamais le seul trigramme');
  const nom = 'SPEC_ALL_CHF-1-licence.01.issue.md';
  const texte = (status, regles) => `# SPEC_ALL_CHF-1.01 — Objet\n\nStatus: ${status}\nType: task\nRègles: ${regles}\n`;
  const regleExiste = () => true;
  const deux = controlerTicket({ nom, texte: texte('needs-triage', 'RULE_ALL_CHF-3, RULE_ALL_LIC-1'), existe: () => true, regleExiste });
  assert.ok(deux.erreurs.some((e) => /couvre 2 groupes de règles \(ALL_CHF, ALL_LIC\)/.test(e.message)));
  for (const [status, regles] of [
    ['needs-triage', 'RULE_ALL_CHF-3, RULE_ALL_CHF-4'],
    ['Fait — PR #12', 'RULE_ALL_CHF-3, RULE_ALL_LIC-1'],
  ])
    assert.ok(!controlerTicket({ nom, texte: texte(status, regles), existe: () => true, regleExiste }).erreurs.some((e) => /groupes de règles/.test(e.message)), `${status} ${regles}`);
});

test('la ligne de commande : seuls les fichiers que la branche change sont jugés ; --indexe juge l’index ; sans base, rien ; --pr juge « une PR, un ticket » sur la branche', () => {
  const ecrire = (d, fichiers) => {
    for (const [c, t] of Object.entries(fichiers)) {
      mkdirSync(dirname(join(d.travail, c)), { recursive: true });
      writeFileSync(join(d.travail, c), t);
    }
  };
  const ancienne = regle('Une **notion inconnue** existe déjà.');
  const d = depotJouet({ fichiers: { 'GLOSSARY.md': GLOSSAIRE.texte, [REGLE]: ancienne.texte } });
  const lancer = (...args) => spawnSync(process.execPath, [script('verify/coherence-doc.mjs'), ...args], { cwd: d.travail, env: { ...SANS_BRANCHE_DE_CI, PATH: d.bin, PROJET_RACINE: d.travail }, encoding: 'utf8' });
  d.git('fetch', '-q', 'origin');
  let r = lancer();
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /OK — 0 fichier\(s\) depuis origin\/develop/, 'la documentation d’avant n’est pas jugée');
  d.git('switch', '-q', '-c', 'feat/spec-all-chf-1-01-chiffre');
  const regle2 = 'docs/metier/regles/all/RULE_ALL_CHF-4.md';
  const t = ticket('01', 'Règles: RULE_ALL_CHF-4\nFichiers chauds: —');
  ecrire(d, { [regle2]: regle('Le **chiffre fantôme** se calcule.').texte.replace('RULE_ALL_CHF-3', 'RULE_ALL_CHF-4'), [t.chemin]: t.texte });
  d.git('add', '-A');
  r = lancer('--indexe');
  assert.equal(r.status, 1, r.stdout);
  assert.match(r.stderr, /RULE_ALL_CHF-4\.md:6 : terme en gras « chiffre fantôme »/);
  assert.doesNotMatch(r.stderr, /notion inconnue/);
  d.git('commit', '-q', '-m', 'docs: chiffre');
  r = lancer();
  assert.equal(r.status, 1);
  assert.match(r.stderr, /chiffre fantôme/);
  ecrire(d, { [regle2]: regle('Le **chiffre fantôme** se calcule.').texte.replace('RULE_ALL_CHF-3', 'RULE_ALL_CHF-4').replace('**chiffre fantôme**', 'chiffre'), 'docs/adr/ADR_ALL_ARC-9-hors.md': '# Hors\n' });
  d.git('add', '-A');
  d.git('commit', '-q', '-m', 'docs: hors du ticket');
  r = lancer('--base', 'origin/develop', '--pr');
  assert.equal(r.status, 1, r.stdout);
  assert.match(r.stderr, /docs\/adr\/ADR_ALL_ARC-9-hors\.md:1 : fichier du diff que le ticket .* ne couvre pas/);
  assert.doesNotMatch(r.stderr, /RULE_ALL_CHF-4\.md:1 : fichier du diff/, 'la règle portée par Règles: est couverte');
  r = lancer('--base', 'origin/absente');
  assert.deepEqual([r.status, /rien n'est jugé/.test(r.stdout)], [0, true]);
});

test('la ligne de commande ne lit jamais une règle suivie par un lien symbolique : un fichier hors du dépôt ne se lit pas', () => {
  const d = depotJouet({ fichiers: { 'GLOSSARY.md': GLOSSAIRE.texte } });
  const lancer = (...args) => spawnSync(process.execPath, [script('verify/coherence-doc.mjs'), ...args], { cwd: d.travail, env: { ...SANS_BRANCHE_DE_CI, PATH: d.bin, PROJET_RACINE: d.travail }, encoding: 'utf8' });
  d.git('fetch', '-q', 'origin');
  d.git('switch', '-q', '-c', 'feat/spec-all-chf-1-02-lien');
  writeFileSync(join(d.travail, 'secret.md'), regle('Le **secret inconnu** est ailleurs.').texte.replace('RULE_ALL_CHF-3', 'RULE_ALL_CHF-5'));
  mkdirSync(join(d.travail, 'docs/metier/regles/all'), { recursive: true });
  symlinkSync('../../../../secret.md', join(d.travail, 'docs/metier/regles/all/RULE_ALL_CHF-5.md'));
  d.git('add', '-A');
  d.git('commit', '-q', '-m', 'docs: lien');
  const r = lancer();
  assert.doesNotMatch(r.stderr + r.stdout, /secret inconnu/, 'le contenu derrière le lien n’est jamais lu');
});

test('lireSousRacine : un chemin qui sort de la racine n\'est jamais lu', () => {
  const d = depotJouet();
  writeFileSync(join(d.travail, 'GLOSSARY.md'), 'dedans');
  writeFileSync(join(dirname(d.travail), 'secret.md'), 'dehors');
  assert.equal(lireSousRacine(d.travail, 'GLOSSARY.md'), 'dedans');
  assert.equal(lireSousRacine(d.travail, '../secret.md'), '');
  assert.equal(lireSousRacine(d.travail, join(dirname(d.travail), 'secret.md')), '');
  assert.equal(lireSousRacine(d.travail, 'absent.md'), '');
});
