// Une CI dont le contrôle « Périmètre des changements » (le témoin) est sauté n'est jamais lue verte (ticket 1 de temoin-de-la-ci) :
// un run dont tous les jobs sont sautés, plus récent que le bon run annulé du même sommet, faisait lire la PR verte.
// Trois lieux lisent les contrôles exigés (file.sh, attendre_ci de github.sh, sujet.sh), et boucle.sh renvoie la PR.
// Dépôt jouet et faux `gh` : aucun réseau.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
// Posé dans un projet, depot-jouet.mjs est à côté (scripts/chaine/) ; dans le plugin, il est dans le skill sujet.
const { depotJouet, script: scriptDe } = await import(
  existsSync(new URL("./depot-jouet.mjs", import.meta.url))
    ? "./depot-jouet.mjs"
    : "../../sujet/scripts/depot-jouet.mjs"
);

const FILE = scriptDe("fusionner", "file.sh");
const GITHUB = scriptDe("fusionner", "github.sh");
const BOUCLE = scriptDe("fusionner", "boucle.sh");
const SUJET = scriptDe("sujet", "sujet.sh");
const TEMOIN = "ci / Périmètre des changements";
const QUALITE = "ci / Qualité";
const COUVERTURE = "ci / Couverture";
const EXIGES = [TEMOIN, QUALITE, COUVERTURE];
const SAUTEE = { [TEMOIN]: "SKIPPED", [QUALITE]: "SKIPPED", [COUVERTURE]: "SKIPPED" };
const NEUTRE = { ...SAUTEE, [TEMOIN]: "NEUTRAL" };
const ABSENT = { [QUALITE]: "SUCCESS", [COUVERTURE]: "SKIPPED" };
const DOCUMENTATION = { [TEMOIN]: "SUCCESS", [QUALITE]: "SUCCESS", [COUVERTURE]: "SKIPPED" };
const REFUS = [
  [SAUTEE, "sauté"],
  [NEUTRE, "sauté"],
  [ABSENT, "absent"],
];
const quoiFaire = (mot) =>
  new RegExp(
    `ci / Périmètre des changements ${mot}, la CI n'a rien vérifié sur ce sommet ; relancer son run annulé \\(.*/rerun'\\), jamais le run sauté, .*pousser le prochain commit utile, jamais un commit vide`,
  );
const etatDe = (sortie, n) => sortie.split("\n").find((l) => l.startsWith(`${n}\t`))?.split("\t")[1];
const fusions = (d) => d.journal().filter((e) => e.methode === "PUT" && /\/merge$/.test(e.route));

// Une PR #40 de documentation vers develop, à jour, hors brouillon.
function versDevelop(checks, champs = {}) {
  const d = depotJouet();
  d.branche("docs/a", "origin/develop", { "docs/a.md": "a\n" });
  d.git("switch", "-q", "--detach", "origin/develop");
  d.github({
    exiges: EXIGES,
    checks: { "*": checks },
    pulls: [{ number: 40, title: "docs(demo): a", head: "docs/a", base: "develop", labels: ["à-fusionner"], body: "" }],
    ...champs,
  });
  return d;
}

// `attendre_ci` sur la PR #40 : son code de sortie et ce qu'elle écrit.
function attendre(d) {
  const sommet = d.git("ls-remote", "origin", "refs/heads/docs/a").split("\t")[0];
  const r = spawnSync("bash", ["-c", `source ${GITHUB}; attendre_ci 40 "$1"`, "_", sommet], { cwd: d.travail, env: d.env, encoding: "utf8" });
  return { ...r, lectures: d.etat().lectures[sommet] };
}

// Une sous-PR #80 vers sujet/lot (`docs/sous`), ou une PR de mise à jour (`maj/lot`) qui apporte develop au sujet.
function versSujet(checks, tete) {
  const d = depotJouet();
  d.branche("sujet/lot", "origin/develop", { "docs/f.md": "sujet\n" }, "feat(lot): lot (#1)");
  if (tete === "maj/lot") {
    d.branche("develop", "origin/develop", { "docs/f.md": "develop\n" }, "docs: f (#2)");
    d.git("fetch", "-q", "origin");
    d.git("switch", "-q", "-C", "maj/lot", "origin/sujet/lot");
    const m = spawnSync("git", ["merge", "-q", "--no-edit", "origin/develop"], { cwd: d.travail, env: d.env, encoding: "utf8" });
    assert.equal(m.status, 1, "conflit attendu : " + m.stdout + m.stderr);
    d.ecrire("docs/f.md", "résolu\n");
    d.git("add", "-A");
    d.git("commit", "-q", "--no-edit");
    d.git("push", "-q", "origin", "HEAD:refs/heads/maj/lot");
  } else d.branche(tete, "origin/sujet/lot", { "docs/sous.md": "sous\n" });
  d.git("fetch", "-q", "origin");
  d.git("switch", "-q", "--detach", "origin/develop");
  d.github({
    exiges: EXIGES,
    checks: { "*": checks },
    pulls: [{ number: 80, title: "docs(lot): sous", head: tete, base: "sujet/lot", labels: ["à-fusionner"], body: "Met lot à jour avec develop.\n" }],
  });
  return d;
}
const sommetDuSujet = (d) => d.git("ls-remote", "origin", "refs/heads/sujet/lot").split("\t")[0];

