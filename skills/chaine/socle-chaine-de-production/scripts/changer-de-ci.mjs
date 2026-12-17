#!/usr/bin/env node
// Change la CI d'un projet déjà posé (entrée `changer-de-ci` du skill, P-4) :
//   node changer-de-ci.mjs --vers <circleci|actions> --projet <chemin> [--valeur CLE=valeur]…
// Joué depuis le dossier du skill, dans le plugin. Il fait, et seulement cela, ce que l'étape 6 du skill et l'étape CI de
// `socle-tests` posent pour une CI et pas pour l'autre : les fichiers de la CI, ses gates et leurs bancs
// (`scripts/verify/`), son script de `package.json` et son étape de `scripts/check.mjs`, les fragments de `socle-tests`
// et le workflow de mutation sous GitHub Actions. Il réutilise les fonctions de pose du plugin (`scripts/pose-du-socle.mjs`).
// Les placeholders `{{PROJET}}`, `{{SCOPE}}` et `{{PROJET_SNAKE}}` se lisent dans la CI retirée (la commande
// `pnpm --filter @<scope>/<projet>-api test:db` et la ligne `POSTGRES_DB: <projet_snake>_test`), ou se donnent par `--valeur`.
// Sortie 0 avec la liste des fichiers changés ; 1, sans rien écrire, si le projet ne porte pas exactement l'autre CI ou si
// une valeur manque ; 2 pour un appel mal formé.
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CI, CONFIG_ACTIONS, CONFIG_CIRCLECI, etapeDeCheck, horsDeLaCi, insererSocleTests, insererSocleTestsActions, RACINE } from '../../../../scripts/pose-du-socle.mjs';

const GATES = 'skills/chaine/socle-chaine-de-production/references/scripts/verify';
const MUTATION_ACTIONS = ['skills/monorepo/socle-tests/references/actions/mutation.yml', '.github/workflows/mutation.yml'];
const CONFIG = { circleci: CONFIG_CIRCLECI, actions: CONFIG_ACTIONS };
const NOM = { circleci: 'CircleCI', actions: 'GitHub Actions' };
// `socle-tests` est posé quand son gate de couverture du diff l'est (son étape 3).
const SOCLE_TESTS = 'scripts/verify/coverage-diff.mjs';
const CLES = ['PROJET', 'SCOPE', 'PROJET_SNAKE'];

export class Refus extends Error {}

/** Les fichiers propres à une CI que le plugin pose : ses fichiers, ses gates et leurs bancs, le workflow de mutation sous Actions. */
const gatesDuPlugin = (ci) => readdirSync(join(RACINE, GATES)).sort().filter((nom) => horsDeLaCi(nom, ci === 'circleci' ? 'actions' : 'circleci'));

/** Ceux de ces fichiers que le projet porte : la liste nommée, jamais un motif (un fichier du projet au même préfixe reste). */
function fichiersDeLaCi(projet, ci) {
  const out = CI[ci].fichiers.map(([, d]) => d);
  for (const nom of gatesDuPlugin(ci)) out.push(`scripts/verify/${nom}`);
  if (ci === 'actions') out.push(MUTATION_ACTIONS[1]);
  return out.filter((f) => existsSync(join(projet, f)));
}

/** Les valeurs des placeholders, lues dans la config de la CI retirée ; `donnees` (de `--valeur`) l'emporte. */
function lireValeurs(config, chemin, donnees) {
  const valeurs = { ...donnees };
  const lf = config.replace(/\r\n?/g, '\n');
  const filtre = /pnpm --filter @([^/\s]+)\/(\S+)-api test:db(?=\s|$)/m.exec(lf);
  const base = /^ *POSTGRES_DB: (\S+)_test *$/m.exec(lf);
  if (filtre) {
    valeurs.SCOPE ??= filtre[1];
    valeurs.PROJET ??= filtre[2];
  }
  if (base) valeurs.PROJET_SNAKE ??= base[1];
  const manquent = CLES.filter((k) => valeurs[k] === undefined);
  if (manquent.length)
    throw new Refus(
      `${chemin} : ${manquent.map((k) => `{{${k}}}`).join(', ')} introuvable (lu dans « pnpm --filter @<scope>/<projet>-api test:db » et « POSTGRES_DB: <projet_snake>_test ») : le donner par --valeur ${manquent[0]}=…`,
    );
  return valeurs;
}

