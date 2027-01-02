// Banc du pré-contrôle de la session auteur (`pre-controle.sh`) : joué avant `à-fusionner` (régime 7) ou `à-relire`
// (régime 8), il rend les motifs du capitaine, mot pour mot, par ses propres scripts (`passer.sh --pre-controle`,
// `sujet.sh fusionner --pre-controle`), et n'écrit jamais sur GitHub. Un cas par motif vécu : section de revue exigée
// selon les chemins (code, `.claude/chaine.json`), PR de mise à jour d'un sujet fusionnée dans le mauvais sens, PR
// empilée, chemins sensibles contre la ligne `Sensibles:`, cible (develop alors que le ticket déclare un sujet), label
// `fusion-bloquée` et sa forme de retrait. Dépôt jouet et faux `gh` : aucun réseau.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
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
  assert.ok(dernier(r).includes("git switch -c maj/lot-2 origin/sujet/lot ; bash -c '. scripts/chaine/github.sh && fusionner_avec origin/develop --no-ff'"), dernier(r));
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

// ——— Ticket 3 de defauts-capitaine-precontrole (décision A-3) : le pré-contrôle juge par les scripts de la base ————————
// La branche de la session porte sa copie de `scripts/chaine/`, parfois ancienne ; le capitaine joue celle de develop
// (ou du sujet). Le pré-contrôle lit donc les scripts qui jugent sur `origin/<base du régime>`, comme lui.
const SUSPENDUE = { cheminsSensibles: ["scripts/agent/**"], relecture: { depuis: "2026-11-17T09:00:00Z", mode: "suspendue" } };
// Une copie de `passer.sh` (ou de `sujet.sh`) qui rend toujours le même code, avec une ligne qui nomme d'où elle vient.
const bouchon = (nom, défaut = 0) => `#!/usr/bin/env bash\nfor a; do n=$a; done\necho "[#$n] jugé par ${nom}"\nexit \${CODE_BOUCHON:-${défaut}}\n`;
// Toute la chaîne du plugin, plus `pre-controle.sh` : ce qu'une session a dans `scripts/chaine/` sur sa branche.
function poserChaine(d, remplacements = {}) {
  d.publierChaine();
  d.ecrire("scripts/chaine/pre-controle.sh", readFileSync(PRE, "utf8"));
  for (const [nom, contenu] of Object.entries(remplacements)) d.ecrire(`scripts/chaine/${nom}`, contenu);
  if (d.git("status", "--porcelain") === "") return;
  d.commit("chore(chaine): copie");
  d.git("push", "-q", "origin", "HEAD:develop");
  d.git("fetch", "-q", "origin");
}
// Le pré-contrôle joué comme une session le joue, depuis la copie de sa branche (`scripts/chaine/pre-controle.sh`), ou
// depuis un autre chemin ; TMPDIR neuf, vide au départ, et relu vide à la fin.
function preDepuis(d, { chemin = join(d.travail, "scripts/chaine/pre-controle.sh"), n = "30", env = {} } = {}) {
  const tmp = join(d.env.TMPDIR, `pre-${Math.random().toString(36).slice(2)}`);
  mkdirSync(tmp);
  const r = spawnSync("bash", [chemin, n], { cwd: d.travail, env: { ...d.env, TMPDIR: tmp, ...env }, encoding: "utf8" });
  assert.deepEqual(readdirSync(tmp), [], "aucun dossier temporaire laissé");
  aucuneEcriture(d);
  return r;
}
// Le défaut vu : develop d'abord sur une copie ancienne (un `passer.sh --pre-controle` qui sort toujours 0), la branche
// partie de là avec du code sans section de revue, puis develop mis à niveau avec les scripts du plugin.
function copieAncienne({ contrat = SUSPENDUE, fichiers = { "apps/a.ts": "export const a = 1;\n" }, body = "" } = {}) {
  const d = monter({ contrat, fichiers: { "scripts/chaine/double-relecture.mjs": readFileSync(scriptDe("fusionner", "double-relecture.mjs"), "utf8") } });
  poserChaine(d, { "passer.sh": bouchon("la copie ancienne") });
  const sha = ouvrir(d, { fichiers, body });
  poserChaine(d);
  d.git("switch", "-q", "--detach", sha);
  return d;
}

