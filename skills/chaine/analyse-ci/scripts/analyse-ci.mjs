#!/usr/bin/env node
// Mesure la CI d'un dépôt, en lecture seule, par `gh api` (REST).
//
//   node analyse-ci.mjs lecture  [--depot <propriétaire/nom>] [--jours <n> | --du <AAAA-MM-JJ> --au <AAAA-MM-JJ>]
//   node analyse-ci.mjs complete (mêmes options)
//   --ci actions|circleci   la CI à lire ; sans elle, celle dont le fichier est sur la branche par défaut
//   --workflow <chemin>     sous GitHub Actions, le workflow de la CI (défaut : .github/workflows/ci.yml)
//
// La population : les PR fusionnées dans la période (jours UTC, bornes comprises), et leurs runs de PR.
// Un run complet : lancé hors brouillon, conclu en succès ou en échec, dont aucun job n'a été refusé sans démarrer.
// Une lecture qui échoue rend « inconnu » chaque indicateur qui en dépend, jamais un nombre calculé sur le reste.
// Sorties : 0, la mesure est écrite (indicateurs inconnus compris) ; 2, arguments ou CI introuvables.
import { execFile, execFileSync } from "node:child_process";
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { classer, FICHIER, valider } from "../../../monorepo/documentation-seule/references/scripts/verify/documentation-seule.mjs";

/** Les seuils communs (spec strategie-de-ci, A-27) : au-delà, strictement, `lecture` demande une analyse complète. */
export const SEUILS = Object.freeze({ attenteMinutes: 15, ciParPr: 2, tauxEchecPourcent: 10 });
/** En dessous de ce nombre d'exécutions, le taux d'échec d'un contrôle ne se compare pas au seuil. */
export const EXECUTIONS_MIN = 10;
const CONTRAT = ".claude/chaine.json";

const WORKFLOW = ".github/workflows/ci.yml";
const CONFIG_CIRCLECI = ".circleci/config.yml";
const JOUR = 86_400_000;
const PAGE = 100;
const EN_PARALLELE = 8;
// Au-delà, GitHub coupe la liste sans le dire.
const MAX_COMMITS = 250;
const MAX_FICHIERS = 3000;

// ─── Calculs ────────────────────────────────────────────────────────────────────────────────────────────────────────

export const mediane = (valeurs) => {
  if (valeurs.length === 0) return null;
  const v = [...valeurs].sort((a, b) => a - b);
  const m = v.length >> 1;
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
};

/** Le 90e centile par le rang le plus proche. */
export const centile90 = (valeurs) => {
  if (valeurs.length === 0) return null;
  const v = [...valeurs].sort((a, b) => a - b);
  return v[Math.ceil((v.length * 9) / 10) - 1];
};

const instant = (iso) => (iso ? Date.parse(iso) : null);
const secondes = (debut, fin) => (debut === null || fin === null ? null : Math.max(0, (fin - debut) / 1000));
const maximum = (valeurs) => valeurs.reduce((a, b) => (a === null || b > a ? b : a), null);

/** Les bornes `[debut, fin[` de la période, en millisecondes, et ses deux dates. */
export const periode = ({ jours = 14, du, au, maintenant = Date.now() }) => {
  if (du || au) {
    const [d, a] = [du, au].map((x) => {
      const t = /^\d{4}-\d{2}-\d{2}$/.test(x ?? "") ? Date.parse(`${x}T00:00:00Z`) : NaN;
      if (Number.isNaN(t) || new Date(t).toISOString().slice(0, 10) !== x) throw new Error("--du et --au se donnent ensemble, au format AAAA-MM-JJ");
      return t;
    });
    if (d > a) throw new Error("--du est postérieure à --au");
    return { debut: d, fin: a + JOUR, du, au };
  }
  if (!Number.isInteger(jours) || jours < 1) throw new Error("--jours demande un entier à partir de 1");
  const fin = (Math.floor(maintenant / JOUR) + 1) * JOUR;
  const debut = fin - jours * JOUR;
  const date = (t) => new Date(t).toISOString().slice(0, 10);
  return { debut, fin, du: date(debut), au: date(fin - JOUR) };
};

/** `(t) => vrai` si la PR était en brouillon à l'instant `t`, d'après ses événements ; sans événement, elle n'a pas changé d'état. */
export const brouillonA = (evenements, brouillonAujourdHui = false) => {
  const changements = evenements
    .filter((e) => e.event === "ready_for_review" || e.event === "convert_to_draft")
    .map((e) => ({ t: instant(e.created_at), brouillon: e.event === "convert_to_draft" }))
    .sort((a, b) => a.t - b.t);
  const depart = changements.length ? !changements[0].brouillon : brouillonAujourdHui;
  return (t) => changements.reduce((etat, c) => (c.t <= t ? c.brouillon : etat), depart);
};

// ─── Lecture de GitHub ──────────────────────────────────────────────────────────────────────────────────────────────

