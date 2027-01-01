// Banc du Relecteur (skill relecteur, lot 4) : `relecteur.mjs` joué comme la session le joue, dans une copie du
// dépôt jouet qui ne sert qu'à lui, avec les vrais scripts de la chaîne posés sur develop et le faux GitHub. Chaque
// cas monte son état, lance la sous-commande, et lit ce qu'elle écrit (sa ligne JSON) et ce qu'elle a fait sur
// GitHub (le journal du faux). Aucun réseau ; l'heure est posée (`RELECTEUR_HORLOGE_BANC`, `maintenant` du faux).
import assert from 'node:assert/strict';
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { depotJouet, script, sousPrQuiARecuDevelop } from '../../sujet/scripts/depot-jouet.mjs';

const ICI = dirname(fileURLToPath(import.meta.url));
const RELECTEUR = join(ICI, 'relecteur.mjs');
const CHAINE = join(ICI, '../..');
const DEBUT = Date.UTC(2026, 10, 20, 10, 0);
const iso = (ms) => new Date(ms).toISOString().replace(/\.000Z$/, 'Z');
const minute = (m) => iso(DEBUT + m * 60_000);
const CONTRAT = { cheminsSensibles: ['scripts/agent/**'], relecture: { depuis: '2026-11-20T09:00:00Z' } };
// Les calculs que le Relecteur joue, posés sur develop à côté de ceux que `publierChaine` pose déjà.
const CALCULS = [
  ['fusionner', 'decision-relecteur.mjs'],
  ['fusionner', 'verdict.mjs'],
  ['fusionner', 'double-relecture.mjs'],
  ['fusionner', 'meme-contenu.sh'],
  ['revue-adversariale', 'chemins-sensibles.mjs'],
];

// Le dépôt jouet, la chaîne sur develop, son contrat, et la copie du Relecteur (un clone d'origin).
function monter({ contrat = CONTRAT, superficiel = false, horloge = 30 } = {}) {
  const d = depotJouet();
  d.publierChaine();
  for (const [skill, nom] of CALCULS) d.ecrire(`scripts/chaine/${nom}`, readFileSync(script(skill, nom), 'utf8'));
  if (contrat !== null) d.ecrire('.claude/chaine.json', `${JSON.stringify(contrat, null, 2)}\n`);
  d.commit('chore: calculs et contrat');
  d.git('push', '-q', 'origin', 'HEAD:develop');
  const dossier = join(d.racine, 'relecteur');
  execFileSync('git', ['clone', '-q', ...(superficiel ? ['--depth', '1', `file://${d.origine}`] : [d.origine]), dossier], { env: d.env });
  const env = { ...d.env, RELECTEUR_HORLOGE_BANC: String(DEBUT + horloge * 60_000) };
  const lancer = (...args) => spawnSync(process.execPath, [RELECTEUR, ...args], { cwd: dossier, env, encoding: 'utf8', timeout: 120_000 });
  const enFond = (...args) =>
    new Promise((fini) => {
      const p = spawn(process.execPath, [RELECTEUR, ...args], { cwd: dossier, env });
      let erreur = '';
      p.stderr.on('data', (c) => (erreur += c));
      p.on('close', (status) => fini({ status, stderr: erreur }));
    });
  const json = (r) => r.stdout.split('\n').filter(Boolean).map((l) => JSON.parse(l));
  // Un calcul de develop remplacé par un talon (un calcul en panne, ou qui rend ce que le cas veut).
  const talon = (nom, corps) => {
    d.git('switch', '-q', 'develop');
    d.ecrire(`scripts/chaine/${nom}`, corps);
    d.commit(`test: talon ${nom}`);
    d.git('push', '-q', 'origin', 'HEAD:develop');
  };
  return { ...d, dossier, env, lancer, enFond, json, talon };
}
// `distribuer`, avec le sommet et le couple que le geste nommait.
const distribuer = (d, sha, couple, ...args) => d.lancer('distribuer', '12', '--sommet', sha, '--couple', couple, ...args);
const ajouter = (d, ...commentaires) => {
  const p = d.etat().pulls[0];
  p.commentaires.push(...commentaires.map(([body, m]) => ({ body, created_at: minute(m) })));
  d.github({ pulls: [p] });
};

const DEMANDE = (sha) => `À relire — sommet ${sha} — Session: session_auteur — Conducteur: session_conducteur`;
const verdict = (sha, tour, session, mot, { bloquants = mot === 'refusé' ? 1 : 0, securite = null } = {}) =>
  ['<!-- relecture:verdict -->', `Sommet relu: ${sha}`, `Tour: ${tour}`, `Verdict: ${mot}`, `Bloquants: ${bloquants}`, `Session: ${session}`, ...(securite ? [`/security-review: ${securite}`] : []), '', '- constats'].join('\n');
// Le plafond (spec relecture-bornee, A-8, A-9) : au premier d'une PR, le plafond d'office ; au second, la décision attendue.
const RESTREINT = (sha, tour = 3) => `Plafond — régime restreint — tour ${tour} — sommet ${sha}`;
const OFFICE = "PR 12 : plafond au troisième tour refusé, régime restreint posé d'office";
const LIGNES_OFFICE = [
  ['auteur', 'session_auteur', 'verdict écrit sur la PR 12 : refusé ; plafond au troisième tour refusé : régime restreint, seuls la sécurité et les règles hautes bloquent encore'],
  ['conducteur', 'session_conducteur', OFFICE],
  ['architecte', null, OFFICE],
];
const ATTENDUE = 'PR 12 : plafond atteint au troisième tour refusé, décision attendue';
const LIGNES_SECOND = [['auteur', 'session_auteur', 'verdict écrit sur la PR 12 : refusé'], ['conducteur', 'session_conducteur', ATTENDUE], ['architecte', null, ATTENDUE]];
// Un plafond et une décision avant les trois tours : le plafond qui suit est le second.
const AVANT_SECOND = [['Plafond — décision attendue', 1], ['Décision de plafond — ticket récrit, la PR repart', 1]];
// Les commentaires du plafond attendus sur la PR : celui que le geste écrit, plus ceux déjà là avant les trois tours.
const ecrits = (cas, sha) => 1 + cas.avant.filter(([corps]) => corps === cas.commentaire(sha)).length;
const PLAFONDS = [
  { nom: 'premier plafond', avant: [], commentaire: RESTREINT, lignes: LIGNES_OFFICE, rejeu: "PR 12 : régime restreint posé d'office, redemande de relecture attendue" },
  { nom: 'second plafond', avant: AVANT_SECOND, commentaire: () => 'Plafond — décision attendue', lignes: LIGNES_SECOND, rejeu: 'PR 12 : décision de plafond attendue' },
];
const distribution = (tour, sha, sessions, suite = '') => `Relecture — tour ${tour} — sommet ${sha} — sessions ${sessions.join(', ')}${suite}`;
// Ce que `distribuer` écrit depuis 9.37.0 : la distribution, puis ` — exigés <n>`, le nombre de verdicts que le Relecteur
// exige pour ce sommet (deux avec ` (double)`), que le capitaine lit sans le recalculer.
const ecrite = (tour, sha, sessions, suite = '') => `${distribution(tour, sha, sessions, suite)} — exigés ${suite.includes('(double)') ? 2 : 1}`;

// Une PR 12 vers develop, ouverte à 10 h, qui porte `à-relire` et la demande de son auteur ; ses commentaires datés
// à la minute (`[corps, minute]`). `maintenant` du faux : la minute 30, l'heure du Relecteur.
function pr(d, { fichiers = { 'src/a.mjs': 'export const a = 1;\n' }, commentaires = null, labels = ['à-relire'], ouverte = minute(0), base = 'develop', tete = 'feat/a', depuis = 'develop' } = {}) {
  const sha = d.branche(tete, `origin/${depuis}`, fichiers);
  const fil = (commentaires ?? [[DEMANDE(sha), 1]]).map(([body, m]) => ({ body, created_at: minute(m) }));
  d.github({ pulls: [{ number: 12, title: 'feat(a): a', base, head: tete, labels, created_at: ouverte, commentaires: fil }], maintenant: minute(30) });
  return sha;
}
const ecritures = (d) => d.journal().map((e) => `${e.methode} ${decodeURIComponent(e.route)}${e.champs['labels[]'] ? ` ${e.champs['labels[]']}` : ''}`);

test('la file : une PR en régime 8 seulement — clé sur la base et PR ouverte après `depuis` ; une clé mal formée se dit, jamais une file vide', () => {
  const sans = monter({ contrat: { cheminsSensibles: [] } });
  pr(sans);
  assert.deepEqual(sans.json(sans.lancer('passe')).map((g) => [g.pr, g.geste, g.raison]), [[12, 'hors-regime', 'régime 7']]);
  const d = monter();
  pr(d, { ouverte: '2026-11-20T08:59:00Z' });
  assert.deepEqual(d.json(d.lancer('passe')).map((g) => [g.geste, g.raison]), [['hors-regime', 'régime 7']], 'ouverte avant la repose : régime 7');
  const meme = monter();
  pr(meme, { ouverte: '2026-11-20T09:00:00Z' });
  assert.deepEqual(meme.json(meme.lancer('passe')).map((g) => g.raison), ['régime 7'], 'ouverte à l’instant même de `depuis` : pas après');
  const principale = monter();
  pr(principale, { base: 'main', depuis: 'develop' });
  assert.deepEqual(principale.json(principale.lancer('passe')).map((g) => [g.geste, g.raison]), [['hors-regime', 'base hors de la chaîne']]);
  for (const relecture of [{ depuis: 'demain' }, { depuis: '2026-11-20T09:00:00Z', delai: 0 }, { depuis: '2026-11-20T09:00:00Z', sensible: { modele: 'opus', effort: 'fort' } }, null]) {
    const m = monter({ contrat: { relecture } });
    pr(m);
    assert.deepEqual(m.json(m.lancer('passe')).map((g) => g.geste), ['contrat-illisible'], JSON.stringify(relecture));
  }
});

test('l’interrupteur `relecture.mode` (décision du produit du 2026-12-09) : absent ou `active`, la PR se distribue ; `suspendue`, `hors-regime` raison `relecture suspendue`, rien n’est écrit, la veille ne réveille personne ; une autre valeur, `contrat-illisible`', () => {
  for (const [mode, attendu] of [[undefined, 'distribuer'], ['active', 'distribuer'], ['suspendue', 'hors-regime']]) {
    const d = monter({ contrat: { ...CONTRAT, relecture: { ...CONTRAT.relecture, ...(mode ? { mode } : {}) } } });
    pr(d);
    const [g] = d.json(d.lancer('passe'));
    assert.equal(g.geste, attendu, String(mode));
    if (mode === 'suspendue') {
      assert.equal(g.raison, 'relecture suspendue');
      assert.deepEqual(d.journal(), [], 'rien n’est écrit sur GitHub');
      assert.equal(d.lancer('veille', '--pause', '0', '--sondes', '1').stdout, 'VEILLE FINIE\nSOURDINES aucune\n', 'la veille ne réveille personne');
    }
  }
  const m = monter({ contrat: { ...CONTRAT, relecture: { ...CONTRAT.relecture, mode: 'pause' } } });
  pr(m);
  assert.deepEqual(m.json(m.lancer('passe')).map((g) => g.geste), ['contrat-illisible']);
});

test('nominal : distribuer (r6), écrire la distribution après la session, attendre (r5), puis `à-fusionner` posée avant que `à-relire` parte, une ligne à l’auteur et au conducteur, et rien au passage suivant', () => {
  const d = monter();
  const sha = pr(d);
  const [g] = d.json(d.lancer('passe'));
  assert.deepEqual([g.regle, g.geste, g.tour, g.sommet, g.nombre, g.faits], [6, 'distribuer', 1, sha, 1, { sensible: false, exiges: 1, modele: 'opus', effort: 'medium', auteur: 'session_auteur', conducteur: 'session_conducteur' }]);
  const joue = d.json(d.lancer('jouer', '12'))[0];
  assert.deepEqual([joue.geste, joue.joue], ['distribuer', false], 'un geste de session : jouer n’écrit rien');
  assert.deepEqual(ecritures(d), []);
  const r = distribuer(d, sha, 'opus/medium', 'session_rel1');
  assert.equal(r.status, 0, r.stderr);
  assert.equal(d.json(r)[0].distribution, ecrite(1, sha, ['session_rel1']));
  assert.equal(d.etat().pulls[0].commentaires.at(-1).body, ecrite(1, sha, ['session_rel1']));
  assert.equal(distribuer(d, sha, 'opus/medium', 'session_rel2').status, 3, 'le tour est distribué : le geste a changé');
  assert.deepEqual(d.json(d.lancer('passe')).map((x) => [x.regle, x.geste, x.raison]), [[5, 'rien', 'attente']]);
  const p = d.etat().pulls[0];
  p.commentaires.push({ body: verdict(sha, 1, 'session_rel1', 'validé'), created_at: minute(31) });
  d.github({ pulls: [p] });
  const fin = d.json(d.lancer('jouer', '12'))[0];
  assert.deepEqual([fin.regle, fin.geste, fin.poser, fin.retirer, fin.joue], [2, 'etiqueter', 'à-fusionner', ['à-relire'], true]);
  assert.deepEqual(fin.lignes.map((l) => [l.a, l.session, l.texte]), [['auteur', 'session_auteur', 'verdict écrit sur la PR 12 : validé'], ['conducteur', 'session_conducteur', 'verdict écrit sur la PR 12 : validé']]);
  assert.deepEqual(ecritures(d).slice(-2), ['POST issues/12/labels à-fusionner', 'DELETE issues/12/labels/à-relire'], 'la nouvelle avant l’ancienne');
  assert.deepEqual(d.etat().pulls[0].labels, ['à-fusionner']);
  const encore = d.json(d.lancer('jouer', '12'))[0];
  assert.deepEqual([encore.geste, encore.raison, encore.joue, encore.lignes], ['rien', 'etiquette-en-place', false, []]);
});

test('les étiquettes se comparent en NFC : `à-fusionner` décomposée est déjà posée (après le verdict, un passage rejoué), aucune pose, aucune ligne', () => {
  const d = monter();
  const sha = pr(d, { labels: ['a\u0300-relire', 'a\u0300-fusionner'] });
  ajouter(d, [distribution(1, sha, ['session_rel1']), 2], [verdict(sha, 1, 'session_rel1', 'validé'), 3]);
  d.github({ pulls: [{ ...d.etat().pulls[0], evenements: [{ event: 'labeled', label: 'a\u0300-fusionner', created_at: minute(4) }] }] });
  const g = d.json(d.lancer('jouer', '12'))[0];
  assert.deepEqual([g.geste, g.poser, g.lignes], ['etiqueter', 'à-fusionner', []]);
  assert.ok(!ecritures(d).some((e) => e.startsWith('POST')), 'rien de posé');
});

test('une étiquette déjà posée après la marque la plus récente (un passage rejoué) n’envoie aucune ligne : l’ancienne est retirée, sans redire le verdict', () => {
  const d = monter();
  const sha = pr(d, { labels: ['à-relire', 'à-fusionner'] });
  const p = d.etat().pulls[0];
  p.commentaires.push({ body: distribution(1, sha, ['session_rel1']), created_at: minute(2) }, { body: verdict(sha, 1, 'session_rel1', 'validé'), created_at: minute(3) });
  p.evenements = [{ event: 'labeled', label: 'à-fusionner', created_at: minute(4) }];
  d.github({ pulls: [p] });
  const g = d.json(d.lancer('jouer', '12'))[0];
  assert.deepEqual([g.geste, g.poser, g.retirer, g.lignes], ['etiqueter', 'à-fusionner', ['à-relire'], []]);
  assert.deepEqual(ecritures(d), ['DELETE issues/12/labels/à-relire']);
});

test('ticket 66, décision du 2026-12-07 (un chemin sensible exige deux relectures, avis ` (double)`) — sur un chemin sensible, un refus sans « /security-review: lancée » rend la PR à son auteur ; le couple de la session est celui des PR sensibles', () => {
  const d = monter();
  const sha = pr(d, { fichiers: { 'scripts/agent/garde.mjs': 'export const g = 1;\n' } });
  const [g] = d.json(d.lancer('passe'));
  assert.deepEqual([g.geste, g.faits.sensible, g.faits.modele, g.faits.effort], ['distribuer', true, 'opus', 'xhigh']);
  const p = d.etat().pulls[0];
  p.commentaires.push({ body: distribution(1, sha, ['session_rel1'], ' (double)'), created_at: minute(2) }, { body: verdict(sha, 1, 'session_rel1', 'refusé'), created_at: minute(3) });
  d.github({ pulls: [p] });
  const refus = d.json(d.lancer('jouer', '12'))[0];
  assert.deepEqual([refus.regle, refus.geste, refus.poser], [4, 'etiqueter', 'à-reprendre']);
  assert.deepEqual(d.etat().pulls[0].labels, ['à-reprendre']);
  // Un `validé` sans la ligne, lui, reste incomplet : la session est relancée, la distribution redite.
  const v = monter();
  const s2 = pr(v, { fichiers: { 'scripts/agent/garde.mjs': 'export const g = 2;\n' } });
  const q = v.etat().pulls[0];
  q.commentaires.push({ body: distribution(1, s2, ['session_rel1'], ' (double)'), created_at: minute(2) }, { body: verdict(s2, 1, 'session_rel1', 'validé'), created_at: minute(3) });
  v.github({ pulls: [q] });
  assert.deepEqual(v.json(v.lancer('passe')).map((x) => [x.regle, x.geste, x.session]), [[5, 'reecrire', 'session_rel1']]);
  const r = distribuer(v, s2, 'opus/xhigh');
  assert.equal(r.status, 0, r.stderr);
  assert.equal(v.json(r)[0].distribution, ecrite(1, s2, ['session_rel1'], ' (relance session_rel1) (double)'));
});

