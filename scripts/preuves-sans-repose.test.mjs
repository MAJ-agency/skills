// Un projet qui n'a pas reposé ses scripts ne bute sur rien (ticket 3 de criticite-sans-anchorpost, décisions 18 et 23).
// Ce qui manque n'arrête rien : chaque commande dit la pièce absente et sa repose, et sa sortie ne change pas ; chaque
// consigne neuve dit son repli. Les projets jouets sont posés comme un projet les porte : `scripts/docs/`,
// `scripts/verify/` et `scripts/chaine/` côte à côte.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { copyFileSync, cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { ENV, dossierTemporaire, scripts } from "../skills/chaine/tickets/references/scripts/docs/depot-jouet.mjs";

const RACINE = fileURLToPath(new URL("..", import.meta.url));
const CHAINE = join(RACINE, "skills/chaine");
const GRILLE_PLUGIN = join(CHAINE, "tickets/references/scripts/verify/preuves-grille.json");

const TICKET = "docs/features/socle/all/issues/SPEC_ALL_SOC-1-socle.01.issue.md";
const REGLE =
  "---\nid: RULE_ALL_SOC-1\ncriticality:\n  level: medium\n  by: agent\n  reason: \"Une erreur se voit.\"\ncases:\n  - { id: nominal, title: Le cas normal, kind: nominal, scope: business }\n  - { id: refus, title: Un refus, kind: refusal, scope: business }\n---\n";
// Un ticket prêt dont le cas `refus` n'a pas sa ligne, et dont la ligne de `nominal` nomme un fichier P0 : la preuve
// suffisante sans index le relève, le niveau prévu aussi quand la grille est là.
const PRET = `# x\n\nStatus: ready-for-agent\nType: task\nRègles: RULE_ALL_SOC-1\nModèle: sonnet\nFichiers chauds: —\n\n## Où\n\n- a\n\n## Décisions\n\n- b\n\n## Surfaces\n\n| Surface | Preuve |\n| --- | --- |\n| RULE_ALL_SOC-1#nominal | \`src/a.spec.ts\` « [RULE_ALL_SOC-1#nominal] émet » |\n\n## Vérification\n\n- d\n`;

/**
 * Un projet jouet, commité, `origin/develop` posé sur son commit, puis la règle et un test touchés dans l'arbre de
 * travail. `retirer` : les fichiers posés à ôter (chemins depuis la racine du projet) ; `remplacer` : des contenus.
 */
function projet({ retirer = [], remplacer = {} } = {}) {
  const racine = dossierTemporaire("sans-repose-");
  cpSync(scripts(), join(racine, "scripts"), { recursive: true });
  mkdirSync(join(racine, "scripts/chaine"), { recursive: true });
  copyFileSync(join(CHAINE, "revue-de-ticket/scripts/contexte-ticket.mjs"), join(racine, "scripts/chaine/contexte-ticket.mjs"));
  copyFileSync(join(CHAINE, "fusionner/scripts/double-relecture.mjs"), join(racine, "scripts/chaine/double-relecture.mjs"));
  const fichiers = {
    ".claude/chaine.json": '{"regles":{"schema":3,"preuves":"enforce"}}\n',
    "scripts/verify/tickets-dette.json": '{"tickets":[],"cartes":[],"identifiants":[]}\n',
    "docs/agents/issue-tracker.md": "# Suivi\n\n## Réserver un ticket (sessions parallèles)\n\n## Un ticket prêt pour agent\n\n## Archivage\n",
    "docs/agents/triage-labels.md": "`en cours — <branche>` · `Fait — PR #<n>`\n",
    "docs/metier/regles/all/RULE_ALL_SOC-1.md": REGLE,
    [TICKET]: PRET,
    ...remplacer,
  };
  for (const [chemin, texte] of Object.entries(fichiers)) {
    mkdirSync(dirname(join(racine, chemin)), { recursive: true });
    writeFileSync(join(racine, chemin), texte);
  }
  for (const r of retirer) rmSync(join(racine, r));
  const git = (...args) => execFileSync("git", args, { cwd: racine, env: ENV, encoding: "utf8" });
  git("init", "-q");
  git("add", "-A");
  git("commit", "-q", "-m", "base");
  git("update-ref", "refs/remotes/origin/develop", "HEAD");
  writeFileSync(join(racine, "docs/metier/regles/all/RULE_ALL_SOC-1.md"), `${REGLE}\nTouchée.\n`);
  mkdirSync(join(racine, "src"), { recursive: true });
  writeFileSync(join(racine, "src/a.spec.ts"), "it('[RULE_ALL_SOC-1#nominal] émet', () => {});\n");
  return racine;
}
const jouer = (racine, script, ...args) => spawnSync(process.execPath, [join(racine, script), ...args], { cwd: racine, env: { ...ENV, PROJET_RACINE: racine }, encoding: "utf8" });
const AVANT_LE_TICKET = ["scripts/verify/preuves-cas.mjs", "scripts/verify/preuves-cas.test.mjs", "scripts/verify/preuves-grille.json", "scripts/verify/preuves-grille.test.mjs"];

