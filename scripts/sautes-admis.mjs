// Les seuls tests qu'un banc posé saute, chacun avec sa raison (ticket 117, A-266) : un autre saut est un banc qui ne se
// juge plus une fois posé. `banc` est le chemin du banc dans le projet. La liste est lue par les deux gardes qui jouent
// des bancs posés (`poses.test.mjs`, `references-posees.test.mjs`) : le même saut n'est écrit qu'une fois, avec une raison.
// Elle tient les sauts qu'un garde voit : un saut conditionnel qu'aucun garde ne produit (les deux tests de
// `mutation-regles.test.mjs` sans `apps/api/`, A-257) n'y entre pas ; sa raison est écrite dans le banc.
// Jamais posé dans un projet.

// Vide depuis la CI sur CircleCI : le seul saut (le workflow `pr-titre.yml` lu dans le plugin) est parti avec son gabarit ;
// le banc de `pr-titre` lit le job `pr-titre` de la config CircleCI, posée ou dans le plugin, sans saut.
export const SAUTES = Object.freeze([]);

/** Les entrées de `liste` (SAUTES par défaut) dont le banc est dans `bancs`, triées par banc puis par nom. */
export function sautesAttendus(bancs, liste = SAUTES) {
  return liste.filter((s) => bancs.includes(s.banc)).sort((a, b) => (a.banc < b.banc ? -1 : a.banc > b.banc ? 1 : a.nom < b.nom ? -1 : a.nom > b.nom ? 1 : 0));
}
