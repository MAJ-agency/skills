// Banc d'aller-retour de `changer-de-ci.mjs` (ticket 7 de socles-ci-circleci, P-4) : un dépôt jouet posé sous une CI,
// changé vers l'autre par le script, est égal fichier pour fichier au même dépôt posé directement sous l'autre, dans les
// deux sens. Deux poses : `poserLeSocle` (`socle-tests`, config de CI insérée, workflow de mutation) et
// `poserLaChaineSeule` (sans `socle-tests`, avec `package.json` et `scripts/check.mjs`, placeholders substitués).
// Les refus : les deux CI posées, aucune, la CI visée déjà posée ; rien n'est écrit. Banc du plugin, jamais posé : le
// script se joue depuis le dossier du skill.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { CONFIG_ACTIONS, CONFIG_CIRCLECI, poserLaChaineSeule, poserLeSocle } from '../../../../scripts/pose-du-socle.mjs';
import { environnementDeBanc } from '../../../monorepo/socle-monorepo/references/scripts/docs/environnement-de-banc.mjs';
import { verifier } from '../references/scripts/verify/ci.mjs';
import { changerDeCi, lireValeurs, Refus } from './changer-de-ci.mjs';

const SCRIPT = join(dirname(fileURLToPath(import.meta.url)), 'changer-de-ci.mjs');
const TEMP = mkdtempSync(join(tmpdir(), 'changer-de-ci-'));
after(() => rmSync(TEMP, { recursive: true, force: true }));
let n = 0;
const dossier = () => join(TEMP, String(n++));

/** Les fichiers de `racine` et leur contenu, hors `.git` et du lien `node_modules`. */
function arbre(racine) {
  const out = {};
  const parcourir = (d) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const p = join(d, e.name);
      if (e.name === '.git' || lstatSync(p).isSymbolicLink()) continue;
      if (e.isDirectory()) parcourir(p);
      else out[relative(racine, p)] = readFileSync(p, 'utf8');
    }
  };
  parcourir(racine);
  return out;
}

/** Compare deux arbres et nomme chaque écart, pour un message lisible. */
function egaux(obtenu, attendu, quoi) {
  const ecarts = [...new Set([...Object.keys(obtenu), ...Object.keys(attendu)])]
    .sort()
    .filter((f) => obtenu[f] !== attendu[f])
    .map((f) => `${f} : ${f in obtenu ? (f in attendu ? 'contenu différent' : 'en trop') : 'manque'}`);
  assert.deepEqual(ecarts, [], `${quoi} : écarts`);
}

const socle = (ci, { tests = false } = {}) => {
  const d = dossier();
  poserLeSocle(d, { regime: 8, ci, tests });
  return d;
};
const chaineSeule = (ci) => {
  const d = dossier();
  poserLaChaineSeule(d, { ci });
  return d;
};

for (const [depuis, vers] of [
  ['circleci', 'actions'],
  ['actions', 'circleci'],
]) {
  test(`aller-retour, socle posé avec socle-tests : ${depuis} changé vers ${vers} égale la pose directe sous ${vers}`, () => {
    const change = socle(depuis);
    const lignes = changerDeCi(change, vers);
    assert.deepEqual(lignes.filter((l) => /^(écart|resté) /.test(l)), [], 'une pose du plugin, rien à signaler');
    egaux(arbre(change), arbre(socle(vers)), `${depuis} → ${vers}`);
    assert.ok(lignes.includes(`posé ${vers === 'circleci' ? CONFIG_CIRCLECI : CONFIG_ACTIONS}`), lignes.join('\n'));
    assert.ok(lignes.includes(`retiré ${depuis === 'circleci' ? CONFIG_CIRCLECI : CONFIG_ACTIONS}`), lignes.join('\n'));
    const config = readFileSync(join(change, vers === 'circleci' ? CONFIG_CIRCLECI : CONFIG_ACTIONS), 'utf8');
    assert.match(config, /pnpm check:coverage/, 'les fragments de socle-tests sont insérés');
  });

  test(`aller-retour, chaîne seule sans socle-tests : ${depuis} changé vers ${vers} égale la pose directe, fragments non insérés`, () => {
    const change = chaineSeule(depuis);
    assert.deepEqual(changerDeCi(change, vers).filter((l) => /^(écart|resté) /.test(l)), [], 'une pose du plugin, rien à signaler');
    const attendu = arbre(chaineSeule(vers));
    egaux(arbre(change), attendu, `${depuis} → ${vers}`);
    const config = attendu[vers === 'circleci' ? CONFIG_CIRCLECI : CONFIG_ACTIONS];
    assert.doesNotMatch(config, /check:coverage|\{\{[A-Z_]+\}\}/, 'ni fragment de socle-tests, ni placeholder');
    assert.equal(JSON.parse(attendu['package.json']).scripts['check:circleci'] !== undefined, vers === 'circleci');
    assert.equal(attendu['scripts/check.mjs'].includes('"check:circleci",'), vers === 'circleci');
  });
}

