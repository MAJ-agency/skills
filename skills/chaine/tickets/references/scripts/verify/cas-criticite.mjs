#!/usr/bin/env node
// Les cas rendus par le classeur de criticité sont écrits dans la règle (skill tickets ; décision de l'architecte du
// 2026-12-08, P-79). Cas vécu : le dernier bloquant d'une PR de documentation de plus de dix tours venait d'un cas rendu
// par le classeur, absent du fichier de la règle. Ce contrôle, joué en CI sur toute PR (job `qualite`, documentation
// seule comprise), le voit avant la relecture.
//
// Il lit la section `## Criticité` du corps de la PR (skill criticite, étape 4.2 : pour chaque règle, la commande
// `contexte-regle.mjs <RULE_…>`, puis chaque sortie brute, précédée de l'agent qui l'a rendue). Pour chaque règle, il
// retient la DERNIÈRE sortie brute d'un sous-agent (`maj-skills:classeur-de-criticite` ou « agent générique (repli) »),
// son bloc YAML, et refuse chaque `cases[].id` rendu qui n'est ni dans `cases` du fichier de la règle, ni dans
// `extensions.casNonRetenus` de son en-tête avec une `reason` non vide. `extensions` est la clé libre du schéma
// d'Anchorpost : la CLI accepte l'en-tête tel quel.
//
// Usage, depuis la racine du projet :
//   node scripts/verify/cas-criticite.mjs --perimetre /tmp/espace/ci/perimetre.json   (la CI : le champ `corps`)
//   node scripts/verify/cas-criticite.mjs --corps <fichier>                            (le corps dans un fichier)
// Sorties : 0 rien à refuser (ou aucune section `## Criticité`) · 1 un cas rendu ni écrit ni écarté avec sa raison, ou
// un fichier de règle introuvable ou illisible · 2 usage, entrée illisible, ou lecteur d'en-tête introuvable.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';

const AGENT = /maj-skills:classeur-de-criticite|agent générique \(repli\)/;
const COMMANDE = /contexte-regle\.mjs\s+(RULE_[A-Z0-9]+_[A-Z0-9]+-[0-9]+)\b/;
const OUVRANTE = /^\s*```\s*(?:ya?ml)?\s*$/i;
const FERMANTE = /^\s*```\s*$/;

