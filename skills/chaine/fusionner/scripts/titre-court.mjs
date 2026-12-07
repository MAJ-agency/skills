#!/usr/bin/env node
// Titre d'une livraison de sujet raccourci par le capitaine (`passer.sh`) : `<titre> (#<n>)`, le sujet du commit de
// merge, tient en 120 caractères. Le préfixe Conventional Commits (`type(scope)!: `) est gardé ; le reste est coupé
// au dernier blanc qui tient, puis terminé par « … ». Un titre qui tient déjà est rendu tel quel.
// Usage : node titre-court.mjs <titre> <numéro>   Sortie 0, le titre sur la sortie standard ; 2 usage.
import { fileURLToPath } from 'node:url';

export const LIMITE = 120;

/** Le titre raccourci pour que `<titre> (#<n>)` tienne en `LIMITE` caractères (comptés en points de code). */
export function titreCourt(titre, numero) {
  const place = LIMITE - [...` (#${numero})`].length;
  const car = [...titre.trim()];
  if (car.length <= place) return car.join('');
  const prefixe = /^[a-z]+(?:\([^)]*\))?!?: /.exec(titre.trim())?.[0] ?? '';
  const reste = car.slice([...prefixe].length);
  const dispo = place - [...prefixe].length - 1; // 1 : « … »
  let coupe = reste.slice(0, Math.max(dispo, 0));
  const blanc = coupe.lastIndexOf(' ');
  if (blanc > dispo / 2) coupe = coupe.slice(0, blanc);
  return `${prefixe}${coupe.join('').trimEnd()}…`;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const [titre, numero] = process.argv.slice(2);
  if (!titre || !/^[1-9][0-9]*$/.test(numero ?? '')) {
    console.error('usage : node titre-court.mjs <titre> <numéro de PR>');
    process.exit(2);
  }
  console.log(titreCourt(titre, numero));
}
