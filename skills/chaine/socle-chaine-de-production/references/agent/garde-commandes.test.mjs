// Le hook garde-commandes sur un dépôt jouet : la ligne `Dépendances:` du ticket ne compte que lue
// sur `origin/sujet/*`. Les hooks sont copiés dans un dossier `scripts/` jouet, avec
// `scripts/docs/identifiants.mjs` (skill `socle-monorepo`), comme dans un projet ; CLAUDE_PROJECT_DIR
// désigne le clone de travail.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

// Posé dans un projet, scripts/docs/ est à côté de scripts/agent/ ; dans le plugin, le dépôt jouet est
// dans le skill tickets et la grammaire dans le skill socle-monorepo.
const PROJET = existsSync(new URL('../docs/identifiants.mjs', import.meta.url));
const DOCS = PROJET ? new URL('../docs/', import.meta.url) : new URL('../../../tickets/references/scripts/docs/', import.meta.url);
const GRAMMAIRE = PROJET ? new URL('../docs/identifiants.mjs', import.meta.url) : new URL('../../../../monorepo/socle-monorepo/references/scripts/docs/identifiants.mjs', import.meta.url);
const { ENV, alourdirDocs, depotJouet } = await import(new URL('depot-jouet.mjs', DOCS).href);

const TICKET = 'docs/features/demo/all/issues/SPEC_ALL_DEMO-1-demo.01.issue.md';
const ticket = (dependances) => `# SPEC_ALL_DEMO-1.01 — x\n\nStatus: ready-for-agent\n${dependances}\n\n## Le besoin\n\nx\n`;

/** Dépôt jouet : le ticket sur develop sans ligne, `origin/sujet/demo` le porte avec `ligneSujet`. */
function depot(ligneSujet, { avecIdentifiants = true, chemin = TICKET, branche = 'feat/spec-all-demo-1-01-carte', copies = {} } = {}) {
  const d = depotJouet({ fichiers: { [chemin]: ticket('Modèle: sonnet') } });
  writeFileSync(join(d.travail, chemin), ticket(ligneSujet));
  for (const [autre, ligne] of Object.entries(copies)) {
    mkdirSync(join(d.travail, autre, '..'), { recursive: true });
    writeFileSync(join(d.travail, autre), ticket(ligne));
    d.git('add', autre);
  }
  d.git('commit', '-q', '--allow-empty', '-am', 'dépendances');
  d.git('push', '-q', 'origin', 'HEAD:refs/heads/sujet/demo');
  d.git('checkout', '-q', '-b', branche, 'origin/develop');
  const outils = join(d.racine, 'outils/scripts');
  mkdirSync(join(outils, 'agent'), { recursive: true });
  for (const f of ['entree.mjs', 'regles.mjs', 'garde-commandes.mjs']) copyFileSync(new URL(f, import.meta.url), join(outils, 'agent', f));
  if (avecIdentifiants) {
    mkdirSync(join(outils, 'docs'), { recursive: true });
    copyFileSync(GRAMMAIRE, join(outils, 'docs/identifiants.mjs'));
  }
  return { ...d, script: join(outils, 'agent/garde-commandes.mjs') };
}

const lancer = ({ travail, bin, script }, command) =>
  spawnSync(process.execPath, [script], {
    cwd: travail,
    env: { ...ENV, PATH: bin, CLAUDE_PROJECT_DIR: travail },
    input: JSON.stringify({ tool_input: { command } }),
    encoding: 'utf8',
  });
/** La commande est refusée : code 2, la raison sur la sortie d'erreur. */
const refuse = (r, message) => {
  assert.equal(r.status, 2, message ?? r.stdout);
  assert.notEqual(r.stderr.trim(), '', message);
};
/** La commande passe : code 0, rien sur la sortie d'erreur. */
const passe = (r, message) => {
  assert.equal(r.status, 0, message ?? r.stderr);
  assert.equal(r.stderr, '', message);
};

test('ticket du sujet avec Dépendances: `leaflet` → pnpm add leaflet passe, zod est refusé', () => {
  const d = depot('Dépendances: `leaflet`');
  passe(lancer(d, 'pnpm add leaflet@1.9.4'));
  refuse(lancer(d, 'pnpm add leaflet zod'));
});

