// Oracle bash du ticket 35 : chaque commande levée (refusée par AVANT, laissée par APRÈS) est jouée par bash, dans un
// dossier jetable, avec git, gh, npm, pnpm, yarn, ssh, sudo, su et les interprètes remplacés par des scripts qui
// journalisent ce qu'on leur demande (rien ne s'exécute). Une régression réelle est une levée dont bash lance une
// invocation que AVANT refuse seule (arguments réduits à [A-Za-z0-9_./:+=@-], les autres caractères devenus `_`).
// Usage : node oracle.mjs avant.mjs levees.json
import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
const [, , fa, fichier] = process.argv;
const A = await import(resolve(fa));
const leves = JSON.parse(readFileSync(fichier, 'utf8'));
const stubs = mkdtempSync(join(tmpdir(), 'stubs-'));
for (const n of ['git', 'gh', 'npm', 'pnpm', 'yarn', 'ssh', 'sudo', 'su', 'python3', 'node', 'bun', 'deno']) {
  writeFileSync(join(stubs, n), `#!/bin/bash\n{ printf "%s\\0" "${n}" "$@"; printf "\\1"; } >> "$LOG"\n`);
  chmodSync(join(stubs, n), 0o755);
}
const ctx = (b) => ({ brancheCourante: () => b, brancheParDefaut: () => 'develop', dependancesPrevues: () => ['zod'] });
const vus = new Map();
const reels = [];
for (const [branche, c] of leves) {
  let appels = vus.get(c);
  if (!appels) {
    const d = mkdtempSync(join(tmpdir(), 'oracle-'));
    const log = join(d, 'log');
    writeFileSync(log, '');
    spawnSync('bash', ['--norc', '--noprofile', '-c', c], { cwd: d, env: { PATH: `${stubs}:/usr/bin:/bin`, LOG: log, HOME: d }, input: '', timeout: 5000 });
    appels = readFileSync(log, 'utf8').split('\x01').filter(Boolean)
      .map((r) => r.split('\0').slice(0, -1).map((a) => a.replace(/[^A-Za-z0-9_./:+=@-]/g, '_') || '_').join(' '));
    rmSync(d, { recursive: true, force: true });
    vus.set(c, appels);
  }
  const dangereux = appels.filter((l) => A.decisionCommande(l, ctx(branche))?.decision === 'refuser');
  if (dangereux.length) reels.push({ branche, c, dangereux });
}
rmSync(stubs, { recursive: true, force: true });
console.log(`commandes jouées par bash: ${vus.size}, couples: ${leves.length}, régressions réelles (bash lance un refus de AVANT): ${reels.length}`);
for (const r of reels.slice(0, 10)) console.log(JSON.stringify(r));
process.exitCode = reels.length ? 1 : 0;
