// Bancs de la part de `skills` de la preuve suffisante (SPEC_ALL_ANC-5 § 8, tickets 83 à 89 de gouverner-nos-boucles) :
// les textes que les skills posent, lus à plat comme dans `depot.test.mjs` (blancs et sauts de ligne réduits à une
// espace : une phrase exigée peut changer de ligne, une phrase glissée au milieu d'un passage le rompt).
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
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
    // Décision 8 du ticket 86 : la grille sous la seule condition du pivot 3. Décision 6 du ticket 3 de
    // criticite-sans-anchorpost : le pivot se lit dans le contrat d'abord, puis dans l'index ; les valeurs font foi dans
    // la grille commune du paquet @maj-agency/skills, et, sans index, maj-preuves --controle dit les cas et les niveaux.
    // La fiche du skill dit RULE_ALL_ANC-28 en mots, sans son numéro (`skills/` ne porte pas les numéros du produit de
    // lecture, A-272 (2)) ; ce banc, sous `scripts/`, garde le numéro dans ses commentaires.
    "Projet au pivot 3 (la clé `regles.schema` du contrat `.claude/chaine.json`, sinon l'index Anchorpost ; la règle des déclarations par niveau du standard d'Anchorpost) : jamais un nombre de tests",
    "Les valeurs font foi dans la grille commune du paquet `@maj-agency/skills` ; cette table les redit.",
    "Sans index, `pnpm exec maj-preuves --controle` (paquet `@maj-agency/skills`) dit les cas sans preuve et les niveaux trop bas, en `observe` ou en `enforce` selon `regles.preuves` du contrat.",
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
    "seulement `pnpm run check:coverage --base-auto` après le bloc qui lance `pnpm run check`, puis `pnpm run check:preuves --base-auto`",
    // Spec `documentation-seule`, ticket 2 : chacun selon sa déclaration ; la couverture du diff ne lit aucune documentation.
    "Sur un diff de documentation seule, le pre-push ne lance donc jamais la couverture du diff.",
    "Si la chaîne est posée, `scripts/verify/preuves.mjs` entre dans `gatesRapides` de `.claude/chaine.json` : la fin de tour le joue sans option",
    // A-205 : le coût mesuré, l'arbre de travail jugé (pas le commit poussé), les deux bases d'une PR de mise à jour.
    "(13 à 17 s par passage, mesurés sur Anchorpost à une charge de 14 à 18 : la CLI construit l'index de la base et celui de l'arbre)",
    "Le gate juge l'arbre de travail, non commis et non suivi compris, pas le commit poussé : au pre-push, une preuve restée hors du commit le fait passer, un travail en cours peut le bloquer ; la CI juge le commit.",
    // Constat 1 du tour 2 : contre develop, la comparaison ne voit pas ce que la mise à jour défait du sujet ; la CI le juge.
    // Constat 1 du tour 3 : contre le sujet, ni le gate ni la CI ne voient ce qu'elle défait de develop ; la livraison le juge.
    "Au pre-push et en fin de tour, une branche de mise à jour d'un sujet se compare à la plus proche de ses deux bases, jamais à la fusion recalculée de `coverage-diff`, et chacune a son angle mort : le sujet quand il a plus de commits que develop n'en apporte, la base de la CI, qui ne voit pas plus que le gate ce que la mise à jour défait de develop (une règle, un cas, une criticité remis comme sur le sujet) : la livraison du sujet, comparée à develop, le juge ; sinon develop, qui ne voit pas ce que la mise à jour défait du sujet (une règle, un cas, une criticité remis comme sur develop) : la CI, qui compare à la cible de la PR, le juge.",
    // Ticket 2 de « socles CI CircleCI » : le rapport de preuves s'insère dans le job `qualite` de la config CircleCI.
    "au marqueur `# socle-tests:qualite-apres` (dans `qualite`, après `pnpm check`, avant l'ordre des migrations) : le rapport de preuves, `node scripts/verify/preuves.mjs --base \"origin/$BASE\"`, sur une PR seule",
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

