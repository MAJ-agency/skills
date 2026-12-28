// `sujet.sh carte <nom>` sur le dépôt jouet : seul geste d'écriture d'une session sur
// `sujet/<nom>`, réservé aux mises à jour de la carte du chantier (un seul `*.map.md` par commit).
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { depotJouet, script } from "./depot-jouet.mjs";

const SCRIPT = script("sujet", "sujet.sh");
const CARTE = "docs/features/demo/all/SPEC_ALL_DEM-1-demo.map.md";
const AUTRE = "docs/features/autre/all/SPEC_ALL_AUT-1-autre.map.md";
const carte = (sujet, suite = "") =>
  `# SPEC_ALL_DEM-1 — Carte\n\nSujet: sujet/${sujet}\n\n## Fiche\n\nPhase: 3${suite}\n`;

// Le faux `pnpm` du jouet ne formate rien : `formateur` le remplace par un « Prettier » de jouet,
// identité (tout est formaté) ou qui retire les espaces de fin de ligne.
function formateur(d, corps = "cat") {
  const fichier = join(d.racine, "bin", "pnpm");
  writeFileSync(fichier, `#!/bin/sh\n${corps}\n`);
  chmodSync(fichier, 0o755);
}

// Sujet `demo` ouvert avec sa carte ; la branche de travail part de son sommet. `gate` : le faux gate `tickets` est
// dans le sujet (ticket 109).
function depot({ gate = false } = {}) {
  const d = depotJouet();
  formateur(d);
  if (gate) d.poserGateTickets();
  d.ecrire(CARTE, carte("demo"));
  d.ecrire(AUTRE, carte("autre"));
  d.ecrire("src/code.ts", "export {};\n");
  d.commit("docs: cartes");
  d.git("push", "-q", "origin", "HEAD:develop", "HEAD:refs/heads/sujet/demo");
  d.git("fetch", "-q", "origin");
  d.git("switch", "-q", "-c", "docs/demo-carte", "origin/sujet/demo");
  return d;
}
const carteSur = (d) => d.git("show", "origin/sujet/demo:" + CARTE);
const lancer = (d, ...args) => d.lancer(SCRIPT, "carte", ...args);

test("pousse sur le sujet les commits de carte de la branche courante", () => {
  const d = depot();
  d.ecrire(CARTE, carte("demo", "\nSessions: s1"));
  d.commit("docs(demo): phase 3");
  d.ecrire(CARTE, carte("demo", "\nSessions: s1, s2"));
  d.commit("docs(demo): sessions");
  const r = lancer(d, "demo");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  d.git("fetch", "-q", "origin");
  assert.match(carteSur(d), /Sessions: s1, s2/);
  assert.equal(d.git("rev-parse", "origin/sujet/demo"), d.git("rev-parse", "HEAD"));
});

test("sans commit en avance, il n'y a rien à pousser", () => {
  const d = depot();
  const r = lancer(d, "demo");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /rien à pousser/);
});

test("refuse un commit qui touche un autre fichier que la carte", () => {
  const d = depot();
  d.ecrire(CARTE, carte("demo", "\nSessions: s1"));
  d.ecrire("src/code.ts", "export const x = 1;\n");
  d.commit("docs(demo): carte et code");
  const r = lancer(d, "demo");
  assert.equal(r.status, 9, r.stdout + r.stderr);
  assert.match(r.stdout, /REFUS/);
  d.git("fetch", "-q", "origin");
  assert.doesNotMatch(carteSur(d), /Sessions/);
});

test("refuse un commit qui ne touche aucune carte (un fichier de code seul)", () => {
  const d = depot();
  d.ecrire("src/code.ts", "export const x = 1;\n");
  d.commit("feat: code");
  assert.equal(lancer(d, "demo").status, 9);
});

test("refuse la carte d'un autre sujet", () => {
  const d = depot();
  d.ecrire(AUTRE, carte("autre", "\nSessions: s1"));
  d.commit("docs(autre): sessions");
  const r = lancer(d, "demo");
  assert.equal(r.status, 9, r.stdout + r.stderr);
  assert.match(r.stdout, /sujet\/demo/);
});

