#!/usr/bin/env node
/**
 * Le pivot des règles d'un projet, que l'étape 1 du skill `criticite` lit avant tout classement : le schéma
 * strict (`criticality` en bloc, `level`, `by` et `reason`, puis `cases` et `notApplicableFamilies`) ne s'écrit qu'au pivot 3.
 *
 * Ordre de lecture, depuis la racine du projet :
 * 1. le contrat `.claude/chaine.json`, clé `regles.schema` : présente, elle décide seule, même si un index
 *    Anchorpost dit autre chose (un projet qui retire l'outil Anchorpost garde ainsi le format et le skill) ;
 * 2. sinon, l'index commis d'Anchorpost `anchorpost/anchorpost.json`, champ `schema` (rétrocompatibilité) ;
 * 3. sinon, pas au pivot 3 : `absent`.
 * La valeur s'écrit en entier (`3`) ou en chaîne de chiffres (`"3"`, la forme de l'index). Un contrat ou un
 * index qui n'est pas du JSON, une clé `regles` qui n'est pas un objet, ou un `regles.schema` d'une autre
 * forme est refusé : rien ne se devine.
 *
 * Usage : node <dossier du skill>/scripts/pivot-regles.mjs   (depuis la racine du projet)
 * Sortie standard : la valeur lue (`3`, `2`…) ou `absent`, seule sur sa ligne ; sortie d'erreur : où elle a
 * été lue. Sorties : 0 · 2 contrat ou index illisible, usage.
 */
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

export const CONTRAT = ".claude/chaine.json";
export const INDEX = "anchorpost/anchorpost.json";

function lireJson(racine, chemin) {
  try {
    return JSON.parse(readFileSync(join(racine, chemin), "utf8"));
  } catch (e) {
    throw new Error(`${chemin} illisible : ${e.message.split("\n")[0]}`);
  }
}

/** Une valeur de schéma lisible : un entier positif, ou une chaîne de chiffres. Sinon `null`. */
function valeur(v) {
  if (Number.isInteger(v) && v > 0) return String(v);
  if (typeof v === "string" && /^[1-9][0-9]*$/.test(v)) return v;
  return null;
}

/**
 * Le pivot des règles du projet dont `racine` est la racine.
 * Rend `{ schema, source }` : `schema` est la valeur lue (`"3"`…) ou `null` ; `source` vaut `contrat`,
 * `index` ou `aucune`. Lève une erreur sur un contrat ou un index illisible.
 */
export function pivotDesRegles(racine) {
  if (existsSync(join(racine, CONTRAT))) {
    const contrat = lireJson(racine, CONTRAT);
    if (contrat !== null && typeof contrat === "object" && Object.hasOwn(contrat, "regles")) {
      const regles = contrat.regles;
      if (regles === null || typeof regles !== "object" || Array.isArray(regles))
        throw new Error(`${CONTRAT} : la clé \`regles\` n'est pas un objet`);
      if (Object.hasOwn(regles, "schema")) {
        const schema = valeur(regles.schema);
        if (schema === null) throw new Error(`${CONTRAT} : \`regles.schema\` illisible (${JSON.stringify(regles.schema)}) : un entier, 3 au pivot 3`);
        return { schema, source: "contrat" };
      }
    }
  }
  if (existsSync(join(racine, INDEX))) {
    const index = lireJson(racine, INDEX);
    const schema = index !== null && typeof index === "object" ? valeur(index.schema) : null;
    return { schema, source: "index" };
  }
  return { schema: null, source: "aucune" };
}

/** Vrai si le projet est au pivot 3. */
export const auPivot3 = (racine) => pivotDesRegles(racine).schema === "3";

const LIEU = {
  contrat: `lu dans ${CONTRAT}, clé regles.schema`,
  index: `lu dans l'index ${INDEX}, champ schema (le contrat ${CONTRAT} ne porte pas regles.schema)`,
  aucune: `ni regles.schema dans ${CONTRAT}, ni index ${INDEX}`,
};

const principal = (() => {
  try {
    return realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1]);
  } catch {
    return false;
  }
})();
if (principal) {
  if (process.argv.length > 2) {
    console.error("usage : node pivot-regles.mjs   (depuis la racine du projet)");
    process.exit(2);
  }
  try {
    const { schema, source } = pivotDesRegles(process.cwd());
    process.stdout.write(`${schema ?? "absent"}\n`);
    console.error(`pivot-regles : ${LIEU[source]}`);
  } catch (e) {
    console.error(`pivot-regles : ${e.message}`);
    process.exit(2);
  }
}
