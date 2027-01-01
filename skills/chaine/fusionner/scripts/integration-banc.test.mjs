// Banc de integration.sh (skill fusionner, « Intégration ») sur le dépôt jouet et le faux GitHub : réunir les PR prêtes
// dans une PR d'intégration, écarter le conflit non additif, la marque de passage et la migration en collision, résoudre
// le conflit additif ; puis sortir la fautive d'une intégration rouge. Aucun réseau.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const { brancheAuCommitRecu, brancheQuiAnnule, depotJouet, script: scriptDe } = await import(
  existsSync(new URL("./depot-jouet.mjs", import.meta.url)) ? "./depot-jouet.mjs" : "../../sujet/scripts/depot-jouet.mjs"
);

const INTEGRATION = scriptDe("fusionner", "integration.sh");
const CONTRAT = { migrations: "db/migrations/", integration: { seuil: 3, additifs: ["src/migrate.ts"] } };
const LISTE = "export const migrations = [\n  m0001,\n];\n";

function monter(prs) {
  const d = depotJouet();
  d.publierChaine();
  d.ecrire(".claude/chaine.json", `${JSON.stringify(CONTRAT, null, 2)}\n`);
  d.ecrire("src/migrate.ts", LISTE);
  d.ecrire("src/config.ts", "x = 1\n");
  d.ecrire("db/migrations/0001-init.sql", "--\n");
  d.commit("chore: contrat");
  d.git("push", "-q", "origin", "HEAD:develop");
  d.git("fetch", "-q", "origin");
  const pulls = [];
  for (const { n, tete, fichiers, commentaires = [] } of prs) {
    d.branche(tete, "origin/develop", fichiers);
    d.git("push", "-q", "origin", `HEAD:${tete}`);
    pulls.push({ number: n, title: `feat: ${tete}`, head: tete, base: "develop", labels: ["à-fusionner"], commentaires });
  }
  d.git("switch", "-q", "--detach", "origin/develop");
  d.github({ exiges: ["qualite"], checks: { "*": { qualite: "SUCCESS" } }, pulls });
  return d;
}
const ajoute = (m) => LISTE.replace("  m0001,\n", `  m0001,\n  ${m},\n`);
const passage = { body: `<!-- capitaine:passage autre_capitaine ${Math.floor(Date.now() / 1000)} -->\nen passage`, created_at: new Date().toISOString().replace(/\.\d{3}Z$/, "Z") };

