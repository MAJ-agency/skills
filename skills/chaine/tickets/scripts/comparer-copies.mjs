#!/usr/bin/env node
// Compare les scripts qu'un projet a copiés du plugin avec toutes les versions que le plugin a publiées. Ne modifie rien.
//
//   node <dossier du skill tickets>/scripts/comparer-copies.mjs      depuis le projet, sans argument
//
// Pour chaque fichier du relevé `empreintes.json` (écrit par `scripts/empreintes-des-scripts.mjs` du dépôt du plugin) :
//   - absente : rien à ce chemin ;
//   - conforme : le contenu est à l'octet celui d'une version du plugin, fins de ligne `\r\n` ramenées à `\n` ;
//   - à vérifier : le contenu diffère, la suite des lexèmes est celle d'une version. Des lexèmes égaux ne prouvent pas un
//     même calcul (les parenthèses n'y sont pas) : ce n'est jamais « conforme » ;
//   - différente : tout le reste, dont un dossier, un lien symbolique et un fichier que le lecteur ne sait pas lire.
// Le plugin installé n'a pas son historique : une ligne qui nomme une version donne aussi `objet`, l'identifiant git de
// son contenu, à lire par l'API de GitHub (skill `tickets`, « Comparer les copies d'un projet »).
// Sorties : 0 tout est conforme ou absent ; 1 une copie à vérifier ou différente ; 2 argument, hors d'un dépôt git, relevé
// absent ou illisible, ou chemin que le système refuse de lire.
// Ce script reste dans le plugin : il n'est pas copié dans les projets.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { lstatSync, readFileSync, realpathSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const PLUGIN = fileURLToPath(new URL('../../../..', import.meta.url));
const RELEVE = fileURLToPath(new URL('empreintes.json', import.meta.url));

export const ABSENTE = 'absente';
export const CONFORME = 'conforme';
export const A_VERIFIER = 'à vérifier';
export const DIFFERENTE = 'différente';

const sha256 = (donnees) => createHash('sha256').update(donnees).digest('hex');

/** L'empreinte des octets d'un fichier (ou d'un texte), `\r\n` ramené à `\n`. */
export function empreinteDuContenu(contenu) {
  // `latin1` rend un caractère par octet : l'aller-retour ne change aucun octet, même hors de l'UTF-8.
  return sha256(Buffer.from(Buffer.from(contenu).toString('latin1').replaceAll('\r\n', '\n'), 'latin1'));
}

/** L'identifiant git d'un contenu, celui de `git hash-object` : il ne dépend que des octets, ni d'un commit ni d'une fusion. */
export function objetGit(contenu) {
  const octets = Buffer.from(contenu);
  return createHash('sha1').update(`blob ${octets.length}\0`).update(octets).digest('hex');
}

/** Vrai si le fichier a des lexèmes : un module JavaScript. Un `.sh` n'en a pas. */
export const aDesLexemes = (chemin) => /\.[mc]js$/.test(chemin);

// Du plus long au plus court : `a + +b` et `a++ b` n'ont pas les mêmes lexèmes.
const PONCTUATION = [
  '>>>=', '...', '===', '!==', '**=', '<<=', '>>=', '>>>', '&&=', '||=', '??=', '=>', '==', '!=', '<=', '>=', '&&', '||',
  '??', '?.', '++', '--', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<', '>>', '**',
];
const BLANC = /\s/;
const FIN_DE_LIGNE = /[\n\r\u2028\u2029]/;
const NOM = /#?(?:[\p{ID_Start}$_]|\\u[\da-fA-F]{4}|\\u\{[\da-fA-F]+\})(?:[\p{ID_Continue}$\u200c\u200d]|\\u[\da-fA-F]{4}|\\u\{[\da-fA-F]+\})*/uy;
const NOM_NU = /^[\p{ID_Start}$_][\p{ID_Continue}$\u200c\u200d]*$/u;
const NOMBRE = /0[xXbBoO][\da-fA-F_]+n?|(?:\d[\d_]*(?:\.[\d_]*)?|\.\d[\d_]*)(?:[eE][+-]?[\d_]+)?n?/y;
const DRAPEAUX = /[\p{ID_Continue}$]*/uy;
/** Les mots après lesquels vient une expression : une barre y ouvre une expression régulière. */
const AVANT_UNE_EXPRESSION = new Set(['return', 'typeof', 'instanceof', 'in', 'of', 'new', 'delete', 'void', 'throw', 'case', 'do', 'else', 'yield', 'await', 'default', 'extends']);
const AVEC_CONDITION = new Set(['if', 'while', 'for', 'with']);
const FERME = { ')': '(', ']': '[', '}': '{' };

