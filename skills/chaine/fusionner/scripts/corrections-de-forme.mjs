#!/usr/bin/env node
// =============================================================================
// Les corrections de forme en attente sur une base (passe de forme, A-4 à A-12 de la spec `passe-de-forme`).
//
// Une session de relecture écrit chaque correction de pure rédaction sous la rubrique « Pour la passe de forme » de
// son verdict, avec le texte remplacé et le texte neuf (`lireCorrections` de `verdict.mjs`). Ce script les compte, les
// liste avec ce qui empêche d'en appliquer une, applique celles qu'on lui nomme, et défait celles qu'une relecture
// de la passe conteste. Il ne juge jamais le sens d'un texte : c'est à la session de la passe.
//
//   node scripts/chaine/corrections-de-forme.mjs compter <base> [--seuil <s>]
//   node scripts/chaine/corrections-de-forme.mjs lister <base>
//   node scripts/chaine/corrections-de-forme.mjs appliquer <base> <id>… --corps <fichier>
//   node scripts/chaine/corrections-de-forme.mjs retirer <id>… --pr <p>
//
// `<base>` : `develop` ou `sujet/<nom>`. Tout se lit sur `origin/<base>` (`git show`), sans fetch ni `git switch` :
// qui appelle a rapatrié les refs (`sujet.sh` par `carte`, le conducteur par son fetch).
//
// Ce qui est « en attente » (A-5, A-6). Les PR fusionnées dans `<base>`, ouvertes strictement après `relecture.depuis`
// du contrat de `origin/<base>`, dont la branche de tête ne commence pas par `forme/` ; de chacune, tous les verdicts
// qui comptent (`lireVerdicts` : la marque, un compte `OWNER`, `MEMBER` ou `COLLABORATOR`, jamais modifié), tous
// tours ; leurs corrections, dédoublonnées sur (fichier, forme, texte remplacé ou ancre, texte neuf). Une PR est
// traitée, et ne compte plus, quand elle porte après son dernier verdict une marque `Forme — passe #<p>` dont la PR
// `<p>` est ouverte ou fusionnée, ou une marque `Forme — passe sans PR`. La marque : un commentaire d'un compte
// `OWNER`, `MEMBER` ou `COLLABORATOR`, jamais modifié, dont la première ligne du corps, lu par `corpsLu`, blancs de
// bord retirés, est exactement `Forme — passe #<p>` (`<p>` un entier sans zéro de tête) ou `Forme — passe sans PR` ;
// des lignes peuvent suivre. Une PR `<p>` fermée sans fusion, ou introuvable, ne ferme rien.
//
// Le contrat (A-7). Sans `.claude/chaine.json` sur `origin/<base>`, ou sans clé `relecture` (régime 7, aucun
// verdict) : aucune correction, sans aucune lecture de GitHub. La clé mal formée (`lireCleRelecture` de
// `revue-exigee.mjs`), ou `relecture.passeDeForme` autre qu'un entier ≥ 1 : contrat illisible, sortie 21. Le seuil est
// `relecture.passeDeForme`, 10 sans lui.
//
// compter <base> [--seuil <s>] (A-8) : une ligne,
//   `corrections de forme en attente sur <base> : <n> (<k> PR), seuil <s> : passe due` (ou `passe non due`),
//   `<k>` les PR sources des corrections en attente, `--seuil` à la place du seuil du contrat, due dès `<n>` ≥ `<s>`.
//
// lister <base> (A-9) : une ligne JSON par correction en attente, dans l'ordre des PR (numéro croissant), des
// verdicts, puis des puces : `{ id, sources: [{ pr, verdict, lien }], fichier, ligne, forme, ancien, nouveau, etat }`.
//   `id` : `<pr>-<identifiant du commentaire>-<rang dans la rubrique, 1 pour la première>`, du premier verdict source.
//   `etat` : `applicable`, ou la raison de ne pas l'appliquer, jugée sur `origin/<base>` dans cet ordre :
//   `hors-documentation` (`exigeRevue` vrai sur ce seul fichier, contrat de la base lu par `lireBase`) ; `fichier-absent`
//   (pas un fichier ordinaire suivi sur la base) ; `relecture-lourde` (le fichier seul donnerait au Relecteur le couple
//   `sensible` : `cheminSensible`, ou deux verdicts exigés par `double-relecture.mjs`, avec `--documentation-simple`
//   quand `relecture.documentationSimple` vaut `true`) ; `texte-introuvable` (le texte remplacé ou l'ancre n'y est pas
//   exactement une fois).
//
// appliquer <base> <id>… --corps <fichier> (A-10) : depuis un clone propre (`git status --porcelain` vide) dont
//   `HEAD` est `origin/<base>`, écrit dans l'arbre les seules corrections nommées, chacune `applicable`, dans l'ordre de
//   `lister` ; une correction dont le texte n'est plus là après une autre devient `texte-introuvable`. Puis écrit le
//   brouillon du corps de la PR à `--corps`, hors du dépôt : la ligne `Passe de forme sur <base> : <a> appliquées, <b>
//   non appliquées.`, puis `## Appliquées`, `## Non appliquées` (les corrections en attente non `applicable`, et celles
//   devenues `texte-introuvable`, avec leur `etat`) et `## Verdicts sources`. Une puce :
//   `` - `<id>` `<fichier>:<ligne>` remplacer `<ancien>` par `<nouveau>` `` ou
//   `` - `<id>` `<fichier>:<ligne>` ajouter après `<ancre>` la ligne `<nouvelle>` ``, suivie de ` — <etat>` sous
//   `## Non appliquées`. Les `applicable` non nommées n'y sont pas : la session les ajoute, avec la raison `sens`.
//   Refuse, sortie 4 et rien d'écrit : un `id` inconnu ou non `applicable`, un arbre pas propre, `HEAD` autre que
//   `origin/<base>`, un `--corps` dans le dépôt.
//
// retirer <id>… --pr <p> (A-12) : sur la branche de la passe, après le commit qui a appliqué ces corrections. N'accepte
//   que des `id` dont la PR source porte la marque `Forme — passe #<p>`. Remet le texte remplacé à la place du texte neuf
//   (pour un ajout : retire la ligne neuve qui suit la ligne de l'ancre). Refuse, sortie 4 et rien d'écrit : un arbre pas
//   propre, un `id` que la marque ne couvre pas ou qui ne nomme aucune correction, un texte neuf introuvable (absent, ou
//   présent plus d'une fois), un fichier qui exige la revue (`exigeRevue`, chemins sensibles compris, contrat lu sur
//   `HEAD`). Sa sortie nomme chaque fichier modifié. N'écrit que l'arbre : le commit et le push sont à la session,
//   jamais un push forcé.
//
// Ce script charge ses voisins dans son propre dossier, jamais depuis le dossier courant : `github.sh` (`lire_github`),
// `verdict.mjs`, `revue-exigee.mjs` et `double-relecture.mjs`. Posé, c'est `scripts/chaine/` ; dans le plugin,
// `fusionner/scripts/`.
//
// Sorties : 0 fait · 2 usage · 4 refus (appliquer, retirer) · 5 GitHub illisible · 21 contrat illisible (ou
// `double-relecture.mjs` illisible) · 69 un outil manque (`git`, `jq`, ou un voisin). Une sortie non nulle n'est jamais
// « aucune correction ».
// =============================================================================

