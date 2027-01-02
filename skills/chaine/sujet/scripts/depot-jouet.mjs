// =============================================================================
// Dépôt jouet partagé par les suites de `sujet.sh` et du capitaine (`fusionner/`) : origin nu,
// clone de travail, develop, et en tête de PATH un faux `gh` (faux-gh.mjs), un faux `pnpm` et un
// `sleep` immédiat. Aucun réseau : `gh` ne répond que depuis l'état JSON du test.
// =============================================================================
import { execFileSync, spawnSync } from 'node:child_process';
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, parse, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// Les scripts de la chaîne et le faux gh appellent jq : sans lui, chaque test échouerait sur
// « jq: command not found », noyé dans ses traces. Un seul message, une fois par fichier de test.
if (spawnSync('jq', ['--version']).error)
  throw new Error('jq est requis par les scripts de la chaîne et leurs bancs : sudo apt install jq (ou brew install jq)');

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
// Racine des skills de la chaîne : <skills>/chaine/<skill>/scripts/<nom>.
export const SKILLS = dirname(dirname(ICI));
// Posés dans un projet, tous les scripts de la chaîne vivent dans le même dossier (scripts/chaine/) ;
// dans le plugin, chacun est dans son skill.
export const script = (skill, nom) => {
  const local = join(ICI, nom);
  return existsSync(local) ? local : join(SKILLS, skill, 'scripts', nom);
};

// L'environnement des bancs (sans GIT_*, sans FORCE_COLOR, sans les variables du capitaine, avec
// NO_COLOR=1) est défini une fois, dans `scripts/docs/environnement-de-banc.mjs` du socle : posé dans un
// projet, il est à côté de scripts/chaine/ ; dans le plugin, dans le skill `socle-monorepo`. Il n'est pas
// défini ici : des bancs sont posés sans la chaîne, et ce module exige `jq` à l'import.
const ENVIRONNEMENT = [join(ICI, '../docs/environnement-de-banc.mjs'), join(SKILLS, '../monorepo/socle-monorepo/references/scripts/docs/environnement-de-banc.mjs')].find(existsSync);
if (!ENVIRONNEMENT) throw new Error('environnement-de-banc.mjs introuvable : reposer scripts/docs/ du socle (socle-monorepo)');
export const { environnementDeBanc } = await import(pathToFileURL(ENVIRONNEMENT).href);

const ENV_GIT = {
  ...environnementDeBanc(),
  GIT_CONFIG_GLOBAL: '/dev/null',
  GIT_CONFIG_NOSYSTEM: '1',
  GIT_AUTHOR_NAME: 'test',
  GIT_AUTHOR_EMAIL: 'test@example.org',
  GIT_COMMITTER_NAME: 'test',
  GIT_COMMITTER_EMAIL: 'test@example.org',
};

// Index du jouet : la liste des ADR dans docs/adr/README.md, régénérée par la commande que
// scripts/docs/index-generes.json déclare (le projet réel y met ses propres index).
const ADR_INDEX = `import { existsSync, readdirSync, writeFileSync } from 'node:fs';
if (!existsSync('docs/adr')) process.exit(0);
writeFileSync('docs/adr/README.md', readdirSync('docs/adr').filter((f) => /^ADR_/.test(f)).sort().map((f) => '- ' + f + '\\n').join(''));
`;
// Faux gate `tickets` du skill `tickets` (`scripts/verify/tickets.mjs` d'un projet) : il lit les fichiers suivis par git
// depuis sa racine (le dossier du script, deux niveaux plus haut), sans dépendance, comme le vrai. Une carte qui porte
// `GATE-ROUGE` le fait refuser (sortie 1, une ligne sur la sortie d'erreur) ; `GATE-NON-JOUE`, sortir en 2 (il ne peut
// pas se lancer) ; sinon sortie 0.
const GATE_TICKETS = `import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const racine = process.env.PROJET_RACINE || join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const suivis = execFileSync('git', ['ls-files', '-z'], { cwd: racine, encoding: 'utf8' }).split('\\0').filter((f) => f.endsWith('.map.md'));
for (const f of suivis) {
  const texte = readFileSync(join(racine, f), 'utf8');
  if (texte.includes('GATE-NON-JOUE')) { console.error('tickets : dépendance absente'); process.exit(2); }
  if (texte.includes('GATE-ROUGE')) { console.error('tickets : préambule'); console.error(f + ' : cellule de ## Dépassements refusée'); console.error(''); process.exit(1); }
}
`;
const INDEX_GENERES = JSON.stringify({ index: [{ chemin: 'docs/adr/README.md', commande: 'node scripts/docs/adr-index.mjs' }] });