test("refuse un commit de fusion", () => {
  const d = depot();
  d.git("switch", "-q", "-c", "annexe", "origin/sujet/demo");
  d.ecrire(AUTRE, carte("autre", "\nIncidents: i1"));
  d.commit("docs: annexe");
  d.git("switch", "-q", "docs/demo-carte");
  d.ecrire(CARTE, carte("demo", "\nSessions: s1"));
  d.commit("docs: sessions");
  d.git("merge", "-q", "--no-ff", "-m", "merge", "annexe");
  assert.equal(lancer(d, "demo").status, 9);
});

test("refuse un fichier que Prettier changerait", () => {
  const d = depot();
  formateur(d, "sed 's/[ ]*$//'");
  d.ecrire(CARTE, carte("demo", "\nSessions: s1   "));
  d.commit("docs(demo): sessions");
  const r = lancer(d, "demo");
  assert.equal(r.status, 9, r.stdout + r.stderr);
  assert.match(r.stdout, /Prettier/);
});

test("le sujet a avancé, la branche est en retard : avance rapide, puis rien à pousser", () => {
  const d = depot();
  d.git("switch", "-q", "-c", "autre-session", "origin/sujet/demo");
  d.ecrire(CARTE, carte("demo", "\nCoûts: 3"));
  d.commit("docs(demo): coûts");
  d.git("push", "-q", "origin", "HEAD:refs/heads/sujet/demo");
  d.git("switch", "-q", "docs/demo-carte");
  const r = lancer(d, "demo");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(d.lire(CARTE), /Coûts: 3/, "la branche a rattrapé le sujet");
});

test("refuse un historique divergent : le sujet a avancé et la branche a ses propres commits", () => {
  const d = depot();
  d.git("switch", "-q", "-c", "autre-session", "origin/sujet/demo");
  d.ecrire(CARTE, carte("demo", "\nCoûts: 3"));
  d.commit("docs(demo): coûts");
  d.git("push", "-q", "origin", "HEAD:refs/heads/sujet/demo");
  d.git("switch", "-q", "docs/demo-carte");
  d.ecrire(CARTE, carte("demo", "\nSessions: s1"));
  d.commit("docs(demo): sessions");
  const r = lancer(d, "demo");
  assert.equal(r.status, 9, r.stdout + r.stderr);
  assert.match(r.stdout, /diverge/);
  d.git("fetch", "-q", "origin");
  assert.doesNotMatch(carteSur(d), /Sessions/);
});

test("refuse de forcer le push", () => {
  const d = depot();
  d.ecrire(CARTE, carte("demo", "\nSessions: s1"));
  d.commit("docs(demo): sessions");
  for (const option of ["--force", "-f", "--force-with-lease", "+HEAD"]) {
    const r = lancer(d, "demo", option);
    assert.equal(r.status, 9, option + r.stdout + r.stderr);
  }
  d.git("fetch", "-q", "origin");
  assert.doesNotMatch(carteSur(d), /Sessions/);
});

// Chemins par lesquels un commit « de carte » pousserait autre chose qu'une mise à jour de la carte.
const refusSansRienPousser = (d, message, motif = /REFUS/) => {
  const avant = d.git("rev-parse", "origin/sujet/demo");
  const r = lancer(d, "demo");
  assert.equal(r.status, 9, message + r.stdout + r.stderr);
  assert.match(r.stdout, /REFUS/, message);
  assert.match(r.stdout, motif, message);
  d.git("fetch", "-q", "origin");
  assert.equal(d.git("rev-parse", "origin/sujet/demo"), avant, message);
};

test("plusieurs commits : un seul qui touche du code, et rien n'est poussé", () => {
  const d = depot();
  d.ecrire(CARTE, carte("demo", "\nSessions: s1"));
  d.commit("docs(demo): sessions");
  d.ecrire("src/code.ts", "export const x = 1;\n");
  d.commit("feat: code");
  d.ecrire(CARTE, carte("demo", "\nSessions: s1, s2"));
  d.commit("docs(demo): sessions encore");
  refusSansRienPousser(d, "code au milieu", /autre chose/);
  assert.doesNotMatch(carteSur(d), /Sessions/);
});