const ghReel = (args) =>
  new Promise((resolve) => {
    execFile("gh", args, { encoding: "utf8", maxBuffer: 256 * 1024 * 1024 }, (erreur, stdout, stderr) =>
      resolve({ code: erreur ? 1 : 0, stdout, stderr: stderr || erreur?.message || "" }),
    );
  });

class Illisible extends Error {
  constructor(message, absent = false) {
    super(message);
    this.absent = absent;
  }
}

/** Les lectures du dépôt : `un(chemin)` et `liste(chemin, cle)`, qui lit toutes les pages. Une lecture en échec est rejouée une fois. */
const lecteur = (depot, gh) => {
  const un = async (chemin) => {
    const adresse = `repos/${depot}${chemin}`;
    let motif = "";
    for (let essai = 1; essai <= 2; essai += 1) {
      const r = await gh(["api", "--method", "GET", adresse]);
      if (r.code === 0) {
        try {
          return JSON.parse(r.stdout);
        } catch {
          motif = "réponse illisible";
          continue;
        }
      }
      if (/HTTP 404/.test(r.stderr)) throw new Illisible(`${adresse} : absent`, true);
      motif = r.stderr.trim().split("\n")[0] || "échec de gh";
    }
    throw new Illisible(`${adresse} : ${motif}`);
  };
  const liste = async (chemin, cle) => {
    const tout = [];
    for (let page = 1; ; page += 1) {
      const r = await un(`${chemin}${chemin.includes("?") ? "&" : "?"}per_page=${PAGE}&page=${page}`);
      const lot = cle ? r?.[cle] : r;
      if (!Array.isArray(lot)) throw new Illisible(`repos/${depot}${chemin} : réponse sans liste`);
      tout.push(...lot);
      if (lot.length === PAGE) continue;
      if (cle && r.total_count > tout.length) throw new Illisible(`repos/${depot}${chemin} : ${tout.length} éléments rendus sur ${r.total_count}`);
      return tout;
    }
  };
  const texte = async (chemin) => Buffer.from((await un(`/contents/${chemin}`)).content ?? "", "base64").toString("utf8");
  const existe = async (chemin) => {
    try {
      await un(chemin);
      return true;
    } catch (e) {
      if (e instanceof Illisible && e.absent) return false;
      throw e;
    }
  };
  return { un, liste, texte, existe };
};

/** Joue `geste` sur chaque élément, `EN_PARALLELE` à la fois. */
const chacun = async (elements, geste) => {
  const file = [...elements];
  await Promise.all(
    Array.from({ length: EN_PARALLELE }, async () => {
      while (file.length) await geste(file.shift());
    }),
  );
};

// ─── Les runs ───────────────────────────────────────────────────────────────────────────────────────────────────────
// Un run : { sommet, debut, fin, etat, brouillon, executions } ; une exécution : { nom, debut, fin, etat, duree }.

const ETATS = { success: "succes", failure: "echec", timed_out: "echec", startup_failure: "refuse", error: "echec", cancelled: "annule", skipped: "saute" };
const etatActions = (x) => (x.status === "completed" ? (ETATS[x.conclusion] ?? "autre") : "en-cours");

// Un job « refusé » n'a jamais démarré (crédits ou quota épuisés) : il échoue sans avoir rien vérifié.
const AVEC_REFUS = "refuse";

/** Les exécutions d'un run d'Actions. Un essai relancé rend aussi, recopiés, les jobs qu'il n'a pas rejoués : comptés une fois. */
export const executionsActions = (jobs) => {
  const vues = new Map();
  for (const j of jobs) {
    const brut = etatActions(j);
    const etat = brut === "echec" && j.steps?.length === 0 ? AVEC_REFUS : brut;
    const joue = etat !== "saute" && etat !== AVEC_REFUS;
    const debut = joue ? instant(j.started_at) : null;
    const fin = joue ? instant(j.completed_at) : null;
    vues.set(joue ? `${j.name}|${j.started_at}|${j.completed_at}` : `${j.name}|${j.id}`, { nom: j.name, debut, fin, etat, duree: secondes(debut, fin), essai: j.run_attempt });
  }
  return [...vues.values()];
};

const JOB_CIRCLECI = /^https:\/\/app\.circleci\.com\/workflow\/([0-9a-f-]{36})\/job\/([0-9a-f-]{36})$/;

/**
 * Les runs CircleCI d'un sommet, d'après ses statuts, lancés de `depuis` à `jusqua` : au plus un de brouillon et un hors
 * brouillon. L'adresse d'un statut nomme son workflow et son job. Un workflow est de brouillon si son premier statut date
 * d'un brouillon ; plusieurs workflows du même côté (une relance) font un seul run, où la dernière exécution de chaque job
 * donne le résultat. Lève `Illisible` sur une adresse d'une autre forme, ou un début de workflow introuvable.
 */