import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, realpathSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, isAbsolute, join, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ICI = dirname(fileURLToPath(import.meta.url));
export const SEUIL_DEFAUT = 10;
export const SORTIES = { fait: 0, usage: 2, refus: 4, github: 5, contrat: 21, outil: 69 };
export const ETATS = ['applicable', 'hors-documentation', 'fichier-absent', 'relecture-lourde', 'texte-introuvable'];
export const USAGE = [
  'usage : node corrections-de-forme.mjs compter <base> [--seuil <s>]',
  '        node corrections-de-forme.mjs lister <base>',
  '        node corrections-de-forme.mjs appliquer <base> <id>… --corps <fichier hors du dépôt>',
  '        node corrections-de-forme.mjs retirer <id>… --pr <p>',
  '<base> : develop ou sujet/<nom>',
].join('\n');

/** Une sortie du script, sa cause écrite : jamais « aucune correction ». */
export class Arret extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}
const arreter = (code, message) => {
  throw new Arret(code, message);
};

// ── Les voisins, chargés dans le dossier de ce fichier ─────────────────────────────────────────────────────────────
const MANQUANT = ['github.sh', 'verdict.mjs', 'revue-exigee.mjs', 'double-relecture.mjs'].find((voisin) => !existsSync(join(ICI, voisin)));
if (MANQUANT !== undefined) {
  process.stdout.write(`corrections-de-forme : ${MANQUANT} absent à côté de ce script (${ICI})\n`);
  process.exit(SORTIES.outil);
}
const { corpsLu, ecrireSegment, lireCorrections, lireVerdicts, retenir, LectureIllisible } = await import(pathToFileURL(join(ICI, 'verdict.mjs')).href);
const { cheminSensible, exigeRevue, lireBase, lireCleRelecture } = await import(pathToFileURL(join(ICI, 'revue-exigee.mjs')).href);

