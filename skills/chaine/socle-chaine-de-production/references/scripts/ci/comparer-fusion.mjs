// =============================================================================
// Après une fusion dans develop, main ou staging : le commit poussé est-il déjà vérifié ? Appelé par
// scripts/ci/perimetre.mjs à un push (skill socle-chaine-de-production, ADR « CI sur CircleCI ou GitHub Actions »,
// point 11). Déjà vérifié : la CI s'arrête verte. Sinon, ou dans le doute, elle joue tout.
//
// Cinq conditions, toutes exigées :
//   1. une PR fusionnée, que GitHub associe au commit, a pour base la branche poussée et pour `merge_commit_sha` ce
//      commit. GitHub peut l'associer avec retard : elle est relue pendant une minute au plus ;
//   2. le commit de tête de la PR et le commit poussé ont la même empreinte de code (`tree.sha`) ;
//   3. la branche exige au moins un contrôle (rulesets et ancienne protection réunis) ;
//   4. sur le commit de tête, chaque contrôle exigé et chaque job que ce push jouerait est en succès : sous GitHub
//      Actions, les jobs des runs de ci.yml sur la PR, et ces runs ; sous CircleCI, les jobs du workflow `push`, sans
//      `perimetre` ;
//   5. si le périmètre a pu arrêter un job sur la PR (documentation seule, job lourd que le diff ne concerne pas), ou si
//      les tests des scripts installés (`check:bancs`) ont pu y être sautés, le premier parent du commit porte en succès
//      les jobs de la CI de son propre push. Sinon, un code que rien n'a vérifié dans la branche passerait sous la PR
//      suivante. Une PR qui a tout joué n'en dépend pas.
//
// Quel passage compte. Seul `success` est vert. Le passage le plus récent de chaque contrôle est jugé. Pour les jobs de
// la CI du projet, et eux seuls, un passage est d'abord écarté, quel que soit son résultat, s'il a commencé avant
// l'ouverture ou la réouverture de la PR, avant sa dernière sortie du brouillon ou avant son dernier changement de base
// (il a alors été jugé contre une autre base), ou, sous Actions, s'il vient d'un push (une comparaison, pas une vérification). Sous
// CircleCI, un statut ne dit pas son événement : tant qu'une PR prête (ouverte, pas en brouillon) part de la branche poussée,
// ce push joue tout. Un job y date de son workflow : c'est `perimetre`, en tête, qui a lu si la PR était en brouillon.
//
// Une autre PR au même commit de tête mêle ses contrôles à ceux de la PR fusionnée. En brouillon, ou vers une branche de
// travail, elle fait tout jouer ; prête, vers main ou staging, sa sortie du brouillon compte comme celle de la PR.
//
// Dans le doute, tout joue : aucune erreur ne sort d'ici, elle devient la raison d'un contrôle complet.
// =============================================================================

/** GitHub associe la PR au commit avec retard : relue toutes les 10 s, pendant une minute au plus. */
export const ATTENTE_PR_MS = 60_000;
export const PAS_PR_MS = 10_000;
const PAR_PAGE = 100;
const PAGES_MAX = 100;
const WORKFLOW_CI = '.github/workflows/ci.yml';
/** Les workflows de la CI du projet : leurs passages sur un brouillon s'arrêtent verts sans rien vérifier. */
const WORKFLOWS_DU_PROJET = [WORKFLOW_CI, '.github/workflows/pr-titre.yml'];
const PREFIXE_CIRCLECI = 'ci/circleci: ';
const WORKFLOW_CIRCLECI = /\/workflow\/([0-9a-f-]{36})\/job\//;
const PROMOTION = ['main', 'staging'];
const SHA = /^[0-9a-f]{40}$/;
/** Après l'un de ces événements, les passages antérieurs des jobs du projet ne prouvent plus rien. */
const NOUVEAU_DEPART = ['ready_for_review', 'reopened', 'base_ref_changed', 'automatic_base_change_succeeded'];
const ETATS = { skipped: 'sauté', neutral: 'neutre', cancelled: 'annulé', failure: 'rouge', error: 'rouge', pending: 'en cours' };

/** Une condition qui manque, ou un doute : la raison du contrôle complet. */
class Raison extends Error {}
const exiger = (vrai, raison) => {
  if (!vrai) throw new Raison(raison);
};
const illisible = (quoi) => `réponse illisible de l'API GitHub (${quoi})`;
const estObjet = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

