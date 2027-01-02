/**
 * La planche d'une capture, `maj-scripts planche-capture <capture> <planche> [--remplacer]` : une page qui contient la
 * capture d'un écran, écrite sous `docs/design/planches/`. Ni la fiche ni l'image ne sont écrites.
 * Code 0 ; 1 quand la capture ou le nom est refusé, ou que la planche existe sans `--remplacer`.
 */
import { closeSync, fstatSync, lstatSync, mkdirSync, openSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { commande } from '../verify/ecrans.mjs';
import { APPAREILS, commandeDImage, ETATS_DE_PLANCHE, PLANCHES, SCR } from './ecrans-regles.mjs';
import { pageDeLaCapture, typeDeCapture } from './planches-regles.mjs';

const USAGE = 'usage : maj-scripts planche-capture <capture> <planche> [--remplacer]';
const NOM = new RegExp(`^${SCR}\\.(?:${ETATS_DE_PLANCHE.join('|')})\\.(?:${APPAREILS.join('|')})\\.html$`);

const refuser = (raison) => {
  console.error(`planche-capture : ${raison}`);
  return 1;
};

const existe = (chemin) => {
  try {
    lstatSync(chemin);
    return true;
  } catch {
    return false;
  }
};

function jouer({ racine, args }) {
  const [capture, nom] = args.filter((a) => a !== '--remplacer');
  if (!NOM.test(nom)) return refuser(`nom de planche « ${nom} » : attendu <SCR>.<état>.<appareil>.html, sans dossier`);
  let octets;
  try {
    const source = openSync(resolve(capture), 'r');
    try {
      if (!fstatSync(source).isFile()) return refuser(`capture « ${capture} » : ce n'est pas un fichier`);
      octets = readFileSync(source);
    } finally {
      closeSync(source);
    }
  } catch (e) {
    return refuser(`capture « ${capture} » illisible ou absente (${e.code})`);
  }
  const type = typeDeCapture(octets);
  if (!type) return refuser(`capture « ${capture} » : ni PNG, ni JPEG, ni WebP`);

  const chemin = `${PLANCHES}/${nom}`;
  const cible = join(racine, chemin);
  if (existe(cible) && !args.includes('--remplacer')) return refuser(`${chemin} existe déjà : --remplacer pour la remplacer`);
  mkdirSync(join(racine, PLANCHES), { recursive: true });
  const provisoire = `${cible}.${process.pid}.tmp`;
  try {
    writeFileSync(provisoire, pageDeLaCapture(nom, type, octets));
    renameSync(provisoire, cible);
  } finally {
    rmSync(provisoire, { force: true });
  }
  console.log(`planche-capture : ${chemin} écrite`);
  console.log(`Son image : ${commandeDImage(nom)}`);
  console.log('Une capture ne montre que des données de démonstration.');
  return 0;
}

const admis = (args) => {
  const positions = args.filter((a) => a !== '--remplacer');
  const option = positions.find((a) => a.startsWith('--'));
  if (option !== undefined) return `argument inconnu « ${option} »\n${USAGE}`;
  if (positions.length < 2) return `argument manquant\n${USAGE}`;
  return positions.length > 2 ? `argument inconnu « ${positions[2]} »\n${USAGE}` : null;
};

process.exitCode = commande('planche-capture', admis, jouer);
