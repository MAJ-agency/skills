// Ticket 114 (A-261) : le socle posé en « chaîne seule » passe son propre gate. Le garde pose un dépôt comme les skills le
// disent (`poserLaChaineSeule`, `pose-du-socle.mjs`), puis y joue `lint`, `format:check` (ticket 126) et `check:contexte`,
// lus dans son `package.json`, après les deux gestes que les skills écrivent pour le premier `pnpm check` : l'index des
// coûts et le gel des références nommées. Le prochain gabarit qui rougit le lint, le format ou `references-agent` d'un
// projet neuf rougit ici.
// `pnpm` n'est pas joué : il basculerait vers le `packageManager` du gabarit. Deux tests de plus (ticket 126) : les lignes
// insérées aux cinq zones qui ferment une table restent dans leur table, hors de portée de Prettier ; `trancher` ; aucun
// repère `{{…}}` éclaté par Prettier dans un fichier posé. Un de plus (ticket 132) : les fragments des services insérés
// aux trois zones collées à une liste passent Prettier.
// Ticket 11 (A-30) : la racine seule se pousse avant la chaîne, et l'ADR du registre est citée par son numéro. Les textes
// des skills qui disent ces gestes sont jugés par `pose-du-socle-textes.test.mjs`.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, delimiter, dirname, join } from 'node:path';
import { test } from 'node:test';
import { environnementDeBanc } from '../skills/monorepo/socle-monorepo/references/scripts/docs/environnement-de-banc.mjs';
import { TESTS_DU_PLUGIN } from '../skills/chaine/tickets/references/scripts/docs/poses-du-plugin.mjs';
import { rapport, titresEtiquetes } from '../paquet/preuves.mjs';
import { bancsDesReferences, CONFIG_ACTIONS, CONFIG_CIRCLECI, destinationDuDossier, inserer, jouerEnGroupe, poserLaChaineSeule, poserLaRacineSeule, RACINE, trancher, VOISINS_PAR_DOSSIER } from './pose-du-socle.mjs';

// Les références que les gabarits posés en « chaîne seule » nomment vers une brique non posée, gelées à l'allumage. Par
// fichier et par référence, sans numéro de ligne (il bouge à chaque retouche d'un gabarit). Une de plus, ou de moins,
// rougit le garde : la liste se corrige avec sa raison.
const SANS_SOCLE_TESTS = '`socle-tests` non posé';
const SANS_API = '`apps/api/` non posé (aucun service)';
const GELEES_ATTENDUES = [
  ['.claude/rules/tests.md', 'scripts/verify/preuves.mjs', SANS_SOCLE_TESTS],
  ['.claude/rules/tests.md', 'scripts/verify/tests-creux.mjs', SANS_SOCLE_TESTS],
  ['.claude/rules/tests.md', 'docs/agents/gabarits/exemple.jour-metier.spec.ts', SANS_SOCLE_TESTS],
  ['.claude/rules/tests.md', 'docs/agents/gabarits/exemple.property.spec.ts', SANS_SOCLE_TESTS],
  // Sept sections de `apps/api/CLAUDE.md`, que les critères de revue citent.
  ...['Contract boundaries', 'Dependency injection', 'Error handling', 'Frozen architecture decisions', 'Golden rule — dependency direction', 'Invariants', 'Layer rules'].map(
    (section) => ['docs/agents/criteres-revue.md', section, SANS_API],
  ),
  ['docs/agents/pieges.md', 'scripts/db/demarrer-local.sh', SANS_API],
];
const BORNE = 120_000;
const cle = ([fichier, reference]) => `${fichier} → ${reference}`;

// Une fausse commande `circleci`, qui écrit ses arguments et sort en 0 : en tête du PATH du jouet, elle rend le même
// résultat que la machine ait la CLI ou non, sans réseau. Hors du projet posé, dont le lint et les contrôles lisent les
// fichiers. Le saut sans la CLI est prouvé par `circleci-valider.test.mjs`.
function fausseCircleci(racine) {
  const dossier = join(racine, 'faux-bin');
  mkdirSync(dossier);
  writeFileSync(join(dossier, 'circleci'), '#!/bin/sh\necho "fausse circleci : $*"\n');
  chmodSync(join(dossier, 'circleci'), 0o755);
  return dossier;
}

