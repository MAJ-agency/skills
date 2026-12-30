// Banc d'analyse-ci.mjs, sur un faux `gh` : un dépôt décrit en objets, rendu comme l'API REST de GitHub, sans réseau.
// Le faux refuse toute autre commande que `gh api --method GET <adresse>` : le script n'écrit rien sur GitHub.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { centile90, SEUILS, indicateursComplets, indicateursDeLecture, lireArguments, lirePeriode, mediane, periode, rapport, signaux } from "./analyse-ci.mjs";

const SCRIPT = fileURLToPath(new URL("./analyse-ci.mjs", import.meta.url));
const DEPOT = "maj/jouet";
const BORNES = periode({ du: "2026-12-10", au: "2026-12-12" });
const h = (heure, jour = "11") => `2026-12-${jour}T${heure}${heure.length === 5 ? ":00" : ""}Z`;
const enBase64 = (texte) => ({ content: Buffer.from(texte).toString("base64") });

// ─── Le faux dépôt ──────────────────────────────────────────────────────────────────────────────────────────────────

let suite = 1;
const job = (name, debut, fin, conclusion = "success", plus = {}) => ({ id: suite++, name, status: "completed", conclusion, started_at: debut, completed_at: fin, run_attempt: 1, ...plus });
const run = (created_at, conclusion, jobs, plus = {}) => ({
  id: suite++,
  path: ".github/workflows/ci.yml",
  event: "pull_request",
  status: conclusion ? "completed" : "in_progress",
  conclusion,
  created_at,
  updated_at: created_at,
  head_sha: "tete",
  head_repository: { full_name: DEPOT },
  jobs,
  ...plus,
});
/** Une PR ouverte à 8 h et fusionnée à 20 h, hors brouillon ; `evenements`, `runs`, `commits` et `fichiers` à la demande. */
const pr = (number, plus = {}) => ({
  number,
  draft: false,
  created_at: h("08:00"),
  merged_at: h("20:00"),
  merge_commit_sha: `fusion${number}`,
  head: { ref: `b${number}`, sha: `tete${number}`, repo: { full_name: DEPOT } },
  evenements: [],
  runs: [],
  commits: [{ sha: `tete${number}`, parents: [{ sha: "base" }] }],
  fichiers: [{ filename: "src/a.mjs" }],
  ...plus,
});
const evenement = (event, created_at, plus = {}) => ({ event, created_at, ...plus });

/** Le faux `gh` d'un dépôt `{ prs, apresFusion, contenus, statuts, commits, pannes }`, et le relevé de ses appels. */
const fauxGh = (depot) => {
  const appels = [];
  const { prs = [], apresFusion = [], contenus = { ".github/workflows/ci.yml": enBase64("name: CI") }, statuts = {}, commits = {}, pannes = [], limite, echec } = depot;
  const repondre = (args) => {
    assert.deepEqual(args.slice(0, 3), ["api", "--method", "GET"], "le script n'appelle que gh api en lecture");
    assert.equal(args.length, 4, "aucun champ, aucun corps");
    // Sans `limite`, `rate_limit` est illisible ; un nombre est le reste lu, une chaîne la sortie d'erreur d'un refus.
    if (args[3] === "rate_limit") {
      if (typeof limite === "string") return { panne: limite };
      return typeof limite === "number" ? { resources: { core: { remaining: limite, reset: Date.parse(h("13:14:15")) / 1000 } } } : {};
    }
    const url = new URL(args[3], "https://api.github.com/");
    const chemin = url.pathname.replace(`/repos/${DEPOT}`, "");
    const stderr = echec?.(chemin);
    if (stderr) return { panne: stderr };
    if (pannes.some((p) => p.test(chemin))) return { panne: true };
    const page = (l, cle) => {
      const [taille, n] = [Number(url.searchParams.get("per_page")), Number(url.searchParams.get("page"))];
      const lot = l.slice((n - 1) * taille, n * taille);
      return cle ? { total_count: depot.total ?? l.length, [cle]: lot } : lot;
    };
    let m;
    if (chemin === "/pulls") return page(prs);
    if ((m = /^\/issues\/(\d+)\/events$/.exec(chemin))) return page(prs.find((p) => p.number === +m[1]).evenements);
    if ((m = /^\/pulls\/(\d+)\/(commits|files)$/.exec(chemin))) return page(prs.find((p) => p.number === +m[1])[m[2] === "files" ? "fichiers" : "commits"]);
    if ((m = /^\/actions\/workflows\/([^/]+)\/runs$/.exec(chemin))) {
      const q = url.searchParams;
      // L'appel qui dit si le workflow a des runs : un seul élément par page, les runs créés depuis la date donnée.
      if (q.get("per_page") === "1") {
        const depuis = Date.parse(q.get("created").slice(2));
        const siens = [...new Set(prs.flatMap((p) => p.runs))].filter((r) => r.path.split("/").pop() === m[1] && Date.parse(r.created_at) >= depuis);
        return { total_count: "total" in depot ? depot.total : siens.length, workflow_runs: siens.slice(0, 1) };
      }
      const tous = q.get("event") === "push" ? apresFusion : prs.filter((p) => p.head.ref === q.get("branch")).flatMap((p) => p.runs);
      return page([...new Set(tous)], "workflow_runs");
    }
    if (chemin === "/actions/runs") return { workflow_runs: depot.lances ?? [] };
    if ((m = /^\/actions\/runs\/(\d+)\/jobs$/.exec(chemin))) return page(prs.flatMap((p) => p.runs).find((r) => r.id === +m[1]).jobs, "jobs");
    if ((m = /^\/contents\/(.+)$/.exec(chemin))) return contenus[m[1]] ?? null;
    if ((m = /^\/commits\/(.+)\/statuses$/.exec(chemin))) return page(statuts[m[1]] ?? []);
    if ((m = /^\/commits\/(.+)$/.exec(chemin))) return commits[m[1]] ?? null;
    throw new Error(`adresse inconnue du faux gh : ${args[3]}`);
  };
  const gh = async (args) => {
    appels.push(args);
    const r = repondre(args);
    if (r?.panne) return { code: 1, stdout: "", stderr: typeof r.panne === "string" ? r.panne : "gh: Server Error (HTTP 502)" };
    if (r === null) return { code: 1, stdout: "", stderr: "gh: Not Found (HTTP 404)" };
    return { code: 0, stdout: typeof r === "string" ? r : JSON.stringify(r), stderr: "" };
  };
  return Object.assign(gh, { appels, depot });
};
const lire = (depot, plus = {}) => lirePeriode({ depot: DEPOT, bornes: BORNES, gh: fauxGh(depot), ...plus });
const lecture = async (depot, plus) => indicateursDeLecture(await lire(depot, plus));
const complete = async (depot, plus) => indicateursComplets(await lire(depot, { complete: true, ...plus }));
const texte = async (depot, plus = {}) => rapport({ depot: DEPOT, bornes: BORNES, lu: await lire(depot, plus), complete: plus.complete });
const SUR_PR = /\/issues\/\d+\/|\/pulls\/\d+\/|\/runs\?.*branch=|\/actions\/runs\/\d+\/jobs|\/commits\//;
const appelsSurPr = (gh) => gh.appels.filter((a) => SUR_PR.test(a[3]));
/** La PR que lit cette adresse. */
const numeroDe = (adresse, { prs }) => {
  const m = /\/(?:issues|pulls)\/(\d+)\/|branch=b(\d+)&|\/commits\/(?:tete|fusion)(\d+)\//.exec(adresse);
  if (m) return [Number(m[1] ?? m[2] ?? m[3])];
  const run = Number(/\/actions\/runs\/(\d+)\/jobs/.exec(adresse)?.[1]);
  return prs.filter((p) => p.runs.some((r) => r.id === run)).map((p) => p.number);
};
/** `n` PR, chacune d'un run complet sur son sommet, lancé à 10 h et fini à `fin`. */
const deux = (n, fin = "10:10") => ({ prs: Array.from({ length: n }, (_, i) => pr(i + 1, { runs: [simple(h("10:00"), h(fin), "success", { head_sha: `tete${i + 1}` })] })) });
/** Les lignes annoncées et la lecture elle-même. */
const annonces = async (depot, plus = {}) => {
  const lignes = [];
  const lu = await lire(depot, { annoncer: (l) => lignes.push(l), ...plus, gh: fauxGh(depot) });
  return { lignes, lu };
};
/** Un run complet lancé à `debut`, d'un seul job `qualite`, qui finit à `fin`. */
const simple = (debut, fin, conclusion = "success", plus) => run(debut, conclusion, [job("qualite", debut, fin, conclusion)], plus);