test('règle 5 : une session que le modèle lit morte est remplacée une fois, la distribution redite `(remplace …)` ; sans l’état, on attend', () => {
  const d = monter();
  const sha = pr(d);
  const p = d.etat().pulls[0];
  p.commentaires.push({ body: distribution(1, sha, ['session_rel1']), created_at: minute(2) });
  d.github({ pulls: [p] });
  assert.equal(d.json(d.lancer('jouer', '12'))[0].raison, 'attente');
  const etats = join(d.racine, 'sessions.json');
  writeFileSync(etats, JSON.stringify({ session_rel1: 'morte' }));
  const g = d.json(d.lancer('jouer', '12', '--sessions', etats))[0];
  assert.deepEqual([g.geste, g.session, g.cause], ['remplacer', 'session_rel1', 'morte']);
  assert.equal(distribuer(d, sha, 'opus/medium', 'session_rel2').status, 3, 'sans l’état, la décision n’est plus « remplacer »');
  assert.equal(distribuer(d, sha, 'opus/medium', 'a', 'b', '--sessions', etats).status, 2, 'remplacer attend une seule session');
  assert.equal(distribuer(d, sha, 'opus/medium', 'session_rel1', '--sessions', etats).status, 2, 'la remplaçante n’est pas la session remplacée');
  const r = distribuer(d, sha, 'opus/medium', 'session_rel2', '--sessions', etats);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(d.json(r)[0].distribution, ecrite(1, sha, ['session_rel2'], ' (remplace session_rel1)'));
  // Sans fichier : `--remplace` nomme la session hors service (A-180).
  const e = monter();
  const s2 = pr(e);
  ajouter(e, [distribution(1, s2, ['session_rel1']), 2]);
  const q = distribuer(e, s2, 'opus/medium', '--remplace', 'session_rel1', 'session_rel2');
  assert.equal(q.status, 0, q.stderr);
  assert.equal(e.json(q)[0].distribution, ecrite(1, s2, ['session_rel2'], ' (remplace session_rel1)'));
});

test('le plafond : au troisième tour refusé, `à-reprendre`, puis le commentaire du plafond (au premier, `Plafond — régime restreint — …` ; au second, `Plafond — décision attendue`) ; l’architecte prévenu', () => {
  for (const cas of PLAFONDS) {
    const d = monter();
    const sha = pr(d);
    const p = d.etat().pulls[0];
    let m = 2;
    for (const [body, a] of cas.avant) p.commentaires.push({ body, created_at: minute(a) });
    for (const tour of [1, 2, 3]) p.commentaires.push({ body: distribution(tour, sha, ['session_rel1']), created_at: minute(m++) }, { body: verdict(sha, tour, 'session_rel1', 'refusé'), created_at: minute(m++) });
    d.github({ pulls: [p] });
    const g = d.json(d.lancer('jouer', '12'))[0];
    assert.deepEqual([g.regle, g.geste, g.joue], [1, 'plafonner', true], cas.nom);
    assert.deepEqual(g.lignes.map((l) => [l.a, l.session, l.texte]), cas.lignes, cas.nom);
    assert.deepEqual(ecritures(d), ['POST issues/12/labels à-reprendre', 'POST issues/12/comments', 'DELETE issues/12/labels/à-relire'], `${cas.nom} : l’étiquette, puis le commentaire, puis le retrait (suite du ticket 66)`);
    assert.equal(d.etat().pulls[0].commentaires.at(-1).body, cas.commentaire(sha), cas.nom);
    assert.equal(d.json(d.lancer('jouer', '12'))[0].geste, 'rien', `${cas.nom} : rejoué, rien, aucune ligne de plus`);
  }
});

test('le plafond par type de PR (`relecture.plafondTours`) : une PR de documentation tombe au deuxième tour refusé (2 par défaut), une PR de code au troisième ; le réglage se lit sur la base', () => {
  const refuser = (d, sha, tours) => {
    const p = d.etat().pulls[0];
    let m = 2;
    for (const tour of tours) p.commentaires.push({ body: distribution(tour, sha, ['session_rel1']), created_at: minute(m++) }, { body: verdict(sha, tour, 'session_rel1', 'refusé'), created_at: minute(m++) });
    d.github({ pulls: [p] });
    return d.json(d.lancer('passe'))[0];
  };
  const doc = monter();
  const shaDoc = pr(doc, { fichiers: { 'docs/guide.md': '# Guide\n' } });
  const g = refuser(doc, shaDoc, [1, 2]);
  assert.deepEqual([g.regle, g.geste, g.commentaire], [1, 'plafonner', RESTREINT(shaDoc, 2)], 'documentation : deux tours');
  assert.equal(g.lignes[1].texte, "PR 12 : plafond au deuxième tour refusé, régime restreint posé d'office");
  const code = monter();
  assert.deepEqual([refuser(code, pr(code), [1, 2]).regle], [4], 'code : deux refus restent sous le plafond');
  const regle = monter({ contrat: { ...CONTRAT, relecture: { ...CONTRAT.relecture, plafondTours: { documentation: 3, code: 2 } } } });
  assert.deepEqual([refuser(regle, pr(regle, { fichiers: { 'docs/guide.md': '# Guide\n' } }), [1, 2]).regle], [4], 'documentation réglée à 3');
  const regleCode = monter({ contrat: { ...CONTRAT, relecture: { ...CONTRAT.relecture, plafondTours: { code: 2 } } } });
  assert.deepEqual([refuser(regleCode, pr(regleCode), [1, 2]).geste], ['plafonner'], 'code réglé à 2');
  for (const relecture of [{ double: 'toujours' }, { plafondTours: { documentation: 0 } }, { plafondTours: { tickets: 2 } }, { plafondTours: 2 }]) {
    const m = monter({ contrat: { ...CONTRAT, relecture: { ...CONTRAT.relecture, ...relecture } } });
    pr(m);
    assert.deepEqual(m.json(m.lancer('passe')).map((x) => x.geste), ['contrat-illisible'], JSON.stringify(relecture));
  }
});

test('« même contenu propre » : une PR que le capitaine a mise à jour avec develop garde son verdict', () => {
  const d = monter();
  const sha = pr(d);
  const p = d.etat().pulls[0];
  p.commentaires.push({ body: distribution(1, sha, ['session_rel1']), created_at: minute(2) }, { body: verdict(sha, 1, 'session_rel1', 'validé'), created_at: minute(3) });
  p.labels = ['à-fusionner'];
  d.github({ pulls: [p] });
  d.git('switch', '-q', 'develop');
  d.ecrire('README.md', 'jouet, develop avance\n');
  d.commit('docs: develop avance');
  d.git('push', '-q', 'origin', 'HEAD:develop');
  d.git('switch', '-q', 'feat/a');
  d.git('merge', '-q', '--no-edit', 'develop');
  d.git('push', '-q', 'origin', 'HEAD:feat/a');
  // Le tour validé vaut pour la tête, l'étiquette est en place : la note seule (`noter`, ticket 94), puis rien.
  const tete = d.git('rev-parse', 'HEAD').trim();
  assert.deepEqual(d.json(d.lancer('passe')).map((x) => [x.regle, x.geste, x.note?.tour, x.note?.sommet, x.note?.verdict]), [[2, 'noter', 1, sha, 'validé']]);
  const n = d.json(d.lancer('jouer', '12'))[0];
  assert.deepEqual([n.regle, n.geste, n.joue, n.lignes], [2, 'noter', true, []]);
  assert.deepEqual(ecritures(d), ['POST issues/12/comments'], 'la note seule, aucune étiquette');
  assert.match(d.etat().pulls[0].commentaires.at(-1).body, new RegExp(`^Même contenu — sommet ${tete} — tour 1 validé au sommet ${sha} — \\S`));
  assert.deepEqual(d.etat().pulls[0].labels, ['à-fusionner']);
  assert.deepEqual(d.json(d.lancer('passe')).map((x) => [x.regle, x.geste, x.raison]), [[2, 'rien', 'etiquette-en-place']]);
  // Un commit de l'auteur après le verdict : le contenu a changé, `à-reprendre` (r3).
  d.ecrire('src/a.mjs', 'export const a = 2;\n');
  d.commit('fix: a');
  d.git('push', '-q', 'origin', 'HEAD:feat/a');
  assert.deepEqual(d.json(d.lancer('passe')).map((x) => [x.regle, x.geste, x.poser]), [[3, 'etiqueter', 'à-reprendre']]);
});

// Ticket 94 : un tour refusé au sommet V, develop fusionné dans la branche (tête T, même contenu propre), `à-relire`
// reposée. Rend la PR montée, V et T.
function refusGarde() {
  const d = monter();
  const sha = pr(d);
  ajouter(d, [distribution(1, sha, ['session_rel1']), 2], [verdict(sha, 1, 'session_rel1', 'refusé'), 3]);
  d.git('switch', '-q', 'develop');
  d.ecrire('README.md', 'jouet, develop avance\n');
  d.commit('docs: develop avance');
  d.git('push', '-q', 'origin', 'HEAD:develop');
  d.git('switch', '-q', 'feat/a');
  d.git('merge', '-q', '--no-edit', 'develop');
  d.git('push', '-q', 'origin', 'HEAD:feat/a');
  const tete = d.git('rev-parse', 'HEAD').trim();
  ajouter(d, [DEMANDE(tete), 4]);
  return { d, sha, tete };
}
// La raison que rend le même calcul joué par le banc, dans le dossier du Relecteur (posé sur develop).
const raisonDuCalcul = (d, sommet, tete) => {
  const r = spawnSync('bash', ['scripts/chaine/meme-contenu.sh', sommet, tete, 'develop'], { cwd: d.dossier, env: d.env, encoding: 'utf8' });
  return r.stderr.split('\n').map((l) => l.trim()).filter(Boolean).at(-1);
};
const reposer = (d) => d.github({ pulls: [{ ...d.etat().pulls[0], labels: ['à-relire'] }] });

test('ticket 94 — un refus gardé (#17) : `à-reprendre`, puis la note de même contenu, puis le retrait de `à-relire` ; une seule note par tête et par tour', () => {
  const { d, sha, tete } = refusGarde();
  const g = d.json(d.lancer('jouer', '12'))[0];
  assert.deepEqual([g.regle, g.geste, g.poser, g.joue], [4, 'etiqueter', 'à-reprendre', true]);
  assert.deepEqual(g.lignes.map((l) => [l.a, l.texte]), [['auteur', 'verdict écrit sur la PR 12 : refusé'], ['conducteur', 'verdict écrit sur la PR 12 : refusé']]);
  assert.deepEqual(ecritures(d), ['POST issues/12/labels à-reprendre', 'POST issues/12/comments', 'DELETE issues/12/labels/à-relire']);
  const raison = raisonDuCalcul(d, sha, tete);
  assert.ok(raison, 'le calcul écrit sa raison');
  assert.equal(d.etat().pulls[0].commentaires.at(-1).body, `Même contenu — sommet ${tete} — tour 1 refusé au sommet ${sha} — ${raison}`, 'la raison à l’octet');
  // Le retrait perdu (la PR garde `à-relire` et `à-reprendre`), rejoué : l'étiquette est posée avant la note, mais la note
  // n'est pas une marque, la pose suit la marque la plus récente : aucune ligne ne repart, aucune seconde note.
  d.github({ pulls: [{ ...d.etat().pulls[0], labels: ['à-relire', 'à-reprendre'] }] });
  const perdu = d.json(d.lancer('jouer', '12'))[0];
  assert.deepEqual([perdu.geste, perdu.lignes, Object.hasOwn(perdu, 'note')], ['etiqueter', [], false]);
  assert.deepEqual(ecritures(d).slice(3), ['DELETE issues/12/labels/à-relire']);
  // `à-relire` reposée une deuxième fois : l'étiquette, aucune seconde note.
  reposer(d);
  const avant = d.journal().length;
  const encore = d.json(d.lancer('jouer', '12'))[0];
  assert.deepEqual([encore.regle, encore.geste, encore.poser], [4, 'etiqueter', 'à-reprendre']);
  assert.deepEqual(ecritures(d).slice(avant), ['POST issues/12/labels à-reprendre', 'DELETE issues/12/labels/à-relire']);
});

test('ticket 94 — la note refusée : la ligne JSON et ses lignes d’abord, puis la sortie 7, `à-relire` reste ; le refus levé, la note écrite sans renvoyer de ligne', () => {
  const { d, sha, tete } = refusGarde();
  d.github({ commentairesRefuses: '^Même contenu — ' });
  const r = d.lancer('jouer', '12');
  assert.equal(r.status, 7, r.stderr);
  const g = d.json(r)[0];
  assert.deepEqual([g.geste, g.joue], ['etiqueter', true]);
  assert.deepEqual(g.lignes.map((l) => [l.a, l.session, l.texte]), [['auteur', 'session_auteur', 'verdict écrit sur la PR 12 : refusé'], ['conducteur', 'session_conducteur', 'verdict écrit sur la PR 12 : refusé']]);
  assert.deepEqual(d.etat().pulls[0].labels, ['à-relire', 'à-reprendre']);
  d.github({ commentairesRefuses: false });
  const rejoue = d.lancer('jouer', '12');
  assert.equal(rejoue.status, 0, rejoue.stderr);
  const h = d.json(rejoue)[0];
  assert.deepEqual([h.geste, h.lignes], ['etiqueter', []], 'l’étiquette posée après la marque la plus récente : aucune ligne ne repart');
  assert.match(d.etat().pulls[0].commentaires.at(-1).body, new RegExp(`^Même contenu — sommet ${tete} — tour 1 refusé au sommet ${sha} — \\S`));
  assert.deepEqual(d.etat().pulls[0].labels, ['à-reprendre']);
});

test('ticket 94 — la raison manque (un calcul qui sort en 0 sans rien sur sa sortie d’erreur) : la note dit `sans raison écrite`', () => {
  const { d, sha, tete } = refusGarde();
  d.talon('meme-contenu.sh', '#!/usr/bin/env bash\necho même\nexit 0\n');
  const r = d.lancer('jouer', '12');
  assert.equal(r.status, 0, r.stderr);
  assert.equal(d.etat().pulls[0].commentaires.at(-1).body, `Même contenu — sommet ${tete} — tour 1 refusé au sommet ${sha} — sans raison écrite`);
});

test('une sous-PR vers un sujet : le diff propre est celui de `sujet.sh a-juger`, depuis le départ sur le sujet, pas tout ce que le sujet apporte à develop', () => {
  const d = monter();
  d.branche('sujet/demo', 'origin/develop', { 'scripts/agent/sujet.mjs': 'export const s = 1;\n' }, 'chore(sujet): demo');
  pr(d, { base: 'sujet/demo', depuis: 'sujet/demo', tete: 'feat/b', fichiers: { 'src/b.mjs': 'export const b = 1;\n' } });
  const [g] = d.json(d.lancer('passe'));
  assert.deepEqual([g.base, g.geste, g.faits.sensible, g.faits.exiges], ['sujet/demo', 'distribuer', false, 1], 'le chemin sensible du sujet n’est pas dans le diff de la sous-PR');
  const e = monter();
  e.branche('sujet/demo', 'origin/develop', { 'docs/demo.md': 'demo\n' }, 'chore(sujet): demo');
  pr(e, { base: 'sujet/demo', depuis: 'sujet/demo', tete: 'feat/c', fichiers: { 'scripts/agent/c.mjs': 'export const c = 1;\n' } });
  assert.equal(e.json(e.lancer('passe'))[0].faits.sensible, true);
});

test('`relecture.securityReview` à `livraison`, décision du 2026-12-07 (deux avis validés, un chemin sensible exige deux relectures) : une sous-PR de sujet sensible entre sur ses `validé` sans « /security-review: lancée », au couple sensible ; une PR vers develop la garde exigée', () => {
  const contrat = { ...CONTRAT, relecture: { ...CONTRAT.relecture, securityReview: 'livraison' } };
  const valide = (d, sha) => {
    const p = d.etat().pulls[0];
    p.commentaires.push(
      { body: distribution(1, sha, ['session_rel1'], ' (double)'), created_at: minute(2) },
      { body: verdict(sha, 1, 'session_rel1', 'validé', { securite: 'non requise' }), created_at: minute(3) },
      { body: distribution(1, sha, ['session_rel1', 'session_rel2'], ' (complète) (double)'), created_at: minute(4) },
      { body: verdict(sha, 1, 'session_rel2', 'validé', { securite: 'non requise' }), created_at: minute(5) },
    );
    d.github({ pulls: [p] });
    return d.json(d.lancer('passe'))[0];
  };
  const d = monter({ contrat });
  d.branche('sujet/demo', 'origin/develop', { 'docs/demo.md': 'demo\n' }, 'chore(sujet): demo');
  const sha = pr(d, { base: 'sujet/demo', depuis: 'sujet/demo', tete: 'feat/c', fichiers: { 'scripts/agent/c.mjs': 'export const c = 1;\n' } });
  const [g] = d.json(d.lancer('passe'));
  assert.deepEqual([g.geste, g.faits.sensible, g.faits.effort], ['distribuer', true, 'xhigh'], 'le couple reste celui des PR sensibles');
  assert.deepEqual([valide(d, sha).geste, d.etat().pulls[0].labels], ['etiqueter', ['à-relire']]);
  assert.equal(d.json(d.lancer('jouer', '12'))[0].poser, 'à-fusionner', 'à la livraison : la sous-PR entre sans la ligne');
  const e = monter({ contrat });
  const s2 = pr(e, { fichiers: { 'scripts/agent/garde.mjs': 'export const g = 1;\n' } });
  const h = valide(e, s2);
  assert.deepEqual([h.regle, h.geste], [5, 'reecrire'], 'vers develop : la ligne reste exigée, le verdict se lit incomplet');
});

test('un diff propre qui ne se lit pas (la tête est introuvable) : sa cause tracée, l’architecte prévenu ; jamais une distribution', () => {
  const d = monter();
  pr(d);
  const p = d.etat().pulls[0];
  p.sha = '1'.repeat(40);
  d.github({ pulls: [p] });
  const g = d.json(d.lancer('jouer', '12'))[0];
  assert.deepEqual([g.geste, g.joue], ['illisible', true]);
  assert.match(d.etat().pulls[0].commentaires.at(-1).body, /^Lecture illisible — tête introuvable : 1{40} /);
  assert.deepEqual(g.lignes.map((l) => l.a), ['architecte']);
});

