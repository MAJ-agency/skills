// Le circuit des brouillons (décision du produit du 2026-12-08, P-79) : une PR reste en brouillon jusqu'à sa
// validation ; la boucle écrit `[#n] À SORTIR DU BROUILLON` pour l'agent capitaine, qui fait le geste. Une PR vers
// develop : chacune ; une sous-PR : une par sujet à la fois, aucune tant que le sujet a une sous-PR en route, sinon la
// première validée. Un vert posé avant la sortie du brouillon (le brouillon s'arrête vert sans rien vérifier) n'est
// jamais lu comme une preuve. Avant de l'annoncer, la boucle met le brouillon à jour avec sa base quand elle l'exige
// (spec strategie-de-ci, règles 2 et 3 ; A-3). Dépôt jouet et faux `gh` du skill sujet : aucun réseau.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
// Posé dans un projet, depot-jouet.mjs est à côté (scripts/chaine/) ; dans le plugin, il est dans le skill sujet.
const { brancheAuCommitRecu, depotJouet, script: scriptDe } = await import(
  existsSync(new URL("./depot-jouet.mjs", import.meta.url))
    ? "./depot-jouet.mjs"
    : "../../sujet/scripts/depot-jouet.mjs"
);

const BOUCLE = scriptDe("fusionner", "boucle.sh");
const FILE = scriptDe("fusionner", "file.sh");
const PRE_CONTROLE = scriptDe("fusionner", "pre-controle.sh");
const valide = (date) => [{ event: "labeled", label: "à-fusionner", created_at: date }];
const aSortir = (n, base, date) => new RegExp(`^\\[#${n}\\] À SORTIR DU BROUILLON \\(${base.replace("/", "\\/")}, validée le ${date}\\) : l'agent capitaine la sort du brouillon \\(update_pull_request, draft: false\\)$`, "m");
const etatDe = (sortie, n) => sortie.split("\n").find((l) => l.startsWith(`${n}\t`))?.split("\t")[1];

// Les deux sources de l'exigence « branche à jour », par une réponse imposée au faux `gh` (`pannes`, rejouée sans fin).
const repond = (route, reponse) => [{ route, fois: 1000, ...reponse }];
const corps = (o) => ({ sortie: JSON.stringify(o), erreur: "", code: 0 });
const http = (message) => ({ erreur: `gh: ${message}` });
const regleChecks = (strict) => [
  { type: "deletion", ruleset_id: 42 },
  { type: "required_status_checks", ruleset_id: 42, parameters: { strict_required_status_checks_policy: strict, required_status_checks: [{ context: "qualite" }] } },
];
const DES_REGLES = "^rules/branches/develop";
const DE_LA_PROTECTION = "^branches/develop/protection$";
const RULESET = (strict) => repond(DES_REGLES, corps(regleChecks(strict)));
const NON_PROTEGEE = repond(DE_LA_PROTECTION, http("Branch not protected (HTTP 404)"));
const CLASSIQUE = (strict) => repond(DE_LA_PROTECTION, corps({ url: "x", required_status_checks: { strict, contexts: ["qualite"] } }));