// La grammaire des identifiants (skill `socle-monorepo`) : `scripts/docs/identifiants.mjs` dans un
// projet, à côté de `scripts/chaine/` ; dans le plugin, dans le skill `socle-monorepo`.
export const GRAMMAIRE = [join(ICI, '../docs/identifiants.mjs'), join(SKILLS, '../monorepo/socle-monorepo/references/scripts/docs/identifiants.mjs')].find(existsSync);

// Scripts que la boucle appelle : [skill, nom]. Posés dans un projet, tous vivent dans scripts/chaine/.
const CHAINE = [
  ...[
    'boucle.sh',
    'file.sh',
    'passer.sh',
    'renvoyer.sh',
    'refus.sh',
    'proprietaire.sh',
    'github.sh',
    'identifiant.mjs',
    'revue-exigee.mjs',
    'migrations-ordre.mjs',
    'lot.sh',
    'integration.sh',
    'integration.mjs',
  ].map((n) => ['fusionner', n]),
  ['revue-adversariale', 'diff-revue.sh'],
  ['revue-de-ticket', 'contexte-ticket.mjs'],
  ['sujet', 'sujet.sh'],
];

export function depotJouet() {
  const racine = dossierTemporaire('jouet-');
  const origine = join(racine, 'origine.git');
  const travail = join(racine, 'travail');
  const bin = join(racine, 'bin');
  const faux = join(racine, 'faux-gh');
  mkdirSync(bin);
  mkdirSync(faux);
  const outil = (nom, corps) => {
    writeFileSync(join(bin, nom), `#!/bin/sh\n${corps}\n`);
    chmodSync(join(bin, nom), 0o755);
  };
  outil('gh', `exec node ${JSON.stringify(join(ICI, 'faux-gh.mjs'))} "$@"`);
  // Le faux pnpm lit son entrée standard jusqu'au bout, comme le vrai `pnpm exec commitlint` :
  // sinon il sort avant que `printf … | pnpm` n'ait écrit, et sous charge `printf` meurt de
  // SIGPIPE (le tube est rompu), ce que `pipefail` rapporte comme un titre refusé (sortie 4).
  outil('pnpm', `cat > /dev/null\necho "pnpm $*" >> ${JSON.stringify(join(faux, 'pnpm.log'))}`);
  outil('sleep', ':');
  const env = {
    ...ENV_GIT,
    PATH: `${bin}:${process.env.PATH}`,
    TMPDIR: racine,
    FAUX_GH: faux,
    FAUX_GH_ORIGINE: origine,
    // Le capitaine exige l'id de sa session (verrou du passage) : posé d'office, un banc qui teste son absence le retire.
    CAPITAINE_ID: 'capitaine-banc',
    // L'horloge du verrou du passage (github.sh) au jour des dates du faux, 2026-11-17T12:00:00Z : l'epoch que les
    // scripts écrivent dans leurs marques se compare alors au `created_at` que le faux leur donne, comme sur GitHub.
    PASSAGE_HORLOGE_BANC: String(Date.UTC(2026, 10, 17, 12, 0, 0) / 1000),
  };
  writeFileSync(join(faux, 'etat.json'), JSON.stringify({ pulls: [], checks: {}, exiges: [] }));

  const git = (...args) =>
    execFileSync('git', args, { cwd: travail, env, encoding: 'utf8' }).trim();
  execFileSync('git', ['init', '-q', '--bare', '-b', 'develop', origine], { env });
  execFileSync('git', ['clone', '-q', origine, travail], { env });
  const ecrire = (chemin, contenu) => {
    mkdirSync(dirname(join(travail, chemin)), { recursive: true });
    writeFileSync(join(travail, chemin), contenu);
  };
  const lire = (chemin) => readFileSync(join(travail, chemin), 'utf8');
  const commit = (message) => {
    git('add', '-A');
    git('commit', '-q', '-m', message);
  };
  // Branche poussée depuis `depuis`, avec ses fichiers : { chemin: contenu }.
  const branche = (nom, depuis, fichiers, message = `feat: ${nom}`) => {
    git('switch', '-q', '-C', nom, depuis);
    for (const [chemin, contenu] of Object.entries(fichiers)) ecrire(chemin, contenu);
    commit(message);
    git('push', '-q', 'origin', `HEAD:refs/heads/${nom}`);
    git('fetch', '-q', 'origin');
    return git('rev-parse', 'HEAD');
  };
  ecrire('README.md', 'jouet\n');
  ecrire('scripts/docs/adr-index.mjs', ADR_INDEX);
  // Index généré que passer.sh et sujet.sh régénèrent puis ajoutent.
  ecrire('scripts/docs/index-generes.json', INDEX_GENERES);
  ecrire('docs/adr/README.md', '');
  commit('initial');
  git('push', '-q', 'origin', 'HEAD:develop');

  const fichierEtat = join(faux, 'etat.json');
  const etat = () => JSON.parse(readFileSync(fichierEtat, 'utf8'));
  // État du faux GitHub, fusionné dans l'existant : { pulls, checks, exiges, runs }.
  const github = (partiel) => writeFileSync(fichierEtat, JSON.stringify({ ...etat(), ...partiel }));
  const lignesDe = (nom) => {
    const f = join(faux, nom);
    return existsSync(f)
      ? readFileSync(f, 'utf8')
          .trim()
          .split('\n')
          .filter(Boolean)
          .map((l) => JSON.parse(l))
      : [];
  };
  const journal = () => lignesDe('journal.jsonl');
  // Les lectures de GitHub, { chemin, champs }, dans l'ordre, en panne comprises.
  const lectures = () => lignesDe('lectures.jsonl');
  const lancer = (script, ...args) =>
    spawnSync('bash', [script, ...args], { cwd: travail, env, encoding: 'utf8' });
  // Publie les vrais scripts de la chaîne sur le develop du jouet (`scripts/chaine/`) : `boucle.sh`
  // joue la copie d'origin/develop, jamais celle du worktree.
  const publierChaine = () => {
    for (const [skill, nom] of CHAINE) {
      const source = script(skill, nom);
      if (existsSync(source)) ecrire(`scripts/chaine/${nom}`, readFileSync(source, 'utf8'));
    }
    // La boucle copie aussi la grammaire d'origin/develop : identifiant.mjs l'importe de ../docs/.
    ecrire('scripts/docs/identifiants.mjs', readFileSync(GRAMMAIRE, 'utf8'));
    commit('chore(chaine): scripts de la chaîne');
    git('push', '-q', 'origin', 'HEAD:develop');
    git('fetch', '-q', 'origin');
  };
  const developDistant = (chemin) => git('show', `origin/develop:${chemin}`);
  // Pose le faux gate `tickets` dans l'arbre de travail (à committer par le banc).
  const poserGateTickets = () => ecrire('scripts/verify/tickets.mjs', GATE_TICKETS);

  return {
    racine,
    origine,
    travail,
    env,
    git,
    ecrire,
    lire,
    commit,
    branche,
    etat,
    github,
    journal,
    lectures,
    lancer,
    developDistant,
    publierChaine,
    poserGateTickets,
  };
}

