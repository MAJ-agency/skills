// Banc de l'interrupteur de la relecture indépendante (`relecture.mode` de `.claude/chaine.json`, décisions du produit
// du 2026-12-09 et du 2026-12-10) : `active` (le défaut, sans la sous-clé) ou `suspendue`. Suspendue, une PR reste en
// régime 8 (ses gardes), mais le capitaine la fusionne sans verdict ; sa section « Revue de ticket » se juge comme en
// régime 7 : exigée pour une PR de code, une PR de pure documentation en est dispensée ; la session pose elle-même
// `à-fusionner` (pré-contrôle, renvoi, `sujet.sh demarrer`), et rien ne lit les commentaires. Chaque geste lit le mode
// sur la base de la PR, au moment où il se fait. Trois cas à chaque script : mode absent, `active`, `suspendue`.
// Aucun réseau.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
const { depotJouet, script: scriptDe, GRAMMAIRE } = await import(
  existsSync(new URL("./depot-jouet.mjs", import.meta.url)) ? "./depot-jouet.mjs" : "../../sujet/scripts/depot-jouet.mjs"
);
const revueExigee = await import(pathToFileURL(scriptDe("fusionner", "revue-exigee.mjs")).href);

const PASSER = scriptDe("fusionner", "passer.sh");
const SUJET = scriptDe("sujet", "sujet.sh");
const PRE = scriptDe("fusionner", "pre-controle.sh");
const RENVOYER = scriptDe("fusionner", "renvoyer.sh");
const DEPUIS = "2026-11-17T09:00:00Z";
// La clé de chacun des trois cas : sans `mode`, `active`, `suspendue`.
const CLE = {
  absent: { depuis: DEPUIS },
  active: { depuis: DEPUIS, mode: "active" },
  suspendue: { depuis: DEPUIS, mode: "suspendue" },
};
const contratDe = (mode) => ({ cheminsSensibles: ["scripts/agent/**"], relecture: CLE[mode] });
const dernier = (r) => r.stdout.trim().split("\n").at(-1);
// La section de revue de ticket d'une PR de code, avec sa ligne `/security-review` (exigée sur un chemin sensible).
const SECTION = "## Revue de ticket\n\n- `/security-review` : lancée\n";
const DOUBLE_RELECTURE = readFileSync(scriptDe("fusionner", "double-relecture.mjs"), "utf8");

function monter(mode, fichiers = {}) {
  const d = depotJouet();
  d.ecrire("scripts/chaine/double-relecture.mjs", DOUBLE_RELECTURE);
  d.ecrire("scripts/docs/identifiants.mjs", readFileSync(GRAMMAIRE, "utf8"));
  d.ecrire(".claude/chaine.json", `${JSON.stringify(contratDe(mode), null, 2)}\n`);
  for (const [f, c] of Object.entries(fichiers)) d.ecrire(f, c);
  d.commit("chore: contrat");
  d.git("push", "-q", "origin", "HEAD:develop");
  d.git("fetch", "-q", "origin");
  return d;
}
// La PR 30 vers develop : du code, sans aucun commentaire (aucun verdict) ; `body`, sa description (vide par défaut).
function versDevelop(d, { labels = ["à-fusionner"], fichiers = { "scripts/x.sh": "echo x\n" }, body = "", title = "feat(x): x" } = {}) {
  const sha = d.branche("feat/a", "origin/develop", fichiers);
  d.git("switch", "-q", "--detach", "origin/develop");
  d.github({
    exiges: ["qualite"],
    checks: { "*": { qualite: "SUCCESS" } },
    pulls: [{ number: 30, title, body, head: "feat/a", base: "develop", labels, commentaires: [] }],
  });
  return sha;
}

