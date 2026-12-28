import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { ENV, module, script } from './depot-jouet.mjs';

// Chaque dossier créé par le banc est retiré à la fin (A-258).
const DOSSIERS = [];
after(() => {
  for (const d of DOSSIERS) rmSync(d, { recursive: true, force: true });
});

const { avancement, enMarkdown, etat, lireTicket, prDuTicket } = await module('docs/avancement-regles.mjs');

const ticket = (nn, status, extra = '') => lireTicket(`docs/x/all/issues/SPEC_ALL_SOC-1-socle.${nn}.issue.md`, `# SPEC_ALL_SOC-1.${nn} — Objet ${nn}\n\nStatus: ${status}\n${extra}`);

const TICKETS = [
  ticket('01', 'Fait — PR #684'),
  lireTicket('docs/x/all/issues/SPEC_ALL_SOC-1-socle.02.issue.md', '# 02 : Objet 02\n\n**Status:** Fait — PR #683\n'),
  ticket('03', 'ready-for-human'),
  ticket('05', 'en cours — chore/spec-all-soc-1-05-gate-tickets'),
  ticket('06', 'ready-for-agent', 'Blocked by: 05\nModèle: sonnet\n'),
  ticket('07', 'ready-for-agent'),
  ticket('08', 'ready-for-agent', 'Blocked by: 07 (critères)\n'),
  ticket('09', 'needs-triage'),
  ticket('11', 'wontfix — hors champ'),
];
const PRS = [
  { numero: 684, titre: 'feat(agent): hook (SPEC_ALL_SOC-1.01)', branche: 'chore/spec-all-soc-1-01-hook', etat: 'fusionnée', labels: [] },
  { numero: 700, titre: 'chore(agents): gate (SPEC_ALL_SOC-1.05)', branche: 'chore/spec-all-soc-1-05-gate-tickets', etat: 'brouillon', labels: [], ci: 'verte' },
  { numero: 686, titre: 'chore(agents): revue', branche: 'chore/spec-all-soc-1-07-revue', etat: 'ouverte', labels: ['à-fusionner'], ci: 'rouge (1)' },
  { numero: 999, titre: 'autre (SPEC_ALL_SOC-1.010)', branche: 'chore/spec-all-soc-1-010', etat: 'ouverte', labels: [] },
];

test('états lus sur la ligne Status, anciennes valeurs comprises', () => {
  assert.equal(etat('Fait — PR #1'), 'fait');
  assert.equal(etat('resolved'), 'fait');
  assert.equal(etat('en cours — b'), 'en cours');
  assert.equal(etat('wontfix — x'), 'abandonné');
  assert.equal(etat('ready-for-agent'), 'prêt (agent)');
  assert.equal(etat('needs-info — q'), 'à trier');
  assert.equal(etat(null), 'inconnu');
});

test('un ticket lu : identifiant, objet, bloquants relatifs à la spec', () => {
  const t = TICKETS[6];
  assert.equal(t.id, 'SPEC_ALL_SOC-1.08');
  assert.equal(t.titre, 'Objet 08');
  assert.deepEqual(t.blockedBy, ['SPEC_ALL_SOC-1.07']);
  assert.equal(TICKETS[1].titre, 'Objet 02');
});

test('une PR se rattache par le titre ou par la branche, jamais par un préfixe', () => {
  assert.equal(prDuTicket('SPEC_ALL_SOC-1.01', PRS).numero, 684);
  assert.equal(prDuTicket('SPEC_ALL_SOC-1.07', PRS).numero, 686);
  assert.equal(prDuTicket('SPEC_ALL_SOC-1.08', PRS), null);
});

test('pourcentage et prochaines actions', () => {
  const a = avancement(TICKETS, PRS);
  assert.equal(a.total, 8);
  assert.equal(a.faits, 2);
  assert.equal(a.pourcentage, 25);
  assert.deepEqual(a.enCours, ['SPEC_ALL_SOC-1.05', 'SPEC_ALL_SOC-1.07']);
  assert.deepEqual(a.aLancer, []);
  assert.deepEqual(a.bloques, [
    { id: 'SPEC_ALL_SOC-1.06', par: ['SPEC_ALL_SOC-1.05'] },
    { id: 'SPEC_ALL_SOC-1.08', par: ['SPEC_ALL_SOC-1.07'] },
  ]);
  assert.deepEqual(a.humains.map((h) => h.id), ['SPEC_ALL_SOC-1.03', 'SPEC_ALL_SOC-1.09']);
});

test("un bloquant d'une autre spec n'est pas suivi, et un autre contexte se lit", () => {
  const a = avancement([ticket('06', 'ready-for-agent', 'Blocked by: SPEC_NORD_STR-6.01\n')], []);
  assert.deepEqual(a.bloques, []);
  assert.deepEqual(a.lignes[0].blockedBy, ['SPEC_NORD_STR-6.01']);
});

