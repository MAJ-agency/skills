// Le mode documentation seule de `scripts/check.mjs` (gabarit de `socle-monorepo`, CHECK_DOC_SEULE=1) et du hook
// `.husky/pre-push` : la décision vient du module du skill `documentation-seule`, d'après les déclarations de
// `scripts/chemins-documentation.json` et le diff depuis la base. Il ne suppose rien de la chaîne. Joué dans un monorepo
// posé sans elle (le gabarit, le module et ses déclarations), puis dans le dépôt « chaîne seule » (`poserLaChaineSeule`),
// où la chaîne, `socle-tests` et Anchorpost déclarent les étapes qu'ils insèrent. Les outils sont de faux
// binaires qui notent leur appel : seul l'ordre des étapes est jugé.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, test } from 'node:test';
import { environnementDeBanc } from '../skills/monorepo/socle-monorepo/references/scripts/docs/environnement-de-banc.mjs';
import { VALEURS_CI } from '../skills/chaine/socle-chaine-de-production/references/scripts/ci/perimetre.mjs';
import { ajouterAuPrePush, declarerDans, insererEtape, poserLaChaineSeule, RACINE } from './pose-du-socle.mjs';

const GABARIT = join(RACINE, 'skills/monorepo/socle-monorepo/references');
const SKILL = join(RACINE, 'skills/monorepo/documentation-seule/references');
const { CIRCLE_BRANCH, GITHUB_HEAD_REF, PRE_PUSH_REFS, CHECK_BASE, CHECK_DOC_SEULE, ...BASE_ENV } = environnementDeBanc();
const ENV = { ...BASE_ENV, GIT_AUTHOR_NAME: 'banc', GIT_AUTHOR_EMAIL: 'banc@exemple.invalid', GIT_COMMITTER_NAME: 'banc', GIT_COMMITTER_EMAIL: 'banc@exemple.invalid' };
const dossiers = [];
after(() => {
  for (const d of dossiers) rmSync(d, { recursive: true, force: true });
});
const temporaire = () => {
  const d = mkdtempSync(join(tmpdir(), 'check-doc-seule-'));
  dossiers.push(d);
  return d;
};
const ecrire = (projet, f, texte) => {
  mkdirSync(dirname(join(projet, f)), { recursive: true });
  writeFileSync(join(projet, f), texte);
};

/** Le monorepo sans la chaîne : `check.mjs`, le pre-push, le module et ses déclarations ; `sans` en retire. */
function monorepo({ sans = [] } = {}) {
  const projet = join(temporaire(), 'projet');
  const fichiers = [
    [join(GABARIT, 'racine/scripts/check.mjs'), 'scripts/check.mjs'],
    [join(GABARIT, 'husky/pre-push'), '.husky/pre-push'],
    [join(SKILL, 'scripts/verify/documentation-seule.mjs'), 'scripts/verify/documentation-seule.mjs'],
    [join(SKILL, 'chemins-documentation.json'), 'scripts/chemins-documentation.json'],
  ];
  for (const [source, destination] of fichiers) {
    if (sans.includes(destination)) continue;
    mkdirSync(dirname(join(projet, destination)), { recursive: true });
    copyFileSync(source, join(projet, destination));
  }
  ecrire(projet, 'README.md', 'jouet\n');
  return projet;
}

/** Un dépôt git autour de `projet` : `origin` nu, `develop` poussé, puis la branche `branche` et les fichiers `diff`. */
function versionner(projet, { branche = 'claude/travail', diff = {} } = {}) {
  const origine = `${projet}.git`;
  const git = (...args) => execFileSync('git', args, { cwd: projet, env: ENV, encoding: 'utf8' });
  execFileSync('git', ['init', '-q', '--bare', '-b', 'main', origine], { env: ENV });
  git('init', '-q', '-b', 'develop');
  git('remote', 'add', 'origin', origine);
  git('add', '-A');
  git('commit', '-q', '-m', 'racine');
  git('push', '-q', 'origin', 'develop');
  if (branche !== 'develop') git('switch', '-q', '-c', branche);
  for (const [f, texte] of Object.entries(diff)) ecrire(projet, f, texte);
  return git;
}