test("lireCleRelecture et regimeDeLaPr : `mode` absent ou `active`, rien ne change ; `suspendue`, `suspendue: true` en régime 8 ; une autre valeur rend la clé illisible", () => {
  assert.deepEqual(revueExigee.MODES_RELECTURE, ["active", "suspendue"]);
  const lire = (r) => revueExigee.lireCleRelecture(JSON.stringify({ relecture: r }));
  const attendu = { depuis: Date.parse(DEPUIS), documentationSimple: false, securityReview: "pr" };
  assert.deepEqual(lire(CLE.absent), attendu);
  assert.deepEqual(lire(CLE.active), attendu);
  assert.deepEqual(lire(CLE.suspendue), { ...attendu, suspendue: true });
  for (const mode of ["Suspendue", "off", "", null, true, 0]) assert.equal(lire({ depuis: DEPUIS, mode }), "illisible", JSON.stringify(mode));
  const regime = (r, ouverte = "2026-11-17T10:00:00Z") => revueExigee.regimeDeLaPr({ base: "develop", ouverte }, () => JSON.stringify({ relecture: r }));
  assert.deepEqual(regime(CLE.absent), { regime: 8, documentationSimple: false, securityReview: "pr" });
  assert.deepEqual(regime(CLE.active), { regime: 8, documentationSimple: false, securityReview: "pr" });
  assert.deepEqual(regime(CLE.suspendue), { regime: 8, documentationSimple: false, securityReview: "pr", suspendue: true });
  assert.deepEqual(regime(CLE.suspendue, "2026-11-17T08:00:00Z"), { regime: 7 }, "ouverte avant `depuis` : régime 7, le mode n'y joue pas");
  assert.match(regime({ depuis: DEPUIS, mode: "pause" }).illisible, /clé relecture de origin\/develop:\.claude\/chaine\.json mal formée/);
});

test("revue-exigee.mjs (CLI) : relecture suspendue, une PR de code avec sa section de revue sort en 0 sur « régime 8 : relecture suspendue, verdict non exigé (…) », avec ou sans `--sans-verdict`, sans lire les commentaires ; sans section, refusée ; de pure documentation sans section, acceptée ; `active` et absent exigent le verdict, pas la section", () => {
  const OK = "régime 8 : relecture suspendue, verdict non exigé (section de revue jugée comme en régime 7)\n";
  for (const mode of ["absent", "active", "suspendue"]) {
    const d = monter(mode);
    const sha = d.git("rev-parse", "origin/develop");
    // Un fichier de commentaires absent : la CLI qui le lirait le dirait illisible (sortie 21).
    const options = ["--ouverte", "2026-11-17T10:00:00Z", "--tete", sha, "--branche", "feat/x", "--commentaires", join(d.racine, "absent.json")];
    const cli = (corps, fichiers, ...plus) => spawnSync("node", [scriptDe("fusionner", "revue-exigee.mjs"), corps, fichiers.startsWith("docs/") ? "docs: a" : "feat(demo): x", "origin/develop", ...options, ...plus], { cwd: d.travail, env: d.env, input: fichiers, encoding: "utf8" });
    const passage = cli(SECTION, "apps/a.ts\n");
    const pre = cli(SECTION, "apps/a.ts\n", "--sans-verdict");
    const sansSection = cli("", "apps/a.ts\n");
    const preSansSection = cli("", "apps/a.ts\n", "--sans-verdict");
    const documentation = cli("", "docs/a.md\n");
    if (mode === "suspendue") {
      assert.deepEqual([passage.status, passage.stdout], [0, OK], passage.stdout + passage.stderr);
      assert.deepEqual([pre.status, pre.stdout], [0, OK]);
      for (const r of [sansSection, preSansSection]) {
        assert.equal(r.status, 1, r.stdout + r.stderr);
        assert.match(r.stdout, /^régime 8\nsans section « Revue de ticket » ni « Revue adversariale » dans la description alors que la PR touche du code/);
      }
      assert.deepEqual([documentation.status, documentation.stdout], [0, OK], "PR de pure documentation : dispensée de la section");
    } else {
      assert.equal(passage.status, 21, `${mode} : le verdict se lit, les commentaires aussi : ${passage.stdout}`);
      assert.equal(sansSection.status, 21, `${mode} : la section ne se lit pas en régime 8, le verdict si : ${sansSection.stdout}`);
      assert.deepEqual([pre.status, pre.stdout], [0, "régime 8 : pré-contrôle, verdict non lu (la relecture le rendra)\n"], mode);
      assert.deepEqual([preSansSection.status, preSansSection.stdout], [0, "régime 8 : pré-contrôle, verdict non lu (la relecture le rendra)\n"], mode);
    }
  }
});