function instant(texte, quoi) {
  const ms = typeof texte === 'string' ? Date.parse(texte) : NaN;
  exiger(Number.isFinite(ms), illisible(`date de ${quoi}`));
  return ms;
}

/** Toutes les pages d'une liste ; `champ` : la liste est sous cette clé, à côté de `total_count`. */
async function toutLire(lire, chemin, champ) {
  const out = [];
  for (let page = 1; page <= PAGES_MAX; page++) {
    const { corps, suite } = await lire(`${chemin}${chemin.includes('?') ? '&' : '?'}per_page=${PAR_PAGE}&page=${page}`);
    const lus = champ ? corps?.[champ] : corps;
    exiger(Array.isArray(lus) && lus.every(estObjet), illisible(chemin));
    out.push(...lus);
    if (suite || lus.length >= PAR_PAGE) continue;
    exiger(!champ || (Number.isInteger(corps.total_count) && out.length >= corps.total_count), `liste incomplète rendue par l'API GitHub (${chemin})`);
    return out;
  }
  throw new Raison(`liste trop longue rendue par l'API GitHub (${chemin})`);
}

/** Une liste de PR, chacune avec le numéro, la base et la tête que la comparaison lit. */
async function lesPr(lire, chemin) {
  const prs = await toutLire(lire, chemin);
  exiger(prs.every((p) => Number.isInteger(p.number) && typeof p.base?.ref === 'string' && SHA.test(p.head?.sha ?? '')), illisible(chemin));
  return prs;
}

/** Condition 1 : la PR fusionnée de ce commit, relue tant que GitHub ne l'associe pas. */
async function prDuCommit({ lire, attendre, sha, branche, delai, pas }) {
  for (let ecoule = 0; ; ecoule += pas) {
    const prs = await lesPr(lire, `commits/${sha}/pulls`);
    const raison = (p) => {
      if (typeof p.merged_at !== 'string') return `la PR #${p.number} n'est pas fusionnée`;
      if (p.base.ref !== branche) return `la PR #${p.number} a pour base ${p.base.ref}, pas ${branche}`;
      if (p.merge_commit_sha !== sha) return `la PR #${p.number} a été fusionnée par un autre commit`;
      return null;
    };
    const pr = prs.find((p) => raison(p) === null);
    if (pr) return pr;
    exiger(ecoule < delai, prs.length ? raison(prs[0]) : 'aucune PR associée à ce commit');
    await attendre(Math.min(pas, delai - ecoule));
  }
}

/** Condition 2 : l'empreinte du code d'un commit. */
async function empreinte(lire, sha) {
  const { corps } = await lire(`git/commits/${sha}`);
  exiger(SHA.test(corps?.tree?.sha ?? ''), illisible(`git/commits/${sha}`));
  return corps.tree.sha;
}

/** Condition 3 : les contrôles exigés, `[{ nom, app }]` ; `app`, l'application imposée, ou null. */
async function controlesExiges(lire, branche) {
  const exiges = new Map();
  const ajouter = (nom, app) => {
    exiger(typeof nom === 'string' && nom, illisible('contrôles exigés'));
    const imposee = Number.isInteger(app) && app > 0 ? app : null;
    exiges.set(`${nom}\n${imposee}`, { nom, app: imposee });
  };
  const liste = (v) => {
    exiger(Array.isArray(v), illisible('contrôles exigés'));
    return v;
  };
  for (const regle of await toutLire(lire, `rules/branches/${encodeURIComponent(branche)}`))
    if (regle.type === 'required_status_checks') for (const c of liste(regle.parameters?.required_status_checks)) ajouter(c?.context, c?.integration_id);
  const { corps } = await lire(`branches/${encodeURIComponent(branche)}`);
  exiger(estObjet(corps?.protection), illisible(`protection de ${branche}`));
  const ancienne = corps.protection.required_status_checks;
  if (ancienne !== undefined && ancienne !== null) {
    for (const nom of liste(ancienne.contexts)) ajouter(nom);
    for (const c of liste(ancienne.checks ?? [])) ajouter(c?.context, c?.app_id);
  }
  exiger(exiges.size > 0, `aucun contrôle n'est exigé sur ${branche}`);
  return [...exiges.values()];
}

/**
 * Les autres PR au même commit de tête. `commits/<sha>/pulls` ne rend pas une PR fermée sans fusion : celles de la même
 * branche se lisent aussi par leur branche.
 */