test("reunir : quatre PR entrent, la marque de passage, la collision et le conflit non additif sont écartés", () => {
  const d = monter([
    { n: 40, tete: "feat/a", fichiers: { "src/migrate.ts": ajoute("m0002"), "db/migrations/0002-a.sql": "--\n" } },
    { n: 41, tete: "feat/b", fichiers: { "src/migrate.ts": ajoute("m0003"), "db/migrations/0003-b.sql": "--\n" } },
    { n: 42, tete: "feat/c", fichiers: { "docs/c.md": "c\n" } },
    { n: 43, tete: "feat/d", fichiers: { "docs/d.md": "d\n" } },
    { n: 44, tete: "feat/e", fichiers: { "db/migrations/0002-e.sql": "--\n" } },
    { n: 45, tete: "feat/f", fichiers: { "docs/f.md": "f\n" }, commentaires: [passage] },
    { n: 46, tete: "feat/g", fichiers: { "src/config.ts": "x = 2\n" } },
    { n: 47, tete: "feat/h", fichiers: { "src/config.ts": "x = 3\n" } },
  ]);
  const r = d.lancer(INTEGRATION, "reunir", "40", "41", "42", "43", "44", "45", "46", "47");
  const sortie = r.stdout + r.stderr;
  assert.equal(r.status, 0, sortie);
  assert.match(sortie, /#44 écartée : migration au numéro 0002 déjà pris par #40/);
  assert.match(sortie, /#45 écartée : passage déjà commencé/);
  assert.match(sortie, /#47 écartée : conflit non additif sur src\/config\.ts/);
  assert.match(sortie, /#41 entrée \(conflit additif résolu : src\/migrate\.ts/);
  for (const n of [40, 41, 42, 43, 46]) assert.match(sortie, new RegExp(`PRÉVENIR #${n} .*ne plus pousser`));
  const etat = d.etat();
  const integ = etat.pulls.find((p) => p.head.startsWith("integration/"));
  assert.ok(integ, "PR d'intégration ouverte");
  assert.deepEqual(integ.labels, ["à-fusionner"]);
  assert.match(integ.body, /## Revue adversariale/);
  assert.match(integ.body, /#46 feat: feat\/g/);
  for (const n of [40, 41, 42, 43, 46]) {
    const p = etat.pulls.find((q) => q.number === n);
    assert.equal(p.state, "closed");
    assert.ok(!p.labels.includes("à-fusionner"));
  }
  for (const n of [44, 45, 47]) assert.equal(etat.pulls.find((q) => q.number === n).state ?? "open", "open");
  // La liste des migrations garde les deux côtés ; chaque PR est un parent d'un commit de merge.
  d.git("fetch", "-q", "origin");
  const liste = d.git("show", `origin/${integ.head}:src/migrate.ts`);
  assert.match(liste, /m0002,\n {2}m0003,/);
  const merges = d.git("rev-list", "--merges", "--count", `origin/develop..origin/${integ.head}`).trim();
  assert.equal(merges, "5");

  // sortir : la fautive renvoyée, les autres rouvertes avec à-fusionner.
  const s = d.lancer(INTEGRATION, "sortir", String(integ.number), "42", "test rouge sur docs/c.md");
  assert.equal(s.status, 0, s.stdout + s.stderr);
  const apres = d.etat();
  assert.equal(apres.pulls.find((p) => p.number === integ.number).state, "closed");
  const fautive = apres.pulls.find((p) => p.number === 42);
  assert.equal(fautive.state, "open");
  assert.ok(fautive.labels.includes("fusion-bloquée"));
  for (const n of [40, 41, 43, 46]) {
    const p = apres.pulls.find((q) => q.number === n);
    assert.equal(p.state, "open");
    assert.ok(p.labels.includes("à-fusionner"));
  }
});

test("reunir : pas plus de seuil PR réunissables, sortie 7 sans rien écrire", () => {
  const d = monter([
    { n: 50, tete: "feat/a", fichiers: { "docs/a.md": "a\n" } },
    { n: 51, tete: "feat/b", fichiers: { "docs/b.md": "b\n" } },
    { n: 52, tete: "feat/c", fichiers: { "docs/c.md": "c\n" } },
    { n: 53, tete: "feat/d", fichiers: { "docs/d.md": "d\n" }, commentaires: [passage] },
  ]);
  const r = d.lancer(INTEGRATION, "reunir", "50", "51", "52", "53");
  assert.equal(r.status, 7, r.stdout + r.stderr);
  assert.ok(!d.journal().some((e) => e.methode !== "GET"));
});

test("--seuil : la valeur réglée sur develop", () => {
  const d = monter([]);
  assert.equal(d.lancer(INTEGRATION, "--seuil").stdout.trim(), "3");
});

test("reunir : une candidate à deux bases communes avec develop est écartée avec le motif, les autres réunies ; git en panne à ce contrôle, sortie 5, aucune branche poussée", () => {
  const d = monter([60, 61, 62, 63, 64].map((n) => ({ n, tete: `feat/f${n}`, fichiers: { [`docs/f${n}.md`]: "f\n" } })));
  brancheQuiAnnule(d, "feat/f61", "src/config.ts").recevoir();
  const candidates = ["60", "61", "62", "63", "64"];
  const vrai = execFileSync("sh", ["-c", "command -v git"], { env: d.env, encoding: "utf8" }).trim();
  const faux = join(d.racine, "bin", "git");
  const sain = d.git("rev-parse", "origin/feat/f62");
  writeFileSync(faux, `#!/bin/sh\ncase "$*" in "merge-base --all ${sain} origin/develop") exit 128 ;; esac\nexec ${vrai} "$@"\n`, { mode: 0o755 });
  const panne = d.lancer(INTEGRATION, "reunir", ...candidates);
  rmSync(faux);
  assert.equal(panne.status, 5, panne.stdout + panne.stderr);
  assert.match(panne.stdout, /bases communes de #62 avec develop illisibles sur cette machine \(git en échec\)/);
  assert.equal(d.git("ls-remote", "origin", "refs/heads/integration/*"), "");
  assert.ok(!d.journal().some((e) => e.methode !== "GET"), "rien d'écrit");

  const r = d.lancer(INTEGRATION, "reunir", ...candidates);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /#61 écartée : plusieurs bases communes avec develop/);
  assert.match(r.stdout, /OUVERTE #\d+ \(integration\/.*\) : 60 62 63 64$/m);
  const integ = d.etat().pulls.find((p) => p.head.startsWith("integration/"));
  d.git("fetch", "-q", "origin");
  assert.equal(d.git("show", `origin/${integ.head}:src/config.ts`), "neuf");
  assert.equal(d.etat().pulls.find((p) => p.number === 61).state ?? "open", "open");
});

test("reunir : une candidate dont develop a reçu un commit par un merge est écartée avec le motif, les autres réunies ; un clone superficiel est complété avant ce choix", () => {
  const d = monter([60, 61, 62, 63, 64].map((n) => ({ n, tete: `feat/f${n}`, fichiers: { [`docs/f${n}.md`]: "f\n" } })));
  brancheAuCommitRecu(d, "feat/f61", "src/config.ts").recevoir();
  const cwd = join(d.racine, "court");
  execFileSync("git", ["clone", "-q", "--depth", "1", "--no-single-branch", `file://${d.origine}`, cwd], { env: d.env });
  const git = (...args) => execFileSync("git", args, { cwd, env: d.env, encoding: "utf8" }).trim();
  assert.equal(git("rev-parse", "--is-shallow-repository"), "true");
  const r = spawnSync("bash", [INTEGRATION, "reunir", "60", "61", "62", "63", "64"], { cwd, env: d.env, encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /#61 écartée : la base commune avec develop n'est pas sur sa ligne principale/);
  assert.match(r.stdout, /OUVERTE #\d+ \(integration\/.*\) : 60 62 63 64$/m);
  assert.equal(git("rev-parse", "--is-shallow-repository"), "false", "l'histoire est complétée");
  const integ = d.etat().pulls.find((p) => p.head.startsWith("integration/"));
  d.git("fetch", "-q", "origin");
  assert.equal(d.git("show", `origin/${integ.head}:src/config.ts`), "neuf");
});

test("reunir : une PR partie d'une autre, qui annule ce qu'elle change, est écartée après elle et passera seule ; l'autre garde son changement ; git en panne à ce contrôle, sortie 5, aucune branche poussée", () => {
  // #60 porte un commit qui change src/config.ts ; #61 part de ce commit et l'annule : son diff contre develop le tait.
  const d = monter([60, 61, 62, 63, 64].map((n) => ({ n, tete: `feat/f${n}`, fichiers: n === 60 ? { "src/config.ts": "x = 2\n" } : { [`docs/f${n}.md`]: "f\n" } })));
  d.git("switch", "-q", "--detach", "origin/feat/f60");
  d.ecrire("src/config.ts", "x = 1\n");
  d.ecrire("docs/f61.md", "f\n");
  d.commit("feat: annule");
  d.git("push", "-q", "--force", "origin", "HEAD:refs/heads/feat/f61");
  d.git("fetch", "-q", "origin", "+refs/heads/*:refs/remotes/origin/*");
  d.git("switch", "-q", "--detach", "origin/develop");
  assert.equal(d.git("diff", "--name-only", "origin/develop...origin/feat/f61"), "docs/f61.md");
  const candidates = ["60", "61", "62", "63", "64"];
  const vrai = execFileSync("sh", ["-c", "command -v git"], { env: d.env, encoding: "utf8" }).trim();
  const faux = join(d.racine, "bin", "git");
  writeFileSync(faux, `#!/bin/sh\ncase "$*" in "merge-base --all origin/feat/f62 HEAD") exit 128 ;; esac\nexec ${vrai} "$@"\n`, { mode: 0o755 });
  const panne = d.lancer(INTEGRATION, "reunir", ...candidates);
  rmSync(faux);
  assert.equal(panne.status, 5, panne.stdout + panne.stderr);
  assert.match(panne.stdout, /commits communs de #62 et de l'intégration illisibles sur cette machine \(git en échec\)/);
  assert.doesNotMatch(panne.stdout, /#62 écartée/);
  assert.equal(d.git("ls-remote", "origin", "refs/heads/integration/*"), "");
  assert.ok(!d.journal().some((e) => e.methode !== "GET"), "rien d'écrit");

  const r = d.lancer(INTEGRATION, "reunir", ...candidates);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /#61 écartée : partage avec une PR déjà réunie des commits absents de develop \(elle reste dans la file et passera seule\)/);
  assert.match(r.stdout, /OUVERTE #\d+ \(integration\/.*\) : 60 62 63 64$/m);
  const integ = d.etat().pulls.find((p) => p.head.startsWith("integration/"));
  d.git("fetch", "-q", "origin");
  assert.equal(d.git("show", `origin/${integ.head}:src/config.ts`), "x = 2");
  assert.deepEqual(d.etat().pulls.find((p) => p.number === 61).labels, ["à-fusionner"]);
});
