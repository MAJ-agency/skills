// Ticket controle-des-renvois 1 (A-9, Q-4) : `renvois.mjs` (skill `tickets`) cherche les identifiants avec sa propre
// fonction, `chercherIdentifiant`, pour qu'aucun projet n'ait à reposer `contexte-ticket.mjs` (skill
// `revue-de-ticket`). Ce banc tient les deux recherches égales sur le même dépôt jouet, type par type ; il vit dans le
// plugin, parce qu'il lit deux skills à la fois, et aucun projet ne le pose. Puis les tests de texte : la procédure de
// la session auteur (A-15), la ligne `(à créer)` du gabarit du ticket (A-10), les faux positifs connus (A-19).
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";
import { module } from "../skills/chaine/tickets/references/scripts/docs/depot-jouet.mjs";

const RACINE = fileURLToPath(new URL("..", import.meta.url));
const lire = (chemin) => readFileSync(join(RACINE, chemin), "utf8");
const exigerDans = (chemin, texte, phrases) => {
  for (const p of phrases) assert.ok(texte.includes(p), `${chemin} : « ${p} » attendu`);
};
const { chercherIdentifiant } = await module("docs/renvois.mjs");

const DOSSIERS = [];
after(() => {
  for (const d of DOSSIERS) rmSync(d, { recursive: true, force: true });
});

const TICKET = "docs/features/socle/all/issues/SPEC_ALL_SOC-1-socle.03.issue.md";
// Pour chaque type : un fichier seul, aucun fichier, plusieurs fichiers (l'un archivé pour un ticket ou une spec).
const FICHIERS = {
  "docs/metier/regles/all/RULE_ALL_LIC-3.md": "---\nid: RULE_ALL_LIC-3\n---\nUne licence.\n",
  "docs/metier/regles/nord/RULE_NORD_LIC-04.md": "---\nid: RULE_NORD_LIC-04\n---\nUne autre.\n",
  "docs/features/paie/all/SPEC_ALL_PAY-2-paie.spec.md": "# Paie\n",
  "docs/features/paie/all/issues/SPEC_ALL_PAY-2-paie.01.issue.md": "# Paie .01\n",
  "docs/features/paie/all/issues/archive/SPEC_ALL_PAY-2-paie.02.issue.md": "# Paie .02\n",
  "docs/features/paie/all/issues/SPEC_ALL_PAY-2-paie.03.issue.md": "# Paie .03\n",
  "docs/features/paie/all/issues/archive/SPEC_ALL_PAY-2-paie.03.issue.md": "# Paie .03 ancien\n",
  "docs/features/paie/all/issues/SPEC_ALL_PAY-2-paie.04.issue.md": "# Paie .04\n",
  "docs/features/autre/all/issues/SPEC_ALL_PAY-2-autre.04.issue.md": "# Paie .04 bis\n",
  "docs/features/dup/all/SPEC_ALL_DUP-3-dup.spec.md": "# Dup\n",
  "docs/features/dup/all/issues/archive/SPEC_ALL_DUP-3-dup.spec.md": "# Dup ancienne\n",
  "docs/features/duq/all/SPEC_ALL_DUQ-4-duq.spec.md": "# Duq\n",
  "docs/features/autre/all/SPEC_ALL_DUQ-4-autre.spec.md": "# Duq bis\n",
  "docs/demandes/all/REQ_ALL_LIC-7-famille.md": "# Demande\n",
  "docs/demandes/nord/REQ_ALL_LIC-9-ailleurs.md": "# Demande mal rangée\n",
  "docs/adr/ADR_ALL_ARC-1-identifiants.md": "# ADR\n",
  "docs/adr/ADR_ALL_ARC-2-un.md": "# ADR un\n",
  "docs/autre/ADR_ALL_ARC-2-deux.md": "# ADR deux\n",
  "docs/.cache/ADR_ALL_ARC-6-cache.md": "# ADR caché\n",
  "docs/design/DSG_ALL_ECR-1-ecran.md": "# DSG\n",
  "docs/design/DSG_ALL_ECR-2-un.md": "# DSG un\n",
  "docs/design/DSG_ALL_ECR-2-deux.html": "<h1>DSG deux</h1>\n",
  "docs/design/ecrans/all/SCR_ALL_LIC-1-contrat.md": "# SCR\n",
  "docs/design/planches/SCR_ALL_LIC-1.normal.html": "<h1>planche</h1>\n",
  "docs/design/ecrans/all/SCR_ALL_LIC-2-un.md": "# SCR un\n",
  "docs/autre/SCR_ALL_LIC-2-deux.md": "# SCR deux\n",
  "docs/design/planches/SCR_ALL_LIC-3.normal.html": "<h1>planche sans fiche</h1>\n",
  "docs/guides/DOC_ALL_GUI-1-guide.md": "# DOC\n",
  "docs/guides/DOC_ALL_GUI-2-un.md": "# DOC un\n",
  "docs/autre/DOC_ALL_GUI-2-deux.md": "# DOC deux\n",
  "src/ADR_ALL_ARC-7-hors-docs.md": "# hors de docs\n",
};
const CITES = [
  "RULE_ALL_LIC-3", "RULE_NORD_LIC-04", "RULE_ALL_LIC-8",
  "SPEC_ALL_PAY-2", "SPEC_ALL_ABS-9", "SPEC_ALL_DUP-3", "SPEC_ALL_DUQ-4",
  "SPEC_ALL_PAY-2.01", "SPEC_ALL_PAY-2.02", "SPEC_ALL_PAY-2.03", "SPEC_ALL_PAY-2.04", "SPEC_ALL_PAY-2.09",
  "REQ_ALL_LIC-7", "REQ_ALL_LIC-8", "REQ_ALL_LIC-9",
  "ADR_ALL_ARC-1", "ADR_ALL_ARC-2", "ADR_ALL_ARC-5", "ADR_ALL_ARC-6", "ADR_ALL_ARC-7",
  "DSG_ALL_ECR-1", "DSG_ALL_ECR-2", "DSG_ALL_ECR-3",
  "SCR_ALL_LIC-1", "SCR_ALL_LIC-2", "SCR_ALL_LIC-3",
  "DOC_ALL_GUI-1", "DOC_ALL_GUI-2", "DOC_ALL_GUI-3",
];

