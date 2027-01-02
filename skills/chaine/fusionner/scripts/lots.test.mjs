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
const { brancheAuCommitRecu, brancheOrpheline, brancheQuiAnnule, depotJouet, script: scriptDe } = await import(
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
// `prealable(d)` : ce que develop porte de plus, écrit avant le départ des PR. Un fichier à `null` est supprimé par la PR.
function monter(prs, contrat = CONTRAT, autres = {}, prealable = () => {}) {
  const d = depotJouet();
  poserHorloge(d);
  d.publierChaine();
  // Les calculs du régime 8, que la boucle copie d'origin/develop avec le reste de la chaîne.
  for (const [skill, nom] of CALCULS) d.ecrire(`scripts/chaine/${nom}`, readFileSync(scriptDe(skill, nom), "utf8"));
  d.ecrire(".claude/chaine.json", `${JSON.stringify(contrat, null, 2)}\n`);
  prealable(d);
  d.commit("chore: contrat");
  d.git("push", "-q", "origin", "HEAD:develop");
  d.git("fetch", "-q", "origin");
  const pulls = [];
  const shas = {};
  for (const { n, tete, fichiers, fil = valide, titre = `docs(${tete}): ${tete}`, plus = {} } of prs) {
    let sha = d.branche(tete, "origin/develop", Object.fromEntries(Object.entries(fichiers).filter(([, v]) => v !== null)));
    const retires = Object.keys(fichiers).filter((f) => fichiers[f] === null);
    if (retires.length) {
      d.git("rm", "-q", ...retires);
      d.git("commit", "-q", "-m", `feat: ${tete}, retrait`);
      d.git("push", "-q", "origin", `HEAD:refs/heads/${tete}`);
      d.git("fetch", "-q", "origin");
      sha = d.git("rev-parse", "HEAD");
    }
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

test("un lot mis à jour avec develop, puis repris : fusionné ; arrêté entre le push et l'écriture du sommet, la mise à jour est recalculée à l'identique, index régénérés exceptés", async () => {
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
      execFileSync("sh", ["-c", coupureDOrigin(d, 'rev-list --parents')]);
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

// ── Un lot ne contient que ses PR : le corps de sa PR et sa branche se modifient avec l'écriture sur le dépôt ───────
const VRAI_GIT = execFileSync("sh", ["-c", "command -v git"], { encoding: "utf8" }).trim();
const VRAI_GREP = execFileSync("sh", ["-c", "command -v grep"], { encoding: "utf8" }).trim();
const lireOuVide = (f) => (existsSync(f) ? readFileSync(f, "utf8") : "");
const pnpmJoues = (d) => lireOuVide(join(d.racine, "faux-gh", "pnpm.log"));
// `git` note ses arguments, et sort en 128 sur ceux que `panne` contient (tant qu'elle est posée).
const surveillerGit = (d, panne = "") => {
  const f = join(d.racine, "git.log");
  writeFileSync(f, "");
  d.outil("git", `echo "$*" >> "${f}"\n${panne && `case "$*" in *"${panne}"*) exit 128 ;; esac\n`}exec ${VRAI_GIT} "$@"`);
  return () => lireOuVide(f).split("\n").filter(Boolean);
};
const gitNormal = (d) => rmSync(join(d.racine, "bin", "git"), { force: true });
const poserHook = (d, nom, corps) => {
  mkdirSync(join(d.travail, ".git", "hooks"), { recursive: true });
  writeFileSync(join(d.travail, ".git", "hooks", nom), `#!/bin/sh\n${corps}\n`, { mode: 0o755 });
};
// Comme `laisserOuvert`, sans bloquer : les formes d'un même banc se jouent ensemble. Le lot #<numéro> suit ses PR.
async function lotOuvert(prs = trois, { contrat = CONTRAT, prealable, avantLot = () => {} } = {}) {
  const j = monter(prs, contrat, {}, prealable);
  const { d } = j;
  avantLot(d, j.shas);
  d.github({ checks: enCours });
  const r = await lancerEnGroupe(d, [LOT, ...prs.map((p) => p.n)], { env: { BOUCLE_RENDRE_LA_MAIN: "1" } });
  assert.equal(r.status, 9, sortie(r));
  d.github({ checks: verte });
  return { ...j, numero: lots(d)[0].number };
}
const parForme = (formes, jouer) => Promise.all(Object.entries(formes).map(([forme, cas]) => jouer(forme, cas)));
// Un commit de plus sur develop, poussé. Un fichier à `null` est supprimé.
const avancerDevelop = (d, nom, fichiers) => {
  d.git("fetch", "-q", "origin");
  d.git("switch", "-q", "--detach", "origin/develop");
  for (const [f, texte] of Object.entries(fichiers)) texte === null ? d.git("rm", "-q", "--", f) : d.ecrire(f, texte);
  d.commit(`feat: ${nom}`);
  const sha = d.git("rev-parse", "HEAD");
  d.git("push", "-q", "origin", `${sha}:refs/heads/develop`);
  d.git("fetch", "-q", "origin");
  d.git("switch", "-q", "--detach", "origin/develop");
  return sha;
};
// Récrit la branche du lot par `ecrire()`, joué sur son sommet détaché, et le corps pour qu'il annonce ce nouveau sommet.
const falsifier = (d, ecrire, corps = (b) => b) => {
  const p = lots(d)[0];
  d.git("fetch", "-q", "origin");
  d.git("switch", "-q", "--detach", `origin/${p.head}`);
  const avant = d.git("rev-parse", "HEAD");
  ecrire();
  const apres = d.git("rev-parse", "HEAD");
  d.git("push", "-q", "--force", "origin", `HEAD:refs/heads/${p.head}`);
  d.git("switch", "-q", "--detach", "origin/develop");
  pousserEtat(d, p.number, { body: corps(p.body).replaceAll(avant, apres) });
};
// La mise à jour du lot avec develop poussée par le capitaine, arrêté avant d'en écrire le sommet dans le corps.
const mettreAJourSansLEcrire = (d) => {
  const { head } = lots(d)[0];
  avancerDevelop(d, "autre", { "docs/z.md": "z\n" });
  d.git("switch", "-q", "--detach", `origin/${head}`);
  d.git("merge", "-q", "--no-edit", "origin/develop");
  d.git("push", "-q", "origin", `HEAD:refs/heads/${head}`);
  d.git("switch", "-q", "--detach", "origin/develop");
};
// Le lot est fermé, rien n'est entré dans develop, et rien de lui n'a été placé ni exécuté ici.
async function fermeSansRienJouer(d, forme, motif) {
  d.git("fetch", "-q", "origin");
  const develop = d.git("rev-parse", "origin/develop");
  const avant = pnpmJoues(d);
  const journal = surveillerGit(d);
  const r = await reprendre(d);
  gitNormal(d);
  assert.equal(r.status, 5, `${forme} : ${sortie(r)}`);
  assert.match(dernier(r), motif, forme);
  assert.equal(lots(d)[0].state, "closed", forme);
  assert.deepEqual(fusions(d), [], forme);
  assert.equal(distante(d, "develop"), develop, forme);
  assert.equal(pnpmJoues(d), avant, `${forme} : aucune dépendance installée`);
  // Le seul déplacement est celui de la sortie, qui rend le worktree à develop.
  assert.deepEqual(journal().filter((l) => /^(switch|checkout) /.test(l) && l !== "switch -q --detach origin/develop"), [], `${forme} : aucun git switch`);
  propre(d);
}
async function reprisEtFusionne(d, forme, options) {
  const s = await reprendre(d, options);
  assert.equal(s.status, 0, `${forme} : ${sortie(s)}`);
  assert.equal(fusions(d).length, 1, forme);
  assert.equal(lots(d).length, 1, `${forme} : le même lot`);
  assert.notEqual(pull(d, lots(d)[0].number).merged_at, null, forme);
}
const intrus = (d) => (d.ecrire("scripts/intrus.sh", "echo intrus\n"), d.git("add", "-A"));
const adr = (n) => ({ [`docs/adr/ADR_${n}.md`]: `${n}\n`, "docs/adr/README.md": `- ADR_${n}.md\n` });
const PAS_ECRIT = /le lot porte un commit que le capitaine n'a pas écrit \([0-9a-f]{7}\) : lot dissous/;
// La branche `feat/b` (31) repart de la tête de 30 et l'annule : son diff contre develop ne montre que `docs/b.md`.
const annulerLaPremiere = (d, shas) => {
  d.git("switch", "-q", "--detach", shas[30]);
  d.git("revert", "--no-edit", shas[30]);
  d.ecrire("docs/b.md", "b\n");
  d.commit("docs: b");
  const b = d.git("rev-parse", "HEAD");
  d.git("push", "-q", "--force", "origin", "HEAD:refs/heads/feat/b");
  d.git("fetch", "-q", "origin");
  assert.equal(d.git("diff", "--name-only", "origin/develop", "HEAD"), "docs/b.md");
  d.git("switch", "-q", "--detach", "origin/develop");
  pousserEtat(d, 31, { commentaires: valide(b) });
  return b;
};
// Un index déclaré sans `commande`, à côté de celui du jouet.
const sansCommande = (d) => {
  const f = "scripts/docs/index-generes.json";
  const liste = JSON.parse(d.lire(f));
  d.ecrire(f, JSON.stringify({ index: [...liste.index, "docs/registre.md"] }));
  d.ecrire("docs/registre.md", "départ\n");
};

test("un lot repris dont la branche ou le corps ont été récrits : lot fermé, rien n'entre, rien du lot n'est exécuté", async () => {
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
      const autre = avancerDevelop(d, "autre", { "docs/z.md": "z\n" });
      falsifier(d, () => (d.git("merge", "-q", "--no-commit", "--no-ff", autre), intrus(d), d.git("commit", "-q", "--no-edit")));
    },
    // 32 change un fichier que develop a changé depuis : le commit porte l'arbre en conflit tel quel, marques comprises.
    "un conflit hors index laissé dans une fusion": (d) => {
      const autre = avancerDevelop(d, "autre", { "docs/c.md": "autre\n" });
      falsifier(d, () => {
        const p1 = d.git("rev-parse", "HEAD");
        let arbre;
        try { d.git("merge-tree", "--write-tree", "--no-messages", p1, autre); } catch (e) { arbre = String(e.stdout).split("\n")[0]; }
        d.git("reset", "-q", "--hard", d.git("commit-tree", arbre, "-p", p1, "-p", autre, "-m", "Merge develop"));
      });
    },
    "une PR qui en annule une autre, partie de sa tête": (d, shas) => {
      const b = annulerLaPremiere(d, shas);
      falsifier(d, () => {
        d.git("switch", "-q", "--detach", "origin/develop");
        for (const sha of [shas[30], b, shas[32]]) d.git("merge", "-q", "--no-ff", "--no-edit", sha);
      }, (corps) => corps.replaceAll(shas[31], b));
    },
    "la dernière PR retirée de la liste": (d) => falsifier(d, () => {}, (b) => b.replace(/^- .*\(#32\).*\n/m, "")),
    "la première PR retirée de la liste": (d) => falsifier(d, () => {}, (b) => b.replace(/^- .*\(#30\).*\n/m, "")),
    "un index sans commande touché par un commit de plus": (d) =>
      falsifier(d, () => (d.ecrire("docs/registre.md", "autre\n"), d.commit("docs: régénère les index du lot"))),
  };
  await parForme(formes, async (forme, attaque) => {
    const { d, shas } = await lotOuvert(trois, { prealable: sansCommande });
    attaque(d, shas);
    await fermeSansRienJouer(d, forme, PAS_ECRIT);
  });
});

test("un lot repris dont la liste nomme une PR que le capitaine n'aurait pas prise : lot fermé, rien du lot n'est placé ni exécuté", async () => {
  const sansVerdict = (d) => pousserEtat(d, 32, { commentaires: [] });
  const formes = {
    "sans verdict": [sansVerdict, /#32 n'est pas éligible à la reprise du lot \(sortie 4/],
    "sans verdict, une mise à jour poussée dont le sommet n'est pas écrit": [(d) => (mettreAJourSansLEcrire(d), sansVerdict(d)), /#32 n'est pas éligible à la reprise du lot \(sortie 4/],
    "reciblée hors develop": [(d) => pousserEtat(d, 32, { base: "sujet/x" }), /#32 a changé .*\(base hors develop\)/],
    "de fourche": [(d) => pousserEtat(d, 32, { fourche: "ailleurs/jouet" }), /#32 a changé .*\(PR de fourche\)/],
    "une livraison de sujet": [
      (d, shas) => (d.git("push", "-q", "origin", `${shas[32]}:refs/heads/sujet/x`), pousserEtat(d, 32, { head: "sujet/x" })),
      /#32 a changé .*\(livraison de sujet\)/,
    ],
  };
  await parForme(formes, async (forme, [change, motif]) => {
    const { d, shas } = await lotOuvert();
    change(d, shas);
    await fermeSansRienJouer(d, forme, motif);
  });
});

test("une panne pendant les contrôles d'une reprise ne juge rien : sortie 5, lot ouvert, puis repris et fusionné", async () => {
  const git = (panne) => (d) => surveillerGit(d, panne);
  const formes = {
    "fusions recalculées": [git("merge-tree"), /commits du lot #33 non recalculés sur cette machine \(git en échec\)/],
    "ligne des premiers parents": [git("log --first-parent --format=%H %P"), /non recalculés sur cette machine/],
    "bases communes": [git("merge-base --all"), /non recalculés sur cette machine/],
    "comparaison des arbres": [git("diff-tree"), /non recalculés sur cette machine/],
    "liste des index": [git("ls-tree origin/develop"), /liste des index générés d'origin\/develop illisible/],
    "parents de la mise à jour": [(d) => (mettreAJourSansLEcrire(d), git("rev-list --parents")(d)), /mise à jour du lot #33 non recalculée sur cette machine/],
    "origin à l'éligibilité": [git("fetch -q origin develop feat/"), /GitHub ou origin illisible à l'éligibilité de #30/],
    "passer.sh en sortie 3": [
      (d) => d.outil("node", `case "$*" in *"revue-exigee.mjs"*"--ouverte"*) exit 9 ;; esac\nexec "${process.execPath}" "$@"`),
      /contrôle en panne \(sortie 3 : revue du capitaine en échec.*lot #33 laissé ouvert/,
    ],
  };
  await parForme(formes, async (forme, [poser, motif]) => {
    const { d } = await lotOuvert();
    poser(d);
    const r = await reprendre(d);
    gitNormal(d);
    rmSync(join(d.racine, "bin", "node"), { force: true });
    assert.equal(r.status, 5, `${forme} : ${sortie(r)}`);
    assert.match(dernier(r), motif, forme);
    ouvert(d, 33);
    propre(d);
    await reprisEtFusionne(d, forme);
  });
});

// Le contenu d'un index à `commande` n'est jugé nulle part : celui d'une mise à jour poussée peut venir d'un générateur que
// develop a changé, ou d'un hook qui le reformate.
test("une mise à jour poussée, non écrite dans le corps, dont l'index n'est pas celui que la commande rend ici : reconnue, reprise et fusionnée", async () => {
  const index = [{ ...trois[0], fichiers: adr(1) }, trois[1], trois[2]];
  const formes = {
    "générateur changé par develop": [{ "docs/adr/ADR_9.md": "9\n", "scripts/docs/adr-index.mjs": "import { writeFileSync } from 'node:fs';\nwriteFileSync('docs/adr/README.md', 'neuf\\n');\n" }, "- ADR_1.md\n- ADR_9.md\n"],
    "index reformaté par un hook": [{ "docs/adr/ADR_9.md": "9\n" }, "- ADR_1.md\n- ADR_9.md\nreformaté\n"],
    "index en conflit, résolu dans la fusion": [adr(9), "- ADR_1.md\n- ADR_9.md\nreformaté\n"],
  };
  await parForme(formes, async (forme, [surDevelop, pousse]) => {
    const { d } = await lotOuvert(index);
    const { head } = lots(d)[0];
    avancerDevelop(d, "autre", surDevelop);
    d.git("switch", "-q", "--detach", `origin/${head}`);
    let conflit = false;
    try { d.git("merge", "-q", "--no-edit", "origin/develop"); } catch { conflit = true; }
    assert.equal(conflit, "docs/adr/README.md" in surDevelop, forme);
    d.ecrire("docs/adr/README.md", pousse);
    d.git("add", "-A");
    d.git("commit", "-q", ...(conflit ? ["--no-edit"] : ["-m", "docs: régénère les index du lot"]));
    d.git("push", "-q", "origin", `HEAD:refs/heads/${head}`);
    d.git("switch", "-q", "--detach", "origin/develop");
    await reprisEtFusionne(d, forme);
  });
});

// Le générateur que develop change lit un fichier que seul `pnpm install` pose, comme une dépendance.
test("develop change un générateur d'index et sa dépendance : la mise à jour du lot installe avant de régénérer ; installation en échec, lot ouvert puis repris", async () => {
  const generateur = "import { readFileSync, writeFileSync } from 'node:fs';\nwriteFileSync('docs/adr/README.md', readFileSync('.git/dependance', 'utf8'));\n";
  const formes = {
    "sans conflit": { "docs/adr/ADR_9.md": "9\n" },
    "index en conflit": adr(9),
  };
  await parForme(formes, async (forme, fichiers) => {
    const { d } = await lotOuvert([{ ...trois[0], fichiers: adr(1) }, trois[1], trois[2]]);
    const coupure = join(d.racine, "coupure");
    writeFileSync(coupure, "");
    d.outil("pnpm", `cat > /dev/null\n[ -f scripts/docs/dependance ] || exit 0\n[ ! -f "${coupure}" ] || exit 1\ncp scripts/docs/dependance .git/dependance`);
    avancerDevelop(d, "autre", { ...fichiers, "scripts/docs/dependance": "neuf\n", "scripts/docs/adr-index.mjs": generateur });
    const r = await reprendre(d);
    assert.equal(r.status, 5, `${forme} : ${sortie(r)}`);
    assert.match(dernier(r), /pnpm install en échec à la mise à jour du lot #33 avec develop : lot laissé ouvert/, forme);
    ouvert(d, 33);
    propre(d);
    rmSync(coupure);
    await reprisEtFusionne(d, forme);
    assert.equal(d.developDistant("docs/adr/README.md"), "neuf", forme);
  });
});

test("après la CI du lot : une PR reciblée le ferme ; un contrôle en panne (ascendance, conflits de la mise à jour, éligibilité en sortie 3) le laisse ouvert, puis il est repris", async () => {
  const { d: r0 } = await lotOuvert();
  r0.github({ checks: { "*": { qualite: ["IN_PROGRESS", "IN_PROGRESS", "SUCCESS"] } }, lectures: {} });
  r0.oublierLesPauses();
  r0.aLaPause(1, surLEtat(r0, "e.pulls.find((p)=>p.number===32).base='sujet/x'"));
  const r = await reprendre(r0);
  assert.equal(r.status, 5, sortie(r));
  assert.match(dernier(r), /#32 a changé .*\(base hors develop\)/);
  assert.equal(pull(r0, 33).state, "closed");
  assert.deepEqual(fusions(r0), []);
  propre(r0);

  const index = [{ ...trois[0], fichiers: adr(1) }, trois[1], trois[2]];
  const enPanne = {
    "ascendance": [trois, () => {}, (d) => surveillerGit(d, "merge-base --is-ancestor origin/develop"), /contrôle d'ascendance du lot #33 illisible/],
    // `grep` n'échoue que sur les conflits de la fusion en cours, dans l'arbre.
    "conflits de la mise à jour": [
      index, (d) => avancerDevelop(d, "autre", adr(9)),
      (d) => d.outil("grep", `if [ -f "${join(d.travail, ".git", "MERGE_HEAD")}" ]; then exit 2; fi\nexec ${VRAI_GREP} "$@"`),
      /conflits du lot #33 avec develop illisibles sur cette machine/,
    ],
    "éligibilité en sortie 3": [
      trois, () => {},
      (d) => {
        d.outil("node", `case "$*" in *"revue-exigee.mjs"*"--ouverte"*) [ ! -f "${join(d.racine, "coupure")}" ] || exit 9 ;; esac\nexec "${process.execPath}" "$@"`);
        d.github({ checks: { "*": { qualite: ["IN_PROGRESS", "IN_PROGRESS", "SUCCESS"] } }, lectures: {} });
        d.oublierLesPauses();
        d.aLaPause(1, `: > "${join(d.racine, "coupure")}"`);
      },
      /contrôle en panne \(sortie 3 : revue du capitaine en échec.*lot #33 laissé ouvert/,
    ],
  };
  await parForme(enPanne, async (forme, [prs, avant, poser, motif]) => {
    const { d } = await lotOuvert(prs);
    avant(d);
    poser(d);
    const s = await reprendre(d);
    for (const nom of ["git", "grep", "node"]) rmSync(join(d.racine, "bin", nom), { force: true });
    d.aLaPause(0);
    assert.equal(s.status, 5, `${forme} : ${sortie(s)}`);
    assert.match(dernier(s), motif, forme);
    ouvert(d, 33);
    propre(d);
    await reprisEtFusionne(d, forme);
  });
});

test("régime d'une PR illisible à la reprise : un second essai le relit et le lot est fusionné ; encore illisible, le lot est fermé", async () => {
  for (const [forme, pannes] of [["une fois", 1], ["toujours", 99]]) {
    const { d } = await lotOuvert();
    const f = join(d.racine, "regimes");
    writeFileSync(f, "");
    d.outil("node", `case "$*" in *regimeDeLaPr*) echo x >> "${f}"; [ "$(wc -l < "${f}")" -gt ${pannes} ] || exit 1 ;; esac\nexec "${process.execPath}" "$@"`);
    if (pannes === 1) await reprisEtFusionne(d, forme);
    else {
      const r = await reprendre(d);
      assert.equal(r.status, 5, sortie(r));
      assert.match(dernier(r), /#30 n'est pas éligible à la reprise du lot \(sortie 0 : .*régime illisible/);
      assert.equal(readFileSync(f, "utf8"), "x\nx\n", "deux essais, pas plus");
      assert.equal(pull(d, 33).state, "closed");
      assert.deepEqual(fusions(d), []);
      propre(d);
    }
  }
});

test("les réglages de fusion de la machine ne changent pas le lot : construit sur un clone réglé, repris sur un clone qui ne l'est pas ; une entrée GIT_CONFIG_* déjà posée reste lue", async () => {
  const long = "1\n2\n3\n4\n5\n6\n7\n8\n";
  const prs = [
    { ...trois[0], fichiers: { "docs/long.md": null, "docs/renomme.md": long } },
    { ...trois[1], fichiers: { "docs/avant/neuf.md": "neuf\n" } },
    trois[2],
  ];
  const { d } = await lotOuvert(prs, {
    prealable: (d) => (d.ecrire("docs/long.md", long), d.ecrire("docs/avant/un.md", `un\n${long}`), d.ecrire("docs/avant/deux.md", `deux\n${long}`)),
    avantLot: (d) => {
      avancerDevelop(d, "autre", {
        "docs/long.md": long.replace("1", "un"),
        "docs/avant/un.md": null, "docs/avant/deux.md": null, "docs/apres/un.md": `un\n${long}`, "docs/apres/deux.md": `deux\n${long}`,
      });
      for (const [cle, valeur] of [["merge.directoryRenames", "false"], ["merge.renames", "false"], ["diff.algorithm", "patience"]]) d.git("config", cle, valeur);
    },
  });
  // La PR en conflit aux réglages fixés attend dès la construction ; celle qui renomme un fichier est prise.
  assert.deepEqual([...lots(d)[0].body.matchAll(/^- .*\(#(\d+)\)/gm)].map((m) => m[1]), ["30", "32"]);
  const cwd = join(d.racine, "neuf");
  execFileSync("git", ["clone", "-q", `file://${d.origine}`, cwd], { env: d.env });
  await reprisEtFusionne(d, "clone sans réglage", { cwd });

  // L'adresse du distant ne se résout que par l'entrée posée avant le lancement.
  const { d: e } = monter(trois.slice(0, 2));
  const adresse = e.git("remote", "get-url", "origin");
  e.git("remote", "set-url", "origin", "reecrit:depot");
  const r = await lancerEnGroupe(e, [LOT, 30, 31], { env: { GIT_CONFIG_COUNT: "1", GIT_CONFIG_KEY_0: `url.${adresse}.insteadOf`, GIT_CONFIG_VALUE_0: "reecrit:depot" } });
  assert.equal(r.status, 0, sortie(r));
  assert.equal(fusions(e).length, 1);
});

test("à la construction : une PR partie d'une autre PR du lot attend le lot suivant ; git en panne à ce contrôle, sortie 5, verrous terminés, aucune PR jugée", async () => {
  const { d, shas } = monter(trois);
  annulerLaPremiere(d, shas);
  const r = await lancerEnGroupe(d, [LOT, 30, 31, 32]);
  assert.equal(r.status, 0, sortie(r));
  assert.match(r.stdout, /#31 hors du lot : partage avec une PR du lot des commits absents de develop : lot suivant/);
  assert.match(r.stdout, /LOT #33 ouvert : .*PR 30 32,/);
  assert.equal(d.developDistant("docs/a.md"), "a", "la PR 30 est entrée entière");
  assert.deepEqual(verrousVivants(d, 31), []);

  const { d: e, shas: f } = monter(trois);
  // Le seul appel de `sans_commit_du_lot` : la PR et le sommet du lot, encore celui de develop.
  surveillerGit(e, `merge-base --all ${f[30]} ${e.git("rev-parse", "origin/develop")}`);
  const s = await lancerEnGroupe(e, [LOT, 30, 31, 32]);
  gitNormal(e);
  assert.equal(s.status, 5, sortie(s));
  assert.match(dernier(s), /commits communs de #30 et du lot illisibles sur cette machine/);
  assert.doesNotMatch(sortie(s), /hors du lot|classique/);
  for (const n of [30, 31, 32]) assert.deepEqual(verrousVivants(e, n), []);
  assert.deepEqual(lots(e), []);
  propre(e);
});

test("un hook git qui change le contenu d'une PR à sa fusion dans le lot : première de la file, elle passe seule ; suivante, elle attend le lot suivant", async () => {
  const reformate = "[ -f .git/MERGE_HEAD ] && [ -f docs/b.md ] || exit 0\necho reformaté >> docs/b.md\ngit add docs/b.md";
  const b = { ...trois[1], fichiers: { ...trois[1].fichiers, ...adr(2) } };
  const { d } = monter([{ ...trois[0], fichiers: adr(1) }, b, trois[2]]);
  poserHook(d, "pre-commit", reformate);
  const r = await lancerEnGroupe(d, [LOT, 30, 31, 32]);
  assert.equal(r.status, 0, sortie(r));
  assert.match(r.stdout, /#31 hors du lot : un hook git a changé son contenu à la fusion/);
  assert.match(r.stdout, /LOT #33 ouvert : .*PR 30 32,/);

  const { d: e } = monter([b, trois[2]]);
  avancerDevelop(e, "autre", adr(9));
  poserHook(e, "pre-commit", reformate);
  const s = await lancerEnGroupe(e, [LOT, 31, 32]);
  assert.equal(s.status, 7, sortie(s));
  assert.match(dernier(s), /#31 n'entre pas dans un lot \(un hook git a changé son contenu à la fusion\) : classique #31/);
  assert.equal(e.git("status", "--porcelain"), "");
});

test("un hook git qui change le contenu du commit d'index ou de la mise à jour avec develop : aucun push, la raison écrite, sortie 3", async () => {
  const { d } = monter([{ ...trois[0], fichiers: { "docs/a.md": "a\n", "docs/adr/ADR_1.md": "1\n" } }, trois[1]]);
  poserHook(d, "pre-commit", "[ ! -f .git/MERGE_HEAD ] || exit 0\necho reformaté >> docs/a.md\ngit add docs/a.md");
  const pousses = surveillerGit(d);
  const r = await lancerEnGroupe(d, [LOT, 30, 31]);
  gitNormal(d);
  assert.equal(r.status, 3, sortie(r));
  assert.match(dernier(r), /un hook git, ou la commande d'un index .*, a changé le contenu d'un commit du lot \([0-9a-f]{7}\) : rien n'est poussé/);
  assert.deepEqual(pousses().filter((l) => /^push /.test(l)), []);
  assert.deepEqual(lots(d), []);
  for (const n of [30, 31]) assert.deepEqual(verrousVivants(d, n), []);
  propre(d);

  const { d: e } = await lotOuvert();
  avancerDevelop(e, "autre", { "docs/z.md": "z\n" });
  poserHook(e, "pre-merge-commit", "echo reformaté >> docs/z.md\ngit add docs/z.md");
  const poussesDuLot = surveillerGit(e);
  const s = await reprendre(e);
  gitNormal(e);
  assert.equal(s.status, 3, sortie(s));
  assert.match(dernier(s), /un hook git, ou la commande d'un index .*, a changé le contenu d'un commit du lot \([0-9a-f]{7}\) à la mise à jour avec develop : rien n'est poussé/);
  assert.deepEqual(poussesDuLot().filter((l) => /^push /.test(l)), []);
  assert.equal(pull(e, 33).state, "closed");
  assert.match(pull(e, 33).commentaires.at(-1), /un hook git, ou la commande d'un index .*, a changé le contenu/);
  assert.deepEqual(fusions(e), []);
});

test("la commande d'un index qui écrit aussi un index sans `commande` : aucun push, la raison le nomme, sortie 3", async () => {
  const { d } = monter([{ ...trois[0], fichiers: adr(1) }, trois[1]], CONTRAT, {}, (d) => {
    sansCommande(d);
    d.ecrire("scripts/docs/adr-index.mjs", `${d.lire("scripts/docs/adr-index.mjs")}\nawait import("node:fs").then((fs) => fs.writeFileSync("docs/registre.md", "récrit\\n"));\n`);
  });
  const r = await lancerEnGroupe(d, [LOT, 30, 31]);
  assert.equal(r.status, 3, sortie(r));
  assert.match(dernier(r), /ou la commande d'un index qui écrit aussi un index déclaré sans « commande », a changé le contenu d'un commit du lot/);
  assert.deepEqual(lots(d), []);
  propre(d);
});

test("un index sans `commande` en conflit : à la construction, la PR attend le lot suivant ; à la mise à jour avec develop, le lot est dissous comme sur un conflit", async () => {
  const registre = (p, texte) => ({ ...p, fichiers: { ...p.fichiers, "docs/registre.md": texte } });
  const { d } = monter([registre(trois[0], "a\n"), registre(trois[1], "b\n"), trois[2]], CONTRAT, {}, sansCommande);
  const r = await lancerEnGroupe(d, [LOT, 30, 31, 32]);
  assert.equal(r.status, 0, sortie(r));
  assert.match(r.stdout, /#31 hors du lot : conflit avec une PR du lot \(docs\/registre\.md ?\) : lot suivant/);
  assert.match(r.stdout, /LOT #33 ouvert : .*PR 30 32,/);
  assert.equal(d.developDistant("docs/registre.md"), "a");

  const { d: e } = await lotOuvert([registre(trois[0], "a\n"), trois[1]], { prealable: sansCommande });
  avancerDevelop(e, "autre", { "docs/registre.md": "autre\n" });
  const s = await reprendre(e);
  assert.equal(s.status, 5, sortie(s));
  assert.match(dernier(s), /le lot est en conflit avec develop/);
  assert.equal(pull(e, 32).state, "closed");
  assert.deepEqual(fusions(e), []);
  assert.equal(e.developDistant("docs/registre.md"), "autre");
});

test("un lot sain n'est jamais fermé par le contrôle de ses commits, forme par forme : repris et fusionné", async () => {
  const clone = (d, nom, ...options) => {
    const cwd = join(d.racine, nom);
    execFileSync("git", ["clone", "-q", ...options, `file://${d.origine}`, cwd], { env: d.env });
    return { cwd };
  };
  const develop = (k, fichiers) => (d) => avancerDevelop(d, `autre${k}`, fichiers);
  // Une reprise qui met le lot à jour avec develop, puis s'arrête à l'instant de la veille, la CI du nouveau sommet en cours.
  const uneMiseAJour = async (d, k, fichiers) => {
    avancerDevelop(d, `autre${k}`, fichiers);
    d.github({ checks: { [distante(d, lots(d)[0].head)]: { qualite: "SUCCESS" }, "*": { qualite: "IN_PROGRESS" } } });
    d.oublierLesPauses();
    d.aLaPause(1, `echo ${k * 100000} > "${join(d.racine, "decalage")}"`);
    const u = await reprendre(d, { env: { BOUCLE_RENDRE_LA_MAIN: String(d.heure() + 3000) } });
    assert.equal(u.status, 9, `mise à jour ${k} : ${sortie(u)}`);
    assert.match(u.stdout, /mise à jour du lot poussée/);
    d.aLaPause(0);
    d.github({ checks: verte });
  };
  const index = [{ ...trois[0], fichiers: adr(1) }, { ...trois[1], fichiers: adr(2) }, { ...trois[2], fichiers: adr(3) }];
  const rien = () => {};
  const formes = {
    "première PR en avance rapide": [trois, {}, rien],
    // Seul le commit d'index passe par `pre-commit` : les fusions sans conflit jouent `pre-merge-commit`.
    "index reformaté par un hook": [
      index.map((p, k) => (k ? { ...p, fichiers: { [`docs/adr/ADR_${k + 1}.md`]: "x\n" } } : p)),
      { avantLot: (d) => poserHook(d, "pre-commit", "echo reformaté >> docs/adr/README.md\ngit add docs/adr/README.md") },
      (d) => {
        d.git("fetch", "-q", "origin");
        assert.match(d.git("show", `origin/${lots(d)[0].head}:docs/adr/README.md`), /reformaté$/, "le hook a reformaté l'index du lot");
      },
    ],
    "première PR par fusion": [trois, { avantLot: develop(1, { "docs/y.md": "y\n" }) }, rien],
    "conflit d'index": [index, { avantLot: develop(1, adr(9)) }, rien],
    "une mise à jour avec develop": [trois, {}, (d) => uneMiseAJour(d, 1, { "docs/y.md": "y\n" })],
    "deux mises à jour avec develop, index compris": [index, {}, async (d) => {
      await uneMiseAJour(d, 1, adr(8));
      await uneMiseAJour(d, 2, { "docs/adr/ADR_9.md": "9\n" });
    }],
    "develop avancé pendant l'arrêt": [trois, {}, develop(1, { "docs/y.md": "y\n" })],
    "mise à jour poussée dont le sommet n'est pas écrit": [trois, {}, mettreAJourSansLEcrire],
    "PR qui a déjà fusionné develop": [trois, {
      avantLot: (d) => {
        develop(1, { "docs/y.md": "y\n" })(d);
        for (const [n, tete] of [[30, "feat/a"], [31, "feat/b"]]) {
          d.git("switch", "-q", "--detach", `origin/${tete}`);
          d.git("merge", "-q", "--no-edit", "origin/develop");
          d.git("push", "-q", "origin", `HEAD:refs/heads/${tete}`);
          pousserEtat(d, n, { commentaires: valide(d.git("rev-parse", "HEAD")) });
        }
        d.git("switch", "-q", "--detach", "origin/develop");
      },
    }, rien],
    "fichier renommé par une PR et changé par develop": [
      [{ ...trois[0], fichiers: { "docs/long.md": null, "docs/renomme.md": "1\n2\n3\n4\n5\n6\n7\n8\n" } }, trois[1]],
      { prealable: (d) => d.ecrire("docs/long.md", "1\n2\n3\n4\n5\n6\n7\n8\n"), avantLot: develop(1, { "docs/long.md": "un\n2\n3\n4\n5\n6\n7\n8\n" }) },
      rien,
    ],
    "clone superficiel": [index, { avantLot: (d) => (develop(1, adr(8))(d), develop(2, adr(9))(d)) }, (d) => clone(d, "court", "--depth", "1", "--no-single-branch")],
    "clone --single-branch": [trois, {}, (d) => clone(d, "seul", "--single-branch", "--branch", "develop")],
    "clone superficiel et --single-branch": [trois, { avantLot: develop(1, { "docs/y.md": "y\n" }) }, (d) => clone(d, "seul", "--depth", "1", "--branch", "develop")],
    "PR empilée ouverte pendant l'attente": [trois, {}, (d) => {
      d.branche("feat/pile", "origin/feat/a", { "docs/pile.md": "p\n" });
      d.git("switch", "-q", "--detach", "origin/develop");
      d.github({ pulls: [...d.etat().pulls, { number: 40, title: "docs(pile): p", head: "feat/pile", base: "feat/a", labels: [], commentaires: [] }] });
    }],
  };
  await parForme(formes, async (forme, [prs, options, pendant]) => {
    const { d } = await lotOuvert(prs, options);
    await reprisEtFusionne(d, forme, await pendant(d));
  });
});

// ── Pas exactement une base commune avec develop : la liste des fichiers de la PR pourrait en taire ───────────────
const PLUSIEURS = "plusieurs bases communes avec develop : fusionner develop dans la branche, puis redemander la relecture";
const relue = (sha) => [
  ecrireDistribution({ tour: 1, sommet: sha, sessions: ["session_rel1"], exiges: 1 }),
  `${ecrireVerdict({ sommet: sha, tour: 1, verdict: "validé", bloquants: 0, session: "session_rel1", securite: "lancée" })}\n\n- constats`,
];
const HORS_LIGNE = "la base commune avec develop n'est pas sur sa ligne principale : fusionner develop dans la branche, puis redemander la relecture";
// La PR 30 annule son changement de `scripts/agent/x.mjs` ; `recevoir()` donne à develop son premier commit. Avec
// `brancheAuCommitRecu`, elle n'a jamais fusionné develop : une seule base commune, hors de sa ligne principale.
const annulerUnSensible = (d, branche = brancheQuiAnnule) => {
  const j = branche(d, "feat/a", "scripts/agent/x.mjs");
  pousserEtat(d, 30, { commentaires: relue(j.sha) });
  return j;
};

test("à la construction : une PR sans une seule base commune avec develop, sur sa ligne principale, passe seule si elle est première, attend sinon, et les autres entrent", async () => {
  const formes = {
    "deux bases": [(d) => annulerUnSensible(d).recevoir(), PLUSIEURS],
    "base hors de la ligne principale": [(d) => annulerUnSensible(d, brancheAuCommitRecu).recevoir(), HORS_LIGNE],
    "aucune base": [(d) => pousserEtat(d, 30, { commentaires: relue(brancheOrpheline(d, "feat/a")) }), "aucune base commune avec develop"],
  };
  await parForme(formes, async (forme, [poser, motif]) => {
    for (const ordre of [[30, 31, 32], [31, 30, 32]]) {
      const { d } = monter(trois);
      poser(d);
      const r = await lancerEnGroupe(d, [LOT, ...ordre]);
      if (ordre[0] === 30) {
        assert.equal(r.status, 7, `${forme} : ${sortie(r)}`);
        assert.ok(dernier(r).includes(`#30 n'entre pas dans un lot (${motif}`), dernier(r));
        assert.match(dernier(r), /: classique #30$/);
        assert.deepEqual(lots(d), []);
      } else {
        assert.equal(r.status, 0, `${forme} : ${sortie(r)}`);
        assert.ok(r.stdout.includes(`#30 hors du lot : ${motif}`), r.stdout);
        assert.match(r.stdout, /LOT #33 ouvert : .*PR 31 32,/);
        if (forme !== "aucune base") assert.equal(d.developDistant("scripts/agent/x.mjs"), "neuf", "le fichier sensible n'a pas changé");
      }
      assert.ok(!pull(d, 30).merged_at);
      assert.deepEqual(verrousVivants(d, 30), []);
      propre(d);
    }
  });
});

test("à la construction : git en panne au contrôle des bases communes d'une suivante : sortie 5, verrous terminés, aucune PR jugée", async () => {
  const { d, shas } = monter(trois);
  surveillerGit(d, `merge-base --all ${shas[31]} origin/develop`);
  const r = await lancerEnGroupe(d, [LOT, 30, 31, 32]);
  gitNormal(d);
  assert.equal(r.status, 5, sortie(r));
  assert.match(dernier(r), /bases communes de #31 avec develop illisibles sur cette machine \(git en échec\)/);
  assert.doesNotMatch(sortie(r), /hors du lot|classique/);
  for (const n of [30, 31, 32]) assert.deepEqual(verrousVivants(d, n), []);
  assert.deepEqual(lots(d), []);
  propre(d);
});

// Un lot ouvert qui attend sa CI à la reprise : `corps` (sh) se joue à sa première pause.
const pendantSaCi = (d, corps) => {
  d.github({ checks: { "*": { qualite: ["IN_PROGRESS", "IN_PROGRESS", "SUCCESS"] } }, lectures: {} });
  d.oublierLesPauses();
  d.aLaPause(1, corps);
};

test("un lot ouvert, puis develop reçoit le premier commit d'une de ses PR, qui a déjà fusionné develop ou non : lot fermé à la reprise comme après la CI, sortie 5, rien n'entre", async () => {
  const moments = {
    "à la reprise": [(d, j) => j.recevoir(), (motif) => `#30 n'est pas éligible à la reprise du lot (sortie 4 : ${motif}`],
    "après la CI": [
      (d, j) => pendantSaCi(d, `${VRAI_GIT} --git-dir "${d.origine}" update-ref refs/heads/develop ${j.recevoir("ailleurs")}`),
      (motif) => `#30 n'est plus éligible juste avant la fusion du lot (sortie 4 : ${motif}`,
    ],
  };
  const formes = {};
  for (const [moment, [recevoir, ligne]] of Object.entries(moments)) {
    formes[`deux bases, ${moment}`] = [brancheQuiAnnule, recevoir, ligne(PLUSIEURS)];
    formes[`base hors de la ligne principale, ${moment}`] = [brancheAuCommitRecu, recevoir, ligne(HORS_LIGNE)];
  }
  await parForme(formes, async (forme, [branche, recevoir, motif]) => {
    let j;
    const { d } = await lotOuvert(trois, { avantLot: (d) => (j = annulerUnSensible(d, branche)) });
    assert.match(lots(d)[0].body, /\(#30\)/, "la PR est dans le lot");
    recevoir(d, j);
    const r = await reprendre(d);
    assert.equal(r.status, 5, `${forme} : ${sortie(r)}`);
    assert.ok(dernier(r).includes(motif), `${forme} : ${dernier(r)}`);
    assert.equal(pull(d, 33).state, "closed", forme);
    assert.deepEqual(fusions(d), [], forme);
    d.git("fetch", "-q", "origin");
    assert.equal(d.developDistant("scripts/agent/x.mjs"), "neuf", forme);
    propre(d);
  });
});

test("un lot ouvert, git en panne au seul contrôle des bases communes, à la reprise comme après la CI : sortie 5, lot ouvert, puis repris et fusionné", async () => {
  const formes = {
    "à la reprise": [(d, panne) => writeFileSync(panne, ""), /contrôle en panne \(sortie 5 : bases communes avec develop illisibles.*lot #33 laissé ouvert/],
    "après la CI": [(d, panne) => pendantSaCi(d, `: > "${panne}"`), /à l'éligibilité de #30.*\(sortie 5 : bases communes avec develop illisibles.*lot #33 laissé ouvert/],
  };
  await parForme(formes, async (forme, [poser, motif]) => {
    const { d, shas } = await lotOuvert();
    const panne = join(d.racine, "panne");
    d.outil("git", `case "$*" in "merge-base --all ${shas[30]} origin/develop") [ ! -f "${panne}" ] || exit 128 ;; esac\nexec ${VRAI_GIT} "$@"`);
    poser(d, panne);
    const r = await reprendre(d);
    gitNormal(d);
    d.aLaPause(0);
    assert.equal(r.status, 5, `${forme} : ${sortie(r)}`);
    assert.match(dernier(r), motif, forme);
    ouvert(d, 33);
    propre(d);
    await reprisEtFusionne(d, forme);
  });
});

test("à la construction sur un clone superficiel : l'histoire est complétée avant le choix, la PR à deux bases communes refusée, une PR saine prise", async () => {
  const { d } = monter(trois);
  annulerUnSensible(d).recevoir();
  const cwd = join(d.racine, "court");
  execFileSync("git", ["clone", "-q", "--depth", "1", "--no-single-branch", `file://${d.origine}`, cwd], { env: d.env });
  const r = await lancerEnGroupe(d, [LOT, 31, 30, 32], { cwd });
  assert.equal(r.status, 0, sortie(r));
  assert.ok(r.stdout.includes(`#30 hors du lot : ${PLUSIEURS}`), r.stdout);
  assert.match(r.stdout, /LOT #33 ouvert : .*PR 31 32,/);
  assert.equal(execFileSync("git", ["rev-parse", "--is-shallow-repository"], { cwd, env: d.env, encoding: "utf8" }).trim(), "false");
});

test("à la construction : aucun commit commun entre une PR et le lot ; un objet manquant, que git rend de même selon sa version, est une panne (sortie 5) ; sinon la PR attend le lot suivant", async () => {
  const formes = { "objet manquant": "exit 128", "objets présents": ":" };
  await parForme(formes, async (forme, suite) => {
    const { d, shas } = monter(trois);
    // Le seul appel de `sans_commit_du_lot` pour la PR 30 : elle et le sommet du lot, encore celui de develop.
    const paire = `${shas[30]} ${d.git("rev-parse", "origin/develop")}`;
    d.outil("git", `case "$*" in "merge-base --all ${paire}") exit 1 ;; "rev-list --count ${paire}") ${suite} ;; esac\nexec ${VRAI_GIT} "$@"`);
    const r = await lancerEnGroupe(d, [LOT, 30, 31, 32]);
    gitNormal(d);
    if (suite !== ":") {
      assert.equal(r.status, 5, `${forme} : ${sortie(r)}`);
      assert.match(dernier(r), /commits communs de #30 et du lot illisibles sur cette machine \(git en échec\)/);
      assert.deepEqual(lots(d), []);
    } else {
      assert.equal(r.status, 7, `${forme} : ${sortie(r)}`);
      assert.match(sortie(r), /#30 .*partage avec une PR du lot des commits absents de develop/);
    }
    for (const n of [30, 31, 32]) assert.deepEqual(verrousVivants(d, n), []);
    propre(d);
  });
});

// Ticket 4 de defauts-capitaine-precontrole : une discussion de revue ouverte, develop exigeant qu'elles soient résolues.
const DISCUSSION = [{ path: "docs/b.md", line: 2 }];
const DISCUSSIONS_EXIGEES = { resolutionExigee: ["develop"], protections: { develop: null } };

test("une PR à discussion de revue ouverte n'entre pas dans un lot ; les autres y entrent", () => {
  const prs = [trois[0], { ...trois[1], plus: { discussions: DISCUSSION } }, trois[2]];
  const { d } = monter(prs, CONTRAT, DISCUSSIONS_EXIGEES);
  const r = lot(d, 30, 31, 32);
  assert.equal(r.status, 0, sortie(r));
  assert.match(r.stdout, /#31 .*éligibilité, sortie 4 : 1 discussion\(s\) de revue non résolue\(s\) \(docs\/b\.md:2\)/);
  assert.match(r.stdout, /LOT #33 ouvert : \S+, PR 30 32/);
  assert.equal(pull(d, 31).merged_at, undefined);
});

test("une discussion ouverte sur une PR du lot pendant sa CI : lot dissous (sortie 5), rien n'entre", () => {
  const { d } = monter(trois.slice(0, 2), CONTRAT, { ...DISCUSSIONS_EXIGEES, pendantCi: [{ lectures: 1, pr: 31, discussions: DISCUSSION }] });
  const r = lot(d, 30, 31);
  assert.equal(r.status, 5, sortie(r));
  assert.match(dernier(r), /#31 n'est plus éligible juste avant la fusion du lot \(sortie 4 : 1 discussion\(s\) de revue non résolue\(s\) \(docs\/b\.md:2\)/);
  assert.equal(pull(d, 32).state, "closed");
  assert.deepEqual(fusions(d), []);
});
