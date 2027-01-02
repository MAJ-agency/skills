#!/usr/bin/env node
/**
 * L'index inverse des écrans, `maj-scripts index-ecrans [--verify]` : `docs/design/ecrans/index.md` rend, pour chaque
 * écran, son état et les règles, specs, tickets et parcours qui le citent.
 *   --verify : n'écrit rien, sort en 1 si l'index n'est pas à jour.
 * Une fiche illisible arrête la commande en 1 sans rien écrire ; les autres écarts sont au contrôle (`ecrans`).
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { commande } from '../verify/ecrans.mjs';
import { ecartsBloquants, INDEX, indexEnMarkdown, lireProjet } from './ecrans-regles.mjs';

process.exitCode = commande('index-ecrans', ['--verify'], ({ racine, depot, reglage, verifier }) => {
  const projet = lireProjet(depot, reglage);
  const bloquants = ecartsBloquants(projet);
  if (bloquants.length) {
    for (const e of bloquants) console.error(e);
    console.error(`index-ecrans : ${bloquants.length} écart(s), ${INDEX} laissé tel quel`);
    return 1;
  }
  const attendu = indexEnMarkdown(projet);
  const cible = join(racine, INDEX);
  if (verifier) {
    if ((existsSync(cible) ? readFileSync(cible, 'utf8') : null) !== attendu) {
      console.error(`index-ecrans : ${INDEX} n'est pas à jour — maj-scripts index-ecrans`);
      return 1;
    }
    console.log(`index-ecrans : ${INDEX} à jour`);
    return 0;
  }
  mkdirSync(dirname(cible), { recursive: true });
  writeFileSync(cible, attendu);
  console.log(`index-ecrans : ${INDEX} écrit (${projet.fiches.length} fiche(s))`);
  return 0;
});
