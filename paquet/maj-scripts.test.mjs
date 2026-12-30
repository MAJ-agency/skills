// Banc de la commande `maj-scripts` (ticket 1 de tickets-et-documentation-dans-le-paquet, décisions 2 à 9) :
// node --test, sans dépendance, sur un dépôt jouet avec un `origin` local et un `gh` qui ne liste aucune PR.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { chmodSync, cpSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, dirname, join } from "node:path";
import { after, test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { environnementDeBanc } from "../skills/monorepo/socle-monorepo/references/scripts/docs/environnement-de-banc.mjs";

const PAQUET = dirname(fileURLToPath(import.meta.url));
const RACINE = join(PAQUET, "..");
const COMMANDE = join(PAQUET, "maj-scripts.mjs");

const temporaires = [];
after(() => temporaires.forEach((d) => rmSync(d, { recursive: true, force: true })));
const temporaire = () => {
  const d = realpathSync(mkdtempSync(join(tmpdir(), "maj-scripts-")));
  temporaires.push(d);
  return d;
};
const ecrire = (chemin, texte) => {
  mkdirSync(dirname(chemin), { recursive: true });
  writeFileSync(chemin, texte);
};

const outils = temporaire();
ecrire(join(outils, "gh"), "#!/bin/sh\nexit 0\n");
chmodSync(join(outils, "gh"), 0o755);
const ENV = {
  ...environnementDeBanc(),
  PATH: [outils, dirname(process.execPath), process.env.PATH].join(delimiter),
  GIT_CONFIG_GLOBAL: "/dev/null",
  GIT_AUTHOR_NAME: "banc",
  GIT_AUTHOR_EMAIL: "banc@example.invalid",
  GIT_COMMITTER_NAME: "banc",
  GIT_COMMITTER_EMAIL: "banc@example.invalid",
};
delete ENV.PROJET_RACINE;

const git = (cwd, ...args) => execFileSync("git", args, { cwd, env: ENV, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
const jouer = (args, { cwd, env = {}, commande = COMMANDE, node = [], input = "" }) => {
  const r = spawnSync(process.execPath, [...node, commande, ...args], { cwd, env: { ...ENV, ...env }, encoding: "utf8", input });
  return { status: r.status, stdout: r.stdout, stderr: r.stderr };
};

/** Un dépôt jouet posé comme un projet : les scripts du plugin sous `scripts/`, une ADR, un ticket, un `origin`. */
function depot(dossier = join(temporaire(), "projet")) {
  const origine = join(temporaire(), "origine.git");
  git(RACINE, "init", "-q", "--bare", "-b", "develop", origine);
  git(RACINE, "init", "-q", "-b", "develop", dossier);
  for (const source of ["skills/monorepo/socle-monorepo/references/scripts", "skills/chaine/tickets/references/scripts"]) {
    cpSync(join(RACINE, source), join(dossier, "scripts"), { recursive: true });
  }
  ecrire(join(dossier, "docs/adr/ADR_ALL_ARC-1-premiere.md"), "# Première\n");
  ecrire(
    join(dossier, "docs/features/socle/all/issues/SPEC_ALL_SOC-1-socle.01.issue.md"),
    "# Un ticket\n\nStatus: ready-for-agent\nType: task\nBlocked by: —\nFichiers chauds: `a.ts`\n",
  );
  git(dossier, "add", "-A");
  git(dossier, "commit", "-qm", "depart");
  git(dossier, "remote", "add", "origin", origine);
  git(dossier, "push", "-q", "origin", "develop");
  return dossier;
}
const jouet = depot();
const NEXT_ID = ["next-id", "ADR", "ALL", "ARC"];
const rendDeux = (r) => assert.deepEqual(r, { status: 0, stdout: "2\n", stderr: "" });

const USAGE = [
  "usage, depuis le projet : maj-scripts <script> [arguments]",
  "  archiver-tickets",
  "  avancement",
  "  couts",
  "  migrer-couts",
  "  migrer-tickets",
  "  next-id",
  "  renvois",
  "  ticket-libre",
  "  vagues",
  "",
].join("\n");

test("l'archive porte la commande et les seize copies, sans aucun test", () => {
  const sortie = execFileSync("npm", ["pack", "--json", "--dry-run"], {
    cwd: PAQUET,
    env: { ...ENV, npm_config_cache: temporaire() },
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  });
  const fichiers = JSON.parse(sortie)[0].files.map((f) => f.path);
  const copies = [
    ...["identifiants", "next-id", "next-id-branches", "pr-ouvertes", "archiver-tickets", "avancement", "avancement-regles", "couts", "couts-regles", "ligne-sujet", "migrer-couts", "migrer-tickets", "renvois", "ticket-libre", "vagues"].map((n) => `scripts/docs/${n}.mjs`),
    "scripts/verify/tickets-regles.mjs",
  ];
  for (const f of ["maj-scripts.mjs", ...copies]) assert.ok(fichiers.includes(f), `${f} absent de l'archive`);
  assert.deepEqual(fichiers.filter((f) => f.endsWith(".test.mjs")), []);
});

test("la commande a sa première ligne, son mode 755 et n'importe que node:", () => {
  const source = readFileSync(COMMANDE, "utf8");
  assert.equal(source.split("\n")[0], "#!/usr/bin/env node");
  assert.match(git(RACINE, "ls-files", "-s", "paquet/maj-scripts.mjs"), /^100755 /);
  const imports = [...source.matchAll(/(?:\bfrom\s+|\bimport\s*\(\s*|^import\s+)['"]([^'"]+)['"]/gm)].map((m) => m[1]);
  assert.ok(imports.length > 0);
  assert.deepEqual(imports.filter((i) => !i.startsWith("node:")), []);
});

test("sans argument : l'usage sur la sortie standard, code 0", () => {
  assert.deepEqual(jouer([], { cwd: temporaire() }), { status: 0, stdout: USAGE, stderr: "" });
});

test("un nom inconnu : son message et l'usage sur la sortie d'erreur, code 2", () => {
  // Hors d'un dépôt git : le nom est refusé avant que la racine soit cherchée.
  const cwd = temporaire();
  for (const nom of ["identifiants", "tickets-regles", "--help", "next-id.mjs", "../maj-preuves", "constructor", ""]) {
    assert.deepEqual(jouer([nom], { cwd }), { status: 2, stdout: "", stderr: `maj-scripts : script inconnu « ${nom} »\n${USAGE}` });
  }
});

test("la racine : le même rendu depuis un sous-dossier et depuis la racine", () => {
  const racine = jouer(NEXT_ID, { cwd: jouet });
  rendDeux(racine);
  assert.deepEqual(jouer(NEXT_ID, { cwd: join(jouet, "docs") }), racine);
});

test("la racine d'un worktree est celle du worktree", () => {
  const principal = depot();
  const arbre = join(temporaire(), "arbre");
  git(principal, "worktree", "add", "-q", "-b", "travail", arbre);
  ecrire(join(arbre, "docs/adr/ADR_ALL_ARC-2-seconde.md"), "# Seconde\n");
  assert.equal(jouer(NEXT_ID, { cwd: join(arbre, "docs") }).stdout, "3\n");
  rendDeux(jouer(NEXT_ID, { cwd: principal }));
});

test("PROJET_RACINE donnée passe telle quelle ; vide, elle est ignorée", () => {
  assert.equal(jouer(NEXT_ID, { cwd: temporaire(), env: { PROJET_RACINE: jouet } }).stdout, "2\n");
  // Depuis un autre dépôt git, où git seul donnerait 3 : la variable l'emporte.
  const autre = depot();
  ecrire(join(autre, "docs/adr/ADR_ALL_ARC-2-seconde.md"), "# Seconde\n");
  assert.equal(jouer(NEXT_ID, { cwd: autre }).stdout, "3\n");
  assert.equal(jouer(NEXT_ID, { cwd: autre, env: { PROJET_RACINE: jouet } }).stdout, "2\n");
  rendDeux(jouer(NEXT_ID, { cwd: jouet, env: { PROJET_RACINE: "" } }));
});

test("hors d'un dépôt git, ou sans git : message et code 2", () => {
  const dehors = temporaire();
  const refus = (cwd) => ({ status: 2, stdout: "", stderr: `maj-scripts : aucun dépôt git ici (${cwd})\n` });
  assert.deepEqual(jouer(NEXT_ID, { cwd: dehors }), refus(dehors));
  assert.deepEqual(jouer(NEXT_ID, { cwd: jouet, env: { PATH: temporaire() } }), refus(jouet));
});

/** Joue le script du plugin posé dans le dépôt jouet puis la commande, et exige le même rendu. */
function memeRendu(nom, args, code) {
  const r = spawnSync(process.execPath, [`scripts/docs/${nom}.mjs`, ...args], { cwd: jouet, env: ENV, encoding: "utf8", input: "" });
  const attendu = { status: r.status, stdout: r.stdout, stderr: r.stderr };
  assert.deepEqual(jouer([nom, ...args], { cwd: jouet }), attendu, `${nom} ${args.join(" ")}`);
  if (code !== undefined) assert.equal(attendu.status, code, `${nom} : ${attendu.stderr}`);
}

test("un code autre que 0 et 2 : couts --verify sur un index périmé rend 1", () => {
  memeRendu("couts", ["--verify"], 1);
});

test("chacun des neuf scripts rend ce que rend le script du plugin", () => {
  memeRendu("next-id", ["ADR", "ALL", "ARC"], 0);
  memeRendu("avancement", ["SPEC_ALL_SOC-1"], 0);
  memeRendu("vagues", ["SPEC_ALL_SOC-1"], 0);
  memeRendu("couts", [], 0);
  memeRendu("ticket-libre", ["SPEC_ALL_SOC-1.01"], 0);
  memeRendu("archiver-tickets", [], 0);
  memeRendu("migrer-couts", []);
  memeRendu("migrer-tickets", []);
  memeRendu("renvois", []);
});

/** Une copie du paquet dans un dossier de ce nom : la commande de la copie. */
function copieDuPaquet(nom) {
  const copie = join(temporaire(), nom);
  cpSync(PAQUET, copie, { recursive: true });
  return join(copie, "maj-scripts.mjs");
}

test("les arguments, l'entrée et le dossier courant arrivent tels quels", () => {
  const commande = copieDuPaquet("temoin");
  ecrire(
    join(dirname(commande), "scripts/docs/next-id.mjs"),
    'import { readFileSync } from "node:fs";\nprocess.stdout.write(JSON.stringify({ args: process.argv.slice(2), cwd: process.cwd(), entree: readFileSync(0, "utf8") }));\n',
  );
  const args = ["un deux  trois", "", "--", "é à"];
  const cwd = join(jouet, "docs");
  const r = jouer(["next-id", ...args], { cwd, commande, input: "entrée\n" });
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(JSON.parse(r.stdout), { args, cwd, entree: "entrée\n" });
});

test("un script arrêté par SIGTERM : code 143", () => {
  const commande = copieDuPaquet("signal");
  ecrire(join(dirname(commande), "scripts/docs/next-id.mjs"), 'process.kill(process.pid, "SIGTERM");\nsetInterval(() => {}, 1000);\n');
  assert.equal(jouer(["next-id"], { cwd: jouet, commande }).status, 143);
});

test("un lancement impossible : l'erreur préfixée, code 2", () => {
  const module = join(temporaire(), "sans-node.mjs");
  ecrire(module, 'process.execPath = "/introuvable/node";\n');
  const r = jouer(["next-id"], { cwd: jouet, node: ["--import", pathToFileURL(module).href] });
  assert.equal(r.status, 2);
  assert.match(r.stderr, /^maj-scripts : .*\/introuvable\/node/);
});

test("le paquet installé sous un dossier à espace, à accent, ou lancé par un lien symbolique", () => {
  const lien = join(temporaire(), "maj-scripts");
  symlinkSync(copieDuPaquet("lie"), lien);
  for (const commande of [copieDuPaquet("avec espace"), copieDuPaquet("accentué"), lien]) {
    rendDeux(jouer(NEXT_ID, { cwd: jouet, commande }));
  }
});

test("un dépôt sous un dossier à espace et à accent", () => {
  rendDeux(jouer(NEXT_ID, { cwd: depot(join(temporaire(), "dépôt à part")) }));
});
