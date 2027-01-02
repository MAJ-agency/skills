// Banc des fiches d'écran (ticket maquette 2) : `maj-scripts ecrans` et `maj-scripts index-ecrans` sur un dépôt jouet,
// données fictives ; et `enTeteEnObjet`. node --test, sans dépendance.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";
import { environnementDeBanc } from "../skills/monorepo/socle-monorepo/references/scripts/docs/environnement-de-banc.mjs";
import { enTeteEnObjet, Illisible } from "./en-tete-de-regle.mjs";
import { avecEmpreinte } from "./scripts/docs/planches-regles.mjs";

const COMMANDE = join(dirname(fileURLToPath(import.meta.url)), "maj-scripts.mjs");
const ENV = { ...environnementDeBanc(), GIT_CONFIG_GLOBAL: "/dev/null" };
delete ENV.PROJET_RACINE;

const temporaires = [];
after(() => temporaires.forEach((d) => rmSync(d, { recursive: true, force: true })));

const INDEX = "docs/design/ecrans/index.md";
const ECRANS = "docs/design/ecrans";
const PLANCHES = "docs/design/planches";
const PARCOURS = "docs/produit/DOC_ALL_PRD-2-parcours.md";

const ecrire = (racine, chemin, texte) => {
  mkdirSync(dirname(join(racine, chemin)), { recursive: true });
  writeFileSync(join(racine, chemin), texte);
};
const empreinte = (texte) => createHash("sha256").update(texte).digest("hex");
// Un PNG d'un pixel : l'image à jour qu'un écran validé demande.
const PIXEL = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAAC0lEQVR4nGNgAAIAAAUAAXpeqz8AAAAASUVORK5CYII=", "base64");

const REGLAGE = {
  ecrans: ["apps/web/src/app/"],
  valideurs: ["Prénom Nom", "Ancien Nom"],
  canevas: "https://exemple.invalid/canevas",
  jetons: "pnpm jetons",
  charte: "docs/design/DSG_ALL_DES-1-charte.md",
  contextes: { ALL: { personas: "docs/produit/DOC_ALL_PRD-1-personas.md", parcours: PARCOURS } },
};

/** Un dépôt jouet ; `reglage` : la clé `maquettes`, `false` pour n'en poser aucune. */
function depot(fichiers = {}, reglage = REGLAGE) {
  const racine = realpathSync(mkdtempSync(join(tmpdir(), "ecrans-")));
  temporaires.push(racine);
  execFileSync("git", ["init", "-q"], { cwd: racine, env: ENV });
  ecrire(racine, ".claude/chaine.json", JSON.stringify(reglage === false ? {} : { maquettes: reglage }));
  ecrire(racine, "docs/design/DSG_ALL_DES-1-charte.md", "# Charte\n");
  ecrire(racine, "docs/produit/DOC_ALL_PRD-1-personas.md", "# Personas\n");
  ecrire(racine, PARCOURS, "# Parcours\n");
  for (const [chemin, texte] of Object.entries(fichiers)) {
    ecrire(racine, chemin, texte);
    if (chemin.startsWith(`${PLANCHES}/`) && chemin.endsWith(".html")) ecrire(racine, chemin.replace(/\.html$/, ".png"), avecEmpreinte(PIXEL, empreinte(texte)));
  }
  return racine;
}

function lancer(racine, ...args) {
  const { status, stdout, stderr } = spawnSync(process.execPath, [COMMANDE, ...args], { cwd: racine, env: ENV, encoding: "utf8" });
  return { status, stdout, stderr };
}
const controle = (racine) => lancer(racine, "ecrans");
const index = (racine, ...args) => lancer(racine, "index-ecrans", ...args);

/** Le contrôle refuse, et chaque attendu est sur une ligne `<fichier> : …`. */
function refuse(racine, ...attendus) {
  const r = controle(racine);
  assert.equal(r.status, 1, r.stdout + r.stderr);
  for (const [fichier, motif] of attendus) {
    const lignes = r.stderr.split("\n").filter((l) => l.startsWith(`${fichier} : `));
    assert.ok(lignes.some((l) => motif.test(l)), `${fichier} : ${motif}\n${r.stderr}`);
  }
  return r.stderr;
}
const passe = (racine) => {
  const r = controle(racine);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(r.stderr, "");
};

const planche = (id, etat = "normal", appareil = "ordinateur") => `${id}.${etat}.${appareil}.html`;
const contenu = (nom) => `<p>${nom}</p>\n`;

/** L'en-tête d'un écran complet, validé ; `retouche` le modifie. Chaque valeur s'écrit en JSON, que le lecteur lit. */
function entete(id, retouche = {}) {
  const nom = planche(id);
  const base = {
    id: id,
    title: `Écran ${id}`,
    module: "licences",
    persona: "gestionnaire",
    rules: [],
    devices: ["ordinateur"],
    boards: [{ file: nom, state: "normal", device: "ordinateur" }],
    notApplicable: ["vide", "refus", "charge"].map((state) => ({ state, device: "ordinateur", reason: "sans objet" })),
    validation: { by: "Prénom Nom", date: "2027-01-02", boards: [{ file: nom, sha256: empreinte(contenu(nom)) }] },
    ...retouche,
  };
  return Object.fromEntries(Object.entries(base).filter(([, v]) => v !== undefined));
}

/** Une valeur en YAML : en blocs, chaque texte entre guillemets. */
function yaml(v, retrait = "") {
  if (Array.isArray(v)) {
    if (v.length === 0) return " []\n";
    return `\n${v.map((x) => (x !== null && typeof x === "object" ? `${retrait}- ${yaml(x, `${retrait}  `).trimStart()}` : `${retrait}- ${JSON.stringify(x)}\n`)).join("")}`;
  }
  if (v !== null && typeof v === "object") {
    return `\n${Object.entries(v).map(([cle, x]) => `${retrait}${cle}:${yaml(x, `${retrait}  `)}`).join("")}`;
  }
  return ` ${JSON.stringify(v)}\n`;
}
const texteDeFiche = (e) => `---${yaml(e)}---\n\n# ${e.title}\n`;
const cheminDeFiche = (id, ctx = id.split("_")[1].toLowerCase()) => `${ECRANS}/${ctx}/${id}-ecran.md`;