test("refuse une carte créée sur le sujet : seule la carte existante se met à jour", () => {
  const d = depot();
  d.ecrire("docs/features/demo/all/SPEC_ALL_AAA-1-pirate.map.md", carte("demo", "\nPhase: 6-nettoyage"));
  d.commit("docs(demo): seconde carte");
  refusSansRienPousser(d, "création", /en place/);
});

test("refuse la suppression et le renommage de la carte", () => {
  const d = depot();
  d.git("rm", "-q", CARTE);
  d.commit("docs(demo): suppression");
  refusSansRienPousser(d, "suppression", /en place/);
  const e = depot();
  e.git("mv", CARTE, "docs/features/demo/all/SPEC_ALL_DEM-1-renommee.map.md");
  e.commit("docs(demo): renommage");
  refusSansRienPousser(e, "renommage", /autre chose/);
});

test("refuse la carte d'un autre sujet réécrite pour citer celui-ci", () => {
  const d = depot();
  d.ecrire(AUTRE, carte("demo", "\nSessions: s1"));
  d.commit("docs(autre): détournée");
  refusSansRienPousser(d, "carte d'un autre sujet", /ne déclarait pas/);
});

test("refuse une ligne Sujet: qui ne nomme pas exactement ce sujet", () => {
  const d = depot();
  d.ecrire(CARTE, carte("autre (ex sujet/demo)", "\nSessions: s1"));
  d.commit("docs(demo): sujet changé");
  refusSansRienPousser(d, "Sujet: sujet/autre (ex sujet/demo)", /plus exactement/);
});

test("refuse un changement de mode de la carte", () => {
  const d = depot();
  chmodSync(join(d.travail, CARTE), 0o755);
  d.commit("docs(demo): exécutable");
  refusSansRienPousser(d, "mode", /en place/);
});

test("refuse un nom de sujet vide", () => {
  const d = depot();
  assert.equal(lancer(d, "").status, 9);
});

test("refuse un sujet absent d'origin", () => {
  const d = depot();
  assert.equal(lancer(d, "fantome").status, 9);
});

// Ticket 109 (A-249, A-256 (8)) : `carte <nom>` joue le gate `tickets` du projet sur le sommet qui part, dans un
// worktree détaché, avant le push.
const worktrees = (d) => d.git("worktree", "list").split("\n").length;

test("gate tickets rouge sur le sommet : REFUS, sortie 9, rien de poussé, la dernière ligne du gate dite, aucun worktree laissé", () => {
  const d = depot({ gate: true });
  const avant = d.git("rev-parse", "origin/sujet/demo");
  d.ecrire(CARTE, carte("demo", "\nDépassements: GATE-ROUGE"));
  d.commit("docs(demo): dépassement");
  const sommet = d.git("rev-parse", "--short", "HEAD");
  // L'arbre de travail est vert : seul le commit qui part porte la carte rouge.
  d.ecrire(CARTE, carte("demo", "\nDépassements: —"));
  const r = lancer(d, "demo");
  assert.equal(r.status, 9, r.stdout + r.stderr);
  assert.ok(
    r.stdout.split("\n").includes(`REFUS : gate tickets rouge sur ${sommet} : ${CARTE} : cellule de ## Dépassements refusée ; corriger la carte, puis relancer`),
    r.stdout,
  );
  assert.equal(d.git("ls-remote", "origin", "refs/heads/sujet/demo").split(/\s/)[0], avant, "rien de poussé");
  assert.equal(worktrees(d), 1, d.git("worktree", "list"));
});