async function autresPr(lire, pr, branche) {
  const tete = pr.head.sha;
  exiger(typeof pr.head.label === 'string' && pr.head.label, illisible(`branche de la PR #${pr.number}`));
  const lues = [...(await lesPr(lire, `commits/${tete}/pulls`)), ...(await lesPr(lire, `pulls?state=all&head=${encodeURIComponent(pr.head.label)}`))];
  const autres = lues.filter((p) => p.number !== pr.number && p.head.sha === tete);
  for (const p of autres)
    exiger(p.draft === false && (p.base.ref === branche || PROMOTION.includes(p.base.ref)), `la PR #${p.number}, ${p.draft === false ? `vers ${p.base.ref}` : 'en brouillon'}, a le même commit de tête que la PR #${pr.number}`);
  return [...new Map(autres.map((p) => [p.number, p])).values()];
}

/** L'instant à partir duquel un passage d'un job du projet a vérifié la PR telle qu'elle a été fusionnée. */
async function departDesPassages(lire, pr) {
  const evenements = await toutLire(lire, `issues/${pr.number}/events`);
  exiger(evenements.every((e) => typeof e.event === 'string'), illisible(`issues/${pr.number}/events`));
  return Math.max(instant(pr.created_at, `la PR #${pr.number}`), ...evenements.filter((e) => NOUVEAU_DEPART.includes(e.event)).map((e) => instant(e.created_at, e.event)));
}

// Un passage : { nom, source, app, debut, ordre, etat, ecarte } ; `etat` null quand il est en succès.
const parDebut = (a, b) => (a.debut === b.debut ? a.ordre - b.ordre : a.debut < b.debut ? -1 : 1);
const etatDuCheck = ({ status, conclusion }) => {
  if (status !== 'completed') return 'en cours';
  return conclusion === 'success' ? null : (ETATS[conclusion] ?? `« ${conclusion} »`);
};

/** Les passages des check-runs du commit ; `runs` : les runs Actions par suite, null sous CircleCI (aucun n'est du projet). */
async function passagesDesChecks(lire, tete, runs, depart) {
  const checks = await toutLire(lire, `commits/${tete}/check-runs?filter=all`, 'check_runs');
  return checks.map((c) => {
    exiger(typeof c.name === 'string' && Number.isInteger(c.id) && typeof c.app?.slug === 'string', illisible('check-runs'));
    const run = runs && c.app.slug === 'github-actions' ? runs.get(c.check_suite?.id) : null;
    // Un passage sans date de début n'a pas commencé : le plus récent, et jamais en succès.
    const debut = typeof c.started_at === 'string' ? instant(c.started_at, c.name) : Infinity;
    const duProjet = run ? WORKFLOWS_DU_PROJET.includes(run.fichier) : false;
    let etat = etatDuCheck(c);
    if (run === undefined) etat ??= "d'un run introuvable";
    if (debut === Infinity) etat ??= 'sans date de début';
    return { nom: c.name, source: `${c.app.slug}/${run?.fichier ?? ''}`, app: c.app.id, run, debut, ordre: c.id, etat, ecarte: duProjet && (run.ecarte || debut <= depart) };
  });
}

/** Les runs Actions du commit, par suite de contrôles. `created_at` ne bouge pas quand un ancien run est relancé. */
async function runsActions(lire, tete, depart) {
  const runs = await toutLire(lire, `actions/runs?head_sha=${tete}`, 'workflow_runs');
  return new Map(
    runs.map((r) => {
      exiger(Number.isInteger(r.check_suite_id) && Number.isInteger(r.id) && typeof r.event === 'string' && typeof r.path === 'string', illisible('actions/runs'));
      const debut = instant(r.created_at, `run ${r.id}`);
      return [r.check_suite_id, { fichier: r.path.split('@')[0], evenement: r.event, branche: r.head_branch, debut, ordre: r.id, etat: etatDuCheck(r), ecarte: r.event === 'push' || debut < depart }];
    }),
  );
}

/**
 * Les passages des statuts du commit. Un job de CircleCI publie `pending` à son départ, puis son résultat, à la même
 * adresse, qui porte l'identifiant de son workflow. Le passage date du départ de `perimetre` dans ce workflow : un job
 * arrêté parce que la PR était en brouillon peut démarrer après la sortie du brouillon. Un succès sans ce départ (un
 * workflow relancé depuis ses échecs, par exemple) n'est pas une preuve.
 */
