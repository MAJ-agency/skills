/**
 * Le témoin des lectures des tests des scripts installés : `jouer-les-bancs.mjs` le précharge par NODE_OPTIONS dans
 * chaque processus Node de `check:bancs`, enfants compris, et juge ensuite ce qu'il a noté. Il ne juge rien lui-même.
 *
 * Il note chaque fichier existant du projet que Node lit, copie, importe ou dont il teste l'existence, et chaque dossier
 * qu'il liste. Il ne note ni un fichier absent, ni un test d'existence sur un dossier, ni un chemin hors du projet, ni
 * `.git/`, ni un dossier `node_modules/`. Un lien symbolique compte pour son chemin et pour celui qu'il vise.
 *
 * La variable JOUER_LES_BANCS_TEMOIN porte une liste JSON de `{ racine, releve }` : une ligne JSON par lecture nouvelle
 * s'ajoute à `releve`, tout de suite, pour qu'un processus tué garde les siennes. Un test qui donne à son enfant un
 * environnement réduit perdrait ces variables : le témoin les y remet, pour un enfant Node direct ou lancé par un script.
 */
'use strict';
const VARIABLE = 'JOUER_LES_BANCS_TEMOIN';
const CHARGE = Symbol.for('maj.jouer-les-bancs-temoin');