export const runsCircleci = (sommet, statuts, enBrouillon, depuis = -Infinity, jusqua = Infinity) => {
  const workflows = new Map();
  const tries = statuts
    .filter((s) => s.context.startsWith("ci/circleci"))
    .map((s, i) => ({ ...s, t: instant(s.created_at), rang: s.id ?? -i }))
    .sort((a, b) => a.t - b.t || a.rang - b.rang);
  for (const s of tries) {
    const [, workflow, job] = JOB_CIRCLECI.exec(s.target_url ?? "") ?? [];
    if (!workflow) {
      if (s.t < depuis) continue;
      throw new Illisible(`${sommet} : adresse de statut inconnue, son workflow ne se lit pas`);
    }
    const w = workflows.get(workflow) ?? workflows.set(workflow, { debut: s.t, jobs: new Map() }).get(workflow);
    const e = w.jobs.get(job) ?? w.jobs.set(job, { nom: s.context.replace(/^ci\/circleci:\s*/, ""), debut: null, fin: null }).get(job);
    if (s.state === "pending") {
      e.debut ??= s.t;
      e.etat ??= "en-cours";
      continue;
    }
    e.fin = s.t;
    e.etat = s.state !== "success" && /cancell?ed/i.test(s.description ?? "") ? "annule" : (ETATS[s.state] ?? "autre");
    // CircleCI publie un échec sans aucun `pending` pour un job qu'il refuse sans le démarrer.
    if (e.debut === null && e.etat === "echec") e.etat = AVEC_REFUS;
    e.duree = secondes(e.debut, e.fin);
    if (e.duree === null && e.etat !== AVEC_REFUS && w.debut === s.t) throw new Illisible(`${sommet} : début d'un workflow introuvable`);
  }
  const vus = [...workflows.values()].filter((w) => w.debut >= depuis && w.debut <= jusqua);
  return [true, false].flatMap((brouillon) => {
    const retenus = vus.filter((w) => enBrouillon(w.debut) === brouillon);
    if (retenus.length === 0) return [];
    // Un workflow refusé en entier, puis relancé, n'allonge pas l'attente.
    const demarres = retenus.filter((w) => [...w.jobs.values()].some((e) => e.etat !== AVEC_REFUS));
    const executions = retenus.flatMap((w) => [...w.jobs.values()]);
    const derniers = [...new Map(executions.map((e) => [e.nom, e.etat])).values()];
    const etat = ["en-cours", AVEC_REFUS, "annule", "echec", "autre"].find((x) => derniers.includes(x)) ?? "succes";
    return [{ sommet, brouillon, etat, executions, debut: Math.min(...(demarres.length ? demarres : retenus).map((w) => w.debut)), fin: maximum(executions.map((e) => e.fin).filter((t) => t !== null)) }];
  });
};

/** Les sommets de la branche d'une PR : les premiers parents de sa tête, sans ceux des PR qu'elle contient. */
export const sommetsDeLaBranche = (tete, commits) => {
  const parents = new Map(commits.map((c) => [c.sha, c.parents.map((p) => p.sha)]));
  const sommets = new Set();
  for (let sha = tete; parents.has(sha) && !sommets.has(sha); sha = parents.get(sha)[0]) sommets.add(sha);
  return [...sommets];
};

// ─── La lecture d'une période ───────────────────────────────────────────────────────────────────────────────────────

/** La CI à lire. Lève une erreur si le dépôt n'en a pas, ou s'il en a deux. */
const choisirCi = async (api, ci, workflow) => {
  if (ci) return ci;
  const [actions, circleci] = await Promise.all([api.existe(`/contents/${workflow}`), api.existe(`/contents/${CONFIG_CIRCLECI}`)]);
  if (actions === circleci)
    throw new Error(`${actions ? "deux CI trouvées" : "aucune CI trouvée"} (${workflow}, ${CONFIG_CIRCLECI}) : donner --ci, et --workflow pour un autre workflow`);
  return actions ? "actions" : "circleci";
};

/** La définition de la documentation seule du dépôt, `(fichiers) => vrai|faux` ; `null` si le dépôt n'en a pas. */
const definitionDocumentation = async (api) => {
  const lire = async (chemin) => {
    try {
      return await api.texte(chemin);
    } catch (e) {
      if (e.absent) return null;
      throw e;
    }
  };
  const declare = await lire(FICHIER);
  if (declare !== null) {
    let chemins = null;
    try {
      chemins = valider(JSON.parse(declare));
    } catch {
      // illisible : dit plus bas
    }
    if (!chemins) throw new Illisible(`${FICHIER} : mal formé`);
    return (fichiers) => classer(fichiers, chemins) === "documentation";
  }
  const bancs = (await lire("scripts/bancs.mjs"))?.replace(/\r\n/g, "\n") ?? "";
  if (!/\bDOCUMENTATION_SEULE\s*=/.test(bancs)) return null;
  const bloc = /\bDOCUMENTATION_SEULE\s*=\s*\[\n([\s\S]*?)\n\];/.exec(bancs);
  if (!bloc) throw new Illisible("DOCUMENTATION_SEULE de scripts/bancs.mjs : écriture inconnue");
  const lignes = bloc[1].split("\n").map((l) => l.trim()).filter((l) => l && !l.startsWith("//"));
  const motifs = lignes.map((l) => /^\/(.+)\/,?$/.exec(l)?.[1]);
  if (motifs.includes(undefined)) throw new Illisible("DOCUMENTATION_SEULE de scripts/bancs.mjs : écriture inconnue");
  const expressions = motifs.map((m) => new RegExp(m));
  return (fichiers) => fichiers.length > 0 && fichiers.every((f) => expressions.some((re) => re.test(f)));
};

