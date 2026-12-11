// Le hook garde-documentation : un fichier de documentation ne s'écrit que si la transcription porte un appel de l'outil
// Skill au skill documenter (`maj-skills:documenter`, ou `documenter` pour un skill local). Règles pures, puis le hook
// lancé sur un dépôt jouet. Banc autonome : posé dans un projet sous `scripts/agent/`, il n'a besoin de rien d'autre.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { CONSIGNE, decisionDocumentation, estDocumentation, lectureAdmise, lireAdmis, motifsDeFiche, SKILLS, skillCharge, transcriptions } from './garde-documentation-regles.mjs';

// Une fiche de même forme que celle qu'un dépôt pose depuis le gabarit du skill documenter.
const FICHE = `---
paths:
  - "docs/**"
  - "GLOSSARY.md"
  - "**/CLAUDE.md"
  - "**/README.md"
  - ".claude/rules/**"
  - ".claude/skills/**"
---

# Documenter : une information, un seul endroit
`;
const MOTIFS = motifsDeFiche(FICHE);

/** Une ligne de transcription : un message de l'assistant qui appelle l'outil Skill. */
const appelSkill = (skill) =>
  JSON.stringify({
    type: 'assistant',
    message: { role: 'assistant', content: [{ type: 'tool_use', id: 'toolu_1', name: 'Skill', input: { skill }, caller: { type: 'direct' } }] },
  });
const ligneUtilisateur = JSON.stringify({ type: 'user', message: { role: 'user', content: 'Mets à jour le glossaire, puis le skill documenter.' } });
const AVEC_PLUGIN = `${ligneUtilisateur}\n${appelSkill('maj-skills:documenter')}\n`;
const AVEC_LOCAL = `${ligneUtilisateur}\n${appelSkill('documenter')}\n`;
const AUTRE = `${ligneUtilisateur}\n${appelSkill('mattpocock-skills:grilling')}\n`;
const AUCUN = `${ligneUtilisateur}\n`;

test('les chemins de documentation se lisent dans l’en-tête de la fiche', () => {
  assert.deepEqual(MOTIFS, ['docs/**', 'GLOSSARY.md', '**/CLAUDE.md', '**/README.md', '.claude/rules/**', '.claude/skills/**']);
});

test('une fiche sans paths: ne rend aucun motif', () => {
  assert.equal(motifsDeFiche('# Fiche\n'), null);
  assert.equal(motifsDeFiche('---\nname: x\n---\n# Fiche\n'), null);
});

for (const chemin of ['docs/features/socle/all/SPEC_ALL_SOC-1-socle.spec.md', 'GLOSSARY.md', 'CLAUDE.md', 'apps/api/CLAUDE.md', 'README.md', 'packages/contracts/README.md', '.claude/rules/documentation.md', '.claude/skills/local/SKILL.md'])
  test(`${chemin} est de la documentation`, () => assert.equal(estDocumentation(chemin, MOTIFS), true));

for (const chemin of ['apps/api/src/main.ts', 'scripts/agent/garde-documentation.mjs', 'apps/web/GLOSSARY.md', 'docsx/a.md', '.claude/settings.json', 'package.json', '../docs/a.md'])
  test(`${chemin} n'est pas de la documentation`, () => assert.equal(estDocumentation(chemin, MOTIFS), false));

test('le skill compte sous maj-skills:documenter et sous documenter, et sous aucun autre nom', () => {
  assert.deepEqual(SKILLS, ['maj-skills:documenter', 'documenter']);
  assert.equal(skillCharge(AVEC_PLUGIN), true);
  assert.equal(skillCharge(AVEC_LOCAL), true);
  assert.equal(skillCharge(AUTRE), false);
  assert.equal(skillCharge(AUCUN), false);
  assert.equal(skillCharge(`${ligneUtilisateur}\n${appelSkill('autre:documenter')}\n`), false);
});

test('le mot documenter dans un message, ou une ligne tronquée, ne compte pas', () => {
  assert.equal(skillCharge(`${ligneUtilisateur}\n${appelSkill('maj-skills:documenter').slice(0, -10)}`), false);
});

