#!/usr/bin/env node
// `pnpm check` — la porte de qualité unique : jouée par le hook pre-push, rejouée
// à l'identique par le job CI « qualite ». Les étapes vont de la moins chère à la
// plus chère, et chaque échec dit QUOI faire — c'est ce message que lit l'agent.
//
// Critère de découpe : le besoin d'infrastructure, pas la nature de l'étape. Tout
// ce qui tourne sans base ni service est ici ; `*.db.spec.ts` (script test:db)
// tourne en CI avec Postgres. Voir docs/methode/pare-feu-ci.md.
//
// Mode documentation seule (CHECK_DOC_SEULE=1, posé par le hook pre-push et par la CI quand le diff ne touche que de la
// documentation) : seules les étapes que ce diff peut faire échouer tournent. scripts/verify/documentation-seule.mjs
// décide, d'après les déclarations de scripts/chemins-documentation.json et le diff depuis $CHECK_BASE (sinon
// origin/develop, sinon origin/main) ; une étape non déclarée, une liste illisible ou un module absent font tout jouer.
// Une liste à l'ancienne forme (clé `etapes`, sans `controles`) garde son sens : seules ses étapes tournent.
// L'étape `check:bancs`, si elle est posée, se lance comme les autres : sa commande, scripts/verify/jouer-les-bancs.mjs,
// saute elle-même les tests des scripts installés quand le diff depuis $CHECK_BASE ne touche rien de ce qu'ils lisent.
// Comment déclarer une étape : .claude/rules/documentation-seule.md.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const steps = [
  [
    "build",
    "turbo run build",
    "une brique ne compile pas : lire l'erreur TypeScript ou Next/Metro au-dessus.",
  ],
  [
    "lint",
    "eslint .",
    "une règle ESLint est violée — souvent une frontière d'architecture : le message cite le CLAUDE.md qui la fonde.",
  ],
  [
    "check:contexte",
    "pnpm check:contexte",
    "ce que lisent les agents est faux ou trop long : CLAUDE.md ou une règle au-delà de 200 lignes, une règle sans paths:, une référence (chemin, commande, skill, section) qui n'existe pas, un énoncé de règle ou un renvoi dans une entrée du glossaire. Le message nomme le fichier et la ligne.",
  ],
  [
    "check:documentation-seule",
    "pnpm check:documentation-seule",
    "une étape de scripts/check.mjs ou un contrôle du pre-push n'a pas sa déclaration dans scripts/chemins-documentation.json, ou une déclaration ne nomme aucun contrôle : le message dit lequel, .claude/rules/documentation-seule.md dit comment déclarer.",
  ],
  [
    "typecheck",
    "turbo run typecheck",
    "les types ne passent pas : corriger le type, jamais `as` ni `any` pour faire passer.",
  ],
  [
    "test",
    "turbo run test",
    "un test rouge : lire son nom, il porte le comportement (et l'identifiant de règle) attendu.",
  ],
  [
    "check:cycles",
    "turbo run check:cycles",
    "une dépendance circulaire : casser le cycle par un port, pas par un import paresseux.",
  ],
  [
    "check:gates",
    "turbo run check:gates",
    "un gate propre à une brique échoue (check:arch, openapi:check, cliquet de dette, bundle) : son message dit lequel.",
  ],
];

function readDeclarations() {
  try {
    return JSON.parse(
      readFileSync(new URL("./chemins-documentation.json", import.meta.url), "utf8"),
    );
  } catch {
    return null;
  }
}

/** The steps to run on a documentation-only diff, each announced; all of them when nothing allows a decision. */
async function documentationOnlySteps() {
  const declarations = readDeclarations();
  if (declarations && !Array.isArray(declarations.controles)) {
    if (!Array.isArray(declarations.etapes)) {
      console.log(
        "check — documentation seule demandée, mais scripts/chemins-documentation.json illisible : toutes les étapes.",
      );
      return steps;
    }
    const legacy = new Set(declarations.etapes);
    const kept = steps.filter(([name]) => legacy.has(name));
    console.log(`check — documentation seule : ${kept.map(([name]) => name).join(", ")}.`);
    return kept;
  }
  let decision;
  try {
    decision = await import("./verify/documentation-seule.mjs");
  } catch {
    console.log(
      "check — documentation seule demandée, mais scripts/verify/documentation-seule.mjs est absent : toutes les étapes.",
    );
    return steps;
  }
  const root = fileURLToPath(new URL("..", import.meta.url));
  const base = [process.env.CHECK_BASE, "origin/develop", "origin/main"].find(
    (ref) =>
      ref &&
      spawnSync("git", ["rev-parse", "--verify", "--quiet", `${ref}^{commit}`], { cwd: root })
        .status === 0,
  );
  const result = decision.decider({
    branche: decision.branches(root),
    fichiers: decision.lireDiff(root, base),
    chemins: decision.valider(declarations),
    etapes: steps.map(([name]) => name),
  });
  const run = new Set(result.etapes.filter((e) => e.joue).map((e) => e.nom));
  const kept = steps.filter(([name]) => run.has(name));
  console.log(`check — documentation seule, base ${base ?? "introuvable"} : ${result.raison}.`);
  console.log(`  jouées : ${kept.map(([name]) => name).join(", ") || "aucune"}.`);
  for (const e of result.etapes.filter((x) => !x.joue))
    console.log(`  sautée : ${e.nom} — ${e.raison}.`);
  return kept;
}

const selected = process.env.CHECK_DOC_SEULE === "1" ? await documentationOnlySteps() : steps;

const start = Date.now();
for (const [name, command, hint] of selected) {
  console.log(`\n▶ ${name}  (${command})`);
  const r = spawnSync(command, { shell: true, stdio: "inherit" });
  if (r.status !== 0) {
    console.error(
      `\n✗ check — échec à l'étape « ${name} ».\n  ${hint}\n  Relancer seulement cette étape : pnpm ${name}`,
    );
    process.exit(r.status ?? 1);
  }
}
console.log(
  `\n✔ check — ${selected.length} étapes vertes en ${Math.round((Date.now() - start) / 1000)} s.`,
);
