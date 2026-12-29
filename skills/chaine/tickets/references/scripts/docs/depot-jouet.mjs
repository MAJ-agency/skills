/**
 * Dépôt jouet pour les tests des scripts : un `origin` nu local avec `develop`, un clone de travail,
 * et un PATH réduit à `git` et `node` (donc sans `gh`, comme une session cloud).
 * Sans les GIT_* hérités : sous un hook git, GIT_DIR et GIT_INDEX_FILE visent le vrai dépôt.
 */
import { execFileSync } from 'node:child_process';
import { copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, parse, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// Dossiers temporaires du banc, retirés à la sortie du processus : `node --test` joue un fichier de
// test par processus, et chaque dépôt jouet pèse environ un mégaoctet. `GARDER_JOUETS=1` les garde
// pour les lire après un échec, et dit combien. Un signal d'arrêt laisse les dossiers, comme `SIGKILL` :
// un gestionnaire retarderait l'arrêt jusqu'à la fin du `spawnSync` en cours.
const A_RETIRER = [];
process.on('exit', () => {
  if (process.env.GARDER_JOUETS) {
    if (A_RETIRER.length) console.error(`GARDER_JOUETS : ${A_RETIRER.length} dossier(s) gardé(s) sous ${tmpdir()}, dont ${A_RETIRER[0]}`);
    return;
  }
  for (const dossier of A_RETIRER) {
    try {
      rmSync(dossier, { recursive: true, force: true, maxRetries: 3, retryDelay: 50 });
    } catch {
      /* au pire il reste : la sortie du banc ne doit jamais échouer pour un dossier */
    }
  }
});
/** Crée un dossier temporaire que la sortie du processus retire. */
export function dossierTemporaire(prefixe) {
  const base = resolve(tmpdir());
  if (base === parse(base).root) throw new Error(`dossierTemporaire : le dossier temporaire est la racine (${base})`);
  const dossier = resolve(mkdtempSync(join(tmpdir(), prefixe)));
  if (!dossier.startsWith(resolve(tmpdir()) + sep)) throw new Error(`dossierTemporaire : ${dossier} est hors de ${tmpdir()}`);
  A_RETIRER.push(dossier);
  return dossier;
}

const ICI = dirname(fileURLToPath(import.meta.url));
const { commandeDInstallation, dossierDuReglage } = await import('./paquet-des-skills.mjs');
/** La grammaire et la numérotation, posées par `socle-monorepo` à `scripts/docs/`, pas par ce skill. */
const DU_SOCLE = ['identifiants.mjs', 'next-id.mjs', 'next-id-branches.mjs', 'pr-ouvertes.mjs', 'environnement-de-banc.mjs'];
// Dans le plugin, elles vivent dans le skill `socle-monorepo` : skills/monorepo/socle-monorepo/.
const SOCLE = join(ICI, '../../../../../monorepo/socle-monorepo/references/scripts/docs');
let pose;
// `environnement-de-banc.mjs` est posé par le socle à côté de ce fichier ; dans le plugin, il est dans le skill `socle-monorepo`.
const { environnementDeBanc } = await import(pathToFileURL(existsSync(join(ICI, 'environnement-de-banc.mjs')) ? join(ICI, 'environnement-de-banc.mjs') : join(SOCLE, 'environnement-de-banc.mjs')).href);

/** Le dossier du paquet `@maj-agency/skills` installé, vu de ce fichier ; introuvable : une erreur qui dit comment l'installer. */
export function dossierDuPaquet() {
  try {
    return dirname(fileURLToPath(import.meta.resolve('@maj-agency/skills')));
  } catch (e) {
    if (e.code !== 'ERR_MODULE_NOT_FOUND') throw e;
    // Dans un projet qui l'installe dans un dossier à part (`paquet.dossier` du contrat) : là.
    const aPart = join(ICI, '../..', dossierDuReglage() ?? '', 'node_modules/@maj-agency/skills');
    if (dossierDuReglage() !== null && existsSync(aPart)) return aPart;
    throw new Error(`@maj-agency/skills introuvable : les bancs en ont besoin ; installer : ${commandeDInstallation()} (accès au registre : docs/agents/chaine-admin.md)`);
  }
}
/** Pose dans `dossier` un lien `node_modules/@maj-agency/skills` vers le paquet installé : ses scripts l'importent alors. */
export function lierLePaquet(dossier) {
  const paquet = dossierDuPaquet();
  const portee = join(dossier, 'node_modules/@maj-agency');
  mkdirSync(portee, { recursive: true });
  symlinkSync(paquet, join(portee, 'skills'), 'dir');
}

/**
 * Le dossier `scripts/` tel que le projet le porte : `docs/` et `verify/` côte à côte, la grammaire
 * du socle dans `docs/`. Dans un projet, c'est celui de ce fichier ; dans le plugin, une copie des
 * scripts du skill augmentée de ceux du socle, faite une fois par processus de test, le paquet `@maj-agency/skills` lié
 * à côté.
 */
export function scripts() {
  if (existsSync(join(ICI, 'identifiants.mjs'))) return dirname(ICI);
  if (!pose) {
    pose = join(dossierTemporaire('tickets-poses-'), 'scripts');
    cpSync(dirname(ICI), pose, { recursive: true });
    for (const f of DU_SOCLE) copyFileSync(join(SOCLE, f), join(pose, 'docs', f));
    lierLePaquet(dirname(pose));
  }
  return pose;
}
/** Chemin d'un script posé : `script('docs/vagues.mjs')`. */
export const script = (chemin) => join(scripts(), chemin);
/** Module d'un script posé, pour un test qui l'importe : `await module('docs/vagues.mjs')`. */
export const module = (chemin) => import(pathToFileURL(script(chemin)).href);

export const ENV = {
  ...environnementDeBanc(),
  GIT_CONFIG_GLOBAL: '/dev/null',
  GIT_CONFIG_NOSYSTEM: '1',
  GIT_AUTHOR_NAME: 'test',
  GIT_AUTHOR_EMAIL: 'test@example.org',
  GIT_COMMITTER_NAME: 'test',
  GIT_COMMITTER_EMAIL: 'test@example.org',
};

/** `fichiers` : `{ chemin: contenu }`, commités et poussés sur `develop` ; `branches` : refs poussées en plus. */
export function depotJouet({ fichiers = {}, branches = [] } = {}) {
  const racine = dossierTemporaire('jouet-');
  const origine = join(racine, 'origine.git');
  const travail = join(racine, 'travail');
  const git = (...args) => execFileSync('git', args, { cwd: travail, env: ENV, encoding: 'utf8' });
  execFileSync('git', ['init', '-q', '--bare', '-b', 'develop', origine], { env: ENV });
  execFileSync('git', ['clone', '-q', origine, travail], { env: ENV });
  writeFileSync(join(travail, 'README.md'), 'jouet\n');
  for (const [chemin, contenu] of Object.entries(fichiers)) {
    mkdirSync(dirname(join(travail, chemin)), { recursive: true });
    writeFileSync(join(travail, chemin), contenu);
  }
  git('add', '-A');
  git('commit', '-q', '-m', 'initial');
  git('push', '-q', 'origin', 'HEAD:develop');
  for (const b of branches) git('push', '-q', 'origin', `HEAD:refs/heads/${b}`);
  const bin = join(racine, 'bin');
  mkdirSync(bin);
  for (const outil of ['git', 'node']) symlinkSync(execFileSync('which', [outil], { encoding: 'utf8' }).trim(), join(bin, outil));
  return { racine, travail, bin, git };
}

/**
 * Ajoute au dernier commit de `d.travail` 9 000 fichiers sous `docs/annexes/` : leur liste dépasse 1 Mio, la borne par
 * défaut de `execFileSync`. Écrits dans l'index seulement, jamais sur le disque ; poussés sur `branche`.
 */
export function alourdirDocs(d, branche = 'develop') {
  const git = (args, input) => execFileSync('git', args, { cwd: d.travail, env: ENV, encoding: 'utf8', input, maxBuffer: 64 * 1024 * 1024 });
  const objet = git(['hash-object', '-w', '--stdin'], '# annexe\n').trim();
  git(['update-index', '--index-info'], Array.from({ length: 9000 }, (_, i) => `100644 ${objet}\tdocs/annexes/${'x'.repeat(120)}-${i}.md\n`).join(''));
  git(['commit', '-q', '-m', 'annexes']);
  git(['push', '-q', 'origin', `HEAD:refs/heads/${branche}`]);
  git(['fetch', '-q', 'origin']);
}