test('dans un sous-agent, sa propre transcription s’ajoute à celle de la session', () => {
  const base = { transcript_path: '/p/projet/s1.jsonl', session_id: 's1' };
  assert.deepEqual(transcriptions(base), ['/p/projet/s1.jsonl']);
  assert.deepEqual(transcriptions({ ...base, agent_id: 'a9' }), ['/p/projet/s1.jsonl', '/p/projet/s1/subagents/agent-a9.jsonl']);
  assert.deepEqual(transcriptions({ transcript_path: '/p/projet/s2.jsonl', agent_id: 'a9' }), ['/p/projet/s2.jsonl', '/p/projet/s2/subagents/agent-a9.jsonl']);
  assert.deepEqual(transcriptions({ ...base, agent_id: 'a9', agent_transcript_path: '/t/a.jsonl' }), ['/p/projet/s1.jsonl', '/t/a.jsonl']);
});

test('sous-agent : un agent_id ou un session_id qui sortirait du dossier ne bâtit aucun chemin', () => {
  assert.deepEqual(transcriptions({ transcript_path: '/p/s1.jsonl', session_id: 's1', agent_id: '../../etc/passwd' }), ['/p/s1.jsonl']);
  assert.deepEqual(transcriptions({ transcript_path: '/p/s1.jsonl', session_id: '../x', agent_id: 'a9' }), ['/p/s1.jsonl']);
  assert.deepEqual(transcriptions({ transcript_path: '/p/s1.jsonl', session_id: 's1', agent_id: 'a/b' }), ['/p/s1.jsonl']);
});

test('lecture admise : une transcription .jsonl ou la fiche, en chemin absolu normalisé ; rien d’autre', () => {
  for (const c of ['/home/u/.claude/projects/p/s1.jsonl', '/depot/.claude/rules/documentation.md']) assert.equal(lectureAdmise(c), true, c);
  for (const c of ['/etc/passwd', 'relatif/s.jsonl', '/p/../etc/s.jsonl', '/p/./s.jsonl', '/p//s.jsonl', '/depot/.claude/rules/autre.md', '/depot/documentation.md', '', null, '/p/s.jsonl\0x'])
    assert.equal(lectureAdmise(c), false, String(c));
});

// Une décision sur un système de fichiers en mémoire.
const RACINE = '/depot';
const fs = (fichiers) => ({
  lire: (c) => {
    if (!(c in fichiers)) throw new Error(`ENOENT ${c}`);
    return fichiers[c];
  },
  existe: (c) => c in fichiers || c === `${RACINE}/.git`,
  racineProjet: RACINE,
});
const FICHIERS = { [`${RACINE}/.claude/rules/documentation.md`]: FICHE };
const entree = (fichier, transcription = '/t/s.jsonl', outil = 'Edit') => ({
  tool_name: outil,
  transcript_path: transcription,
  cwd: RACINE,
  tool_input: outil === 'NotebookEdit' ? { notebook_path: fichier, new_source: 'x' } : { file_path: fichier, content: 'x' },
});

for (const outil of ['Write', 'Edit', 'MultiEdit', 'NotebookEdit']) {
  const cible = outil === 'NotebookEdit' ? `${RACINE}/docs/carnet.ipynb` : `${RACINE}/docs/a.md`;
  test(`${outil} : permis sous maj-skills:documenter et sous documenter, refusé sous un autre skill ou sans skill`, () => {
    assert.equal(decisionDocumentation(entree(cible, '/t/s.jsonl', outil), fs({ ...FICHIERS, '/t/s.jsonl': AVEC_PLUGIN })), null);
    assert.equal(decisionDocumentation(entree(cible, '/t/s.jsonl', outil), fs({ ...FICHIERS, '/t/s.jsonl': AVEC_LOCAL })), null);
    for (const t of [AUTRE, AUCUN]) {
      const d = decisionDocumentation(entree(cible, '/t/s.jsonl', outil), fs({ ...FICHIERS, '/t/s.jsonl': t }));
      assert.ok(d?.includes(CONSIGNE), d);
      assert.match(d, /écrite sans le skill documenter/);
      assert.doesNotMatch(d, /\n/);
    }
  });
}

