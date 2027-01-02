// Banc du skill `maquette` (ticket maquette 4) : son exemple, posé dans un dépôt jouet, devant les commandes du paquet ;
// les commandes, les fichiers et la grille que ses textes citent. Données fictives. node --test, sans dépendance.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";
import { enTeteEnObjet } from "../paquet/en-tete-de-regle.mjs";
import { avecEmpreinte } from "../paquet/scripts/docs/planches-regles.mjs";
import { environnementDeBanc } from "../skills/monorepo/socle-monorepo/references/scripts/docs/environnement-de-banc.mjs";

const RACINE = fileURLToPath(new URL("..", import.meta.url));
const SKILL = join(RACINE, "skills/chaine/maquette");
const COMMANDE = join(RACINE, "paquet/maj-scripts.mjs");
const SPEC = join(RACINE, "docs/issues/maquette/maquette.spec.md");
const ENV = { ...environnementDeBanc(), GIT_CONFIG_GLOBAL: "/dev/null" };
delete ENV.PROJET_RACINE;

const temporaires = [];
after(() => temporaires.forEach((d) => rmSync(d, { recursive: true, force: true })));

const exemple = (nom) => readFileSync(join(SKILL, "references/exemple", nom), "utf8");
const empreinte = (texte) => createHash("sha256").update(texte).digest("hex");
// Un PNG d'un pixel : l'image qu'un écran validé demande.
const PIXEL = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAAC0lEQVR4nGNgAAIAAAUAAXpeqz8AAAAASUVORK5CYII=", "base64");

const FICHE = enTeteEnObjet(exemple("fiche.md"));
const CHEMIN_DE_FICHE = "docs/design/ecrans/all/SCR_ALL_LIC-1-confirmation-de-renouvellement.md";
const PLANCHE = `docs/design/planches/${FICHE.boards[0].file}`;
const REGLAGE = JSON.parse(exemple("chaine.json")).maquettes;

const ecrire = (racine, chemin, contenu) => {
  mkdirSync(dirname(join(racine, chemin)), { recursive: true });
  writeFileSync(join(racine, chemin), contenu);
};

/** L'exemple, chaque fichier à sa place, et l'image de sa planche. */
function depot() {
  const racine = realpathSync(mkdtempSync(join(tmpdir(), "maquette-")));
  temporaires.push(racine);
  execFileSync("git", ["init", "-q"], { cwd: racine, env: ENV });
  ecrire(racine, ".claude/chaine.json", exemple("chaine.json"));
  ecrire(racine, CHEMIN_DE_FICHE, exemple("fiche.md"));
  ecrire(racine, PLANCHE, exemple("planche.html"));
  ecrire(racine, PLANCHE.replace(/\.html$/, ".png"), avecEmpreinte(PIXEL, empreinte(exemple("planche.html"))));
  ecrire(racine, REGLAGE.contextes.ALL.personas, exemple("personas.md"));
  ecrire(racine, REGLAGE.contextes.ALL.parcours, exemple("parcours.md"));
  return racine;
}

const lancer = (racine, ...args) => spawnSync(process.execPath, [COMMANDE, ...args], { cwd: racine, env: ENV, encoding: "utf8" });

/** La ligne de l'écran dans l'index refait. */
function ligneDeLIndex(racine) {
  const r = lancer(racine, "index-ecrans");
  assert.equal(r.status, 0, r.stderr);
  const lignes = readFileSync(join(racine, "docs/design/ecrans/index.md"), "utf8").split("\n").filter((l) => l.startsWith("| [SCR_"));
  assert.equal(lignes.length, 1);
  return lignes[0];
}

/** Tous les fichiers sous `references/`, relatifs au dossier du skill. */
const references = (dossier = join(SKILL, "references")) =>
  readdirSync(dossier, { withFileTypes: true }).flatMap((e) => {
    const chemin = join(dossier, e.name);
    return e.isDirectory() ? references(chemin) : [relative(SKILL, chemin)];
  });
const TEXTES = ["SKILL.md", ...references().filter((c) => c.endsWith(".md") && !c.includes("/exemple/"))];
const lire = (chemin) => readFileSync(join(SKILL, chemin), "utf8");

test("l'exemple passe le contrôle", () => {
  const racine = depot();
  const r = lancer(racine, "ecrans");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /1 fiche\(s\), aucun écart/);
  assert.match(ligneDeLIndex(racine), /\| validé \|/);
});

test("l'exemple entre dans l'index", () => {
  const ligne = ligneDeLIndex(depot());
  assert.ok(ligne.startsWith(`| [${FICHE.id}](all/`), ligne);
  assert.ok(ligne.includes(`| ${FICHE.title} |`), ligne);
  assert.ok(ligne.includes("[Renouveler une licence](../../produit/DOC_ALL_PRD-2-parcours.md)"), ligne);
});