const TICKET = { 'docs/issues/x/issues/1-a.issue.md': 'ticket\n' };

/** Joue `cmd` dans `projet`, `turbo`, `eslint` et `pnpm` remplacés par des binaires qui notent leur appel (et CHECK_DOC_SEULE). */
function jouer(projet, env = {}, cmd = [process.execPath, 'scripts/check.mjs'], entree = '') {
  const bin = join(projet, '..', 'faux-bin');
  const log = join(projet, '..', 'appels.log');
  mkdirSync(bin, { recursive: true });
  for (const outil of ['turbo', 'eslint', 'pnpm']) {
    // AVEC_BANCS : `pnpm run check` joue le vrai check.mjs, et `pnpm check:bancs` le vrai script sur un banc qui note son passage.
    const vrais = outil === 'pnpm' ? `[ "$AVEC_BANCS" = 1 ] || exit 0\ncase "$*" in\n  "run check") exec node scripts/check.mjs ;;\n  check:bancs) exec node scripts/verify/jouer-les-bancs.mjs ${BANC_JOUET} ;;\nesac\n` : '';
    writeFileSync(join(bin, outil), `#!/bin/sh\nmarque=""\n[ "$CHECK_DOC_SEULE" = 1 ] && marque=" [doc]"\necho "${outil} $*$marque" >> ${JSON.stringify(log)}\n${vrais}`);
    chmodSync(join(bin, outil), 0o755);
  }
  rmSync(log, { force: true });
  const r = spawnSync(cmd[0], cmd.slice(1), { cwd: projet, input: entree, env: { ...ENV, PATH: `${bin}:${dirname(process.execPath)}:/usr/bin:/bin`, HOME: projet, APPELS: log, ...env }, encoding: 'utf8' });
  return { ...r, appels: existsSync(log) ? readFileSync(log, 'utf8').trim().split('\n') : [] };
}
/** Le banc que joue `check:bancs` avec AVEC_BANCS=1 : sa ligne dans les appels dit qu'il a tourné. */
const BANC_JOUET = 'scripts/jouet.test.mjs';
const PASSAGE = 'les bancs ont joué';
const poserLeBancJouet = (projet) => ecrire(projet, BANC_JOUET, `import { appendFileSync } from 'node:fs';\nimport { test } from 'node:test';\ntest('passage', () => appendFileSync(process.env.APPELS, '${PASSAGE}\\n'));\n`);
const sansMarque = (appels) => appels.map((a) => a.replace(/ \[doc\]$/, ''));

const TOUTES = ['turbo run build', 'eslint .', 'pnpm check:contexte', 'pnpm check:documentation-seule', 'turbo run typecheck', 'turbo run test', 'turbo run check:cycles', 'turbo run check:gates'];

test('monorepo posé sans la chaîne : un diff qui ne touche qu’un ticket ne joue que check:contexte, et dit pourquoi les autres sautent', () => {
  const projet = monorepo();
  versionner(projet, { diff: TICKET });
  const doc = jouer(projet, { CHECK_DOC_SEULE: '1' });
  assert.equal(doc.status, 0, doc.stdout + doc.stderr);
  assert.deepEqual(sansMarque(doc.appels), ['pnpm check:contexte']);
  assert.match(doc.stdout, /documentation seule, base origin\/develop : documentation seule \(1 fichier\(s\)\)/);
  assert.match(doc.stdout, /jouées : check:contexte\./);
  for (const sautee of ['build', 'lint', 'check:documentation-seule', 'typecheck', 'test', 'check:cycles', 'check:gates'])
    assert.match(doc.stdout, new RegExp(`sautée : ${sautee} — ne lit aucun fichier de documentation`), sautee);
  assert.match(doc.stdout, /✔ check — 1 étapes vertes/);
  for (const valeur of [undefined, '0']) {
    const tout = jouer(projet, valeur === undefined ? {} : { CHECK_DOC_SEULE: valeur });
    assert.equal(tout.status, 0, tout.stdout + tout.stderr);
    assert.deepEqual(tout.appels, TOUTES, `CHECK_DOC_SEULE=${valeur}`);
  }
});