/** Les fichiers d'un écran : sa fiche et ses planches. */
function ecran(id, retouche) {
  const e = entete(id, retouche);
  const fichiers = { [cheminDeFiche(id)]: texteDeFiche(e) };
  for (const b of e.boards ?? []) fichiers[`${PLANCHES}/${b.file}`] = contenu(b.file);
  return fichiers;
}

const L1 = "SCR_ALL_LIC-1";
const F1 = cheminDeFiche(L1);

test("sans la clé maquettes", () => {
  const vide = depot({}, false);
  for (const args of [["ecrans"], ["index-ecrans"], ["index-ecrans", "--verify"]]) {
    const r = lancer(vide, ...args);
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /pas de clé `maquettes` : rien à contrôler/);
  }
  assert.equal(existsSync(join(vide, INDEX)), false);
  const avec = depot(ecran(L1), false);
  for (const nom of ["ecrans", "index-ecrans"]) {
    const r = lancer(avec, nom);
    assert.equal(r.status, 1);
    assert.match(r.stderr, new RegExp(`^${F1} : pas de clé \`maquettes\` dans .claude/chaine.json : la poser`, "m"));
  }
  assert.equal(existsSync(join(avec, INDEX)), false);
});

test("une clé maquettes mal formée", () => {
  const sans = (cle) => Object.fromEntries(Object.entries(REGLAGE).filter(([k]) => k !== cle));
  const cas = [
    [null, "maquettes"],
    [[], "maquettes"],
    [sans("ecrans"), "maquettes.ecrans"],
    [sans("valideurs"), "maquettes.valideurs"],
    [sans("contextes"), "maquettes.contextes"],
    [{ ...REGLAGE, ecrans: [] }, "maquettes.ecrans"],
    [{ ...REGLAGE, ecrans: "apps/" }, "maquettes.ecrans"],
    [{ ...REGLAGE, valideurs: [""] }, "maquettes.valideurs"],
    [{ ...REGLAGE, canevas: "ailleurs" }, "maquettes.canevas"],
    [{ ...REGLAGE, jetons: 3 }, "maquettes.jetons"],
    [{ ...REGLAGE, charte: "docs/absente.md" }, "maquettes.charte"],
    [{ ...REGLAGE, charte: "../charte.md" }, "maquettes.charte"],
    [{ ...REGLAGE, autre: true }, "maquettes.autre"],
    [{ ...REGLAGE, contextes: [] }, "maquettes.contextes"],
    [{ ...REGLAGE, contextes: { nord: {} } }, "maquettes.contextes.nord"],
    [{ ...REGLAGE, contextes: { ALL: 1 } }, "maquettes.contextes.ALL"],
    [{ ...REGLAGE, contextes: { ALL: { autre: "x" } } }, "maquettes.contextes.ALL.autre"],
    [{ ...REGLAGE, contextes: { ALL: { personas: "docs/absent.md" } } }, "maquettes.contextes.ALL.personas"],
    [{ ...REGLAGE, contextes: { ALL: { parcours: "docs" } } }, "maquettes.contextes.ALL.parcours"],
  ];
  const racine = depot();
  for (const [reglage, cle] of cas) {
    ecrire(racine, ".claude/chaine.json", JSON.stringify({ maquettes: reglage }));
    for (const nom of ["ecrans", "index-ecrans"]) {
      const r = lancer(racine, nom);
      assert.equal(r.status, 2, `${nom} ${JSON.stringify(reglage)} : ${r.stdout}${r.stderr}`);
      assert.ok(r.stderr.includes(`.claude/chaine.json : ${cle} : `), `${cle} : ${r.stderr}`);
    }
  }
  ecrire(racine, ".gitignore", "ignore.md\n");
  ecrire(racine, "docs/ignore.md", "# ignoré par git\n");
  ecrire(racine, ".claude/chaine.json", JSON.stringify({ maquettes: { ...REGLAGE, contextes: { ALL: { parcours: "docs/ignore.md" } } } }));
  assert.equal(controle(racine).status, 2);
  ecrire(racine, ".claude/chaine.json", "{ maquettes");
  for (const nom of ["ecrans", "index-ecrans"]) {
    const r = lancer(racine, nom);
    assert.equal(r.status, 2);
    assert.match(r.stderr, /\.claude\/chaine\.json : ce n'est pas du JSON/);
  }
  assert.equal(existsSync(join(racine, INDEX)), false);
});

test("des fiches conformes passent", () => {
  const commun = ecran(L1, { variableFields: ["le tarif"], canvas: "https://exemple.invalid/canevas#x" });
  const variante = ecran("SCR_NORD_LIC-1", { commonScreen: L1, rules: ["RULE_NORD_LIC-1", "RULE_ALL_LIC-3"] });
  const retire = ecran("SCR_ALL_LIC-2", { retired: { date: "2027-01-03", reason: "remplacé" } });
  const fichiers = {
    ...commun,
    ...variante,
    ...retire,
    "docs/metier/regles/nord/RULE_NORD_LIC-1.md": "# Une règle\n",
    "docs/metier/regles/all/RULE_ALL_LIC-3.md": "# Une règle\n",
  };
  passe(depot(fichiers));
  const crlf = Object.fromEntries(Object.entries(fichiers).map(([c, t]) => [c, c.startsWith(ECRANS) ? t.replaceAll("\n", "\r\n") : t]));
  passe(depot(crlf));
});

test("une fiche mal formée", () => {
  const e = entete(L1);
  const b = e.boards[0];
  const sha256 = "a".repeat(64);
  const correction = { date: "2027-01-05", reason: "une faute", boards: [{ file: b.file, sha256 }] };
  const sans = (objet, cle) => Object.fromEntries(Object.entries(objet).filter(([k]) => k !== cle));
  const cas = [];
  for (const cle of ["id", "title", "module", "persona", "rules", "devices", "boards"]) cas.push([sans(e, cle), new RegExp(`clé \`${cle}\` absente`)]);
  for (const cle of ["by", "date", "boards"]) cas.push([{ ...e, validation: sans(e.validation, cle) }, new RegExp(`validation\\.${cle}\` absente`)]);
  for (const cle of ["date", "reason", "boards"]) cas.push([{ ...e, corrections: [sans(correction, cle)] }, new RegExp(`corrections\\[0\\]\\.${cle}\` absente`)]);
  for (const cle of ["file", "state", "device"]) cas.push([{ ...e, boards: [sans(b, cle)] }, new RegExp(`boards\\[0\\]\\.${cle}\` absente`)]);
  for (const cle of ["state", "device", "reason"]) cas.push([{ ...e, notApplicable: [sans(e.notApplicable[0], cle), ...e.notApplicable.slice(1)] }, new RegExp(`notApplicable\\[0\\]\\.${cle}\` absente`)]);
  for (const cle of ["date", "reason"]) cas.push([{ ...e, retired: sans({ date: "2027-01-03", reason: "x" }, cle) }, new RegExp(`retired\\.${cle}\` absente`)]);
  cas.push(
    [{ ...e, autre: "x" }, /clé inconnue `autre`/],
    [{ ...e, notApplicable: [{ ...e.notApplicable[0], autre: "x" }, ...e.notApplicable.slice(1)] }, /clé inconnue `notApplicable\[0\]\.autre`/],
    [{ ...e, corrections: [{ ...correction, autre: "x" }] }, /clé inconnue `corrections\[0\]\.autre`/],
    [{ ...e, corrections: [{ ...correction, boards: [{ ...correction.boards[0], autre: "x" }] }] }, /clé inconnue `corrections\[0\]\.boards\[0\]\.autre`/],
    [{ ...e, retired: { date: "2027-01-03", reason: "x", autre: "x" } }, /clé inconnue `retired\.autre`/],
    [{ ...e, validation: { ...e.validation, boards: [{ sha256 }] } }, /`validation\.boards\[0\]\.file` absente/],
    [{ ...e, validation: { ...e.validation, boards: [{ file: b.file }] } }, /`validation\.boards\[0\]\.sha256` absente/],
    [{ ...e, corrections: [{ ...correction, boards: [{ sha256 }] }] }, /`corrections\[0\]\.boards\[0\]\.file` absente/],
    [{ ...e, corrections: [{ ...correction, boards: [{ file: b.file }] }] }, /`corrections\[0\]\.boards\[0\]\.sha256` absente/],
    [{ ...e, boards: [{ ...b, autre: "x" }] }, /clé inconnue `boards\[0\]\.autre`/],
    [{ ...e, validation: { ...e.validation, autre: "x" } }, /clé inconnue `validation\.autre`/],
    [{ ...e, validation: { ...e.validation, boards: [{ ...e.validation.boards[0], autre: 1 }] } }, /clé inconnue `validation\.boards\[0\]\.autre`/],
    [{ ...e, id: "SCR_LIC-1" }, /`id`/],
    [{ ...e, title: true }, /`title`/],
    [{ ...e, title: "" }, /`title`/],
    [{ ...e, persona: 12 }, /`persona`/],
    [{ ...e, module: ["x"] }, /`module`/],
    [{ ...e, rules: "RULE_ALL_LIC-3" }, /`rules` : attendu une liste/],
    [{ ...e, rules: ["LIC-3"] }, /`rules\[0\]`/],
    [{ ...e, devices: ["montre"] }, /`devices\[0\]`/],
    [{ ...e, devices: [] }, /au moins un appareil/],
    [{ ...e, devices: ["ordinateur", "ordinateur"] }, /deux fois/],
    [{ ...e, boards: [{ ...b, state: "plein" }] }, /`boards\[0\]\.state`/],
    [{ ...e, boards: [{ ...b, device: "montre" }] }, /`boards\[0\]\.device`/],
    [{ ...e, boards: [{ ...b, file: "sous/ecran.html" }] }, /sans dossier/],
    [{ ...e, boards: [{ ...b, file: "ecran.png" }] }, /sans dossier/],
    [{ ...e, boards: [{ ...b, file: planche("SCR_ALL_LIC-2") }] }, /commence par SCR_/],
    [{ ...e, boards: [{ ...b, file: planche(L1, "vide") }] }, /commence par SCR_/],
    [{ ...e, notApplicable: {} }, /`notApplicable`/],
    [{ ...e, canvas: "http://exemple.invalid" }, /`canvas`/],
    [{ ...e, validation: { ...e.validation, date: "2027-02-30" } }, /`validation\.date`/],
    [{ ...e, validation: { ...e.validation, date: "2 janvier" } }, /`validation\.date`/],
    [{ ...e, validation: { ...e.validation, delegated: "true" } }, /`validation\.delegated`/],
    [{ ...e, validation: { ...e.validation, delegated: false } }, /`validation\.delegated`/],
    [{ ...e, validation: { ...e.validation, boards: [] } }, /`validation\.boards` : liste vide/],
    [{ ...e, validation: { ...e.validation, boards: [{ file: b.file, sha256: "abc" }] } }, /sha256` : attendu 64/],
    [{ ...e, validation: { ...e.validation, boards: [{ file: b.file, sha256: "A".repeat(64) }] } }, /sha256` : attendu 64/],
    [{ ...e, corrections: [{ ...correction, boards: [] }] }, /liste vide/],
    [{ ...e, corrections: [{ ...correction, reason: " " }] }, /`corrections\[0\]\.reason`/],
    [{ ...e, commonScreen: "ailleurs" }, /`commonScreen`/],
    [{ ...e, variableFields: "x" }, /`variableFields`/],
    [{ ...e, variableFields: [""] }, /`variableFields\[0\]`/],
    [{ ...e, variableFields: ["x"], commonScreen: "SCR_ALL_LIC-2" }, /pas sur une variante/],
    [{ ...e, retired: { date: "2027-13-01", reason: "x" } }, /`retired\.date`/],
  );
  const racine = depot(ecran(L1));
  for (const [fautive, motif] of cas) {
    ecrire(racine, F1, `---${yaml(fautive)}---\n`);
    refuse(racine, [F1, motif]);
  }
  for (const texte of ["# Sans en-tête\n", "---\nid: |\n  x\n---\n"]) {
    ecrire(racine, F1, texte);
    refuse(racine, [F1, /ligne \d+/]);
  }
});

test("une fiche mal rangée ou mal reliée", () => {
  const base = ecran(L1);
  const mal = `${ECRANS}/all/notes.md`;
  const plat = `${ECRANS}/SCR_ALL_LIC-9-plat.md`;
  const racine = depot({ ...base, [mal]: "x\n", [plat]: "x\n" });
  refuse(racine, [mal, /ni une fiche bien nommée/], [plat, /ni une fiche bien nommée/]);

  // Identifiant différent du nom, dossier d'un autre contexte, identifiant en double.
  const autreNom = `${ECRANS}/all/SCR_ALL_LIC-2-autre.md`;
  const autreDossier = `${ECRANS}/nord/SCR_ALL_LIC-1-double.md`;
  const texte = base[F1];
  refuse(depot({ ...base, [autreNom]: texte }), [autreNom, /différent de celui du nom/], [autreNom, /déjà porté par/]);
  refuse(depot({ ...base, [autreDossier]: texte }), [autreDossier, /se range dans docs\/design\/ecrans\/all\//], [autreDossier, /déjà porté par/]);

  // Règles.
  refuse(
    depot({ ...ecran(L1, { rules: ["RULE_ALL_LIC-7", "RULE_NORD_LIC-1"] }), "docs/metier/regles/nord/RULE_NORD_LIC-1.md": "x\n" }),
    [F1, /RULE_ALL_LIC-7, absente du registre/],
    [F1, /RULE_NORD_LIC-1, du contexte NORD/],
  );

  // Écran commun.
  const N = "SCR_NORD_LIC-2";
  const FN = cheminDeFiche(N);
  refuse(depot(ecran(N, { commonScreen: "SCR_ALL_LIC-8" })), [FN, /SCR_ALL_LIC-8 : aucune fiche/]);
  refuse(depot({ ...ecran(N, { commonScreen: "SCR_NORD_LIC-3" }), ...ecran("SCR_NORD_LIC-3") }), [FN, /est du contexte ALL/]);
  refuse(depot({ ...base, ...ecran("SCR_ALL_LIC-4", { commonScreen: L1 }), ...ecran(N, { commonScreen: "SCR_ALL_LIC-4" }) }), [FN, /lui-même une variante/], [cheminDeFiche("SCR_ALL_LIC-4"), /un écran de ALL ne porte pas/]);
});

test("chaque état de chaque appareil a une réponse", () => {
  const e = entete(L1);
  const racine = depot(ecran(L1));
  const juge = (retouche, motif) => {
    ecrire(racine, F1, texteDeFiche({ ...e, ...retouche }));
    refuse(racine, [F1, motif]);
  };
  juge({ notApplicable: e.notApplicable.slice(1) }, /état vide sur ordinateur sans réponse/);
  juge({ devices: ["ordinateur", "mobile"] }, /état normal sur mobile sans réponse/);
  juge({ notApplicable: [...e.notApplicable, { state: "normal", device: "ordinateur", reason: "x" }] }, /état normal sur ordinateur avec 2 réponses/);
  juge({ boards: [...e.boards, ...e.boards] }, /avec 2 réponses/);
  juge({ notApplicable: [...e.notApplicable, { state: "vide", device: "mobile", reason: "x" }] }, /appareil mobile, absent de `devices`/);
  juge({ boards: [...e.boards, { file: "ancien.html", state: "vide", device: "tablette" }] }, /appareil tablette, absent de `devices`/);
});

test("les planches d'une fiche", () => {
  const e = entete(L1);
  const nom = e.boards[0].file;
  const manque = depot({ [F1]: texteDeFiche(e) });
  refuse(manque, [F1, new RegExp(`planche ${nom.replaceAll(".", "\\.")} sans fichier`)]);

  const orpheline = `${PLANCHES}/${planche("SCR_ALL_LIC-5")}`;
  const mauvaise = `${PLANCHES}/SCR_brouillon.html`;
  const nonListee = `${PLANCHES}/${planche(L1, "vide")}`;
  const stderr = refuse(
    depot({ ...ecran(L1), [orpheline]: "x\n", [mauvaise]: "x\n", [nonListee]: "x\n", [`${PLANCHES}/libre.html`]: "x\n", [`${PLANCHES}/${L1}.png`]: "x" }),
    [orpheline, /sans fiche/],
    [mauvaise, /sans fiche/],
    [nonListee, /ne liste pas/],
  );
  assert.doesNotMatch(stderr, /libre\.html|\.png/);
  passe(depot({ ...ecran(L1, { retired: { date: "2027-01-03", reason: "x" } }), [nonListee]: "x\n" }));

  // Un ancien nom, qui sert deux états.
  const ancien = "licence-liste.html";
  passe(
    depot(
      ecran(L1, {
        boards: ["normal", "charge"].map((state) => ({ file: ancien, state, device: "ordinateur" })),
        notApplicable: e.notApplicable.filter((x) => x.state !== "charge"),
        validation: { ...e.validation, boards: [{ file: ancien, sha256: empreinte(contenu(ancien)) }] },
      }),
    ),
  );
});

/** L'état que l'index écrit pour l'unique écran du dépôt. */
function etatEcrit(fichiers) {
  const racine = depot(fichiers);
  const r = index(racine);
  assert.equal(r.status, 0, r.stderr);
  return new RegExp(`^\\| \\[${L1}\\]\\([^)]*\\) \\| [^|]* \\| ([^|]*) \\|`, "m").exec(readFileSync(join(racine, INDEX), "utf8"))[1];
}

test("l'état d'un écran", () => {
  const e = entete(L1);
  const chemin = `${PLANCHES}/${e.boards[0].file}`;
  const delegue = { validation: { ...e.validation, delegated: true } };
  const retired = { date: "2027-01-03", reason: "x" };
  assert.equal(etatEcrit(ecran(L1, { validation: undefined })), "brouillon");
  assert.equal(etatEcrit(ecran(L1)), "validé");
  assert.equal(etatEcrit(ecran(L1, delegue)), "validé par délégation");
  assert.equal(etatEcrit({ ...ecran(L1, delegue), [chemin]: "autre\n" }), "à revalider");
  assert.equal(etatEcrit({ [F1]: texteDeFiche(e) }), "à revalider");
  assert.equal(etatEcrit({ ...ecran(L1, { retired }), [chemin]: "autre\n" }), "retiré");
  assert.equal(etatEcrit(ecran(L1, { retired, validation: undefined })), "retiré");
  assert.equal(etatEcrit({ [F1]: texteDeFiche(entete(L1, { validation: undefined })) }), "brouillon");
});

test("ce que le contrôle accepte", () => {
  const e = entete(L1);
  passe(depot(ecran(L1, { validation: undefined })));
  passe(depot(ecran(L1, { validation: { ...e.validation, delegated: true } })));
  // Un écran retiré est jugé sur son en-tête seul : ni ses planches ni leurs empreintes.
  const retire = { [F1]: texteDeFiche(entete(L1, { retired: { date: "2027-01-03", reason: "x" } })) };
  const racine = depot(retire);
  passe(racine);
  ecrire(racine, `${PLANCHES}/${e.boards[0].file}`, "modifiée\n");
  passe(racine);
});

test("des planches aux contenus échangés", () => {
  const e = entete(L1);
  const [a, b] = [e.boards[0].file, planche(L1, "vide")];
  const deux = entete(L1, {
    boards: [e.boards[0], { file: b, state: "vide", device: "ordinateur" }],
    notApplicable: e.notApplicable.filter((x) => x.state !== "vide"),
    validation: { ...e.validation, boards: [a, b].map((file) => ({ file, sha256: empreinte(contenu(file)) })) },
  });
  passe(depot({ [F1]: texteDeFiche(deux), [`${PLANCHES}/${a}`]: contenu(a), [`${PLANCHES}/${b}`]: contenu(b) }));
  refuse(depot({ [F1]: texteDeFiche(deux), [`${PLANCHES}/${a}`]: contenu(b), [`${PLANCHES}/${b}`]: contenu(a) }), [F1, /à revalider/]);
});

test("un numéro à zéro de tête chez ceux qui citent", () => {
  const zero = "SCR_ALL_LIC-01";
  const nonListee = `${PLANCHES}/${planche(zero, "vide")}`;
  const fichiers = {
    ...ecran(L1),
    ...ecran("SCR_NORD_LIC-2", { commonScreen: zero }),
    [SPEC]: `## Écrans\n\n${zero}\n`,
    [PARCOURS]: `# Parcours\n\n- **Voir** : ${zero}\n`,
  };
  const racine = depot(fichiers);
  passe(racine);
  assert.equal(index(racine).status, 0);
  const ligne = readFileSync(join(racine, INDEX), "utf8").split("\n").find((l) => l.startsWith(`| [${L1}]`));
  assert.match(ligne, /\| \[SPEC_ALL_LIC-1\]\([^)]*\) \| — \| \[Voir\]\([^)]*\) \|$/);
  ecrire(racine, nonListee, "x\n");
  refuse(racine, [nonListee, /ne liste pas/]);
});

test("un parcours continué par une tabulation après une ligne vide", () => {
  const racine = depot({ [PARCOURS]: "# Parcours\n\n- **Voir** :\n\n\tSCR_ALL_LIC-7\n" });
  refuse(racine, [PARCOURS, /cite SCR_ALL_LIC-7, sans fiche/]);
  assert.doesNotMatch(controle(racine).stderr, /sans nom/);
});

test("un retrait ne compte que les espaces et les tabulations", () => {
  // Quatre espaces insécables : ni un bloc de code, ni le retrait d'un élément.
  const racine = depot({ [SPEC]: `## Écrans\n\n${"\u00a0".repeat(4)}SCR_ALL_LIC-8\n` });
  refuse(racine, [SPEC, /cite SCR_ALL_LIC-8, sans fiche/]);
});

test("les zéros d'un numéro ne font pas un autre écran", () => {
  const zero = "SCR_ALL_LIC-01";
  refuse(depot({ ...ecran(L1), ...ecran(zero) }), [F1, /déjà porté par/]);

  // La fiche écrit `-01`, son nom de fichier et ceux qui la citent `-1`.
  const e = entete(zero);
  const fichiers = {
    [F1]: texteDeFiche(e),
    [`${PLANCHES}/${e.boards[0].file}`]: contenu(e.boards[0].file),
    ...ecran("SCR_NORD_LIC-2", { commonScreen: L1 }),
    [SPEC]: `## Écrans\n\n${L1}\n`,
    [PARCOURS]: `# Parcours\n\n- **Voir** : ${L1}\n`,
  };
  const racine = depot(fichiers);
  passe(racine);
  assert.equal(index(racine).status, 0);
  const ligne = readFileSync(join(racine, INDEX), "utf8").split("\n").find((l) => l.startsWith(`| [${zero}]`));
  assert.match(ligne, /\| \[SPEC_ALL_LIC-1\]\([^)]*\) \| — \| \[Voir\]\([^)]*\) \|$/);
  const nonListee = `${PLANCHES}/${planche(L1, "vide")}`;
  ecrire(racine, nonListee, "x\n");
  refuse(racine, [nonListee, /ne liste pas/]);

  refuse(depot({ [SPEC]: `## Écrans\n\n${zero}\n` }), [SPEC, /cite SCR_ALL_LIC-01, sans fiche/]);
});