test('changer de CI ne pose aucun test du plugin, et retire ceux de l’ancienne CI qu’un projet garde encore', () => {
  const DURCIE = 'scripts/verify/circleci-durcie.test.mjs';
  const avant = socle('circleci', { tests: true });
  assert.ok(DURCIE in arbre(avant), 'le projet garde le test de son ancienne CI');
  assert.ok(changerDeCi(avant, 'actions').includes(`retiré ${DURCIE}`));
  assert.ok(!Object.keys(arbre(avant)).some((f) => /(circleci-durcie|circleci-valider)/.test(f)));
  const vers = socle('actions');
  const lignes = changerDeCi(vers, 'circleci');
  assert.ok(lignes.includes('posé scripts/verify/circleci-durcie.mjs'), lignes.join('\n'));
  assert.deepEqual(Object.keys(arbre(vers)).filter((f) => f.endsWith('.test.mjs')), []);
});

test('le script en ligne de commande : sortie 0 et la liste des fichiers changés', () => {
  const projet = socle('circleci');
  const r = spawnSync(process.execPath, [SCRIPT, '--vers', 'actions', '--projet', projet], { encoding: 'utf8', env: environnementDeBanc() });
  assert.equal(r.status, 0, r.stderr);
  for (const l of ['retiré .circleci/config.yml', 'retiré .github/workflows/relancer-circleci.yml', 'retiré scripts/verify/circleci-durcie.mjs', 'posé .github/workflows/ci.yml', 'posé .github/workflows/pr-titre.yml', 'posé .github/workflows/mutation.yml'])
    assert.ok(r.stdout.split('\n').includes(l), `${l} absent de :\n${r.stdout}`);
});

const refuse = (projet, vers, motif) => {
  const avant = arbre(projet);
  assert.throws(() => changerDeCi(projet, vers), (e) => e instanceof Refus && motif.test(e.message));
  const r = spawnSync(process.execPath, [SCRIPT, '--vers', vers, '--projet', projet], { encoding: 'utf8', env: environnementDeBanc() });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stderr, /rien n'est écrit/);
  egaux(arbre(projet), avant, 'le projet refusé');
};

test('refus : un projet qui porte les deux CI (posé entre la 9.5.0 et la 9.7.0), le message dit quelle CI retirer', () => {
  const projet = socle('circleci');
  copyFileSync(join(socle('actions'), CONFIG_ACTIONS), join(projet, CONFIG_ACTIONS));
  refuse(projet, 'actions', /porte les deux CI[\s\S]*pour garder GitHub Actions, retirer CircleCI[\s\S]*\.circleci\/config\.yml/);
  refuse(projet, 'circleci', /pour garder CircleCI, retirer GitHub Actions[\s\S]*\.github\/workflows\/ci\.yml/);
});

test('refus : la CI visée est déjà posée, ou aucune CI ne l’est', () => {
  refuse(socle('actions'), 'actions', /déjà sous GitHub Actions/);
  const sans = socle('circleci');
  rmSync(join(sans, CONFIG_CIRCLECI));
  refuse(sans, 'actions', /aucune CI du socle/);
});

test('les valeurs lues dans la config retirée : LF, CRLF, dernière ligne sans fin de ligne, et les variantes voisines écartées', () => {
  const attendu = { SCOPE: 'acme', PROJET: 'demo', PROJET_SNAKE: 'demo_db' };
  for (const option of ['', '--fail-if-no-match ']) {
    const lignes = ['  db:', '    POSTGRES_DB: demo_db_test', '  run:', `    command: pnpm --filter @acme/demo-api ${option}test:db`];
    assert.deepEqual(lireValeurs(`${lignes.join('\n')}\n`, 'c', {}), attendu, `${option}LF`);
    assert.deepEqual(lireValeurs(`${lignes.join('\r\n')}\r\n`, 'c', {}), attendu, `${option}CRLF`);
    assert.deepEqual(lireValeurs(lignes.join('\r\n'), 'c', {}), attendu, `${option}dernière ligne sans fin de ligne, en CRLF`);
  }
  // Les variantes voisines ne se lisent pas : `test:dbx`, `_testing`, une valeur suivie d'un commentaire, une option voisine.
  const voisines = ['POSTGRES_DB: demo_db_testing', 'POSTGRES_DB: demo_db_test # base', 'command: pnpm --filter @acme/demo-api test:dbx', 'command: pnpm --filter @acme/demo-api --fail-if-no-match test:dbx', 'command: pnpm --filter @acme/demo-api --fail-if-no-matches test:db'].join('\n');
  assert.throws(() => lireValeurs(voisines, 'c', {}), (e) => e instanceof Refus && /\{\{PROJET\}\}, \{\{SCOPE\}\}, \{\{PROJET_SNAKE\}\} introuvable/.test(e.message));
  assert.deepEqual(lireValeurs(voisines, 'c', attendu), attendu, '--valeur l’emporte');
});