test('refusé quand la transcription est illisible, ou absente de l’entrée', () => {
  assert.match(decisionDocumentation(entree(`${RACINE}/docs/a.md`), fs(FICHIERS)), /illisible/);
  const e = entree(`${RACINE}/docs/a.md`);
  delete e.transcript_path;
  assert.match(decisionDocumentation(e, fs(FICHIERS)), /illisible/);
});

test('permis hors des chemins de documentation, sans lire la transcription', () => {
  assert.equal(decisionDocumentation(entree(`${RACINE}/apps/api/src/main.ts`), fs(FICHIERS)), null);
});

test('permis quand la fiche est absente, ou sans paths:', () => {
  assert.equal(decisionDocumentation(entree(`${RACINE}/docs/a.md`), fs({ '/t/s.jsonl': AUCUN })), null);
  assert.equal(decisionDocumentation(entree(`${RACINE}/docs/a.md`), fs({ [`${RACINE}/.claude/rules/documentation.md`]: '# Fiche\n', '/t/s.jsonl': AUCUN })), null);
});

test('un chemin relatif se résout depuis cwd', () => {
  assert.match(decisionDocumentation(entree('docs/a.md'), fs(FICHIERS)), /illisible/);
});

test('refusé quand l’entrée du hook est illisible', () => {
  assert.match(decisionDocumentation(null, fs(FICHIERS)), /entrée de hook illisible/);
  assert.match(decisionDocumentation({ tool_input: {} }, fs(FICHIERS)), /entrée de hook illisible/);
});

test('un autre dépôt, sans la fiche, n’est pas gardé ; un worktree qui a la fiche l’est', () => {
  const io = fs({ ...FICHIERS, '/wt/.claude/rules/documentation.md': FICHE, '/t/s.jsonl': AUCUN });
  const existe = (c) => io.existe(c) || c === '/autre/.git' || c === '/wt/.git';
  assert.equal(decisionDocumentation(entree('/autre/docs/a.md'), { ...io, existe }), null);
  assert.match(decisionDocumentation(entree('/wt/docs/a.md'), { ...io, existe }), /sans le skill/);
});

test('sous-agent sans agent_transcript_path : le skill chargé par le sous-agent suffit, lu à côté de la session', () => {
  const e = { ...entree(`${RACINE}/docs/a.md`), session_id: 's', agent_id: 'a1' };
  assert.equal(decisionDocumentation(e, fs({ ...FICHIERS, '/t/s.jsonl': AUCUN, '/t/s/subagents/agent-a1.jsonl': AVEC_PLUGIN })), null);
  assert.match(decisionDocumentation(e, fs({ ...FICHIERS, '/t/s.jsonl': AUCUN, '/t/s/subagents/agent-a1.jsonl': AUTRE })), /sans le skill/);
  assert.equal(decisionDocumentation(e, fs({ ...FICHIERS, '/t/s.jsonl': AVEC_LOCAL })), null, 'le skill chargé par la session parente compte aussi');
});

