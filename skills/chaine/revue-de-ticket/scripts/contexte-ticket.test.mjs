import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";

// Le script importe identifiants.mjs depuis ../docs/ : le banc le joue depuis une copie posée
// comme dans un projet (scripts/chaine/ et scripts/docs/ côte à côte).
const ICI = dirname(new URL(import.meta.url).pathname);
const IDENTIFIANTS = [
  join(ICI, "../docs/identifiants.mjs"),
  join(ICI, "../../../monorepo/socle-monorepo/references/scripts/docs/identifiants.mjs"),
].find(existsSync);

function depot(fichiers) {
  const racine = mkdtempSync(join(tmpdir(), "contexte-ticket-"));
  mkdirSync(join(racine, "scripts/chaine"), { recursive: true });
  mkdirSync(join(racine, "scripts/docs"), { recursive: true });
  writeFileSync(
    join(racine, "scripts/chaine/contexte-ticket.mjs"),
    readFileSync(join(ICI, "contexte-ticket.mjs")),
  );
  writeFileSync(
    join(racine, "scripts/docs/identifiants.mjs"),
    readFileSync(IDENTIFIANTS),
  );
  for (const [chemin, texte] of Object.entries(fichiers)) {
    mkdirSync(dirname(join(racine, chemin)), { recursive: true });
    writeFileSync(join(racine, chemin), texte);
  }
  return racine;
}
const lancer = (racine, ...args) =>
  spawnSync(
    process.execPath,
    [join(racine, "scripts/chaine/contexte-ticket.mjs"), ...args],
    { env: { ...process.env, PROJET_RACINE: racine }, encoding: "utf8" },
  );
/** Le texte d'une section `### <id> …` de la sortie, jusqu'à la suivante. */
const section = (sortie, id) =>
  new RegExp(`### ${id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[ \\n][\\s\\S]*?(?=\\n###? |$)`).exec(
    sortie,
  )?.[0] ?? "";

const SPEC = "docs/features/socle/all/SPEC_ALL_SOC-1-socle.spec.md";
const TICKET = "docs/features/socle/all/issues/SPEC_ALL_SOC-1-socle.03.issue.md";
const REGLE_LIC_3 = [
  "---",
  "id: RULE_ALL_LIC-3",
  "title: Une licence par saison et par adhérent",
  "validation:",
  "  status: validated",
  "  date: 2026-11-10",
  "  by: Marie Curie",
  "sources:",
  "  - { ref: réunion du 2026-11-09, path: docs/metier/reunions/2026-11-09.md, at: § 2 }",
  "---",
  "",
  "Un adhérent ne détient qu'une licence par saison.",
  "",
].join("\n");

