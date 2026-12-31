#!/usr/bin/env node
// Écrit dans un projet `.claude/scripts-poses.json`, le relevé des scripts que le plugin y a posés : la version du plugin
// et l'empreinte de chaque script. `scripts/docs/poses-du-plugin.mjs --check` le vérifie dans le projet.
// Ce script n'est jamais copié dans un projet : il compare chaque copie à son original, dans le plugin où il vit, et
// n'écrit rien si une copie diffère sans être déclarée sous `adaptes`.
//
// Depuis le projet, après la dernière copie (skill `tickets`, « Le relevé des scripts posés ») :
//   node <dossier du skill tickets>/scripts/ecrire-scripts-poses.mjs
// Sorties : 0 écrit, ou déjà à jour ; 1 refus, chaque fichier nommé ; 2 usage ou panne. Rien n'est écrit en 1 ni en 2.
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ecartsDesDeclarations, ecartsDesRetires, empreinte, lireReleve, nature, RELEVE, SCRIPTS_SUIVIS } from '../references/scripts/docs/poses-du-plugin.mjs';

const PLUGIN = fileURLToPath(new URL('../../../..', import.meta.url));

/** D'où vient chaque dossier posé : les dossiers du plugin que les skills copient. Un banc les compare à la pose. */
export const SOURCES = {
  'scripts/agent/': ['skills/chaine/socle-chaine-de-production/references/agent', 'skills/chaine/documenter/references/scripts/agent'],
  'scripts/chaine/': ['skills/chaine/fusionner/scripts', 'skills/chaine/sujet/scripts', 'skills/chaine/revue-adversariale/scripts', 'skills/chaine/revue-de-ticket/scripts'],
  'scripts/ci/': ['skills/chaine/socle-chaine-de-production/references/scripts/ci'],
  'scripts/docs/': ['skills/chaine/tickets/references/scripts/docs', 'skills/monorepo/socle-monorepo/references/scripts/docs', 'skills/chaine/socle-chaine-de-production/references/scripts/docs'],
  'scripts/github/': ['skills/chaine/socle-chaine-de-production/references/scripts/github'],
  'scripts/verify/': [
    'skills/chaine/tickets/references/scripts/verify', 'skills/monorepo/socle-monorepo/references/scripts/verify',
    'skills/chaine/socle-chaine-de-production/references/scripts/verify', 'skills/monorepo/socle-tests/references/scripts/verify',
    'skills/chaine/documenter/references/scripts/verify', 'skills/monorepo/documentation-seule/references/scripts/verify',
    'skills/chaine/anchorpost/references/scripts/verify',
  ],
};

/** Ce qui empêche de juger : l'usage, git, le relevé en place, le plugin. */
class Panne extends Error {}

/** Le chemin, dans le plugin, de l'original d'un script suivi. */
export function originalDe(script, plugin = PLUGIN) {
  const coupe = script.lastIndexOf('/') + 1;
  const trouves = (SOURCES[script.slice(0, coupe)] ?? []).map((d) => `${d}/${script.slice(coupe)}`).filter((c) => nature(join(plugin, c)) === 'fichier');
  if (trouves.length !== 1) throw new Panne(`${script} : ${trouves.length === 0 ? 'original introuvable' : `plusieurs originaux (${trouves.join(', ')})`} dans le plugin ${plugin}`);
  return trouves[0];
}

/** git joué dans `dossier`, sans les variables `GIT_*` héritées : sous un hook, elles viseraient un autre dépôt. */
function git(dossier, ...args) {
  const env = Object.fromEntries(Object.entries(process.env).filter(([cle]) => !cle.startsWith('GIT_')));
  const r = spawnSync('git', args, { cwd: dossier, env, encoding: 'utf8' });
  if (r.error) throw new Panne(`git ne se lance pas : ${r.error.message}`);
  return r;
}

function racineDuProjet(dossier) {
  const r = git(dossier, 'rev-parse', '--show-toplevel');
  if (r.status !== 0) throw new Panne(`à lancer depuis le dépôt git du projet : ${r.stderr.trim()}`);
  return r.stdout.replace(/\r?\n$/, '');
}