// ── La marque d'une PR source (A-5) ──────────────────────────────────────────────────────────────────────────────
const MARQUE_PASSE = /^Forme — passe #([1-9][0-9]*)$/;
export const MARQUE_SANS_PR = 'Forme — passe sans PR';
/**
 * La marque que porte un corps déjà passé par `corpsLu` : `{ pr: <p> }`, `{ pr: null }` pour « sans PR », ou `null`.
 * @param {string} corps
 */
export function lireMarque(corps) {
  const premiere = String(corps).split('\n')[0].trim();
  if (premiere === MARQUE_SANS_PR) return { pr: null };
  const m = MARQUE_PASSE.exec(premiere);
  return m === null ? null : { pr: Number(m[1]) };
}

// ── Les bases et les réfs ──────────────────────────────────────────────────────────────────────────────────────────
const BASE = /^(?:develop|sujet\/[A-Za-z0-9._-]+)$/;
const ID = /^([1-9][0-9]*)-([1-9][0-9]*)-([1-9][0-9]*)$/;

function git(args, options = {}) {
  const r = spawnSync('git', args, { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, ...options });
  if (r.error?.code === 'ENOENT') arreter(SORTIES.outil, 'git est introuvable');
  return r;
}
/** Le sha de `origin/<base>`, lu en entier dans `refs/remotes/` ; introuvable : contrat illisible. */
function sommetDe(base) {
  const r = git(['rev-parse', '--verify', '-q', `refs/remotes/origin/${base}^{commit}`]);
  if (r.status !== 0) arreter(SORTIES.contrat, `origin/${base} introuvable : rapatrier les refs (git fetch origin) avant de compter`);
  return r.stdout.trim();
}
/** Le contenu d'un fichier ordinaire suivi à `sommet`, ou `null` (absent, lien symbolique, sous-module, dossier). */
function blobDe(sommet, fichier) {
  const r = git(['ls-tree', '-z', sommet, '--', fichier], { env: { ...process.env, GIT_LITERAL_PATHSPECS: '1' } });
  if (r.status !== 0) return null;
  const entree = r.stdout.split('\0').find((e) => e.endsWith(`\t${fichier}`));
  if (entree === undefined || !/^100(?:644|755) blob [0-9a-f]+\t/.test(entree)) return null;
  const objet = entree.split(' ')[2].split('\t')[0];
  const lu = git(['cat-file', 'blob', objet]);
  return lu.status === 0 ? lu.stdout : null;
}
/** Un chemin que le script peut écrire : relatif, sans `.` ni `..`, ni segment vide. */
const cheminSur = (f) => !isAbsolute(f) && !f.includes('\\') && f.split('/').every((s) => s !== '' && s !== '.' && s !== '..');

// ── Le contrat de la base (A-7) ──────────────────────────────────────────────────────────────────────────────────
/**
 * `null` : pas de contrat, ou pas de clé `relecture` ; sinon `{ depuis, documentationSimple, seuil }`. Contrat
 * illisible : `Arret` 21.
 */
export function lireContrat(texte) {
  const cle = lireCleRelecture(texte);
  if (cle === null) return null;
  if (cle === 'illisible') arreter(SORTIES.contrat, 'clé relecture de .claude/chaine.json mal formée');
  const brut = JSON.parse(texte).relecture.passeDeForme;
  if (brut !== undefined && !(Number.isSafeInteger(brut) && brut >= 1)) arreter(SORTIES.contrat, `relecture.passeDeForme de .claude/chaine.json : un entier, 1 ou plus, attendu (${JSON.stringify(brut)})`);
  return { depuis: cle.depuis, documentationSimple: cle.documentationSimple, seuil: brut ?? SEUIL_DEFAUT };
}
function contratDe(base, sommet) {
  const r = git(['cat-file', '-e', `${sommet}:.claude/chaine.json`]);
  if (r.status !== 0) return null;
  const lu = git(['show', `${sommet}:.claude/chaine.json`]);
  if (lu.status !== 0) arreter(SORTIES.contrat, `origin/${base}:.claude/chaine.json ne se lit pas`);
  try {
    return lireContrat(lu.stdout);
  } catch (e) {
    if (e instanceof Arret) throw new Arret(e.code, `contrat de origin/${base} illisible : ${e.message}`);
    throw e;
  }
}