async function passagesDesStatuts(lire, tete, depart) {
  const groupes = new Map();
  for (const s of await toutLire(lire, `commits/${tete}/statuses`)) {
    exiger(typeof s.context === 'string' && typeof s.state === 'string' && Number.isInteger(s.id), illisible('statuts'));
    const duProjet = depart !== null && s.context.startsWith(PREFIXE_CIRCLECI);
    const cle = duProjet ? `${s.context}\n${s.target_url || s.id}` : s.id;
    if (!groupes.has(cle)) groupes.set(cle, { nom: s.context, duProjet, workflow: WORKFLOW_CIRCLECI.exec(s.target_url ?? '')?.[1], statuts: [] });
    groupes.get(cle).statuts.push({ debut: instant(s.created_at, s.context), ordre: s.id, etat: s.state });
  }
  const departs = new Map();
  for (const g of groupes.values()) {
    g.statuts.sort(parDebut);
    if (g.nom === `${PREFIXE_CIRCLECI}perimetre` && g.workflow && g.statuts[0].etat === 'pending') departs.set(g.workflow, g.statuts[0]);
  }
  return [...groupes.values()].map(({ nom, duProjet, workflow, statuts }) => {
    const dernier = statuts.at(-1);
    const premier = (duProjet && departs.get(workflow)) || statuts[0];
    let etat = dernier.etat === 'success' ? null : (ETATS[dernier.etat] ?? `« ${dernier.etat} »`);
    if (duProjet && !departs.has(workflow)) etat ??= 'sans départ connu';
    return { nom, source: 'statut', app: null, workflow, debut: premier.debut, ordre: premier.ordre, etat, ecarte: duProjet && premier.debut <= depart };
  });
}

/** Le contrôle `nom` est en succès sur `ou` : le dernier passage de chacune de ses sources ; lève la raison sinon. */
function juger(passages, { nom, app = null }, ou) {
  const gardes = passages.filter((p) => p.nom === nom && !p.ecarte);
  const autreApplication = app !== null && gardes.length > 0 && !gardes.some((p) => p.app === app || p.app === null);
  exiger(gardes.length > 0 && !autreApplication, `le contrôle « ${nom} » est absent sur ${ou}`);
  for (const source of new Set(gardes.map((p) => p.source))) {
    const dernier = gardes.filter((p) => p.source === source).sort(parDebut).at(-1);
    exiger(dernier.etat === null, `le contrôle « ${nom} » est ${dernier.etat} sur ${ou}`);
  }
}

/** Les jobs du workflow `push` de CircleCI, sous le nom de leur contrôle, sans `perimetre`. */
async function jobsDuPush(config) {
  const { jobsDuWorkflow } = await import('../verify/ci.mjs');
  const jobs = jobsDuWorkflow(config(), 'push').filter((j) => j !== 'perimetre');
  exiger(jobs.length > 0, 'aucun job lu dans le workflow `push`');
  return jobs.map((j) => ({ nom: `${PREFIXE_CIRCLECI}${j}` }));
}

/** Condition 5 : la CI du push du premier parent, comparaison ou CI complète, est en succès. */
async function parentVerifie({ lire, parent, branche, ci, config }) {
  exiger(SHA.test(parent ?? ''), 'premier parent du commit illisible');
  const ou = `le commit précédent de ${branche} (${parent.slice(0, 7)})`;
  if (ci === 'circleci') {
    const statuts = (await passagesDesStatuts(lire, parent, 0)).map((p) => ({ ...p, etat: p.etat === 'sans départ connu' ? null : p.etat }));
    // Le workflow `pr` d'une PR qui part de cette branche publie les mêmes noms : `pr-titre` n'est que chez lui.
    const autres = new Set(statuts.filter((p) => p.nom === `${PREFIXE_CIRCLECI}pr-titre`).map((p) => p.workflow));
    const duPush = statuts.filter((p) => !autres.has(p.workflow));
    for (const c of await jobsDuPush(config)) juger(duPush, c, ou);
    return;
  }
  const runs = await runsActions(lire, parent, 0);
  const run = [...runs.values()].filter((r) => r.fichier === WORKFLOW_CI && r.evenement === 'push' && r.branche === branche).sort(parDebut).at(-1);
  exiger(run, `aucun run de ${WORKFLOW_CI} n'a vérifié ${ou}`);
  const passages = (await passagesDesChecks(lire, parent, runs, 0)).filter((p) => p.run === run).map((p) => ({ ...p, ecarte: false }));
  exiger(passages.length > 0, `aucun contrôle sur ${ou}`);
  for (const nom of new Set(passages.map((p) => p.nom))) juger(passages, { nom }, ou);
  exiger(run.etat === null, `le dernier run de ${WORKFLOW_CI} est ${run.etat} sur ${ou}`);
}