/** Le dépôt jouet, `contexte-ticket.mjs` posé à côté de la grammaire, comme `contexte-ticket.test.mjs` le pose. */
function depot() {
  const racine = mkdtempSync(join(tmpdir(), "renvois-et-contexte-"));
  DOSSIERS.push(racine);
  const fichiers = {
    ...FICHIERS,
    [TICKET]: `# Objet\n\nStatus: ready-for-agent\nRègles: —\n\n## Où\n\n${CITES.map((c) => `- ${c}`).join("\n")}\n`,
    "scripts/chaine/contexte-ticket.mjs": lire("skills/chaine/revue-de-ticket/scripts/contexte-ticket.mjs"),
    "scripts/docs/identifiants.mjs": lire("skills/monorepo/socle-monorepo/references/scripts/docs/identifiants.mjs"),
  };
  for (const [chemin, texte] of Object.entries(fichiers)) {
    mkdirSync(dirname(join(racine, chemin)), { recursive: true });
    writeFileSync(join(racine, chemin), texte);
  }
  return { racine, chemins: Object.keys(fichiers).sort() };
}

/** Ce que `contexte-ticket.mjs` rend pour un identifiant : `introuvable`, `trouve` ou `candidats`, lu dans sa section. */
function lireContexte(sortie, id) {
  const debut = sortie.indexOf(`\n### ${id} (`);
  assert.ok(debut >= 0, `contexte-ticket : section ${id} absente`);
  const fin = sortie.indexOf("\n###", debut + 1);
  const lignes = sortie.slice(debut, fin < 0 ? undefined : fin).split("\n");
  for (const l of lignes) {
    let m = /^- introuvable : (\S+)$/.exec(l);
    if (m) return { etat: "introuvable", cherche: m[1] };
    m = /^- trouvée? (?:\(archivé\) )?: (\S+)/.exec(l);
    if (m) return { etat: "trouve", chemin: m[1] };
    m = /^- \d+ candidats pour (\S+), aucun n'est choisi :$/.exec(l);
    if (m) return { etat: "candidats", chemins: lignes.filter((x) => /^ {2}- /.test(x)).map((x) => /^ {2}- (\S+)/.exec(x)[1]).sort() };
  }
  assert.fail(`contexte-ticket : section ${id} illisible\n${lignes.join("\n")}`);
}