// Le hook lancé pour de vrai, sur un dépôt jouet.
const DOSSIERS = [];
after(() => {
  for (const d of DOSSIERS) rmSync(d, { recursive: true, force: true });
});
function lancer(entreeHook, { casse = false, fiche = FICHE } = {}) {
  const racine = mkdtempSync(join(tmpdir(), 'garde-documentation-'));
  DOSSIERS.push(racine);
  mkdirSync(join(racine, '.git'));
  mkdirSync(join(racine, 'scripts/agent'), { recursive: true });
  for (const f of ['garde-documentation.mjs', 'garde-documentation-regles.mjs']) copyFileSync(new URL(f, import.meta.url), join(racine, 'scripts/agent', f));
  if (casse) writeFileSync(join(racine, 'scripts/agent/garde-documentation-regles.mjs'), 'export const x = (');
  if (fiche !== null) {
    mkdirSync(join(racine, '.claude/rules'), { recursive: true });
    writeFileSync(join(racine, '.claude/rules/documentation.md'), fiche);
  }
  writeFileSync(join(racine, 'avec.jsonl'), AVEC_PLUGIN);
  writeFileSync(join(racine, 'sans.jsonl'), AUTRE);
  const e = typeof entreeHook === 'function' ? entreeHook(racine) : entreeHook;
  const r = spawnSync(process.execPath, [join(racine, 'scripts/agent/garde-documentation.mjs')], {
    input: typeof e === 'string' ? e : JSON.stringify(e),
    env: { ...process.env, CLAUDE_PROJECT_DIR: racine },
    encoding: 'utf8',
  });
  return { code: r.status, stderr: r.stderr };
}
const hook = (fichier, transcription) => (racine) => ({ tool_name: 'Write', cwd: racine, transcript_path: join(racine, transcription), tool_input: { file_path: join(racine, fichier), content: 'x' } });

test('lireAdmis lit une transcription, refuse un autre fichier et ne suit jamais un lien symbolique', () => {
  const d = mkdtempSync(join(tmpdir(), 'garde-documentation-lire-'));
  DOSSIERS.push(d);
  writeFileSync(join(d, 's.jsonl'), AVEC_PLUGIN);
  writeFileSync(join(d, 'secret.txt'), 'secret');
  symlinkSync(join(d, 'secret.txt'), join(d, 'lien.jsonl'));
  assert.equal(lireAdmis(join(d, 's.jsonl')), AVEC_PLUGIN);
  assert.throws(() => lireAdmis(join(d, 'secret.txt')), /lecture refusée/);
  assert.throws(() => lireAdmis(join(d, 'lien.jsonl')), /pas un fichier ordinaire/);
  assert.throws(() => lireAdmis(`${d}/../${d.split('/').pop()}/s.jsonl`), /lecture refusée/);
});

test('le hook refuse quand la transcription annoncée n’est pas une transcription (un autre fichier, un lien)', () => {
  // Le chemin est bâti par concaténation : `join` normaliserait le `..`.
  for (const transcription of ['/.claude/rules/../../avec.jsonl', '/.claude/rules/documentation.md.txt', '/.git/config']) {
    const r = lancer((racine) => ({ tool_name: 'Write', cwd: racine, transcript_path: `${racine}${transcription}`, tool_input: { file_path: join(racine, 'docs/a.md'), content: 'x' } }));
    assert.equal(r.code, 2, transcription);
    assert.match(r.stderr, /illisible/);
  }
});

test('le hook sort en 0 quand le skill est chargé', () => {
  const r = lancer(hook('docs/a.md', 'avec.jsonl'));
  assert.equal(r.code, 0, r.stderr);
});

test('le hook sort en 2 avec la consigne quand le skill est absent', () => {
  const r = lancer(hook('GLOSSARY.md', 'sans.jsonl'));
  assert.equal(r.code, 2);
  assert.match(r.stderr, /garde-documentation : GLOSSARY\.md est de la documentation .* charge le skill maj-skills:documenter \(outil Skill\)/);
});

test('le hook sort en 0 hors de la documentation, et sans fiche', () => {
  assert.equal(lancer(hook('apps/api/src/main.ts', 'absente.jsonl')).code, 0);
  assert.equal(lancer(hook('docs/a.md', 'sans.jsonl'), { fiche: null }).code, 0);
});

test('le hook sort en 2 sur une entrée JSON illisible, et quand son module de règles est cassé', () => {
  const r = lancer('pas du json');
  assert.equal(r.code, 2);
  assert.match(r.stderr, /entrée de hook illisible/);
  const c = lancer(hook('apps/api/src/main.ts', 'avec.jsonl'), { casse: true });
  assert.equal(c.code, 2);
  assert.match(c.stderr, /ne se charge pas/);
  assert.doesNotMatch(c.stderr, /at file:/);
});
