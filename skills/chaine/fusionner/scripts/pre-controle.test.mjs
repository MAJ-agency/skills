// Banc du pré-contrôle de la session auteur (`pre-controle.sh`) : joué avant `à-fusionner` (régime 7) ou `à-relire`
// (régime 8), il rend les motifs du capitaine, mot pour mot, par ses propres scripts (`passer.sh --pre-controle`,
// `sujet.sh fusionner --pre-controle`), et n'écrit jamais sur GitHub. Un cas par motif vécu : section de revue exigée
// selon les chemins (code, `.claude/chaine.json`), PR de mise à jour d'un sujet fusionnée dans le mauvais sens, PR
// empilée, chemins sensibles contre la ligne `Sensibles:`, cible (develop alors que le ticket déclare un sujet), label
// `fusion-bloquée` et sa forme de retrait. Dépôt jouet et faux `gh` : aucun réseau.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { pathToFileURL } from "node:url";
const { depotJouet, script: scriptDe } = await import(
  existsSync(new URL("./depot-jouet.mjs", import.meta.url)) ? "./depot-jouet.mjs" : "../../sujet/scripts/depot-jouet.mjs"
);
const { ecrireDistribution } = await import(pathToFileURL(scriptDe("fusionner", "decision-relecteur.mjs")).href);
const { ecrireVerdict } = await import(pathToFileURL(scriptDe("fusionner", "verdict.mjs")).href);

const PRE = scriptDe("fusionner", "pre-controle.sh");
const PASSER = scriptDe("fusionner", "passer.sh");
const SUJET = scriptDe("sujet", "sujet.sh");
const REVUE = "## Revue de ticket\n\nRien de bloquant.\n";
const TICKET = (n) => `docs/features/demo/all/issues/SPEC_ALL_DEMO-1-demo.0${n}.issue.md`;
const ticket = (n, lignes = "") => `# SPEC_ALL_DEMO-1.0${n} — x\n\nStatus: ready-for-agent\n${lignes}\n\n## Le besoin\n\nx\n`;
const REGIME_8 = { cheminsSensibles: ["scripts/agent/**", "docs/agents/"], relecture: { depuis: "2026-11-17T09:00:00Z" } };
const REGIME_7 = { cheminsSensibles: ["scripts/agent/**"] };
const dernier = (r) => r.stdout.trim().split("\n").at(-1);
// Toute écriture sur GitHub : le faux `gh` journalise chaque appel autre que GET.
const aucuneEcriture = (d) => assert.deepEqual(d.journal(), [], "le pré-contrôle ne fait que lire");

// Le jouet, son contrat et des fichiers sur develop. La session n'a pas d'id de capitaine.
function monter({ contrat = REGIME_7, fichiers = {} } = {}) {
  const d = depotJouet();
  delete d.env.CAPITAINE_ID;
  d.ecrire(".claude/chaine.json", `${JSON.stringify(contrat, null, 2)}\n`);
  for (const [f, c] of Object.entries(fichiers)) d.ecrire(f, c);
  d.commit("chore: contrat");
  d.git("push", "-q", "origin", "HEAD:develop");
  d.git("fetch", "-q", "origin");
  return d;
}
// Une PR #30 depuis `depuis`, sans label (la session ne l'a pas encore posé).
function ouvrir(d, { fichiers, tete = "feat/spec-all-demo-1-01-x", titre = "feat(demo): x", base = "develop", depuis = "origin/develop", body = "", labels = [], autres = [], commentaires } = {}) {
  const sha = d.branche(tete, depuis, fichiers);
  d.git("switch", "-q", "--detach", "origin/develop");
  d.github({
    exiges: ["qualite"],
    checks: { "*": { qualite: "SUCCESS" } },
    pulls: [{ number: 30, title: titre, head: tete, base, labels, body, ...(commentaires ? { commentaires } : {}) }, ...autres],
  });
  return sha;
}
const pre = (d, n = "30") => d.lancer(PRE, n);

