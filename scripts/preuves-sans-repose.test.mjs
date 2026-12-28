// Le calcul des preuves vient du paquet `@maj-agency/skills` (ticket 3 de paquet-des-skills, décisions 8 à 13 et 17 à 19).
// Sans lui, rien ne s'arrête : chaque commande le dit avec la commande d'installation, et sa sortie ne change pas ; chaque
// consigne dit son repli. Un projet déjà posé réduit sa grille, puis passe au paquet. Les projets jouets sont posés comme
// un projet les porte : `scripts/docs/`, `scripts/verify/` et `scripts/chaine/` côte à côte.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { ENV, dossierDuPaquet, dossierTemporaire, lierLePaquet, scripts } from "../skills/chaine/tickets/references/scripts/docs/depot-jouet.mjs";

const RACINE = fileURLToPath(new URL("..", import.meta.url));
const CHAINE = join(RACINE, "skills/chaine");
const GRILLE = "scripts/verify/preuves-grille.json";
const INSTALLER = "pnpm add -D -w @maj-agency/skills@^0.1.0";

const TICKET = "docs/features/socle/all/issues/SPEC_ALL_SOC-1-socle.01.issue.md";
const REGLE =
  "---\nid: RULE_ALL_SOC-1\ncriticality:\n  level: medium\n  by: agent\n  reason: \"Une erreur se voit.\"\ncases:\n  - { id: nominal, title: Le cas normal, kind: nominal, scope: business }\n  - { id: refus, title: Un refus, kind: refusal, scope: business }\n---\n";
/** Un ticket prêt, ses lignes de surfaces données. */
const pret = (...surfaces) =>
  `# x\n\nStatus: ready-for-agent\nType: task\nRègles: RULE_ALL_SOC-1\nModèle: sonnet\nFichiers chauds: —\n\n## Où\n\n- a\n\n## Décisions\n\n- b\n\n## Surfaces\n\n| Surface | Preuve |\n| --- | --- |\n${surfaces.join("\n")}\n\n## Vérification\n\n- d\n`;
const NOMINAL = "| RULE_ALL_SOC-1#nominal | `src/a.spec.ts` « [RULE_ALL_SOC-1#nominal] émet » |";
// Le cas `refus` n'a pas sa ligne : la preuve suffisante le relève. Avec `REFUS_BAS`, il a un fichier P0 : seul le niveau
// prévu, que porte le paquet, le relève.
const REFUS_BAS = "| RULE_ALL_SOC-1#refus | `src/a.spec.ts` « [RULE_ALL_SOC-1#refus] refuse » |";
const AU_CONTRAT = '{"regles":{"schema":3,"preuves":"enforce"}}\n';
const index = (genres = true) =>
  `${JSON.stringify({ schema: "3", project: { name: "p", sufficiency: "enforce" }, rules: [{ key: "RULE_ALL_SOC-1", criticality: Object.fromEntries([["level", "medium"]]), cases: [{ id: "nominal", ...(genres ? { kind: "nominal" } : {}) }, { id: "refus", ...(genres ? { kind: "refusal" } : {}) }] }] })}\n`;

/** Un projet jouet, commité, `origin/develop` posé sur son commit. `paquet` pose le paquet (`null` : aucun). */
function projet({ paquet = null, fichiers: extra = {} } = {}) {
  const racine = dossierTemporaire("sans-paquet-");
  cpSync(scripts(), join(racine, "scripts"), { recursive: true });
  mkdirSync(join(racine, "scripts/chaine"), { recursive: true });
  copyFileSync(join(CHAINE, "revue-de-ticket/scripts/contexte-ticket.mjs"), join(racine, "scripts/chaine/contexte-ticket.mjs"));
  const fichiers = {
    ".gitignore": "/node_modules\n",
    ".claude/chaine.json": AU_CONTRAT,
    "scripts/verify/tickets-dette.json": '{"tickets":[],"cartes":[],"identifiants":[]}\n',
    "docs/agents/issue-tracker.md": "# Suivi\n\n## Réserver un ticket (sessions parallèles)\n\n## Un ticket prêt pour agent\n\n## Archivage\n",
    "docs/agents/triage-labels.md": "`en cours — <branche>` · `Fait — PR #<n>`\n",
    "docs/metier/regles/all/RULE_ALL_SOC-1.md": REGLE,
    [TICKET]: pret(NOMINAL),
    ...extra,
  };
  for (const [chemin, texte] of Object.entries(fichiers)) {
    mkdirSync(dirname(join(racine, chemin)), { recursive: true });
    writeFileSync(join(racine, chemin), texte);
  }
  paquet?.(racine);
  const git = (...args) => execFileSync("git", args, { cwd: racine, env: ENV, encoding: "utf8" });
  git("init", "-q");
  git("add", "-A");
  git("commit", "-q", "-m", "base");
  git("update-ref", "refs/remotes/origin/develop", "HEAD");
  return racine;
}
const jouer = (racine, script, ...args) => spawnSync(process.execPath, [join(racine, script), ...args], { cwd: racine, env: { ...ENV, PROJET_RACINE: racine }, encoding: "utf8" });
const gate = (racine) => jouer(racine, "scripts/verify/tickets.mjs");
const contexte = (racine) => jouer(racine, "scripts/chaine/contexte-ticket.mjs", "SPEC_ALL_SOC-1.01");
const ABSENT = "@maj-agency/skills absent ou antérieur à 0.1.0 : ";
const FIN = ` ; installer : ${INSTALLER} (accès au registre : docs/agents/chaine-admin.md)`;
const LIGNE_DU_CONTEXTE = `- absent : \`@maj-agency/skills\` n'est pas installé, ou est antérieur à 0.1.0 (projet sans le paquet) ; l'axe prend la branche simplifiée de \`T3\`. Installer : ${INSTALLER}`;