// ── GitHub, par `lire_github` de `github.sh` ───────────────────────────────────────────────────────────────────────
const DEPOT = 'repos/{owner}/{repo}';
/** Une lecture de GitHub, ses pages réunies en un tableau (`paginer`), ou un objet ; `absent` : la valeur d'un 404. */
function lireGithub(route, { paginer = false, absent } = {}) {
  const options = [...(paginer ? ['--paginate'] : []), ...(absent === undefined ? [] : ['--absent', 'null'])];
  // Les pages concaténées de `lire_github` (une réponse par page, peut-être sur plusieurs lignes), réunies par `jq -s`.
  const script = '. "$1" || exit 69; shift; lus=$(lire_github "$@") || exit $?; jq -cs . <<<"$lus" || exit 5';
  const r = spawnSync('bash', ['-c', script, 'corrections-de-forme', join(ICI, 'github.sh'), route, ...options], {
    encoding: 'utf8',
    maxBuffer: 256 * 1024 * 1024,
  });
  if (r.error?.code === 'ENOENT') arreter(SORTIES.outil, 'bash est introuvable');
  if (r.status === 69) arreter(SORTIES.outil, `${(r.stderr || r.stdout).trim().split('\n').pop() || 'un outil manque'} (${route})`);
  if (r.status !== 0) arreter(SORTIES.github, `GitHub illisible (${route}) : ${(r.stderr || '').trim().split('\n').pop() || `sortie ${r.status}`}`);
  try {
    const pages = JSON.parse(r.stdout);
    if (!paginer) {
      if (pages.length !== 1) throw new Error('une réponse attendue');
      return pages[0] === null ? absent : pages[0];
    }
    if (!pages.every(Array.isArray)) throw new Error('page qui n\'est pas un tableau');
    return pages.flat();
  } catch (e) {
    return arreter(SORTIES.github, `GitHub illisible (${route}) : ${e.message}`);
  }
}
const commentairesDe = (pr) => lireGithub(`${DEPOT}/issues/${pr}/comments?per_page=100`, { paginer: true });

// ── Le compte (A-5, A-6) ─────────────────────────────────────────────────────────────────────────────────────────
/**
 * Les corrections en attente sur `base`, dans l'ordre de `lister`, sans `etat` ; `null` sans contrat ou sans clé
 * `relecture` (aucune lecture de GitHub).
 * @returns {{ contrat: object, sommet: string, corrections: object[] }|{ contrat: null, sommet: string, corrections: [] }}
 */
export function enAttente(base) {
  const sommet = sommetDe(base);
  const contrat = contratDe(base, sommet);
  if (contrat === null) return { contrat, sommet, corrections: [] };
  const prs = lireGithub(`${DEPOT}/pulls?state=closed&per_page=100&base=${encodeURIComponent(base)}`, { paginer: true })
    .filter((p) => {
      if (p === null || typeof p !== 'object') arreter(SORTIES.github, 'GitHub illisible : une PR n\'est pas un objet');
      return p.merged_at !== null && p.merged_at !== undefined;
    })
    .filter((p) => {
      const ouverte = Date.parse(p.created_at ?? '');
      if (!Number.isFinite(ouverte)) arreter(SORTIES.github, `GitHub illisible : date d'ouverture de #${p.number} illisible`);
      return ouverte > contrat.depuis;
    })
    .filter((p) => typeof p.head?.ref === 'string' && !p.head.ref.startsWith('forme/'))
    .sort((a, b) => a.number - b.number);
  const etatsDesPasses = new Map();
  const passeTient = (p) => {
    if (!etatsDesPasses.has(p)) {
      const pr = lireGithub(`${DEPOT}/pulls/${p}`, { absent: null });
      etatsDesPasses.set(p, pr !== null && (pr.state === 'open' || (pr.merged_at !== null && pr.merged_at !== undefined)));
    }
    return etatsDesPasses.get(p);
  };
  const vues = new Map();
  const corrections = [];
  for (const pr of prs) {
    const commentaires = commentairesDe(pr.number);
    let lus;
    let retenus;
    try {
      lus = lireVerdicts(commentaires);
      retenus = retenir(commentaires).retenus;
    } catch (e) {
      if (e instanceof LectureIllisible) arreter(SORTIES.github, `GitHub illisible : commentaires de #${pr.number} (${e.message})`);
      throw e;
    }
    if (lus.verdicts.length === 0) continue;
    const dernier = Math.max(...lus.verdicts.map((v) => v.rang));
    const traitee = retenus.some(({ rang, corps }) => {
      if (rang <= dernier) return false;
      const marque = lireMarque(corps);
      return marque !== null && (marque.pr === null || passeTient(marque.pr));
    });
    if (traitee) continue;
    for (const v of lus.verdicts) {
      const lien = commentaires[v.rang].html_url ?? `#${pr.number}, commentaire ${v.id}`;
      lireCorrections(corpsLu(commentaires[v.rang].body)).corrections.forEach((c, i) => {
        const cle = JSON.stringify([c.fichier, c.forme, c.ancien, c.nouveau]);
        const source = { pr: pr.number, verdict: v.id, lien };
        if (vues.has(cle)) {
          const deja = vues.get(cle);
          if (!deja.sources.some((s) => s.verdict === v.id)) deja.sources.push(source);
          return;
        }
        const correction = { id: `${pr.number}-${v.id}-${i + 1}`, sources: [source], fichier: c.fichier, ligne: c.ligne, forme: c.forme, ancien: c.ancien, nouveau: c.nouveau };
        vues.set(cle, correction);
        corrections.push(correction);
      });
    }
  }
  return { contrat, sommet, corrections };
}