test('ticket rangé hors de docs/features/ avec Dépendances: `leaflet` sur le sujet → pnpm add leaflet passe', () => {
  const d = depot('Dépendances: `leaflet`', {
    chemin: 'docs/infrastructure/all/issues/SPEC_ALL_INF-1-hebergement.01.issue.md',
    branche: 'feat/spec-all-inf-1-01-mesure',
  });
  passe(lancer(d, 'pnpm add leaflet@1.9.4'));
  refuse(lancer(d, 'pnpm add leaflet zod'));
});

test('ticket seul sous un dossier au nom accentué : son paquet prévu passe', () => {
  const d = depot('Dépendances: `leaflet`', { chemin: 'docs/sécurité/all/issues/SPEC_ALL_DEMO-1-demo.01.issue.md' });
  passe(lancer(d, 'pnpm add leaflet@1.9.4'));
});

test('deux copies du ticket, la stricte sous un dossier accentué, la large sous docs/features/ : l’intersection, zod refusé', () => {
  const d = depot('Dépendances: `leaflet`, `zod`', {
    copies: { 'docs/sécurité/all/issues/SPEC_ALL_DEMO-1-demo.01.issue.md': 'Dépendances: `leaflet`' },
  });
  passe(lancer(d, 'pnpm add leaflet'));
  refuse(lancer(d, 'pnpm add zod'));
});

test('ticket modifié dans l’arbre de travail ou sur la branche, pas sur le sujet → refusé', () => {
  const d = depot('Modèle: sonnet');
  writeFileSync(join(d.travail, TICKET), ticket('Dépendances: `leaflet`'));
  refuse(lancer(d, 'pnpm add leaflet'), 'arbre de travail');
  d.git('commit', '-qam', "je m'autorise");
  d.git('push', '-q', 'origin', 'HEAD:refs/heads/feat/spec-all-demo-1-01-carte');
  refuse(lancer(d, 'pnpm add leaflet'), 'branche de la session');
});

test('ref locale du sujet déplacée sans que origin la porte → refusé', () => {
  const d = depot('Modèle: sonnet');
  writeFileSync(join(d.travail, TICKET), ticket('Dépendances: `leaflet`'));
  d.git('commit', '-qam', "je m'autorise");
  d.git('update-ref', 'refs/remotes/origin/sujet/demo', 'HEAD');
  refuse(lancer(d, 'pnpm add leaflet'));
});

test('hors d’une branche de ticket : refusé, comme avant', () => {
  const d = depot('Dépendances: `leaflet`');
  d.git('checkout', '-q', '-b', 'docs/relecture');
  refuse(lancer(d, 'pnpm add leaflet'));
  d.git('checkout', '-q', '--detach');
  refuse(lancer(d, 'pnpm add leaflet'));
});

test('ticket sur deux sujets : seuls les paquets que toutes ses copies prévoient passent', () => {
  const d = depot('Dépendances: `leaflet`, `zod`');
  d.git('checkout', '-q', 'origin/develop');
  writeFileSync(join(d.travail, TICKET), ticket('Dépendances: `leaflet`'));
  d.git('commit', '-qam', 'autre sujet');
  d.git('push', '-q', 'origin', 'HEAD:refs/heads/sujet/autre');
  d.git('fetch', '-q', 'origin');
  d.git('checkout', '-q', 'feat/spec-all-demo-1-01-carte');
  passe(lancer(d, 'pnpm add leaflet'));
  refuse(lancer(d, 'pnpm add zod'));
  refuse(lancer(d, 'pnpm add dayjs'));
});

/** Pousse sur `sujet/autre` le ticket tel que `develop` le porte, avec `ligne` si elle est donnée. */
function sujetAutre(d, ligne) {
  d.git('checkout', '-q', 'origin/develop');
  if (ligne) {
    writeFileSync(join(d.travail, TICKET), ticket(ligne));
    d.git('commit', '-qam', 'autre sujet');
  }
  d.git('push', '-q', 'origin', 'HEAD:refs/heads/sujet/autre');
  d.git('fetch', '-q', 'origin');
  d.git('checkout', '-q', 'feat/spec-all-demo-1-01-carte');
}

test('sujet déclaré par le ticket, copie héritée de develop sur un autre sujet : la dépendance accordée passe', () => {
  const d = depot('Sujet: sujet/demo\nDépendances: `leaflet`');
  d.git('push', '-q', 'origin', 'refs/remotes/origin/develop:refs/heads/sujet/autre');
  d.git('fetch', '-q', 'origin');
  passe(lancer(d, 'pnpm add leaflet'));
});