/** `--verifier` (l'étape check:documentation-seule) joué dans `projet`. */
const verifier = (projet) => spawnSync(process.execPath, ['scripts/verify/documentation-seule.mjs', '--verifier'], { cwd: projet, env: ENV, encoding: 'utf8' });

test('le contrôle des déclarations passe sur le check.mjs, le pre-push et les déclarations du gabarit, tels quels', () => {
  const r = verifier(monorepo());
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /chaque contrôle a sa déclaration/);
});

test('CHECK_BASE nomme la base ; un diff mêlé, une branche sujet/… ou develop, une base illisible font tout jouer', () => {
  const projet = monorepo();
  const git = versionner(projet, { diff: TICKET });
  assert.deepEqual(sansMarque(jouer(projet, { CHECK_DOC_SEULE: '1', CHECK_BASE: 'origin/develop' }).appels), ['pnpm check:contexte']);
  const inconnue = jouer(projet, { CHECK_DOC_SEULE: '1', CHECK_BASE: 'origin/inconnue' });
  assert.deepEqual(sansMarque(inconnue.appels), ['pnpm check:contexte'], 'une CHECK_BASE inconnue retombe sur origin/develop');
  ecrire(projet, 'apps/api/src/a.ts', 'export {};\n');
  const mele = jouer(projet, { CHECK_DOC_SEULE: '1' });
  assert.deepEqual(sansMarque(mele.appels), TOUTES);
  assert.match(mele.stdout, /le diff touche apps\/api\/src\/a\.ts, qui n'est pas de la documentation : tout joue/);
  rmSync(join(projet, 'apps'), { recursive: true });
  git('switch', '-q', '-c', 'sujet/demo');
  const sujet = jouer(projet, { CHECK_DOC_SEULE: '1' });
  assert.deepEqual(sansMarque(sujet.appels), TOUTES);
  assert.match(sujet.stdout, /branche sujet\/demo : tout joue/);
  git('switch', '-q', 'claude/travail');
  assert.deepEqual(sansMarque(jouer(projet, { CHECK_DOC_SEULE: '1', CIRCLE_BRANCH: 'develop' }).appels), TOUTES, 'la branche que nomme la CI');
  git('remote', 'remove', 'origin');
  const sansBase = jouer(projet, { CHECK_DOC_SEULE: '1' });
  assert.deepEqual(sansMarque(sansBase.appels), TOUTES);
  assert.match(sansBase.stdout, /base introuvable : diff vide ou illisible : tout joue/);
});

test('liste absente ou illisible, module absent : CHECK_DOC_SEULE=1 joue toutes les étapes, et le dit', () => {
  const absente = monorepo({ sans: ['scripts/chemins-documentation.json'] });
  versionner(absente, { diff: TICKET });
  const r = jouer(absente, { CHECK_DOC_SEULE: '1' });
  assert.deepEqual(sansMarque(r.appels), TOUTES);
  assert.match(r.stdout, /illisible ou sans clé « controles » : tout joue/);
  writeFileSync(join(absente, 'scripts/chemins-documentation.json'), '{ "controles": ');
  assert.deepEqual(sansMarque(jouer(absente, { CHECK_DOC_SEULE: '1' }).appels), TOUTES);
  writeFileSync(join(absente, 'scripts/chemins-documentation.json'), '{ "controles": [{ "nom": "build" }] }\n');
  assert.deepEqual(sansMarque(jouer(absente, { CHECK_DOC_SEULE: '1' }).appels), TOUTES, 'une déclaration sans `lit`');
  const sansModule = monorepo({ sans: ['scripts/verify/documentation-seule.mjs'] });
  versionner(sansModule, { diff: TICKET });
  const m = jouer(sansModule, { CHECK_DOC_SEULE: '1' });
  assert.deepEqual(sansMarque(m.appels), TOUTES);
  assert.match(m.stdout, /documentation-seule\.mjs est absent : toutes les étapes/);
});

test('une liste à l’ancienne forme (clé `etapes`, sans `controles`) est encore lue : seules ses étapes jouent', () => {
  const projet = monorepo();
  writeFileSync(join(projet, 'scripts/chemins-documentation.json'), JSON.stringify({ prefixes: ['docs/adr/'], exclus: [], extensions: [], etapes: ['check:contexte', 'check:tickets'] }));
  const r = jouer(projet, { CHECK_DOC_SEULE: '1' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.deepEqual(sansMarque(r.appels), ['pnpm check:contexte']);
  assert.match(r.stdout, /check — documentation seule : check:contexte\./);
  writeFileSync(join(projet, 'scripts/chemins-documentation.json'), '{ "etapes": "check:contexte" }\n');
  assert.deepEqual(sansMarque(jouer(projet, { CHECK_DOC_SEULE: '1' }).appels), TOUTES, '`etapes` qui n’est pas une liste');
});

test('une étape rouge en documentation seule arrête check et rend sa sortie', () => {
  const projet = monorepo();
  versionner(projet, { diff: TICKET });
  jouer(projet);
  writeFileSync(join(projet, '..', 'faux-bin/pnpm'), '#!/bin/sh\nexit 4\n');
  const r = spawnSync(process.execPath, ['scripts/check.mjs'], { cwd: projet, env: { ...ENV, PATH: `${join(projet, '..', 'faux-bin')}:/usr/bin:/bin`, HOME: projet, CHECK_DOC_SEULE: '1' }, encoding: 'utf8' });
  assert.equal(r.status, 4, r.stdout + r.stderr);
  assert.match(r.stderr, /échec à l'étape « check:contexte »/);
});

test('le pre-push : sur un diff de documentation seule, check en mode documentation seule ; sur un diff de code, check entier', () => {
  const projet = monorepo();
  versionner(projet, { diff: TICKET });
  const sha = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: projet, env: ENV, encoding: 'utf8' }).trim();
  const refs = `refs/heads/claude/travail ${sha} refs/heads/claude/travail ${'0'.repeat(40)}\n`;
  const hook = [`${projet}/.husky/pre-push`, 'origin'];
  // Le hook sort sans rien contrôler quand rien de neuf ne part : un commit neuf, ici l'arbre de travail commité.
  execFileSync('git', ['add', '-A'], { cwd: projet, env: ENV });
  execFileSync('git', ['commit', '-q', '-m', 'ticket'], { cwd: projet, env: ENV });
  const neuf = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: projet, env: ENV, encoding: 'utf8' }).trim();
  const doc = jouer(projet, {}, hook, refs.replace(sha, neuf));
  assert.equal(doc.status, 0, doc.stdout + doc.stderr);
  assert.deepEqual(doc.appels, ['pnpm run check [doc]']);
  ecrire(projet, 'scripts/outil.mjs', 'export {};\n');
  const code = jouer(projet, {}, hook, refs.replace(sha, neuf));
  assert.deepEqual(code.appels, ['pnpm run check']);
  rmSync(join(projet, 'scripts/outil.mjs'));
  const develop = jouer(projet, {}, hook, `refs/heads/claude/travail ${neuf} refs/heads/develop ${sha}\n`);
  assert.deepEqual(develop.appels, ['pnpm run check'], 'un push vers develop, diff de documentation seule');
  const sansModule = jouer(projet, {}, hook, refs.replace(sha, neuf));
  assert.deepEqual(sansModule.appels, ['pnpm run check [doc]']);
  rmSync(join(projet, 'scripts/verify/documentation-seule.mjs'));
  assert.deepEqual(jouer(projet, {}, hook, refs.replace(sha, neuf)).appels, ['pnpm run check'], 'module absent : tout joue');
});