test("le job mutation (CircleCI) : les règles chaque dimanche, le noyau à la demande, par le paramètre planifie, synthèse dans le journal, mesure en artefact, sans mesure précédente", () => {
  const MUTATION = `${CIRCLECI_TESTS}/mutation.yml`;
  const texte = readFileSync(join(RACINE, MUTATION), "utf8");
  exiger(MUTATION, [
    "mutation: executor: name: node taille: large",
    "- when: condition: equal: [mutation-noyau, << pipeline.parameters.planifie >>] steps: - run: name: Mutation du noyau no_output_timeout: 60m command: pnpm --filter @{{SCOPE}}/{{PROJET}}-api mutation",
    "- when: condition: equal: [mutation, << pipeline.parameters.planifie >>] steps: - run: name: Mutation des règles qui ont des preuves no_output_timeout: 60m command: pnpm --filter @{{SCOPE}}/{{PROJET}}-api mutation:regles",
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
  // La mutation a son workflow, sur `planifie` seul (planification du dimanche ou pipeline à la main) : jamais à un push.
  exiger(`${CIRCLECI_TESTS}/workflows.yml`, [
    "mutation: when: or: - equal: [mutation, << pipeline.parameters.planifie >>] - equal: [mutation-noyau, << pipeline.parameters.planifie >>] jobs: - perimetre - mutation: context: [{{PROJET}}-paquets-lecture] requires: [perimetre]",
  ]);
  for (const f of ["parametres.yml", "workflow-push.yml"]) assert.ok(!existsSync(join(RACINE, CIRCLECI_TESTS, f)), `${f} : plus de paramètre cible ni de mutation à chaque push`);
  // La couverture et les preuves : sur une PR seule, la base lue dans le périmètre, jamais interpolée.
  exiger(`${CIRCLECI_TESTS}/test-db-apres.yml`, [
    "- branches-de-base - run: name: Couverture du diff (PR)",
    '[ "$(jq -r .evenement "$f")" = pr ] || { echo "Hors PR : couverture du diff sautée"; exit 0; } BASE=$(jq -r .base "$f") pnpm check:coverage --base "origin/$BASE"',
  ]);
  exiger(`${CIRCLECI_TESTS}/qualite-apres.yml`, [
    '[ "$(jq -r .evenement "$f")" = pr ] || { echo "Hors PR : rapport de preuves sauté"; exit 0; } BASE=$(jq -r .base "$f") node scripts/verify/preuves.mjs --base "origin/$BASE"',
  ]);
});

// Sous GitHub Actions, les mêmes règles (ADR « CI sur CircleCI ou GitHub Actions », table d'équivalence) : la couverture du
// diff dans test-db et le rapport de preuves dans qualite, sur une PR seule, la base lue dans le périmètre ; la mutation
// chaque dimanche sur develop (les règles) et à la main (le noyau ou les règles), jamais sur une PR.
const ACTIONS_TESTS = "skills/monorepo/socle-tests/references/actions";
/** Les étapes nommées d'un fragment ou d'une config, sous l'une ou l'autre CI : `[{ nom, commande, si }]`. */
const blocs = (texte) =>
  texte.split(/^ {6}- /m).slice(1).map((e) => e.replace(/^\s*#.*\n/gm, "")).filter((e) => /name: /.test(e) && /(?:run|command): \|\n/.test(e)).map((e) => ({
    nom: /name: (.*)/.exec(e)[1],
    commande: /(?:run|command): \|\n((?: {10,}.*\n|\n)*)/.exec(e)[1].replace(/^\s+/gm, ""),
    si: /^\s*if: (.*)$/m.exec(e)?.[1] ?? "",
  }));

// Ticket 4 de strategie-de-ci, décision A-24 : `test-db` suit le diff vers develop ; la couverture du diff, qui y joue, ne se
// perd pas pour autant. Le périmètre est calculé par `perimetre.mjs`, puis les étapes des deux jobs sont jouées telles quelles.
for (const ci of ["circleci", "actions"])
  test(`${ci}, la couverture du diff : une PR vers develop avec du code la joue une fois, dans test-db avec de l'API, dans qualite sinon ; ni documentation seule, ni sous-PR sans API`, async () => {
    const { insererSocleTests, insererSocleTestsActions } = await import("./pose-du-socle.mjs");
    const S = "skills/chaine/socle-chaine-de-production/references";
    const { decider, jobsLourds } = await import(join(RACINE, `${S}/scripts/ci/perimetre.mjs`));
    const jobs = JSON.parse(readFileSync(join(RACINE, `${S}/scripts/ci/jobs.json`), "utf8"));
    const chemins = JSON.parse(readFileSync(join(RACINE, "skills/monorepo/documentation-seule/references/chemins-documentation.json"), "utf8"));
    const lire = (f) => readFileSync(join(RACINE, S, f), "utf8");
    const config = ci === "circleci" ? insererSocleTests(lire("circleci/config.yml")) : insererSocleTestsActions(lire("ci/ci.yml"));
    const corps = (job) => config.slice(config.indexOf("\njobs:")).split(`\n  ${job}:\n`)[1].split(/\n {2}[a-z-]+:\n/)[0];
    const dossier = mkdtempSync(join(tmpdir(), "couverture-"));
    try {
      writeFileSync(join(dossier, "pnpm"), "#!/bin/sh\necho \"PNPM $*\"\n", { mode: 0o755 });
      const f = join(dossier, "perimetre.json");
      /** Où joue la couverture du diff d'une PR vers `base` : les jobs, avec la base mesurée. */
      const ou = (fichiers, base, { ci: reglages = {}, evenement = "pr" } = {}) => {
        const d = decider(fichiers, chemins);
        const { drapeaux } = jobsLourds(fichiers, d, { jobs, chemins, tout: ["main", "staging"].includes(base) || evenement === "push", ...reglages });
        writeFileSync(f, JSON.stringify({ evenement, base, pret: true, code: d.code, doc: d.doc, ...drapeaux }));
        const joues = [];
        for (const job of ["qualite", "test-db"]) {
          if (ci === "circleci" && job === "test-db" && !drapeaux.api) continue; // sauter-si : pret api
          const etapes = blocs(corps(job)).filter((e) => e.commande.includes("check:coverage"));
          assert.equal(etapes.length, 1, `${job} : une étape de couverture`);
          for (const e of etapes) {
            if (e.si.includes("outputs.api == 'true'") && !drapeaux.api) continue;
            const r = spawnSync("bash", ["-eo", "pipefail", "-c", e.commande.replace("/tmp/espace/ci/perimetre.json", f)], { encoding: "utf8", env: { PATH: `${dossier}:${process.env.PATH}` } });
            assert.equal(r.status, 0, r.stderr);
            for (const m of r.stdout.matchAll(/^PNPM check:coverage --base (.*)$/gm)) joues.push(`${job} ${m[1]}`);
          }
        }
        return joues;
      };
      const WEB = ["apps/web/src/a.ts"];
      const API = ["apps/api/src/a.ts", "apps/web/src/a.ts"];
      const DOC = ["docs/adr/a.md"];
      assert.deepEqual(ou(WEB, "develop"), ["qualite origin/develop"]);
      assert.deepEqual(ou(["apps/mobile/src/a.ts", "docs/adr/a.md"], "develop"), ["qualite origin/develop"]);
      assert.deepEqual(ou(API, "develop"), ["test-db origin/develop"]);
      assert.deepEqual(ou(WEB, "develop", { ci: { testDb: "toujours" } }), ["test-db origin/develop"], "testDb à toujours");
      assert.deepEqual(ou(DOC, "develop"), []);
      assert.deepEqual(ou(WEB, "sujet/a"), [], "sous-PR sans API : la livraison du sujet la joue");
      assert.deepEqual(ou(API, "sujet/a"), ["test-db origin/sujet/a"]);
      for (const base of ["main", "staging"]) assert.deepEqual(ou(WEB, base), [`test-db origin/${base}`]);
      assert.deepEqual(ou(WEB, "develop", { evenement: "push" }), [], "à un push, aucune");
    } finally {
      rmSync(dossier, { recursive: true, force: true });
    }
  });
test("les morceaux GitHub Actions de socle-tests : mêmes règles que sous CircleCI, workflow de mutation durci", async () => {
  const { ecarts } = await import(join(RACINE, "skills/chaine/socle-chaine-de-production/references/scripts/verify/actions-durcie.mjs"));
  const lire = (f) => readFileSync(join(RACINE, ACTIONS_TESTS, f), "utf8");
  // La commande de chaque règle, mot pour mot sous les deux CI.
  for (const f of ["test-db-apres.yml", "qualite-apres.yml"]) {
    const runs = (t) => blocs(t).map(({ nom, commande }) => ({ nom, commande }));
    assert.deepEqual(runs(lire(f)), runs(readFileSync(join(RACINE, CIRCLECI_TESTS, f), "utf8")), `${f} : les mêmes commandes que sous CircleCI`);
  }
  assert.match(lire("test-db-apres.yml"), /if: steps\.perimetre\.outputs\.pret == 'true' && steps\.perimetre\.outputs\.api == 'true'\n/, "couverture : les conditions de test-db");
  assert.deepEqual(blocs(lire("qualite-apres.yml")).map((e) => e.si), ["steps.perimetre.outputs.pret == 'true'", "steps.perimetre.outputs.pret == 'true'"]);
  const m = lire("mutation.yml");
  assert.deepEqual(ecarts(m), [], "mutation.yml : actions-durcie");
  assert.match(m, /on:\n {2}schedule:\n {4}- cron: "43 3 \* \* 0"\n {2}workflow_dispatch:\n/, "chaque dimanche, et à la main");
  assert.doesNotMatch(m, /pull_request|^\s+push:/m, "jamais sur une PR ni à un push");
  assert.match(m, /CIBLE: \$\{\{ github\.event_name == 'schedule' && 'regles' \|\| inputs\.cible \}\}/, "planifié : les règles");
  assert.match(m, /run: pnpm --filter @\{\{SCOPE\}\}\/\{\{PROJET\}\}-api mutation\n/);
  assert.match(m, /run: pnpm --filter @\{\{SCOPE\}\}\/\{\{PROJET\}\}-api mutation:regles\n/);
  assert.match(m, /--precedente \/tmp\/aucune-mesure-precedente\.json/, "comme sous CircleCI : aucune mesure précédente relue");
  assert.match(m, /uses: actions\/upload-artifact@[0-9a-f]{40} # v\S+\n[\s\S]*path: apps\/api\/reports\/mutation\//, "les rapports en artefacts, comme store_artifacts");
});

test("le ci.yml du socle de la chaîne, où socle-tests insère ses étapes, passe actions-durcie ; la couverture après test:db, les preuves après pnpm check", async () => {
  const { insererSocleTestsActions } = await import("./pose-du-socle.mjs");
  const { ecarts } = await import(join(RACINE, "skills/chaine/socle-chaine-de-production/references/scripts/verify/actions-durcie.mjs"));
  const gabarit = readFileSync(join(RACINE, "skills/chaine/socle-chaine-de-production/references/ci/ci.yml"), "utf8");
  for (const lieu of ["test-db-apres", "qualite-apres"]) assert.match(gabarit, new RegExp(`^ *# socle-tests:${lieu}$`, "m"), `marqueur ${lieu}`);
  const ci = insererSocleTestsActions(gabarit);
  assert.deepEqual(ecarts(ci), []);
  const testDb = ci.slice(ci.indexOf("\n  test-db:\n"));
  assert.match(testDb, /^ {4}env:\n {6}DATABASE_URL: /m, "la base de test pour tout le job : la couverture compte les suites sur base");
  assert.ok(testDb.indexOf("name: Suites Postgres de l'API (test:db)") < testDb.indexOf("name: Couverture du diff (PR)"));
  const qualite = ci.slice(ci.indexOf("\n  qualite:\n"), ci.indexOf("\n  test-db:\n"));
  assert.ok(qualite.indexOf("pnpm check\n") < qualite.indexOf("name: Rapport de preuves (PR)"));
  assert.ok(qualite.indexOf("name: Rapport de preuves (PR)") < qualite.indexOf("name: Ordre des migrations"));
  assert.throws(() => insererSocleTestsActions(gabarit.replace("# socle-tests:qualite-apres", "")), /marqueur « # socle-tests:qualite-apres » absent/);
  assert.equal(insererSocleTestsActions(gabarit.replace(/\n/g, "\r\n")), ci.replace(/\n/g, "\r\n"));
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

test("la config du socle de la chaîne, où socle-tests insère ses étapes, passe circleci-durcie ; mutation dans son workflow, sur planifie seul ; sans apps/api, ni job ni workflow mutation", async () => {
  const { insererSocleTests } = await import("./pose-du-socle.mjs");
  const { ecarts } = await import(join(RACINE, "skills/chaine/socle-chaine-de-production/references/scripts/verify/circleci-durcie.mjs"));
  const gabarit = readFileSync(join(RACINE, "skills/chaine/socle-chaine-de-production/references/circleci/config.yml"), "utf8");
  for (const lieu of ["jobs", "workflows", "test-db-apres", "qualite-apres"])
    assert.match(gabarit, new RegExp(`^ *# socle-tests:${lieu}$`, "m"), `marqueur ${lieu} du gabarit (A-34)`);
  const config = insererSocleTests(gabarit);
  assert.deepEqual(ecarts(config), [], "circleci-durcie sur la config insérée");
  const workflows = config.slice(config.indexOf("\nworkflows:"));
  const pr = workflows.slice(0, workflows.indexOf("\n  push:"));
  const push = workflows.slice(workflows.indexOf("\n  push:"), workflows.indexOf("\n  mutation:"));
  assert.doesNotMatch(pr + push, /- mutation/, "mutation n'est jamais un check exigé ni joué à un push : absent des workflows pr et push");
  for (const w of [pr, push]) assert.match(w, /when: >-\n {6}pipeline\.parameters\.planifie == "" and\n/, "un passage planifié ne rejoue pas la CI ordinaire");
  assert.match(workflows, /^ {2}mutation:\n {4}when:\n {6}or:\n/m, "le workflow mutation, sur planifie");
  assert.match(config, /^version: 2\.1\n(?:#.*\n|\n)*parameters:\n {2}planifie:\n {4}type: string\n {4}default: ""\n/m, "planifie, paramètre de pipeline du socle de la chaîne");
  assert.match(config, /^ {2}mutation:\n {4}executor:\n/m);
  const testDb = config.slice(config.indexOf("\n  test-db:\n"), config.indexOf("\n  pr-titre:"));
  assert.match(testDb, /- checkout:\n {10}method: full\n/, "la couverture du diff lit l'historique");
  assert.doesNotMatch(testDb, /- checkout\n/);
  assert.ok(testDb.indexOf("name: Suites Postgres de l'API (test:db)") < testDb.indexOf("name: Couverture du diff (PR)"), "la couverture après test:db");
  const qualite = config.slice(config.indexOf("\n  qualite:\n"), config.indexOf("\n  test-db:\n"));
  assert.ok(qualite.indexOf("pnpm check\n") < qualite.indexOf("name: Rapport de preuves (PR)"), "les preuves après pnpm check");
  assert.ok(qualite.indexOf("name: Rapport de preuves (PR)") < qualite.indexOf("name: Ordre des migrations"), "avant l'ordre des migrations");
  const sansApi = insererSocleTests(gabarit, { api: false });
  assert.deepEqual(ecarts(sansApi), []);
  assert.doesNotMatch(sansApi, /^ {2}mutation:|- mutation:/m, "sans apps/api : ni job ni workflow mutation");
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
  assert.ok(sansFin.endsWith("# socle-tests:workflows"), "le marqueur des workflows est la dernière ligne du gabarit");
  assert.match(insererSocleTests(sansFin), /requires: \[perimetre\]\n {2}# socle-tests:workflows$/);
  const fragments = (f) => readFileSync(join(RACINE, "skills/monorepo/socle-tests/references/circleci", f), "utf8");
  const enCrlf = insererSocleTests(gabarit, { lireFragment: (f) => fragments(f).replace(/\n/g, "\r\n") });
  const sansFinDeLigne = insererSocleTests(gabarit, { lireFragment: (f) => fragments(f).replace(/\n+$/, "") });
  assert.equal(enCrlf, config, "fragment en CRLF : inséré en LF");
  assert.equal(sansFinDeLigne, config, "fragment sans fin de ligne : une fin de ligne avant le marqueur");
});