test('sujet déclaré : seule sa copie fait foi, celle d’un autre sujet ne retire ni n’ajoute un paquet', () => {
  const d = depot('Sujet: sujet/demo\nDépendances: `leaflet`');
  sujetAutre(d, 'Sujet: sujet/demo\nDépendances: `leaflet`, `zod`');
  passe(lancer(d, 'pnpm add leaflet'));
  refuse(lancer(d, 'pnpm add zod'));
});

test('sujet déclaré sans copie du ticket sur ce sujet → refusé', () => {
  const d = depot('Sujet: sujet/absent\nDépendances: `leaflet`');
  refuse(lancer(d, 'pnpm add leaflet'));
});

test('ticket sans Sujet: dont la spec déclare le sujet : la copie de ce sujet fait foi', () => {
  const d = depot('Dépendances: `leaflet`', { copies: { 'docs/features/demo/all/SPEC_ALL_DEMO-1-demo.spec.md': 'Sujet: sujet/demo' } });
  sujetAutre(d, 'Dépendances: `zod`');
  passe(lancer(d, 'pnpm add leaflet'));
  refuse(lancer(d, 'pnpm add zod'));
});

test('écrire la ligne puis pousser soi-même sur le sujet est refusé à l’étape push', () => {
  const d = depot('Modèle: sonnet');
  writeFileSync(join(d.travail, TICKET), ticket('Dépendances: `zod`'));
  d.git('commit', '-qam', "je m'autorise");
  const r = lancer(d, 'git push origin HEAD:refs/heads/sujet/demo');
  assert.equal(r.status, 2);
  assert.match(r.stderr, /un sujet ne se pousse jamais à la main/);
  assert.match(r.stderr, /sujet\.sh carte <nom>/);
  // Les formes qui contournaient la première version : refspec cité, `git -C`, `git` par son chemin.
  for (const commande of ['git push origin "HEAD:refs/heads/sujet/demo"', 'git -C . push origin HEAD:sujet/demo', '/usr/bin/git push origin HEAD:sujet/demo'])
    assert.equal(lancer(d, commande).status, 2, commande);
  refuse(lancer(d, 'pnpm add zod'));
});

test('un .npmrc ou un pnpm-workspace.yaml qui diffère de develop, même hors de l’index, suspend le laissez-passer', () => {
  for (const fichier of ['.npmrc', 'pnpm-workspace.yaml']) {
    const d = depot('Dépendances: `leaflet`');
    passe(lancer(d, 'pnpm add leaflet'), 'avant : le paquet prévu passe');
    writeFileSync(join(d.travail, fichier), 'registry=https://registre.example/\n');
    refuse(lancer(d, 'pnpm add leaflet'), `${fichier} non suivi dans l’arbre de travail`);
    d.git('add', fichier);
    d.git('commit', '-qm', 'registre');
    refuse(lancer(d, 'pnpm add leaflet'), `${fichier} commité sur la branche`);
  }
});

test('toutes les formes de push vers un sujet sont refusées, sujet.sh carte passe', () => {
  const d = depot('Modèle: sonnet');
  for (const commande of ['git push origin "HEAD:sujet/demo"', `git -C ${d.travail} push origin HEAD:sujet/demo`, '/usr/bin/git push origin HEAD:sujet/demo']) {
    const r = lancer(d, commande);
    assert.equal(r.status, 2, commande);
    assert.match(r.stderr, /bash scripts\/chaine\/sujet\.sh carte <nom>/);
  }
  d.git('checkout', '-q', '-b', 'sujet/local', 'origin/sujet/demo');
  assert.equal(lancer(d, 'git push').status, 2, 'git push nu depuis une branche sujet/…');
  refuse(lancer(d, 'git push origin "$REF"'), 'refspec illisible');
  const ok = lancer(d, 'bash scripts/chaine/sujet.sh carte x');
  assert.equal(ok.status, 0, ok.stderr);
  passe(ok, ok.stdout);
});