/**
 * Les lexèmes d'un module, `[{ genre, texte }]`, sans la ligne `#!`, les blancs ni les commentaires ; les parenthèses, les
 * points-virgules et les virgules y sont encore. Lève si une chaîne, un gabarit, un commentaire ou une expression
 * régulière n'est pas refermé. Ne vérifie ni les parenthèses, ni les crochets, ni les accolades.
 */
function lireLexemes(texte) {
  const lexemes = [];
  // Ce qui est ouvert : `{ ouvrant, avantRegex }`, `avantRegex` disant si une barre placée après la fermeture ouvre une
  // expression régulière (après `if (…)` ou un bloc) ou divise (après un appel ou un objet).
  const ouverts = [];
  let i = 0;
  let avantRegex = true;
  const erreur = (quoi, debut) => new SyntaxError(`${quoi}, ligne ${texte.slice(0, debut).split('\n').length}`);
  const ajouter = (genre, valeur, suite) => {
    lexemes.push({ genre, texte: valeur });
    avantRegex = suite;
  };
  const lu = (motif) => {
    motif.lastIndex = i;
    return motif.exec(texte)?.[0] ?? null;
  };
  // Un mot précédé d'un point est un nom de propriété, pas un mot du langage.
  const motDuLangage = (rang) => {
    const l = lexemes.at(rang);
    if (l?.genre !== 'nom') return null;
    const avant = lexemes.at(rang - 1);
    return avant?.genre === 'signe' && ['.', '?.'].includes(avant.texte) ? null : l.texte;
  };
  // Le morceau de gabarit qui commence en `i` (après « ` » ou « } ») : jusqu'à `${`, ou jusqu'au « ` » final.
  const lireGabarit = (debut) => {
    for (; i < texte.length; i++) {
      if (texte[i] === '\\') i++;
      else if (texte[i] === '`') {
        i++;
        return ajouter('gabarit', texte.slice(debut, i), false);
      } else if (texte.startsWith('${', i)) {
        i += 2;
        ouverts.push({ ouvrant: '`', debut });
        return ajouter('gabarit', texte.slice(debut, i), true);
      }
    }
    throw erreur('gabarit non refermé', debut);
  };
  const lireChaine = (debut) => {
    const guillemet = texte[i++];
    let valeur = '';
    for (; i < texte.length && texte[i] !== '\n' && texte[i] !== '\r'; i++) {
      if (texte[i] === guillemet) {
        i++;
        return ajouter('chaîne', valeur, false);
      }
      if (texte[i] === '\\') {
        i++;
        valeur += texte[i] === "'" || texte[i] === '"' ? texte[i] : `\\${texte[i] ?? ''}`;
      } else valeur += texte[i];
    }
    throw erreur('chaîne non refermée', debut);
  };
  const lireExpressionReguliere = (debut) => {
    let classe = false;
    for (i++; i < texte.length && !FIN_DE_LIGNE.test(texte[i]); i++) {
      if (texte[i] === '\\') {
        if (FIN_DE_LIGNE.test(texte[i + 1] ?? '\n')) break;
        i++;
      } else if (texte[i] === '[') classe = true;
      else if (texte[i] === ']') classe = false;
      else if (texte[i] === '/' && !classe) {
        i++;
        i += lu(DRAPEAUX).length;
        return ajouter('expression régulière', texte.slice(debut, i), false);
      }
    }
    throw erreur('expression régulière non refermée', debut);
  };
  const ouvrir = (ouvrant) => {
    let apres = false;
    if (ouvrant === '(') apres = AVEC_CONDITION.has(motDuLangage(-1)) || (motDuLangage(-1) === 'await' && motDuLangage(-2) === 'for');
    // Une accolade est un objet là où une expression est attendue, un bloc ailleurs (`) {`, `=> {`, `else {`, `class A {`).
    else if (ouvrant === '{') {
      const avant = lexemes.at(-1);
      const mot = motDuLangage(-1);
      if (avant === undefined) apres = true;
      else if (avant.genre === 'signe') apres = [')', '}', '{', ';', '=>'].includes(avant.texte);
      else if (mot !== null) apres = !AVANT_UNE_EXPRESSION.has(mot) || ['do', 'else'].includes(mot);
    }
    ouverts.push({ ouvrant, avantRegex: apres });
    ajouter('signe', ouvrant, true);
  };
  const fermer = (signe) => {
    // Une parenthèse de trop ou manquante ne fait pas perdre le gabarit ni l'accolade qui l'entourent.
    let rang = ouverts.length - 1;
    while (rang >= 0 && ouverts[rang].ouvrant !== FERME[signe] && ouverts[rang].ouvrant !== '`') rang--;
    const ouvert = ouverts[rang];
    if (ouvert?.ouvrant === '`') {
      if (signe !== '}') return ajouter('signe', signe, false);
      ouverts.length = rang;
      return lireGabarit(i - 1);
    }
    if (ouvert) ouverts.length = rang;
    return ajouter('signe', signe, ouvert?.avantRegex ?? false);
  };

  if (texte.startsWith('#!')) while (i < texte.length && !FIN_DE_LIGNE.test(texte[i])) i++;
  while (i < texte.length) {
    const debut = i;
    const c = texte[i];
    if (BLANC.test(c)) i++;
    else if (texte.startsWith('//', i)) while (i < texte.length && !FIN_DE_LIGNE.test(texte[i])) i++;
    else if (texte.startsWith('/*', i)) {
      const fin = texte.indexOf('*/', i + 2);
      if (fin < 0) throw erreur('commentaire non refermé', debut);
      i = fin + 2;
    } else if (c === "'" || c === '"') lireChaine(debut);
    else if (c === '`') {
      i++;
      lireGabarit(debut);
    } else if (c === '/' && avantRegex) lireExpressionReguliere(debut);
    else {
      const nombre = lu(NOMBRE);
      const nom = nombre === null ? lu(NOM) : null;
      if (nombre !== null) {
        i += nombre.length;
        ajouter('nombre', nombre, false);
      } else if (nom !== null) {
        i += nom.length;
        ajouter('nom', nom, false);
        avantRegex = AVANT_UNE_EXPRESSION.has(motDuLangage(-1));
      } else if ('([{'.includes(c)) {
        i++;
        ouvrir(c);
      } else if (')]}'.includes(c)) {
        i++;
        fermer(c);
      } else {
        let signe = PONCTUATION.find((p) => texte.startsWith(p, i)) ?? c;
        // `a?.5:b` : un point d'interrogation, puis le nombre `.5`.
        if (signe === '?.' && /\d/.test(texte[i + 2] ?? '')) signe = '?';
        i += signe.length;
        ajouter('signe', signe, signe !== '++' && signe !== '--');
      }
    }
  }
  const gabarit = ouverts.find((o) => o.ouvrant === '`');
  if (gabarit) throw erreur('gabarit non refermé', gabarit.debut);
  return lexemes;
}

