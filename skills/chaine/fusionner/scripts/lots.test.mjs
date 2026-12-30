// Banc des lots du capitaine (skill fusionner, « Lots ») : `lot.sh` sur le dépôt jouet, en régime 8 (la clé `relecture`
// au contrat de develop) et la clé `lots`. Une seule CI sur le sommet du lot, un seul commit de merge dans develop dont
// l'arbre est l'arbre testé ; rouge, la PR du lot est fermée et ses PR deviennent suspectes (dichotomie). Le faux GitHub
// fusionne pour de vrai dans le dépôt nu et marque fusionnée une PR dont la tête entre dans develop. Aucun réseau.
// L'attente sans borne d'un lot et sa reprise après un arrêt : l'horloge est simulée (`poserHorloge`), chaque faux `sleep`
// l'avance ; `laisserOuvert` donne un lot en attente, que la reprise relit sur le faux GitHub.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
const { depotJouet, script: scriptDe } = await import(
  existsSync(new URL("./depot-jouet.mjs", import.meta.url)) ? "./depot-jouet.mjs" : "../../sujet/scripts/depot-jouet.mjs"
);
const { ecrireDistribution } = await import(pathToFileURL(scriptDe("fusionner", "decision-relecteur.mjs")).href);
const { ecrireVerdict } = await import(pathToFileURL(scriptDe("fusionner", "verdict.mjs")).href);

const LOT = scriptDe("fusionner", "lot.sh");
const CALCULS = [
  ["fusionner", "decision-relecteur.mjs"],
  ["fusionner", "verdict.mjs"],
  ["fusionner", "double-relecture.mjs"],
  ["fusionner", "meme-contenu.sh"],
  ["revue-adversariale", "chemins-sensibles.mjs"],
];
const CONTRAT = { cheminsSensibles: ["scripts/agent/**"], migrations: "db/migrations/", relecture: { depuis: "2026-11-17T09:00:00Z" }, lots: { taille: 3 } };
const valide = (sha) => [
  ecrireDistribution({ tour: 1, sommet: sha, sessions: ["session_rel1"] }),
  `${ecrireVerdict({ sommet: sha, tour: 1, verdict: "validé", bloquants: 0, session: "session_rel1", securite: null })}\n\n- constats`,
];
const refuse = (sha) => `${ecrireVerdict({ sommet: sha, tour: 1, verdict: "refusé", bloquants: 1, session: "session_rel1", securite: null })}\n\n- constats`;
const dernier = (r) => r.stdout.trim().split("\n").at(-1);
const fusions = (d) => d.journal().filter((e) => e.methode === "PUT" && /\/merge$/.test(e.route));
const sortie = (r) => r.stdout + r.stderr;

// L'horloge simulée : `date` rend l'heure du poste plus un décalage, que chaque faux `sleep` avance de sa durée et de
// `d.lenteur(s)`, le temps que prend tout le reste entre deux pauses. `d.pauses()` : les durées reçues ;
// `d.aLaPause(k, corps)` : ce que joue la k-ième pause (sh).
function poserHorloge(d) {
  const f = (nom) => join(d.racine, nom);
  const outil = (nom, corps) => {
    writeFileSync(join(d.racine, "bin", nom), `#!/bin/sh\n${corps}\n`);
    chmodSync(join(d.racine, "bin", nom), 0o755);
  };
  for (const [nom, v] of [["decalage", "0"], ["lenteur", "0"], ["pauses", ""], ["crochet", ""]]) writeFileSync(f(nom), v);
  outil("date", `s=$(( $(/bin/date +%s) + $(cat "${f("decalage")}") ))\nif /bin/date -d @0 >/dev/null 2>&1; then exec /bin/date -d "@$s" "$@"; else exec /bin/date -r "$s" "$@"; fi`);
  outil("sleep", `echo "$1" >> "${f("pauses")}"\necho $(( $(cat "${f("decalage")}") + $1 + $(cat "${f("lenteur")}") )) > "${f("decalage")}.n"\nmv "${f("decalage")}.n" "${f("decalage")}"\nk=$(grep -c . "${f("pauses")}")\n. "${f("crochet")}"`);
  Object.assign(d, {
    outil,
    lenteur: (s) => writeFileSync(f("lenteur"), String(s)),
    avancer: (s) => writeFileSync(f("decalage"), String(Number(readFileSync(f("decalage"), "utf8")) + s)),
    heure: () => Math.floor(Date.now() / 1000) + Number(readFileSync(f("decalage"), "utf8")),
    pauses: () => readFileSync(f("pauses"), "utf8").split("\n").filter(Boolean).map(Number),
    oublierLesPauses: () => writeFileSync(f("pauses"), ""),
    aLaPause: (k, corps) => writeFileSync(f("crochet"), k ? `if [ "$k" = ${k} ]; then ${corps}\nfi\n` : ""),
  });
}
// Du code node joué par un crochet sur l'état du faux GitHub, `e`.
const surLEtat = (d, code) => {
  const f = join(d.racine, "faux-gh", "etat.json");
  return `node -e ${JSON.stringify(`const fs=require('fs');const e=JSON.parse(fs.readFileSync('${f}','utf8'));${code};fs.writeFileSync('${f}',JSON.stringify(e))`)}`;
};

// Le jouet, son contrat sur develop, et une PR par entrée { n, tete, fichiers, fil? } partie de develop, verdict validé.
function monter(prs, contrat = CONTRAT, autres = {}) {
  const d = depotJouet();
  poserHorloge(d);
  d.publierChaine();
  // Les calculs du régime 8, que la boucle copie d'origin/develop avec le reste de la chaîne.
  for (const [skill, nom] of CALCULS) d.ecrire(`scripts/chaine/${nom}`, readFileSync(scriptDe(skill, nom), "utf8"));
  d.ecrire(".claude/chaine.json", `${JSON.stringify(contrat, null, 2)}\n`);
  d.commit("chore: contrat");
  d.git("push", "-q", "origin", "HEAD:develop");
  d.git("fetch", "-q", "origin");
  const pulls = [];
  const shas = {};
  for (const { n, tete, fichiers, fil = valide, titre = `docs(${tete}): ${tete}`, plus = {} } of prs) {
    const sha = d.branche(tete, "origin/develop", fichiers);
    shas[n] = sha;
    pulls.push({ number: n, title: titre, head: tete, base: "develop", labels: ["à-fusionner"], commentaires: fil(sha), ...plus });
  }
  d.git("switch", "-q", "--detach", "origin/develop");
  d.github({ exiges: ["qualite"], checks: { "*": { qualite: "SUCCESS" } }, pulls, ...autres });
  return { d, shas };
}
const trois = [
  { n: 30, tete: "feat/a", fichiers: { "docs/a.md": "a\n" } },
  { n: 31, tete: "feat/b", fichiers: { "docs/b.md": "b\n" } },
  { n: 32, tete: "feat/c", fichiers: { "docs/c.md": "c\n" } },
];
const lot = (d, ...n) => d.lancer(LOT, ...n.map(String));
const pull = (d, n) => d.etat().pulls.find((p) => p.number === n);
const suspectes = (d) => {
  const f = join(d.travail, ".git", "lot-suspects");
  return existsSync(f) ? readFileSync(f, "utf8") : null;
};

test("lot.sh --taille : la clé `lots` d'origin/develop, 0 sans elle ou mal formée", () => {
  const { d } = monter([]);
  assert.equal(d.lancer(LOT, "--taille").stdout, "3\n");
  for (const [lots, attendu] of [[undefined, "0\n"], [{ taille: 1 }, "0\n"], [{ taille: 9 }, "0\n"], [{ taille: 2.5 }, "0\n"], [{ taille: 4, autre: 1 }, "0\n"], [{ taille: 2 }, "2\n"]]) {
    d.ecrire(".claude/chaine.json", JSON.stringify({ ...CONTRAT, lots }));
    d.commit("chore: lots");
    d.git("push", "-q", "origin", "HEAD:develop");
    d.git("fetch", "-q", "origin");
    assert.equal(d.lancer(LOT, "--taille").stdout, attendu, JSON.stringify(lots));
  }
});