for (const [ci, gate] of [['circleci', 'pnpm check:circleci'], ['actions', 'pnpm check:actions']])
  test(`dépôt « chaîne seule » sous ${ci} : un ticket seul joue check:tickets et check:contexte, et aucune étape que la chaîne déclare sans documentation`, () => {
    const projet = join(temporaire(), 'projet');
    poserLaChaineSeule(projet, { ci });
    const fiche = readFileSync(join(projet, '.claude/rules/documentation-seule.md'), 'utf8');
    assert.doesNotMatch(fiche, /\{\{|\}\}/, 'la fiche posée n’a plus de marque');
    assert.match(fiche, /^paths:\n {2}- "scripts\/check\.mjs"\n/m);
    versionner(projet, { diff: TICKET });
    const doc = jouer(projet, { CHECK_DOC_SEULE: '1' });
    assert.equal(doc.status, 0, doc.stdout + doc.stderr);
    assert.deepEqual(sansMarque(doc.appels), ['pnpm check:tickets', 'pnpm check:contexte']);
    // P-79 : sous CircleCI, `check:actions` s'ajoute après `check:circleci` (le workflow de relance de CircleCI).
    const gates = ci === 'circleci' ? [gate, 'pnpm check:actions'] : [gate];
    const inserees = ['pnpm check:settings', 'pnpm check:index-fusion', ...gates, 'pnpm check:perimetre'];
    for (const sautee of ['check:bancs', ...inserees.map((a) => a.replace('pnpm ', ''))])
      assert.match(doc.stdout, new RegExp(`sautée : ${sautee} — ne lit aucun fichier de documentation`), sautee);
    // `check:ci` lit les ADR que citent les écarts de la clé `ci` : un ticket seul le saute, une ADR le joue.
    assert.match(doc.stdout, /sautée : check:ci — le diff ne touche aucun des chemins qu'elle lit/);
    ecrire(projet, 'docs/adr/ADR_ALL_ARC-99-x.md', '# x\n');
    assert.deepEqual(sansMarque(jouer(projet, { CHECK_DOC_SEULE: '1' }).appels), ['pnpm check:tickets', 'pnpm check:contexte', 'pnpm check:ci']);
    rmSync(join(projet, 'docs/adr/ADR_ALL_ARC-99-x.md'));
    // Une règle seule hors de docs/ (le glossaire) : check:tickets la lit, les bancs non.
    rmSync(join(projet, 'docs/issues'), { recursive: true });
    ecrire(projet, 'GLOSSARY.md', 'glossaire\n');
    assert.deepEqual(sansMarque(jouer(projet, { CHECK_DOC_SEULE: '1' }).appels), ['pnpm check:tickets', 'pnpm check:contexte']);
    const controle = verifier(projet);
    assert.equal(controle.status, 0, controle.stdout + controle.stderr);
    const tout = jouer(projet);
    assert.deepEqual(tout.appels, ['turbo run build', 'eslint .', 'pnpm check:tickets', 'pnpm check:bancs', 'pnpm check:contexte', 'pnpm check:documentation-seule', ...inserees, 'pnpm check:ci', 'turbo run typecheck', 'turbo run test', 'turbo run check:cycles', 'turbo run check:gates']);
  });

test('dépôt posé avec la chaîne, socle-tests et Anchorpost : le pre-push d’un ticket seul ne lance pas la couverture du diff ; un diff de code lance tout', () => {
  const projet = join(temporaire(), 'projet');
  poserLaChaineSeule(projet, { anchorpost: true, tests: true });
  const controle = verifier(projet);
  assert.equal(controle.status, 0, controle.stdout + controle.stderr);
  versionner(projet, { diff: TICKET });
  execFileSync('git', ['add', '-A'], { cwd: projet, env: ENV });
  execFileSync('git', ['commit', '-q', '-m', 'ticket'], { cwd: projet, env: ENV });
  const sha = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: projet, env: ENV, encoding: 'utf8' }).trim();
  const refs = `refs/heads/claude/travail ${sha} refs/heads/claude/travail ${'0'.repeat(40)}\n`;
  const hook = [`${projet}/.husky/pre-push`, 'origin'];
  const doc = jouer(projet, {}, hook, refs);
  assert.equal(doc.status, 0, doc.stdout + doc.stderr);
  // check:preuves lit docs/ (ce que lit `anchorpost compare`) : il joue ; check:coverage ne lit aucune documentation.
  assert.deepEqual(doc.appels, ['pnpm run check [doc]', 'pnpm run check:preuves --base-auto']);
  const etapes = jouer(projet, { CHECK_DOC_SEULE: '1' });
  assert.deepEqual(sansMarque(etapes.appels), ['pnpm check:tickets', 'pnpm check:anchorpost', 'pnpm check:contexte']);
  assert.match(etapes.stdout, /sautée : check:tests-creux — ne lit aucun fichier de documentation/);
  ecrire(projet, 'apps/api/src/a.ts', 'export {};\n');
  const code = jouer(projet, {}, hook, refs);
  assert.deepEqual(code.appels, ['pnpm run check', 'pnpm run check:coverage --base-auto', 'pnpm run check:preuves --base-auto']);
});

