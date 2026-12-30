#!/usr/bin/env node
// La commande `maj-scripts <script> [arguments]` : lance un script de suivi du paquet sur le dépôt git du dossier
// courant. La racine est `PROJET_RACINE`, sinon celle que git donne ; le script la reçoit dans la même variable.
import { execFileSync, spawnSync } from 'node:child_process';
import { constants } from 'node:os';
import { fileURLToPath } from 'node:url';

// Les scripts que la commande lance, chacun avec son dossier. Les autres fichiers de `scripts/` sont des modules.
const SCRIPTS = new Map([
  ['archiver-tickets', 'docs'],
  ['avancement', 'docs'],
  ['couts', 'docs'],
  ['migrer-couts', 'docs'],
  ['migrer-tickets', 'docs'],
  ['next-id', 'docs'],
  ['renvois', 'docs'],
  ['ticket-libre', 'docs'],
  ['vagues', 'docs'],
]);

const usage = () =>
  ['usage, depuis le projet : maj-scripts <script> [arguments]', ...[...SCRIPTS.keys()].sort().map((nom) => `  ${nom}`)]
    .map((ligne) => `${ligne}\n`)
    .join('');

/** Écrit l'erreur et rend le code 2. */
const echec = (message) => {
  process.stderr.write(`maj-scripts : ${message}\n`);
  return 2;
};

function racine() {
  if (process.env.PROJET_RACINE) return process.env.PROJET_RACINE;
  try {
    return execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).replace(/\n$/, '');
  } catch {
    return null;
  }
}

/** Le code de sortie de la commande pour ces arguments. */
function lancer([nom, ...args]) {
  if (nom === undefined) {
    process.stdout.write(usage());
    return 0;
  }
  if (!SCRIPTS.has(nom)) {
    const code = echec(`script inconnu « ${nom} »`);
    process.stderr.write(usage());
    return code;
  }
  const projet = racine();
  if (projet === null) return echec(`aucun dépôt git ici (${process.cwd()})`);
  const script = fileURLToPath(new URL(`./scripts/${SCRIPTS.get(nom)}/${nom}.mjs`, import.meta.url));
  const { error, signal, status } = spawnSync(process.execPath, [script, ...args], {
    stdio: 'inherit',
    env: { ...process.env, PROJET_RACINE: projet },
  });
  if (error) return echec(error.message);
  return signal ? 128 + constants.signals[signal] : status;
}

process.exitCode = lancer(process.argv.slice(2));