test('la préparation : un clone superficiel est approfondi (A-126) ; un dossier pas propre, ou sans les calculs, sort en 6 sans rien lire', () => {
  const s = monter({ superficiel: true });
  pr(s);
  assert.equal(spawnSync('git', ['rev-parse', '--is-shallow-repository'], { cwd: s.dossier, encoding: 'utf8' }).stdout.trim(), 'true');
  assert.deepEqual(s.json(s.lancer('passe')).map((g) => g.geste), ['distribuer']);
  assert.equal(spawnSync('git', ['rev-parse', '--is-shallow-repository'], { cwd: s.dossier, encoding: 'utf8' }).stdout.trim(), 'false');
  writeFileSync(join(s.dossier, 'brouillon.txt'), 'x\n');
  const sale = s.lancer('passe');
  assert.deepEqual([sale.status, /pas propre/.test(sale.stderr)], [6, true]);
  const nu = monter({ contrat: null });
  execFileSync('git', ['rm', '-q', 'scripts/chaine/meme-contenu.sh'], { cwd: nu.travail, env: nu.env });
  nu.commit('chore: sans même contenu');
  nu.git('push', '-q', 'origin', 'HEAD:develop');
  execFileSync('git', ['pull', '-q', '--ff-only', 'origin', 'develop'], { cwd: nu.dossier, env: nu.env });
  const r = nu.lancer('passe');
  assert.deepEqual([r.status, /meme-contenu\.sh/.test(r.stderr)], [6, true]);
  assert.deepEqual(nu.journal(), []);
});

test('les dépendances de develop : installées quand son lockfile change, une seule fois pour un même lockfile', () => {
  const d = monter();
  d.git('switch', '-q', 'develop');
  d.ecrire('pnpm-lock.yaml', 'lockfileVersion: 9.0\n');
  d.commit('chore: lockfile');
  d.git('push', '-q', 'origin', 'HEAD:develop');
  pr(d);
  const installations = () => (existsSync(join(d.racine, 'faux-gh/pnpm.log')) ? readFileSync(join(d.racine, 'faux-gh/pnpm.log'), 'utf8').split('\n').filter((l) => l.startsWith('pnpm install')).length : 0);
  // Le faux pnpm ne crée pas node_modules : le banc le pose, comme une installation réussie.
  assert.equal(d.lancer('passe').status, 0);
  assert.equal(installations(), 1);
  execFileSync('mkdir', ['-p', join(d.dossier, 'node_modules')]);
  writeFileSync(join(d.dossier, '.git/info/exclude'), 'node_modules\n');
  assert.equal(d.lancer('passe').status, 0);
  assert.equal(installations(), 1, 'même lockfile : rien de plus');
  assert.deepEqual(readFileSync(join(d.racine, 'faux-gh/pnpm.log'), 'utf8').split('\n').filter(Boolean), ['pnpm install --frozen-lockfile --prefer-offline'], 'jamais le lockfile récrit');
  d.git('switch', '-q', 'develop');
  d.ecrire('pnpm-lock.yaml', 'lockfileVersion: 9.0\n# une dépendance de plus\n');
  d.commit('chore: lockfile neuf');
  d.git('push', '-q', 'origin', 'HEAD:develop');
  assert.equal(d.lancer('passe').status, 0);
  assert.equal(installations(), 2, 'un lockfile neuf : installé');
});

test('une installation en échec : sa sortie d’erreur au journal de la veille ; une sous-PR ordinaire vers un sujet, qu’`a-juger` juge sans dépendances, se distribue', () => {
  const d = monter();
  writeFileSync(join(d.racine, 'bin/pnpm'), '#!/bin/sh\ncat > /dev/null\necho "pnpm $*" >> "$FAUX_GH/pnpm.log"\necho "ERR_PNPM_FROZEN_LOCKFILE" >&2\nexit 1\n');
  d.git('switch', '-q', 'develop');
  d.ecrire('pnpm-lock.yaml', 'lockfileVersion: 9.0\n');
  d.commit('chore: lockfile');
  d.git('push', '-q', 'origin', 'HEAD:develop');
  d.branche('sujet/demo', 'origin/develop', { 'docs/demo.md': 'demo\n' }, 'chore(sujet): demo');
  pr(d, { base: 'sujet/demo', depuis: 'sujet/demo', tete: 'feat/b', fichiers: { 'src/b.mjs': 'export const b = 1;\n' } });
  const r = d.lancer('veille', '--pause', '0', '--sondes', '1');
  assert.equal(r.stdout, 'VEILLE GESTE\nGESTE 12 distribuer règle 6\nSOURDINES aucune\n', r.stderr);
  assert.match(r.stderr, /pnpm install en échec \(sortie 1\) :\nERR_PNPM_FROZEN_LOCKFILE/, 'la passe de la veille a installé : son erreur est au journal (A-180)');
});

test('la veille : un geste à jouer la réveille (`VEILLE GESTE`), `--taire` la fait passer, GitHub illisible est une pause, jamais une file vide ; 25 minutes par défaut', () => {
  assert.match(readFileSync(RELECTEUR, 'utf8'), /Number\(lireOption\('--duree', '25'\)\)/, 'sous les 30 minutes de l’outil Bash');
  const d = monter();
  pr(d);
  const sha = d.git('rev-parse', 'origin/feat/a').trim();
  const r = d.lancer('veille', '--pause', '0', '--sondes', '2');
  assert.deepEqual([r.status, r.stdout], [0, 'VEILLE GESTE\nGESTE 12 distribuer règle 6\nSOURDINES aucune\n'], r.stderr);
  assert.deepEqual(d.lancer('veille', '--pause', '0', '--sondes', '2', '--taire', `12:distribuer:6:${sha}`).stdout, `VEILLE FINIE\nSOURDINES 12:distribuer:6:${sha}\n`);
  assert.equal(d.lancer('veille', '--pause', '0', '--sondes', '2', '--taire', '12').status, 2, 'un numéro seul ne se tait plus');
  const attente = monter();
  pr(attente);
  assert.equal(distribuer(attente, attente.etat().pulls[0].sha ?? attente.git('rev-parse', 'origin/feat/a'), 'opus/medium', 'session_rel1').status, 0);
  assert.deepEqual(attente.lancer('veille', '--pause', '0', '--sondes', '2').stdout, 'VEILLE FINIE\nSOURDINES aucune\n', 'une attente (règle 5, rien) ne réveille personne');
  d.github({ pannes: [{ route: '^pulls\\?', fois: 1 }] });
  const p = d.lancer('veille', '--pause', '0', '--sondes', '2');
  assert.match(p.stdout, /^PAUSE GitHub illisible : .*\nVEILLE GESTE\nGESTE 12 distribuer règle 6\nSOURDINES aucune\n$/);
  writeFileSync(join(d.dossier, 'brouillon.txt'), 'x\n');
  const arret = d.lancer('veille', '--pause', '0', '--sondes', '2');
  assert.deepEqual([arret.status, /VEILLE ARRÊTÉE sortie 6\nSOURDINES aucune\n$/.test(arret.stdout)], [6, true]);
});

// --- Ticket 95 : la sourdine de la veille tombe avec sa cause (A-225, A-239 (2) et (3)) ---------------------------------