export { lireValeurs };

const substituer = (texte, valeurs) => texte.replace(/\{\{([A-Z_]+)\}\}/g, (m, k) => (CLES.includes(k) ? valeurs[k] : m));

/**
 * Calcule le changement de CI de `projet` vers `vers`, sans rien écrire : `{ ecrire: Map<chemin, texte|{copie}>, retirer: [] }`.
 * Lève `Refus` si le projet ne porte pas exactement l'autre CI, ou si une valeur de placeholder manque.
 */
export function planDeChangement(projet, vers, { valeurs: donnees = {} } = {}) {
  if (!CI[vers]) throw new Refus(`--vers ${vers} : circleci ou actions`);
  const depuis = vers === 'circleci' ? 'actions' : 'circleci';
  const porte = (ci) => existsSync(join(projet, CONFIG[ci]));
  if (porte(vers) && porte(depuis))
    throw new Refus(
      `le projet porte les deux CI (${CONFIG_CIRCLECI} et ${CONFIG_ACTIONS}), comme un projet posé entre la 9.5.0 et la 9.7.0 : pour garder ${NOM[vers]}, retirer ${NOM[depuis]} à la main (${fichiersDeLaCi(projet, depuis).join(', ')}, et ${CI[depuis].check ? `le script et l'étape ${CI[depuis].check.nom}` : 'rien d’autre'}) ; le projet est alors sous ${NOM[vers]}, sans autre changement`,
    );
  if (porte(vers)) throw new Refus(`le projet est déjà sous ${NOM[vers]} (${CONFIG[vers]}) et ne porte pas ${CONFIG[depuis]} : rien à changer`);
  if (!porte(depuis)) throw new Refus(`le projet ne porte aucune CI du socle (ni ${CONFIG_CIRCLECI}, ni ${CONFIG_ACTIONS}) : poser l'étape 6 du skill, pas la changer`);

  const ancienne = readFileSync(join(projet, CONFIG[depuis]), 'utf8');
  const valeurs = lireValeurs(ancienne, CONFIG[depuis], donnees);
  const socleTests = existsSync(join(projet, SOCLE_TESTS));
  const api = existsSync(join(projet, 'apps/api'));
  const ecrire = new Map();
  const retirer = fichiersDeLaCi(projet, depuis);

  // Les fichiers de la nouvelle CI, placeholders substitués ; `socle-tests` insère ses fragments dans sa config.
  for (const [source, destination] of CI[vers].fichiers) {
    let texte = readFileSync(join(RACINE, source), 'utf8');
    if (destination === CONFIG[vers] && socleTests) texte = vers === 'circleci' ? insererSocleTests(texte, { api }) : insererSocleTestsActions(texte);
    ecrire.set(destination, substituer(texte, valeurs));
  }
  if (vers === 'actions' && socleTests && api) ecrire.set(MUTATION_ACTIONS[1], substituer(readFileSync(join(RACINE, MUTATION_ACTIONS[0]), 'utf8'), valeurs));
  // Ses gates et leurs bancs, tels quels (un script se pose sans substitution).
  for (const nom of gatesDuPlugin(vers)) ecrire.set(`scripts/verify/${nom}`, { copie: `${GATES}/${nom}` });

  // `package.json` et `scripts/check.mjs` : le script et l'étape de la CI, juste avant ceux de `check:actions`, posés
  // pour les deux CI ; sans `check:actions`, l'étape 6 n'y est pas posée et le fichier reste tel quel.
  const ajoute = CI[vers].check;
  const retire = CI[depuis].check;
  const pkgChemin = join(projet, 'package.json');
  if (existsSync(pkgChemin)) {
    const pkg = JSON.parse(readFileSync(pkgChemin, 'utf8'));
    if (pkg.scripts?.['check:actions'] !== undefined) {
      const scripts = {};
      for (const [k, v] of Object.entries(pkg.scripts)) {
        if (retire && k === retire.nom) continue;
        if (ajoute && k === 'check:actions') scripts[ajoute.nom] = ajoute.commande;
        scripts[k] = v;
      }
      if (JSON.stringify(scripts) !== JSON.stringify(pkg.scripts)) ecrire.set('package.json', `${JSON.stringify({ ...pkg, scripts }, null, 2)}\n`);
    }
  }
  const checkChemin = join(projet, 'scripts/check.mjs');
  if (existsSync(checkChemin)) {
    // Lu en LF, rendu dans ses fins de ligne ; une étape qui reste ou qui manque après coup refuse tout le changement.
    const avant = readFileSync(checkChemin, 'utf8');
    const crlf = avant.includes('\r\n');
    let t = avant.replace(/\r\n?/g, '\n');
    const lf = t;
    if (retire) t = t.replace(new RegExp(`^  \\[\\n    "${retire.nom}",\\n[\\s\\S]*?^  \\],\\n`, 'm'), '');
    if (ajoute && !t.includes(`"${ajoute.nom}",`)) t = t.replace(/^( {2}\[\n {4}"check:actions",)/m, `${etapeDeCheck(ajoute.nom, `pnpm ${ajoute.nom}`, ajoute.message)}$1`);
    if (lf.includes('"check:actions",')) {
      if (retire && t.includes(`"${retire.nom}",`)) throw new Refus(`scripts/check.mjs : l'étape ${retire.nom} n'est pas au format du gabarit, elle ne se retire pas : la retirer à la main, puis rejouer`);
      if (ajoute && !t.includes(`"${ajoute.nom}",`)) throw new Refus(`scripts/check.mjs : l'étape check:actions n'est pas au format du gabarit, ${ajoute.nom} ne s'insère pas avant elle : l'ajouter à la main, puis rejouer`);
    }
    if (t !== lf) ecrire.set('scripts/check.mjs', crlf ? t.replace(/\n/g, '\r\n') : t);
  }
  return { ecrire, retirer, socleTests, api };
}

/** Applique le plan sur `projet` et rend les lignes du compte rendu, triées : `retiré <f>`, `posé <f>`, `modifié <f>`. */
export function changerDeCi(projet, vers, options) {
  const { ecrire, retirer } = planDeChangement(projet, vers, options);
  const lignes = [];
  // La nouvelle CI d'abord : l'ancienne ne se retire qu'une fois chaque écriture réussie.
  for (const [f, contenu] of ecrire) {
    const p = join(projet, f);
    lignes.push(`${existsSync(p) ? 'modifié' : 'posé'} ${f}`);
    mkdirSync(dirname(p), { recursive: true });
    if (typeof contenu === 'string') writeFileSync(p, contenu);
    else copyFileSync(join(RACINE, contenu.copie), p);
  }
  for (const f of retirer) {
    rmSync(join(projet, f));
    lignes.push(`retiré ${f}`);
    const dossier = dirname(join(projet, f));
    if (dossier !== projet && readdirSync(dossier).length === 0) rmdirSync(dossier);
  }
  return lignes.sort((a, b) => a.split(' ')[1].localeCompare(b.split(' ')[1]));
}

function lireArguments(argv) {
  const args = { valeurs: {} };
  for (let i = 0; i < argv.length; i++) {
    const [cle, suite] = [argv[i], argv[i + 1]];
    if (suite === undefined) throw new Error(`${cle} sans valeur`);
    if (cle === '--vers') args.vers = suite;
    else if (cle === '--projet') args.projet = suite;
    else if (cle === '--valeur') {
      const m = /^([A-Z_]+)=(.*)$/.exec(suite);
      if (!m || !CLES.includes(m[1])) throw new Error(`--valeur ${suite} : ${CLES.join(', ')}, sous la forme CLE=valeur`);
      args.valeurs[m[1]] = m[2];
    } else throw new Error(`argument inconnu : ${cle}`);
    i++;
  }
  if (!args.vers || !args.projet) throw new Error('--vers et --projet sont exigés');
  return args;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  let args;
  try {
    args = lireArguments(process.argv.slice(2));
  } catch (e) {
    console.error(`changer-de-ci : ${e.message}\nusage : node changer-de-ci.mjs --vers <circleci|actions> --projet <chemin> [--valeur CLE=valeur]…`);
    process.exit(2);
  }
  try {
    const lignes = changerDeCi(resolve(args.projet), args.vers, { valeurs: args.valeurs });
    console.log(`changer-de-ci : vers ${NOM[args.vers]}, ${lignes.length} fichiers changés`);
    for (const l of lignes) console.log(l);
  } catch (e) {
    if (!(e instanceof Refus) && !/marqueur|checkout/.test(e.message)) throw e;
    console.error(`changer-de-ci : refusé, rien n'est écrit : ${e.message}`);
    process.exit(1);
  }
}
