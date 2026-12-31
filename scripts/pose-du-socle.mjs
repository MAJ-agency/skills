// Pose, dans un dossier neuf, les scripts que les skills du socle copient dans un projet, rangés à leur place de projet,
// avec le contrat `.claude/chaine.json` du gabarit au régime voulu : 8 (le gabarit tel quel, `{{DEPUIS}}` rempli), 7 (le
// gabarit sans la clé `relecture`). Lu par `references-posees.test.mjs` (ticket 90) ; une table, pour que la pose de la
// racine (`socle-monorepo`, TABLE-RACINE.md) puisse s'y ajouter sans réécrire le garde.
// `poserLaRacineSeule` pose la racine seule ; `poserLaChaineSeule` pose cette racine et le socle de la chaîne en « chaîne seule », sans service : le garde
// `socle-pose-passe-son-gate.test.mjs` (ticket 114) y joue `lint`, `format:check` (ticket 126) et `check:contexte`.
// `jouerEnGroupe` joue un banc dans son propre groupe de processus et le tue en entier au délai (A-259).
import { execFileSync, spawn } from 'node:child_process';
import { chmodSync, copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { environnementDeBanc } from '../skills/monorepo/socle-monorepo/references/scripts/docs/environnement-de-banc.mjs';

export const RACINE = fileURLToPath(new URL('..', import.meta.url));
const CONTRAT = 'skills/chaine/socle-chaine-de-production/references/chaine.json';
const INDEX = 'skills/chaine/socle-chaine-de-production/references/index-generes.json';

// Sous `references/` d'un skill, un banc est posé : `agent/` va sous `scripts/agent/` (socle de la chaîne, étape 2.4),
// `scripts/<d>/` sous `scripts/<d>/` (les étapes `poser` de `socle-monorepo`, `tickets`, `socle-tests` et du socle de la
// chaîne), avec tous les fichiers de son dossier. Un banc rangé ailleurs sous `references/` n'a pas de place connue.
export function destinationDuDossier(dossier) {
  const m = /^skills\/[^/]+\/[^/]+\/references\/(agent|scripts\/[^/]+)$/.exec(dossier);
  if (!m) return null;
  return m[1] === 'agent' ? 'scripts/agent' : m[1];
}

/** Les bancs sous `references/` des skills du plugin : `[{ banc, dossier }]`, chemins relatifs à la racine du plugin. */
export function bancsDesReferences() {
  const out = [];
  const parcourir = (d) => {
    for (const e of readdirSync(join(RACINE, d), { withFileTypes: true })) {
      const p = `${d}/${e.name}`;
      if (e.isDirectory()) parcourir(p);
      else if (e.name.endsWith('.test.mjs') && p.includes('/references/')) out.push({ banc: p, dossier: d });
    }
  };
  for (const famille of readdirSync(join(RACINE, 'skills'))) parcourir(`skills/${famille}`);
  return out.sort((a, b) => a.banc.localeCompare(b.banc));
}

// Ce que les bancs posés appellent à côté d'eux, posé comme un projet le pose : les scripts du capitaine, des sujets
// et de la revue (`scripts/chaine/`, que le check `PR titre` appelle), les gabarits Stryker sous `apps/api/` (étape 5 de
// `socle-tests`), et trois fichiers de la racine (`socle-monorepo`).
export const VOISINS_PAR_DOSSIER = [
  ['skills/chaine/fusionner/scripts', 'scripts/chaine'],
  ['skills/chaine/sujet/scripts', 'scripts/chaine'],
  ['skills/chaine/revue-adversariale/scripts', 'scripts/chaine'],
  ['skills/chaine/revue-de-ticket/scripts', 'scripts/chaine'],
];
const VOISINS = [
  ['skills/monorepo/socle-tests/references/gabarits/stryker.config.mjs', 'apps/api/stryker.config.mjs'],
  ['skills/monorepo/socle-tests/references/gabarits/stryker.regles.config.mjs', 'apps/api/stryker.regles.config.mjs'],
  ['skills/monorepo/socle-monorepo/references/racine/commitlint.config.mjs', 'commitlint.config.mjs'],
  ['skills/monorepo/socle-monorepo/references/husky/pre-push', '.husky/pre-push'],
  // Le classement que lit le banc du module `documentation-seule` (`socle-monorepo`, TABLE-RACINE.md).
  ['skills/monorepo/documentation-seule/references/chemins-documentation.json', 'scripts/chemins-documentation.json'],
];
export const CONFIG_CIRCLECI = '.circleci/config.yml';

/**
 * Les trois marques de la fiche `documentation-seule` remplies pour un dépôt du socle (section « Poser dans un dépôt »
 * du skill) : les `paths:`, la commande de contrôle et le fichier des déclarations. Une marque inconnue lève.
 */
export const PATHS_DOCUMENTATION_SEULE = ['scripts/check.mjs', 'scripts/chemins-documentation.json', '.husky/pre-push', 'package.json', '.circleci/config.yml', '.github/workflows/ci.yml', 'scripts/verify/**'];
export function remplirFicheDocumentationSeule(texte) {
  const rempli = texte.replace(/\{\{([^}]+)\}\}/g, (m, marque) => {
    if (marque.startsWith('les chemins ')) return PATHS_DOCUMENTATION_SEULE.map((c, i) => `${i ? '  ' : ''}- "${c}"`).join('\n');
    if (marque === 'la commande de contrôle') return '`scripts/check.mjs`';
    if (marque === 'le fichier des déclarations') return '`scripts/chemins-documentation.json`';
    throw new Error(`fiche documentation-seule : marque inconnue ${m}`);
  });
  return rempli;
}
export const CONFIG_ACTIONS = '.github/workflows/ci.yml';
const FRAGMENTS_SOCLE_TESTS = 'skills/monorepo/socle-tests/references/circleci';
const FRAGMENTS_SOCLE_TESTS_ACTIONS = 'skills/monorepo/socle-tests/references/actions';

/**
 * La CI choisie à la pose (socle de la chaîne, étape 6) : ses fichiers, ceux du socle de la chaîne et le workflow de
 * mutation de `socle-tests` sous Actions, et les gates (avec leurs bancs) qui ne valent que pour elle. Un projet n'en
 * porte qu'une : `circleci-durcie.test.mjs`, `actions-durcie.test.mjs` et `pr-titre.test.mjs` lisent la config posée.
 * Sous CircleCI, le workflow `relancer-circleci.yml` (P-79) n'est pas une CI : il relance CircleCI à la sortie du
 * brouillon. `actions-durcie` le lit : ce gate est posé avec les deux CI.
 */