test("motifsDuCapitaine : relecture suspendue, les motifs du régime 7 (section de revue, ligne `/security-review` sur un chemin sensible, dispensée pour une sous-PR à `securityReview: livraison`) ; régime 8 actif, le titre seul", () => {
  const base = { ...revueExigee.SANS_BASE, sensibles: ["apps/**"] };
  const motifs = (o) => revueExigee.motifsDuCapitaine({ titre: "feat(x): x", fichiers: ["apps/a.ts"], base, regime: 8, ...o });
  assert.deepEqual(motifs({ corps: "" }), [], "régime 8 actif : ni section ni ligne");
  assert.match(motifs({ corps: "", suspendue: true })[0], /sans section « Revue de ticket »/);
  assert.match(motifs({ corps: "## Revue de ticket\n", suspendue: true, nomBase: "origin/develop" })[0], /security-review/);
  assert.deepEqual(motifs({ corps: SECTION, suspendue: true, nomBase: "origin/develop" }), []);
  assert.deepEqual(motifs({ corps: "## Revue de ticket\n", suspendue: true, securityReview: "livraison", nomBase: "origin/sujet/lot" }), [], "sous-PR à `livraison` : la ligne attend la livraison");
  assert.match(motifs({ corps: "## Revue de ticket\n", suspendue: true, securityReview: "livraison", nomBase: "origin/develop" })[0], /security-review/, "vers develop, la ligne reste");
  assert.deepEqual(revueExigee.motifsDuCapitaine({ corps: "", titre: "docs: a", fichiers: ["docs/a.md"], base, regime: 8, suspendue: true }), [], "pure documentation : dispensée");
});

test("passer.sh : relecture suspendue, une PR de code sans verdict, avec sa section de revue de ticket, est fusionnée ; sans section, renvoyée ; de pure documentation sans section, fusionnée ; mode absent ou `active`, renvoyée faute de verdict", () => {
  for (const mode of ["absent", "active", "suspendue"]) {
    const d = monter(mode);
    versDevelop(d, { body: SECTION });
    const r = d.lancer(PASSER, "30");
    if (mode === "suspendue") {
      assert.equal(r.status, 0, r.stdout + r.stderr);
      assert.match(r.stdout, /verdict relu juste avant la fusion : régime 8 : relecture suspendue, verdict non exigé/);
      assert.match(r.stdout, /FUSIONNÉE/);
    } else {
      assert.equal(r.status, 4, `${mode} : ${r.stdout}${r.stderr}`);
      assert.match(dernier(r), /aucun tour de relecture validé pour le contenu de ce sommet/, mode);
    }
  }
  const sansSection = monter("suspendue");
  versDevelop(sansSection);
  const r = sansSection.lancer(PASSER, "30");
  assert.equal(r.status, 4, r.stdout + r.stderr);
  assert.match(dernier(r), /sans section « Revue de ticket » ni « Revue adversariale »/);
  assert.equal(sansSection.etat().pulls[0].merged_at ?? null, null);
  const documentation = monter("suspendue");
  versDevelop(documentation, { fichiers: { "docs/a.md": "a\n" }, title: "docs(a): a" });
  const rd = documentation.lancer(PASSER, "30");
  assert.equal(rd.status, 0, rd.stdout + rd.stderr);
  assert.match(rd.stdout, /FUSIONNÉE/);
});

