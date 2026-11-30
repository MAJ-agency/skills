// La couche 2 du banc du dépôt public (`depot-public-mots.mjs`, ticket 125), éprouvée sur des mots fictifs : casse,
// accents, mot entier, forme de plusieurs mots, CRLF, chemin qui porte la forme, erreur de lecture, `--fichier`,
// secret absent, vide ou mal formé. Dans chaque cas, la sortie ne contient jamais la forme, casse et accents ignorés.
//
// Le script n'est jamais lancé ici avec le secret de l'environnement : tout appel passe par `lancer`, qui pose
// `DEPOT_PUBLIC_MOTS` à la valeur jouet donnée ou le retire.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";
import { environnementDeBanc } from "../skills/chaine/sujet/scripts/depot-jouet.mjs";
import { cheminPorteForme, lireListe, motsDe, normaliser } from "./depot-public.mjs";

const ICI = dirname(fileURLToPath(import.meta.url));
const SCRIPT = join(ICI, "depot-public-mots.mjs");
const tmp = mkdtempSync(join(tmpdir(), "depot-public-mots-"));
after(() => rmSync(tmp, { recursive: true, force: true }));

/** Le seul lancement d'un processus avec `DEPOT_PUBLIC_MOTS` : posé à `valeur`, ou retiré si `valeur` est `undefined`. */
function lancer(args, valeur, { cwd = tmp } = {}) {
  const env = { ...environnementDeBanc(), DEPOT_PUBLIC_MOTS: valeur };
  if (valeur === undefined) delete env.DEPOT_PUBLIC_MOTS;
  const r = spawnSync(process.execPath, args, { cwd, env, encoding: "utf8", timeout: 120_000 });
  return { statut: r.status, sortie: r.stdout, erreur: r.stderr, tout: r.stdout + r.stderr };
}
const jouerCouche2 = (valeur, args = [], options) => lancer([SCRIPT, ...args], valeur, options);

/** Un dépôt jouet dont l'index liste `fichiers` ({ chemin: texte }). */
function depotJouet(nom, fichiers) {
  const env = environnementDeBanc();
  const depot = join(tmp, nom);
  mkdirSync(depot, { recursive: true });
  execFileSync("git", ["init", "-q", depot], { env });
  for (const [chemin, texte] of Object.entries(fichiers)) {
    mkdirSync(dirname(join(depot, chemin)), { recursive: true });
    writeFileSync(join(depot, chemin), texte);
  }
  execFileSync("git", ["add", "-A"], { cwd: depot, env });
  return depot;
}

/** Vrai quand `sortie` porte une des formes, casse et accents ignorés. */
const porte = (sortie, ...formes) => formes.some((f) => normaliser(sortie).includes(normaliser(f)));

// Les mots fictifs : aucun n'est de la liste privée.
const LISTE = ["# mots fictifs", "", "personne zorglub", "depot carnet-du-pilote", "sigle ZZQX", "secteur elephantine"].join("\n");
const FORMES = ["zorglub", "carnet du pilote", "carnet-du-pilote", "zzqx", "elephantine"];

test("la lecture de la liste : catégories fermées, lignes ignorées, mots de trois caractères au moins", () => {
  const { entrees } = lireListe(LISTE + "\r\n");
  assert.deepEqual(entrees.map((e) => [e.rang, e.categorie, e.mots]), [
    [1, "personne", ["zorglub"]],
    [2, "depot", ["carnet", "du", "pilote"]],
    [3, "sigle", ["zzqx"]],
    [4, "secteur", ["elephantine"]],
  ]);
  assert.deepEqual(lireListe("sigle ZZQX\nnom zorglub"), { erreur: "catégorie inconnue", ligne: 2 });
  assert.deepEqual(lireListe("# x\nzorglub"), { erreur: "mal formée", ligne: 2 });
  assert.deepEqual(lireListe("sigle ab"), { erreur: "mal formée", ligne: 1 });
  assert.deepEqual(lireListe("sigle zzqx ab"), { erreur: "mal formée", ligne: 1 }, "chaque mot de la forme");
  assert.deepEqual(lireListe("# x\n\n  \n"), { erreur: "vide" });
  assert.deepEqual(lireListe(undefined), { erreur: "vide" });
  assert.deepEqual(motsDe("RULE_" + "ZZQX_PAY-1 Éléphantine"), ["rule", "zzqx", "pay", "1", "elephantine"]);
});