test('les gestes d’insertion du banc de pose : CRLF lu comme LF, dernière ligne sans fin de ligne, variante proche refusée', () => {
  const check = readFileSync(join(GABARIT, 'racine/scripts/check.mjs'), 'utf8');
  const crlf = (texte) => texte.replace(/\n/g, '\r\n');
  const etape = ['check:x', 'pnpm check:x', 'un conseil [entre crochets]'];
  for (const texte of [check, crlf(check), check.replace(/\n$/, '')]) {
    const apres = insererEtape(texte, etape, { apres: 'lint' });
    assert.doesNotMatch(apres, /\r/);
    assert.match(apres, /"eslint \.",\n {4}"[^"]+",\n {2}\],\n {2}\[\n {4}"check:x",\n {4}"pnpm check:x",\n {4}"un conseil \[entre crochets\]",\n {2}\],\n {2}\[\n {4}"check:contexte",/);
    assert.match(insererEtape(apres, ['check:y', 'pnpm check:y', 'c'], { avant: 'check:x' }), /"check:y",[\s\S]*"check:x",/);
  }
  assert.throws(() => insererEtape(check.replace('"check:contexte",', '"check:contextes",'), etape, { avant: 'check:contexte' }), /étape « check:contexte » introuvable/);
  assert.throws(() => insererEtape(check, etape, { avant: 'check:context' }), /introuvable/);

  const hook = readFileSync(join(GABARIT, 'husky/pre-push'), 'utf8');
  for (const texte of [hook, crlf(hook), hook.replace(/\n+$/, '')]) {
    const r = ajouterAuPrePush(texte, ['check:coverage']);
    assert.doesNotMatch(r, /\r/);
    assert.ok(r.endsWith("\nfi\nif [ \"$CONTROLES\" = '*' ] || printf '%s\\n' \"$CONTROLES\" | grep -qx 'check:coverage'; then\n  pnpm run check:coverage --base-auto\nfi\n"), r.slice(-200));
  }
  assert.throws(() => ajouterAuPrePush(hook.replace("CONTROLES='*'", "CONTROLES='**'"), ['check:coverage']), /liste CONTROLES/);

  const chemins = readFileSync(join(SKILL, 'chemins-documentation.json'), 'utf8');
  for (const texte of [chemins, crlf(chemins), chemins.replace(/\n$/, '')]) {
    const r = declarerDans(texte, [['check:x', []], ['lint', ['docs/']]]);
    assert.doesNotMatch(r, /\r/);
    const lu = JSON.parse(r).controles;
    assert.deepEqual(lu.at(-1), { nom: 'check:x', lit: [] });
    assert.deepEqual(lu.find((c) => c.nom === 'lint'), { nom: 'lint', lit: ['docs/'] });
    assert.match(r, /^ {4}\{ "nom": "check:x", "lit": \[\] \}$/m);
  }
  assert.throws(() => declarerDans(chemins.replace('"controles"', '"controle"'), [['check:x', []]]), /clé « controles » introuvable/);
  // Un contrôle retiré perd sa déclaration ; une déclaration nouvelle entre avant celle que nomme `avant`.
  const place = JSON.parse(declarerDans(chemins, [['check:x', []]], ['lint'], { avant: 'typecheck' })).controles.map((c) => c.nom);
  assert.ok(!place.includes('lint'));
  assert.equal(place[place.indexOf('typecheck') - 1], 'check:x');
  assert.equal(JSON.parse(declarerDans(chemins, [['check:x', []]], [], { avant: 'absente' })).controles.at(-1).nom, 'check:x');
});