test("passer.sh : relecture suspendue, les autres conditions restent : sans `à-fusionner`, la PR n'entre pas ; un chemin sensible hors de la ligne `Sensibles:` est renvoyé", () => {
  const sans = monter("suspendue");
  versDevelop(sans, { labels: [] });
  assert.notEqual(sans.lancer(PASSER, "30").status, 0);
  assert.deepEqual(sans.etat().pulls[0].merged_at ?? null, null);
  const sensible = monter("suspendue");
  versDevelop(sensible, { fichiers: { "scripts/agent/garde.mjs": "export {};\n" }, body: SECTION });
  const r = sensible.lancer(PASSER, "30");
  assert.equal(r.status, 4, r.stdout + r.stderr);
  assert.match(dernier(r), /chemin sensible/);
});

test("sujet.sh fusionner : relecture suspendue sur le sujet, une sous-PR sans verdict entre ; `active` ou absent, renvoyée", () => {
  for (const mode of ["absent", "active", "suspendue"]) {
    const d = monter(mode);
    d.branche("sujet/lot", "origin/develop", { "docs/lot.md": "lot\n" });
    d.branche("docs/sous", "origin/sujet/lot", { "docs/sous.md": "sous\n" });
    d.git("switch", "-q", "--detach", "origin/develop");
    d.github({
      exiges: ["qualite"],
      checks: { "*": { qualite: "SUCCESS" } },
      pulls: [{ number: 80, title: "docs(sous): sous", head: "docs/sous", base: "sujet/lot", labels: ["à-fusionner"], commentaires: [] }],
    });
    const r = d.lancer(SUJET, "fusionner", "80");
    if (mode === "suspendue") {
      assert.equal(r.status, 0, r.stdout + r.stderr);
      assert.match(r.stdout, /#80 fusionnée dans sujet\/lot/);
    } else {
      assert.equal(r.status, 4, `${mode} : ${r.stdout}${r.stderr}`);
      assert.match(dernier(r), /^#80 aucun tour de relecture validé/);
    }
  }
});

test("boucle.sh : relecture suspendue, une PR `à-fusionner` sans verdict entre dès ses contrôles exigés verts", () => {
  const d = monter("suspendue");
  d.publierChaine();
  for (const nom of ["decision-relecteur.mjs", "verdict.mjs", "double-relecture.mjs", "meme-contenu.sh"]) d.ecrire(`scripts/chaine/${nom}`, readFileSync(scriptDe("fusionner", nom), "utf8"));
  d.ecrire("scripts/chaine/chemins-sensibles.mjs", readFileSync(scriptDe("revue-adversariale", "chemins-sensibles.mjs"), "utf8"));
  d.commit("chore(chaine): calculs");
  d.git("push", "-q", "origin", "HEAD:develop");
  d.git("fetch", "-q", "origin");
  d.branche("feat/a", "origin/develop", { "docs/a.md": "a\n" });
  d.git("switch", "-q", "--detach", "origin/develop");
  d.github({
    exiges: ["qualite"],
    checks: { "*": { qualite: "SUCCESS" } },
    pulls: [{ number: 30, title: "docs(a): a", head: "feat/a", base: "develop", labels: ["à-fusionner"], commentaires: [] }],
  });
  const r = d.lancer(scriptDe("fusionner", "boucle.sh"));
  assert.match(r.stdout, /FILE VIDE/, r.stdout + r.stderr);
  assert.ok(d.etat().pulls[0].merged_at, "la PR est entrée sans verdict");
});

test("pre-controle.sh : relecture suspendue, vert dit « poser `à-fusionner` » et `fusion-bloquée` se retire soi-même ; une PR de code sans section de revue de ticket, à corriger ; `active` ou absent, demander la relecture", () => {
  for (const mode of ["absent", "active", "suspendue"]) {
    const d = monter(mode);
    delete d.env.CAPITAINE_ID;
    versDevelop(d, { labels: [], fichiers: { "apps/a.ts": "export const a = 1;\n" }, body: SECTION });
    const r = d.lancer(PRE, "30");
    assert.equal(r.status, 0, `${mode} : ${r.stdout}${r.stderr}`);
    if (mode === "suspendue") {
      assert.match(dernier(r), /^pré-contrôle #30 : vert, régime 8, relecture suspendue \(aucune demande de relecture ; la revue de ticket d'une PR de code, .*\) : poser `à-fusionner`\./);
      assert.doesNotMatch(r.stdout, /demander la relecture/);
    } else assert.match(dernier(r), /^pré-contrôle #30 : vert, régime 8 : demander la relecture/, mode);
    assert.deepEqual(d.journal(), [], "le pré-contrôle ne fait que lire");
    // `fusion-bloquée` : suspendue, la session le retire elle-même ; en régime 8 actif, le Relecteur le retire.
    d.github({ pulls: d.etat().pulls.map((p) => ({ ...p, labels: ["fusion-bloquée"] })) });
    const b = d.lancer(PRE, "30");
    if (mode === "suspendue") {
      assert.equal(b.status, 4, b.stdout + b.stderr);
      assert.match(dernier(b), /label fusion-bloquée/);
    } else assert.equal(b.status, 0, `${mode} : ${b.stdout}${b.stderr}`);
    // Sans section de revue de ticket : suspendue, le capitaine la renverrait ; en régime 8 actif, la section ne se lit pas.
    d.github({ pulls: d.etat().pulls.map((p) => ({ ...p, labels: [], body: "" })) });
    const s = d.lancer(PRE, "30");
    if (mode === "suspendue") {
      assert.equal(s.status, 4, s.stdout + s.stderr);
      assert.match(dernier(s), /le capitaine la renverrait : sans section « Revue de ticket »/);
    } else assert.equal(s.status, 0, `${mode} : ${s.stdout}${s.stderr}`);
  }
});

// Ticket 1 de defauts-capitaine-precontrole : le pré-contrôle juge par les scripts d'origin/develop (`outils_de_la_base`,
// ticket 3) ; le banc y publie la chaîne corrigée et les calculs que `passer.sh` appelle.
const CALCULS = {
  "scripts/chaine/chemins-sensibles.mjs": readFileSync(scriptDe("revue-adversariale", "chemins-sensibles.mjs"), "utf8"),
  ...Object.fromEntries(["decision-relecteur.mjs", "verdict.mjs", "meme-contenu.sh"].map((n) => [`scripts/chaine/${n}`, readFileSync(scriptDe("fusionner", n), "utf8")])),
};
test("pre-controle.sh : relecture suspendue, un index généré en Markdown sous scripts/ ne demande pas de section de revue", () => {
  const d = monter("suspendue", {
    "scripts/docs/index-generes.json": JSON.stringify({ index: [{ chemin: "scripts/verify/README.md", commande: "node scripts/docs/adr-index.mjs" }] }),
    ...CALCULS,
  });
  d.publierChaine();
  delete d.env.CAPITAINE_ID;
  versDevelop(d, { labels: [], fichiers: { "scripts/verify/README.md": "- index\n" }, title: "docs(index): index" });
  const r = d.lancer(PRE, "30");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(dernier(r), /^pré-contrôle #30 : vert, régime 8, relecture suspendue/);
  assert.deepEqual(d.journal(), [], "le pré-contrôle ne fait que lire");
  // Témoin : un script voisin sous scripts/, sans section, le capitaine la renverrait.
  const t = monter("suspendue", {
    "scripts/docs/index-generes.json": JSON.stringify({ index: [{ chemin: "scripts/verify/README.md", commande: "node scripts/docs/adr-index.mjs" }] }),
    ...CALCULS,
  });
  t.publierChaine();
  delete t.env.CAPITAINE_ID;
  versDevelop(t, { labels: [], fichiers: { "scripts/verify/README.md": "- index\n", "scripts/verify/outil.mjs": "export {};\n" }, title: "docs(index): index" });
  const s = t.lancer(PRE, "30");
  assert.equal(s.status, 4, s.stdout + s.stderr);
  assert.match(dernier(s), /le capitaine la renverrait : sans section « Revue de ticket ».*\(scripts\/verify\/outil\.mjs\)/);
});

test("renvoyer.sh : relecture suspendue, corriger, rejouer la revue de ticket et les tests de la criticité, puis remettre `à-fusionner`, sans demande de relecture ; `active` ou absent, redemander la relecture", () => {
  for (const mode of ["absent", "active", "suspendue"]) {
    const d = monter(mode);
    d.branche("feat/a", "origin/develop", { "docs/a.md": "a\n" });
    d.github({ pulls: [{ number: 30, title: "docs(a): a", head: "feat/a", base: "develop", labels: ["à-fusionner"] }] });
    const r = d.lancer(RENVOYER, "30", "CI rouge");
    assert.equal(r.status, 0, r.stdout + r.stderr);
    const c = d.etat().pulls[0].commentaires.at(-1);
    if (mode === "suspendue") {
      assert.match(c, /Corriger, rejouer la revue de ticket \(skill revue-de-ticket, PR de code : sa section reste exigée dans la description\), les tests que demande la criticité des règles du ticket et `pnpm check`, puis retirer `fusion-bloquée` et remettre `à-fusionner` \(relecture suspendue/);
      assert.doesNotMatch(c, /à-relire|demande\.mjs/);
    } else assert.match(c, /Corriger, puis redemander la relecture/, mode);
    assert.deepEqual(d.etat().pulls[0].labels, ["fusion-bloquée"]);
  }
});

test("sujet.sh demarrer : relecture suspendue sur la base, aucune demande de relecture, l'étiquette `à-fusionner` posée par la session ; `active` ou absent, la demande", () => {
  for (const mode of ["absent", "active", "suspendue"]) {
    const d = depotJouet();
    d.ecrire("docs/features/demo/all/SPEC_ALL_DEM-1-demo.spec.md", "# SPEC_ALL_DEM-1\n\nSujet: sujet/demo\n");
    d.ecrire("docs/features/demo/all/issues/SPEC_ALL_DEM-1-demo.01.issue.md", "# .01\n\nStatus: ready-for-agent\nBlocked by: —\n");
    d.ecrire(".claude/chaine.json", `${JSON.stringify(contratDe(mode))}\n`);
    d.commit("docs: specs");
    d.git("push", "-q", "origin", "HEAD:develop", "HEAD:refs/heads/sujet/demo");
    d.git("fetch", "-q", "origin");
    d.git("switch", "-q", "-c", "feat/spec-all-dem-1-01-travail", "origin/develop");
    const r = d.lancer(SUJET, "demarrer", "SPEC_ALL_DEM-1.01");
    assert.equal(r.status, 0, r.stdout + r.stderr);
    if (mode === "suspendue") {
      assert.match(r.stdout, /régime 8, relecture suspendue \(relecture\.mode de \.claude\/chaine\.json sur sujet\/demo\) : aucune demande de relecture, aucune ligne « À relire » ; jouer la revue de ticket \(skill revue-de-ticket, exigée pour une PR de code/);
      assert.match(r.stdout, /puis poser soi-même l'étiquette à-fusionner : le capitaine fusionne la PR dans sujet\/demo/);
      assert.doesNotMatch(r.stdout, /demande\.mjs|à-relire/);
    } else assert.match(r.stdout, /régime 8 : relecture indépendante ;/, mode);
  }
});
