// Banc de la commande `maj-scripts` (tickets 1 et 2 de tickets-et-documentation-dans-le-paquet) :
// node --test, sans dépendance, sur un dépôt jouet avec un `origin` local et un `gh` qui ne liste aucune PR.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, dirname, join } from "node:path";
import { after, test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { environnementDeBanc } from "../skills/monorepo/socle-monorepo/references/scripts/docs/environnement-de-banc.mjs";
import { SECTIONS_TRACKER, VALEURS_TRIAGE } from "./scripts/verify/tickets-regles.mjs";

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
  "  budget-contexte",
  "  cas-criticite",
  "  coherence-doc",
  "  couts",
  "  documentation",
  "  ecrans",
  "  image-planche",
  "  index-ecrans",
  "  migrer-couts",
  "  migrer-tickets",
  "  next-id",
  "  planche-capture",
  "  references-agent",
  "  renvois",
  "  ticket-libre",
  "  tickets",
  "  vagues",
  "",
].join("\n");

test("l'archive porte la commande, les vingt-quatre copies et les modules du paquet, sans test ni donnée de projet", () => {
  const sortie = execFileSync("npm", ["pack", "--json", "--dry-run"], {
    cwd: PAQUET,
    env: { ...ENV, npm_config_cache: temporaire() },
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  });
  const fichiers = JSON.parse(sortie)[0].files.map((f) => f.path);
  const copies = [
    ...["identifiants", "next-id", "next-id-branches", "pr-ouvertes", "archiver-tickets", "avancement", "avancement-regles", "couts", "couts-regles", "ligne-sujet", "migrer-couts", "migrer-tickets", "renvois", "ticket-libre", "vagues"].map((n) => `scripts/docs/${n}.mjs`),
    ...["tickets-regles", "tickets", "cas-criticite", "coherence-doc", "documentation", "documentation-regles", "budget-contexte", "references-agent", "references-agent-regles"].map((n) => `scripts/verify/${n}.mjs`),
  ];
  assert.equal(copies.length, 24);
  const propres = ["paquet-des-skills", "ecrans-regles", "index-ecrans", "image-planche", "planche-capture", "planches-regles"].map((n) => `scripts/docs/${n}.mjs`).concat("scripts/verify/ecrans.mjs");
  for (const f of ["maj-scripts.mjs", ...propres, ...copies]) assert.ok(fichiers.includes(f), `${f} absent de l'archive`);
  assert.deepEqual(fichiers.filter((f) => f.endsWith(".test.mjs")), []);
  // Tout ce que l'archive porte sous `scripts/` est un module : aucun fichier de données d'un projet.
  assert.deepEqual(fichiers.filter((f) => f.startsWith("scripts/")).sort(), [...copies, ...propres].sort());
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
  for (const nom of ["identifiants", "tickets-regles", "documentation-regles", "references-agent-regles", "paquet-des-skills", "--help", "next-id.mjs", "../maj-preuves", "constructor", ""]) {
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

// ── Les six contrôles (ticket 2) ──────────────────────────────────────────────────────────────────────────────────

const SKILLS = {
  socle: "skills/monorepo/socle-monorepo/references/scripts",
  tickets: "skills/chaine/tickets/references/scripts",
  documenter: "skills/chaine/documenter/references/scripts",
};
const TICKET = "docs/features/socle/all/issues/SPEC_ALL_SOC-1-socle.01.issue.md";
const REGLE = "docs/metier/regles/all/RULE_ALL_SOC-1.md";
const unTicket = ({ entete = "", preuve = "`outils/total.test.mjs` « le total »", blocage = "—" } = {}) =>
  `# Un ticket\n\nStatus: ready-for-agent\nType: task\n${entete}Blocked by: ${blocage}\nModèle: sonnet\nFichiers chauds: \`a.ts\`\n\n## Où\n\n- a.ts\n\n## Décisions\n\n- aucune\n\n## Surfaces\n\n| Surface | Preuve |\n| --- | --- |\n| total | ${preuve} |\n\n## Vérification\n\n- les bancs\n`;
const FICHE = '---\npaths:\n  - "**/*.md"\n---\n# Documenter\n\nFichiers de règle : `docs/metier/regles/**/*.md`.\n\n## Le glossaire\n\nInterdit dans une entrée : « doit ».\n';
const glossaire = (definition) => `# Glossaire\n\n## Facturation\n\n**total** — Total : ${definition}.\n`;
const UNE_REGLE = "---\nid: RULE_ALL_SOC-1\ncriticality:\n  level: high\ncases:\n  - { id: nominal, kind: nominal }\n---\n\nLe total.\n";

/** Le dépôt des contrôles : les scripts des trois skills, le lecteur d'en-têtes, le paquet installé, et des données saines. */
function depotDesControles(dossier) {
  const d = depot(dossier);
  cpSync(join(RACINE, SKILLS.documenter), join(d, "scripts"), { recursive: true });
  cpSync(join(RACINE, "skills/chaine/fusionner/scripts/double-relecture.mjs"), join(d, "scripts/chaine/double-relecture.mjs"));
  ecrire(join(d, ".gitignore"), "node_modules/\n");
  ecrire(join(d, "scripts/verify/tickets-dette.json"), '{ "tickets": [], "cartes": [] }\n');
  ecrire(join(d, "CLAUDE.md"), "# Projet\n");
  ecrire(join(d, ".claude/rules/documentation.md"), FICHE);
  ecrire(join(d, "GLOSSARY.md"), glossaire("la somme des lignes"));
  // Les deux fiches que le gate `tickets` exige, réduites à ce qu'il y cherche.
  ecrire(join(d, "docs/agents/issue-tracker.md"), SECTIONS_TRACKER.map((titre) => `## ${titre}\n`).join("\n"));
  ecrire(join(d, "docs/agents/triage-labels.md"), VALEURS_TRIAGE.map((valeur) => `- ${valeur}\n`).join(""));
  ecrire(join(d, REGLE), UNE_REGLE);
  ecrire(join(d, TICKET.replace(".01.", ".02.")), unTicket());
  ecrire(join(d, TICKET), unTicket());
  ecrire(join(d, "outils/total.test.mjs"), 'test("le total", () => {});\n');
  git(d, "add", "-A");
  git(d, "commit", "-qm", "controles");
  git(d, "push", "-q", "origin", "develop");
  // Sans ce lien, la copie du projet ne juge pas les preuves.
  mkdirSync(join(d, "node_modules/@maj-agency"), { recursive: true });
  symlinkSync(PAQUET, join(d, "node_modules/@maj-agency/skills"));
  return d;
}
const controles = depotDesControles();

/** Joue `action` avec ces fichiers écrits (`null` : retiré), puis remet le dépôt dans son état. */
function avec(dossier, fichiers, action) {
  const avant = Object.keys(fichiers).map((f) => {
    const chemin = join(dossier, f);
    return [chemin, existsSync(chemin) ? readFileSync(chemin) : null];
  });
  const poser = (chemin, texte) => (texte === null ? rmSync(chemin, { force: true }) : ecrire(chemin, texte));
  try {
    for (const [f, texte] of Object.entries(fichiers)) poser(join(dossier, f), texte);
    return action();
  } finally {
    for (const [chemin, texte] of avant) poser(chemin, texte);
  }
}

/** La copie du projet, jouée comme le projet la joue. */
const parLaCopie = (nom, args, { cwd = controles } = {}) => {
  const r = spawnSync(process.execPath, [join(controles, `scripts/verify/${nom}.mjs`), ...args], { cwd, env: ENV, encoding: "utf8", input: "" });
  return { status: r.status, stdout: r.stdout, stderr: r.stderr };
};

/** Le même rendu par la copie du projet et par la commande, avec ce code ; le rend. */
function memeControle(nom, args, code) {
  const attendu = parLaCopie(nom, args);
  const rendu = jouer([nom, ...args], { cwd: controles });
  assert.deepEqual(rendu, attendu, `${nom} ${args.join(" ")}`);
  assert.equal(rendu.status, code, `${nom} : ${rendu.stdout}${rendu.stderr}`);
  return rendu;
}

const corps = (cas) =>
  `## Criticité\n\n\`node scripts/criticite/contexte-regle.mjs RULE_ALL_SOC-1\`\n\nagent maj-skills:classeur-de-criticite\n\n\`\`\`yaml\ncases:\n  - id: ${cas}\n\`\`\`\n`;
const CORPS = { [REGLE]: UNE_REGLE, "corps.md": corps("nominal") };

// Pour chaque contrôle : ses arguments, ce qu'il faut pour réussir, puis pour sortir en écart.
const CONTROLES = {
  tickets: { args: [], succes: {}, ecart: { [TICKET]: unTicket({ preuve: "à écrire" }) } },
  "cas-criticite": { args: ["--corps", "corps.md"], succes: CORPS, ecart: { ...CORPS, "corps.md": corps("arrondi") } },
  "coherence-doc": { args: [], succes: {}, ecart: { [TICKET]: `${unTicket()}\nVoir SPEC_ALL_SOC-1.02.\n` } },
  documentation: { args: [], succes: {}, ecart: { "GLOSSARY.md": glossaire("ce qui doit être payé") } },
  "budget-contexte": { args: [], succes: {}, ecart: { "CLAUDE.md": "ligne\n".repeat(201) } },
  "references-agent": { args: [], succes: {}, ecart: { "CLAUDE.md": "# Projet\n\nVoir `docs/absent.md`.\n" } },
};

for (const [nom, { args, succes, ecart }] of Object.entries(CONTROLES)) {
  test(`${nom} : le même rendu que la copie du projet, en succès et en écart`, () => {
    avec(controles, succes, () => memeControle(nom, args, 0));
    avec(controles, ecart, () => memeControle(nom, args, 1));
  });
}

test("les autres contrôles rendent depuis docs/ ce qu'ils rendent depuis la racine", () => {
  for (const nom of ["tickets", "coherence-doc", "documentation", "budget-contexte", "references-agent"]) {
    const racine = jouer([nom], { cwd: controles });
    assert.equal(racine.status, 0, `${nom} : ${racine.stdout}${racine.stderr}`);
    assert.deepEqual(jouer([nom], { cwd: join(controles, "docs") }), racine, nom);
  }
});

test("cas-criticite juge le dossier courant : la racine, pas un sous-dossier", () => {
  avec(controles, CORPS, () => {
    memeControle("cas-criticite", ["--corps", "corps.md"], 0);
    const r = jouer(["cas-criticite", "--corps", join(controles, "corps.md")], { cwd: join(controles, "docs") });
    assert.equal(r.status, 2, r.stdout);
    assert.match(r.stderr, /double-relecture\.mjs introuvable/);
  });
});

// Au pivot 3 en `enforce`, une règle haute exige P2 pour son cas nominal : seul `cheminsDuProjet` range `outils/` en P2.
const PIVOT = {
  [REGLE]: UNE_REGLE,
  ".claude/chaine.json": '{ "regles": { "schema": 3, "preuves": "enforce" } }\n',
  [TICKET]: unTicket({ entete: "Règles: RULE_ALL_SOC-1\n", preuve: "`outils/total.test.mjs` « [RULE_ALL_SOC-1#nominal] le total »" }),
};
const GRILLE = "scripts/verify/preuves-grille.json";

test("tickets juge les preuves avec la grille du projet", () => {
  avec(controles, { ...PIVOT, [GRILLE]: '{ "cheminsDuProjet": [{ "motif": "outils/**", "niveau": "P2" }] }\n' }, () => memeControle("tickets", [], 0));
  avec(controles, PIVOT, () => memeControle("tickets", [], 1));
  avec(controles, { ...PIVOT, [GRILLE]: '{ "cheminsDuProjet": "outils" }\n' }, () => memeControle("tickets", [], 2));
});

test("le réglage `paquet` : valide, le contrôle passe ; mal formé, le refus de la copie", () => {
  avec(controles, { ".claude/chaine.json": '{ "paquet": { "dossier": "outils" } }\n' }, () => {
    const r = jouer(["tickets"], { cwd: controles });
    assert.equal(r.status, 0, `${r.stdout}${r.stderr}`);
  });
  avec(controles, { ".claude/chaine.json": '{ "paquet": { "dossier": "../x" } }\n' }, () => memeControle("tickets", [], 2));
});

const CRITICITE = { ".claude/chaine.json": '{ "relecture": { "double": "criticite" } }\n', [TICKET]: unTicket({ entete: "Règles: RULE_ALL_SOC-1\nRelecture: double\n" }), ...CORPS };
const LECTEUR = "scripts/chaine/double-relecture.mjs";

test("le lecteur d'en-têtes est celui du projet", () => {
  const temoin = "const refuser = () => {\n  throw new Error('refus du témoin');\n};\nexport const enTeteDeRegle = refuser;\nexport const casDeRegle = refuser;\nexport const reglesDeLIndex = refuser;\n";
  avec(controles, { ...CRITICITE, [LECTEUR]: temoin }, () => {
    for (const [nom, args] of [["tickets", []], ["cas-criticite", ["--corps", "corps.md"]]]) {
      const r = memeControle(nom, args, 1);
      assert.match(`${r.stdout}${r.stderr}`, /refus du témoin/, nom);
    }
  });
  avec(controles, { ...CRITICITE, [LECTEUR]: null }, () => {
    memeControle("tickets", [], 2);
    memeControle("cas-criticite", ["--corps", "corps.md"], 2);
  });
  avec(controles, { ...CRITICITE, ".claude/chaine.json": '{ "relecture": {} }\n', [LECTEUR]: null }, () => {
    assert.match(memeControle("tickets", [], 0).stdout, /double-relecture\.mjs introuvable/);
  });
});

test("un fichier de données absent : le code de la copie du projet, et le fichier nommé", () => {
  for (const [fichier, nom, code] of [
    ["glossaire-dette.json", "documentation", 0],
    ["tickets-dette.json", "tickets", 1],
    ["references-agent-dette.json", "references-agent", 1],
    ["references-agent-integrees.json", "references-agent", 1],
  ]) {
    avec(controles, { [`scripts/verify/${fichier}`]: null }, () => {
      const rendu = jouer([nom], { cwd: controles });
      assert.equal(rendu.status, code, `${fichier} : ${rendu.stderr}`);
      assert.equal(parLaCopie(nom, []).status, code, fichier);
      if (code === 1) assert.ok(rendu.stderr.includes(join(controles, "scripts/verify", fichier)), rendu.stderr);
    });
  }
});

/** Le contenu de chaque fichier d'un dossier. */
const contenu = (dossier) =>
  Object.fromEntries(
    readdirSync(dossier, { recursive: true, withFileTypes: true })
      .filter((e) => e.isFile())
      .map((e) => join(e.parentPath, e.name))
      .sort()
      .map((f) => [f, readFileSync(f, "utf8")]),
  );

test("tickets --elaguer écrit la dette du projet, rien dans le paquet", () => {
  const commande = copieDuPaquet("elaguer");
  const avant = contenu(dirname(commande));
  const dette = "scripts/verify/tickets-dette.json";
  avec(controles, { [dette]: `{ "tickets": ["${TICKET}"], "cartes": [] }\n` }, () => {
    const r = jouer(["tickets", "--elaguer"], { cwd: controles, commande });
    assert.equal(r.status, 0, r.stderr);
    assert.deepEqual(JSON.parse(readFileSync(join(controles, dette), "utf8")).tickets, []);
  });
  assert.deepEqual(contenu(dirname(commande)), avant);
});

const COHERENCE = /^coherence-doc : OK — /m;

test("le chemin réel : par un lien vers le paquet ou vers la commande, le contrôle est joué", () => {
  const dossier = join(temporaire(), "paquet");
  symlinkSync(PAQUET, dossier);
  const fichier = join(temporaire(), "maj-scripts.mjs");
  symlinkSync(COMMANDE, fichier);
  for (const commande of [join(dossier, "maj-scripts.mjs"), fichier]) {
    for (const node of [[], ["--preserve-symlinks-main"]]) {
      const r = jouer(["coherence-doc"], { cwd: controles, commande, node });
      assert.equal(r.status, 0, r.stderr);
      assert.match(r.stdout, COHERENCE, `${commande} ${node.join(" ")}`);
    }
  }
});

test("le script à lancer introuvable : l'erreur préfixée qui le nomme, code 2", () => {
  const commande = copieDuPaquet("ampute");
  rmSync(join(dirname(commande), "scripts/verify/tickets.mjs"));
  const r = jouer(["tickets"], { cwd: controles, commande });
  assert.equal(r.status, 2);
  assert.equal(r.stdout, "");
  assert.match(r.stderr, /^maj-scripts : .*scripts\/verify\/tickets\.mjs/);
});

test("le paquet et le projet sous un dossier à espace et à accent", () => {
  const cwd = depotDesControles(join(temporaire(), "dépôt à part"));
  const commande = copieDuPaquet("paquet à part");
  for (const [nom, ligne] of [["coherence-doc", COHERENCE], ["documentation", /^documentation : OK — /m]]) {
    const r = jouer([nom], { cwd, commande });
    assert.equal(r.status, 0, `${nom} : ${r.stderr}`);
    assert.match(r.stdout, ligne);
  }
});