/** Le refus d'un relevé que git ignore : il manquerait en CI. */
function ecartDeGit(racine) {
  const r = git(racine, 'check-ignore', '-q', RELEVE);
  if (r.status === 1) return [];
  if (r.status !== 0) throw new Panne(`${RELEVE} : git check-ignore a échoué : ${r.stderr.trim()}`);
  return [`${RELEVE} : ignoré par git ; ajouter la ligne « !${RELEVE} » au .gitignore, après « .claude/* » (une ligne « .claude/ » s'écrit d'abord « .claude/* »)`];
}

/**
 * Compare les copies de `racine` aux originaux. Rend `{ refus, absents, changes, releve }` : les fichiers refusés, les
 * scripts que le projet n'a pas, les adaptations dont l'original a changé, et le relevé à écrire.
 */
function comparer(racine, enPlace) {
  const inscrites = enPlace?.scripts ?? {};
  const adaptes = enPlace?.adaptes ?? {};
  const originaux = new Map(SCRIPTS_SUIVIS.map((c) => [c, empreinte(readFileSync(join(PLUGIN, originalDe(c))))]));
  const refus = [];
  const absents = [];
  const changes = [];
  const scripts = {};
  for (const [c, original] of originaux) {
    if (Object.hasOwn(adaptes, c)) {
      // L'empreinte reste celle de l'original d'où part l'adaptation ; la copie est jugée avec sa déclaration.
      scripts[c] = Object.hasOwn(inscrites, c) ? inscrites[c] : original;
      if (scripts[c] !== original) changes.push(c);
      continue;
    }
    const etat = nature(join(racine, c));
    if (etat === 'absent') absents.push(c);
    else if (etat === 'autre') refus.push(`${c} : n'est pas un fichier ordinaire ; remettre le fichier du plugin`);
    else if (empreinte(readFileSync(join(racine, c))) !== original) refus.push(`${c} : diffère de l'original du plugin ; le reposer, ou déclarer l'adaptation sous « adaptes » de ${RELEVE}`);
    else scripts[c] = original;
  }
  const declarations = ecartsDesDeclarations(racine, adaptes, (c) => [inscrites[c], originaux.get(c)]);
  const { version } = JSON.parse(readFileSync(join(PLUGIN, '.claude-plugin/plugin.json'), 'utf8'));
  return {
    refus: [...refus, ...ecartsDesRetires(racine, adaptes), ...declarations, ...ecartDeGit(racine)],
    absents,
    changes,
    releve: { plugin: version, scripts, ...(enPlace?.adaptes ? { adaptes: enPlace.adaptes } : {}) },
  };
}

function principal(argv, dossier) {
  if (argv.length > 0) throw new Panne('usage : node ecrire-scripts-poses.mjs, sans argument, depuis le projet');
  const racine = racineDuProjet(dossier);
  const enPlace = lireReleve(racine, { premiere: true });
  const { refus, absents, changes, releve } = comparer(racine, enPlace);
  for (const c of changes) console.log(`${c} : adapté, et l'original du plugin a changé ; reprendre le changement, retirer sa ligne sous « scripts » de ${RELEVE}, puis relancer`);
  if (refus.length > 0) {
    for (const l of refus) console.error(l);
    console.error(`${RELEVE} : rien n'est écrit`);
    return 1;
  }
  for (const c of absents) {
    const inscrit = Object.hasOwn(enPlace?.scripts ?? {}, c);
    console.log(inscrit ? `${c} : inscrit au relevé mais absent du projet, il sort du relevé ; le reposer si ce n'est pas voulu` : `${c} : absent du projet, hors du relevé`);
  }
  const chemin = join(racine, RELEVE);
  const texte = `${JSON.stringify(releve, null, 2)}\n`;
  const nombre = Object.keys(releve.scripts).length;
  if (enPlace !== null && readFileSync(chemin, 'utf8').replaceAll('\r\n', '\n') === texte) {
    console.log(`${RELEVE} : déjà à jour, ${nombre} script(s), plugin ${releve.plugin}`);
    return 0;
  }
  mkdirSync(dirname(chemin), { recursive: true });
  writeFileSync(chemin, texte);
  console.log(`${RELEVE} : écrit, ${nombre} script(s), plugin ${releve.plugin}`);
  return 0;
}

if (process.argv[1] && realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1])) {
  try {
    process.exitCode = principal(process.argv.slice(2), process.cwd());
  } catch (e) {
    // Toute erreur est une panne : le code 1 est réservé aux refus.
    console.error(`ecrire-scripts-poses : ${e.message}`);
    process.exitCode = 2;
  }
}
