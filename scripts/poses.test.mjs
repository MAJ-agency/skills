// Les bancs que les étapes `poser` copient à plat sous `scripts/chaine/` d'un projet tournent hors du
// plugin : aucun ne lit l'arbre du plugin sans repli. Les sources se lisent dans les dossiers des
// skills posés, pas dans une liste recopiée : un script ajouté à l'un d'eux est posé ici aussi.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { sautesAttendus } from "./sautes-admis.mjs";
import { CONFIG_CIRCLECI, declarerLesBancs, insererSocleTests, poserLaChaineSeule } from "./pose-du-socle.mjs";
import * as documentationSeule from "../skills/monorepo/documentation-seule/references/scripts/verify/documentation-seule.mjs";
import { environnementAvecTemoin, lecturesNonDeclarees, lireLeReleve } from "../skills/monorepo/documentation-seule/references/scripts/verify/jouer-les-bancs.mjs";
import { lierLePaquet } from "../skills/chaine/tickets/references/scripts/docs/depot-jouet.mjs";
import { environnementDeBanc } from "../skills/chaine/sujet/scripts/depot-jouet.mjs";
import { availableParallelism } from "node:os";
import { readFileSync } from "node:fs";
import { lirePart, VARIABLE_PART } from "./bancs.mjs";
import { aDesSousTests, choisir, conclure, lancer, nomsDesTests, PLAFOND, RAPPORTEUR, travaux } from "./tranches.mjs";

const RACINE = fileURLToPath(new URL("..", import.meta.url));
// [dossier source dans le plugin, dossier de destination dans le projet]
const POSES = [
  ["skills/chaine/fusionner/scripts", "scripts/chaine"],
  ["skills/chaine/sujet/scripts", "scripts/chaine"],
  ["skills/chaine/revue-adversariale/scripts", "scripts/chaine"],
  ["skills/chaine/revue-de-ticket/scripts", "scripts/chaine"],
  ["skills/monorepo/socle-monorepo/references/scripts/docs", "scripts/docs"],
  ["skills/chaine/tickets/references/scripts/docs", "scripts/docs"],
  ["skills/chaine/tickets/references/scripts/verify", "scripts/verify"],
];
// Fichiers posés un à un, et non par dossier : de `references/scripts/github/`, le socle de la chaîne ne pose que
// le check `PR titre`, avec son banc (étape 4 ter) ; `develop.sh` part seul, sans son banc (étape 9). Le check lit ses
// entrées sous CircleCI par `scripts/ci/perimetre.mjs` (étape 6), et son banc lit le job `pr-titre` de la config posée,
// où `socle-tests` a inséré ses étapes (`insererSocleTests`), comme dans un projet réel. La pose ne porte qu'une CI :
// ce projet est sous CircleCI ; les bancs posés sous GitHub Actions se jouent dans `references-posees.test.mjs`.
const SOCLE_GITHUB = "skills/chaine/socle-chaine-de-production/references/scripts/github";
const SOCLE_CI = "skills/chaine/socle-chaine-de-production/references/scripts/ci";
const FICHIERS_POSES = [
  [`${SOCLE_GITHUB}/pr-titre.mjs`, "scripts/github/pr-titre.mjs"],
  [`${SOCLE_GITHUB}/pr-titre.test.mjs`, "scripts/github/pr-titre.test.mjs"],
  [`${SOCLE_CI}/perimetre.mjs`, "scripts/ci/perimetre.mjs"],
  // Le classement que `perimetre.mjs` prend dans le module du skill `documentation-seule` (posé par `socle-monorepo`).
  ["skills/monorepo/documentation-seule/references/scripts/verify/documentation-seule.mjs", "scripts/verify/documentation-seule.mjs"],
  ["skills/chaine/socle-chaine-de-production/references/circleci/config.yml", ".circleci/config.yml"],
];
// Fichiers de la racine du projet que les bancs posés lisent (socle-monorepo, TABLE-RACINE.md).
const RACINE_PROJET = [
  ["skills/monorepo/socle-monorepo/references/racine/commitlint.config.mjs", "commitlint.config.mjs"],
  // Le pre-push du socle, que `sujet-clore.test.mjs` joue devant une suppression de branche.
  ["skills/monorepo/socle-monorepo/references/husky/pre-push", ".husky/pre-push"],
];
// Le pre-commit d'un projet n'est pas le gabarit, et le dépôt jouet ne peut pas le faire tourner (il appelle
// les scripts et les dépendances du projet) : celui du garde refuse tout, un banc posé qui le joue tombe.
const PRE_COMMIT_PROJET = `#!/bin/sh
echo "pre-commit du projet : un banc posé ne le joue pas" >&2
exit 1
`;
// Sans les GIT_* hérités (sous un hook git, ils visent le vrai dépôt) ni NODE_TEST_CONTEXT : avec lui, le
// `node --test` enfant rend ses résultats au parent au lieu de les jouer et de sortir non nul.
// Plancher du nombre de tests que l'enfant joue (plus de 170 à l'écriture) : sous lui, le garde ne jouait rien.
const PLANCHER = 150;
// Une tranche : au plus TAILLE noms distincts (fusionner.test.mjs : 91 noms lus, dix tranches et un reste, où tournent
// ses tests écrits en boucle) ; PARALLELE tranches à la fois, comme `node --test` joue ses fichiers.
const TAILLE = 10;
const PARALLELE = Math.max(2, availableParallelism() - 1);
const env = () => environnementDeBanc();
// La part à jouer (`node scripts/bancs.mjs jouer poses --part <i>/2`), ou `null` : tout joue. Mal écrite, le banc est rouge.
const PART = lirePart(process.env[VARIABLE_PART]);