test("une règle de la ligne Règles: est rendue depuis son fichier, en-tête YAML compris, avant les identifiants cités", () => {
  const r = lancer(
    depot({
      [SPEC]:
        "# SPEC_ALL_SOC-1\n\n| Ticket | Objet |\n| --- | --- |\n| SPEC_ALL_SOC-1.03 | la couche licence (ADR_ALL_ARC-2) |\n",
      [TICKET]:
        "# Couche licence\n\nStatus: ready-for-agent\nType: task\nRègles: RULE_ALL_LIC-3\n\n## Où\n\nSelon `ADR_ALL_ARC-2`.\n",
      "docs/metier/regles/all/RULE_ALL_LIC-3.md": REGLE_LIC_3,
      "docs/adr/ADR_ALL_ARC-2-transactions.md":
        "# ADR_ALL_ARC-2 — Transactions\n",
    }),
    "spec_all_soc-1.03",
  );
  assert.equal(r.status, 0, r.stderr);
  const o = r.stdout;
  assert.match(o, /^# Contexte du ticket SPEC_ALL_SOC-1\.03/);
  const rangs = [
    `## Ticket — ${TICKET}`,
    `## Spec — ${SPEC}`,
    "| SPEC_ALL_SOC-1.03 | la couche licence",
    "## Règles du ticket\n\nRègles: RULE_ALL_LIC-3",
    "### RULE_ALL_LIC-3 (règle du ticket)",
    "## Identifiants cités",
    "### ADR_ALL_ARC-2 (ADR)",
  ].map((m) => o.indexOf(m));
  assert.ok(rangs.every((i) => i >= 0), `un repère manque : ${rangs}\n${o}`);
  assert.deepEqual(rangs, [...rangs].sort((a, b) => a - b), o);
  const lic3 = section(o, "RULE_ALL_LIC-3");
  assert.match(lic3, /- trouvée : docs\/metier\/regles\/all\/RULE_ALL_LIC-3\.md/);
  assert.ok(lic3.includes(REGLE_LIC_3.trim()), "le fichier est rendu tel quel");
  assert.match(lic3, /by: Marie Curie/, "le nom de la personne reste");
  assert.equal(
    o.split("### RULE_ALL_LIC-3").length,
    2,
    "une règle de la ligne Règles: n'est pas répétée parmi les cités",
  );
  assert.match(
    section(o, "ADR_ALL_ARC-2"),
    /- trouvé : docs\/adr\/ADR_ALL_ARC-2-transactions\.md — ADR_ALL_ARC-2 — Transactions/,
  );
});

test("aucune ancienne forme n'est lue : un rules.json et une ligne de tableau ne rendent pas la règle", () => {
  const r = lancer(
    depot({
      [TICKET]:
        "# Couche\n\nStatus: ready-for-agent\nType: task\nRègles: RULE_SUD_LIC-7, RULE_ALL_FAC-3\n\nVoir RULE_ALL_FAC-4.\n",
      "clients/sud/rules.json": JSON.stringify({
        rules: [{ id: "RULE_SUD_LIC-7", texte: "une licence par saison" }],
      }),
      "docs/metier/regles/FAC-regles.md":
        "| ID | Règle |\n| --- | --- |\n| RULE_ALL_FAC-3 | part du tiers payeur | candidate |\n| RULE_ALL_FAC-4 | plafond | candidate |\n",
    }),
    "SPEC_ALL_SOC-1.03",
  );
  assert.equal(r.status, 0, r.stderr);
  assert.match(
    section(r.stdout, "RULE_SUD_LIC-7"),
    /- introuvable : docs\/metier\/regles\/sud\/RULE_SUD_LIC-7\.md/,
  );
  assert.match(
    section(r.stdout, "RULE_ALL_FAC-3"),
    /- introuvable : docs\/metier\/regles\/all\/RULE_ALL_FAC-3\.md/,
  );
  assert.match(
    section(r.stdout, "RULE_ALL_FAC-4"),
    /### RULE_ALL_FAC-4 \(règle citée\)\n- introuvable : docs\/metier\/regles\/all\/RULE_ALL_FAC-4\.md/,
  );
  assert.doesNotMatch(r.stdout, /rules\.json|une licence par saison|tiers payeur|FAC-regles/);
});

test("une ADR, une spec, une demande et un identifiant absent : trouvés ou introuvables, avec le chemin cherché", () => {
  const r = lancer(
    depot({
      [TICKET]:
        "# Couche\n\nStatus: ready-for-agent\nType: task\n\nSelon ADR_ALL_ARC-2, suite de SPEC_ALL_PAY-2, née de REQ_ALL_LIC-7, maquette DSG_ALL_UI-1, guide DOC_ALL_GUI-1, écran SCR_ALL_LIC-3.\n",
      "docs/adr/ADR_ALL_ARC-2-transactions.md": "# ADR_ALL_ARC-2 — Transactions\n",
      "docs/adr/ADR_ALL_ARC-20-autre.md": "# ADR_ALL_ARC-20 — Autre\n",
      "docs/design/ecrans/all/SCR_ALL_LIC-3-contrat.md": "# SCR_ALL_LIC-3 — Contrat\n",
      "docs/design/planches/SCR_ALL_LIC-3.normal.html": "<h1>planche</h1>\n",
      "docs/features/paiement/all/SPEC_ALL_PAY-2-paiement.spec.md":
        "# SPEC_ALL_PAY-2 — Paiement\n",
      "docs/demandes/all/REQ_ALL_LIC-7-licence-famille.md":
        "# REQ_ALL_LIC-7 — Licence famille\n",
    }),
    "SPEC_ALL_SOC-1.03",
  );
  assert.equal(r.status, 0, r.stderr);
  const o = r.stdout;
  assert.match(o, /## Règles du ticket\n\n\(le ticket n'a pas de ligne `Règles:`\)/);
  assert.match(
    section(o, "ADR_ALL_ARC-2"),
    /- trouvé : docs\/adr\/ADR_ALL_ARC-2-transactions\.md — ADR_ALL_ARC-2 — Transactions\n*$/,
    "ADR_ALL_ARC-20 n'est pas un candidat de ADR_ALL_ARC-2",
  );
  assert.match(
    section(o, "SPEC_ALL_PAY-2"),
    /### SPEC_ALL_PAY-2 \(spec\)\n- trouvé : docs\/features\/paiement\/all\/SPEC_ALL_PAY-2-paiement\.spec\.md — SPEC_ALL_PAY-2 — Paiement/,
  );
  assert.match(
    section(o, "REQ_ALL_LIC-7"),
    /### REQ_ALL_LIC-7 \(demande\)\n- trouvé : docs\/demandes\/all\/REQ_ALL_LIC-7-licence-famille\.md/,
  );
  assert.match(
    section(o, "DSG_ALL_UI-1"),
    /### DSG_ALL_UI-1 \(design\)\n- introuvable : docs\/\*\*\/DSG_ALL_UI-1-\*/,
  );
  assert.match(
    section(o, "SCR_ALL_LIC-3"),
    /### SCR_ALL_LIC-3 \(écran\)\n- trouvé : docs\/design\/ecrans\/all\/SCR_ALL_LIC-3-contrat\.md — SCR_ALL_LIC-3 — Contrat\n*$/,
    "la planche n'est pas un candidat",
  );
  assert.match(
    section(o, "DOC_ALL_GUI-1"),
    /### DOC_ALL_GUI-1 \(guide\)\n- introuvable : docs\/\*\*\/DOC_ALL_GUI-1-\*/,
  );
});

test("deux fichiers pour une même ADR : les deux candidats sont listés, aucun n'est choisi", () => {
  const r = lancer(
    depot({
      [TICKET]: "# Couche\n\nStatus: ready-for-agent\nType: task\n\nSelon ADR_ALL_ARC-2.\n",
      "docs/adr/ADR_ALL_ARC-2-transactions.md": "# ADR_ALL_ARC-2 — Transactions\n",
      "docs/archive/ADR_ALL_ARC-2-ancienne.md": "# ADR_ALL_ARC-2 — Ancienne\n",
    }),
    "SPEC_ALL_SOC-1.03",
  );
  assert.equal(r.status, 0, r.stderr);
  const s = section(r.stdout, "ADR_ALL_ARC-2");
  assert.match(s, /- 2 candidats pour docs\/\*\*\/ADR_ALL_ARC-2-\*, aucun n'est choisi :/);
  assert.match(s, /\n {2}- docs\/adr\/ADR_ALL_ARC-2-transactions\.md — ADR_ALL_ARC-2 — Transactions/);
  assert.match(s, /\n {2}- docs\/archive\/ADR_ALL_ARC-2-ancienne\.md — ADR_ALL_ARC-2 — Ancienne/);
  assert.doesNotMatch(s, /- trouvé/);
});

test("une règle d'un autre contexte que celui du ticket et ALL est rendue et signalée ; les zéros de tête sont gardés", () => {
  const racine = depot({
    [TICKET]:
      "# Couche\n\nStatus: ready-for-agent\nType: task\nRègles: RULE_NORD_LIC-05, RULE_ALL_LIC-3\n",
    "docs/features/lic/nord/issues/SPEC_NORD_LIC-2-licence.01.issue.md":
      "# Licence\n\nStatus: ready-for-agent\nType: task\nRègles: RULE_NORD_LIC-05, RULE_ALL_LIC-3\n",
    "docs/metier/regles/nord/RULE_NORD_LIC-05.md":
      "---\nid: RULE_NORD_LIC-05\ntitle: Licence NORD\n---\n\nÉnoncé NORD.\n\n````\nexemple\n````\n",
    "docs/metier/regles/all/RULE_ALL_LIC-3.md": REGLE_LIC_3,
  });
  const all = lancer(racine, "SPEC_ALL_SOC-1.03");
  assert.equal(all.status, 0, all.stderr);
  const lic05 = section(all.stdout, "RULE_NORD_LIC-05");
  assert.match(lic05, /- contexte différent du ticket : NORD, le ticket est ALL/);
  assert.match(lic05, /- trouvée : docs\/metier\/regles\/nord\/RULE_NORD_LIC-05\.md/);
  assert.match(
    lic05,
    /\n`````markdown\n---\nid: RULE_NORD_LIC-05[\s\S]*\n````\nexemple\n````\n`````\n/,
    "la clôture dépasse les accents graves du fichier : il est rendu entier",
  );
  assert.doesNotMatch(section(all.stdout, "RULE_ALL_LIC-3"), /contexte différent/);

  const nord = lancer(racine, "SPEC_NORD_LIC-2.01");
  assert.equal(nord.status, 0, nord.stderr);
  assert.doesNotMatch(nord.stdout, /contexte différent/, "ALL et le contexte du ticket passent");
});

test("la ligne Règles: qui porte autre chose qu'une règle : chaque jeton est signalé", () => {
  const r = lancer(
    depot({
      [TICKET]:
        "# Couche\n\nStatus: ready-for-agent\nType: task\nRègles: LIC-3, ADR_ALL_ARC-2, RULE_ALL_LIC-3\n",
      "docs/metier/regles/all/RULE_ALL_LIC-3.md": REGLE_LIC_3,
    }),
    "SPEC_ALL_SOC-1.03",
  );
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /### LIC-3\n- illisible : la ligne `Règles:` porte un jeton qui n'est pas un identifiant/);
  assert.match(r.stdout, /### ADR_ALL_ARC-2\n- pas une règle/);
  assert.match(section(r.stdout, "RULE_ALL_LIC-3"), /- trouvée/);
});

test("un ticket cité est lu comme un ticket, pas comme sa spec ; un ticket inconnu sort en 2", () => {
  const racine = depot({
    [TICKET]:
      "# Couche base\n\nStatus: ready-for-agent\nType: task\n\nS'appuie sur SPEC_ALL_SOC-1.06 et SPEC_ALL_SOC-1.04.\n",
    "docs/features/socle/all/issues/archive/SPEC_ALL_SOC-1-socle.06.issue.md":
      "# SPEC_ALL_SOC-1.06 — Tableau\n\nStatus: resolved\n",
  });
  const r = lancer(racine, "SPEC_ALL_SOC-1.03");
  assert.equal(r.status, 0, r.stderr);
  assert.match(
    r.stdout,
    /### SPEC_ALL_SOC-1\.06 \(ticket\)\n- trouvé \(archivé\) : docs\/features\/socle\/all\/issues\/archive\/SPEC_ALL_SOC-1-socle\.06\.issue\.md — SPEC_ALL_SOC-1\.06 — Tableau/,
  );
  assert.match(
    r.stdout,
    /### SPEC_ALL_SOC-1\.04 \(ticket\)\n- introuvable : docs\/\*\*\/issues\/SPEC_ALL_SOC-1-<slug>\.04\.issue\.md/,
  );
  assert.doesNotMatch(r.stdout, /### SPEC_ALL_SOC-1[\n ]/, "le ticket n'est pas sa spec");
  assert.equal(lancer(racine, "SPEC_ALL_SOC-1.02").status, 2);
  assert.equal(lancer(racine, "SOC-1.03").status, 2, "l'ancienne forme n'est pas lue");
  assert.equal(lancer(racine).status, 2);
});

test("la ligne Règles: avec un jeton hostile (200 000 points) est lue en temps borné, le jeton signalé rogné", () => {
  const hostile = "x" + ".".repeat(200000) + "x";
  const t0 = process.hrtime.bigint();
  const r = lancer(
    depot({
      [TICKET]: `# Couche\n\nStatus: ready-for-agent\nType: task\nRègles: (LIC-3). ${hostile}.\n`,
    }),
    "SPEC_ALL_SOC-1.03",
  );
  assert.ok(Number(process.hrtime.bigint() - t0) / 1e6 < 8000);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /### LIC-3\n- illisible/);
});

test("une spec rangée hors de docs/features/ est trouvée par son identifiant, avec la ligne qui cite le ticket", () => {
  const d = depot({
    "docs/infrastructure/all/SPEC_ALL_INF-1-hebergement.spec.md":
      "# SPEC_ALL_INF-1 — Hébergement\n\n| NN | Objet |\n| --- | --- |\n| 01 | Mesurer l'hébergement |\n",
    "docs/infrastructure/all/issues/SPEC_ALL_INF-1-hebergement.01.issue.md":
      "# Mesurer\n\nStatus: ready-for-agent\nType: task\n",
  });
  const r = lancer(d, "SPEC_ALL_INF-1.01");
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /## Spec — docs\/infrastructure\/all\/SPEC_ALL_INF-1-hebergement\.spec\.md/);
  assert.match(r.stdout, /\| 01 \| Mesurer l'hébergement \|/);
});

test("une spec citée hors de docs/features/ est trouvée ; absente, le chemin cherché est docs/**", () => {
  const d = depot({
    [TICKET]: "# Ticket\n\nStatus: ready-for-agent\nType: task\n\nVoir SPEC_ALL_DES-2 et SPEC_ALL_ARC-9.\n",
    "docs/design/all/SPEC_ALL_DES-2-charte.spec.md": "# SPEC_ALL_DES-2 — Charte\n",
  });
  const r = lancer(d, "SPEC_ALL_SOC-1.03");
  assert.equal(r.status, 0, r.stderr);
  assert.match(section(r.stdout, "SPEC_ALL_DES-2"), /- trouvé : docs\/design\/all\/SPEC_ALL_DES-2-charte\.spec\.md — SPEC_ALL_DES-2 — Charte/);
  assert.match(section(r.stdout, "SPEC_ALL_ARC-9"), /- introuvable : docs\/\*\*\/SPEC_ALL_ARC-9-<slug>\.spec\.md/);
});

test("une règle de la ligne Prouve: est rendue sous « Règles du ticket », après celles de Règles:, et n'est pas répétée parmi les cités", () => {
  const r = lancer(
    depot({
      [SPEC]: "# SPEC_ALL_SOC-1\n",
      [TICKET]:
        "# Preuves de la licence\n\nStatus: ready-for-agent\nType: task\nRègles: RULE_ALL_LIC-3\nProuve: RULE_ALL_LIC-4, RULE_ALL_LIC-3, LIC-9\n\n## Où\n\nLes tests de RULE_ALL_LIC-4.\n",
      "docs/metier/regles/all/RULE_ALL_LIC-3.md": REGLE_LIC_3,
      "docs/metier/regles/all/RULE_ALL_LIC-4.md": REGLE_LIC_3.replaceAll("LIC-3", "LIC-4"),
    }),
    "SPEC_ALL_SOC-1.03",
  );
  assert.equal(r.status, 0, r.stderr);
  const o = r.stdout;
  const rangs = [
    "## Règles du ticket\n\nRègles: RULE_ALL_LIC-3",
    "### RULE_ALL_LIC-3 (règle du ticket)",
    "````\n\nProuve: RULE_ALL_LIC-4, RULE_ALL_LIC-3, LIC-9",
    "### LIC-9\n- illisible : la ligne `Prouve:` porte un jeton qui n'est pas un identifiant de la grammaire",
    "### RULE_ALL_LIC-4 (règle prouvée par le ticket, sans la réaliser)",
    "## Identifiants cités",
  ].map((m) => o.indexOf(m));
  assert.ok(rangs.every((i) => i >= 0), `un repère manque : ${rangs}\n${o}`);
  assert.deepEqual(rangs, [...rangs].sort((a, b) => a - b), o);
  assert.match(section(o, "RULE_ALL_LIC-4"), /- trouvée : docs\/metier\/regles\/all\/RULE_ALL_LIC-4\.md/);
  assert.equal(o.split("### RULE_ALL_LIC-4").length, 2, "une règle de Prouve: n'est pas répétée parmi les cités");
  assert.equal(o.split("### RULE_ALL_LIC-3").length, 2, "une règle des deux lignes est rendue une fois, sous Règles:");
  // Le commentaire de la ligne est retiré, comme celui de Règles: ; une ligne Prouve: du corps n'est pas la ligne.
  const regle4 = REGLE_LIC_3.replaceAll("LIC-3", "LIC-4");
  const commente = lancer(
    depot({
      [SPEC]: "# SPEC_ALL_SOC-1\n",
      [TICKET]: "# Preuves\n\nStatus: ready-for-agent\nType: task\nProuve: RULE_ALL_LIC-4 # écrit par .14\n\n## Où\n\n- a\n",
      "docs/metier/regles/all/RULE_ALL_LIC-4.md": regle4,
    }),
    "SPEC_ALL_SOC-1.03",
  );
  assert.equal(commente.status, 0, commente.stderr);
  assert.doesNotMatch(commente.stdout, /illisible : la ligne `Prouve:`/, "le commentaire ` # …` de Prouve: est retiré");
  assert.match(commente.stdout, /### RULE_ALL_LIC-4 \(règle prouvée par le ticket, sans la réaliser\)/);
  const corpsSeul = lancer(
    depot({
      [SPEC]: "# SPEC_ALL_SOC-1\n",
      [TICKET]: "# Preuves\n\nStatus: ready-for-agent\nType: task\n\n## Où\n\nProuve: RULE_ALL_LIC-4\n",
      "docs/metier/regles/all/RULE_ALL_LIC-4.md": regle4,
    }),
    "SPEC_ALL_SOC-1.03",
  );
  assert.equal(corpsSeul.status, 0, corpsSeul.stderr);
  assert.doesNotMatch(corpsSeul.stdout, /règle prouvée par le ticket/, "une ligne Prouve: du corps n'est pas la ligne de l'en-tête");
});

// « Preuves des cas » : au pivot 3, le compte du paquet `@maj-agency/skills` (genres, niveaux, `prouve`, `manque`)
// pour les seules règles du ticket, que T3, branche « cas déclarés », (d), lit sans index ; avec un index, la
// comparaison pour information ; sans le paquet, une ligne ; une pièce mal formée, sortie 2.
const { dossierDuPaquet, lierLePaquet } = await import(
  [join(ICI, "../docs/depot-jouet.mjs"), join(ICI, "../../tickets/references/scripts/docs/depot-jouet.mjs")].find(existsSync)
);
const REGLE_CAS = "---\nid: RULE_ALL_LIC-3\ntitle: Une licence par saison\ncriticality:\n  level: medium\n  by: agent\n  reason: \"Une licence en trop se voit.\"\ncases:\n  - id: nominal\n    title: Une première licence est délivrée\n    kind: nominal\n    scope: business\n  - id: seconde\n    title: Une seconde licence est refusée\n    kind: refusal\n    scope: business\n---\n\nUne licence par saison.\n";
const fichiersPreuves = (extra) => ({
  [TICKET]: "# Couche licence\n\nStatus: ready-for-agent\nType: task\nRègles: RULE_ALL_LIC-3\n",
  "docs/metier/regles/all/RULE_ALL_LIC-3.md": REGLE_CAS,
  // Un cas sans genre dans une règle hors du ticket ne gêne pas le compte des règles du ticket.
  "docs/metier/regles/all/RULE_ALL_LIC-4.md": "---\nid: RULE_ALL_LIC-4\ncases:\n  - id: autre\n---\n",
  // Ces titres s'écrivent en deux morceaux : ce banc est posé dans des projets, où `maj-preuves` les lirait comme des preuves.
  "apps/api/licence.spec.ts": "it('[" + "RULE_ALL_LIC-3#nominal] délivre une première licence', () => {});\nit('[" + "RULE_ALL_LIC-3#seconde] refuse une seconde licence', () => {});\nit('[" + "RULE_ALL_LIC-3#fantome] un cas inconnu', () => {});\nit('[" + "RULE_ALL_LIC-4#ailleurs] une autre règle', () => {});\n",
  ...extra,
});
const AU_3 = { ".claude/chaine.json": '{"regles":{"schema":3}}\n' };
/** Joue le script dans un projet au paquet installé ; `paquet` : ce qui remplace la pose du lien (`null` : pas de paquet). */
const jouerPreuves = (extra, { paquet = lierLePaquet } = {}) => {
  const racine = depot(fichiersPreuves(extra));
  paquet?.(racine);
  spawnSync("git", ["init", "-q"], { cwd: racine });
  spawnSync("git", ["add", "-A"], { cwd: racine });
  return { racine, r: lancer(racine, "SPEC_ALL_SOC-1.03") };
};
const jsonDesPreuves = (o) => JSON.parse(/## Preuves des cas[\s\S]*?```json\n([\s\S]*?)\n```/.exec(o)[1]);

test("« Preuves des cas » porte genres, niveaux, prouve et manque pour les seules règles du ticket ; avec un index, la comparaison ; hors du pivot 3, rien", () => {
  const { r } = jouerPreuves(AU_3);
  assert.equal(r.status, 0, r.stderr);
  const o = r.stdout;
  assert.ok(o.indexOf("## Preuves des cas") > o.indexOf("### RULE_ALL_LIC-3 (règle du ticket)") && o.indexOf("## Preuves des cas") < o.indexOf("## Identifiants cités"), o);
  const json = jsonDesPreuves(o);
  assert.equal(json.source, "en-têtes");
  assert.deepEqual(json.regles.map((x) => x.regle), ["RULE_ALL_LIC-3"], "les seules règles du ticket");
  assert.deepEqual(json.regles[0].cas, [
    { id: "nominal", genre: "nominal", niveaux: ["P0", "P1", "P2"], preuves: [{ chemin: "apps/api/licence.spec.ts", titre: "[RULE_ALL_LIC-3#nominal] délivre une première licence", niveau: "P0" }], prouve: true },
    { id: "seconde", genre: "refusal", niveaux: ["P1", "P2"], preuves: [{ chemin: "apps/api/licence.spec.ts", titre: "[RULE_ALL_LIC-3#seconde] refuse une seconde licence", niveau: "P0" }], prouve: false, manque: { raison: "level-too-low", niveaux: ["P1", "P2"] } },
  ]);
  assert.match(o, /^Compte de `maj-preuves` \(paquet `@maj-agency\/skills`\) pour les règles du ticket \(pivot 3, aucun index Anchorpost\)/m);
  assert.deepEqual(json.etiquettesSansCas.map((e) => e.etiquette), ["RULE_ALL_LIC-3#fantome"]);
  const index = { schema: "3", rules: [{ key: "RULE_ALL_LIC-3", cases: [{ id: "nominal", proven: true, proofs: [{ file: "apps/api/licence.spec.ts" }] }, { id: "seconde", proven: true, proofs: [{ file: "apps/api/licence.spec.ts" }] }] }] };
  const avecIndex = jouerPreuves({ ...AU_3, "anchorpost/anchorpost.json": JSON.stringify(index) }).r;
  assert.equal(avecIndex.status, 0, avecIndex.stderr);
  assert.match(avecIndex.stdout, /^Compte de `maj-preuves` .* donné pour information/m);
  assert.deepEqual(jsonDesPreuves(avecIndex.stdout).comparaison.map((e) => [e.cas, e.script, e.index]), [["RULE_ALL_LIC-3#seconde", "level-too-low (P0)", "prouvé"]]);
  assert.equal("illisibles" in json, false);
  // Une règle hors du ticket, illisible : les cas du ticket sont comptés, et elle est nommée.
  const voisine = "docs/metier/regles/all/RULE_ALL_LIC-8.md";
  const avecIllisible = jouerPreuves({ ...AU_3, [voisine]: "---\nid: x\n  mal: aligné\n---\n" }).r;
  assert.equal(avecIllisible.status, 0, avecIllisible.stderr);
  const lu = jsonDesPreuves(avecIllisible.stdout);
  assert.deepEqual(lu.regles, json.regles);
  assert.deepEqual(lu.illisibles.map((i) => [i.regle, i.fichier]), [["RULE_ALL_LIC-8", voisine]]);
  const hors = jouerPreuves({}).r;
  assert.equal(hors.status, 0, hors.stderr);
  assert.doesNotMatch(hors.stdout, /## Preuves des cas/);
});

test("« Preuves des cas » : le paquet est lu dans le dossier que nomme `paquet.dossier` du contrat ; absent, la commande d'installation le nomme ; un réglage mal formé sort en 2", () => {
  const module = [join(ICI, "../docs/paquet-des-skills.mjs"), join(ICI, "../../tickets/references/scripts/docs/paquet-des-skills.mjs")].find(existsSync);
  const jouer = (paquet, pose) => jouerPreuves({ "scripts/docs/paquet-des-skills.mjs": readFileSync(module, "utf8"), ".claude/chaine.json": JSON.stringify({ regles: { schema: 3 }, paquet }) }, { paquet: pose }).r;
  const lu = jouer({ dossier: "outils" }, (racine) => lierLePaquet(join(racine, "outils")));
  assert.equal(lu.status, 0, lu.stderr);
  assert.deepEqual(jsonDesPreuves(lu.stdout).regles.map((x) => x.regle), ["RULE_ALL_LIC-3"]);
  const absent = jouer({ dossier: "outils" }, lierLePaquet);
  assert.equal(absent.status, 0, absent.stderr);
  assert.match(absent.stdout, /Installer : pnpm --dir outils add -D @maj-agency\/skills@\^0\.1\.0 \(par une personne\)$/m);
  const mal = jouer({ dossier: "../outils" }, lierLePaquet);
  assert.equal(mal.status, 2, mal.stdout);
  assert.match(mal.stderr, /^contexte-ticket : \.claude\/chaine\.json : `paquet` illisible/);
});

test("« Preuves des cas » : sans le paquet, un contrat ou un index illisible reste une sortie 2", () => {
  for (const [f, attendu] of [
    [".claude/chaine.json", /contexte-ticket : \.claude\/chaine\.json illisible/],
    ["anchorpost/anchorpost.json", /contexte-ticket : anchorpost\/anchorpost\.json illisible/],
  ]) {
    const { r } = jouerPreuves({ [f]: "{ cassé" }, { paquet: null });
    assert.equal(r.status, 2, `${f} : ${r.stdout}`);
    assert.match(r.stderr, attendu);
  }
});

/** Un faux paquet dans `racine`, dont `./preuves` porte `source`. */
const fauxPaquet = (source) => (racine) => {
  const d = join(racine, "node_modules/@maj-agency/skills");
  mkdirSync(d, { recursive: true });
  writeFileSync(join(d, "package.json"), JSON.stringify({ name: "@maj-agency/skills", type: "module", exports: { "./preuves": "./preuves.mjs" } }));
  writeFileSync(join(d, "preuves.mjs"), source);
};
test("« Preuves des cas » : avec le paquet, une grille entière, un contrat ou un index illisible sort en 2 ; toute autre erreur du calcul donne la ligne illisible, sortie 0", () => {
  const entiere = readFileSync(join(dossierDuPaquet(), "preuves-grille.json"), "utf8");
  for (const [quoi, extra, attendu] of [
    ["grille", { ...AU_3, "scripts/verify/preuves-grille.json": entiere }, /contexte-ticket : scripts\/verify\/preuves-grille\.json : porte .* : le projet n'y garde que cheminsDuProjet/],
    ["contrat", { ".claude/chaine.json": '{"regles":{"schema":"trois"}}\n' }, /\.claude\/chaine\.json : `regles\.schema` illisible/],
    ["contrat cassé", { ".claude/chaine.json": "{ cassé" }, /\.claude\/chaine\.json/],
    ["index", { ...AU_3, "anchorpost/anchorpost.json": "{ cassé" }, /anchorpost\/anchorpost\.json/],
    ["en-tête", { ...AU_3, "docs/metier/regles/all/RULE_ALL_LIC-3.md": "---\nid: x\n  mal: aligné\n---\n" }, /RULE_ALL_LIC-3\.md : en-tête illisible/],
    ["genre", { ...AU_3, "docs/metier/regles/all/RULE_ALL_LIC-3.md": REGLE_CAS.replace("kind: refusal", "kind: refus") }, /RULE_ALL_LIC-3\.md : le cas seconde a un genre illisible/],
  ]) {
    const { r } = jouerPreuves(extra);
    assert.equal(r.status, 2, `${quoi} : ${r.stdout}`);
    assert.match(r.stderr, attendu, quoi);
  }
  const faux = fauxPaquet("export class Illisible extends Error {}\nexport const sourceDesCas = () => 'en-têtes';\nexport const lireGrille = () => ({});\nexport const rapport = async () => { throw new TypeError('le calcul tombe'); };\n");
  const { r } = jouerPreuves(AU_3, { paquet: faux });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /## Preuves des cas\n\n- illisible : le calcul tombe\n/);
});

test("« Preuves des cas » : la grille du dossier qui lance, jamais celle de l'arbre relu ; hors du pivot 3, elle n'est pas lue", () => {
  const grille = (niveau) => JSON.stringify({ cheminsDuProjet: [{ motif: "src/**", niveau }] });
  // Le dossier qui lance : sa grille range src/** en P2. L'arbre relu : la sienne le range en P0.
  const lanceur = depot({ "scripts/verify/preuves-grille.json": grille("P2") });
  lierLePaquet(lanceur);
  const { racine: relu } = jouerPreuves({ ...AU_3, "scripts/verify/preuves-grille.json": grille("P0"), "src/licence.spec.ts": "it('[" + "RULE_ALL_LIC-3#seconde] refuse', () => {});\n" });
  const r = spawnSync(process.execPath, [join(lanceur, "scripts/chaine/contexte-ticket.mjs"), "SPEC_ALL_SOC-1.03"], { cwd: relu, env: { ...process.env, PROJET_RACINE: relu }, encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  const seconde = jsonDesPreuves(r.stdout).regles[0].cas.find((c) => c.id === "seconde");
  assert.deepEqual(seconde.preuves.find((p) => p.chemin === "src/licence.spec.ts").niveau, "P2");
  const hors = jouerPreuves({ "scripts/verify/preuves-grille.json": "{ cassé" }).r;
  assert.equal(hors.status, 0, hors.stderr);
  assert.doesNotMatch(hors.stdout, /## Preuves des cas/);
});
