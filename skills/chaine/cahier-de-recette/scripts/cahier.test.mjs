// Banc du script du skill cahier-de-recette : le cahier se valide (identifiants explicites et stables, un cas
// « téléphone » par parcours, comptes, règles, préalables et cas cités existants), la page porte le cahier en
// données, et les résultats lus dans la base de l'artifact deviennent un Markdown trié. Le cahier d'exemple
// (`../references/exemple/cahier.json`) est anonymisé : aucun nom, adresse ni compte réel.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";
import {
  developpe,
  developper,
  jsonPourPage,
  lireExport,
  pagePour,
  permis,
  rapport,
  regleAuRegistre,
  scriptDeLaCommande,
  valider,
  verifierBranchement,
} from "./cahier.mjs";

const ICI = dirname(fileURLToPath(import.meta.url));
const SCRIPT = join(ICI, "cahier.mjs");
const EXEMPLE_DOSSIER = join(ICI, "../references/exemple");
const EXEMPLE = JSON.parse(readFileSync(join(EXEMPLE_DOSSIER, "cahier.json"), "utf8"));
const GABARIT = readFileSync(join(ICI, "../references/page/gabarit.html"), "utf8");
const REGLES = ["RULE_DEMO_PAI-47", "RULE_DEMO_PAI-50", "RULE_DEMO_INS-12"];

const tmp = mkdtempSync(join(tmpdir(), "cahier-"));
after(() => rmSync(tmp, { recursive: true, force: true }));
let rang = 0;
/** Un dossier neuf du banc, rempli de `fichiers` (chemin → texte). */
function dossier(fichiers = {}) {
  const racine = join(tmp, `d${++rang}`);
  mkdirSync(racine, { recursive: true });
  for (const [chemin, texte] of Object.entries(fichiers)) {
    mkdirSync(dirname(join(racine, chemin)), { recursive: true });
    writeFileSync(join(racine, chemin), texte);
  }
  return racine;
}
/** Un registre jouet qui porte les règles de l'exemple : deux par leur nom de fichier, une par son en-tête. */
const registre = () =>
  join(
    dossier({
      "regles/demo/RULE_DEMO_PAI-47-ordre-des-modes.md": "---\nid: RULE_DEMO_PAI-47\n---\n",
      "regles/demo/RULE_DEMO_PAI-50.md": "---\nid: RULE_DEMO_PAI-50\n---\n",
      "regles/demo/inscription-courriel.md": "---\nid: RULE_DEMO_INS-12\ntitle: x\n---\n",
    }),
    "regles",
  );
const copie = (o) => structuredClone(o);
const parcours = (c, code) => c.parcours.find((p) => p.code === code);
const cas = (c, id) => c.parcours.flatMap((p) => p.cas).find((x) => x.id === id);
const lancer = (args, cwd = tmp) => spawnSync(process.execPath, [SCRIPT, ...args], { cwd, encoding: "utf8" });
const erreursDe = (c, options = {}) => valider(c, { dossier: EXEMPLE_DOSSIER, registre: null, ...options }).erreurs;

test("le cahier d'exemple est valide, registre compris, et ses fichiers fictifs sont présents", () => {
  const r = valider(EXEMPLE, { dossier: EXEMPLE_DOSSIER, registre: registre() });
  assert.deepEqual(r.erreurs, []);
  assert.deepEqual(r.avertissements, []);
});

test("le cahier d'exemple montre ce que le format permet : un cas inséré sans renumérotation, un cas retiré, un cas révisé", () => {
  assert.deepEqual(parcours(EXEMPLE, "R1").cas.map((c) => c.id), ["R1.1", "R1.2", "R1.5", "R1.3", "R1.4"]);
  assert.ok(cas(EXEMPLE, "R2.3").retire);
  assert.equal(cas(EXEMPLE, "R1.5").revise, EXEMPLE.version);
});

