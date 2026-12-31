// Ticket 91 : les scripts que le plugin pose dans un projet sont du code vendu, que le projet ne modifie jamais et que la
// CI du plugin tient ; le lint et le formateur du projet (gabarit de `socle-monorepo`) les laissent donc de côté, par une
// liste unique : le bloc `socle:poses-du-plugin` de `.prettierignore`, que Prettier et lint-staged suivent d'eux-mêmes et
// qu'`eslint.config.mjs` lit. Ce garde tient la liste égale aux fichiers que les skills posent dans `scripts/` : un fichier
// posé hors de la liste ferait rougir le lint de tout projet posé (14 erreurs au plugin 8.3.0), et chaque repose
// rediffèrerait d'avec le plugin, reformatée au commit.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { environnementDeBanc } from '../skills/monorepo/socle-monorepo/references/scripts/docs/environnement-de-banc.mjs';
import { destinationDuDossier, RACINE, resteDansLePlugin, VOISINS_PAR_DOSSIER } from './pose-du-socle.mjs';

const GABARIT = 'skills/monorepo/socle-monorepo/references/racine';
const OUTIL = 'skills/chaine/tickets/references/scripts/docs/poses-du-plugin.mjs';
const { DOSSIERS_POSES, DONNEES, FICHIERS_POSES, FICHIERS_RETIRES, LIGNES, RELEVE, TESTS_DU_PLUGIN, ecrireBloc } = await import(join(RACINE, OUTIL));
const { DOSSIERS_POSES: DES_GARDES } = await import(join(RACINE, 'skills/chaine/socle-chaine-de-production/references/agent/regles.mjs'));
const lire = (chemin) => readFileSync(join(RACINE, chemin), 'utf8');
// Les dossiers de `scripts/` qu'un skill pose sans qu'ils soient du code vendu, chacun avec sa raison.
const HORS_DE_LA_LISTE = {
  // socle-nest-hexagonal, étape « poser » : un script shell, que ni ESLint ni Prettier ne lisent ; le dossier reste au
  // projet, qui y écrit les siens.
  'scripts/db': 'demarrer-local.sh',
};

/** La liste du bloc `socle:poses-du-plugin` d'un `.prettierignore` : `['scripts/agent', …]`, ou `null` sans bloc. */
export function blocDuPlugin(texte) {
  const m = /^# socle:poses-du-plugin\n([\s\S]*?)^# \/socle:poses-du-plugin$/m.exec(texte);
  if (!m) return null;
  return m[1]
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#'))
    .map((l) => l.replace(/\/$/, ''));
}

