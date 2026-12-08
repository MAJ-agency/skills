// Relance de CircleCI à la sortie du brouillon, organisation OAuth (décision du produit du 2026-12-08, P-79, cas (b)) :
// le workflow `relancer-circleci.yml` du socle de la chaîne. Ce n'est pas une CI : il appelle l'API de CircleCI avec le
// secret du dépôt `CIRCLECI_TOKEN`, que l'admin crée et qu'aucune session ne reçoit. Ce banc le lit : son déclencheur,
// ses permissions, l'épinglage de ses actions, la garde contre les fourches, l'absence d'expression dans un `run:`, le
// gate `actions-durcie` ; et la pose CircleCI le pose, la pose GitHub Actions non. Aucun jeton côté session.
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { CI, RACINE } from "./pose-du-socle.mjs";

const SOURCE = "skills/chaine/socle-chaine-de-production/references/ci/relancer-circleci.yml";
const DESTINATION = ".github/workflows/relancer-circleci.yml";
const lire = (f) => readFileSync(join(RACINE, f), "utf8");
const sansCommentaires = (t) => t.replace(/^\s*#.*$/gm, "");

test("relancer-circleci.yml : déclenché par la seule sortie du brouillon d'une PR, permissions vides, concurrence par PR, jamais sur une fourche", () => {
  const w = sansCommentaires(lire(SOURCE));
  assert.match(w, /^on:\n {2}pull_request:\n {4}types: \[ready_for_review\]\n(?! )/m, "seul déclencheur : pull_request, type ready_for_review");
  assert.doesNotMatch(w, /pull_request_target|workflow_dispatch|\bpush:/, "aucun autre déclencheur");
  assert.match(w, /^permissions: \{\}$/m, "permissions vides au niveau du workflow");
  assert.doesNotMatch(w, /:\s*write\b|write-all/, "aucune permission en écriture");
  assert.match(w, /^concurrency:\n {2}group: relancer-circleci-\$\{\{ github\.event\.pull_request\.number \}\}\n {2}cancel-in-progress: true$/m);
  assert.match(w, /^ {4}if: github\.event\.pull_request\.head\.repo\.full_name == github\.repository$/m, "une fourche ne le déclenche pas");
});

test("relancer-circleci.yml : aucune action non épinglée, aucune expression dans un run:, le secret et les valeurs de l'événement par env:, le jeton jamais en argument ; le gate actions-durcie le passe", async () => {
  const w = lire(SOURCE);
  const code = sansCommentaires(w);
  for (const uses of code.matchAll(/^\s*-?\s*uses:\s*(\S+)/gm)) assert.match(uses[1], /@[0-9a-f]{40}$/, `action non épinglée : ${uses[1]}`);
  // Le bloc `run:` entier, jusqu'à la fin du fichier (dernière étape) : aucune expression `${{ … }}`.
  const run = code.slice(code.indexOf("run: |"));
  assert.ok(run.length > 10, "une étape run:");
  assert.doesNotMatch(run, /\$\{\{/, "aucune expression dans le run:");
  assert.match(code, /^ {10}CIRCLECI_TOKEN: \$\{\{ secrets\.CIRCLECI_TOKEN \}\}$/m, "le secret du dépôt, par env:");
  assert.match(code, /^ {10}BRANCHE: \$\{\{ github\.event\.pull_request\.head\.ref \}\}$/m, "la tête de la PR, par env:");
  assert.match(run, /https:\/\/circleci\.com\/api\/v2\/project\/gh\/\$DEPOT\/pipeline/, "l'API v2 de CircleCI, projet gh/<org>/<dépôt>");
  assert.match(run, /--arg b "\$BRANCHE" '\{branch: \$b\}'/, "branch = la tête de la PR");
  assert.match(run, /-H @<\(printf 'Circle-Token: %s\\n' "\$CIRCLECI_TOKEN"\)/, "le jeton dans l'en-tête Circle-Token, lu sur un descripteur");
  // La commande curl, lignes de suite comprises : le jeton n'y paraît que dans l'en-tête lu sur un descripteur.
  const curl = /curl [\s\S]*?[^\\]\n/.exec(run)?.[0] ?? "";
  assert.ok(curl.includes("--data"), "la commande curl entière");
  assert.doesNotMatch(curl.replace(/@<\(printf 'Circle-Token: %s\\n' "\$CIRCLECI_TOKEN"\)/, ""), /CIRCLECI_TOKEN/, "le jeton n'est jamais un argument de curl");
  assert.doesNotMatch(code, /git (commit|push|merge)\b/, "jamais un commit pour relancer");
  const { ecarts } = await import(join(RACINE, "skills/chaine/socle-chaine-de-production/references/scripts/verify/actions-durcie.mjs"));
  assert.deepEqual(ecarts(w), [], "gate actions-durcie");
});

test("la pose CircleCI pose relancer-circleci.yml et le gate actions-durcie ; la pose GitHub Actions ne pose pas le workflow de relance", () => {
  const destinations = (ci) => CI[ci].fichiers.map(([, d]) => d);
  assert.ok(destinations("circleci").includes(DESTINATION), "posé sous CircleCI");
  assert.ok(!destinations("actions").includes(DESTINATION), "jamais sous GitHub Actions");
  assert.ok(!CI.circleci.gates.includes("actions-durcie") && !CI.actions.gates.includes("actions-durcie"), "actions-durcie n'est propre à aucune CI : posé avec les deux");
  const etape6 = lire("skills/chaine/socle-chaine-de-production/SKILL.md");
  assert.ok(etape6.includes("`references/ci/relancer-circleci.yml` → `.github/workflows/relancer-circleci.yml`"), "l'étape 6 du socle le pose sous CircleCI");
});

test("aucun jeton CircleCI côté session : ni script de relance dans la chaîne, ni CIRCLECI_TOKEN dans les skills hors du workflow, de la recette de l'admin, de l'ADR de la CI et du CONTENU du socle", () => {
  const fichiers = [];
  const parcourir = (d) => {
    for (const nom of readdirSync(join(RACINE, d))) {
      const f = `${d}/${nom}`;
      if (statSync(join(RACINE, f)).isDirectory()) parcourir(f);
      else fichiers.push(f);
    }
  };
  parcourir("skills");
  assert.ok(!fichiers.some((f) => f.endsWith("relancer-ci.sh")), "plus de relancer-ci.sh");
  const permis = [SOURCE, "skills/chaine/socle-chaine-de-production/references/admin.md", "skills/chaine/socle-chaine-de-production/references/adr/ADR_ALL_ARC-N-ci-sur-circleci.md", "skills/chaine/socle-chaine-de-production/references/CONTENU.md"];
  const fautifs = fichiers.filter((f) => !permis.includes(f) && /\.(md|sh|mjs|yml|json)$/.test(f) && lire(f).includes("CIRCLECI_TOKEN"));
  assert.deepEqual(fautifs, [], "CIRCLECI_TOKEN nommé hors du workflow, de la recette et de l'ADR");
});