// Ticket 13 de strategie-de-ci : la commande de `test:db` d'une config posée avant la 10.10.1 n'a pas `--fail-if-no-match`.
for (const [depuis, vers, ancienne, nouvelle] of [
  ['circleci', 'actions', CONFIG_CIRCLECI, CONFIG_ACTIONS],
  ['actions', 'circleci', CONFIG_ACTIONS, CONFIG_CIRCLECI],
])
  test(`${depuis} changé vers ${vers} : les valeurs se lisent dans la commande de test:db avec et sans --fail-if-no-match`, () => {
    const attendu = readFileSync(join(chaineSeule(vers), nouvelle), 'utf8');
    for (const option of [true, false]) {
      const projet = chaineSeule(depuis);
      const config = join(projet, ancienne);
      const texte = readFileSync(config, 'utf8');
      assert.match(texte, /^ *pnpm --filter @\S+-api --fail-if-no-match test:db$/m, 'le gabarit porte la nouvelle forme');
      if (!option) writeFileSync(config, texte.replace('-api --fail-if-no-match test:db', '-api test:db'));
      changerDeCi(projet, vers);
      assert.equal(readFileSync(join(projet, nouvelle), 'utf8'), attendu, option ? 'nouvelle forme' : 'ancienne forme');
    }
  });

test('ce que le script ne convertit pas reste et se signale : un fichier inconnu de l’ancienne CI, une retouche de l’ancienne config', () => {
  const projet = socle('circleci');
  writeFileSync(join(projet, 'scripts/verify/circleci-durcie.local.json'), '{}\n');
  writeFileSync(join(projet, '.circleci/local.yml'), 'x: 1\n');
  const config = join(projet, CONFIG_CIRCLECI);
  writeFileSync(config, `${readFileSync(config, 'utf8')}# retouche du projet\n`);
  const lignes = changerDeCi(projet, 'actions');
  assert.equal(readFileSync(join(projet, 'scripts/verify/circleci-durcie.local.json'), 'utf8'), '{}\n');
  assert.equal(readFileSync(join(projet, '.circleci/local.yml'), 'utf8'), 'x: 1\n');
  for (const motif of [/^resté \.circleci\/local\.yml : inconnu du plugin/, /^resté scripts\/verify\/circleci-durcie\.local\.json : inconnu du plugin/, /^écart \.circleci\/config\.yml : diffère du gabarit/])
    assert.ok(lignes.some((l) => motif.test(l)), `${motif} absent de :\n${lignes.join('\n')}`);
});