/** Un faux paquet : ses `exports`, et ses fichiers. */
const fauxPaquet = (exports, fichiers) => (racine) => {
  const d = join(racine, "node_modules/@maj-agency/skills");
  mkdirSync(d, { recursive: true });
  writeFileSync(join(d, "package.json"), JSON.stringify({ name: "@maj-agency/skills", version: "0.0.1", type: "module", exports }));
  for (const [f, source] of Object.entries(fichiers)) writeFileSync(join(d, f), source);
};

test("sans le paquet, pivot 3 sans index : tickets.mjs sort comme avant et donne la commande d'installation", () => {
  const r = gate(projet());
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`);
  assert.doesNotMatch(`${r.stdout}${r.stderr}`, /ne nomme pas le cas RULE_ALL_SOC-1#refus/, "le cas sans sa ligne n'est pas jugé");
  assert.ok(r.stdout.includes(`${ABSENT}la preuve suffisante n'est pas jugée sans index${FIN}`), r.stdout);
});

test("sans le paquet, avec un index au pivot 3 : le niveau prévu n'est pas jugé, la ligne le dit, le reste se juge", () => {
  const ligne = `${ABSENT}le niveau des fichiers prévus n'est pas jugé${FIN}`;
  const bas = projet({ fichiers: { "anchorpost/anchorpost.json": index(), [TICKET]: pret(NOMINAL, REFUS_BAS) } });
  const r = gate(bas);
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`);
  assert.ok(r.stdout.includes(ligne), r.stdout);
  assert.doesNotMatch(r.stdout + r.stderr, /le fichier prévu/);
  const manque = gate(projet({ fichiers: { "anchorpost/anchorpost.json": index() } }));
  assert.equal(manque.status, 1, "enforce : le cas sans sa ligne reste refusé");
  assert.match(manque.stderr, /ne nomme pas le cas RULE_ALL_SOC-1#refus/);
  // Le témoin : avec le paquet, le même ticket est refusé pour le niveau du fichier prévu.
  lierLePaquet(bas);
  const avec = gate(bas);
  assert.equal(avec.status, 1, avec.stdout);
  assert.match(avec.stderr, /le fichier prévu src\/a\.spec\.ts est P0 ; RULE_ALL_SOC-1#refus exige P1 ou P2/);
});

test("sans le paquet, hors du pivot 3 : aucun script ne dit rien", () => {
  for (const contrat of ["{}\n", '{"regles":{"schema":2}}\n']) {
    const racine = projet({ fichiers: { ".claude/chaine.json": contrat } });
    const g = gate(racine);
    assert.equal(g.status, 0, g.stderr);
    assert.doesNotMatch(g.stdout + g.stderr, /maj-agency|avertissement/);
    const c = contexte(racine);
    assert.equal(c.status, 0, c.stderr);
    assert.doesNotMatch(c.stdout + c.stderr, /maj-agency|## Preuves des cas/);
  }
});

test("un paquet sans ./preuves compte comme absent, dans les deux scripts", () => {
  const racine = projet({ paquet: fauxPaquet({ ".": "./index.mjs" }, { "index.mjs": "export {};\n" }) });
  const g = gate(racine);
  assert.equal(g.status, 0, g.stderr);
  assert.ok(g.stdout.includes(ABSENT), g.stdout);
  const c = contexte(racine);
  assert.equal(c.status, 0, c.stderr);
  assert.ok(c.stdout.includes(LIGNE_DU_CONTEXTE), c.stdout);
});

test("un paquet dont un import manque fait échouer les deux scripts, jamais la ligne absent", () => {
  for (const [importe, erreur] of [["./manquant.mjs", /Cannot find module .*manquant\.mjs/], ["paquet-manquant", /Cannot find package 'paquet-manquant'/]]) {
    const racine = projet({ paquet: fauxPaquet({ "./preuves": "./preuves.mjs" }, { "preuves.mjs": `import "${importe}";\n` }) });
    for (const r of [gate(racine), contexte(racine)]) {
      assert.notEqual(r.status, 0, r.stdout);
      assert.match(r.stderr, erreur);
      assert.doesNotMatch(r.stdout + r.stderr, /absent ou antérieur|- absent :/);
    }
  }
});

test("sans le paquet, pivot 3 : contexte-ticket.mjs sort en 0, la section dit absent et la commande d'installation", () => {
  for (const extra of [{}, { ".claude/chaine.json": "{}\n", "anchorpost/anchorpost.json": index() }]) {
    const r = contexte(projet({ fichiers: extra }));
    assert.equal(r.status, 0, r.stderr);
    assert.ok(r.stdout.includes(`## Preuves des cas\n\n${LIGNE_DU_CONTEXTE}\n`), r.stdout);
  }
});

