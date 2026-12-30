#!/usr/bin/env node
/** Hook PreToolUse (Bash) : commandes interdites (le hook refuse et dit quoi faire, il ne demande jamais rien à un humain). */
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
  process.stderr.write(`garde-commandes : ${texte}\n`);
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
  process.stderr.write(`garde-commandes : sortie ${code} inattendue (await jamais résolu ou erreur de Node) : tout outil est refusé, la garde ne s'ouvre jamais sur une erreur. ${RESTAURER}\n`);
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
const { brancheParDefaut, lireEtatHooksGit, lireToolInput, RACINE } = await charger('entree.mjs', { brancheParDefaut: 'function', lireEtatHooksGit: 'function', lireToolInput: 'function', RACINE: 'string' });
const { decisionCommande, dependancesDuTicket, ETIQUETTE_A_RELIRE } = await charger('regles.mjs', {
  decisionCommande: 'function',
  dependancesDuTicket: 'function',
  ETIQUETTE_A_RELIRE: 'string',
});

// Grammaire des identifiants du skill `socle-monorepo` : le ticket d'une branche (`feat/spec-all-soc-1-04-hook`
// → `SPEC_ALL_SOC-1.04`) et celui d'un fichier ne se lisent que par elle, aucune expression n'en est
// recopiée ici. Absente, le hook garde ses refus et refuse toute dépendance, au lieu de tomber
// entier sur un module manquant.
const identifiants = await import('../docs/identifiants.mjs').catch(() => null);