test('scripts/check.mjs en CRLF : l’étape de la CI se retire et se pose, les fins de ligne gardées ; hors gabarit, refus sans rien écrire', () => {
  const projet = chaineSeule('circleci');
  const k = join(projet, 'scripts/check.mjs');
  writeFileSync(k, readFileSync(k, 'utf8').replace(/\n/g, '\r\n'));
  changerDeCi(projet, 'actions');
  const apres = readFileSync(k, 'utf8');
  assert.ok(!apres.includes('"check:circleci",') && !/[^\r]\n/.test(apres), 'étape retirée, CRLF gardé');
  assert.equal(apres.replace(/\r\n/g, '\n'), readFileSync(join(chaineSeule('actions'), 'scripts/check.mjs'), 'utf8'));
  changerDeCi(projet, 'circleci');
  assert.ok(readFileSync(k, 'utf8').includes('  [\r\n    "check:circleci",'), 'étape posée en CRLF');
  // L'étape check:actions réécrite sur une ligne : ni retrait ni insertion possible, le changement est refusé.
  const horsGabarit = chaineSeule('actions');
  const k2 = join(horsGabarit, 'scripts/check.mjs');
  writeFileSync(k2, readFileSync(k2, 'utf8').replace(/ {2}\[\n {4}"check:actions",\n {4}/, '  ["check:actions", '));
  refuse(horsGabarit, 'circleci', /n'est pas au format du gabarit/);
  // La variante voisine de l'étape retirée (son « ], » collé au message) : refus, et check:actions reste intact.
  const voisine = chaineSeule('circleci');
  const k3 = join(voisine, 'scripts/check.mjs');
  writeFileSync(k3, readFileSync(k3, 'utf8').replace(/(CircleCI la refuse : le message nomme la ligne\.",)\n {2}\],/, '$1 ],'));
  assert.match(readFileSync(k3, 'utf8'), /CircleCI la refuse : le message nomme la ligne\.", \],/, 'la variante est bien écrite');
  refuse(voisine, 'actions', /l'étape check:circleci n'est pas au format du gabarit/);
  assert.match(readFileSync(k3, 'utf8'), / {2}\[\n {4}"check:actions",/);
  // Un check.mjs dont la dernière ligne n'a pas de fin de ligne : les étapes se retirent et se posent de même.
  const sansFin = chaineSeule('circleci');
  const k4 = join(sansFin, 'scripts/check.mjs');
  writeFileSync(k4, readFileSync(k4, 'utf8').replace(/\n+$/, ''));
  changerDeCi(sansFin, 'actions');
  assert.equal(readFileSync(k4, 'utf8'), readFileSync(join(chaineSeule('actions'), 'scripts/check.mjs'), 'utf8').replace(/\n+$/, ''));
});

test('un appel mal formé sort en 2, sans rien écrire : --vers inconnu, argument manquant', () => {
  const projet = socle('circleci');
  const avant = arbre(projet);
  for (const args of [['--vers', 'gitlab', '--projet', projet], ['--vers', 'actions'], ['--projet', projet, '--valeur', 'AUTRE=x']]) {
    const r = spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8', env: environnementDeBanc() });
    assert.equal(r.status, 2, `${args.join(' ')} : ${r.stderr}`);
    assert.match(r.stderr, /usage :/);
  }
  egaux(arbre(projet), avant, 'le projet après un appel mal formé');
});

// Ticket 4 de strategie-de-ci : la clé `ci` du contrat et ses écarts traversent un changement de CI.
for (const [depuis, vers] of [
  ['circleci', 'actions'],
  ['actions', 'circleci'],
]) {
  test(`${depuis} → ${vers} : la clé \`ci\` reste intacte, la nouvelle CI la suit avec « comparer » et avec « tout », un découpage se signale et check:ci le refuse tant qu'il manque`, () => {
    for (const [poserProjet, apresFusionDevelop] of [[socle, 'comparer'], [chaineSeule, 'comparer'], [chaineSeule, 'tout']]) {
      const projet = poserProjet(depuis);
      mkdirSync(join(projet, 'docs/adr'), { recursive: true });
      writeFileSync(join(projet, 'docs/adr/ADR_ALL_ARC-99-reglages.md'), '# ADR\n');
      const f = join(projet, '.claude/chaine.json');
      const contrat = JSON.parse(readFileSync(f, 'utf8'));
      const ecrire = (ci) => writeFileSync(f, `${JSON.stringify({ ...contrat, ci }, null, 2)}\n`);
      const ADR = 'ADR_ALL_ARC-99';
      ecrire({ testDb: 'toujours', apresFusionDevelop, ecarts: { testDb: ADR, ...(apresFusionDevelop === 'tout' ? { apresFusionDevelop: ADR } : {}) } });
      const avant = readFileSync(f, 'utf8');
      assert.deepEqual(verifier(projet), [], "l'ancienne CI suit la clé");
      const lignes = changerDeCi(projet, vers);
      assert.ok(!lignes.some((l) => l.startsWith('découpage')), lignes.join('\n'));
      assert.equal(readFileSync(f, 'utf8'), avant, 'le contrat, écarts compris');
      assert.deepEqual(verifier(projet), [], 'la nouvelle CI suit la clé');
      // Le retour, avec un découpage.
      ecrire({ apresFusionDevelop, machines: { qualite: 2, parcours: 3, 'test-db': 1 }, ecarts: { ...(apresFusionDevelop === 'tout' ? { apresFusionDevelop: ADR } : {}), 'machines.qualite': ADR, 'machines.parcours': ADR } });
      const cle = readFileSync(f, 'utf8');
      const retour = changerDeCi(projet, depuis);
      assert.deepEqual(retour.filter((l) => /^(écart|resté) /.test(l)), []);
      assert.deepEqual(retour.filter((l) => l.startsWith('découpage')).map((l) => l.split(' : ')[0]), ['découpage qualite', 'découpage parcours']);
      assert.equal(readFileSync(f, 'utf8'), cle);
      const fautes = verifier(projet);
      assert.equal(fautes.length, 1, fautes.join('\n'));
      assert.match(fautes[0], /^ci\.machines\.qualite : 2 dans la clé, 1 dans/);
    }
  });
}

test('refus : un contrat illisible, rien n’est écrit', () => {
  const projet = socle('circleci');
  writeFileSync(join(projet, '.claude/chaine.json'), '{ "ci": ');
  refuse(projet, 'actions', /\.claude\/chaine\.json : illisible/);
});