test("casse, accents (sans accent contre accentué, en majuscules et décomposé), mot entier, plusieurs mots, CRLF", () => {
  const depot = depotJouet("texte", {
    "a.md": "un ZORGLUB passe\n",
    "b.md": "Une règle ÉLÉPHANTINE\r\nune autre éléphantine",
    "c.md": "des elephantines, un zorglubs, un xzzqx\n",
    "d.md": "le Carnet du pilote\ncarnet\npilote\n",
    "e.md": "RULE_" + "ZZQX_PAY-1\n",
  });
  const r = jouerCouche2(LISTE, [], { cwd: depot });
  assert.equal(r.statut, 1, r.tout);
  assert.deepEqual(r.sortie.trimEnd().split("\n"), [
    "a.md:1 : entrée n° 1 (personne)",
    "b.md:1 : entrée n° 4 (secteur)",
    "b.md:2 : entrée n° 4 (secteur)",
    "d.md:1 : entrée n° 2 (depot)",
    "e.md:1 : entrée n° 3 (sigle)",
    "4 entrées, 5 fichiers lus, 5 trouvailles",
  ]);
  assert.ok(!porte(r.tout, ...FORMES), "la sortie ne porte aucune forme");
});

test("sans trouvaille : sortie 0 et le bilan seul", () => {
  const depot = depotJouet("propre", { "a.md": "rien ici\n" });
  const r = jouerCouche2(LISTE, [], { cwd: depot });
  assert.equal(r.statut, 0, r.tout);
  assert.equal(r.tout, "4 entrées, 1 fichiers lus, 0 trouvailles\n");
});

test("un chemin qui porte la forme ne s'écrit jamais : son rang dans git ls-files le remplace", () => {
  const depot = depotJouet("chemins", {
    "a.md": "propre\n",
    "docs/Zorglub/b.md": "propre\n",
    "docs/c-elephantine.md": "un zorglub\n",
    "d.md": "ZZQX\n",
  });
  const r = jouerCouche2(LISTE, [], { cwd: depot });
  assert.equal(r.statut, 1, r.tout);
  // L'ordre de git ls-files : a.md, d.md, docs/Zorglub/b.md, docs/c-elephantine.md.
  assert.deepEqual(r.sortie.trimEnd().split("\n"), [
    "d.md:1 : entrée n° 3 (sigle)",
    "fichier n° 3 de git ls-files (chemin) : entrée n° 1 (personne)",
    "fichier n° 4 de git ls-files (chemin) : entrée n° 4 (secteur)",
    "fichier n° 4 de git ls-files:1 : entrée n° 1 (personne)",
    "4 entrées, 4 fichiers lus, 4 trouvailles",
  ]);
  assert.ok(!porte(r.tout, ...FORMES), "la sortie ne porte aucune forme");
});

test("un chemin où la forme est collée à d'autres lettres ne s'écrit jamais non plus", () => {
  const { entrees } = lireListe(LISTE);
  for (const c of ["docs/ZorglubX/b.md", "zzqx2024/a.md", "regleszzqx.md", "CarnetDuPilote.md", "x-pilote-y"]) assert.ok(cheminPorteForme(c, entrees), c);
  assert.ok(!cheminPorteForme("docs/propre/a.md", entrees));
  const depot = depotJouet("colle", { "a.md": "propre\n", "docs/ZorglubX/b.md": "un zorglub\n", "regleszzqx.md": "x\n" });
  rmSync(join(depot, "regleszzqx.md"));
  mkdirSync(join(depot, "regleszzqx.md"));
  const r = jouerCouche2(LISTE, [], { cwd: depot });
  assert.equal(r.statut, 2, r.tout);
  assert.equal(r.sortie, "fichier n° 2 de git ls-files:1 : entrée n° 1 (personne)\n4 entrées, 2 fichiers lus, 1 trouvailles\n");
  assert.equal(r.erreur, "depot-public-mots : fichier n° 3 de git ls-files : illisible\n");
  assert.ok(!porte(r.tout, ...FORMES, "ZorglubX", "regleszzqx"), "ni la forme, ni le chemin");
});

test("un lien symbolique n'est jamais suivi : sa cible se lit comme son texte, un lien vers un dossier ne fait pas sortir en 2", () => {
  const depot = depotJouet("liens", { "zorglub-dossier/a.md": "propre\n" });
  symlinkSync("zorglub-dossier", join(depot, "lien"));
  symlinkSync("propre", join(depot, "lien-mort"));
  execFileSync("git", ["add", "lien", "lien-mort"], { cwd: depot, env: environnementDeBanc() });
  const r = jouerCouche2(LISTE, [], { cwd: depot });
  assert.equal(r.statut, 1, r.tout);
  assert.equal(r.erreur, "");
  assert.deepEqual(r.sortie.trimEnd().split("\n"), [
    "lien:1 : entrée n° 1 (personne)",
    "fichier n° 3 de git ls-files (chemin) : entrée n° 1 (personne)",
    "4 entrées, 3 fichiers lus, 2 trouvailles",
  ]);
  assert.ok(!porte(r.tout, ...FORMES));
});