const git = (...args) => execFileSync('git', args, { cwd: RACINE, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'], timeout: 10_000 }).trim();

/** Branche courante, `HEAD` si détachée, `null` si git échoue. */
function brancheCourante() {
  try {
    return git('rev-parse', '--abbrev-ref', 'HEAD');
  } catch {
    return null;
  }
}

/** Un nom de dépôt ou de propriétaire : chaîne de `[\w.-]`, qui ne commence pas par un point (`nomGithub` de garde-github.mjs). */
const nomGithub = (v) => typeof v === 'string' && /^(?!\.)[\w.-]+$/.test(v);

/**
 * Les PR ouvertes de `origin` qui portent `à-relire`, `[{ numero, tete }]`, en un appel `gh api` REST plafonné à 10 s
 * (relecture-bornee, ticket 4) ; `null` si la lecture échoue : URL de `origin` sans `<owner>/<repo>`, `gh` absent ou
 * refusé, délai dépassé, ligne qui ne se lit pas. Le dépôt est passé en clair, jamais par `{owner}/{repo}`, que `gh`
 * résoudrait sur `GH_REPO` ou sur un autre remote. Une PR dont la tête est sur une fork, ou sur un dépôt supprimé, ne
 * compte pas : la tête et la base se comparent par l'identifiant numérique de leur dépôt, jamais à l'URL de `origin`.
 */
function branchesARelire() {
  try {
    // Découpée comme dans sujet.sh : barre et `.git` finaux retirés, l'hôte n'est pas un owner.
    const url = git('remote', 'get-url', 'origin').replace(/\/$/, '').replace(/\.git$/, '');
    const chemin = url.includes('://') ? url.replace(/^.*?:\/\/[^/]*\//, '') : /^[^/]*@[^/:]*:/.test(url) ? url.replace(/^[^:]*:/, '') : url;
    const [, owner, repo] = /^(?:.*\/)?([^/]+)\/([^/]+)$/.exec(chemin) ?? [];
    if (!nomGithub(owner) || !nomGithub(repo)) return null;
    const sortie = execFileSync(
      'gh',
      [
        'api',
        '--paginate',
        `repos/${owner}/${repo}/pulls?state=open&per_page=100`,
        '--jq',
        '.[] | {numero: .number, tete: .head.ref, depotTete: .head.repo.id, depotBase: .base.repo.id, etiquettes: [.labels[].name]} | @json',
      ],
      { cwd: RACINE, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 10_000 },
    );
    const prs = [];
    for (const ligne of sortie.split('\n').filter(Boolean)) {
      const pr = JSON.parse(ligne);
      if (!Number.isSafeInteger(pr?.numero) || typeof pr.tete !== 'string' || !Array.isArray(pr.etiquettes)) return null;
      const memeDepot = pr.depotTete !== null && pr.depotTete !== undefined && pr.depotTete === pr.depotBase;
      if (memeDepot && pr.etiquettes.some((e) => String(e).normalize('NFC') === ETIQUETTE_A_RELIRE)) prs.push({ numero: pr.numero, tete: pr.tete });
    }
    return prs;
  } catch {
    return null;
  }
}

/** Un identifiant de commit, seule forme rendue par `git ls-remote` qui passe à une autre commande git. */
const COMMIT = /^[0-9a-f]{40,64}$/;

/**
 * Délai de la récupération, plus long que celui des autres appels : une session cloud peut n'avoir que sa branche, et
 * récupérer d'un coup les sommets de tous les sujets y a pris 11 s. Avec la branche courante et `git ls-remote`, 10 s
 * chacun au pire, il laisse 10 s aux lectures locales sous les 60 s du hook (`settings-hooks.json`).
 */
const DELAI_RECUPERATION = 30_000;

/**
 * Les sommets de `develop` et des sujets tels qu'`origin` les porte, `Map` de `develop` ou `sujet/<nom>` vers son commit,
 * chacun présent dans la copie locale : ceux qui y manquent sont récupérés par leur identifiant, sans destination, donc
 * sans créer ni déplacer aucune branche. Lève si `origin` ne répond pas, ne porte pas `develop`, ou si la récupération échoue.
 */
function sommetsDOrigin() {
  const sommets = new Map();
  for (const ligne of git('ls-remote', '--heads', 'origin', 'refs/heads/develop', 'refs/heads/sujet/*').split('\n').filter(Boolean)) {
    const [commit, ref] = ligne.split(/\s+/);
    // `ls-remote` rend aussi une ref qui finit par le motif (`refs/heads/x/refs/heads/develop`) : elle ne compte pas.
    if (ref !== 'refs/heads/develop' && !ref.startsWith('refs/heads/sujet/')) continue;
    if (!COMMIT.test(commit)) throw new Error('sommet illisible');
    sommets.set(ref.slice('refs/heads/'.length), commit);
  }
  if (!sommets.has('develop')) throw new Error("develop absente d'origin");
  const present = (commit) => {
    try {
      // `GIT_NO_LAZY_FETCH` : dans un clone partiel, `cat-file` irait sinon chercher chaque commit absent sur le réseau, un par un.
      execFileSync('git', ['cat-file', '-e', `${commit}^{commit}`], { cwd: RACINE, stdio: 'ignore', timeout: 10_000, env: { ...process.env, GIT_NO_LAZY_FETCH: '1' } });
      return true;
    } catch {
      return false;
    }
  };
  const absents = [...new Set(sommets.values())].filter((commit) => !present(commit));
  if (absents.length > 0)
    execFileSync('git', ['fetch', '--quiet', '--no-tags', '--no-write-fetch-head', 'origin', ...absents], { cwd: RACINE, stdio: 'ignore', timeout: DELAI_RECUPERATION });
  return sommets;
}

/**
 * Paquets que prévoit le ticket de la branche courante : sa ligne `Dépendances:` telle qu'elle est aux sommets
 * d'`origin` (`sommetsDOrigin`), jamais dans l'arbre de travail, sur la branche de la session ni par une branche locale.
 * `dependancesDuTicket` choisit entre les copies des sujets et celles de `develop`. Une ligne lue rend une liste, même
 * vide ; toute erreur, ou `scripts/docs/identifiants.mjs` absent → `null`, la ligne ne se lit pas. Les deux refusent.
 */
function dependancesPrevues() {
  try {
    const id = identifiants?.identifiantDeBranche(brancheCourante());
    if (!id) return null;
    const sommets = sommetsDOrigin();
    // Un paquet prévu ne passe sans question que si ce qui décide d'où il vient n'a pas bougé par
    // rapport à develop : un `.npmrc` ou un workspace modifié sur la branche, ou créé hors de l'index
    // (que `git diff` ne voit pas), et on refuse.
    const source = ['--', '.npmrc', 'pnpm-workspace.yaml'];
    if (git('diff', '--name-only', sommets.get('develop'), ...source) !== '' || git('ls-files', '--others', ...source) !== '') return null;
    const { estArchive, identifiantDeLaSpec, identifiantDuTicket } = identifiants;
    const surSujets = { copies: [], specs: [] };
    const surDevelop = { copies: [], specs: [] };
    for (const [branche, commit] of sommets) {
      const { copies, specs } = branche === 'develop' ? surDevelop : surSujets;
      for (const chemin of git('ls-tree', '-r', '-z', '--name-only', commit, 'docs').split('\0').filter(Boolean)) {
        if (estArchive(chemin)) continue;
        const nom = chemin.split('/').pop() ?? '';
        if (identifiantDuTicket(nom) === id) copies.push({ sujet: branche, texte: git('show', `${commit}:${chemin}`) });
        else if (identifiantDeLaSpec(nom) === id.slice(0, -3)) specs.push({ sujet: branche, texte: git('show', `${commit}:${chemin}`) });
      }
    }
    return dependancesDuTicket(surSujets.copies, surSujets.specs, surDevelop);
  } catch {
    return null;
  }
}

// Entrée illisible, ou `command` qui n'est pas une chaîne : refusé, la garde échoue fermée.
const commande = lireToolInput()?.command;
if (typeof commande !== 'string') {
  process.stderr.write('entrée de hook illisible (tool_input.command, une chaîne, attendue) : refusé\n');
  process.exit(2);
}
const d = decisionCommande(commande, { dependancesPrevues, brancheCourante, brancheParDefaut, branchesARelire, etatHooksGit: lireEtatHooksGit });
if (d?.decision === 'avertir') {
  // La commande passe (sortie 0) ; l'avertissement va sur la sortie d'erreur, et à l'agent par `additionalContext` (A-8).
  // Sans `permissionDecision` : le push suit le circuit de permission habituel, comme un push lu sans souci.
  process.stderr.write(`${d.raison}\n`);
  process.stdout.write(
    `${JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', additionalContext: d.raison } })}\n`,
  );
  process.exit(0);
}
if (d) {
  process.stderr.write(`${d.raison}\n`);
  process.exit(2);
}
