// `node --test scripts/ci/comparer-fusion.test.mjs` : après une fusion, le commit poussé est-il déjà vérifié
// (scripts/ci/comparer-fusion.mjs) ? L'API GitHub et l'attente sont injectées : un monde vert, où la réponse est « rien à
// rejouer », puis chaque écart à ce monde, qui doit faire tout jouer, avec sa raison.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ATTENTE_PR_MS, comparerFusion } from './comparer-fusion.mjs';
import { jobArrete } from './perimetre.mjs';

const POUSSE = 'a'.repeat(40);
const TETE = 'b'.repeat(40);
const CODE = 'c'.repeat(40);
const PARENT = 'e'.repeat(40);
const h = (heure) => `2026-01-05T${heure}Z`;
const OUVERTE = h('08:00:00');
const PRETE = h('10:00:00');
const APP_ACTIONS = 15368;
const APP_CODEQL = 57789;
const CI = '.github/workflows/ci.yml';

const laPr = (plus = {}) => ({ number: 12, merged_at: h('12:00:00'), merge_commit_sha: POUSSE, created_at: OUVERTE, draft: false, base: { ref: 'develop' }, head: { sha: TETE, label: 'o:feat/x' }, ...plus });
let suivant = 1;
const run = (suite, plus = {}) => ({ id: suivant++, check_suite_id: suite, event: 'pull_request', head_branch: 'feat/x', path: CI, created_at: h('10:00:03'), status: 'completed', conclusion: 'success', ...plus });
const check = (name, suite, plus = {}) => ({ id: suivant++, name, app: { id: APP_ACTIONS, slug: 'github-actions' }, check_suite: { id: suite }, status: 'completed', conclusion: 'success', started_at: h('10:00:10'), ...plus });
const codeql = (plus = {}) => check('CodeQL', 900, { app: { id: APP_CODEQL, slug: 'github-advanced-security' }, ...plus });
const uuid = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
/** Un job de CircleCI, dans son workflow : son `pending`, puis son résultat, à la même adresse. */
const jobCircleci = (nom, etat = 'success', { debut = h('10:00:10'), fin = h('10:20:00'), workflow = 1 } = {}) => {
  const target_url = `https://app.circleci.com/workflow/${uuid(workflow)}/job/${uuid(suivant++)}`;
  const statut = (state, created_at) => ({ id: suivant++, context: `ci/circleci: ${nom}`, state, created_at, target_url });
  return etat === 'pending' ? [statut('pending', debut)] : [statut('pending', debut), statut(etat, fin)];
};
const exige = (...noms) => [{ type: 'deletion' }, { type: 'required_status_checks', parameters: { required_status_checks: noms.map((n) => (typeof n === 'string' ? { context: n } : n)) } }];
const SANS_PROTECTION = { protection: { enabled: false, required_status_checks: { enforcement_level: 'off', contexts: [], checks: [] } } };
const ancienneProtection = (...contexts) => ({ protection: { enabled: true, required_status_checks: { enforcement_level: 'everyone', contexts, checks: contexts.map((context) => ({ context, app_id: null })) } } });
const CONFIG = `version: 2.1
workflows:
  pr:
    jobs:
      - perimetre
      - pr-titre
  push:
    when: pipeline.git.branch == "develop"
    jobs:
      - perimetre:
          context: [x]
      - qualite:
          requires: [perimetre]
      - test-db:
          requires: [perimetre]
  deploiement:
    jobs:
      - deployer
`;

/** Le monde vert sous GitHub Actions : une PR sortie du brouillon, son run de brouillon, son run complet, une fusion. */
const vert = () => ({
  branche: 'develop',
  prs: [laPr()],
  prsDeLaTete: [laPr()],
  codes: { [POUSSE]: CODE, [TETE]: CODE },
  regles: exige('qualite', 'test-db'),
  protection: SANS_PROTECTION,
  evenements: [{ event: 'labeled', created_at: h('09:00:00') }, { event: 'ready_for_review', created_at: PRETE }, { event: 'merged', created_at: h('12:00:00') }],
  runs: [run(1, { created_at: h('08:00:03') }), run(2)],
  checks: [check('qualite', 1, { started_at: h('08:00:10') }), check('test-db', 1, { started_at: h('08:00:10') }), check('qualite', 2), check('test-db', 2)],
  statuts: [],
  ouvertes: [],
  fichiers: ['apps/api/a.ts'],
});
/** Le même sous CircleCI, vers develop, qui exige `perimetre` en plus. */
const vertCircleci = () => ({
  ...vert(),
  regles: exige('ci/circleci: perimetre', 'ci/circleci: qualite', 'ci/circleci: test-db'),
  runs: [],
  checks: [],
  statuts: ['perimetre', 'qualite', 'test-db', 'pr-titre'].flatMap((j) => jobCircleci(j)),
  config: CONFIG,
});