test("gate tickets vert : la carte est poussée ; en sortie 2 : « non joué », poussée ; absent du sommet : « absent du sommet », poussée", () => {
  const vert = depot({ gate: true });
  vert.ecrire(CARTE, carte("demo", "\nSessions: s1"));
  vert.commit("docs(demo): sessions");
  const v = lancer(vert, "demo");
  assert.equal(v.status, 0, v.stdout + v.stderr);
  assert.doesNotMatch(v.stdout, /gate tickets/);
  assert.equal(vert.git("ls-remote", "origin", "refs/heads/sujet/demo").split(/\s/)[0], vert.git("rev-parse", "HEAD"));
  assert.equal(worktrees(vert), 1);

  const deux = depot({ gate: true });
  deux.ecrire(CARTE, carte("demo", "\nNote: GATE-NON-JOUE"));
  deux.commit("docs(demo): note");
  const n = lancer(deux, "demo");
  assert.equal(n.status, 0, n.stdout + n.stderr);
  assert.match(n.stdout, /^gate tickets non joué \(sortie 2\)$/m);
  assert.equal(deux.git("ls-remote", "origin", "refs/heads/sujet/demo").split(/\s/)[0], deux.git("rev-parse", "HEAD"));
  assert.equal(worktrees(deux), 1);

  const absent = depot();
  absent.ecrire(CARTE, carte("demo", "\nNote: GATE-ROUGE"));
  absent.commit("docs(demo): note");
  const a = lancer(absent, "demo");
  assert.equal(a.status, 0, a.stdout + a.stderr);
  assert.match(a.stdout, /^gate tickets absent du sommet : non joué$/m);
  assert.equal(absent.git("ls-remote", "origin", "refs/heads/sujet/demo").split(/\s/)[0], absent.git("rev-parse", "HEAD"));
});

test("gate tickets : un worktree du sommet impossible refuse (9), rien de poussé, aucun fichier temporaire laissé", () => {
  const d = depot({ gate: true });
  const avant = d.git("rev-parse", "origin/sujet/demo");
  d.ecrire(CARTE, carte("demo", "\nSessions: s1"));
  d.commit("docs(demo): sessions");
  const vrai = execFileSync("sh", ["-c", "command -v git"], { encoding: "utf8" }).trim();
  const faux = join(d.racine, "bin", "git");
  writeFileSync(faux, `#!/bin/sh\nif [ "$1" = worktree ] && [ "$2" = add ]; then echo "fatal: disque plein" >&2; exit 128; fi\nexec ${JSON.stringify(vrai)} "$@"\n`);
  chmodSync(faux, 0o755);
  const temporaires = () => readdirSync(d.racine).filter((f) => f.startsWith("tmp."));
  const r = lancer(d, "demo");
  assert.equal(r.status, 9, r.stdout + r.stderr);
  assert.match(r.stdout, /^REFUS : worktree du sommet impossible \(fatal: disque plein\)/m);
  assert.equal(d.git("ls-remote", "origin", "refs/heads/sujet/demo").split(/\s/)[0], avant);
  assert.deepEqual(temporaires(), []);
});

test("gate tickets : le worktree du sommet lit le node_modules du dépôt, et ne le laisse pas derrière lui", () => {
  const d = depotJouet();
  formateur(d);
  // Un gate qui importe un paquet, comme `tickets.mjs` importe `@maj-agency/skills`, et dit d'où il tourne.
  d.ecrire("scripts/verify/tickets.mjs", 'import { DIT } from "paquet-jouet";\nconsole.log(`gate : ${DIT}, dans ${process.cwd()}`);\n');
  d.ecrire(CARTE, carte("demo"));
  d.commit("docs: carte");
  d.git("push", "-q", "origin", "HEAD:develop", "HEAD:refs/heads/sujet/demo");
  d.git("fetch", "-q", "origin");
  d.git("switch", "-q", "-c", "docs/demo-carte", "origin/sujet/demo");
  writeFileSync(join(d.travail, ".git/info/exclude"), "/node_modules\n");
  d.ecrire(CARTE, carte("demo", "\nSessions: s1"));
  d.commit("docs(demo): sessions");
  // Sans `node_modules` dans le dépôt, il n'y a rien à lier : le paquet manque au gate.
  const sans = lancer(d, "demo");
  assert.equal(sans.status, 9, sans.stdout + sans.stderr);
  assert.match(sans.stderr, /Cannot find package 'paquet-jouet'/);
  const paquet = join(d.travail, "node_modules/paquet-jouet");
  mkdirSync(paquet, { recursive: true });
  writeFileSync(join(paquet, "package.json"), '{"name":"paquet-jouet","type":"module","exports":"./index.mjs"}\n');
  writeFileSync(join(paquet, "index.mjs"), 'export const DIT = "paquet lu";\n');
  const r = lancer(d, "demo");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const dossier = /^gate : paquet lu, dans (.+)$/m.exec(r.stderr)?.[1];
  assert.ok(dossier, r.stderr);
  assert.notEqual(dossier, d.travail, "joué dans le worktree du sommet");
  assert.equal(existsSync(dossier), false, "le worktree et son lien sont retirés");
  assert.equal(worktrees(d), 1);
  assert.match(readFileSync(join(paquet, "index.mjs"), "utf8"), /paquet lu/, "le node_modules du dépôt reste entier");
});