/** Sous CircleCI, une PR prête part de la branche poussée : ses contrôles seront ceux de ce push. */
async function aucunePrDeLaBranche(lire, branche, proprietaire) {
  const ouvertes = await lesPr(lire, `pulls?state=open&head=${encodeURIComponent(`${proprietaire}:${branche}`)}`);
  const pr = ouvertes.find((p) => p.draft !== true && ['develop', ...PROMOTION].includes(p.base.ref));
  exiger(!pr, `la PR #${pr?.number}, de ${branche} vers ${pr?.base?.ref}, attend les contrôles de ce commit`);
}

/** Conditions 1 à 4 ; rend la PR. */
async function prVerifiee({ sha, branche, ci, lire, attendre, proprietaire, config, delai, pas }) {
  exiger(SHA.test(sha ?? ''), 'commit poussé illisible');
  if (ci === 'circleci') await aucunePrDeLaBranche(lire, branche, proprietaire);
  const pr = await prDuCommit({ lire, attendre, sha, branche, delai, pas });
  const tete = pr.head.sha;
  const laPr = `la PR #${pr.number}`;
  exiger((await empreinte(lire, tete)) === (await empreinte(lire, sha)), `le code diffère de celui de la PR #${pr.number}`);
  const exiges = await controlesExiges(lire, branche);
  let depart = 0;
  for (const p of [pr, ...(await autresPr(lire, pr, branche))]) depart = Math.max(depart, await departDesPassages(lire, p));

  if (ci === 'circleci') {
    const jobs = await jobsDuPush(config);
    const passages = await passagesDesStatuts(lire, tete, depart);
    // Le jeton de lecture de CircleCI ne lit pas toujours les check-runs : ils ne se lisent que si l'un d'eux est exigé.
    if (exiges.some(({ nom }) => !nom.startsWith(PREFIXE_CIRCLECI))) passages.push(...(await passagesDesChecks(lire, tete, null, depart)));
    for (const c of [...exiges, ...jobs]) juger(passages, c, laPr);
    return pr;
  }

  const runs = await runsActions(lire, tete, depart);
  const passages = [...(await passagesDesChecks(lire, tete, runs, depart)), ...(await passagesDesStatuts(lire, tete, null))];
  for (const c of exiges) juger(passages, c, laPr);
  const runsDeLaCi = [...runs.values()].filter((r) => r.fichier === WORKFLOW_CI && !r.ecarte);
  const jobs = new Set(passages.filter((p) => runsDeLaCi.includes(p.run)).map((p) => p.nom));
  exiger(jobs.size > 0, `aucun run de ${WORKFLOW_CI} n'a vérifié la PR #${pr.number}`);
  for (const nom of jobs) juger(passages, { nom }, laPr);
  // Un job qui attend un autre job n'a pas encore de contrôle : seul le run terminé les a tous. Tous les runs gardés sont
  // jugés : GitHub peut créer celui d'un brouillon après celui de la sortie du brouillon, qu'il annule alors.
  for (const run of runsDeLaCi) exiger(run.etat === null, `un run de ${WORKFLOW_CI} est ${run.etat} sur la PR #${pr.number}`);
  return pr;
}

/**
 * Le commit `sha`, poussé sur `branche`, est-il déjà vérifié ? Rend `{ verifie, note }`, sans jamais lever.
 * `parent` : son premier parent ; `arrete()` : le périmètre a-t-il pu arrêter un job sur la PR ? Lève si le diff ne se lit pas.
 * `ci` : `actions` ou `circleci`. `lire(chemin)` rend `{ corps, suite }`, une page de l'API GitHub, `suite` vrai s'il en
 * reste une ; `attendre(ms)` rend une promesse ; `config()` rend le texte de .circleci/config.yml.
 */
export async function comparerFusion({ delai = ATTENTE_PR_MS, pas = PAS_PR_MS, ...entree }) {
  try {
    const pr = await prVerifiee({ delai, pas, ...entree });
    if (entree.arrete() !== false) await parentVerifie(entree);
    return { verifie: true, note: `Code identique à celui de la PR #${pr.number}, contrôles verts : rien à rejouer.` };
  } catch (e) {
    return { verifie: false, note: `Contrôle complet : ${e?.message ?? e}.` };
  }
}
