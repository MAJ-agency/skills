// Bancs de la part de `skills` de la preuve suffisante (SPEC_ALL_ANC-5 § 8, tickets 83 à 89 de gouverner-nos-boucles) :
// les textes que les skills posent, lus à plat comme dans `depot.test.mjs` (blancs et sauts de ligne réduits à une
// espace : une phrase exigée peut changer de ligne, une phrase glissée au milieu d'un passage le rompt).
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

const RACINE = new URL("..", import.meta.url).pathname;
const SKILLS_CHAINE = "skills/chaine";
const lignes = (w) => w.split(/\r?\n/);
const plat = (t) => t.replace(/\s+/g, " ");
const exiger = (chemin, phrases) => {
  const texte = plat(readFileSync(join(RACINE, chemin), "utf8"));
  const absentes = phrases.filter((p) => !texte.includes(plat(p)));
  assert.deepEqual(absentes, [], `${chemin} : passages absents : ${absentes.join(" | ")}`);
};

// K2 et K6 de la preuve suffisante (SPEC_ALL_ANC-5 § 5, § 7 et § 8) : la grille par criticité de la fiche des tests,
// l'étiquette de cas ; le job de mutation, plus bas.
test("la fiche des tests porte la grille par criticité, l'étiquette de cas et le niveau du bout en bout d'une CLI", () => {
  const FICHE_TESTS = "skills/monorepo/socle-monorepo/references/racine/.claude/rules/tests.md";
  exiger(FICHE_TESTS, [
    "`*.e2e-cli.spec.ts` qui lance la CLI construite en sous-processus, bout en bout d'une CLI, P2)",
    "- **Un test qui prouve un cas attendu de la règle le nomme après un `#`** : `it('[RULE_ALL_LIC-2#seconde-licence] refuse une seconde licence quand la saison en a déjà une')`.",
    "## Ce qu'une règle doit prouver, selon sa criticité",
    // Décision 8 du ticket 86 : la grille sous la seule condition du pivot 3 ; un projet sans index au pivot 3 n'y est pas tenu.
    // La fiche du skill dit RULE_ALL_ANC-28 en mots, sans son numéro (`skills/` ne porte pas les numéros du produit de
    // lecture, A-272 (2)) ; ce banc, sous `scripts/`, garde le numéro dans ses commentaires.
    "Projet suivi par Anchorpost, index au pivot 3 (la règle des déclarations par niveau du standard d'Anchorpost) : jamais un nombre de tests",
    "| basse, ou à classer | une preuve | une preuve | une preuve |",
    "| moyenne | une preuve | une preuve | une preuve P1 ou P2 |",
    "| haute | une preuve P2 | une preuve | une preuve P1 ou P2 |",
    // « Prouvée » comme la CLI 2.0.x la calcule (`realisationOf`, SPEC_ALL_ANC-5.28) et RULE_ALL_ANC-28 la dit : le cas
    // normal déclaré, chaque cas prouvé, et, moyenne ou haute, une réponse à chaque famille ; une question la laisse partielle.
    "Une règle est « prouvée » quand elle déclare un cas normal, que chacun de ses cas est prouvé et, moyenne ou haute, que chacune des dix familles de cas limites a sa réponse",
    "« partielle » quand elle a une preuve sans l'être (un cas sans preuve, aucun cas déclaré, pas de cas normal, une famille sans réponse)",
    "ou une question ouverte, qui la laisse partielle",
    "Le gate `preuves` (`scripts/verify/preuves.mjs`, pre-push et fin de tour, posé par le skill `socle-tests`) joue `anchorpost compare`",
  ]);
});

