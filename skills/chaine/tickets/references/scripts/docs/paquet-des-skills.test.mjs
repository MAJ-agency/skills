// L'emplacement du paquet `@maj-agency/skills` (`paquet-des-skills.mjs`) : le réglage, la lecture du paquet dans le
// dossier qu'il nomme, l'installation de ce dossier, avec un faux `pnpm`.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, cpSync, existsSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { ENV, dossierTemporaire, lierLePaquet, scripts } from './depot-jouet.mjs';

const LOCK = "lockfileVersion: '9.0'\n";
const OUTILS = { 'outils/package.json': '{}\n', 'outils/pnpm-workspace.yaml': 'packages: ["."]\n', 'outils/pnpm-lock.yaml': LOCK };
/** Un projet jouet qui porte les scripts posés ; `paquet` : la clé du contrat (`undefined` : sans elle). */
function projet({ paquet, fichiers = {} } = {}) {
  const racine = dossierTemporaire('emplacement-');
  cpSync(scripts(), join(racine, 'scripts'), { recursive: true });
  const tous = { '.claude/chaine.json': JSON.stringify({ paquet }), ...fichiers };
  for (const [chemin, texte] of Object.entries(tous)) {
    mkdirSync(dirname(join(racine, chemin)), { recursive: true });
    writeFileSync(join(racine, chemin), texte);
  }
  return racine;
}
/** Un `pnpm` qui note ses arguments et son dossier, pose le témoin de l'installation, et sort au code dit. */
function fauxPnpm(racine, { code = 0, dit = '' } = {}) {
  const bin = join(racine, 'bin');
  mkdirSync(bin, { recursive: true });
  writeFileSync(join(bin, 'pnpm'), `#!/bin/sh\necho "$PWD $*" >> "${racine}/appels"\n[ -z "${dit}" ] || echo "${dit}" >&2\n[ ${code} = 0 ] && mkdir -p outils/node_modules/.pnpm && echo autre > outils/node_modules/.pnpm/lock.yaml\nexit ${code}\n`);
  chmodSync(join(bin, 'pnpm'), 0o755);
  return `${bin}:${process.env.PATH}`;
}
const lancer = (racine, args, PATH = process.env.PATH) =>
  spawnSync(process.execPath, [join(racine, 'scripts/docs/paquet-des-skills.mjs'), ...args], { cwd: racine, env: { ...ENV, PATH }, encoding: 'utf8' });
const appels = (racine) => (existsSync(join(racine, 'appels')) ? readFileSync(join(racine, 'appels'), 'utf8').trim().split('\n') : []);
const charger = (racine) => import(pathToFileURL(join(racine, 'scripts/docs/paquet-des-skills.mjs')).href);

