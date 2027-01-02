#!/usr/bin/env node
/**
 * Le contrôle des fiches d'écran, `maj-scripts ecrans` : une ligne `<fichier> : <raison>` par écart. Code 0 sans écart,
 * 1 avec, 2 quand la clé `maquettes` de `.claude/chaine.json` est illisible. Les règles sont dans `ecrans-regles.mjs`.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, realpathSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fichiers } from '../docs/couts.mjs';
import { ContratIllisible, CONTRAT, ecartsDuProjet, fichesSansReglage, lireProjet, lireReglage } from '../docs/ecrans-regles.mjs';

/** Le dépôt tel que `ecrans-regles.mjs` le lit : les fichiers que git connaît, sous la racine du projet. */
function depotDe(racine) {
  const estUnFichier = (chemin) => {
    try {
      return statSync(join(racine, chemin)).isFile();
    } catch {
      return false;
    }
  };
  return {
    estUnFichier,
    fichiers: (...pathspecs) => fichiers(racine, ...pathspecs).filter(estUnFichier),
    octets: (chemin) => readFileSync(join(racine, chemin)),
    lire: (chemin) => readFileSync(join(racine, chemin), 'utf8'),
  };
}

const SANS_CLE = `pas de clé \`maquettes\` dans ${CONTRAT} : la poser, avec \`ecrans\`, \`valideurs\` et \`contextes\``;

/**
 * La trame commune aux commandes des écrans : les arguments, le réglage, le projet sans la clé. `admis` est la liste
 * des arguments admis, ou une fonction qui rend le refus d'une liste d'arguments (`null` : admise). `jouer` reçoit
 * `{ racine, depot, reglage, args, verifier }` (`verifier` : `--verify` est donné) et rend le code de sortie.
 */
export function commande(nom, admis, jouer) {
  const args = process.argv.slice(2);
  const juger = typeof admis === 'function' ? admis : (liste) => {
    const inconnu = liste.find((a) => !admis.includes(a));
    return inconnu === undefined ? null : `argument inconnu « ${inconnu} »`;
  };
  const refus = juger(args);
  if (refus !== null) {
    console.error(`${nom} : ${refus}`);
    return 2;
  }
  try {
    const racine = resolve(process.env.PROJET_RACINE || execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).replace(/\n$/, ''));
    const depot = depotDe(racine);
    const reglage = lireReglage(depot);
    if (reglage) return jouer({ racine, depot, reglage, args, verifier: args.includes('--verify') });
    const fiches = fichesSansReglage(depot);
    if (fiches.length === 0) {
      console.log(`${nom} : pas de clé \`maquettes\` : rien à contrôler`);
      return 0;
    }
    for (const fiche of fiches) console.error(`${fiche} : ${SANS_CLE}`);
    return 1;
  } catch (e) {
    console.error(`${nom} : ${e instanceof ContratIllisible ? e.message : e.stack}`);
    return 2;
  }
}

/** Vrai quand ce fichier est lancé en ligne de commande. */
function estPointEntree() {
  try {
    return realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1]);
  } catch {
    return false;
  }
}

if (estPointEntree()) {
  process.exitCode = commande('ecrans', [], ({ depot, reglage }) => {
    const projet = lireProjet(depot, reglage);
    const ecarts = ecartsDuProjet(projet, reglage);
    for (const e of ecarts) console.error(e);
    if (ecarts.length) {
      console.error(`ecrans : ${ecarts.length} écart(s)`);
      return 1;
    }
    console.log(`ecrans : ${projet.fiches.length} fiche(s), aucun écart`);
    return 0;
  });
}