test("le relais preuves dit qu'il sort en 2 quand la CLI est un paquet de l'espace de travail, et que ce dépôt l'adapte", () => {
  exiger("skills/monorepo/socle-tests/SKILL.md", [
    // Décision 6 du ticket 86 : où le gate se pose (le pre-push, la fin de tour, la CI).
    "seulement `pnpm run check:coverage --base-auto` après `pnpm run check`, puis `pnpm run check:preuves --base-auto`",
    "Si la chaîne est posée, `scripts/verify/preuves.mjs` entre dans `gatesRapides` de `.claude/chaine.json` : la fin de tour le joue sans option",
    // A-205 : le coût mesuré, l'arbre de travail jugé (pas le commit poussé), les deux bases d'une PR de mise à jour.
    "(13 à 17 s par passage, mesurés sur Anchorpost à une charge de 14 à 18 : la CLI construit l'index de la base et celui de l'arbre)",
    "Le gate juge l'arbre de travail, non commis et non suivi compris, pas le commit poussé : au pre-push, une preuve restée hors du commit le fait passer, un travail en cours peut le bloquer ; la CI juge le commit.",
    // Constat 1 du tour 2 : contre develop, la comparaison ne voit pas ce que la mise à jour défait du sujet ; la CI le juge.
    // Constat 1 du tour 3 : contre le sujet, ni le gate ni la CI ne voient ce qu'elle défait de develop ; la livraison le juge.
    "Au pre-push et en fin de tour, une branche de mise à jour d'un sujet se compare à la plus proche de ses deux bases, jamais à la fusion recalculée de `coverage-diff`, et chacune a son angle mort : le sujet quand il a plus de commits que develop n'en apporte, la base de la CI, qui ne voit pas plus que le gate ce que la mise à jour défait de develop (une règle, un cas, une criticité remis comme sur le sujet) : la livraison du sujet, comparée à develop, le juge ; sinon develop, qui ne voit pas ce que la mise à jour défait du sujet (une règle, un cas, une criticité remis comme sur develop) : la CI, qui compare à la cible de la PR, le juge.",
    // Ticket 2 de « socles CI CircleCI » : le rapport de preuves s'insère dans le job `qualite` de la config CircleCI.
    "au marqueur `# socle-tests:qualite-apres` (dans `qualite`, après `pnpm check`, avant l'ordre des migrations) : le rapport de preuves, `node scripts/verify/preuves.mjs --base \"origin/$BASE\"`, la base lue de même, sur une PR seule",
    "dans un dépôt où la CLI est un paquet de l'espace de travail et non une dépendance installée (le dépôt de la CLI elle-même), ce fichier n'existe pas et le relais sort en 2, au pre-push comme en fin de tour ; ce dépôt l'adapte à la pose, comme son relais `anchorpost.mjs`.",
  ]);
  // Constat 2 du tour 3 : le catalogue du skill dit les deux bases comme SKILL.md, et les quatre imports comme la note.
  exiger("skills/monorepo/socle-tests/references/CONTENU.md", [
    "(`BASE_DEFAUT`, `baseDepuisPush`, `choisirBase` et `decisionSansBase` de `coverage-diff-regles.mjs`)",
    "Au pre-push et en fin de tour, une branche de mise à jour d'un sujet se compare à la plus proche de ses deux bases, jamais à la fusion recalculée : contre le sujet (il a plus de commits que develop n'en apporte), ce que la mise à jour défait de develop ne se voit pas, ni en CI, qui compare au même sujet, et la livraison du sujet le juge ; contre develop (il en apporte autant ou plus), ce qu'elle défait du sujet ne se voit pas, et la CI le juge.",
  ]);
  // Ce qu'une repose pièce par pièce doit reposer avec : sans eux, le relais ne se charge pas (exports de la base) ou son
  // banc fait échouer `check:tickets` (l'environnement de banc), dans un projet posé avant ces fichiers (Anchorpost).
  exiger("NOTES-DE-VERSION.md", [
    "le relais importe `BASE_DEFAUT`, `baseDepuisPush`, `choisirBase` et `decisionSansBase` de `scripts/verify/coverage-diff-regles.mjs`, du socle 3.10.4 ou plus récent, et son banc lit `scripts/docs/environnement-de-banc.mjs` du socle 7.21.0 : un projet à qui l'un manque, ou qui l'a d'avant, le repose avec ; sinon le relais ne se charge pas (`coverage-diff-regles.mjs` d'avant 3.10.1), ou son banc fait échouer `check:tickets` ; dans le dépôt de la CLI elle-même, le relais s'adapte comme son `anchorpost.mjs`)",
    "le point 5 de l'ADR du score de mutation du projet s'amende comme le gabarit.",
  ]);
});