/**
 * Les seuils à comparer, `{ valeurs, propres }` : les seuils communs, remplacés par ceux de `analyseCi.seuils` du contrat
 * du projet, dont `propres` donne les noms. `{ erreur }` si le contrat ne se lit pas ou si la clé est mal formée.
 */
const lireSeuils = async (api) => {
  let brut;
  try {
    brut = await api.texte(CONTRAT);
  } catch (e) {
    if (!(e instanceof Illisible)) throw e;
    return e.absent ? { valeurs: SEUILS, propres: [] } : { erreur: e.message };
  }
  const objet = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
  let contrat;
  try {
    contrat = JSON.parse(brut);
  } catch {
    // dit à la ligne suivante
  }
  if (!objet(contrat)) return { erreur: `${CONTRAT} : JSON illisible` };
  if (!("analyseCi" in contrat)) return { valeurs: SEUILS, propres: [] };
  const { analyseCi } = contrat;
  if (!objet(analyseCi) || !objet(analyseCi.seuils)) return { erreur: `${CONTRAT} : \`analyseCi\` attend un objet \`seuils\`` };
  const connus = Object.keys(SEUILS);
  const fautes = [
    ...Object.keys(analyseCi).filter((c) => c !== "seuils").map((c) => `analyseCi.${c} : clé inconnue`),
    ...Object.entries(analyseCi.seuils).flatMap(([nom, v]) => {
      if (!connus.includes(nom)) return [`analyseCi.seuils.${nom} : clé inconnue ; connues : ${connus.join(", ")}`];
      const juste = typeof v === "number" && v > 0 && (nom !== "tauxEchecPourcent" || v <= 100);
      return juste ? [] : [`analyseCi.seuils.${nom} : ${JSON.stringify(v)} n'est pas ${nom === "tauxEchecPourcent" ? "un pourcentage" : "un nombre positif"}`];
    }),
  ];
  return fautes.length ? { erreur: `${CONTRAT} : ${fautes.join(" ; ")}` } : { valeurs: { ...SEUILS, ...analyseCi.seuils }, propres: Object.keys(analyseCi.seuils) };
};

/** Le motif d'une lecture sans aucun run de `workflow`, avec les workflows que `pull_request` lance dans la période. */
const sansRun = async (api, workflow, bornes) => {
  const filtre = new URLSearchParams({ event: "pull_request", created: `${bornes.du}..${bornes.au}`, per_page: PAGE });
  let autres = "liste illisible";
  try {
    const { workflow_runs: runs } = await api.un(`/actions/runs?${filtre}`);
    const chemins = [...new Set(runs.map((r) => r.path.split("@")[0]))].filter((c) => c.startsWith(".github/workflows/") && c !== workflow).sort();
    autres = chemins.join(", ") || "aucun autre trouvé";
  } catch (e) {
    if (!(e instanceof Illisible || e instanceof TypeError)) throw e;
  }
  return `aucun run de ${workflow} sur les PR lues. Un autre workflow l'appelle peut-être : donner le sien par --workflow. Lancés par pull_request : ${autres}`;
};

