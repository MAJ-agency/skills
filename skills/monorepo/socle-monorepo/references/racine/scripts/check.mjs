#!/usr/bin/env node
// `pnpm check` — la porte de qualité unique : jouée par le hook pre-push, rejouée
// à l'identique par le job CI « qualite ». Les étapes vont de la moins chère à la
// plus chère, et chaque échec dit QUOI faire — c'est ce message que lit l'agent.
//
// Critère de découpe : le besoin d'infrastructure, pas la nature de l'étape. Tout
// ce qui tourne sans base ni service est ici ; `*.db.spec.ts` (script test:db)
// tourne en CI avec Postgres. Voir docs/methode/pare-feu-ci.md.
//
// Mode documentation seule (CHECK_DOC_SEULE=1, posé par la CI quand le diff ne touche que de la
// documentation, d'après la liste blanche de scripts/chemins-documentation.json) : seules les étapes
// nommées par sa clé `etapes` tournent, celles qui lisent la documentation. Une liste absente ou
// illisible joue tout. Le hook pre-push, lui, joue toujours tout.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";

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

function documentationSteps() {
  try {
    const list = JSON.parse(
      readFileSync(new URL("./chemins-documentation.json", import.meta.url), "utf8"),
    );
    return Array.isArray(list.etapes) ? new Set(list.etapes) : null;
  } catch {
    return null;
  }
}
const docOnly = process.env.CHECK_DOC_SEULE === "1";
const docSteps = docOnly ? documentationSteps() : null;
const selected = docSteps ? steps.filter(([name]) => docSteps.has(name)) : steps;
if (docOnly)
  console.log(
    docSteps
      ? `check — documentation seule : ${selected.map(([name]) => name).join(", ")}.`
      : "check — documentation seule demandée, mais scripts/chemins-documentation.json illisible : toutes les étapes.",
  );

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