test("file.sh : témoin sauté, neutre ou absent, la PR est rouge et dit quoi faire", () => {
  for (const [checks, mot] of REFUS) {
    const d = versDevelop(checks);
    const r = d.lancer(FILE);
    assert.equal(r.status, 0, r.stderr);
    assert.match(etatDe(r.stdout, 40), /^CI rouge : /);
    assert.match(etatDe(r.stdout, 40), quoiFaire(mot));
    assert.equal(d.lancer(FILE, "--next").status, 1, "aucune PR prête");
    assert.match(d.lancer(FILE, "--rouges").stdout, /^40\tci \/ Périmètre des changements/);
  }
});

test("file.sh : témoin absent pendant que la CI court, CI en cours", () => {
  const d = versDevelop({ [QUALITE]: "IN_PROGRESS", [COUVERTURE]: "SUCCESS" });
  assert.equal(etatDe(d.lancer(FILE).stdout, 40), "CI en cours");
});

test("attendre_ci : témoin sauté, neutre ou absent, la PR n'entre pas après le délai ; un bon run arrivé avant la fait entrer", () => {
  for (const [checks, mot] of REFUS) {
    const r = attendre(versDevelop(checks));
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stdout, quoiFaire(mot));
    assert.equal(r.lectures, 12, "une lecture pour voir les contrôles, onze sur cinq minutes");
  }
  const avecTemoin = (temoin) => ({ [TEMOIN]: temoin, [QUALITE]: "SUCCESS", [COUVERTURE]: "SKIPPED" });
  const sautes = (n) => Array(n).fill("SKIPPED");
  const bon = attendre(versDevelop(avecTemoin([...sautes(5), "QUEUED", "SUCCESS"])));
  assert.equal(bon.status, 0, bon.stdout + bon.stderr);
});

test("attendre_ci : le témoin revenu puis perdu, le délai repart de zéro", () => {
  const avecTemoin = (temoin) => ({ [TEMOIN]: temoin, [QUALITE]: "SUCCESS", [COUVERTURE]: "SKIPPED" });
  const sautes = (n) => Array(n).fill("SKIPPED");
  // Huit lectures, puis huit autres : jamais onze de suite.
  const deuxFois = attendre(versDevelop(avecTemoin([...sautes(8), "QUEUED", ...sautes(8), "SUCCESS"])));
  assert.equal(deuxFois.status, 0, deuxFois.stdout + deuxFois.stderr);
});

test("attendre_ci : témoin sauté et un autre contrôle en échec, rouge tout de suite, sans attendre le délai", () => {
  const r = attendre(versDevelop({ ...SAUTEE, [QUALITE]: "FAILURE" }));
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.equal(r.stdout, "  ci / Qualité : FAILURE\n");
  assert.equal(r.lectures, 2);
});

test("sujet.sh fusionner : témoin sauté ou absent, la mise à jour sort en 5 sans renvoi et la sous-PR en 3, avec quoi faire", () => {
  for (const [checks, mot] of [REFUS[0], REFUS[2]]) {
    for (const [tete, sortie] of [
      ["maj/lot", 5],
      ["docs/sous", 3],
    ]) {
      const d = versSujet(checks, tete);
      const avant = sommetDuSujet(d);
      const r = d.lancer(SUJET, "fusionner", "80");
      assert.equal(r.status, sortie, `${tete} : ${r.stdout}${r.stderr}`);
      assert.match(r.stdout, quoiFaire(mot));
      assert.equal(sommetDuSujet(d), avant, "sujet inchangé");
      assert.deepEqual(d.etat().pulls[0].labels, ["à-fusionner"], "sujet.sh ne renvoie rien lui-même");
      assert.deepEqual(fusions(d), []);
    }
  }
});