/**
 * Donne au jouet les refus de deux outils de macOS, quel que soit le poste : un `awk` qui refuse une variable `-v` de
 * plusieurs lignes (« newline in string »), un `tar` qui sort en 0 sur une archive vide. Le reste va aux vrais outils.
 */
export function outilsDeMacos(d) {
  const vrai = (nom) => execFileSync('which', [nom], { encoding: 'utf8' }).trim();
  const poser = (nom, corps) => writeFileSync(join(d.racine, 'bin', nom), `#!/usr/bin/env bash\n${corps}\n`, { mode: 0o755 });
  poser('awk', `v=0\nfor a in "$@"; do\n  if [ "$v" = 1 ] && [[ "$a" == *$'\\n'* ]]; then echo "awk: newline in string" >&2; exit 2; fi\n  [ "$a" = -v ] && v=1 || v=0\ndone\nexec ${JSON.stringify(vrai('awk'))} "$@"`);
  poser('tar', `t=$(mktemp) && cat >"$t"\nif [ -s "$t" ]; then ${JSON.stringify(vrai('tar'))} "$@" <"$t"; rc=$?; else rc=0; fi\nrm -f "$t"\nexit "$rc"`);
}

/**
 * La branche `tete`, qui change `chemin`, fusionne un commit de develop, puis annule son changement. `recevoir(branche)`
 * fusionne dans develop (ou pousse sur une autre branche) son seul premier commit : elle a alors deux bases communes avec
 * develop, et celle que git retient, par les dates, tait `chemin`. Rend le sommet `sha`, `premier` et `recevoir`.
 */
