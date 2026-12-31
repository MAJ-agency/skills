#!/usr/bin/env node
/**
 * Hook SessionStart : met l'environnement d'une session en état de coder et de pousser.
 * Idempotent : sur un dépôt prêt, aucune action. Ne bloque jamais la session : un échec s'affiche
 * avec la commande à lancer. Les étapes se lancent seulement si leur état n'est pas déjà prêt.
 *
 * Étapes posées par le socle : `fetch-develop` (la couverture du diff et la revue comparent à
 * develop), `origin-head`, `install` (si le lockfile a changé), `hooks-git` (`pnpm exec husky` quand le dépôt versionne `.husky/` et que le dossier de hooks posé est absent, même avec un `node_modules` à jour), le certificat du proxy des sessions
 * cloud. Les étapes d'une base locale sont écrites, désactivées : les activer dans `ETAPES_ACTIVES`
 * quand le projet a sa base (ticket « couche base de données »), avec la commande `db:test:prepare`, et
 * déclarer cette modification sous `adaptes` de `.claude/scripts-poses.json`, avec sa raison et le test
 * `scripts/agent/regles.test.mjs`.
 *
 * Deux signalements, sans action : `CLAUDE.md` demande graphify (il porte `graphify update`) et la
 * commande ou `graphify-out/graph.json` manque ; le plugin des skills de la chaîne n'est pas installé
 * dans la session (le script de l'environnement ne l'a pas installé). Une erreur de
 * lecture se tait : le hook ne signale que ce qu'il a pu lire, et sort toujours en 0.
 */
import { spawnSync } from 'node:child_process';
import { appendFileSync, existsSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Ticket 18 : les modules du hook se chargent en dynamique protégé, avant toute autre chose, et chaque nom lu est
// vérifié : un module cassé (tronqué, qui lève à son évaluation, ou qui se charge sans l'export attendu) fait sauter
// le hook, le dit en une ligne qui dit comment sortir, et sort en 0 (il ne garde rien). Le code est ici, et pas dans un
// module commun, qui pourrait être cassé lui aussi.
/** Comment sortir : jamais en contournant la garde. */
const RESTAURER =
  "La session s'arrête et le dit à qui l'a lancée ; un humain restaure scripts/agent/ depuis un terminal, depuis le dernier commit où les gardes se chargent, jamais en contournant la garde : git checkout origin/develop -- scripts/agent/ si develop est sain, sinon git checkout <commit> -- scripts/agent/";
const cause = (e) => String(e?.message ?? e).split('\n')[0];
const echec = (fichier, raison) => {
  process.stderr.write(`demarrage : scripts/agent/${fichier} ne se charge pas (${raison}) : ce hook est sauté, et les gardes refusent tout outil tant qu'il n'est pas restauré. ${RESTAURER}\n`);
  process.exit(0);
};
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
const { RACINE, lireEtatHooksGit } = await charger('entree.mjs', { RACINE: 'string', lireEtatHooksGit: 'function' });
const { dossierDeHooksAbsent } = await charger('regles.mjs', { dossierDeHooksAbsent: 'function' });

const ETAPES_ACTIVES = new Set(['fetch-develop', 'origin-head', 'install', 'hooks-git' /* , 'postgres', 'base-test' */]);
const PG = { host: process.env.PGHOST ?? 'localhost', port: process.env.PGPORT ?? '5432' };
/** Autorité de certification du proxy des sessions cloud : à poser seulement si elle existe. */
const CA_SESSION_CLOUD = '/root/.ccr/ca-bundle.crt';
/** Le plugin qui porte les skills de la chaîne, clé de `~/.claude/plugins/installed_plugins.json`. */
const PLUGIN_CHAINE = 'maj-skills@maj';
const PLUGINS_INSTALLES = join(homedir(), '.claude', 'plugins', 'installed_plugins.json');

const sh = (cmd, args, timeout = 300_000, options = {}) =>
  spawnSync(cmd, args, { cwd: RACINE, encoding: 'utf8', timeout, stdio: 'pipe', ...options });
const ok = (cmd, args) => sh(cmd, args, 20_000).status === 0;
const mtime = (chemin) => {
  try {
    return statSync(join(RACINE, chemin)).mtimeMs;
  } catch {
    return 0;
  }
};
const postgresRepond = () => ok('pg_isready', ['-h', PG.host, '-p', PG.port]);

/** Étapes à lancer, dans l'ordre : celles de `actives` dont l'état n'est pas prêt. */
export function planDemarrage(etat, actives = ETAPES_ACTIVES) {
  const etapes = [];
  if (!etat.originDevelop) etapes.push('fetch-develop');
  if (!etat.originHead) etapes.push('origin-head');
  if (!etat.nodeModules || etat.lockfileMtime > etat.installMtime) etapes.push('install');
  // Hooks git posés par le projet et pas actifs (spec hooks-git-absents) ; `etat.hooksGit` : l'état lu, `null` s'il ne se lit pas.
  if (dossierDeHooksAbsent(etat.hooksGit)) etapes.push('hooks-git');
  if (etat.postgres === false) etapes.push('postgres');
  if (etat.baseTest === false) etapes.push('base-test');
  return etapes.filter((e) => actives.has(e));
}

/** Vrai si le texte de `installed_plugins.json` déclare le plugin ; absent, illisible ou sans la clé : faux. */
export function pluginInstalle(texte, nom = PLUGIN_CHAINE) {
  if (typeof texte !== 'string') return false;
  try {
    const plugins = JSON.parse(texte)?.plugins;
    return Boolean(plugins && typeof plugins === 'object' && Object.hasOwn(plugins, nom));
  } catch {
    return false;
  }
}

/**
 * Manques à signaler au démarrage, une ligne chacun, sans rien lancer. `etat.claudeMd` : le texte du
 * `CLAUDE.md` racine, ou `null` ; `etat.pluginsInstalles` : le texte de `installed_plugins.json`, ou
 * `null`. Les signalements graphify ne valent que si `CLAUDE.md` le demande.
 */
export function signalementsDemarrage(etat) {
  const signalements = [];
  if (typeof etat.claudeMd === 'string' && etat.claudeMd.includes('graphify update')) {
    if (!etat.graphifyCommande) {
      signalements.push('démarrage : graphify — CLAUDE.md le demande et la commande est introuvable ; à installer (script de démarrage de l’environnement), puis : graphify update .');
    } else if (!etat.grapheGraphify) {
      signalements.push('démarrage : graphify — CLAUDE.md le demande et graphify-out/graph.json manque ; à lancer : graphify update .');
    }
  }
  if (!pluginInstalle(etat.pluginsInstalles)) {
    signalements.push(
      `démarrage : skills de la chaîne absents de la session (plugin ${PLUGIN_CHAINE} non installé) — les installer soi-même : claude plugin marketplace add MAJ-agency/skills ; claude plugin install maj-skills@maj ; puis lire le skill sous ~/.claude/plugins/marketplaces/maj/skills/ (installé en cours de session, il n’entre pas dans la liste des skills). Le script de l’environnement doit l’installer et le mettre à jour à chaque démarrage : claude plugin marketplace add MAJ-agency/skills ; claude plugin install maj-skills@maj ; claude plugin marketplace update maj ; claude plugin update maj-skills@maj (docs/agents/chaine-de-production.md § 5, étape 5). Si l’installation échoue : le dire à qui a lancé la session et s’arrêter, sans contourner`,
    );
  }
  return signalements;
}

const lireOuNull = (chemin) => {
  try {
    return readFileSync(chemin, 'utf8');
  } catch {
    return null;
  }
};

const ACTIONS = {
  'fetch-develop': () => sh('git', ['fetch', 'origin', 'develop'], 120_000),
  'origin-head': () => sh('git', ['remote', 'set-head', 'origin', 'develop']),
  install: () => sh('pnpm', ['install', '--frozen-lockfile', '--prefer-offline'], 600_000),
  postgres: () => sh('docker', ['compose', 'up', '-d', 'db'], 120_000),
  'hooks-git': () => sh('pnpm', ['exec', 'husky']),
  'base-test': () => sh('pnpm', ['db:test:prepare'], 300_000),
};
const A_LANCER = {
  'fetch-develop': 'git fetch origin develop',
  'origin-head': 'git remote set-head origin develop',
  install: 'pnpm install --frozen-lockfile --prefer-offline',
  'hooks-git': 'pnpm exec husky',
  postgres: 'docker compose up -d db (ou démarrer le Postgres local)',
  'base-test': 'pnpm db:test:prepare',
};

if (process.env.CLAUDE_ENV_FILE && existsSync(CA_SESSION_CLOUD) && !process.env.NODE_EXTRA_CA_CERTS) {
  appendFileSync(process.env.CLAUDE_ENV_FILE, `export NODE_EXTRA_CA_CERTS=${CA_SESSION_CLOUD}\n`);
}

/** Vrai quand ce fichier est lancé en ligne de commande : lien symbolique, chemin à espace ou à accent, `--preserve-symlinks-main` compris. */
function estPointEntree() {
  try {
    return realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1]);
  } catch {
    return false;
  }
}

