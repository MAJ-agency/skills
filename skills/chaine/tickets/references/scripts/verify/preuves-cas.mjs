#!/usr/bin/env node
// Les preuves des cas déclarés et le niveau qu'exige chaque cas, comptés sans l'outil Anchorpost (skill tickets ;
// décisions du produit du 2026-12-10 et du 2026-12-15 : la revue de ticket reste la garde des PR de code, et sans
// Anchorpost chaque cas reçoit un niveau exigé, calculé par une grille, vérifié par une machine).
//
// Quand le compte se fait. Le projet est au pivot 3 par la clé `regles.schema` de son contrat `.claude/chaine.json`
// (skill criticite, étape 1), sinon par le champ `schema` de l'index Anchorpost : source `en-têtes` sans index au
// schéma "3", source `index` avec. Dans les deux cas le compte se fait ici ; avec un index, il sert à la comparaison
// (`comparaison`), et l'index reste la référence pour la MOA : ce script ne l'écrit jamais. Hors du pivot 3 : source
// `hors-pivot`, rien n'est compté.
//
// La grille. `preuves-grille.json`, posé à côté de ce script (jamais celui de l'arbre lu : en relecture, c'est celui
// de la base) : pour chaque criticité et chaque genre de cas, les niveaux acceptés ; pour chaque chemin de test, son
// niveau (table `chemins`, celle de la CLI, puis `cheminsDuProjet`, lus d'abord, qui décident seuls). Une criticité
// absente (« à classer ») se lit `aClasser`, comme basse.
//
// Ce qui est compté, pour chaque règle :
//   - les cas déclarés dans l'en-tête du fichier de la règle (`cases[].id` et `cases[].kind`), lus par `casDeRegle` du
//     calcul de la double relecture (`scripts/chaine/double-relecture.mjs`, skill fusionner), sans bibliothèque YAML ;
//   - les tests dont le titre porte l'étiquette `[RULE_…#<cas>]`, n'importe où dans le titre (`it`, `test`, `describe`… ;
//     une étiquette sur un `describe` vaut pour ses tests, la preuve rendue porte le titre du `describe` ; le titre peut
//     être seul sur la ligne qui suit l'appel, comme Prettier l'écrit pour un titre long), dans les
//     fichiers de test suivis par git, et non suivis non ignorés ; un test mort ne prouve rien ;
//   - le niveau de chaque preuve, par son chemin ; un cas est prouvé quand une preuve au moins est d'un niveau accepté,
//     sinon il lui manque `no-proof` ou `level-too-low`, avec les niveaux acceptés ;
//   - les étiquettes qui visent un cas non déclaré ou une règle absente du registre (`etiquettesSansCas`), et les tests
//     étiquetés dont aucun motif ne range le chemin (`horsTable`) : ils ne prouvent rien, comme dans la CLI.
//
// Limites connues, que la comparaison avec un index montre :
//   - le motif `**/*.e2e-cli.spec.ts` vaut P2 sur le seul nom du fichier ; la CLI vérifie en plus qu'il lance la CLI
//     construite ;
//   - un test mort se lit ligne à ligne : `xit`, `xtest`, `xdescribe`, un modificateur `skip`, `todo`, `fixme`, `fail`,
//     `fails`, `skipIf` ou `runIf`, l'option `{ skip }` ou `{ todo }` de node:test, sur le test ou sur un bloc qui
//     l'englobe, les blocs lus par l'indentation (un fichier formaté) ; `skipIf` et `runIf` sont morts ici, alors que la
//     CLI les compte ; un test sauté par une aide importée, un titre calculé, un ré-export ne se lisent pas ;
//   - les preuves rangées dans un fichier de cas (`cas/*.json`) et les parcours Maestro (`.yaml`) ne se lisent pas ;
//   - `--controle` juge une sous-PR d'un sujet contre `develop` : plus de règles que son diff, jamais moins.
//
// Usage, depuis la racine du projet :
//   node scripts/verify/preuves-cas.mjs [<RULE_…>]
//     Le compte, en JSON : `{ source, regles: [{ regle, fichier, criticite, enVigueur, cas: [{ id, genre, niveaux,
//     preuves: [{ chemin, titre, niveau }], prouve, manque?: { raison, niveaux } }] }], etiquettesSansCas, horsTable,
//     comparaison? }`. Sorties : 0 le compte rendu · 2 usage, règle introuvable, pièce illisible ou manquante.
//   node scripts/verify/preuves-cas.mjs --exigences <fichier du ticket>
//     Une ligne de `## Surfaces` par cas de chaque règle en vigueur que citent `Règles:` et `Prouve:`, le niveau exigé
//     dit. Sorties : 0 · 1 une règle à classer ou sans cas (nommée sur la sortie d'erreur, avec /maj-skills:criticite) ·
//     2 ticket illisible, règle introuvable, grille absente ou mal formée.
//   node scripts/verify/preuves-cas.mjs --controle [--base <ref>]
//     Les règles que touche le diff entre la base (`origin/develop` par défaut) et l'arbre de travail : une ligne par cas
//     sans preuve ou de niveau trop bas, par étiquette sans cas, par test hors table étiqueté, et les écarts de la
//     comparaison. Le mode est `regles.preuves` du contrat : `observe` (défaut) avertit, `enforce` refuse. Avec un index
//     au pivot 3, seules la comparaison et les lignes des tests hors table, jamais un refus. Sorties : 0 · 1 refus en `enforce` · 2 pièce mal formée, base
//     donnée illisible.
//   node scripts/verify/preuves-cas.mjs --reposer-grille <grille du plugin>
//     Écrit `scripts/verify/preuves-grille.json` : la grille du plugin, `cheminsDuProjet` gardée telle que le projet
//     l'a écrite. Sorties : 0 · 2 une des deux grilles mal formée (rien n'est écrit).
import { execFileSync } from 'node:child_process';
import { existsSync, lstatSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join, relative, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const CONTRAT = '.claude/chaine.json';
export const INDEX = 'anchorpost/anchorpost.json';
export const MANIFESTE = 'anchorpost/manifest.json';
export const REGLES = 'docs/metier/regles';
export const GRILLE_DU_PROJET = 'scripts/verify/preuves-grille.json';
/** La grille lue : celle posée à côté de ce script. */
export const GRILLE = fileURLToPath(new URL('./preuves-grille.json', import.meta.url));
export const NIVEAUX = ['P0', 'P1', 'P2'];
export const GENRES = ['nominal', 'edge', 'invalid', 'refusal'];
export const CRITICITES = ['low', 'medium', 'high', 'aClasser'];
export const MODES = ['observe', 'enforce'];
export const BASE_PAR_DEFAUT = 'origin/develop';
const REPOSE_GRILLE = `node scripts/verify/preuves-cas.mjs --reposer-grille <plugin>/skills/chaine/tickets/references/scripts/verify/preuves-grille.json (/maj-skills:tickets poser, étape 1)`;
const REPOSE_LECTEUR = 'rejouer /maj-skills:fusionner poser (scripts/chaine/double-relecture.mjs)';
const ID_REGLE = /^RULE_[A-Z0-9]+_[A-Z0-9]+-[1-9][0-9]*$/;
const ETIQUETTE = /\[(RULE_[A-Z0-9]+_[A-Z0-9]+-[1-9][0-9]*)(?:#([a-z0-9]+(?:-[a-z0-9]+)*))?\]/g;
// Un nom de fichier de test au sens large : ce qui n'a pas de niveau dans la table est rendu « hors table ».
const NOM_DE_TEST_LARGE = /\.(?:test|spec|e2e-spec|e2e)\./;
const EXTENSIONS_LARGES = ['.jsx', '.cts'];
// Un appel de test ou de bloc, son nom, ses modificateurs, un appel de modificateur (`it.skipIf(x)(`), son titre littéral.
const APPEL = /\b(x?it|x?test|x?describe|fit|fdescribe|context|suite)((?:\.[A-Za-z]+)*)(?:\([^()\n]*\))?\s*\(\s*(['"`])((?:\\.|(?!\3)[^\\\n])*)\3/g;
const APPEL_SANS_TITRE = /\b(x?it|x?test|x?describe|fit|fdescribe|context|suite)((?:\.[A-Za-z]+)*)(?:\([^()\n]*\))?\s*\(/;
const MORTS = new Set(['skip', 'todo', 'fixme', 'fail', 'fails', 'skipIf', 'runIf']);
const CONDITIONNELS = new Set(['skipIf', 'runIf']);

/** Une erreur de pièce mal formée ou illisible : sortie 2. */
export class Illisible extends Error {}
/** Une pièce absente (grille, lecteur) : chaque commande dit ce qu'elle en fait. */
export class Absente extends Error {}

const nomAffiche = (chemin, racine = process.cwd()) => {
  const r = relative(racine, chemin);
  return r && !r.startsWith('..') && !isAbsolute(r) ? r : chemin;
};

/**
 * Le chemin absolu d'un fichier à lire, vérifié avant toute lecture : un fichier ordinaire (jamais un lien symbolique,
 * jamais un dossier), dont le chemin réel est sous `racine` (ou sous `ailleurs`, un dossier admis en plus, pour la
 * grille du plugin). Les chemins lus viennent de `git ls-files`, du contrat ou de la ligne de commande : un lien suivi
 * par git, ou un `..`, ne fait jamais lire un fichier hors du projet. Lève `Illisible` sinon.
 */
export function cheminSur(racine, chemin, { ailleurs = null } = {}) {
  const absolu = isAbsolute(chemin) ? chemin : join(racine, chemin);
  let etat;
  try {
    etat = lstatSync(absolu);
  } catch (e) {
    throw new Illisible(`${chemin} illisible : ${e.code ?? e.message}`);
  }
  if (!etat.isFile()) throw new Illisible(`${chemin} : ni un fichier ordinaire (lien symbolique ou dossier) : il n'est pas lu`);
  const reel = realpathSync(absolu);
  const sous = (dossier) => {
    const base = realpathSync(dossier);
    return reel === base || reel.startsWith(base.endsWith(sep) ? base : base + sep);
  };
  if (!sous(racine) && !(ailleurs && sous(ailleurs))) throw new Illisible(`${chemin} : hors du projet : il n'est pas lu`);
  return reel;
}
/** Le texte d'un fichier, après `cheminSur`. */
export const lireSur = (racine, chemin, options) => readFileSync(cheminSur(racine, chemin, options), 'utf8');

function lireJson(racine, chemin) {
  try {
    return JSON.parse(lireSur(racine, chemin));
  } catch (e) {
    throw new Illisible(`${chemin} illisible : ${e.message.split('\n')[0]}`);
  }
}

/** Une valeur de schéma : un entier positif, ou une chaîne de chiffres ; sinon `null`. */
const valeur = (v) => (Number.isInteger(v) && v > 0 ? String(v) : typeof v === 'string' && /^[1-9][0-9]*$/.test(v) ? v : null);

/** La clé `regles` du contrat, ou `null` sans contrat ni clé. Lève `Illisible` sur un contrat ou une clé mal formés. */
function reglesDuContrat(racine) {
  if (!existsSync(join(racine, CONTRAT))) return null;
  const contrat = lireJson(racine, CONTRAT);
  if (contrat === null || typeof contrat !== 'object' || !Object.hasOwn(contrat, 'regles')) return null;
  const regles = contrat.regles;
  if (regles === null || typeof regles !== 'object' || Array.isArray(regles)) throw new Illisible(`${CONTRAT} : la clé \`regles\` n'est pas un objet`);
  return regles;
}

/**
 * D'où viennent les cas pour le projet de `racine` : `en-têtes`, `index` ou `hors-pivot`.
 * Ordre de lecture du pivot, celui de `criticite/scripts/pivot-regles.mjs` : la clé du contrat si elle est présente,
 * qui décide seule ; sinon le champ `schema` de l'index ; sinon pas au pivot 3.
 * Lève une erreur sur un contrat ou un index illisible, ou un `regles.schema` de mauvaise forme.
 */
export function sourceDesCas(racine) {
  let pivot = null;
  let lu = false;
  const regles = reglesDuContrat(racine);
  if (regles && Object.hasOwn(regles, 'schema')) {
    pivot = valeur(regles.schema);
    if (pivot === null) throw new Illisible(`${CONTRAT} : \`regles.schema\` illisible (${JSON.stringify(regles.schema)})`);
    lu = true;
  }
  let indexAu3 = false;
  if (existsSync(join(racine, INDEX))) {
    const index = lireJson(racine, INDEX);
    const schema = index !== null && typeof index === 'object' ? valeur(index.schema) : null;
    indexAu3 = schema === '3';
    if (!lu) pivot = schema;
  }
  if (pivot !== '3') return 'hors-pivot';
  return indexAu3 ? 'index' : 'en-têtes';
}

/** Le mode des preuves, `regles.preuves` du contrat : `observe` (défaut, clé absente) ou `enforce`. Lève `Illisible` sinon. */
export function modeDesPreuves(racine) {
  const regles = reglesDuContrat(racine);
  if (!regles || !Object.hasOwn(regles, 'preuves')) return 'observe';
  if (!MODES.includes(regles.preuves)) throw new Illisible(`${CONTRAT} : regles.preuves illisible (${JSON.stringify(regles.preuves)}) : observe ou enforce`);
  return regles.preuves;
}

// ── La grille ─────────────────────────────────────────────────────────────────────────────────────────────────────
/** La cause qui rend une grille mal formée, ou `null` si elle est bien formée. */
export function causeDeGrilleMalFormee(g) {
  if (g === null || typeof g !== 'object' || Array.isArray(g)) return "la grille n'est pas un objet";
  for (const cle of ['reference', 'grille', 'extensions', 'nomDeTest', 'chemins', 'cheminsDuProjet']) if (!Object.hasOwn(g, cle)) return `${cle} absent`;
  if (g.grille === null || typeof g.grille !== 'object' || Array.isArray(g.grille)) return "grille n'est pas un objet";
  for (const c of CRITICITES) {
    const parGenre = g.grille[c];
    if (parGenre === undefined) return `grille.${c} absent`;
    if (parGenre === null || typeof parGenre !== 'object' || Array.isArray(parGenre)) return `grille.${c} n'est pas un objet`;
    for (const genre of GENRES) {
      const n = parGenre[genre];
      if (n === undefined) return `grille.${c}.${genre} absent`;
      if (!Array.isArray(n) || n.length === 0) return `grille.${c}.${genre} : attendu une liste non vide de niveaux`;
      for (const x of n) if (!NIVEAUX.includes(x)) return `grille.${c}.${genre} : niveau ${JSON.stringify(x)} hors de P0, P1, P2`;
    }
  }
  if (!Array.isArray(g.extensions) || g.extensions.length === 0 || g.extensions.some((e) => typeof e !== 'string' || !e.startsWith('.'))) return 'extensions : attendu une liste non vide d\'extensions (".ts")';
  if (typeof g.nomDeTest !== 'string' || g.nomDeTest === '') return 'nomDeTest : attendu une expression régulière non vide';
  try {
    new RegExp(g.nomDeTest);
  } catch {
    return `nomDeTest : expression régulière illisible (${g.nomDeTest})`;
  }
  for (const cle of ['chemins', 'cheminsDuProjet']) {
    if (!Array.isArray(g[cle])) return `${cle} n'est pas une liste`;
    for (const [i, l] of g[cle].entries()) {
      if (l === null || typeof l !== 'object' || typeof l.motif !== 'string' || l.motif.trim() === '') return `${cle}[${i}] : motif vide`;
      if (!NIVEAUX.includes(l.niveau)) return `${cle}[${i}] : niveau ${JSON.stringify(l.niveau)} hors de P0, P1, P2`;
    }
  }
  return null;
}

/**
 * La grille du fichier `chemin` : l'objet lu, compilé (`nomDeTestRe`) ; `null` quand le fichier n'existe pas.
 * Lève `Illisible` sur une grille mal formée, avec un message qui nomme le fichier et la cause.
 */
export function lireGrille(chemin = GRILLE, racine = process.cwd()) {
  if (!existsSync(chemin)) return null;
  const nom = nomAffiche(chemin, racine);
  let g;
  try {
    g = JSON.parse(lireSur(racine, chemin, { ailleurs: dirname(chemin) }));
  } catch (e) {
    throw new Illisible(`${nom} : JSON illisible (${e.message.split('\n')[0]})`);
  }
  const cause = causeDeGrilleMalFormee(g);
  if (cause) throw new Illisible(`${nom} : ${cause}`);
  return { ...g, nomDeTestRe: new RegExp(g.nomDeTest) };
}

/** `matchesGlob` de la CLI : `**` vaut zéro, un ou plusieurs segments, `*` une partie d'un segment, le reste littéral. */
export function correspond(chemin, motif) {
  let source = '';
  for (let i = 0; i < motif.length; i += 1) {
    const c = motif[i];
    if (c === '*' && motif[i + 1] === '*') {
      const suivi = motif[i + 2] === '/';
      source += suivi ? '(?:.*/)?' : '.*';
      i += suivi ? 2 : 1;
    } else if (c === '*') source += '[^/]*';
    else source += c.replace(/[?+.^${}()|[\]\\]/g, '\\$&');
  }
  return new RegExp(`^${source}$`).test(chemin);
}

const nomDe = (chemin) => chemin.slice(chemin.lastIndexOf('/') + 1);
/** Un fichier de recette (`recette.*`, `*.recette.*`) : il ne prouve rien, comme dans la CLI. */
export const estRecette = (chemin) => nomDe(chemin).startsWith('recette.') || nomDe(chemin).includes('.recette.');

/** Le motif de `cheminsDuProjet` qui range `chemin`, ou `undefined`. */
const motifDuProjet = (chemin, grille) => grille.cheminsDuProjet.find((l) => correspond(chemin, l.motif));
/** Le niveau que la seule table `chemins` donne à `chemin`, ou `null`. */
export function niveauDeLaTable(chemin, grille) {
  if (!grille.extensions.some((e) => chemin.endsWith(e)) || !grille.nomDeTestRe.test(nomDe(chemin))) return null;
  return grille.chemins.find((l) => correspond(chemin, l.motif))?.niveau ?? null;
}
/** Le niveau d'un fichier de test, `categorize` de la CLI : `cheminsDuProjet` d'abord, seul ; puis `chemins`. `null` : hors table. */
export function niveauDuChemin(chemin, grille) {
  if (!grille.extensions.some((e) => chemin.endsWith(e)) || estRecette(chemin)) return null;
  const projet = motifDuProjet(chemin, grille);
  if (projet) return projet.niveau;
  return niveauDeLaTable(chemin, grille);
}

/** Les niveaux acceptés pour un cas de `genre` d'une règle de criticité `criticite` (`null` : à classer). */
export const niveauxAcceptes = (grille, criticite, genre) => grille.grille[criticite ?? 'aClasser'][genre];
/** « P2 », « P1 ou P2 », « tout niveau ». */
export function niveauxEnMots(niveaux) {
  if (NIVEAUX.every((n) => niveaux.includes(n))) return 'tout niveau';
  return niveaux.length === 1 ? niveaux[0] : `${niveaux.slice(0, -1).join(', ')} ou ${niveaux.at(-1)}`;
}

// ── Les tests ─────────────────────────────────────────────────────────────────────────────────────────────────────
/** `{ skip }` ou `{ todo }` dans un objet encore ouvert de la ligne (option de node:test). */
function optionMorte(texte) {
  let ouvert = false;
  let precedent = '';
  for (const [jeton] of texte.matchAll(/(?:skip|todo)\s*:|\S/g)) {
    if (jeton.length > 1) {
      if (ouvert && (precedent === '{' || precedent === ',')) return true;
      precedent = ':';
      continue;
    }
    if (jeton === '{') ouvert = true;
    else if (jeton === '}') ouvert = false;
    precedent = jeton;
  }
  return false;
}
const modificateurs = (texte) => texte.split('.').filter(Boolean);
/** `{ mort, conditionnel }` de l'appel qui commence `suite` (le texte de la ligne depuis l'appel). */
function etatDeLAppel(nom, mods, suite) {
  const m = modificateurs(mods);
  return { mort: nom.startsWith('x') || m.some((x) => MORTS.has(x)) || optionMorte(suite), conditionnel: m.some((x) => CONDITIONNELS.has(x)) };
}
const indentation = (l) => /^\s*/.exec(l)[0].replace(/\t/g, '  ').length;
const commentee = (l) => /^\s*(?:\/\/|\/?\*)/.test(l);

/**
 * Les titres de test étiquetés d'un texte : `[{ titre, etiquettes: [{ regle, cas }], mort, conditionnel }]`, `cas`
 * valant `null` pour une étiquette de règle sans cas. L'étiquette se lit partout dans le titre. Un test est mort quand
 * son appel ou un bloc qui l'englobe (par l'indentation) l'est ; `conditionnel` quand l'un d'eux porte `skipIf` ou `runIf`.
 */
export function titresEtiquetes(texte) {
  const lignes = texte.split(/\r?\n/);
  const rendus = [];
  /** L'état de l'appel de la ligne `i` (nom, modificateurs, suite de la ligne), et des blocs qui l'englobent. */
  const etatEnglobe = (i, nom, mods, suite) => {
    let { mort, conditionnel } = etatDeLAppel(nom, mods, suite);
    let niveau = indentation(lignes[i]);
    for (let j = i - 1; j >= 0 && niveau > 0; j--) {
      if (lignes[j].trim() === '' || commentee(lignes[j]) || indentation(lignes[j]) >= niveau) continue;
      niveau = indentation(lignes[j]);
      const bloc = APPEL_SANS_TITRE.exec(lignes[j]);
      if (!bloc) continue;
      const e = etatDeLAppel(bloc[1], bloc[2], lignes[j].slice(bloc.index));
      mort ||= e.mort;
      conditionnel ||= e.conditionnel;
    }
    return { mort, conditionnel };
  };
  const rendre = (titre, etat) => {
    const etiquettes = [...titre.matchAll(ETIQUETTE)].map((e) => ({ regle: e[1], cas: e[2] ?? null }));
    if (etiquettes.length > 0) rendus.push({ titre, etiquettes, ...etat });
  };
  for (let i = 0; i < lignes.length; i++) {
    if (commentee(lignes[i])) continue;
    for (const m of lignes[i].matchAll(APPEL)) rendre(m[4], etatEnglobe(i, m[1], m[2], lignes[i].slice(m.index)));
    // Le titre seul sur sa ligne, l'appel ouvert à la ligne d'avant (`it(`, ou `it.each([…])(` sur plusieurs lignes) :
    // la forme que Prettier rend pour un titre long.
    const seul = /^\s*(['"`])((?:\\.|(?!\1)[^\\\n])*)\1\s*,?\s*$/.exec(lignes[i]);
    if (!seul) continue;
    let p = i - 1;
    while (p >= 0 && lignes[p].trim() === '') p--;
    if (p < 0 || !/\(\s*$/.test(lignes[p])) continue;
    let appel = null;
    for (let k = p; k >= 0 && k >= p - 200; k--) {
      if (k < p && indentation(lignes[k]) !== indentation(lignes[p])) continue;
      const a = new RegExp(`^\\s*${APPEL_SANS_TITRE.source.replace(/^\\b/, '')}`).exec(lignes[k]);
      if (a) {
        appel = { k, a };
        break;
      }
      if (k < p) break;
    }
    if (appel) rendre(seul[2], etatEnglobe(appel.k, appel.a[1], appel.a[2], lignes[appel.k].slice(appel.a.index)));
  }
  return rendus;
}

const lsFiles = (racine, args) => execFileSync('git', ['ls-files', '-z', ...args], { cwd: racine, encoding: 'utf8', maxBuffer: 1 << 28 }).split('\0').filter(Boolean);
/** Les fichiers suivis par git sous `racine`, et les non suivis que git n'ignore pas. */
export function fichiersDuDepot(racine) {
  return [...new Set([...lsFiles(racine, []), ...lsFiles(racine, ['--others', '--exclude-standard'])])].filter((c) => existsSync(join(racine, c)) && lstatSync(join(racine, c)).isFile()).sort();
}

/**
 * Les fichiers de test à lire parmi `fichiers` : un nom de test (au sens large) ou un motif de `cheminsDuProjet`, une
 * extension lue par la grille (ou `.jsx`, `.cts`, rendus hors table). Sans grille, les noms de test seuls.
 */
export function fichiersDeTest(racine, grille = null, fichiers = null) {
  const tous = fichiers ?? fichiersDuDepot(racine);
  const extensions = [...(grille?.extensions ?? ['.ts', '.tsx', '.mts', '.js', '.mjs', '.cjs']), ...EXTENSIONS_LARGES];
  return tous.filter((c) => extensions.some((e) => c.endsWith(e)) && !estRecette(c) && (NOM_DE_TEST_LARGE.test(nomDe(c)) || (grille !== null && grille.nomDeTestRe.test(nomDe(c))) || (grille !== null && motifDuProjet(c, grille))));
}

/** Les fichiers de règle du registre, par identifiant : `docs/metier/regles/<ctx>/<RULE_…>.md`. */
export function fichiersDesRegles(racine, fichiers = null) {
  const regles = new Map();
  for (const chemin of fichiers ?? fichiersDuDepot(racine)) {
    if (!chemin.startsWith(`${REGLES}/`) || chemin.split('/').length !== REGLES.split('/').length + 2) continue;
    const id = nomDe(chemin).replace(/\.md$/, '');
    if (chemin.endsWith('.md') && ID_REGLE.test(id)) regles.set(id, chemin);
  }
  return regles;
}

/**
 * Le lecteur d'en-tête de règle : le calcul de la double relecture posé à côté de ce script (`scripts/chaine/`), puis
 * celui de la racine lue, puis celui du plugin. À côté d'abord : en relecture, la racine lue est l'arbre de la PR, et
 * seuls les scripts de la base se jouent. Lève `Absente` quand il manque ou ne lit pas les cas.
 */
export async function lecteurDEnTete(racine) {
  const chemin = [new URL('../chaine/double-relecture.mjs', import.meta.url).pathname, join(racine, 'scripts/chaine/double-relecture.mjs'), new URL('../../../../fusionner/scripts/double-relecture.mjs', import.meta.url).pathname].find(existsSync);
  if (!chemin) throw new Absente(`scripts/chaine/double-relecture.mjs introuvable (skill fusionner) : les en-têtes de règle ne se lisent pas ; ${REPOSE_LECTEUR}`);
  const lecteur = await import(pathToFileURL(chemin).href);
  if (typeof lecteur.casDeRegle !== 'function' || typeof lecteur.enTeteDeRegle !== 'function') throw new Absente(`scripts/chaine/double-relecture.mjs ne lit pas les cas (posé avant 9.39.0) ; ${REPOSE_LECTEUR}`);
  return lecteur;
}

/** Le lecteur rend-il le genre des cas (`genres`, posé avec ce ticket) ? */
export const lecteurAvecGenres = (lecteur) => Array.isArray(lecteur.casDeRegle('---\nid: RULE_X_Y-1\n---\n').genres);
const SANS_GENRES = `scripts/chaine/double-relecture.mjs ne rend pas le genre des cas (\`genres\`, posé avant ce compte des niveaux) ; ${REPOSE_LECTEUR}`;

/**
 * Ce que l'en-tête d'une règle dit : `{ criticite, cas, genres, close }`. `lecteur` : `{ enTeteDeRegle, casDeRegle }`.
 * Lève une erreur sur un en-tête illisible. `genres` vaut `null` avec un lecteur d'avant les genres.
 */
export function regleSelonLEnTete(contenu, lecteur) {
  const { niveau, enVigueur } = lecteur.enTeteDeRegle(contenu);
  const lu = lecteur.casDeRegle(contenu);
  const garder = lu.cas.map((c) => typeof c === 'string' && c !== '');
  return {
    criticite: niveau,
    cas: lu.cas.filter((_, i) => garder[i]),
    genres: Array.isArray(lu.genres) ? lu.genres.filter((_, i) => garder[i]) : null,
    close: !enVigueur,
  };
}

/** Refuse un cas sans genre ou d'un genre hors des quatre : le fichier de la règle, le cas et la valeur lue nommés. */
function verifierGenres(fichier, r) {
  r.cas.forEach((c, i) => {
    const g = r.genres[i];
    if (!GENRES.includes(g)) throw new Illisible(`${fichier} : le cas ${c} ${g === null || g === undefined ? 'n\'a pas de genre (`kind`)' : `a un genre illisible (${JSON.stringify(g)})`} : attendu nominal, edge, invalid ou refusal`);
  });
}

/**
 * Le compte, sans entrée ni sortie : `regles` est une Map identifiant → `{ fichier, criticite, close, cas, genres }` ;
 * `tests` une liste `{ chemin, texte }` ; `grille`, la grille lue ; `seule`, l'identifiant d'une règle à rendre seule,
 * ou `seules`, l'ensemble des règles à rendre (`null` : toutes). Les étiquettes rendues sont celles de ces règles.
 * Rend `{ regles, etiquettesSansCas, horsTable, conditionnels }`.
 */
export function compter({ regles, tests, grille, seule = null, seules = seule === null ? null : new Set([seule]) }) {
  const preuves = new Map();
  const conditionnels = new Map();
  for (const [id, r] of regles) preuves.set(id, new Map(r.cas.map((c) => [c, []])));
  const etiquettesSansCas = [];
  const horsTable = [];
  for (const { chemin, texte } of tests) {
    const niveau = niveauDuChemin(chemin, grille);
    for (const { titre, etiquettes, mort, conditionnel } of titresEtiquetes(texte)) {
      const vues = etiquettes.filter(({ regle, cas }) => cas !== null && (seules === null || seules.has(regle)));
      if (vues.length === 0) continue;
      if (conditionnel) for (const { regle, cas } of vues) conditionnels.set(`${regle}#${cas}`, [...(conditionnels.get(`${regle}#${cas}`) ?? []), chemin]);
      if (mort) continue;
      if (niveau === null) {
        horsTable.push({ chemin, titre, etiquettes: vues.map(({ regle, cas }) => `${regle}#${cas}`) });
        continue;
      }
      for (const { regle, cas } of vues) {
        const etiquette = `${regle}#${cas}`;
        if (!regles.has(regle)) etiquettesSansCas.push({ chemin, titre, etiquette, raison: 'règle absente du registre' });
        else if (!preuves.get(regle).has(cas)) etiquettesSansCas.push({ chemin, titre, etiquette, raison: "cas que l'en-tête de la règle ne déclare pas" });
        else preuves.get(regle).get(cas).push({ chemin, titre, niveau });
      }
    }
  }
  const rendues = [...regles]
    .filter(([id]) => seules === null || seules.has(id))
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([id, r]) => ({
      regle: id,
      fichier: r.fichier,
      criticite: r.criticite,
      enVigueur: !r.close,
      cas: [...preuves.get(id)].map(([c, p], i) => {
        const genre = r.genres[i];
        const niveaux = niveauxAcceptes(grille, r.criticite, genre);
        const prouve = p.some((x) => niveaux.includes(x.niveau));
        return { id: c, genre, niveaux, preuves: p, prouve, ...(prouve ? {} : { manque: { raison: p.length === 0 ? 'no-proof' : 'level-too-low', niveaux } }) };
      }),
    }));
  return { regles: rendues, etiquettesSansCas, horsTable, conditionnels };
}

// ── La comparaison avec l'index ───────────────────────────────────────────────────────────────────────────────────
const verdict = (prouve, raison) => (prouve ? 'prouvé' : raison);
/**
 * Les écarts entre le compte du script et l'index (`rules[].cases[]`), cas par cas : `[{ cas, script, index, cause }]`.
 * Seul le verdict compte (`proven`, puis `missing.reason`). `motifsDuManifeste` : les motifs `proofs[]` du manifeste.
 */
export function comparer({ compte, index, grille, motifsDuManifeste = [], conditionnels = new Map() }) {
  const parCle = new Map((Array.isArray(index?.rules) ? index.rules : []).filter((r) => typeof r?.key === 'string').map((r) => [r.key, r]));
  const ecarts = [];
  for (const r of compte.regles) {
    const lue = parCle.get(r.regle);
    const casLus = new Map((Array.isArray(lue?.cases) ? lue.cases : []).filter((c) => typeof c?.id === 'string').map((c) => [c.id, c]));
    for (const c of r.cas) {
      const cle = `${r.regle}#${c.id}`;
      const script = c.prouve ? 'prouvé' : c.manque.raison === 'level-too-low' ? `level-too-low (${[...new Set(c.preuves.map((p) => p.niveau))].sort().join(', ')})` : 'no-proof';
      const ic = casLus.get(c.id);
      if (!ic) {
        ecarts.push({ cas: cle, script, index: 'absent', cause: "cas ou règle absents de l'index : index à régénérer" });
        continue;
      }
      const vi = verdict(ic.proven === true, ic.missing?.reason ?? 'no-proof');
      if (vi === verdict(c.prouve, c.manque?.raison)) continue;
      const fichiersIndex = new Set((Array.isArray(ic.proofs) ? ic.proofs : []).map((p) => p?.file).filter((f) => typeof f === 'string'));
      const fichiersScript = new Set(c.preuves.map((p) => p.chemin));
      const tous = [...new Set([...fichiersIndex, ...fichiersScript])];
      let cause = 'cause inconnue';
      if (conditionnels.has(cle)) cause = 'test à condition (`skipIf` ou `runIf`) : la CLI le compte, ce script non';
      else if (tous.some((f) => motifsDuManifeste.some((m) => correspond(f, m)))) cause = 'fichier rangé par un motif `proofs[]` du manifeste Anchorpost';
      else if (tous.some((f) => motifDuProjet(f, grille) && motifDuProjet(f, grille).niveau !== niveauDeLaTable(f, grille))) cause = 'table des chemins du projet (`cheminsDuProjet`) différente de la CLI';
      else if ([...fichiersIndex].some((f) => !fichiersScript.has(f))) cause = 'la CLI lit une forme que ce script ne lit pas (aide de test importée, titre calculé, ré-export)';
      else if ([...fichiersScript].some((f) => !fichiersIndex.has(f))) cause = 'ce script compte un test que la CLI écarte (test sauté par une aide importée, CLI construite non lancée par un `.e2e-cli.spec.ts`)';
      ecarts.push({ cas: cle, script, index: vi, cause });
    }
  }
  return ecarts;
}
export const ligneDeComparaison = (e) => `${e.cas} — script : ${e.script} ; index : ${e.index} — ${e.cause}`;

/** Les motifs `proofs[]` du manifeste Anchorpost, pour le seul diagnostic de la comparaison ; illisible : aucun. */
function motifsDuManifeste(racine) {
  try {
    const m = JSON.parse(lireSur(racine, MANIFESTE));
    return (Array.isArray(m?.proofs) ? m.proofs : []).map((p) => p?.pattern).filter((p) => typeof p === 'string' && p !== '');
  } catch {
    return [];
  }
}

// ── Le rapport ────────────────────────────────────────────────────────────────────────────────────────────────────
/**
 * Les règles lues dans les en-têtes (Map identifiant → `{ fichier, criticite, cas, genres, close }`).
 * Lève `Illisible` sur un en-tête illisible, ou un genre de cas illisible dans une règle de `seules` (toutes si `null`),
 * `Absente` sur un lecteur absent ou sans `genres`.
 */
async function reglesLues(racine, fichiers, seules = null) {
  const lecteur = await lecteurDEnTete(racine);
  if (!lecteurAvecGenres(lecteur)) throw new Absente(SANS_GENRES);
  const regles = new Map();
  for (const [id, fichier] of fichiers) {
    let r;
    try {
      r = regleSelonLEnTete(lireSur(racine, fichier), lecteur);
    } catch (e) {
      throw new Illisible(`${fichier} : en-tête illisible (${e.message})`);
    }
    if (seules === null || seules.has(id)) verifierGenres(fichier, r);
    regles.set(id, { fichier, ...r });
  }
  return regles;
}

/**
 * Le rapport entier pour le projet de `racine` (et la seule règle `seule`, si elle est donnée, ou les règles de
 * l'ensemble `seules`). `grille` : la grille lue (par défaut celle posée à côté de ce script) ; absente, `Absente`.
 */
export async function rapport(racine, seule = null, { grille: donnee, seules: donnees = null } = {}) {
  const source = sourceDesCas(racine);
  if (source === 'hors-pivot') return { source, regles: [], etiquettesSansCas: [], horsTable: [] };
  const grille = donnee ?? lireGrille(GRILLE, racine);
  if (!grille) throw new Absente(`${nomAffiche(GRILLE, racine)} absente : le niveau des preuves ne se compte pas ; ${REPOSE_GRILLE}`);
  const fichiers = fichiersDuDepot(racine);
  const parId = fichiersDesRegles(racine, fichiers);
  if (seule !== null && !parId.has(seule)) throw new Illisible(`${seule} : règle introuvable sous ${REGLES}/<ctx>/${seule}.md`);
  const seules = seule !== null ? new Set([seule]) : donnees;
  const regles = await reglesLues(racine, parId, seules);
  const tests = fichiersDeTest(racine, grille, fichiers).map((chemin) => ({ chemin, texte: lireSur(racine, chemin) }));
  const { conditionnels, ...compte } = compter({ regles, tests, grille, seules });
  if (source !== 'index') return { source, ...compte };
  const index = lireJson(racine, INDEX);
  return { source, ...compte, comparaison: comparer({ compte, index, grille, motifsDuManifeste: motifsDuManifeste(racine), conditionnels }) };
}

// ── --exigences ───────────────────────────────────────────────────────────────────────────────────────────────────
const ligneDEnTete = (nom) => new RegExp(`^(?:[-*][ \\t]+)?\\**${nom}\\**\\s*:\\**\\s*(.*)$`, 'i');
/** Les règles que citent `Règles:` et `Prouve:` d'un texte de ticket (lignes d'avant la première section) ; `null` sans aucune des deux lignes. */
export function reglesDuTicket(texte) {
  const lignes = texte.split(/\r?\n/);
  const fin = lignes.findIndex((l) => /^## /.test(l));
  let vue = false;
  const ids = [];
  for (const l of fin === -1 ? lignes : lignes.slice(0, fin)) {
    const m = ligneDEnTete('Règles').exec(l) ?? ligneDEnTete('Prouve').exec(l);
    if (!m) continue;
    vue = true;
    for (const [id] of m[1].matchAll(/RULE_[A-Z0-9]+_[A-Z0-9]+-[1-9][0-9]*/g)) if (!ids.includes(id)) ids.push(id);
  }
  return vue ? ids : null;
}

/** Une ligne de `## Surfaces` pour un cas. */
export const ligneDExigence = (regle, cas, genre, niveaux) => `| ${regle}#${cas} | \`{{fichier de test prévu}}\` « [${regle}#${cas}] … » — ${genre}, niveau exigé : ${niveauxEnMots(niveaux)} |`;

/** `{ lignes, alertes }` de `--exigences` pour le ticket `fichier`. Lève `Illisible` (sortie 2). */
export async function exigences(racine, fichier, { grille: donnee } = {}) {
  let texte;
  try {
    texte = lireSur(racine, fichier);
  } catch (e) {
    throw new Illisible(`${fichier} : ticket illisible (${e.code ?? e.message})`);
  }
  const ids = reglesDuTicket(texte);
  if (ids === null || ids.length === 0) throw new Illisible(`${fichier} : ticket illisible : aucune ligne \`Règles:\` ni \`Prouve:\` qui cite une règle`);
  const grille = donnee ?? lireGrille(GRILLE, racine);
  if (!grille) throw new Illisible(`${nomAffiche(GRILLE, racine)} absente : sans grille, le niveau exigé se lit dans la grille de la fiche des tests du projet (.claude/rules/tests.md) ; ${REPOSE_GRILLE}`);
  const source = sourceDesCas(racine);
  const parId = fichiersDesRegles(racine);
  for (const id of ids) if (!parId.has(id)) throw new Illisible(`${id} : règle introuvable sous ${REGLES}/<ctx>/${id}.md`);
  let regles;
  try {
    regles = await reglesLues(racine, new Map(ids.map((id) => [id, parId.get(id)])));
  } catch (e) {
    throw e instanceof Illisible ? e : new Illisible(e.message);
  }
  const deLIndex = new Map();
  if (source === 'index') for (const r of lireJson(racine, INDEX).rules ?? []) if (typeof r?.key === 'string') deLIndex.set(r.key, ['low', 'medium', 'high'].includes(r.criticality?.level) ? r.criticality.level : null);
  const lignes = [];
  const alertes = [];
  for (const id of ids) {
    const r = regles.get(id);
    if (r.close) continue;
    const criticite = deLIndex.has(id) ? deLIndex.get(id) : r.criticite;
    if (r.cas.length === 0) {
      alertes.push(`${id} ne déclare aucun cas : les écrire par le skill criticite (/maj-skills:criticite ${id}) avant le découpage`);
      continue;
    }
    if (!criticite) alertes.push(`${id} est à classer (aucune criticité) : ses lignes sont rendues au niveau aClasser ; la classer par le skill criticite (/maj-skills:criticite ${id}) avant le découpage`);
    r.cas.forEach((c, i) => lignes.push(ligneDExigence(id, c, r.genres[i], niveauxAcceptes(grille, criticite, r.genres[i]))));
  }
  return { lignes, alertes };
}

// ── --controle ────────────────────────────────────────────────────────────────────────────────────────────────────
const git = (racine, args) => execFileSync('git', args, { cwd: racine, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 28 });
/** Le sha de `base`, ou `null` si git ne la lit pas. */
function shaDe(racine, base) {
  try {
    return git(racine, ['rev-parse', '--verify', '--quiet', `${base}^{commit}`]).trim() || null;
  } catch {
    return null;
  }
}
/** Les fichiers changés entre la base (son point de départ commun avec HEAD) et l'arbre de travail, non suivis non ignorés compris. */
export function fichiersChanges(racine, sha) {
  let depart = sha;
  try {
    depart = git(racine, ['merge-base', sha, 'HEAD']).trim() || sha;
  } catch {
    // Pas d'ancêtre commun lisible (dépôt sans commit) : la base elle-même.
  }
  const suivis = git(racine, ['diff', '--name-only', '-z', '--no-renames', depart]).split('\0').filter(Boolean);
  return [...new Set([...suivis, ...lsFiles(racine, ['--others', '--exclude-standard'])])].sort();
}

/**
 * Les règles que juge `--controle` : une règle dont le fichier change, une règle qu'une étiquette d'un fichier de test
 * changé nomme, une règle citée par `Règles:` ou `Prouve:` d'un ticket changé.
 */
export function reglesTouchees({ changes, parId, tests, lireTexte }) {
  const touchees = new Set();
  const changesSet = new Set(changes);
  for (const [id, f] of parId) if (changesSet.has(f)) touchees.add(id);
  for (const t of tests) if (changesSet.has(t)) for (const { etiquettes } of titresEtiquetes(lireTexte(t))) for (const { regle } of etiquettes) touchees.add(regle);
  for (const c of changes)
    if (c.endsWith('.issue.md')) {
      const texte = lireTexte(c);
      if (texte !== null) for (const id of reglesDuTicket(texte) ?? []) touchees.add(id);
    }
  return touchees;
}

/** `{ lignes, refus }` de `--controle` ; `lignes` sont à afficher, `refus` vaut `true` quand la sortie est 1. Lève `Illisible`. */
export async function controle(racine, { base = null, grille: donnee } = {}) {
  const source = sourceDesCas(racine);
  if (source === 'hors-pivot') return { lignes: ['hors du pivot 3 : rien à contrôler'], refus: false };
  const mode = modeDesPreuves(racine);
  const grille = donnee ?? lireGrille(GRILLE, racine);
  if (!grille) return { lignes: [`${nomAffiche(GRILLE, racine)} absente : contrôle des preuves sauté ; ${REPOSE_GRILLE}`], refus: false };
  const sha = shaDe(racine, base ?? BASE_PAR_DEFAUT);
  if (!sha) {
    if (base !== null) throw new Illisible(`base ${base} illisible : git ne la lit pas`);
    return { lignes: [`base ${BASE_PAR_DEFAUT} illisible : contrôle sauté`], refus: false };
  }
  const fichiers = fichiersDuDepot(racine);
  const parId = fichiersDesRegles(racine, fichiers);
  const lireTexte = (c) => (existsSync(join(racine, c)) ? lireSur(racine, c) : null);
  const tests = new Set(fichiersDeTest(racine, grille, fichiers));
  const changes = fichiersChanges(racine, sha).filter((c) => !c.endsWith('.issue.md') || existsSync(join(racine, c)));
  const touchees = reglesTouchees({ changes, parId, tests: changes.filter((c) => tests.has(c)), lireTexte });
  let compte;
  try {
    compte = await rapport(racine, null, { grille, seules: touchees });
  } catch (e) {
    if (e instanceof Absente) return { lignes: [`${e.message} : contrôle des preuves sauté`], refus: false };
    throw e;
  }
  const juge = (id) => touchees.has(id);
  const lignes = [];
  let ecartsQuiRefusent = 0;
  if (source === 'en-têtes') {
    for (const r of compte.regles) {
      if (!juge(r.regle) || !r.enVigueur) continue;
      for (const c of r.cas) {
        if (c.prouve) continue;
        ecartsQuiRefusent += 1;
        const detail = c.manque.raison === 'level-too-low' ? `level-too-low : ${c.preuves.map((p) => `${p.chemin} (${p.niveau})`).join(', ')}` : 'no-proof';
        lignes.push(`${r.regle}#${c.id} — ${c.genre} — exige ${niveauxEnMots(c.niveaux)} — ${detail}`);
      }
    }
    for (const e of compte.etiquettesSansCas) {
      if (!juge(e.etiquette.split('#')[0])) continue;
      ecartsQuiRefusent += 1;
      lignes.push(`${e.chemin} : l'étiquette [${e.etiquette}] de « ${e.titre} » vise un ${e.raison}`);
    }
  }
  for (const h of compte.horsTable) {
    const vues = h.etiquettes.filter((e) => juge(e.split('#')[0]));
    if (vues.length > 0) lignes.push(`${h.chemin} : aucun motif de la grille ne range ce fichier : « ${h.titre} » ne prouve pas ${vues.join(', ')} (avertissement)`);
  }
  for (const e of compte.comparaison ?? []) if (juge(e.cas.split('#')[0])) lignes.push(`comparaison avec l'index (avertissement) : ${ligneDeComparaison(e)}`);
  const refus = source === 'en-têtes' && mode === 'enforce' && ecartsQuiRefusent > 0;
  if (lignes.length > 0) lignes.push(`mode ${source === 'index' ? "de l'index : ce contrôle n'avertit que, le gate preuves (socle-tests) refuse" : `${mode} (regles.preuves de ${CONTRAT})`}`);
  return { lignes, refus };
}

// ── --reposer-grille ──────────────────────────────────────────────────────────────────────────────────────────────
/** Écrit `scripts/verify/preuves-grille.json` sous `racine` d'après la grille du plugin `source`. Rend le chemin écrit. Lève `Illisible`. */
export function reposerGrille(racine, source) {
  const plugin = lireGrille(isAbsolute(source) ? source : join(racine, source), racine);
  if (!plugin) throw new Illisible(`${source} : grille du plugin introuvable`);
  const cible = join(racine, GRILLE_DU_PROJET);
  const projet = lireGrille(cible, racine);
  const texteDuPlugin = lireSur(racine, source, { ailleurs: dirname(isAbsolute(source) ? source : join(racine, source)) });
  let texte;
  if (!projet || JSON.stringify(projet.cheminsDuProjet) === JSON.stringify(plugin.cheminsDuProjet)) texte = texteDuPlugin;
  else {
    const brut = JSON.parse(texteDuPlugin);
    brut.cheminsDuProjet = projet.cheminsDuProjet;
    texte = `${JSON.stringify(brut, null, 2)}\n`;
  }
  mkdirSync(dirname(cible), { recursive: true });
  if (!existsSync(cible) || lireSur(racine, GRILLE_DU_PROJET) !== texte) writeFileSync(cible, texte);
  return GRILLE_DU_PROJET;
}

// ── La ligne de commande ──────────────────────────────────────────────────────────────────────────────────────────
const principal = (() => {
  try {
    return realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1]);
  } catch {
    return false;
  }
})();
if (principal) {
  const args = process.argv.slice(2);
  const usage = () => {
    console.error(
      [
        'usage, depuis la racine du projet :',
        '  node scripts/verify/preuves-cas.mjs [<RULE_<CTX>_<TRI>-<n>>]',
        '  node scripts/verify/preuves-cas.mjs --exigences <fichier du ticket>',
        '  node scripts/verify/preuves-cas.mjs --controle [--base <ref>]',
        '  node scripts/verify/preuves-cas.mjs --reposer-grille <grille du plugin>',
      ].join('\n'),
    );
    process.exit(2);
  };
  const racine = process.cwd();
  try {
    if (args[0] === '--exigences') {
      if (args.length !== 2) usage();
      const { lignes, alertes } = await exigences(racine, args[1]);
      if (lignes.length > 0) process.stdout.write(`${lignes.join('\n')}\n`);
      for (const a of alertes) console.error(`preuves-cas : ${a}`);
      process.exit(alertes.length > 0 ? 1 : 0);
    } else if (args[0] === '--controle') {
      if (!(args.length === 1 || (args.length === 3 && args[1] === '--base' && args[2] !== ''))) usage();
      const { lignes, refus } = await controle(racine, { base: args[2] ?? null });
      for (const l of lignes) console.log(`preuves-cas : ${l}`);
      process.exit(refus ? 1 : 0);
    } else if (args[0] === '--reposer-grille') {
      if (args.length !== 2) usage();
      console.log(`preuves-cas : ${reposerGrille(racine, args[1])} reposée`);
    } else {
      if (args.length > 1 || (args.length === 1 && !ID_REGLE.test(args[0]))) usage();
      process.stdout.write(`${JSON.stringify(await rapport(racine, args[0] ?? null), null, 2)}\n`);
    }
  } catch (e) {
    console.error(`preuves-cas : ${e.message}`);
    process.exit(2);
  }
}