test("un texte que l'UTF-8 ne décode pas est aussi lu en latin1", () => {
  // « Éléphantine » en latin1 : É = 0xC9, é = 0xE9, invalides en UTF-8.
  const latin1 = Buffer.from("une r\xe8gle \xc9l\xe9phantine\nun zorglub\n", "latin1");
  const depot = depotJouet("latin1", { "a.md": latin1 });
  const r = jouerCouche2(LISTE, [], { cwd: depot });
  assert.equal(r.statut, 1, r.tout);
  assert.equal(r.sortie, "a.md:1 : entrée n° 4 (secteur)\na.md:2 : entrée n° 1 (personne)\n4 entrées, 1 fichiers lus, 2 trouvailles\n", "sans doublon");
  const fichier = join(tmp, "pr-latin1.txt");
  writeFileSync(fichier, latin1);
  assert.equal(jouerCouche2(LISTE, ["--fichier", fichier]).sortie, "le fichier donné:1 : entrée n° 4 (secteur)\nle fichier donné:2 : entrée n° 1 (personne)\n4 entrées, 1 fichier lu, 2 trouvailles\n");
});

test("une erreur de lecture d'un fichier dont le chemin porte la forme : son rang seul, sortie 2", () => {
  const depot = depotJouet("illisible", { "a.md": "propre\n", "zorglub/b.md": "x\n" });
  // Le chemin suivi devient un dossier : la lecture lève (EISDIR), et son message nommerait le chemin.
  rmSync(join(depot, "zorglub", "b.md"));
  mkdirSync(join(depot, "zorglub", "b.md"));
  const r = jouerCouche2(LISTE, [], { cwd: depot });
  assert.equal(r.statut, 2, r.tout);
  assert.match(r.erreur, /^depot-public-mots : fichier n° 2 de git ls-files : illisible$/m);
  assert.ok(!porte(r.tout, ...FORMES, "EISDIR"), "ni la forme, ni le message de la lecture");
});

test("--fichier : un texte hors de l'arbre, le chemin remplacé par « le fichier donné »", () => {
  const fichier = join(tmp, "zorglub-pr.txt");
  writeFileSync(fichier, "corps de la PR\nsigné Zorglub");
  const r = jouerCouche2(LISTE, ["--fichier", fichier]);
  assert.equal(r.statut, 1, r.tout);
  assert.equal(r.sortie, "le fichier donné:2 : entrée n° 1 (personne)\n4 entrées, 1 fichier lu, 1 trouvailles\n");
  assert.ok(!porte(r.tout, ...FORMES));
  const absent = jouerCouche2(LISTE, ["--fichier", join(tmp, "zorglub-absent.txt")]);
  assert.equal(absent.statut, 2);
  assert.equal(absent.erreur, "depot-public-mots : le fichier donné est illisible\n");
  assert.equal(jouerCouche2(LISTE, ["--fichier"]).statut, 2, "usage");
});

test("secret absent, vide, mal formé ou de catégorie inconnue : sortie 2, le numéro de ligne seul", () => {
  const depot = depotJouet("secret", { "a.md": "un zorglub\n" });
  const ABSENT = "le secret DEPOT_PUBLIC_MOTS manque ou est vide : un administrateur le crée, voir le ticket 125\n";
  for (const valeur of [undefined, "", "# zorglub\n\n"]) {
    const r = jouerCouche2(valeur, [], { cwd: depot });
    assert.equal(r.statut, 2, String(valeur));
    assert.equal(r.tout, ABSENT);
  }
  const casses = [
    ["personne zorglub\nzorglub", 2, "mal formée"],
    ["# x\nnom zorglub", 2, "catégorie inconnue"],
    ["sigle zq", 1, "mal formée"],
  ];
  for (const [valeur, ligne, raison] of casses) {
    const r = jouerCouche2(valeur, [], { cwd: depot });
    assert.equal(r.statut, 2, valeur);
    assert.equal(r.tout, `depot-public-mots : ligne ${ligne} du secret DEPOT_PUBLIC_MOTS : ${raison} ; voir le ticket 125\n`);
    assert.ok(!porte(r.tout, "zorglub", "zq"));
  }
});

test("le banc des points d'entrée, rejoué avec une valeur jouet du secret, rend toujours la sortie 2 pour la couche 2", () => {
  const r = lancer(["--test", "--test-name-pattern=^depot-public-mots ", join(ICI, "points-d-entree.test.mjs")], "sigle ZZQX", { cwd: join(ICI, "..") });
  assert.equal(r.statut, 0, r.tout);
  assert.match(r.sortie, /^# pass 6$/m, r.sortie);
  assert.match(r.sortie, /^# fail 0$/m);
});