// ─── Calculs et période ─────────────────────────────────────────────────────────────────────────────────────────────

test("médiane : la valeur du milieu, ou la moyenne des deux valeurs du milieu ; rien sur une liste vide", () => {
  assert.equal(mediane([30, 10, 20]), 20);
  assert.equal(mediane([40, 10, 30, 20]), 25);
  assert.equal(mediane([100, 9]), 54.5);
  assert.equal(mediane([]), null);
});

test("90e centile : le rang le plus proche, sur un nombre pair et impair de valeurs", () => {
  const jusqua = (n) => Array.from({ length: n }, (_, i) => n - i);
  assert.equal(centile90(jusqua(10)), 9);
  assert.equal(centile90(jusqua(11)), 10);
  assert.equal(centile90(jusqua(20)), 18);
  assert.equal(centile90([7]), 7);
  assert.equal(centile90([]), null);
});

test("période : 14 jours UTC par défaut, celui du lancement compris ; --jours et --du/--au, bornes comprises", () => {
  const maintenant = Date.parse("2026-12-26T23:59:59Z");
  const p = periode({ maintenant });
  assert.deepEqual([p.du, p.au], ["2026-12-13", "2026-12-26"]);
  assert.deepEqual([p.debut, p.fin], [Date.parse("2026-12-13T00:00:00Z"), Date.parse("2026-12-27T00:00:00Z")]);
  assert.deepEqual([periode({ jours: 1, maintenant }).du, periode({ jours: 1, maintenant }).au], ["2026-12-26", "2026-12-26"]);
  assert.equal(periode({ jours: 1, maintenant: Date.parse("2026-12-26T00:00:00Z") }).du, "2026-12-26");
  for (const mauvaise of [{ du: "2026-12-10" }, { au: "2026-12-10" }, { du: "2026-12-12", au: "2026-12-10" }, { du: "2026-02-30", au: "2026-12-10" }, { jours: 0 }, { jours: NaN }])
    assert.throws(() => periode(mauvaise), JSON.stringify(mauvaise));
});

test("arguments : une commande connue, chaque option une fois avec sa valeur", () => {
  assert.deepEqual(lireArguments(["lecture", "--jours", "3"]), { complete: false, jours: 3 });
  assert.equal(lireArguments(["complete"]).complete, true);
  for (const mauvais of [[], ["autre"], ["lecture", "--jours"], ["lecture", "--jours", "3", "--jours", "4"], ["lecture", "--inconnue", "1"], ["lecture", "--jours", "3", "--du", "2026-12-10", "--au", "2026-12-12"], ["lecture", "--ci", "autre"], ["lecture", "--depot", "a/b/c"], ["lecture", "--depot", "../.."], ["lecture", "--depot", "a/.."], ["lecture", "--depot", "a/b?c"], ["lecture", "--workflow", "../ci.yml"], ["lecture", "--workflow", ".github/workflows/..?x.yml"]])
    assert.throws(() => lireArguments(mauvais), mauvais.join(" "));
});

// ─── La population ──────────────────────────────────────────────────────────────────────────────────────────────────

test("population : les PR fusionnées dans la période, bornes comprises ; ouvertes, fermées et fusionnées ailleurs ignorées", async () => {
  const lu = await lire({
    prs: [
      pr(1, { created_at: h("08:00", "01"), merged_at: h("00:00:00", "10") }),
      pr(2, { merged_at: h("23:59:59", "12") }),
      pr(3, { created_at: h("08:00", "01"), merged_at: h("23:59:59", "09") }),
      pr(4, { merged_at: h("00:00:00", "13") }),
      pr(5, { merged_at: null, state: "open" }),
      pr(6, { merged_at: null, state: "closed" }),
    ],
  });
  assert.deepEqual(lu.prs.map((p) => p.numero), [1, 2]);
});

test("pagination : toutes les pages des PR, des runs, des jobs et des événements sont lues", async () => {
  const jobs = Array.from({ length: 101 }, (_, i) => job(`j${i}`, h("10:00"), h("10:01")));
  jobs[100] = job("dernier", h("10:00"), h("10:30"));
  const runs = [run(h("10:00"), "success", jobs), ...Array.from({ length: 100 }, () => simple(h("11:00"), h("11:01")))];
  const evenements = [...Array.from({ length: 100 }, () => evenement("labeled", h("08:01"))), evenement("ready_for_review", h("10:30"))];
  const prs = [...Array.from({ length: 200 }, (_, i) => pr(i + 1, { merged_at: null })), pr(201, { runs, evenements })];
  const lu = await lire({ prs }, { complete: true });
  assert.equal(lu.prs.length, 1);
  assert.equal(lu.prs[0].runs.length, 101);
  assert.equal(lu.prs[0].runs[0].executions.length, 101);
  assert.equal(lu.prs[0].runs[0].fin, Date.parse(h("10:30")));
  assert.equal(lu.prs[0].runs[0].brouillon, true, "la sortie du brouillon est en seconde page");
  assert.equal(lu.prs[0].runs[1].brouillon, false);
});

// ─── lecture ────────────────────────────────────────────────────────────────────────────────────────────────────────

test("attente : médiane, sur les runs complets, de la création du run à la fin de son dernier job, file d'attente comprise", async () => {
  const longue = run(h("10:00"), "success", [job("qualite", h("10:05"), h("10:06")), job("test-db", h("10:05"), h("10:10")), job("saute", h("10:00"), h("23:00"), "skipped")]);
  assert.equal((await lecture({ prs: [pr(1, { runs: [longue] })] })).attente.valeur, 600);
  const prs = [pr(1, { runs: [longue] }), pr(2, { runs: [simple(h("11:00"), h("11:20"), "failure")] })];
  assert.equal((await lecture({ prs })).attente.valeur, 900);
});

test("CI complètes par PR : ni annulé, ni brouillon, ni en cours, ni autre workflow ; une PR sans run compte pour zéro et se dit", async () => {
  const depot = {
    prs: [
      pr(1, {
        evenements: [evenement("ready_for_review", h("10:00"))],
        runs: [
          simple(h("09:00"), h("09:10")),
          simple(h("10:00"), h("10:10")),
          simple(h("11:00"), h("11:10"), "failure"),
          simple(h("12:00"), h("12:01"), "cancelled"),
          run(h("13:00"), null, [{ id: 1, name: "qualite", status: "in_progress", conclusion: null, started_at: h("13:00"), completed_at: null }]),
          simple(h("14:00"), h("14:50"), "success", { path: ".github/workflows/autre.yml" }),
        ],
      }),
      pr(2),
    ],
  };
  const i = await lecture(depot);
  assert.equal(i.ciParPr.valeur, 1);
  assert.equal(i.attente.valeur, 600);
  const t = await texte(depot);
  assert.match(t, /Lu : 2 PR fusionnées, 5 runs de PR, dont 2 complets, 1 en brouillon, 1 annulés hors brouillon et 1 en cours/);
  assert.match(t, /PR sans aucun run : 1 ; PR sans run complet : 1/);
  assert.match(t, /du 2026-12-10 au 2026-12-12/);
});

test("brouillon : une PR ouverte hors brouillon compte dès l'ouverture ; un retour en brouillon ne compte pas", async () => {
  const runs = () => [simple(h("09:00"), h("09:10")), simple(h("11:00"), h("11:10")), simple(h("13:00"), h("13:10"))];
  const avec = async (evenements) => (await lecture({ prs: [pr(1, { evenements, runs: runs() })] })).ciParPr.valeur;
  assert.equal(await avec([]), 3);
  assert.equal(await avec([evenement("convert_to_draft", h("10:00")), evenement("ready_for_review", h("12:00"))]), 2);
  assert.equal(await avec([evenement("ready_for_review", h("12:00")), evenement("convert_to_draft", h("10:00"))]), 2, "événements dans le désordre");
  assert.equal(await avec([evenement("ready_for_review", h("10:00"))]), 2);
});