/** Lit la population de la période : `{ ci, prs, manques }`, plus `seuils` en lecture, et les autres mesures en complète. `manques` : ce qui n'a pas pu être lu, par nature. */
export const lirePeriode = async ({ depot, bornes, ci: ciVoulue, workflow = WORKFLOW, complete = false, gh = ghReel }) => {
  const api = lecteur(depot, gh);
  const ci = await choisirCi(api, ciVoulue, workflow);
  const manques = {};
  const essayer = async (nature, geste) => {
    try {
      return await geste();
    } catch (e) {
      if (!(e instanceof Illisible)) throw e;
      (manques[nature] ??= []).push(e.message);
      return null;
    }
  };
  // Triée par date d'ouverture : l'ordre ne bouge pas pendant la lecture des pages.
  const toutes = await essayer("pr", () => api.liste("/pulls?state=all&sort=created&direction=asc"));
  const dedans = (t) => t !== null && t >= bornes.debut && t < bornes.fin;
  const prs = (toutes ?? [])
    .filter((p) => dedans(instant(p.merged_at)))
    .map((p) => ({ numero: p.number, branche: p.head.ref, depotTete: p.head.repo?.full_name, tete: p.head.sha, fusion: p.merge_commit_sha, ouverte: instant(p.created_at), fusionnee: instant(p.merged_at), brouillon: p.draft, dates: [p.created_at, p.merged_at], runs: [] }));

  const executions = async (run) => {
    const jobs = await essayer("jobs", () => api.liste(`/actions/runs/${run.id}/jobs?filter=all`, "jobs"));
    if (!jobs) {
      // Sans ses jobs, un échec ne se distingue pas d'un refus : le nombre de runs complets n'est plus sûr.
      if (run.etat === "echec" && !run.brouillon) (manques.echecs ??= []).push(`run ${run.id} en échec : ses jobs n'ont pas été lus`);
      return;
    }
    run.executions = executionsActions(jobs);
    const dernier = maximum(jobs.map((j) => j.run_attempt ?? 1));
    if (run.etat === "echec" && run.executions.some((e) => (e.essai ?? 1) === dernier && e.etat === AVEC_REFUS)) run.etat = AVEC_REFUS;
    run.fin = maximum(run.executions.map((e) => e.fin).filter((t) => t !== null)) ?? run.fin;
  };
  const pris = new Set();

  await chacun(prs, async (pr) => {
    const evenements = await essayer("evenements", () => api.liste(`/issues/${pr.numero}/events`));
    const enBrouillon = brouillonA(evenements ?? [], pr.brouillon);
    if (complete || ci === "circleci")
      pr.commits = await essayer("commits", async () => {
        const c = await api.liste(`/pulls/${pr.numero}/commits`);
        if (c.length >= MAX_COMMITS) throw new Illisible(`PR #${pr.numero} : ${MAX_COMMITS} commits ou plus, liste coupée par GitHub`);
        return c;
      });
    if (complete)
      pr.fichiers = await essayer("fichiers", async () => {
        const f = await api.liste(`/pulls/${pr.numero}/files`);
        if (f.length >= MAX_FICHIERS) throw new Illisible(`PR #${pr.numero} : ${MAX_FICHIERS} fichiers ou plus, liste coupée par GitHub`);
        return f.flatMap((x) => (x.previous_filename ? [x.filename, x.previous_filename] : [x.filename]));
      });
    const vecue = (t) => t >= pr.ouverte && t <= pr.fusionnee;

    if (ci === "circleci") {
      if (!pr.commits) return;
      // GitHub ne dit pas quels sommets un push forcé a remplacés : leurs statuts manquent.
      if (evenements?.some((e) => e.event === "head_ref_force_pushed"))
        await essayer("runs", () => { throw new Illisible(`PR #${pr.numero} : push forcé, les statuts des sommets remplacés ne se retrouvent pas`); });
      for (const sha of sommetsDeLaBranche(pr.tete, pr.commits)) {
        const runs = await essayer("runs", async () => runsCircleci(sha, await api.liste(`/commits/${sha}/statuses`), enBrouillon, pr.ouverte, pr.fusionnee));
        pr.runs.push(...(runs ?? []));
      }
      return;
    }
    const filtre = new URLSearchParams({ event: "pull_request", branch: pr.branche, created: pr.dates.join("..") });
    const runs = await essayer("runs", () => api.liste(`/actions/workflows/${workflow.split("/").pop()}/runs?${filtre}`, "workflow_runs"));
    for (const r of runs ?? []) {
      const debut = instant(r.created_at);
      // Le nom d'une branche ressert, et une fourche peut porter le même : la période de la PR et le dépôt de tête départagent.
      if (r.path?.split("@")[0] !== workflow || r.event !== "pull_request" || pris.has(r.id) || !vecue(debut)) continue;
      if (pr.depotTete && r.head_repository && r.head_repository.full_name !== pr.depotTete) continue;
      pris.add(r.id);
      pr.runs.push({ id: r.id, sommet: r.head_sha, debut, fin: instant(r.updated_at), etat: etatActions(r), brouillon: enBrouillon(debut), executions: [] });
    }
    for (const run of pr.runs) if (complete || estComplet(run)) await executions(run);
  });

  // Aucun run sur toute la période : le workflow lu n'est sans doute pas celui qui part sur une PR. Zéro serait faux.
  if (prs.length && !manques.runs && prs.every((p) => p.runs.length === 0))
    manques.runs = [ci === "actions" ? await sansRun(api, workflow, bornes) : "aucun statut CircleCI sur les PR lues"];

  if (!complete) return { ci, prs, manques, seuils: await lireSeuils(api) };

  const fusions = new Set(prs.map((p) => p.fusion).filter(Boolean));
  let apresFusion = 0;
  if (ci === "actions") {
    const filtre = new URLSearchParams({ event: "push", created: `>=${bornes.du}` });
    const runs = await essayer("apresFusion", () => api.liste(`/actions/workflows/${workflow.split("/").pop()}/runs?${filtre}`, "workflow_runs"));
    apresFusion = (runs ?? []).filter((r) => r.path?.split("@")[0] === workflow && r.event === "push" && fusions.has(r.head_sha)).length;
  } else
    await chacun(prs.filter((p) => p.fusion), async (p) => {
      const runs = await essayer("apresFusion", async () => runsCircleci(p.fusion, await api.liste(`/commits/${p.fusion}/statuses`), () => false, p.fusionnee));
      apresFusion += runs?.length ?? 0;
    });

  // Un sommet qu'un push forcé a retiré de la branche n'est plus dans les commits de la PR : il se lit seul.
  await chacun(prs.filter((p) => p.commits), async (p) => {
    const connus = new Map(p.commits.map((c) => [c.sha, c]));
    for (const run of p.runs) {
      const commit = connus.get(run.sommet) ?? (await essayer("commits", () => api.un(`/commits/${run.sommet}`)));
      if (!commit) continue;
      connus.set(run.sommet, commit);
      // Le second parent d'une mise à jour vient de la base : il n'est pas un commit de la PR.
      run.miseAJour = commit.parents.length === 2 && !p.commits.some((c) => c.sha === commit.parents[1].sha);
    }
  });
  const documentation = await essayer("definition", () => definitionDocumentation(api));
  return { ci, prs, manques, apresFusion, documentation };
};