test('sortie Markdown et PR non vérifiées sans gh', () => {
  const md = enMarkdown('sujet/socle', avancement(TICKETS, PRS));
  assert.match(md, /^# Avancement — sujet\/socle\n\n\*\*25 %\*\* : 2 ticket\(s\) fait\(s\) sur 8/);
  assert.match(md, /\| SPEC_ALL_SOC-1\.07 \| Objet 07 \| ready-for-agent \| #686 \(ouverte\) \| rouge \(1\) \| à-fusionner \|/);
  const sans = enMarkdown('sujet/x', avancement(TICKETS, null));
  assert.match(sans, /PR non vérifiées \(gh indisponible\)/);
});

test('relecture indépendante : à reprendre (verdict refusé, renvoi) et en relecture, lus sur les étiquettes en NFC, Status « Fait » compris, jamais sur une PR fusionnée', () => {
  const tickets = [ticket('01', 'Fait — PR #1'), ticket('02', 'en cours — b'), ticket('03', 'Fait — PR #3'), ticket('04', 'Fait — PR #4'), ticket('05', 'en cours — e'), ticket('06', 'Fait — PR #6')];
  const prs = [
    { numero: 1, titre: 'x (SPEC_ALL_SOC-1.01)', branche: 'b1', etat: 'fusionnée', labels: ['à-relire'] },
    { numero: 2, titre: 'x (SPEC_ALL_SOC-1.02)', branche: 'b2', etat: 'ouverte', labels: ['a\u0300-reprendre'] },
    { numero: 3, titre: 'x (SPEC_ALL_SOC-1.03)', branche: 'b3', etat: 'ouverte', labels: ['à-fusionner', 'fusion-bloquée'] },
    { numero: 4, titre: 'x (SPEC_ALL_SOC-1.04)', branche: 'b4', etat: 'ouverte', labels: ['à-relire'] },
    { numero: 5, titre: 'x (SPEC_ALL_SOC-1.05)', branche: 'b5', etat: 'ouverte', labels: ['à-fusionner'] },
    // Renvoyée, relecture redemandée : `fusion-bloquée` reste avec `à-relire` (A-196 point 2) ; en relecture, pas à reprendre.
    { numero: 6, titre: 'x (SPEC_ALL_SOC-1.06)', branche: 'b6', etat: 'ouverte', labels: ['fusion-bloquée', 'a\u0300-relire'] },
  ];
  const a = avancement(tickets, prs);
  assert.deepEqual(a.aReprendre, ['SPEC_ALL_SOC-1.02', 'SPEC_ALL_SOC-1.03']);
  assert.deepEqual(a.enRelecture, ['SPEC_ALL_SOC-1.04', 'SPEC_ALL_SOC-1.06']);
  const md = enMarkdown('sujet/x', a);
  assert.match(md, /^- \*\*À reprendre \(verdict refusé ou renvoi\) :\*\* SPEC_ALL_SOC-1\.02, SPEC_ALL_SOC-1\.03$/m);
  assert.match(md, /^- \*\*En relecture :\*\* SPEC_ALL_SOC-1\.04, SPEC_ALL_SOC-1\.06$/m);
  const vide = enMarkdown('sujet/x', avancement(tickets, null));
  assert.match(vide, /^- \*\*À reprendre \(verdict refusé ou renvoi\) :\*\* —$/m);
  assert.match(vide, /^- \*\*En relecture :\*\* —$/m);
});

test('gh en échec : avancement sans PR, appel REST de recherche puis search_pull_requests, sortie 3', () => {
  const racine = mkdtempSync(join(tmpdir(), 'avancement-'));
  DOSSIERS.push(racine);
  const env = ENV;
  const git = (cwd, ...args) => execFileSync('git', args, { cwd, env, encoding: 'utf8' });
  const origine = join(racine, 'origine.git');
  const travail = join(racine, 'travail');
  execFileSync('git', ['init', '-q', '--bare', '-b', 'develop', origine], { env });
  execFileSync('git', ['clone', '-q', origine, travail], { env });
  mkdirSync(join(travail, 'docs/x/all/issues'), { recursive: true });
  writeFileSync(join(travail, 'docs/x/all/issues/SPEC_ALL_SOC-1-socle.01.issue.md'), '# SPEC_ALL_SOC-1.01 — Objet\n\nStatus: ready-for-agent\n');
  git(travail, 'add', '-A');
  git(travail, 'commit', '-q', '-m', 'initial');
  git(travail, 'push', '-q', 'origin', 'develop');
  const bin = join(racine, 'bin');
  mkdirSync(bin);
  writeFileSync(join(bin, 'gh'), '#!/bin/sh\nexit 1\n');
  chmodSync(join(bin, 'gh'), 0o755);
  const r = spawnSync(process.execPath, [script('docs/avancement.mjs'), 'SPEC_ALL_SOC-1'], { cwd: travail, encoding: 'utf8', env: { ...env, PATH: `${bin}:${process.env.PATH}` } });
  assert.equal(r.status, 3, r.stderr);
  assert.match(r.stdout, /PR non vérifiées \(gh indisponible\)/);
  assert.match(r.stderr, /rejouer une fois `gh api -X GET search\/issues -f q='SPEC_ALL_SOC-1 is:pr repo:[^']+'`/);
  assert.match(r.stderr, /puis `search_pull_requests` par l'outil GitHub MCP s'il est chargé, requête `SPEC_ALL_SOC-1 is:pr`/);
  assert.match(r.stderr, /sinon écrire l'échec à qui a lancé la session/);
});

// Règle 5 de la spec « CI CircleCI » : CircleCI publie des statuts de commit (`ci/circleci: <job>`), aucun check-run. Un
// faux `gh` sert les PR, aucun check-run et les statuts de chaque sommet, et passe le filtre `--jq` au vrai `jq`.
const FAUX_GH = `#!/usr/bin/env node
const { readFileSync } = require('node:fs');
const { execFileSync } = require('node:child_process');
const [, , , route, , filtre] = process.argv;
const r = JSON.parse(readFileSync(process.env.FAUX_GH_REPONSES, 'utf8'));
let corps;
if (route.includes('/pulls?')) corps = /[?&]page=1(&|$)/.test(route) ? r.pulls : [];
else if (route.endsWith('/check-runs?per_page=100')) corps = { check_runs: [] };
else if (route.endsWith('/status?per_page=100')) corps = { statuses: r.statuts[route.split('/').at(-2)] ?? [] };
else process.exit(1);
process.stdout.write(execFileSync('jq', ['-r', filtre], { input: JSON.stringify(corps), encoding: 'utf8' }));
`;

test('sous CircleCI seul (statuts de commit, aucun check-run) : une PR verte, une rouge (failure et error), une en cours', () => {
  const racine = mkdtempSync(join(tmpdir(), 'avancement-circleci-'));
  DOSSIERS.push(racine);
  const env = ENV;
  const git = (cwd, ...args) => execFileSync('git', args, { cwd, env, encoding: 'utf8' });
  const origine = join(racine, 'origine.git');
  const travail = join(racine, 'travail');
  execFileSync('git', ['init', '-q', '--bare', '-b', 'develop', origine], { env });
  execFileSync('git', ['clone', '-q', origine, travail], { env });
  mkdirSync(join(travail, 'docs/x/all/issues'), { recursive: true });
  for (const nn of ['01', '02', '03']) writeFileSync(join(travail, `docs/x/all/issues/SPEC_ALL_SOC-1-socle.${nn}.issue.md`), `# SPEC_ALL_SOC-1.${nn} — Objet\n\nStatus: en cours — b${nn}\n`);
  git(travail, 'add', '-A');
  git(travail, 'commit', '-q', '-m', 'initial');
  git(travail, 'push', '-q', 'origin', 'develop');
  const statut = (job, state) => ({ context: `ci/circleci: ${job}`, state });
  const pull = (n, sha) => ({ number: n, head: { ref: `b${n}`, sha }, draft: false, state: 'open', merged_at: null, title: `feat: objet (SPEC_ALL_SOC-1.0${n})`, labels: [] });
  const reponses = join(racine, 'reponses.json');
  writeFileSync(reponses, JSON.stringify({
    pulls: [pull(1, 'aaa1'), pull(2, 'aaa2'), pull(3, 'aaa3')],
    statuts: {
      aaa1: [statut('perimetre', 'success'), statut('qualite', 'success'), statut('test-db', 'success')],
      aaa2: [statut('perimetre', 'success'), statut('qualite', 'failure'), statut('test-db', 'error'), statut('commits', 'pending')],
      aaa3: [statut('perimetre', 'success'), statut('qualite', 'pending')],
    },
  }));
  const bin = join(racine, 'bin');
  mkdirSync(bin);
  writeFileSync(join(bin, 'gh'), FAUX_GH);
  chmodSync(join(bin, 'gh'), 0o755);
  const r = spawnSync(process.execPath, [script('docs/avancement.mjs'), 'SPEC_ALL_SOC-1', '--json'], { cwd: travail, encoding: 'utf8', env: { ...env, PATH: `${bin}:${process.env.PATH}`, FAUX_GH_REPONSES: reponses } });
  assert.equal(r.status, 0, r.stderr);
  const ci = Object.fromEntries(JSON.parse(r.stdout).lignes.map((l) => [l.id, l.pr?.ci]));
  assert.deepEqual(ci, { 'SPEC_ALL_SOC-1.01': 'verte', 'SPEC_ALL_SOC-1.02': 'rouge (2)', 'SPEC_ALL_SOC-1.03': 'en cours' });
});

test('enMarkdown : le backslash et la barre d’un titre sont échappés dans la cellule du tableau', () => {
  const t = lireTicket('docs/x/all/issues/SPEC_ALL_SOC-1-socle.09.issue.md', '# SPEC_ALL_SOC-1.09 — a\\b | c\\|d\n\nStatus: ready-for-agent\n');
  const md = enMarkdown('sujet/x', avancement([t], null));
  assert.match(md, /\| a\\\\b \\\| c\\\\\\\|d \|/);
});
