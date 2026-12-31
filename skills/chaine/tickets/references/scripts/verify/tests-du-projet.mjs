#!/usr/bin/env node
// `check:tests-du-projet` : joue les tests que le projet garde pour ses scripts, les siens et ceux des scripts du plugin
// qu'il a adaptés. Les autres scripts du plugin n'ont pas de test ici : leur relevé les vérifie, dans `check:tickets`.
//
//   node scripts/verify/tests-du-projet.mjs [fichier de test…]
//
// Joue par `node --test` chaque `*.test.mjs` placé directement dans un dossier de scripts posés (`DOSSIERS_POSES`), puis les
// fichiers donnés en argument. Il écrit d'abord leur nombre et leurs noms. Un argument est un fichier : le shell a déjà
// développé les motifs, et `node --test` est vert sur un motif sans fichier.
// Sorties : celle des tests, 128 plus le numéro du signal qui les a arrêtés ; 0 sans aucun test ; 2 argument qui n'est pas un
// fichier, ou option : rien n'est joué.
import { spawn } from 'node:child_process';
import { readdirSync, realpathSync, statSync } from 'node:fs';
import { constants } from 'node:os';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DOSSIERS_POSES } from '../docs/poses-du-plugin.mjs';

const NOM = 'check:tests-du-projet';
const RACINE = fileURLToPath(new URL('../..', import.meta.url));

/** Les `*.test.mjs` placés directement dans un dossier posé, chemins du projet. Un lien mort en est : le jouer le dit. */
function testsDesDossiers() {
  return DOSSIERS_POSES.flatMap((dossier) => {
    let noms;
    try {
      noms = readdirSync(join(RACINE, dossier));
    } catch (e) {
      if (e.code === 'ENOENT') return []; // un projet n'a pas tous les dossiers
      throw e;
    }
    return noms.filter((n) => n.endsWith('.test.mjs') && !statSync(join(RACINE, dossier, n), { throwIfNoEntry: false })?.isDirectory()).map((n) => `${dossier}${n}`);
  });
}

/** Un chemin que `node --test` lit tel quel : il y verrait sinon un motif (`apps/[id]/a.test.mjs`), vert sans fichier. */
const sansMotif = (chemin) => chemin.replace(/[[*?{(]/g, '[$&]');

/** Joue `fichiers` ; rend le code de `node --test`. Les signaux reçus lui sont transmis. */
function jouer(fichiers) {
  // Avec cette variable, un `node --test` lancé par un autre ne rend pas ses échecs.
  const { NODE_TEST_CONTEXT, ...env } = process.env;
  return new Promise((fin) => {
    const enfant = spawn(process.execPath, ['--test', ...fichiers.map(sansMotif)], { cwd: RACINE, env, stdio: 'inherit' });
    // `node --test` intercepte certains signaux, arrête ses tests et sort en 1 : le signal reçu est retenu ici.
    let recu = null;
    for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP'])
      process.on(s, () => {
        recu = s;
        enfant.kill(s);
      });
    enfant.on('error', (e) => {
      console.error(`${NOM} — node --test non lancé : ${e.message}`);
      fin(1);
    });
    enfant.on('close', (code, signal) => fin((recu ?? signal) ? 128 + constants.signals[recu ?? signal] : code));
  });
}

async function principal(args) {
  if (args.some((a) => a.startsWith('-'))) {
    console.error('usage : node scripts/verify/tests-du-projet.mjs [fichier de test…]');
    return 2;
  }
  const inconnu = args.find((a) => !statSync(a, { throwIfNoEntry: false })?.isFile());
  if (inconnu !== undefined) {
    console.error(`${NOM} — ${inconnu} : aucun fichier de ce nom`);
    return 2;
  }
  const fichiers = [...new Set([...testsDesDossiers(), ...args.map((a) => relative(RACINE, resolve(a)))])].sort();
  if (fichiers.length === 0) {
    console.log(`${NOM} — aucun test du projet`);
    return 0;
  }
  console.log([`${NOM} — ${fichiers.length} fichier(s) de test :`, ...fichiers].join('\n'));
  return jouer(fichiers);
}

if (process.argv[1] && realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1])) process.exitCode = await principal(process.argv.slice(2));