// ─── Les indicateurs ────────────────────────────────────────────────────────────────────────────────────────────────

export const estComplet = (run) => !run.brouillon && (run.etat === "succes" || run.etat === "echec");

const NATURES = {
  pr: "liste des PR",
  evenements: "sorties du brouillon",
  runs: "runs",
  jobs: "jobs des runs",
  echecs: "jobs des runs en échec",
  commits: "commits des PR",
  fichiers: "fichiers des PR",
  apresFusion: "runs d'après fusion",
  definition: "définition de la documentation seule",
};

/** Rend `(natures, calcul) => { valeur } | { inconnu }` : aucun calcul sur une lecture partielle. */
const sousReserve = (manques) => (natures, calcul) => {
  const absentes = natures.filter((n) => manques[n]);
  if (absentes.length) return { inconnu: `non lu : ${absentes.map((n) => NATURES[n]).join(", ")}` };
  const valeur = calcul();
  return valeur === null ? { inconnu: "aucune donnée sur la période" } : { valeur };
};

const sommetsLus = (ci) => (ci === "circleci" ? ["commits"] : []);
const parNom = (executions) => {
  const m = new Map();
  for (const e of executions) (m.get(e.nom) ?? m.set(e.nom, []).get(e.nom)).push(e);
  return [...m].sort(([a], [b]) => a.localeCompare(b, "fr"));
};

export const indicateursDeLecture = ({ ci, prs, manques }) => {
  const mesure = sousReserve(manques);
  const complets = prs.flatMap((p) => p.runs).filter(estComplet);
  const base = ["pr", "evenements", "runs", ...sommetsLus(ci)];
  return {
    prSansRun: mesure([...base, "echecs"], () => ({ aucun: prs.filter((p) => p.runs.length === 0).length, sansComplet: prs.filter((p) => !p.runs.some(estComplet)).length })),
    attente: mesure([...base, "jobs"], () => mediane(complets.map((r) => secondes(r.debut, r.fin)))),
    ciParPr: mesure([...base, "echecs"], () => (prs.length ? complets.length / prs.length : null)),
    // Dans un run annulé, un contrôle de synthèse échoue parce que les autres sont annulés : seuls les runs complets comptent.
    tauxEchec: mesure([...base, "jobs"], () => {
      const taux = parNom(complets.flatMap((r) => r.executions).filter((e) => e.etat === "succes" || e.etat === "echec")).map(([nom, l]) => {
        const echecs = l.filter((e) => e.etat === "echec").length;
        return { nom, echecs, executions: l.length, taux: echecs / l.length };
      });
      return taux.length ? taux : null;
    }),
  };
};

export const indicateursComplets = ({ ci, prs, manques, apresFusion, documentation }) => {
  const mesure = sousReserve(manques);
  const runs = prs.flatMap((p) => p.runs);
  const base = ["pr", "runs", ...sommetsLus(ci)];
  // Sous CircleCI, les événements séparent les runs d'un même sommet : ils changent leur nombre.
  if (ci === "circleci") base.push("evenements");
  return {
    durees: mesure([...base, "jobs"], () => {
      const reussies = runs.flatMap((r) => r.executions).filter((e) => e.etat === "succes");
      if (reussies.some((e) => e.duree === null)) return null;
      const l = parNom(reussies).map(([nom, x]) => ({ nom, executions: x.length, mediane: mediane(x.map((e) => e.duree)), centile90: centile90(x.map((e) => e.duree)) }));
      return l.length ? l : null;
    }),
    parts: mesure([...base, "jobs"], () => {
      const jouees = runs.flatMap((r) => r.executions).filter((e) => ["succes", "echec", "annule"].includes(e.etat));
      if (jouees.some((e) => e.duree === null)) return null;
      const somme = (l) => l.reduce((a, e) => a + e.duree, 0);
      const total = somme(jouees);
      return total ? parNom(jouees).map(([nom, l]) => ({ nom, secondes: somme(l), part: somme(l) / total })).sort((a, b) => b.part - a.part) : null;
    }),
    annules: mesure(base, () => runs.filter((r) => r.etat === "annule").length),
    misesAJour: mesure([...new Set([...base, "evenements", "commits", "echecs"])], () => {
      const l = runs.filter((r) => r.miseAJour);
      return { runs: l.length, complets: l.filter(estComplet).length };
    }),
    documentationSeule: mesure(["pr", "fichiers", "definition"], () =>
      documentation && prs.length ? { prs: prs.filter((p) => documentation(p.fichiers)).length, sur: prs.length } : null,
    ),
    apresFusion: mesure(["pr", "runs", "apresFusion"], () => apresFusion),
  };
};

