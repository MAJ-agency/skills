// Le banc du contrôle de la ligne d'attribution (ticket 128 de gouverner-nos-boucles, P-69) : `scripts/attribution.mjs`
// rougit sur un commit de la PR ou un corps de PR qui porte la ligne `Claude-Session:`, passe sans, et ne lit pas
// l'historique de `main`. La ligne s'écrit ici en morceaux : ce fichier ne la porte pas en tête de ligne.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { environnementDeBanc } from "../skills/chaine/sujet/scripts/depot-jouet.mjs";
import { lignesDAttribution } from "./attribution.mjs";

const ICI = dirname(fileURLToPath(import.meta.url));
const SCRIPT = join(ICI, "attribution.mjs");
const LIGNE = "Claude" + "-Session: https://claude.ai/code/<session>";
// `environnementDeBanc()` garde `GITHUB_EVENT_PATH` : dans le job `bancs` d'une PR, il vise l'événement réel. Le banc
// le vide, et chaque cas « sur une PR » le pose vers l'événement factice de son jouet.
const ENV = { ...environnementDeBanc(), GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_NOSYSTEM: "1", GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@example.org", GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@example.org", GITHUB_EVENT_PATH: "" };

test("lignesDAttribution : la ligne, sa casse, ses blancs de tête ; pas Co-Authored-By ni une mention en cours de ligne", () => {
  assert.deepEqual(lignesDAttribution(`fix: x\n\nCo-Authored-By: C <n@example.org>\n${LIGNE}`), [4]);
  assert.deepEqual(lignesDAttribution(`a\r\n  claude-session : x`), [2]);
  assert.deepEqual(lignesDAttribution("la ligne `Claude-Session:` est omise"), []);
  assert.deepEqual(lignesDAttribution(null), []);
});

test("lignesDAttribution : des caractères de format invisibles en tête de ligne ne cachent pas la ligne (ticket 132)", () => {
  for (const invisible of ["\u200B", "\u200C", "\u200D", "\u2060", "\uFEFF"]) {
    assert.deepEqual(lignesDAttribution(`fix: x\n\n${invisible}${LIGNE}`), [3], `U+${invisible.codePointAt(0).toString(16).toUpperCase()}`);
    assert.deepEqual(lignesDAttribution(`fix: x\n ${invisible} ${invisible}${LIGNE}`), [2]);
  }
  assert.deepEqual(lignesDAttribution("\u200Bla ligne `Claude-Session:` est omise"), []);
});

function jouet(messageDeBranche, corps) {
  const d = mkdtempSync(join(tmpdir(), "attribution-"));
  const g = (...a) => execFileSync("git", a, { cwd: d, env: ENV, encoding: "utf8" }).trim();
  g("init", "-q", "-b", "main");
  writeFileSync(join(d, "a"), "1\n");
  g("add", "a");
  g("commit", "-q", "-m", `base\n\n${LIGNE}`); // l'historique de main porte la ligne : il n'est pas lu
  g("update-ref", "refs/remotes/origin/main", "HEAD");
  g("switch", "-q", "-c", "pr");
  writeFileSync(join(d, "a"), "2\n");
  g("commit", "-q", "-am", messageDeBranche);
  const tete = g("rev-parse", "HEAD");
  g("switch", "-q", "--detach", "main");
  g("merge", "-q", "--no-ff", "-m", "Merge pr into main", tete); // ce qu'extrait actions/checkout
  const evenement = join(d, "evenement.json");
  writeFileSync(evenement, JSON.stringify({ pull_request: { body: corps } }));
  return { d, evenement, local: () => { g("switch", "-q", "pr"); } };
}
const jouer = (cwd, env) => spawnSync(process.execPath, [SCRIPT], { cwd, env: { ...ENV, ...env }, encoding: "utf8" });

for (const [nom, message, corps, attendu] of [
  ["sans la ligne : vert", "fix: x\n\nCo-Authored-By: C <n@example.org>", "Résumé\n\n🤖 Generated", 0],
  ["un commit de la PR la porte : rouge", `fix: x\n\n${LIGNE}`, "Résumé", 1],
  ["le corps la porte : rouge", "fix: x", `Résumé\n\n${LIGNE}`, 1],
]) {
  test(`attribution sur une PR, ${nom}`, () => {
    const j = jouet(message, corps);
    try {
      const r = jouer(j.d, { GITHUB_EVENT_PATH: j.evenement });
      assert.equal(r.status, attendu, r.stdout + r.stderr);
      assert.ok(!(r.stdout + r.stderr).includes("<session>"), "la valeur ne s'écrit pas");
      j.local();
      const l = jouer(j.d, {});
      assert.equal(l.status, message.includes(LIGNE) ? 1 : 0, "hors CI : origin/main..HEAD, sans corps");
    } finally {
      rmSync(j.d, { recursive: true, force: true });
    }
  });
}

test("attribution sur une PR extraite sans son commit de fusion : sortie 2, jamais un vert muet", () => {
  const j = jouet("fix: x", "Résumé");
  try {
    j.local();
    const r = jouer(j.d, { GITHUB_EVENT_PATH: j.evenement });
    assert.equal(r.status, 2, r.stdout + r.stderr);
    assert.match(r.stderr, /fetch-depth 0/);
  } finally {
    rmSync(j.d, { recursive: true, force: true });
  }
});

test("le CLAUDE.md du dépôt porte la consigne, et le workflow joue le script à profondeur 0, corps édité compris", () => {
  const claude = readFileSync(join(ICI, "..", "CLAUDE.md"), "utf8");
  assert.match(claude, /^## Dépôt public$/m);
  assert.ok(claude.includes("jamais la ligne d'attribution `Claude-Session:`"), "la consigne de P-69");
  const flux = readFileSync(join(ICI, "..", ".github", "workflows", "attribution.yml"), "utf8");
  assert.match(flux, /types: \[opened, edited, synchronize, reopened\]/);
  assert.match(flux, /fetch-depth: 0/);
  assert.match(flux, /run: node scripts\/attribution\.mjs$/m);
});