export function brancheQuiAnnule(d, tete, chemin) {
  const suivre = (ref) => suivreRef(d, ref);
  const pousser = (branche) => pousserSur(d, branche);
  d.git('fetch', '-q', 'origin');
  suivre('origin/develop');
  d.ecrire(chemin, 'ancien\n');
  d.commit(`feat: ${chemin}`);
  const depart = pousser('develop');
  d.ecrire(chemin, 'neuf\n');
  d.commit('feat: premier commit');
  const premier = d.git('rev-parse', 'HEAD');
  suivre(depart);
  d.ecrire('docs/develop.md', 'develop\n');
  // Une minute après le premier commit de la branche : git retient ce commit de develop.
  d.env.GIT_COMMITTER_DATE = `@${Number(d.git('log', '-1', '--format=%ct', premier)) + 60} +0000`;
  d.commit('feat: develop avance');
  delete d.env.GIT_COMMITTER_DATE;
  const avance = pousser('develop');
  suivre(premier);
  d.git('merge', '-q', '--no-edit', avance);
  d.ecrire(chemin, 'ancien\n');
  d.ecrire('docs/a.md', 'a\n');
  d.commit('feat: annule');
  const sha = pousser(tete);
  const recevoir = (branche = 'develop') => {
    d.git('fetch', '-q', 'origin');
    suivre('origin/develop');
    d.git('merge', '-q', '--no-ff', '--no-edit', premier);
    const recu = pousser(branche);
    const bases = d.git('merge-base', '--all', sha, recu).split('\n');
    const vus = d.git('diff', '--name-only', d.git('merge-base', sha, recu), sha);
    if (bases.length !== 2 || vus !== 'docs/a.md') throw new Error(`brancheQuiAnnule : ${bases.length} base(s), diff « ${vus} »`);
    suivre('origin/develop');
    return recu;
  };
  suivre('origin/develop');
  return { sha, premier, recevoir };
}
/** La branche `tete`, sans aucun commit commun avec develop ; rend son sommet. */
export function brancheOrpheline(d, tete) {
  d.git('switch', '-q', '--orphan', `orpheline-${tete}`);
  d.ecrire('docs/a.md', 'a\n');
  d.commit(`feat: ${tete}`);
  d.git('push', '-q', '--force', 'origin', `HEAD:refs/heads/${tete}`);
  d.git('fetch', '-q', 'origin');
  const sha = d.git('rev-parse', 'HEAD');
  d.git('switch', '-q', '--detach', 'origin/develop');
  return sha;
}

// Un commit à la date `t` (secondes depuis l'époque Unix) : git choisit entre deux bases communes par les dates.
const aLaDate = (d, t, faire) => {
  d.env.GIT_COMMITTER_DATE = `@${t} +0000`;
  try {
    faire();
  } finally {
    delete d.env.GIT_COMMITTER_DATE;
  }
  return d.git('rev-parse', 'HEAD');
};
const suivreRef = (d, ref) => d.git('switch', '-q', '--detach', ref);
const pousserSur = (d, branche) => {
  d.git('push', '-q', '--force', 'origin', `HEAD:refs/heads/${branche}`);
  d.git('fetch', '-q', 'origin', '+refs/heads/*:refs/remotes/origin/*');
  return d.git('rev-parse', 'HEAD');
};
/**
 * La branche `tete`, partie de `cible` : un premier commit change `chemin`, un second l'annule (`annule: false` : il ajoute
 * seulement `docs/a.md`). `recevoir(branche)` fusionne le premier dans la cible, ou pousse cette fusion sur une autre branche :
 * la seule base commune devient ce commit, hors de la ligne principale de la cible. `conflit: true` : la cible reçoit aussi un
 * autre `docs/a.md`. Rend le sommet `sha`, `premier` et `recevoir`.
 */