test("un bloc de code ouvert sur la ligne d'une puce", () => {
  const puce = "- ```\n  SCR_ALL_LIC-9\n  ```\n\nSCR_ALL_LIC-1\n";
  const jamaisFerme = "1. ~~~\n   SCR_ALL_LIC-9\n\nSCR_ALL_LIC-2\n";
  for (const fin of ["\n", "\r\n"]) {
    const racine = depot({
      [SPEC]: `## Écrans\n\n${puce}\n${jamaisFerme}`.replaceAll("\n", fin),
      [PARCOURS]: "# Parcours\n\n- ```\n  exemple\n  ```\n- **Voir** : SCR_ALL_LIC-3".replaceAll("\n", fin),
    });
    const stderr = refuse(racine, [SPEC, /cite SCR_ALL_LIC-1,/], [SPEC, /cite SCR_ALL_LIC-2,/], [PARCOURS, /cite SCR_ALL_LIC-3,/]);
    assert.doesNotMatch(stderr, /SCR_ALL_LIC-9|sans nom/);

    // Le même bloc, continué par des tabulations : son contenu ne compte pas, la suite se lit.
    const tabule = depot({ [SPEC]: "## Écrans\n\n- ```\n\tSCR_ALL_LIC-9\n\t```\n\nSCR_ALL_LIC-1\n".replaceAll("\n", fin) });
    assert.doesNotMatch(refuse(tabule, [SPEC, /cite SCR_ALL_LIC-1,/]), /SCR_ALL_LIC-9/);
  }
});

