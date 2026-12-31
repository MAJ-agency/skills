// Banc d'ecrire-scripts-poses.mjs : le relevé des scripts posés, écrit par le plugin dans un projet, jugé par le contrôle
// que ce projet a reçu (`scripts/docs/poses-du-plugin.mjs --check`). Le projet jouet porte les vrais scripts du plugin ; une
// « version neuve » du plugin est une copie de ses seuls dossiers posés, où un original change.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { appendFileSync, copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, test } from 'node:test';
import { destinationDuDossier, poserLaChaineSeule, RACINE, VOISINS_PAR_DOSSIER } from '../../../../scripts/pose-du-socle.mjs';
import { environnementDeBanc } from '../../../monorepo/socle-monorepo/references/scripts/docs/environnement-de-banc.mjs';
import { AIDES_DES_TESTS, ANCIENS_SCRIPTS, empreinte, JOUER_LES_BANCS, RELEVE, SCRIPTS_SUIVIS, TESTS_DU_PLUGIN } from '../references/scripts/docs/poses-du-plugin.mjs';
import { originalDe, SOURCES } from './ecrire-scripts-poses.mjs';

const ECRITURE = 'skills/chaine/tickets/scripts/ecrire-scripts-poses.mjs';
const CONTROLE = 'scripts/docs/poses-du-plugin.mjs';
const VERSION = JSON.parse(readFileSync(join(RACINE, '.claude-plugin/plugin.json'), 'utf8')).version;
const ENV = { ...environnementDeBanc(), GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' };
const [UN, DEUX] = SCRIPTS_SUIVIS;
const dossiers = [];
after(() => {
  for (const d of dossiers) rmSync(d, { recursive: true, force: true });
});
const temporaire = (nom) => {
  const d = realpathSync(mkdtempSync(join(tmpdir(), `scripts-poses-${nom}-`)));
  dossiers.push(d);
  return d;
};

/** Un projet jouet, dépôt git, avec les scripts `scripts` du plugin et le bloc de `.prettierignore`. */
function projet({ scripts = SCRIPTS_SUIVIS, plugin = RACINE } = {}) {
  const d = temporaire('projet');
  execFileSync('git', ['init', '-q', d], { env: ENV });
  const p = {
    d,
    lire: (f) => readFileSync(join(d, f), 'utf8'),
    ecrire(f, texte) {
      mkdirSync(dirname(join(d, f)), { recursive: true });
      writeFileSync(join(d, f), texte);
    },
    retirer: (f) => rmSync(join(d, f), { recursive: true, force: true }),
    poser(f, depuis = plugin) {
      p.retirer(f);
      mkdirSync(dirname(join(d, f)), { recursive: true });
      copyFileSync(join(depuis, originalDe(f)), join(d, f));
    },
    ecriture: (depuis = plugin, { args = [], cwd = d, env = ENV } = {}) => spawnSync(process.execPath, [join(depuis, ECRITURE), ...args], { cwd, env, encoding: 'utf8' }),
    controle: () => spawnSync(process.execPath, [CONTROLE, '--check'], { cwd: d, env: ENV, encoding: 'utf8' }),
    releve: () => JSON.parse(p.lire(RELEVE)),
    changerLeReleve(change) {
      const r = p.releve();
      change(r);
      p.ecrire(RELEVE, `${JSON.stringify(r, null, 2)}\n`);
    },
  };
  for (const s of scripts) p.poser(s);
  if (scripts.includes(CONTROLE)) execFileSync(process.execPath, [CONTROLE], { cwd: d, env: ENV, stdio: 'ignore' });
  return p;
}

/** Une version neuve du plugin : ses dossiers posés et ce script, à la version `version`. */
function pluginNeuf(version = '99.0.0') {
  const d = temporaire('plugin');
  for (const s of [...Object.values(SOURCES).flat(), 'skills/chaine/tickets/scripts']) cpSync(join(RACINE, s), join(d, s), { recursive: true });
  mkdirSync(join(d, '.claude-plugin'));
  writeFileSync(join(d, '.claude-plugin/plugin.json'), JSON.stringify({ name: 'maj-skills', version }));
  return d;
}

const reussit = (r, cas) => assert.equal(r.status, 0, `${cas ?? ''}\n${r.stdout}${r.stderr}`);
const vert = (p, cas) => {
  const r = p.controle();
  assert.deepEqual([r.status, r.stderr], [0, ''], cas);
};
/** L'écriture sort en `code`, son message contient `attendu`, et le relevé n'a pas changé. */
function sansEcrire(p, code, attendu, options) {
  const chemin = join(p.d, RELEVE);
  const avant = existsSync(chemin) ? p.lire(RELEVE) : null;
  const r = p.ecriture(options?.plugin, options);
  assert.equal(r.status, code, `${attendu}\n${r.stdout}${r.stderr}`);
  assert.ok(r.stderr.includes(attendu), `« ${attendu} » dans ${r.stderr}`);
  assert.equal(existsSync(chemin) ? p.lire(RELEVE) : null, avant, 'relevé inchangé');
  return r;
}
const empreinteDe = (plugin, script) => empreinte(readFileSync(join(plugin, originalDe(script))));

test('l’écriture : le relevé exact, vert au contrôle, un second passage ne change rien, les absents nommés', () => {
  const absents = [UN, DEUX];
  const p = projet({ scripts: SCRIPTS_SUIVIS.filter((s) => !absents.includes(s)) });
  p.ecrire(ANCIENS_SCRIPTS[0].replace('.mjs', '-a-moi.mjs'), 'un script du projet');
  p.ecrire(SCRIPTS_SUIVIS[2], p.lire(SCRIPTS_SUIVIS[2]).replaceAll('\n', '\r\n'));
  const r = p.ecriture();
  reussit(r);
  const scripts = Object.fromEntries(SCRIPTS_SUIVIS.filter((s) => !absents.includes(s)).map((s) => [s, empreinteDe(RACINE, s)]));
  assert.equal(p.lire(RELEVE), `${JSON.stringify({ plugin: VERSION, scripts }, null, 2)}\n`, 'version, puis scripts triés, sans adaptes');
  assert.deepEqual(r.stdout.split('\n').filter((l) => l.includes('absent du projet')), absents.map((s) => `${s} : absent du projet, hors du relevé`));
  vert(p);
  const texte = p.lire(RELEVE);
  const encore = p.ecriture();
  reussit(encore);
  assert.match(encore.stdout, /déjà à jour/);
  assert.equal(p.lire(RELEVE), texte);
  p.ecrire(RELEVE, texte.replaceAll('\n', '\r\n'));
  reussit(p.ecriture());
  assert.equal(p.lire(RELEVE), texte.replaceAll('\n', '\r\n'), 'un relevé en CRLF ne change pas');
});

test('un script inscrit puis supprimé : l’écriture le dit une fois, et le retire du relevé', () => {
  const p = projet({ scripts: SCRIPTS_SUIVIS.filter((s) => s !== UN) });
  reussit(p.ecriture());
  p.retirer(DEUX);
  assert.equal(p.controle().status, 1, 'le contrôle refuse la suppression');
  const lignes = () => {
    const r = p.ecriture();
    reussit(r);
    return r.stdout.split('\n').filter((l) => l.includes('absent du projet'));
  };
  const jamais = `${UN} : absent du projet, hors du relevé`;
  assert.deepEqual(lignes(), [jamais, `${DEUX} : inscrit au relevé mais absent du projet, il sort du relevé ; le reposer si ce n'est pas voulu`]);
  assert.ok(!Object.hasOwn(p.releve().scripts, DEUX));
  vert(p);
  assert.deepEqual(lignes(), [jamais, `${DEUX} : absent du projet, hors du relevé`]);
});

test('l’écriture refuse : copie différente, dossier ou lien, déclaration fausse, script retiré, test resté, relevé ignoré par git', () => {
  for (const premiere of [true, false]) {
    const p = projet();
    if (!premiere) reussit(p.ecriture());
    const avec = (texte) => {
      p.retirer(DEUX);
      p.ecrire(DEUX, texte);
    };
    avec(`${readFileSync(join(RACINE, originalDe(DEUX)), 'utf8')} `);
    p.ecrire(UN, 'changé');
    const deux = sansEcrire(p, 1, `${DEUX} : diffère de l'original du plugin`);
    assert.ok(deux.stderr.includes(`${UN} : diffère de l'original du plugin`), 'chaque fichier est nommé');
    p.poser(UN);
    p.retirer(DEUX);
    mkdirSync(join(p.d, DEUX));
    sansEcrire(p, 1, `${DEUX} : n'est pas un fichier ordinaire`);
    p.retirer(DEUX);
    symlinkSync(join(RACINE, originalDe(DEUX)), join(p.d, DEUX));
    sansEcrire(p, 1, `${DEUX} : n'est pas un fichier ordinaire`);
    p.poser(DEUX);
    p.ecrire(ANCIENS_SCRIPTS[1], '');
    sansEcrire(p, 1, `${ANCIENS_SCRIPTS[1]} : le plugin ne pose plus ce script`);
    p.retirer(ANCIENS_SCRIPTS[1]);
    for (const [reste, attendu] of [['scripts/docs/vagues.test.mjs', 'test ou aide du plugin'], [AIDES_DES_TESTS[0], 'test ou aide du plugin'], [JOUER_LES_BANCS[1], 'le plugin ne pose plus ce fichier']]) {
      p.ecrire(reste, 'du plugin');
      sansEcrire(p, 1, `${reste} : ${attendu}`);
      p.retirer(reste);
    }
    for (const ignore of ['.claude/*', '.claude/', 'scripts-poses.json']) {
      p.ecrire('.gitignore', `${ignore}\n`);
      sansEcrire(p, 1, `${RELEVE} : ignoré par git ; ajouter la ligne « !${RELEVE} » au .gitignore`);
    }
    p.ecrire('.gitignore', `.claude/*\n!${RELEVE}\n`);
    reussit(p.ecriture(), 'la ligne ajoutée');
    vert(p);
  }
});

test('l’écriture refuse chaque déclaration fausse, comme le contrôle', () => {
  const p = projet();
  p.ecrire('scripts/docs/a-moi.test.mjs', '');
  p.ecrire(DEUX, 'adapté\n');
  const juste = { raison: 'r', tests: ['scripts/docs/a-moi.test.mjs'] };
  const cas = [
    [DEUX, { ...juste, raison: ' ' }, 'sa raison est vide'],
    [DEUX, { ...juste, tests: [] }, 'elle ne nomme aucun test'],
    [DEUX, { ...juste, tests: ['scripts/docs/b.test.mjs'] }, '« scripts/docs/b.test.mjs » (tests) est absent'],
    [DEUX, { ...juste, tests: ['scripts/docs/vagues.mjs'] }, "aucun de ses tests n'est un « *.test.mjs »"],
    [DEUX, { ...juste, fichiers: ['..'] }, "« .. » (fichiers) n'est pas un chemin du projet"],
    ['scripts/docs/a-moi.mjs', juste, "le plugin ne pose ni n'a posé ce script"],
    [ANCIENS_SCRIPTS[0], juste, 'le script est absent'],
    [UN, juste, 'la copie est celle du plugin'],
  ];
  for (const [script, declaration, attendu] of cas) {
    p.ecrire(RELEVE, JSON.stringify({ adaptes: { [DEUX]: juste, [script]: declaration } }));
    sansEcrire(p, 1, `${script} : déclaré sous « adaptes », mais ${attendu}`);
  }
});

test('l’usage et les pannes sortent en 2, le relevé inchangé', () => {
  const p = projet({ scripts: [UN] });
  sansEcrire(p, 2, 'usage : ', { args: ['--check'] });
  const { [UN]: valeur } = { [UN]: empreinteDe(RACINE, UN) };
  for (const texte of ['{', '{}', '[]', JSON.stringify({ plugin: VERSION }), JSON.stringify({ scripts: { [UN]: valeur } }), JSON.stringify({ plugin: VERSION, scripts: {}, adapte: {} }), JSON.stringify({ plugin: VERSION, adaptes: {} })]) {
    p.ecrire(RELEVE, texte);
    sansEcrire(p, 2, RELEVE);
  }
  p.retirer(RELEVE);
  mkdirSync(join(p.d, RELEVE));
  assert.equal(p.ecriture().status, 2, 'un dossier à la place du relevé');
  p.retirer('.claude');
  const dehors = temporaire('sans-git');
  const r = spawnSync(process.execPath, [join(RACINE, ECRITURE)], { cwd: dehors, env: { ...ENV, GIT_DIR: join(p.d, '.git') }, encoding: 'utf8' });
  assert.equal(r.status, 2, r.stderr);
  assert.match(r.stderr, /à lancer depuis le dépôt git du projet/);
  assert.deepEqual(readdirSync(dehors), []);
  const plugin = pluginNeuf();
  rmSync(join(plugin, originalDe(DEUX)));
  sansEcrire(p, 2, `${DEUX} : original introuvable`, { plugin });
  p.ecrire('.claude', 'un fichier à la place du dossier');
  assert.equal(p.ecriture().status, 2, 'l’écriture impossible est une panne, pas un refus');
});

test('une adaptation est gardée : à la première écriture, avec cette seule clé, puis à chaque passage', () => {
  const p = projet();
  const [retire] = ANCIENS_SCRIPTS;
  p.ecrire('scripts/docs/a-moi.test.mjs', '');
  p.ecrire(DEUX, 'adapté\n');
  p.ecrire(retire, 'du projet\n');
  const adaptes = { [retire]: { raison: 'un script du projet', tests: ['scripts/docs/a-moi.test.mjs'] }, [DEUX]: { tests: ['scripts/docs/a-moi.test.mjs'], fichiers: ['scripts/docs'], raison: 'le besoin du projet' } };
  p.ecrire(RELEVE, JSON.stringify({ adaptes }));
  assert.equal(p.controle().status, 1, 'le contrôle refuse un relevé incomplet');
  const premier = p.ecriture();
  reussit(premier);
  assert.doesNotMatch(premier.stdout, /a changé/);
  const { scripts, adaptes: gardes } = p.releve();
  assert.equal(JSON.stringify(gardes), JSON.stringify(adaptes), 'tel quel, ordre compris');
  assert.equal(scripts[DEUX], empreinteDe(RACINE, DEUX), "l'empreinte de l'original, pas celle de la copie");
  assert.ok(!Object.hasOwn(scripts, retire), 'un script retiré n’a pas d’empreinte');
  vert(p);
  const texte = p.lire(RELEVE);
  reussit(p.ecriture());
  assert.equal(p.lire(RELEVE), texte);
});

test('les étapes d’une base locale activées dans demarrage.mjs : refusées sans déclaration, acceptées avec elle', () => {
  const script = 'scripts/agent/demarrage.mjs';
  const p = projet();
  const agent = 'skills/chaine/socle-chaine-de-production/references/agent';
  p.ecrire('scripts/agent/regles.test.mjs', readFileSync(join(RACINE, agent, 'regles.test.mjs'), 'utf8'));
  const original = p.lire(script);
  const active = original.replace("/* , 'postgres', 'base-test' */", ", 'postgres', 'base-test'");
  assert.notEqual(active, original, 'les deux étapes sont activées');
  p.ecrire(script, active);
  sansEcrire(p, 1, `${script} : diffère de l'original du plugin`);
  p.ecrire(RELEVE, JSON.stringify({ adaptes: { [script]: { raison: 'le projet a une base locale', tests: ['scripts/agent/regles.test.mjs'] } } }));
  reussit(p.ecriture());
  vert(p);
  const plan = spawnSync(process.execPath, ['--test', '--test-reporter=tap', '--test-name-pattern=^planDemarrage', 'scripts/agent/regles.test.mjs'], { cwd: p.d, env: ENV, encoding: 'utf8' });
  reussit(plan, 'le test déclaré reste vert avec les étapes activées');
  assert.match(plan.stdout, /^# pass 1$/m);
});

/** Un projet dont `DEUX` est adapté depuis la version courante, et un plugin neuf où son original a changé. */
function adapteDepassee() {
  const p = projet();
  p.ecrire('scripts/docs/a-moi.test.mjs', '');
  p.ecrire(DEUX, 'adapté\n');
  p.ecrire(RELEVE, JSON.stringify({ adaptes: { [DEUX]: { raison: 'r', tests: ['scripts/docs/a-moi.test.mjs'] } } }));
  reussit(p.ecriture());
  const plugin = pluginNeuf();
  appendFileSync(join(plugin, originalDe(DEUX)), '// version neuve\n');
  return { p, plugin };
}

test('l’original a changé : dit à chaque passage, l’empreinte gardée ; l’adaptation reprise, plus rien', () => {
  const { p, plugin } = adapteDepassee();
  for (const passage of [1, 2]) {
    const r = p.ecriture(plugin);
    reussit(r);
    assert.ok(r.stdout.includes(`${DEUX} : adapté, et l'original du plugin a changé`), `passage ${passage}`);
    assert.deepEqual([p.releve().plugin, p.releve().scripts[DEUX]], ['99.0.0', empreinteDe(RACINE, DEUX)]);
    vert(p);
  }
  p.ecrire(DEUX, 'adapté\n// version neuve\n');
  p.changerLeReleve((r) => delete r.scripts[DEUX]);
  const reprise = p.ecriture(plugin);
  reussit(reprise);
  assert.doesNotMatch(reprise.stdout, /a changé/);
  assert.equal(p.releve().scripts[DEUX], empreinteDe(plugin, DEUX));
  vert(p);
  assert.doesNotMatch(p.ecriture(plugin).stdout, /a changé/);
});

test('une copie qui n’est plus adaptée : égale à l’ancien original ou au nouveau, elle est refusée', () => {
  for (const depuis of ['ancien', 'nouveau']) {
    const { p, plugin } = adapteDepassee();
    p.poser(DEUX, depuis === 'ancien' ? RACINE : plugin);
    sansEcrire(p, 1, `${DEUX} : déclaré sous « adaptes », mais la copie est celle du plugin`, { plugin });
  }
});

test('une repose réécrit le relevé : le contrôle refuse avant, accepte après', () => {
  const p = projet();
  reussit(p.ecriture());
  const plugin = pluginNeuf();
  appendFileSync(join(plugin, originalDe(UN)), '// version neuve\n');
  vert(p, 'publier une version du plugin n’y change rien');
  p.poser(UN, plugin);
  const avant = p.controle();
  assert.equal(avant.status, 1);
  assert.ok(avant.stderr.startsWith(`${UN} : n'est plus le fichier du plugin`), avant.stderr);
  sansEcrire(p, 1, `${UN} : diffère de l'original du plugin`);
  reussit(p.ecriture(plugin));
  assert.deepEqual([p.releve().plugin, p.releve().scripts[UN]], ['99.0.0', empreinteDe(plugin, UN)]);
  vert(p);
});

test('la racine est celle du dossier courant : d’un sous-dossier, avec un GIT_DIR hérité, par un lien symbolique', () => {
  const autre = projet({ scripts: [UN] });
  const p = projet();
  const lien = join(temporaire('lien'), 'ecrire.mjs');
  symlinkSync(join(RACINE, ECRITURE), lien);
  const env = { ...ENV, GIT_DIR: join(autre.d, '.git'), GIT_WORK_TREE: autre.d, GIT_INDEX_FILE: join(autre.d, '.git/index') };
  const r = spawnSync(process.execPath, [lien], { cwd: join(p.d, 'scripts/docs'), env, encoding: 'utf8' });
  reussit(r);
  assert.match(r.stdout, new RegExp(`écrit, ${SCRIPTS_SUIVIS.length} script\\(s\\)`));
  assert.ok(existsSync(join(p.d, RELEVE)));
  assert.ok(!existsSync(join(p.d, 'scripts/docs/.claude')) && !existsSync(join(autre.d, RELEVE)));
  vert(p);
});

test('chaque script suivi a son original, celui de la pose', () => {
  const poses = new Map();
  const noter = (dossier, vers) => {
    for (const e of readdirSync(join(RACINE, dossier), { withFileTypes: true })) if (e.isFile()) poses.set(`${vers}/${e.name}`, [...(poses.get(`${vers}/${e.name}`) ?? []), `${dossier}/${e.name}`]);
  };
  for (const famille of readdirSync(join(RACINE, 'skills')))
    for (const skill of readdirSync(join(RACINE, 'skills', famille))) {
      const base = `skills/${famille}/${skill}/references`;
      if (existsSync(join(RACINE, base, 'agent'))) noter(`${base}/agent`, destinationDuDossier(`${base}/agent`));
      if (existsSync(join(RACINE, base, 'scripts')))
        for (const d of readdirSync(join(RACINE, base, 'scripts'))) noter(`${base}/scripts/${d}`, destinationDuDossier(`${base}/scripts/${d}`));
    }
  for (const [dossier, vers] of VOISINS_PAR_DOSSIER) noter(dossier, vers);
  assert.deepEqual(SCRIPTS_SUIVIS.map((s) => [s, [originalDe(s)]]), SCRIPTS_SUIVIS.map((s) => [s, poses.get(s)]));
});

for (const ci of ['circleci', 'actions'])
  test(`une pose neuve de la chaîne sous ${ci}, relevé écrit : aucun test ni aide du plugin, et le contrôle est vert`, () => {
    const d = temporaire('pose');
    poserLaChaineSeule(d, { ci, tests: true, anchorpost: true });
    execFileSync('git', ['init', '-q', d], { env: ENV });
    const poses = readdirSync(join(d, 'scripts'), { recursive: true }).map((f) => `scripts/${f}`);
    assert.ok(poses.includes('scripts/verify/tests-du-projet.mjs'), 'la pose se lit');
    assert.deepEqual(poses.filter((f) => f.endsWith('.test.mjs') || TESTS_DU_PLUGIN.includes(f)), []);
    const jouer = (script, ...args) => spawnSync(process.execPath, [script, ...args], { cwd: d, env: ENV, encoding: 'utf8' });
    const avant = jouer(CONTROLE, '--check');
    assert.equal(avant.status, 1, 'avant l’écriture');
    assert.match(avant.stderr, /\.claude\/scripts-poses\.json : absent/);
    reussit(jouer(join(RACINE, ECRITURE)));
    const r = jouer(CONTROLE, '--check');
    assert.deepEqual([r.status, r.stderr], [0, ''], r.stdout);
    assert.equal(execFileSync('git', ['status', '--porcelain', '--', RELEVE], { cwd: d, env: ENV, encoding: 'utf8' }), `?? ${RELEVE}\n`, 'git voit le relevé');
  });