const requeteDuParent = (ressource, requete) => ressource.startsWith(`commits/${PARENT}/`) || requete.includes(`head_sha=${PARENT}`);
// Le classement d'un projet : `test-db`, sous le drapeau `api`, ne joue que si le diff touche apps/api/ ou packages/.
const CLASSEMENT = { jobs: { drapeaux: { api: ['apps/api/', 'packages/'] }, sansJobLourd: ['apps/web/'] }, chemins: { prefixes: ['docs/'], extensions: ['.md'], exclus: ['apps/', 'packages/'] } };

/** Joue la comparaison sur un monde ; `panne(chemin)` rend une réponse imposée, ou lève. */
async function jouer(monde, { ci = 'actions', panne = () => undefined, parPage = 100 } = {}) {
  const appels = [];
  let attendu = 0;
  const lire = async (chemin) => {
    appels.push(chemin);
    const impose = panne(chemin, appels.length);
    if (impose !== undefined) return impose;
    const [ressource, requete = ''] = chemin.split('?');
    const page = Number(new URLSearchParams(requete).get('page'));
    const liste = (tous, cle) => {
      const corps = tous.slice((page - 1) * parPage, page * parPage);
      return { corps: cle ? { total_count: tous.length, [cle]: corps } : corps, suite: page * parPage < tous.length };
    };
    if (ressource === `commits/${POUSSE}/pulls`) return liste(typeof monde.prs === 'function' ? monde.prs(attendu) : monde.prs);
    if (ressource === `commits/${TETE}/pulls`) return liste(monde.prsDeLaTete);
    if (ressource.startsWith('git/commits/')) return { corps: { tree: { sha: monde.codes[ressource.slice(12)] } }, suite: false };
    if (ressource === `rules/branches/${monde.branche}`) return liste(monde.regles);
    if (ressource === `branches/${monde.branche}`) return { corps: monde.protection, suite: false };
    if (ressource === 'issues/12/events') return liste(monde.evenements);
    if (/^issues\/\d+\/events$/.test(ressource)) return liste(monde.evenementsAutres ?? []);
    if (ressource === 'actions/runs' && !requeteDuParent(ressource, requete)) return liste(monde.runs, 'workflow_runs');
    if (ressource === `commits/${TETE}/check-runs`) return liste(monde.checks, 'check_runs');
    if (ressource === `commits/${TETE}/statuses`) return liste(monde.statuts);
    if (ressource === 'pulls') return liste(requete.includes('state=open') ? monde.ouvertes : (monde.prsDeLaBranche ?? []));
    if (requeteDuParent(ressource, requete)) {
      const { runs = [], checks = [], statuts = [] } = monde.parent ?? {};
      if (ressource === 'actions/runs') return liste(runs, 'workflow_runs');
      return ressource.endsWith('/check-runs') ? liste(checks, 'check_runs') : liste(statuts);
    }
    throw new Error(`appel inattendu : ${chemin}`);
  };
  const attendre = async (ms) => void (attendu += ms);
  const r = await comparerFusion({ sha: POUSSE, branche: monde.branche, ci, lire, attendre, proprietaire: 'o', config: () => monde.config, parent: monde.premierParent ?? PARENT, arrete: () => jobArrete(monde.fichiers, { branche: monde.branche, ...CLASSEMENT }) });
  return { ...r, appels, attendu };
}
const arret = async (monde, options) => {
  const r = await jouer(monde, options);
  assert.deepEqual([r.verifie, r.note], [true, 'Code identique à celui de la PR #12, contrôles verts : rien à rejouer.']);
  return r;
};
const complet = async (monde, motif, options) => {
  const r = await jouer(monde, options);
  assert.equal(r.verifie, false, r.note);
  assert.match(r.note, /^Contrôle complet : .*[^.]\.$/s);
  assert.match(r.note, motif);
  return r;
};
const avec = (plus) => ({ ...vert(), ...plus });
const avecCircleci = (plus) => ({ ...vertCircleci(), ...plus });
/** Le monde vert, le check `qualite` du run complet remplacé par `checks`. */
const qualite = (...checks) => {
  const m = vert();
  return { ...m, checks: [...m.checks.filter((c) => !(c.name === 'qualite' && c.check_suite.id === 2)), ...checks] };
};