/** Le nom de chaque indicateur dont le seuil est dépassé, strictement. Un indicateur inconnu ne signale rien. */
export const signaux = ({ attente, ciParPr, tauxEchec }, seuils = SEUILS) => [
  ...(attente.valeur > seuils.attenteMinutes * 60 ? ["attente"] : []),
  ...(ciParPr.valeur > seuils.ciParPr ? ["CI complètes par PR"] : []),
  // Comparés en entiers : un taux égal au seuil ne le dépasse pas, sans arrondi.
  ...(tauxEchec.valeur ?? [])
    .filter((t) => t.executions >= EXECUTIONS_MIN && t.echecs * 100 > seuils.tauxEchecPourcent * t.executions)
    .map((t) => `taux d'échec de ${t.nom}`),
];

// ─── La sortie ──────────────────────────────────────────────────────────────────────────────────────────────────────

const nombre = (n, decimales = 0) => n.toLocaleString("fr-FR", { maximumFractionDigits: decimales }).replace(/[\u202f\u00a0]/g, " ");
const pourcent = (x) => `${nombre(x * 100, 1)} %`;
const duree = (s) => `${nombre(s)} s`;
const ecrire = (titre, mesure, forme) => {
  if (mesure.inconnu) return [`${titre} : inconnu (${mesure.inconnu})`];
  const f = forme(mesure.valeur);
  return Array.isArray(f) ? [`${titre} :`, ...f.map((l) => `  ${l}`)] : [`${titre} : ${f}`];
};

/** Les lignes qui comparent les indicateurs aux seuils : lesquels, d'où ils viennent, et les signaux. */
const comparaison = (l, { valeurs, propres, erreur }) => {
  if (erreur) return [`erreur, aucun seuil comparé : ${erreur}`];
  const origine = (nom) => (propres.includes(nom) ? "propre au projet" : "commun");
  const inconnus = [["attente", l.attente], ["CI complètes par PR", l.ciParPr], ["taux d'échec", l.tauxEchec]].filter(([, m]) => m.inconnu).map(([nom]) => nom);
  const s = signaux(l, valeurs);
  return [
    `Seuils comparés : attente ${nombre(valeurs.attenteMinutes, 2)} min (${origine("attenteMinutes")}) ; CI complètes par PR ${nombre(valeurs.ciParPr, 2)} (${origine("ciParPr")}) ; taux d'échec ${nombre(valeurs.tauxEchecPourcent, 2)} % (${origine("tauxEchecPourcent")}), pour un contrôle joué au moins ${EXECUTIONS_MIN} fois`,
    ...s.map((x) => `analyse complète à lancer : ${x}`),
    ...(inconnus.length ? [`seuil non comparé, indicateur inconnu : ${inconnus.join(", ")}`] : s.length ? [] : ["aucun seuil dépassé"]),
  ];
};

/** La ligne des runs hors brouillon refusés sans démarrer, tout ou partie ; aucune s'il n'y en a pas. */
const refus = (prs) => {
  const estRefuse = (r) => !r.brouillon && r.etat === AVEC_REFUS;
  const runs = prs.flatMap((p) => p.runs).filter(estRefuse);
  if (runs.length === 0) return [];
  const enPartie = runs.filter((r) => r.executions.some((e) => ["succes", "echec", "annule"].includes(e.etat))).length;
  return [`Refusés sans démarrer : ${runs.length} run(s), dont ${enPartie} en partie, sur ${prs.filter((p) => p.runs.some(estRefuse)).length} PR. Leurs PR n'ont pas été vérifiées par ces runs (crédits ou quota épuisés, le plus souvent).`];
};