// Ticket 4 de strategie-de-ci : `ci.prePush` du contrat, lu par le hook. Le hook se joue avec `sh -e`, comme husky le joue.
test('le pre-push lit `ci.prePush` : test-db n’y joue qu’à `qualite+test-db`, sur un diff d’API ; jamais pour un diff sans API ni de documentation seule', () => {
  const projet = join(temporaire(), 'projet');
  poserLaChaineSeule(projet);
  const contrat = join(projet, '.claude/chaine.json');
  const base = JSON.parse(readFileSync(contrat, 'utf8'));
  versionner(projet);
  const TEST_DB = 'pnpm --recursive --if-present run test:db';
  let n = 0;
  /** Les appels du hook sur une branche neuve issue de develop, qui porte `ci` puis le seul fichier `fichier`. */
  const pousser = (ci, fichier, { perimetre = true } = {}) => {
    const git = (...args) => execFileSync('git', args, { cwd: projet, env: ENV, encoding: 'utf8' });
    // Le contrat et le périmètre entrent dans develop d'abord : seul `fichier` est dans le diff.
    git('switch', '-q', 'develop');
    const { ci: _, ...sans } = base;
    writeFileSync(contrat, `${JSON.stringify(ci === undefined ? sans : { ...sans, ci }, null, 2)}\n`);
    if (!perimetre) rmSync(join(projet, 'scripts/ci/perimetre.mjs'));
    git('add', '-A');
    git('commit', '-q', '--allow-empty', '-m', 'contrat');
    git('push', '-q', 'origin', 'develop');
    git('switch', '-q', '-c', `claude/travail-${n++}`);
    ecrire(projet, fichier, `${n}\n`);
    git('add', '-A');
    git('commit', '-q', '-m', 'travail');
    const sha = git('rev-parse', 'HEAD').trim();
    const r = jouer(projet, {}, ['sh', '-e', join(projet, '.husky/pre-push'), 'origin'], `refs/heads/x ${sha} refs/heads/x ${'0'.repeat(40)}\n`);
    assert.equal(r.status, 0, r.stdout + r.stderr);
    return r.appels;
  };
  assert.deepEqual(VALEURS_CI.prePush, ['qualite', 'qualite+test-db'], 'chaque valeur est jouée ici');
  for (const ci of [undefined, {}, { testDb: 'toujours' }, { prePush: 'qualite' }])
    assert.deepEqual(pousser(ci, 'apps/api/src/a.ts'), ['pnpm run check'], JSON.stringify(ci));
  const avec = { prePush: 'qualite+test-db' };
  assert.deepEqual(pousser(avec, 'apps/api/src/a.ts'), ['pnpm run check', TEST_DB]);
  assert.deepEqual(pousser(avec, 'apps/web/p.tsx'), ['pnpm run check'], 'un diff sans API');
  assert.deepEqual(pousser(avec, 'docs/issues/x/a.md'), ['pnpm run check [doc]'], 'de la documentation seule');
  const toujours = { ...avec, testDb: 'toujours' };
  assert.deepEqual(pousser(toujours, 'apps/web/p.tsx'), ['pnpm run check', TEST_DB], 'testDb à toujours');
  assert.deepEqual(pousser(toujours, 'docs/issues/x/a.md'), ['pnpm run check [doc]'], 'testDb à toujours, documentation seule');
  assert.deepEqual(pousser(avec, 'apps/web/p.tsx', { perimetre: false }), ['pnpm run check', TEST_DB], 'périmètre absent : test-db joue');
});