test("raccourcis : développés, avec arguments et imbriqués ; inconnu, argument manquant ou boucle refusés", () => {
  const erreurs = [];
  const r = { A: "aller à « {1} »", B: "{{A|Inscrits}} puis {1}", C: "{{C}}" };
  assert.equal(developper("{{B|ouvrir}}.", r, "ici", erreurs), "aller à « Inscrits » puis ouvrir.");
  assert.deepEqual(erreurs, []);
  developper("{{Z}}", r, "ici", erreurs);
  developper("{{A}}", r, "ici", erreurs);
  developper("{{C}}", r, "ici", erreurs);
  assert.deepEqual(erreurs, ["ici : raccourci inconnu {{Z}}", "ici : {{A}} attend un argument {1}", "ici : {{C}} se cite en boucle"]);
  const etape = developpe(EXEMPLE).cahier.parcours.find((p) => p.code === "R3").cas[2].etapes[0];
  assert.match(etape, /^Dans le menu de gauche, cliquez sur « Épreuves ».* sur le nom « Alice Martin » pour ouvrir sa fiche\.$/);
  const c = copie(EXEMPLE);
  cas(c, "R1.1").etapes.push("{{INCONNU}}");
  assert.deepEqual(erreursDe(c), ["cas R1.1 : raccourci inconnu {{INCONNU}}"]);
});

test("identifiants : un cas sans identifiant explicite, d'un autre parcours ou en double est refusé", () => {
  const c = copie(EXEMPLE);
  delete cas(c, "R1.1").id;
  parcours(c, "R1").cas[1].id = "R2.1";
  parcours(c, "R3").cas[1].id = "R3.1";
  const e = erreursDe(c);
  assert.ok(e.includes("cas R1 n° 1 : identifiant explicite R1.<n> attendu (jamais déduit de la position)"), e.join("\n"));
  assert.ok(e.includes("cas R2.1 : identifiant explicite R1.<n> attendu (jamais déduit de la position)"), e.join("\n"));
  assert.ok(e.includes("cas R3.1 : identifiant déjà pris"), e.join("\n"));
});

test("un parcours sans cas « mobile » est refusé ; un parcours retiré n'en demande pas", () => {
  const c = copie(EXEMPLE);
  cas(c, "R4.4").type = "nominal";
  assert.deepEqual(erreursDe(c), ["parcours R4 : aucun cas « mobile » (téléphone / tablette)"]);
  cas(c, "R4.4").retire = "plus de version téléphone";
  cas(c, "R4.4").type = "mobile";
  assert.deepEqual(erreursDe(c), ["parcours R4 : aucun cas « mobile » (téléphone / tablette)"]);
  parcours(c, "R4").retire = "hors périmètre";
  assert.deepEqual(erreursDe(c), []);
});

test("comptes : un compte cité non déclaré est refusé, un compte que rien n'utilise est signalé", () => {
  const c = copie(EXEMPLE);
  cas(c, "R1.1").compte = "ORG-FANTOME";
  c.comptes.push({ id: "PAR-DOR", adresse: "dormant@example.org", role: "Personne", acces: "À taper" });
  const r = valider(c, { dossier: EXEMPLE_DOSSIER, registre: null });
  assert.deepEqual(r.erreurs, ["cas R1.1 : compte ORG-FANTOME non déclaré dans comptes"]);
  assert.deepEqual(r.avertissements, ["compte PAR-DOR : aucun cas ne l'utilise"]);
  delete c.connexion.motDePasse;
  assert.ok(valider(c, { dossier: EXEMPLE_DOSSIER, registre: null }).erreurs.includes("compte ORG-DEMO : aucun mot de passe (ni le sien, ni connexion.motDePasse)"));
});

test("cas et préalables cités : un cas inconnu ou retiré, un préalable inconnu sont refusés", () => {
  const c = copie(EXEMPLE);
  cas(c, "R3.1").etapes.push("Comme en R1.9.");
  cas(c, "R3.2").attendu += " Voir R2.3.";
  parcours(c, "R4").prealables.push("M9");
  assert.deepEqual(erreursDe(c), ["parcours R4 : préalable M9 inconnu", "cas R3.1 : cite R1.9, cas inconnu", "cas R3.2 : cite R2.3, cas retiré"]);
});