// Ticket 64 : le délai du test est le plafond de `tranches.mjs` (garde contre un blocage, pas une assertion). Chaque
// travail a sa borne, qui suit son poids, et est tué par son groupe de processus. Le bilan (part du plafond, pire cas, trois
// marges les plus courtes) est rendu par `t.diagnostic`, en vert comme en rouge ; atteindre le plafond rougit.
test("les bancs posés à plat sous scripts/chaine/ tournent hors du plugin", { timeout: PLAFOND + 60_000 }, async (t) => {
  const projet = mkdtempSync(join(tmpdir(), "poses-"));
  const dossierDuReleve = mkdtempSync(join(tmpdir(), "poses-releve-"));
  try {
    const poses = new Map();
    const poser = (source, destination) => {
      assert.ok(!poses.has(destination), `${destination} posé deux fois : ${poses.get(destination)} et ${source}`);
      poses.set(destination, source);
      mkdirSync(join(projet, destination, ".."), { recursive: true });
      copyFileSync(join(RACINE, source), join(projet, destination));
      if (/\.sh$|pre-(commit|push)$/.test(destination)) chmodSync(join(projet, destination), 0o755);
    };
    for (const [dossier, vers] of POSES)
      for (const nom of readdirSync(join(RACINE, dossier))) poser(`${dossier}/${nom}`, `${vers}/${nom}`);
    for (const [source, destination] of [...FICHIERS_POSES, ...RACINE_PROJET]) poser(source, destination);
    // La config posée porte ce que `socle-tests` y insère ; ce projet n'a pas `apps/api/` : ni job ni workflow `mutation`.
    writeFileSync(join(projet, CONFIG_CIRCLECI), insererSocleTests(readFileSync(join(projet, CONFIG_CIRCLECI), "utf8"), { api: false }));
    mkdirSync(join(projet, ".husky"), { recursive: true });
    writeFileSync(join(projet, ".husky/pre-commit"), PRE_COMMIT_PROJET, { mode: 0o755 });
    // Le paquet que le projet installe (skill `tickets`, étape 1) : `contexte-ticket.test.mjs` le lit.
    lierLePaquet(projet);
    // Les bancs posés à plat dans scripts/chaine/ et scripts/github/ (socle de la chaîne : PR titre).
    const bancs = ["scripts/chaine", "scripts/github"].flatMap((dossier) =>
      readdirSync(join(projet, dossier))
        .filter((n) => n.endsWith(".test.mjs"))
        .sort()
        .map((n) => join(dossier, n)));
    // Ticket 62 : `node --test` joue les tests d'un fichier l'un après l'autre, et `fusionner.test.mjs` (322 s sur 324
    // pour tous les bancs) fixait seul la durée de ce test. Chaque banc se joue en tranches d'au plus TAILLE noms
    // distincts, chacune par son processus, PARALLELE à la fois, les travaux les plus lourds d'abord ; la couverture prouve que
    // chaque test de premier niveau a tourné exactement une fois, ceux que la lecture des noms ne reconnaît pas compris
    // (tranche de reste). Un banc qui écrit des sous-tests se joue entier.
    // Sous `scripts/`, comme tout ce que lit un processus de banc : le témoin refuserait un fichier de la racine.
    writeFileSync(join(projet, "scripts/rapporteur-tranches.mjs"), RAPPORTEUR);
    // La liste posée pour `check:bancs`, et le témoin de `jouer-les-bancs.mjs` préchargé dans chaque tranche.
    declarerLesBancs(projet);
    const chemins = documentationSeule.lireChemins(projet);
    assert.ok(documentationSeule.horsDocumentationDesBancs(chemins), "l'entrée check:bancs et sa clé horsDocumentation : sans elles, aucun témoin");
    const releve = join(dossierDuReleve, "releve.jsonl");
    const envAvecTemoin = environnementAvecTemoin(env(), { racine: projet, releve });
    const parBanc = bancs.flatMap((banc) => {
      const source = readFileSync(join(projet, banc), "utf8");
      return travaux(banc, nomsDesTests(source), TAILLE, { entier: aDesSousTests(source), source });
    });
    // En CI, chaque part joue ses travaux sur sa machine (`choisir`) ; elle prouve ceux-là, et eux seuls.
    const { liste, plancher, admis } = choisir(parBanc, PART, { plancher: PLANCHER, admis: sautesAttendus(bancs) });
    const jouer = async (travail, i) => {
      const rapport = join(projet, `rapport-${i}.jsonl`);
      const args = ["--test", "--test-reporter=spec", "--test-reporter-destination=stdout", "--test-reporter=./scripts/rapporteur-tranches.mjs", `--test-reporter-destination=${rapport}`, ...travail.args];
      const promesse = lancer(args, { cwd: projet, env: envAvecTemoin, borne: travail.borne });
      enCours.add(promesse);
      const r = await promesse;
      enCours.delete(promesse);
      let noms = [];
      let sautes = [];
      try {
        const lignes = readFileSync(rapport, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));
        noms = lignes.filter((l) => "nom" in l).map((l) => l.nom);
        sautes = lignes.filter((l) => "saute" in l);
      } catch {}
      return { ...r, t: travail, noms, sautes };
    };
    const resultats = new Array(liste.length);
    const enCours = new Set();
    let suivant = 0;
    let depasse = false;
    const debut = Date.now();
    const garde = setTimeout(() => {
      depasse = true;
      for (const p of enCours) p.arreter();
    }, PLAFOND);
    try {
      await Promise.all(
        Array.from({ length: Math.min(PARALLELE, liste.length) }, async () => {
          while (suivant < liste.length && !depasse) {
            const i = suivant++;
            resultats[i] = await jouer(liste[i], i);
          }
        }),
      );
    } finally {
      clearTimeout(garde);
      for (const p of enCours) p.arreter();
    }
    // Un travail arrêté par la garde est un travail non joué : il compte parmi les non joués, pas parmi les résultats.
    const rendus = resultats.map((r) => (depasse && r?.arrete ? undefined : r));
    const { diagnostics, fautes } = conclure(liste, rendus, { parallele: PARALLELE, duree: Date.now() - debut, depasse, plancher, admis });
    if (PART) t.diagnostic(`part ${PART.i}/${PART.n} : ${liste.length} travaux sur ${parBanc.length}`);
    for (const ligne of diagnostics) t.diagnostic(ligne);
    assert.deepEqual(fautes, [], "les bancs posés tournent hors du plugin, chaque test exactement une fois");
    assert.deepEqual(lecturesNonDeclarees(lireLeReleve(releve), chemins, documentationSeule), [], "la liste posée pour check:bancs couvre ce que lisent les bancs posés");
  } finally {
    rmSync(projet, { recursive: true, force: true });
    rmSync(dossierDuReleve, { recursive: true, force: true });
  }
});