export function compter(base, seuilVoulu) {
  const { contrat, corrections } = enAttente(base);
  const seuil = seuilVoulu ?? contrat?.seuil ?? SEUIL_DEFAUT;
  const k = new Set(corrections.flatMap((c) => c.sources.map((s) => s.pr))).size;
  return `corrections de forme en attente sur ${base} : ${corrections.length} (${k} PR), seuil ${seuil} : ${corrections.length >= seuil ? 'passe due' : 'passe non due'}`;
}

// ── Les textes dans un fichier ─────────────────────────────────────────────────────────────────────────────────────
/** Le nombre d'occurrences de `aiguille` dans `texte`, chevauchements compris. */
export function occurrences(texte, aiguille) {
  let n = 0;
  for (let i = texte.indexOf(aiguille); i !== -1; i = texte.indexOf(aiguille, i + 1)) n++;
  return n;
}
// La fin de la ligne qui contient l'indice `i` : l'indice de son `\n`, ou la longueur du texte.
const finDeLigne = (texte, i) => {
  const n = texte.indexOf('\n', i);
  return n === -1 ? texte.length : n;
};
/** Le texte après la correction, ou `null` quand le texte remplacé (l'ancre) n'y est pas exactement une fois. */
export function appliquerA(texte, c) {
  if (occurrences(texte, c.ancien) !== 1) return null;
  const i = texte.indexOf(c.ancien);
  if (c.forme === 'remplacer') return texte.slice(0, i) + c.nouveau + texte.slice(i + c.ancien.length);
  const fin = finDeLigne(texte, i + c.ancien.length);
  if (fin === texte.length) return `${texte}\n${c.nouveau}`;
  const crlf = texte[fin - 1] === '\r' ? '\r\n' : '\n';
  return `${texte.slice(0, fin + 1)}${c.nouveau}${crlf}${texte.slice(fin + 1)}`;
}
/** Le texte d'avant la correction, ou `null` quand le texte neuf n'y est pas exactement une fois. */
export function retirerDe(texte, c) {
  if (c.forme === 'remplacer') {
    if (occurrences(texte, c.nouveau) !== 1) return null;
    const i = texte.indexOf(c.nouveau);
    return texte.slice(0, i) + c.ancien + texte.slice(i + c.nouveau.length);
  }
  if (occurrences(texte, c.ancien) !== 1) return null;
  const fin = finDeLigne(texte, texte.indexOf(c.ancien) + c.ancien.length);
  if (fin === texte.length) return null;
  const suivante = finDeLigne(texte, fin + 1);
  if (texte.slice(fin + 1, suivante).replace(/\r$/, '') !== c.nouveau) return null;
  // La ligne neuve, avec sa fin de ligne ; dernière ligne sans fin : la fin de la ligne de l'ancre part avec elle.
  return suivante === texte.length ? texte.slice(0, fin) : texte.slice(0, fin + 1) + texte.slice(suivante + 1);
}

