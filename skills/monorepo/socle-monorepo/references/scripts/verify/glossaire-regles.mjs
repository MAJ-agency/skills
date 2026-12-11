/**
 * Règles pures du gate `glossaire` (lues par glossaire.mjs, testées par glossaire.test.mjs).
 *
 * Le glossaire ne définit que des mots (docs/methode/decisions.md § « GLOSSARY.md — le langage ubiquitaire ») :
 * une entrée dit ce que le mot désigne, son nom en code, les mots à éviter, ce qu'il ne faut pas confondre avec
 * lui. Jamais un énoncé de règle, jamais un renvoi à une décision, une règle, une ADR ou une spec.
 *
 * La frontière. Ne sont pas jugés : le préambule (tout ce qui précède le premier titre `## `), une section `## `
 * dont le titre commence par « Règles de tenue » ou « Tenue du glossaire » (le glossaire qui se décrit lui-même),
 * jusqu'au titre `#` ou `##` suivant, et le contenu des commentaires HTML (`<!-- … -->`, le gabarit d'une entrée).
 * Tout le reste est jugé ligne à ligne : les entrées, les titres de groupe, les lignes d'un tableau.
 *
 * Deux natures d'écart :
 *   - renvoi : un identifiant de la nomenclature (`RULE_`, `SPEC_`, `ADR_`, … : les types de
 *     `scripts/docs/identifiants.mjs`), ou une décision `A-<n>` ou `P-<n>` ;
 *   - règle : un marqueur normatif de la liste fermée `MARQUEURS`, comparé mot pour mot, sans casse.
 *
 * L'entrée d'une ligne (la clé de la dette) : le nom de la dernière ligne `**nom** …`, ou la première cellule d'une
 * ligne de tableau ; une ligne hors entrée a pour clé `§ <titre de sa section>`. Un titre remet l'entrée à zéro.
 */
import { TYPES } from '../docs/identifiants.mjs';

/**
 * La liste fermée des marqueurs normatifs. Un mot de plus se décide ici, avec son test : la liste ne s'allonge
 * jamais par un projet. Chaque marqueur se compare entier (ni préfixe ni suffixe d'un autre mot), sans casse.
 */
export const MARQUEURS = [
  // Ce qui est obligatoire, interdit ou permis.
  'doit', 'doivent', 'devra', 'devront',
  'obligatoire', 'obligatoires', 'obligatoirement',
  'interdit', 'interdite', 'interdits', 'interdites', 'interdiction',
  'autorisé', 'autorisée', 'autorisés', 'autorisées',
  'est permis', 'est permise', 'sont permis', 'sont permises',
  'ne peut', 'ne peuvent',
  'jamais', 'toujours',
  // Ce qui bloque ou est refusé.
  'bloque', 'bloquent', 'bloquant', 'bloquante', 'bloquants', 'bloquantes',
  'refus', 'refuse', 'refusent', 'refusé', 'refusée', 'refusés', 'refusées',
  // Une condition, un seuil, une valeur par défaut.
  'seulement si', 'uniquement si', 'sauf si', 'à condition que', 'à condition de',
  'au moins', 'au plus', 'au minimum', 'au maximum',
  'par défaut',
];