test("règles : présentes au registre par le nom du fichier ou par l'en-tête ; absente, ou registre introuvable, refusées", () => {
  const reg = registre();
  for (const r of REGLES) assert.equal(regleAuRegistre(reg, r), true, r);
  assert.equal(regleAuRegistre(reg, "RULE_DEMO_PAI-4"), false, "un préfixe ne vaut pas la règle");
  const c = copie(EXEMPLE);
  parcours(c, "R4").regles.push("RULE_DEMO_PAI-99");
  assert.deepEqual(valider(c, { dossier: EXEMPLE_DOSSIER, registre: reg }).erreurs, [`règle RULE_DEMO_PAI-99 absente du registre (${reg})`]);
  assert.match(valider(EXEMPLE, { dossier: EXEMPLE_DOSSIER, registre: join(tmp, "aucun") }).erreurs[0], /^registre introuvable/);
});

test("fichiers fictifs : un chemin introuvable ou qui remonte est refusé", () => {
  const c = copie(EXEMPLE);
  c.fichiers.liste.push({ nom: "absent.pdf", chemin: "fichiers/absent.pdf" }, { nom: "sortie.png", chemin: "../sortie.png" });
  assert.deepEqual(erreursDe(c), ["fichier absent.pdf : fichiers/absent.pdf introuvable", "fichier sortie.png : chemin relatif au cahier attendu, sans .."]);
});

test("fichiers fictifs : un lien symbolique, fichier ou dossier, est refusé à la validation et à la page", () => {
  const ici = dossier({ "secret.txt": "clé", "c/fichiers/vrai.png": "png" });
  symlinkSync(join(ici, "secret.txt"), join(ici, "c/fichiers/lien.png"));
  symlinkSync(join(ici, "c/fichiers"), join(ici, "c/detour"));
  const c = { ...copie(EXEMPLE), fichiers: { introduction: "x", liste: [{ nom: "vrai.png", chemin: "fichiers/vrai.png" }, { nom: "lien.png", chemin: "fichiers/lien.png" }, { nom: "detour.png", chemin: "detour/vrai.png" }] } };
  assert.deepEqual(valider(c, { dossier: join(ici, "c"), registre: null }).erreurs, [
    "fichier lien.png : fichiers/lien.png passe par un lien symbolique : refusé",
    "fichier detour.png : detour/vrai.png passe par un lien symbolique : refusé",
  ]);
  assert.throws(() => pagePour(c, GABARIT, join(ici, "c")), /lien\.png : fichiers\/lien\.png passe par un lien symbolique/);
});

test("slug : sous campagnes/, il nomme le dossier de la campagne", () => {
  const ici = dossier();
  mkdirSync(join(ici, "docs/recette/campagnes/autre"), { recursive: true });
  cpSync(join(EXEMPLE_DOSSIER, "fichiers"), join(ici, "docs/recette/campagnes/autre/fichiers"), { recursive: true });
  const e = valider(EXEMPLE, { dossier: join(ici, "docs/recette/campagnes/autre"), registre: null }).erreurs;
  assert.deepEqual(e, ["slug : « exemple » ne nomme pas le dossier de la campagne (autre)"]);
});