test('le réglage : absent, contrat absent ou pas du JSON, rien ; un nom de dossier de la racine ; toute autre forme refusée, sortie 2', () => {
  for (const contrat of ['{}', 'null', '[]', '{ cassé']) assert.deepEqual([contrat, lancer(projet({ fichiers: { '.claude/chaine.json': contrat } }), ['dossier']).stdout], [contrat, '\n']);
  const sans = projet();
  rmSync(join(sans, '.claude'), { recursive: true });
  assert.equal(lancer(sans, ['dossier']).status, 0);
  for (const dossier of ['outils', '_outils', 'mes-outils.2']) assert.equal(lancer(projet({ paquet: { dossier } }), ['dossier']).stdout, `${dossier}\n`);
  for (const paquet of [null, 'outils', [], {}, { dossier: '' }, { dossier: 3 }, { dossier: '..' }, { dossier: '../a' }, { dossier: 'a/b' }, { dossier: '/a' }, { dossier: '.git' }, { dossier: '-C' }, { dossier: 'a b' }, { dossier: 'a\n' }, { dossier: 'a', autre: 1 }]) {
    const r = lancer(projet({ paquet }), ['dossier']);
    assert.equal(r.status, 2, JSON.stringify(paquet));
    assert.match(r.stderr, /^paquet-des-skills : \.claude\/chaine\.json : `paquet` illisible \(/);
  }
  for (const args of [[], ['autre'], ['installer', 'x']]) assert.equal(lancer(sans, args).status, 2);
});

test('le paquet : lu à la racine sans réglage ; avec lui, dans son dossier seulement ; absent ou sans `./preuves`, `null` ; un paquet cassé remonte', async () => {
  const racine = projet();
  assert.equal(await (await charger(racine)).importerLePaquet(), null);
  const aLaRacine = projet();
  lierLePaquet(aLaRacine);
  assert.equal(typeof (await (await charger(aLaRacine)).importerLePaquet()).rapport, 'function');

  const aPart = projet({ paquet: { dossier: 'outils' } });
  lierLePaquet(aPart);
  const m = await charger(aPart);
  assert.equal(await m.importerLePaquet(), null, 'celui de la racine ne remplace pas celui du dossier');
  assert.equal(m.commandeDInstallation(), 'pnpm --dir outils add -D @maj-agency/skills@^0.1.0 (par une personne)');
  mkdirSync(join(aPart, 'outils'), { recursive: true });
  writeFileSync(join(aPart, 'outils/pnpm-lock.yaml'), LOCK);
  assert.equal(m.commandeDInstallation(), 'node scripts/docs/paquet-des-skills.mjs installer');
  lierLePaquet(join(aPart, 'outils'));
  assert.equal(typeof (await m.importerLePaquet()).rapport, 'function');

  const faux = (fichiers) => projet({ paquet: { dossier: 'outils' }, fichiers: Object.fromEntries(Object.entries(fichiers).map(([f, t]) => [`outils/node_modules/@maj-agency/skills/${f}`, t])) });
  const manifeste = (exports) => JSON.stringify({ name: '@maj-agency/skills', type: 'module', exports });
  assert.equal(await (await charger(faux({ 'package.json': manifeste({ '.': './index.mjs' }) }))).importerLePaquet(), null);
  const casse = await charger(faux({ 'package.json': manifeste({ './preuves': './p.mjs' }), 'p.mjs': "import 'introuvable-xyz';\n" }));
  await assert.rejects(casse.importerLePaquet(), /introuvable-xyz/);
});

test('installer : sans réglage, à jour ou `node_modules` lié, rien ; lockfile changé, `pnpm` joué dans le dossier ; en échec, dit et sortie 0 ; un fichier du dossier absent, sortie 2', () => {
  const sans = projet();
  assert.deepEqual([lancer(sans, ['installer'], fauxPnpm(sans)).status, appels(sans)], [0, []]);

  const racine = projet({ paquet: { dossier: 'outils' }, fichiers: OUTILS });
  const PATH = fauxPnpm(racine);
  const r = lancer(racine, ['installer'], PATH);
  assert.deepEqual([r.status, r.stdout], [0, 'paquet-des-skills : outils installé\n']);
  assert.equal(appels(racine).length, 1);
  assert.ok(appels(racine)[0].endsWith(' --dir outils install --frozen-lockfile --prefer-offline'), appels(racine)[0]);
  assert.deepEqual([lancer(racine, ['installer'], PATH).stdout, appels(racine).length], ['', 1], 'à jour');
  writeFileSync(join(racine, 'outils/pnpm-lock.yaml'), `${LOCK}# 2\n`);
  lancer(racine, ['installer'], PATH);
  assert.equal(appels(racine).length, 2, 'le lockfile a changé');

  rmSync(join(racine, 'outils/node_modules'), { recursive: true });
  lancer(racine, ['installer'], PATH);
  assert.equal(appels(racine).length, 3, 'le dossier installé a disparu');

  const lie = projet({ paquet: { dossier: 'outils' }, fichiers: { ...OUTILS, 'ailleurs/x': '' } });
  symlinkSync(join(lie, 'ailleurs'), join(lie, 'outils/node_modules'));
  assert.deepEqual([lancer(lie, ['installer'], fauxPnpm(lie)).status, appels(lie)], [0, []]);

  const refus = projet({ paquet: { dossier: 'outils' }, fichiers: OUTILS });
  const e = lancer(refus, ['installer'], fauxPnpm(refus, { code: 1, dit: 'ERR_PNPM_FETCH_401 Unauthorized' }));
  assert.equal(e.status, 0);
  assert.match(e.stderr, /^paquet-des-skills : outils non installé \(ERR_PNPM_FETCH_401 Unauthorized\) ; .* : pnpm --dir outils install --frozen-lockfile/);

  for (const manque of Object.keys(OUTILS)) {
    const incomplet = projet({ paquet: { dossier: 'outils' }, fichiers: OUTILS });
    rmSync(join(incomplet, manque));
    const v = lancer(incomplet, ['installer'], fauxPnpm(incomplet));
    assert.deepEqual([v.status, appels(incomplet)], [2, []], manque);
    assert.ok(v.stderr.startsWith(`paquet-des-skills : ${manque} introuvable`), v.stderr);
  }
});

test('la commande : un dossier de la racine qui déclare le paquet sans le réglage est nommé, avec le réglage à écrire ; un autre dossier, ou un package.json illisible, ne change rien', async () => {
  const declare = JSON.stringify({ devDependencies: { '@maj-agency/skills': '^0.1.0' } });
  const m = await charger(projet({ fichiers: { 'outils/package.json': declare } }));
  assert.equal(m.commandeDInstallation(), 'écrire "paquet": { "dossier": "outils" } dans .claude/chaine.json, puis node scripts/docs/paquet-des-skills.mjs installer');
  const autre = await charger(projet({ fichiers: { 'apps/package.json': '{ cassé', 'web/package.json': '{}', 'node_modules/package.json': declare } }));
  assert.equal(autre.commandeDInstallation(), 'pnpm add -D -w @maj-agency/skills@^0.1.0');
});