export const rapport = ({ depot, bornes, lu, complete = false }) => {
  const { ci, prs, manques } = lu;
  const runs = prs.flatMap((p) => p.runs);
  const compte = (f) => runs.filter(f).length;
  const l = indicateursDeLecture(lu);
  const lignes = [
    `CI de ${depot} (${ci === "circleci" ? "CircleCI" : "GitHub Actions"}), du ${bornes.du} au ${bornes.au}, jours UTC compris`,
    `Lu : ${prs.length} PR fusionnées, ${runs.length} runs de PR, dont ${compte(estComplet)} complets, ${compte((r) => r.brouillon)} en brouillon, ${compte((r) => !r.brouillon && r.etat === "annule")} annulés hors brouillon et ${compte((r) => r.etat === "en-cours")} en cours`,
    ...ecrire("PR sans aucun run", l.prSansRun, (v) => `${v.aucun} ; PR sans run complet : ${v.sansComplet}`),
    ...refus(prs),
    ...Object.entries(manques).flatMap(([nature, motifs]) => [
      `Non lu, ${NATURES[nature]} : ${motifs.length} lecture(s) en échec`,
      ...motifs.slice(0, 3).map((m) => `  ${m}`),
    ]),
    ...(ci === "circleci" ? ["Avertissement : CircleCI ne distingue pas toujours une annulation d'un échec dans ses statuts. Le taux d'échec peut compter des annulations."] : []),
    "",
    ...ecrire("Attente, médiane des runs complets", l.attente, duree),
    ...ecrire("CI complètes par PR, en moyenne", l.ciParPr, (v) => nombre(v, 2)),
    ...ecrire("Taux d'échec par contrôle, dans les runs complets", l.tauxEchec, (v) => v.map((t) => `${t.nom} : ${pourcent(t.taux)} (${t.echecs} sur ${t.executions})`)),
  ];
  if (complete) {
    const c = indicateursComplets(lu);
    lignes.push(
      "",
      ...ecrire("Durée des exécutions réussies, par job", c.durees, (v) => v.map((d) => `${d.nom} : médiane ${duree(d.mediane)}, 90e centile ${duree(d.centile90)} (${d.executions} exécutions)`)),
      ...ecrire("Part du temps machine, par job", c.parts, (v) => v.map((p) => `${p.nom} : ${pourcent(p.part)} (${duree(p.secondes)})`)),
      ...ecrire("Runs annulés, brouillon compris", c.annules, (v) => nombre(v)),
      ...ecrire("Runs qui suivent une mise à jour de la branche", c.misesAJour, (v) => `${nombre(v.runs)}, dont ${nombre(v.complets)} complets`),
      ...ecrire("PR de documentation seule", c.documentationSeule, (v) => `${v.prs} sur ${v.sur} (${pourcent(v.prs / v.sur)})`),
      ...ecrire("Runs d'après fusion, hors des mesures ci-dessus", c.apresFusion, (v) => nombre(v)),
    );
  } else {
    lignes.push("", ...comparaison(l, lu.seuils));
  }
  return `${lignes.join("\n")}\n`;
};

// ─── Ligne de commande ──────────────────────────────────────────────────────────────────────────────────────────────

const USAGE = "usage : node analyse-ci.mjs lecture|complete [--depot <propriétaire/nom>] [--jours <n> | --du <date> --au <date>] [--ci actions|circleci] [--workflow <chemin>]";

// Ces valeurs entrent dans des adresses : aucun segment `.` ni `..`.
const DEPOT = /^(?!\.{1,2}\/)[\w.-]+\/(?!\.{1,2}$)[\w.-]+$/;

export const lireArguments = ([commande, ...reste]) => {
  if (commande !== "lecture" && commande !== "complete") throw new Error(USAGE);
  const o = {};
  for (let i = 0; i < reste.length; i += 2) {
    const nom = /^--(depot|jours|du|au|ci|workflow)$/.exec(reste[i])?.[1];
    if (!nom || reste[i + 1] === undefined || reste[i + 1].startsWith("--") || nom in o) throw new Error(USAGE);
    o[nom] = reste[i + 1];
  }
  if (o.jours !== undefined) {
    if (o.du || o.au) throw new Error("--jours ne se donne pas avec --du et --au");
    o.jours = /^\d+$/.test(o.jours) ? Number(o.jours) : NaN;
  }
  if (o.ci && o.ci !== "actions" && o.ci !== "circleci") throw new Error("--ci vaut actions ou circleci");
  if (o.depot !== undefined && !DEPOT.test(o.depot)) throw new Error("--depot s'écrit <propriétaire>/<nom>");
  if (o.workflow !== undefined && !/^\.github\/workflows\/[\w-][\w.-]*\.ya?ml$/.test(o.workflow)) throw new Error("--workflow s'écrit .github/workflows/<nom>.yml");
  return { complete: commande === "complete", ...o };
};

const depotCourant = () => {
  let adresse = "";
  try {
    adresse = execFileSync("git", ["remote", "get-url", "origin"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    // dit plus bas
  }
  const m = /[/:]([\w.-]+\/[\w.-]+?)(?:\.git)?\/?$/.exec(adresse);
  if (!m || !DEPOT.test(m[1])) throw new Error("dépôt inconnu : donner --depot <propriétaire>/<nom>");
  return m[1];
};

const principal = async (args) => {
  try {
    const o = lireArguments(args);
    const bornes = periode(o);
    const depot = o.depot ?? depotCourant();
    const lu = await lirePeriode({ depot, bornes, ci: o.ci, workflow: o.workflow, complete: o.complete });
    process.stdout.write(rapport({ depot, bornes, lu, complete: o.complete }));
    return 0;
  } catch (e) {
    console.error(e.message);
    return 2;
  }
};

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = await principal(process.argv.slice(2));