const veiller = (d, sondes, ...cles) => d.lancer('veille', '--pause', '0', '--sondes', String(sondes), ...(cles.length ? ['--taire', cles.join(',')] : []));
// La liste des PR que GitHub rend, telle que le faux la rend, retouchée : la réponse d'une passe (une panne à code 0).
const listeRetouchee = (d, retouche) => {
  const r = spawnSync('gh', ['api', 'repos/{owner}/{repo}/pulls?state=open&per_page=100'], { cwd: d.dossier, env: d.env, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  return JSON.stringify(JSON.parse(r.stdout).map(retouche));
};
const pousser = (d, contenu) => {
  d.git('switch', '-q', 'feat/a');
  d.ecrire('src/a.mjs', contenu);
  d.commit('fix: a');
  d.git('push', '-q', 'origin', 'HEAD:feat/a');
  return d.git('rev-parse', 'HEAD').trim();
};

test('ticket 95 — une PR tue sous sa clé ne réveille pas tant que la passe la rend ; une autre tête, un autre geste ou une autre règle la lèvent et réveillent', () => {
  const d = monter();
  const sha = pr(d);
  const cle = `12:distribuer:6:${sha}`;
  assert.deepEqual([veiller(d, 2, cle).status, veiller(d, 2, cle).stdout], [0, `VEILLE FINIE\nSOURDINES ${cle}\n`]);
  // Une autre règle : la passe rend `distribuer` règle 6, la clé dit 4.
  assert.equal(veiller(d, 1, `12:distribuer:4:${sha}`).stdout, 'VEILLE GESTE\nGESTE 12 distribuer règle 6\nSOURDINES aucune\n');
  // Une autre clé d'une autre PR ne la tait pas, et reste dans la liste.
  assert.equal(veiller(d, 1, `7:distribuer:6:${sha}`).stdout, `VEILLE GESTE\nGESTE 12 distribuer règle 6\nSOURDINES aucune\n`, 'la PR 7 ne paraît plus : levée');
  // Un autre geste, la même tête : une distribution et un verdict validé, `etiqueter` règle 2.
  const g = monter();
  const s2 = pr(g);
  ajouter(g, [distribution(1, s2, ['session_rel1']), 2], [verdict(s2, 1, 'session_rel1', 'validé'), 3]);
  assert.equal(veiller(g, 1, `12:distribuer:6:${s2}`).stdout, 'VEILLE GESTE\nGESTE 12 etiqueter règle 2\nSOURDINES aucune\n');
  // Un push sur la PR : une autre tête.
  const t = monter();
  const s3 = pr(t);
  pousser(t, 'export const a = 3;\n');
  assert.equal(veiller(t, 1, `12:distribuer:6:${s3}`).stdout, 'VEILLE GESTE\nGESTE 12 distribuer règle 6\nSOURDINES aucune\n');
});

test('ticket 95 — `rien`, `hors-regime` ou une PR qui ne paraît plus lèvent la sourdine sans réveil ; `pause` la garde ; une levée ne revient pas dans la même veille', () => {
  const d = monter();
  const sha = pr(d, { labels: [] });
  const cle = `12:distribuer:6:${sha}`;
  assert.equal(veiller(d, 1, cle).stdout, 'VEILLE FINIE\nSOURDINES aucune\n', '`rien` (hors de la file)');
  const regime = monter();
  const s1 = pr(regime, { ouverte: '2026-11-20T08:59:00Z' });
  assert.equal(veiller(regime, 1, `12:distribuer:6:${s1}`).stdout, 'VEILLE FINIE\nSOURDINES aucune\n', '`hors-regime`');
  const fermee = monter();
  const s2 = pr(fermee);
  fermee.github({ pulls: [] });
  assert.equal(veiller(fermee, 1, `12:distribuer:6:${s2}`).stdout, 'VEILLE FINIE\nSOURDINES aucune\n', 'fermée : la passe ne la nomme plus');
  // `pause` : des commentaires que la décision ne lit pas (un commentaire hors de l'ordre de création) ; la sourdine tient.
  const pause = monter();
  const s3 = pr(pause);
  ajouter(pause, ['un commentaire daté d’avant la demande', 0]);
  assert.equal(pause.json(pause.lancer('passe'))[0].geste, 'pause');
  assert.equal(veiller(pause, 1, `12:distribuer:6:${s3}`).stdout, `VEILLE FINIE\nSOURDINES 12:distribuer:6:${s3}\n`);
  // `--sondes 2` : levée à la première passe (l'étiquette absente de la liste), la PR de nouveau sous l'ancienne clé à
  // la seconde : elle réveille.
  const deux = monter();
  const s4 = pr(deux);
  deux.github({ pannes: [{ route: '^pulls\\?', fois: 1, code: 0, erreur: '', sortie: listeRetouchee(deux, (p) => ({ ...p, labels: [] })) }] });
  assert.equal(veiller(deux, 2, `12:distribuer:6:${s4}`).stdout, 'VEILLE GESTE\nGESTE 12 distribuer règle 6\nSOURDINES aucune\n');
});

test('ticket 95 — `contrat-illisible` se tait sous `*` : un push ne la lève pas ; le geste `noter` sous une autre clé réveille et lève', () => {
  const c = monter({ contrat: { relecture: null } });
  pr(c);
  pousser(c, 'export const a = 4;\n');
  assert.equal(veiller(c, 1, '12:contrat-illisible:—:*').stdout, 'VEILLE FINIE\nSOURDINES 12:contrat-illisible:—:*\n');
  // Le cas de #15 : un tour validé, `à-fusionner` en place, develop fusionné dans la branche : `noter` (règle 2).
  const d = monter();
  const sha = pr(d, { labels: ['à-fusionner'] });
  ajouter(d, [distribution(1, sha, ['session_rel1']), 2], [verdict(sha, 1, 'session_rel1', 'validé'), 3]);
  d.git('switch', '-q', 'develop');
  d.ecrire('README.md', 'jouet, develop avance\n');
  d.commit('docs: develop avance');
  d.git('push', '-q', 'origin', 'HEAD:develop');
  d.git('switch', '-q', 'feat/a');
  d.git('merge', '-q', '--no-edit', 'develop');
  d.git('push', '-q', 'origin', 'HEAD:feat/a');
  const tete = d.git('rev-parse', 'HEAD').trim();
  assert.equal(veiller(d, 1, `12:etiqueter:2:${tete}`).stdout, 'VEILLE GESTE\nGESTE 12 noter règle 2\nSOURDINES aucune\n');
});

test('ticket 95 — une clé mal formée sort en 2, la cause dite, sans aucune passe', () => {
  const d = monter();
  const sha = pr(d);
  for (const taire of ['12', '12:distribuer:6', `12:distribuer:6:*`, `12:distribuer:6:${sha},12:etiqueter:2:${sha}`, `12:distribuer:six:${sha}`, `12:distribuer:6:${sha.toUpperCase()}`, `12:contrat-illisible:—:${sha}`]) {
    const r = d.lancer('veille', '--pause', '0', '--sondes', '1', '--taire', taire);
    assert.deepEqual([r.status, r.stdout], [2, ''], taire);
    assert.match(r.stderr, /^relecteur : --taire : /, taire);
  }
});

test('ticket 95 — `SOURDINES` dit la liste telle que la dernière passe lue l’a laissée : après une levée suivie d’un arrêt, sans elle ; après des passes toutes en `PAUSE`, la liste reçue', () => {
  const d = monter();
  const sha = pr(d);
  const cle = `12:distribuer:6:${sha}`;
  // La seconde passe rend une PR sans base : une erreur du script, sortie 1.
  d.github({ pannes: [{ route: '^pulls\\?', fois: 1, code: 0, erreur: '', sortie: listeRetouchee(d, (p) => ({ ...p, labels: [] })) }, { route: '^pulls\\?', fois: 1, code: 0, erreur: '', sortie: '[{"number": 12}]' }] });
  const r = veiller(d, 2, cle);
  assert.equal(r.status, 1, r.stderr);
  assert.match(r.stdout, /\nVEILLE ARRÊTÉE sortie 1\nSOURDINES aucune\n$/);
  d.github({ pannes: [{ route: '^pulls\\?', fois: 2 }] });
  const p = veiller(d, 2, cle, '7:distribuer:6:' + sha);
  assert.match(p.stdout, new RegExp(`^PAUSE GitHub illisible : .*\nPAUSE GitHub illisible : .*\nVEILLE FINIE\nSOURDINES ${cle},7:distribuer:6:${sha}\n$`));
});

// --- Ticket 96 : une demande `À relire` modifiée se dit, sur la PR et à qui l'a écrite (A-227, A-228) ---------------------

// La PR 12 dont la seule demande (commentaire 12001) a été modifiée sept secondes après sa création.
function demandeModifiee() {
  const d = monter();
  const sha = pr(d, { commentaires: [] });
  const p = d.etat().pulls[0];
  p.commentaires = [{ body: DEMANDE(sha), created_at: minute(1), updated_at: iso(DEBUT + 60_000 + 7_000) }];
  d.github({ pulls: [p] });
  return { d, sha };
}
const TRACE_ECART = "Demande écartée — commentaire 12001 modifié après sa création : redemander la relecture d'un commentaire neuf, jamais modifié";

test('ticket 96 — `jouer` écrit la trace d’une demande modifiée et rend ses lignes à qui l’a écrite ; rejoué aussitôt, il rend le geste de la PR', () => {
  const { d, sha } = demandeModifiee();
  const g = d.json(d.lancer('jouer', '12'))[0];
  assert.deepEqual([g.regle, g.geste, g.joue], [null, 'signaler', true]);
  const texte = 'PR 12 : demande de relecture écartée (commentaire 12001 modifié après sa création) : en écrire une neuve, jamais modifiée';
  assert.deepEqual(g.lignes, [{ a: 'auteur', session: 'session_auteur', texte }, { a: 'conducteur', session: 'session_conducteur', texte }]);
  assert.deepEqual(ecritures(d), ['POST issues/12/comments']);
  assert.equal(d.etat().pulls[0].commentaires.at(-1).body, TRACE_ECART);
  const suite = d.json(d.lancer('jouer', '12'))[0];
  assert.deepEqual([suite.regle, suite.geste, suite.sommet, suite.faits.auteur], [6, 'distribuer', sha, null], 'la demande modifiée ne donne pas ses destinataires');
});

test('ticket 96 — la trace n’est pas une marque : l’étiquette posée après elle, rejouée sur un retrait perdu, ne renvoie pas ses lignes', () => {
  const { d, sha } = demandeModifiee();
  ajouter(d, [distribution(1, sha, ['session_rel1']), 2], [verdict(sha, 1, 'session_rel1', 'validé'), 3]);
  assert.equal(d.json(d.lancer('jouer', '12'))[0].geste, 'signaler');
  const pose = d.json(d.lancer('jouer', '12'))[0];
  assert.deepEqual([pose.regle, pose.geste, pose.poser], [2, 'etiqueter', 'à-fusionner']);
  assert.deepEqual(pose.lignes.map((l) => l.session), [null, null], 'aucune demande intacte : aucun destinataire');
  d.github({ pulls: [{ ...d.etat().pulls[0], labels: ['à-relire', 'à-fusionner'] }] });
  const rejoue = d.json(d.lancer('jouer', '12'))[0];
  assert.deepEqual([rejoue.geste, rejoue.lignes], ['etiqueter', []]);
});

test('ticket 96 — la trace refusée sort en 7, rien d’écrit ; la veille se réveille sur `signaler`', () => {
  const { d } = demandeModifiee();
  assert.equal(d.lancer('veille', '--pause', '0', '--sondes', '1').stdout, 'VEILLE GESTE\nGESTE 12 signaler règle —\nSOURDINES aucune\n');
  d.github({ commentairesRefuses: '^Demande écartée — ' });
  const r = d.lancer('jouer', '12');
  assert.equal(r.status, 7, r.stderr);
  assert.equal(r.stdout, '', 'aucune ligne : la trace n’est pas écrite, le rejeu les rendra');
  assert.deepEqual(d.etat().pulls[0].commentaires.map((c) => c.body), [d.etat().pulls[0].commentaires[0].body], 'la trace n’est pas sur la PR');
});

test('une écriture refusée par GitHub sort en 7, et rien n’est retiré avant que la nouvelle étiquette soit posée', () => {
  const d = monter();
  const sha = pr(d);
  const p = d.etat().pulls[0];
  p.commentaires.push({ body: distribution(1, sha, ['session_rel1']), created_at: minute(2) }, { body: verdict(sha, 1, 'session_rel1', 'validé'), created_at: minute(3) });
  d.github({ pulls: [p] });
  const bin = join(d.racine, 'bin');
  writeFileSync(join(bin, 'gh'), `#!/bin/sh\ncase "$*" in *"-X POST"*labels*) echo "gh: Forbidden (HTTP 403)" >&2; exit 1 ;; esac\nexec node ${JSON.stringify(join(CHAINE, 'sujet/scripts/faux-gh.mjs'))} "$@"\n`);
  const r = d.lancer('jouer', '12');
  assert.equal(r.status, 7, r.stderr);
  assert.deepEqual(d.etat().pulls[0].labels, ['à-relire']);
});

test('X1 — le sommet ou le couple ont changé entre la passe et la distribution : sortie 3, rien d’écrit', () => {
  const d = monter();
  const a = pr(d);
  assert.deepEqual(d.json(d.lancer('passe')).map((g) => [g.geste, g.sommet, g.faits.effort]), [['distribuer', a, 'medium']]);
  assert.equal(distribuer(d, a, 'opus/xhigh', 'session_rel1').status, 3, 'un couple que la PR ne demande pas');
  // L'auteur pousse un fichier sensible pendant que le modèle crée la session au couple ordinaire.
  d.git('switch', '-q', 'feat/a');
  d.ecrire('scripts/agent/garde.mjs', 'export const g = 1;\n');
  d.commit('feat: garde');
  d.git('push', '-q', 'origin', 'HEAD:feat/a');
  const r = distribuer(d, a, 'opus/medium', 'session_rel1');
  assert.deepEqual([r.status, /le sommet est maintenant/.test(r.stderr)], [3, true]);
  assert.deepEqual(ecritures(d), []);
  const b = d.git('rev-parse', 'HEAD');
  assert.equal(distribuer(d, b, 'opus/medium', 'session_rel1').status, 3, 'la PR est devenue sensible : le couple a changé');
  assert.equal(distribuer(d, b, 'opus/xhigh', 'session_rel1').status, 0);
});

test('X3 — `depuis` : `Z` avec ou sans millisecondes, jamais `+00:00` ; `modele` : `opus` ou `sonnet`, jamais un identifiant daté', () => {
  for (const [relecture, geste] of [
    [{ depuis: '2026-11-20T09:00:00.000Z' }, 'distribuer'],
    [{ depuis: '2026-11-20T09:00:00.5Z' }, 'distribuer'],
    [{ depuis: '2026-11-20T09:00:00+00:00' }, 'contrat-illisible'],
    [{ depuis: '2026-13-45T09:00:00Z' }, 'contrat-illisible'],
    [{ depuis: '2026-11-20T09:00:00Z', ordinaire: { modele: 'sonnet', effort: 'high' } }, 'distribuer'],
    [{ depuis: '2026-11-20T09:00:00Z', ordinaire: { modele: 'claude-opus-4-1-20250805', effort: 'medium' } }, 'contrat-illisible'],
    [{ depuis: '2026-11-20T09:00:00Z', documentationSimple: true }, 'distribuer'],
    [{ depuis: '2026-11-20T09:00:00Z', documentationSimple: false }, 'distribuer'],
    [{ depuis: '2026-11-20T09:00:00Z', documentationSimple: 'oui' }, 'contrat-illisible'],
    [{ depuis: '2026-11-20T09:00:00Z', documentationSimple: null }, 'contrat-illisible'],
    [{ depuis: '2026-11-20T09:00:00Z', securityReview: 'pr' }, 'distribuer'],
    [{ depuis: '2026-11-20T09:00:00Z', securityReview: 'livraison' }, 'distribuer'],
    [{ depuis: '2026-11-20T09:00:00Z', securityReview: 'sujet' }, 'contrat-illisible'],
    [{ depuis: '2026-11-20T09:00:00Z', securityReview: true }, 'contrat-illisible'],
  ]) {
    const m = monter({ contrat: { relecture } });
    pr(m);
    assert.deepEqual(m.json(m.lancer('passe')).map((g) => g.geste), [geste], JSON.stringify(relecture));
  }
});

test('`relecture.documentationSimple`, réglage `relecture.double` `criticite` : une PR de pure documentation qui touche une règle haute, une session au couple ordinaire ; la descente d\'une règle haute, deux au couple sensible ; une PR de code, deux', () => {
  const REGLE = 'docs/metier/regles/all/RULE_ALL_FAC-16.md';
  const regle = (niveau) => `---\nid: RULE_ALL_FAC-16\ntitle: "Le total"\nvalidation:\n  status: validated\n  date: 2026-11-16\ncriticality: ${niveau}\n---\n\nLe total est la somme des lignes.\n`;
  // Une PR de documentation porte sa déclaration de périmètre (sans elle, `Périmètre absent`).
  const faits = (m) => {
    ajouter(m, ['Périmètre — la règle du total\nFichiers: docs/, src/\nDécisions: aucune\nSujets: aucun', 2]);
    return m.json(m.lancer('passe')).map((g) => [g.geste, g.nombre, g.faits.exiges, g.faits.effort]);
  };
  const CRITICITE = { ...CONTRAT, relecture: { ...CONTRAT.relecture, double: 'criticite' } };
  const SIMPLE = { ...CONTRAT, relecture: { ...CRITICITE.relecture, documentationSimple: true } };
  // Sans le réglage : une règle haute neuve exige deux relectures, au couple sensible ; une session par distribution.
  const sans = monter({ contrat: CRITICITE });
  pr(sans, { fichiers: { [REGLE]: regle('high') } });
  assert.deepEqual(faits(sans), [['distribuer', 1, 2, 'xhigh']]);
  // Avec : une session, au couple ordinaire.
  const avec = monter({ contrat: SIMPLE });
  pr(avec, { fichiers: { [REGLE]: regle('high') } });
  assert.deepEqual(faits(avec), [['distribuer', 1, 1, 'medium']]);
  // La descente d'une règle haute de develop : deux relectures, au couple sensible.
  const descente = monter({ contrat: SIMPLE });
  descente.branche('develop', 'origin/develop', { [REGLE]: regle('high') });
  descente.git('switch', '-q', '--detach', 'origin/develop');
  pr(descente, { fichiers: { [REGLE]: regle('medium') } });
  assert.deepEqual(faits(descente), [['distribuer', 1, 2, 'xhigh']]);
  // Du code avec la règle : le calcul entier.
  const code = monter({ contrat: SIMPLE });
  pr(code, { fichiers: { [REGLE]: regle('high'), 'src/a.mjs': 'export const a = 1;\n' } });
  assert.deepEqual(faits(code), [['distribuer', 1, 2, 'xhigh']]);
});

test('décision du 2026-12-07, réglage `relecture.double` `sensibles` par défaut : une règle haute dans du code, une relecture au couple ordinaire ; un chemin sensible, deux au couple sensible', () => {
  const REGLE = 'docs/metier/regles/all/RULE_ALL_FAC-16.md';
  const regle = `---\nid: RULE_ALL_FAC-16\ntitle: "Le total"\nvalidation:\n  status: validated\n  date: 2026-11-16\ncriticality: high\n---\n\nLe total est la somme des lignes.\n`;
  const faits = (m) => m.json(m.lancer('passe')).map((g) => [g.geste, g.faits.exiges]);
  const haute = monter();
  pr(haute, { fichiers: { [REGLE]: regle, 'src/a.mjs': 'export const a = 1;\n' } });
  assert.deepEqual(faits(haute), [['distribuer', 1]]);
  const sensible = monter();
  pr(sensible, { fichiers: { 'scripts/agent/garde.mjs': 'export const g = 1;\n' } });
  assert.deepEqual(faits(sensible), [['distribuer', 2]]);
});

test('X5 — un fichier `--sessions` mal formé sort en 2, sa cause dite', () => {
  const d = monter();
  const sha = pr(d);
  ajouter(d, [distribution(1, sha, ['session_rel1']), 2]);
  const f = join(d.racine, 's.json');
  for (const [contenu, cause] of [['{"session_rel1":"vivant"}', /vaut « vivant »/], ['[]', /n'est pas un objet/], ['"morte"', /n'est pas un objet/], ['null', /n'est pas un objet/], ['{', /ne se lit pas en JSON/], ['{"a b":"morte"}', /n'est pas un identifiant/]]) {
    writeFileSync(f, contenu);
    const r = d.lancer('jouer', '12', '--sessions', f);
    assert.deepEqual([r.status, cause.test(r.stderr)], [2, true], `${contenu} : ${r.stderr}`);
  }
  assert.deepEqual(ecritures(d), []);
});

test('X7 — une PR fermée : `jouer` et `distribuer` sortent en 3, rien d’écrit', () => {
  const d = monter();
  const sha = pr(d);
  d.github({ pulls: [{ ...d.etat().pulls[0], state: 'closed' }] });
  const j = d.lancer('jouer', '12');
  assert.deepEqual([j.status, /fermée/.test(j.stderr)], [3, true]);
  assert.equal(distribuer(d, sha, 'opus/medium', 'session_rel1').status, 3);
  assert.deepEqual(ecritures(d), []);
});

test('X15 — les causes d’illisible, une à une : forme refusée par `a-juger` (à l’auteur), PR de fourche, dépendances de develop (à l’architecte) ; une fois signalée, rien', () => {
  // Une « PR de mise à jour » d'un sujet que `a-juger` refuse : deux fusions de develop.
  const mise = (d, { pnpmEnEchec = false } = {}) => {
    if (pnpmEnEchec) {
      writeFileSync(join(d.racine, 'bin/pnpm'), `#!/bin/sh\ncat > /dev/null\necho "pnpm $*" >> ${JSON.stringify(join(d.racine, 'faux-gh/pnpm.log'))}\necho "ERR_PNPM_FROZEN_LOCKFILE" >&2\nexit 1\n`);
      d.git('switch', '-q', 'develop');
      d.ecrire('pnpm-lock.yaml', 'lockfileVersion: 9.0\n');
      d.commit('chore: lockfile');
      d.git('push', '-q', 'origin', 'HEAD:develop');
    }
    d.branche('sujet/demo', 'origin/develop', { 'docs/demo.md': 'demo\n' }, 'chore(sujet): demo');
    for (const [chemin, message] of [['README.md', 'docs: avance 1'], ['docs/x.md', 'docs: avance 2']]) {
      d.git('switch', '-q', 'develop');
      d.ecrire(chemin, `${message}\n`);
      d.commit(message);
      d.git('push', '-q', 'origin', 'HEAD:develop');
      d.git('switch', '-q', '-C', 'maj/demo', chemin === 'README.md' ? 'origin/sujet/demo' : 'maj/demo');
      d.git('merge', '-q', '--no-edit', 'develop');
    }
    d.git('push', '-q', 'origin', 'HEAD:refs/heads/maj/demo');
    const sha = d.git('rev-parse', 'HEAD');
    d.github({ pulls: [{ number: 12, title: 'chore: maj', base: 'sujet/demo', head: 'maj/demo', labels: ['à-relire'], created_at: minute(0), commentaires: [{ body: DEMANDE(sha), created_at: minute(1) }] }], maintenant: minute(30) });
  };
  const d = monter();
  mise(d);
  const g = d.json(d.lancer('jouer', '12'))[0];
  assert.equal(g.geste, 'illisible');
  assert.match(d.etat().pulls[0].commentaires.at(-1).body, /^Lecture illisible — forme refusée par `sujet\.sh a-juger` : \S/);
  assert.doesNotMatch(d.etat().pulls[0].commentaires.at(-1).body, /: sortie \d+$/, 'le motif de `sujet.sh`, qu’il écrit sur sa sortie standard, pas un code');
  assert.deepEqual(g.lignes.map((l) => [l.a, l.session]), [['auteur', 'session_auteur']]);
  assert.deepEqual(d.json(d.lancer('jouer', '12')).map((x) => [x.geste, x.raison]), [['rien', 'illisible-signale']], 'signalée : rien');
  // Une sous-PR sans une seule base commune avec son sujet : l'intitulé ne parle pas d'une forme, la ligne va à l'auteur.
  const b = monter();
  const { sha: tete, recevoir } = sousPrQuiARecuDevelop(b, 'feat/sous', 'docs/x.md', { sujet: 'sujet/demo', annule: false });
  recevoir();
  b.github({ pulls: [{ number: 12, title: 'docs: sous', base: 'sujet/demo', head: 'feat/sous', labels: ['à-relire'], created_at: minute(0), commentaires: [{ body: DEMANDE(tete), created_at: minute(1) }] }], maintenant: minute(30) });
  const commune = b.json(b.lancer('jouer', '12'))[0];
  assert.match(b.etat().pulls[0].commentaires.at(-1).body, /^Lecture illisible — base commune refusée par `sujet\.sh a-juger` : #12 : plusieurs bases communes avec sujet\/demo : /);
  assert.deepEqual(commune.lignes.map((l) => l.a), ['auteur']);
  const f = monter();
  pr(f);
  f.github({ pulls: [{ ...f.etat().pulls[0], fourche: 'autre/jouet' }] });
  const h = f.json(f.lancer('jouer', '12'))[0];
  assert.match(f.etat().pulls[0].commentaires.at(-1).body, /^Lecture illisible — PR de fourche : /);
  assert.deepEqual(h.lignes.map((l) => l.a), ['architecte']);
  const p = monter();
  mise(p, { pnpmEnEchec: true });
  const r = p.lancer('jouer', '12');
  assert.match(r.stderr, /pnpm install en échec \(sortie 1\) :\nERR_PNPM_FROZEN_LOCKFILE/, 'la sortie d’erreur de l’installation est écrite');
  assert.match(p.etat().pulls[0].commentaires.at(-1).body, /^Lecture illisible — dépendances de develop : .* ; retentée au prochain lockfile de develop, ou par un Relecteur neuf$/, 'la cause dit comment l’installation se retente (suite du ticket 66)');
  assert.deepEqual(p.json(r)[0].lignes.map((l) => l.a), ['architecte']);
  const tentatives = () => readFileSync(join(p.racine, 'faux-gh/pnpm.log'), 'utf8').split('\n').filter((l) => l.startsWith('pnpm install')).length;
  assert.equal(tentatives(), 1);
  const suivante = p.lancer('passe');
  assert.equal(suivante.status, 0);
  assert.equal(tentatives(), 1, 'en échec, l’installation ne se retente qu’au prochain lockfile');
  assert.deepEqual(p.json(suivante).map((x) => [x.geste, x.raison]), [['rien', 'illisible-signale']], 'la même cause, signalée : jamais une forme refusée à l’auteur');
  // Une PR écrite sans session (`Session: —`) : la forme refusée va à l'architecte, jamais à personne.
  const s = monter();
  mise(s);
  const q = s.etat().pulls[0];
  q.commentaires[0].body = q.commentaires[0].body.replace('Session: session_auteur', 'Session: —');
  s.github({ pulls: [q] });
  assert.deepEqual(s.json(s.lancer('jouer', '12'))[0].lignes.map((l) => [l.a, l.session]), [['architecte', null]]);
});

test('les autres causes d’illisible : `a-juger` en échec, le diff vers develop en échec, une fourche supprimée ; une cause signalée se redit après `relecture.delai`', () => {
  const a = monter();
  a.branche('sujet/demo', 'origin/develop', { 'docs/demo.md': 'demo\n' }, 'chore(sujet): demo');
  a.talon('sujet.sh', '#!/usr/bin/env bash\necho "refs absentes : origin/sujet/demo introuvable, fetch d\'abord" >&2\nexit 11\n');
  pr(a, { base: 'sujet/demo', depuis: 'sujet/demo', tete: 'feat/b', fichiers: { 'src/b.mjs': 'export const b = 1;\n' } });
  const g = a.json(a.lancer('jouer', '12'))[0];
  assert.deepEqual([g.geste, g.commentaire, g.lignes.map((l) => l.a)], ['illisible', "Lecture illisible — `sujet.sh a-juger` en échec (sortie 11) : refs absentes : origin/sujet/demo introuvable, fetch d'abord", ['architecte']]);
  // Une tête sans base commune avec develop : le diff à trois points ne se calcule pas.
  const o = monter();
  o.git('switch', '-q', '--orphan', 'feat/orpheline');
  o.ecrire('src/o.mjs', 'export const o = 1;\n');
  o.git('add', 'src/o.mjs');
  o.git('commit', '-q', '-m', 'feat: orpheline');
  o.git('push', '-q', 'origin', 'HEAD:refs/heads/feat/orpheline');
  const orpheline = o.git('rev-parse', 'HEAD');
  o.github({ pulls: [{ number: 12, title: 'feat: o', base: 'develop', head: 'feat/orpheline', labels: ['à-relire'], created_at: minute(0), commentaires: [{ body: DEMANDE(orpheline), created_at: minute(1) }] }], maintenant: minute(30) });
  const h = o.json(o.lancer('jouer', '12'))[0];
  assert.deepEqual([h.geste, /^Lecture illisible — diff illisible : /.test(h.commentaire)], ['illisible', true], JSON.stringify(h));
  // Trois heures plus tard (le délai est de deux), la même cause se redit (A-116).
  const tard = { ...o.env, RELECTEUR_HORLOGE_BANC: String(DEBUT + 3 * 60 * 60_000) };
  assert.deepEqual(o.json(spawnSync(process.execPath, [RELECTEUR, 'passe'], { cwd: o.dossier, env: tard, encoding: 'utf8' })).map((x) => x.geste), ['illisible']);
  assert.deepEqual(o.json(o.lancer('passe')).map((x) => x.raison), ['illisible-signale'], 'avant le délai : rien');
  // Une fourche supprimée : GitHub rend `head.repo` nul.
  const f = monter();
  pr(f);
  Object.assign(f.env, { BANC_FAUX_GH: join(CHAINE, 'sujet/scripts/faux-gh.mjs') });
  writeFileSync(join(f.racine, 'bin/gh'), '#!/bin/sh\nout=$(node "$BANC_FAUX_GH" "$@") || exit $?\nprintf \'%s\' "$out" | jq -c \'if type == "object" and has("head") then .head.repo = null else . end\'\n');
  assert.match(f.json(f.lancer('jouer', '12'))[0].commentaire, /^Lecture illisible — PR de fourche : /);
});

test('X16 — trois préparations en même temps dans le même dossier (la veille et deux gestes) : le verrou les fait passer l’une après l’autre', async () => {
  const d = monter();
  pr(d);
  for (let i = 0; i < 4; i++) {
    const r = await Promise.all([d.enFond('passe'), d.enFond('passe'), d.enFond('jouer', '12')]);
    assert.deepEqual(r.map((x) => x.status), [0, 0, 0], r.map((x) => x.stderr).join('\n'));
  }
});

test('X17 — aucun hook ne joue : un post-checkout qui récrit un fichier suivi ne salit pas le dossier', () => {
  const d = monter();
  d.git('switch', '-q', 'develop');
  d.ecrire('suivi.txt', '0\n');
  d.commit('chore: suivi');
  d.git('push', '-q', 'origin', 'HEAD:develop');
  pr(d);
  const hooks = join(d.dossier, '.hooks');
  mkdirSync(hooks);
  writeFileSync(join(hooks, 'post-checkout'), '#!/bin/sh\ndate +%s%N > "$(git rev-parse --show-toplevel)/suivi.txt"\n');
  chmodSync(join(hooks, 'post-checkout'), 0o755);
  writeFileSync(join(d.dossier, '.git/info/exclude'), '.hooks\n');
  execFileSync('git', ['config', 'core.hooksPath', hooks], { cwd: d.dossier });
  assert.equal(d.lancer('passe').status, 0);
  d.git('switch', '-q', 'develop');
  d.ecrire('README.md', 'avance\n');
  d.commit('docs: avance');
  d.git('push', '-q', 'origin', 'HEAD:develop');
  for (const k of [1, 2]) {
    const r = d.lancer('passe');
    assert.equal(r.status, 0, `passe ${k} : ${r.stderr}`);
  }
});

test('N1 à N4, N7 — les calculs en panne : chemins sensibles en échec, PR sensible ; « double relecture » ou « même contenu » illisible, tracés ; « exigée », une session au couple sensible', () => {
  const s = monter();
  s.talon('chemins-sensibles.mjs', 'process.exit(2);\n');
  pr(s);
  assert.deepEqual(s.json(s.lancer('passe')).map((g) => [g.geste, g.faits.sensible, g.faits.effort]), [['distribuer', true, 'xhigh']], 'un contrôle de sécurité en panne : sensible');
  const q = monter();
  q.talon('double-relecture.mjs', 'console.log("illisible"); process.exit(21);\n');
  pr(q);
  const g = q.json(q.lancer('jouer', '12'))[0];
  assert.deepEqual([g.geste, g.faits.exiges], ['illisible', 'illisible']);
  assert.match(q.etat().pulls[0].commentaires.at(-1).body, /^Lecture illisible — « double relecture exigée » illisible/);
  const m = monter();
  m.talon('meme-contenu.sh', 'echo illisible; exit 21\n');
  const ancien = pr(m);
  ajouter(m, [distribution(1, ancien, ['session_rel1']), 2], [verdict(ancien, 1, 'session_rel1', 'validé'), 3]);
  m.git('switch', '-q', 'feat/a');
  m.ecrire('src/a.mjs', 'export const a = 2;\n');
  m.commit('fix: a');
  m.git('push', '-q', 'origin', 'HEAD:feat/a');
  const h = m.json(m.lancer('jouer', '12'))[0];
  assert.equal(h.geste, 'illisible', 'ni « même » (qui validerait) ni « différent » (qui redistribuerait)');
  assert.match(m.etat().pulls[0].commentaires.at(-1).body, /^Lecture illisible — « même contenu propre » illisible/);
  const x = monter();
  x.talon('double-relecture.mjs', 'console.log("exigée"); process.exit(20);\n');
  pr(x);
  assert.deepEqual(x.json(x.lancer('passe')).map((y) => [y.geste, y.nombre, y.faits.exiges, y.faits.effort]), [['distribuer', 1, 2, 'xhigh']], 'une PR double : une session au couple sensible');
  const sommet = x.git('rev-parse', 'origin/feat/a');
  assert.equal(distribuer(x, sommet, 'opus/xhigh', 'session_rel1', 'session_rel1').status, 2, 'deux fois la même session ne font pas deux relectures');
  assert.equal(distribuer(x, sommet, 'opus/xhigh', 'session_rel1', 'session_rel2').status, 2, 'une seule session attendue');
  const r = distribuer(x, sommet, 'opus/xhigh', 'session_rel1');
  assert.equal(r.status, 0, r.stderr);
});

test('second avis — `distribuer` d\'une PR double écrit ` (double)`, en règle 6 comme en règle 4 (spec second-avis, A-14)', () => {
  const x = monter();
  x.talon('double-relecture.mjs', 'console.log("exigée"); process.exit(20);\n');
  const sha = pr(x);
  const r = distribuer(x, sha, 'opus/xhigh', 'session_rel1');
  assert.equal(r.status, 0, r.stderr);
  assert.equal(x.json(r)[0].distribution, ecrite(1, sha, ['session_rel1'], ' (double)'));
  // La reprise après un refus arbitré (règle 4), à la façon de N10 : la session qui a refusé, la mention en dernier.
  const d = monter();
  d.talon('double-relecture.mjs', 'console.log("exigée"); process.exit(20);\n');
  const s2 = pr(d);
  ajouter(d, [distribution(1, s2, ['session_rel1'], ' (double)'), 2], [verdict(s2, 1, 'session_rel1', 'refusé'), 3], ['Arbitrage — R3, src/a.mjs:1 — écarté — le cas est couvert ailleurs', 4]);
  const g = d.json(d.lancer('jouer', '12'))[0];
  assert.deepEqual([g.regle, g.geste, g.tour, g.nombre, g.preferees, g.archiver, g.double], [4, 'distribuer', 2, 1, ['session_rel1'], [], true]);
  const q = distribuer(d, s2, 'opus/xhigh', 'session_rel1');
  assert.equal(q.status, 0, q.stderr);
  assert.equal(d.json(q)[0].distribution, ecrite(2, s2, ['session_rel1'], ' (après arbitrage, non compté) (double)'));
});

test('second avis — `remplacer`, cause `double`, écrit `(remplace …) (double)` ; une décision d\'avant, sans le champ `double`, n\'écrit pas la mention', () => {
  const d = monter();
  d.talon('double-relecture.mjs', 'console.log("exigée"); process.exit(20);\n');
  const sha = pr(d);
  ajouter(d, [distribution(1, sha, ['session_rel1']), 2], [verdict(sha, 1, 'session_rel1', 'validé'), 3]);
  const g = d.json(d.lancer('jouer', '12'))[0];
  assert.deepEqual([g.geste, g.session, g.cause, g.double], ['remplacer', 'session_rel1', 'double', true]);
  const r = distribuer(d, sha, 'opus/xhigh', 'session_rel2');
  assert.equal(r.status, 0, r.stderr);
  assert.equal(d.json(r)[0].distribution, ecrite(1, sha, ['session_rel2'], ' (remplace session_rel1) (double)'));
  // Une décision qui ne rend pas le champ `double` : la distribution s'écrit sans la mention.
  const a = monter();
  a.talon('double-relecture.mjs', 'console.log("exigée"); process.exit(20);\n');
  a.talon('decision-neuve.mjs', readFileSync(script('fusionner', 'decision-relecteur.mjs'), 'utf8'));
  a.talon('decision-relecteur.mjs', "export * from './decision-neuve.mjs';\nimport { decider as neuf } from './decision-neuve.mjs';\nexport function decider(e) {\n  const { double, ...g } = neuf(e);\n  return g;\n}\n");
  const s2 = pr(a);
  ajouter(a, [distribution(1, s2, ['session_rel1'], ' (double)'), 2]);
  const etats = join(a.racine, 'sessions.json');
  writeFileSync(etats, JSON.stringify({ session_rel1: 'morte' }));
  const h = a.json(a.lancer('jouer', '12', '--sessions', etats))[0];
  assert.deepEqual([h.geste, h.cause, 'double' in h], ['remplacer', 'morte', false]);
  const q = distribuer(a, s2, 'opus/xhigh', 'session_rel2', '--sessions', etats);
  assert.equal(q.status, 0, q.stderr);
  // Le nombre exigé, lui, est celui que le Relecteur a calculé (deux) : la valeur ne dépend pas de la mention.
  assert.equal(a.json(q)[0].distribution, `${distribution(1, s2, ['session_rel2'], ' (remplace session_rel1)')} — exigés 2`);
});

// Suite du lot 5 (A-192, point 1 ; ticket 75) : un calcul sorti en 69 dit qu'un outil manque au poste, pour toute PR.
test('suite du lot 5 — un calcul sorti en 69 (un outil de la chaîne manque au poste) : la passe et `jouer` sortent en 6, la cause dite, rien d’écrit, jamais une trace d’illisible ; la veille s’arrête', () => {
  const q = monter();
  q.talon('double-relecture.mjs', 'console.log("# illisible : scripts/docs/identifiants.mjs introuvable depuis scripts/chaine");\nconsole.log("illisible");\nprocess.exit(69);\n');
  pr(q);
  const p = q.lancer('passe');
  assert.equal(p.status, 6, p.stdout + p.stderr);
  assert.match(p.stderr, /^relecteur : double-relecture\.mjs : un outil de la chaîne manque au poste \(sortie 69\) : scripts\/docs\/identifiants\.mjs introuvable depuis scripts\/chaine$/m);
  const j = q.lancer('jouer', '12');
  assert.equal(j.status, 6, j.stdout + j.stderr);
  assert.deepEqual(ecritures(q), [], 'ni trace, ni étiquette : la PR n’y est pour rien');
  const v = q.lancer('veille', '--pause', '0', '--sondes', '1');
  assert.equal(v.status, 6, v.stdout + v.stderr);
  assert.match(v.stdout, /\nVEILLE ARRÊTÉE sortie 6\nSOURDINES aucune\n$/);
  const m = monter();
  m.talon('meme-contenu.sh', 'echo illisible\necho "git ≥ 2.41 requis, ici 2.40" >&2\nexit 69\n');
  const ancien = pr(m);
  ajouter(m, [distribution(1, ancien, ['session_rel1']), 2], [verdict(ancien, 1, 'session_rel1', 'validé'), 3]);
  m.git('switch', '-q', 'feat/a');
  m.ecrire('src/a.mjs', 'export const a = 2;\n');
  m.commit('fix: a');
  m.git('push', '-q', 'origin', 'HEAD:feat/a');
  const h = m.lancer('jouer', '12');
  assert.equal(h.status, 6, h.stdout + h.stderr);
  assert.match(h.stderr, /^relecteur : meme-contenu\.sh : un outil de la chaîne manque au poste \(sortie 69\) : git ≥ 2\.41 requis, ici 2\.40$/m);
  assert.deepEqual(ecritures(m), []);
  // Une sortie 21 reste une lecture illisible, tracée sur la PR (N1 à N4) : seule la sortie 69 est une panne.
  const i = monter();
  i.talon('double-relecture.mjs', 'console.log("illisible"); process.exit(21);\n');
  pr(i);
  assert.equal(i.json(i.lancer('jouer', '12'))[0].geste, 'illisible');
});

// Contre-relecture de la PR 153 : sans `jq`, `github.sh` sort en 69 dès son chargement, avant tout calcul ; le Relecteur
// lisait chaque lecture de GitHub en 5, et la veille faisait une pause sans fin, sans une ligne (A-192 point 1, A-197).
test('suite du lot 5 — un poste sans `jq` : `github.sh` sorti en 69, la passe et `jouer` sortent en 6, rien d’écrit ; la veille s’arrête, jamais une pause sans fin', () => {
  const q = monter();
  pr(q);
  // Un PATH sans `jq` : chaque entrée des dossiers du PATH du banc en lien, dans leur ordre, sauf lui ; `node` lui-même
  // en lien, jamais son dossier, qui peut porter `jq` (`/usr/bin` d'un Node de distribution, `/opt/homebrew/bin`) ; les
  // autres outils restent où le poste les a (`flock` hors de `/usr/bin` et `/bin`, sous macOS).
  const sansJq = join(q.racine, 'sans-jq');
  mkdirSync(sansJq);
  symlinkSync(process.execPath, join(sansJq, 'node'));
  const vus = new Set(['jq', 'node']);
  const entrees = (dossier) => {
    try {
      return readdirSync(dossier);
    } catch {
      return [];
    }
  };
  for (const source of (process.env.PATH ?? '').split(':').filter((s) => s.startsWith('/')))
    for (const nom of entrees(source))
      if (!vus.has(nom)) {
        vus.add(nom);
        symlinkSync(join(source, nom), join(sansJq, nom));
      }
  q.env.PATH = `${join(q.racine, 'bin')}:${sansJq}`;
  assert.notEqual(spawnSync('sh', ['-c', 'command -v jq'], { env: q.env }).status, 0, 'jq absent du PATH du jouet');
  const p = q.lancer('passe');
  assert.equal(p.status, 6, p.stdout + p.stderr);
  assert.match(p.stderr, /^relecteur : github\.sh : un outil de la chaîne manque au poste \(sortie 69\) : ARRÊT : jq est requis par les scripts de la chaîne/m);
  assert.equal(q.lancer('jouer', '12').status, 6);
  const v = q.lancer('veille', '--pause', '0', '--sondes', '2');
  assert.doesNotMatch(v.stdout, /^PAUSE /m);
  assert.match(v.stdout, /\nVEILLE ARRÊTÉE sortie 6\nSOURDINES aucune\n$/);
  assert.deepEqual(ecritures(q), []);
});

// Ticket 122 (A-203 point 3) : sans `gh`, chaque lecture échouait en 5 et la veille faisait une pause sans fin.
test('un poste sans `gh` : `preparer` sort en 6 avec sa cause, la passe, `jouer` et `distribuer` aussi ; la veille s’arrête, jamais une pause sans fin', () => {
  const q = monter();
  pr(q);
  // Un PATH sans `gh` : les entrées de `<racine>/bin` (le faux `gh`) puis celles des dossiers du PATH, sauf `gh` ; `node` en lien direct.
  const sansGh = join(q.racine, 'sans-gh');
  mkdirSync(sansGh);
  symlinkSync(process.execPath, join(sansGh, 'node'));
  const vus = new Set(['gh', 'node']);
  const entrees = (dossier) => {
    try {
      return readdirSync(dossier);
    } catch {
      return [];
    }
  };
  for (const source of [join(q.racine, 'bin'), ...(process.env.PATH ?? '').split(':').filter((s) => s.startsWith('/'))])
    for (const nom of entrees(source))
      if (!vus.has(nom)) {
        vus.add(nom);
        symlinkSync(join(source, nom), join(sansGh, nom));
      }
  q.env.PATH = sansGh;
  assert.notEqual(spawnSync('sh', ['-c', 'command -v gh'], { env: q.env }).status, 0, 'gh absent du PATH du jouet');
  const p = q.lancer('passe');
  assert.equal(p.status, 6, p.stdout + p.stderr);
  assert.match(p.stderr, /^relecteur : gh \(GitHub CLI\) est requis par le Relecteur/m);
  assert.equal(q.lancer('jouer', '12').status, 6);
  assert.equal(distribuer(q, 'a'.repeat(40), 'opus/medium', 'session_rel1').status, 6);
  const v = q.lancer('veille', '--pause', '0', '--sondes', '2');
  assert.doesNotMatch(v.stdout, /^PAUSE /m);
  assert.match(v.stdout, /\nVEILLE ARRÊTÉE sortie 6\nSOURDINES aucune\n$/);
  assert.deepEqual(ecritures(q), []);
});

test('N9 — `completer` : une seconde session ajoutée au tour quand la première a validé, `(complète) (double)`', () => {
  const d = monter();
  d.talon('double-relecture.mjs', 'console.log("exigée"); process.exit(20);\n');
  const sha = pr(d);
  ajouter(d, [distribution(1, sha, ['session_rel1'], ' (double)'), 2], [verdict(sha, 1, 'session_rel1', 'validé'), 3]);
  const g = d.json(d.lancer('jouer', '12'))[0];
  assert.deepEqual([g.geste, g.manque], ['completer', 1]);
  assert.equal(distribuer(d, sha, 'opus/xhigh', 'session_rel1').status, 2, 'une session déjà du tour');
  assert.equal(distribuer(d, sha, 'opus/xhigh', 'b', 'c').status, 2, 'une seule manque');
  assert.equal(distribuer(d, sha, 'opus/xhigh', 'b', 'b').status, 2, 'deux fois la même');
  const r = distribuer(d, sha, 'opus/xhigh', 'session_rel2');
  assert.equal(r.status, 0, r.stderr);
  assert.equal(d.json(r)[0].distribution, ecrite(1, sha, ['session_rel1', 'session_rel2'], ' (complète) (double)'));
});

test('N10 — la reprise après arbitrage (règle 4) : un tour neuf aux mêmes sessions, `(après arbitrage, non compté)`', () => {
  const d = monter();
  const sha = pr(d);
  ajouter(d, [distribution(1, sha, ['session_rel1']), 2], [verdict(sha, 1, 'session_rel1', 'refusé'), 3], ['Arbitrage — R3, src/a.mjs:1 — écarté — le cas est couvert ailleurs', 4]);
  const g = d.json(d.lancer('jouer', '12'))[0];
  assert.deepEqual([g.regle, g.geste, g.tour, g.preferees], [4, 'distribuer', 2, ['session_rel1']]);
  const r = distribuer(d, sha, 'opus/medium', 'session_rel1');
  assert.equal(r.status, 0, r.stderr);
  assert.equal(d.json(r)[0].distribution, ecrite(2, sha, ['session_rel1'], ' (après arbitrage, non compté)'));
});

// Deux pages de commentaires, comme GitHub : cent commentaires sans forme après la distribution, le verdict en 102e
// position, sur la seconde page (`per_page=100`). Une lecture de la seule première page ne le verrait pas.
test('N12 — deux pages de commentaires : la décision les lit toutes, le verdict de la seconde compte', () => {
  const d = monter();
  const sha = pr(d);
  const bruit = Array.from({ length: 100 }, (_, i) => [`Note de passage ${i + 1}`, 2]);
  ajouter(d, [distribution(1, sha, ['session_rel1']), 2], ...bruit, [verdict(sha, 1, 'session_rel1', 'validé'), 3]);
  assert.ok(d.etat().pulls[0].commentaires.length > 101, 'le verdict est au-delà de la première page');
  assert.deepEqual(d.json(d.lancer('passe')).map((g) => [g.regle, g.poser]), [[2, 'à-fusionner']]);
});

test('N13 — la panne : une session remplacée, la remplaçante muette au-delà du délai : `Relecture en panne`, l’architecte, l’auteur et le conducteur prévenus', () => {
  const d = monter({ horloge: 4 * 60 });
  const sha = pr(d);
  ajouter(d, [distribution(1, sha, ['session_rel1']), 2], [distribution(1, sha, ['session_rel2'], ' (remplace session_rel1)'), 3]);
  const g = d.json(d.lancer('jouer', '12'))[0];
  assert.deepEqual([g.regle, g.geste, g.joue], [5, 'panne', true]);
  assert.deepEqual(g.lignes.map((l) => l.a), ['architecte', 'auteur', 'conducteur']);
  assert.equal(d.etat().pulls[0].commentaires.at(-1).body, 'Relecture en panne');
  assert.deepEqual(d.json(d.lancer('jouer', '12')).map((x) => [x.geste, x.raison]), [['rien', 'panne-signalee']]);
});

test('contre-relecture — la veille finit à sa durée : elle ne commence aucune pause qui finirait après, et s’arrête sans `--sondes`', () => {
  const d = monter();
  pr(d, { labels: [] });
  const t0 = Date.now();
  const r = d.lancer('veille', '--pause', '20', '--duree', '0.02');
  assert.deepEqual([r.status, r.stdout], [0, 'VEILLE FINIE\nSOURDINES aucune\n'], r.stderr);
  assert.ok(Date.now() - t0 < 15_000, `une veille de 1,2 s, pause de 20 s : finie en ${Date.now() - t0} ms`);
  const sans = spawnSync(process.execPath, [RELECTEUR, 'veille', '--pause', '0', '--duree', '0.02'], { cwd: d.dossier, env: d.env, encoding: 'utf8', timeout: 30_000 });
  const fin = sans.stdout.split('\n').filter(Boolean);
  assert.deepEqual([sans.status, fin.at(-2), fin.at(-1)], [0, 'VEILLE FINIE', 'SOURDINES aucune'], 'sans `--sondes`, la durée seule l’arrête');
});

test('contre-relecture — le plafond se dit à l’auteur, au conducteur et à l’architecte même quand `à-reprendre` est restée posée', () => {
  for (const cas of PLAFONDS) {
    const d = monter();
    const sha = pr(d, { labels: ['à-relire', 'à-reprendre'] });
    let m = 2;
    if (cas.avant.length > 0) ajouter(d, ...cas.avant);
    for (const tour of [1, 2, 3]) ajouter(d, [distribution(tour, sha, ['session_rel1']), m++], [verdict(sha, tour, 'session_rel1', 'refusé'), m++]);
    const g = d.json(d.lancer('jouer', '12'))[0];
    assert.deepEqual([g.geste, g.joue, g.lignes.map((l) => [l.a, l.session, l.texte])], ['plafonner', true, cas.lignes], cas.nom);
    assert.deepEqual(ecritures(d), ['POST issues/12/comments', 'DELETE issues/12/labels/à-relire'], cas.nom);
    assert.equal(d.etat().pulls[0].commentaires.filter((c) => (c.body ?? c) === cas.commentaire(sha)).length, ecrits(cas, sha), `${cas.nom} : le commentaire du plafond, écrit une fois`);
    assert.deepEqual(d.json(d.lancer('jouer', '12')).map((x) => [x.geste, x.lignes]), [['rien', []]], `${cas.nom} : rejoué, rien, aucune ligne de plus`);
  }
});

test('contre-relecture — les `GIT_CONFIG_*` de la session sont complétés, jamais remplacés : une réécriture d’URL tient', () => {
  const d = monter();
  pr(d);
  execFileSync('git', ['remote', 'set-url', 'origin', 'https://depot.invalid/jouet.git'], { cwd: d.dossier });
  Object.assign(d.env, { GIT_CONFIG_COUNT: '1', GIT_CONFIG_KEY_0: `url.${d.origine}.insteadOf`, GIT_CONFIG_VALUE_0: 'https://depot.invalid/jouet.git' });
  const r = d.lancer('passe');
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(d.json(r).map((g) => g.geste), ['distribuer']);
});

test('contre-relecture — aucun hook que git connaît ne joue, ni dans `.git/hooks` ni sous un `core.hooksPath` local, ni le fsmonitor, d’une passe à la distribution', () => {
  const d = monter();
  const NOMS = ['applypatch-msg', 'pre-applypatch', 'post-applypatch', 'pre-commit', 'pre-merge-commit', 'prepare-commit-msg', 'commit-msg', 'post-commit', 'pre-rebase', 'post-checkout', 'post-merge', 'pre-push', 'pre-receive', 'update', 'proc-receive', 'post-receive', 'post-update', 'reference-transaction', 'push-to-checkout', 'pre-auto-gc', 'post-rewrite', 'sendemail-validate', 'fsmonitor-watchman', 'p4-changelist', 'p4-prepare-changelist', 'p4-post-changelist', 'p4-pre-submit', 'post-index-change'];
  const traces = join(d.racine, 'traces');
  mkdirSync(traces);
  Object.assign(d.env, { BANC_TRACES: traces });
  const TRACE = '#!/bin/sh\ntouch "$BANC_TRACES/$(basename "$0")"\n';
  for (const dossier of [join(d.dossier, '.git/hooks'), join(d.dossier, '.crochets')]) {
    mkdirSync(dossier, { recursive: true });
    for (const nom of NOMS) {
      writeFileSync(join(dossier, nom), TRACE);
      chmodSync(join(dossier, nom), 0o755);
    }
  }
  writeFileSync(join(d.dossier, '.git/info/exclude'), '.crochets\nnode_modules\n');
  execFileSync('git', ['config', 'core.hooksPath', join(d.dossier, '.crochets')], { cwd: d.dossier });
  writeFileSync(join(d.racine, 'fsmonitor'), TRACE);
  chmodSync(join(d.racine, 'fsmonitor'), 0o755);
  execFileSync('git', ['config', 'core.fsmonitor', join(d.racine, 'fsmonitor')], { cwd: d.dossier });
  // develop avance (le dossier change de commit) et porte un lockfile (une installation) ; une PR au verdict validé,
  // mise à jour avec develop (« même contenu »), une sous-PR vers un sujet (`a-juger`).
  const sha = d.branche('feat/a', 'origin/develop', { 'src/a.mjs': 'export const a = 1;\n' });
  d.branche('sujet/demo', 'origin/develop', { 'docs/demo.md': 'demo\n' }, 'chore(sujet): demo');
  const sous = d.branche('feat/b', 'origin/sujet/demo', { 'src/b.mjs': 'export const b = 1;\n' });
  d.git('switch', '-q', 'develop');
  d.ecrire('pnpm-lock.yaml', 'lockfileVersion: 9.0\n');
  d.commit('chore: lockfile');
  d.git('push', '-q', 'origin', 'HEAD:develop');
  d.git('switch', '-q', 'feat/a');
  d.git('merge', '-q', '--no-edit', 'develop');
  d.git('push', '-q', 'origin', 'HEAD:feat/a');
  d.github({
    pulls: [
      { number: 12, title: 'feat(a): a', base: 'develop', head: 'feat/a', labels: ['à-relire'], created_at: minute(0), commentaires: [{ body: DEMANDE(sha), created_at: minute(1) }, { body: distribution(1, sha, ['session_rel1']), created_at: minute(2) }, { body: verdict(sha, 1, 'session_rel1', 'validé'), created_at: minute(3) }] },
      { number: 13, title: 'feat(b): b', base: 'sujet/demo', head: 'feat/b', labels: ['à-relire'], created_at: minute(0), commentaires: [{ body: DEMANDE(sous), created_at: minute(1) }] },
    ],
    maintenant: minute(30),
  });
  const passe = d.lancer('passe');
  assert.deepEqual(d.json(passe).map((g) => [g.pr, g.geste]), [[12, 'etiqueter'], [13, 'distribuer']], passe.stderr);
  assert.equal(d.lancer('jouer', '12').status, 0);
  assert.equal(d.lancer('distribuer', '13', '--sommet', sous, '--couple', 'opus/medium', 'session_rel2').status, 0);
  assert.deepEqual(readdirSync(traces), [], 'aucun hook, aucun fsmonitor');
});

test('contre-relecture — un geste attend le verrou que tient une passe, sans le contourner', () => {
  const d = monter();
  pr(d);
  // Le verrou pris par un autre processus, qui le dit par une marque, puis le tient trois secondes.
  const marque = join(d.racine, 'verrou-pris');
  const tenu = spawn('flock', [join(d.dossier, '.git/relecteur.verrou'), 'sh', '-c', 'touch "$MARQUE"; exec sleep 3'], { env: { ...process.env, MARQUE: marque } });
  for (let k = 0; k < 200 && !existsSync(marque); k++) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 50);
  assert.ok(existsSync(marque), 'le verrou est pris');
  const t0 = Date.now();
  const r = d.lancer('jouer', '12');
  const attendu = Date.now() - t0;
  tenu.kill();
  assert.equal(r.status, 0, r.stderr);
  assert.ok(attendu >= 2000, `le geste a attendu le verrou : ${attendu} ms`);
});

test('contre-relecture — une PR de mise à jour qu’`a-juger` accepte : son diff propre est sa seconde liste, la résolution et les retouches', () => {
  const d = monter();
  d.branche('sujet/demo', 'origin/develop', { 'README.md': 'jouet, côté sujet\n' }, 'chore(sujet): demo');
  d.git('switch', '-q', 'develop');
  d.ecrire('README.md', 'jouet, côté develop\n');
  d.commit('docs: develop avance');
  d.git('push', '-q', 'origin', 'HEAD:develop');
  d.git('switch', '-q', '-C', 'maj/demo', 'origin/sujet/demo');
  // La fusion de develop est en conflit sur README.md, résolu dans la fusion ; une retouche touche un chemin sensible.
  assert.notEqual(spawnSync('git', ['merge', '-q', '--no-edit', 'develop'], { cwd: d.travail, env: d.env }).status, 0);
  d.ecrire('README.md', 'jouet, résolu\n');
  d.git('add', 'README.md');
  d.git('commit', '-q', '--no-edit');
  d.ecrire('scripts/agent/garde.mjs', 'export const g = 1;\n');
  d.commit('fix(chaine): la garde suit la résolution');
  d.git('push', '-q', 'origin', 'HEAD:refs/heads/maj/demo');
  const sha = d.git('rev-parse', 'HEAD');
  d.github({ pulls: [{ number: 12, title: 'chore(sujet): met demo à jour avec develop', base: 'sujet/demo', head: 'maj/demo', labels: ['à-relire'], created_at: minute(0), commentaires: [{ body: DEMANDE(sha), created_at: minute(1) }] }], maintenant: minute(30) });
  const [g] = d.json(d.lancer('passe'));
  assert.deepEqual([g.geste, g.faits?.sensible, g.faits?.effort], ['distribuer', true, 'xhigh'], JSON.stringify(g));
});

// --- Suite du ticket 66, ticket 67 : la veille, la préparation, la tête relue -----------------------------------------

test('suite 66 — R3 : une installation en échec dans une passe que GitHub fait ensuite sortir en 5 : son erreur au journal de la veille', () => {
  const d = monter();
  writeFileSync(join(d.racine, 'bin/pnpm'), '#!/bin/sh\ncat > /dev/null\necho "ERR_PNPM_PASSAGERE" >&2\nexit 1\n');
  d.git('switch', '-q', 'develop');
  d.ecrire('pnpm-lock.yaml', 'lockfileVersion: 9.0\n');
  d.commit('chore: lockfile');
  d.git('push', '-q', 'origin', 'HEAD:develop');
  // GitHub ne répond pas à la liste des PR, une fois : la passe qui a installé sort en 5.
  d.github({ pulls: [], pannes: [{ route: '^pulls\\?', fois: 1 }] });
  const r = d.lancer('veille', '--pause', '0', '--sondes', '2');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^PAUSE GitHub illisible : /m);
  assert.match(r.stderr, /pnpm install en échec \(sortie 1\) :\nERR_PNPM_PASSAGERE/, 'le témoin dit « echec » : sans cette ligne, l’erreur ne serait écrite nulle part');
});

test('suite 66 — R5 : `veille --attendre` met une pause avant sa première passe, sous la même borne que les autres ; sans lui, la première passe part tout de suite', () => {
  const d = monter();
  pr(d);
  // Un `git` tué en plein travail a laissé son verrou : toute passe sort en 12.
  writeFileSync(join(d.dossier, '.git/index.lock'), '');
  const sans = d.lancer('veille', '--pause', '3', '--duree', '0.01');
  assert.deepEqual([sans.status, sans.stdout.trim().split('\n').at(-2), sans.stdout.trim().split('\n').at(-1)], [12, 'VEILLE ARRÊTÉE sortie 12', 'SOURDINES aucune']);
  const t0 = Date.now();
  const avec = d.lancer('veille', '--pause', '3', '--duree', '0.01', '--attendre');
  assert.deepEqual([avec.status, avec.stdout], [0, 'VEILLE FINIE\nSOURDINES aucune\n'], 'une pause qui finirait après la durée ne commence pas, même la première : aucune passe');
  assert.ok(Date.now() - t0 < 2500, 'aucune pause jouée au-delà de la durée');
  execFileSync('rm', [join(d.dossier, '.git/index.lock')]);
  const t1 = Date.now();
  const geste = d.lancer('veille', '--pause', '1', '--sondes', '1', '--attendre');
  assert.deepEqual([geste.status, geste.stdout], [0, 'VEILLE GESTE\nGESTE 12 distribuer règle 6\nSOURDINES aucune\n'], geste.stderr);
  assert.ok(Date.now() - t1 >= 1000, 'la première passe vient après une pause');
});

test('suite 66 — 18 : un push entre la préparation et la lecture de la PR : la tête est relue une fois, jamais dite introuvable pour rien', () => {
  const d = monter();
  pr(d);
  // Un commit neuf de la PR, poussé par le faux GitHub au moment où `jouer` lit la PR, après la préparation.
  d.git('switch', '-q', 'feat/a');
  d.ecrire('src/a.mjs', 'export const a = 2;\n');
  d.commit('fix: a');
  const neuf = d.git('rev-parse', 'HEAD');
  Object.assign(d.env, { BANC_FAUX_GH: join(CHAINE, 'sujet/scripts/faux-gh.mjs'), BANC_TRAVAIL: d.travail });
  writeFileSync(join(d.racine, 'bin/gh'), '#!/bin/sh\ncase "$*" in *pulls/12*) if [ ! -e "$FAUX_GH/pousse-faite" ]; then touch "$FAUX_GH/pousse-faite"; git -C "$BANC_TRAVAIL" push -q origin HEAD:feat/a; fi ;; esac\nexec node "$BANC_FAUX_GH" "$@"\n');
  const r = d.lancer('jouer', '12');
  assert.equal(r.status, 0, r.stderr);
  const [g] = d.json(r);
  assert.deepEqual([g.tete, g.geste, g.regle], [neuf, 'distribuer', 6], JSON.stringify(g));
  assert.ok(!d.etat().pulls[0].commentaires.some((c) => /^Lecture illisible/.test(c.body ?? c)), 'aucune trace d’illisible');
});

// --- Suite du ticket 66, ticket 68 : une étiquette restée, un plafond à moitié écrit, une session à un autre couple ---

test('suite 66 — C11 : une étiquette restée d’un tour d’avant (posée avant le verdict) n’est pas un passage rejoué : le refus se dit à l’auteur et au conducteur ; à la même seconde, ou sans pose lue, aussi', () => {
  for (const [nom, evenements] of [
    ['posée avant le verdict', [{ event: 'labeled', label: 'à-reprendre', created_at: minute(2) }]],
    ['posée à la seconde du verdict', [{ event: 'labeled', label: 'à-reprendre', created_at: minute(3) }]],
    ['aucune pose lue', []],
    ['un retrait n’est pas une pose', [{ event: 'labeled', label: 'à-reprendre', created_at: minute(2) }, { event: 'unlabeled', label: 'à-reprendre', created_at: minute(5) }]],
    ['la pose d’une autre étiquette ne compte pas', [{ event: 'labeled', label: 'à-reprendre', created_at: minute(2) }, { event: 'labeled', label: 'à-autre', created_at: minute(5) }]],
  ]) {
    const d = monter();
    const sha = pr(d, { labels: ['à-relire', 'à-reprendre'] });
    ajouter(d, [distribution(1, sha, ['session_rel1']), 2], [verdict(sha, 1, 'session_rel1', 'refusé'), 3]);
    d.github({ pulls: [{ ...d.etat().pulls[0], evenements }] });
    const g = d.json(d.lancer('jouer', '12'))[0];
    assert.deepEqual([g.regle, g.geste, g.marque], [4, 'etiqueter', minute(3)], nom);
    assert.deepEqual(g.lignes.map((l) => [l.a, l.texte]), [['auteur', 'verdict écrit sur la PR 12 : refusé'], ['conducteur', 'verdict écrit sur la PR 12 : refusé']], nom);
    assert.deepEqual(ecritures(d), ['DELETE issues/12/labels/à-relire'], `${nom} : rien de posé, l’ancienne retirée`);
  }
});

test('suite 66 — C11, A-183 point 6 : une marque plus récente que la pose (une demande refaite sans push) fait repartir les lignes', () => {
  const d = monter();
  const sha = pr(d, { labels: ['à-relire', 'à-reprendre'] });
  // Le tour refusé (minute 3), `à-reprendre` posée par le Relecteur après lui (minute 4), puis l'auteur redemande la
  // relecture du même sommet (minute 5) sans retirer `à-reprendre` : la marque la plus récente est sa demande.
  ajouter(d, [distribution(1, sha, ['session_rel1']), 2], [verdict(sha, 1, 'session_rel1', 'refusé'), 3], [DEMANDE(sha), 5]);
  d.github({ pulls: [{ ...d.etat().pulls[0], evenements: [{ event: 'labeled', label: 'à-reprendre', created_at: minute(4) }] }] });
  const g = d.json(d.lancer('jouer', '12'))[0];
  assert.deepEqual([g.regle, g.geste, g.marque], [4, 'etiqueter', minute(5)], JSON.stringify(g));
  assert.deepEqual(g.lignes.map((l) => l.a), ['auteur', 'conducteur'], 'posée avant la marque la plus récente : les lignes partent');
});

test('suite 66 — un passage rejoué (l’étiquette posée par lui, après le verdict, l’ancienne pas retirée) ne redit rien ; la dernière pose compte', () => {
  const d = monter();
  const sha = pr(d);
  ajouter(d, [distribution(1, sha, ['session_rel1']), 2], [verdict(sha, 1, 'session_rel1', 'refusé'), 3]);
  // Un retrait refusé (et tu, comme `retirer_label` le fait) : la PR garde ses deux étiquettes.
  Object.assign(d.env, { BANC_FAUX_GH: join(CHAINE, 'sujet/scripts/faux-gh.mjs') });
  writeFileSync(join(d.racine, 'bin/gh'), '#!/bin/sh\ncase "$*" in *"-X DELETE"*labels*) echo "gh: Bad Gateway (HTTP 502)" >&2; exit 1 ;; esac\nexec node "$BANC_FAUX_GH" "$@"\n');
  const premier = d.json(d.lancer('jouer', '12'))[0];
  assert.deepEqual(premier.lignes.map((l) => l.a), ['auteur', 'conducteur']);
  assert.deepEqual(d.etat().pulls[0].labels, ['à-relire', 'à-reprendre']);
  const rejoue = d.json(d.lancer('jouer', '12'))[0];
  assert.deepEqual([rejoue.geste, rejoue.poser, rejoue.lignes], ['etiqueter', 'à-reprendre', []], 'posée à la minute 30, après le verdict de la minute 3 : rien ne repart');
  // Posée une première fois avant le verdict, retirée, puis reposée après lui : la dernière pose compte.
  const e = monter();
  const s2 = pr(e, { labels: ['à-relire', 'à-reprendre'] });
  ajouter(e, [distribution(1, s2, ['session_rel1']), 2], [verdict(s2, 1, 'session_rel1', 'refusé'), 3]);
  const evenements = [['labeled', 1], ['unlabeled', 2], ['labeled', 4]].map(([event, m]) => ({ event, label: 'à-reprendre', created_at: minute(m) }));
  e.github({ pulls: [{ ...e.etat().pulls[0], evenements }] });
  assert.deepEqual(e.json(e.lancer('jouer', '12'))[0].lignes, []);
});

test('suite 66 — C12 : un plafond à moitié écrit se rejoue entier : l’étiquette d’abord ; la pose ou le commentaire refusés, le rejeu prévient l’architecte, un seul commentaire', () => {
  for (const [refus, cas] of PLAFONDS.flatMap((c) => ['-X POST*labels', '-X POST*comments'].map((r) => [r, c]))) {
    const d = monter();
    const sha = pr(d);
    let m = 2;
    if (cas.avant.length > 0) ajouter(d, ...cas.avant);
    for (const tour of [1, 2, 3]) ajouter(d, [distribution(tour, sha, ['session_rel1']), m++], [verdict(sha, tour, 'session_rel1', 'refusé'), m++]);
    // Un gh qui refuse une fois la première écriture de cette forme, puis laisse passer.
    Object.assign(d.env, { BANC_FAUX_GH: join(CHAINE, 'sujet/scripts/faux-gh.mjs'), BANC_REFUS: refus });
    writeFileSync(join(d.racine, 'bin/gh'), '#!/bin/sh\ncase "$*" in *"-X POST"*) case "$BANC_REFUS:$*" in *labels:*labels*|*comments:*comments*) if [ ! -e "$FAUX_GH/refus-fait" ]; then touch "$FAUX_GH/refus-fait"; echo "gh: Bad Gateway (HTTP 502)" >&2; exit 1; fi ;; esac ;; esac\nexec node "$BANC_FAUX_GH" "$@"\n');
    assert.equal(d.lancer('jouer', '12').status, 7, refus);
    const r = d.lancer('jouer', '12');
    assert.equal(r.status, 0, r.stderr);
    const g = d.json(r)[0];
    assert.deepEqual([g.geste, g.lignes.map((l) => [l.a, l.session, l.texte])], ['plafonner', cas.lignes], `${cas.nom}, ${refus}`);
    assert.equal(d.etat().pulls[0].commentaires.filter((c) => (c.body ?? c) === cas.commentaire(sha)).length, ecrits(cas, sha), `${cas.nom}, ${refus}`);
    assert.deepEqual(d.etat().pulls[0].labels, ['à-reprendre'], `${cas.nom}, ${refus}`);
  }
});

test('suite 66 — A-182 (2), décision du 2026-12-07 (un chemin sensible exige deux relectures, la remplaçante écrite ` (double)`) : une session que le modèle lit à un autre couple (`couple`) est remplacée, cause `couple`, au couple que la PR demande', () => {
  const d = monter();
  const sha = pr(d, { fichiers: { 'scripts/agent/garde.mjs': 'export const g = 1;\n' } });
  ajouter(d, [distribution(1, sha, ['session_rel1']), 2]);
  const etats = join(d.racine, 'sessions.json');
  writeFileSync(etats, JSON.stringify({ session_rel1: 'couple' }));
  const g = d.json(d.lancer('jouer', '12', '--sessions', etats))[0];
  assert.deepEqual([g.geste, g.session, g.cause, g.faits.modele, g.faits.effort], ['remplacer', 'session_rel1', 'couple', 'opus', 'xhigh']);
  const r = distribuer(d, sha, 'opus/xhigh', 'session_rel2', '--sessions', etats);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(d.json(r)[0].distribution, ecrite(1, sha, ['session_rel2'], ' (remplace session_rel1) (double)'));
});

// --- Contre-relecture de la PR 147, premier tour : la marque, sans marque, les lectures neuves en panne ou paginées ---

test('contre-relecture 147 — la marque est un commentaire à marque : un commentaire ordinaire écrit après la pose ne fait rien repartir au rejeu (A-183, point 6)', () => {
  const d = monter();
  const sha = pr(d);
  ajouter(d, [distribution(1, sha, ['session_rel1']), 2], [verdict(sha, 1, 'session_rel1', 'refusé'), 3]);
  // Un retrait refusé (et tu) : la PR garde ses deux étiquettes, `à-reprendre` posée à la minute 30.
  Object.assign(d.env, { BANC_FAUX_GH: join(CHAINE, 'sujet/scripts/faux-gh.mjs') });
  writeFileSync(join(d.racine, 'bin/gh'), '#!/bin/sh\ncase "$*" in *"-X DELETE"*labels*) if [ ! -e "$FAUX_GH/refus-fait" ]; then touch "$FAUX_GH/refus-fait"; echo "gh: Bad Gateway (HTTP 502)" >&2; exit 1; fi ;; esac\nexec node "$BANC_FAUX_GH" "$@"\n');
  assert.deepEqual(d.json(d.lancer('jouer', '12'))[0].lignes.map((l) => l.a), ['auteur', 'conducteur']);
  // Un humain écrit sur la PR après la pose, avant le rejeu : un commentaire sans marque n'est pas la marque.
  ajouter(d, ['Merci, je regarde le refus.', 31]);
  const rejoue = d.json(d.lancer('jouer', '12'))[0];
  assert.deepEqual([rejoue.geste, rejoue.marque, rejoue.lignes], ['etiqueter', minute(3), []], JSON.stringify(rejoue));
});

test('contre-relecture 147 — une étiquette à poser déjà là sur une PR sans aucune marque : dans le doute, les lignes partent (ticket 68, décision 1)', () => {
  const d = monter();
  // `à-fusionner` sans tour (règle 3) et `à-reprendre` déjà là, posée à la minute 20 ; aucun commentaire.
  pr(d, { labels: ['à-fusionner', 'à-reprendre'], commentaires: [] });
  d.github({ pulls: [{ ...d.etat().pulls[0], evenements: [{ event: 'labeled', label: 'à-reprendre', created_at: minute(20) }] }] });
  const g = d.json(d.lancer('jouer', '12'))[0];
  assert.deepEqual([g.regle, g.geste, g.poser, g.marque], [3, 'etiqueter', 'à-reprendre', null], JSON.stringify(g));
  assert.deepEqual(g.lignes.map((l) => l.a), ['auteur', 'conducteur']);
  assert.deepEqual(ecritures(d), ['DELETE issues/12/labels/à-fusionner']);
});

test('contre-relecture 147 — les événements de la PR ne se lisent pas : `jouer` sort en 5 sans rien écrire, ni retrait ni pose ; au rejeu, les lignes partent', () => {
  const d = monter();
  const sha = pr(d, { labels: ['à-relire', 'à-reprendre'] });
  ajouter(d, [distribution(1, sha, ['session_rel1']), 2], [verdict(sha, 1, 'session_rel1', 'refusé'), 3]);
  d.github({ pannes: [{ route: '^issues/12/events', fois: 1 }] });
  const r = d.lancer('jouer', '12');
  assert.equal(r.status, 5, r.stderr);
  assert.deepEqual(ecritures(d), [], 'rien d’écrit avant que les événements se lisent : un retrait fait ici perdrait les lignes');
  const g = d.json(d.lancer('jouer', '12'))[0];
  assert.deepEqual(g.lignes.map((l) => l.a), ['auteur', 'conducteur']);
  assert.deepEqual(ecritures(d), ['DELETE issues/12/labels/à-relire']);
});

test('contre-relecture 147 — la seconde lecture d’origin (la tête relue) en échec : `jouer` sort en 12, aucune tête dite introuvable (ticket 67, décision 4)', () => {
  const d = monter();
  pr(d);
  d.git('switch', '-q', 'feat/a');
  d.ecrire('src/a.mjs', 'export const a = 2;\n');
  d.commit('fix: a');
  // À la lecture de la PR, après la préparation : un commit neuf poussé sur la PR, puis origin du dossier injoignable, une fois.
  Object.assign(d.env, { BANC_FAUX_GH: join(CHAINE, 'sujet/scripts/faux-gh.mjs'), BANC_TRAVAIL: d.travail, BANC_ORIGINE: d.origine });
  writeFileSync(join(d.racine, 'bin/gh'), '#!/bin/sh\ncase "$*" in *pulls/12*) if [ ! -e "$FAUX_GH/casse-faite" ]; then touch "$FAUX_GH/casse-faite"; git -C "$BANC_TRAVAIL" push -q origin HEAD:feat/a; node "$BANC_FAUX_GH" "$@"; s=$?; git config remote.origin.url "$BANC_ORIGINE.parti"; exit $s; fi ;; esac\nexec node "$BANC_FAUX_GH" "$@"\n');
  const r = d.lancer('jouer', '12');
  assert.equal(r.status, 12, `${r.stdout}\n${r.stderr}`);
  assert.match(r.stderr, /^relecteur : git fetch -q --prune origin /m);
  assert.ok(!d.etat().pulls[0].commentaires.some((c) => /^Lecture illisible/.test(c.body ?? c)), 'aucune trace « tête introuvable »');
});

test('contre-relecture 147 — les événements sur deux pages, la dernière pose sur la seconde : toutes les pages se lisent, le passage rejoué ne redit rien', () => {
  const d = monter();
  const sha = pr(d, { labels: ['à-relire', 'à-reprendre'] });
  ajouter(d, [distribution(1, sha, ['session_rel1']), 2], [verdict(sha, 1, 'session_rel1', 'refusé'), 3]);
  // Cent événements d'une autre étiquette d'abord : les quatre qui décident sont sur la seconde page (`per_page=100`).
  const bruit = Array.from({ length: 100 }, () => ({ event: 'labeled', label: 'bruit', created_at: minute(0) }));
  const evenements = [...bruit, ...[['labeled', 'à-reprendre', 1], ['unlabeled', 'à-reprendre', 2], ['labeled', 'à-reprendre', 4], ['labeled', 'à-relire', 4]].map(([event, label, m]) => ({ event, label, created_at: minute(m) }))];
  d.github({ pulls: [{ ...d.etat().pulls[0], evenements }] });
  const g = d.json(d.lancer('jouer', '12'))[0];
  assert.deepEqual([g.geste, g.poser, g.lignes], ['etiqueter', 'à-reprendre', []], JSON.stringify(g));
});

// --- Suites de la PR 147 (ticket 76) : l'usage entier, le plafond rejoué gardé et écrit, la marque sans les traces ---

test('suite de la PR 147 — l’usage nomme chaque option de chaque sous-commande, comme l’en-tête (`--sondes` compris)', () => {
  const r = spawnSync(process.execPath, [RELECTEUR], { encoding: 'utf8' });
  assert.equal(r.status, 2, r.stderr);
  const usage = r.stderr.replace(/\s+/g, ' ');
  const entete = readFileSync(RELECTEUR, 'utf8').split('\n// =====')[1];
  const appels = entete.split("//   node '<dossier du skill>/scripts/relecteur.mjs' ").slice(1).map((a) => a.split('\n//\n')[0].replace(/\n\/\/\s+/g, ' ').trim());
  assert.deepEqual(appels.map((a) => a.split(' ')[0]), ['passe', 'jouer', 'distribuer', 'ecarter', 'veille'], 'les cinq appels de l’en-tête');
  for (const a of appels) assert.ok(usage.includes(a), `l’usage : « ${a} » attendu, comme l’en-tête`);
});

test('suite de la PR 147 — un plafond rejoué après un retrait refusé redit ce qu’il attend à l’auteur et au conducteur (A-189, point 1) : son étiquette s’est posée avant son commentaire, la marque la plus récente ; au premier plafond, la redemande de relecture, au second, la décision', () => {
  for (const cas of PLAFONDS) {
    const d = monter();
    const sha = pr(d);
    let m = 2;
    if (cas.avant.length > 0) ajouter(d, ...cas.avant);
    for (const tour of [1, 2, 3]) ajouter(d, [distribution(tour, sha, ['session_rel1']), m++], [verdict(sha, tour, 'session_rel1', 'refusé'), m++]);
    // Un retrait refusé une fois (un 502 passager), que `retirer_label` tait : la PR garde `à-relire` et `à-reprendre`.
    Object.assign(d.env, { BANC_FAUX_GH: join(CHAINE, 'sujet/scripts/faux-gh.mjs') });
    writeFileSync(join(d.racine, 'bin/gh'), '#!/bin/sh\ncase "$*" in *"-X DELETE"*labels*) if [ ! -e "$FAUX_GH/refus-fait" ]; then touch "$FAUX_GH/refus-fait"; echo "gh: Bad Gateway (HTTP 502)" >&2; exit 1; fi ;; esac\nexec node "$BANC_FAUX_GH" "$@"\n');
    const premier = d.json(d.lancer('jouer', '12'))[0];
    assert.deepEqual([premier.geste, premier.lignes.map((l) => [l.a, l.session, l.texte])], ['plafonner', cas.lignes], cas.nom);
    assert.deepEqual([...d.etat().pulls[0].labels].sort(), ['à-relire', 'à-reprendre'], `${cas.nom} : le retrait refusé laisse les deux étiquettes`);
    const r = d.lancer('jouer', '12');
    assert.equal(r.status, 0, r.stderr);
    const rejoue = d.json(r)[0];
    assert.deepEqual([rejoue.regle, rejoue.geste, rejoue.poser], [1, 'etiqueter', 'à-reprendre'], JSON.stringify(rejoue));
    assert.deepEqual(rejoue.lignes.map((l) => [l.a, l.session, l.texte]), [['auteur', 'session_auteur', cas.rejeu], ['conducteur', 'session_conducteur', cas.rejeu]], `${cas.nom} : redit, voulu : la marque la plus récente est le commentaire du plafond, posé après l’étiquette`);
    assert.deepEqual(d.etat().pulls[0].labels, ['à-reprendre'], cas.nom);
    assert.equal(d.etat().pulls[0].commentaires.filter((c) => (c.body ?? c) === cas.commentaire(sha)).length, ecrits(cas, sha), `${cas.nom} : un seul commentaire du plafond`);
  }
});

test('suite de la PR 147 — une trace d’illisible écrite entre la pose et le rejeu n’est pas la marque (`dernier` l’exclut, A-183 point 6 ; K8, mutation N3) : rien ne repart', () => {
  const d = monter();
  const sha = pr(d);
  ajouter(d, [distribution(1, sha, ['session_rel1']), 2], [verdict(sha, 1, 'session_rel1', 'refusé'), 3]);
  Object.assign(d.env, { BANC_FAUX_GH: join(CHAINE, 'sujet/scripts/faux-gh.mjs') });
  writeFileSync(join(d.racine, 'bin/gh'), '#!/bin/sh\ncase "$*" in *"-X DELETE"*labels*) if [ ! -e "$FAUX_GH/refus-fait" ]; then touch "$FAUX_GH/refus-fait"; echo "gh: Bad Gateway (HTTP 502)" >&2; exit 1; fi ;; esac\nexec node "$BANC_FAUX_GH" "$@"\n');
  assert.deepEqual(d.json(d.lancer('jouer', '12'))[0].lignes.map((l) => l.a), ['auteur', 'conducteur']);
  // Un passage suivant a écrit une trace (un calcul en panne, revenu depuis) après la pose de la minute 30.
  ajouter(d, ['Lecture illisible — « double relecture exigée » illisible', 31]);
  const rejoue = d.json(d.lancer('jouer', '12'))[0];
  assert.deepEqual([rejoue.geste, rejoue.marque, rejoue.lignes], ['etiqueter', minute(3), []], JSON.stringify(rejoue));
});

// ---------------------------------------------------------------------------------------------------------------------
// Le périmètre d'une PR de documentation (programme « périmètre figé », ticket 2).
const PERIM = (fichiers) => `Périmètre — correction de 11 remarques\nFichiers: ${fichiers}\nDécisions: aucune\nSujets: le glossaire`;
const refusDoc = (sha, tour, session, lignes) =>
  [verdict(sha, tour, session, 'refusé', { bloquants: lignes.length }).replace(/\n- constats$/, ''), '| Gravité | Axe | Critère | Fichier et ligne | Constat | Test qui l\'aurait attrapé |', '| --- | --- | --- | --- | --- | --- |', ...lignes, '', 'Écartés au tri : 0.', '', 'Hors du diff relu : aucun'].join('\n');
const BLOQUANT_A = '| bloquant | Documentation | `D4` | `docs/a.md:1` | Le terme manque. | aucun test, un écart de documentation |';
// Une PR de documentation vers develop, sa déclaration (ou non) ; rend son sommet.
function prDoc(d, { perimetre = PERIM('docs/a.md, GLOSSARY.md'), fichiers = { 'docs/a.md': 'a\n', 'GLOSSARY.md': 'g\n' } } = {}) {
  const sha = pr(d, { fichiers });
  if (perimetre !== null) ajouter(d, [perimetre, 2]);
  return sha;
}
// Un commit de l'auteur sur sa branche, poussé ; rend la tête.
const pousserDoc = (d, fichiers) => {
  d.git('switch', '-q', 'feat/a');
  for (const [chemin, contenu] of Object.entries(fichiers)) d.ecrire(chemin, contenu);
  d.commit('docs: correction');
  d.git('push', '-q', 'origin', 'HEAD:feat/a');
  return d.git('rev-parse', 'HEAD').trim();
};
// Le tour 1 distribué puis refusé (un bloquant sur `docs/a.md`), la demande au sommet neuf que `fichiers` pousse.
function tour1Refuse(d, fichiers, lignes = [BLOQUANT_A]) {
  const sha = prDoc(d);
  assert.equal(distribuer(d, sha, 'opus/medium', 'session_rel1').status, 0);
  ajouter(d, [refusDoc(sha, 1, 'session_rel1', lignes), 31]);
  const tete = pousserDoc(d, fichiers);
  ajouter(d, [DEMANDE(tete), 32]);
  return { sha, tete };
}
const nombreDeDistributions = (d) => d.etat().pulls[0].commentaires.filter((c) => c.body.startsWith('Relecture — ')).length;

test('périmètre, tour 1 : sans déclaration, `jouer` pose `à-reprendre` puis écrit `Périmètre absent`, aucune distribution ; un fichier hors de `Fichiers:`, `Périmètre dépassé`', () => {
  const d = monter();
  const sha = prDoc(d, { perimetre: null });
  const [g] = d.json(d.lancer('passe'));
  assert.deepEqual([g.regle, g.geste, g.commentaire, g.poser], [6, 'perimetre', 'Périmètre absent', 'à-reprendre']);
  const j = d.json(d.lancer('jouer', '12'))[0];
  assert.deepEqual([j.geste, j.joue], ['perimetre', true]);
  assert.deepEqual(j.lignes.map((l) => [l.a, l.session, l.texte]), ['auteur', 'conducteur'].map((a) => [a, `session_${a}`, 'PR 12 : périmètre absent : écrire le commentaire `Périmètre — …`, puis redemander la relecture']));
  assert.deepEqual(ecritures(d), ['POST issues/12/labels à-reprendre', 'POST issues/12/comments', 'DELETE issues/12/labels/à-relire'], 'l’étiquette, puis le commentaire, puis le retrait');
  assert.equal(d.etat().pulls[0].commentaires.at(-1).body, 'Périmètre absent');
  assert.equal(nombreDeDistributions(d), 0, 'aucune distribution');
  assert.equal(distribuer(d, sha, 'opus/medium', 'session_rel1').status, 3, '`distribuer` sort en 3 : le geste n’est pas un geste de session');
  // Un fichier hors de `Fichiers:` au tour 1.
  const e = monter();
  prDoc(e, { perimetre: PERIM('docs/a.md') });
  const [h] = e.json(e.lancer('passe'));
  assert.deepEqual([h.geste, h.commentaire], ['perimetre', 'Périmètre dépassé — GLOSSARY.md']);
  // Une PR de code n'est pas contrôlée.
  const c = monter();
  pr(c);
  assert.equal(c.json(c.lancer('passe'))[0].geste, 'distribuer');
});

test('taille (décision de l’architecte du 2026-12-08, P-79) : au-delà de `relecture.tailleDocumentation`, une PR de documentation n’est pas distribuée ; `Taille dépassée`, le découpage par règle, rejoué sans réécrire ; sans la clé, ou à la taille, ou pour du code, rien ne change ; une clé mal formée est illisible', () => {
  const REGLE = 'docs/metier/regles/all/RULE_ALL_FAC-16.md';
  const TICKET = 'docs/features/facture/all/issues/SPEC_ALL_FAC-1-facture.03.issue.md';
  const fichiers = { [REGLE]: '---\nid: RULE_ALL_FAC-16\n---\n\nLe total.\n', [TICKET]: '# Ticket\n\nRègles: RULE_ALL_FAC-16\n', 'docs/a.md': 'a\n' };
  const perim = PERIM(Object.keys(fichiers).join(', '));
  const avec = (taille) => ({ contrat: { ...CONTRAT, relecture: { ...CONTRAT.relecture, tailleDocumentation: taille } } });
  // Trois fichiers, plafond 2 : refus, avec le découpage.
  const d = monter(avec({ fichiers: 2 }));
  prDoc(d, { fichiers, perimetre: perim });
  const [g] = d.json(d.lancer('passe'));
  assert.deepEqual([g.regle, g.geste, g.poser], [6, 'perimetre', 'à-reprendre']);
  assert.equal(g.commentaire, `Taille dépassée — 3 fichiers, plafond 2\n\nDécoupage proposé, une PR par groupe :\n- RULE_ALL_FAC-16 : ${[REGLE, TICKET].sort().join(', ')}\n- hors règle : docs/a.md`);
  // Joué, puis rejoué sans demande neuve : l’étiquette tenue, le commentaire écrit une fois.
  assert.equal(d.lancer('jouer', '12').status, 0);
  reposer(d);
  assert.equal(d.json(d.lancer('jouer', '12'))[0].geste, 'etiqueter');
  assert.equal(d.etat().pulls[0].commentaires.filter((c) => c.body.startsWith('Taille dépassée — ')).length, 1);
  // À la taille : distribuée.
  const e = monter(avec({ fichiers: 3 }));
  prDoc(e, { fichiers, perimetre: perim });
  assert.equal(e.json(e.lancer('passe'))[0].geste, 'distribuer');
  // Sans la clé : distribuée, quelle que soit la taille.
  const f = monter();
  prDoc(f, { fichiers, perimetre: perim });
  assert.equal(f.json(f.lancer('passe'))[0].geste, 'distribuer');
  // Une PR de code n’est pas contrôlée.
  const c = monter(avec({ fichiers: 1 }));
  pr(c, { fichiers: { 'src/a.mjs': 'export const a = 1;\n', 'src/b.mjs': 'export const b = 1;\n' } });
  assert.equal(c.json(c.lancer('passe'))[0].geste, 'distribuer');
  // Une clé mal formée : contrat illisible.
  for (const taille of [{ fichiers: 0 }, { fichiers: 2, lignes: 3 }, 5, null]) {
    const x = monter(avec(taille));
    prDoc(x, { fichiers, perimetre: perim });
    assert.equal(x.json(x.lancer('passe'))[0].geste, 'contrat-illisible', JSON.stringify(taille));
  }
});

test('périmètre : un index généré que la base déclare (chemin littéral et `commande`) sort du diff propre, vers develop comme vers un sujet ; un index sans `commande` reste au périmètre', () => {
  // Défaut relevé en exploitation : une PR de documentation vers develop régénère un index pour passer son hook pre-push,
  // et le Relecteur écrivait « Périmètre dépassé » sur cet index.
  const index = (entrees) => (d) => {
    d.git('switch', '-q', 'develop');
    d.ecrire('scripts/docs/index-generes.json', `${JSON.stringify({ index: entrees }, null, 2)}\n`);
    d.commit('chore: index générés');
    d.git('push', '-q', 'origin', 'HEAD:develop');
  };
  const fichiers = { 'docs/a.md': 'a\n', 'GLOSSARY.md': 'g\n', 'docs/index.json': '{}\n' };
  // Vers develop : l'index à commande est dispensé, la déclaration n'a pas à le nommer.
  const d = monter();
  index([{ chemin: 'docs/index.json', commande: 'node scripts/docs/index.mjs' }])(d);
  prDoc(d, { fichiers });
  assert.equal(d.json(d.lancer('passe'))[0].geste, 'distribuer', 'un index régénéré ne dépasse pas le périmètre');
  // Un index déclaré sans `commande` ne se régénère pas : il reste au périmètre.
  const e = monter();
  index([{ chemin: 'docs/index.json' }])(e);
  prDoc(e, { fichiers });
  const [h] = e.json(e.lancer('passe'));
  assert.deepEqual([h.geste, h.commentaire], ['perimetre', 'Périmètre dépassé — docs/index.json']);
  // Sans liste d'index sur la base : rien n'est retiré.
  const f = monter();
  prDoc(f, { fichiers });
  assert.equal(f.json(f.lancer('passe'))[0].commentaire, 'Périmètre dépassé — docs/index.json');
});

test('le périmètre rejoué : sans demande neuve, jouer tient à-reprendre sans réécrire le commentaire ; une demande neuve refait le contrôle', () => {
  const d = monter();
  const sha = prDoc(d, { perimetre: null });
  assert.equal(d.lancer('jouer', '12').status, 0);
  // `à-relire` reposée sur la PR, sans demande `À relire` plus récente que la marque de refus.
  reposer(d);
  const j = d.json(d.lancer('jouer', '12'))[0];
  assert.deepEqual([j.regle, j.geste, j.poser], [6, 'etiqueter', 'à-reprendre']);
  const commentaires = d.etat().pulls[0].commentaires;
  assert.equal(commentaires.filter((c) => c.body === 'Périmètre absent').length, 1, 'un seul commentaire `Périmètre absent`');
  assert.ok(d.etat().pulls[0].labels.includes('à-reprendre'), 'l’étiquette `à-reprendre` est tenue');
  // La déclaration, puis une demande neuve à une tête couverte : un tour neuf.
  ajouter(d, [PERIM('docs/a.md, GLOSSARY.md'), 31], [DEMANDE(sha), 32]);
  reposer(d);
  const [g] = d.json(d.lancer('passe'));
  assert.deepEqual([g.regle, g.geste, g.tour], [6, 'distribuer', 1]);
});

test('périmètre — une PR de documentation d\'un projet : un tour refusé, puis un commit qui ajoute une ADR que ni `Fichiers:` ni un bloquant ne nomment ; aucun tour neuf', () => {
  const d = monter();
  const adr = 'docs/adr/ADR_ALL_ARC-13-perimetre-fige.md';
  const { tete } = tour1Refuse(d, { 'docs/a.md': 'a corrigé\n', [adr]: '# ADR\n' });
  const [g] = d.json(d.lancer('passe'));
  assert.deepEqual([g.regle, g.geste, g.commentaire], [6, 'perimetre', `Périmètre dépassé — ${adr}`]);
  const j = d.json(d.lancer('jouer', '12'))[0];
  assert.equal(j.joue, true);
  assert.deepEqual(d.etat().pulls[0].labels, ['à-reprendre']);
  assert.equal(d.etat().pulls[0].commentaires.at(-1).body, `Périmètre dépassé — ${adr}`);
  assert.equal(distribuer(d, tete, 'opus/medium', 'session_rel1').status, 3, '`distribuer` sort en 3');
  assert.equal(nombreDeDistributions(d), 1, 'le compte des tours reste à un');
});

test('une session neuve à chaque tour : le tour neuf (règle 6) nomme la session du tour clos dans `archiver`, et `distribuer` refuse de la réemployer', () => {
  const d = monter();
  const { tete } = tour1Refuse(d, { 'docs/a.md': 'a corrigé\n' });
  const [g] = d.json(d.lancer('passe'));
  assert.deepEqual([g.regle, g.geste, g.tour, g.preferees, g.archiver], [6, 'distribuer', 2, [], ['session_rel1']]);
  assert.equal(distribuer(d, tete, 'opus/medium', 'session_rel1').status, 2, 'la session du tour clos ne relit pas le tour neuf');
  assert.equal(nombreDeDistributions(d), 1, 'rien n’est écrit');
  const r = distribuer(d, tete, 'opus/medium', 'session_rel2');
  assert.equal(r.status, 0, r.stderr);
  assert.equal(d.json(r)[0].distribution, ecrite(2, tete, ['session_rel2']));
});

test('périmètre — une correction dans un fichier que nomme un bloquant est admise ; une fusion de develop dans la branche n’est pas un dépassement', () => {
  const d = monter();
  const { tete } = tour1Refuse(d, { 'docs/a.md': 'a corrigé\n' });
  const [g] = d.json(d.lancer('passe'));
  assert.deepEqual([g.geste, g.tour, g.sommet], ['distribuer', 2, tete]);
  // Develop avance d'un fichier hors du périmètre, fusionné dans la branche : hors du delta.
  const e = monter();
  tour1Refuse(e, { 'docs/a.md': 'a corrigé\n' });
  e.git('switch', '-q', 'develop');
  e.ecrire('docs/hors.md', 'develop avance\n');
  e.commit('docs: develop avance');
  e.git('push', '-q', 'origin', 'HEAD:develop');
  e.git('switch', '-q', 'feat/a');
  e.git('merge', '-q', '--no-edit', 'develop');
  e.git('push', '-q', 'origin', 'HEAD:feat/a');
  const fusion = e.git('rev-parse', 'HEAD').trim();
  ajouter(e, [DEMANDE(fusion), 33]);
  const [h] = e.json(e.lancer('passe'));
  assert.deepEqual([h.geste, h.sommet], ['distribuer', fusion]);
});

test("un verdict que la machine ne lit pas : passe rend distribuer avec faits.perimetre: 'verdict illisible'", () => {
  const d = monter();
  tour1Refuse(d, { 'docs/hors.md': 'hors\n' }, ['| bloquant | Documentation | `D4` | docs/a.md:1 | Le terme manque. | aucun test |']);
  const [g] = d.json(d.lancer('passe'));
  assert.deepEqual([g.geste, g.tour, g.faits.perimetre], ['distribuer', 2, 'verdict illisible']);
  // Un verdict lisible, le même fichier hors du périmètre : refusé.
  const e = monter();
  tour1Refuse(e, { 'docs/hors.md': 'hors\n' });
  const [h] = e.json(e.lancer('passe'));
  assert.deepEqual([h.geste, h.commentaire, h.faits.perimetre], ['perimetre', 'Périmètre dépassé — docs/hors.md', undefined]);
});

test('périmètre — compatibilité : des scripts posés d’avant ce ticket (sans `fichiersNommes`) devant ce `relecteur.mjs` : rien de contrôlé, aucune erreur', () => {
  const d = monter();
  const lire = (nom) => readFileSync(script('fusionner', nom), 'utf8');
  d.talon('verdict.mjs', lire('verdict.mjs').replace('export function fichiersNommes(', 'function fichiersNommesDuTicket2('));
  d.talon('decision-relecteur.mjs', lire('decision-relecteur.mjs').replace(/import \{ LectureIllisible, corpsLu, fichiersNommes, lireVerdict, retenir \} from '\.\/verdict\.mjs';/, "import { LectureIllisible, corpsLu, lireVerdict, retenir } from './verdict.mjs';\nconst fichiersNommes = undefined;"));
  prDoc(d, { perimetre: null });
  const [g] = d.json(d.lancer('passe'));
  assert.deepEqual([g.regle, g.geste, g.tour], [6, 'distribuer', 1]);
});

// Défaut relevé en exploitation : un arbitrage abîmé rendait la PR illisible pour toujours ; `ecarter` est le remède outillé.
test("ecarter : un arbitrage abîmé, déjà réécrit, est écarté par une marque ; la PR se lit de nouveau ; un autre commentaire n'est jamais écarté", () => {
  const d = monter();
  const sha = pr(d);
  const p = d.etat().pulls[0];
  const rang = p.commentaires.length;
  p.commentaires.push(
    { body: distribution(1, sha, ['session_rel1']), created_at: minute(2) },
    { body: verdict(sha, 1, 'session_rel1', 'refusé'), created_at: minute(3) },
    { body: 'Arbitrage — R3 — écarté', created_at: minute(4) },
  );
  d.github({ pulls: [p] });
  const abime = 12 * 1000 + rang + 3;
  assert.equal(d.json(d.lancer('passe'))[0].geste, 'illisible');
  // Un commentaire qui n'est pas un arbitrage illisible (la distribution) : refus, rien n'est écrit.
  const faux = d.lancer('ecarter', '12', String(abime - 2));
  assert.equal(faux.status, 2, faux.stderr);
  assert.match(faux.stderr, /n'est pas un arbitrage illisible : rien n'est écarté/);
  // Réécrit d'abord dans un commentaire neuf, puis écarté.
  const q = d.etat().pulls[0];
  q.commentaires.push({ body: 'Arbitrage — R3 — écarté — faux positif', created_at: minute(5) });
  d.github({ pulls: [q] });
  const r = d.lancer('ecarter', '12', String(abime));
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, new RegExp(`PR 12 : arbitrage ${abime} écarté`));
  assert.equal(d.etat().pulls[0].commentaires.at(-1).body ?? d.etat().pulls[0].commentaires.at(-1), `Marque écartée — commentaire ${abime} : arbitrage illisible, réécrit dans un commentaire neuf`);
  assert.notEqual(d.json(d.lancer('passe'))[0].geste, 'illisible');
});