/** Les dossiers de `scripts/` d'un projet que les skills posent, chacun avec ce qui le dit : `Map<dossier, [sources]>`. */
export function dossiersPoses() {
  const poses = new Map();
  const noter = (dossier, source) => poses.set(dossier, [...(poses.get(dossier) ?? []), source]);
  for (const famille of readdirSync(join(RACINE, 'skills')))
    for (const skill of readdirSync(join(RACINE, 'skills', famille))) {
      const base = `skills/${famille}/${skill}`;
      // `references/agent/` et `references/scripts/<d>/` : leur place de projet (la table du ticket 90).
      if (existsSync(join(RACINE, base, 'references/agent'))) noter(destinationDuDossier(`${base}/references/agent`), `${base}/references/agent`);
      for (const sous of ['references/scripts', 'references/squelette/scripts'])
        if (existsSync(join(RACINE, base, sous)))
          for (const d of readdirSync(join(RACINE, base, sous), { withFileTypes: true }))
            if (d.isDirectory()) noter(`scripts/${d.name}`, `${base}/${sous}/${d.name}`);
      // Ce que le texte d'un skill nomme dans `scripts/<d>/` d'un projet (`→ scripts/chaine/`, « posés sous
      // `scripts/verify/` ») : `SKILL.md` et la table de la racine.
      for (const f of ['SKILL.md', 'references/TABLE-RACINE.md'])
        if (existsSync(join(RACINE, base, f)))
          for (const m of lire(`${base}/${f}`).matchAll(/`scripts\/([a-z0-9-]+)\//g)) noter(`scripts/${m[1]}`, `${base}/${f}`);
    }
  // Les scripts des skills de la chaîne posés à plat sous `scripts/chaine/` (étapes `poser`, table de `pose-du-socle.mjs`).
  for (const [source, vers] of VOISINS_PAR_DOSSIER) noter(vers, source);
  return poses;
}

/** Les fichiers des dossiers de pose, hors de `scripts/db/`, tests et aides du plugin compris : chemins de projet, triés. */
export function fichiersDesDossiers() {
  const out = new Set();
  for (const [dossier, sources] of dossiersPoses())
    if (!Object.hasOwn(HORS_DE_LA_LISTE, dossier))
      for (const s of sources.filter((s) => !s.endsWith('.md')))
        for (const e of readdirSync(join(RACINE, s), { withFileTypes: true })) if (e.isFile()) out.add(`${dossier}/${e.name}`);
  return [...out].sort();
}

test('blocDuPlugin : la liste entre les deux marqueurs, sans commentaire ni barre finale ; sans bloc, null', () => {
  assert.deepEqual(blocDuPlugin('x\n# socle:poses-du-plugin\n# un mot\nscripts/a/\n\nscripts/b\n# /socle:poses-du-plugin\ny\n'), ['scripts/a', 'scripts/b']);
  assert.equal(blocDuPlugin('scripts/a/\n'), null);
});

test('la liste du bloc est celle des fichiers que les skills posent, ni plus ni moins, puis les données que ces scripts écrivent', () => {
  const poses = dossiersPoses();
  for (const d of Object.keys(HORS_DE_LA_LISTE)) assert.ok(poses.has(d), `${d} : hors de la liste, mais plus posé par aucun skill`);
  const attendus = fichiersDesDossiers();
  assert.ok(attendus.length >= 100, `${attendus.length} fichiers lus`);
  // Les scripts, posés, et les tests et aides, qui restent dans le plugin : un fichier ajouté au plugin entre dans l'une des
  // deux listes, sans quoi une copie faite par habitude passerait le contrôle d'un projet.
  for (const [nom, liste, siens] of [['FICHIERS_POSES', Object.entries(FICHIERS_POSES).flatMap(([d, noms]) => noms.map((n) => `${d}${n}`)), attendus.filter((f) => !resteDansLePlugin(f))], ['TESTS_DU_PLUGIN', TESTS_DU_PLUGIN, attendus.filter(resteDansLePlugin)]]) {
    const remede = `${nom} de ${OUTIL}, puis rejouer l'outil dans ${GABARIT}`;
    assert.deepEqual(siens.filter((f) => !liste.includes(f)), [], `dans un dossier de pose, absents de ${remede}`);
    assert.deepEqual(liste.filter((f) => !siens.includes(f)), [], `dans aucun dossier de pose, à retirer de ${remede}`);
  }
  assert.deepEqual(LIGNES.filter((l) => !DONNEES.includes(l)), attendus, 'le bloc : les deux listes, triées ensemble');
  assert.deepEqual([...new Set(attendus.map((f) => `${f.split('/').slice(0, 2).join('/')}/`))].sort(), DOSSIERS_POSES);
  assert.deepEqual(blocDuPlugin(lire(`${GABARIT}/.prettierignore`)), LIGNES, 'le bloc du gabarit');
  assert.ok(LIGNES.includes(RELEVE), 'Prettier ne replie pas le relevé des scripts posés');
});

// Le ticket 7 de `scripts-communs-a-tous` : un script que le projet écrit dans un dossier posé est à lui.
test('Prettier et ESLint lisent un script du projet dans scripts/docs/, et ignorent les fichiers posés et les dettes', async () => {
  const { getFileInfo } = await import('prettier');
  const { ESLint } = await import('eslint');
  const eslint = new ESLint({ cwd: join(RACINE, GABARIT), overrideConfigFile: true, overrideConfig: [{ ignores: ignoresDEslint(lire(`${GABARIT}/.prettierignore`)) }] });
  const ignore = async (f) => [(await getFileInfo(join(RACINE, GABARIT, f), { ignorePath: join(RACINE, GABARIT, '.prettierignore') })).ignored, await eslint.isPathIgnored(f)];
  for (const f of ['scripts/docs/note-du-projet.mjs', 'scripts/verify/gate-du-projet.test.mjs']) assert.deepEqual([f, ...(await ignore(f))], [f, false, false]);
  // Un test du plugin que le projet garde pour un script adapté reste une copie : ni l'un ni l'autre ne le lit.
  for (const f of ['scripts/docs/vagues.test.mjs', 'scripts/docs/depot-jouet.mjs', 'scripts/docs/vagues.mjs', 'scripts/chaine/sujet.sh', 'scripts/agent/regles.mjs', 'scripts/verify/tickets-dette.json']) assert.deepEqual([f, ...(await ignore(f))], [f, true, true]);
});

/** Ce qu'`eslint.config.mjs` du gabarit ignore pour ce `.prettierignore` : sa lecture du bloc, jouée telle qu'écrite. */
function ignoresDEslint(prettierignore) {
  const config = lire(`${GABARIT}/eslint.config.mjs`);
  const debut = config.indexOf('const prettierignore = ');
  const fin = config.indexOf(';', config.indexOf('.map((ligne) => (', debut));
  assert.ok(debut >= 0 && fin > debut, 'la lecture du bloc dans eslint.config.mjs');
  return new Function('readFileSync', 'join', 'root', `${config.slice(debut, fin + 1)}\nreturn posesDuPlugin;`)(() => prettierignore, join, '/projet');
}

test('eslint.config.mjs du gabarit lit le bloc de .prettierignore et en ignore chaque ligne ; lint-staged ne lint rien d’ignoré', () => {
  const config = lire(`${GABARIT}/eslint.config.mjs`);
  assert.deepEqual(ignoresDEslint(lire(`${GABARIT}/.prettierignore`)), LIGNES);
  // Un `.prettierignore` en fins de ligne CRLF se lit de même ; sans le bloc, la configuration lève une erreur qui le
  // dit, jamais une liste vide (ESLint relirait les scripts posés : 14 erreurs au plugin 8.3.0). Relecture du ticket 91.
  const sur = ignoresDEslint;
  assert.deepEqual(sur('x\r\n# socle:poses-du-plugin\r\nscripts/a/\r\n# /socle:poses-du-plugin\r\n'), ['scripts/a/**'], 'un bloc d’avant, aux dossiers entiers, se lit encore');
  for (const texte of ['node_modules\n', '# /socle:poses-du-plugin\nscripts/a/\n# socle:poses-du-plugin\n'])
    assert.throws(() => sur(texte), /\.prettierignore : le bloc « # socle:poses-du-plugin » … « # \/socle:poses-du-plugin » manque/, JSON.stringify(texte));
  const ignores = /ignores: \[([\s\S]*?)\]/.exec(config)?.[1] ?? '';
  assert.match(ignores, /\.\.\.posesDuPlugin,/, 'les dossiers lus vont aux ignores d’ESLint');
  // lint-staged passe les fichiers stagés par leur nom : Prettier saute de lui-même ce que `.prettierignore` ignore, ESLint
  // seulement avec `--no-warn-ignored` (sans lui, un avertissement par fichier ignoré, refusé par `--max-warnings 0`).
  const etapes = Object.values(JSON.parse(lire(`${GABARIT}/package.json`))['lint-staged']).flat();
  for (const e of etapes.filter((e) => e.startsWith('eslint'))) assert.match(e, /--no-warn-ignored/, e);
});

// Copies reformatées (ticket 1 de `copies-reformatees`) : chaque skill qui pose des scripts écrit lui-même le bloc par
// `poses-du-plugin.mjs` (skill `tickets`), à sa pose comme à sa repose. Une seule liste, que ce banc tient égale au bloc
// du gabarit, à la recopie des gardes d'agent (`regles.mjs`) et aux dossiers que la relecture compare (`gestes.sh`).

test('poses-du-plugin.mjs : ses dossiers sont ceux des gardes d’agent et ceux de la relecture ; sur le gabarit, il ne change rien', () => {
  const sansBarre = DOSSIERS_POSES.map((d) => d.replace(/\/$/, ''));
  assert.deepEqual(DES_GARDES, DOSSIERS_POSES, 'regles.mjs recopie la même liste');
  const gestes = lire('skills/chaine/relecture/scripts/gestes.sh');
  const motifs = [...gestes.matchAll(/'\^scripts\/\(([a-z|]+)\)\/'/g)].map((m) => m[1].split('|').map((d) => `scripts/${d}`).sort());
  assert.equal(motifs.length, 2, 'gestes.sh : copies conformes et copies reformatées');
  for (const m of motifs) assert.deepEqual(m, [...sansBarre].sort());
  const gabarit = lire(`${GABARIT}/.prettierignore`);
  assert.equal(ecrireBloc(gabarit), gabarit, 'le gabarit porte déjà le bloc à jour');
});

test('chaque skill qui pose des scripts sous scripts/ joue poses-du-plugin.mjs à sa pose', () => {
  const skills = new Set();
  for (const [dossier, sources] of dossiersPoses()) {
    if (Object.hasOwn(HORS_DE_LA_LISTE, dossier)) continue;
    // Les sources qui copient (un dossier de `references/` ou de `scripts/`), pas un texte qui nomme un chemin.
    for (const s of sources) if (!s.endsWith('.md')) skills.add(s.split('/').slice(0, 3).join('/'));
  }
  skills.add('skills/chaine/relecture'); // son étape 0 recopie les scripts de deux voisins
  assert.ok(skills.size >= 9, [...skills].join(', '));
  const muets = [...skills].filter((s) => !lire(`${s}/SKILL.md`).includes('node scripts/docs/poses-du-plugin.mjs'));
  assert.deepEqual(muets, [], 'ces skills posent des scripts sans écrire le bloc socle:poses-du-plugin');
  // Le relevé s'écrit après la copie : sur la même ligne, après la commande, chacun renvoie à la section du skill `tickets`.
  const tickets = 'skills/chaine/tickets';
  assert.match(lire(`${tickets}/SKILL.md`), /^### Le relevé des scripts posés$/m);
  const renvoi = /node scripts\/docs\/poses-du-plugin\.mjs`.*« Le relevé des scripts posés »/;
  assert.deepEqual([...skills].filter((s) => !renvoi.test(lire(`${s}/SKILL.md`))), [], 'ces skills posent des scripts sans renvoyer au relevé');
  assert.match(lire('skills/chaine/tickets/SKILL.md'), /node scripts\/verify\/tickets\.mjs && node scripts\/verify\/coherence-doc\.mjs && maj-preuves --controle && node scripts\/docs\/poses-du-plugin\.mjs --check`/, 'check:tickets vérifie le bloc');
  assert.doesNotMatch(lire('skills/chaine/socle-chaine-de-production/SKILL.md'), /un projet posé sans ce bloc l'ajoute/);
});

// Ticket 2 de `tests-des-scripts-copies` : le contrôle du projet refuse un script que le plugin ne pose plus et qui est resté.
test('les scripts retirés sont ceux de l’historique : les tests et les aides du plugin, et ce qu’un skill posait et ne pose plus', () => {
  const git = (...args) => execFileSync('git', args, { cwd: RACINE, env: environnementDeBanc(), encoding: 'utf8', maxBuffer: 1 << 28 });
  assert.equal(git('rev-parse', '--is-shallow-repository').trim(), 'false', 'historique incomplet, les scripts retirés ne se lisent pas : git fetch --unshallow');
  // `chantier` a posé un script à plat, avant de n'en poser plus aucun.
  const aPlat = new Map([...VOISINS_PAR_DOSSIER, ['skills/chaine/chantier/scripts', 'scripts/chaine']]);
  const destination = (f) => {
    const dossier = f.slice(0, f.lastIndexOf('/'));
    const vers = aPlat.get(dossier) ?? destinationDuDossier(dossier);
    return vers === null || Object.hasOwn(HORS_DE_LA_LISTE, vers) ? null : `${vers}/${f.slice(dossier.length + 1)}`;
  };
  // Chaque chemin qu'un commit a touché, ceux des fusions compris (`-m`) ; un renommage compte ses deux noms.
  const touches = git('log', '-m', '--no-renames', '--name-only', '--format=', 'HEAD', '--', 'skills').split('\n').filter(Boolean);
  const autrefois = new Set(touches.map(destination).filter((f) => f !== null && !f.endsWith('.json')));
  assert.ok(autrefois.has('scripts/docs/vagues.mjs'), 'l’historique se lit');
  const presents = fichiersDesDossiers();
  const retires = [...TESTS_DU_PLUGIN, ...[...autrefois].filter((f) => !presents.includes(f))].sort();
  assert.deepEqual(FICHIERS_RETIRES, retires, `FICHIERS_RETIRES de ${OUTIL}`);
});

// Ticket 5 de `scripts-communs-a-tous` : un projet posé avant un fichier de la grammaire le reçoit d'un seul geste.
test('la repose du skill tickets nomme chaque fichier de socle-monorepo que ses scripts importent, et la façon d’en prendre un seul', () => {
  const docs = 'skills/chaine/tickets/references/scripts/docs';
  const socle = 'skills/monorepo/socle-monorepo/references/scripts/docs';
  const importes = new Set();
  for (const d of [docs, 'skills/chaine/tickets/references/scripts/verify'])
    for (const f of readdirSync(join(RACINE, d)).filter((f) => f.endsWith('.mjs') && !resteDansLePlugin(`scripts/${d.split('/').pop()}/${f}`)))
      for (const m of lire(`${d}/${f}`).matchAll(/(?:from|import\()\s*['"](?:\.\/|\.\.\/docs\/)([a-z-]+\.mjs)['"]/g))
        if (!existsSync(join(RACINE, docs, m[1])) && existsSync(join(RACINE, socle, m[1]))) importes.add(m[1]);
  assert.ok(importes.has('pr-ouvertes.mjs') && importes.has('identifiants.mjs'), [...importes].join(', '));
  const skill = lire('skills/chaine/tickets/SKILL.md');
  const repose = skill.slice(skill.indexOf('### Reposer un projet déjà posé'), skill.indexOf('## Étape 2'));
  assert.deepEqual([...importes].filter((f) => !repose.includes(`\`${f}\``)), [], 'absents de « Reposer un projet déjà posé »');
  assert.ok(repose.includes(`${socle}/`), 'le dossier où prendre ce seul fichier');
  assert.match(repose, /ERR_MODULE_NOT_FOUND/);
});

// Ticket 6 de `scripts-communs-a-tous` : entre deux gestes, `paquet-des-skills.mjs installer` (`prepare`) ne refuse rien.
test('le paquet dans un dossier à part : ses fichiers, son lockfile, puis le réglage et prepare', () => {
  const skill = lire('skills/chaine/tickets/SKILL.md');
  const section = skill.slice(skill.indexOf('### Le paquet dans un dossier à part'), skill.indexOf('### Reposer un projet déjà posé'));
  const rangs = ['**`outils/`**, commité', 'pnpm --dir outils add -D', '"paquet": { "dossier": "outils" }', 'script `prepare` de la racine'].map((t) => section.indexOf(t));
  assert.ok(rangs.every((r) => r >= 0), rangs.join(', '));
  assert.deepEqual(rangs, [...rangs].sort((a, b) => a - b));
});
