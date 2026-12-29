// Chaque script qui liste `docs/` par git lit une liste de plus de 1 Mio, la borne par défaut de `execFileSync` : au-delà,
// Node arrête git (`ENOBUFS`). Cas vécu dans un projet qui garde des milliers de fichiers sous `docs/`.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { ENV, alourdirDocs, depotJouet, script } from './depot-jouet.mjs';

const ISSUES = 'docs/features/socle/all/issues';
const FICHIERS = {
  'docs/features/socle/all/SPEC_ALL_SOC-1-socle.spec.md': '# SPEC_ALL_SOC-1\n\nSujet: sujet/socle\n',
  [`${ISSUES}/SPEC_ALL_SOC-1-socle.01.issue.md`]: '# SPEC_ALL_SOC-1.01\n\nStatus: Fait — PR #4\nType: task\n',
  [`${ISSUES}/SPEC_ALL_SOC-1-socle.02.issue.md`]: '# SPEC_ALL_SOC-1.02 — Couche\n\nStatus: ready-for-agent\nType: task\nBlocked by: —\n',
  'docs/features/vieux/vieux.spec.md': '# Vieux\n',
};
const d = depotJouet({ fichiers: FICHIERS });
alourdirDocs(d);

for (const [nom, args, attendu] of [
  ['ticket-libre.mjs', ['SPEC_ALL_SOC-1.02'], /SPEC_ALL_SOC-1\.02/],
  ['vagues.mjs', ['SPEC_ALL_SOC-1'], /SPEC_ALL_SOC-1\.02/],
  ['archiver-tickets.mjs', ['--aujourdhui=2099-01-01'], /1 ticket\(s\) Fait depuis plus de 180 jours/],
  ['avancement.mjs', ['SPEC_ALL_SOC-1'], /SPEC_ALL_SOC-1\.02/],
  ['migrer-tickets.mjs', ['vieux', 'ALL', 'VIE'], /SPEC_ALL_VIE-1-vieux\.spec\.md/],
])
  test(`${nom} : une liste de docs/ de plus de 1 Mio se lit en entier`, () => {
    const r = spawnSync(process.execPath, [script(`docs/${nom}`), ...args], { cwd: d.travail, env: { ...ENV, PATH: d.bin }, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
    assert.doesNotMatch(r.stderr, /ENOBUFS/);
    assert.match(r.stdout, attendu, r.stderr);
  });