// Spec `documentation-seule`, règle 7 et A-15 : chaque étape qu'une pose insère dans `scripts/check.mjs` et chaque contrôle
// qu'elle ajoute au pre-push a sa déclaration dans `scripts/chemins-documentation.json` ; `check:documentation-seule`
// passe sur le dépôt posé, sous chaque CI, avec la chaîne seule puis avec `socle-tests` et Anchorpost. En parts, la part 1 les joue.
const HORS_DE_LA_PART = PART && PART.i !== 1 ? "joué par la part 1" : false;
for (const ci of ["circleci", "actions"])
  for (const options of [{}, { tests: true, anchorpost: true }])
    test(`les étapes insérées par la pose ont leur déclaration (${ci}${options.tests ? ", socle-tests, Anchorpost" : ", chaîne seule"})`, { skip: HORS_DE_LA_PART }, () => {
      const projet = join(mkdtempSync(join(tmpdir(), "poses-declarees-")), "projet");
      try {
        poserLaChaineSeule(projet, { ci, ...options });
        const r = spawnSync(process.execPath, ["scripts/verify/documentation-seule.mjs", "--verifier"], { cwd: projet, env: env(), encoding: "utf8" });
        assert.equal(r.status, 0, r.stdout + r.stderr);
        const declares = JSON.parse(readFileSync(join(projet, "scripts/chemins-documentation.json"), "utf8")).controles.map((c) => c.nom);
        const attendus = ["check:tickets", "check:bancs", "check:settings", "check:index-fusion", "check:actions", "check:perimetre", ...(ci === "circleci" ? ["check:circleci"] : []), ...(options.tests ? ["check:tests-creux", "check:coverage", "check:preuves", "check:anchorpost"] : [])];
        for (const nom of attendus) assert.ok(declares.includes(nom), nom);
        // Ticket 15 de strategie-de-ci : la commande de `check:bancs`, ses deux fichiers et sa liste.
        const commande = JSON.parse(readFileSync(join(projet, "package.json"), "utf8")).scripts["check:bancs"];
        assert.match(commande, /^node scripts\/verify\/jouer-les-bancs\.mjs scripts\/docs\/\*\.test\.mjs .*scripts\/ci\/\*\.test\.mjs$/);
        for (const f of ["jouer-les-bancs.mjs", "jouer-les-bancs-temoin.cjs"]) assert.ok(existsSync(join(projet, "scripts/verify", f)), f);
        const hors = documentationSeule.horsDocumentationDesBancs(documentationSeule.lireChemins(projet));
        assert.ok(hors?.includes("scripts/"), "la liste horsDocumentation posée");
      } finally {
        rmSync(join(projet, ".."), { recursive: true, force: true });
      }
    });