test("un projet posé avant ce ticket : contexte-ticket.mjs neuf sort en 0 avec la ligne « absent »", () => {
  const racine = projet({ retirer: AVANT_LE_TICKET });
  const r = jouer(racine, "scripts/chaine/contexte-ticket.mjs", "SPEC_ALL_SOC-1.01");
  assert.equal(r.status, 0, r.stderr);
  assert.ok(r.stdout.includes("- absent : `scripts/verify/preuves-cas.mjs` n'est pas posé (projet non reposé) ; l'axe prend la branche simplifiée de `T3`."), r.stdout);
});

test("un projet posé avant ce ticket : tickets.mjs neuf, sans preuves-cas.mjs à côté, sort comme sans K3 sans index et nomme la repose", () => {
  const racine = projet({ retirer: AVANT_LE_TICKET });
  const r = jouer(racine, "scripts/verify/tickets.mjs");
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`);
  assert.doesNotMatch(`${r.stdout}${r.stderr}`, /ne nomme pas le cas RULE_ALL_SOC-1#refus/, "le cas sans sa ligne n'est pas jugé");
  assert.match(r.stdout, /scripts\/verify\/preuves-cas\.mjs absent : la preuve suffisante n'est pas jugée sans index ; rejouer \/maj-skills:tickets poser/);
});

test("preuves-cas.mjs posé sans la grille : le gate ne juge pas le niveau prévu, --controle sort en 0, chacun nomme la grille ; --exigences sort en 2", () => {
  const racine = projet({ retirer: ["scripts/verify/preuves-grille.json"] });
  const gate = jouer(racine, "scripts/verify/tickets.mjs");
  assert.equal(gate.status, 1, "enforce : le cas sans sa ligne reste refusé");
  assert.match(gate.stderr, /ne nomme pas le cas RULE_ALL_SOC-1#refus/);
  assert.doesNotMatch(gate.stderr, /le fichier prévu/, "le niveau prévu n'est pas jugé");
  assert.match(gate.stdout, /scripts\/verify\/preuves-grille\.json absente : le niveau des fichiers prévus n'est pas jugé ; rejouer \/maj-skills:tickets poser/);
  const controle = jouer(racine, "scripts/verify/preuves-cas.mjs", "--controle");
  assert.equal(controle.status, 0, controle.stderr);
  assert.match(controle.stdout, /preuves-grille\.json absente : contrôle des preuves sauté ; node scripts\/verify\/preuves-cas\.mjs --reposer-grille/);
  const exigences = jouer(racine, "scripts/verify/preuves-cas.mjs", "--exigences", TICKET);
  assert.equal(exigences.status, 2);
  assert.match(exigences.stderr, /preuves-grille\.json absente : sans grille, le niveau exigé se lit dans la grille de la fiche des tests du projet/);
});

test("scripts/verify/ reposé, double-relecture.mjs non (sans genres) : tickets.mjs et --controle sortent en 0 en nommant la repose de fusionner", () => {
  const ancien = readFileSync(join(CHAINE, "fusionner/scripts/double-relecture.mjs"), "utf8").replace("return { cas, genres, casNonRetenus };", "return { cas, casNonRetenus };");
  const racine = projet();
  writeFileSync(join(racine, "scripts/chaine/double-relecture.mjs"), ancien);
  // Le cas `refus` reçoit sa ligne : seul le niveau prévu resterait à juger, et il ne se juge pas sans genres.
  writeFileSync(join(racine, TICKET), PRET.replace("|\n\n## Vérification", "|\n| RULE_ALL_SOC-1#refus | `src/a.spec.ts` « [RULE_ALL_SOC-1#refus] refuse » |\n\n## Vérification"));
  execFileSync("git", ["add", "-A"], { cwd: racine, env: ENV });
  const gate = jouer(racine, "scripts/verify/tickets.mjs");
  assert.equal(gate.status, 0, `${gate.stdout}${gate.stderr}`);
  assert.match(gate.stdout, /double-relecture\.mjs ne rend pas le genre des cas : le niveau des fichiers prévus n'est pas jugé ; rejouer \/maj-skills:fusionner poser/);
  const controle = jouer(racine, "scripts/verify/preuves-cas.mjs", "--controle");
  assert.equal(controle.status, 0, controle.stderr);
  assert.match(controle.stdout, /double-relecture\.mjs ne rend pas le genre des cas .*fusionner poser.* : contrôle des preuves sauté/);
});

test("chaque consigne qui nomme preuves-cas.mjs ou « Preuves des cas » porte son repli", () => {
  const lire = (chemin) => readFileSync(join(CHAINE, chemin), "utf8").replace(/\s+/g, " ");
  const textes = {
    "chantier/SKILL.md": "Repli d'un projet non reposé, sans `scripts/verify/preuves-cas.mjs` ou sans sa grille",
    "architecte/SKILL.md": "Repli d'un projet non reposé, sans `scripts/verify/preuves-cas.mjs` ou sans sa grille",
    "revue-de-ticket/references/criteres-ticket.md": "Repli d'un projet non reposé — la section « Preuves des cas » dit « absent »",
    "relecture/references/criteres-ticket.md": "Repli d'un projet non reposé — la section « Preuves des cas » dit « absent »",
    "revue-de-ticket/references/prompt-ticket.md": "Si cette section dit « absent » (projet non reposé) et qu'aucun index n'est au pivot 3, tu prends la branche simplifiée de T3",
    "relecture/references/prompt-ticket.md": "Si cette section dit « absent » (projet non reposé) et qu'aucun index n'est au pivot 3, tu prends la branche simplifiée de T3",
  };
  for (const [chemin, repli] of Object.entries(textes)) {
    const texte = lire(chemin);
    assert.ok(/preuves-cas\.mjs|Preuves des cas/.test(texte), `${chemin} nomme le script ou la section`);
    assert.ok(texte.includes(repli), `${chemin} : le repli manque (« ${repli} »)`);
  }
  // La grille du plugin, que les replis remplacent, existe.
  assert.ok(JSON.parse(readFileSync(GRILLE_PLUGIN, "utf8")).grille);
});

test("un projet posé qui règle cheminsDuProjet : le banc de la grille, joué dans le projet, passe", () => {
  const racine = projet();
  const grille = JSON.parse(readFileSync(GRILLE_PLUGIN, "utf8"));
  grille.cheminsDuProjet = [{ motif: "e2e/**/*.e2e.ts", niveau: "P2" }];
  writeFileSync(join(racine, "scripts/verify/preuves-grille.json"), JSON.stringify(grille));
  const r = spawnSync(process.execPath, ["--test", "scripts/verify/preuves-grille.test.mjs"], { cwd: racine, env: ENV, encoding: "utf8" });
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`);
});

