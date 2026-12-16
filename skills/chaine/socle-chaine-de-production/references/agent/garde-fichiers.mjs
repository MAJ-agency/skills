#!/usr/bin/env node
/** Hook PreToolUse (Edit, Write, MultiEdit, NotebookEdit) : fichiers protégés ; en régime 8, les chemins sensibles hors de la ligne `Sensibles:` du ticket (lot 5b). */
import { execFileSync } from 'node:child_process';

// Ticket 18 : la garde ne s'ouvre jamais. Ses modules se chargent en dynamique protégé, avant toute autre chose, et
// chaque nom lu est vérifié : un module cassé (tronqué, qui lève à son évaluation, ou qui se charge sans l'export
// attendu) fait refuser l'outil (sortie 2) en une ligne qui dit comment sortir. Filet : toute autre erreur non
// rattrapée refuse aussi, jamais la sortie 1 d'une trace de Node. Le code est ici, et pas dans un module commun, qui
// pourrait être cassé lui aussi.
/** Comment sortir : jamais en contournant la garde. */
const RESTAURER =
  "La session s'arrête et le dit à qui l'a lancée ; un humain restaure scripts/agent/ depuis un terminal, depuis le dernier commit où les gardes se chargent, jamais en contournant la garde : git checkout origin/develop -- scripts/agent/ si develop est sain, sinon git checkout <commit> -- scripts/agent/";
const cause = (e) => String(e?.message ?? e).split('\n')[0];
const refuser = (texte) => {
  process.stderr.write(`garde-fichiers : ${texte}\n`);
  process.exit(2);
};
process.on('uncaughtException', (e) => refuser(`erreur inattendue (${cause(e)}) : tout outil est refusé, la garde ne s'ouvre jamais sur une erreur. ${RESTAURER}`));
process.on('unhandledRejection', (e) => refuser(`erreur inattendue (${cause(e)}) : tout outil est refusé, la garde ne s'ouvre jamais sur une erreur. ${RESTAURER}`));
// Dernier filet : toute sortie autre que 0 (permis) ou 2 (refusé), comme le 13 d'un `await` de premier niveau qui ne se
// résout jamais, devient un refus. Claude Code ne refuse l'outil que sur la sortie 2 ; sur une sortie 1 ou un signal, il
// le bloque si le hook porte `"onFailure": "block"` (le fragment `settings-hooks.json` le pose), et le laisse passer
// sinon (un projet qui n'a pas reposé le fragment) : d'où ce filet, qui ne dépend pas du réglage.
process.on('exit', (code) => {
  if (code === 0 || code === 2) return;
  process.stderr.write(`garde-fichiers : sortie ${code} inattendue (await jamais résolu ou erreur de Node) : tout outil est refusé, la garde ne s'ouvre jamais sur une erreur. ${RESTAURER}\n`);
  process.exitCode = 2;
});
const echec = (fichier, raison) => refuser(`scripts/agent/${fichier} ne se charge pas (${raison}) : tout outil est refusé tant qu'il n'est pas restauré, la garde ne s'ouvre jamais sur un fichier cassé. ${RESTAURER}`);
/** Le module, chaque nom de `attendus` présent avec son type (`function`, `string`, `object`), ou l'échec. */
const charger = async (fichier, attendus) => {
  let m;
  try {
    m = await import(`./${fichier}`);
  } catch (e) {
    return echec(fichier, cause(e));
  }
  for (const [nom, type] of Object.entries(attendus)) if (typeof m[nom] !== type || m[nom] === null) return echec(fichier, `export ${nom} absent ou qui n'est pas ${type === 'object' ? 'un objet' : type === 'string' ? 'une chaîne' : 'une fonction'}`);
  return m;
};
const { lireToolInput, relatif, RACINE } = await charger('entree.mjs', { lireToolInput: 'function', relatif: 'function', RACINE: 'string' });
const { refusEdition, lireSensibles, lireSujet } = await charger('regles.mjs', { refusEdition: 'function', lireSensibles: 'function', lireSujet: 'function' });
// La grammaire des identifiants (skill `socle-monorepo`) : le ticket de la branche. Absente, aucun accord ne se lit et
// tout chemin sensible est refusé en régime 8, au lieu que le hook tombe entier.
const identifiants = await import('../docs/identifiants.mjs').catch(() => null);