const ilYA = (minutes) => new Date(Date.now() - minutes * 60_000).toISOString().replace(/\.\d+Z$/, "Z");
const run = (id, status, conclusion, minutes) => ({ id, status, conclusion, run_attempt: 1, updated_at: ilYA(minutes) });
function tourDeBoucle(runs, checks = SAUTEE) {
  const d = versDevelop(checks, { runs: { "#40": runs } });
  d.publierChaine();
  const r = d.lancer(BOUCLE);
  assert.deepEqual(fusions(d), [], r.stdout + r.stderr);
  assert.ok(!d.journal().some((e) => e.methode === "POST" && /^actions\//.test(e.route)), "aucun run relancé");
  return { r, labels: d.etat().pulls[0].labels };
}

test("boucle.sh : témoin sauté, la PR est renvoyée avec quoi faire, aucun run relancé", () => {
  const { r, labels } = tourDeBoucle([run(1, "completed", "cancelled", 20), run(2, "completed", "skipped", 19)]);
  assert.match(r.stdout, /^\[#40\] RENVOI : CI sans vérification : /m, r.stdout + r.stderr);
  assert.match(r.stdout, quoiFaire("sauté"));
  assert.deepEqual(labels, ["fusion-bloquée"]);
});

test("boucle.sh : témoin sauté et un autre contrôle en échec, renvoi sans relance", () => {
  const { r, labels } = tourDeBoucle([run(1, "completed", "failure", 20), run(2, "completed", "skipped", 19)], { ...SAUTEE, [QUALITE]: "FAILURE" });
  assert.match(r.stdout, quoiFaire("sauté"), r.stdout + r.stderr);
  assert.deepEqual(labels, ["fusion-bloquée"]);
});

test("boucle.sh : témoin sauté sans aucun run sur le sommet, renvoi sans délai si les autres contrôles sont verts, rien sinon", () => {
  for (const [checks, mot] of [REFUS[0], REFUS[2]]) {
    const { r, labels } = tourDeBoucle([], checks);
    assert.match(r.stdout, quoiFaire(mot), r.stdout + r.stderr);
    assert.deepEqual(labels, ["fusion-bloquée"]);
  }
  // Un autre contrôle qui court ou manque, puis une PR tout juste poussée, sans aucun contrôle.
  for (const checks of [{ ...SAUTEE, [QUALITE]: "IN_PROGRESS" }, { [TEMOIN]: "SKIPPED", [QUALITE]: "SUCCESS" }, {}]) {
    const { r, labels } = tourDeBoucle([], checks);
    assert.doesNotMatch(r.stdout, /RENVOI/, r.stdout);
    assert.deepEqual(labels, ["à-fusionner"]);
  }
});

test("boucle.sh : témoin sauté, rien avant le délai ni pendant qu'un run court", () => {
  for (const runs of [
    [run(1, "completed", "cancelled", 3), run(2, "completed", "skipped", 2)],
    [run(1, "in_progress", null, 20), run(2, "completed", "skipped", 19)],
  ]) {
    const { r, labels } = tourDeBoucle(runs);
    assert.doesNotMatch(r.stdout, /RENVOI/);
    assert.deepEqual(labels, ["à-fusionner"]);
  }
});

test("documentation seule : Couverture sautée et témoin en succès, la PR passe aux trois lieux", () => {
  const d = versDevelop(DOCUMENTATION);
  assert.equal(etatDe(d.lancer(FILE).stdout, 40), "prête");
  const r = attendre(d);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  for (const tete of ["maj/lot", "docs/sous"]) {
    const s = versSujet(DOCUMENTATION, tete);
    const x = s.lancer(SUJET, "fusionner", "80");
    assert.equal(x.status, 0, `${tete} : ${x.stdout}${x.stderr}`);
    assert.match(x.stdout, /#80 fusionnée dans sujet\/lot/);
  }
});

test("témoin ni exigé ni posé : aucun refus", () => {
  const d = versDevelop({ qualite: "SUCCESS", couverture: "SKIPPED" }, { exiges: ["qualite", "couverture"] });
  assert.equal(etatDe(d.lancer(FILE).stdout, 40), "prête");
  assert.equal(attendre(d).status, 0);
});

test("témoin non exigé : sauté, il est refusé, sauf si le témoin exigé est vert", () => {
  const seul = versDevelop({ [TEMOIN]: "SKIPPED", qualite: "SKIPPED" }, { exiges: ["qualite"] });
  assert.match(etatDe(seul.lancer(FILE).stdout, 40), quoiFaire("sauté"));
  const autre = versDevelop({ ...DOCUMENTATION, "ci/circleci: perimetre": "SKIPPED" });
  assert.equal(etatDe(autre.lancer(FILE).stdout, 40), "prête");
});

test("le témoin de la CI de repli, « ci/circleci: perimetre », est reconnu", () => {
  const repli = (temoin) =>
    etatDe(versDevelop({ "ci/circleci: perimetre": temoin, "ci/circleci: qualite": "SUCCESS" }, { exiges: ["ci/circleci: perimetre", "ci/circleci: qualite"] }).lancer(FILE).stdout, 40);
  assert.match(repli("SKIPPED"), /^CI rouge : ci\/circleci: perimetre sauté, /);
  assert.equal(repli("SUCCESS"), "prête");
});

test("le message dit de relancer le run annulé et, sans run annulé, de pousser un commit utile", () => {
  const etat = etatDe(versDevelop(SAUTEE).lancer(FILE).stdout, 40);
  assert.match(etat, /relancer son run annulé \(gh api -X POST 'repos\/\{owner\}\/\{repo\}\/actions\/runs\/<id>\/rerun'\), jamais le run sauté/);
  assert.match(etat, /sans run annulé, pousser le prochain commit utile, jamais un commit vide/);
});
