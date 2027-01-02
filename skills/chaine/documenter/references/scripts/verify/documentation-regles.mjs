/**
 * Règles pures du contrôle `documentation` (lues par documentation.mjs, testées par documentation.test.mjs) : ce qui se
 * vérifie mécaniquement de la fiche `.claude/rules/documentation.md` du dépôt. Aucune entrée-sortie ici, hors
 * `lireSousRacine`, la lecture bornée à la racine du dépôt.
 *
 * Rien de propre à un dépôt n'est recopié ici : les mots interdits, les chemins de la documentation, le motif des
 * fichiers de règle et ce qui sort du contrôle des redites se lisent dans la fiche.
 *
 * 1. Glossaire. Une entrée ne porte ni identifiant (`RULE_`, `ADR_`, `SPEC_` et les autres types de la nomenclature), ni
 *    décision `P-<n>` ou `A-<n>`, ni mot interdit. Les mots interdits sont les termes entre « » de la ligne qui commence
 *    par « Interdit dans une entrée », sous `## Le glossaire` ; ligne ou section absente : le contrôle échoue.
 *    La frontière. Ne sont pas jugés : le préambule (tout ce qui précède le premier titre `## `), une section `## ` dont
 *    le titre commence par « Règles de tenue » ou « Tenue du glossaire », jusqu'au titre `#` ou `##` suivant, et le
 *    contenu des commentaires HTML. Tout le reste est jugé ligne à ligne : entrées, titres de groupe, lignes de tableau.
 *    L'entrée d'une ligne (la clé de la dette) : le nom de la dernière ligne `**nom** …`, ou la première cellule d'une
 *    ligne de tableau ; une ligne hors entrée a pour clé `§ <titre de sa section>`.
 * 2. Redite. Aucune suite d'au moins `SEUIL` mots consécutifs du corps d'un fichier de règle n'apparaît dans un autre
 *    document des `paths:` de la fiche. Les mots se comparent normalisés (casse, ponctuation, espaces) ; un passage
 *    entre « » d'une règle, ou en commentaire HTML, n'en fait pas partie. Une suite faite uniquement d'identifiants
 *    entiers (`IDENTIFIANT_ENTIER`) est une citation, pas une redite ; un seul mot d'énoncé dans la suite, et elle est
 *    jugée.
 */

import { existsSync, lstatSync, readFileSync } from 'node:fs';
import { resolve, sep } from 'node:path';

/**
 * Le texte du fichier `relatif` sous `racine`, ou `null`. Le chemin résolu doit rester sous la racine : un chemin qui en
 * sort (`../x`, un chemin absolu) n'est jamais lu. Seul un fichier ordinaire se lit, jamais un lien symbolique suivi. La
 * seule entrée-sortie de ce module, que le contrôle emploie pour toute lecture.
 */
export function lireSousRacine(racine, relatif) {
  const base = resolve(racine);
  const chemin = resolve(base, String(relatif));
  if (!chemin.startsWith(base + sep)) return null;
  return existsSync(chemin) && lstatSync(chemin).isFile() ? readFileSync(chemin, 'utf8') : null;
}

/** Nombre de mots consécutifs à partir duquel une suite commune est une redite. */
export const SEUIL = 12;
/** Les types d'identifiant de la nomenclature du socle (`docs/methode/nomenclature.md`). */
export const TYPES = ['RULE', 'SPEC', 'ADR', 'DSG', 'SCR', 'DOC', 'REQ'];

// ── La fiche ──