// Ticket 15 de strategie-de-ci (A-31) : `check:bancs` décide lui-même s'il joue, dans `pnpm check` comme au pre-push.
test('`pnpm check` et les tests des scripts installés : un diff de code sans script les saute et joue toutes les autres étapes ; sur staging et sur une clé mal formée, un diff de documentation seule garde ses étapes', () => {
  const projet = join(temporaire(), 'projet');
  poserLaChaineSeule(projet, { ci: 'actions' });
  poserLeBancJouet(projet);
  const git = versionner(projet, { diff: { 'apps/api/a.ts': 'export {};\n' } });
  const env = { AVEC_BANCS: '1', CHECK_BASE: 'origin/develop' };
  const toutes = jouer(projet).appels;
  const code = jouer(projet, env);
  assert.equal(code.status, 0, code.stdout + code.stderr);
  assert.deepEqual(code.appels, toutes, 'chaque étape est lancée, aucun banc ne joue');
  assert.match(code.stdout, /check:bancs — tests des scripts installés sautés, base origin\/develop : aucun des 1 fichier/);
  // Sans base, tout joue.
  assert.ok(jouer(projet, { AVEC_BANCS: '1' }).appels.includes(PASSAGE));

  rmSync(join(projet, 'apps'), { recursive: true });
  Object.entries(TICKET).forEach(([f, texte]) => ecrire(projet, f, texte));
  const doc = { ...env, CHECK_DOC_SEULE: '1' };
  const etapes = ['pnpm check:tickets', 'pnpm check:contexte'];
  assert.deepEqual(sansMarque(jouer(projet, doc).appels), etapes);
  git('switch', '-q', '-c', 'staging');
  assert.deepEqual(sansMarque(jouer(projet, doc).appels), etapes, 'sur staging');
  git('switch', '-q', 'claude/travail');

  const liste = join(projet, 'scripts/chemins-documentation.json');
  const lue = JSON.parse(readFileSync(liste, 'utf8'));
  lue.controles.find((c) => c.nom === 'check:bancs').horsDocumentation = [];
  writeFileSync(liste, JSON.stringify(lue));
  git('add', '-A', 'scripts');
  git('commit', '-q', '-m', 'clé vide');
  git('push', '-q', 'origin', 'claude/travail:develop');
  const vide = jouer(projet, doc);
  assert.equal(vide.status, 0, vide.stdout + vide.stderr);
  assert.deepEqual(sansMarque(vide.appels), ['pnpm check:tickets', 'pnpm check:bancs', PASSAGE, 'pnpm check:contexte']);
});