/** La section `## Criticité` d'un corps de PR, ses lignes ; `null` sans elle. */
export function section(corps) {
  const lignes = String(corps ?? '').replace(/\r\n?/g, '\n').split('\n');
  const debut = lignes.findIndex((l) => /^##\s+Criticité\s*$/.test(l));
  if (debut === -1) return null;
  const fin = lignes.findIndex((l, i) => i > debut && /^##\s/.test(l));
  return lignes.slice(debut + 1, fin === -1 ? undefined : fin);
}

/**
 * Pour chaque règle de la section, la dernière sortie brute d'un sous-agent : Map identifiant → texte du bloc YAML.
 * Un bloc YAML qu'aucune ligne d'agent ne précède (ce que la session écrit et pourquoi, par exemple) ne compte pas.
 */
export function dernieresSorties(lignes) {
  const sorties = new Map();
  let regle = null;
  let agent = false;
  for (let i = 0; i < lignes.length; i++) {
    const l = lignes[i];
    const c = COMMANDE.exec(l);
    if (c) {
      regle = c[1];
      agent = false;
      continue;
    }
    if (AGENT.test(l)) agent = true;
    if (!OUVRANTE.test(l)) continue;
    const bloc = [];
    let j = i + 1;
    while (j < lignes.length && !FERMANTE.test(lignes[j])) bloc.push(lignes[j++]);
    if (agent && regle !== null) sorties.set(regle, bloc.join('\n'));
    agent = false;
    i = j;
  }
  return sorties;
}

/** Les `cases[].id` d'une sortie du classeur, dans l'ordre, sous la forme en bloc ou en ligne. */
export function casRendus(yaml) {
  const lignes = yaml.split('\n');
  const debut = lignes.findIndex((l) => /^cases\s*:/.test(l));
  if (debut === -1) return [];
  const ids = [];
  for (const l of lignes.slice(debut + 1)) {
    if (/^\S/.test(l)) break;
    const m = /(?:^\s*-\s*|\{\s*)id\s*:\s*["']?([A-Za-z0-9_-]+)/.exec(l);
    if (m) ids.push(m[1]);
  }
  return ids;
}

/**
 * Le fichier d'une règle sous `docs/metier/regles/` : `<id>.md`, ou `<id>-<slug>.md` ; `null` sinon. L'identifiant vient du
 * corps de la PR : il ne sert qu'à comparer des noms d'entrées, jamais à construire un chemin, et seul un identifiant à la
 * forme d'une règle (lettres, chiffres, `_`, `-`, `.`) est cherché. Seul un fichier ordinaire est rendu, jamais un lien
 * symbolique (qui ferait lire un fichier hors du dossier).
 */
export function fichierDeRegle(racine, id) {
  if (typeof id !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9_.-]*$/.test(id)) return null;
  const dossier = join(racine, 'docs/metier/regles');
  if (!existsSync(dossier)) return null;
  const pile = [dossier];
  while (pile.length > 0) {
    const d = pile.pop();
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const chemin = join(d, e.name);
      if (e.isDirectory()) pile.push(chemin);
      else if (e.isFile() && (e.name === `${id}.md` || (e.name.startsWith(`${id}-`) && e.name.endsWith('.md')))) return chemin;
    }
  }
  return null;
}

/** Les écarts d'un corps de PR, une phrase chacun ; `casDeRegle` est le lecteur d'en-tête (double-relecture.mjs). */
export function ecarts({ corps, racine, casDeRegle }) {
  const lignes = section(corps);
  if (lignes === null) return [];
  const dits = [];
  for (const [id, yaml] of dernieresSorties(lignes)) {
    const rendus = casRendus(yaml);
    if (rendus.length === 0) continue;
    const fichier = fichierDeRegle(racine, id);
    if (fichier === null) {
      dits.push(`${id} : fichier de règle introuvable sous docs/metier/regles/ (${rendus.length} cas rendus à y écrire)`);
      continue;
    }
    const nom = relative(racine, fichier);
    let lu;
    try {
      lu = casDeRegle(readFileSync(fichier, 'utf8'));
    } catch (e) {
      dits.push(`${nom} : en-tête illisible : ${e.message}`);
      continue;
    }
    if (lu.casNonRetenus === null) {
      dits.push(`${nom} : \`extensions.casNonRetenus\` doit être une liste d'entrées \`{ id, reason }\``);
      continue;
    }
    for (const n of lu.casNonRetenus) if (n.id === null || n.reason === null || n.reason.trim() === '') dits.push(`${nom} : une entrée de \`extensions.casNonRetenus\` sans \`id\` ou sans \`reason\` non vide`);
    const ecartes = new Set(lu.casNonRetenus.filter((n) => n.id !== null && n.reason !== null && n.reason.trim() !== '').map((n) => n.id));
    const ecrits = new Set(lu.cas.filter((c) => c !== null));
    for (const c of rendus) if (!ecrits.has(c) && !ecartes.has(c)) dits.push(`${nom} : cas rendu \`${c}\` absent de \`cases\`, et pas écarté sous \`extensions.casNonRetenus\` avec sa raison`);
  }
  return dits;
}

async function principal(argv) {
  const i = (nom) => argv.indexOf(nom);
  let corps;
  try {
    if (i('--perimetre') !== -1 && argv[i('--perimetre') + 1]) corps = JSON.parse(readFileSync(argv[i('--perimetre') + 1], 'utf8')).corps ?? '';
    else if (i('--corps') !== -1 && argv[i('--corps') + 1]) corps = readFileSync(argv[i('--corps') + 1], 'utf8');
    else {
      console.error('usage : cas-criticite.mjs --perimetre <perimetre.json> | --corps <fichier>');
      return 2;
    }
  } catch (e) {
    console.error(`cas-criticite : entrée illisible : ${e.message}`);
    return 2;
  }
  const racine = process.cwd();
  // Le lecteur posé dans le projet (à la racine lue, puis à côté de ce script, `scripts/chaine/`), puis celui du plugin.
  const lecteur = [join(racine, 'scripts/chaine/double-relecture.mjs'), new URL('../chaine/double-relecture.mjs', import.meta.url).pathname, new URL('../../../../fusionner/scripts/double-relecture.mjs', import.meta.url).pathname].find(existsSync);
  if (!lecteur) {
    console.error('cas-criticite : scripts/chaine/double-relecture.mjs introuvable (skill fusionner) : les en-têtes de règle ne se lisent pas ; rejouer /maj-skills:fusionner poser');
    return 2;
  }
  const { casDeRegle } = await import(pathToFileURL(lecteur).href);
  if (typeof casDeRegle !== 'function') {
    console.error('cas-criticite : scripts/chaine/double-relecture.mjs ne lit pas les cas (posé avant 9.39.0) ; rejouer /maj-skills:fusionner poser');
    return 2;
  }
  const dits = ecarts({ corps, racine, casDeRegle });
  for (const d of dits) console.log(`✗ ${d}`);
  if (dits.length > 0) {
    console.log("cas-criticite : chaque cas rendu par la dernière sortie du classeur s'écrit dans `cases`, ou sous `extensions.casNonRetenus` avec sa raison (skill criticite, étape 4.3)");
    return 1;
  }
  console.log('✔ cas-criticite — chaque cas rendu par le classeur est écrit dans sa règle, ou écarté avec sa raison.');
  return 0;
}

if (process.argv[1] && basename(process.argv[1]) === 'cas-criticite.mjs') process.exitCode = await principal(process.argv.slice(2));