// Le sujet `lot` porte trois brouillons validés (#91 d'abord, puis #90, puis #92) ; `autre` un brouillon validé (#93)
// et une sous-PR en route, hors brouillon, à la CI en cours (#94) ; deux PR vers develop en brouillon, validées (#95,
// #96) ; un brouillon empilé sur une autre PR (#97). Checks verts partout : le vert d'un brouillon ne prouve rien.
function circuit() {
  const d = depotJouet();
  const checks = {};
  const pulls = [];
  d.branche("sujet/lot", "origin/develop", { "docs/lot.md": "lot\n" }, "feat(lot): lot (#1)");
  d.branche("sujet/autre", "origin/develop", { "docs/autre.md": "autre\n" }, "feat(autre): lot (#2)");
  const sousPr = (n, sujet, champs) => {
    checks[d.branche(`feat/pr-${n}`, `origin/sujet/${sujet}`, { [`docs/pr-${n}.md`]: `${n}\n` })] = { qualite: "SUCCESS" };
    pulls.push({ number: n, title: `docs(${sujet}): pr ${n}`, head: `feat/pr-${n}`, base: `sujet/${sujet}`, labels: ["à-fusionner"], body: "## Revue de ticket\n\nRien de bloquant.\n", ...champs });
  };
  sousPr(90, "lot", { draft: true, evenements: valide("2026-12-08T10:05:00Z") });
  sousPr(91, "lot", { draft: true, evenements: valide("2026-12-08T10:01:00Z") });
  sousPr(92, "lot", { draft: true, evenements: valide("2026-12-08T10:09:00Z") });
  sousPr(93, "autre", { draft: true, evenements: valide("2026-12-08T09:00:00Z") });
  checks[d.branche("feat/pr-94", "origin/sujet/autre", { "docs/pr-94.md": "94\n" })] = { qualite: "IN_PROGRESS" };
  pulls.push({ number: 94, title: "docs(autre): pr 94", head: "feat/pr-94", base: "sujet/autre", labels: ["à-fusionner"], body: "" });
  for (const n of [95, 96]) {
    checks[d.branche(`feat/pr-${n}`, "origin/develop", { [`docs/pr-${n}.md`]: `${n}\n` })] = { qualite: "SUCCESS" };
    pulls.push({ number: n, title: `docs: pr ${n}`, head: `feat/pr-${n}`, base: "develop", labels: ["à-fusionner"], draft: true, evenements: valide(`2026-12-08T11:0${n - 95}:00Z`) });
  }
  checks[d.branche("feat/pr-97", "origin/feat/pr-95", { "docs/pr-97.md": "97\n" })] = { qualite: "SUCCESS" };
  pulls.push({ number: 97, title: "docs: pr 97", head: "feat/pr-97", base: "feat/pr-95", labels: ["à-fusionner"], draft: true });
  d.git("switch", "-q", "--detach", "origin/develop");
  // Une base qui n'exige pas une branche à jour : ce banc juge le choix des brouillons ; la mise à jour a les siens, plus bas.
  d.github({ exiges: ["qualite"], checks, pulls, pannes: [...RULESET(false), ...NON_PROTEGEE] });
  d.publierChaine();
  return d;
}
const tour = (d) => {
  const r = d.lancer(BOUCLE);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  return r;
};
const ecritesSur = (d, n) => d.journal().filter((e) => e.methode !== "GET" && new RegExp(`^(issues|pulls)/${n}(/|$)`).test(e.route)).map((e) => `${e.methode} ${e.route}`);