/** Le texte d'une section `## <titre>` de la fiche (jusqu'au titre `## ` suivant), ou `null`. */
function section(fiche, titre) {
  const lignes = String(fiche).split(/\r?\n/);
  const debut = lignes.findIndex((l) => l.trim() === `## ${titre}`);
  if (debut === -1) return null;
  const fin = lignes.findIndex((l, i) => i > debut && /^## /.test(l));
  return lignes.slice(debut + 1, fin === -1 ? undefined : fin).join('\n');
}

/**
 * Les mots interdits dans une entrée du glossaire : les termes entre « » de la ligne « Interdit dans une entrée » de la
 * section « Le glossaire ». `null` si la section ou la ligne manque, ou n'a aucun terme.
 */
export function motsInterdits(fiche) {
  const ligne = section(fiche, 'Le glossaire')
    ?.split('\n')
    .find((l) => /^Interdit dans une entrée/.test(l));
  if (!ligne) return null;
  const mots = [...ligne.matchAll(/«\s*([^»]+?)\s*»/g)].map((m) => m[1]);
  return mots.length > 0 ? mots : null;
}

/**
 * Les fichiers du glossaire que la fiche nomme : les chemins entre accents graves de la ligne « Glossaire : » de la
 * section « Le glossaire ». `null` si la ligne manque (le contrôle juge alors `GLOSSARY.md`, comme avant cette ligne) ;
 * une liste vide si la ligne ne porte aucun chemin lisible.
 */
export function fichiersGlossaire(fiche) {
  const ligne = section(fiche, 'Le glossaire')
    ?.split('\n')
    .find((l) => /^Glossaire :/.test(l));
  if (ligne === undefined) return null;
  return [...ligne.matchAll(/`([^`]+)`/g)].map((m) => m[1]);
}

/** Les motifs `paths:` de l'en-tête de la fiche, ou `null`. */
export function motifsDeFiche(fiche) {
  const entete = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/.exec(String(fiche))?.[1];
  if (!entete) return null;
  const lignes = entete.split(/\r?\n/);
  const debut = lignes.findIndex((l) => /^paths:\s*$/.test(l));
  if (debut === -1) return null;
  const motifs = [];
  for (const l of lignes.slice(debut + 1)) {
    const m = /^\s+-\s+["']?([^"']+?)["']?\s*$/.exec(l);
    if (!m) break;
    motifs.push(m[1]);
  }
  return motifs.length > 0 ? motifs : null;
}

/** Les motifs entre accents graves d'une ligne de la fiche qui commence par `debut`, ou `null` si la ligne manque. */
function motifsDeLigne(fiche, debut) {
  const ligne = String(fiche)
    .split(/\r?\n/)
    .find((l) => l.startsWith(debut));
  if (ligne === undefined) return null;
  return [...ligne.matchAll(/`([^`]+)`/g)].map((m) => m[1]);
}

/** Le motif des fichiers de règle : la ligne « Fichiers de règle : `<motif>` » de la fiche. */
export const motifsRegles = (fiche) => motifsDeLigne(fiche, 'Fichiers de règle :');
/** Ce qui sort du contrôle des redites : la ligne « Hors du contrôle des redites : `<motif>`, … » (facultative). */
export const motifsHorsRedites = (fiche) => motifsDeLigne(fiche, 'Hors du contrôle des redites :') ?? [];

/** Un motif glob (`**`, `*`, `?`) en expression régulière ancrée, sur un chemin à barres obliques. */
export function globEnRegex(motif) {
  let re = '';
  for (let i = 0; i < motif.length; i++) {
    const c = motif[i];
    if (c === '*' && motif[i + 1] === '*') {
      if (motif[i + 2] === '/') {
        re += '(?:.*/)?';
        i += 2;
      } else {
        re += '.*';
        i += 1;
      }
    } else if (c === '*') re += '[^/]*';
    else if (c === '?') re += '[^/]';
    else re += c.replace(/[.+^${}()|[\]\\]/g, '\\$&');
  }
  return new RegExp(`^${re}$`);
}
export const correspond = (chemin, motifs) => motifs.some((m) => globEnRegex(m).test(chemin));
/** Une marque `{{…}}` restée dans un motif : la fiche n'a pas été remplie pour le dépôt. */
export const marqueNonRemplie = (motifs) => motifs.some((m) => m.includes('{{'));
/** Les lignes de la fiche qu'on remplit pour le dépôt : une marque `{{…}}` y reste, accents graves dedans ou non. */
const LIGNES_A_REMPLIR = ['Fichiers de règle :', 'Hors du contrôle des redites :', 'Hors de la fiche :', 'Glossaire :'];
export const ligneNonRemplie = (fiche) =>
  String(fiche)
    .split(/\r?\n/)
    .some((l) => LIGNES_A_REMPLIR.some((d) => l.startsWith(d)) && l.includes('{{'));

// ── La fiche et la structure du dépôt ──

/**
 * Les documents `.md` suivis qui ne relèvent pas de la documentation : la ligne « Hors de la fiche : `<motif>`, … ».
 * Ligne absente ou sans motif : aucun (chaque document `.md` suivi relève alors des `paths:`).
 */
export const motifsHorsFiche = (fiche) => motifsDeLigne(fiche, 'Hors de la fiche :') ?? [];

/**
 * L'endroit qu'un chemin de la fiche désigne dans le dépôt : le chemin lui-même s'il est littéral ; sinon le dossier qui
 * précède sa première partie variable (`*`, `?`, `<…>`, `{…}`, `…`). `null` pour ce qui n'est pas un chemin du dépôt
 * (espace, `#`, `@`, `:`, absolu, ou rien de littéral avant la partie variable).
 */
export function endroitDe(chemin) {
  const c = String(chemin).trim().replace(/^(?:\.\/)+/, '');
  if (!c || /[\s#@:]/.test(c) || c.startsWith('/') || c.startsWith('..')) return null;
  if (!c.includes('/') && !c.endsWith('.md')) return null;
  const i = c.search(/[*?<{…]/);
  if (i === -1) return c;
  const dossier = c.slice(0, c.lastIndexOf('/', i) + 1);
  return dossier || null;
}

/**
 * Les endroits où la fiche range la documentation : les chemins entre accents graves de la colonne « Son seul endroit »
 * de la table de `## Quelle information va où`, et ceux de la ligne « Fichiers de règle : ». Uniques, dans l'ordre.
 */
export function endroitsNommes(fiche) {
  const chemins = [];
  for (const l of (section(fiche, 'Quelle information va où') ?? '').split('\n')) {
    if (SEPARATEUR.test(l)) continue;
    const cellules = l.trim().replace(/^\|/, '').replace(/(?<!\\)\|$/, '').split(/(?<!\\)\|/);
    if (cellules.length < 2) continue;
    const cellule = cellules[1];
    chemins.push(...[...cellule.matchAll(/`([^`]+)`/g)].map((m) => m[1]));
  }
  chemins.push(...(motifsRegles(fiche) ?? []));
  return [...new Set(chemins.map(endroitDe).filter(Boolean))];
}

/** Un endroit existe quand un fichier suivi est ce chemin, ou vit sous ce dossier. */
export const endroitPresent = (endroit, suivis) => suivis.some((f) => f === endroit || f.startsWith(endroit.endsWith('/') ? endroit : `${endroit}/`));

/**
 * Où un déplacement a mené un endroit : `renommages` sont les paires `[source, destination]` du commit qui en a retiré
 * le dernier fichier ; rend la destination du premier fichier de l'endroit qui a été déplacé, ramenée à l'endroit
 * (`docs/features/` et `docs/features/a/x.md` → `docs/fonctionnalites/a/x.md` donnent `docs/fonctionnalites/`), ou `null`
 * si aucun fichier de l'endroit n'a été déplacé (l'endroit a été vidé, pas déplacé).
 */
export function destination(endroit, renommages) {
  for (const [source, cible] of renommages) {
    if (source === endroit) return cible;
    if (!endroit.endsWith('/') || !source.startsWith(endroit)) continue;
    const reste = source.slice(endroit.length);
    return cible.endsWith(`/${reste}`) ? cible.slice(0, -reste.length) : cible;
  }
  return null;
}

/**
 * Les endroits nommés par la fiche qui ont été déplacés : absents de l'arbre, et dont l'historique montre que le commit
 * qui en a retiré le dernier fichier l'a déplacé (`deplacement(endroit)` rend `{ commit, vers }`, ou `null`). Un endroit
 * qui n'a jamais existé, ou qui a été vidé sans être déplacé, n'est pas rendu : un dossier naît avec son premier fichier.
 */
export function endroitsDisparus(endroits, suivis, deplacement) {
  return endroits.filter((e) => !endroitPresent(e, suivis)).flatMap((e) => {
    const d = deplacement(e);
    return d ? [{ endroit: e, ...d }] : [];
  });
}

/** Les documents `.md` suivis que ni les `paths:` de la fiche ni sa ligne « Hors de la fiche : » ne couvrent. */
export const documentsHorsFiche = (suivis, chemins, horsFiche) => suivis.filter((f) => f.endsWith('.md') && !correspond(f, chemins) && !correspond(f, horsFiche));

// ── Le glossaire ──

const LETTRE = '[\\p{L}\\p{N}_]';
const litteral = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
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

const nomDeCellule = (cellule) => cellule.replace(/\*\*|`/g, '').trim();

/** Les lignes jugées d'un glossaire : [{ ligne, texte, entree }], `texte` sans commentaires HTML. */
export function lignesJugees(texte) {
  const jugees = [];
  let preambule = true;
  let tenue = false;
  let titreSection = '';
  let entree = null;
  let dansCommentaire = false;
  texte.split(/\r?\n/).forEach((brute, i) => {
    const { texte: ligne, dedans } = sansCommentaires(brute, dansCommentaire);
    dansCommentaire = dedans;
    const titre = TITRE.exec(ligne);
    if (titre) {
      if (titre[1] === '##') preambule = false;
      titreSection = titre[2];
      tenue = titre[1] === '##' && TENUE.test(titreSection);
      entree = null;
      if (preambule || tenue) return;
      jugees.push({ ligne: i + 1, texte: ligne, entree: `§ ${titreSection}` });
      return;
    }
    if (preambule || tenue || ligne.trim() === '') return;
    const gras = ENTREE.exec(ligne);
    if (gras) entree = gras[1].trim();
    else if (ligne.trim().startsWith('|')) {
      if (SEPARATEUR.test(ligne)) return;
      const premiere = ligne.trim().replace(/^\|/, '').split('|')[0];
      return void jugees.push({ ligne: i + 1, texte: ligne, entree: nomDeCellule(premiere) || `§ ${titreSection}` });
    }
    jugees.push({ ligne: i + 1, texte: ligne, entree: entree ?? `§ ${titreSection}` });
  });
  return jugees;
}

/** Les renvois d'un texte : identifiants de la nomenclature et décisions `A-<n>`, `P-<n>`, dans l'ordre. */
export function renvois(texte) {
  return [...texte.matchAll(IDENTIFIANT), ...texte.matchAll(DECISION)].sort((a, b) => a.index - b.index).map((m) => m[0]);
}

/** Les mots interdits trouvés dans un texte, dans l'ordre de la liste : entiers, sans casse, apostrophes unifiées. */
export function marqueurs(texte, interdits) {
  const t = texte.normalize('NFC').replace(/[’ʼ]/g, "'");
  return interdits.filter((m) => new RegExp(`(?<!${LETTRE})${m.normalize('NFC').replace(/[’ʼ]/g, "'").split(/\s+/).map(litteral).join('\\s+')}(?!${LETTRE})`, 'iu').test(t));
}

/** Les écarts d'un glossaire : [{ ligne, entree, nature, trouves }], `nature` vaut `renvoi` ou `règle`. */
export function ecartsDuGlossaire(texte, interdits) {
  const ecarts = [];
  for (const { ligne, texte: t, entree } of lignesJugees(texte)) {
    const r = renvois(t);
    if (r.length > 0) ecarts.push({ ligne, entree, nature: 'renvoi', trouves: r });
    const m = marqueurs(t, interdits);
    if (m.length > 0) ecarts.push({ ligne, entree, nature: 'règle', trouves: m });
  }
  return ecarts;
}

/** Le message d'un écart du glossaire : la ligne, l'entrée, ce qui est trouvé, la correction. */
export function message(fichier, e) {
  const trouves = e.trouves.map((t) => `« ${t} »`).join(', ');
  const ou = `${fichier}:${e.ligne} — entrée « ${e.entree} »`;
  return e.nature === 'renvoi'
    ? `${ou} : renvoi ${trouves}. Retirer le renvoi : le glossaire ne cite ni décision, ni règle, ni ADR, ni spec ; la spec et les tickets citent la règle par son identifiant.`
    : `${ou} : énoncé de règle (${trouves}). Déplacer l'énoncé dans le fichier de la règle, le glossaire ne garde que la définition.`;
}

/** Les lignes qu'un `git diff --unified=0` ajoute ou change, par fichier : Map chemin → Set de numéros au sommet. */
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

/** Les entrées qu'un ensemble de lignes touche : seule une ligne jugée porte une entrée. */
export function entreesTouchees(texte, lignes) {
  const touchees = new Set();
  for (const j of lignesJugees(texte)) if (lignes.has(j.ligne)) touchees.add(j.entree);
  return touchees;
}

// ── Les redites ──

/**
 * Un identifiant entier : `RULE_NORD_LIC-4`, le cas d'une règle `RULE_NORD_LIC-4#licence-expiree`, le ticket d'une spec
 * `SPEC_ALL_SOC-1.02`. La grammaire est celle de `scripts/docs/identifiants.mjs` (posé par `socle-monorepo`), réécrite
 * ici parce que ce contrôle se pose aussi dans un dépôt qui ne l'a pas. Ni lettre, ni chiffre, ni `_` ne le touche ; une
 * forme abrégée (`FIN-03`) n'en est pas un. Un seul groupe capturant : `split` rend les identifiants aux rangs impairs.
 */
const SUITE = '[A-Z][A-Z0-9]*_[A-Z]{2,4}-\\d+';
const IDENTIFIANT_ENTIER = new RegExp(
  `(?<!${LETTRE})(RULE_${SUITE}#[a-z0-9]+(?:-[a-z0-9]+)*|SPEC_${SUITE}\\.\\d{2}|(?:${TYPES.join('|')})_${SUITE})(?!${LETTRE})`,
  'u',
);

/** Corps d'un fichier de règle : le texte après l'en-tête YAML, avec le numéro de sa première ligne. */
export function corpsRegle(texte) {
  const m = /^---\r?\n[\s\S]*?\r?\n---\r?\n/.exec(texte);
  if (!m) return { texte, debut: 1 };
  return { texte: texte.slice(m[0].length), debut: m[0].split('\n').length };
}

/** Statuts d'une règle dont le texte n'est plus une règle : son énoncé ne se protège plus contre la copie. */
export const STATUTS_RETIRES = ['obsolete', 'rejected'];

/**
 * Statut d'une règle, lu dans son en-tête YAML : la ligne `status:` sous `validation:`, sinon une ligne `status:` au
 * premier niveau. `null` quand l'en-tête manque ou ne porte pas de statut lisible.
 */
export function statutRegle(texte) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/.exec(texte);
  if (!m) return null;
  let dansValidation = false;
  let statutHaut = null;
  for (const ligne of m[1].split(/\r?\n/)) {
    if (/^\S/.test(ligne)) {
      dansValidation = /^validation\s*:\s*$/.test(ligne);
      const haut = /^status\s*:\s*["']?([\w-]+)["']?\s*(#.*)?$/.exec(ligne);
      if (haut) statutHaut = haut[1];
      continue;
    }
    const sous = /^\s+status\s*:\s*["']?([\w-]+)["']?\s*(#.*)?$/.exec(ligne);
    if (dansValidation && sous) return sous[1];
  }
  return statutHaut;
}

/** Vrai quand le texte de la règle n'est plus une règle (statut `obsolete` ou `rejected`). */
export const regleRetiree = (texte) => STATUTS_RETIRES.includes(statutRegle(texte));

/**
 * Mots normalisés d'un texte, chacun avec sa ligne (depuis `debut`) : minuscules, toute ponctuation réduite à un blanc.
 * `identifiant` dit si le mot vient d'un identifiant entier (`IDENTIFIANT_ENTIER`), cherché avant de retirer la
 * ponctuation.
 */
export function mots(texte, debut = 1) {
  const sortie = [];
  texte.split(/\r?\n/).forEach((l, i) => {
    l.normalize('NFC')
      .split(IDENTIFIANT_ENTIER)
      .forEach((morceau, rang) => {
        const propre = morceau
          .toLowerCase()
          .replace(/[’‘ʼ`]/g, "'")
          .replace(/[^\p{L}\p{N}']+/gu, ' ')
          .replace(/'+/g, ' ');
        for (const mot of propre.split(/\s+/)) if (mot) sortie.push({ mot, ligne: debut + i, identifiant: rang % 2 === 1 });
      });
  });
  return sortie;
}

/** Remplace chaque caractère d'un passage par un blanc, sauts de ligne gardés (les numéros de ligne tiennent). */
const blanchir = (passage) => passage.replace(/[^\n]/g, ' ');

/**
 * Index des suites de `seuil` mots des corps de règles : clé = la suite, valeur = le fichier de règle et la ligne où
 * elle commence. Un passage entre « » (un libellé, une autre source citée) ou en commentaire HTML coupe la suite.
 * Une règle obsolète ou rejetée (`regleRetiree`) n'entre pas dans l'index : son texte n'est plus une règle.
 */
export function indexRegles(regles, seuil = SEUIL) {
  const index = new Map();
  for (const { chemin, texte } of regles) {
    if (regleRetiree(texte)) continue;
    const { texte: corps, debut } = corpsRegle(texte);
    const morceaux = corps.replace(/<!--[\s\S]*?-->/g, blanchir).split(/(«[^»]*»)/);
    let ligne = debut;
    for (const morceau of morceaux) {
      if (!morceau.startsWith('«')) {
        const m = mots(morceau, ligne);
        for (let i = 0; i + seuil <= m.length; i++) {
          const cle = m.slice(i, i + seuil).map((x) => x.mot).join(' ');
          if (!index.has(cle)) index.set(cle, { chemin, ligne: m[i].ligne });
        }
      }
      ligne += morceau.split('\n').length - 1;
    }
  }
  return index;
}

/** Redites d'un document : une erreur par passage recopié (suite maximale de fenêtres trouvées dans l'index). */
/**
 * Les redites d'un document : un écart par passage recopié, avec sa ligne, la règle d'où il vient et sa clé de dette
 * (`<document>#<fichier de la règle>`, stable quand les lignes bougent). Une fenêtre dont tous les mots viennent
 * d'identifiants entiers n'ouvre pas de passage ; dans un passage déjà ouvert, elle le prolonge.
 */
export function ecartsDeRedites(chemin, texte, index, seuil = SEUIL) {
  const m = mots(texte);
  const ecarts = [];
  let finPassage = -1;
  for (let i = 0; i + seuil <= m.length; i++) {
    const fenetre = m.slice(i, i + seuil);
    const source = index.get(fenetre.map((x) => x.mot).join(' '));
    if (!source) continue;
    if (i > finPassage && fenetre.every((x) => x.identifiant)) continue;
    if (i > finPassage)
      ecarts.push({
        ligne: m[i].ligne,
        cle: cleDette(chemin, source.chemin),
        texte: `${chemin}:${m[i].ligne} : recopie l'énoncé de ${source.chemin}:${source.ligne} (${seuil} mots ou plus) ; citer la règle par son identifiant à la place.`,
      });
    finPassage = i + seuil - 1;
  }
  return ecarts;
}

/** Les redites d'un document, en messages. */
export const redites = (chemin, texte, index, seuil = SEUIL) => ecartsDeRedites(chemin, texte, index, seuil).map((e) => e.texte);

/**
 * Les redites refusées, la dette lue : par clé, une redite d'une ligne que la PR touche est toujours refusée ; les
 * autres sont couvertes jusqu'au nombre gelé pour leur clé, et refusées au-delà.
 */
export function reditesRefusees(ecarts, gelees, touchees) {
  const restes = new Map(Object.entries(gelees ?? {}));
  const refusees = [];
  for (const e of ecarts) {
    if (touchees(e)) {
      if (restes.has(e.cle)) refusees.push(`${e.texte} (redite gelée, touchée par la PR : la dette ne la couvre plus)`);
      else refusees.push(e.texte);
      continue;
    }
    const reste = restes.get(e.cle) ?? 0;
    if (reste > 0) restes.set(e.cle, reste - 1);
    else refusees.push(e.texte);
  }
  return refusees;
}

/** Le décompte des redites par clé, tel que la dette le gèle. */
export function decompte(ecarts) {
  const n = {};
  for (const e of ecarts) n[e.cle] = (n[e.cle] ?? 0) + 1;
  return Object.fromEntries(Object.entries(n).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
}