test("taux d'échec : échecs sur exécutions conclues des runs complets, chaque essai compris ; sauté et annulé hors du compte", async () => {
  const prs = [
    pr(1, {
      runs: [
        run(h("10:00"), "failure", [job("qualite", h("10:00"), h("10:05"), "failure"), job("test-db", h("10:00"), h("10:05"), "skipped"), job("mobile", h("10:00"), h("10:05"), "cancelled")]),
        run(h("11:00"), "success", [job("qualite", h("11:00"), h("11:05")), job("test-db", h("11:00"), h("11:05"))]),
        // Un run annulé : la synthèse y échoue parce que les autres jobs sont annulés.
        run(h("12:00"), "cancelled", [job("qualite", h("12:00"), h("12:05"), "failure")]),
      ],
    }),
  ];
  assert.deepEqual((await lecture({ prs })).tauxEchec.valeur, [
    { nom: "qualite", echecs: 1, executions: 2, taux: 0.5 },
    { nom: "test-db", echecs: 0, executions: 1, taux: 0 },
  ]);
});

test("run relancé : un seul run, jusqu'à la fin du dernier essai, avec son résultat ; un job recopié ne compte qu'une fois", async () => {
  const relance = run(
    h("10:00"),
    "success",
    [
      job("qualite", h("10:00"), h("10:05")),
      job("test-db", h("10:00"), h("10:05"), "failure"),
      job("qualite", h("10:00"), h("10:05"), "success", { run_attempt: 2 }),
      job("test-db", h("10:50"), h("11:00"), "success", { run_attempt: 2 }),
    ],
    { run_attempt: 2 },
  );
  const i = await lecture({ prs: [pr(1, { runs: [relance] })] });
  assert.equal(i.ciParPr.valeur, 1);
  assert.equal(i.attente.valeur, 3600);
  assert.deepEqual(i.tauxEchec.valeur.map((t) => [t.nom, t.echecs, t.executions]), [["qualite", 0, 1], ["test-db", 1, 2]]);
});

test("une branche au nom réemployé, ou d'une fourche : seuls les runs de la vie de la PR et de son dépôt de tête comptent", async () => {
  const runs = [simple(h("07:00"), h("07:10")), simple(h("10:00"), h("10:10")), simple(h("21:00"), h("21:10")), simple(h("11:00"), h("11:10"), "success", { head_repository: { full_name: "autre/jouet" } })];
  assert.equal((await lecture({ prs: [pr(1, { runs })] })).ciParPr.valeur, 1);
});

// ─── complete ───────────────────────────────────────────────────────────────────────────────────────────────────────

test("complete : durées médiane et 90e centile des exécutions réussies, par job", async () => {
  const minutes = ["01", "02", "03", "10"].map((m) => run(h("10:00"), "success", [job("qualite", h("10:00"), h(`10:${m}`))]));
  minutes.push(run(h("10:00"), "failure", [job("qualite", h("10:00"), h("10:59"), "failure")]));
  assert.deepEqual((await complete({ prs: [pr(1, { runs: minutes })] })).durees.valeur, [{ nom: "qualite", executions: 4, mediane: 150, centile90: 600 }]);
});

test("complete : part du temps machine par job, exécutions échouées et annulées comprises", async () => {
  const runs = [
    run(h("10:00"), "success", [job("qualite", h("10:00"), h("10:01")), job("test-db", h("10:00"), h("10:02")), job("saute", h("10:00"), h("10:59"), "skipped")]),
    run(h("11:00"), "failure", [job("test-db", h("11:00"), h("11:02"), "failure")]),
    run(h("12:00"), "cancelled", [job("test-db", h("12:00"), h("12:05"), "cancelled")]),
  ];
  assert.deepEqual((await complete({ prs: [pr(1, { runs })] })).parts.valeur, [
    { nom: "test-db", secondes: 540, part: 0.9 },
    { nom: "qualite", secondes: 60, part: 0.1 },
  ]);
});

test("complete : runs annulés, et runs qui suivent une mise à jour par la base", async () => {
  const commits = [
    { sha: "a", parents: [{ sha: "base" }] },
    { sha: "cote", parents: [{ sha: "base" }] },
    { sha: "interne", parents: [{ sha: "a" }, { sha: "cote" }] },
    { sha: "maj", parents: [{ sha: "interne" }, { sha: "base2" }] },
  ];
  const a = (heure, sha, conclusion = "success") => simple(h(heure), h(`${heure.slice(0, 3)}10`), conclusion, { head_sha: sha });
  const runs = [a("09:00", "a"), a("10:00", "interne"), a("11:00", "maj"), a("12:00", "maj", "cancelled"), a("13:00", "retire")];
  const i = await complete({ prs: [pr(1, { commits, runs })], commits: { retire: { sha: "retire", parents: [{ sha: "a" }, { sha: "base3" }] } } });
  assert.equal(i.annules.valeur, 1);
  assert.deepEqual(i.misesAJour.valeur, { runs: 3, complets: 2 });
});

test("complete : PR de documentation seule, par chemins-documentation.json, par DOCUMENTATION_SEULE, ou « inconnu »", async () => {
  const ci = { ".github/workflows/ci.yml": enBase64("name: CI") };
  // Un run sur la première PR : sans aucun run du workflow, aucune PR n'est lue.
  const prs = [
    pr(1, { fichiers: [{ filename: "docs/a.md" }], runs: [simple(h("10:00"), h("10:10"))] }),
    pr(2, { fichiers: [{ filename: "docs/a.md" }, { filename: "src/a.mjs" }] }),
    pr(3, { fichiers: [{ filename: "docs/b.mjs", previous_filename: "src/b.mjs" }] }),
    pr(4, { fichiers: [{ filename: "README.md" }] }),
  ];
  const avec = async (contenus) => (await complete({ prs, contenus: { ...ci, ...contenus } })).documentationSeule;
  const json = { "scripts/chemins-documentation.json": enBase64(JSON.stringify({ prefixes: ["docs/"], extensions: [".md"], controles: [] })) };
  const bancs = (l) => ({ "scripts/bancs.mjs": enBase64(`export const DOCUMENTATION_SEULE = [\n${l}\n];\n`) });
  assert.deepEqual((await avec(json)).valeur, { prs: 2, sur: 4 });
  assert.deepEqual((await avec(bancs("  // les notes\n  /^docs\\//,"))).valeur, { prs: 1, sur: 4 });
  assert.deepEqual((await avec({ "scripts/bancs.mjs": enBase64("export const DOCUMENTATION_SEULE = [\r\n  /^docs\\//,\r\n];") })).valeur, { prs: 1, sur: 4 }, "CRLF, sans dernière fin de ligne");
  assert.match((await avec({ "scripts/bancs.mjs": enBase64("export const DOCUMENTATION_SEULE = [/^docs\\//];\n") })).inconnu, /définition de la documentation seule/, "liste sur une seule ligne");
  assert.equal((await avec({})).inconnu, "aucune donnée sur la période");
  assert.ok((await avec(bancs("  ...AILLEURS,"))).inconnu);
  assert.ok((await avec({ "scripts/chemins-documentation.json": enBase64("{") })).inconnu);
});

test("la définition de la documentation seule de ce dépôt se lit dans scripts/bancs.mjs", async () => {
  const source = readFileSync(new URL("../../../../scripts/bancs.mjs", import.meta.url), "utf8");
  const contenus = { ".github/workflows/ci.yml": enBase64("name: CI"), "scripts/bancs.mjs": enBase64(source) };
  const prs = [pr(1, { fichiers: [{ filename: "skills/chaine/sujet/SKILL.md" }, { filename: "docs/a.md" }], runs: [simple(h("10:00"), h("10:10"))] }), pr(2)];
  assert.deepEqual((await complete({ prs, contenus })).documentationSeule.valeur, { prs: 1, sur: 2 });
});