test("lot vert : trois PR, une seule CI, un seul commit de merge dont l'arbre est l'arbre testé ; les PR marquées fusionnées", () => {
  const { d, shas } = monter(trois);
  const r = lot(d, 30, 31, 32);
  assert.equal(r.status, 0, sortie(r));
  assert.match(r.stdout, /LOT #33 ouvert : lot\/\d{8}-\d{4}-30, PR 30 31 32/);
  const f = fusions(d);
  assert.equal(f.length, 1, "un seul appel de fusion");
  assert.equal(f[0].route, "pulls/33/merge");
  assert.equal(JSON.parse(f[0].entree).merge_method, "merge");
  // develop : un commit de merge, premier parent l'ancien develop, second le sommet testé du lot ; chaque tête en descend.
  const develop = d.git("rev-parse", "origin/develop");
  const [, testé] = d.git("rev-list", "--parents", "-n", "1", develop).split(" ").slice(1);
  assert.equal(d.git("rev-parse", `${develop}^{tree}`), d.git("rev-parse", `${testé}^{tree}`), "arbre du merge = arbre testé");
  for (const n of [30, 31, 32]) {
    d.git("merge-base", "--is-ancestor", shas[n], develop);
    assert.ok(pull(d, n).merged_at, `#${n} marquée fusionnée`);
    assert.match(r.stdout, new RegExp(`\\[#${n}\\] FUSIONNÉE par le lot #33`));
  }
  assert.match(d.git("log", "-1", "--format=%s", develop), /^chore\(lot\): 3 PR \(#30, #31, #32\) \(#33\)$/);
  assert.ok(d.journal().some((e) => e.methode === "DELETE" && e.route === "issues/30/labels/%C3%A0-fusionner"), "à-fusionner retiré");
  assert.equal(suspectes(d), null);
});

test("lots désactivés, ou première candidate non groupable : aucun lot, `classique #<n>`, sortie 7, rien d'écrit", () => {
  const { d } = monter(trois, { ...CONTRAT, lots: undefined });
  const r = lot(d, 30, 31);
  assert.equal(r.status, 7, sortie(r));
  assert.match(dernier(r), /classique #30$/);
  // Première candidate sur un chemin sensible : elle passe seule, avant les autres (l'ordre de la file tient).
  const s = monter([{ n: 30, tete: "feat/s", fichiers: { "scripts/agent/x.mjs": "x\n" }, titre: "feat(agent): x" }, ...trois.slice(1)]);
  const r2 = lot(s.d, 30, 31, 32);
  assert.equal(r2.status, 7, sortie(r2));
  assert.match(dernier(r2), /#30 n'entre pas dans un lot \(touche scripts\/agent\/x\.mjs .*\) : classique #30$/);
  assert.deepEqual(fusions(s.d), []);
  assert.ok(!s.d.journal().some((e) => e.methode === "POST" && e.route === "pulls"), "aucune PR de lot");
});

test("une suivante sur une migration, l'outillage ou les fichiers d'une PR déjà prise attend ; un conflit avec le lot aussi", () => {
  const { d } = monter([
    { n: 30, tete: "feat/a", fichiers: { "docs/a.md": "a\n", "docs/commun.md": "a\n" } },
    { n: 31, tete: "feat/m", fichiers: { "db/migrations/001.sql": "m\n" } },
    { n: 32, tete: "feat/p", fichiers: { "package.json": "{}\n" } },
    { n: 33, tete: "feat/meme", fichiers: { "docs/commun.md": "b\n" } },
    { n: 34, tete: "feat/d", fichiers: { "docs/d.md": "d\n" } },
  ], { ...CONTRAT, lots: { taille: 5 } });
  const r = lot(d, 30, 31, 32, 33, 34);
  assert.equal(r.status, 0, sortie(r));
  assert.match(r.stdout, /#31 hors du lot : touche db\/migrations\/001\.sql/);
  assert.match(r.stdout, /#32 hors du lot : touche package\.json/);
  assert.match(r.stdout, /#33 hors du lot : touche docs\/commun\.md, qu'une PR du lot touche déjà : lot suivant/);
  assert.match(r.stdout, /LOT #35 ouvert : .*PR 30 34,/);
  for (const n of [31, 32, 33]) assert.ok(!pull(d, n).merged_at && pull(d, n).labels.includes("à-fusionner"), `#${n} attend, étiquette gardée`);
});

test("conflit entre deux PR que les fichiers ne montrent pas (un fichier contre un dossier) : la seconde attend ; un index généré commun n'écarte personne", () => {
  // 30 et 31 ajoutent chacune un ADR : l'index généré se régénère sur le sommet du lot. 32 crée un dossier là où 30 crée
  // un fichier : aucun chemin commun, mais la fusion dans le lot est en conflit.
  const { d } = monter([
    { n: 30, tete: "feat/a", fichiers: { "docs/adr/ADR_1.md": "a\n", "docs/x": "fichier\n" } },
    { n: 31, tete: "feat/b", fichiers: { "docs/adr/ADR_2.md": "b\n" } },
    { n: 32, tete: "feat/c", fichiers: { "docs/x/y.md": "dossier\n" } },
  ]);
  const r = lot(d, 30, 31, 32);
  assert.equal(r.status, 0, sortie(r));
  assert.match(r.stdout, /#32 hors du lot : conflit avec une PR du lot \(.*\) : lot suivant/);
  assert.match(r.stdout, /LOT #33 ouvert : .*PR 30 31,/);
  assert.equal(d.developDistant("docs/adr/README.md"), "- ADR_1.md\n- ADR_2.md", "index régénéré sur le sommet du lot");
  assert.ok(!pull(d, 32).merged_at && pull(d, 32).labels.includes("à-fusionner"), "#32 attend le lot suivant");
  assert.equal(pull(d, 32).commentaires.filter((c) => (c.body ?? c).includes("capitaine:passage") && !(c.body ?? c).includes("capitaine:fin")).length, 0, "son verrou est terminé");
});

test("lot rouge : PR du lot fermée, aucune PR renvoyée, suspectes notées ; la dichotomie passe des lots de moitié, puis seule", () => {
  const quatre = [...trois, { n: 33, tete: "feat/e", fichiers: { "docs/e.md": "e\n" } }];
  const { d } = monter(quatre, { ...CONTRAT, lots: { taille: 4 } });
  d.github({ checks: { "*": { qualite: "FAILURE" } } });
  const r = lot(d, 30, 31, 32, 33);
  assert.equal(r.status, 8, sortie(r));
  assert.match(r.stdout, /LOT ROUGE #34 \(30 31 32 33\) : checks exigés rouges/);
  assert.equal(pull(d, 34).state, "closed");
  assert.deepEqual(fusions(d), []);
  assert.ok(!d.journal().some((e) => e.champs?.["labels[]"] === "fusion-bloquée"), "aucun renvoi");
  assert.equal(suspectes(d), "taille 2\n30 31 32 33\n");
  // Une candidate hors des suspectes (36) n'est pas prise tant qu'il en reste : lot de deux suspectes, vert.
  d.github({ checks: { "*": { qualite: "SUCCESS" } } });
  const r2 = lot(d, 30, 31, 32, 33);
  assert.equal(r2.status, 0, sortie(r2));
  assert.match(r2.stdout, /dichotomie : suspectes 30 31 32 33, lot de 2 au plus/);
  assert.match(r2.stdout, /PR 30 31,/);
  assert.equal(suspectes(d), "taille 1\n32 33\n");
  // Taille 1 : chaque suspecte passe seule (passer.sh), la première d'abord.
  const r3 = lot(d, 32, 33);
  assert.equal(r3.status, 7, sortie(r3));
  assert.match(dernier(r3), /#32, suspecte d'un lot rouge, passe seule : classique #32$/);
  assert.equal(suspectes(d), "taille 1\n33\n");
  // Les suspectes sorties de la file (fusionnées, renvoyées) : la dichotomie est finie, les lots reprennent.
  const r4 = lot(d, 40);
  assert.equal(suspectes(d), null);
  assert.equal(r4.status, 5, "40 n'existe pas : GitHub illisible");
});

test("develop bouge pendant la CI : le lot est mis à jour avec develop, retesté, puis fusionné, arbre vérifié", () => {
  const { d } = monter(trois.slice(0, 2));
  const autre = d.branche("autre", "origin/develop", { "docs/z.md": "z\n" });
  d.git("switch", "-q", "--detach", "origin/develop");
  d.github({ pendantCi: [{ lectures: 1, branche: "develop", vers: autre }] });
  const r = lot(d, 30, 31);
  assert.equal(r.status, 0, sortie(r));
  assert.match(r.stdout, /develop a bougé pendant la CI du lot : mise à jour du lot \(1 sur 2\)/);
  assert.match(r.stdout, /mise à jour du lot poussée/);
  assert.equal(d.developDistant("docs/z.md"), "z");
  assert.equal(fusions(d).length, 1);
});

test("CI du lot qui ne finit pas en 60 min : le lot reste ouvert, attend cinq heures, et entre une fois vert ; 30 s la première heure, 5 min ensuite, une ligne par heure, verrous toujours vivants", () => {
  const { d } = monter(trois.slice(0, 2));
  delete d.env.PASSAGE_HORLOGE_BANC; // les verrous suivent l'horloge simulée
  d.lenteur(270);
  // Douze lectures la première heure, puis quatre heures à dix minutes l'une.
  d.github({ checks: { "*": { qualite: Array(41).fill("IN_PROGRESS").concat("SUCCESS"), autre: "SUCCESS" } } });
  const debut = d.heure();
  const r = lot(d, 30, 31);
  assert.equal(r.status, 0, sortie(r));
  assert.ok(d.heure() - debut > 5 * 3600, `${d.heure() - debut} s d'attente`);
  assert.equal(fusions(d).length, 1);
  assert.ok(!d.journal().some((e) => e.champs?.state === "closed"), "le lot n'a jamais été fermé");
  const pauses = d.pauses();
  assert.deepEqual([...new Set(pauses)], [30, 300], "deux cadences, dans cet ordre");
  assert.ok(pauses.filter((p) => p === 30).length >= 11 && pauses.filter((p) => p === 30).length <= 13, `${pauses}`);
  const lignes = [...r.stdout.matchAll(/^\[lot\] LOT #32 : CI en cours depuis (\d+) min, contrôles en attente : qualite$/gm)].map((m) => Number(m[1]));
  assert.deepEqual(lignes.map((m) => Math.floor(m / 60)), [1, 2, 3, 4, 5], "une ligne à chaque heure pleine");
  // L'âge de chaque verrou, d'une écriture à la suivante : jamais près des 90 minutes où il meurt.
  const epochs = d.journal().filter((e) => /capitaine:passage/.test(e.champs?.body ?? "")).filter((e) => e.route === "issues/30/comments" || e.route.startsWith("issues/comments/30"))
    .map((e) => Number(e.champs.body.match(/capitaine:passage \S+ (\d+)/)[1]));
  const ecarts = epochs.slice(1).map((e, i) => e - epochs[i]);
  assert.ok(ecarts.length > 8 && Math.max(...ecarts) <= 40 * 60, `écarts : ${ecarts}`);
});

test("CI du lot encore en cours après 60 min : ni `attenteCi` d'origin/develop, ni un contrôle que rien ne met à jour depuis plus d'une heure (« CI figée ») ne ferment le lot, qui entre une fois vert", () => {
  const { d } = monter(trois.slice(0, 2), { ...CONTRAT, attenteCi: 61 });
  d.github({ checks: { "*": {} }, statuts: { "*": [{ context: "qualite", state: "pending", updated_at: "2026-11-17T08:00:00Z" }] } });
  // La borne réglée vaut 122 pauses de 30 secondes.
  d.aLaPause(126, surLEtat(d, "e.statuts['*'][0].state='success'"));
  const r = lot(d, 30, 31);
  assert.equal(r.status, 0, sortie(r));
  assert.equal(d.pauses().length, 126);
  assert.equal(fusions(d).length, 1);
  assert.ok(!d.journal().some((e) => e.champs?.state === "closed"), "le lot n'a jamais été fermé");
});

test("un `refusé` tombé sur une PR pendant la CI du lot : lot dissous (sortie 5), rien de fusionné", () => {
  const { d, shas } = monter(trois.slice(0, 2));
  d.github({ pendantCi: [{ lectures: 1, pr: 31, commentaire: refuse(shas[31]) }] });
  const r = lot(d, 30, 31);
  assert.equal(r.status, 5, sortie(r));
  assert.match(dernier(r), /#31 n'est plus éligible juste avant la fusion du lot/);
  assert.equal(pull(d, 32).state, "closed");
  assert.deepEqual(fusions(d), []);
});

test("develop avancé par GitHub entre le contrôle et la fusion : arbre du merge ≠ arbre testé, sortie 12", () => {
  const { d } = monter(trois.slice(0, 2));
  const autre = d.branche("autre", "origin/develop", { "docs/z.md": "z\n" });
  d.git("switch", "-q", "--detach", "origin/develop");
  d.github({ avantFusion: { branche: "develop", vers: autre } });
  const r = lot(d, 30, 31);
  assert.equal(r.status, 12, sortie(r));
  assert.match(r.stdout, /ARBRE DIFFÉRENT : #32/);
});

test("boucle.sh : les PR « prête » passent en un lot, une seule fusion, puis FILE VIDE", () => {
  const { d } = monter(trois);
  const r = d.lancer(scriptDe("fusionner", "boucle.sh"));
  assert.match(r.stdout, /FILE VIDE/, sortie(r));
  assert.match(r.stdout, /\[lot\] DÉBUT \d\d:\d\d : candidates 30 31 32/);
  assert.match(r.stdout, /\[lot\] sortie=0/);
  for (const n of [30, 31, 32]) assert.match(r.stdout, new RegExp(`\\[#${n}\\] FUSIONNÉE par le lot #33`));
  assert.deepEqual(fusions(d).map((e) => e.route), ["pulls/33/merge"]);
});

test("boucle.sh : lot rouge, puis dichotomie jusqu'à la PR seule ; chaque PR innocente entre par passer.sh, aucune renvoyée", () => {
  const { d } = monter(trois);
  // Rouge sur le seul sommet du lot (la PR 33 qu'il ouvrira) ; vert partout ailleurs.
  d.github({ checks: { "*": { qualite: "SUCCESS" }, "#33": { qualite: "FAILURE" } } });
  const r = d.lancer(scriptDe("fusionner", "boucle.sh"));
  assert.match(r.stdout, /FILE VIDE/, sortie(r));
  assert.match(r.stdout, /LOT ROUGE #33 \(30 31 32\)/);
  assert.match(r.stdout, /classique #30/);
  assert.deepEqual(fusions(d).map((e) => e.route), ["pulls/30/merge", "pulls/31/merge", "pulls/32/merge"]);
  assert.ok(!d.journal().some((e) => e.champs?.["labels[]"] === "fusion-bloquée"), "aucun renvoi");
  assert.equal(pull(d, 33).state, "closed");
});

// ── Un lot survit à l'arrêt du capitaine ────────────────────────────────────────────────────────────────────────
// Lance un script dans son propre groupe de processus : un crochet qui joue `kill -TERM 0` signale tout le passage,
// comme `boucle.sh --arreter`.
const lancerEnGroupe = (d, args, { cwd = d.travail, env = {} } = {}) =>
  new Promise((finir) => {
    const p = spawn("bash", args.map(String), { cwd, env: { ...d.env, ...env }, detached: true, stdio: ["ignore", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    p.stdout.on("data", (x) => (stdout += x));
    p.stderr.on("data", (x) => (stderr += x));
    p.on("close", (status, signal) => finir({ status, signal, stdout, stderr }));
  });
const reprendre = (d, options) => lancerEnGroupe(d, [LOT, "--reprendre"], options);
// Les deux signaux arrivent pendant la même pause : bash sert l'un ou l'autre en premier (143 ou 130).
const SIGNAUX = "trap '' TERM INT; kill -TERM 0; kill -INT 0";
const verrousVivants = (d, n) =>
  (pull(d, n).commentaires ?? []).filter((c, i) => !(pull(d, n).supprimes ?? []).includes(i))
    .map((c) => c.body ?? c).filter((c) => c.includes("<!-- capitaine:passage") && !c.includes("<!-- capitaine:fin -->"));
const distante = (d, branche) => execFileSync("git", ["--git-dir", d.origine, "for-each-ref", "--format=%(objectname)", `refs/heads/${branche}`], { encoding: "utf8" }).trim();
const lots = (d) => d.etat().pulls.filter((p) => p.head.startsWith("lot/"));
const ouvert = (d, n = 32) => {
  assert.notEqual(pull(d, n).state, "closed", `lot #${n} ouvert`);
  assert.ok(distante(d, pull(d, n).head), "sa branche est là");
};
const propre = (d) => {
  assert.equal(d.git("status", "--porcelain"), "");
  assert.equal(d.git("rev-parse", "HEAD"), d.git("rev-parse", "origin/develop"));
  assert.equal(d.git("for-each-ref", "refs/heads/capitaine/"), "", "aucune branche locale de lot");
};
const verte = { "*": { qualite: "SUCCESS" } };
const enCours = { "*": { qualite: "IN_PROGRESS" } };
// Un lot #32 (PR 30 et 31) laissé ouvert : l'instant de la veille est déjà atteint, sa CI est en cours.
function laisserOuvert(prs = trois.slice(0, 2), contrat = CONTRAT, ci = verte) {
  const j = monter(prs, contrat);
  const { d } = j;
  d.github({ checks: enCours });
  d.env.BOUCLE_RENDRE_LA_MAIN = "1";
  const r = lot(d, ...prs.map((p) => p.n));
  assert.equal(r.status, 9, sortie(r));
  delete d.env.BOUCLE_RENDRE_LA_MAIN;
  d.github({ checks: ci });
  return j;
}
const cloneNeuf = (d) => {
  const neuf = join(d.racine, "neuf");
  execFileSync("git", ["clone", "-q", d.origine, neuf], { env: d.env });
  return neuf;
};
// Deux heures après l'arrêt : les verrous du capitaine arrêté sont morts.
const PLUS_TARD = { PASSAGE_HORLOGE_BANC: String(Date.UTC(2026, 10, 17, 14, 0, 0) / 1000) };
const deuxHeuresApres = (d) => d.github({ maintenant: "2026-11-17T14:00:00Z" });

test("TERM puis INT pendant l'attente : la PR du lot et sa branche restent ouvertes, les verrous vivants, le worktree propre ; repris sur un clone neuf, le même lot est fusionné, une seule PR de lot", async () => {
  const { d } = monter(trois.slice(0, 2));
  d.github({ checks: enCours });
  d.aLaPause(3, SIGNAUX);
  const r = await lancerEnGroupe(d, [LOT, 30, 31]);
  assert.ok([130, 143].includes(r.status), sortie(r));
  assert.match(r.stdout, /signal reçu : LOT #32 laissé ouvert/);
  ouvert(d);
  for (const n of [30, 31]) assert.equal(verrousVivants(d, n).length, 1, `verrou de #${n}`);
  propre(d);
  d.aLaPause(0);
  d.github({ checks: verte });
  const s = await reprendre(d, { cwd: cloneNeuf(d) });
  assert.equal(s.status, 0, sortie(s));
  assert.match(s.stdout, /LOT #32 repris : lot\/\d{8}-\d{4}-30, PR 30 31/);
  assert.deepEqual(fusions(d).map((e) => e.route), ["pulls/32/merge"]);
  assert.equal(lots(d).length, 1);
  for (const n of [30, 31]) {
    assert.ok(pull(d, n).merged_at);
    assert.deepEqual(verrousVivants(d, n), [], `verrous de #${n} terminés, ceux d'avant l'arrêt compris`);
  }
});

test("TERM avant l'ouverture de la PR du lot : verrous terminés, aucune branche laissée ; PR créée dont le numéro n'a pas été lu : retrouvée par sa branche, laissée ouverte", async () => {
  const moments = {
    "pendant la construction": (d) => d.outil("pnpm", `cat > /dev/null\n${SIGNAUX}`),
    "la branche poussée, avant la PR": (d) => d.outil("gh", `case "$*" in *"-X POST"*"/pulls "*) ${SIGNAUX}; exit 1 ;; esac\nexec node ${JSON.stringify(scriptDe("sujet", "faux-gh.mjs"))} "$@"`),
  };
  for (const [moment, poser] of Object.entries(moments)) {
    const { d } = monter(trois.slice(0, 2));
    poser(d);
    const r = await lancerEnGroupe(d, [LOT, 30, 31]);
    assert.ok([130, 143].includes(r.status), `${moment} : ${sortie(r)}`);
    assert.deepEqual(lots(d), [], moment);
    assert.equal(distante(d, "lot/"), "", `${moment} : aucune branche de lot`);
    for (const n of [30, 31]) assert.deepEqual(verrousVivants(d, n), [], `${moment} : verrou de #${n}`);
    propre(d);
  }
  const { d } = monter(trois.slice(0, 2));
  const vrai = `node ${JSON.stringify(scriptDe("sujet", "faux-gh.mjs"))} "$@"`;
  d.outil("gh", `case "$*" in *"-X POST"*"/pulls "*) trap '' TERM INT; ${vrai} >/dev/null; kill -TERM 0; exit 1 ;; esac\nexec ${vrai}`);
  const r = await lancerEnGroupe(d, [LOT, 30, 31]);
  assert.ok([130, 143].includes(r.status), sortie(r));
  ouvert(d);
  for (const n of [30, 31]) assert.equal(verrousVivants(d, n).length, 1);
});

test("TERM juste après la fusion du lot : le journal dit le lot fusionné, jamais laissé ouvert ; les verrous sont terminés", async () => {
  const { d } = monter(trois.slice(0, 2));
  d.outil("gh", `case "$*" in *"-X DELETE"*"/issues/30/labels/"*) ${SIGNAUX}; exit 1 ;; esac\nexec node ${JSON.stringify(scriptDe("sujet", "faux-gh.mjs"))} "$@"`);
  const r = await lancerEnGroupe(d, [LOT, 30, 31]);
  assert.ok([130, 143].includes(r.status), sortie(r));
  assert.match(r.stdout, /signal reçu : LOT #32 déjà fusionné/);
  assert.doesNotMatch(r.stdout, /laissé ouvert/);
  assert.equal(fusions(d).length, 1);
  for (const n of [30, 31]) assert.deepEqual(verrousVivants(d, n), []);
});

test("l'instant de la veille atteint : la pause ne le dépasse pas, sortie 9, lot ouvert ; une reprise après une heure lit toutes les 5 min", async () => {
  const { d } = monter(trois.slice(0, 2));
  d.github({ checks: enCours });
  d.env.BOUCLE_RENDRE_LA_MAIN = String(d.heure() + 100000);
  // À la première pause, il reste quelques secondes : l'instant se rapproche par l'horloge.
  d.aLaPause(1, `echo $(( ${d.env.BOUCLE_RENDRE_LA_MAIN} - $(/bin/date +%s) - 12 )) > "${join(d.racine, "decalage")}"`);
  const r = lot(d, 30, 31);
  assert.equal(r.status, 9, sortie(r));
  assert.match(dernier(r), /^\[lot\] LOT #32 EN ATTENTE : reprise au prochain lancement$/);
  assert.equal(d.pauses().length, 2);
  assert.ok(d.pauses()[1] > 0 && d.pauses()[1] <= 12, `pause raccourcie : ${d.pauses()}`);
  ouvert(d);
  for (const n of [30, 31]) assert.equal(verrousVivants(d, n).length, 1);
  propre(d);
  // Plus d'une heure après le commit du lot : la reprise ne revient pas à 30 secondes.
  delete d.env.BOUCLE_RENDRE_LA_MAIN;
  d.aLaPause(0);
  d.oublierLesPauses();
  const branche = distante(d, pull(d, 32).head);
  d.github({ checks: { "*": { qualite: ["IN_PROGRESS", "IN_PROGRESS", "SUCCESS"] } }, lectures: { [branche]: 0 } });
  const s = await reprendre(d);
  assert.equal(s.status, 0, sortie(s));
  assert.deepEqual(d.pauses(), [300]);
});

test("les attentes du début rendent aussi la main : aucun contrôle encore apparu à l'instant de la veille, sortie 9", () => {
  const { d } = monter(trois.slice(0, 2));
  d.github({ checks: {} });
  d.env.BOUCLE_RENDRE_LA_MAIN = String(d.heure() + 40);
  const r = lot(d, 30, 31);
  assert.equal(r.status, 9, sortie(r));
  ouvert(d);
});

test("develop a bougé et l'instant de la veille est passé : sortie 9 avant la mise à jour, aucun push ; repris, le lot est mis à jour et fusionné", async () => {
  const { d } = monter(trois.slice(0, 2));
  const autre = d.branche("autre", "origin/develop", { "docs/z.md": "z\n" });
  d.git("switch", "-q", "--detach", "origin/develop");
  d.github({ checks: { "*": { qualite: ["IN_PROGRESS", "IN_PROGRESS", "SUCCESS"] } }, pendantCi: [{ lectures: 2, branche: "develop", vers: autre }] });
  d.env.BOUCLE_RENDRE_LA_MAIN = String(d.heure() + 100000);
  d.aLaPause(1, `echo $(( ${d.env.BOUCLE_RENDRE_LA_MAIN} - $(/bin/date +%s) + 1 )) > "${join(d.racine, "decalage")}"`);
  const r = lot(d, 30, 31);
  assert.equal(r.status, 9, sortie(r));
  assert.match(r.stdout, /verdicts relus juste avant la fusion/, "la CI était verte");
  assert.doesNotMatch(r.stdout, /mise à jour du lot/);
  ouvert(d);
  assert.match(pull(d, 32).body, new RegExp(`Sommet du lot : \`${distante(d, pull(d, 32).head)}\``), "la branche du lot n'a pas bougé");
  delete d.env.BOUCLE_RENDRE_LA_MAIN;
  d.aLaPause(0);
  const s = await reprendre(d);
  assert.equal(s.status, 0, sortie(s));
  assert.equal(d.developDistant("docs/z.md"), "z");
  assert.equal(fusions(d).length, 1);
});

test("reprise d'un lot rouge pendant l'arrêt : sortie 8 et dichotomie ; aucun lot à reprendre : sortie 7, sans ligne `classique`", async () => {
  const { d } = laisserOuvert(trois, CONTRAT, { "*": { qualite: "FAILURE" } });
  const r = await reprendre(d);
  assert.equal(r.status, 8, sortie(r));
  assert.match(r.stdout, /LOT ROUGE #33 \(30 31 32\)/);
  assert.equal(pull(d, 33).state, "closed");
  assert.equal(suspectes(d), "taille 1\n30 31 32\n");
  for (const n of [30, 31, 32]) assert.deepEqual(verrousVivants(d, n), []);
  const s = await reprendre(d);
  assert.equal(s.status, 7, sortie(s));
  assert.doesNotMatch(sortie(s), /classique/);
});

test("un lot de suspectes repris vert : `lot-suspects` divisé comme sans arrêt ; sur une machine neuve, un lot ordinaire", async () => {
  const quatre = [...trois, { n: 33, tete: "feat/e", fichiers: { "docs/e.md": "e\n" } }];
  for (const machineNeuve of [false, true]) {
    const { d } = monter(quatre, { ...CONTRAT, lots: { taille: 4 } });
    writeFileSync(join(d.travail, ".git", "lot-suspects"), "taille 2\n30 31 32 33\n");
    d.github({ checks: enCours });
    d.env.BOUCLE_RENDRE_LA_MAIN = "1";
    assert.equal(lot(d, 30, 31, 32, 33).status, 9);
    delete d.env.BOUCLE_RENDRE_LA_MAIN;
    d.github({ checks: verte });
    if (machineNeuve) rmSync(join(d.travail, ".git", "lot-suspects"));
    const r = await reprendre(d);
    assert.equal(r.status, 0, sortie(r));
    assert.match(r.stdout, /PR 30 31$/m);
    if (machineNeuve) assert.ok(!existsSync(join(d.travail, ".git", "lot-suspects")), "aucune suspecte notée");
    else assert.equal(suspectes(d), "taille 1\n32 33\n");
  }
});

test("une PR changée pendant l'arrêt : lot fermé, sortie 5, rien n'entre, verrous terminés", async () => {
  const changements = {
    "label fusion-bloquée": (d) => pousserEtat(d, 31, { labels: ["à-fusionner", "fusion-bloquée"] }),
    "sommet changé": (d) => {
      d.branche("feat/b", "origin/feat/b", { "docs/b.md": "b2\n" });
      d.git("switch", "-q", "--detach", "origin/develop");
    },
  };
  for (const [raison, changer] of Object.entries(changements)) {
    const { d } = laisserOuvert();
    changer(d);
    const r = await reprendre(d);
    assert.equal(r.status, 5, sortie(r));
    assert.ok(dernier(r).includes(`#31 a changé pendant l'arrêt du capitaine (${raison})`), dernier(r));
    assert.equal(pull(d, 32).state, "closed");
    assert.deepEqual(fusions(d), []);
    for (const n of [30, 31]) assert.deepEqual(verrousVivants(d, n), []);
  }
});
function pousserEtat(d, n, plus) {
  d.github({ pulls: d.etat().pulls.map((p) => (p.number === n ? { ...p, ...plus } : p)) });
}

test("lot d'un autre capitaine : vivant, ni repris ni fermé ; ses verrous morts, repris ; relevé, il revient et trouve le verrou du successeur : rien n'est fermé", async () => {
  const { d } = laisserOuvert();
  const autre = { CAPITAINE_ID: "successeur" };
  const avant = d.journal().length;
  const r = await reprendre(d, { env: autre });
  assert.equal(r.status, 7, sortie(r));
  assert.match(r.stdout, /LOT #32 tenu par un autre capitaine \(#30, capitaine capitaine-banc\) : ni repris ni fermé/);
  assert.equal(d.journal().length, avant, "rien d'écrit sur GitHub");
  ouvert(d);
  // Deux heures plus tard, le successeur le reprend, puis s'arrête à son tour.
  deuxHeuresApres(d);
  d.github({ checks: enCours });
  const s = await reprendre(d, { cwd: cloneNeuf(d), env: { ...autre, ...PLUS_TARD, BOUCLE_RENDRE_LA_MAIN: "1" } });
  assert.equal(s.status, 9, sortie(s));
  assert.match(pull(d, 32).body, /^<!-- lot-capitaine successeur -->\n/);
  // Le capitaine relevé revient, même si la marque le nomme encore (corps d'avant la reprise).
  d.github({ checks: verte });
  for (const body of [pull(d, 32).body, pull(d, 32).body.replace("successeur", "capitaine-banc")]) {
    pousserEtat(d, 32, { body });
    const t = await reprendre(d, { env: PLUS_TARD });
    assert.equal(t.status, 7, sortie(t));
    ouvert(d);
    for (const n of [30, 31]) assert.ok(verrousVivants(d, n).length > 0 && verrousVivants(d, n).every((c) => c.includes("capitaine:passage successeur")), `seul le successeur tient #${n}`);
  }
  pousserEtat(d, 32, { body: pull(d, 32).body.replace("lot-capitaine capitaine-banc", "lot-capitaine successeur") });
  const u = await reprendre(d, { env: { ...autre, ...PLUS_TARD } });
  assert.equal(u.status, 0, sortie(u));
  assert.equal(lots(d).length, 1);
});

test("deux capitaines tentent la même reprise à la même seconde : un seul la mène, le lot reste ouvert", async () => {
  const { d } = laisserOuvert();
  deuxHeuresApres(d);
  const epoch = PLUS_TARD.PASSAGE_HORLOGE_BANC;
  d.github({ concurrent: { body: `Passage.\n<!-- capitaine:passage rival ${epoch} -->`, created_at: "2026-11-17T14:00:00Z" } });
  const r = await reprendre(d, { cwd: cloneNeuf(d), env: { ...PLUS_TARD, CAPITAINE_ID: "successeur" } });
  assert.equal(r.status, 7, sortie(r));
  ouvert(d);
  for (const n of [30, 31]) assert.ok(!verrousVivants(d, n).some((c) => c.includes("passage successeur")), "ses verrous sont lâchés");
  const s = await reprendre(d, { env: { ...PLUS_TARD, CAPITAINE_ID: "rival" } });
  assert.equal(s.status, 0, sortie(s));
  assert.equal(fusions(d).length, 1);
});

test("marque écrite par un compte extérieur, tête d'une fourche, ou PR `lot/…` sans marque : ignorées", async () => {
  const { d } = laisserOuvert();
  const { body } = pull(d, 32);
  for (const plus of [{ association: "CONTRIBUTOR" }, { fourche: "ailleurs/jouet" }, { body: "sans marque" }, { body: `x\n${body}` }]) {
    pousserEtat(d, 32, { association: undefined, fourche: undefined, body, ...plus });
    const r = await reprendre(d);
    assert.equal(r.status, 7, `${JSON.stringify(plus).slice(0, 60)} ${sortie(r)}`);
    ouvert(d);
  }
});

test("une liste de lot mal formée : lot fermé, sortie 5, verrous terminés", async () => {
  const { d } = laisserOuvert();
  pousserEtat(d, 32, { body: pull(d, 32).body.replace(/^(- .*\(#31\) — `[0-9a-f]{39}).`$/m, "$1") });
  const r = await reprendre(d);
  assert.equal(r.status, 5, sortie(r));
  assert.match(dernier(r), /la liste des PR du lot #32 est mal formée/);
  assert.equal(pull(d, 32).state, "closed");
  for (const n of [30, 31]) assert.deepEqual(verrousVivants(d, n), []);
});

// `origin` ne répond plus aux commandes git qui commencent par `<debut>`, tant que le fichier `coupure` existe : rend la
// commande (sh) qui le pose.
function coupureDOrigin(d, debut) {
  const git = execFileSync("which", ["git"], { encoding: "utf8" }).trim();
  const f = join(d.racine, "coupure");
  d.outil("git", `case "$*" in "${debut}"*) [ ! -f "${f}" ] || exit 128 ;; esac\nexec ${git} "$@"`);
  return `: > "${f}"`;
}
test("GitHub ou origin illisible après l'ouverture de la PR du lot, moment par moment : sortie 5, lot ouvert, verrous vivants, puis repris et fusionné", async () => {
  const panne = (route) => (d) => surLEtat(d, `e.pannes=[{route:'${route}'}]`);
  const moments = {
    "pendant l'attente": [panne("check-runs"), /GitHub illisible pendant l'attente de la CI du lot #32/],
    "au sommet du lot relu": [panne("^pulls/32$"), /GitHub illisible à la relecture du sommet du lot #32/],
    "au second contrôle": [panne("^pulls/31$"), /GitHub illisible à la relecture de #31/],
    "à l'éligibilité": [panne("^issues/30/comments"), /GitHub ou origin illisible à l'éligibilité de #30/],
    "à la fusion": [(d) => surLEtat(d, "e.pulls.find((p)=>p.number===32).refusFusion='gh: Bad Gateway (HTTP 502)'"), /GitHub en panne à la fusion du lot #32/],
    "origin avant la fusion": [
      (d) => {
        const git = execFileSync("which", ["git"], { encoding: "utf8" }).trim();
        // Les `fetch` que joue l'éligibilité passent : elle a son propre moment, juste après.
        d.outil("git", `case "$*" in "fetch -q origin +refs/heads/develop:refs/remotes/origin/develop") if [ -f "${join(d.racine, "coupure")}" ] && ! ps -o args= -p "$PPID" | grep -q eligibilite; then exit 128; fi ;; esac\nexec ${git} "$@"`);
        return `: > "${join(d.racine, "coupure")}"`;
      },
      /origin illisible avant la fusion du lot #32/,
    ],
    "origin à l'éligibilité": [(d) => coupureDOrigin(d, "fetch -q origin develop feat/"), /GitHub ou origin illisible à l'éligibilité de #30/],
  };
  await Promise.all(Object.entries(moments).map(async ([moment, [poser, motif]]) => {
    const { d } = monter(trois.slice(0, 2));
    d.github({ checks: { "*": { qualite: ["IN_PROGRESS", "IN_PROGRESS", "SUCCESS"] } } });
    d.aLaPause(1, poser(d));
    const r = await lancerEnGroupe(d, [LOT, 30, 31]);
    assert.equal(r.status, 5, `${moment} : ${sortie(r)}`);
    assert.match(dernier(r), motif, moment);
    ouvert(d);
    for (const n of [30, 31]) assert.equal(verrousVivants(d, n).length, 1, `${moment} : verrou de #${n}`);
    propre(d);
    rmSync(join(d.racine, "coupure"), { force: true });
    d.aLaPause(0);
    pousserEtat(d, 32, { refusFusion: undefined });
    const s = await reprendre(d);
    assert.equal(s.status, 0, `${moment} : ${sortie(s)}`);
    assert.equal(lots(d).length, 1, moment);
  }));
});

test("GitHub illisible pendant la reprise, moment par moment : lot ouvert, verrous vivants, puis fusionné ; une fusion faite dont la réponse s'est perdue n'est pas refaite", async () => {
  const moments = { "liste des lots": "^pulls\\?state=open&base", "verrou du passage": "^issues/31/comments", "PR du lot relue": "^pulls/32$", "une PR prise": "^pulls/31$" };
  const { d } = laisserOuvert();
  for (const [moment, route] of Object.entries(moments)) {
    d.github({ pannes: [{ route }] });
    const r = await reprendre(d);
    assert.equal(r.status, 5, `${moment} : ${sortie(r)}`);
    ouvert(d);
    for (const n of [30, 31]) assert.ok(verrousVivants(d, n).length > 0, `${moment} : verrou de #${n}`);
    propre(d);
  }
  for (const debut of ["fetch -q origin +refs/heads/develop:", "ls-remote origin refs/heads/lot/", "fetch -q origin +refs/heads/lot/"]) {
    execFileSync("sh", ["-c", coupureDOrigin(d, debut)]);
    const r = await reprendre(d);
    rmSync(join(d.racine, "coupure"));
    rmSync(join(d.racine, "bin", "git"));
    assert.equal(r.status, 5, `${debut} : ${sortie(r)}`);
    assert.match(dernier(r), /origin illisible/, debut);
    ouvert(d);
    for (const n of [30, 31]) assert.equal(verrousVivants(d, n).length, 1, `${debut} : un seul verrou sur #${n}, celui d'avant l'arrêt`);
  }
  const vrai = `node ${JSON.stringify(scriptDe("sujet", "faux-gh.mjs"))} "$@"`;
  d.outil("gh", `case "$*" in *"/merge "*) ${vrai} >/dev/null; echo "gh: Bad Gateway (HTTP 502)" >&2; exit 1 ;; esac\nexec ${vrai}`);
  const r = await reprendre(d);
  assert.equal(r.status, 0, sortie(r));
  assert.match(r.stdout, /LOT FUSIONNÉ #32/);
  assert.equal(fusions(d).length, 1);
});

test("un lot mis à jour avec develop, puis repris : fusionné ; arrêté entre le push et l'écriture du sommet, la mise à jour est recalculée à l'identique, index compris", async () => {
  const deux = [{ n: 30, tete: "feat/a", fichiers: { "docs/adr/ADR_1.md": "a\n" } }, trois[1]];
  for (const coupe of [false, true]) {
    const { d } = laisserOuvert(deux);
    // Deux formes de mise à jour : le conflit d'index résolu dans la fusion, ou l'index régénéré par un commit de plus.
    const index = coupe ? {} : { "docs/adr/README.md": "- ADR_9.md\n" };
    const autre = d.branche("autre", "origin/develop", { "docs/adr/ADR_9.md": "z\n", ...index });
    d.git("push", "-q", "origin", `${autre}:refs/heads/develop`);
    d.git("switch", "-q", "--detach", "origin/develop");
    const vrai = `node ${JSON.stringify(scriptDe("sujet", "faux-gh.mjs"))} "$@"`;
    // Le corps n'est réécrit qu'à la reprise (premier PATCH) ; celui de la mise à jour échoue.
    if (coupe) d.outil("gh", `case "$*" in *"-X PATCH"*"/pulls/32 -f body"*) echo x >> "${join(d.racine, "corps")}"; [ "$(grep -c . "${join(d.racine, "corps")}")" != 2 ] || { echo "gh: HTTP 502" >&2; exit 1; } ;; esac\nexec ${vrai}`);
    const avant = distante(d, pull(d, 32).head);
    let r;
    if (coupe) {
      r = await reprendre(d);
      assert.equal(r.status, 5, sortie(r));
      assert.match(dernier(r), /GitHub refuse la réécriture du corps du lot #32/);
      assert.match(pull(d, 32).body, new RegExp(`Sommet du lot : \`${avant}\``), "le corps porte l'ancien sommet");
    } else {
      // Vert, develop a bougé : mise à jour poussée ; puis sa CI est en cours à l'instant de la veille.
      d.github({ checks: { [avant]: { qualite: "SUCCESS" }, "*": { qualite: "IN_PROGRESS" } } });
      d.env.BOUCLE_RENDRE_LA_MAIN = String(d.heure() + 3000);
      d.aLaPause(1, `echo 100000 > "${join(d.racine, "decalage")}"`);
      r = await reprendre(d);
      assert.equal(r.status, 9, sortie(r));
      delete d.env.BOUCLE_RENDRE_LA_MAIN;
      d.aLaPause(0);
      d.github({ checks: verte });
    }
    assert.match(r.stdout, /mise à jour du lot \(1 sur 2\)/);
    assert.notEqual(distante(d, pull(d, 32).head), avant, "mise à jour poussée");
    ouvert(d);
    if (coupe) {
      // Une panne de cette machine pendant le calcul n'est pas une tête étrangère.
      execFileSync("sh", ["-c", coupureDOrigin(d, `switch -q --detach ${avant}`)]);
      const panne = await reprendre(d);
      rmSync(join(d.racine, "bin", "git"));
      assert.equal(panne.status, 5, sortie(panne));
      assert.match(dernier(panne), /non recalculée sur cette machine/);
      ouvert(d);
    }
    const s = await reprendre(d);
    assert.equal(s.status, 0, sortie(s));
    assert[coupe ? "match" : "doesNotMatch"](s.stdout, /recalculée à l'identique/);
    assert.equal(d.developDistant("docs/adr/README.md"), "- ADR_1.md\n- ADR_9.md");
    assert.equal(lots(d).length, 1);
  }
});

test("une tête étrangère sur `lot/…` pendant l'arrêt (un commit de plus, ou une fusion de develop dont l'arbre est changé) : lot fermé, rien n'entre", async () => {
  for (const forme of ["commit", "fusion"]) {
    const { d } = laisserOuvert();
    const { head } = pull(d, 32);
    if (forme === "fusion") {
      const autre = d.branche("autre", "origin/develop", { "docs/z.md": "z\n" });
      d.git("push", "-q", "origin", `${autre}:refs/heads/develop`);
    }
    d.git("fetch", "-q", "origin");
    d.git("switch", "-q", "--detach", `origin/${head}`);
    if (forme === "fusion") d.git("merge", "-q", "--no-commit", "--no-ff", "origin/develop");
    d.ecrire("docs/intrus.md", "x\n");
    d.commit("feat: intrus");
    d.git("push", "-q", "origin", `HEAD:refs/heads/${head}`);
    d.git("switch", "-q", "--detach", "origin/develop");
    const r = await reprendre(d);
    assert.equal(r.status, 5, `${forme} : ${sortie(r)}`);
    assert.match(dernier(r), /n'est pas celle que le capitaine a poussée/);
    assert.equal(pull(d, 32).state, "closed");
    assert.deepEqual(fusions(d), []);
    propre(d);
  }
});

test("--abandonner : lot fermé, motif écrit, verrous terminés ; refusé si la boucle tourne, si un autre capitaine tient le lot, ou si la PR n'est pas un lot", async () => {
  const { d } = laisserOuvert();
  const abandonner = (n, motif, env = {}) => lancerEnGroupe(d, [LOT, "--abandonner", n, ...(motif === undefined ? [] : [motif])], { env });
  assert.equal((await abandonner(32)).status, 64, "sans motif");
  assert.equal((await abandonner(30, "x")).status, 64, "pas un lot");
  const verrou = spawn("flock", [join(d.travail, ".git", "boucle.verrou"), "/bin/sh", "-c", "echo pris; exec /bin/sleep 30"], { stdio: ["ignore", "pipe", "ignore"], detached: true });
  await new Promise((pris) => verrou.stdout.once("data", pris));
  const occupee = await abandonner(32, "x");
  process.kill(-verrou.pid, "SIGKILL");
  await new Promise((fini) => verrou.once("close", fini));
  assert.equal(occupee.status, 64, sortie(occupee));
  assert.match(dernier(occupee), /la boucle tourne/);
  const tenu = await abandonner(32, "x", { CAPITAINE_ID: "successeur" });
  assert.equal(tenu.status, 64, sortie(tenu));
  assert.match(dernier(tenu), /tenu par un autre capitaine/);
  ouvert(d);
  const branche = pull(d, 32).head;
  const r = await abandonner(32, "la CI ne conclut pas");
  assert.equal(r.status, 0, sortie(r));
  assert.match(dernier(r), /LOT #32 ABANDONNÉ : la CI ne conclut pas/);
  assert.equal(pull(d, 32).state, "closed");
  assert.equal(distante(d, branche), "");
  assert.match(pull(d, 32).commentaires.at(-1), /abandonné par le capitaine, la CI ne conclut pas/);
  for (const n of [30, 31]) {
    assert.deepEqual(verrousVivants(d, n), []);
    assert.ok(pull(d, n).labels.includes("à-fusionner"));
  }
});

test("boucle.sh : au démarrage, elle garde le verrou d'une PR d'un lot ouvert qui a un témoin, et reprend le lot même sans la clé `lots`", async () => {
  const { d } = laisserOuvert();
  assert.ok(existsSync(join(d.travail, ".git", "capitaine-passages", "30")), "le témoin de l'arrêt");
  d.git("switch", "-q", "--detach", "origin/develop");
  d.ecrire(".claude/chaine.json", JSON.stringify({ ...CONTRAT, lots: undefined }));
  d.commit("chore: sans lots");
  d.git("push", "-q", "origin", "HEAD:develop");
  const avant = d.journal().length;
  const r = await lancerEnGroupe(d, [scriptDe("fusionner", "boucle.sh")]);
  assert.match(r.stdout, /FILE VIDE/, sortie(r));
  assert.match(r.stdout, /\[#30\] passage interrompu : prise dans le lot #32, encore ouvert ; verrou gardé/);
  assert.match(r.stdout, /LOT FUSIONNÉ #32/);
  assert.deepEqual(fusions(d).map((e) => e.route), ["pulls/32/merge"]);
  // La première écriture après le démarrage rafraîchit le verrou d'avant l'arrêt : ni terminé, ni doublé.
  const premiere = d.journal().slice(avant).find((e) => /capitaine:passage/.test(e.champs?.body ?? ""));
  assert.equal(premiere.methode, "PATCH");
  assert.doesNotMatch(premiere.champs.body, /capitaine:fin/);
  assert.ok(!d.journal().slice(avant).some((e) => e.methode === "POST" && /capitaine:passage/.test(e.champs?.body ?? "")), "aucun verrou neuf");
});

test("boucle.sh : l'instant de la veille atteint pendant un lot, la boucle finit en sortie 0 comme à l'échéance, le lot reste ouvert ; une panne met en pause, puis le lot est repris", async () => {
  const { d } = monter(trois.slice(0, 2));
  // Rien que sur le lot : une PR « CI en cours » ne se propose pas.
  d.github({ checks: { "*": { qualite: "SUCCESS" }, "#32": { qualite: "IN_PROGRESS" } } });
  const r = await lancerEnGroupe(d, [scriptDe("fusionner", "boucle.sh")], { env: { BOUCLE_RENDRE_LA_MAIN: "1" } });
  assert.equal(r.status, 0, sortie(r));
  assert.match(r.stdout, /\[lot\] sortie=9/);
  assert.match(r.stdout, /ÉCHÉANCE/);
  assert.doesNotMatch(r.stdout, /FILE VIDE/);
  ouvert(d);
  d.github({ checks: { "*": { qualite: "SUCCESS" }, "#32": { qualite: ["IN_PROGRESS", "IN_PROGRESS", "SUCCESS"] } }, lectures: {} });
  d.oublierLesPauses();
  d.aLaPause(1, surLEtat(d, "e.pannes=[{route:'check-runs'}]"));
  const s = await lancerEnGroupe(d, [scriptDe("fusionner", "boucle.sh")]);
  assert.equal(s.status, 0, sortie(s));
  assert.match(s.stdout, /\[lot\] PAUSE .*lot laissé ouvert, reprise/);
  assert.match(s.stdout, /LOT FUSIONNÉ #32/);
  assert.match(s.stdout, /FILE VIDE/);
  assert.equal(lots(d).length, 1);
});

// ── Un lot repris ne contient que ses PR : le corps de sa PR et sa branche se modifient avec l'écriture sur le dépôt ──────
const pnpmJoues = (d) => (existsSync(join(d.racine, "faux-gh", "pnpm.log")) ? readFileSync(join(d.racine, "faux-gh", "pnpm.log"), "utf8") : "");
// Récrit la branche du lot par `ecrire(p)`, joué sur son sommet détaché, et le corps pour qu'il annonce ce nouveau sommet.
const falsifier = (d, ecrire, corps = (b) => b) => {
  const p = lots(d)[0];
  d.git("fetch", "-q", "origin");
  d.git("switch", "-q", "--detach", `origin/${p.head}`);
  const avant = d.git("rev-parse", "HEAD");
  ecrire(p);
  const apres = d.git("rev-parse", "HEAD");
  d.git("push", "-q", "--force", "origin", `HEAD:refs/heads/${p.head}`);
  d.git("switch", "-q", "--detach", "origin/develop");
  pousserEtat(d, p.number, { body: corps(p.body).replaceAll(avant, apres) });
};
const intrus = (d) => (d.ecrire("scripts/intrus.sh", "echo intrus\n"), d.git("add", "-A"));
test("un lot repris dont la branche et le corps ont été récrits (commit de plus, fusion d'une PR à l'arbre altéré, branche étrangère, PR retirée de la liste) : lot fermé, rien n'entre, rien du lot n'est exécuté", async () => {
  const formes = {
    "un commit de plus": (d) => falsifier(d, () => (intrus(d), d.git("commit", "-q", "-m", "docs: régénère les index du lot"))),
    "la fusion d'une PR à l'arbre altéré": (d, shas) => falsifier(d, () => {
      d.git("reset", "-q", "--hard", d.git("log", "--first-parent", "--format=%H", "--merges", "-n", "1") + "^1");
      d.git("merge", "-q", "--no-commit", "--no-ff", shas[32]);
      intrus(d);
      d.git("commit", "-q", "--no-edit");
    }),
    "la fusion d'une branche étrangère": (d) => {
      const etrangere = d.branche("etrangere", "origin/develop", { "scripts/intrus.sh": "echo intrus\n" });
      falsifier(d, () => d.git("merge", "-q", "--no-edit", etrangere));
    },
    "une fusion de develop à l'arbre altéré": (d) => {
      const autre = d.branche("autre", "origin/develop", { "docs/z.md": "z\n" });
      d.git("push", "-q", "origin", `${autre}:refs/heads/develop`);
      falsifier(d, () => (d.git("merge", "-q", "--no-commit", "--no-ff", autre), intrus(d), d.git("commit", "-q", "--no-edit")));
    },
    // 32 change un fichier que develop a changé depuis : le commit porte l'arbre en conflit tel quel, marques comprises.
    "un conflit hors index laissé dans une fusion": (d) => {
      const autre = d.branche("autre", "origin/develop", { "docs/c.md": "autre\n" });
      d.git("push", "-q", "origin", `${autre}:refs/heads/develop`);
      falsifier(d, () => {
        const p1 = d.git("rev-parse", "HEAD");
        let arbre;
        try { d.git("merge-tree", "--write-tree", "--no-messages", p1, autre); } catch (e) { arbre = String(e.stdout).split("\n")[0]; }
        d.git("reset", "-q", "--hard", d.git("commit-tree", arbre, "-p", p1, "-p", autre, "-m", "Merge develop"));
      });
    },
    // 31, repoussée depuis la tête de 30, l'annule : son diff contre develop ne montre que `docs/b.md`.
    "une PR qui en annule une autre, partie de sa tête": (d, shas) => {
      const ancien = shas[31];
      falsifier(d, (p) => {
        d.git("switch", "-q", "--detach", shas[30]);
        d.git("revert", "--no-edit", shas[30]);
        d.ecrire("docs/b.md", "b\n");
        d.commit("docs: b");
        const b = d.git("rev-parse", "HEAD");
        d.git("push", "-q", "--force", "origin", "HEAD:refs/heads/feat/b");
        assert.equal(d.git("diff", "--name-only", "origin/develop", "HEAD"), "docs/b.md");
        d.git("switch", "-q", "--detach", "origin/develop");
        for (const sha of [shas[30], b, shas[32]]) d.git("merge", "-q", "--no-ff", "--no-edit", sha);
        pousserEtat(d, 31, { commentaires: valide(b) });
        shas[31] = b;
      }, (b) => b.replaceAll(ancien, shas[31]));
    },
    "la dernière PR retirée de la liste": (d) => falsifier(d, () => {}, (b) => b.replace(/^- .*\(#32\).*\n/m, "")),
    "la première PR retirée de la liste": (d) => falsifier(d, () => {}, (b) => b.replace(/^- .*\(#30\).*\n/m, "")),
  };
  for (const [forme, attaque] of Object.entries(formes)) {
    const { d, shas } = laisserOuvert(trois);
    attaque(d, shas);
    d.git("fetch", "-q", "origin");
    const develop = d.git("rev-parse", "origin/develop");
    const avant = pnpmJoues(d);
    const r = await reprendre(d);
    assert.equal(r.status, 5, `${forme} : ${sortie(r)}`);
    assert.match(dernier(r), /le lot porte un commit que le capitaine n'a pas écrit \([0-9a-f]{7}\) : lot dissous/, forme);
    assert.equal(pull(d, 33).state, "closed", forme);
    assert.deepEqual(fusions(d), [], forme);
    assert.equal(execFileSync("git", ["--git-dir", d.origine, "rev-parse", "develop"], { encoding: "utf8" }).trim(), develop, forme);
    assert.equal(pnpmJoues(d), avant, `${forme} : aucune dépendance installée`);
    propre(d);
  }
});

test("git en panne pendant le contrôle des commits d'un lot repris : lot laissé ouvert, sortie 5, puis repris et fusionné", async () => {
  const { d } = laisserOuvert(trois);
  const git = execFileSync("sh", ["-c", "command -v git"], { encoding: "utf8" }).trim();
  for (const commande of ["merge-tree", "log --first-parent --format=%H %P"]) {
    d.outil("git", `case "$*" in *"${commande}"*) exit 128 ;; esac\nexec ${git} "$@"`);
    const r = await reprendre(d);
    rmSync(join(d.racine, "bin", "git"));
    assert.equal(r.status, 5, `${commande} : ${sortie(r)}`);
    assert.match(dernier(r), /non recalculés sur cette machine \(git en échec\) : lot laissé ouvert, reprise/, commande);
    ouvert(d, 33);
  }
  const s = await reprendre(d);
  assert.equal(s.status, 0, sortie(s));
  assert.equal(lots(d).length, 1);
});

test("un lot sain n'est jamais fermé par le contrôle de ses commits : seize PR dont les index se heurtent, repris sur un clone superficiel ; deux mises à jour avec develop, un arrêt après chacune", async () => {
  const seize = Array.from({ length: 16 }, (_, i) => ({
    n: 30 + i, tete: `feat/p${i}`, fichiers: { [`docs/adr/ADR_${i + 10}.md`]: `${i}\n`, "docs/adr/README.md": `- ADR_${i + 10}.md\n` },
  }));
  const { d } = laisserOuvert(seize, { ...CONTRAT, lots: { taille: 16 } });
  const court = join(d.racine, "court");
  execFileSync("git", ["clone", "-q", "--depth", "1", "--no-single-branch", `file://${d.origine}`, court], { env: d.env });
  const r = await reprendre(d, { cwd: court });
  assert.equal(r.status, 0, sortie(r));
  assert.equal(fusions(d).length, 1);
  assert.equal(lots(d).length, 1);

  const { d: e } = laisserOuvert(trois);
  for (const [k, fichiers] of [[1, { "docs/y.md": "y\n" }], [2, { "docs/adr/ADR_9.md": "z\n" }]]) {
    e.git("fetch", "-q", "origin");
    const autre = e.branche(`autre${k}`, "origin/develop", fichiers);
    e.git("push", "-q", "origin", `${autre}:refs/heads/develop`);
    e.git("switch", "-q", "--detach", "origin/develop");
    e.github({ checks: { [distante(e, pull(e, 33).head)]: { qualite: "SUCCESS" }, "*": { qualite: "IN_PROGRESS" } } });
    e.oublierLesPauses();
    e.env.BOUCLE_RENDRE_LA_MAIN = String(e.heure() + 3000);
    e.aLaPause(1, `echo ${k * 100000} > "${join(e.racine, "decalage")}"`);
    const u = await reprendre(e);
    assert.equal(u.status, 9, `mise à jour ${k} : ${sortie(u)}`);
    assert.match(u.stdout, /mise à jour du lot poussée/);
    ouvert(e, 33);
  }
  delete e.env.BOUCLE_RENDRE_LA_MAIN;
  e.aLaPause(0);
  e.github({ checks: verte });
  const s = await reprendre(e);
  assert.equal(s.status, 0, sortie(s));
  assert.equal(lots(e).length, 1);
});

test("un hook git qui change le contenu d'une PR à sa fusion dans le lot : elle attend le lot suivant, le lot reste recalculable", () => {
  const adr = (n) => ({ [`docs/adr/ADR_${n}.md`]: `${n}\n`, "docs/adr/README.md": `- ADR_${n}.md\n` });
  const { d } = monter([{ ...trois[0], fichiers: adr(1) }, { ...trois[1], fichiers: { ...trois[1].fichiers, ...adr(2) } }, trois[2]]);
  const hook = join(d.travail, ".git", "hooks", "pre-commit");
  mkdirSync(join(d.travail, ".git", "hooks"), { recursive: true });
  writeFileSync(hook, "#!/bin/sh\n[ -f .git/MERGE_HEAD ] && [ -f docs/b.md ] || exit 0\necho reformaté >> docs/b.md\ngit add docs/b.md\n");
  chmodSync(hook, 0o755);
  const r = lot(d, 30, 31, 32);
  assert.equal(r.status, 0, sortie(r));
  assert.match(r.stdout, /#31 .*un hook git a changé son contenu à la fusion/);
  assert.match(r.stdout, /LOT #33 ouvert : .*PR 30 32,/);
});

test("un lot repris dont une PR n'a aucun verdict, ou ne vise plus develop : lot fermé avant toute exécution ; origin illisible à l'éligibilité : laissé ouvert", async () => {
  for (const [forme, change, motif] of [
    ["sans verdict", (d) => pousserEtat(d, 32, { commentaires: [] }), /#32 n'est pas éligible à la reprise du lot \(sortie 4/],
    ["reciblée", (d) => pousserEtat(d, 32, { base: "sujet/x" }), /#32 a changé .*\(base hors develop\)/],
  ]) {
    const { d } = laisserOuvert(trois);
    change(d);
    const avant = pnpmJoues(d);
    const r = await reprendre(d);
    assert.equal(r.status, 5, `${forme} : ${sortie(r)}`);
    assert.match(dernier(r), motif);
    assert.equal(pull(d, 33).state, "closed", forme);
    assert.equal(pnpmJoues(d), avant, `${forme} : aucune dépendance installée`);
    propre(d);
  }
  const { d } = laisserOuvert(trois);
  const avant = pnpmJoues(d);
  execFileSync("sh", ["-c", coupureDOrigin(d, "fetch -q origin develop feat/")]);
  const r = await reprendre(d);
  rmSync(join(d.racine, "bin", "git"));
  assert.equal(r.status, 5, sortie(r));
  assert.match(dernier(r), /origin illisible à l'éligibilité de #30 : lot #33 laissé ouvert/);
  assert.equal(pnpmJoues(d), avant);
  ouvert(d, 33);
  assert.equal((await reprendre(d)).status, 0);
});

test("une PR dont un hook git change le contenu à la fusion n'attend pas sans fin : première de la file, elle passe seule", () => {
  const index = (n) => ({ [`docs/adr/ADR_${n}.md`]: `${n}\n`, "docs/adr/README.md": `- ADR_${n}.md\n` });
  const { d } = monter([{ ...trois[1], fichiers: { ...trois[1].fichiers, ...index(2) } }, trois[2]]);
  const autre = d.branche("autre", "origin/develop", index(9));
  d.git("push", "-q", "origin", `${autre}:refs/heads/develop`);
  d.git("switch", "-q", "--detach", "origin/develop");
  mkdirSync(join(d.travail, ".git", "hooks"), { recursive: true });
  const hook = join(d.travail, ".git", "hooks", "pre-commit");
  writeFileSync(hook, "#!/bin/sh\n[ -f .git/MERGE_HEAD ] && [ -f docs/b.md ] || exit 0\necho reformaté >> docs/b.md\ngit add docs/b.md\n");
  chmodSync(hook, 0o755);
  const r = lot(d, 31, 32);
  assert.equal(r.status, 7, sortie(r));
  assert.match(dernier(r), /#31 n'entre pas dans un lot \(un hook git a changé son contenu à la fusion\) : classique #31/);
  assert.equal(d.git("status", "--porcelain"), "");
});