test("file.sh lit un brouillon validé vers develop ou un sujet « brouillon validé », un brouillon empilé « brouillon » ; boucle.sh écrit À SORTIR DU BROUILLON pour chaque PR vers develop, pour la première validée d'un sujet sans sous-PR en route, et fait attendre les autres ; aucun geste sur GitHub", () => {
  const d = circuit();
  const file = d.lancer(FILE);
  assert.equal(file.status, 0, file.stderr);
  assert.deepEqual(
    [90, 91, 92, 93, 94, 95, 96, 97].map((n) => etatDe(file.stdout, n)),
    ["sujet/lot : brouillon validé", "sujet/lot : brouillon validé", "sujet/lot : brouillon validé", "sujet/autre : brouillon validé", "sujet/autre : CI en cours", "brouillon validé", "brouillon validé", "brouillon"],
  );
  const r = tour(d);
  assert.match(r.stdout, aSortir(91, "sujet/lot", "2026-12-08T10:01:00Z"), "la première validée du sujet sort la première");
  assert.match(r.stdout, /^\[#90\] brouillon validé, attend son tour : #91 sort d'abord du brouillon dans sujet\/lot$/m);
  assert.match(r.stdout, /^\[#92\] brouillon validé, attend son tour : #91 sort d'abord du brouillon dans sujet\/lot$/m);
  assert.match(r.stdout, /^\[#93\] brouillon validé, attend son tour : #94 passe d'abord dans sujet\/autre$/m, "un sujet qui a une sous-PR en route ne sort aucun brouillon");
  assert.match(r.stdout, aSortir(95, "develop", "2026-12-08T11:00:00Z"));
  assert.match(r.stdout, aSortir(96, "develop", "2026-12-08T11:01:00Z"), "vers develop, aucune limite");
  assert.doesNotMatch(r.stdout, /\[#97\] À SORTIR/, "un brouillon empilé ne sort pas");
  for (const n of [90, 91, 92, 93, 95, 96, 97]) assert.deepEqual(ecritesSur(d, n), [], `#${n} : aucune écriture, la boucle ne fait pas le geste`);
  assert.deepEqual(d.etat().pulls.filter((p) => p.merged_at).map((p) => p.number), [], "aucun brouillon n'est fusionné sur ses verts");
});

test("sortie du brouillon : le vert posé avant elle n'est pas lu (la PR est « sans CI ») ; un vert commencé après l'est ; la sous-PR sortie tient son sujet, les autres brouillons attendent qu'elle passe", () => {
  const d = circuit();
  const sommet91 = d.etat().pulls.find((p) => p.number === 91);
  const tete = d.git("ls-remote", "origin", "refs/heads/feat/pr-91").split("\t")[0];
  // L'agent capitaine sort #91 du brouillon à 10:30 ; les checks verts de son sommet ont commencé à 10:00, dans le brouillon.
  d.github({
    debutsChecks: { [tete]: "2026-12-08T10:00:00Z" },
    pulls: d.etat().pulls.map((p) => (p.number === 91 ? { ...p, draft: false, evenements: [...sommet91.evenements, { event: "ready_for_review", created_at: "2026-12-08T10:30:00Z" }] } : p)),
  });
  let file = d.lancer(FILE);
  assert.equal(etatDe(file.stdout, 91), "sujet/lot : prête (sans CI)", "le vert du brouillon n'est pas une preuve");
  const r = tour(d);
  assert.doesNotMatch(r.stdout, /\[#91\] FUSIONNÉE/);
  assert.match(r.stdout, /^\[#90\] brouillon validé, attend son tour : #91 passe d'abord dans sujet\/lot$/m);
  // La CI relancée commence après la sortie du brouillon : son vert compte.
  d.github({ debutsChecks: { [tete]: "2026-12-08T10:31:00Z" } });
  file = d.lancer(FILE);
  assert.equal(etatDe(file.stdout, 91), "sujet/lot : prête");
});

test("pre-controle.sh se joue sur un brouillon : plus de refus « PR en brouillon », la session ne sort jamais sa PR du brouillon", () => {
  const d = circuit();
  const r = d.lancer(PRE_CONTROLE, "95");
  assert.doesNotMatch(r.stdout + r.stderr, /PR en brouillon/);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout.trim().split("\n").at(-1), /^pré-contrôle #95 : vert/);
});

// ── La mise à jour avant la sortie du brouillon (spec strategie-de-ci, règles 2 et 3) ─────────────────────────────
const GITHUB_SH = scriptDe("fusionner", "github.sh");
const PASSER = scriptDe("fusionner", "passer.sh");
const VALIDE_LE = "2026-12-08T11:00:00Z";
const INDEX = "docs/adr/README.md";
/** Un seul brouillon validé, #50, vers `base`, parti de `depuis` ; `avance` : ce que la base reçoit après son départ. */
function unBrouillon({ base = "develop", fichiers = { "docs/pr-50.md": "50\n" }, avance = { "docs/avance.md": "a\n" }, pannes = [...RULESET(true), ...NON_PROTEGEE], pr = {} } = {}) {
  const d = depotJouet();
  if (base !== "develop") d.branche(base, "origin/develop", { "docs/sujet.md": "s\n" }, "feat(lot): lot (#1)");
  // La chaîne d'abord : develop ne bouge ensuite que par `avance`.
  d.git("switch", "-q", "-C", "develop", "origin/develop");
  d.publierChaine();
  if (base !== "develop") {
    d.git("switch", "-q", "-C", base, `origin/${base}`);
    d.git("merge", "-q", "--no-edit", "origin/develop");
    d.git("push", "-q", "origin", `HEAD:refs/heads/${base}`);
    d.git("fetch", "-q", "origin");
  }
  const sommet = d.branche("feat/pr-50", `origin/${base}`, fichiers);
  if (avance) d.branche(base, `origin/${base}`, avance, "feat: la base avance");
  d.git("switch", "-q", "--detach", "origin/develop");
  d.github({
    exiges: ["qualite"],
    checks: { "*": { qualite: "SUCCESS" } },
    pannes,
    pulls: [{ number: 50, title: "docs: pr 50", head: "feat/pr-50", base, labels: ["à-fusionner"], draft: true, body: "", evenements: valide(VALIDE_LE), ...pr }],
  });
  return { d, sommet };
}
const distant = (d, branche) => d.git("ls-remote", "origin", `refs/heads/${branche}`).split("\t")[0];
const contient = (d, branche, base) => {
  d.git("fetch", "-q", "origin");
  return d.git("merge-base", `origin/${branche}`, `origin/${base}`) === d.git("rev-parse", `origin/${base}`);
};
const pr50 = (d) => d.etat().pulls.find((p) => p.number === 50);

test("un brouillon validé en retard sur develop est mis à jour, ses index régénérés, puis annoncé ; il reste en brouillon", () => {
  const { d, sommet } = unBrouillon({ fichiers: { "docs/adr/ADR_ALL_ARC-2-b.md": "b\n" }, avance: { "docs/adr/ADR_ALL_ARC-1-a.md": "a\n" } });
  const r = tour(d);
  const pousse = r.stdout.search(/^\[#50\] #50 en retard sur develop : mise à jour poussée \([0-9a-f]+\), la sortie du brouillon lancera la CI$/m);
  assert.ok(pousse >= 0, r.stdout + r.stderr);
  assert.ok(r.stdout.search(aSortir(50, "develop", VALIDE_LE)) > pousse, "la ligne À SORTIR ne s'écrit qu'après la mise à jour");
  assert.notEqual(distant(d, "feat/pr-50"), sommet);
  assert.ok(contient(d, "feat/pr-50", "develop"));
  assert.equal(d.git("show", `origin/feat/pr-50:${INDEX}`), "- ADR_ALL_ARC-1-a.md\n- ADR_ALL_ARC-2-b.md", "l'index généré porte les deux ADR");
  assert.equal(pr50(d).draft, true);
  assert.deepEqual(pr50(d).labels, ["à-fusionner"]);
});

test("un conflit sur un index généré seul n'est pas un conflit : l'index est régénéré, le brouillon annoncé", () => {
  const { d } = unBrouillon({ fichiers: { "docs/adr/ADR_ALL_ARC-2-b.md": "b\n", [INDEX]: "- ADR_ALL_ARC-2-b.md\n" }, avance: { "docs/adr/ADR_ALL_ARC-1-a.md": "a\n", [INDEX]: "- ADR_ALL_ARC-1-a.md\n" } });
  const r = tour(d);
  assert.match(r.stdout, aSortir(50, "develop", VALIDE_LE), r.stdout + r.stderr);
  d.git("fetch", "-q", "origin");
  assert.equal(d.git("show", `origin/feat/pr-50:${INDEX}`), "- ADR_ALL_ARC-1-a.md\n- ADR_ALL_ARC-2-b.md");
});

test("un brouillon validé déjà à jour est annoncé tout de suite, sans push ni commentaire", () => {
  const { d, sommet } = unBrouillon({ avance: null });
  const r = tour(d);
  assert.match(r.stdout, /^\[#50\] #50 : brouillon déjà à jour avec develop$/m);
  assert.match(r.stdout, aSortir(50, "develop", VALIDE_LE));
  assert.equal(distant(d, "feat/pr-50"), sommet);
  assert.deepEqual(ecritesSur(d, 50), []);
});

for (const base of ["develop", "sujet/lot"])
  test(`un conflit hors index avec ${base} renvoie la PR à sa session, qui la garde en brouillon ; rien n'est poussé, rien n'est annoncé`, () => {
    const { d, sommet } = unBrouillon({ base, fichiers: { "README.md": "pr\n" }, avance: { "README.md": "base\n" } });
    const r = tour(d);
    assert.ok(r.stdout.includes(`[#50] RENVOI : conflit avec ${base} hors index générés : \`README.md\`. Fusionner ${base} dans la branche`), r.stdout + r.stderr);
    assert.doesNotMatch(r.stdout, /À SORTIR DU BROUILLON/);
    assert.equal(distant(d, "feat/pr-50"), sommet);
    assert.equal(pr50(d).draft, true);
    assert.deepEqual(pr50(d).labels, ["fusion-bloquée"]);
  });

for (const base of ["develop", "sujet/lot"])
  test(`un brouillon dont ${base} a reçu un commit par un merge est renvoyé avec le motif, et reste en brouillon ; rien n'est poussé, rien n'est annoncé`, () => {
    const { d } = unBrouillon({ base });
    const { sha, recevoir } = brancheAuCommitRecu(d, "feat/pr-50", "docs/x.md", { cible: base });
    recevoir();
    const r = tour(d);
    assert.ok(r.stdout.includes(`[#50] RENVOI : #50 : la base commune avec ${base} n'est pas sur sa ligne principale : fusionner ${base} dans la branche, puis redemander la relecture`), r.stdout + r.stderr);
    assert.doesNotMatch(r.stdout, /À SORTIR DU BROUILLON|BROUILLON NON MIS À JOUR/);
    assert.equal(distant(d, "feat/pr-50"), sha);
    assert.deepEqual([pr50(d).draft, pr50(d).labels], [true, ["fusion-bloquée"]]);
  });

test("une base qui n'exige pas une branche à jour : le brouillon en retard est annoncé sans mise à jour", () => {
  const { d, sommet } = unBrouillon({ pannes: [...RULESET(false), ...NON_PROTEGEE] });
  const r = tour(d);
  assert.match(r.stdout, aSortir(50, "develop", VALIDE_LE));
  assert.equal(distant(d, "feat/pr-50"), sommet);
  assert.deepEqual(ecritesSur(d, 50), []);
});

test("une règle de protection illisible fait mettre à jour, et la boucle le dit", () => {
  const { d } = unBrouillon({ pannes: [...RULESET(false), ...repond(DE_LA_PROTECTION, http("Resource not accessible by integration (HTTP 403)"))] });
  const r = tour(d);
  assert.match(r.stdout, /^\[develop\] règle de protection illisible/m);
  assert.match(r.stdout, aSortir(50, "develop", VALIDE_LE));
  assert.ok(contient(d, "feat/pr-50", "develop"));
});

test("une sous-PR est toujours mise à jour avec son sujet, quelle que soit la règle de develop", () => {
  const { d } = unBrouillon({ base: "sujet/lot", pannes: [...RULESET(false), ...NON_PROTEGEE] });
  const r = tour(d);
  assert.match(r.stdout, /^\[#50\] #50 en retard sur sujet\/lot : mise à jour poussée/m, r.stdout + r.stderr);
  assert.match(r.stdout, aSortir(50, "sujet/lot", VALIDE_LE));
  assert.ok(contient(d, "feat/pr-50", "sujet/lot"));
});

test("une PR de mise à jour d'un sujet, en retard sur lui, n'est pas mise à jour (une seconde fusion la ferait refuser) : annoncée telle quelle", () => {
  const { d } = unBrouillon({ base: "sujet/lot" });
  // develop avance, puis entre dans maj/lot par une fusion partie du sujet ; le sujet avance ensuite.
  d.branche("develop", "origin/develop", { "docs/de-develop.md": "d\n" });
  d.git("switch", "-q", "-C", "maj/lot", "origin/sujet/lot");
  d.git("merge", "-q", "--no-edit", "origin/develop");
  d.git("push", "-q", "origin", "HEAD:refs/heads/maj/lot");
  d.branche("sujet/lot", "origin/sujet/lot", { "docs/avance-2.md": "a\n" });
  d.git("switch", "-q", "--detach", "origin/develop");
  d.github({ pulls: d.etat().pulls.map((p) => ({ ...p, head: "maj/lot" })) });
  const sommet = distant(d, "maj/lot");
  const r = tour(d);
  assert.match(r.stdout, /^\[#50\] #50 : PR de mise à jour de sujet\/lot, jamais une seconde fusion : laissée telle quelle$/m, r.stdout + r.stderr);
  assert.match(r.stdout, aSortir(50, "sujet/lot", VALIDE_LE));
  assert.equal(distant(d, "maj/lot"), sommet);
});

test("un échec de la mise à jour autre qu'un conflit : la PR reste en brouillon et dans la file, sans renvoi ; le tour suivant la reprend", () => {
  const { d, sommet } = unBrouillon();
  // Le distant refuse le push de la branche (une règle du dépôt), une seule fois.
  const hook = join(d.origine, "hooks", "pre-receive");
  mkdirSync(dirname(hook), { recursive: true });
  writeFileSync(hook, "#!/bin/sh\necho 'règle du dépôt' >&2\nexit 1\n", { mode: 0o755 });
  const r = tour(d);
  assert.match(r.stdout, /^\[#50\] BROUILLON NON MIS À JOUR \(sortie 11\) : .* ; laissée en brouillon et dans la file, reprise au tour suivant \(aucun renvoi\)$/m, r.stdout + r.stderr);
  assert.doesNotMatch(r.stdout, /À SORTIR DU BROUILLON|RENVOI :/);
  assert.equal(distant(d, "feat/pr-50"), sommet);
  assert.deepEqual([pr50(d).draft, pr50(d).labels], [true, ["à-fusionner"]]);
  assert.equal(etatDe(d.lancer(FILE).stdout, 50), "brouillon validé");
  rmSync(hook);
  const suivant = tour(d);
  assert.match(suivant.stdout, aSortir(50, "develop", VALIDE_LE), suivant.stdout + suivant.stderr);
  assert.ok(contient(d, "feat/pr-50", "develop"));
});

test("un brouillon en passage chez un autre capitaine n'est ni mis à jour ni annoncé", () => {
  const { d, sommet } = unBrouillon({ pr: { commentaires: [{ body: "<!-- capitaine:passage autre-capitaine -->\nPassage", created_at: "2026-11-17T12:00:00Z" }] } });
  const r = tour(d);
  assert.match(r.stdout, /^\[#50\] BROUILLON NON MIS À JOUR \(sortie 7\)/m, r.stdout + r.stderr);
  assert.doesNotMatch(r.stdout, /À SORTIR DU BROUILLON/);
  assert.equal(distant(d, "feat/pr-50"), sommet);
});

test("passer.sh refuse toujours de fusionner un brouillon, checks verts compris", () => {
  const { d } = unBrouillon({ avance: null });
  const r = d.lancer(PASSER, "50");
  assert.equal(r.status, 7, r.stdout + r.stderr);
  assert.match(r.stdout, /PR en brouillon/);
  assert.equal(pr50(d).merged_at, undefined);
});

// La lecture de l'exigence, source par source (`exige_branche_a_jour` de github.sh).
const jouet = depotJouet();
const exigence = (base, pannes) => {
  jouet.github({ pannes });
  const r = spawnSync("bash", ["-c", '. "$1" && exige_branche_a_jour "$2"', "_", GITHUB_SH, base], { cwd: jouet.travail, env: jouet.env, encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  return { lu: r.stdout.trim(), cause: r.stderr.trim() };
};
const AUCUNE_REGLE = repond(DES_REGLES, corps([]));
for (const [cas, pannes, attendu] of [
  ["un ruleset seul", [...RULESET(true), ...NON_PROTEGEE], "oui"],
  ["la protection classique seule", [...AUCUNE_REGLE, ...CLASSIQUE(true)], "oui"],
  ["aucune des deux", [...RULESET(false), ...CLASSIQUE(false)], "non"],
  ["aucune règle, « Branch not protected »", [...AUCUNE_REGLE, ...NON_PROTEGEE], "non"],
  ["une protection sans contrôles exigés", [...AUCUNE_REGLE, ...repond(DE_LA_PROTECTION, corps({ url: "x" }))], "non"],
  ["le ruleset exige, la protection illisible", [...RULESET(true), ...repond(DE_LA_PROTECTION, http("HTTP 403"))], "oui"],
  ["la protection exige, le ruleset illisible", [...repond(DES_REGLES, http("Bad Gateway (HTTP 502)")), ...CLASSIQUE(true)], "oui"],
])
  test(`exige_branche_a_jour : ${cas} → ${attendu}`, () => assert.deepEqual(exigence("develop", pannes), { lu: attendu, cause: "" }));

for (const [source, route, autre] of [
  ["rulesets", DES_REGLES, NON_PROTEGEE],
  ["protection classique", DE_LA_PROTECTION, AUCUNE_REGLE],
])
  for (const [cas, reponse] of [
    ["un autre 404", http("Not Found (HTTP 404)")],
    ["un 403", http("Resource not accessible by integration (HTTP 403)")],
    ["un 5xx", http("Bad Gateway (HTTP 502)")],
    ["une réponse qui n'est pas du JSON", { sortie: "<html>", erreur: "", code: 0 }],
    ["une réponse vide", { sortie: "", erreur: "", code: 0 }],
    ["une réponse mal formée", corps(route === DES_REGLES ? [{ type: "required_status_checks" }] : { required_status_checks: { contexts: [] } })],
    ["une réponse d'un autre type", corps(route === DES_REGLES ? { regles: [] } : [])],
    // « Branch not protected » n'est une réponse que de la protection classique.
    ...(route === DES_REGLES ? [["un 404 « Branch not protected »", http("Branch not protected (HTTP 404)")]] : []),
  ])
    test(`exige_branche_a_jour, ${source} : ${cas}, l'autre source n'exigeant rien → illisible, la cause dite`, () => {
      const { lu, cause } = exigence("develop", [...repond(route, reponse), ...autre]);
      assert.equal(lu, "illisible");
      assert.match(cause, /GitHub illisible \(/);
    });

test("exige_branche_a_jour : un sujet toujours, main et staging jamais, sans aucune lecture", () => {
  const panne = repond(".", http("Bad Gateway (HTTP 502)"));
  assert.deepEqual(exigence("sujet/lot", panne), { lu: "oui", cause: "" });
  for (const base of ["main", "staging"]) assert.deepEqual(exigence(base, panne), { lu: "non", cause: "" });
});

for (const base of ["main", "staging"])
  test(`un brouillon validé vers ${base} n'est ni mis à jour ni annoncé`, () => {
    const d = depotJouet();
    d.publierChaine();
    d.git("push", "-q", "origin", `origin/develop:refs/heads/${base}`);
    const sommet = d.branche("feat/pr-50", "origin/develop", { "docs/pr-50.md": "50\n" });
    d.branche(base, `origin/${base}`, { "docs/avance.md": "a\n" });
    d.git("switch", "-q", "--detach", "origin/develop");
    d.github({ exiges: ["qualite"], pulls: [{ number: 50, title: "docs: pr 50", head: "feat/pr-50", base, labels: ["à-fusionner"], draft: true, evenements: valide(VALIDE_LE) }] });
    const r = tour(d);
    assert.doesNotMatch(r.stdout, /À SORTIR DU BROUILLON|NON MIS À JOUR/);
    assert.equal(distant(d, "feat/pr-50"), sommet);
    assert.deepEqual(ecritesSur(d, 50), []);
  });