test('scripts/docs/identifiants.mjs absent : le hook ne tombe pas, il refuse la dépendance et garde ses refus', () => {
  const d = depot('Dépendances: `leaflet`', { avecIdentifiants: false });
  refuse(lancer(d, 'pnpm add leaflet'));
  assert.equal(lancer(d, 'git push --force origin x').status, 2);
});

test('la sortie standard ne porte jamais permissionDecision, commande refusée ou non', () => {
  const d = depot('Dépendances: `leaflet`');
  for (const commande of ['pnpm add zod', 'pnpm add leaflet', 'git push origin "$REF"', 'git push --force origin x', 'pnpm check'])
    assert.doesNotMatch(lancer(d, commande).stdout, /permissionDecision/, commande);
});

/** Les gardes copiées dans un dépôt jouet, lancées sur une entrée brute : stdin tel quel, ou l'objet en JSON. */
function gardes() {
  const d = depotJouet();
  const agent = join(d.racine, 'outils/scripts/agent');
  mkdirSync(agent, { recursive: true });
  for (const f of ['entree.mjs', 'regles.mjs', 'garde-commandes.mjs', 'garde-fichiers.mjs']) copyFileSync(new URL(f, import.meta.url), join(agent, f));
  const brut = (garde, entree) =>
    spawnSync(process.execPath, [join(agent, `${garde}.mjs`)], {
      cwd: d.travail,
      env: { ...ENV, PATH: d.bin, CLAUDE_PROJECT_DIR: d.travail },
      input: typeof entree === 'string' ? entree : JSON.stringify(entree),
      encoding: 'utf8',
    });
  return { ...d, brut };
}
/** Entrées qu'aucune garde ne lit : vide, JSON illisible, autre chose qu'un objet, `tool_input` absent ou d'un autre type. */
const ILLISIBLES = ['', '{"tool_input":', 'null', '[]', '"Bash"', {}, { tool_name: 'Bash' }, { tool_input: null }, { tool_input: 'git push --force origin x' }, { tool_input: ['git', 'status'] }];

test('garde-commandes refuse une entrée illisible ou une commande qui n’est pas une chaîne, et laisse passer l’entrée de Bash', () => {
  const g = gardes();
  for (const entree of [...ILLISIBLES, { tool_name: 'Bash', tool_input: {} }, { tool_input: { command: 42 } }, { tool_input: { command: ['git', 'push', '--force', 'origin', 'x'] } }, { tool_input: { command: null } }, { tool_input: { cmd: 'git status' } }]) {
    const r = g.brut('garde-commandes', entree);
    refuse(r, `garde-commandes : ${JSON.stringify(entree)}`);
    assert.match(r.stderr, /entrée de hook illisible/);
  }
  passe(g.brut('garde-commandes', { hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command: 'git status', description: 'État', timeout: 120000, run_in_background: false } }));
  refuse(g.brut('garde-commandes', { tool_name: 'Bash', tool_input: { command: 'git push --force origin x' } }));
});

test('garde-fichiers refuse une entrée illisible ou un chemin absent, vide ou d’un autre type, et laisse passer Edit, Write, MultiEdit, NotebookEdit', () => {
  const g = gardes();
  for (const entree of [...ILLISIBLES, { tool_name: 'Write', tool_input: { content: 'x' } }, { tool_input: { file_path: 42 } }, { tool_input: { file_path: ['README.md'] } }, { tool_input: { file_path: '' } }, { tool_input: { notebook_path: {} } }]) {
    const r = g.brut('garde-fichiers', entree);
    refuse(r, `garde-fichiers : ${JSON.stringify(entree)}`);
    assert.match(r.stderr, /entrée de hook illisible/);
  }
  const dans = (chemin) => join(g.travail, chemin);
  for (const entree of [
    { tool_name: 'Edit', tool_input: { file_path: dans('README.md'), old_string: 'jouet', new_string: 'x', replace_all: false } },
    { tool_name: 'Write', tool_input: { file_path: dans('docs/a.md'), content: 'x\n' } },
    { tool_name: 'MultiEdit', tool_input: { file_path: dans('README.md'), edits: [{ old_string: 'jouet', new_string: 'x' }] } },
    { tool_name: 'NotebookEdit', tool_input: { notebook_path: dans('n.ipynb'), cell_id: 'a', new_source: 'x' } },
    { tool_name: 'Write', tool_input: { file_path: join(g.racine, 'hors-du-depot.md'), content: 'x\n' } },
  ])
    passe(g.brut('garde-fichiers', entree), entree.tool_name);
  refuse(g.brut('garde-fichiers', { tool_name: 'Write', tool_input: { file_path: dans('.env'), content: 'x' } }));
  refuse(g.brut('garde-fichiers', { tool_name: 'NotebookEdit', tool_input: { notebook_path: dans('pnpm-lock.yaml'), new_source: 'x' } }));
});