test("l'exemple avant et après une retouche", () => {
  const racine = depot();
  const sansValidation = exemple("fiche.md").replace(/^validation:\n(?: .*\n)+/m, "");
  assert.equal(enTeteEnObjet(sansValidation).validation, undefined);
  ecrire(racine, CHEMIN_DE_FICHE, sansValidation);
  const brouillon = lancer(racine, "ecrans");
  assert.equal(brouillon.status, 0, brouillon.stderr);
  assert.match(ligneDeLIndex(racine), /\| brouillon \|/);

  ecrire(racine, CHEMIN_DE_FICHE, exemple("fiche.md"));
  ecrire(racine, PLANCHE, `${exemple("planche.html")}\n`);
  const retouchee = lancer(racine, "ecrans");
  assert.equal(retouchee.status, 1, retouchee.stdout);
  assert.ok(retouchee.stderr.includes(`${CHEMIN_DE_FICHE} : ${FICHE.id} à revalider`), retouchee.stderr);
});

test("la forme des jetons", () => {
  const jetons = JSON.parse(exemple("jetons.json"));
  const noms = [];
  for (const famille of ["color", "spacing", "radius"]) {
    assert.ok(Array.isArray(jetons[famille].tokens) && jetons[famille].tokens.length > 0, `${famille}.tokens`);
    for (const jeton of jetons[famille].tokens) {
      assert.match(jeton.name, /^[A-Za-z0-9][A-Za-z0-9_.-]*$/);
      assert.ok(jeton.value, `${jeton.name} : value`);
      assert.ok(jeton.usage, `${jeton.name} : usage`);
      noms.push(jeton.name);
    }
  }
  assert.equal(new Set(noms).size, noms.length, "un nom de jeton sert une seule fois");
  const themes = jetons.color.themes.map((t) => t.id);
  for (const { name, value } of jetons.color.tokens) for (const theme of themes) assert.match(value[theme], /^#[0-9a-f]{6}$/, `${name}, ${theme}`);
  assert.ok(jetons.type.groups.length > 0);
  for (const groupe of jetons.type.groups) assert.ok(Array.isArray(groupe.styles) && groupe.styles.length > 0, `${groupe.name} : styles`);
});

test("les personas de l'exemple", () => {
  const personas = exemple("personas.md").split(/^## /m).slice(1);
  for (const p of personas) assert.match(p, /^Validé par : \S.*, le \d{4}-\d{2}-\d{2}$/m, p.split("\n")[0]);
  const noms = personas.map((p) => p.split("\n")[0].trim());
  assert.ok(noms.includes(FICHE.persona), `${FICHE.persona} parmi ${noms.join(", ")}`);
});

test("les commandes citées", () => {
  const usage = spawnSync(process.execPath, [COMMANDE], { env: ENV, encoding: "utf8" }).stdout;
  const connues = new Set([...usage.matchAll(/^ {2}(\S+)$/gm)].map((m) => m[1]));
  const citees = new Map();
  for (const texte of TEXTES) for (const m of lire(texte).matchAll(/maj-scripts\s+([a-z][a-z-]*)/g)) citees.set(m[1], texte);
  for (const nom of ["ecrans", "index-ecrans", "image-planche", "planche-capture", "next-id"]) assert.ok(citees.has(nom), `${nom} n'est cité nulle part`);
  for (const [nom, texte] of citees) assert.ok(connues.has(nom), `${texte} : maj-scripts ${nom} n'existe pas`);
});

test("la grille d'ergonomie", () => {
  const questions = (texte) => [...texte.matchAll(/^(\d)\. (.+ \?)$/gm)].map((m) => `${m[1]}. ${m[2]}`);
  const section = readFileSync(SPEC, "utf8").split(/^### /m).find((s) => s.startsWith("La grille d'ergonomie"));
  const attendues = questions(section ?? "");
  assert.equal(attendues.length, 7);
  assert.deepEqual(questions(lire("references/relecture.md")), attendues);
  for (const texte of TEXTES.filter((t) => t !== "references/relecture.md"))
    for (const q of attendues) assert.ok(!lire(texte).includes(q.slice(3)), `${texte} redit la question ${q}`);
});

test("les références du skill", () => {
  const cites = new Set();
  for (const texte of TEXTES) {
    for (const [, cible] of lire(texte).matchAll(/\]\(([^)#\s]+)(?:#[^)]*)?\)/g)) {
      if (/^https?:/.test(cible)) continue;
      const chemin = join(SKILL, dirname(texte), cible);
      assert.ok(existsSync(chemin), `${texte} : ${cible} n'existe pas`);
      if (relative(SKILL, chemin) !== texte) cites.add(relative(SKILL, chemin));
    }
  }
  assert.deepEqual(references().filter((c) => !cites.has(c)), [], "fichiers de references/ que rien ne cite");
});
