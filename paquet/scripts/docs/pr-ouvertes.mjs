/**
 * Les PR ouvertes du dépôt et leurs fichiers, lues par `gh api` (REST : `gh pr list` passe par
 * GraphQL, refusé depuis les sessions cloud). `ticket-libre.mjs` l'utilise, `next-id` la réutilisera : un
 * ticket ou une spec que la PR d'une autre session ajoute n'est visible ni sur develop ni sur
 * une branche de sujet, et ni son titre ni sa branche ne portent toujours l'identifiant
 * (`SPEC_ALL_XYZ-1.45` a été pris deux fois).
 *
 * Le module rend, l'appelant dit : aucune sortie sur la console. `gh` est injecté pour les tests
 * (une fonction qui reçoit la liste des arguments et rend la sortie) ; il ne lève jamais vers
 * l'appelant : `gh` absent ou en échec à un seul appel → `verifiees: false`, jamais une liste
 * partielle qu'on prendrait pour complète.
 */
import { execFileSync } from 'node:child_process';

const ghReel = (args) => execFileSync('gh', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
const lignes = (texte) => texte.split('\n').filter(Boolean).map((l) => l.split('\t'));

/**
 * Les lignes TSV de toutes les pages d'une route, lues page par page (`page=1, 2, …`, `per_page=100`) jusqu'à une
 * page de moins de cent lignes, jamais par `gh api --paginate`, qui suit des liens que le proxy des sessions cloud
 * refuse (comme `avancement.mjs`). `filtre` rend une ligne par élément (`@tsv` échappe tabulations et fins de ligne) :
 * le nombre de lignes d'une page est sa longueur. Au plus 50 pages : au-delà, une erreur, jamais une liste tronquée.
 */
function pages(gh, route, filtre) {
  const toutes = [];
  for (let page = 1; page <= 50; page++) {
    const lues = lignes(gh(['api', `${route}${route.includes('?') ? '&' : '?'}per_page=100&page=${page}`, '--jq', filtre]));
    toutes.push(...lues);
    if (lues.length < 100) return toutes;
  }
  throw new Error(`plus de 50 pages : ${route}`);
}

/**
 * `{ verifiees: true, prs: [{ numero, tete, brouillon, titre, fichiers: [{ chemin, ancien, statut }] }] }`,
 * ou `{ verifiees: false }`. `fichiers: false` saute la lecture des fichiers (`fichiers` vaut alors `[]`).
 */
export function lirePrOuvertes({ gh = ghReel, fichiers = true } = {}) {
  try {
    const prs = pages(gh, 'repos/{owner}/{repo}/pulls?state=open', '.[] | [.number, .head.ref, .draft, .title] | @tsv').map(([numero, tete, brouillon, ...titre]) => ({
      numero: Number(numero),
      tete,
      brouillon: brouillon === 'true',
      titre: titre.join('\t'),
      fichiers: [],
    }));
    if (fichiers) {
      for (const pr of prs) {
        pr.fichiers = pages(
          gh,
          `repos/{owner}/{repo}/pulls/${pr.numero}/files`,
          '.[] | [.status, .filename, (.previous_filename // "")] | @tsv',
        ).map(([statut, chemin, ancien = '']) => ({ chemin, ancien, statut }));
      }
    }
    return { verifiees: true, prs };
  } catch {
    return { verifiees: false };
  }
}

/**
 * L'état de la ou des PR d'une branche (ouvertes ou fermées) : `'ouverte'`, `'fermee'` (toutes
 * fermées), `'aucune'`, ou `null` si `gh` manque ou échoue. `tete`, le sha de la branche, ne
 * s'ajoute que pour une PR fermée : une branche dont la tête diffère du dernier sha de chacune
 * de ses PR fermées a reçu des commits depuis, elle n'est pas abandonnée (`'aucune'`).
 */
export function prDeBranche(branche, { gh = ghReel, tete } = {}) {
  try {
    const prs = pages(
      gh,
      `repos/{owner}/{repo}/pulls?state=all&head={owner}:${encodeURIComponent(branche)}`,
      '.[] | [.state, .head.sha] | @tsv',
    );
    if (!prs.length) return 'aucune';
    if (prs.some(([etat]) => etat === 'open')) return 'ouverte';
    return tete && !prs.some(([, sha]) => sha === tete) ? 'aucune' : 'fermee';
  } catch {
    return null;
  }
}