test("lierLePaquet : paquet introuvable, elle échoue avec la commande d'installation", () => {
  const racine = dossierTemporaire("lier-");
  mkdirSync(join(racine, "scripts"), { recursive: true });
  cpSync(join(scripts(), "docs"), join(racine, "scripts/docs"), { recursive: true });
  const r = spawnSync(process.execPath, ["--input-type=module", "-e", `const { lierLePaquet } = await import(${JSON.stringify(join(racine, "scripts/docs/depot-jouet.mjs"))}); lierLePaquet(${JSON.stringify(racine)});`], { cwd: racine, env: ENV, encoding: "utf8" });
  assert.notEqual(r.status, 0);
  assert.ok(r.stderr.includes(`@maj-agency/skills introuvable : les bancs en ont besoin ; installer : ${INSTALLER}`), r.stderr);
  assert.equal(existsSync(join(racine, "node_modules")), false, "aucun lien n'est posé");
});

test("chaque consigne qui nomme maj-preuves ou « Preuves des cas » porte son repli", () => {
  const lire = (chemin) => readFileSync(join(CHAINE, chemin), "utf8").replace(/\s+/g, " ");
  const textes = {
    "chantier/SKILL.md": "Repli d'un projet sans le paquet `@maj-agency/skills` : avec l'index Anchorpost, le niveau exigé se lit dans l'index",
    "architecte/SKILL.md": "Repli d'un projet sans le paquet `@maj-agency/skills` : avec l'index Anchorpost, le niveau exigé se lit dans l'index",
    "revue-de-ticket/references/criteres-ticket.md": "Repli d'un projet sans le paquet `@maj-agency/skills` — la section « Preuves des cas » dit « absent » (le paquet manque)",
    "relecture/references/criteres-ticket.md": "Repli d'un projet sans le paquet `@maj-agency/skills` — la section « Preuves des cas » dit « absent » (le paquet manque)",
    "revue-de-ticket/references/prompt-ticket.md": "Si cette section dit « absent » (projet sans le paquet) et qu'aucun index n'est au pivot 3, tu prends la branche simplifiée de T3",
    "relecture/references/prompt-ticket.md": "Si cette section dit « absent » (projet sans le paquet) et qu'aucun index n'est au pivot 3, tu prends la branche simplifiée de T3",
  };
  for (const [chemin, repli] of Object.entries(textes)) {
    const texte = lire(chemin);
    assert.ok(/maj-preuves|Preuves des cas/.test(texte), `${chemin} nomme la commande ou la section`);
    assert.ok(texte.includes(repli), `${chemin} : le repli manque (« ${repli} »)`);
  }
});

/** La commande de réduction, telle que la section « Reposer un projet déjà posé » du skill la donne. */
const reduction = () => {
  const skill = readFileSync(join(CHAINE, "tickets/SKILL.md"), "utf8");
  const section = skill.slice(skill.indexOf("### Reposer un projet déjà posé"), skill.indexOf("## Étape 2 — au quotidien"));
  const blocs = [...section.matchAll(/^```bash\n([\s\S]*?)^```$/gm)].map((m) => m[1]);
  assert.equal(blocs.length, 1, "une seule commande dans la section");
  return blocs[0];
};
const reduire = (racine) => spawnSync("bash", ["-c", reduction()], { cwd: racine, env: ENV, encoding: "utf8" });
const CHEMINS = [{ motif: "e2e/**/*.e2e.ts", niveau: "P2" }];
const grilleEntiere = (cheminsDuProjet) => JSON.stringify({ ...JSON.parse(readFileSync(join(dossierDuPaquet(), "preuves-grille.json"), "utf8")), ...(cheminsDuProjet === undefined ? {} : { cheminsDuProjet }) }, null, 2);