test("tickets poser, étape 1 jouée à la main : la copie sans écraser la grille du projet, puis --reposer-grille, garde cheminsDuProjet et remet grille à la valeur du plugin", () => {
  const racine = dossierTemporaire("repose-grille-");
  const projetGrille = JSON.parse(readFileSync(GRILLE_PLUGIN, "utf8"));
  projetGrille.cheminsDuProjet = [{ motif: "specs/**", niveau: "P1" }];
  projetGrille.grille.medium.refusal = ["P0", "P1", "P2"];
  mkdirSync(join(racine, "scripts/verify"), { recursive: true });
  writeFileSync(join(racine, "scripts/verify/preuves-grille.json"), JSON.stringify(projetGrille));
  // La copie de `references/scripts/verify/*`, sauf `preuves-grille.json` que le projet a déjà.
  const source = join(CHAINE, "tickets/references/scripts/verify");
  cpSync(source, join(racine, "scripts/verify"), { recursive: true, filter: (f) => !f.endsWith("preuves-grille.json") });
  const r = spawnSync(process.execPath, ["scripts/verify/preuves-cas.mjs", "--reposer-grille", GRILLE_PLUGIN], { cwd: racine, env: ENV, encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  const reposee = JSON.parse(readFileSync(join(racine, "scripts/verify/preuves-grille.json"), "utf8"));
  const plugin = JSON.parse(readFileSync(GRILLE_PLUGIN, "utf8"));
  assert.deepEqual(reposee.cheminsDuProjet, [{ motif: "specs/**", niveau: "P1" }]);
  assert.deepEqual(reposee.grille, plugin.grille);
  assert.deepEqual(reposee.chemins, plugin.chemins);
});