test("runs d'après fusion : absents de lecture, comptés à part dans complete", async () => {
  const push = (sha, plus) => simple(h("20:01"), h("21:00"), "failure", { event: "push", head_sha: sha, ...plus });
  const depot = { prs: [pr(1, { runs: [simple(h("10:00"), h("10:10"))] })], apresFusion: [push("fusion1"), push("autre"), push("fusion1", { path: ".github/workflows/autre.yml" })] };
  const i = await lecture(depot);
  assert.deepEqual([i.attente.valeur, i.ciParPr.valeur, i.tauxEchec.valeur[0].echecs], [600, 1, 0]);
  assert.doesNotMatch(await texte(depot), /après fusion/);
  assert.equal((await complete(depot)).apresFusion.valeur, 1);
  const meme = [...depot.prs, pr(2, { merge_commit_sha: "fusion1" })];
  assert.equal((await complete({ ...depot, prs: meme })).apresFusion.valeur, 1, "deux PR du même commit de fusion");
  assert.match(await texte(depot, { complete: true }), /Runs d'après fusion, hors des mesures ci-dessus : 1/);
});

// ─── CircleCI ───────────────────────────────────────────────────────────────────────────────────────────────────────

// Identifiants fabriqués, dans la forme réelle d'une adresse de job : `w` le workflow, `j` le job.
const uuid = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const statut = (nom, w, j, state, created_at, plus = {}) => ({ id: suite++, context: `ci/circleci: ${nom}`, target_url: `https://app.circleci.com/workflow/${uuid(w)}/job/${uuid(j)}`, state, created_at, description: "", ...plus });
/** Un job du début à la fin : son `pending`, puis son statut final, à la même adresse. */
const jobCi = (nom, w, j, debut, fin, state = "success", plus) => [statut(nom, w, j, "pending", debut), statut(nom, w, j, state, fin, plus)];
const CIRCLECI = { ".circleci/config.yml": enBase64("version: 2.1") };
const SORTIE = [evenement("ready_for_review", h("10:00"))];
const surCircleci = (statuts, plus = {}) => ({ contenus: CIRCLECI, prs: [pr(1, plus)], statuts: { tete1: statuts } });
const resume = async (statuts, plus) => (await lire(surCircleci(statuts, plus))).prs[0].runs.map((r) => [r.brouillon, r.etat, r.executions.length]);

test("CircleCI : un workflow de brouillon et la CI complète du même sommet font deux runs ; une autre application est ignorée", async () => {
  const depot = surCircleci(
    [
      ...jobCi("test-db", 2, 3, h("10:01"), h("10:20"), "failure"),
      ...jobCi("qualite", 2, 2, h("10:02"), h("10:06")),
      ...jobCi("qualite", 1, 1, h("09:00"), h("09:01")),
      { id: suite++, context: "autre/analyse", target_url: "https://exemple.test/1", state: "failure", created_at: h("11:00") },
    ],
    { evenements: SORTIE },
  );
  depot.statuts.fusion1 = jobCi("qualite", 3, 4, h("20:01"), h("20:05"));
  const lu = await lire(depot, { complete: true });
  assert.equal(lu.ci, "circleci");
  assert.deepEqual(lu.prs[0].runs.map((r) => [r.brouillon, r.etat]), [[true, "succes"], [false, "echec"]]);
  const i = indicateursDeLecture(lu);
  assert.equal(i.attente.valeur, 19 * 60);
  assert.equal(i.ciParPr.valeur, 1);
  assert.deepEqual(i.tauxEchec.valeur.map((t) => [t.nom, t.echecs, t.executions]), [["qualite", 0, 1], ["test-db", 1, 1]]);
  const c = indicateursComplets(lu);
  assert.deepEqual(c.durees.valeur, [{ nom: "qualite", executions: 2, mediane: 150, centile90: 240 }]);
  assert.equal(c.apresFusion.valeur, 1);
  assert.match(await texte(depot), /Avertissement : CircleCI ne distingue pas toujours une annulation d'un échec/);
  assert.doesNotMatch(await texte({ prs: [] }), /Avertissement/);
});

test("CircleCI : un workflow à cheval sur la sortie du brouillon reste un run de brouillon ; un retour en brouillon se lit de même", async () => {
  const cheval = [...jobCi("qualite", 1, 1, h("09:58"), h("10:05")), ...jobCi("test-db", 1, 2, h("10:01"), h("10:10"))];
  assert.deepEqual(await resume(cheval, { evenements: SORTIE }), [[true, "succes", 2]]);
  const evenements = [...SORTIE, evenement("convert_to_draft", h("11:00")), evenement("ready_for_review", h("12:00"))];
  const trois = [...jobCi("qualite", 1, 1, h("10:30"), h("10:40")), ...jobCi("qualite", 2, 2, h("11:30"), h("11:40")), ...jobCi("qualite", 3, 3, h("12:30"), h("12:40"))];
  assert.deepEqual(await resume(trois, { evenements }), [[true, "succes", 1], [false, "succes", 2]]);
});

test("CircleCI : une relance sur le même sommet reste un seul run, au résultat du dernier essai de chaque job", async () => {
  const depot = surCircleci([...jobCi("qualite", 1, 1, h("10:00"), h("10:05"), "failure"), ...jobCi("test-db", 1, 2, h("10:00"), h("10:08")), ...jobCi("qualite", 2, 3, h("11:00"), h("11:05"))]);
  const [relance, ...reste] = (await lire(depot)).prs[0].runs;
  assert.equal(reste.length, 0);
  assert.deepEqual([relance.etat, relance.executions.length, relance.fin - relance.debut], ["succes", 3, 65 * 60_000]);
  // Deux workflows du même push : le succès du dernier ne cache pas l'échec de l'autre.
  assert.deepEqual(await resume([...jobCi("qualite", 1, 1, h("10:00"), h("10:05"), "failure"), ...jobCi("titre", 2, 2, h("10:01"), h("10:02"))]), [[false, "echec", 2]]);
});

test("CircleCI : annulation dite par la description, job en attente", async () => {
  assert.deepEqual(await resume(jobCi("qualite", 1, 1, h("10:00"), h("10:05"), "failure", { description: "Your CircleCI tests were canceled" })), [[false, "annule", 1]]);
  assert.deepEqual(await resume([statut("qualite", 1, 1, "pending", h("10:00"))]), [[false, "en-cours", 1]]);
});

// Un job que CircleCI refuse sans le démarrer (crédits épuisés) : un seul statut `failure`, sans aucun `pending`.
const refus = (nom, w, j, heure) => statut(nom, w, j, "failure", heure);

test("CircleCI : un run dont aucun job n'a démarré n'est pas complet ; il s'écrit à part et la sortie le signale", async () => {
  const depot = {
    contenus: CIRCLECI,
    prs: [pr(1), pr(2)],
    statuts: { tete1: [refus("perimetre", 1, 1, h("10:00")), refus("qualite", 1, 2, h("10:00"))], tete2: jobCi("qualite", 2, 3, h("10:00"), h("10:20")) },
  };
  const i = await lecture(depot);
  assert.equal(i.attente.valeur, 1200);
  assert.equal(i.ciParPr.valeur, 0.5);
  assert.deepEqual(i.tauxEchec.valeur, [{ nom: "qualite", echecs: 0, executions: 1, taux: 0 }]);
  const t = await texte(depot);
  assert.match(t, /Lu : 2 PR fusionnées, 2 runs de PR, dont 1 complets/);
  assert.match(t, /\nRefusés sans démarrer : 1 run\(s\), dont 0 en partie, sur 1 PR\. Leurs PR n'ont pas été vérifiées par ces runs \(crédits ou quota épuisés, le plus souvent\)\.\n/);
  assert.doesNotMatch(await texte({ ...depot, prs: [pr(2)] }), /Refusés/);
  const seuls = await lecture({ ...depot, prs: [pr(1)] });
  assert.equal(seuls.ciParPr.valeur, 0);
  assert.equal(seuls.attente.inconnu, "aucune donnée sur la période");
});

test("CircleCI : un run où un job est refusé après d'autres jobs joués n'est pas complet, et se dit « en partie »", async () => {
  const depot = surCircleci([...jobCi("qualite", 1, 1, h("10:00"), h("10:05")), refus("test-db", 1, 2, h("10:05"))]);
  assert.equal((await lecture(depot)).ciParPr.valeur, 0);
  assert.match(await texte(depot), /Refusés sans démarrer : 1 run\(s\), dont 1 en partie, sur 1 PR/);
  assert.deepEqual((await complete(depot)).parts.valeur, [{ nom: "qualite", secondes: 300, part: 1 }], "le temps joué reste compté");
});

test("CircleCI : un run refusé puis relancé est complet, et son attente part du workflow qui a démarré", async () => {
  const depot = surCircleci([refus("qualite", 1, 1, h("10:00")), ...jobCi("qualite", 2, 2, h("15:00"), h("15:05"))]);
  const i = await lecture(depot);
  assert.deepEqual([i.ciParPr.valeur, i.attente.valeur], [1, 300]);
  assert.deepEqual(i.tauxEchec.valeur, [{ nom: "qualite", echecs: 0, executions: 1, taux: 0 }]);
});

test("CircleCI : un refus avant la fusion, relancé après, reste signalé ; ce qui part après la fusion ne compte pas", async () => {
  const depot = surCircleci([refus("qualite", 1, 1, h("10:00")), ...jobCi("qualite", 2, 2, h("21:00"), h("21:05"))]);
  assert.equal((await lecture(depot)).ciParPr.valeur, 0);
  const t = await texte(depot);
  assert.match(t, /Refusés sans démarrer : 1 run/);
  assert.match(t, /PR sans aucun run : 0 ; PR sans run complet : 1/);
});

test("GitHub Actions : `startup_failure`, ou un job en échec sans aucune étape, est un run refusé, tout ou partie", async () => {
  const sansEtape = (nom) => job(nom, h("10:00"), h("10:00"), "failure", { steps: [] });
  const joue = (nom, conclusion) => job(nom, h("10:00"), h("10:10"), conclusion, { steps: [{ name: "test" }] });
  const compte = async (r) => {
    const depot = { prs: [pr(1, { runs: [r, simple(h("12:00"), h("12:10"))] })] };
    const m = /Refusés sans démarrer : (\d+) run\(s\), dont (\d+) en partie/.exec(await texte(depot));
    return [(await lecture(depot)).ciParPr.valeur, m ? [Number(m[1]), Number(m[2])] : null];
  };
  assert.deepEqual(await compte(run(h("10:00"), "startup_failure", [])), [1, [1, 0]]);
  assert.deepEqual(await compte(run(h("10:00"), "failure", [sansEtape("qualite"), sansEtape("test-db")])), [1, [1, 0]]);
  assert.deepEqual(await compte(run(h("10:00"), "failure", [joue("qualite", "success"), sansEtape("test-db")])), [1, [1, 1]]);
  assert.deepEqual(await compte(run(h("10:00"), "failure", [joue("qualite", "failure")])), [2, null], "un vrai échec reste un run complet");
  const relance = run(h("10:00"), "success", [sansEtape("qualite"), job("qualite", h("11:00"), h("11:10"), "success", { run_attempt: 2, steps: [{ name: "test" }] })], { run_attempt: 2 });
  assert.deepEqual(await compte(relance), [2, null], "un refus relancé avec succès");
});

test("CircleCI : une adresse d'une autre forme, ou un début introuvable, rend « inconnu »", async () => {
  const bons = jobCi("qualite", 1, 1, h("10:00"), h("10:05"));
  for (const mauvais of [
    statut("test-db", 1, 2, "success", h("10:06"), { target_url: "https://circleci.com/gh/maj/jouet/12" }),
    statut("test-db", 1, 2, "success", h("10:06"), { target_url: null }),
    statut("test-db", 2, 2, "success", h("10:06")),
  ]) {
    const i = await lecture(surCircleci([...bons, mauvais]));
    assert.match(i.attente.inconnu, /non lu : runs/);
    assert.match(i.ciParPr.inconnu, /non lu : runs/);
  }
});

test("CircleCI : les runs commencés avant l'ouverture de la PR ne comptent pas, même finis après", async () => {
  const avant = [...jobCi("qualite", 1, 1, h("07:00"), h("07:10")), ...jobCi("qualite", 2, 2, h("07:55"), h("08:10")), ...jobCi("qualite", 3, 3, h("09:00"), h("09:10"))];
  assert.deepEqual(await resume(avant), [[false, "succes", 1]]);
  const ancienne = statut("qualite", 9, 9, "success", h("07:00"), { target_url: "https://circleci.com/gh/maj/jouet/1" });
  assert.deepEqual(await resume([ancienne, ...avant]), [[false, "succes", 1]]);
});

test("CircleCI : les sommets d'une PR qui en contient d'autres sont ceux de sa branche, premiers parents ; un push forcé rend « inconnu »", async () => {
  const commits = [
    { sha: "sous", parents: [{ sha: "base" }] },
    { sha: "s1", parents: [{ sha: "base" }] },
    { sha: "tete1", parents: [{ sha: "s1" }, { sha: "sous" }] },
  ];
  const un = (heure) => jobCi("qualite", Number(heure), Number(heure), h(`${heure}:00`), h(`${heure}:05`));
  const depot = {
    contenus: CIRCLECI,
    prs: [pr(1, { commits })],
    statuts: { sous: un("09"), s1: un("10"), tete1: un("11") },
  };
  assert.deepEqual((await lire(depot)).prs[0].runs.map((r) => r.sommet).sort(), ["s1", "tete1"]);
  depot.prs[0].evenements = [evenement("head_ref_force_pushed", h("10:00"), { commit_id: "tete1" })];
  assert.match((await lecture(depot)).ciParPr.inconnu, /non lu : runs/);
});

// ─── Lectures en échec ──────────────────────────────────────────────────────────────────────────────────────────────

test("une réponse illisible rend « inconnu » chaque indicateur qui en dépend, et la sortie dit ce qui n'a pas été lu", async () => {
  const depot = (pannes, plus) => ({ prs: [1, 2].map((n) => pr(n, { runs: [simple(h("10:00"), h("10:10"), "success", { head_sha: `tete${n}` })] })), pannes, ...plus });
  const inconnus = (i) => Object.entries(i).filter(([, m]) => m.inconnu).map(([nom]) => nom);
  assert.deepEqual(inconnus(await lecture(depot([]))), []);
  assert.deepEqual(inconnus(await lecture(depot([/^\/pulls$/]))), ["prSansRun", "attente", "ciParPr", "tauxEchec"]);
  assert.deepEqual(inconnus(await lecture(depot([/issues\/2\/events/]))), ["prSansRun", "attente", "ciParPr", "tauxEchec"]);
  assert.deepEqual(inconnus(await lecture(depot([/workflows\/ci\.yml\/runs/]))), ["prSansRun", "attente", "ciParPr", "tauxEchec"]);
  assert.deepEqual(inconnus(await lecture(depot([/\/jobs$/]))), ["attente", "tauxEchec"]);
  assert.deepEqual(inconnus(await lecture(depot([], { total: 1500 }))), ["prSansRun", "attente", "ciParPr", "tauxEchec"], "une liste coupée par GitHub");
  const json = { contenus: { ".github/workflows/ci.yml": enBase64("name: CI"), "scripts/chemins-documentation.json": enBase64('{"prefixes":["docs/"]}') } };
  assert.deepEqual(inconnus(await complete(depot([], json))), []);
  assert.deepEqual(inconnus(await complete(depot([/pulls\/2\/files/], json))), ["documentationSeule"]);
  assert.deepEqual(inconnus(await complete(depot([/pulls\/2\/commits/], json))), ["misesAJour"]);
  assert.deepEqual(inconnus(await complete(depot([/\/jobs$/], json))), ["durees", "parts"]);
  const t = await texte(depot([/\/jobs$/]));
  assert.match(t, /Non lu, jobs des runs : 2 lecture\(s\) en échec\n {2}repos\/maj\/jouet\/actions\/runs\/\d+\/jobs\?filter=all&per_page=100&page=1 : gh: Server Error/);
  assert.match(t, /Attente, médiane des runs complets : inconnu \(non lu : jobs des runs\)/);
  assert.match(t, /CI complètes par PR, en moyenne : 1\n/);
  const enEchec = { prs: [pr(1, { runs: [simple(h("10:00"), h("10:10"), "failure")] })], pannes: [/\/jobs$/] };
  assert.ok((await lecture(enEchec)).ciParPr.inconnu, "sans ses jobs, un échec ne se distingue pas d'un refus");
  assert.equal((await complete(enEchec)).annules.valeur, 0, "un refus ne change pas le nombre de runs annulés");
  enEchec.prs[0].evenements = [evenement("ready_for_review", h("12:00"))];
  assert.equal(indicateursDeLecture(await lire(enEchec, { complete: true })).ciParPr.valeur, 0, "un run de brouillon n'en dépend pas");
  assert.match(await texte(depot([/workflows\/ci\.yml\/runs/])), /PR sans aucun run : inconnu \(non lu : runs\)/);
});

test("aucun run lu alors que des PR le sont : tout est « inconnu », et la sortie cite --workflow et les workflows de pull_request", async () => {
  const lances = [".github/workflows/pr.yml@refs/heads/b1", ".github/workflows/pr.yml", ".github/workflows/ci.yml", "dynamic/analyse"].map((path) => ({ path }));
  const t = await texte({ prs: [pr(1), pr(2)], lances });
  assert.match(t, /aucun run de \.github\/workflows\/ci\.yml sur les PR lues.*donner le sien par --workflow\. Lancés par pull_request : \.github\/workflows\/pr\.yml\n/);
  assert.match(t, /CI complètes par PR, en moyenne : inconnu/);
  assert.match(t, /\nseuil non comparé, indicateur inconnu : attente, CI complètes par PR, taux d'échec\n$/);
  assert.doesNotMatch(t, /aucun seuil dépassé/);
  assert.match(await texte({ prs: [pr(1)], pannes: [/^\/actions\/runs$/] }), /Lancés par pull_request : liste illisible/);
  for (const complete of [false, true]) {
    const gh = fauxGh({ prs: [pr(1), pr(2)], lances });
    const sortie = await texte({}, { gh, complete });
    assert.deepEqual(appelsSurPr(gh), [], "aucun appel ne porte sur une PR");
    assert.doesNotMatch(sortie, /échantillon/);
    assert.match(sortie, /Lancés par pull_request : \.github\/workflows\/pr\.yml\n/);
  }
  const rien = await complete({ prs: [pr(1)] });
  for (const [nom, m] of Object.entries(rien)) assert.equal(m.inconnu, "non lu : runs", nom);
  assert.ok((await lecture({ contenus: CIRCLECI, prs: [pr(1)] })).ciParPr.inconnu);
  const lu = { contenus: { ".github/workflows/pr.yml": enBase64("name: PR") }, prs: [pr(1, { runs: [simple(h("10:00"), h("10:10"), "success", { path: ".github/workflows/pr.yml" })] })] };
  assert.equal((await lecture(lu, { workflow: ".github/workflows/pr.yml" })).ciParPr.valeur, 1);
});

test("aucune PR fusionnée : les indicateurs sont inconnus, jamais zéro", async () => {
  const gh = fauxGh({ prs: [] });
  const i = await lecture({}, { gh });
  assert.deepEqual(gh.appels.filter((a) => /\/runs/.test(a[3])), []);
  for (const m of [i.attente, i.ciParPr, i.tauxEchec]) assert.equal(m.inconnu, "aucune donnée sur la période");
});

test("aucune CI, ou deux : le script demande --ci au lieu de choisir", async () => {
  await assert.rejects(lire({ contenus: {} }), /aucune CI trouvée/);
  const deux = { ...CIRCLECI, ".github/workflows/ci.yml": enBase64("name: CI") };
  await assert.rejects(lire({ contenus: deux }), /deux CI trouvées/);
  assert.equal((await lire({ contenus: deux }, { ci: "actions" })).ci, "actions");
});

// ─── Workflow sans run ──────────────────────────────────────────────────────────────────────────────────────────────

test("un workflow qui a des runs, ou un total illisible, sans run sur les PR lues : « inconnu », aucun autre workflow cité ni lu", async () => {
  const autre = simple(h("10:00"), h("10:10"), "success", { head_repository: { full_name: "autre/jouet" } });
  for (const depot of [{ prs: [pr(1, { runs: [autre] })] }, { prs: [pr(1)], total: "?" }]) {
    const gh = fauxGh({ ...depot, lances: [{ path: ".github/workflows/pr.yml" }] });
    const sortie = await texte({}, { gh });
    assert.match(sortie, /\n {2}aucun run de \.github\/workflows\/ci\.yml sur les PR lues\n/);
    assert.doesNotMatch(sortie, /pr\.yml|--workflow|échantillon/);
    assert.match(sortie, /CI complètes par PR, en moyenne : inconnu \(non lu : runs\)/);
    assert.ok(appelsSurPr(gh).length > 0);
    assert.deepEqual(gh.appels.filter((a) => a[3].includes("/actions/runs?")), []);
  }
});

test("un run créé avant la période, d'une PR fusionnée pendant : la lecture a lieu", async () => {
  const ancien = simple(h("09:00", "01"), h("09:10", "01"));
  const depot = { prs: [pr(1, { created_at: h("08:00", "01"), runs: [ancien] })] };
  assert.equal((await lecture(depot)).ciParPr.valeur, 1);
});

test("l'appel qui cherche les runs échoue : la lecture continue, et la prévision s'écrit « au moins »", async () => {
  // Les deux premiers appels aux runs du workflow échouent : celui qui cherche les runs, et sa relance.
  let essais = 0;
  const echec = (c) => (c.endsWith("/workflows/ci.yml/runs") && (essais += 1) <= 2 ? "gh: Server Error (HTTP 502)" : null);
  const { lignes, lu } = await annonces({ ...deux(3), echec });
  assert.match(lignes[0], /^3 PR fusionnées à lire ; appels prévus pour les lire : au moins 6 ;/);
  assert.equal(indicateursDeLecture(lu).ciParPr.valeur, 1);
});

// ─── Plafond et échantillon ─────────────────────────────────────────────────────────────────────────────────────────

test("plafond : 1 000 ou --appels, même avec un reste de 14 000 ; la moitié du reste quand elle est plus basse", async () => {
  const plafond = async (plus, options) => Number(/plafond : (\d+) appels/.exec((await annonces({ ...deux(1), ...plus }, options)).lignes[0])[1]);
  assert.equal(await plafond({ limite: 14000 }), 1000);
  assert.equal(await plafond({ limite: 14000 }, { appels: 50 }), 50);
  assert.equal(await plafond({ limite: 15 }), 7);
  assert.equal(await plafond({ limite: 1 }), 1);
  assert.equal(await plafond({ limite: 15 }, { appels: 5 }), 5);
  assert.deepEqual(lireArguments(["lecture", "--appels", "1"]), { complete: false, appels: 1 });
  for (const mauvais of ["0", "-1", "1.5", "1e3", "dix"]) assert.throws(() => lireArguments(["lecture", "--appels", mauvais]), /--appels/, mauvais);
});

test("rate_limit illisible ou refusé : 1 000 appels au plus, et la lecture continue ; reste à zéro : aucune lecture", async () => {
  for (const limite of [undefined, "gh: API rate limit exceeded for user ID 1. (HTTP 403)", "gh: Server Error (HTTP 502)"]) {
    const { lignes, lu } = await annonces({ ...deux(2), limite });
    assert.match(lignes[0], /plafond : 1000 appels$/);
    assert.equal(lu.prs.length, 2);
  }
  const gh = fauxGh({ ...deux(2), limite: 0 });
  await assert.rejects(lire({}, { gh }), /il ne reste aucun appel, remise à zéro à 2026-12-11 13:14:15 UTC/);
  assert.deepEqual(gh.appels.map((a) => a[3]), ["rate_limit"]);
});

test("l'annonce précède le premier appel sur une PR ; elle donne les PR, les appels prévus et le plafond", async () => {
  const gh = fauxGh({ ...deux(3), limite: 14000 });
  const lignes = [];
  await lire({}, { gh, annoncer: (l) => lignes.push(l, appelsSurPr(gh).length) });
  assert.deepEqual(lignes, ["3 PR fusionnées à lire ; appels prévus pour les lire : 9 ; plafond : 1000 appels", 0]);
  assert.match((await annonces({ ...deux(3), limite: 100 })).lignes[0], /plafond : 50 appels \(moitié du reste, 100, lu, non garanti\)$/);
  const circle = () => surCircleci(jobCi("qualite", 1, 1, h("10:00"), h("10:05")));
  assert.match((await annonces(circle())).lignes[0], /: au moins 3 ;/);
  assert.match((await annonces(circle(), { complete: true })).lignes[0], /: au moins 5 ;/);
});

test("le nombre d'appels annoncé est celui du relevé sur les PR, en lecture et en complete", async () => {
  for (const complete of [false, true]) {
    const gh = fauxGh(deux(4));
    const lignes = [];
    await lire({}, { gh, complete, annoncer: (l) => lignes.push(l) });
    assert.equal(Number(/les lire : (\d+) ;/.exec(lignes[0])[1]), appelsSurPr(gh).length);
  }
});

test("les relances et les lectures hors PR comptent dans le plafond, et précèdent toutes la première PR", async () => {
  for (const complete of [false, true]) {
    let pannes = 0;
    const depot = { ...deux(3), echec: (c) => (c === "/pulls" && pannes++ === 0 ? "gh: Server Error (HTTP 502)" : null) };
    const entier = fauxGh({ ...deux(3) });
    await lire({}, { gh: entier, complete });
    const horsPr = entier.appels.length - 1 - appelsSurPr(entier).length;
    // Le plafond vaut les lectures hors PR plus la relance : sans elle, une PR serait commencée.
    const gh = fauxGh(depot);
    const lu = await lire({}, { gh, complete, appels: horsPr + 1 });
    assert.equal(lu.prs.length, 0);
    assert.equal(gh.appels.length - 1, horsPr + 1);
    const tout = fauxGh(deux(3));
    await lire({}, { gh: tout, complete });
    const premier = tout.appels.findIndex((a) => SUR_PR.test(a[3]));
    assert.ok(tout.appels.slice(premier).every((a) => SUR_PR.test(a[3])), "aucune lecture hors PR après la première PR");
    // Au-delà du plafond, ces lectures se font en entier.
    const court = fauxGh(deux(3));
    await lire({}, { gh: court, complete, appels: 1 });
    assert.equal(court.appels.length - 1, horsPr);
  }
});

test("--appels 1 : aucune PR lue, chaque indicateur est « inconnu », aucun compte à zéro", async () => {
  for (const complete of [false, true]) {
    const lu = await lire(deux(3), { complete, appels: 1 });
    for (const m of Object.values({ ...indicateursDeLecture(lu), ...(complete ? indicateursComplets(lu) : {}) })) assert.equal(m.inconnu, "aucune PR lue");
    const sortie = rapport({ depot: DEPOT, bornes: BORNES, lu, complete });
    assert.match(sortie, /\nLu : aucune PR\n/);
    assert.match(sortie, /échantillon : 0 PR sur 3/);
    assert.doesNotMatch(sortie, /: 0\b(?! PR sur)|aucun seuil dépassé|à lancer/);
  }
});

test("au plafond : chaque PR commencée est lue en entier, aucune autre ne l'est, et les indicateurs sont ceux de ces PR", async () => {
  const n = 40;
  const actions = () => deux(n);
  const circle = () => ({
    contenus: CIRCLECI,
    prs: Array.from({ length: n }, (_, i) => pr(i + 1)),
    statuts: Object.fromEntries(Array.from({ length: n }, (_, i) => [`tete${i + 1}`, jobCi("qualite", i + 1, i + 1, h("10:00"), h("10:05"))])),
  });
  for (const fabrique of [actions, circle]) {
    const gh = fauxGh(fabrique());
    const lu = await lire({}, { gh, complete: true, appels: 30 });
    assert.ok(lu.prs.length > 0 && lu.prs.length < n, `${lu.prs.length} PR`);
    assert.equal(lu.total, n);
    const lues = lu.prs.map((p) => p.numero);
    const touchees = new Set(appelsSurPr(gh).flatMap((a) => numeroDe(a[3], gh.depot)));
    assert.deepEqual([...touchees].sort((a, b) => a - b), lues);
    for (const p of lu.prs) assert.deepEqual([p.runs.length, p.fichiers.length, p.runs[0].executions.length], [1, 1, 1], `PR #${p.numero}`);
    assert.equal(indicateursDeLecture(lu).ciParPr.valeur, 1);
    assert.equal(indicateursComplets(lu).documentationSeule.inconnu, "aucune donnée sur la période");
  }
});

test("les PR se commencent dans l'ordre de leur empreinte, le même d'une lecture à l'autre", async () => {
  const numeros = Array.from({ length: 12 }, (_, i) => i + 1);
  const empreinte = (n) => createHash("sha256").update(`${DEPOT}#${n}`).digest("hex");
  const attendu = [...numeros].sort((a, b) => empreinte(a).localeCompare(empreinte(b)));
  assert.notDeepEqual(attendu, numeros);
  assert.notDeepEqual(attendu, [...numeros].reverse());
  for (let fois = 0; fois < 2; fois += 1) {
    const gh = fauxGh(deux(12));
    await lire({}, { gh });
    assert.deepEqual(gh.appels.flatMap((a) => /\/issues\/(\d+)\/events/.exec(a[3])?.[1] ?? []).map(Number), attendu);
  }
});

test("la taille de l'échantillon est écrite en tête, sur chaque indicateur et sur le signal ; absente d'une lecture entière", async () => {
  const depot = () => deux(20, "10:40");
  for (const complete of [false, true]) {
    const lu = await lire(depot(), { complete, appels: 20 });
    const taille = `échantillon : ${lu.prs.length} PR sur 20`;
    const sortie = rapport({ depot: DEPOT, bornes: BORNES, lu, complete });
    assert.ok(sortie.split("\n")[1].includes(taille), "en tête");
    const titres = ["PR sans aucun run", "Attente, médiane", "CI complètes par PR, en", "Taux d'échec", ...(complete ? ["Durée des", "Part du temps", "Runs annulés", "Runs qui suivent", "PR de documentation", "Runs d'après fusion"] : ["analyse complète à lancer : attente"])];
    for (const titre of titres) assert.ok(sortie.split("\n").find((l) => l.startsWith(titre))?.includes(`(${taille})`), titre);
    assert.doesNotMatch(await texte(depot(), { complete }), /échantillon/);
  }
});

// ─── Limite atteinte ────────────────────────────────────────────────────────────────────────────────────────────────

const REFUS = "gh: API rate limit exceeded for user ID 1. (HTTP 403)";

test("un 429 pour limite atteinte arrête de même ; un 502 et un 403 d'une autre cause sont rejoués une fois", async () => {
  const essais = async (stderr) => {
    const gh = fauxGh({ ...deux(1), echec: (c) => (c === "/pulls" ? stderr : null) });
    const erreur = await lire({}, { gh }).then(() => null, (e) => e);
    return [gh.appels.filter((a) => a[3].includes("/pulls?")).length, erreur?.message ?? null];
  };
  const [n, message] = await essais("gh: You have exceeded a secondary rate limit. (HTTP 429)");
  assert.equal(n, 1);
  assert.match(message, /secondary rate limit/);
  assert.deepEqual(await essais("gh: Server Error (HTTP 502)"), [2, null]);
  assert.deepEqual(await essais("gh: Resource not accessible by integration (HTTP 403)"), [2, null]);
});

test("après un refus sur une PR, les PR en cours ne lancent plus aucun appel", async () => {
  const gh = fauxGh({ ...deux(3), echec: (c) => (c === "/issues/1/events" ? REFUS : null) });
  await assert.rejects(lire({}, { gh }), /API rate limit exceeded/);
  await new Promise((suite) => setImmediate(suite));
  const depuis = gh.appels.findIndex((a) => a[3].includes("/issues/1/events"));
  const apres = gh.appels.slice(depuis + 1).filter((a) => !a[3].includes("/events"));
  assert.deepEqual(apres, []);
});

test("limite atteinte, en ligne de commande : un seul essai, plus aucun appel, sortie 2, aucun rapport ni heure", (t) => {
  const dossier = mkdtempSync(join(tmpdir(), "analyse-ci-"));
  t.after(() => rmSync(dossier, { recursive: true, force: true }));
  const env = { ...process.env, PATH: `${dossier}${delimiter}${dirname(process.execPath)}` };
  // `refuse` : l'expression des adresses refusées.
  const jouer = (refuse, reste = 14000) => {
    const journal = join(dossier, "appels.txt");
    rmSync(journal, { force: true });
    writeFileSync(
      join(dossier, "gh"),
      `#!${process.execPath}
const a = process.argv.at(-1);
require("node:fs").appendFileSync(${JSON.stringify(journal)}, a + "\\n");
if (a === "rate_limit") { console.log('{"resources":{"core":{"remaining":${reste},"reset":1798675200}}}'); process.exit(0); }
if (${refuse}.test(a)) { console.error(${JSON.stringify(REFUS)}); process.exit(1); }
const merged_at = new Date().toISOString();
if (/\\/pulls\\?/.test(a)) console.log(JSON.stringify([1, 2, 3].map((n) => ({ number: n, draft: false, created_at: merged_at, merged_at, merge_commit_sha: "f", head: { ref: "b" + n, sha: "t", repo: null } }))));
else if (/\\/runs\\?/.test(a)) console.log('{"total_count":1,"workflow_runs":[]}');
else if (/contents.*ci\\.yml/.test(a)) console.log("{}");
else if (/contents/.test(a)) { console.error("gh: Not Found (HTTP 404)"); process.exit(1); }
else console.log("[]");
`,
    );
    chmodSync(join(dossier, "gh"), 0o755);
    const r = spawnSync(process.execPath, [SCRIPT, "lecture", "--depot", DEPOT], { encoding: "utf8", env });
    assert.equal(r.status, 2, r.stderr);
    assert.equal(r.stdout, "");
    if (reste === 0) assert.match(r.stderr, /il ne reste aucun appel, remise à zéro à 2026-12-31 00:00:00 UTC/);
    else {
      assert.match(r.stderr, /Refus : repos\/maj\/jouet\/.*API rate limit exceeded for user ID 1/);
      assert.doesNotMatch(r.stderr, /remise à zéro|UTC/);
    }
    return readFileSync(journal, "utf8").trim().split("\n");
  };
  assert.equal(jouer("/repos/").length, 2, "rate_limit, puis un seul essai");
  assert.deepEqual(jouer("/repos/", 0), ["rate_limit"]);
  const appels = jouer("/events/");
  const refuses = appels.filter((a) => a.includes("/events"));
  assert.equal(new Set(refuses).size, refuses.length, "aucun appel refusé n'est rejoué");
  assert.ok(appels.slice(appels.indexOf(refuses[0])).every((a) => a.includes("/events")), "aucun appel neuf après le refus");
});

// ─── Seuils ─────────────────────────────────────────────────────────────────────────────────────────────────────────

const ACTIONS = { ".github/workflows/ci.yml": enBase64("name: CI") };
const contrat = (contenu) => ({ ...ACTIONS, ".claude/chaine.json": enBase64(typeof contenu === "string" ? contenu : JSON.stringify(contenu)) });
const propres = (seuils) => contrat({ equipe: 1, analyseCi: { seuils } });

test("seuils communs : ceux que le produit a validés le 2026-12-27", () => {
  assert.deepEqual({ ...SEUILS }, { attenteMinutes: 15, ciParPr: 2, tauxEchecPourcent: 10 });
});

test("seuils communs : atteints, rien ; dépassés, l'indicateur est nommé ; inconnus, rien", () => {
  const i = (attente, ciParPr, echecs, executions) => ({ attente: { valeur: attente }, ciParPr: { valeur: ciParPr }, tauxEchec: { valeur: [{ nom: "qualite", echecs, executions }] } });
  assert.deepEqual(signaux(i(900, 2, 1, 10)), []);
  assert.deepEqual(signaux(i(901, 2.01, 2, 10)), ["attente", "CI complètes par PR", "taux d'échec de qualite"]);
  assert.deepEqual(signaux(i(0, 0, 9, 9)), [], "moins de 10 exécutions");
  assert.deepEqual(signaux(i(0, 0, 7, 100), { ...SEUILS, tauxEchecPourcent: 7 }), [], "7 sur 100 ne dépasse pas 7 %, sans arrondi");
  const inconnu = { inconnu: "non lu" };
  assert.deepEqual(signaux({ attente: inconnu, ciParPr: inconnu, tauxEchec: inconnu }), []);
});

test("la sortie dit le signal, les seuils comparés et leur origine", async () => {
  const depot = (fin) => ({ prs: [pr(1, { runs: [simple(h("10:00"), h(fin))] })] });
  const communs = /\nSeuils comparés : attente 15 min \(commun\) ; CI complètes par PR 2 \(commun\) ; taux d'échec 10 % \(commun\), pour un contrôle joué au moins 10 fois\n/;
  assert.match(await texte(depot("10:15")), communs);
  assert.match(await texte(depot("10:15")), /\naucun seuil dépassé\n$/);
  assert.match(await texte(depot("10:16")), /\nanalyse complète à lancer : attente\n$/);
  assert.match(await texte({ ...depot("10:15"), contenus: contrat({ equipe: 1 }) }), communs, "contrat sans la clé");
  assert.doesNotMatch(await texte(depot("10:16"), { complete: true }), /Seuils comparés|à lancer/);
});

test("seuil propre à un projet : il remplace le seuil commun, les autres restent communs", async () => {
  const depot = { prs: [pr(1, { runs: [simple(h("10:00"), h("10:40"))] })] };
  const t = await texte({ ...depot, contenus: propres({ attenteMinutes: 40 }) });
  assert.match(t, /attente 40 min \(propre au projet\) ; CI complètes par PR 2 \(commun\) ; taux d'échec 10 % \(commun\)/);
  assert.match(t, /\naucun seuil dépassé\n$/);
  assert.match(await texte({ ...depot, contenus: propres({ attenteMinutes: 39.5 }) }), /à lancer : attente\n$/);
  assert.match(await texte({ ...depot, contenus: propres({ attenteMinutes: 40, ciParPr: 0.5, tauxEchecPourcent: 100 }) }), /à lancer : CI complètes par PR\n$/);
});

test("seuil propre mal formé, clé inconnue ou contrat illisible : une erreur dite, aucun seuil comparé", async () => {
  const depot = { prs: [pr(1, { runs: [simple(h("10:00"), h("10:40"))] })] };
  const refus = async (contenus, motif, pannes) => {
    const t = await texte({ ...depot, contenus, pannes });
    assert.match(t, motif);
    assert.match(t, /\nerreur, aucun seuil comparé : [^\n]+\n$/);
    assert.match(t, /Attente, médiane des runs complets : 2 400 s/, "les indicateurs restent");
  };
  for (const v of ["40", null, 0, -1, true]) await refus(propres({ attenteMinutes: v }), /analyseCi\.seuils\.attenteMinutes : .+ n'est pas un nombre positif/);
  await refus(propres({ tauxEchecPourcent: 101 }), /tauxEchecPourcent : 101 n'est pas un pourcentage/);
  await refus(propres({ attente: 40 }), /analyseCi\.seuils\.attente : clé inconnue ; connues : attenteMinutes, ciParPr, tauxEchecPourcent/);
  await refus(contrat({ analyseCi: { seuils: {}, seuil: 1 } }), /analyseCi\.seuil : clé inconnue/);
  for (const mauvais of [null, [], {}, { seuils: 3 }, { seuils: null }]) await refus(contrat({ analyseCi: mauvais }), /`analyseCi` attend un objet `seuils`/);
  for (const mauvais of ["{", "[]", "null"]) await refus(contrat(mauvais), /chaine\.json : JSON illisible/);
  await refus(ACTIONS, /contents\/\.claude\/chaine\.json : gh: Server Error/, [/chaine\.json$/]);
});

// ─── Lecture seule ──────────────────────────────────────────────────────────────────────────────────────────────────

test("lecture seule : le script joué en ligne de commande n'appelle gh que par `api --method GET`, sans champ ni corps", (t) => {
  const dossier = mkdtempSync(join(tmpdir(), "analyse-ci-"));
  t.after(() => rmSync(dossier, { recursive: true, force: true }));
  const journal = join(dossier, "appels.txt");
  writeFileSync(
    join(dossier, "gh"),
    `#!${process.execPath}
const args = process.argv.slice(2);
require("node:fs").appendFileSync(${JSON.stringify(journal)}, JSON.stringify(args) + "\\n");
const a = args.at(-1);
if (/circleci|chemins-documentation|bancs|chaine/.test(a)) { console.error("gh: Not Found (HTTP 404)"); process.exit(1); }
const merged_at = new Date().toISOString();
if (/\\/pulls\\?/.test(a)) console.log(JSON.stringify([{ number: 1, draft: false, created_at: merged_at, merged_at, merge_commit_sha: "f", head: { ref: "b", sha: "t", repo: null } }]));
else if (/\\/runs\\?/.test(a)) console.log('{"total_count":1,"workflow_runs":[]}');
else console.log(/contents/.test(a) ? "{}" : "[]");
`,
  );
  chmodSync(join(dossier, "gh"), 0o755);
  const env = { ...process.env, PATH: `${dossier}${delimiter}${dirname(process.execPath)}` };
  for (const commande of ["lecture", "complete"]) {
    const r = spawnSync(process.execPath, [SCRIPT, commande, "--depot", DEPOT], { encoding: "utf8", env });
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /Lu : 1 PR fusionnées, 0 runs/);
  }
  const appels = readFileSync(journal, "utf8").trim().split("\n").map((l) => JSON.parse(l));
  assert.ok(appels.length > 8);
  for (const a of appels) assert.ok(a.length === 4 && a.slice(0, 3).join(" ") === "api --method GET" && (a[3] === "rate_limit" || a[3].startsWith(`repos/${DEPOT}/`)), a.join(" "));
  assert.equal(spawnSync(process.execPath, [SCRIPT, "ecrire"], { encoding: "utf8", env }).status, 2);
});