const MODIFICATEURS = new Set(['get', 'set', 'async', 'static', '*']);
/** Vrai si la chaîne au rang `r` est un nom de propriété : `{ 'a': 1 }`, `{ 'a'() {} }`, `{ get 'a'() {} }`, `{ 'a' = 1 }`. */
function estUnNomDePropriete(lexemes, r) {
  const signe = (rang, admis) => lexemes[rang]?.genre === 'signe' && admis.includes(lexemes[rang].texte);
  if (!signe(r + 1, [':', '(', '='])) return false;
  let avant = r - 1;
  while (MODIFICATEURS.has(lexemes[avant]?.texte) && lexemes[avant].genre !== 'chaîne') avant--;
  return signe(avant, signe(r + 1, [':']) ? ['{', ','] : ['{', ',', '}', ';']);
}

/**
 * L'empreinte de la suite des lexèmes d'un module, telle que ni Prettier ni un commentaire ne la changent : les
 * parenthèses, les points-virgules et la virgule finale d'une liste n'y sont pas, une chaîne vaut son texte quels que
 * soient ses guillemets, un nom de propriété entre guillemets vaut le nom nu. Lève si le texte ne se lit pas.
 */
export function empreinteDesLexemes(contenu) {
  const texte = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(Buffer.from(contenu)).replaceAll('\r\n', '\n');
  const lexemes = lireLexemes(texte);
  const suite = [];
  lexemes.forEach((l, r) => {
    if (l.genre === 'signe') {
      if (['(', ')', ';'].includes(l.texte)) return;
      const suivant = lexemes[r + 1];
      if (l.texte === ',' && suivant?.genre === 'signe' && [')', ']', '}'].includes(suivant.texte)) return;
    }
    let { genre } = l;
    if (genre === 'chaîne' && estUnNomDePropriete(lexemes, r)) {
      if (NOM_NU.test(l.texte)) genre = 'nom';
      else if (/^\d+(\.\d+)?$/.test(l.texte) && String(Number(l.texte)) === l.texte) genre = 'nombre';
    }
    suite.push(JSON.stringify([genre, l.texte]));
  });
  return sha256(suite.join('\n'));
}