export const CI = Object.freeze({
  circleci: {
    fichiers: [
      ['skills/chaine/socle-chaine-de-production/references/circleci/config.yml', CONFIG_CIRCLECI],
      ['skills/chaine/socle-chaine-de-production/references/ci/relancer-circleci.yml', '.github/workflows/relancer-circleci.yml'],
    ],
    gates: ['circleci-durcie', 'circleci-valider'],
    // Le script de `package.json` et l'étape de `scripts/check.mjs` (juste avant `check:actions`) propres à cette CI.
    check: {
      nom: 'check:circleci',
      commande: 'node scripts/verify/circleci-valider.mjs',
      message: '.circleci/config.yml n’est pas durcie ou CircleCI la refuse : le message nomme la ligne.',
    },
  },
  actions: {
    fichiers: [
      ['skills/chaine/socle-chaine-de-production/references/ci/ci.yml', CONFIG_ACTIONS],
      ['skills/chaine/socle-chaine-de-production/references/ci/pr-titre.yml', '.github/workflows/pr-titre.yml'],
    ],
    gates: [],
    check: null,
  },
});

/** Une étape de `scripts/check.mjs`, au format du gabarit de `socle-monorepo`. */
export const etapeDeCheck = (nom, cmd, msg) => `  [\n    "${nom}",\n    "${cmd}",\n    "${msg}",\n  ],\n`;

/** Un fichier de `scripts/verify/` (gate ou banc) propre à une autre CI que `ci` : il n'est pas posé. */
export const horsDeLaCi = (nom, ci) => Object.entries(CI).some(([autre, { gates }]) => autre !== ci && gates.some((g) => nom.startsWith(`${g}.`)));

/**
 * La config CircleCI du socle de la chaîne, avec ce que `socle-tests` y insère à la pose (son étape 2, point 4 ; A-34 de
 * la spec « CI CircleCI ») : chaque fragment de `references/circleci/` juste avant son marqueur `# socle-tests:<lieu>`,
 * qui reste en place ; le `- checkout` de `test-db` devient `checkout: method: full` (la couverture du diff lit
 * l'historique). Sans `apps/api/` (`api: false`), ni le job `mutation`, ni son workflow (marqueur `workflows`). Un marqueur absent (la ligne exacte, sans rien d'autre que son retrait), ou un `test-db` sans
 * `- checkout`, lève : la pose s'arrête. Une config en CRLF est rendue en CRLF ; un fragment en CRLF ou sans fin de
 * ligne entre en LF, une fin de ligne et une seule. `lireFragment` (par défaut, le fichier du skill) sert aux bancs.
 */
export function insererSocleTests(config, { api = true, lireFragment = (f) => readFileSync(join(RACINE, FRAGMENTS_SOCLE_TESTS, f), 'utf8') } = {}) {
  const lire = (f) => lireFragment(f).replace(/\r\n?/g, '\n').replace(/\n*$/, '\n');
  const crlf = config.includes('\r\n');
  const avant = (texte, lieu, fragment) => {
    const m = new RegExp(`^ *# socle-tests:${lieu}$`, 'm').exec(texte);
    if (!m) throw new Error(`${CONFIG_CIRCLECI} : marqueur « # socle-tests:${lieu} » absent`);
    return texte.slice(0, m.index) + fragment + texte.slice(m.index);
  };
  let t = config.replace(/\r\n?/g, '\n');
  const debut = t.indexOf('\n  test-db:\n');
  const fin = t.indexOf('# socle-tests:test-db-apres', debut);
  const job = debut < 0 || fin < 0 ? '' : t.slice(debut, fin);
  if (!job.includes('\n      - checkout\n')) throw new Error(`${CONFIG_CIRCLECI} : le job test-db n'a pas de « - checkout » avant son marqueur`);
  t = t.slice(0, debut) + job.replace('\n      - checkout\n', '\n      - checkout:\n          method: full\n') + t.slice(fin);
  t = avant(t, 'test-db-apres', lire('test-db-apres.yml'));
  t = avant(t, 'qualite-apres', lire('qualite-apres.yml'));
  if (api) {
    t = avant(t, 'jobs', `${lire('mutation.yml')}\n`);
    t = avant(t, 'workflows', lire('workflows.yml'));
  }
  return crlf ? t.replace(/\n/g, '\r\n') : t;
}

/**
 * Le workflow `ci.yml` du socle de la chaîne, avec ce que `socle-tests` y insère sous GitHub Actions (son étape 2, point
 * 4) : la couverture du diff au marqueur `test-db-apres`, le rapport de preuves à `qualite-apres`, chacun juste avant son
 * marqueur, qui reste en place. Le workflow de mutation est un fichier à part (`.github/workflows/mutation.yml`). Mêmes
 * règles de lecture que `insererSocleTests` : un marqueur absent lève, CRLF rendu en CRLF.
 */
export function insererSocleTestsActions(workflow, { lireFragment = (f) => readFileSync(join(RACINE, FRAGMENTS_SOCLE_TESTS_ACTIONS, f), 'utf8') } = {}) {
  const lire = (f) => lireFragment(f).replace(/\r\n?/g, '\n').replace(/\n*$/, '\n');
  const crlf = workflow.includes('\r\n');
  const avant = (texte, lieu, fragment) => {
    const m = new RegExp(`^ *# socle-tests:${lieu}$`, 'm').exec(texte);
    if (!m) throw new Error(`${CONFIG_ACTIONS} : marqueur « # socle-tests:${lieu} » absent`);
    return texte.slice(0, m.index) + fragment + texte.slice(m.index);
  };
  let t = workflow.replace(/\r\n?/g, '\n');
  t = avant(t, 'test-db-apres', lire('test-db-apres.yml'));
  t = avant(t, 'qualite-apres', lire('qualite-apres.yml'));
  return crlf ? t.replace(/\n/g, '\r\n') : t;
}

/**
 * Pose le projet jouet sous `projet` (un dossier vide) au régime `regime` (8 ou 7). Rend `{ bancs, fautes }` : les bancs
 * posés (chemins du projet) et les fautes de la pose (banc sans place connue, fichier posé deux fois).
 */