// Le jouet lit les dépendances du plugin par un lien, comme `poserLeSocle` : aucune installation, aucun réseau. Le
// `.gitignore` du gabarit écrit `node_modules/`, qui ne couvre pas un lien : `/node_modules` va dans `.git/info/exclude`,
// avant `git add -A`, sinon `references-agent` (qui lit les fichiers suivis) le compterait.
function preparerLeJouet(projet, temporaire, devant = null) {
  const env = { ...environnementDeBanc(), TMPDIR: temporaire, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' };
  delete env.NODE_PATH;
  delete env.GARDER_JOUETS;
  delete env.CIRCLECI;
  // Le binaire d'ESLint allume le cache de compilation de Node, qui s'écrit sous TMPDIR (`node-compile-cache/`) : coupé,
  // pour que TMPDIR ne garde que ce que les scripts du socle y laisseraient.
  env.NODE_DISABLE_COMPILE_CACHE = '1';
  env.PATH = [devant, join(projet, 'node_modules/.bin'), env.PATH].filter(Boolean).join(delimiter);
  const git = (...args) => execFileSync('git', args, { cwd: projet, env, encoding: 'utf8' });
  git('init', '-q', '-b', 'main');
  writeFileSync(join(projet, '.git/info/exclude'), '/node_modules\n');
  symlinkSync(join(RACINE, 'node_modules'), join(projet, 'node_modules'), 'dir');
  git('add', '-A');
  assert.deepEqual(git('ls-files', 'node_modules').split('\n').filter(Boolean), [], 'le lien node_modules est suivi par git');

  // Un script du `package.json` posé, par `sh -c`, dans son groupe de processus (A-259), borné.
  const scripts = JSON.parse(readFileSync(join(projet, 'package.json'), 'utf8')).scripts;
  const lancer = (commande) =>
    jouerEnGroupe(['-e', "process.exit(require('node:child_process').spawnSync('sh', ['-c', process.argv[1]], { stdio: 'inherit' }).status ?? 1)", commande], { cwd: projet, env, borne: BORNE });
  const jouer = async (nom, commande) => {
    const r = await lancer(commande);
    assert.equal(r.tue, false, `${nom} : borne de ${BORNE / 1000} s atteinte, groupe tué`);
    return r;
  };
  const dire = (r) => `sortie ${r.status} ${r.signal ?? ''}\n${r.stdout.slice(-3000)}\n${r.stderr.slice(-3000)}`;
  return { git, scripts, jouer, dire };
}

const DETTE = 'scripts/verify/references-agent-dette.json';
const lireLaDette = (projet) => JSON.parse(readFileSync(join(projet, DETTE), 'utf8'));

// Le gel de l'allumage : chaque référence que nomme `references-agent` devient une entrée de sa dette.
async function geler(projet, jouer) {
  const nommees = await jouer('references-agent', 'node scripts/verify/references-agent.mjs');
  const gelees = [...`${nommees.stdout}\n${nommees.stderr}`.matchAll(/^ {2}(.+):(\d+) — [^«\n]+« (.+) » introuvable$/gm)].map((m) => ({
    fichier: m[1],
    ligne: m[2],
    reference: m[3],
  }));
  const contenu = lireLaDette(projet);
  contenu.references = gelees.map((g) => `${g.fichier}:${g.ligne}:${g.reference}`);
  writeFileSync(join(projet, DETTE), `${JSON.stringify(contenu, null, 2)}\n`);
  return { gelees, nommees };
}

// Une pose avec Anchorpost (ticket versions 2, A-30) : la fiche `.claude/rules/anchorpost.md` posée telle quelle ne
// rougit pas le gate `references-agent`, et n'ajoute aucune entrée aux références gelées.
// Chaque CI une fois : sans Anchorpost sous CircleCI, avec Anchorpost sous GitHub Actions (la pose ne porte qu'une CI).
for (const [anchorpost, ci] of [[false, 'circleci'], [true, 'actions']])
test(`le socle posé en « chaîne seule »${anchorpost ? ' avec Anchorpost' : ''} sous ${ci} passe son lint, son format:check et son check:contexte`, { timeout: 600_000 }, async () => {
  const racine = mkdtempSync(join(tmpdir(), 'socle-pose-gate-'));
  try {
    const projet = join(racine, 'projet');
    const temporaire = join(racine, 'tmp');
    mkdirSync(projet);
    mkdirSync(temporaire);

    const { poses, restes } = poserLaChaineSeule(projet, { anchorpost, ci });
    assert.ok(poses.length >= 150, `${poses.length} fichiers posés : la pose ne pose pas ce qu'elle croit`);
    assert.deepEqual(restes, [], 'placeholders restants dans les fichiers posés');
    // La spec que la pose écrit elle-même, hors gabarit : ses titres en début de ligne, une seule fin de ligne.
    const spec = readFileSync(join(projet, 'docs/features/socle/all/SPEC_ALL_SOC-1-socle.spec.md'), 'utf8');
    assert.deepEqual(spec.split('\n').filter((l) => /^\s/.test(l)), [], 'la spec posée a des lignes indentées');
    assert.match(spec, /^## Tickets$/m, 'la spec posée : « ## Tickets » en début de ligne');
    assert.ok(spec.endsWith('.\n') && !spec.endsWith('\n\n'), 'la spec posée finit par une seule fin de ligne');

    const { git, scripts, jouer, dire } = preparerLeJouet(projet, temporaire, ci === 'circleci' ? fausseCircleci(racine) : null);

    const lint = await jouer('lint', scripts.lint);
    assert.equal(lint.status, 0, `lint : ${dire(lint)}`);
    const format = await jouer('format:check', scripts['format:check']);
    assert.equal(format.status, 0, `format:check : ${dire(format)}`);

    // Socle de la chaîne, étape 3 : l'index des coûts, puis le gel (étape 7 de `socle-monorepo`).
    const couts = await jouer('couts', 'node scripts/docs/couts.mjs');
    assert.equal(couts.status, 0, `index des coûts : ${dire(couts)}`);
    git('add', '-A');
    const { gelees, nommees } = await geler(projet, jouer);
    git('add', '-A');
    assert.deepEqual(
      gelees.map((g) => cle([g.fichier, g.reference])).sort(),
      GELEES_ATTENDUES.map(cle).sort(),
      `références gelées à l'allumage (chacune a sa brique absente dans GELEES_ATTENDUES) :\n${nommees.stdout.slice(-3000)}`,
    );

    const contexte = await jouer('check:contexte', scripts['check:contexte']);
    assert.equal(contexte.status, 0, `check:contexte : ${dire(contexte)}`);
    // La documentation (skill `documenter`) : le contrôle est dans `check:contexte`, le hook est branché dans
    // `.claude/settings.json`, et `settings-json` accepte le fichier posé, hook compris.
    assert.match(scripts['check:contexte'], /node scripts\/verify\/documentation\.mjs/, 'le contrôle documentation dans check:contexte');
    assert.match(`${contexte.stdout}`, /documentation : OK — /, dire(contexte));
    const settings = JSON.parse(readFileSync(join(projet, '.claude/settings.json'), 'utf8'));
    assert.ok(
      (settings.hooks?.PreToolUse ?? []).some((g) => g.matcher === 'Edit|Write|MultiEdit|NotebookEdit' && g.hooks.some((h) => h.command === 'node "$CLAUDE_PROJECT_DIR"/scripts/agent/garde-documentation.mjs' && h.onFailure === 'block')),
      'le hook garde-documentation branché dans .claude/settings.json',
    );
    assert.ok(existsSync(join(projet, 'scripts/agent/garde-documentation.mjs')) && existsSync(join(projet, '.claude/rules/documentation.md')), 'le hook et la fiche posés');
    const reglages = await jouer('check:settings', scripts['check:settings']);
    assert.equal(reglages.status, 0, `check:settings : ${dire(reglages)}`);

    // La seule CI posée (étape 6), et rien de l'autre : ni son fichier, ni son gate, ni son script.
    if (ci === 'circleci') {
      // `check:circleci` joue `circleci-durcie` sur la `.circleci/config.yml` substituée, puis `circleci config validate`
      // par la CLI du PATH, ici la fausse.
      const circleci = await jouer('check:circleci', scripts['check:circleci']);
      assert.equal(circleci.status, 0, `check:circleci : ${dire(circleci)}`);
      assert.match(circleci.stdout, /circleci-durcie: 1 fichier\(s\) durci\(s\)/, dire(circleci));
      assert.match(circleci.stdout, /^fausse circleci : config validate \.circleci\/config\.yml$/m, dire(circleci));
      assert.ok(!existsSync(join(projet, '.github/workflows/ci.yml')) && !existsSync(join(projet, '.github/workflows/pr-titre.yml')), 'rien de la CI GitHub Actions');
      // P-79 : le seul workflow posé sous CircleCI relance CircleCI à la sortie du brouillon ; ce n'est pas une CI, et
      // `check:actions` le lit.
      const relance = await jouer('check:actions', scripts['check:actions']);
      assert.equal(relance.status, 0, `check:actions : ${dire(relance)}`);
      assert.match(relance.stdout, /actions-durcie: 1 fichier\(s\) durci\(s\)/, dire(relance));
      assert.ok(existsSync(join(projet, '.github/workflows/relancer-circleci.yml')), 'le workflow de relance posé');
    } else {
      // `check:actions` joue `actions-durcie` sur les deux workflows posés (A-40, A-44).
      const actions = await jouer('check:actions', scripts['check:actions']);
      assert.equal(actions.status, 0, `check:actions : ${dire(actions)}`);
      assert.match(actions.stdout, /actions-durcie: 2 fichier\(s\) durci\(s\)/, dire(actions));
      assert.ok(!existsSync(join(projet, '.circleci')) && !existsSync(join(projet, 'scripts/verify/circleci-durcie.mjs')) && !scripts['check:circleci'], 'rien de CircleCI');
      assert.ok(!existsSync(join(projet, '.github/workflows/relancer-circleci.yml')), 'pas de relance de CircleCI sous GitHub Actions');
    }
    // Le gate du périmètre (étape 6) : sans apps/ ni packages/, rien à classer.
    const perimetre = await jouer('check:perimetre', scripts['check:perimetre']);
    assert.equal(perimetre.status, 0, `check:perimetre : ${dire(perimetre)}`);

    // Chaque geste retire ce qu'il crée (A-258).
    assert.deepEqual(readdirSync(temporaire), [], 'dossiers laissés dans TMPDIR');
  } finally {
    rmSync(racine, { recursive: true, force: true });
  }
});

// Ticket 126, décision 3 : les cinq zones qui ferment une table. Une ligne insérée par le geste des skills (`inserer`),
// plus large que toutes les colonnes, reste une ligne de la table, et la table et son marqueur sont hors de portée de
// Prettier (`prettier-ignore-start` au-dessus de l'en-tête, `prettier-ignore-end` sous le marqueur).
const ZONES_DE_TABLE = [
  ['CLAUDE.md', 'socle:routing'],
  ['README.md', 'socle:prerequis'],
  ['README.md', 'socle:commandes'],
  ['README.md', 'socle:regles'],
  ['.claude/rules/tests.md', 'socle:tests'],
];
const lignesNonVides = (chemin) => readFileSync(join(RACINE, chemin), 'utf8').split('\n').filter((l) => l.trim() !== '');

for (const anchorpost of [false, true])
test(`les lignes insérées aux zones de table${anchorpost ? ' avec Anchorpost' : ''} restent dans leur table, et l'arbre dans un bloc de code`, () => {
  const racine = mkdtempSync(join(tmpdir(), 'socle-pose-zones-'));
  try {
    const projet = join(racine, 'projet');
    const dossier = join(racine, 'fragments');
    mkdirSync(projet);
    mkdirSync(dossier);
    poserLaChaineSeule(projet, { anchorpost });

    for (const [fichier, zone] of ZONES_DE_TABLE) {
      const marqueur = `<!-- ${zone} -->`;
      const essai = `| essai-126 ${zone} | une ligne insérée par le test, plus large que toutes les colonnes de la table, pour qu'un réalignement se voie |`;
      writeFileSync(join(dossier, `${zone}.md`), `${essai}\n`);
      inserer(projet, fichier, marqueur, dossier, `${zone}.md`);

      const lignes = readFileSync(join(projet, fichier), 'utf8').split('\n');
      const i = lignes.indexOf(marqueur);
      assert.ok(i > 0, `${fichier} : ${marqueur} absent`);
      assert.equal(lignes[i + 1], '<!-- prettier-ignore-end -->', `${fichier} : la ligne sous ${marqueur}`);
      let debut = i;
      while (debut > 0 && lignes[debut - 1].startsWith('|')) debut -= 1;
      const bloc = lignes.slice(debut, i);
      assert.ok(bloc.length >= 1, `${fichier} : aucune ligne de table collée à ${marqueur}`);
      assert.match(bloc[1] ?? '', /^\| *:?-{3,}/, `${fichier} : la table de ${marqueur} n'a pas de ligne de séparation en deuxième ligne`);
      assert.equal(lignes[debut - 1], '<!-- prettier-ignore-start -->', `${fichier} : la ligne au-dessus de la table de ${marqueur}`);
      assert.ok(bloc.includes(essai), `${fichier} : la ligne insérée à ${marqueur} est hors de la table`);
      if (zone === 'socle:routing') {
        const attendues = [
          ...lignesNonVides('skills/chaine/socle-chaine-de-production/references/fragments/claude-md-routing.md'),
          ...(anchorpost ? lignesNonVides('skills/chaine/anchorpost/references/fragments/claude-md-routing.md') : []),
        ];
        for (const l of attendues) assert.ok(bloc.includes(l), `CLAUDE.md : la ligne de routage « ${l} » est hors de la table`);
      }
    }

    // `socle:ou-vit-quoi` : les fragments d'arborescence se posent dans un bloc de code (décision 6).
    const readme = readFileSync(join(projet, 'README.md'), 'utf8').split('\n');
    const dansUnBloc = (n) => readme.slice(0, n).filter((l) => l.startsWith('```')).length % 2 === 1;
    const arbre = readme.map((l, n) => [l, n]).filter(([l]) => l.startsWith('├──'));
    assert.ok(arbre.length >= 6, `README.md : ${arbre.length} lignes « ├── », le fragment de la chaîne en a six`);
    for (const [l, n] of arbre) assert.ok(dansUnBloc(n), `README.md : « ${l} » hors d'un bloc de code`);
    const anchor = readme.map((l, n) => [l, n]).filter(([l]) => l.startsWith('anchorpost/ '));
    if (anchorpost) {
      assert.ok(anchor.length >= 1, 'README.md : la ligne « anchorpost/ » du fragment d\'Anchorpost manque');
      for (const [l, n] of anchor) assert.ok(dansUnBloc(n), `README.md : « ${l} » hors d'un bloc de code`);
    } else assert.deepEqual(anchor, [], 'README.md : une ligne « anchorpost/ » sans Anchorpost');
  } finally {
    rmSync(racine, { recursive: true, force: true });
  }
});

// Ticket 2 de `pose-du-socle` : la ligne des suites de base du service Nest ferme la table des types de tests.
test('la ligne des suites de base du service Nest entre dans la table des tests', () => {
  const racine = mkdtempSync(join(tmpdir(), 'socle-pose-test-types-'));
  try {
    poserLaChaineSeule(racine);
    const marqueur = '<!-- socle:tests -->';
    inserer(racine, '.claude/rules/tests.md', marqueur, join(RACINE, 'skills/backend/socle-nest-hexagonal/references/fragments'), 'tests-types.md');
    const lignes = readFileSync(join(racine, '.claude/rules/tests.md'), 'utf8').split('\n');
    const i = lignes.indexOf(marqueur);
    assert.ok(i > 0, `${marqueur} absent`);
    const cellules = lignes[i - 1].split('|').slice(1, -1).map((c) => c.trim());
    assert.equal(cellules.length, 4, `quatre colonnes : ${lignes[i - 1]}`);
    assert.ok(cellules.every(Boolean), `aucune colonne vide : ${lignes[i - 1]}`);
    assert.equal(cellules[3], '`.db.spec.ts`');
    assert.match(lignes[i - 2], /^\|/, 'la ligne suit celles de la table, sans ligne vide');
  } finally {
    rmSync(racine, { recursive: true, force: true });
  }
});

// Ticket 2 de `pose-du-socle` : `next dev` écrit `AGENTS.md` dans l'app si la configuration ne le lui interdit pas, et
// `agentUpgrade` n'est une clé connue qu'à partir de la 16.5.3.
test("le squelette web empêche Next d'écrire AGENTS.md", () => {
  const web = join(RACINE, 'skills/frontend/socle-web-next/references/squelette/apps/web');
  const config = readFileSync(join(web, 'next.config.ts'), 'utf8');
  assert.match(config, /^  agentRules: false,$/m);
  assert.match(config, /^  experimental: \{ agentUpgrade: false \},$/m);
  assert.equal(JSON.parse(readFileSync(join(web, 'package.json'), 'utf8')).dependencies.next, '^16.5.3');
});

// Ticket 126, décision 5 : un marqueur retiré emporte la ligne vide qui le suit seulement si une ligne vide le précède.
test('trancher retire les marqueurs et la branche B sans laisser deux lignes vides ni coller deux paragraphes', () => {
  assert.equal(trancher('texte\n<!-- ══ /TENANT-A ══ -->\n\nSuite'), 'texte\n\nSuite');
  assert.equal(trancher('texte\n\n<!-- ══ /TENANT-A ══ -->\n\nSuite'), 'texte\n\nSuite');
  assert.equal(trancher('a\n\n<!-- ══ TENANT-B ══ -->\n\nY\n\n<!-- ══ /TENANT-B ══ -->\n\nZ\n'), 'a\n\nZ\n');
  assert.equal(trancher('a\n<!-- ══ ROLES-B ══ -->\nY\n<!-- ══ /ROLES-B ══ -->\n\nZ\n'), 'a\n\nZ\n');
});

// Un repère `{{…}}` que Prettier aurait éclaté en `{ { … } }` (un en-tête YAML le lit comme un objet) n'est plus un repère :
// aucun fichier posé n'en porte, dans les deux passages (contre-relecture du ticket 126).
for (const anchorpost of [false, true])
test(`aucun repère {{…}} éclaté par Prettier dans les fichiers posés${anchorpost ? ' avec Anchorpost' : ''}`, () => {
  const racine = mkdtempSync(join(tmpdir(), 'socle-pose-reperes-'));
  try {
    const { poses } = poserLaChaineSeule(racine, { anchorpost });
    const eclates = poses
      .filter((f) => !/\.(png|jpg|woff2?)$/.test(f))
      .flatMap((f) => readFileSync(join(racine, f), 'utf8').split('\n').map((l, n) => [f, n + 1, l]))
      .filter(([, , l]) => /\{ \{[^{}\n]*\} \}/.test(l))
      .map(([f, n, l]) => `${f}:${n} ${l.trim()}`);
    assert.deepEqual(eclates, [], 'repères éclatés en « { { … } } »');
  } finally {
    rmSync(racine, { recursive: true, force: true });
  }
});

// Ticket 132 (A-280) : les trois zones collées à une liste (`socle:lire-ensuite` et `socle:regles-transverses` du
// `README.md`, `socle:tests-commandes` de `.claude/rules/tests.md`). Les fragments réels des trois services y sont insérés
// par le geste des skills (`inserer`), dans l'ordre de leurs numéros, puis Prettier juge les deux fichiers. Seul le service
// Nest livre un fragment pour `socle:tests-commandes` : la commande qui joue ses suites de base.
const FRAGMENTS_NEST = join(RACINE, 'skills/backend/socle-nest-hexagonal/references/fragments');
const SERVICES = ['backend/socle-nest-hexagonal', 'frontend/socle-web-next', 'mobile/socle-mobile-expo'];
const ZONES_DE_LISTE = [
  ['README.md', 'socle:lire-ensuite', 'readme-lire-ensuite.md'],
  ['README.md', 'socle:regles-transverses', 'readme-regles-transverses.md'],
];
test('les fragments des services insérés aux trois zones collées à une liste passent format:check', async () => {
  const racine = mkdtempSync(join(tmpdir(), 'socle-pose-listes-'));
  try {
    const projet = join(racine, 'projet');
    mkdirSync(projet);
    poserLaChaineSeule(projet);
    for (const service of SERVICES)
      for (const [fichier, zone, fragment] of ZONES_DE_LISTE)
        inserer(projet, fichier, `<!-- ${zone} -->`, join(RACINE, 'skills', service, 'references/fragments'), fragment);
    const substituer = (t) => t.replaceAll('{{SCOPE}}', 'essai').replaceAll('{{PROJET}}', 'essai');
    const commande = substituer(readFileSync(join(FRAGMENTS_NEST, 'tests-commandes.md'), 'utf8')).trimEnd();
    assert.match(commande, /^- `pnpm --filter @essai\/essai-api test:db` : [^\n]+$/, 'le fragment est une seule puce');
    inserer(projet, '.claude/rules/tests.md', '<!-- socle:tests-commandes -->', FRAGMENTS_NEST, 'tests-commandes.md', substituer);

    // Chaque ligne insérée reste un élément de sa liste : collée à l'élément qui la précède, sans ligne vide.
    const readme = readFileSync(join(projet, 'README.md'), 'utf8');
    assert.match(readme, /^2\. .+\n3\. .+apps\/api\/CLAUDE\.md.+\n4\. .+apps\/web\/CLAUDE\.md.+\n5\. .+apps\/mobile\/CLAUDE\.md.+\n<!-- socle:lire-ensuite -->$/m, 'README.md : la liste « Puis lire » coupée');
    const tests = readFileSync(join(projet, '.claude/rules/tests.md'), 'utf8');
    assert.ok(tests.includes(`pnpm check:gates\` : les gates propres à chaque brique, chacune expose le sien.\n${commande}\n<!-- socle:tests-commandes -->`), '.claude/rules/tests.md : la commande insérée hors de la liste');

    const env = { ...environnementDeBanc(), TMPDIR: join(racine, 'tmp') };
    mkdirSync(env.TMPDIR);
    delete env.NODE_PATH;
    const r = await jouerEnGroupe([join(RACINE, 'node_modules/prettier/bin/prettier.cjs'), '--check', 'README.md', '.claude/rules/tests.md'], { cwd: projet, env, borne: BORNE });
    assert.equal(r.tue, false, 'prettier : borne atteinte');
    assert.equal(r.status, 0, `prettier --check : sortie ${r.status}\n${r.stdout}\n${r.stderr}`);
  } finally {
    rmSync(racine, { recursive: true, force: true });
  }
});

// Ticket 11 (A-30) : la racine seule, avant la chaîne, se pousse. `socle-monorepo` demande ce push de `main` avant la
// chaîne (étape 8) : son hook pre-push refuserait une référence non gelée.
const SANS_CHAINE = 'chaîne non posée';
const DE_SOCLE_TESTS = GELEES_ATTENDUES.filter(([, , raison]) => raison === SANS_SOCLE_TESTS);
const DE_LA_CHAINE = [
  ['.claude/rules/documentation.md', 'docs/couts/index.md', SANS_CHAINE],
  ['.claude/rules/tests.md', '.claude/chaine.json', SANS_CHAINE],
];
// Une entrée de la dette sans son numéro de ligne.
const sansLigne = (entree) => entree.replace(/:\d+:/, ' → ');

async function avecLaRacine(essai) {
  const racine = mkdtempSync(join(tmpdir(), 'socle-pose-racine-'));
  try {
    const projet = join(racine, 'projet');
    const temporaire = join(racine, 'tmp');
    mkdirSync(projet);
    mkdirSync(temporaire);
    const { restes } = poserLaRacineSeule(projet);
    assert.deepEqual(restes, [], 'placeholders restants dans les fichiers posés');
    await essai(projet, preparerLeJouet(projet, temporaire));
  } finally {
    rmSync(racine, { recursive: true, force: true });
  }
}

test('la racine posée seule : lint et format:check verts, six références nommées, check:contexte vert une fois gelées', { timeout: 600_000 }, () =>
  avecLaRacine(async (projet, { git, scripts, jouer, dire }) => {
    for (const nom of ['lint', 'format:check']) {
      const r = await jouer(nom, scripts[nom]);
      assert.equal(r.status, 0, `${nom} : ${dire(r)}`);
    }
    const sansGel = await jouer('check:contexte', scripts['check:contexte']);
    assert.notEqual(sansGel.status, 0, `check:contexte est vert sans le gel : ${dire(sansGel)}`);

    const { gelees } = await geler(projet, jouer);
    assert.deepEqual(gelees.map((g) => cle([g.fichier, g.reference])).sort(), [...DE_SOCLE_TESTS, ...DE_LA_CHAINE].map(cle).sort());
    // Les quatre de `socle-tests` gelées seules : les deux de la chaîne suffisent à rougir.
    const complete = readFileSync(join(projet, DETTE), 'utf8');
    const contenu = lireLaDette(projet);
    contenu.references = contenu.references.filter((e) => DE_SOCLE_TESTS.map(cle).includes(sansLigne(e)));
    assert.equal(contenu.references.length, 4);
    writeFileSync(join(projet, DETTE), JSON.stringify(contenu));
    git('add', '-A');
    const sansLesDeux = await jouer('check:contexte', scripts['check:contexte']);
    assert.notEqual(sansLesDeux.status, 0, `check:contexte est vert sans le gel des deux références : ${dire(sansLesDeux)}`);
    for (const [, reference] of DE_LA_CHAINE) assert.ok(`${sansLesDeux.stdout}${sansLesDeux.stderr}`.includes(`« ${reference} »`), dire(sansLesDeux));
    writeFileSync(join(projet, DETTE), complete);
    git('add', '-A');
    const contexte = await jouer('check:contexte', scripts['check:contexte']);
    assert.equal(contexte.status, 0, `check:contexte : ${dire(contexte)}`);
  }),
);

test('la chaîne posée sur la racine gelée, puis --elaguer : les deux références de la chaîne sortent de la dette', { timeout: 600_000 }, () =>
  avecLaRacine(async (projet, { git, jouer, dire }) => {
    await geler(projet, jouer);
    const gelee = readFileSync(join(projet, DETTE), 'utf8');
    assert.equal(lireLaDette(projet).references.length, 6);
    // La pose de la chaîne repasse sur la racine, dette vide du gabarit comprise ; la chaîne, elle, ne touche pas la dette.
    poserLaChaineSeule(projet);
    writeFileSync(join(projet, DETTE), gelee);
    const couts = await jouer('couts', 'node scripts/docs/couts.mjs');
    assert.equal(couts.status, 0, `index des coûts : ${dire(couts)}`);
    git('add', '-A');
    const elaguer = await jouer('elaguer', 'node scripts/verify/references-agent.mjs --elaguer');
    assert.match(elaguer.stdout, /dette élaguée — 4 référence/, dire(elaguer));
    assert.deepEqual(lireLaDette(projet).references.map(sansLigne).sort(), DE_SOCLE_TESTS.map(cle).sort());
  }),
);

// Ticket 12 (A-30) : la racine sans `api`. Ni les tickets qui portent sur le code de l'API, ni une citation de ses
// fichiers dans ce que la racine pose ; les textes de `CLAUDE.md`, du ticket 1 et du `README.md`.
const ISSUES = 'docs/features/socle/all/issues';
const ticket = (n) => `${ISSUES}/SPEC_ALL_SOC-1-socle.${n}.issue.md`;
const deLaRacine = (essai, options) => {
  const racine = mkdtempSync(join(tmpdir(), 'socle-pose-sans-api-'));
  try {
    const { poses } = poserLaRacineSeule(racine, options);
    essai(racine, poses.map((f) => f.replace(/^\.\//, '')));
  } finally {
    rmSync(racine, { recursive: true, force: true });
  }
};

test("la racine posée sans api n'a ni ticket 02, 03 ou 08, ni citation d'un fichier de l'API", () =>
  deLaRacine((racine) => {
    assert.deepEqual(readdirSync(join(racine, ISSUES)).sort(), ['01', '07', '09'].map((n) => ticket(n).split('/').pop()));
    const lus = ['README.md', 'CLAUDE.md', ...readdirSync(join(racine, 'docs/features'), { recursive: true }).filter((f) => f.endsWith('.md')).map((f) => `docs/features/${f}`)];
    assert.ok(lus.length >= 6, lus.join(', '));
    const fautifs = lus.flatMap((f) =>
      [...readFileSync(join(racine, f), 'utf8').matchAll(/main\.ts|IAppLoggerService|apps\/api\/CLAUDE\.md/g)].map((m) => `${f} : ${m[0]}`),
    );
    assert.deepEqual(fautifs, []);
  }));

test('CLAUDE.md, le ticket 1 et le README.md posés ne promettent ni service ni couche absents', () =>
  deLaRacine((racine) => {
    const lire = (f) => readFileSync(join(racine, f), 'utf8');
    assert.match(lire('CLAUDE.md'), /\*\*État du dépôt — squelette technique, aucun métier\.\*\* Les gardes de qualité mordent, mais/);
    assert.doesNotMatch(lire('CLAUDE.md'), /Les services démarrent/);
    assert.doesNotMatch(lire('README.md'), /Les services démarrent/);
    assert.doesNotMatch(lire(ticket('01')), /application\//);
    assert.match(lire('README.md'), /^### Comment une feature traverse le dépôt\n\nCette sous-section décrit le dépôt une fois ses services posés\. /m);
  }));

// Ticket 14 : le ticket 1 posé sans `api`, sans les rôles puis avec (branche `ROLES-B` gardée).
for (const roles of ['A', 'B'])
test(`la racine posée sans api${roles === 'B' ? ', avec les rôles' : ''} : le ticket 1 ne suppose ni écran, ni ticket absent, ni paquet de contrats`, () =>
  deLaRacine((racine) => {
    const texte = readFileSync(join(racine, ticket('01')), 'utf8');
    assert.doesNotMatch(texte, /écran|══/);
    const presents = readdirSync(join(racine, ISSUES)).map((f) => /\.(\d\d)\.issue\.md$/.exec(f)[1]);
    const cites = [...texte.matchAll(/SPEC_ALL_SOC-1\.(\d\d)/g)].map((m) => m[1]);
    assert.deepEqual(cites.filter((n) => !presents.includes(n)), []);
    const contrats = texte.split('\n').filter((l) => l.includes('packages/contracts'));
    assert.equal(contrats.length, roles === 'B' ? 1 : 0, contrats.join('\n'));
    for (const l of contrats) assert.match(l, /rôles[\s\S]*`packages\/contracts\/src\/roles\.ts`[^.]*\. Ce paquet n'existe que si `api`, `web` ou `mobile` est posé\. Sans lui, le catalogue naît avec la première de ces briques\./);
    assert.match(texte, /première tranche verticale\*\* : un use case réel, de l'entrée à ce que voit l'utilisateur, à travers les briques installées/);
    assert.match(texte, /tickets de couche, s'ils existent/);
  }, { roles }));

test("le ticket 7 posé dit ce qu'il reste à faire avec la chaîne et sans elle, le même texte dans les deux poses", () => {
  const lus = [poserLaRacineSeule, poserLaChaineSeule].map((poser) => {
    const racine = mkdtempSync(join(tmpdir(), 'socle-pose-ticket-7-'));
    try {
      poser(racine);
      return readFileSync(join(racine, ticket('07')), 'utf8');
    } finally {
      rmSync(racine, { recursive: true, force: true });
    }
  });
  const [seule, chaine] = lus;
  assert.equal(chaine, seule);
  assert.doesNotMatch(seule, /══/);
  assert.match(seule, /\*\*si `\.claude\/chaine\.json` existe\*\*, la CI de la chaîne de production rejoue déjà `pnpm check`/);
  assert.match(seule, /Il reste l'analyse des secrets, qu'aucune CI ni aucun hook de la chaîne ne joue, l'anti-dérive et les gates propres aux invariants/);
  assert.match(seule, /\*\*sinon\*\*, aucune CI ne rejoue les gardes : la liste ci-dessous est à faire en entier/);
  for (const ligne of ['qualité', 'anti-dérive', 'secrets', 'tests']) assert.match(seule, new RegExp(`^- \\*\\*${ligne}\\*\\*`, 'm'));
});

// Ticket 12, point 6 : les relais vers les hooks que `graphify hook install` pose dans `.git/hooks/`. Chaque relais est
// joué comme Husky le joue (`sh -e`), avec un hook factice qui écrit dans un journal ses arguments et son entrée standard.
function avecLeDepot(poser, essai) {
  const racine = mkdtempSync(join(tmpdir(), 'socle-pose-relais-'));
  try {
    poser(racine);
    const env = { ...environnementDeBanc(), GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' };
    execFileSync('git', ['init', '-q'], { cwd: racine, env });
    const journal = () => (existsSync(join(racine, 'journal')) ? readFileSync(join(racine, 'journal'), 'utf8') : '');
    const hook = (nom, sortie = 0) =>
      writeFileSync(join(racine, '.git/hooks', nom), `#!/bin/sh\necho "graphify ${nom} $*" >> journal\ncat >> journal\nexit ${sortie}\n`);
    const jouer = (nom, args, input = '') => {
      rmSync(join(racine, 'journal'), { force: true });
      return spawnSync('sh', ['-e', `.husky/${nom}`, ...args], { cwd: racine, env, input, encoding: 'utf8' });
    };
    essai({ racine, hook, jouer, journal });
  } finally {
    rmSync(racine, { recursive: true, force: true });
  }
}

const RELAIS = [
  ['post-commit', [], ''],
  ['post-checkout', ['aaa', 'bbb', '1'], ''],
  ['post-merge', ['0'], ''],
  ['post-rewrite', ['rebase'], 'aaa bbb\nccc ddd\n'],
];
for (const [pose, poser] of [['la racine', poserLaRacineSeule], ['la chaîne', poserLaChaineSeule]])
test(`${pose} : les quatre relais jouent le hook graphify, et sortent en 0 s'il échoue ou manque`, () =>
  avecLeDepot(poser, ({ racine, hook, jouer, journal }) => {
    // Sous la chaîne, `post-merge` joue aussi `index-fusion.mjs` : sans note à régénérer, il n'écrit rien au journal.
    for (const [nom, args, input] of RELAIS) {
      assert.ok(statSync(join(racine, '.husky', nom)).mode & 0o100, `.husky/${nom} non exécutable`);
      for (const sortie of [0, 1]) {
        hook(nom, sortie);
        const r = jouer(nom, args, input);
        assert.equal(r.status, 0, `${nom}, hook en ${sortie} : ${r.stderr}`);
        assert.equal(journal(), `graphify ${nom} ${args.join(' ')}\n${input}`);
      }
      rmSync(join(racine, '.git/hooks', nom));
      const sans = jouer(nom, args, input);
      assert.equal(sans.status, 0, `${nom} sans hook : ${sans.stderr}`);
      assert.equal(journal(), '');
    }
  }));

test('le post-merge de la chaîne joue le hook graphify, puis index-fusion apres-fusion, même quand le premier échoue', () =>
  avecLeDepot(poserLaChaineSeule, ({ racine, hook, jouer, journal }) => {
    writeFileSync(
      join(racine, 'scripts/docs/index-fusion.mjs'),
      "import { appendFileSync } from 'node:fs';\nappendFileSync('journal', `index-fusion ${process.argv.slice(2).join(' ')}\\n`);\n",
    );
    for (const sortie of [0, 1]) {
      hook('post-merge', sortie);
      const r = jouer('post-merge', ['1']);
      assert.equal(r.status, 0, r.stderr);
      assert.equal(journal(), 'graphify post-merge 1\nindex-fusion apres-fusion 1\n');
    }
  }));

// Le registre se cite par le numéro que sa pose a reçu : ni le repère, ni `<N>` ne restent dans un fichier posé.
for (const anchorpost of [false, true])
test(`les fichiers posés${anchorpost ? ' avec Anchorpost' : ''} citent l'ADR du registre par son numéro`, () => {
  const racine = mkdtempSync(join(tmpdir(), 'socle-pose-adr-'));
  try {
    const { poses } = poserLaChaineSeule(racine, { anchorpost });
    const fautifs = poses
      .filter((f) => !/\.(png|jpg|woff2?)$/.test(f))
      .filter((f) => /ADR_ALL_ARC-<N>|\{\{ADR_REGISTRE\}\}/.test(readFileSync(join(racine, f), 'utf8')));
    assert.deepEqual(fautifs, [], 'fichiers posés sans numéro pour le registre');

    const adr = readdirSync(join(racine, 'docs/adr'));
    const registre = adr.map((f) => /^(ADR_ALL_ARC-\d+)-registre-un-fichier-par-regle\.md$/.exec(f)?.[1]).find(Boolean);
    assert.ok(registre, 'l\'ADR du registre est posée');
    const citations = [
      ['docs/methode/decisions.md', `\`${registre}\` (le registre`],
      ['docs/features/socle/all/issues/SPEC_ALL_SOC-1-socle.09.issue.md', `\`${registre}\` (le registre`],
      ['docs/adr/ADR_ALL_ARC-1-identifiants-types-et-contextes.md', `\`${registre}-registre-un-fichier-par-regle.md\``],
    ];
    const index = adr.find((f) => f.endsWith('-index-anchorpost.md'));
    assert.equal(Boolean(index), anchorpost, 'l\'ADR d\'Anchorpost est posée avec Anchorpost, et avec lui seul');
    if (anchorpost) citations.push([`docs/adr/${index}`, `\`${registre}\` — le registre`]);
    for (const [fichier, citation] of citations) assert.ok(readFileSync(join(racine, fichier), 'utf8').includes(citation), `${fichier} : ${citation} absent`);
  } finally {
    rmSync(racine, { recursive: true, force: true });
  }
});

// Ticket 13 (A-32) : l'étape `test:db` posée, jouée comme la CI la joue (`bash -eo pipefail`), avec un faux `pnpm` qui
// note la liste de ses arguments.
const ETAPE_TEST_DB = "name: Suites Postgres de l'API (test:db)";
function commandeDeTestDb(config) {
  const lignes = config.split('\n');
  const nom = lignes.findIndex((l) => l.trim().replace(/^- /, '') === ETAPE_TEST_DB);
  assert.ok(nom >= 0, `étape « ${ETAPE_TEST_DB} » absente`);
  const debut = lignes.findIndex((l, i) => i > nom && /^ *(?:run|command): \|$/.test(l));
  assert.ok(debut > nom && debut <= nom + 2, "le bloc de commande suit le nom de l'étape");
  const marge = /^ */.exec(lignes[debut + 1])[0];
  const fin = lignes.findIndex((l, i) => i > debut && !l.startsWith(marge));
  return lignes.slice(debut + 1, fin).map((l) => l.slice(marge.length)).join('\n');
}
for (const [ci, config] of [['circleci', CONFIG_CIRCLECI], ['actions', CONFIG_ACTIONS]])
test(`l'étape test:db posée sous ${ci} : sans apps/api/, elle le dit et sort en 0 ; avec, elle joue le paquet de l'API et rend son échec`, () => {
  const racine = mkdtempSync(join(tmpdir(), 'socle-pose-test-db-'));
  try {
    const projet = join(racine, 'projet');
    const outils = join(racine, 'outils');
    mkdirSync(projet);
    mkdirSync(outils);
    poserLaChaineSeule(projet, { ci });
    const commande = commandeDeTestDb(readFileSync(join(projet, config), 'utf8'));
    const journal = join(racine, 'journal');
    writeFileSync(join(outils, 'pnpm'), '#!/bin/sh\nprintf \'appel\\n\' >> "$JOURNAL"\nprintf \'%s\\n\' "$@" >> "$JOURNAL"\nexit "$SORTIE"\n', { mode: 0o755 });
    const jouer = (sortie) => {
      rmSync(journal, { force: true });
      const env = { ...environnementDeBanc(), PATH: [outils, process.env.PATH].join(delimiter), JOURNAL: journal, SORTIE: String(sortie) };
      const r = spawnSync('bash', ['-eo', 'pipefail', '-c', commande], { cwd: projet, env, encoding: 'utf8' });
      return { ...r, appels: existsSync(journal) ? readFileSync(journal, 'utf8').trimEnd().split('\n') : [] };
    };
    const sans = jouer(1);
    assert.deepEqual([sans.status, sans.stdout, sans.appels], [0, "Aucune API dans ce dépôt : test-db n'a rien à vérifier.\n", []], sans.stderr);
    mkdirSync(join(projet, 'apps/api'), { recursive: true });
    const attendus = ['appel', '--filter', '@jouet/jouet-api', '--fail-if-no-match', 'test:db'];
    for (const sortie of [0, 1]) {
      const avec = jouer(sortie);
      assert.deepEqual([avec.status, avec.appels], [sortie, attendus], avec.stderr);
    }
  } finally {
    rmSync(racine, { recursive: true, force: true });
  }
});

// Ticket 13 (A-32) : `maj-preuves` lit tout fichier de test du projet, compris un test du plugin qu'une déclaration garde
// (spec tests-des-scripts-copies, A-39).
for (const ci of ['circleci', 'actions'])
  test(`${ci} : aucun banc posé, ni aucun test du plugin qu'un projet peut garder, ne porte de titre étiqueté : une règle fictive RULE_ALL_SOC-1 n'est prouvée que par un test du projet`, async () => {
    const racine = mkdtempSync(join(tmpdir(), 'socle-pose-preuves-'));
    try {
      const { poses } = poserLaChaineSeule(racine, { anchorpost: true, tests: true, ci });
      assert.deepEqual(poses.filter((f) => f.endsWith('.test.mjs')), [], 'la pose ne copie aucun test');
      const dossiers = [...new Set(bancsDesReferences().map((b) => b.dossier))].map((d) => [d, destinationDuDossier(d)]).concat(VOISINS_PAR_DOSSIER);
      for (const test of TESTS_DU_PLUGIN) {
        const [dossier] = dossiers.find(([d, vers]) => dirname(test) === vers && existsSync(join(RACINE, d, basename(test)))) ?? [];
        assert.ok(dossier, `${test} : introuvable dans le plugin, ses titres ne seraient pas lus`);
        assert.deepEqual(titresEtiquetes(readFileSync(join(RACINE, dossier, basename(test)), 'utf8')).map((t) => t.titre), [], test);
      }

      execFileSync('git', ['init', '-q'], { cwd: racine, env: { ...environnementDeBanc(), GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' } });
      mkdirSync(join(racine, 'docs/metier/regles/all'), { recursive: true });
      writeFileSync(
        join(racine, 'docs/metier/regles/all/RULE_ALL_SOC-1.md'),
        '---\nid: RULE_ALL_SOC-1\ntitle: Une règle fictive\ncriticality:\n  level: low\n  by: agent\n  reason: "Règle du banc."\ncases:\n  - id: nominal\n    title: Le cas normal\n    kind: nominal\n    scope: business\n---\n\nUne règle fictive.\n',
      );
      const cas = async () => (await rapport(racine, 'RULE_ALL_SOC-1')).regles.flatMap((r) => r.cas.map((c) => [c.id, c.prouve, c.preuves.map((p) => p.chemin)]));
      assert.deepEqual(await cas(), [['nominal', false, []]]);
      mkdirSync(join(racine, 'packages/essai'), { recursive: true });
      writeFileSync(join(racine, 'packages/essai/regle.spec.ts'), "it('[" + "RULE_ALL_SOC-1#nominal] le cas normal', () => {});\n");
      assert.deepEqual(await cas(), [['nominal', true, ['packages/essai/regle.spec.ts']]], 'le banc lit bien les preuves');
    } finally {
      rmSync(racine, { recursive: true, force: true });
    }
  });
