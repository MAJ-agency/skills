// Banc de `retirer-les-tests.mjs` : la commande se joue dans un projet jouet, avec les vrais fichiers du plugin, ceux
// d'aujourd'hui et ceux de versions anciennes lues dans l'historique de ce dépôt.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { chmodSync, copyFileSync, cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { environnementDeBanc } from '../../../monorepo/socle-monorepo/references/scripts/docs/environnement-de-banc.mjs';
import { ANCIENS_SCRIPTS, FICHIERS_POSES, FICHIERS_RETIRES, JOUER_LES_BANCS, RELEVE, SCRIPTS_SUIVIS, TESTS_DU_PLUGIN } from '../references/scripts/docs/poses-du-plugin.mjs';
import { comparerLesVersions } from './comparer-copies.mjs';
import { aidesCitees } from './retirer-les-tests.mjs';

const PLUGIN = realpathSync(fileURLToPath(new URL('../../../..', import.meta.url)));
const COMMANDE = join(PLUGIN, 'skills/chaine/tickets/scripts/retirer-les-tests.mjs');
const EMPREINTES = JSON.parse(readFileSync(join(PLUGIN, 'skills/chaine/tickets/scripts/empreintes.json'), 'utf8'));
const { NODE_TEST_CONTEXT, ...SANS_CONTEXTE } = environnementDeBanc();
const ENV = { ...SANS_CONTEXTE, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' };
const tmp = realpathSync(mkdtempSync(join(tmpdir(), 'retirer-')));
after(() => rmSync(tmp, { recursive: true, force: true }));
let rang = 0;

/** Le contenu de la version la plus ancienne ou la plus récente d'un fichier que le plugin a publié. */
function publie(chemin, { ancien = false } = {}) {
  const { original, versions } = EMPREINTES[chemin];
  if (original !== null && !ancien) return readFileSync(join(PLUGIN, original));
  const { objet } = [...versions].sort((a, b) => comparerLesVersions(a.plugin, b.plugin)).at(ancien ? 0 : -1);
  return execFileSync('git', ['cat-file', 'blob', objet], { cwd: PLUGIN, env: ENV, maxBuffer: 1 << 26 });
}
/** Les tests et les aides qu'un projet a reçus jusqu'à la 10.16.0. */
const NES_APRES = ['scripts/chaine/lots-contenu.test.mjs', 'scripts/chaine/lots-jouet.mjs', 'scripts/chaine/lots-reprise.test.mjs', 'scripts/verify/tests-du-projet.test.mjs'];
const RECUS = [...TESTS_DU_PLUGIN.filter((c) => !NES_APRES.includes(c)), ...JOUER_LES_BANCS].sort();

/** Un projet jouet, dépôt git ; `duPlugin` : les chemins posés à leur contenu publié. */
function projet(duPlugin = []) {
  const d = join(tmp, String(++rang));
  mkdirSync(d);
  execFileSync('git', ['init', '-q', d], { env: ENV });
  const p = {
    d,
    ecrire(f, texte) {
      mkdirSync(dirname(join(d, f)), { recursive: true });
      writeFileSync(join(d, f), texte);
    },
    lire: (f) => readFileSync(join(d, f), 'utf8'),
    retirer: (f) => rmSync(join(d, f), { recursive: true, force: true }),
    poser: (...chemins) => chemins.forEach((c) => p.ecrire(c, publie(c))),
    declarer: (adaptes) => p.ecrire(RELEVE, JSON.stringify({ adaptes: Object.fromEntries(Object.entries(adaptes).map(([s, a]) => [s, { raison: 'r', tests: [], ...a }])) })),
    jouer: ({ args = [], cwd = d, env = ENV, commande = COMMANDE } = {}) => spawnSync(process.execPath, [commande, ...args], { cwd, env, encoding: 'utf8' }),
    /** Tout l'arbre, sans `.git` : `{ <chemin>: <octets ou nature> }`. */
    arbre() {
      const vus = {};
      const parcourir = (sous) => {
        for (const e of readdirSync(join(d, sous), { withFileTypes: true })) {
          const f = sous ? `${sous}/${e.name}` : e.name;
          if (f === '.git') continue;
          if (e.isDirectory()) {
            vus[f] = 'dossier';
            parcourir(f);
          } else vus[f] = e.isSymbolicLink() ? 'lien' : readFileSync(join(d, f)).toString('latin1');
        }
      };
      parcourir('');
      return vus;
    },
  };
  p.poser(...duPlugin);
  return p;
}
/** La commande réussit avec exactement cette sortie ; seuls les fichiers `supprimes` ont quitté l'arbre. */
function retire(p, supprimes, gardes = [], options) {
  const avant = p.arbre();
  const r = p.jouer(options);
  const lignes = [...supprimes.map((c) => `supprimé : ${c}`), ...gardes.map(([c, par]) => `gardé : ${c}, déclaré par ${par}`), `retirer-les-tests : ${supprimes.length} supprimé(s), ${gardes.length} gardé(s)`];
  assert.deepEqual([r.status, r.stderr, r.stdout], [0, '', `${lignes.join('\n')}\n`]);
  for (const c of supprimes) delete avant[c];
  assert.deepEqual(p.arbre(), avant, 'aucun autre changement');
}
/** La commande sort en `code`, avec exactement ces lignes d'erreur, et rien ne change. */
function refuse(p, code, lignes, options) {
  const avant = p.arbre();
  const r = p.jouer(options);
  assert.deepEqual([r.status, r.stdout, r.stderr.split('\n').slice(0, -1)], [code, '', lignes]);
  assert.deepEqual(p.arbre(), avant, 'rien ne change');
}
const total = (refus) => [...refus, `retirer-les-tests : ${refus.length} refus, rien n'est supprimé`];
const modifie = (c) => `${c} : modifié par le projet ; le comparer, puis le supprimer, le renommer s'il devient un test du projet, ou le nommer sous « tests » ou « fichiers » de la déclaration d'un script adapté, dans ${RELEVE}`;
const besoin = (aide, fichier) => `${aide} : ${fichier} en a besoin ; la nommer sous « fichiers » de la déclaration du script adapté, ou, pour un test du projet, la copier sous un autre nom et changer le test`;
const DOCS = 'scripts/docs/depot-jouet.mjs';
const CHAINE = 'scripts/chaine/depot-jouet.mjs';
const ENVIRONNEMENT = 'scripts/docs/environnement-de-banc.mjs';
const FAUX_GH = 'scripts/chaine/faux-gh.mjs';

test('le retrait : les 94 tests et aides d’un projet d’avant partent, et aucun autre fichier ne change', () => {
  const p = projet();
  assert.equal(RECUS.length, 94);
  RECUS.forEach((c, i) => {
    const texte = publie(c, { ancien: i % 2 === 0 });
    p.ecrire(c, i % 3 === 0 ? texte.toString('utf8').replaceAll('\n', '\r\n') : texte);
  });
  p.poser(...SCRIPTS_SUIVIS);
  for (const [dossier, noms] of Object.entries(FICHIERS_POSES)) for (const n of noms.filter((n) => n.endsWith('.json'))) p.ecrire(dossier + n, '{}\n');
  p.ecrire('scripts/docs/a-moi.test.mjs', 'du projet\n');
  p.ecrire('package.json', '{ "scripts": { "check:bancs": "node scripts/verify/jouer-les-bancs.mjs" } }\n');
  p.ecrire('scripts/check.mjs', 'check:bancs\n');
  retire(p, RECUS);
});

test('plus rien à retirer : un second passage, puis un projet sans aucun test, sortent en 0', () => {
  const p = projet(['scripts/docs/vagues.test.mjs', DOCS, ENVIRONNEMENT, ...ANCIENS_SCRIPTS]);
  retire(p, [...ANCIENS_SCRIPTS, DOCS, ENVIRONNEMENT, 'scripts/docs/vagues.test.mjs'].sort());
  retire(p, []);
  retire(projet(), []);
});

test('un fichier modifié arrête tout : chacun est nommé, avec ce qui le distingue, et rien n’est supprimé', () => {
  const p = projet(['scripts/docs/couts.test.mjs', 'scripts/ci/perimetre.test.mjs']);
  const reformate = 'scripts/docs/identifiants.test.mjs';
  const [change, dossier, lien] = ['scripts/ci/index-a-jour.test.mjs', 'scripts/verify/ci.test.mjs', 'scripts/verify/preuves.test.mjs'];
  p.ecrire(reformate, `// un commentaire de plus\n${publie(reformate)}`);
  p.ecrire(change, `${publie(change)}1`);
  mkdirSync(join(p.d, dossier), { recursive: true });
  symlinkSync(join(PLUGIN, EMPREINTES[lien].original), join(p.d, lien));
  p.ecrire(ANCIENS_SCRIPTS[1], 'changé\n');
  p.ecrire('scripts/verify/jouer-les-bancs.mjs', 'changé\n');
  const { plugin, objet } = EMPREINTES[reformate].versions.filter((v) => v.objet === execFileSync('git', ['hash-object', '--no-filters', EMPREINTES[reformate].original], { cwd: PLUGIN, env: ENV, encoding: 'utf8' }).trim())[0];
  refuse(p, 1, total([
    modifie(change),
    `${reformate} : la mise en forme diffère de la version ${plugin} du plugin (objet ${objet}) et le code peut différer ; le comparer, puis le supprimer, ou le nommer sous « tests » ou « fichiers » de la déclaration d'un script adapté, dans ${RELEVE}`,
    `${ANCIENS_SCRIPTS[1]} : le plugin ne pose plus ce script, et le projet l'a modifié ; le comparer, puis le supprimer, ou le déclarer sous « adaptes » de ${RELEVE}`,
    modifie(dossier),
    'scripts/verify/jouer-les-bancs.mjs : modifié par le projet, et aucune déclaration ne garde ce fichier ; reprendre le changement ailleurs, puis le supprimer',
    modifie(lien),
  ]));
  p.declarer({ 'scripts/verify/ci.mjs': { tests: [dossier], fichiers: ['scripts/verify/jouer-les-bancs.mjs', 'scripts/verify'] } });
  const r = p.jouer();
  assert.equal(r.status, 1);
  assert.ok(!r.stderr.includes(dossier) && r.stderr.includes('jouer-les-bancs.mjs : modifié'), 'une déclaration garde un test, jamais jouer-les-bancs ni un dossier entier');
  assert.ok(r.stderr.includes(modifie(lien)));
});

test('ce qui est déclaré reste, modifié ou non ; un fichier déclaré deux fois a une seule ligne', () => {
  const [intact, change] = ['scripts/docs/identifiants.test.mjs', 'scripts/ci/perimetre.test.mjs'];
  const p = projet([intact, 'scripts/ci/index-a-jour.test.mjs', ENVIRONNEMENT, ANCIENS_SCRIPTS[0]]);
  p.ecrire(change, 'adapté\n');
  p.ecrire(ANCIENS_SCRIPTS[1], 'au projet\n');
  p.declarer({
    'scripts/docs/next-id.mjs': { fichiers: [ENVIRONNEMENT] },
    'scripts/docs/identifiants.mjs': { tests: [intact], fichiers: [ENVIRONNEMENT, 'scripts/docs/absent.test.mjs'] },
    'scripts/ci/perimetre.mjs': { tests: [change] },
    [ANCIENS_SCRIPTS[1]]: {},
  });
  retire(p, [ANCIENS_SCRIPTS[0], 'scripts/ci/index-a-jour.test.mjs'], [
    [change, 'scripts/ci/perimetre.mjs'],
    [ENVIRONNEMENT, 'scripts/docs/identifiants.mjs, scripts/docs/next-id.mjs'],
    [intact, 'scripts/docs/identifiants.mjs'],
    [ANCIENS_SCRIPTS[1], ANCIENS_SCRIPTS[1]],
  ]);
});

test('la base locale activée : regles.test.mjs, déclaré par demarrage.mjs, reste seul et passe ; l’écriture et le contrôle sont verts', () => {
  const [script, sonTest] = ['scripts/agent/demarrage.mjs', 'scripts/agent/regles.test.mjs'];
  const p = projet([...SCRIPTS_SUIVIS, ...TESTS_DU_PLUGIN]);
  const active = p.lire(script).replace("/* , 'postgres', 'base-test' */", ", 'postgres', 'base-test'");
  assert.notEqual(active, p.lire(script));
  p.ecrire(script, active);
  // La déclaration que donnent la note de version et `reposer-un-projet-equipe.md`.
  p.ecrire(RELEVE, '{ "adaptes": { "scripts/agent/demarrage.mjs": { "raison": "La base locale est activée.", "tests": ["scripts/agent/regles.test.mjs"] } } }');
  retire(p, TESTS_DU_PLUGIN.filter((c) => c !== sonTest).sort(), [[sonTest, script]]);
  const jouer = (...args) => spawnSync(process.execPath, args, { cwd: p.d, env: ENV, encoding: 'utf8' });
  for (const args of [['--test', sonTest], ['scripts/docs/poses-du-plugin.mjs'], [join(dirname(COMMANDE), 'ecrire-scripts-poses.mjs')], ['scripts/docs/poses-du-plugin.mjs', '--check']]) {
    const r = jouer(...args);
    assert.equal(r.status, 0, `${args.join(' ')}\n${r.stdout}${r.stderr}`);
  }
});

test('une aide encore utile arrête tout : les aides et celles qu’elles appellent, nommées en un passage', () => {
  // Un test gardé, par `./` ; ses aides ne sont pas déclarées.
  const vagues = 'scripts/docs/vagues.test.mjs';
  let p = projet([vagues, DOCS, ENVIRONNEMENT, CHAINE, FAUX_GH, 'scripts/docs/couts.test.mjs']);
  p.declarer({ 'scripts/docs/vagues.mjs': { tests: [vagues] } });
  refuse(p, 1, total([besoin(DOCS, vagues), besoin(ENVIRONNEMENT, DOCS)]));
  // Par `../docs/`, puis par `new URL(nom, DOCS)` depuis un dossier qui n'a pas d'aide : toutes celles de ce nom.
  const [tickets, commandes] = ['scripts/verify/tickets.test.mjs', 'scripts/agent/garde-commandes.test.mjs'];
  p = projet([tickets, DOCS, ENVIRONNEMENT, CHAINE, FAUX_GH]);
  p.declarer({ 'scripts/verify/tickets.mjs': { tests: [tickets] } });
  refuse(p, 1, total([besoin(DOCS, tickets), besoin(ENVIRONNEMENT, DOCS)]));
  p = projet([commandes, DOCS, ENVIRONNEMENT, CHAINE, FAUX_GH]);
  p.declarer({ 'scripts/agent/garde-commandes.mjs': { tests: [commandes] } });
  refuse(p, 1, total([besoin(CHAINE, commandes), besoin(CHAINE, FAUX_GH), besoin(FAUX_GH, CHAINE), besoin(DOCS, commandes), besoin(ENVIRONNEMENT, CHAINE), besoin(ENVIRONNEMENT, DOCS)]));
  // Un test du projet : dans un des six dossiers, puis dans `apps/`, suivi par git ou non.
  for (const moi of ['scripts/chaine/a-moi.test.mjs', 'apps/api/a-moi.test.ts', 'apps/api/essai.sh']) {
    p = projet([DOCS, ENVIRONNEMENT, FAUX_GH]); // sans l'autre aide, que faux-gh.mjs cite
    p.ecrire(moi, 'faux-gh.mjs\n');
    refuse(p, 1, total([besoin(FAUX_GH, moi)]));
    execFileSync('git', ['add', moi], { cwd: p.d, env: ENV });
    refuse(p, 1, total([besoin(FAUX_GH, moi)]));
    p.ecrire(moi, 'mon-faux-gh.mjs\n');
    retire(p, [FAUX_GH, DOCS, ENVIRONNEMENT]);
  }
  // Ce que git ignore n'est pas du projet, un script suivi ne fait que citer.
  p = projet([DOCS, 'scripts/docs/vagues.mjs']);
  p.ecrire('.gitignore', 'dist/\n');
  p.ecrire('dist/a.mjs', 'docs/depot-jouet.mjs');
  p.ecrire('scripts/docs/vagues.mjs', '// depot-jouet.mjs\n');
  p.ecrire('notes.md', 'depot-jouet.mjs');
  retire(p, [DOCS]);
});

test('aidesCitees : le dossier écrit, sinon celui du fichier, sinon toutes celles de ce nom', () => {
  const cas = [
    ["import './depot-jouet.mjs'", 'scripts/docs/a.test.mjs', [DOCS]],
    ["import './depot-jouet.mjs'", 'scripts/chaine/a.test.mjs', [CHAINE]],
    ["import '../docs/depot-jouet.mjs'", 'scripts/chaine/a.test.mjs', [DOCS]],
    ["join(d, 'chaine/depot-jouet.mjs')", 'scripts/docs/a.test.mjs', [CHAINE]],
    ["new URL('depot-jouet.mjs', DOCS)", 'scripts/agent/a.test.mjs', [CHAINE, DOCS]],
    ['// environnement-de-banc.mjs', 'scripts/chaine/a.test.mjs', [ENVIRONNEMENT]],
    ['depot-jouet.mjs', 'scripts/docs/sous/a.test.mjs', [CHAINE, DOCS]],
    ["import './depot-jouet.mjs'\r\n// faux-gh.mjs\r\n", 'scripts/docs/a.test.mjs', [FAUX_GH, DOCS]],
    ['mon-depot-jouet.mjs, depot-jouet.mjsx, faux-gh', 'scripts/docs/a.test.mjs', []],
  ];
  for (const [texte, chemin, attendues] of cas) assert.deepEqual(aidesCitees(texte, chemin).sort(), attendues, `${texte} (${chemin})`);
});

test('les aides déclarées restent : un script adapté garde son test et ses aides, et le test passe ensuite', () => {
  const sonTest = 'scripts/docs/vagues.test.mjs';
  const p = projet([...SCRIPTS_SUIVIS, ...TESTS_DU_PLUGIN]);
  p.ecrire('scripts/docs/vagues.mjs', `${p.lire('scripts/docs/vagues.mjs')}// adapté\n`);
  p.declarer({ 'scripts/docs/vagues.mjs': { tests: [sonTest], fichiers: [DOCS, ENVIRONNEMENT] } });
  const gardes = [DOCS, ENVIRONNEMENT, sonTest];
  retire(p, TESTS_DU_PLUGIN.filter((c) => !gardes.includes(c)).sort(), gardes.map((c) => [c, 'scripts/docs/vagues.mjs']));
  const r = spawnSync(process.execPath, ['scripts/verify/tests-du-projet.mjs'], { cwd: p.d, env: ENV, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.ok(r.stdout.startsWith(`check:tests-du-projet — 1 fichier(s) de test :\n${sonTest}\n`), r.stdout);
});

test('ce que la commande ne touche pas : un script suivi modifié, un JSON, un test du projet', () => {
  const p = projet(['scripts/docs/couts.mjs', 'scripts/docs/identifiants.test.mjs']);
  p.ecrire('scripts/docs/vagues.mjs', 'modifié\n');
  p.ecrire('scripts/ci/jobs.json', '{ "mien": true }\n');
  p.ecrire('scripts/docs/mes-couts.test.mjs', 'du projet\r\n');
  retire(p, ['scripts/docs/identifiants.test.mjs']);
});

test('l’usage et les pannes sortent en 2, et rien n’est supprimé', () => {
  const vagues = 'scripts/docs/vagues.test.mjs';
  const p = projet([vagues]);
  refuse(p, 2, ['usage : node retirer-les-tests.mjs, sans argument, depuis le projet'], { args: ['--check'] });
  const panne = (projetEnPanne, attendu, options) => {
    const avant = projetEnPanne.arbre();
    const r = projetEnPanne.jouer(options);
    assert.deepEqual([r.status, r.stdout], [2, ''], r.stderr);
    assert.ok(r.stderr.startsWith('retirer-les-tests : ') && r.stderr.includes(attendu), r.stderr);
    assert.deepEqual(projetEnPanne.arbre(), avant);
  };
  for (const texte of ['{', '[]', '{}', '{ "adaptes": { "scripts/docs/vagues.mjs": {} } }']) {
    p.ecrire(RELEVE, texte);
    panne(p, RELEVE);
  }
  p.retirer(RELEVE);
  const dehors = join(tmp, 'sans-git');
  mkdirSync(join(dehors, 'scripts/docs'), { recursive: true });
  writeFileSync(join(dehors, vagues), publie(vagues));
  panne(p, "n'est pas dans l'arbre de travail d'un dépôt git", { cwd: dehors, env: { ...ENV, GIT_DIR: join(p.d, '.git') } });
  assert.ok(existsSync(join(dehors, vagues)));
  // Un dossier posé, puis `scripts/`, qui est un lien : les fichiers sont ailleurs.
  const ailleurs = projet([vagues]);
  const lie = projet(['scripts/ci/perimetre.test.mjs']);
  symlinkSync(join(ailleurs.d, 'scripts/docs'), join(lie.d, 'scripts/docs'));
  panne(lie, 'scripts/docs : lien symbolique');
  const toutLie = projet();
  symlinkSync(join(ailleurs.d, 'scripts'), join(toutLie.d, 'scripts'));
  panne(toutLie, 'scripts : lien symbolique');
  assert.ok(lstatSync(join(ailleurs.d, vagues)).isFile());
  // Le relevé du plugin, dans une copie de la commande : illisible, puis sans un des fichiers.
  const plugin = join(tmp, 'plugin');
  for (const s of ['skills/chaine/tickets/scripts', 'skills/chaine/tickets/references/scripts/docs']) cpSync(join(PLUGIN, s), join(plugin, s), { recursive: true });
  const commande = join(plugin, 'skills/chaine/tickets/scripts/retirer-les-tests.mjs');
  const { [vagues]: _, ...reste } = EMPREINTES;
  for (const [texte, attendu] of [['{', 'relevé illisible'], [JSON.stringify(reste), `relevé du plugin incomplet : ${vagues}`]]) {
    writeFileSync(join(plugin, 'skills/chaine/tickets/scripts/empreintes.json'), texte);
    panne(p, attendu, { commande });
  }
  copyFileSync(join(PLUGIN, 'skills/chaine/tickets/scripts/empreintes.json'), join(plugin, 'skills/chaine/tickets/scripts/empreintes.json'));
  retire(p, [vagues], [], { commande });
});

test('un dossier où l’on ne peut pas écrire arrête tout avant la première suppression', () => {
  // `root` passe outre les droits : sous ce compte, la commande et son dépôt sont donnés à un autre utilisateur.
  const autre = process.getuid() === 0 ? { uid: 65534, gid: 65534 } : {};
  const [premier, refuse] = ['scripts/ci/perimetre.test.mjs', 'scripts/docs/vagues.test.mjs'];
  const p = projet([premier, refuse]);
  // Une copie du plugin, que cet utilisateur peut lire où que soit ce dépôt.
  const plugin = join(tmp, 'plugin-lisible');
  for (const s of ['skills/chaine/tickets/scripts', 'skills/chaine/tickets/references/scripts/docs']) cpSync(join(PLUGIN, s), join(plugin, s), { recursive: true });
  if (autre.uid !== undefined) {
    chmodSync(tmp, 0o755);
    execFileSync('chmod', ['-R', 'a+rX', plugin]);
    execFileSync('chown', ['-R', `${autre.uid}:${autre.gid}`, p.d]);
  }
  const jouer = () => spawnSync(process.execPath, [join(plugin, 'skills/chaine/tickets/scripts/retirer-les-tests.mjs')], { cwd: p.d, env: ENV, encoding: 'utf8', ...autre });
  const dossier = join(p.d, dirname(refuse));
  const avant = p.arbre();
  chmodSync(dossier, 0o555);
  try {
    const essai = spawnSync(process.execPath, ['-e', `require('node:fs').unlinkSync(${JSON.stringify(join(p.d, refuse))})`], { cwd: p.d, env: ENV, encoding: 'utf8', ...autre });
    assert.match(essai.stderr, /EACCES/, 'le système refuse vraiment la suppression');
    const r = jouer();
    assert.deepEqual([r.status, r.stdout], [2, ''], r.stderr);
    assert.ok(r.stderr.startsWith('retirer-les-tests : EACCES') && r.stderr.includes(dossier), r.stderr);
    assert.deepEqual(p.arbre(), avant, 'le fichier du dossier ouvert, premier dans l’ordre, est resté');
  } finally {
    chmodSync(dossier, 0o755);
  }
  const r = jouer();
  assert.deepEqual([r.status, r.stderr], [0, '']);
  assert.equal(r.stdout, `supprimé : ${premier}\nsupprimé : ${refuse}\nretirer-les-tests : 2 supprimé(s), 0 gardé(s)\n`);
});

test('la racine est celle du dossier courant : d’un sous-dossier, avec un GIT_DIR hérité, par un lien symbolique', () => {
  const vagues = 'scripts/docs/vagues.test.mjs';
  const [autre, p] = [projet([vagues]), projet([vagues])];
  mkdirSync(join(p.d, 'apps/api'), { recursive: true });
  const commande = join(tmp, 'retirer-lien.mjs');
  symlinkSync(COMMANDE, commande);
  retire(p, [vagues], [], { commande, cwd: join(p.d, 'apps/api'), env: { ...ENV, GIT_DIR: join(autre.d, '.git'), GIT_WORK_TREE: autre.d, GIT_INDEX_FILE: join(autre.d, '.git/index') } });
  assert.ok(existsSync(join(autre.d, vagues)));
  assert.equal(FICHIERS_RETIRES.filter((c) => existsSync(join(p.d, c))).length, 0);
});