if (estPointEntree()) {
  const etat = {
    originDevelop: ok('git', ['rev-parse', '--verify', '-q', 'refs/remotes/origin/develop']),
    originHead: ok('git', ['rev-parse', '--verify', '-q', 'refs/remotes/origin/HEAD']),
    nodeModules: existsSync(join(RACINE, 'node_modules')),
    lockfileMtime: mtime('pnpm-lock.yaml'),
    installMtime: mtime('node_modules/.modules.yaml'),
    postgres: ETAPES_ACTIVES.has('postgres') ? postgresRepond() : null,
    baseTest: null,
    hooksGit: lireEtatHooksGit(),
  };
  const plan = planDemarrage(etat);
  const sortie = [];
  for (const etape of plan) {
    // `install` pose les hooks (script `prepare`) : l'état se relit, et `hooks-git` ne tourne que s'il manque encore.
    if (etape === 'hooks-git' && plan.includes('install') && !dossierDeHooksAbsent(lireEtatHooksGit())) continue;
    let r;
    try {
      r = ACTIONS[etape]();
    } catch (e) {
      r = { status: 1, stderr: String(e) };
    }
    sortie.push(r.status === 0 ? `démarrage : ${etape} — fait` : `démarrage : ${etape} — échec, à lancer : ${A_LANCER[etape]}`);
  }
  try {
    sortie.push(
      ...signalementsDemarrage({
        claudeMd: lireOuNull(join(RACINE, 'CLAUDE.md')),
        graphifyCommande: ok('sh', ['-c', 'command -v graphify']),
        grapheGraphify: existsSync(join(RACINE, 'graphify-out', 'graph.json')),
        pluginsInstalles: lireOuNull(PLUGINS_INSTALLES),
      }),
    );
  } catch {
    // Un signalement ne bloque jamais le démarrage : une erreur de lecture se tait.
  }
  if (sortie.length) process.stdout.write(`${sortie.join('\n')}\n`);
  process.exit(0);
}
