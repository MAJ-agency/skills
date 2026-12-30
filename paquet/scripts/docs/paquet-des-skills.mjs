// Le module que `scripts/verify/tickets.mjs` charge quand il est joué depuis le paquet (spec
// tickets-et-documentation-dans-le-paquet, A-32) : le seul fichier de `paquet/scripts/` qui n'est pas une copie. Son
// modèle est `paquet-des-skills.mjs` du skill tickets. Ici le calcul des preuves est celui du paquet, et la grille celle
// du projet de `PROJET_RACINE`.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Le même repli que `tickets.mjs` : sans `PROJET_RACINE`, le dossier qui porte `scripts/`.
const projetCourant = () => process.env.PROJET_RACINE ?? fileURLToPath(new URL('../..', import.meta.url));

export class ReglageMalForme extends Error {}

/** Le dossier du réglage, `null` sans réglage. Un contrat absent ou qui n'est pas du JSON : `null`, d'autres le disent. */
export function dossierDuReglage(projet = projetCourant()) {
  let contrat;
  try {
    contrat = JSON.parse(readFileSync(join(projet, '.claude/chaine.json'), 'utf8'));
  } catch {
    return null;
  }
  const paquet = contrat?.paquet;
  if (paquet === undefined) return null;
  const dossier = paquet?.dossier;
  if (paquet === null || typeof paquet !== 'object' || Object.keys(paquet).some((k) => k !== 'dossier') || typeof dossier !== 'string' || !/^[A-Za-z0-9_][A-Za-z0-9._-]*$/.test(dossier))
    throw new ReglageMalForme(`.claude/chaine.json : \`paquet\` illisible (${JSON.stringify(paquet)}) ; attendu { "dossier": "<nom d'un dossier de la racine>" }`);
  return dossier;
}

/** Le calcul des preuves de ce paquet. Le réglage ne choisit rien ici, mais mal formé il reste refusé. */
export async function importerLePaquet() {
  const projet = projetCourant();
  dossierDuReglage(projet);
  const preuves = await import('../../preuves.mjs');
  // `tickets.mjs` passe à `lireGrille` le dossier qui porte ses scripts : dans le paquet, ce n'est pas le projet.
  return { ...preuves, lireGrille: () => preuves.lireGrille(projet) };
}

/** `tickets.mjs` ne l'appelle que si le paquet manque. */
export function commandeDInstallation() {
  return null;
}