// Ticket 2 de « socles CI CircleCI » (A-16, A-33 à A-35) : la mutation est un job CircleCI du workflow `push`, sur
// develop seule, que `socle-tests` insère dans la config du socle de la chaîne à ses marqueurs. Sans jeton CircleCI, la
// mesure précédente n'est pas relue : la synthèse joue `--precedente` sur un fichier absent.
const CIRCLECI_TESTS = "skills/monorepo/socle-tests/references/circleci";
/** Une clé `command:` écrite en flux, entre accolades sur une ligne : la lecture ligne à ligne ne la verrait pas. */
const COMMANDE_EN_FLUX = /\{[^}\r\n]*\bcommand:/;
/** Chaque ligne d'une commande (`command:`, la sienne et celles de son bloc `command: |`, plus indentées que la clé). */
const commandes = (texte) => {
  const out = [];
  let bloc = -1;
  for (const l of texte.split(/\r?\n/)) {
    const retrait = /^\s*/.exec(l)[0].length;
    if (bloc >= 0 && l.trim() !== "" && retrait <= bloc) bloc = -1;
    if (bloc >= 0) out.push(l);
    const cle = /^(\s*)(?:- )?command:(.*)$/.exec(l);
    if (cle) {
      out.push(l);
      if (cle[2].trim() === "|") bloc = cle[1].length;
    }
  }
  return out;
};

test("le job mutation (CircleCI) : regles à chaque push de develop, noyau à la demande par le paramètre cible, synthèse dans le journal, mesure en artefact, sans mesure précédente", () => {
  const MUTATION = `${CIRCLECI_TESTS}/mutation.yml`;
  const texte = readFileSync(join(RACINE, MUTATION), "utf8");
  exiger(MUTATION, [
    "mutation: executor: name: node taille: large",
    "- when: condition: equal: [noyau, << pipeline.parameters.cible >>] steps: - run: name: Mutation du noyau no_output_timeout: 60m command: pnpm --filter @{{SCOPE}}/{{PROJET}}-api mutation",
    "- when: condition: equal: [regles, << pipeline.parameters.cible >>] steps: - run: name: Mutation des règles qui ont des preuves no_output_timeout: 60m command: pnpm --filter @{{SCOPE}}/{{PROJET}}-api mutation:regles",
    // A-33 : un fichier absent, la synthèse écrit « Pas de mesure précédente lisible : aucune baisse ne se juge. »
    "name: Synthèse par règle when: always working_directory: apps/api command: node ../../scripts/verify/mutation-regles-synthese.mjs --mesure reports/mutation/mesure-regles.json --precedente /tmp/aucune-mesure-precedente.json",
    "- store_artifacts: path: apps/api/reports/mutation",
  ]);
  assert.doesNotMatch(texte, /GITHUB_STEP_SUMMARY|actions\/|gh run|gh api|workflow_dispatch|schedule/, `${MUTATION} : plus rien d'Actions`);
  const lignesCommandes = commandes(texte);
  assert.ok(lignesCommandes.some((l) => l.includes("mutation-regles-synthese.mjs")), `${MUTATION} : les commandes sont lues`);
  assert.deepEqual(lignesCommandes.filter((l) => l.includes("<<")), [], `${MUTATION} : un paramètre interpolé dans une commande (A-35)`);
  // Une commande en flux (`{ command: … }`) échapperait à la lecture ligne à ligne : aucune n'est permise.
  assert.doesNotMatch(texte, COMMANDE_EN_FLUX, `${MUTATION} : une commande en flux`);
  assert.ok(texte.indexOf("name: Mutation des règles qui ont des preuves") < texte.indexOf("name: Synthèse par règle"), "la synthèse lit le rapport de la mutation");
  assert.ok(texte.indexOf("name: Synthèse par règle") < texte.indexOf("- store_artifacts:"), "la mesure se publie après que la synthèse l'a écrite");
  exiger(`${CIRCLECI_TESTS}/parametres.yml`, ["parameters: cible: type: enum enum: [regles, noyau] default: regles"]);
  exiger(`${CIRCLECI_TESTS}/workflow-push.yml`, ["- mutation: requires: [perimetre] filters: branches: only: develop"]);
  // La couverture et les preuves : sur une PR seule, la base lue dans le périmètre, jamais interpolée.
  exiger(`${CIRCLECI_TESTS}/test-db-apres.yml`, [
    "- branches-de-base - run: name: Couverture du diff (PR)",
    '[ "$(jq -r .evenement "$f")" = pr ] || { echo "Hors PR : couverture du diff sautée"; exit 0; } BASE=$(jq -r .base "$f") pnpm check:coverage --base "origin/$BASE"',
  ]);
  exiger(`${CIRCLECI_TESTS}/qualite-apres.yml`, [
    '[ "$(jq -r .evenement "$f")" = pr ] || { echo "Hors PR : rapport de preuves sauté"; exit 0; } BASE=$(jq -r .base "$f") node scripts/verify/preuves.mjs --base "origin/$BASE"',
  ]);
  // Ticket 6 (A-47) : le workflow Actions de mutation est rétabli, à côté du job CircleCI ; il est jugé plus bas.
  assert.ok(existsSync(join(RACINE, "skills/monorepo/socle-tests/references/ci/mutation.yml")), "le workflow Actions mutation.yml est rétabli (A-47)");
});

