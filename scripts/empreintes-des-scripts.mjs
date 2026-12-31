// Écrit le relevé `skills/chaine/tickets/scripts/empreintes.json` : les empreintes de toutes les versions publiées des
// scripts que le plugin copie dans les projets, que lit `comparer-copies.mjs` (skill `tickets`).
//
//   node scripts/empreintes-des-scripts.mjs
//
// Les versions viennent de l'historique de `main`, jusqu'à la base commune de `origin/main` et de `HEAD`, et de l'arbre de
// travail. Le premier parent seul : un commit interne d'une branche fusionnée n'a pas été publié. Toute PR qui change un
// script posé rejoue la commande après sa montée de version ; `empreintes-des-scripts.test.mjs` refuse un relevé périmé.
// Sorties : 0 écrit ; 2 argument, historique incomplet, ou script posé illisible : rien n'est écrit.
import { execFileSync } from 'node:child_process';
import { lstatSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { aDesLexemes, empreinteDesLexemes, empreinteDuContenu, objetGit } from '../skills/chaine/tickets/scripts/comparer-copies.mjs';
import { DOSSIERS_POSES } from '../skills/chaine/tickets/references/scripts/docs/poses-du-plugin.mjs';
import { environnementDeBanc } from '../skills/monorepo/socle-monorepo/references/scripts/docs/environnement-de-banc.mjs';
import { destinationDuDossier, RACINE, VOISINS_PAR_DOSSIER } from './pose-du-socle.mjs';

export const RELEVE = 'skills/chaine/tickets/scripts/empreintes.json';
export const COMMANDE = 'node scripts/empreintes-des-scripts.mjs';
const PLUGIN = '.claude-plugin/plugin.json';
const DOSSIERS_VOISINS = new Map([
  ...VOISINS_PAR_DOSSIER,
  // Le skill `chantier` posait `plafonds.mjs` et son banc ; il ne pose plus de script.
  ['skills/chaine/chantier/scripts', 'scripts/chaine'],
]);

export class ReleveImpossible extends Error {}

/** Le chemin d'un fichier du plugin dans un projet, ou `null` s'il n'y est pas posé ou si le projet le remplit (`.json`). */
export function cheminDePose(source) {
  const coupe = source.lastIndexOf('/');
  const dossier = source.slice(0, coupe);
  const vers = DOSSIERS_VOISINS.get(dossier) ?? destinationDuDossier(dossier);
  if (vers === null || !DOSSIERS_POSES.includes(`${vers}/`) || source.endsWith('.json')) return null;
  return vers + source.slice(coupe);
}

/** Le relevé du dépôt `racine`, `{ <chemin de pose>: { original, versions } }` ; lève `ReleveImpossible`. */
export function calculerLeReleve(racine = RACINE) {
  // Sans les `GIT_*` d'un hook : ils visent un autre dépôt, ou l'index d'un commit en cours.
  const git = (args, options) => execFileSync('git', args, { cwd: racine, env: environnementDeBanc(), maxBuffer: 1024 ** 3, stdio: ['pipe', 'pipe', 'pipe'], ...options });
  const texte = (...args) => git(args, { encoding: 'utf8' });
  let base;
  try {
    if (texte('rev-parse', '--is-shallow-repository').trim() !== 'false') throw new Error('clone superficiel');
    base = texte('merge-base', 'refs/remotes/origin/main', 'HEAD').trim();
  } catch {
    throw new ReleveImpossible('historique incomplet : git fetch --unshallow origin, puis git fetch origin main');
  }

  // Les versions publiées, du plus ancien commit au plus récent : `{ chemin, objet, version }`, `version` étant l'objet git
  // de `plugin.json` à ce commit.
  const publiees = [];
  let version = null;
  const journal = texte('-c', 'core.quotePath=false', 'log', '--reverse', '--first-parent', '-m', '--raw', '--no-abbrev', '--no-renames', '--no-color', '--format=tformat:>', base, '--', 'skills/', PLUGIN);
  for (const commit of journal.split(/^>$/m)) {
    const changes = commit.split('\n').flatMap((l) => {
      const m = /^:\d+ (\d+) [\da-f]+ ([\da-f]+) [A-Z]\d*\t(.*)$/.exec(l);
      return m && m[1].startsWith('100') ? [{ objet: m[2], source: m[3] }] : [];
    });
    version = changes.find((c) => c.source === PLUGIN)?.objet ?? version;
    for (const { objet, source } of changes) {
      const chemin = cheminDePose(source);
      if (chemin !== null) publiees.push({ chemin, objet, version });
    }
  }
  const objets = lireLesObjets(git, [...new Set(publiees.flatMap((p) => [p.objet, p.version]))]);
  const numero = (json) => JSON.parse(json.toString('utf8')).version;

  const fichiers = new Map();
  const ajouter = (chemin, contenu, plugin, original) => {
    const fichier = fichiers.get(chemin) ?? { original: null, versions: new Map() };
    fichiers.set(chemin, fichier);
    if (original !== undefined) {
      if (fichier.original !== null) throw new ReleveImpossible(`${chemin} : deux originaux, ${fichier.original} et ${original}`);
      fichier.original = original;
    }
    const empreinte = empreinteDuContenu(contenu);
    if (fichier.versions.has(empreinte)) return;
    let lexemes;
    try {
      if (aDesLexemes(chemin)) lexemes = empreinteDesLexemes(contenu);
    } catch (e) {
      throw new ReleveImpossible(`${chemin}, version ${plugin} : ${e.message}`);
    }
    fichier.versions.set(empreinte, { contenu: empreinte, ...(lexemes && { lexemes }), objet: objetGit(contenu), plugin });
  };
  for (const p of publiees) ajouter(p.chemin, objets.get(p.objet), numero(objets.get(p.version)));
  const actuelle = numero(readFileSync(join(racine, PLUGIN)));
  const sources = texte('ls-files', '-z', '--cached', '--others', '--exclude-standard', '--', 'skills/').split('\0');
  for (const source of new Set(sources)) {
    const chemin = source && cheminDePose(source);
    if (chemin && lstatSync(join(racine, source), { throwIfNoEntry: false })?.isFile()) ajouter(chemin, readFileSync(join(racine, source)), actuelle, source);
  }

  const parOrdre = (a, b) => (a < b ? -1 : 1);
  return Object.fromEntries(
    [...fichiers]
      .sort(([a], [b]) => parOrdre(a, b))
      .map(([chemin, f]) => [chemin, { original: f.original, versions: [...f.versions.values()].sort((a, b) => parOrdre(a.contenu, b.contenu)) }]),
  );
}

/** Le contenu des objets git, lus en un seul appel : `Map` de l'identifiant à ses octets. */
function lireLesObjets(git, ids) {
  const sortie = git(['cat-file', '--batch'], { input: ids.join('\n') });
  const objets = new Map();
  let i = 0;
  while (i < sortie.length) {
    const fin = sortie.indexOf('\n', i);
    const [id, , taille] = sortie.toString('utf8', i, fin).split(' ');
    const debut = fin + 1;
    objets.set(id, sortie.subarray(debut, debut + Number(taille)));
    i = debut + Number(taille) + 1;
  }
  return objets;
}

/** Le texte du relevé, une version par ligne : deux PR qui changent deux scripts fusionnent sans conflit. */
export function ecrireLeReleve(releve) {
  const fichiers = Object.entries(releve).map(([chemin, { original, versions }]) => {
    const lignes = versions.map((v) => `      { ${Object.entries(v).map(([cle, valeur]) => `${JSON.stringify(cle)}: ${JSON.stringify(valeur)}`).join(', ')} }`);
    return `  ${JSON.stringify(chemin)}: {\n    "original": ${JSON.stringify(original)},\n    "versions": [\n${lignes.join(',\n')}\n    ]\n  }`;
  });
  return `{\n${fichiers.join(',\n')}\n}\n`;
}

function principal(args) {
  if (args.length > 0) {
    console.error(`usage : ${COMMANDE}`);
    return 2;
  }
  try {
    const releve = calculerLeReleve();
    writeFileSync(join(RACINE, RELEVE), ecrireLeReleve(releve));
    console.log(`empreintes : ${Object.keys(releve).length} fichiers, ${Object.values(releve).reduce((n, f) => n + f.versions.length, 0)} versions, ${RELEVE}`);
    return 0;
  } catch (e) {
    if (!(e instanceof ReleveImpossible)) throw e;
    console.error(e.message);
    return 2;
  }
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