// ── L'état de chaque correction (A-9) ───────────────────────────────────────────────────────────────────────────────
/** Deux verdicts exigés par `double-relecture.mjs` pour ce seul fichier ? Illisible : 21 ; un outil manque : 69. */
function deuxVerdicts(fichier, { base, sommet, simple }) {
  const r = spawnSync(process.execPath, [join(ICI, 'double-relecture.mjs'), '--base', base, '--tete', sommet, ...(simple ? ['--documentation-simple'] : [])], {
    input: `${fichier}\n`,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
  if (r.status === 0) return false;
  if (r.status === 20) return true;
  const cause = `${r.stdout ?? ''}\n${r.stderr ?? ''}`.split('\n').map((l) => l.replace(/^#\s*/, '').trim()).filter((l) => l !== '' && l !== 'illisible')[0] ?? `sortie ${r.status}`;
  if (r.status === 69) arreter(SORTIES.outil, `double-relecture.mjs : un outil de la chaîne manque (${cause})`);
  return arreter(SORTIES.contrat, `double-relecture.mjs illisible pour ${fichier} (${cause})`);
}

/** Les corrections en attente, chacune avec son `etat`. */
export function lister(base) {
  const { contrat, sommet, corrections } = enAttente(base);
  if (contrat === null) return { sommet, corrections: [] };
  const contexte = lireBase(`origin/${base}`);
  if (contexte.illisible !== null) arreter(SORTIES.contrat, contexte.illisible);
  const lourds = new Map();
  const contenus = new Map();
  for (const c of corrections) {
    if (!contenus.has(c.fichier)) contenus.set(c.fichier, cheminSur(c.fichier) ? blobDe(sommet, c.fichier) : null);
    const contenu = contenus.get(c.fichier);
    if (exigeRevue([c.fichier], contexte)) c.etat = 'hors-documentation';
    else if (contenu === null) c.etat = 'fichier-absent';
    else {
      if (!lourds.has(c.fichier))
        lourds.set(c.fichier, cheminSensible([c.fichier], contexte) !== null || deuxVerdicts(c.fichier, { base, sommet, simple: contrat.documentationSimple }));
      c.etat = lourds.get(c.fichier) ? 'relecture-lourde' : occurrences(contenu, c.ancien) === 1 ? 'applicable' : 'texte-introuvable';
    }
  }
  return { sommet, corrections };
}

// ── Le brouillon du corps (A-10) ────────────────────────────────────────────────────────────────────────────────────
export function puce(c, etat = null) {
  const lieu = `${ecrireSegment(c.id)} ${ecrireSegment(`${c.fichier}:${c.ligne}`)}`;
  const texte = c.forme === 'remplacer' ? `remplacer ${ecrireSegment(c.ancien)} par ${ecrireSegment(c.nouveau)}` : `ajouter après ${ecrireSegment(c.ancien)} la ligne ${ecrireSegment(c.nouveau)}`;
  return `- ${lieu} ${texte}${etat === null ? '' : ` — ${etat}`}`;
}
export function corpsDuBrouillon(base, appliquees, nonAppliquees) {
  const sources = new Map();
  for (const c of [...appliquees, ...nonAppliquees]) for (const s of c.sources) if (!sources.has(s.verdict)) sources.set(s.verdict, s);
  const liste = (puces) => (puces.length ? puces.join('\n') : 'Aucune.');
  return [
    `Passe de forme sur ${base} : ${appliquees.length} appliquées, ${nonAppliquees.length} non appliquées.`,
    '',
    '## Appliquées',
    '',
    liste(appliquees.map((c) => puce(c))),
    '',
    '## Non appliquées',
    '',
    liste(nonAppliquees.map((c) => puce(c, c.etat))),
    '',
    '## Verdicts sources',
    '',
    liste([...sources.values()].sort((a, b) => a.pr - b.pr).map((s) => `- #${s.pr} : ${s.lien}`)),
    '',
  ].join('\n');
}

// ── L'arbre ─────────────────────────────────────────────────────────────────────────────────────────────────────────
function racineDuClone() {
  const r = git(['rev-parse', '--show-toplevel']);
  if (r.status !== 0) arreter(SORTIES.refus, 'le dossier courant n\'est pas dans un clone git');
  return realpathSync(r.stdout.trim());
}
function arbrePropre() {
  const r = git(['status', '--porcelain']);
  if (r.status !== 0) arreter(SORTIES.refus, 'l\'état de l\'arbre ne se lit pas (git status)');
  if (r.stdout !== '') arreter(SORTIES.refus, 'l\'arbre n\'est pas propre (git status --porcelain non vide) : rien n\'est écrit');
}
/** Le chemin réel d'un fichier à écrire, son dossier peut-être à créer : le plus proche ancêtre existant, résolu. */
function cheminReel(chemin) {
  let ancetre = resolve(chemin);
  const reste = [];
  while (!existsSync(ancetre)) {
    reste.unshift(basename(ancetre));
    ancetre = dirname(ancetre);
  }
  return join(realpathSync(ancetre), ...reste);
}
const dans = (racine, chemin) => chemin === racine || chemin.startsWith(racine + sep);

export function appliquer(base, ids, cheminCorps) {
  const racine = racineDuClone();
  const corps = cheminReel(cheminCorps);
  if (dans(racine, corps)) arreter(SORTIES.refus, `--corps ${cheminCorps} est dans le dépôt : un chemin hors du dépôt (un dossier temporaire) est exigé, rien n'est écrit`);
  if (existsSync(corps) && statSync(corps).isDirectory()) arreter(SORTIES.refus, `--corps ${cheminCorps} est un dossier : un chemin de fichier est exigé, rien n'est écrit`);
  arbrePropre();
  const sommet = sommetDe(base);
  const tete = git(['rev-parse', '--verify', '-q', 'HEAD^{commit}']);
  if (tete.status !== 0 || tete.stdout.trim() !== sommet) arreter(SORTIES.refus, `HEAD n'est pas origin/${base} (${sommet.slice(0, 12)}) : rien n'est écrit`);
  const { corrections } = lister(base);
  const parId = new Map(corrections.map((c) => [c.id, c]));
  for (const id of ids) {
    const c = parId.get(id);
    if (c === undefined) arreter(SORTIES.refus, `${id} : aucune correction en attente de cet id sur ${base}, rien n'est écrit`);
    if (c.etat !== 'applicable') arreter(SORTIES.refus, `${id} : ${c.etat}, pas applicable, rien n'est écrit`);
  }
  const nommes = new Set(ids);
  const textes = new Map();
  const appliquees = [];
  for (const c of corrections) {
    if (!nommes.has(c.id)) continue;
    const avant = textes.get(c.fichier) ?? readFileSync(join(racine, c.fichier), 'utf8');
    const apres = appliquerA(avant, c);
    if (apres === null) {
      c.etat = 'texte-introuvable';
      continue;
    }
    textes.set(c.fichier, apres);
    appliquees.push(c);
  }
  for (const [fichier, texte] of textes) writeFileSync(join(racine, fichier), texte);
  // Les nommés refusés plus haut étaient tous `applicable` : ne reste non `applicable` que l'attente d'origine, et les devenues.
  const nonAppliquees = corrections.filter((c) => c.etat !== 'applicable');
  mkdirSync(dirname(corps), { recursive: true });
  writeFileSync(corps, corpsDuBrouillon(base, appliquees, nonAppliquees));
  return `passe de forme sur ${base} : ${appliquees.length} appliquées, ${nonAppliquees.length} non appliquées ; brouillon du corps : ${corps}`;
}

export function retirer(ids, p) {
  const racine = racineDuClone();
  arbrePropre();
  const parPr = new Map();
  for (const id of ids) {
    const [, pr, verdict, rang] = ID.exec(id);
    if (!parPr.has(pr)) parPr.set(pr, []);
    parPr.get(pr).push({ id, verdict: Number(verdict), rang: Number(rang) });
  }
  const aRetirer = [];
  for (const [pr, demandes] of parPr) {
    const commentaires = commentairesDe(pr);
    let lus;
    let retenus;
    try {
      lus = lireVerdicts(commentaires);
      retenus = retenir(commentaires).retenus;
    } catch (e) {
      if (e instanceof LectureIllisible) arreter(SORTIES.github, `GitHub illisible : commentaires de #${pr} (${e.message})`);
      throw e;
    }
    if (!retenus.some(({ corps }) => lireMarque(corps)?.pr === p))
      arreter(SORTIES.refus, `${demandes[0].id} : la PR #${pr} ne porte pas la marque « Forme — passe #${p} », rien n'est écrit`);
    for (const { id, verdict, rang } of demandes) {
      const v = lus.verdicts.find((x) => String(x.id) === String(verdict));
      const c = v === undefined ? undefined : lireCorrections(corpsLu(commentaires[v.rang].body)).corrections[rang - 1];
      if (c === undefined) arreter(SORTIES.refus, `${id} : aucune correction de ce rang dans un verdict de #${pr}, rien n'est écrit`);
      aRetirer.push({ id, ...c });
    }
  }
  // Le contrat de la branche de la passe (partie de la base) : un fichier qui exige la revue, un chemin sensible compris,
  // n'est jamais réécrit ici, comme `appliquer` ne l'écrit jamais (`hors-documentation`).
  const contexte = lireBase('HEAD');
  if (contexte.illisible !== null) arreter(SORTIES.contrat, contexte.illisible);
  const textes = new Map();
  for (const c of aRetirer) {
    if (exigeRevue([c.fichier], contexte)) arreter(SORTIES.refus, `${c.id} : ${c.fichier} exige la revue (hors-documentation) : la passe ne le touche pas, rien n'est écrit`);
    if (!cheminSur(c.fichier) || blobDe('HEAD', c.fichier) === null) arreter(SORTIES.refus, `${c.id} : ${c.fichier} n'est pas un fichier suivi de l'arbre, rien n'est écrit`);
    const avant = textes.get(c.fichier) ?? readFileSync(join(racine, c.fichier), 'utf8');
    const apres = retirerDe(avant, c);
    if (apres === null) arreter(SORTIES.refus, `${c.id} : le texte neuf est introuvable dans ${c.fichier} (absent, ou présent plus d'une fois), rien n'est écrit`);
    textes.set(c.fichier, apres);
  }
  for (const [fichier, texte] of textes) writeFileSync(join(racine, fichier), texte);
  return `retirées : ${aRetirer.map((c) => c.id).join(' ')} ; fichiers modifiés : ${[...textes.keys()].join(' ')} ; à committer et pousser sur la branche de la passe #${p}`;
}

// ── La ligne de commande ───────────────────────────────────────────────────────────────────────────────────────────
/** Les arguments lus, ou `null` (usage). */
export function lireArguments(argv) {
  const [commande, ...reste] = argv;
  const options = {};
  const positionnels = [];
  for (let i = 0; i < reste.length; i++) {
    if (!reste[i].startsWith('--')) {
      positionnels.push(reste[i]);
      continue;
    }
    const cle = reste[i].slice(2);
    if (!['seuil', 'corps', 'pr'].includes(cle) || reste[i + 1] === undefined || cle in options) return null;
    options[cle] = reste[++i];
  }
  const entier = (t) => (/^[1-9][0-9]*$/.test(t ?? '') && Number.isSafeInteger(Number(t)) ? Number(t) : null);
  const cles = Object.keys(options).sort().join(',');
  if (commande === 'compter' || commande === 'lister') {
    if (positionnels.length !== 1 || !BASE.test(positionnels[0])) return null;
    if (commande === 'lister' && cles !== '') return null;
    if (commande === 'compter' && !['', 'seuil'].includes(cles)) return null;
    if (options.seuil !== undefined && entier(options.seuil) === null) return null;
    return { commande, base: positionnels[0], seuil: options.seuil === undefined ? undefined : entier(options.seuil) };
  }
  if (commande === 'appliquer') {
    const [base, ...ids] = positionnels;
    if (!BASE.test(base ?? '') || ids.length === 0 || !ids.every((id) => ID.test(id)) || cles !== 'corps' || options.corps === '') return null;
    return { commande, base, ids: [...new Set(ids)], corps: options.corps };
  }
  if (commande === 'retirer') {
    if (positionnels.length === 0 || !positionnels.every((id) => ID.test(id)) || cles !== 'pr' || entier(options.pr) === null) return null;
    return { commande, ids: [...new Set(positionnels)], pr: entier(options.pr) };
  }
  return null;
}

/** Vrai quand ce fichier est lancé en ligne de commande : lien symbolique, chemin à espace ou à accent compris. */
function estPointEntree() {
  try {
    return realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1]);
  } catch {
    return false;
  }
}

if (estPointEntree()) {
  const a = lireArguments(process.argv.slice(2));
  if (a === null) {
    process.stdout.write(`${USAGE}\n`);
    process.exit(SORTIES.usage);
  }
  try {
    if (a.commande === 'compter') process.stdout.write(`${compter(a.base, a.seuil)}\n`);
    else if (a.commande === 'lister') for (const c of lister(a.base).corrections) process.stdout.write(`${JSON.stringify(c)}\n`);
    else if (a.commande === 'appliquer') process.stdout.write(`${appliquer(a.base, a.ids, a.corps)}\n`);
    else process.stdout.write(`${retirer(a.ids, a.pr)}\n`);
  } catch (e) {
    if (!(e instanceof Arret)) throw e;
    process.stdout.write(`corrections-de-forme : ${e.message}\n`);
    process.exit(e.code);
  }
}