test("version précédente : un cas disparu, un cas changé sans revise, une version qui n'avance pas sont refusés", () => {
  const avant = copie(EXEMPLE);
  avant.version = 1;
  delete cas(avant, "R1.5").revise;
  cas(avant, "R1.5").attendu = "Ancien attendu.";
  // Le cahier d'exemple contre sa version 1 : R1.5 changé avec revise 2, version passée de 1 à 2.
  assert.deepEqual(erreursDe(EXEMPLE, { precedent: avant }), []);

  const apres = copie(EXEMPLE);
  parcours(apres, "R2").cas = parcours(apres, "R2").cas.filter((x) => x.id !== "R2.3");
  cas(apres, "R3.1").attendu = "Un autre attendu.";
  const e = erreursDe(apres, { precedent: EXEMPLE });
  assert.ok(e.includes("cas R2.3 : présent à la version 2, disparu (marquer retire, ne jamais supprimer ni renuméroter)"), e.join("\n"));
  assert.ok(e.includes("cas R3.1 : son texte a changé depuis la version 2 : revise: 2 attendu"), e.join("\n"));
  assert.ok(e.includes("version : le cahier a changé, la version doit passer à 3"), e.join("\n"));
});

test("version précédente : un cas neuf prend un numéro jamais distribué dans son parcours", () => {
  const apres = copie(EXEMPLE);
  apres.version = 3;
  parcours(apres, "R1").cas.splice(1, 0, { id: "R1.6", type: "variante", compte: "ORG-DEMO", titre: "Neuf", etapes: ["Faire."], attendu: "Voir." });
  assert.deepEqual(erreursDe(apres, { precedent: EXEMPLE }), []);
  const remploi = copie(EXEMPLE);
  remploi.version = 3;
  remploi.parcours[1].cas = remploi.parcours[1].cas.map((x) => (x.id === "R2.3" ? { ...x, id: "R2.6" } : x));
  parcours(remploi, "R2").cas.push({ id: "R2.3", type: "variante", compte: "ORG-DEMO", titre: "Réemploi", etapes: ["Faire."], attendu: "Voir." });
  const e = erreursDe(remploi, { precedent: EXEMPLE });
  assert.ok(e.includes("cas R2.3 : son texte a changé depuis la version 2 : revise: 3 attendu"), e.join("\n"));
  // Un trou de la numérotation ne se comble pas : R4.3 absent de la version d'avant, où R4.4 était distribué.
  const trou = copie(EXEMPLE);
  parcours(trou, "R4").cas = parcours(trou, "R4").cas.filter((x) => x.id !== "R4.3");
  const comble = copie(EXEMPLE);
  comble.version = 3;
  assert.deepEqual(erreursDe(comble, { precedent: trou }), ["cas R4.3 : nouveau, mais un numéro au plus 4 était déjà distribué dans R4 : prendre R4.5 ou plus"]);
  const recul = copie(EXEMPLE);
  recul.version = 1;
  assert.ok(erreursDe(recul, { precedent: EXEMPLE }).includes("version : 1, en recul sur 2"));
});

test("pagePour : le titre et le cahier en données, `<` échappé, fichiers en base 64, raccourcis retirés", () => {
  const c = developpe({ ...copie(EXEMPLE), titre: "Recette <b>et</b> essai" }).cahier;
  cas(c, "R1.1").attendu = "</script><script>alert(1)</script>";
  const html = pagePour(c, GABARIT, EXEMPLE_DOSSIER);
  assert.match(html, /<title>Recette &lt;b&gt;et&lt;\/b&gt; essai<\/title>/);
  assert.doesNotMatch(html, /<\/script><script>alert/);
  const donnees = JSON.parse(/<script type="application\/json" id="cahier">([\s\S]*?)<\/script>/.exec(html)[1]);
  assert.equal(cas(donnees, "R1.1").attendu, "</script><script>alert(1)</script>");
  assert.equal(donnees.raccourcis, undefined);
  assert.equal(donnees.fichiers.liste[0].donnees, readFileSync(join(EXEMPLE_DOSSIER, "fichiers/logo-a-fictif.png")).toString("base64"));
  assert.equal(jsonPourPage({ a: "< " }), '{"a":"\\u003c\\u2028"}');
  assert.throws(() => pagePour(c, "<p>sans marque</p>", EXEMPLE_DOSSIER), /sans la marque du cahier/);
});