test("pre-controle.sh : joué depuis une copie ancienne de la branche, il juge par les scripts d'origin/develop et sort 4 comme le capitaine", () => {
  const d = copieAncienne();
  const r = preDepuis(d);
  assert.equal(r.status, 4, r.stdout + r.stderr);
  assert.doesNotMatch(r.stdout, /jugé par la copie ancienne/);
  assert.match(dernier(r), /^pré-contrôle #30 : le capitaine la renverrait : sans section « Revue de ticket » ni « Revue adversariale ».*\(apps\/a\.ts\)/);
  d.git("switch", "-q", "--detach", "origin/develop");
  d.github({ pulls: d.etat().pulls.map((p) => ({ ...p, labels: ["à-fusionner"] })) });
  const capitaine = spawnSync("bash", [join(d.travail, "scripts/chaine/passer.sh"), "30"], { cwd: d.travail, env: { ...d.env, CAPITAINE_ID: "capitaine-banc" }, encoding: "utf8" });
  assert.equal(capitaine.status, 4, capitaine.stdout + capitaine.stderr);
  assert.equal(dernier(r).replace(/^pré-contrôle #30 : le capitaine la renverrait : /, ""), dernier(capitaine).replace(/^\[#30\] /, ""));
});

test("pre-controle.sh : régime 7, la copie de la branche ne dispense pas de la ligne `/security-review`", () => {
  const d = copieAncienne({ contrat: REGIME_7, fichiers: { "scripts/agent/x.mjs": "export {};\n" }, body: REVUE });
  const r = preDepuis(d);
  assert.equal(r.status, 4, r.stdout + r.stderr);
  assert.match(dernier(r), /le capitaine la renverrait : section de revue sans la ligne « \/security-review : lancée » alors que la PR touche un chemin sensible \(scripts\/agent\/x\.mjs\)/);
});

test("pre-controle.sh : joué hors de scripts/chaine/, comme depuis le plugin installé, il juge par les scripts de la base", () => {
  const d = copieAncienne();
  // Le plugin lui-même : `pre-controle.sh` sous skills/chaine/fusionner/scripts/, comme sous ~/.claude/plugins/marketplaces/maj/.
  d.ecrire("scripts/chaine/passer.sh", bouchon("la copie ancienne"));
  const r = preDepuis(d, { chemin: PRE });
  assert.equal(r.status, 4, r.stdout + r.stderr);
  assert.match(dernier(r), /le capitaine la renverrait : sans section « Revue de ticket »/);
  // Une copie posée ailleurs, avec ses voisins mais sans ceux de la base, juge de même.
  const ailleurs = join(d.env.TMPDIR, "plugin", "skills", "chaine", "fusionner", "scripts");
  mkdirSync(ailleurs, { recursive: true });
  for (const nom of ["pre-controle.sh", "github.sh", "identifiant.mjs", "revue-exigee.mjs"]) writeFileSync(join(ailleurs, nom), readFileSync(scriptDe("fusionner", nom), "utf8"));
  writeFileSync(join(ailleurs, "passer.sh"), bouchon("le plugin"));
  const a = preDepuis(d, { chemin: join(ailleurs, "pre-controle.sh") });
  assert.equal(a.status, 4, a.stdout + a.stderr);
  assert.doesNotMatch(a.stdout, /jugé par le plugin/);
});

// Une sous-PR (ou une PR de mise à jour) vers `sujet/lot`, dont le `sujet.sh` diffère de ceux de develop et de la branche.
function versLeSujet({ tete = "docs/sous", titre = "docs(demo): sous" } = {}) {
  const d = monter();
  poserChaine(d, { "sujet.sh": bouchon("develop", 4) });
  d.branche("sujet/lot", "origin/develop", { "scripts/chaine/sujet.sh": bouchon("le sujet", 4) });
  const sha = ouvrir(d, { fichiers: { "docs/a.md": "a\n", "scripts/chaine/sujet.sh": bouchon("la branche", 0) }, tete, titre, base: "sujet/lot", depuis: "origin/sujet/lot" });
  d.git("switch", "-q", "--detach", sha);
  return d;
}

test("pre-controle.sh : une sous-PR est jugée par les scripts d'origin/sujet/<nom>", () => {
  const r = preDepuis(versLeSujet());
  assert.equal(r.status, 4, r.stdout + r.stderr);
  assert.equal(dernier(r), "pré-contrôle #30 : le capitaine la renverrait : jugé par le sujet");
});

test("pre-controle.sh : une PR de mise à jour d'un sujet est jugée par les scripts d'origin/sujet/<nom>", () => {
  const r = preDepuis(versLeSujet({ tete: "maj/lot-1", titre: "chore(sujet): met lot à jour avec develop" }));
  assert.equal(r.status, 4, r.stdout + r.stderr);
  assert.equal(dernier(r), "pré-contrôle #30 : le capitaine la renverrait : jugé par le sujet");
});

test("pre-controle.sh : une pile est jugée par les scripts d'origin/develop", () => {
  const d = monter();
  poserChaine(d, { "passer.sh": bouchon("develop", 4) });
  d.branche("feat/parente", "origin/develop", { "docs/p.md": "p\n", "scripts/chaine/passer.sh": bouchon("la parente", 4) });
  const sha = ouvrir(d, {
    fichiers: { "docs/e.md": "e\n", "scripts/chaine/passer.sh": bouchon("la branche", 0) },
    tete: "feat/enfant",
    titre: "docs(demo): enfant",
    base: "feat/parente",
    depuis: "origin/feat/parente",
    autres: [{ number: 29, title: "docs(demo): parente", head: "feat/parente", base: "develop", labels: [] }],
  });
  d.git("switch", "-q", "--detach", sha);
  const r = preDepuis(d);
  assert.equal(r.status, 4, r.stdout + r.stderr);
  assert.equal(dernier(r), "pré-contrôle #30 : le capitaine la renverrait : jugé par develop");
});

test("pre-controle.sh : scripts de la base illisibles, sortie 3 avec la commande qui les reprend", () => {
  const d = copieAncienne();
  // `git archive … | tar -x` en échec : un `tar` qui refuse, en tête du PATH.
  const bin = join(d.env.TMPDIR, "tar-refuse");
  mkdirSync(bin);
  writeFileSync(join(bin, "tar"), "#!/bin/sh\ncat >/dev/null\nexit 2\n", { mode: 0o755 });
  const r = preDepuis(d, { env: { PATH: `${bin}:${d.env.PATH}` } });
  assert.equal(r.status, 3, r.stdout + r.stderr);
  assert.equal(dernier(r), "pré-contrôle #30 : scripts de la chaîne illisibles sur origin/develop : rejouer après `git fetch origin develop` ; ne pas poser le label à l'aveugle");
});

for (const code of [1, 2])
  test(`pre-controle.sh : une copie de la base qui sort en ${code} donne la sortie 3, avec le code reçu et git fetch`, () => {
    const d = monter();
    poserChaine(d, { "passer.sh": bouchon("une copie qui ne connaît pas --pre-controle", code) });
    ouvrir(d, { fichiers: { "docs/a.md": "a\n" }, titre: "docs(demo): a" });
    const r = preDepuis(d, { chemin: PRE });
    assert.equal(r.status, 3, r.stdout + r.stderr);
    assert.match(dernier(r), new RegExp(`^pré-contrôle #30 : outil en panne \\(sortie ${code}\\) : .* ; rejouer après \`git fetch origin develop\` ; ne pas poser le label à l'aveugle$`));
  });

test("pre-controle.sh : les sorties 0, 4, 5, 7 et 69 des scripts de la base sont repassées telles quelles", () => {
  // Les scripts du plugin sur develop : 0 (PR éligible), 4 (le défaut vu), 7 (PR empilée sur une parente ouverte).
  const d = monter();
  poserChaine(d);
  ouvrir(d, { fichiers: { "docs/a.md": "a\n" }, titre: "docs(demo): a" });
  const zero = preDepuis(d, { chemin: PRE });
  assert.equal(zero.status, 0, zero.stdout + zero.stderr);
  assert.match(dernier(zero), /^pré-contrôle #30 : vert, régime 7 : poser `à-fusionner`/);
  const quatre = preDepuis(copieAncienne(), { chemin: PRE });
  assert.equal(quatre.status, 4, quatre.stdout + quatre.stderr);
  const pile = monter();
  poserChaine(pile);
  pile.branche("feat/parente", "origin/develop", { "docs/p.md": "p\n" });
  ouvrir(pile, { fichiers: { "docs/e.md": "e\n" }, tete: "feat/enfant", titre: "docs(demo): enfant", base: "feat/parente", depuis: "origin/feat/parente", autres: [{ number: 29, title: "docs(demo): parente", head: "feat/parente", base: "develop", labels: [] }] });
  const sept = preDepuis(pile, { chemin: PRE });
  assert.equal(sept.status, 7, sept.stdout + sept.stderr);
  assert.match(dernier(sept), /empilée sur #29, pas encore fusionnée/);
  // 5 (lecture illisible) et 69 (outil absent) : une copie de la base qui les rend.
  const b = monter();
  poserChaine(b, { "passer.sh": bouchon("develop") });
  ouvrir(b, { fichiers: { "docs/a.md": "a\n" }, titre: "docs(demo): a" });
  const cinq = preDepuis(b, { chemin: PRE, env: { CODE_BOUCHON: "5" } });
  assert.equal(cinq.status, 5, cinq.stdout + cinq.stderr);
  assert.equal(dernier(cinq), "pré-contrôle #30 : lecture illisible : jugé par develop ; rejouer");
  const soixanteNeuf = preDepuis(b, { chemin: PRE, env: { CODE_BOUCHON: "69" } });
  assert.equal(soixanteNeuf.status, 69, soixanteNeuf.stdout + soixanteNeuf.stderr);
  assert.equal(dernier(soixanteNeuf), "pré-contrôle #30 : jugé par develop");
});

// L'entrée standard d'une session cloud au premier plan : ouverte, et elle n'envoie rien.
const DELAI_MS = 60_000;
const preMuet = (d) =>
  new Promise((resoudre) => {
    const enfant = spawn("bash", [PRE, "30"], { cwd: d.travail, env: d.env, detached: true });
    let stdout = "";
    let stderr = "";
    enfant.stdout.on("data", (x) => (stdout += x));
    enfant.stderr.on("data", (x) => (stderr += x));
    const minuterie = setTimeout(() => process.kill(-enfant.pid, "SIGKILL"), DELAI_MS);
    enfant.on("close", (status, signal) => {
      clearTimeout(minuterie);
      resoudre({ status, signal, stdout, stderr });
    });
  });
// Le `github.sh` d'avant la correction, reconstruit depuis celui d'aujourd'hui : le chemin du module en premier argument,
// sans `/dev/null`. Une base qui n'a pas été reposée le porte encore.
function githubAncien() {
  const actuel = readFileSync(scriptDe("fusionner", "github.sh"), "utf8");
  const [module, appel, args] = ["await import(process.argv[3])", "{ base: process.argv[1], ouverte: process.argv[2] }", `"$1" "$2" "$(script_de_la_base "$dossier" revue-exigee.mjs)" </dev/null`];
  for (const morceau of [module, appel, args]) assert.ok(actuel.includes(morceau), `l'appel de regime_de_la_pr a changé de forme : reprendre ce banc (${morceau})`);
  return actuel
    .replace(module, () => "await import(process.argv[1])")
    .replace(appel, () => "{ base: process.argv[2], ouverte: process.argv[3] }")
    .replace(args, () => `"$(script_de_la_base "$dossier" revue-exigee.mjs)" "$1" "$2"`);
}

for (const [nom, ancien] of [["le github.sh corrigé", false], ["l'ancien github.sh", true]]) {
  test(`une entrée standard muette ou fermée : même sortie et même code qu'avec /dev/null, avec ${nom} sur la base`, async () => {
    const d = monter();
    d.publierChaine();
    if (ancien) {
      d.ecrire("scripts/chaine/github.sh", githubAncien());
      d.commit("chore(chaine): ancien github.sh");
      d.git("push", "-q", "origin", "HEAD:develop");
      d.git("fetch", "-q", "origin");
    }
    ouvrir(d, { fichiers: { "docs/a.md": "a\n" }, titre: "docs(demo): a" });
    const jouer = (redirection) => spawnSync("bash", ["-c", `exec bash "$1" 30 ${redirection}`, "bash", PRE], { cwd: d.travail, env: d.env, encoding: "utf8", timeout: DELAI_MS });
    const reference = jouer("</dev/null");
    assert.equal(reference.status, 0, reference.stdout + reference.stderr);
    const muet = await preMuet(d);
    assert.equal(muet.signal, null, "attente sans fin sur l'entrée standard");
    assert.equal(muet.status, reference.status, muet.stdout + muet.stderr);
    assert.equal(muet.stdout, reference.stdout);
    const ferme = jouer("<&-");
    assert.equal(ferme.status, reference.status, ferme.stdout + ferme.stderr);
    assert.equal(ferme.stdout, reference.stdout);
    aucuneEcriture(d);
  });
}

// ——— Ticket 4 de defauts-capitaine-precontrole : les discussions de revue ouvertes ————————————————————————————
const DISCUSSIONS = "pulls/30/ccr/review_threads";
// La PR #30, de documentation, ses discussions, et ce qu'exige develop (par défaut : toute discussion résolue).
function avecDiscussions(discussions, { exigee = true } = {}) {
  const d = monter();
  ouvrir(d, { fichiers: { "docs/a.md": "a\n" }, titre: "docs(demo): a" });
  d.github({
    pulls: d.etat().pulls.map((p) => ({ ...p, discussions })),
    resolutionExigee: exigee ? ["develop"] : [],
    protections: { develop: null },
  });
  return d;
}
const lues = (d) => d.lectures().filter((l) => l.chemin.includes("review_threads") || l.chemin === "graphql");

test("discussions : une ouverte sur une base qui les exige résolues est à corriger ; `fichier:ligne` nommé, le geste dit, le texte du commentaire jamais recopié", () => {
  const d = avecDiscussions([{ path: "docs/a.md", line: 12, body: "TEXTE DU RELECTEUR" }, { path: "docs/b.md", line: 3, resolved: true }]);
  const r = pre(d);
  assert.equal(r.status, 4, r.stdout + r.stderr);
  assert.match(dernier(r), /^pré-contrôle #30 : le capitaine la renverrait : 1 discussion\(s\) de revue non résolue\(s\) \(docs\/a\.md:12\) ; develop les exige résolues avant la fusion : répondre ou corriger, puis marquer chaque discussion comme résolue/);
  assert.doesNotMatch(r.stdout + r.stderr, /TEXTE DU RELECTEUR/);
  aucuneEcriture(d);
});

test("discussions : deux ouvertes, le motif nomme les deux ; sans ligne, le fichier seul ; `outdated` non résolue, refusée", () => {
  const deux = pre(avecDiscussions([{ path: "docs/a.md", line: 12 }, { path: "apps/b.ts", line: 3 }]));
  assert.equal(deux.status, 4, deux.stdout + deux.stderr);
  assert.match(dernier(deux), / 2 discussion\(s\) de revue non résolue\(s\) \(docs\/a\.md:12, apps\/b\.ts:3\) /);
  const sansLigne = pre(avecDiscussions([{ path: "docs/a.md" }]));
  assert.equal(sansLigne.status, 4, sansLigne.stdout + sansLigne.stderr);
  assert.match(dernier(sansLigne), / \(docs\/a\.md\) /);
  const ancienne = pre(avecDiscussions([{ path: "docs/a.md", line: 7, outdated: true }]));
  assert.equal(ancienne.status, 4, ancienne.stdout + ancienne.stderr);
  assert.match(dernier(ancienne), / \(docs\/a\.md:7\) /);
});

test("discussions : 100 toutes résolues par la route de la session cloud : à corriger, la liste peut-être tronquée ; 99, vert", () => {
  const resolues = (n) => Array.from({ length: n }, (_, i) => ({ path: "docs/a.md", line: i + 1, resolved: true }));
  const r = pre(avecDiscussions(resolues(100)));
  assert.equal(r.status, 4, r.stdout + r.stderr);
  assert.match(dernier(r), /100 discussions de revue lues, toutes résolues, mais la liste est peut-être tronquée .* une personne vérifie/);
  const v = pre(avecDiscussions(resolues(99)));
  assert.equal(v.status, 0, v.stdout + v.stderr);
});

test("discussions : toutes résolues, vert", () => {
  const d = avecDiscussions([{ path: "docs/a.md", line: 12, resolved: true }]);
  const r = pre(d);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(dernier(r), /^pré-contrôle #30 : vert/);
  assert.equal(lues(d).length, 1, "lues, puisque la base l'exige");
});

test("discussions : la base ne l'exige pas, une ouverte ne change rien, et aucune discussion n'est lue", () => {
  const d = avecDiscussions([{ path: "docs/a.md", line: 12 }], { exigee: false });
  const r = pre(d);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.deepEqual(lues(d), []);
});