test("gate tickets : le node_modules du dossier que nomme `paquet.dossier` est lié dans le worktree du sommet ; un nom refusé ne lie rien", () => {
  for (const [contrat, lie] of [['{"paquet":{"dossier":"outils"}}', true], ['{"paquet":{"dossier":"./outils"}}', false], ['{"paquet":"outils"}', false]]) {
    const d = depotJouet();
    formateur(d);
    d.ecrire("scripts/verify/tickets.mjs", 'import { existsSync } from "node:fs";\nconsole.log(`gate : outils ${existsSync("outils/node_modules/temoin")}`);\n');
    d.ecrire("outils/package.json", "{}\n");
    d.ecrire(".claude/chaine.json", `${contrat}\n`);
    d.ecrire(CARTE, carte("demo"));
    d.commit("docs: carte");
    d.git("push", "-q", "origin", "HEAD:develop", "HEAD:refs/heads/sujet/demo");
    d.git("fetch", "-q", "origin");
    d.git("switch", "-q", "-c", "docs/demo-carte", "origin/sujet/demo");
    writeFileSync(join(d.travail, ".git/info/exclude"), "node_modules\n");
    mkdirSync(join(d.travail, "outils/node_modules"), { recursive: true });
    writeFileSync(join(d.travail, "outils/node_modules/temoin"), "");
    d.ecrire(CARTE, carte("demo", "\nSessions: s1"));
    d.commit("docs(demo): sessions");
    const r = lancer(d, "demo");
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stderr, new RegExp(`gate : outils ${lie}`), contrat);
    assert.ok(existsSync(join(d.travail, "outils/node_modules/temoin")), "le dossier du dépôt reste entier");
    assert.equal(worktrees(d), 1);
  }
});

// Spec `couts-dossier`, A-4 : le conducteur écrit le fichier de coûts de son chantier par le même geste que sa carte.
const COUTS = "docs/couts/demo.md";
const couts = (sujet, suite = "") => `# Coûts : ${sujet}\n\nSujet: sujet/${sujet}\n\n| Session |${suite}\n`;
function depotAvecCouts() {
  const d = depot();
  d.ecrire(COUTS, couts("demo"));
  d.ecrire("docs/couts/autre.md", couts("autre"));
  d.ecrire("docs/couts/index.md", "# Index\n");
  d.commit("docs: coûts");
  d.git("push", "-q", "origin", "HEAD:refs/heads/sujet/demo");
  d.git("fetch", "-q", "origin");
  return d;
}

test("pousse le fichier de coûts du sujet, seul ou avant un commit de carte", () => {
  const d = depotAvecCouts();
  d.ecrire(COUTS, couts("demo", "\n| s1 |"));
  d.commit("docs(demo): coût");
  d.ecrire(CARTE, carte("demo", "\nSessions: s1"));
  d.commit("docs(demo): sessions");
  const r = lancer(d, "demo");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(d.git("ls-remote", "origin", "refs/heads/sujet/demo").split(/\s/)[0], d.git("rev-parse", "HEAD"));
});

test("refuse les coûts d'un autre sujet, l'index généré, un fichier de coûts créé, et la carte et les coûts dans un même commit", () => {
  const cas = [
    [{ "docs/couts/autre.md": couts("autre", "\n| s1 |") }, /ne déclarait pas/],
    [{ "docs/couts/index.md": "# Index\n\nSujet: sujet/demo\n" }, /index généré/],
    [{ "docs/couts/neuf.md": couts("demo") }, /en place/],
    [{ [COUTS]: couts("demo", "\n| s1 |"), [CARTE]: carte("demo", "\nSessions: s1") }, /autre chose/],
  ];
  for (const [fichiers, motif] of cas) {
    const d = depotAvecCouts();
    for (const [f, texte] of Object.entries(fichiers)) d.ecrire(f, texte);
    d.commit("docs: essai");
    refusSansRienPousser(d, Object.keys(fichiers).join(", "), motif);
  }
});