test('arrêt : code identique et contrôles verts, pour un squash, une fusion de develop dans main, une PR de documentation seule', async () => {
  const r = await arret(vert());
  assert.equal(r.attendu, 0);
  await arret(vertCircleci(), { ci: 'circleci' });
  // Une fusion de develop dans main ou staging : la tête de la PR porte aussi le run du push sur develop.
  for (const branche of ['main', 'staging']) {
    const pr = laPr({ base: { ref: branche } });
    const m = avec({ branche, prs: [pr], prsDeLaTete: [pr, laPr({ number: 11, head: { sha: 'd'.repeat(40) }, merge_commit_sha: TETE })] });
    await arret({ ...m, runs: [...m.runs, run(3, { event: 'push' })], checks: [...m.checks, check('qualite', 3), check('test-db', 3)] });
  }
  // Documentation seule : `test-db`, arrêté par le périmètre, est en succès, et compte.
  await arret(avec({ fichiers: DOC, parent: PARENTS.actions('success') }));
});

test('contrôle complet : code différent, ou empreinte illisible des deux côtés', async () => {
  await complet(avec({ codes: { [POUSSE]: CODE, [TETE]: 'd'.repeat(40) } }), /le code diffère de celui de la PR #12/);
  await complet(avec({ codes: {} }), /réponse illisible/);
});

test('contrôle complet : push direct, PR vers une autre base, fusionnée par un autre commit, associée mais non fusionnée', async () => {
  const direct = await complet(avec({ prs: [] }), /aucune PR associée à ce commit/);
  assert.equal(direct.attendu, ATTENTE_PR_MS);
  assert.equal(ATTENTE_PR_MS, 60_000);
  await complet(avec({ prs: [laPr({ base: { ref: 'sujet/a' } })] }), /la PR #12 a pour base sujet\/a, pas develop/);
  await complet(avec({ prs: [laPr({ merge_commit_sha: 'd'.repeat(40) })] }), /la PR #12 a été fusionnée par un autre commit/);
  await complet(avec({ prs: [laPr({ merged_at: null })] }), /la PR #12 n'est pas fusionnée/);
});

test('la PR associée avec retard : relue, puis arrêt', async () => {
  const r = await arret(avec({ prs: (attendu) => (attendu > 0 ? [laPr()] : []) }));
  assert.ok(r.attendu > 0 && r.attendu < ATTENTE_PR_MS);
});

test('seul le succès est vert : rouge, sauté, neutre, annulé, en cours, absent ; le contrôle est nommé', async () => {
  for (const [conclusion, dit] of [['failure', 'rouge'], ['skipped', 'sauté'], ['neutral', 'neutre'], ['cancelled', 'annulé'], ['timed_out', '« timed_out »'], [null, '« null »']])
    await complet(qualite(check('qualite', 2, { conclusion })), new RegExp(`le contrôle « qualite » est ${dit} sur la PR #12`));
  for (const status of ['in_progress', 'queued']) await complet(qualite(check('qualite', 2, { status, conclusion: null })), /« qualite » est en cours/);
  await complet(qualite(), /« qualite » est absent/);
  await complet(qualite(check('qualite', 2, { started_at: null })), /« qualite » est sans date de début/);
});

test('le passage le plus récent est jugé : rouge puis vert, arrêt ; vert puis rouge, contrôle complet', async () => {
  const [avant, apres] = [{ started_at: h('10:00:10') }, { started_at: h('10:30:00') }];
  await arret(qualite(check('qualite', 2, { ...avant, conclusion: 'failure' }), check('qualite', 2, apres)));
  // L'ordre de la liste ne compte pas : la date de début décide.
  await arret(qualite(check('qualite', 2, apres), check('qualite', 2, { ...avant, conclusion: 'failure' })));
  await complet(qualite(check('qualite', 2, avant), check('qualite', 2, { ...apres, conclusion: 'failure' })), /« qualite » est rouge/);
  await complet(qualite(check('qualite', 2, { ...apres, conclusion: 'failure' }), check('qualite', 2, avant)), /« qualite » est rouge/);
});

test('aucun contrôle exigé : contrôle complet ; un contrôle exigé par un ruleset seul, ou par l’ancienne protection seule, compte', async () => {
  await complet(avec({ regles: [{ type: 'deletion' }] }), /aucun contrôle n'est exigé sur develop/);
  const rouge = check('securite', 800, { app: { id: 7, slug: 'autre' }, conclusion: 'failure' });
  const m = vert();
  await complet({ ...m, regles: exige('securite'), checks: [...m.checks, rouge] }, /« securite » est rouge/);
  await complet({ ...m, regles: [], protection: ancienneProtection('securite'), checks: [...m.checks, rouge] }, /« securite » est rouge/);
  await arret({ ...m, regles: [], protection: ancienneProtection('qualite') });
  await arret({ ...m, regles: exige('securite'), checks: [...m.checks, { ...rouge, conclusion: 'success' }] });
  // L'application imposée par la règle : le même nom publié par une autre ne compte pas.
  const impose = exige({ context: 'securite', integration_id: 8 });
  await complet({ ...m, regles: impose, checks: [...m.checks, { ...rouge, conclusion: 'success' }] }, /« securite » est absent/);
  // Deux applications publient le même nom : les deux doivent être vertes.
  await complet({ ...m, regles: exige('securite'), checks: [...m.checks, rouge, check('securite', 801, { app: { id: 8, slug: 'encore' }, started_at: h('11:00:00') })] }, /« securite » est rouge/);
  // Un contrôle exigé publié par un statut.
  const statut = (state) => ({ id: 1, context: 'hebergeur', state, created_at: h('09:00:00'), target_url: null });
  await arret({ ...m, regles: exige('hebergeur'), statuts: [statut('success')] });
  await complet({ ...m, regles: exige('hebergeur'), statuts: [statut('failure')] }, /« hebergeur » est rouge/);
});

test('un job du projet rouge et non exigé : contrôle complet ; `pr-titre` rouge et non exigé : arrêt', async () => {
  const m = vert();
  const parcours = check('parcours', 2, { conclusion: 'failure' });
  await complet({ ...m, checks: [...m.checks, parcours] }, /« parcours » est rouge/);
  const titre = { runs: [...m.runs, run(4, { path: '.github/workflows/pr-titre.yml' })], checks: [...m.checks, check('pr-titre', 4, { conclusion: 'failure' })] };
  await arret({ ...m, ...titre });
  await complet({ ...m, ...titre, regles: exige('qualite', 'pr-titre') }, /« pr-titre » est rouge/);
});

test('un vert qui ne prouve rien, seul : brouillon, avant l’ouverture de la PR, run d’un push ; contrôle complet', async () => {
  const seul = (plusRun, plusCheck, plus = {}) => ({ ...vert(), regles: exige('qualite'), runs: [run(5, plusRun)], checks: [check('qualite', 5, plusCheck)], ...plus });
  await complet(seul({ created_at: h('09:00:00') }, { started_at: h('09:00:10') }), /« qualite » est absent/);
  // Un run de brouillon relancé après la sortie du brouillon garde son événement de brouillon.
  await complet(seul({ created_at: h('09:00:00') }, { started_at: h('10:30:00') }), /« qualite » est absent/);
  await complet(seul({ created_at: h('07:00:00') }, { started_at: h('07:00:10') }, { evenements: [] }), /« qualite » est absent/);
  await arret(seul({ created_at: h('08:00:03') }, { started_at: h('08:00:10') }, { evenements: [] }));
  await complet(seul({ event: 'push' }, {}), /« qualite » est absent/);
  // Le titre, lui aussi arrêté vert sur un brouillon, quand il est exigé.
  const m = vert();
  await complet({ ...m, regles: exige('pr-titre'), runs: [...m.runs, run(6, { path: '.github/workflows/pr-titre.yml', created_at: h('09:00:00') })], checks: [...m.checks, check('pr-titre', 6, { started_at: h('09:00:10') })] }, /« pr-titre » est absent/);
});

test('un vert d’avant un changement de base : jugé contre une autre base, contrôle complet', async () => {
  for (const event of ['base_ref_changed', 'automatic_base_change_succeeded'])
    await complet(avec({ evenements: [...vert().evenements, { event, created_at: h('11:00:00') }] }), /« qualite » est absent/);
});

// PR de develop vers main sous CircleCI, fermée puis rouverte : entre les deux, un push sur develop a été comparé, et ses
// verts portent sur le même sommet.
test('un vert d’avant la réouverture de la PR ne compte pas', async () => {
  const evenements = [...vert().evenements, { event: 'closed', created_at: h('09:50:00') }, { event: 'reopened', created_at: h('11:00:00') }];
  await complet(avecCircleci({ evenements }), /est absent sur la PR #12/, { ci: 'circleci' });
  await complet(avec({ evenements }), /est absent sur la PR #12/);
});

test('un vert de la PR suivi d’un passage de push, vert ou rouge : arrêt ; un rouge de la PR suivi d’un vert de push : contrôle complet', async () => {
  const suivi = (conclusionPr, conclusionPush) => {
    const m = qualite(check('qualite', 2, { conclusion: conclusionPr }), check('qualite', 3, { started_at: h('11:00:00'), conclusion: conclusionPush }));
    return { ...m, runs: [...m.runs, run(3, { event: 'push', created_at: h('10:59:00') })] };
  };
  await arret(suivi('success', 'success'));
  await arret(suivi('success', 'failure'));
  await complet(suivi('failure', 'success'), /« qualite » est rouge/);
});

test('CodeQL exigé, passé pendant le brouillon seulement : vert, arrêt ; rouge, contrôle complet', async () => {
  const m = vert();
  const lu = (conclusion) => ({ ...m, regles: exige('qualite', { context: 'CodeQL', integration_id: APP_CODEQL }), checks: [...m.checks, codeql({ started_at: h('08:30:00'), conclusion })] });
  await arret(lu('success'));
  await complet(lu('failure'), /« CodeQL » est rouge/);
});

test('le run de ci.yml : en cours, tous ses jobs ne sont pas encore connus ; sans run, ou un check d’un run introuvable, contrôle complet', async () => {
  const m = vert();
  await complet({ ...m, runs: [m.runs[0], { ...m.runs[1], status: 'in_progress', conclusion: null }] }, /un run de \.github\/workflows\/ci\.yml est en cours/);
  await complet({ ...m, regles: exige('CodeQL'), runs: [], checks: [codeql()] }, /aucun run de \.github\/workflows\/ci\.yml n'a vérifié la PR #12/);
  await complet({ ...m, runs: [m.runs[0]] }, /« qualite » est d'un run introuvable/);
});

test('une autre PR a le même commit de tête, vers une branche de travail : contrôle complet ; vers une branche de promotion : arrêt', async () => {
  await complet(avec({ prsDeLaTete: [laPr(), laPr({ number: 13, base: { ref: 'sujet/a' } })] }), /la PR #13, vers sujet\/a, a le même commit de tête/);
  const versMain = laPr({ base: { ref: 'main' } });
  await complet(avec({ branche: 'main', prs: [versMain], prsDeLaTete: [versMain, laPr({ number: 13 })] }), /la PR #13, vers develop/);
  const autre = (plus) => laPr({ number: 13, base: { ref: 'main' }, ...plus });
  await arret(avec({ prsDeLaTete: [laPr(), autre()] }));
  // Lue par la branche : une PR fermée sans fusion, que `commits/<sha>/pulls` ne rend pas.
  await complet(avec({ prsDeLaBranche: [laPr(), autre({ merged_at: null, base: { ref: 'sujet/a' } })] }), /la PR #13, vers sujet\/a/);
  await arret(avec({ prsDeLaBranche: [laPr(), laPr({ number: 11, base: { ref: 'sujet/a' }, head: { sha: 'd'.repeat(40) } })] }));
  // En brouillon, ses verts vides se mêlent à ceux de la PR fusionnée ; sortie du brouillon après elle, de même.
  await complet(avec({ prsDeLaTete: [laPr(), autre({ draft: true })] }), /la PR #13, en brouillon, a le même commit de tête/);
  await complet(avec({ prsDeLaTete: [laPr(), autre()], evenementsAutres: [{ event: 'ready_for_review', created_at: h('11:00:00') }] }), /« qualite » est absent/);
  await complet(avec({ prs: [laPr({ head: { sha: TETE } })] }), /réponse illisible/);
});

test('un run de brouillon créé après celui de la sortie du brouillon, qu’il annule : contrôle complet', async () => {
  const m = vert();
  const tard = [run(7, { created_at: h('10:00:05') })];
  await complet({ ...m, runs: [m.runs[0], { ...m.runs[1], conclusion: 'cancelled' }, ...tard], checks: [...m.checks, check('qualite', 7, { started_at: h('10:01:00') }), check('test-db', 7, { started_at: h('10:01:00') })] }, /un run de \.github\/workflows\/ci\.yml est annulé/);
});

test('CircleCI : les jobs du workflow `push`, lus dans config.yml ; rouge et non exigé, contrôle complet ; `perimetre` rouge et non exigé, arrêt', async () => {
  const jouerJobs = (etats, regles = exige('ci/circleci: qualite')) => avecCircleci({ regles, statuts: Object.entries({ perimetre: 'success', qualite: 'success', 'test-db': 'success', ...etats }).flatMap(([j, e]) => (e ? jobCircleci(j, e) : [])) });
  const ci = { ci: 'circleci' };
  await complet(jouerJobs({ 'test-db': 'failure' }), /« ci\/circleci: test-db » est rouge/, ci);
  await complet(jouerJobs({ 'test-db': 'pending' }), /« ci\/circleci: test-db » est en cours/, ci);
  await complet(jouerJobs({ 'test-db': null }), /« ci\/circleci: test-db » est absent/, ci);
  await arret(jouerJobs({ perimetre: 'failure', 'pr-titre': 'failure' }), ci);
  await complet(jouerJobs({ perimetre: 'failure' }, exige('ci/circleci: perimetre')), /« ci\/circleci: perimetre » est rouge/, ci);
  // Aucun contrôle d'une application n'est exigé : les check-runs, que le jeton peut ne pas lire, ne sont pas lus.
  const r = await arret(vertCircleci(), ci);
  assert.ok(!r.appels.some((a) => a.includes('check-runs')), r.appels.join(' ; '));
  const avecCodeql = avecCircleci({ regles: exige('ci/circleci: qualite', 'CodeQL'), checks: [codeql({ started_at: h('08:30:00') })] });
  await arret(avecCodeql, ci);
  await complet({ ...avecCodeql, checks: [codeql({ conclusion: 'failure' })] }, /« CodeQL » est rouge/, ci);
  // Une config dont les jobs ne se lisent pas.
  for (const [config, motif] of [[CONFIG.replace('  push:', '  autre:'), /workflow push absent/], [CONFIG.replace('      - test-db:\n', '      - test-db:\n          matrix:\n            parameters:\n              part: [1, 2]\n'), /le job test-db du workflow push a une matrice/], [undefined, /./]])
    await complet(avecCircleci({ config }), motif, ci);
});

test('CircleCI : un passage commencé pendant le brouillon ne compte pas, même fini après ; un succès sans départ connu non plus', async () => {
  const ci = { ci: 'circleci' };
  const statuts = (...qualites) => avecCircleci({ statuts: [...jobCircleci('perimetre'), ...jobCircleci('test-db'), ...qualites.flat()] });
  const deux = { workflow: 2 };
  const brouillon = (etat = 'success', plus = {}) => [...jobCircleci('perimetre', 'success', { debut: h('09:59:40'), ...deux }), ...jobCircleci('qualite', etat, { debut: h('09:59:50'), fin: h('10:00:05'), ...deux, ...plus })];
  // Le périmètre a lu le brouillon ; le job, lui, a démarré après la sortie du brouillon.
  await complet(statuts(brouillon('success', { debut: h('10:00:20') })), /« ci\/circleci: qualite » est absent/, ci);
  await complet(statuts(brouillon()), /« ci\/circleci: qualite » est absent/, ci);
  await arret(statuts(brouillon('failure'), jobCircleci('qualite')), ci);
  await complet(statuts(jobCircleci('qualite', 'success', { workflow: 3 })), /« ci\/circleci: qualite » est sans départ connu/, ci);
  // Deux passages : le plus récent, d'après son départ.
  const tard = { debut: h('10:30:00'), fin: h('10:40:00'), ...deux };
  const relance = jobCircleci('perimetre', 'success', tard);
  await arret(statuts(jobCircleci('qualite', 'failure'), jobCircleci('qualite', 'success', tard), relance), ci);
  await complet(statuts(jobCircleci('qualite', 'failure', tard), jobCircleci('qualite'), relance), /« ci\/circleci: qualite » est rouge/, ci);
});

test('CircleCI : une PR ouverte et hors brouillon de la branche poussée fait tout jouer ; un brouillon non ; Actions ne la cherche pas', async () => {
  const ci = { ci: 'circleci' };
  for (const base of ['main', 'staging']) {
    const r = await complet(avecCircleci({ ouvertes: [laPr({ number: 20, base: { ref: base } })] }), new RegExp(`la PR #20, de develop vers ${base}, attend les contrôles`), ci);
    assert.match(r.appels[0], /^pulls\?state=open&head=o%3Adevelop&/);
    await arret(avecCircleci({ ouvertes: [laPr({ number: 20, base: { ref: base }, draft: true })] }), ci);
  }
  const r = await arret(avec({ ouvertes: [laPr({ number: 20, base: { ref: 'main' } })] }));
  assert.ok(!r.appels.some((a) => a.includes('state=open')));
});

for (const [nom, monde, ci] of [['GitHub Actions', vert, 'actions'], ['CircleCI', () => avecCircleci({ regles: exige('ci/circleci: qualite', 'CodeQL'), checks: [codeql()] }), 'circleci']])
  test(`${nom} : une erreur, une réponse mal formée ou une liste incomplète, à chacun des appels : contrôle complet, jamais une exception`, async () => {
    const { appels } = await arret(monde(), { ci });
    assert.ok(appels.length >= 9, appels.join(' ; '));
    for (const cible of appels) {
      const impose = (reponse) => ({ ci, panne: (chemin) => (chemin === cible ? reponse() : undefined) });
      const erreur = () => {
        throw new Error('API GitHub : 500');
      };
      await complet(monde(), /API GitHub : 500/, impose(erreur));
      for (const corps of [null, 'texte', {}, [null], [{}], { check_runs: [], workflow_runs: [] }, { total_count: 5, check_runs: [], workflow_runs: [] }]) {
        const r = await jouer(monde(), impose(() => ({ corps, suite: false })));
        assert.equal(r.verifie, false, `${cible} : ${JSON.stringify(corps)}`);
      }
    }
  });

// Condition 5 (A-29) : un push direct casse l'API (le parent) ; la PR suivante, à jour, arrête `test-db`, vert.
const WEB = ['apps/web/p.tsx'];
const DOC = ['docs/adr/x.md'];
/** La CI du push du parent, sous chaque CI ; `etat` : celui de `test-db`. */
const PARENTS = {
  actions: (etat, branche = 'develop') => {
    const [status, conclusion] = etat === 'pending' ? ['in_progress', null] : ['completed', etat];
    return { runs: [run(50, { event: 'push', head_branch: branche, status, conclusion })], checks: [check('qualite', 50), check('test-db', 50, { status, conclusion })] };
  },
  circleci: (etat) => ({ statuts: [...jobCircleci('perimetre'), ...jobCircleci('qualite'), ...jobCircleci('test-db', etat === 'cancelled' ? 'error' : etat)] }),
};
for (const [ci, monde] of [['actions', vert], ['circleci', vertCircleci]]) {
  const vers = (branche, plus) => {
    const pr = laPr({ base: { ref: branche } });
    return { ...monde(), branche, prs: [pr], prsDeLaTete: [pr], ...plus };
  };
  const parent = PARENTS[ci];

  test(`${ci}, la PR a pu arrêter un job : le parent rouge, annulé, en cours ou sans contrôle, contrôle complet ; vert, arrêt`, async () => {
    for (const [etat, dit] of [['failure', 'rouge'], ['cancelled', ci === 'actions' ? 'annulé' : 'rouge'], ['pending', 'en cours']])
      await complet(vers('develop', { fichiers: WEB, parent: parent(etat) }), new RegExp(`test-db » est ${dit} sur le commit précédent de develop \\(eeeeeee\\)`), { ci });
    await complet(vers('develop', { fichiers: WEB }), /(aucun run|absent).*le commit précédent de develop/, { ci });
    // Vert par une CI complète, ou par une comparaison : les mêmes contrôles, publiés en succès par le run du push.
    await arret(vers('develop', { fichiers: WEB, parent: parent('success') }), { ci });
    await arret(vers('develop', { fichiers: DOC, parent: parent('success') }), { ci });
    await complet(vers('develop', { fichiers: DOC, parent: parent('failure') }), /le commit précédent/, { ci });
    // Un diff vide ne dit rien de celui de la PR.
    await complet(vers('develop', { fichiers: [], parent: parent('success') }), /ne change rien au code de son premier parent/, { ci });
  });

  test(`${ci}, la PR a tout joué : l'état du parent ne compte pas, il n'est pas lu ; vers main, une PR de documentation seule en dépend`, async () => {
    for (const etat of ['failure', 'pending']) {
      const r = await arret(vers('develop', { fichiers: ['apps/api/a.ts', ...WEB], parent: parent(etat) }), { ci });
      assert.ok(!r.appels.some((a) => a.includes(PARENT)), r.appels.join(' ; '));
      await arret(vers('main', { fichiers: WEB, parent: parent(etat, 'main') }), { ci });
      await complet(vers('main', { fichiers: DOC, parent: parent(etat, 'main') }), /le commit précédent de main/, { ci });
    }
    await arret(vers('main', { fichiers: DOC, parent: parent('success', 'main') }), { ci });
  });

  test(`${ci}, une erreur ou une réponse mal formée à chacun des appels sur le parent : contrôle complet`, async () => {
    const m = () => vers('develop', { fichiers: WEB, parent: parent('success') });
    const { appels } = await arret(m(), { ci });
    const duParent = appels.filter((a) => a.includes(PARENT));
    assert.ok(duParent.length >= 1);
    for (const cible of duParent)
      for (const corps of [undefined, null, {}, [{}], { total_count: 0, check_runs: [], workflow_runs: [] }]) {
        const panne = (chemin) => {
          if (chemin !== cible) return undefined;
          if (corps === undefined) throw new Error('API GitHub : 500');
          return { corps, suite: false };
        };
        assert.equal((await jouer(m(), { ci, panne })).verifie, false, `${cible} : ${JSON.stringify(corps)}`);
      }
  });
}

test('le parent, GitHub Actions : le dernier run de push de cette branche seul ; un run de PR ou d’une autre branche ne compte pas', async () => {
  const m = (runs, checks) => avec({ fichiers: WEB, parent: { runs, checks } });
  const [rouge, bon] = [PARENTS.actions('failure'), run(51, { event: 'push', head_branch: 'develop', created_at: h('11:00:00') })];
  const verts = [check('qualite', 51), check('test-db', 51)];
  await arret(m([...rouge.runs, bon], [...rouge.checks, ...verts]));
  await complet(m([{ ...bon, event: 'pull_request' }], verts), /aucun run de .* n'a vérifié le commit précédent/);
  await complet(m([{ ...bon, head_branch: 'main' }], verts), /aucun run de .* n'a vérifié le commit précédent/);
  await complet(m([{ ...bon, status: 'in_progress', conclusion: null }], verts), /le dernier run de .* est en cours sur le commit précédent/);
  await complet(m([bon], []), /aucun contrôle sur le commit précédent/);
});

test('le parent, CircleCI : le dernier passage ; le workflow `pr` d’une PR qui part de la branche ne compte pas', async () => {
  const tard = { debut: h('11:00:00'), fin: h('11:20:00'), workflow: 2 };
  const m = (...statuts) => avecCircleci({ fichiers: WEB, parent: { statuts: [...PARENTS.circleci('failure').statuts, ...statuts.flat()] } });
  const relance = ['perimetre', 'qualite', 'test-db'].flatMap((j) => jobCircleci(j, 'success', tard));
  await arret(m(relance), { ci: 'circleci' });
  await complet(m(relance, jobCircleci('pr-titre', 'success', tard)), /test-db » est rouge sur le commit précédent/, { ci: 'circleci' });
});

test('le premier parent illisible : contrôle complet quand la PR a pu arrêter un job', async () => {
  await complet(avec({ fichiers: WEB, premierParent: '' }), /premier parent du commit illisible/);
});

test('jeton absent, commit illisible : contrôle complet', async () => {
  await complet(vert(), /GITHUB_TOKEN_LECTURE absent/, {
    panne: () => {
      throw new Error('GITHUB_TOKEN_LECTURE absent');
    },
  });
  const r = await comparerFusion({ sha: 'HEAD', branche: 'develop', ci: 'actions' });
  assert.deepEqual([r.verifie, r.note], [false, 'Contrôle complet : commit poussé illisible.']);
});

test('toutes les pages sont lues : un contrôle rouge sur la seconde ; une liste plus courte que son total', async () => {
  const m = vert();
  const rouge = { ...m, checks: [...m.checks, check('qualite', 2, { started_at: h('11:00:00'), conclusion: 'failure' })] };
  await complet(rouge, /« qualite » est rouge/, { parPage: 4 });
  await arret(m, { parPage: 1 });
  const suite = { panne: (chemin) => (chemin.includes('check-runs') ? { corps: { total_count: 5, check_runs: m.checks }, suite: false } : undefined) };
  await complet(rouge, /liste incomplète/, suite);
});
