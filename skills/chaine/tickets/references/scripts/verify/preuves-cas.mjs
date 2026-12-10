#!/usr/bin/env node
// Les preuves des cas déclarés, comptées sans l'outil Anchorpost (skill tickets ; décision du produit : la revue de
// ticket reste la garde des PR de code, et la vérification des preuves cas par cas doit fonctionner sans la CLI).
//
// Quand le compte se fait ici. Le projet est au pivot 3 par la clé `regles.schema` de son contrat `.claude/chaine.json`
// (skill criticite, étape 1) et n'a pas d'index Anchorpost au schéma "3" : source `en-têtes`. Avec un index au pivot 3,
// l'index fait foi, rien n'est compté ici : source `index`. Hors du pivot 3 : source `hors-pivot`, rien n'est compté.
// Ordre de lecture du pivot, le même que `criticite/scripts/pivot-regles.mjs` : la clé du contrat si elle est présente,
// qui décide seule ; sinon le champ `schema` de l'index ; sinon pas au pivot 3.
//
// Ce qui est compté, pour chaque règle (ou la seule nommée) :
//   - les cas déclarés dans l'en-tête du fichier de la règle (`cases[].id`), lus par `casDeRegle` du calcul de la double
//     relecture (`scripts/chaine/double-relecture.mjs`, skill fusionner), sans bibliothèque YAML ;
//   - les noms de test qui portent l'étiquette `[RULE_…#<cas>]` en tête de leur titre (`it`, `test`, `describe`… ;
//     plusieurs étiquettes juxtaposées ; une étiquette sur un `describe` est rendue avec le titre du `describe`, elle
//     vaut pour ses tests), dans les fichiers de test suivis par git (`*.test.*`, `*.spec.*`, `*.e2e-spec.*`, `*.e2e.*`,
//     en JavaScript ou TypeScript) ;
//   - les étiquettes qui visent un cas que la règle ne déclare pas, ou une règle absente du registre.
// Ce que la CLI faisait et que ce compte ne fait pas : le niveau d'une preuve (`P0`, `P1`, `P2`) et `level-too-low`,
// les preuves rangées dans un fichier de cas (`cas/*.json`) ; la relecture les juge (critère T3).
//
// Usage, depuis la racine du projet : node scripts/verify/preuves-cas.mjs [<RULE_…>]
// Sortie standard : un objet JSON `{ source, regles: [{ regle, fichier, criticite, enVigueur, cas: [{ id, preuves:
// [{ chemin, titre }] }] }], etiquettesSansCas: [{ chemin, titre, etiquette, raison }] }`.
// Sorties : 0 le compte rendu (même avec des cas sans preuve ou des étiquettes sans cas : le rapport le dit, qui le lit
// juge) · 2 usage, règle introuvable, contrat, index ou en-tête illisible, lecteur d'en-tête introuvable.
import { execFileSync } from 'node:child_process';
import { existsSync, lstatSync, readFileSync, realpathSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const CONTRAT = '.claude/chaine.json';
export const INDEX = 'anchorpost/anchorpost.json';
export const REGLES = 'docs/metier/regles';
export const FICHIER_DE_TEST = /\.(?:test|spec|e2e-spec|e2e)\.[cm]?[jt]sx?$/;
const ID_REGLE = /^RULE_[A-Z0-9]+_[A-Z0-9]+-[1-9][0-9]*$/;
const ETIQUETTE = /^(RULE_[A-Z0-9]+_[A-Z0-9]+-[1-9][0-9]*)(?:#([a-z0-9]+(?:-[a-z0-9]+)*))?$/;
// Un appel de test dont le titre est une chaîne littérale : `it('…'`, `test.skip("…"`, `describe(\`…\``.
const APPEL = /\b(?:it|test|describe|context|suite)(?:\.[A-Za-z]+)*\s*\(\s*(['"`])((?:\\.|(?!\1)[^\\\n])*)\1/g;

function lireJson(racine, chemin) {
  try {
    return JSON.parse(readFileSync(join(racine, chemin), 'utf8'));
  } catch (e) {
    throw new Error(`${chemin} illisible : ${e.message.split('\n')[0]}`);
  }
}

/** Une valeur de schéma : un entier positif, ou une chaîne de chiffres ; sinon `null`. */
const valeur = (v) => (Number.isInteger(v) && v > 0 ? String(v) : typeof v === 'string' && /^[1-9][0-9]*$/.test(v) ? v : null);

/**
 * D'où viennent les cas et leurs preuves pour le projet de `racine` : `en-têtes`, `index` ou `hors-pivot`.
 * Lève une erreur sur un contrat ou un index illisible, ou un `regles.schema` de mauvaise forme.
 */
export function sourceDesCas(racine) {
  let pivot = null;
  let lu = false;
  if (existsSync(join(racine, CONTRAT))) {
    const contrat = lireJson(racine, CONTRAT);
    if (contrat !== null && typeof contrat === 'object' && Object.hasOwn(contrat, 'regles')) {
      const regles = contrat.regles;
      if (regles === null || typeof regles !== 'object' || Array.isArray(regles)) throw new Error(`${CONTRAT} : la clé \`regles\` n'est pas un objet`);
      if (Object.hasOwn(regles, 'schema')) {
        pivot = valeur(regles.schema);
        if (pivot === null) throw new Error(`${CONTRAT} : \`regles.schema\` illisible (${JSON.stringify(regles.schema)})`);
        lu = true;
      }
    }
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

/**
 * Les titres de test étiquetés d'un texte : `[{ titre, etiquettes: [{ regle, cas }] }]`, `cas` valant `null` pour une
 * étiquette de règle sans cas. Seules comptent les étiquettes en tête du titre, juxtaposées.
 */
export function titresEtiquetes(texte) {
  const rendus = [];
  for (const m of texte.matchAll(APPEL)) {
    const titre = m[2];
    const tete = /^\s*((?:\[[^\]\n]*\]\s*)+)/.exec(titre);
    if (!tete) continue;
    const etiquettes = [];
    for (const [, dedans] of tete[1].matchAll(/\[([^\]\n]*)\]/g)) {
      const e = ETIQUETTE.exec(dedans.trim());
      if (e) etiquettes.push({ regle: e[1], cas: e[2] ?? null });
    }
    if (etiquettes.length > 0) rendus.push({ titre, etiquettes });
  }
  return rendus;
}

/** Les fichiers de test suivis par git sous `racine`, fichiers ordinaires seulement. */
export function fichiersDeTest(racine) {
  const sortie = execFileSync('git', ['ls-files', '-z', '--', '*.test.*', '*.spec.*', '*.e2e-spec.*', '*.e2e.*'], { cwd: racine, encoding: 'utf8' });
  return [...new Set(sortie.split('\0').filter(Boolean))].filter((c) => FICHIER_DE_TEST.test(c) && existsSync(join(racine, c)) && lstatSync(join(racine, c)).isFile()).sort();
}

/** Les fichiers de règle du registre, par identifiant : `docs/metier/regles/<ctx>/<RULE_…>.md`, suivis par git. */
export function fichiersDesRegles(racine) {
  const sortie = execFileSync('git', ['ls-files', '-z', '--', `${REGLES}/*/RULE_*.md`], { cwd: racine, encoding: 'utf8' });
  const regles = new Map();
  for (const chemin of sortie.split('\0').filter(Boolean)) {
    const id = chemin.split('/').pop().replace(/\.md$/, '');
    if (ID_REGLE.test(id) && lstatSync(join(racine, chemin)).isFile()) regles.set(id, chemin);
  }
  return regles;
}

/**
 * Le lecteur d'en-tête de règle : le calcul de la double relecture posé à côté de ce script (`scripts/chaine/`), puis
 * celui de la racine lue, puis celui du plugin. À côté d'abord : en relecture, la racine lue est l'arbre de la PR, et
 * seuls les scripts de la base se jouent.
 */
export async function lecteurDEnTete(racine) {
  const chemin = [new URL('../chaine/double-relecture.mjs', import.meta.url).pathname, join(racine, 'scripts/chaine/double-relecture.mjs'), new URL('../../../../fusionner/scripts/double-relecture.mjs', import.meta.url).pathname].find(existsSync);
  if (!chemin) throw new Error('scripts/chaine/double-relecture.mjs introuvable (skill fusionner) : les en-têtes de règle ne se lisent pas ; rejouer /maj-skills:fusionner poser');
  const lecteur = await import(pathToFileURL(chemin).href);
  if (typeof lecteur.casDeRegle !== 'function' || typeof lecteur.enTeteDeRegle !== 'function') throw new Error('scripts/chaine/double-relecture.mjs ne lit pas les cas (posé avant 9.39.0) ; rejouer /maj-skills:fusionner poser');
  return lecteur;
}

/**
 * Ce que l'en-tête d'une règle dit pour la preuve suffisante : `{ criticite, cas, close }` (la forme que le gate
 * `tickets` lisait dans l'index). `lecteur` : `{ enTeteDeRegle, casDeRegle }`. Lève une erreur sur un en-tête illisible.
 */
export function regleSelonLEnTete(contenu, lecteur) {
  const { niveau, enVigueur } = lecteur.enTeteDeRegle(contenu);
  const { cas } = lecteur.casDeRegle(contenu);
  return { criticite: niveau, cas: cas.filter((c) => typeof c === 'string' && c !== ''), close: !enVigueur };
}

/**
 * Le compte, sans entrée ni sortie : `regles` est une Map identifiant → `{ fichier, criticite, close, cas }` ;
 * `tests` une liste `{ chemin, texte }` ; `seule`, l'identifiant d'une règle à rendre seule, ou `null`.
 * Rend `{ regles: [...], etiquettesSansCas: [...] }`, chaque cas avec ses preuves `{ chemin, titre }`.
 */
export function compter({ regles, tests, seule = null }) {
  const preuves = new Map();
  for (const [id, r] of regles) preuves.set(id, new Map(r.cas.map((c) => [c, []])));
  const etiquettesSansCas = [];
  for (const { chemin, texte } of tests)
    for (const { titre, etiquettes } of titresEtiquetes(texte))
      for (const { regle, cas } of etiquettes) {
        if (cas === null) continue;
        const etiquette = `${regle}#${cas}`;
        if (seule !== null && regle !== seule) continue;
        if (!regles.has(regle)) etiquettesSansCas.push({ chemin, titre, etiquette, raison: 'règle absente du registre' });
        else if (!preuves.get(regle).has(cas)) etiquettesSansCas.push({ chemin, titre, etiquette, raison: "cas que l'en-tête de la règle ne déclare pas" });
        else preuves.get(regle).get(cas).push({ chemin, titre });
      }
  const rendues = [...regles]
    .filter(([id]) => seule === null || id === seule)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([id, r]) => ({ regle: id, fichier: r.fichier, criticite: r.criticite, enVigueur: !r.close, cas: [...preuves.get(id)].map(([c, p]) => ({ id: c, preuves: p })) }));
  return { regles: rendues, etiquettesSansCas };
}

/** Le rapport entier pour le projet de `racine` (et la seule règle `seule`, si elle est donnée). */
export async function rapport(racine, seule = null) {
  const source = sourceDesCas(racine);
  if (source !== 'en-têtes') return { source, regles: [], etiquettesSansCas: [] };
  const fichiers = fichiersDesRegles(racine);
  if (seule !== null && !fichiers.has(seule)) throw new Error(`${seule} : règle introuvable sous ${REGLES}/<ctx>/${seule}.md`);
  const lecteur = await lecteurDEnTete(racine);
  const regles = new Map();
  for (const [id, fichier] of fichiers) {
    if (seule !== null && id !== seule) continue;
    try {
      regles.set(id, { fichier, ...regleSelonLEnTete(readFileSync(join(racine, fichier), 'utf8'), lecteur) });
    } catch (e) {
      throw new Error(`${fichier} : en-tête illisible (${e.message})`);
    }
  }
  const tests = fichiersDeTest(racine).map((chemin) => ({ chemin, texte: readFileSync(join(racine, chemin), 'utf8') }));
  const compte = compter({ regles, tests, seule });
  return { source, ...compte };
}

const principal = (() => {
  try {
    return realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1]);
  } catch {
    return false;
  }
})();
if (principal) {
  const args = process.argv.slice(2);
  if (args.length > 1 || (args.length === 1 && !ID_REGLE.test(args[0]))) {
    console.error('usage : node scripts/verify/preuves-cas.mjs [<RULE_<CTX>_<TRI>-<n>>]   (depuis la racine du projet)');
    process.exit(2);
  }
  try {
    process.stdout.write(`${JSON.stringify(await rapport(process.cwd(), args[0] ?? null), null, 2)}\n`);
  } catch (e) {
    console.error(`preuves-cas : ${e.message}`);
    process.exit(2);
  }
}