// Le chemin visé : `file_path` (Edit, Write, MultiEdit), `notebook_path` (NotebookEdit). Entrée illisible,
// ou chemin absent, vide ou d'un autre type : refusé, la garde échoue fermée. Hors du dépôt : permis.
const entree = lireToolInput();
const vise = entree?.file_path ?? entree?.notebook_path;
if (typeof vise !== 'string' || vise === '') {
  process.stderr.write('entrée de hook illisible (tool_input.file_path ou notebook_path, un chemin, attendu) : refusé\n');
  process.exit(2);
}
const chemin = relatif(vise);
if (!chemin) process.exit(0);

/** Une migration est livrée si `develop` la connaît, à défaut si elle est déjà commitée. */
function migrationExistante(c) {
  for (const ref of ['origin/develop', 'HEAD']) {
    try {
      execFileSync('git', ['cat-file', '-e', `${ref}:${c}`], { cwd: RACINE, stdio: 'ignore' });
      return true;
    } catch {
      // absente de cette référence
    }
  }
  return false;
}

const git = (...args) => execFileSync('git', args, { cwd: RACINE, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 10_000 }).trim();

/**
 * Régime 8 (lot 5b, A-74, A-76) : les chemins qu'accorde la ligne `Sensibles:` du ticket de la branche courante, lue sur
 * `origin/sujet/*` (sur `origin/develop` pour un ticket qu'aucun sujet ne porte), jamais dans l'arbre de travail ni sur
 * la branche de la session, comme `Dépendances:` (garde-commandes.mjs). Une copie locale que `origin` ne porte pas (ref
 * déplacée à la main, ou en retard sur origin) ne compte pas, ni une copie de sujet qu'il n'a pas écrite (identique à celle de
 * sa base de fusion avec develop : héritée). `{ copies: [[motifs]…] }`, une liste par copie ; `{ illisible }` ;
 * `null` : pas de ticket, pas de copie, origin injoignable, grammaire absente. Lu seulement quand le chemin est sensible.
 * Une copie locale qui ne compte pas et porte le ticket est nommée dans `perimees` (avec `copies`, `illisible`, ou seule à
 * la place de `null`) : le refus dit alors le geste qui la relit, avant d'écrire au conducteur. L'héritage d'une copie de
 * sujet se juge contre le develop d'origin (`ls-remote`) : une copie locale de develop que origin ne confirme pas (en
 * retard, ou absente) ne juge rien, la copie du sujet ne compte pas (ni écrite, ni héritée : rien n'accorde sur elle) et
 * `origin/develop` est nommée dans `perimees`.
 * `superficiel` : un clone superficiel n'a pas laissé lire la base de fusion d'une copie de sujet, comptée alors comme
 * écrite ; le refus dit de l'approfondir.
 */