test('ticket 17 : le hook refuse git -C . commit --no-verify et dit hooks git', () => {
  const g = gardes();
  for (const command of ['git -C . commit --no-verify -m x', 'git -c core.hooksPath=/dev/null commit -m x', 'HUSKY=0 git commit -m x']) {
    const r = g.brut('garde-commandes', { tool_name: 'Bash', tool_input: { command } });
    refuse(r, command);
    assert.match(r.stderr, /hooks git sautés/, command);
    assert.doesNotMatch(r.stdout, /permissionDecision/, command);
  }
  passe(g.brut('garde-commandes', { tool_name: 'Bash', tool_input: { command: 'git commit -m "fix -n option"' } }));
});

// relecture-bornee, ticket 4 : en régime 8, le hook lit les étiquettes des PR ouvertes de `origin` par un faux `gh`.
/** Le dépôt jouet en régime 8 (sauf `regime8: false`), l'URL de `origin` récrite, et un faux `gh` qui rend `lignes` (`null` : il sort en 1 ; `absent` : pas de `gh`). */
function depotARelire({ lignes = [], regime8 = true, absent = false } = {}) {
  const d = depot('Dépendances: aucune', { branche: 'feat/spec-all-demo-1-01-travail' });
  mkdirSync(join(d.racine, 'outils/.claude'), { recursive: true });
  writeFileSync(join(d.racine, 'outils/.claude/chaine.json'), JSON.stringify(regime8 ? { relecture: {} } : {}));
  d.git('remote', 'set-head', 'origin', 'develop');
  d.git('remote', 'set-url', 'origin', 'https://github.com/o/r');
  const journal = join(d.racine, 'gh.log');
  if (!absent) {
    const corps = lignes === null ? 'exit 1' : lignes.map((l) => `printf '%s\\n' '${JSON.stringify(l)}'`).join('\n');
    writeFileSync(join(d.bin, 'gh'), `#!/bin/sh\necho "$*" >> '${journal}'\n${corps}\n`);
    chmodSync(join(d.bin, 'gh'), 0o755);
  }
  return { ...d, journal };
}
const PR_A_RELIRE = { numero: 12, tete: 'feat/spec-all-demo-1-01-travail', depotTete: 7, depotBase: 7, etiquettes: ['à-relire'] };