const LETTRE = '[\\p{L}\\p{N}_]';
const litteral = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const MOTIFS = MARQUEURS.map((m) => ({
  marqueur: m,
  motif: new RegExp(`(?<!${LETTRE})${m.split(' ').map(litteral).join('\\s+')}(?!${LETTRE})`, 'iu'),
}));
const IDENTIFIANT = new RegExp(`(?<![A-Za-z0-9])(?:${TYPES.join('|')})_[A-Z0-9][A-Za-z0-9_.-]*`, 'g');
const DECISION = /(?<![\p{L}\p{N}_-])[AP]-\d+(?!\p{N})/gu;
const TITRE = /^(#{1,2})\s+(.*?)\s*#*\s*$/;
const TENUE = /^(règles de tenue|tenue du glossaire)\b/iu;
const ENTREE = /^\s*\*\*([^*]+?)\*\*/;
const SEPARATEUR = /^\s*\|[\s:|-]+\|?\s*$/;

/** La clé de la dette d'une ligne : `<fichier>#<entrée>`. */
export const cleDette = (fichier, entree) => `${fichier}#${entree}`;

/** Le texte d'une ligne sans ses commentaires HTML ; `dansCommentaire` dit si la ligne s'ouvre dans un commentaire. */
function sansCommentaires(ligne, dansCommentaire) {
  let reste = ligne;
  let garde = '';
  let dedans = dansCommentaire;
  while (reste.length > 0) {
    if (dedans) {
      const fin = reste.indexOf('-->');
      if (fin === -1) return { texte: garde, dedans: true };
      reste = reste.slice(fin + 3);
      dedans = false;
    } else {
      const debut = reste.indexOf('<!--');
      if (debut === -1) return { texte: garde + reste, dedans: false };
      garde += reste.slice(0, debut);
      reste = reste.slice(debut + 4);
      dedans = true;
    }
  }
  return { texte: garde, dedans };
}

/** Le nom d'une cellule : sans gras, sans accents graves, sans blancs autour. */
const nomDeCellule = (cellule) => cellule.replace(/\*\*|`/g, '').trim();

/**
 * Les lignes jugées d'un glossaire : [{ ligne, texte, entree }], `texte` sans commentaires HTML, `entree` la clé
 * d'entrée de la ligne (son nom, ou `§ <titre>`).
 */
export function lignesJugees(texte) {
  const jugees = [];
  let preambule = true;
  let tenue = false;
  let section = '';
  let entree = null;
  let dansCommentaire = false;
  texte.split(/\r?\n/).forEach((brute, i) => {
    const { texte: ligne, dedans } = sansCommentaires(brute, dansCommentaire);
    dansCommentaire = dedans;
    const titre = TITRE.exec(ligne);
    if (titre) {
      if (titre[1] === '##') preambule = false;
      section = titre[2];
      tenue = titre[1] === '##' && TENUE.test(section);
      entree = null;
      if (preambule || tenue) return;
      jugees.push({ ligne: i + 1, texte: ligne, entree: `§ ${section}` });
      return;
    }
    if (preambule || tenue || ligne.trim() === '') return;
    const gras = ENTREE.exec(ligne);
    if (gras) entree = gras[1].trim();
    else if (ligne.trim().startsWith('|')) {
      if (SEPARATEUR.test(ligne)) return;
      const premiere = ligne.trim().replace(/^\|/, '').split('|')[0];
      return void jugees.push({ ligne: i + 1, texte: ligne, entree: nomDeCellule(premiere) || `§ ${section}` });
    }
    jugees.push({ ligne: i + 1, texte: ligne, entree: entree ?? `§ ${section}` });
  });
  return jugees;
}

/** Les renvois d'un texte : identifiants de la nomenclature et décisions `A-<n>`, `P-<n>`, dans l'ordre. */
export function renvois(texte) {
  return [...texte.matchAll(IDENTIFIANT), ...texte.matchAll(DECISION)].sort((a, b) => a.index - b.index).map((m) => m[0]);
}

/** Les marqueurs normatifs d'un texte, dans l'ordre de la liste fermée. */
export function marqueurs(texte) {
  const t = texte.normalize('NFC').replace(/[’ʼ]/g, "'");
  return MOTIFS.filter(({ motif }) => motif.test(t)).map(({ marqueur }) => marqueur);
}

/**
 * Les écarts d'un glossaire : [{ ligne, entree, nature, trouves }], `nature` vaut `renvoi` ou `règle`, une ligne
 * pouvant porter les deux.
 */
export function ecartsDuGlossaire(texte) {
  const ecarts = [];
  for (const { ligne, texte: t, entree } of lignesJugees(texte)) {
    const r = renvois(t);
    if (r.length > 0) ecarts.push({ ligne, entree, nature: 'renvoi', trouves: r });
    const m = marqueurs(t);
    if (m.length > 0) ecarts.push({ ligne, entree, nature: 'règle', trouves: m });
  }
  return ecarts;
}

/** Le message d'un écart, en français : la ligne, l'entrée, ce qui est trouvé, la correction. */
export function message(fichier, e) {
  const trouves = e.trouves.map((t) => `« ${t} »`).join(', ');
  const ou = `${fichier}:${e.ligne} — entrée « ${e.entree} »`;
  return e.nature === 'renvoi'
    ? `${ou} : renvoi ${trouves}. Retirer le renvoi : le glossaire ne cite ni décision, ni règle, ni ADR, ni spec ; la spec et les tickets citent la règle par son identifiant.`
    : `${ou} : énoncé de règle (${trouves}). Déplacer l'énoncé dans le fichier de la règle (docs/metier/regles/<ctx>/RULE_<CTX>_<TRI>-<n>.md), le glossaire ne garde que la définition.`;
}

/**
 * Les lignes qu'un `git diff --unified=0` ajoute ou change, par fichier : Map chemin → Set de numéros de ligne au
 * sommet. Un fichier supprimé n'y est pas.
 */
export function lignesTouchees(diff) {
  const touchees = new Map();
  let courant = null;
  let ligne = 0;
  for (const l of diff.split('\n')) {
    if (l.startsWith('+++ ')) {
      courant = l === '+++ /dev/null' ? null : l.slice(4).replace(/^b\//, '');
      if (courant !== null && !touchees.has(courant)) touchees.set(courant, new Set());
      continue;
    }
    const h = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(l);
    if (h) {
      ligne = Number(h[1]);
      continue;
    }
    if (courant === null || l.startsWith('--- ')) continue;
    if (l.startsWith('+')) touchees.get(courant).add(ligne++);
  }
  return touchees;
}

/** Les entrées qu'un ensemble de lignes touche : Set des clés d'entrée des lignes jugées touchées. */
export function entreesTouchees(texte, lignes) {
  const touchees = new Set();
  for (const j of lignesJugees(texte)) if (lignes.has(j.ligne)) touchees.add(j.entree);
  // Une ligne non jugée d'une entrée (vide, en commentaire) ne compte pas : seule une ligne jugée porte une entrée.
  return touchees;
}