test("la commande de réduction, lue dans SKILL.md : garde cheminsDuProjet, supprime un fichier sans chemins, sort en 0 sans fichier, refuse sans l'écrire un fichier illisible ou un cheminsDuProjet qui n'est pas une liste, ne change rien au second passage", () => {
  const racine = dossierTemporaire("reduire-");
  const f = join(racine, GRILLE);
  mkdirSync(dirname(f), { recursive: true });
  const sans = reduire(racine);
  assert.equal(sans.status, 0, sans.stderr);
  assert.equal(existsSync(f), false, "sans fichier, rien n'est écrit");
  writeFileSync(f, grilleEntiere(CHEMINS));
  const r = reduire(racine);
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(JSON.parse(readFileSync(f, "utf8")), { cheminsDuProjet: CHEMINS });
  const reduite = readFileSync(f, "utf8");
  assert.equal(reduire(racine).status, 0);
  assert.equal(readFileSync(f, "utf8"), reduite, "un second passage ne change rien");
  for (const chemins of [[], undefined]) {
    writeFileSync(f, grilleEntiere(chemins));
    assert.equal(reduire(racine).status, 0);
    assert.equal(existsSync(f), false, `cheminsDuProjet ${JSON.stringify(chemins)} : le fichier part`);
    assert.equal(reduire(racine).status, 0, "un second passage ne change rien");
  }
  for (const texte of ["{ cassé", "[]", "null", grilleEntiere("src/**"), grilleEntiere(null)]) {
    writeFileSync(f, texte);
    assert.notEqual(reduire(racine).status, 0, texte.slice(0, 20));
    assert.equal(readFileSync(f, "utf8"), texte, "rien n'est écrit");
  }
});

test("un projet posé en 9.69 puis reposé : sa grille réduite, maj-preuves --controle et tickets.mjs verts", () => {
  const RETIRES = ["preuves-cas.mjs", "preuves-cas.test.mjs", "preuves-grille.test.mjs"].map((f) => `scripts/verify/${f}`);
  // L'ancien état, fabriqué : la grille entière avec les chemins du projet, les trois scripts retirés (des fichiers vides).
  const racine = projet({
    fichiers: {
      ...Object.fromEntries(RETIRES.map((f) => [f, ""])),
      [GRILLE]: grilleEntiere(CHEMINS),
      [TICKET]: pret(NOMINAL, "| RULE_ALL_SOC-1#refus | `e2e/a.e2e.ts` « [RULE_ALL_SOC-1#refus] refuse » |"),
      "src/a.spec.ts": "it('[RULE_ALL_SOC-1#nominal] émet', () => {});\n",
      "e2e/a.e2e.ts": "it('[RULE_ALL_SOC-1#refus] refuse', () => {});\n",
    },
  });
  // La repose, dans l'ordre de la section : le paquet, les trois scripts retirés, la grille réduite.
  lierLePaquet(racine);
  assert.equal(gate(racine).status, 2, "avant la réduction, la grille entière refuse");
  const retrait = /`(git rm --ignore-unmatch [^`]+)`/.exec(readFileSync(join(CHAINE, "tickets/SKILL.md"), "utf8"))[1];
  execFileSync("bash", ["-c", retrait], { cwd: racine, env: ENV });
  for (const f of RETIRES) assert.equal(existsSync(join(racine, f)), false, f);
  assert.equal(reduire(racine).status, 0);
  writeFileSync(join(racine, "docs/metier/regles/all/RULE_ALL_SOC-1.md"), `${REGLE}\nTouchée.\n`);
  const g = gate(racine);
  assert.equal(g.status, 0, `${g.stdout}${g.stderr}`);
  assert.doesNotMatch(g.stdout, /avertissement/);
  const preuves = spawnSync(process.execPath, [join(dossierDuPaquet(), "maj-preuves.mjs"), "--controle"], { cwd: racine, env: ENV, encoding: "utf8" });
  assert.equal(preuves.status, 0, `${preuves.stdout}${preuves.stderr}`);
  // Le témoin : sans le test P2 du refus, le même contrôle refuse (la règle est bien jugée, au mode `enforce`).
  rmSync(join(racine, "e2e/a.e2e.ts"));
  const temoin = spawnSync(process.execPath, [join(dossierDuPaquet(), "maj-preuves.mjs"), "--controle"], { cwd: racine, env: ENV, encoding: "utf8" });
  assert.equal(temoin.status, 1, temoin.stdout);
});