function installer() {
  const fs = require('node:fs');
  const path = require('node:path');
  const cp = require('node:child_process');
  const mod = require('node:module');
  const { fileURLToPath } = require('node:url');
  if (typeof mod.registerHooks !== 'function') throw new Error('jouer-les-bancs-temoin.cjs : Node 22.15 ou plus récent est exigé (module.registerHooks)');

  // Les fonctions d'origine, prises avant tout remplacement.
  const { appendFileSync, statSync } = fs;
  const reel = fs.realpathSync.native;
  const lireCibles = (texte) => {
    try {
      const l = JSON.parse(texte ?? '');
      return Array.isArray(l) ? l.filter((c) => typeof c?.racine === 'string' && typeof c?.releve === 'string') : [];
    } catch {
      return [];
    }
  };
  const brutes = lireCibles(process.env[VARIABLE]);
  if (brutes.length === 0) return;
  const cibles = brutes.map((c) => ({ ...c, racines: [...new Set([path.resolve(c.racine), reel(c.racine)])], vus: new Set() }));
  for (const c of cibles) appendFileSync(c.releve, `${JSON.stringify({ processus: process.pid })}\n`);

  /** Le chemin relatif à la racine, `''` pour elle-même ; null hors du projet, sous `.git` ou un `node_modules`. */
  const relatif = (cible, absolu) => {
    for (const r of cible.racines) {
      if (absolu === r) return '';
      if (!absolu.startsWith(r + path.sep)) continue;
      const segments = absolu.slice(r.length + 1).split(path.sep);
      return segments[0] === '.git' || segments.includes('node_modules') ? null : segments.join('/');
    }
    return null;
  };
  const enChemin = (v) => {
    if (v instanceof URL) return v.protocol === 'file:' ? fileURLToPath(v) : null;
    if (typeof v === 'string') return v.startsWith('file://') ? fileURLToPath(v) : v;
    return Buffer.isBuffer(v) ? v.toString() : null;
  };
  /** Les fichiers de la pile d'appels, du plus proche au plus lointain. */
  const pile = () => {
    const { prepareStackTrace, stackTraceLimit } = Error;
    try {
      Error.stackTraceLimit = 60;
      Error.prepareStackTrace = (_, sites) => sites.map((s) => s.getFileName());
      return new Error().stack.filter((f) => typeof f === 'string' && f !== __filename && !f.startsWith('node:'));
    } finally {
      Error.prepareStackTrace = prepareStackTrace;
      Error.stackTraceLimit = stackTraceLimit;
    }
  };
  /** Le script du projet qui lit : le plus proche dans la pile, sinon celui que Node a lancé. */
  const auteurDe = (cible, parent) => {
    for (const f of parent ? [parent] : pile()) {
      const chemin = enChemin(f);
      const r = chemin && path.isAbsolute(chemin) ? relatif(cible, chemin) : null;
      if (r) return r;
    }
    const lance = process.argv[1] ? path.resolve(process.argv[1]) : null;
    return (lance && relatif(cible, lance)) || lance || 'un script donné à node en argument';
  };

  const noter = (geste, valeur, parent) => {
    try {
      const chemin = enChemin(valeur);
      if (!chemin) return;
      const absolu = path.resolve(chemin);
      const etat = statSync(absolu, { throwIfNoEntry: false });
      if (!etat) return;
      const dossier = etat.isDirectory();
      // Un dossier ne compte que listé, ou copié : sa copie le liste.
      if (dossier !== (geste === 'liste') && !(dossier && geste === 'copie')) return;
      for (const cible of cibles)
        for (const c of new Set([absolu, reel(absolu)])) {
          const r = relatif(cible, c);
          if (r === null) continue;
          // Node teste l'existence d'un fichier avant de l'importer : les deux gestes se notent.
          const cle = `${dossier ? 'd' : 'f'}:${geste === 'teste' ? 't' : 'l'}:${r}`;
          if (cible.vus.has(cle)) continue;
          cible.vus.add(cle);
          appendFileSync(cible.releve, `${JSON.stringify({ geste, chemin: r, dossier, script: auteurDe(cible, parent) })}\n`);
        }
    } catch {
      // Une observation ne change jamais le résultat de l'appel observé : c'est lui qui lève.
    }
  };

  const remplacer = (objet, nom, avant) => {
    const origine = objet[nom];
    if (typeof origine !== 'function') return;
    const fonction = {
      [nom](...args) {
        const suite = avant(args);
        return Reflect.apply(origine, this, suite ?? args);
      },
    }[nom];
    // Les propriétés de l'originale suivent (`realpathSync.native`, la forme `util.promisify` de `exists`).
    for (const cle of Reflect.ownKeys(origine))
      if (!['length', 'name', 'prototype'].includes(cle)) Object.defineProperty(fonction, cle, Object.getOwnPropertyDescriptor(origine, cle));
    objet[nom] = fonction;
  };
  const enLecture = (drapeaux) => {
    if (typeof drapeaux === 'number') return (drapeaux & 3) !== fs.constants.O_WRONLY;
    return typeof drapeaux !== 'string' || drapeaux.includes('r') || (drapeaux.includes('a') && drapeaux.includes('+'));
  };
  const GESTES = {
    lit: ['readFile', 'createReadStream', 'openAsBlob', 'readlink'],
    copie: ['copyFile', 'cp', 'rename', 'link'],
    liste: ['readdir', 'opendir'],
    teste: ['exists', 'access', 'stat', 'lstat', 'realpath'],
  };
  for (const objet of [fs, fs.promises]) {
    for (const [geste, noms] of Object.entries(GESTES))
      for (const nom of noms.flatMap((n) => [n, `${n}Sync`])) remplacer(objet, nom, ([chemin]) => noter(geste, chemin));
    for (const nom of ['open', 'openSync'])
      remplacer(objet, nom, ([chemin, drapeaux]) => {
        if (enLecture(drapeaux)) noter('lit', chemin);
      });
    // Un motif liste le dossier où commence sa part variable.
    for (const nom of ['glob', 'globSync'])
      remplacer(objet, nom, ([motifs, options]) => {
        const cwd = enChemin(options?.cwd) ?? process.cwd();
        for (const motif of [motifs].flat()) {
          const segments = String(motif).split('/');
          const i = segments.findIndex((s) => /[*?[\]{}()!+@]/.test(s));
          if (i === -1) noter('teste', path.resolve(cwd, String(motif)));
          else noter('liste', path.resolve(cwd, segments.slice(0, i).join('/') || (i > 0 ? '/' : '.')));
        }
      });
  }
  for (const nom of ['realpath', 'realpathSync']) remplacer(fs[nom], 'native', ([chemin]) => noter('teste', chemin));

  /** `env` avec les cibles de ce processus et le préchargement ; rendu tel quel s'il les porte déjà. */
  const completer = (env) => {
    const connues = lireCibles(env[VARIABLE]);
    const manquent = brutes.filter((c) => !connues.some((x) => x.releve === c.releve));
    const precharge = (env.NODE_OPTIONS ?? '').includes(path.basename(__filename));
    if (manquent.length === 0 && precharge) return env;
    return {
      ...env,
      [VARIABLE]: JSON.stringify([...connues, ...manquent]),
      NODE_OPTIONS: precharge ? env.NODE_OPTIONS : optionsAvecTemoin(env.NODE_OPTIONS),
    };
  };
  // `spawn`, `exec`, `execFile` et `fork` passent tous par cette méthode, l'environnement déjà mis en paires.
  remplacer(cp.ChildProcess.prototype, 'spawn', ([options]) => {
    if (!Array.isArray(options?.envPairs)) return;
    const env = Object.fromEntries(options.envPairs.map((p) => [p.slice(0, p.indexOf('=')), p.slice(p.indexOf('=') + 1)]));
    const complet = completer(env);
    if (complet !== env) options.envPairs = Object.entries(complet).map(([cle, valeur]) => `${cle}=${valeur}`);
  });
  for (const nom of ['spawnSync', 'execFileSync', 'execSync'])
    remplacer(cp, nom, (args) => {
      const i = args.findIndex((a, rang) => rang > 0 && a !== null && typeof a === 'object' && !Array.isArray(a));
      const env = args[i]?.env ?? process.env;
      const complet = completer(env);
      if (complet === env) return args;
      return i === -1 ? [...args, { env: complet }] : args.with(i, { ...args[i], env: complet });
    });

  // `import`, `require`, et le script que Node lance.
  mod.registerHooks({
    resolve(demande, contexte, suivant) {
      const r = suivant(demande, contexte);
      if (typeof r?.url === 'string' && r.url.startsWith('file:')) noter('importe', r.url.replace(/[?#].*$/, ''), contexte.parentURL);
      return r;
    },
  });
  mod.syncBuiltinESMExports();
}

/** NODE_OPTIONS avec le préchargement de ce fichier ; un chemin à espaces s'écrit entre guillemets. */
function optionsAvecTemoin(options) {
  return `${options ? `${options} ` : ''}--require "${__filename.replace(/[\\"]/g, '\\$&')}"`;
}

/** L'environnement d'un processus dont les lectures sous `racine` se notent dans `releve`. */
function environnementAvecTemoin(env, { racine, releve }) {
  let cibles = [];
  try {
    cibles = JSON.parse(env[VARIABLE] ?? '[]');
  } catch {
    // Une valeur illisible est remplacée.
  }
  const deja = (env.NODE_OPTIONS ?? '').includes(__filename.replace(/[\\"]/g, '\\$&'));
  return { ...env, [VARIABLE]: JSON.stringify([...cibles, { racine, releve }]), NODE_OPTIONS: deja ? env.NODE_OPTIONS : optionsAvecTemoin(env.NODE_OPTIONS) };
}

module.exports = { environnementAvecTemoin };
if (process.env[VARIABLE] && !globalThis[CHARGE]) {
  globalThis[CHARGE] = true;
  installer();
}