test("la racine donnée par PROJET_RACINE, et des noms accentués à espace", () => {
  const nom = "liste des adhérents.html";
  const e = entete(L1);
  const racine = depot({
    ...ecran(L1, {
      boards: [{ file: nom, state: "normal", device: "ordinateur" }],
      validation: { ...e.validation, boards: [{ file: nom, sha256: empreinte(contenu(nom)) }] },
    }),
    "docs/mes écrans # 100% | ?.spec.md": "## Écrans\n\nSCR_ALL_LIC-1\n",
  });
  const ailleurs = depot({}, false);
  for (const args of [["ecrans"], ["index-ecrans"]]) {
    const r = spawnSync(process.execPath, [COMMANDE, ...args], { cwd: ailleurs, env: { ...ENV, PROJET_RACINE: racine }, encoding: "utf8" });
    assert.equal(r.status, 0, r.stderr);
  }
  assert.equal(existsSync(join(ailleurs, INDEX)), false);
  assert.ok(readFileSync(join(racine, INDEX), "utf8").includes("[mes écrans # 100% \\| ?](../../mes%20écrans%20%23%20100%25%20%7C%20%3F.spec.md)"));
});

test("une planche changée après la validation", () => {
  const e = entete(L1);
  const nom = e.boards[0].file;
  const racine = depot(ecran(L1));
  passe(racine);
  const change = `${contenu(nom)} `;
  ecrire(racine, `${PLANCHES}/${nom}`, change);
  refuse(racine, [F1, /SCR_ALL_LIC-1 à revalider/]);
  ecrire(racine, F1, texteDeFiche({ ...e, corrections: [{ date: "2027-01-05", reason: "une faute", boards: [{ file: nom, sha256: empreinte(change) }] }] }));
  const image = `${PLANCHES}/${nom.replace(/\.html$/, ".png")}`;
  refuse(racine, [image, /image d'une autre empreinte/]);
  ecrire(racine, image, avecEmpreinte(PIXEL, empreinte(change)));
  passe(racine);
});

test("une validation mal formée", () => {
  const e = entete(L1);
  const autre = { file: "autre.html", sha256: "a".repeat(64) };
  refuse(depot(ecran(L1, { validation: { ...e.validation, by: "Un Agent" } })), [F1, /« Un Agent » absent de maquettes\.valideurs/]);
  passe(depot(ecran(L1, { validation: { ...e.validation, by: "Ancien Nom" } })));
  refuse(depot(ecran(L1, { validation: { ...e.validation, boards: [...e.validation.boards, autre] } })), [F1, /validation\.boards nomme la planche autre\.html/]);
  refuse(depot(ecran(L1, { corrections: [{ date: "2027-01-05", reason: "x", boards: [autre] }] })), [F1, /corrections nomme la planche autre\.html/]);
  refuse(depot(ecran(L1, { validation: undefined, corrections: [{ date: "2027-01-05", reason: "x", boards: e.validation.boards }] })), [F1, /`corrections` sans `validation`/]);
});

const TICKET = "docs/features/licences/all/issues/SPEC_ALL_LIC-1-contrat.01.issue.md";
const SPEC = "docs/features/licences/all/SPEC_ALL_LIC-1-contrat.spec.md";

test("l'index inverse", () => {
  const racine = depot({
    ...ecran("SCR_ALL_LIC-10", { validation: undefined }),
    ...ecran("SCR_ALL_LIC-9", { validation: { ...entete("SCR_ALL_LIC-9").validation, delegated: true } }),
    ...ecran("SCR_NORD_LIC-1", { title: "Un | titre", commonScreen: "SCR_ALL_LIC-9" }),
    ...ecran("SCR_ALL_ADH-1", { module: "adhérents", rules: ["RULE_ALL_ADH-1", "RULE_ALL_ADH-2"] }),
    "docs/metier/regles/all/RULE_ALL_ADH-1.md": "x\n",
    [SPEC]: "# Contrat\n\n## Écrans\n\n- SCR_ALL_LIC-9\n- SCR_ALL_ADH-1\n",
    "docs/issues/maquette/maquette.spec.md": "# x\n\n## Écrans\n\nSCR_ALL_ADH-1\n",
    [TICKET]: "# x\n\nMaquette: SCR_ALL_LIC-9, SCR_NORD_LIC-1\n",
    "docs/issues/maquette/issues/2-la-fiche.issue.md": "# x\n\nMaquette: SCR_ALL_LIC-9\n",
    [PARCOURS]: "# Parcours\n\n- **Renouveler une licence** — gestionnaire : SCR_ALL_ADH-1,\n  SCR_ALL_LIC-9\n- **Voir** : SCR_ALL_LIC-9\n",
  });
  const r = index(racine);
  assert.equal(r.status, 0, r.stderr);
  const spec = "[SPEC_ALL_LIC-1](../../features/licences/all/SPEC_ALL_LIC-1-contrat.spec.md)";
  const ticket = "[SPEC_ALL_LIC-1.01](../../features/licences/all/issues/SPEC_ALL_LIC-1-contrat.01.issue.md)";
  const autreSpec = "[maquette](../../issues/maquette/maquette.spec.md)";
  const autreTicket = "[2-la-fiche](../../issues/maquette/issues/2-la-fiche.issue.md)";
  const renouveler = "[Renouveler une licence](../../produit/DOC_ALL_PRD-2-parcours.md)";
  const tete = ["| Écran | Titre | État | Règles | Specs | Tickets | Parcours |", "| --- | --- | --- | --- | --- | --- | --- |"];
  assert.equal(
    readFileSync(join(racine, INDEX), "utf8"),
    [
      "# Index des écrans",
      "",
      "> Généré par `maj-scripts index-ecrans` depuis les fiches de `docs/design/ecrans/`. Ne pas éditer à la main :",
      "> corriger la fiche ou le document qui cite l'écran, puis régénérer cet index.",
      "",
      "## Écrans par état",
      "",
      "- brouillon : 1",
      "- à revalider : 0",
      "- validé par délégation : 1",
      "- validé : 2",
      "- retiré : 0",
      "",
      "## À revoir",
      "",
      "- [SCR_ALL_LIC-9](all/SCR_ALL_LIC-9-ecran.md) — validé par délégation",
      "",
      "## adhérents",
      "",
      ...tete,
      `| [SCR_ALL_ADH-1](all/SCR_ALL_ADH-1-ecran.md) | Écran SCR_ALL_ADH-1 | validé | [RULE_ALL_ADH-1](../../metier/regles/all/RULE_ALL_ADH-1.md), RULE_ALL_ADH-2 | ${autreSpec}, ${spec} | — | ${renouveler} |`,
      "",
      "## licences",
      "",
      ...tete,
      `| [SCR_ALL_LIC-9](all/SCR_ALL_LIC-9-ecran.md) | Écran SCR_ALL_LIC-9 | validé par délégation | — | ${spec} | ${autreTicket}, ${ticket} | ${renouveler}, [Voir](../../produit/DOC_ALL_PRD-2-parcours.md) |`,
      "| [SCR_ALL_LIC-10](all/SCR_ALL_LIC-10-ecran.md) | Écran SCR_ALL_LIC-10 | brouillon | — | — | — | — |",
      `| [SCR_NORD_LIC-1](nord/SCR_NORD_LIC-1-ecran.md) | Un \\| titre | validé | — | — | ${ticket} | — |`,
      "",
    ].join("\n"),
  );
});

test("un nom de parcours à échapper", () => {
  const racine = depot({ ...ecran(L1), [PARCOURS]: `# Parcours\n\n- **A\\B|C [D]** : ${L1}\n` });
  assert.equal(index(racine).status, 0);
  assert.ok(readFileSync(join(racine, INDEX), "utf8").includes("[A\\\\B\\|C \\[D\\]](../../produit/DOC_ALL_PRD-2-parcours.md)"));
});

test("qui cite un écran", () => {
  const racine = depot({
    ...ecran(L1),
    ...ecran("SCR_ALL_LIC-10"),
    // Ne comptent pas : un autre écran, un bloc de code, un gabarit, une autre section, après le premier `## `.
    [SPEC]: "# x\n\n## Autre\n\nSCR_ALL_LIC-1\n\n## Écrans\n\nSCR_ALL_LIC-10\n\n```\nSCR_ALL_LIC-1\n```\n\n    SCR_ALL_LIC-1\n\n~~~~\n~~~\nSCR_ALL_LIC-1\n~~~~\n\n## Suite\n\nSCR_ALL_LIC-1\n",
    "docs/gabarits/spec.spec.md": "## Écrans\n\nSCR_ALL_LIC-1 SCR_ALL_LIC-99\n",
    [TICKET]: "# x\n\n```\nMaquette: SCR_ALL_LIC-1\n```\n\n## Comments\n\nMaquette: SCR_ALL_LIC-1\n",
    "docs/features/x/issues/archive/3-vieux.issue.md": "# x\n\n**Maquette:** SCR_ALL_LIC-1\n",
    [PARCOURS]: "# Parcours\n\nSCR_ALL_LIC-99 hors liste.\n\n```\n- **Caché** : SCR_ALL_LIC-1\n```\n",
  });
  assert.equal(index(racine).status, 0);
  const ecrit = readFileSync(join(racine, INDEX), "utf8");
  const ligne = (id) => ecrit.split("\n").find((l) => l.startsWith(`| [${id}]`)).split(" | ").slice(4).join(" | ");
  assert.equal(ligne(L1), "— | [3-vieux](../../features/x/issues/archive/3-vieux.issue.md) | — |");
  assert.equal(ligne("SCR_ALL_LIC-10"), "[SPEC_ALL_LIC-1](../../features/licences/all/SPEC_ALL_LIC-1-contrat.spec.md) | — | — |");
  passe(racine);
});

test("les citations en CRLF, sans dernière fin de ligne, et leurs voisines", () => {
  const documents = {
    [SPEC]: "# x\n\n## Écrans anciens\n\nSCR_ALL_LIC-2\n\n```\nSCR_ALL_LIC-2\n```\n\n## Écrans\n\nXSCR_ALL_LIC-2 et SCR_ALL_LIC-2x\nSCR_ALL_LIC-1",
    [TICKET]: "# x\n\nMaquettes: SCR_ALL_LIC-2\nMaquette: SCR_ALL_LIC-1",
    [PARCOURS]: "# Parcours\n\nSCR_ALL_LIC-2 hors liste.\n\n- **Renouveler** : SCR_ALL_LIC-1,\n  SCR_ALL_LIC-1",
  };
  for (const fin of ["\n", "\r\n"]) {
    const fichiers = { ...ecran(L1), ...ecran("SCR_ALL_LIC-2") };
    for (const [chemin, texte] of Object.entries(documents)) fichiers[chemin] = texte.replaceAll("\n", fin);
    fichiers[F1] = fichiers[F1].replaceAll("\n", fin).trimEnd();
    const racine = depot(fichiers);
    passe(racine);
    assert.equal(index(racine).status, 0);
    const lignes = readFileSync(join(racine, INDEX), "utf8").split("\n").filter((l) => l.startsWith("| [SCR_"));
    assert.deepEqual(lignes.map((l) => l.split(" | ").slice(4).map((c) => c !== "—" && c !== "— |")), [[true, true, true], [false, false, false]]);
  }
});

test("l'index devant une fiche fautive", () => {
  const racine = depot(ecran(L1));
  ecrire(racine, INDEX, "ancien\n");
  for (const texte of ["pas d'en-tête\n", texteDeFiche(entete(L1, { module: undefined }))]) {
    ecrire(racine, F1, texte);
    for (const args of [[], ["--verify"]]) {
      const r = index(racine, ...args);
      assert.equal(r.status, 1);
      assert.ok(r.stderr.startsWith(`${F1} : `), r.stderr);
      assert.ok(controle(racine).stderr.includes(r.stderr.split("\n")[0]));
    }
    assert.equal(readFileSync(join(racine, INDEX), "utf8"), "ancien\n");
  }
  ecrire(racine, F1, texteDeFiche(entete(L1)));
  ecrire(racine, `${PLANCHES}/${planche(L1)}`, "autre\n");
  assert.equal(index(racine).status, 0);
  assert.match(readFileSync(join(racine, INDEX), "utf8"), /\| à revalider \|/);
});

test("les fichiers que git connaît", () => {
  const racine = depot(ecran(L1));
  execFileSync("git", ["add", "-A"], { cwd: racine, env: ENV });
  ecrire(racine, cheminDeFiche("SCR_ALL_LIC-2"), "neuve, pas encore suivie\n");
  refuse(racine, [cheminDeFiche("SCR_ALL_LIC-2"), /en-tête/]);
  ecrire(racine, ".gitignore", `${cheminDeFiche("SCR_ALL_LIC-2")}\n`);
  passe(racine);
});

test("une citation sans fiche", () => {
  const racine = depot({
    [SPEC]: "## Écrans\n\nSCR_ALL_LIC-1\n",
    [TICKET]: "# x\n\n- Maquette: SCR_ALL_LIC-2\n",
    [PARCOURS]: "# Parcours\n\n- **Renouveler** : SCR_ALL_LIC-3\n- sans nom : SCR_ALL_LIC-4\n",
  });
  refuse(
    racine,
    [SPEC, /cite SCR_ALL_LIC-1, sans fiche/],
    [TICKET, /cite SCR_ALL_LIC-2, sans fiche/],
    [PARCOURS, /cite SCR_ALL_LIC-3, sans fiche/],
    [PARCOURS, /SCR_ALL_LIC-4 sans nom de parcours en gras/],
  );
});

test("l'index à jour", () => {
  const racine = depot(ecran(L1));
  const absent = index(racine, "--verify");
  assert.equal(absent.status, 1);
  assert.match(absent.stderr, /n'est pas à jour/);
  assert.equal(existsSync(join(racine, INDEX)), false);
  assert.equal(index(racine).status, 0);
  assert.equal(index(racine, "--verify").status, 0);
  ecrire(racine, F1, texteDeFiche(entete(L1, { title: "Autre" })));
  const retard = index(racine, "--verify");
  assert.equal(retard.status, 1);
  assert.doesNotMatch(readFileSync(join(racine, INDEX), "utf8"), /Autre/);
  assert.equal(index(racine, "--autre").status, 2);
});

test("l'en-tête entier en objets", () => {
  const lu = enTeteEnObjet(
    [
      "---",
      'a: "true"',
      "b: texte nu",
      "c: true",
      "d: false",
      "e:",
      "f: 12",
      "g: null",
      "h: True",
      "i: 2027-01-02",
      "j: [x, 1.5]",
      "k:",
      "  - { l: 'm', n: 0x1F }",
      "  - o: p",
      "---",
      "corps",
    ].join("\r\n"),
  );
  assert.deepEqual(lu, {
    a: "true",
    b: "texte nu",
    c: true,
    d: false,
    e: null,
    f: { nu: "12" },
    g: { nu: "null" },
    h: { nu: "True" },
    i: "2027-01-02",
    j: ["x", { nu: "1.5" }],
    k: [{ l: "m", n: { nu: "0x1F" } }, { o: "p" }],
  });
  for (const texte of ["sans en-tête", "---\na: |\n  x\n---\n", "---\na: 1\na: 2\n---\n", "---\na: &x y\n---\n"]) {
    assert.throws(() => enTeteEnObjet(texte), Illisible);
  }
});
