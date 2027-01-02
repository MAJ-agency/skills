/**
 * L'image des planches d'écran, `maj-scripts image-planche [<planche>…]` : `docs/design/planches/<nom>.png`, la page
 * entière, dessinée par le navigateur du Playwright du projet. L'image porte l'empreinte de sa planche.
 * Sans argument : les planches des écrans non retirés dont l'image manque ou n'est plus à jour.
 * Code 0 ; 1 quand une planche ne se dessine pas ou qu'une fiche est fautive ; 2 sans navigateur.
 */
import { createHash } from 'node:crypto';
import { renameSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { commande } from '../verify/ecrans.mjs';
import { cheminDeLImage, defautDeLImage, ecartsBloquants, jugerPlanche, lireProjet, PLANCHES, planchesListees } from './ecrans-regles.mjs';
import { avecEmpreinte, typeDePolice } from './planches-regles.mjs';

const USAGE = 'usage : maj-scripts image-planche [<planche>…]';
const ORIGINE = 'http://planche.invalid';

const FENETRES = {
  ordinateur: { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 },
  tablette: { viewport: { width: 820, height: 1180 }, deviceScaleFactor: 1 },
  mobile: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 },
};

const premiereLigne = (e) => String(e?.message ?? e).split('\n')[0];

/** Le `chromium` du Playwright du projet, cherché depuis sa racine. */
function chromiumDuProjet(racine) {
  const requerir = createRequire(join(racine, 'package.json'));
  for (const nom of ['@playwright/test', 'playwright']) {
    let chemin;
    try {
      chemin = requerir.resolve(nom);
    } catch {
      continue;
    }
    return requerir(chemin).chromium;
  }
  throw new Error('ni `@playwright/test` ni `playwright` depuis la racine du projet : installer `@playwright/test`');
}

const lancerNavigateur = (racine) =>
  chromiumDuProjet(racine).launch(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {});

/** L'image d'une planche. La page et ses polices admises viennent du disque, toute autre requête est bloquée. */
async function dessiner(navigateur, depot, { file, appareil, octets, polices }) {
  const chemin = `${PLANCHES}/${file}`;
  const contexte = await navigateur.newContext({
    ...FENETRES[appareil],
    javaScriptEnabled: false,
    colorScheme: 'light',
    locale: 'fr-FR',
    reducedMotion: 'reduce',
    serviceWorkers: 'block',
  });
  try {
    const bloquees = [];
    await contexte.route('**/*', (route) => {
      const adresse = route.request().url();
      if (adresse.startsWith('data:')) return route.continue();
      let demande = null;
      try {
        const url = new URL(adresse);
        if (url.origin === ORIGINE) demande = decodeURIComponent(url.pathname.slice(1));
      } catch {
        demande = null;
      }
      if (demande === chemin) return route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: octets });
      if (polices.has(demande)) return route.fulfill({ status: 200, contentType: typeDePolice(demande), body: depot.octets(demande) });
      bloquees.push(adresse);
      return route.abort();
    });
    const page = await contexte.newPage();
    await page.goto(`${ORIGINE}/${chemin.split('/').map(encodeURIComponent).join('/')}`, { waitUntil: 'load' });
    await page.evaluate('document.fonts.ready.then(() => true)');
    const image = await page.screenshot({ type: 'png', fullPage: true, animations: 'disabled' });
    if (bloquees.length) throw new Error(`requête bloquée pendant le dessin : ${[...new Set(bloquees)].join(', ')}`);
    return image;
  } finally {
    await contexte.close();
  }
}

/** Écrit l'image entière ou rien : un échec laisse l'ancienne en place. */
function ecrire(cible, image) {
  const provisoire = `${cible}.${process.pid}.tmp`;
  try {
    writeFileSync(provisoire, image);
    renameSync(provisoire, cible);
  } finally {
    rmSync(provisoire, { force: true });
  }
}

/** Les planches à dessiner et le nombre de planches fautives, une ligne chacune. */
function choisir(projet, noms) {
  const listees = planchesListees(projet);
  const aDessiner = [];
  let fautives = 0;
  for (const file of noms.length ? new Set(noms) : [...listees.keys()].sort()) {
    const listee = listees.get(file);
    const jugee = listee && jugerPlanche(projet, file, listee);
    const refus = !listee
      ? "aucune fiche d'écran non retirée ne la liste"
      : !jugee
        ? 'planche sans fichier'
        : [jugee.ressources, jugee.appareils].filter(Boolean).join(' ; ');
    if (refus) {
      console.error(`${PLANCHES}/${file} : ${refus}`);
      fautives += 1;
    } else if (noms.length || defautDeLImage(projet, file)) {
      aDessiner.push({ file, appareil: [...listee.appareils][0], octets: jugee.octets, polices: jugee.polices });
    }
  }
  return { aDessiner, fautives };
}

async function jouer({ racine, depot, reglage, args }) {
  const projet = lireProjet(depot, reglage);
  const bloquants = ecartsBloquants(projet);
  if (bloquants.length) {
    for (const e of bloquants) console.error(e);
    console.error(`image-planche : ${bloquants.length} écart(s), aucune image écrite`);
    return 1;
  }
  const { aDessiner, fautives } = choisir(projet, args);
  if (aDessiner.length === 0) {
    console.log(fautives ? 'image-planche : 0 image(s) écrite(s)' : 'image-planche : aucune image à refaire');
    return fautives ? 1 : 0;
  }

  let navigateur;
  try {
    navigateur = await lancerNavigateur(racine);
  } catch (e) {
    console.error(`image-planche : navigateur du projet absent ou introuvable, rien d'écrit (PW_CHROMIUM donne son chemin) : ${premiereLigne(e)}`);
    return 2;
  }
  let ecrites = 0;
  let echecs = 0;
  try {
    for (const planche of aDessiner) {
      const cible = cheminDeLImage(planche.file);
      try {
        const image = await dessiner(navigateur, depot, planche);
        ecrire(join(racine, cible), avecEmpreinte(image, createHash('sha256').update(planche.octets).digest('hex')));
        console.log(`image-planche : ${cible} écrite`);
        ecrites += 1;
      } catch (e) {
        console.error(`${PLANCHES}/${planche.file} : ${premiereLigne(e)}`);
        echecs += 1;
      }
    }
  } finally {
    await navigateur.close();
  }
  console.log(`image-planche : ${ecrites} image(s) écrite(s)`);
  return fautives + echecs ? 1 : 0;
}

const admis = (args) => {
  const option = args.find((a) => a.startsWith('--'));
  return option === undefined ? null : `argument inconnu « ${option} »\n${USAGE}`;
};

try {
  process.exitCode = await commande('image-planche', admis, jouer);
} catch (e) {
  console.error(`image-planche : ${e.stack}`);
  process.exitCode = 2;
}