/** Compare deux versions `X.Y.Z` numéro par numéro : `10.9.0` avant `10.12.0`. */
export function comparerLesVersions(a, b) {
  const [x, y] = [a, b].map((v) => v.split('.').map(Number));
  return x[0] - y[0] || x[1] - y[1] || x[2] - y[2];
}
/** L'état `etat`, avec la plus haute de `versions` et son objet. Deux contenus d'un même numéro : le dernier du relevé. */
const selon = (etat, versions) => {
  const { plugin, objet } = [...versions].sort((a, b) => comparerLesVersions(a.plugin, b.plugin)).at(-1);
  return { etat, version: plugin, objet };
};

export class Panne extends Error {}

function comparerUneCopie(fichier, chemin, versions) {
  let etat;
  try {
    etat = lstatSync(fichier);
  } catch (e) {
    if (e.code === 'ENOENT' || e.code === 'ENOTDIR') return { etat: ABSENTE, version: null, objet: null };
    // Ni une copie lue, ni une copie absente : la commande ne sait pas quoi en dire.
    throw new Panne(`${chemin} : illisible (${e.code ?? e.message})`);
  }
  const differente = selon(DIFFERENTE, versions);
  if (!etat.isFile()) return differente;
  let contenu;
  try {
    contenu = readFileSync(fichier);
  } catch {
    return differente;
  }
  const empreinte = empreinteDuContenu(contenu);
  const memes = versions.filter((v) => v.contenu === empreinte);
  if (memes.length > 0) return selon(CONFORME, memes);
  if (!aDesLexemes(chemin)) return differente;
  let lexemes;
  try {
    lexemes = empreinteDesLexemes(contenu);
  } catch {
    return differente;
  }
  const proches = versions.filter((v) => v.lexemes === lexemes);
  return proches.length > 0 ? selon(A_VERIFIER, proches) : differente;
}

/**
 * L'état de chaque fichier du relevé dans le projet `racine`, dans l'ordre du relevé : `[{ chemin, etat, version, objet, original }]`.
 * `original` est le chemin dans le plugin, `null` si le plugin ne pose plus ce fichier. `version` est la plus haute de
 * celles qui ont ce contenu (conforme), ces lexèmes (à vérifier), ou ce chemin (différente), et `objet` l'identifiant git de son contenu ;
 * `null` si la copie est absente. Lève `Panne` si le système refuse de lire un chemin.
 */