test('le vrai pre-push : un diff d’apps/ saute les tests des scripts installés et joue la couverture du diff ; un diff de scripts/, ou aucune base, les joue', () => {
  const projet = join(temporaire(), 'projet');
  poserLaChaineSeule(projet, { ci: 'actions', tests: true });
  poserLeBancJouet(projet);
  const git = versionner(projet);
  const COUVERTURE = 'pnpm run check:coverage --base-auto';
  const pousser = (fichier) => {
    git('switch', '-q', '-c', `claude/${fichier.replace(/\W/g, '-')}`, 'develop');
    ecrire(projet, fichier, 'export {};\n');
    git('add', '-A');
    git('commit', '-q', '-m', 'travail');
    return hook();
  };
  const hook = () => {
    const sha = git('rev-parse', 'HEAD').trim();
    const r = jouer(projet, { AVEC_BANCS: '1' }, ['sh', '-e', join(projet, '.husky/pre-push'), 'origin'], `refs/heads/x ${sha} refs/heads/x ${'0'.repeat(40)}\n`);
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.ok(r.appels.includes('pnpm check:bancs'), 'l’étape est lancée');
    return r;
  };
  const scripts = pousser('scripts/outil.mjs');
  assert.ok(scripts.appels.includes(PASSAGE), scripts.stdout);
  assert.match(scripts.stdout, /joués, base origin\/develop : le diff touche scripts\/outil\.mjs/);
  const apps = pousser('apps/api/a.ts');
  assert.ok(!apps.appels.includes(PASSAGE), apps.stdout);
  assert.ok(apps.appels.includes(COUVERTURE), 'la couverture du diff joue');
  git('remote', 'remove', 'origin');
  const sansBase = hook();
  assert.ok(sansBase.appels.includes(PASSAGE), sansBase.stdout);
  assert.match(sansBase.stdout, /joués, base absente/);
});