export function brancheAuCommitRecu(d, tete, chemin, { cible = 'develop', annule = true, conflit = false } = {}) {
  d.git('fetch', '-q', 'origin');
  suivreRef(d, `origin/${cible}`);
  d.ecrire(chemin, 'ancien\n');
  d.commit(`feat: ${chemin}`);
  const depart = pousserSur(d, cible);
  d.ecrire(chemin, 'neuf\n');
  d.commit('feat: premier commit');
  const premier = d.git('rev-parse', 'HEAD');
  if (annule) d.ecrire(chemin, 'ancien\n');
  d.ecrire('docs/a.md', 'a\n');
  d.commit('feat: second commit');
  const sha = pousserSur(d, tete);
  if (annule && d.git('diff', '--name-only', depart, sha) !== 'docs/a.md') throw new Error('brancheAuCommitRecu : le diff relu montre le fichier annulé');
  const recevoir = (branche = cible) => {
    d.git('fetch', '-q', 'origin');
    suivreRef(d, `origin/${cible}`);
    d.git('merge', '-q', '--no-ff', '--no-edit', premier);
    if (conflit) {
      d.ecrire('docs/a.md', 'autre\n');
      d.commit('feat: la cible change le même fichier');
    }
    const recu = pousserSur(d, branche);
    if (d.git('merge-base', '--all', sha, recu) !== premier) throw new Error('brancheAuCommitRecu : la base commune attendue est le premier commit');
    suivreRef(d, 'origin/develop');
    return recu;
  };
  suivreRef(d, 'origin/develop');
  return { sha, premier, recevoir };
}
/**
 * La sous-PR `tete` du sujet `sujet`, qui fusionne elle-même un develop que son sujet n'a pas encore, puis annule ce que ce
 * develop change dans `chemin` (`annule: false` : rien n'est annulé). `recevoir()` fusionne ce develop dans le sujet : deux
 * bases communes, et celle que git retient, par les dates, tait `chemin`. `propre: false` : le sujet n'a aucun commit à lui,
 * et la seule base commune devient alors ce develop, hors de la ligne principale du sujet.
 */
export function sousPrQuiARecuDevelop(d, tete, chemin, { sujet = 'sujet/lot', annule = true, propre = true } = {}) {
  d.git('fetch', '-q', 'origin');
  suivreRef(d, 'origin/develop');
  const t = Number(d.git('log', '-1', '--format=%ct')) + 60;
  d.ecrire(chemin, 'ancien\n');
  const depart = aLaDate(d, t, () => d.commit(`feat: ${chemin}`));
  pousserSur(d, 'develop');
  d.ecrire(chemin, 'neuf\n');
  const avance = aLaDate(d, t + 60, () => d.commit('feat: develop avance'));
  pousserSur(d, 'develop');
  suivreRef(d, depart);
  if (propre) {
    d.ecrire('docs/sujet.md', 'sujet\n');
    aLaDate(d, t + 120, () => d.commit('feat: le sujet'));
  }
  const avant = pousserSur(d, sujet);
  d.ecrire('docs/a.md', 'a\n');
  d.commit('feat: premier commit');
  d.git('merge', '-q', '--no-edit', avance);
  if (annule) {
    d.ecrire(chemin, 'ancien\n');
    d.commit('feat: annule');
  }
  const sha = pousserSur(d, tete);
  const recevoir = () => {
    suivreRef(d, avant);
    d.git('merge', '-q', '--no-ff', '--no-edit', avance); // comme `rafraichir` : jamais d'avance rapide
    const recu = pousserSur(d, sujet);
    const vus = d.git('diff', '--name-only', d.git('merge-base', sha, recu), sha);
    if (propre && (d.git('merge-base', '--all', sha, recu).split('\n').length !== 2 || (annule && vus !== 'docs/a.md')))
      throw new Error(`sousPrQuiARecuDevelop : diff « ${vus} »`);
    suivreRef(d, 'origin/develop');
    return recu;
  };
  suivreRef(d, 'origin/develop');
  return { sha, avance, recevoir };
}