function accordes() {
  try {
    const id = identifiants?.identifiantDeBranche(git('rev-parse', '--abbrev-ref', 'HEAD'));
    if (!id) return null;
    const { estArchive, identifiantDuTicket } = identifiants;
    const distants = new Map(
      git('ls-remote', '--heads', 'origin', 'refs/heads/sujet/*', 'refs/heads/develop')
        .split('\n')
        .filter(Boolean)
        .map((ligne) => ligne.split(/\s+/).reverse()),
    );
    const perimees = [];
    // Une copie de sujet ne compte que si le sujet l'a écrite (A-74) : identique à celle de sa base de fusion avec develop,
    // elle n'est qu'héritée de develop (un sujet ouvert ou rafraîchi depuis develop porte tous ses tickets), et c'est la
    // copie de develop qui fait foi. Comme la garde du capitaine (`chemins-sensibles.mjs --garde`).
    const objet = (spec) => {
      try {
        return git('rev-parse', '-q', '--verify', spec);
      } catch {
        return null;
      }
    };
    const develop = objet('refs/remotes/origin/develop^{commit}');
    // La base de fusion d'un sujet se lit contre le develop d'origin, jamais contre une copie locale en retard : plus
    // ancienne que le develop que le sujet a reçu, elle ferait compter une copie héritée, sans geste (la suite M4 du
    // lot 5). Non confirmée, la copie du sujet ne compte pas : comptée, une copie héritée d'un accord que develop a
    // retiré depuis l'accorderait encore ; le refus dit de relire develop, puis la règle juge.
    const developConfirme = develop !== null && distants.get('refs/heads/develop') === develop;
    let developPerime = false;
    // Un clone superficiel (sessions cloud) ne voit souvent pas la base de fusion d'un sujet avec develop : la copie compte
    // alors comme écrite, du côté sûr, et le refus dit de l'approfondir (`superficiel`).
    let superficiel = false;
    const herite = (sha, f) => {
      if (!developConfirme) {
        developPerime = true;
        return true;
      }
      let base;
      try {
        base = git('merge-base', sha, develop);
      } catch {
        try {
          superficiel ||= git('rev-parse', '--is-shallow-repository') === 'true';
        } catch {
          // l'état du clone ne se lit pas : rien de plus à dire
        }
        return false; // aucune base commune lue : la copie est du sujet
      }
      return objet(`${base}:${f}`) === objet(`${sha}:${f}`);
    };
    const enRetard = [];
    // Les copies du ticket sous un motif de refs, avec leur texte : `{ nom, texte }`, `nom` en `sujet/<nom>` ou `develop`.
    const copiesSous = (motif) => {
      const copies = [];
      for (const ligne of git('for-each-ref', '--format=%(objectname) %(refname)', motif).split('\n').filter(Boolean)) {
        const [sha, ref] = ligne.split(' ');
        const fichiers = git('ls-tree', '-r', '-z', '--name-only', sha, 'docs').split('\0').filter((f) => f && !estArchive(f) && identifiantDuTicket(f.split('/').pop() ?? '') === id);
        if (distants.get(ref.replace('refs/remotes/origin/', 'refs/heads/')) !== sha) {
          if (fichiers.length > 0) enRetard.push(ref.replace('refs/remotes/', ''));
          continue;
        }
        for (const f of fichiers) if (!(motif.endsWith('/sujet/') && herite(sha, f))) copies.push({ nom: ref.replace('refs/remotes/origin/', ''), texte: git('show', `${sha}:${f}`) });
      }
      return copies;
    };
    // La ligne se lit sur le seul sujet que déclare la ligne `Sujet:` du ticket (la copie que ce sujet a écrite, sinon celle
    // de develop), et sur develop seule pour un ticket sans `Sujet:`. Le sujet se lit sur la copie de develop quand le
    // ticket y est, sinon sur les copies des sujets ; les copies des autres sujets ne comptent pas : une copie ancienne sur
    // un sujet en retard ne bloque plus un accord donné.
    const developDe = copiesSous('refs/remotes/origin/develop');
    const sujetsDe = copiesSous('refs/remotes/origin/sujet/');
    const declares = [...new Set((developDe.length > 0 ? developDe : sujetsDe).flatMap((c) => lireSujet(c.texte)))];
    // Seules les copies en retard de develop et du sujet déclaré se nomment : celles des autres sujets ne sont plus lues.
    // Sans sujet lu (ni develop ni un sujet à jour ne porte le ticket), on ne sait pas lequel relire : toutes se nomment.
    perimees.push(...enRetard.filter((ref) => ref === 'origin/develop' || (declares.length === 0 && developDe.length === 0) || ref === `origin/${declares[0]}`));
    if (declares.length > 1)
      return { illisible: `la ligne \`Sujet:\` du ticket déclare deux sujets différents (${declares.join(' et ')})`, ...(perimees.length > 0 ? { perimees } : {}) };
    const duSujet = declares.length === 1 ? sujetsDe.filter((c) => c.nom === declares[0]) : [];
    const copies = (duSujet.length > 0 ? duSujet : developDe).map((c) => lireSensibles(c.texte));
    if (developPerime && !perimees.includes('origin/develop')) perimees.push('origin/develop');
    if (copies.length === 0) return perimees.length > 0 ? { perimees } : null;
    const illisible = copies.find((c) => c.illisible);
    if (perimees.length > 0 || superficiel)
      return { ...(illisible ? { illisible: illisible.illisible } : { copies: copies.map((c) => c.chemins) }), ...(perimees.length > 0 ? { perimees } : {}), ...(superficiel ? { superficiel } : {}) };
    return illisible ? { illisible: illisible.illisible } : { copies: copies.map((c) => c.chemins) };
  } catch {
    return null;
  }
}

const refus = refusEdition(chemin, { migrationExistante, accordes });
if (refus) {
  process.stderr.write(`${refus}\n`);
  process.exit(2);
}