test("la lecture des commandes : un bloc en CRLF, une commande sur sa ligne, la fin d'un bloc à la clé suivante", () => {
  const piege = "      - run:\r\n          command: |\r\n            echo << a >>\r\n            fin\r\n          name: x << b >>\r\n      - command: y << c >>\r\n";
  assert.deepEqual(commandes(piege).map((l) => l.trim()), ["command: |", "echo << a >>", "fin", "- command: y << c >>"]);
  assert.deepEqual(commandes("command: z"), ["command: z"], "dernière ligne sans fin de ligne");
  assert.deepEqual(commandes("subcommand: a\ncommands: b\n-command: c\n  name: command: d\n"), [], "les clés voisines ne sont pas des commandes");
  assert.match("      - run: { name: x, command: y << c >> }\r\n", COMMANDE_EN_FLUX, "commande en flux, CRLF");
  assert.match("{command: y}", COMMANDE_EN_FLUX, "dernière ligne sans fin de ligne");
  for (const voisin of ["{ commands: y }", "{ subcommand: y }", "{ name: x }\ncommand: y", "{ name: x }\r\ncommand: y"])
    assert.doesNotMatch(voisin, COMMANDE_EN_FLUX, voisin);
});

test("la config du socle de la chaîne, où socle-tests insère ses étapes, passe circleci-durcie ; mutation au workflow push seul, sur develop ; sans apps/api, ni cible ni mutation", async () => {
  const { insererSocleTests } = await import("./pose-du-socle.mjs");
  const { ecarts } = await import(join(RACINE, "skills/chaine/socle-chaine-de-production/references/scripts/verify/circleci-durcie.mjs"));
  const gabarit = readFileSync(join(RACINE, "skills/chaine/socle-chaine-de-production/references/circleci/config.yml"), "utf8");
  for (const lieu of ["parametres", "jobs", "workflow-push", "test-db-apres", "qualite-apres"])
    assert.match(gabarit, new RegExp(`^ *# socle-tests:${lieu}$`, "m"), `marqueur ${lieu} du gabarit (A-34)`);
  const config = insererSocleTests(gabarit);
  assert.deepEqual(ecarts(config), [], "circleci-durcie sur la config insérée");
  const workflows = config.slice(config.indexOf("\nworkflows:"));
  const pr = workflows.slice(0, workflows.indexOf("\n  push:"));
  const push = workflows.slice(workflows.indexOf("\n  push:"));
  assert.doesNotMatch(pr, /- mutation/, "mutation n'est jamais un check exigé : absent du workflow pr");
  assert.match(push, /^ {6}- mutation:\n {10}requires: \[perimetre\]\n {10}filters:\n {12}branches:\n {14}only: develop$/m);
  assert.match(config, /^version: 2\.1\n(?:#.*\n)*parameters:\n {2}cible:\n {4}type: enum\n/m, "cible, paramètre de pipeline de premier niveau");
  assert.match(config, /^ {2}mutation:\n {4}executor:\n/m);
  const testDb = config.slice(config.indexOf("\n  test-db:\n"), config.indexOf("\n  pr-titre:"));
  assert.match(testDb, /- checkout:\n {10}method: full\n/, "la couverture du diff lit l'historique");
  assert.doesNotMatch(testDb, /- checkout\n/);
  assert.ok(testDb.indexOf("name: Suites Postgres de l'API (test:db)") < testDb.indexOf("name: Couverture du diff (PR)"), "la couverture après test:db");
  const qualite = config.slice(config.indexOf("\n  qualite:\n"), config.indexOf("\n  commits:"));
  assert.ok(qualite.indexOf("pnpm check\n") < qualite.indexOf("name: Rapport de preuves (PR)"), "les preuves après pnpm check");
  assert.ok(qualite.indexOf("name: Rapport de preuves (PR)") < qualite.indexOf("name: Ordre des migrations"), "avant l'ordre des migrations");
  const sansApi = insererSocleTests(gabarit, { api: false });
  assert.deepEqual(ecarts(sansApi), []);
  assert.doesNotMatch(sansApi, /^parameters:|^ {2}mutation:|- mutation:/m, "sans apps/api : ni cible ni mutation");
  assert.match(sansApi, /name: Couverture du diff \(PR\)/);
  assert.throws(() => insererSocleTests(gabarit.replace("# socle-tests:jobs", "")), /marqueur « # socle-tests:jobs » absent/);
  // Une config de projet peut avoir été réécrite par un éditeur (CRLF, dernière fin de ligne retirée, espace ajoutée) :
  // l'insertion ne doit ni prendre un marqueur pour un autre, ni coller un fragment au marqueur suivant.
  assert.throws(() => insererSocleTests(gabarit.replace("# socle-tests:jobs\n", "# socle-tests:jobs-x\n")), /marqueur « # socle-tests:jobs » absent/);
  assert.throws(() => insererSocleTests(gabarit.replace("# socle-tests:jobs\n", "# socle-tests:jobs \n")), /marqueur « # socle-tests:jobs » absent/);
  const crlf = insererSocleTests(gabarit.replace(/\n/g, "\r\n"));
  assert.equal(crlf, config.replace(/\n/g, "\r\n"), "CRLF : même insertion, fins de ligne gardées");
  assert.doesNotMatch(crlf, /[^\r]\n/);
  const sansFin = gabarit.replace(/\n$/, "");
  assert.ok(sansFin.endsWith("# socle-tests:workflow-push"), "le marqueur du workflow push est la dernière ligne du gabarit");
  assert.match(insererSocleTests(sansFin), /only: develop\n {6}# socle-tests:workflow-push$/);
  const fragments = (f) => readFileSync(join(RACINE, "skills/monorepo/socle-tests/references/circleci", f), "utf8");
  const enCrlf = insererSocleTests(gabarit, { lireFragment: (f) => fragments(f).replace(/\n/g, "\r\n") });
  const sansFinDeLigne = insererSocleTests(gabarit, { lireFragment: (f) => fragments(f).replace(/\n+$/, "") });
  assert.equal(enCrlf, config, "fragment en CRLF : inséré en LF");
  assert.equal(sansFinDeLigne, config, "fragment sans fin de ligne : une fin de ligne avant le marqueur");
});

// Ticket 6 de « socles CI CircleCI » (A-46, A-47, A-52) : `socle-tests` insère aussi ses fragments dans le `ci.yml`
// d'Actions, aux marqueurs de même nom, et pose un workflow de mutation à la même cadence que le job CircleCI.
const ACTIONS_TESTS = "skills/monorepo/socle-tests/references/actions";
const CI_GABARIT = "skills/chaine/socle-chaine-de-production/references/ci/ci.yml";
/** Les étapes d'un job d'un workflow Actions (`  <job>:` jusqu'au job suivant), chacune depuis son tiret. */
const etapesDuJob = (w, job) => {
  const l = w.split("\n");
  const debut = l.indexOf(`  ${job}:`);
  const fin = l.findIndex((x, i) => i > debut && /^ {2}\S/.test(x));
  return l.slice(debut + 1, fin < 0 ? undefined : fin).join("\n").split(/^ {6}- /m).slice(1);
};

test("socle-tests insère la couverture du diff et le rapport de preuves dans le ci.yml d'Actions, aux mêmes marqueurs que config.yml (A-46)", async () => {
  const { insererSocleTestsActions } = await import("./pose-du-socle.mjs");
  const { ecarts } = await import(join(RACINE, "skills/chaine/socle-chaine-de-production/references/scripts/verify/actions-durcie.mjs"));
  const gabarit = readFileSync(join(RACINE, CI_GABARIT), "utf8");
  for (const lieu of ["test-db-apres", "qualite-apres"]) assert.match(gabarit, new RegExp(`^ *# socle-tests:${lieu}$`, "m"), `marqueur ${lieu} de ci.yml (A-46)`);
  assert.doesNotMatch(gabarit, /# socle-tests:jobs/, "la mutation a son workflow : aucun marqueur de job dans ci.yml");
  const { ci, mutation } = insererSocleTestsActions(gabarit);
  assert.equal(mutation, readFileSync(join(RACINE, "skills/monorepo/socle-tests/references/ci/mutation.yml"), "utf8"), "avec apps/api : le workflow de mutation à poser");
  assert.deepEqual(insererSocleTestsActions(gabarit, { api: false }), { ci, mutation: null }, "sans apps/api : même ci.yml, pas de workflow de mutation");
  assert.deepEqual(ecarts(ci), [], "actions-durcie sur ci.yml inséré");
  exiger(`${ACTIONS_TESTS}/test-db-apres.yml`, [
    "- name: Couverture du diff (PR) if: steps.perimetre.outputs.pret == 'true' && steps.perimetre.outputs.code == 'true'",
    "DATABASE_URL: postgres://{{PROJET_SNAKE}}:{{PROJET_SNAKE}}@localhost:5432/{{PROJET_SNAKE}}_test",
    '[ "$(jq -r .evenement "$f")" = pr ] || { echo "Hors PR : couverture du diff sautée"; exit 0; } BASE=$(jq -r .base "$f") pnpm check:coverage --base "origin/$BASE"',
  ]);
  exiger(`${ACTIONS_TESTS}/qualite-apres.yml`, [
    "- name: Rapport de preuves (PR) if: steps.perimetre.outputs.pret == 'true'",
    '[ "$(jq -r .evenement "$f")" = pr ] || { echo "Hors PR : rapport de preuves sauté"; exit 0; } BASE=$(jq -r .base "$f") node scripts/verify/preuves.mjs --base "origin/$BASE"',
  ]);
  // Les acquis du ticket 5 (A-48, A-49) : aucun fetch, le périmètre au chemin lu par les jobs, un if: d'étape.
  for (const f of ["test-db-apres.yml", "qualite-apres.yml"]) {
    const texte = readFileSync(join(RACINE, ACTIONS_TESTS, f), "utf8");
    assert.doesNotMatch(texte.replace(/^\s*#.*$/gm, ""), /git fetch|branches-de-base|\$\{\{/, `${f} : ni fetch, ni pendant de branches-de-base, ni expression`);
    assert.match(texte, /f=\/tmp\/espace\/ci\/perimetre\.json\n/, `${f} : le périmètre lu au chemin d'Actions`);
  }
  const testDb = etapesDuJob(ci, "test-db");
  const qualite = etapesDuJob(ci, "qualite");
  const nomDe = (e) => /name: (.*)/.exec(e)?.[1];
  const ordre = (etapes, a, b) => etapes.findIndex((e) => nomDe(e) === a) < etapes.findIndex((e) => nomDe(e) === b);
  assert.ok(ordre(testDb, "Suites Postgres de l'API (test:db)", "Couverture du diff (PR)"), "la couverture après test:db");
  assert.ok(ordre(qualite, "pnpm check", "Rapport de preuves (PR)"), "les preuves après pnpm check");
  assert.ok(ordre(qualite, "Rapport de preuves (PR)", "Ordre des migrations (PR vers develop)"), "avant l'ordre des migrations");
  assert.match(ci, /pnpm check:coverage --base "origin\/\$BASE"\n {6}# socle-tests:test-db-apres\n/, "le marqueur reste en place");
  assert.match(ci, /preuves\.mjs --base "origin\/\$BASE"\n {6}# socle-tests:qualite-apres\n/);
  // Marqueur absent ou voisin : la pose s'arrête ; CRLF gardé ; un fragment en CRLF ou sans fin de ligne entre en LF.
  for (const lieu of ["test-db-apres", "qualite-apres"]) {
    assert.throws(() => insererSocleTestsActions(gabarit.replace(`# socle-tests:${lieu}\n`, "")), new RegExp(`\\.github/workflows/ci\\.yml : marqueur « # socle-tests:${lieu} » absent`));
    assert.throws(() => insererSocleTestsActions(gabarit.replace(`# socle-tests:${lieu}\n`, `# socle-tests:${lieu} \n`)), /absent/);
    assert.throws(() => insererSocleTestsActions(gabarit.replace(`# socle-tests:${lieu}\n`, `# socle-tests:${lieu}-x\n`)), /absent/, "variante voisine");
  }
  const sansFin = gabarit.replace(/\n$/, "");
  assert.ok(sansFin.endsWith("# socle-tests:test-db-apres"), "le marqueur de test-db est la dernière ligne de ci.yml");
  assert.equal(insererSocleTestsActions(sansFin).ci, ci.replace(/\n$/, ""), "dernière ligne sans fin de ligne : même insertion");
  const crlf = insererSocleTestsActions(gabarit.replace(/\n/g, "\r\n")).ci;
  assert.equal(crlf, ci.replace(/\n/g, "\r\n"), "CRLF : même insertion, fins de ligne gardées");
  const fragment = (f) => readFileSync(join(RACINE, ACTIONS_TESTS, f), "utf8");
  assert.equal(insererSocleTestsActions(gabarit, { lireFragment: (f) => fragment(f).replace(/\n/g, "\r\n") }).ci, ci, "fragment en CRLF : inséré en LF");
  assert.equal(insererSocleTestsActions(gabarit, { lireFragment: (f) => fragment(f).replace(/\n+$/, "") }).ci, ci, "fragment sans fin de ligne");
});

test("le workflow Actions de mutation : regles à chaque push de develop, noyau à la demande, mesure précédente relue par l'artefact du run précédent (A-47, A-52)", async () => {
  const MUTATION = "skills/monorepo/socle-tests/references/ci/mutation.yml";
  const texte = readFileSync(join(RACINE, MUTATION), "utf8");
  exiger(MUTATION, [
    'on: push: branches: ["develop"] workflow_dispatch: inputs: cible:',
    "type: choice options: [regles, noyau] default: regles",
    "permissions: contents: read actions: read",
    "if: github.ref == 'refs/heads/develop'",
    "CIBLE: ${{ github.event_name == 'push' && 'regles' || inputs.cible }}",
    "- name: Mutation du noyau if: env.CIBLE == 'noyau' run: pnpm --filter @{{SCOPE}}/{{PROJET}}-api mutation",
    "- name: Mutation des règles qui ont des preuves if: env.CIBLE == 'regles' run: pnpm --filter @{{SCOPE}}/{{PROJET}}-api mutation:regles",
    "if: env.CIBLE == 'regles' && steps.precedente.outputs.id != '' continue-on-error: true",
    "name: mesure-regles run-id: ${{ steps.precedente.outputs.id }} github-token: ${{ github.token }} path: ${{ runner.temp }}/precedente",
    '--precedente "$RUNNER_TEMP/precedente/mesure-regles.json" >> "$GITHUB_STEP_SUMMARY"',
  ]);
  // A-51 : la saisie ne passe jamais dans un `run:` (gate actions-durcie) ; elle n'est lue que par `env:`.
  const { ecarts } = await import(join(RACINE, "skills/chaine/socle-chaine-de-production/references/scripts/verify/actions-durcie.mjs"));
  assert.deepEqual(ecarts(texte), [], "actions-durcie");
  assert.deepEqual(texte.split("\n").filter((l) => /inputs\.cible/.test(l) && !/^\s*#/.test(l)).map((l) => l.trim()), ["CIBLE: ${{ github.event_name == 'push' && 'regles' || inputs.cible }}"], "la saisie lue par env: seul");
  assert.doesNotMatch(texte, /schedule:|pull_request|: write/, "ni planification, ni PR, ni écriture");
  assert.doesNotMatch(texte.replace(/^\s*#.*$/gm, ""), /git fetch|pnpm\/action-setup|\bcache\s*:|sudo /, "ni fetch, ni pnpm/action-setup, ni cache, ni sudo (A-48, A-50)");
  const pos = (n) => texte.indexOf(`name: ${n}`);
  assert.ok(pos("Run de la mesure précédente") < pos("Mesure précédente\n") && pos("Mesure précédente\n") < pos("Synthèse par règle"), "la mesure précédente est relue avant la synthèse");
  assert.ok(pos("Mutation des règles qui ont des preuves") < pos("Synthèse par règle") && pos("Synthèse par règle") < pos("Mesure datée"), "la mesure se publie après que la synthèse l'a écrite");
});