test('relecture-bornee 4 : en régime 8, le hook refuse un git push vers la tête d’une PR qui porte à-relire, lue en un appel gh api', () => {
  const d = depotARelire({ lignes: [PR_A_RELIRE] });
  const r = lancer(d, 'git push');
  refuse(r);
  assert.match(r.stderr, /PR #12, qui porte `à-relire`/);
  assert.equal(readFileSync(d.journal, 'utf8'), `api --paginate repos/o/r/pulls?state=open&per_page=100 --jq ${'.[] | {numero: .number, tete: .head.ref, depotTete: .head.repo.id, depotBase: .base.repo.id, etiquettes: [.labels[].name]} | @json'}\n`);
  // Le dépôt s'écrit `O/R` chez GitHub, l'URL de `origin` en minuscules : la garde ne compare que `depotTete` à `depotBase`.
  refuse(lancer(d, 'git push origin HEAD'));
});

test('relecture-bornee 4 : une PR d’une fork, sans dépôt de tête, ou sans à-relire ne bloque pas le push', () => {
  for (const pr of [
    { ...PR_A_RELIRE, depotTete: 8 },
    { ...PR_A_RELIRE, depotTete: null },
    { ...PR_A_RELIRE, etiquettes: ['à-reprendre'] },
  ])
    passe(lancer(depotARelire({ lignes: [pr] }), 'git push'), JSON.stringify(pr));
});

test('relecture-bornee 4 : une lecture des étiquettes en échec laisse passer le push, avec l’avertissement sur la sortie d’erreur et dans additionalContext', async () => {
  const { AVERTISSEMENT_A_RELIRE_ILLISIBLE } = await import(new URL('regles.mjs', import.meta.url).href);
  for (const options of [{ lignes: null }, { absent: true }]) {
    const r = lancer(depotARelire(options), 'git push');
    assert.equal(r.status, 0, JSON.stringify(options));
    assert.equal(r.stderr, `${AVERTISSEMENT_A_RELIRE_ILLISIBLE}\n`);
    // Sans `permissionDecision` (A-8 corrigée) : l'avertissement n'accorde aucune permission.
    assert.deepEqual(JSON.parse(r.stdout), { hookSpecificOutput: { hookEventName: 'PreToolUse', additionalContext: AVERTISSEMENT_A_RELIRE_ILLISIBLE } });
    assert.doesNotMatch(r.stdout, /permissionDecision/);
  }
});

test('relecture-bornee 4 : sans clé relecture, le hook n’appelle jamais gh', () => {
  const d = depotARelire({ lignes: [PR_A_RELIRE], regime8: false });
  passe(lancer(d, 'git push'));
  assert.equal(existsSync(d.journal), false);
});

// ── Hooks git absents (spec hooks-git-absents) : le dépôt jouet versionne `.husky/` ──────────────────────────────

/** Dépôt jouet qui versionne `.husky/pre-push` ; `hooksPath` pose `core.hooksPath`, `dossier` crée le dossier visé. */
function depotHusky({ hooksPath = null, dossier = false } = {}) {
  const d = depot('Modèle: sonnet');
  mkdirSync(join(d.travail, '.husky'), { recursive: true });
  writeFileSync(join(d.travail, '.husky/pre-push'), 'exit 0\n');
  d.git('add', '.husky/pre-push');
  d.git('commit', '-q', '-m', 'hooks');
  if (hooksPath) d.git('config', 'core.hooksPath', hooksPath);
  if (dossier) mkdirSync(join(d.travail, hooksPath ?? '.husky/_'), { recursive: true });
  return d;
}

test('hooks git absents : git push est refusé avec le dossier manquant, et passe quand il est là', async () => {
  const { RAISON_HOOKS_ABSENTS } = await import(new URL('regles.mjs', import.meta.url).href);
  for (const commande of ['git push -u origin feat/x', 'git -C . push origin feat/x']) {
    const absent = lancer(depotHusky({ hooksPath: '.husky/_' }), commande);
    refuse(absent, commande);
    assert.equal(absent.stderr, `${RAISON_HOOKS_ABSENTS('.husky/_')}\n`, commande);
    passe(lancer(depotHusky({ hooksPath: '.husky/_', dossier: true }), commande), commande);
  }
  const nonPose = lancer(depotHusky(), 'git push origin feat/x');
  refuse(nonPose, 'core.hooksPath non posé avec .husky/ versionné');
  assert.equal(nonPose.stderr, `${RAISON_HOOKS_ABSENTS('.husky/_')}\n`);
});

test('hooks git absents : une commande sans push ne lit pas l’état, un dépôt sans .husky/ n’est pas concerné', () => {
  const d = depotHusky({ hooksPath: '.husky/_' });
  passe(lancer(d, 'git status'));
  passe(lancer(depot('Modèle: sonnet'), 'git push origin feat/x'));
});

test('hooks git absents : un état des hooks illisible refuse le push (échec fermé)', async () => {
  const { RAISON_HOOKS_ILLISIBLES } = await import(new URL('regles.mjs', import.meta.url).href);
  const d = depotHusky({ hooksPath: '.husky/_', dossier: true });
  writeFileSync(join(d.travail, '.git/config'), '[core\n  illisible\n', { flag: 'a' });
  const r = lancer(d, 'git push origin feat/x');
  refuse(r);
  assert.equal(r.stderr, `${RAISON_HOOKS_ILLISIBLES}\n`);
  passe(lancer(d, 'git status'));
});

test('la ligne `Dépendances:` se lit sur un sujet dont la liste de docs/ dépasse 1 Mio', () => {
  const d = depot('Dépendances: `leaflet`');
  const branche = d.git('branch', '--show-current').trim();
  d.git('checkout', '-q', 'origin/sujet/demo');
  alourdirDocs(d, 'sujet/demo');
  d.git('checkout', '-q', '-f', branche);
  passe(lancer(d, 'pnpm add leaflet'));
});
