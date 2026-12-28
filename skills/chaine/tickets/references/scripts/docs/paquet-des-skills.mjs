#!/usr/bin/env node
// L'emplacement du paquet `@maj-agency/skills` (A-29 de la spec paquet-des-skills). Sans réglage, il est dans les
// dépendances de la racine. La clé `paquet` de `.claude/chaine.json`, `{ "dossier": "outils" }`, nomme un dossier de la
// racine qui l'installe à part, hors de l'espace de travail pnpm : ce dossier porte `package.json`, `pnpm-lock.yaml`,
// `.npmrc`, et `pnpm-workspace.yaml`, sans lequel pnpm agirait sur l'espace de travail de la racine. Une machine qui n'a pas le jeton de lecture installe alors le reste du projet.
//
// Module : `importerLePaquet()`, lu par `scripts/verify/tickets.mjs` et `scripts/chaine/contexte-ticket.mjs`. Le contrat
// lu est celui du projet qui porte ces scripts, jamais celui de l'arbre que `PROJET_RACINE` désigne : en relecture, le
// code joué est celui de la base.
//
//   node scripts/docs/paquet-des-skills.mjs installer   installe le dossier du réglage si son lockfile a changé ; sans
//                                                       réglage, ou à jour, ne fait rien. Une installation en échec
//                                                       (pas de jeton) se dit et sort en 0 : `pnpm install` la joue
//                                                       (`prepare`), et elle ne doit pas l'arrêter
//   node scripts/docs/paquet-des-skills.mjs dossier     écrit le dossier du réglage, ou rien
// Sorties : 0 ; 2 réglage mal formé, un fichier du dossier absent, ou argument inconnu.
import { spawnSync } from 'node:child_process';
import { existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const PROJET = fileURLToPath(new URL('../..', import.meta.url));
const NOM = '@maj-agency/skills';

export class ReglageMalForme extends Error {}

/** Le dossier du réglage, `null` sans réglage. Un contrat absent ou qui n'est pas du JSON : `null`, d'autres le disent. */
export function dossierDuReglage(projet = PROJET) {
  let contrat;
  try {
    contrat = JSON.parse(readFileSync(join(projet, '.claude/chaine.json'), 'utf8'));
  } catch {
    return null;
  }
  const paquet = contrat?.paquet;
  if (paquet === undefined) return null;
  const dossier = paquet?.dossier;
  if (paquet === null || typeof paquet !== 'object' || Object.keys(paquet).some((k) => k !== 'dossier') || typeof dossier !== 'string' || !/^[A-Za-z0-9_][A-Za-z0-9._-]*$/.test(dossier))
    throw new ReglageMalForme(`.claude/chaine.json : \`paquet\` illisible (${JSON.stringify(paquet)}) ; attendu { "dossier": "<nom d'un dossier de la racine>" }`);
  return dossier;
}

/** Le dossier de la racine dont le `package.json` déclare le paquet, `null` sinon : un dossier à part sans son réglage. */
function dossierSansReglage(projet) {
  for (const d of readdirSync(projet, { withFileTypes: true })) {
    if (!d.isDirectory() || d.name === 'node_modules' || d.name.startsWith('.')) continue;
    try {
      const { dependencies, devDependencies } = JSON.parse(readFileSync(join(projet, d.name, 'package.json'), 'utf8'));
      if (dependencies?.[NOM] ?? devDependencies?.[NOM]) return d.name;
    } catch {
      // pas de package.json, ou illisible : ce n'est pas ce dossier
    }
  }
  return null;
}

/**
 * La commande qui installe le paquet là où le projet le range. Dans un dossier à part déjà commité, son installation, ou
 * le réglage qui manque ; sinon l'ajout, qu'une personne joue : les hooks d'agent refusent `pnpm --dir … add`.
 */
export function commandeDInstallation(projet = PROJET) {
  const dossier = dossierDuReglage(projet);
  if (dossier === null) {
    const trouve = dossierSansReglage(projet);
    if (trouve !== null) return `écrire "paquet": { "dossier": "${trouve}" } dans .claude/chaine.json, puis node scripts/docs/paquet-des-skills.mjs installer`;
    return `pnpm add -D -w ${NOM}@^0.1.0`;
  }
  if (existsSync(join(projet, dossier, 'pnpm-lock.yaml'))) return 'node scripts/docs/paquet-des-skills.mjs installer';
  return `pnpm --dir ${dossier} add -D ${NOM}@^0.1.0 (par une personne)`;
}

/** Le calcul des preuves du paquet ; `null` s'il n'est pas installé, ou d'avant `./preuves`. Toute autre erreur remonte. */
export async function importerLePaquet(projet = PROJET) {
  const dossier = dossierDuReglage(projet);
  try {
    if (dossier === null) return await import('@maj-agency/skills/preuves');
    // Là et nulle part ailleurs : le paquet se résout depuis son propre `package.json`, par ses `exports`.
    const manifeste = join(projet, dossier, 'node_modules', NOM, 'package.json');
    if (!existsSync(manifeste)) return null;
    return await import(pathToFileURL(createRequire(manifeste).resolve(`${NOM}/preuves`)).href);
  } catch (e) {
    if (e.code === 'ERR_PACKAGE_PATH_NOT_EXPORTED') return null;
    if (e.code === 'ERR_MODULE_NOT_FOUND' && e.message.includes(`Cannot find package '${NOM}'`)) return null;
    throw e;
  }
}

const lireOuNull = (chemin) => {
  try {
    return readFileSync(chemin, 'utf8');
  } catch {
    return null;
  }
};

/** Installe le dossier du réglage quand son lockfile n'est pas celui de la dernière installation ; rend le code de sortie. */
export function installer(projet = PROJET) {
  const dossier = dossierDuReglage(projet);
  if (dossier === null) return 0;
  const chemin = join(projet, dossier);
  const lockfile = lireOuNull(join(chemin, 'pnpm-lock.yaml'));
  const manque = lockfile === null ? 'pnpm-lock.yaml' : ['package.json', 'pnpm-workspace.yaml'].find((f) => !existsSync(join(chemin, f)));
  if (manque) {
    console.error(`paquet-des-skills : ${dossier}/${manque} introuvable, dans le dossier que nomme \`paquet.dossier\` de .claude/chaine.json ; créer le dossier : skill \`tickets\`, « Le paquet dans un dossier à part »`);
    return 2;
  }
  const modules = join(chemin, 'node_modules');
  // Un `node_modules` lié (le worktree d'un gate) appartient à un autre dossier : on n'y installe rien.
  if (lstatSync(modules, { throwIfNoEntry: false })?.isSymbolicLink()) return 0;
  // Le lockfile de la dernière installation, à nous : celui que pnpm range sous `node_modules/.pnpm` n'a pas le
  // document que `packageManager` ajoute en tête de `pnpm-lock.yaml`.
  const temoin = join(modules, '.paquet-des-skills.lock');
  if (lireOuNull(temoin) === lockfile) return 0;
  const args = ['--dir', dossier, 'install', '--frozen-lockfile', '--prefer-offline'];
  const r = spawnSync('pnpm', args, { cwd: projet, encoding: 'utf8' });
  if (r.status === 0) {
    mkdirSync(modules, { recursive: true });
    writeFileSync(temoin, lockfile);
    console.log(`paquet-des-skills : ${dossier} installé`);
  } else {
    const cause = `${r.stdout ?? ''}\n${r.stderr ?? ''}`.split('\n').find((l) => /ERR|error/i.test(l))?.trim() ?? r.error?.message ?? `sortie ${r.status}`;
    console.error(`paquet-des-skills : ${dossier} non installé (${cause}) ; le reste du projet n'en dépend pas ; à rejouer avec un jeton de lecture : pnpm ${args.join(' ')}`);
  }
  return 0;
}

/** Vrai quand ce fichier est lancé en ligne de commande, lien symbolique compris. */
function estPointEntree() {
  try {
    return realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1]);
  } catch {
    return false;
  }
}

if (estPointEntree()) {
  const [commande, ...reste] = process.argv.slice(2);
  try {
    if (reste.length > 0 || !['installer', 'dossier'].includes(commande)) {
      console.error('usage : node scripts/docs/paquet-des-skills.mjs installer | dossier');
      process.exitCode = 2;
    } else if (commande === 'installer') process.exitCode = installer();
    else console.log(dossierDuReglage() ?? '');
  } catch (e) {
    if (!(e instanceof ReglageMalForme)) throw e;
    console.error(`paquet-des-skills : ${e.message}`);
    process.exitCode = 2;
  }
}