export function comparer(racine, releve) {
  return Object.entries(releve).map(([chemin, { original, versions }]) => ({ chemin, ...comparerUneCopie(join(racine, chemin), chemin, versions), original }));
}

function ligne({ chemin, etat, version, objet, original }) {
  if (etat === A_VERIFIER)
    return `à vérifier : ${chemin}, à comparer à la version ${version} du plugin (objet ${objet}) : la mise en forme diffère et le code peut différer${original === null ? ' ; plus posé par le plugin' : ''}`;
  if (original === null) return `différente : ${chemin}, plus posé par le plugin, dernière version connue ${version} (objet ${objet})`;
  return `différente : ${chemin}, à comparer à ${join(PLUGIN, original)}`;
}

/** La racine git du dossier courant, sans les variables `GIT_*` héritées : sous un hook, `GIT_DIR` vise un autre dépôt. */
export function racineDuProjet() {
  const env = Object.fromEntries(Object.entries(process.env).filter(([cle]) => !cle.startsWith('GIT_')));
  try {
    return execFileSync('git', ['rev-parse', '--show-toplevel'], { env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).replace(/\r?\n$/, '');
  } catch (e) {
    throw new Panne(`${process.cwd()} n'est pas dans l'arbre de travail d'un dépôt git : lancer la commande depuis le projet (${(e.stderr || e.message).trim()})`);
  }
}

/** Le relevé `empreintes.json` du plugin ; lève `Panne` s'il manque ou n'a pas sa forme. */
export function lireLeReleve() {
  let texte;
  try {
    texte = readFileSync(RELEVE, 'utf8');
  } catch (e) {
    throw new Panne(e.code === 'ENOENT' ? `relevé absent : ${RELEVE}` : `relevé illisible : ${RELEVE} (${e.message})`);
  }
  let releve;
  try {
    releve = JSON.parse(texte);
  } catch (e) {
    throw new Panne(`relevé illisible : ${RELEVE} (${e.message})`);
  }
  const objet = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
  const version = (v) => objet(v) && typeof v.contenu === 'string' && /^[\da-f]{40}$/.test(v.objet) && ['string', 'undefined'].includes(typeof v.lexemes) && /^\d+\.\d+\.\d+$/.test(v.plugin);
  const fichier = (f) => objet(f) && (f.original === null || typeof f.original === 'string') && Array.isArray(f.versions) && f.versions.length > 0 && f.versions.every(version);
  if (!objet(releve) || Object.keys(releve).length === 0) throw new Panne(`relevé illisible : ${RELEVE} (aucun fichier)`);
  const faux = Object.keys(releve).find((chemin) => !fichier(releve[chemin]));
  if (faux !== undefined) throw new Panne(`relevé illisible : ${RELEVE} (entrée mal formée : ${faux})`);
  return releve;
}

function principal(args) {
  if (args.length > 0) {
    console.error('usage : node comparer-copies.mjs, sans argument, depuis le projet');
    return 2;
  }
  let copies;
  try {
    const releve = lireLeReleve();
    copies = comparer(racineDuProjet(), releve);
  } catch (e) {
    if (!(e instanceof Panne)) throw e;
    console.error(`comparer-copies : ${e.message}`);
    return 2;
  }
  const nombre = (etat) => copies.filter((c) => c.etat === etat).length;
  for (const c of copies) if (c.etat === A_VERIFIER || c.etat === DIFFERENTE) console.log(ligne(c));
  console.log(`comparer-copies : ${nombre(CONFORME)} conforme(s), ${nombre(A_VERIFIER)} à vérifier, ${nombre(DIFFERENTE)} différente(s), ${nombre(ABSENTE)} absente(s)`);
  return nombre(A_VERIFIER) + nombre(DIFFERENTE) > 0 ? 1 : 0;
}

/** Vrai quand ce module est lancé en commande, par un lien symbolique aussi. */
function estPointEntree() {
  try {
    return realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1]);
  } catch {
    return false;
  }
}

if (estPointEntree()) process.exitCode = principal(process.argv.slice(2));
