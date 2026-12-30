#!/usr/bin/env node
/**
 * `check:bancs` : les tests des scripts installés par les skills, joués seulement si le diff touche ce qu'ils lisent.
 *
 *   node scripts/verify/jouer-les-bancs.mjs <fichiers de test ou motifs, options de `node --test`>
 *
 * 1. La décision est celle de `documentation-seule.mjs` (règle 5 de son en-tête), contre `$CHECK_BASE`. Le journal la dit
 *    toujours, avec la base et la raison. Sautés : sortie 0, sans lancer un test. Module absent, illisible ou d'avant cette
 *    décision : les tests jouent tous, sans témoin.
 * 2. Quand ils jouent, un témoin (`jouer-les-bancs-temoin.cjs`) note ce que chaque processus Node lit du projet. Une
 *    lecture que `scripts/chemins-documentation.json` ne déclare pas pour `check:bancs` rend la sortie 1, même si tous les
 *    tests sont verts : un fichier de documentation se déclare dans `lit`, tout autre dans `horsDocumentation`, et un
 *    dossier listé doit être un dossier déclaré ou être dessous. La racine n'est donc jamais admise. Sans clé
 *    `horsDocumentation` valide, les tests jouent sans témoin.
 *
 * Limite acceptée : le témoin ne voit que Node. Une lecture faite par git ou par un script shell lui échappe ; elle se
 * relève à la main (`.claude/rules/documentation-seule.md`).
 *
 * Sorties : celle des tests s'ils sont rouges · 1 une lecture non déclarée · 2 usage faux · 0 sinon.
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, realpathSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { constants, tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const { environnementAvecTemoin } = createRequire(import.meta.url)('./jouer-les-bancs-temoin.cjs');

const FAIT = { lit: 'lit', copie: 'copie', importe: 'importe', liste: 'liste', teste: "teste l'existence de" };

/** Les lectures notées dans `releve` ; null si aucun processus n'a chargé le témoin. */
export function lireLeReleve(releve) {
  let texte;
  try {
    texte = readFileSync(releve, 'utf8');
  } catch {
    return null;
  }
  return texte
    .split('\n')
    .filter(Boolean)
    .map((l) => JSON.parse(l))
    .filter((l) => typeof l.chemin === 'string');
}

/**
 * Une phrase par lecture que l'entrée `check:bancs` de `chemins` ne déclare pas ; aucune : la liste est complète. `module` :
 * `documentation-seule.mjs`. Un relevé absent (`null`) est une faute : rien n'a été vérifié.
 */
export function lecturesNonDeclarees(lectures, chemins, module) {
  const { BANCS, FICHE, FICHIER, classer, correspond, horsDocumentationDesBancs } = module;
  if (lectures === null) return ["le témoin n'a rien noté : aucun processus Node ne l'a chargé, la liste n'est pas vérifiée."];
  const lit = chemins.controles.find((c) => c.nom === BANCS).lit;
  const hors = horsDocumentationDesBancs(chemins);
  const fautes = new Map();
  // Un fichier lu et dont l'existence est testée se dit lu.
  const parGeste = [...lectures].sort((a, b) => (a.geste === 'teste') - (b.geste === 'teste'));
  for (const { geste, chemin, dossier, script } of parGeste) {
    const cle = `${dossier}:${chemin}`;
    if (fautes.has(cle)) continue;
    if (dossier && chemin === '') {
      fautes.set(cle, `${script} liste la racine du projet : aucun chemin de « horsDocumentation » ne peut la couvrir. Lister un dossier précis, et l'y déclarer.`);
      continue;
    }
    const enDocumentation = classer([dossier ? `${chemin}/x` : chemin], chemins) === 'documentation';
    const declares = enDocumentation ? lit : hors;
    if (dossier ? declares.some((d) => d.endsWith('/') && `${chemin}/`.startsWith(d)) : declares.some((d) => correspond(d, chemin))) continue;
    const nom = dossier ? `le dossier ${chemin}/` : chemin;
    fautes.set(cle, `${script} ${FAIT[geste] ?? 'lit'} ${nom}, que ${BANCS} ne déclare pas. Compléter « ${enDocumentation ? 'lit' : 'horsDocumentation'} » de ${BANCS} dans ${FICHIER} (${FICHE}).`);
  }
  return [...fautes.values()].sort();
}

/** `node --test <args>`, sorties de ce processus ; rend son code, 128 + le numéro du signal qui l'a arrêté. */
function jouer(args, env) {
  return new Promise((fin) => {
    const enfant = spawn(process.execPath, ['--test', ...args], { env, stdio: 'inherit' });
    const signaux = ['SIGINT', 'SIGTERM', 'SIGHUP'];
    const relais = signaux.map((s) => [s, () => enfant.kill(s)]);
    for (const [s, f] of relais) process.on(s, f);
    const rendre = (code) => {
      for (const [s, f] of relais) process.off(s, f);
      fin(code);
    };
    enfant.on('error', (e) => {
      console.error(`check:bancs — node --test non lancé : ${e.message}`);
      rendre(1);
    });
    enfant.on('close', (code, signal) => rendre(code ?? 128 + (constants.signals[signal] ?? 0)));
  });
}

/** Le module de décision, posé à côté ; `{ module: null, raison }` s'il ne peut pas décider. */
async function chargerLeModule() {
  try {
    const module = await import('./documentation-seule.mjs');
    if (typeof module.deciderLesBancsDuDepot === 'function') return { module };
    return { module: null, raison: 'scripts/verify/documentation-seule.mjs est d’avant cette décision' };
  } catch (e) {
    return { module: null, raison: `scripts/verify/documentation-seule.mjs absent ou illisible (${e.message.split('\n')[0]})` };
  }
}

async function principal(args) {
  if (args.length === 0) {
    console.error('usage : node scripts/verify/jouer-les-bancs.mjs <fichiers de test ou motifs>');
    return 2;
  }
  const racine = fileURLToPath(new URL('../..', import.meta.url)).replace(/\/$/, '');
  const charge = await chargerLeModule();
  let { module } = charge;
  let decision = { joue: true, raison: charge.raison, base: process.env.CHECK_BASE ?? '' };
  if (module)
    try {
      decision = module.deciderLesBancsDuDepot(racine);
    } catch (e) {
      module = null;
      decision.raison = `la décision a échoué (${e.message})`;
    }
  console.log(`check:bancs — tests des scripts installés ${decision.joue ? 'joués' : 'sautés'}, base ${decision.base || 'absente'} : ${decision.raison}.`);
  if (!decision.joue) return 0;

  const chemins = module?.lireChemins(racine) ?? null;
  if (!module?.horsDocumentationDesBancs(chemins)) return jouer(args, process.env);
  const dossier = mkdtempSync(join(tmpdir(), 'jouer-les-bancs-'));
  try {
    const releve = join(dossier, 'releve.jsonl');
    const code = await jouer(args, environnementAvecTemoin(process.env, { racine, releve }));
    const fautes = lecturesNonDeclarees(lireLeReleve(releve), chemins, module);
    for (const f of fautes) console.error(`✗ check:bancs — ${f}`);
    return code || (fautes.length ? 1 : 0);
  } finally {
    rmSync(dossier, { recursive: true, force: true });
  }
}

/** Vrai quand ce fichier est lancé en ligne de commande, lien symbolique compris. */
function estPointEntree() {
  try {
    return realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1]);
  } catch {
    return false;
  }
}

if (estPointEntree()) process.exitCode = await principal(process.argv.slice(2));