test("le gabarit signe « par l'agent » un résultat de lancer-recette, et une saisie d'une personne efface cette signature", () => {
  assert.match(GABARIT, /r\.agent \? " — par l'agent" : ""/);
  const saisie = GABARIT.match(/const suivant = \{[^\n]*\};/)[0];
  assert.doesNotMatch(saisie, /agent|\.\.\.actuel/);
});

test("le gabarit lit les résultats par identifiant de cas, jamais par position", () => {
  assert.match(GABARIT, /ecrire\(`resultats\/\$\{id\}`, suivant\)/);
  assert.match(GABARIT, /resultats\.set\(d\.id, /);
  assert.doesNotMatch(GABARIT, /\$\{p\.code\}\.\$\{i \+ 1\}/, "un identifiant calculé depuis la position");
});

/** Un export jouet : un dossier comme ArtifactData `list` avec `out_dir`, documents nus ou enveloppés. */
function exportJouet(resultats, prealables = {}) {
  const fichiers = {};
  for (const [id, d] of Object.entries(resultats)) fichiers[`resultats/${id}.json`] = JSON.stringify(d);
  for (const [id, d] of Object.entries(prealables)) fichiers[`prealables/${id}.json`] = JSON.stringify(d);
  return dossier(fichiers);
}

test("lireExport : un dossier (documents nus ou enveloppés) ou un fichier (objet ou liste)", () => {
  const d = exportJouet({ "R1.1": { statut: "ok" }, "R1.2": { id: "R1.2", version: 3, data: { statut: "ko" } } }, { M1: { fait: true } });
  const lu = lireExport(d);
  assert.deepEqual(Object.fromEntries(lu.resultats), { "R1.1": { statut: "ok" }, "R1.2": { statut: "ko" } });
  assert.deepEqual(Object.fromEntries(lu.prealables), { M1: { fait: true } });
  // Un lien symbolique glissé dans l'export n'est pas lu.
  symlinkSync(join(d, "resultats/R1.1.json"), join(d, "resultats/R9.9.json"));
  assert.deepEqual([...lireExport(d).resultats.keys()], ["R1.1", "R1.2"]);
  const f = join(dossier(), "export.json");
  writeFileSync(f, JSON.stringify({ resultats: [{ id: "R1.1", data: { statut: "na" } }], prealables: { M2: { fait: false } } }));
  assert.deepEqual(Object.fromEntries(lireExport(f).resultats), { "R1.1": { statut: "na" } });
});

const SAISIES = {
  "R1.3": { statut: "ko", gravite: "mineure", note: "« Compte manquant. »", le: "2026-12-05T10:00:00.000Z", v: 2 },
  "R1.5": { statut: "ko", gravite: "", note: "", le: "2026-12-05T10:01:00.000Z", v: 1 },
  "R3.2": { statut: "ko", gravite: "bloquante", note: "Erreur 500\nsur la liste", captures: [{ id: "0123456789abcdef0123456789abcdef", nom: "liste.png" }], le: "2026-12-05T10:02:00.000Z", v: 2 },
  "R1.2": { statut: "ok", le: "2026-12-05T09:00:00.000Z", v: 2 },
  "R2.1": { statut: "bloque", note: "Le dossier d'Alice n'existe pas.", le: "2026-12-05T11:00:00.000Z", v: 2 },
  "R2.4": { statut: "ok", note: "« Virement reçu. »", le: "2026-12-05T11:05:00.000Z", v: 2 },
  "R2.3": { statut: "ok", le: "2026-12-04T11:05:00.000Z", v: 1 },
  "X9.1": { statut: "ko", gravite: "majeure", le: "2026-12-04T11:05:00.000Z" },
};

test("rapport : avancement, préalables non cochés, anomalies par gravité puis ordre du cahier, bloqués, à confirmer, révisés, hors cahier", () => {
  const md = rapport(EXEMPLE, lireExport(exportJouet(SAISIES, { M1: { fait: true }, M2: { fait: false } })), { le: "2026-12-06T08:00:00Z" });
  assert.match(md, /^# Résultats de la recette — Recette du règlement des inscriptions\n\nCahier `exemple`, version 2\. Base de l'artifact lue le 2026-12-06T08:00:00Z\./);
  assert.match(md, /\| R1 Paramétrer le règlement d'une épreuve \| 5 \| 3 \| 1 \| 2 \| 0 \| 0 \| 2 \|/);
  assert.match(md, /\| R2 Ce que le participant reçoit pour régler \| 4 \| 2 \| 1 \| 0 \| 1 \| 0 \| 2 \|/, "le cas retiré R2.3 ne compte pas");
  assert.match(md, /\| \*\*Total\*\* \| 18 \| 6 \| 2 \| 3 \| 1 \| 0 \| 12 \|/);
  assert.match(md, /Préalables cochés : 1 sur 6 ; non cochés : M2, M3, M4, M5, M6\./);
  const titres = [...md.matchAll(/^### (\S+) — .*$/gm)].map((m) => m[0]);
  assert.deepEqual(titres, [
    "### R3.2 — Le filtre « Espèces non reçues » · bloquante",
    "### R1.3 — Virement sans compte bancaire · mineure",
    "### R1.5 — Un seul mode en plus de la carte · gravité à préciser",
    "### R2.1 — Les modes dans le dossier du participant",
    "### R2.4 — Le reçu d'un virement · Conforme",
  ]);
  assert.match(md, /- Captures : 1 \(`0123456789abcdef0123456789abcdef` liste\.png\)/);
  assert.match(md, /Constaté \(note de la recetteuse, telle quelle\) :\n\n> Erreur 500\n> sur la liste\n/);
  assert.equal(md.match(/^Tri : à faire — défaut \/ décision du produit \/ écart du cahier$/gm).length, 3);
  assert.match(md, /## Révisés depuis la saisie, à rejouer \(1\)\n\n- R1\.5 : saisi sur la version 1, texte révisé en version 2/);
  assert.match(md, /## Saisies hors cahier \(2\)\n\n- R2\.3 : cas retiré, statut Conforme\n- X9\.1 : identifiant inconnu du cahier, statut Anomalie/);
});

test("rapport : sans saisie, chaque section le dit", () => {
  const md = rapport(EXEMPLE, { resultats: new Map(), prealables: new Map() }, { le: "x" });
  for (const ligne of ["## Anomalies (0)\n\nAucune.", "## Bloqués (0)\n\nAucun.", "## Saisies hors cahier (0)\n\nAucune."]) assert.ok(md.includes(ligne), ligne);
});

test("permis : sous la racine du projet ou le dossier temporaire seulement, liens résolus", () => {
  const ici = dossier({ "a.json": "{}" });
  assert.equal(permis(join(ici, "a.json")), join(realpathSync(ici), "a.json"));
  assert.equal(permis(join(ici, "neuf.html")), join(realpathSync(ici), "neuf.html"), "un fichier à écrire");
  assert.equal(permis("/bin/sh", ["/bin"]), realpathSync("/bin/sh"));
  // Lancé depuis un projet du dossier temporaire : /bin/sh n'est ni sous la racine ni sous le dossier temporaire.
  const r = lancer(["valider", "/bin/sh"], ici);
  assert.equal(r.status, 2);
  assert.match(r.stderr, /\/bin\/sh : hors de la racine du projet et du dossier temporaire, refusé/);
});

test("scriptDeLaCommande : le premier chemin après le lanceur", () => {
  assert.equal(scriptDeLaCommande("node outils/recette/photo.mjs --essai"), "outils/recette/photo.mjs");
  assert.equal(scriptDeLaCommande("bash outils/recette/remise.sh"), "outils/recette/remise.sh");
  assert.equal(scriptDeLaCommande("./outils/recette/prealables"), "./outils/recette/prealables");
  assert.equal(scriptDeLaCommande("pnpm run recette:photo"), null);
});

test("branchement : contrat absent, section absente, commandes manquantes, photo sans remise en état", () => {
  assert.match(verifierBranchement(dossier()).erreurs[0], /chaine\.json absent/);
  assert.match(verifierBranchement(dossier({ ".claude/chaine.json": "{}" })).erreurs[0], /section recette absente/);
  const r = verifierBranchement(
    dossier({
      ".claude/chaine.json": JSON.stringify({ recette: { environnement: "http://essai.example.org", mettreEnPlace: "node outils/absent.mjs", photo: "node outils/photo.mjs" } }),
      "outils/photo.mjs": "",
    }),
  );
  assert.deepEqual(r.erreurs, [
    "recette.environnement : l'adresse https de l'environnement d'essai",
    "recette.mettreEnPlace : outils/absent.mjs introuvable",
    "recette.verifierPrealables : commande attendue",
    "recette.photo et recette.remiseEnEtat : les deux, ou aucune",
  ]);
  assert.equal(r.rejeu, false);
});

test("branchement complet : le rejeu agent n'est possible qu'avec la photo et la remise en état", () => {
  const section = { environnement: "https://essai.example.org/", mettreEnPlace: "node outils/recette/mettre-en-place.mjs", verifierPrealables: "node outils/recette/verifier-prealables.mjs" };
  const scripts = { "outils/recette/mettre-en-place.mjs": "", "outils/recette/verifier-prealables.mjs": "", "outils/recette/photo.mjs": "", "outils/recette/remise-en-etat.mjs": "" };
  const sans = verifierBranchement(dossier({ ".claude/chaine.json": JSON.stringify({ recette: section }), ...scripts }));
  assert.deepEqual(sans.erreurs, []);
  assert.equal(sans.rejeu, false);
  assert.ok(sans.lignes.some((l) => l.startsWith("rejeu agent : impossible")));
  const avec = verifierBranchement(
    dossier({ ".claude/chaine.json": JSON.stringify({ recette: { ...section, photo: "node outils/recette/photo.mjs", remiseEnEtat: "node outils/recette/remise-en-etat.mjs" } }), ...scripts }),
  );
  assert.deepEqual(avec.erreurs, []);
  assert.equal(avec.rejeu, true);
});

test("en ligne de commande : usage, refus, page et résultats", () => {
  assert.equal(lancer([]).status, 2);
  assert.match(lancer(["valider"]).stderr, /^usage : node cahier\.mjs valider/);
  const ici = dossier();
  cpSync(EXEMPLE_DOSSIER, join(ici, "c"), { recursive: true });
  const ok = lancer(["valider", "c/cahier.json", "--registre", registre()], ici);
  assert.equal(ok.status, 0, ok.stderr);
  assert.equal(ok.stdout, "cahier valide : exemple, version 2, 4 parcours, 18 cas\n");
  const refus = lancer(["valider", "c/cahier.json"], ici);
  assert.equal(refus.status, 1);
  assert.match(refus.stderr, /registre introuvable/);
  const page = lancer(["page", "c/cahier.json", "--sans-registre", "--sortie", "page.html"], ici);
  assert.equal(page.status, 0, page.stderr);
  assert.match(page.stderr, /règles citées non vérifiées \(--sans-registre\)/);
  assert.match(readFileSync(join(ici, "page.html"), "utf8"), /<title>Recette du règlement des inscriptions<\/title>/);
  const res = lancer(["resultats", "c/cahier.json", exportJouet(SAISIES), "--sans-registre", "--le", "2026-12-06T08:00:00Z"], ici);
  assert.equal(res.status, 0, res.stderr);
  assert.match(res.stdout, /## Anomalies \(3\)/);
  assert.equal(lancer(["resultats", "c/cahier.json", join(ici, "absent"), "--sans-registre"], ici).status, 2);
  assert.equal(lancer(["valider", "c/cahier.json", "--inconnue"], ici).status, 2);
});