test("pour chaque type, sur le même dépôt jouet, chercherIdentifiant et contexte-ticket.mjs rendent la même chose : introuvable pour l'un si et seulement si introuvable pour l'autre, avec le même chemin cherché ; un seul fichier, trouvé par les deux au même chemin ; plusieurs candidats pour contexte-ticket.mjs, trouve avec le fichier hors archive (un ticket ou une spec à un seul fichier hors archive) ou candidats avec les mêmes chemins pour chercherIdentifiant", () => {
  const { racine, chemins } = depot();
  const r = spawnSync(process.execPath, [join(racine, "scripts/chaine/contexte-ticket.mjs"), "SPEC_ALL_SOC-1.03"], {
    env: { ...process.env, PROJET_RACINE: racine },
    encoding: "utf8",
  });
  assert.equal(r.status, 0, r.stderr);
  const vus = { introuvable: 0, trouve: 0, candidats: 0, departage: 0 };
  for (const id of CITES) {
    const contexte = lireContexte(r.stdout, id);
    const renvois = chercherIdentifiant(id, chemins);
    vus[contexte.etat]++;
    if (contexte.etat === "candidats" && renvois.etat === "trouve") {
      // Un ticket ou une spec : le seul candidat hors archive l'emporte.
      assert.ok(/^SPEC_/.test(id), `${id} : départagé, mais ni ticket ni spec`);
      assert.deepEqual(contexte.chemins.filter((p) => !/\/issues\/archive\//.test(p)), [renvois.chemin], id);
      vus.departage++;
      continue;
    }
    assert.deepEqual(renvois, contexte, id);
  }
  // Chaque cas a été vu : une recherche qui rendrait toujours « introuvable » ne passerait pas.
  assert.ok(vus.introuvable >= 8 && vus.trouve >= 8 && vus.candidats >= 5 && vus.departage === 2, JSON.stringify(vus));
});

test("chaine-de-production.md, § 5 point 5, et l'étape « au quotidien » de tickets/SKILL.md portent la procédure de A-15 : node scripts/docs/renvois.mjs --base origin/<base de la PR> avant le dernier push, celui de Status: Fait — PR #<n> ; en sortie 1, corriger, commiter et rejouer jusqu'à la sortie 0 ; puis demande.mjs", () => {
  const PROCEDURE = [
    "`node scripts/docs/renvois.mjs --base origin/<base de la PR>`",
    "avant le dernier push, celui de `Status: Fait — PR #<n>`",
    "en sortie 1, elle corrige chaque renvoi, commite et rejoue, jusqu'à la sortie 0",
  ];
  const methode = "skills/chaine/socle-chaine-de-production/references/docs-agents/chaine-de-production.md";
  const texte = lire(methode);
  const debut = texte.indexOf("\n5. **Demander la relecture.**");
  assert.ok(debut >= 0, "§ 5, point 5 attendu");
  const point5 = texte.slice(debut, texte.indexOf("\n6. **", debut));
  exigerDans(methode, point5, PROCEDURE);
  assert.ok(point5.indexOf("renvois.mjs") < point5.indexOf("node scripts/chaine/demande.mjs"), "le script des renvois se joue avant demande.mjs");
  const skill = "skills/chaine/tickets/SKILL.md";
  const etape = lire(skill).split("\n## Étape 2 — au quotidien\n")[1].split("\n## ")[0];
  const puce = etape.split("\n").filter((l) => l.startsWith("- **Renvois**"));
  assert.equal(puce.length, 1, "une puce « Renvois » à l'étape « au quotidien »");
  exigerDans(skill, puce[0], [...PROCEDURE, "puis `demande.mjs`"]);
});

test("le gabarit du ticket garde sa ligne `{{fichier à créer ou modifier}}` et porte, juste après, la ligne `{{fichier à créer}}` (à créer) — {{ce qu'on y fait}}", () => {
  const lignes = lire("skills/chaine/tickets/references/gabarits/ticket.issue.md").split("\n");
  const i = lignes.indexOf("- `{{fichier à créer ou modifier}}` — {{ce qu'on y fait}}");
  assert.ok(i >= 0, "la ligne « à créer ou modifier » reste");
  assert.equal(lignes[i + 1], "- `{{fichier à créer}}` (à créer) — {{ce qu'on y fait}}");
});

test("tickets/SKILL.md nomme les cinq faux positifs connus de A-19 et leur remède dans le texte : la marque, le chemin entier, un bloc de code", () => {
  const skill = "skills/chaine/tickets/SKILL.md";
  const puce = lire(skill).split("\n").find((l) => l.startsWith("- **Renvois**"));
  assert.ok(puce, "la puce « Renvois »");
  exigerDans(skill, puce, [
    "un fichier d'un autre dépôt cité sans `(hors du dépôt`, ou un fichier annoncé par un ticket de `Blocked by:` que le script n'a pas lu",
    "un fichier à créer qu'aucun texte n'annonce",
    "un `l. N` qui vise le premier de deux chemins d'une même ligne",
    "un identifiant donné en exemple hors d'un bloc de code",
    "un mot entre accents graves suivi de `l. N-M` qui n'est pas du code",
    "la marque (`(à créer)`, `(hors du dépôt)`)",
    "le chemin entier",
    "un bloc de code",
  ]);
});
