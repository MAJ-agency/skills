#!/usr/bin/env node
// Retire d'un projet les tests du plugin et leurs aides, que le plugin n'y pose plus, avec les autres fichiers qu'il a posés
// autrefois (`FICHIERS_RETIRES` de `poses-du-plugin.mjs`). Ne regarde qu'eux.
//
//   node <dossier du skill tickets>/scripts/retirer-les-tests.mjs      depuis le projet, sans argument
//
// Pour chaque fichier présent :
//   - gardé : la déclaration d'un script adapté le nomme (`adaptes` de `.claude/scripts-poses.json`) ;
//   - supprimé : son contenu est celui d'une version publiée du plugin (`comparer-copies.mjs`) ;
//   - refusé : il diffère de toutes ; ou c'est une aide dont un fichier qui reste a besoin.
// Tout ou rien : un seul refus, et rien n'est supprimé. Tous les refus sont nommés en un passage.
// Sorties : 0 retrait fait, ou rien à retirer ; 1 refus ; 2 usage ou panne. Rien n'est supprimé en 1 ni en 2.
// Ce script reste dans le plugin : il n'est pas copié dans les projets.
import { execFileSync } from 'node:child_process';
import { accessSync, constants, lstatSync, readFileSync, realpathSync, statSync, unlinkSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { AIDES_DES_TESTS, ANCIENS_SCRIPTS, declarants, DOSSIERS_POSES, FICHIERS_RETIRES, JOUER_LES_BANCS, lireReleve, RELEVE, SCRIPTS_SUIVIS } from '../references/scripts/docs/poses-du-plugin.mjs';
import { A_VERIFIER, ABSENTE, comparer, CONFORME, lireLeReleve, Panne, racineDuProjet } from './comparer-copies.mjs';

/** Les fichiers du projet dont le texte peut citer une aide. */
const LISIBLES = /\.(mjs|cjs|js|ts|sh)$/;
const DECLARER = `le nommer sous « tests » ou « fichiers » de la déclaration d'un script adapté, dans ${RELEVE}`;
const dossierDe = (chemin) => chemin.slice(0, chemin.lastIndexOf('/') + 1);
const nomDe = (chemin) => chemin.slice(chemin.lastIndexOf('/') + 1);

/** Refuse un dossier de scripts qui est un lien symbolique : la commande supprimerait hors du projet. */
function refuserLesLiens(racine) {
  for (const d of ['scripts', ...DOSSIERS_POSES.map((d) => d.slice(0, -1))])
    if (lstatSync(join(racine, d), { throwIfNoEntry: false })?.isSymbolicLink()) throw new Panne(`${d} : lien symbolique ; la commande ne supprime rien hors du projet`);
}

/** Les empreintes publiées des fichiers retirés, dans l'ordre de leurs chemins. */
function empreintesDesRetires() {
  const toutes = lireLeReleve();
  const manque = FICHIERS_RETIRES.find((c) => !Object.hasOwn(toutes, c));
  if (manque !== undefined) throw new Panne(`relevé du plugin incomplet : ${manque} n'y est pas`);
  return Object.fromEntries(FICHIERS_RETIRES.map((c) => [c, toutes[c]]));
}

/** Pourquoi une copie que rien ne garde, et qui n'est pas celle d'une version du plugin, n'est pas supprimée. */
function refusDeLaCopie({ chemin, etat, version, objet }) {
  if (JOUER_LES_BANCS.includes(chemin)) return `${chemin} : modifié par le projet, et aucune déclaration ne garde ce fichier ; reprendre le changement ailleurs, puis le supprimer`;
  if (ANCIENS_SCRIPTS.includes(chemin)) return `${chemin} : le plugin ne pose plus ce script, et le projet l'a modifié ; le comparer, puis le supprimer, ou le déclarer sous « adaptes » de ${RELEVE}`;
  if (etat === A_VERIFIER) return `${chemin} : la mise en forme diffère de la version ${version} du plugin (objet ${objet}) et le code peut différer ; le comparer, puis le supprimer, ou ${DECLARER}`;
  return `${chemin} : modifié par le projet ; le comparer, puis le supprimer, le renommer s'il devient un test du projet, ou ${DECLARER}`;
}

/**
 * Les aides que `texte`, celui du fichier `chemin`, nomme, commentaires compris. Le dossier écrit devant le nom choisit
 * l'aide ; sinon celle du dossier du fichier ; sinon toutes celles de ce nom. Lire les imports ne suffirait pas : des tests
 * écrivent `new URL('depot-jouet.mjs', DOCS)`.
 */
export function aidesCitees(texte, chemin) {
  const citees = new Set();
  for (const nom of new Set(AIDES_DES_TESTS.map(nomDe))) {
    const deCeNom = AIDES_DES_TESTS.filter((a) => nomDe(a) === nom);
    const de = (dossier) => deCeNom.filter((a) => dossierDe(a) === dossier);
    // Un nom plus long (`mon-depot-jouet.mjs`) est un autre fichier.
    for (const m of texte.matchAll(new RegExp(`(?<![\\w.-])(?:(docs|chaine)/)?${nom.replaceAll('.', '\\.')}(?![\\w-])`, 'g')))
      for (const a of [de(`scripts/${m[1]}/`), de(dossierDe(chemin)), deCeNom].find((liste) => liste.length > 0)) citees.add(a);
  }
  return [...citees];
}

/** Les fichiers du projet, chemins de git : suivis, et non suivis que git n'ignore pas. */
function fichiersDuProjet(racine) {
  const env = Object.fromEntries(Object.entries(process.env).filter(([cle]) => !cle.startsWith('GIT_')));
  const sortie = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: racine, env, encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'] });
  return sortie.split('\0').filter(Boolean);
}

/** Une phrase par aide de `aSupprimer` et par fichier qui la cite : les fichiers qui restent, puis les aides qu'ils citent. */
function refusDesAides(racine, gardes, aSupprimer) {
  const partent = new Set(aSupprimer);
  const restent = fichiersDuProjet(racine).filter((c) => LISIBLES.test(c) && !SCRIPTS_SUIVIS.includes(c) && !partent.has(c));
  const aLire = [...new Set([...gardes, ...restent])].sort();
  const refus = [];
  // Une aide citée s'ajoute à la liste pendant son parcours : celles qu'elle cite à son tour sont nommées aussi.
  for (const chemin of aLire) {
    if (!statSync(join(racine, chemin), { throwIfNoEntry: false })?.isFile()) continue;
    for (const aide of aidesCitees(readFileSync(join(racine, chemin), 'utf8'), chemin)) {
      if (!partent.has(aide) || aide === chemin) continue;
      refus.push(`${aide} : ${chemin} en a besoin ; la nommer sous « fichiers » de la déclaration du script adapté, ou, pour un test du projet, la copier sous un autre nom et changer le test`);
      if (!aLire.includes(aide)) aLire.push(aide);
    }
  }
  return refus.sort();
}

function principal(args) {
  if (args.length > 0) {
    console.error('usage : node retirer-les-tests.mjs, sans argument, depuis le projet');
    return 2;
  }
  const racine = racineDuProjet();
  refuserLesLiens(racine);
  const adaptes = lireReleve(racine, { premiere: true })?.adaptes ?? {};
  const copies = comparer(racine, empreintesDesRetires()).filter((c) => c.etat !== ABSENTE);
  const garde = (c) => declarants(c.chemin, adaptes).length > 0;
  const gardes = copies.filter(garde).map((c) => c.chemin);
  const libres = copies.filter((c) => !garde(c));
  const aSupprimer = libres.filter((c) => c.etat === CONFORME).map((c) => c.chemin);
  const refus = [...libres.filter((c) => c.etat !== CONFORME).map(refusDeLaCopie), ...refusDesAides(racine, gardes, aSupprimer)];
  if (refus.length > 0) {
    for (const l of refus) console.error(l);
    console.error(`retirer-les-tests : ${refus.length} refus, rien n'est supprimé`);
    return 1;
  }
  // Un dossier où l'on ne peut rien supprimer se dit avant la première suppression.
  for (const d of new Set(aSupprimer.map(dirname))) accessSync(join(racine, d), constants.W_OK | constants.X_OK);
  for (const c of aSupprimer) {
    unlinkSync(join(racine, c));
    console.log(`supprimé : ${c}`);
  }
  for (const c of gardes) console.log(`gardé : ${c}, déclaré par ${declarants(c, adaptes).join(', ')}`);
  console.log(`retirer-les-tests : ${aSupprimer.length} supprimé(s), ${gardes.length} gardé(s)`);
  return 0;
}

/** Vrai quand ce module est lancé en commande, par un lien symbolique aussi. */
function estPointEntree() {
  try {
    return realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1]);
  } catch {
    return false;
  }
}

if (estPointEntree())
  try {
    process.exitCode = principal(process.argv.slice(2));
  } catch (e) {
    // Toute erreur est une panne : le code 1 est réservé aux refus.
    console.error(`retirer-les-tests : ${e.message}`);
    process.exitCode = 2;
  }
