// Le circuit des brouillons (décision du produit du 2026-12-08, P-79) : une PR reste en brouillon jusqu'à sa
// validation ; la boucle écrit `[#n] À SORTIR DU BROUILLON` pour l'agent capitaine, qui fait le geste. Une PR vers
// develop : chacune ; une sous-PR : une par sujet à la fois, aucune tant que le sujet a une sous-PR en route, sinon la
// première validée. Un vert posé avant la sortie du brouillon (le brouillon s'arrête vert sans rien vérifier) n'est
// jamais lu comme une preuve. Dépôt jouet et faux `gh` du skill sujet : aucun réseau.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
// Posé dans un projet, depot-jouet.mjs est à côté (scripts/chaine/) ; dans le plugin, il est dans le skill sujet.
const { depotJouet, script: scriptDe } = await import(
  existsSync(new URL("./depot-jouet.mjs", import.meta.url))
    ? "./depot-jouet.mjs"
    : "../../sujet/scripts/depot-jouet.mjs"
);

const BOUCLE = scriptDe("fusionner", "boucle.sh");
const FILE = scriptDe("fusionner", "file.sh");
const PRE_CONTROLE = scriptDe("fusionner", "pre-controle.sh");
const valide = (date) => [{ event: "labeled", label: "à-fusionner", created_at: date }];
const aSortir = (n, base, date) => new RegExp(`^\\[#${n}\\] À SORTIR DU BROUILLON \\(${base.replace("/", "\\/")}, validée le ${date}\\) : l'agent capitaine la sort du brouillon \\(update_pull_request, draft: false\\), puis relance sa CI \\(relancer-ci\\.sh\\)$`, "m");
const etatDe = (sortie, n) => sortie.split("\n").find((l) => l.startsWith(`${n}\t`))?.split("\t")[1];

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
  d.github({ exiges: ["qualite"], checks, pulls });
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