export function poserLeSocle(projet, { regime, ci = 'circleci' }) {
  if (!CI[ci]) throw new Error(`CI ${ci} : circleci ou actions`);
  const fautes = [];
  const poses = new Map();
  const poser = (source, destination) => {
    if (poses.has(destination)) return fautes.push(`${destination} posé deux fois : ${poses.get(destination)} et ${source}`);
    poses.set(destination, source);
    mkdirSync(join(projet, destination, '..'), { recursive: true });
    copyFileSync(join(RACINE, source), join(projet, destination));
    if (/\.sh$|pre-(commit|push)$/.test(destination)) chmodSync(join(projet, destination), 0o755);
  };
  const poserLeDossier = (dossier, vers) => {
    for (const nom of readdirSync(join(RACINE, dossier)).sort())
      if (statSync(join(RACINE, dossier, nom)).isFile() && !horsDeLaCi(nom, ci)) poser(`${dossier}/${nom}`, `${vers}/${nom}`);
  };
  const bancs = [];
  const dossiers = new Map();
  for (const { banc, dossier } of bancsDesReferences()) {
    const vers = destinationDuDossier(dossier);
    if (vers === null) {
      fautes.push(`${banc} : banc sous references/ sans place dans un projet (agent/ ou scripts/<dossier>/) : le poser, ou le ranger hors de references/`);
      continue;
    }
    dossiers.set(dossier, vers);
    if (!horsDeLaCi(banc.split('/').pop(), ci)) bancs.push(`${vers}/${banc.split('/').pop()}`);
  }
  for (const [dossier, vers] of dossiers) poserLeDossier(dossier, vers);
  for (const [dossier, vers] of VOISINS_PAR_DOSSIER) poserLeDossier(dossier, vers);
  for (const [source, destination] of VOISINS) poser(source, destination);
  // La seule CI choisie, et `socle-tests` qui y insère ses étapes ; le jouet a `apps/api/` (les gabarits Stryker, ci-dessus).
  for (const [source, destination] of CI[ci].fichiers) poser(source, destination);
  if (ci === 'circleci') writeFileSync(join(projet, CONFIG_CIRCLECI), insererSocleTests(readFileSync(join(projet, CONFIG_CIRCLECI), 'utf8')));
  else {
    writeFileSync(join(projet, CONFIG_ACTIONS), insererSocleTestsActions(readFileSync(join(projet, CONFIG_ACTIONS), 'utf8')));
    poser(`${FRAGMENTS_SOCLE_TESTS_ACTIONS}/mutation.yml`, '.github/workflows/mutation.yml');
  }

  declarerLesBancs(projet);

  const contrat = JSON.parse(readFileSync(join(RACINE, CONTRAT), 'utf8'));
  if (regime === 8) contrat.relecture.depuis = '2026-11-22T00:00:00Z';
  else if (regime === 7) delete contrat.relecture;
  else throw new Error(`régime ${regime} : 8 ou 7`);
  mkdirSync(join(projet, '.claude'), { recursive: true });
  writeFileSync(join(projet, '.claude/chaine.json'), `${JSON.stringify(contrat, null, 2)}\n`);
  writeFileSync(join(projet, 'scripts/docs/index-generes.json'), readFileSync(join(RACINE, INDEX), 'utf8').replaceAll('{{SCOPE}}', 'jouet').replaceAll('{{PROJET}}', 'jouet'));
  writeFileSync(join(projet, 'package.json'), '{ "name": "jouet", "private": true, "type": "module" }\n');
  // Comme un projet, le jouet a ses dépendances à sa racine (`pnpm install`) : un banc posé y résout `typescript`
  // (`tests-creux.test.mjs`), jamais par un `NODE_PATH` ou un dossier parent du poste. Un lien vers celles du plugin,
  // hors de l'index du jouet.
  writeFileSync(join(projet, '.gitignore'), '/node_modules\n');
  symlinkSync(join(RACINE, 'node_modules'), join(projet, 'node_modules'), 'dir');

  const env = { ...environnementDeBanc(), GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' };
  const git = (...args) => execFileSync('git', args, { cwd: projet, env, stdio: 'ignore' });
  git('init', '-q', '-b', 'main');
  git('add', '-A');
  git('-c', 'user.email=jouet@example.org', '-c', 'user.name=jouet', 'commit', '-q', '-m', 'chore: pose du socle');
  return { bancs: bancs.sort(), fautes };
}

/**
 * Joue `node <args>` dans son propre groupe de processus et rend `{ status, signal, stdout, stderr, tue }`, les deux sorties
 * lues à part (le garde lit le TAP sur la sortie standard seule : `lancer` de `tranches.mjs` les fond). À `borne`, tout le
 * groupe est tué (`SIGKILL`), petits-enfants compris, et la promesse se résout sur `exit`, flux détruits : un petit-enfant qui
 * tient le tube ne la retient pas. Sans kill, elle se résout sur `close`. Un échec de lancement rend aussi un résultat
 * (`status` et `signal` nuls), sans lever ni pendre. Limite : un petit-enfant qui sort lui-même du groupe survit au kill.
 */
export function jouerEnGroupe(args, { cwd, env, borne }) {
  return new Promise((fin) => {
    const enfant = spawn(process.execPath, args, { cwd, env, detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
    let stdout = '';
    let stderr = '';
    let tue = false;
    let rendu = false;
    const rendre = (status, signal) => {
      if (rendu) return;
      rendu = true;
      clearTimeout(minuterie);
      fin({ status, signal, stdout, stderr, tue });
    };
    enfant.stdout?.on('data', (d) => (stdout += d));
    enfant.stderr?.on('data', (d) => (stderr += d));
    const minuterie = setTimeout(() => {
      tue = true;
      try {
        process.kill(-enfant.pid, 'SIGKILL');
      } catch {
        // Le groupe est déjà mort (ESRCH) ou le kill échoue : jamais de levée, `tue` dit que le kill a été tenté.
      }
    }, borne);
    enfant.on('exit', (status, signal) => {
      if (!tue) return;
      enfant.stdout.destroy();
      enfant.stderr.destroy();
      rendre(status, signal);
    });
    enfant.on('close', (status, signal) => rendre(status, signal));
    enfant.on('error', () => rendre(null, null));
  });
}

// Pose, sous `projet` (un dossier vide), un dépôt « chaîne seule » : `socle-monorepo` sans aucun service (ni api, ni web,
// ni mobile, ni tests ; mono-tenant, sans rôles, sans Anchorpost sauf l'option `{ anchorpost: true }`), puis `socle-chaine-de-production` (avec `tickets
// poser`, `revue-adversariale poser`, l'étape 0 de `fusionner`, `sujet poser`, l'étape 0 de `relecture`), sans graphify
// ni skills Matt Pocock (le repli de l'étape 4 : `references/agents/*`). Portée de l'annexe du ticket 91
// (`poser-chaine-seule.mjs`, A-261) sans en changer les gestes. Elle recopie les SKILL.md à la main : rien ne la tient
// alignée sur eux ; un geste qu'ils écrivent en prose et qu'elle ne suit pas lui échappe.
// Ne commite rien et n'installe rien : `git init`, les dépendances et `git add -A` sont joués par l'appelant.
// Branches des gabarits (`socle-monorepo`, étape 1) : garder A (mono-tenant, sans rôles), retirer B avec ses marqueurs,
// retirer les marqueurs de A. Un marqueur retiré emporte la ligne vide qui le suit seulement si une ligne vide le précède :
// sinon deux lignes vides resteraient (Prettier les refuse), ou deux paragraphes se colleraient (ticket 126, décision 5).
// Le lookbehind ne consomme rien : deux marqueurs voisins se lisent chacun sur le texte d'origine.
// Le jouet est mono-tenant ; `roles` nomme la branche des rôles à garder : `A` (sans rôles) ou `B` (avec).
export function trancher(texte, { roles = 'A' } = {}) {
  const otees = `(TENANT-B|ROLES-${roles === 'A' ? 'B' : 'A'})`;
  const gardees = `(?:TENANT-A|ROLES-${roles})`;
  const bloc = `^<!-- ══ ${otees} ══ -->\\n[\\s\\S]*?^<!-- ══ \\/\\1 ══ -->\\n`;
  const marqueur = `^<!-- ══ \\/?${gardees} ══ -->\\n`;
  return texte
    .replace(new RegExp(`(?<=\\n\\n)${bloc}\\n`, 'gm'), '')
    .replace(new RegExp(bloc, 'gm'), '')
    .replace(new RegExp(`(?<=\\n\\n)${marqueur}\\n`, 'gm'), '')
    .replace(new RegExp(marqueur, 'gm'), '');
}

// Le geste d'insertion des skills (`socle-monorepo`, étape 1 ; `socle-chaine-de-production`, étape 2.3) : le fragment
// `dossier/fragment`, passé par `substituer`, s'écrit juste au-dessus de `marqueur` dans `projet/fichier`, ou en fin de
// fichier quand `marqueur` est `null`. Un fragment qui finit par une ligne vide la garde (un bloc de code ne touche pas le
// marqueur) ; les autres finissent par une seule fin de ligne (une ligne de table reste collée au marqueur).
export function inserer(projet, fichier, marqueur, dossier, fragment, substituer = (t) => t) {
  const p = join(projet, fichier);
  const t = readFileSync(p, 'utf8');
  const f = substituer(readFileSync(join(dossier, fragment), 'utf8'));
  if (marqueur === null) {
    writeFileSync(p, `${t.replace(/\n*$/, '\n\n')}${f}`);
    return;
  }
  if (!t.includes(marqueur)) throw new Error(`${fichier} : ${marqueur} absent`);
  const corps = f.replace(/\n*$/, /\n\n$/.test(f) ? '\n\n' : '\n');
  writeFileSync(p, t.replace(marqueur, () => `${corps}${marqueur}`));
}

/**
 * Les gestes d'insertion des skills dans `scripts/check.mjs`, `.husky/pre-push` et `scripts/chemins-documentation.json`, en
 * fonctions pures. Chacune lit des fins de ligne CRLF comme LF et rend du LF ; un point d'insertion absent lève, jamais un
 * texte rendu tel quel en silence.
 */
const enLf = (texte) => texte.replace(/\r\n?/g, '\n');
/** L'étape `[nom, commande, conseil]` de `check.mjs`, juste avant l'étape `avant` ou juste après l'étape `apres`. */
export function insererEtape(texte, [nom, commande, conseil], { avant, apres }) {
  const t = enLf(texte);
  const etape = `  [\n    ${JSON.stringify(nom)},\n    ${JSON.stringify(commande)},\n    ${JSON.stringify(conseil)},\n  ],\n`;
  const cible = avant ?? apres;
  const nomEchappe = JSON.stringify(cible).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // L'entrée entière : du crochet ouvrant de l'étape au `  ],` qui la ferme, crochets du conseil compris.
  const re = new RegExp(`^ {2}\\[\\n {4}${nomEchappe},\\n[\\s\\S]*?\\n {2}\\],\\n`, 'm');
  const m = re.exec(t);
  if (!m) throw new Error(`scripts/check.mjs : étape « ${cible} » introuvable`);
  const i = avant ? m.index : m.index + m[0].length;
  return `${t.slice(0, i)}${etape}${t.slice(i)}`;
}
/** Les contrôles `noms` ajoutés en fin de pre-push, chacun lancé selon sa déclaration (la liste `$CONTROLES` du hook). */
export function ajouterAuPrePush(texte, noms) {
  const t = enLf(texte);
  if (!/^CONTROLES='\*'$/m.test(t)) throw new Error('.husky/pre-push : la liste CONTROLES du diff de documentation seule est absente');
  const selon = (nom) => `if [ "$CONTROLES" = '*' ] || printf '%s\\n' "$CONTROLES" | grep -qx '${nom}'; then\n  pnpm run ${nom} --base-auto\nfi\n`;
  return `${t.replace(/\n*$/, '\n')}${noms.map(selon).join('')}`;
}
/** `controles` réécrits dans le texte de `chemins-documentation.json`, une déclaration par ligne, `horsDocumentation` dépliée (Prettier). */
const RE_CONTROLES = /^ {2}"controles": \[\n[\s\S]*?\n {2}\]/m;
function ecrireControles(texte, controles) {
  const liste = (v) => `[${v.map((x) => JSON.stringify(x)).join(', ')}]`;
  const depliee = (v) => (!Array.isArray(v) ? JSON.stringify(v) : v.length ? `[\n${v.map((x) => `        ${JSON.stringify(x)}`).join(',\n')}\n      ]` : '[]');
  const ligne = ({ nom, lit, horsDocumentation }) =>
    horsDocumentation !== undefined
      ? `    {\n      "nom": ${JSON.stringify(nom)},\n      "lit": ${liste(lit)},\n      "horsDocumentation": ${depliee(horsDocumentation)}\n    }`
      : `    { "nom": ${JSON.stringify(nom)}, "lit": ${liste(lit)} }`;
  return texte.replace(RE_CONTROLES, () => `  "controles": [\n${controles.map(ligne).join(',\n')}\n  ]`);
}
/**
 * Chaque `[nom, lit]` entre dans `controles` de `chemins-documentation.json`, ou y remplace la déclaration du même nom,
 * et chaque nom de `retires` en sort (un contrôle retiré du dépôt) ; une déclaration nouvelle entre juste avant celle
 * de `avant` quand elle existe, sinon à la fin ; une déclaration par ligne comme le gabarit
 * (Prettier) ; le reste du fichier ne change pas.
 */
export function declarerDans(texte, declarations, retires = [], { avant } = {}) {
  const t = enLf(texte);
  if (!RE_CONTROLES.test(t)) throw new Error('scripts/chemins-documentation.json : clé « controles » introuvable');
  const controles = JSON.parse(t).controles.filter((c) => !retires.includes(c.nom));
  for (const [nom, lit] of declarations) {
    const i = controles.findIndex((c) => c.nom === nom);
    const j = avant === undefined ? -1 : controles.findIndex((c) => c.nom === avant);
    if (i !== -1) controles[i] = { ...controles[i], lit };
    else if (j !== -1) controles.splice(j, 0, { nom, lit });
    else controles.push({ nom, lit });
  }
  return ecrireControles(t, controles);
}

/**
 * L'entrée `check:bancs` de `scripts/chemins-documentation.json` sous `projet` : aucune documentation lue, et la liste
 * `horsDocumentation` des chemins que lisent les tests des scripts installés (skill `documentation-seule`), écrite ici et
 * nulle part ailleurs dans le code. Le gabarit de la liste est copié d'abord s'il manque.
 */
export function declarerLesBancs(projet) {
  const f = join(projet, 'scripts/chemins-documentation.json');
  if (!existsSync(f)) {
    mkdirSync(dirname(f), { recursive: true });
    copyFileSync(join(RACINE, 'skills/monorepo/documentation-seule/references/chemins-documentation.json'), f);
  }
  const horsDocumentation = ['scripts/', '.github/', '.circleci/', '.husky/', '.claude/chaine.json', '.gitattributes', 'commitlint.config.mjs', 'package.json', 'pnpm-lock.yaml', '*/package.json', '*/pnpm-lock.yaml', '.nvmrc', 'apps/api/stryker.config.mjs', 'apps/api/stryker.regles.config.mjs'];
  const texte = declarerDans(readFileSync(f, 'utf8'), [['check:bancs', []]]);
  const controles = JSON.parse(texte).controles.map((c) => (c.nom === 'check:bancs' ? { ...c, horsDocumentation } : c));
  writeFileSync(f, ecrireControles(texte, controles));
}

const DATE = '2026-11-23';
const ADR = { REGISTRE: 5, CHAINE: 6, SUJET: 7, RECETTE: 8, RELECTURE: 9, CI: 10, ANCHORPOST: 11 };

// Les gestes de copie communs aux deux poses : `poser`, `poserDossier`, `declarer`, `substituer`, et la liste `poses`.
function outilsDePose(projet, { roles = 'A' } = {}) {
  const VALEURS = {
    PROJET: 'jouet', PROJET_SNAKE: 'jouet', SCOPE: 'jouet', TITRE: 'Jouet', DESCRIPTION: 'Dépôt jouet posé en chaîne seule.',
    LANGUE: 'français', DATE, DEPUIS: '2026-11-23T00:00:00Z',
    ADR_REGISTRE: `ADR_ALL_ARC-${ADR.REGISTRE}`,
    ADR_CHAINE: `ADR_ALL_ARC-${ADR.CHAINE}`, ADR_SUJET: `ADR_ALL_ARC-${ADR.SUJET}`, ADR_RELECTURE: `ADR_ALL_ARC-${ADR.RELECTURE}`,
  };
  const poses = [];
  const substituer = (texte, n) =>
    texte.replace(/\{\{([A-Z_]+)\}\}/g, (m, k) => (k === 'N' && n !== undefined ? String(n) : VALEURS[k] ?? m));
  const binaire = (f) => /\.(png|jpg|woff2?)$/.test(f);
  function poser(source, destination, { n } = {}) {
    const d = join(projet, destination);
    mkdirSync(dirname(d), { recursive: true });
    // Les scripts et les gabarits de tickets se posent tels quels (leurs placeholders sont des données), hors de la liste
    // des index générés, un gabarit (socle de la chaîne, étape 2.3).
    const tel = destination.replace(/^\.\//, '');
    if (binaire(source) || (/^(scripts|docs\/agents\/gabarits)\//.test(tel) && tel !== 'scripts/docs/index-generes.json')) copyFileSync(source, d);
    else writeFileSync(d, trancher(substituer(readFileSync(source, 'utf8'), n), { roles }));
    if (/\.sh$/.test(d) || d.includes('/.husky/')) chmodSync(d, 0o755);
    poses.push(destination);
  }
  function poserDossier(source, destination, filtre = () => true) {
    for (const e of readdirSync(source, { withFileTypes: true })) {
      const s = join(source, e.name);
      if (e.isDirectory()) poserDossier(s, join(destination, e.name), filtre);
      else if (filtre(e.name, s)) poser(s, join(destination, e.name));
    }
  }

  // Le geste « insère aussi sa déclaration » (skill `documentation-seule`), par `declarerDans`.
  function declarer(...declarations) {
    const f = join(projet, 'scripts/chemins-documentation.json');
    writeFileSync(f, declarerDans(readFileSync(f, 'utf8'), declarations));
  }

  return { poses, substituer, poser, poserDossier, declarer };
}

/** Les fichiers posés sous `projet` où reste un placeholder `{{…}}`. */
function placeholdersRestants(projet) {
  const restes = [];
  const parcourir = (d) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const p = join(d, e.name);
      // Une pose rejouée sur un jouet déjà en git : ni son dépôt, ni son lien vers les dépendances ne sont posés.
      if (e.name === '.git' || e.name === 'node_modules') continue;
      if (e.isDirectory()) parcourir(p);
      else if ((!/^(scripts|docs\/agents\/gabarits)\//.test(relative(projet, p)) || relative(projet, p) === 'scripts/docs/index-generes.json') && /\{\{[A-Z_]+\}\}/.test(readFileSync(p, 'utf8'))) restes.push(relative(projet, p));
    }
  };
  parcourir(projet);
  return restes;
}

// Pose, sous `projet` (un dossier vide), la racine seule de `socle-monorepo`, sans aucun service (étapes 2, 4 et 6).
// Même retour que `poserLaChaineSeule`, qui l'appelle. `roles` : la branche des rôles à garder (`trancher`).
export function poserLaRacineSeule(projet, { roles = 'A', outils = outilsDePose(projet, { roles }) } = {}) {
  const { poses, poser, poserDossier } = outils;
  const M = join(RACINE, 'skills/monorepo/socle-monorepo/references');
  const S = join(RACINE, 'skills/chaine');

  // socle-monorepo, étape 2 (TABLE-RACINE.md).
  mkdirSync(projet, { recursive: true });
  poserDossier(join(M, 'racine'), '.', (nom) => nom !== 'gitignore');
  poser(join(M, 'racine/gitignore'), '.gitignore');
  poserDossier(join(M, 'husky'), '.husky');
  poserDossier(join(M, 'methode'), 'docs/methode');
  poserDossier(join(M, 'scripts/verify'), 'scripts/verify');
  poserDossier(join(M, 'scripts/docs'), 'scripts/docs');
  // La fiche (ci-dessus, `racine/.claude/rules/`), le contrôle et le hook de la documentation, tirés du skill `documenter`.
  poserDossier(join(S, 'documenter/references/scripts/verify'), 'scripts/verify');
  poserDossier(join(S, 'documenter/references/scripts/agent'), 'scripts/agent');
  // Le module, les déclarations et la fiche du diff de documentation seule, tirés du skill `documentation-seule`.
  {
    const D = join(RACINE, 'skills/monorepo/documentation-seule/references');
    poserDossier(join(D, 'scripts/verify'), 'scripts/verify');
    poser(join(D, 'chemins-documentation.json'), 'scripts/chemins-documentation.json');
    mkdirSync(join(projet, '.claude/rules'), { recursive: true });
    writeFileSync(join(projet, '.claude/rules/documentation-seule.md'), remplirFicheDocumentationSeule(readFileSync(join(D, 'documentation-seule.md'), 'utf8')));
    poses.push('.claude/rules/documentation-seule.md');
  }
  poser(join(M, 'adr/ADR_ALL_ARC-1-identifiants-types-et-contextes.md'), 'docs/adr/ADR_ALL_ARC-1-identifiants-types-et-contextes.md');
  poser(join(M, 'adr/ADR_ALL_ARC-4-langue-des-identifiants-de-code.md'), 'docs/adr/ADR_ALL_ARC-4-langue-des-identifiants-de-code.md');
  poser(join(M, 'adr/ADR_ALL_ARC-N-registre-un-fichier-par-regle.md'), `docs/adr/ADR_ALL_ARC-${ADR.REGISTRE}-registre-un-fichier-par-regle.md`, { n: ADR.REGISTRE });
  poser(join(M, 'sources/README.md'), 'docs/sources/README.md');
  // Étape 4, le repli : references/agents/* vers docs/agents/.
  poserDossier(join(M, 'agents'), 'docs/agents');
  // Étape 6 : les tickets de la racine sans `api` (01, 07, 09 ; 02, 03 et 08 portent sur le code de l'API).
  for (const f of readdirSync(join(M, 'tickets'))) {
    const n = Number(f.split('-')[0]);
    if (![1, 7, 9].includes(n)) continue;
    poser(join(M, 'tickets', f), `docs/features/socle/all/issues/SPEC_ALL_SOC-1-socle.${String(n).padStart(2, '0')}.issue.md`);
  }
  writeFileSync(
    join(projet, 'docs/features/socle/all/SPEC_ALL_SOC-1-socle.spec.md'),
    [
      '# SPEC_ALL_SOC-1 — Socle du dépôt',
      '',
      "## Ce qu'on construit",
      '',
      'La racine du monorepo et la chaîne de production, sans aucun service.',
      '',
      '## Tickets',
      '',
      'SPEC_ALL_SOC-1.01, SPEC_ALL_SOC-1.07 et SPEC_ALL_SOC-1.09.',
      '',
    ].join('\n'),
  );
  return { poses, restes: placeholdersRestants(projet) };
}

// Rend `{ poses, restes }` : les fichiers posés (chemins du projet) et ceux où reste un placeholder `{{…}}`.
// Option `anchorpost` : y ajoute ce que disent les étapes 3 à 5 de `skills/chaine/anchorpost/SKILL.md` (le manifeste, un
// bouchon de l'index, le gate relais, la fiche d'écriture, le routage, la recette de l'administrateur, l'ADR) ; la CLI n'est pas
// installée, l'index est un bouchon. Option `tests` : y ajoute les gestes d'insertion de l'étape 3 de
// `skills/monorepo/socle-tests/SKILL.md` (ses gates, leurs scripts, leurs étapes et leurs lignes du pre-push, leurs
// déclarations), sans service ni dépendance : le jouet n'a pas d'API.
// Chaque étape insérée dans `scripts/check.mjs` et chaque contrôle ajouté au pre-push reçoit sa déclaration dans
// `scripts/chemins-documentation.json` (`declarer`, skill `documentation-seule`), comme le disent les SKILL.md.
export function poserLaChaineSeule(projet, { anchorpost = false, tests = false, ci = 'circleci' } = {}) {
  if (!CI[ci]) throw new Error(`CI ${ci} : circleci ou actions`);
  const C = join(RACINE, 'skills/chaine/socle-chaine-de-production/references');
  const T = join(RACINE, 'skills/chaine/tickets/references');
  const S = join(RACINE, 'skills/chaine');
  const outils = outilsDePose(projet);
  const { poses, substituer, poser, poserDossier, declarer } = outils;
  poserLaRacineSeule(projet, { outils });

  // socle-chaine-de-production, étape 2.
  // 2.1 tickets poser.
  poserDossier(join(T, 'scripts/docs'), 'scripts/docs');
  poserDossier(join(T, 'scripts/verify'), 'scripts/verify');
  poser(join(T, 'agents/issue-tracker.md'), 'docs/agents/issue-tracker.md');
  poser(join(T, 'agents/triage-labels.md'), 'docs/agents/triage-labels.md');
  poserDossier(join(T, 'gabarits'), 'docs/agents/gabarits');
  // revue-adversariale poser.
  poserDossier(join(S, 'revue-adversariale/scripts'), 'scripts/chaine');
  {
    const criteres = readFileSync(join(S, 'revue-adversariale/references/criteres-socle.md'), 'utf8');
    // S3 (mono-tenant) et S13 (pas de second client) retirés : chaque critère court jusqu'au suivant.
    const sans = criteres.replace(/^S(3|13) [\s\S]*?(?=^S\d+ |^## )/gm, '');
    mkdirSync(join(projet, 'docs/agents'), { recursive: true });
    writeFileSync(join(projet, 'docs/agents/criteres-revue.md'), sans);
    poses.push('docs/agents/criteres-revue.md');
  }
  // fusionner, étape 0 ; sujet poser ; relecture, étape 0 (contexte-ticket de revue-de-ticket).
  poserDossier(join(S, 'fusionner/scripts'), 'scripts/chaine');
  poserDossier(join(S, 'sujet/scripts'), 'scripts/chaine');
  poserDossier(join(S, 'revue-de-ticket/scripts'), 'scripts/chaine');
  // 2.2 le contrat : les chemins sensibles du gabarit seuls, 6 filles, pas de base (clé migrations retirée).
  {
    const contrat = JSON.parse(substituer(readFileSync(join(C, 'chaine.json'), 'utf8')));
    delete contrat.migrations;
    writeFileSync(join(projet, '.claude/chaine.json'), `${JSON.stringify(contrat, null, 2)}\n`);
    poses.push('.claude/chaine.json');
  }
  // 2.3 à 2.11.
  poser(join(C, 'index-generes.json'), 'scripts/docs/index-generes.json');
  // 2.3 bis : le pilote de fusion des index générés, son banc, `.gitattributes` (`ecrire`) et le hook post-merge.
  poserDossier(join(C, 'scripts/docs'), 'scripts/docs');
  poser(join(C, 'husky/post-merge'), '.husky/post-merge');
  {
    // `ecrire` sans dépôt git : les fonctions du script, jouées par un node enfant (cette pose est synchrone).
    const f = join(projet, '.gitattributes');
    const ecrit = execFileSync(process.execPath, ['--input-type=module', '-e', `const m = await import(${JSON.stringify(new URL(`file://${join(projet, 'scripts/docs/index-fusion.mjs')}`).href)}); const fs = await import('node:fs'); const a = fs.existsSync(process.argv[1]) ? fs.readFileSync(process.argv[1], 'utf8') : ''; process.stdout.write(m.attributsEcrits(a, m.indexACommande(fs.readFileSync(process.argv[2], 'utf8'))));`, f, join(projet, 'scripts/docs/index-generes.json')], { encoding: 'utf8' });
    writeFileSync(f, ecrit);
    poses.push('.gitattributes');
  }
  poserDossier(join(C, 'agent'), 'scripts/agent');
  {
    const settings = JSON.parse(readFileSync(join(projet, '.claude/settings.json'), 'utf8'));
    const fragment = JSON.parse(readFileSync(join(C, 'settings-hooks.json'), 'utf8')).hooks;
    settings.hooks ??= {};
    for (const [k, v] of Object.entries(fragment)) settings.hooks[k] = [...(settings.hooks[k] ?? []), ...v];
    writeFileSync(join(projet, '.claude/settings.json'), `${JSON.stringify(settings, null, 2)}\n`);
  }
  poserDossier(join(C, 'scripts/verify'), 'scripts/verify', (nom) => !horsDeLaCi(nom, ci));
  for (const f of ['pr-titre.mjs', 'pr-titre.test.mjs', 'develop.sh']) poser(join(C, 'scripts/github', f), `scripts/github/${f}`);
  poser(join(C, 'labels.sh'), 'scripts/github/labels.sh');
  poserDossier(join(C, 'scripts/ci'), 'scripts/ci');
  // Étape 6 : la seule CI choisie, et la fiche du périmètre.
  for (const [source, destination] of CI[ci].fichiers) poser(join(RACINE, source), destination);
  poser(join(C, 'rules/perimetre-ci.md'), '.claude/rules/perimetre-ci.md');
  poser(join(C, 'docs-agents/chaine-de-production.md'), 'docs/agents/chaine-de-production.md');
  poser(join(C, 'docs-agents/pieges.md'), 'docs/agents/pieges.md');
  for (const [cle, slug] of [['CHAINE', 'chaine-de-production'], ['SUJET', 'branches-de-sujet'], ['RECETTE', 'recette-humaine'], ['RELECTURE', 'relecture-independante'], ['CI', 'ci-sur-circleci']])
    poser(join(C, `adr/ADR_ALL_ARC-N-${slug}.md`), `docs/adr/ADR_ALL_ARC-${ADR[cle]}-${slug}.md`, { n: ADR[cle] });
  {
    const fragments = join(C, 'fragments');
    inserer(projet, 'CLAUDE.md', '<!-- socle:routing -->', fragments, 'claude-md-routing.md', substituer);
    inserer(projet, 'CLAUDE.md', null, fragments, 'claude-md-fusion.md', substituer);
    inserer(projet, 'README.md', '<!-- socle:commandes -->', fragments, 'readme-commandes.md', substituer);
    inserer(projet, 'README.md', '<!-- socle:ou-vit-quoi -->', fragments, 'readme-ou-vit-quoi.md', substituer);
    inserer(projet, 'README.md', '<!-- socle:prerequis -->', fragments, 'readme-prerequis.md', substituer);
  }
  poser(join(C, 'admin.md'), 'docs/agents/chaine-admin.md');
  // package.json : check:tickets et check:bancs (tickets ; check:bancs avec scripts/ci/ de l'étape 6), check:migrations-ordre (fusionner),
  // check:settings (étape 2.4 bis), check:circleci sous CircleCI, check:actions sous les deux (le workflow de relance de
  // CircleCI, P-79), check:perimetre et check:ci (étape 6) ;
  // scripts/check.mjs : check:tickets puis check:bancs après lint, check:settings après check:contexte, puis le gate de la CI,
  // check:perimetre et check:ci.
  {
    const p = join(projet, 'package.json');
    const pkg = JSON.parse(readFileSync(p, 'utf8'));
    // `tickets` (son étape 1) : le gate des tickets d'un côté, les bancs des scripts de l'autre (A-6 de la spec
    // `documentation-seule`) ; l'étape 6 du socle ajoute `scripts/ci/*.test.mjs` aux bancs.
    // Avant la copie : la ligne du scope et le paquet du calcul des preuves, que `node_modules` du dépôt porte déjà.
    pkg.devDependencies = { ...pkg.devDependencies, '@maj-agency/skills': '^0.1.0' };
    writeFileSync(join(projet, '.npmrc'), '@maj-agency:registry=https://npm.pkg.github.com\n');
    pkg.scripts['check:tickets'] = 'node scripts/verify/tickets.mjs && node scripts/verify/coherence-doc.mjs && maj-preuves --controle && node scripts/docs/poses-du-plugin.mjs --check';
    pkg.scripts['check:bancs'] = 'node scripts/verify/jouer-les-bancs.mjs scripts/docs/*.test.mjs scripts/verify/*.test.mjs scripts/agent/*.test.mjs scripts/chaine/*.test.mjs scripts/ci/*.test.mjs';
    pkg.scripts['check:migrations-ordre'] = 'node scripts/chaine/migrations-ordre.mjs origin/develop HEAD';
    pkg.scripts['check:settings'] = 'node scripts/verify/settings-json.mjs';
    pkg.scripts['check:index-fusion'] = 'node scripts/docs/index-fusion.mjs --check';
    pkg.scripts.prepare = '(husky || true) && node scripts/docs/index-fusion.mjs installer';
    if (CI[ci].check) pkg.scripts[CI[ci].check.nom] = CI[ci].check.commande;
    // Sous CircleCI aussi : le workflow de relance (P-79) est lu par actions-durcie.
    pkg.scripts['check:actions'] = 'node scripts/verify/actions-durcie.mjs';
    pkg.scripts['check:perimetre'] = 'node scripts/ci/perimetre.mjs --verifier';
    pkg.scripts['check:ci'] = 'node scripts/verify/ci.mjs';
    writeFileSync(p, `${JSON.stringify(pkg, null, 2)}\n`);
    const k = join(projet, 'scripts/check.mjs');
    let t = readFileSync(k, 'utf8');
    const etapes = [
      [['check:tickets', 'pnpm check:tickets', 'un ticket, une carte, une spec ou une règle est incohérent : le message nomme le fichier.'], 'check:contexte'],
      [['check:bancs', 'pnpm check:bancs', 'un banc des scripts de la chaîne est rouge : le message nomme le test.'], 'check:contexte'],
      [['check:settings', 'pnpm check:settings', '.claude/settings.json ne tient pas le contrat des hooks : le message dit la ligne.'], 'typecheck'],
      [['check:index-fusion', 'pnpm check:index-fusion', '.gitattributes ne déclare pas le pilote de fusion de chaque index à commande : node scripts/docs/index-fusion.mjs ecrire.'], 'typecheck'],
      ...(CI[ci].check ? [[[CI[ci].check.nom, `pnpm ${CI[ci].check.nom}`, CI[ci].check.message], 'typecheck']] : []),
      [['check:actions', 'pnpm check:actions', 'un workflow de .github/workflows/ n’est pas durci : le message nomme la ligne.'], 'typecheck'],
      [['check:perimetre', 'pnpm check:perimetre', 'un dossier de apps/ ou packages/ n’est classé nulle part dans scripts/ci/jobs.json : le message dit lequel.'], 'typecheck'],
      [['check:ci', 'pnpm check:ci', 'la clé `ci` de .claude/chaine.json, le fichier de CI et le hook pre-push ne disent pas la même chose, ou un réglage changé n’a pas son ADR : le message nomme le réglage.'], 'typecheck'],
    ];
    for (const [etape, avant] of etapes) t = insererEtape(t, etape, { avant });
    writeFileSync(k, t);
    // Les déclarations des étapes de la chaîne (skill `documentation-seule`) : les chemins que leurs scripts ouvrent.
    // `check:tickets` : `docs/` (tickets.mjs, coherence-doc.mjs et maj-preuves lisent les tickets, specs, cartes,
    // règles et fiches sous docs/ ; maj-preuves, tout ticket changé, où qu'il soit), le glossaire (coherence-doc.mjs : GLOSSARY.md, sinon CONTEXT.md) ;
    // poses-du-plugin.mjs n'ouvre aucune documentation (.prettierignore, eslint.config.mjs, le relevé et les scripts posés). `check:ci` cherche dans `docs/adr/`
    // les ADR des écarts. Les autres ne lisent que des scripts ou de la configuration.
    declarer(
      ['check:tickets', ['docs/', '**/*.issue.md', 'GLOSSARY.md', 'CONTEXT.md']],
      ['check:settings', []],
      ['check:index-fusion', []],
      ...(CI[ci].check ? [[CI[ci].check.nom, []]] : []),
      ['check:actions', []],
      ['check:perimetre', []],
      ['check:ci', ['docs/adr/']],
    );
    declarerLesBancs(projet);
  }
  if (tests) {
    // socle-tests, étape 3 : les gates sous scripts/verify/, leurs scripts, l'étape check:tests-creux après lint, la
    // couverture et les preuves au pre-push selon leur déclaration, et les déclarations.
    poserDossier(join(RACINE, 'skills/monorepo/socle-tests/references/scripts/verify'), 'scripts/verify');
    const p = join(projet, 'package.json');
    const pkg = JSON.parse(readFileSync(p, 'utf8'));
    pkg.scripts['check:tests-creux'] = 'node scripts/verify/tests-creux.mjs';
    pkg.scripts['check:coverage'] = 'node scripts/verify/coverage-diff.mjs';
    pkg.scripts['check:preuves'] = 'node scripts/verify/preuves.mjs';
    writeFileSync(p, `${JSON.stringify(pkg, null, 2)}\n`);
    const k = join(projet, 'scripts/check.mjs');
    writeFileSync(k, insererEtape(readFileSync(k, 'utf8'), ['check:tests-creux', 'pnpm check:tests-creux', 'un test creux : le message nomme le fichier et le cas.'], { apres: 'lint' }));
    const h = join(projet, '.husky/pre-push');
    writeFileSync(h, ajouterAuPrePush(readFileSync(h, 'utf8'), ['check:coverage', 'check:preuves']));
    // `check:preuves` lit ce qu'ouvre `anchorpost compare` : sans manifeste, les racines conventionnelles et le manifeste ;
    // le bloc `anchorpost`, plus bas, y ajoute les chemins que le manifeste déclare.
    declarer(
      ['check:tests-creux', []],
      ['check:coverage', []],
      ['check:preuves', ['docs/', 'GLOSSARY.md', 'anchorpost/manifest.json']],
    );
  }
  if (anchorpost) {
    const A = join(S, 'anchorpost/references');
    // Étape 3 : le manifeste, ses placeholders libres remplis ; l'index est un bouchon (la CLI n'est pas installée).
    const LIBRES = {
      'Une phrase pour la MOA : ce que le projet fait, pour qui.': 'Un dépôt jouet.',
      'MOA du projet': 'La MOA',
      'équipe de construction': "L'équipe",
      'Le socle : ce qui vaut pour tout le projet. Facultatif.': 'Le socle.',
    };
    const libre = (texte) => Object.entries(LIBRES).reduce((acc, [k, v]) => acc.replaceAll(`{{${k}}}`, v), texte);
    mkdirSync(join(projet, 'anchorpost'), { recursive: true });
    writeFileSync(join(projet, 'anchorpost/manifest.json'), libre(substituer(readFileSync(join(A, 'manifest.json'), 'utf8'))));
    writeFileSync(join(projet, 'anchorpost/anchorpost.json'), `${JSON.stringify({ schema: '3', rules: [] }, null, 2)}\n`);
    poses.push('anchorpost/manifest.json', 'anchorpost/anchorpost.json');
    // Étape 4 : l'index généré, le gate relais, `chaine.json`, `check.mjs` et `package.json`.
    const indexes = join(projet, 'scripts/docs/index-generes.json');
    const lesIndex = JSON.parse(readFileSync(indexes, 'utf8'));
    lesIndex.index.push({ chemin: 'anchorpost/anchorpost.json', commande: 'pnpm anchorpost:index' });
    writeFileSync(indexes, `${JSON.stringify(lesIndex, null, 2)}\n`);
    poser(join(A, 'scripts/verify/anchorpost.mjs'), 'scripts/verify/anchorpost.mjs');
    const contratChemin = join(projet, '.claude/chaine.json');
    const contrat = JSON.parse(readFileSync(contratChemin, 'utf8'));
    contrat.gatesRapides.push('scripts/verify/anchorpost.mjs');
    contrat.cheminsSensibles.push('anchorpost/manifest.json');
    writeFileSync(contratChemin, `${JSON.stringify(contrat, null, 2)}\n`);
    // Étape 4, point 3 : l'étape check:anchorpost après check:tickets et les bancs, son script, et sa déclaration :
    // les racines conventionnelles des sources (docs/, GLOSSARY.md), les chemins que déclare le manifeste (`documents`,
    // `rules` d'un contexte), et le manifeste.
    const pkgChemin = join(projet, 'package.json');
    const pkg = JSON.parse(readFileSync(pkgChemin, 'utf8'));
    pkg.scripts['check:anchorpost'] = 'anchorpost check';
    writeFileSync(pkgChemin, `${JSON.stringify(pkg, null, 2)}\n`);
    const k = join(projet, 'scripts/check.mjs');
    writeFileSync(k, insererEtape(readFileSync(k, 'utf8'), ['check:anchorpost', 'pnpm check:anchorpost', "la documentation ne tient pas le standard d'Anchorpost : le message nomme le fichier."], { avant: 'check:contexte' }));
    const manifeste = JSON.parse(readFileSync(join(projet, 'anchorpost/manifest.json'), 'utf8'));
    const declares = [...(manifeste.documents ?? []).map((d) => d.path), ...(manifeste.contexts ?? []).map((c) => c.rules)].filter((c) => typeof c === 'string');
    const lus = [...new Set(['docs/', 'GLOSSARY.md', ...declares, 'anchorpost/manifest.json'])];
    // `check:preuves` (socle-tests) lit ce qu'ouvre `anchorpost compare` : les mêmes chemins (socle-tests, étape 3).
    declarer(['check:anchorpost', lus], ...(tests ? [['check:preuves', lus]] : []));
    // Étape 5 : la fiche d'écriture, posée telle quelle, puis le routage et la recette de l'administrateur.
    poser(join(A, 'rules/anchorpost.md'), '.claude/rules/anchorpost.md');
    inserer(projet, 'CLAUDE.md', '<!-- socle:routing -->', join(A, 'fragments'), 'claude-md-routing.md');
    // `anchorpost/SKILL.md`, étape 5 : son fragment d'arborescence dans la zone du README.
    inserer(projet, 'README.md', '<!-- socle:ou-vit-quoi -->', join(A, 'fragments'), 'readme-ou-vit-quoi.md');
    const admin = join(projet, 'docs/agents/chaine-admin.md');
    writeFileSync(admin, `${readFileSync(admin, 'utf8').trimEnd()}\n\n${readFileSync(join(A, 'fragments/admin.md'), 'utf8')}`);
    // Étape 7 : l'ADR de l'index, sa ligne « Décideurs » remplie.
    const adr = `docs/adr/ADR_ALL_ARC-${ADR.ANCHORPOST}-index-anchorpost.md`;
    poser(join(A, 'adr/ADR_ALL_ARC-N-index-anchorpost.md'), adr, { n: ADR.ANCHORPOST });
    writeFileSync(join(projet, adr), readFileSync(join(projet, adr), 'utf8').replace('{{qui a tranché}}', 'La MOA'));
  }
  return { poses, restes: placeholdersRestants(projet) };
}