test("régime 7 : une PR de code sans section de revue est refusée avec le motif du capitaine ; avec la section, verte ; sans label ni CAPITAINE_ID, rien écrit", () => {
  const d = monter();
  ouvrir(d, { fichiers: { "apps/a.ts": "export const a = 1;\n" } });
  const r = pre(d);
  assert.equal(r.status, 4, r.stdout + r.stderr);
  assert.match(dernier(r), /^pré-contrôle #30 : le capitaine la renverrait : sans section « Revue de ticket » ni « Revue adversariale » dans la description alors que la PR touche du code ou ce que la chaîne exécute \(apps\/a\.ts\) : lancer le skill revue-de-ticket/);
  aucuneEcriture(d);
  // Le même motif que le passage du capitaine, mot pour mot.
  d.github({ pulls: d.etat().pulls.map((p) => ({ ...p, labels: ["à-fusionner"] })) });
  const capitaine = spawnSync("bash", [PASSER, "30"], { cwd: d.travail, env: { ...d.env, CAPITAINE_ID: "capitaine-banc" }, encoding: "utf8" });
  assert.equal(capitaine.status, 4);
  assert.equal(dernier(r).replace(/^pré-contrôle #30 : le capitaine la renverrait : /, ""), dernier(capitaine).replace(/^\[#30\] /, ""));

  const ok = monter();
  ouvrir(ok, { fichiers: { "apps/a.ts": "export const a = 1;\n" }, body: REVUE });
  const v = pre(ok);
  assert.equal(v.status, 0, v.stdout + v.stderr);
  assert.match(dernier(v), /^pré-contrôle #30 : vert, régime 7 : poser `à-fusionner`\./);
  aucuneEcriture(ok);
});

test("régime 7 : une PR qui ne touche que .claude/chaine.json (ce que la chaîne exécute) exige aussi la section", () => {
  const d = monter();
  ouvrir(d, { fichiers: { ".claude/chaine.json": `${JSON.stringify({ ...REGIME_7, plafonds: { renvoisParPR: 3 } }, null, 2)}\n` }, titre: "chore(chaine): plafond" });
  const r = pre(d);
  assert.equal(r.status, 4, r.stdout + r.stderr);
  assert.match(dernier(r), /sans section « Revue de ticket » ni « Revue adversariale ».*\(\.claude\/chaine\.json\)/);
});

test("régime 7 : un chemin sensible sans la ligne `/security-review` est refusé ; régime 8 : un chemin sensible hors de la ligne `Sensibles:` du ticket l'est, couvert il passe sans verdict", () => {
  const r7 = monter();
  ouvrir(r7, { fichiers: { "scripts/agent/x.mjs": "export {};\n" }, body: REVUE });
  const a = pre(r7);
  assert.equal(a.status, 4, a.stdout + a.stderr);
  assert.match(dernier(a), /section de revue sans la ligne « \/security-review : lancée » alors que la PR touche un chemin sensible \(scripts\/agent\/x\.mjs\)/);

  const accord = "Sensibles: `scripts/agent/**` — accord de la MOA, 2026-11-17";
  const non = monter({ contrat: REGIME_8, fichiers: { [TICKET(1)]: ticket(1, accord) } });
  ouvrir(non, { fichiers: { "scripts/agent/x.mjs": "export {};\n", "docs/agents/regles.md": "r\n" } });
  const b = pre(non);
  assert.equal(b.status, 4, b.stdout + b.stderr);
  assert.match(dernier(b), /le capitaine la renverrait : chemin sensible hors de la ligne `Sensibles:` de son ticket SPEC_ALL_DEMO-1\.01 \(docs\/agents\/regles\.md\)/);
  aucuneEcriture(non);

  const oui = monter({ contrat: REGIME_8, fichiers: { [TICKET(1)]: ticket(1, accord) } });
  ouvrir(oui, { fichiers: { "scripts/agent/x.mjs": "export {};\n" } });
  const c = pre(oui);
  assert.equal(c.status, 0, c.stdout + c.stderr);
  assert.match(dernier(c), /^pré-contrôle #30 : vert, régime 8 : demander la relecture/);
  aucuneEcriture(oui);
});

test("régime 8 : le verdict n'est pas lu (la relecture le rendra), et `fusion-bloquée` ne compte pas : le Relecteur le retire", () => {
  const d = monter({ contrat: REGIME_8 });
  ouvrir(d, { fichiers: { "apps/a.ts": "export const a = 1;\n" }, labels: ["fusion-bloquée"] });
  const r = pre(d);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(dernier(r), /régime 8, éligible au sommet [0-9a-f]{40}, verdict non lu\)$/);
  aucuneEcriture(d);
  // Le capitaine, lui, exige le verdict : le pré-contrôle ne l'a pas affaibli.
  d.github({ pulls: d.etat().pulls.map((p) => ({ ...p, labels: ["à-fusionner"] })) });
  const capitaine = spawnSync("bash", [PASSER, "30"], { cwd: d.travail, env: { ...d.env, CAPITAINE_ID: "capitaine-banc" }, encoding: "utf8" });
  assert.equal(capitaine.status, 4);
  assert.match(dernier(capitaine), /aucun tour de relecture validé/);
});

test("régime 8 : un verdict déjà validé ne change rien au pré-contrôle (les commentaires ne sont pas lus)", () => {
  const d = monter({ contrat: REGIME_8 });
  const sha = d.branche("feat/x", "origin/develop", { "apps/a.ts": "export const a = 1;\n" });
  d.git("switch", "-q", "--detach", "origin/develop");
  d.github({
    pulls: [{ number: 30, title: "feat(demo): x", head: "feat/x", base: "develop", labels: [], commentaires: [ecrireDistribution({ tour: 1, sommet: sha, sessions: ["session_rel1"] }), ecrireVerdict({ sommet: sha, tour: 1, verdict: "validé", bloquants: 0, session: "session_rel1", securite: "non requise" })] }],
  });
  const r = pre(d);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.doesNotMatch(r.stdout, /tour 1 validé/);
});

test("régime 7 : `fusion-bloquée` encore posé est refusé, avec la forme de retrait que le hook laisse passer (route en clair) ; rien n'est retiré", () => {
  const d = monter();
  ouvrir(d, { fichiers: { "docs/a.md": "a\n" }, titre: "docs(demo): a", labels: ["fusion-bloquée"] });
  const r = pre(d);
  assert.equal(r.status, 4, r.stdout + r.stderr);
  assert.match(dernier(r), /label fusion-bloquée : le capitaine la saute/);
  assert.ok(dernier(r).includes("gh api -X DELETE 'repos/{owner}/{repo}/issues/30/labels/fusion-bloquée'"), dernier(r));
  assert.match(dernier(r), /encodée, fusion-bloqu%C3%A9e, le hook d'agent la refuse/);
  aucuneEcriture(d);
});

// P-79 (décision du produit du 2026-12-08) : l'ancienne attente, un brouillon refusé avec « la sortir du brouillon »,
// décrivait le circuit d'avant. La session ne sort plus jamais sa PR du brouillon : le pré-contrôle se joue dessus.
test("une PR en brouillon se pré-contrôle comme une autre : la session ne la sort jamais du brouillon (P-79)", () => {
  const d = monter();
  ouvrir(d, { fichiers: { "docs/a.md": "a\n" }, titre: "docs(demo): a" });
  d.github({ pulls: d.etat().pulls.map((p) => ({ ...p, draft: true })) });
  const r = pre(d);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.doesNotMatch(r.stdout + r.stderr, /PR en brouillon/);
  assert.match(dernier(r), /^pré-contrôle #\d+ : vert/);
  aucuneEcriture(d);
});

test("PR empilée : sur une parente ouverte en régime 7, sautée sans renvoi (7, elle attend) ; en régime 8, refusée (4)", () => {
  const monterPile = (contrat) => {
    const d = monter({ contrat });
    d.branche("feat/parente", "origin/develop", { "docs/p.md": "p\n" });
    ouvrir(d, {
      fichiers: { "docs/e.md": "e\n" },
      tete: "feat/enfant",
      titre: "docs(demo): enfant",
      base: "feat/parente",
      depuis: "origin/feat/parente",
      autres: [{ number: 29, title: "docs(demo): parente", head: "feat/parente", base: "develop", labels: [] }],
    });
    return d;
  };
  const r7 = pre(monterPile(REGIME_7));
  assert.equal(r7.status, 7, r7.stdout + r7.stderr);
  assert.match(dernier(r7), /le capitaine la sauterait sans renvoi : empilée sur #29, pas encore fusionnée\. Rien à corriger : elle attend sa parente/);
  const d8 = monterPile(REGIME_8);
  // En régime 8, la pile n'est refusée qu'une fois sa parente fusionnée (avant : sautée, comme en régime 7).
  d8.github({ pulls: d8.etat().pulls.map((p) => (p.number === 29 ? { ...p, state: "closed", merged_at: "2026-11-17T10:00:00Z" } : p)) });
  const r8 = pre(d8);
  assert.equal(r8.status, 4, r8.stdout + r8.stderr);
  assert.match(dernier(r8), /PR empilée sur feat\/parente en régime 8 : le Relecteur ne relit qu'une PR vers develop ou vers un sujet/);
  aucuneEcriture(d8);
});

test("cible : une PR vers develop dont le ticket déclare un sujet est refusée, la correction part du sujet ; `hors-sujet` la laisse passer", () => {
  const monterCible = (labels = []) => {
    const d = monter({ fichiers: { [TICKET(1)]: ticket(1, "Sujet: sujet/lot") } });
    d.git("push", "-q", "origin", "origin/develop:refs/heads/sujet/lot");
    d.git("fetch", "-q", "origin");
    ouvrir(d, { fichiers: { "docs/a.md": "a\n" }, titre: "docs(demo): SPEC_ALL_DEMO-1.01 a", labels });
    return d;
  };
  const d = monterCible();
  const r = pre(d);
  assert.equal(r.status, 4, r.stdout + r.stderr);
  assert.match(dernier(r), /vise develop alors que son ticket SPEC_ALL_DEMO-1\.01 déclare `Sujet: sujet\/lot`/);
  assert.match(dernier(r), /correction : repartir du sujet, `bash scripts\/chaine\/sujet\.sh demarrer SPEC_ALL_DEMO-1\.01`/);
  aucuneEcriture(d);
  const hors = pre(monterCible(["hors-sujet"]));
  assert.equal(hors.status, 0, hors.stdout + hors.stderr);
});

// PR de mise à jour d'un sujet (`maj/lot` → `sujet/lot`) : le sujet et develop divergent sur docs/f.md ; `depuis` est le
// point de départ de la branche, `fusion` ce qu'on y fusionne. Le bon sens : depuis le sujet, develop fusionné dedans.
function miseAJour({ depuis = "origin/sujet/lot", fusion = "origin/develop", resolution = {}, retouche = null, body = "" } = {}) {
  const d = monter({ fichiers: { "docs/f.md": "0\n" } });
  d.branche("sujet/lot", "origin/develop", { "docs/f.md": "sujet\n" });
  d.branche("develop", "origin/develop", { "docs/f.md": "develop\n", "docs/g.md": "g\n" });
  d.git("switch", "-q", "-C", "maj/lot", depuis);
  const m = spawnSync("git", ["merge", "-q", "--no-edit", fusion], { cwd: d.travail, env: d.env, encoding: "utf8" });
  assert.equal(m.status, 1, "conflit attendu : " + m.stdout + m.stderr);
  d.ecrire("docs/f.md", "résolu\n");
  for (const [f, c] of Object.entries(resolution)) d.ecrire(f, c);
  d.git("add", "-A");
  d.git("commit", "-q", "--no-edit");
  if (retouche) {
    for (const [f, c] of Object.entries(retouche)) d.ecrire(f, c);
    d.commit("fix(demo): retouche");
  }
  d.git("push", "-q", "origin", "HEAD:refs/heads/maj/lot");
  d.git("fetch", "-q", "origin");
  d.git("switch", "-q", "--detach", "origin/develop");
  d.github({
    exiges: ["qualite"],
    checks: { "*": { qualite: "SUCCESS" } },
    pulls: [{ number: 81, title: "chore(sujet): met lot à jour avec develop", head: "maj/lot", base: "sujet/lot", labels: [], body }],
  });
  return d;
}

test("PR de mise à jour fusionnée dans le mauvais sens (depuis develop, le sujet fusionné dedans) : le motif du premier parent et la recette depuis origin/sujet/<nom>", () => {
  const d = miseAJour({ depuis: "origin/develop", fusion: "origin/sujet/lot" });
  const r = pre(d, "81");
  assert.equal(r.status, 4, r.stdout + r.stderr);
  assert.match(dernier(r), /#81, PR de mise à jour : le premier parent n'est pas le sommet de sujet\/lot \(le sujet a avancé, ou develop est le premier parent\) : la refaire depuis origin\/sujet\/lot/);
  assert.match(dernier(r), /dans une branche neuve, jamais par un push forcé/);
  assert.ok(dernier(r).includes("git switch -c maj/lot-2 origin/sujet/lot ; bash -c '. scripts/chaine/github.sh && fusionner_avec origin/develop'"), dernier(r));
  aucuneEcriture(d);
  // Le même motif au passage du capitaine.
  d.github({ pulls: d.etat().pulls.map((p) => ({ ...p, labels: ["à-fusionner"] })) });
  const capitaine = spawnSync("bash", [SUJET, "fusionner", "81"], { cwd: d.travail, env: { ...d.env, CAPITAINE_ID: "capitaine-banc" }, encoding: "utf8" });
  assert.equal(capitaine.status, 4, capitaine.stdout + capitaine.stderr);
  assert.equal(dernier(capitaine), dernier(r).replace(/^pré-contrôle #81 : le capitaine la renverrait : /, ""));
});

test("PR de mise à jour dans le bon sens : verte ; une fusion qui écrit hors des fichiers en conflit, refusée ; une retouche de code sans section de revue, refusée en régime 7", () => {
  const ok = miseAJour();
  const r = pre(ok, "81");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(dernier(r), /^pré-contrôle #81 : vert, régime 7 : poser `à-fusionner`/);
  aucuneEcriture(ok);

  const hors = miseAJour({ resolution: { "docs/h.md": "glissé dans la fusion\n" } });
  const h = pre(hors, "81");
  assert.equal(h.status, 4, h.stdout + h.stderr);
  assert.match(dernier(h), /#81, PR de mise à jour : elle écrit hors des fichiers en conflit \(docs\/h\.md \)/);
  assert.match(dernier(h), /corriger d.abord ce fichier côté sujet par une sous-PR ordinaire vers sujet\/lot, puis, une fois entrée, refaire la réception par une fusion pure/);

  const retouche = miseAJour({ retouche: { "apps/a.ts": "export const a = 2;\n" } });
  const t = pre(retouche, "81");
  assert.equal(t.status, 4, t.stdout + t.stderr);
  assert.match(dernier(t), /#81 sans section « Revue de ticket » ni « Revue adversariale ».*\(apps\/a\.ts\)/);
  const revue = miseAJour({ retouche: { "apps/a.ts": "export const a = 2;\n" }, body: REVUE });
  assert.equal(pre(revue, "81").status, 0);
});

test("une sous-PR d'un sujet passe par sujet.sh : son titre refusé par la longueur du squash est dit avant le label", () => {
  const d = monter();
  d.branche("sujet/lot", "origin/develop", { "docs/l.md": "l\n" });
  ouvrir(d, { fichiers: { "docs/a.md": "a\n" }, base: "sujet/lot", depuis: "origin/sujet/lot", titre: `docs(demo): ${"x".repeat(120)}` });
  const r = pre(d);
  assert.equal(r.status, 4, r.stdout + r.stderr);
  assert.match(dernier(r), /sujet du squash à \d+ caractères \(> 120\)/);
  aucuneEcriture(d);
});

test("revue-exigee.mjs : `--sans-verdict` ne vaut qu'après les quatre options (sinon sortie 2) ; en régime 7, il ne change rien au jugement", () => {
  const d = monter();
  const sha = d.git("rev-parse", "origin/develop");
  const cli = (...args) => spawnSync("node", [scriptDe("fusionner", "revue-exigee.mjs"), "", "feat(demo): x", "origin/develop", ...args], { cwd: d.travail, env: d.env, input: "apps/a.ts\n", encoding: "utf8" });
  assert.equal(cli("--sans-verdict").status, 2);
  const options = ["--ouverte", "2026-11-17T10:00:00Z", "--tete", sha, "--branche", "feat/x", "--commentaires", "/dev/null"];
  const avec = cli(...options, "--sans-verdict");
  const sans = cli(...options);
  assert.equal(avec.status, 1);
  assert.equal(avec.stdout, sans.stdout);
  assert.match(avec.stdout, /^régime 7\nsans section « Revue de ticket »/);
});
