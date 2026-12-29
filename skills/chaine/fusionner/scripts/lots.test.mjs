// Banc des lots du capitaine (skill fusionner, « Lots ») : `lot.sh` sur le dépôt jouet, en régime 8 (la clé `relecture`
// au contrat de develop) et la clé `lots`. Une seule CI sur le sommet du lot, un seul commit de merge dans develop dont
// l'arbre est l'arbre testé ; rouge, la PR du lot est fermée et ses PR deviennent suspectes (dichotomie). Le faux GitHub
// fusionne pour de vrai dans le dépôt nu et marque fusionnée une PR dont la tête entre dans develop. Aucun réseau.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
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

// Le jouet, son contrat sur develop, et une PR par entrée { n, tete, fichiers, fil? } partie de develop, verdict validé.
function monter(prs, contrat = CONTRAT, autres = {}) {
  const d = depotJouet();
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

test("CI du lot qui ne finit pas en 60 min : sortie 3, PR du lot fermée, rien de fusionné, aucune PR renvoyée", () => {
  const { d } = monter(trois.slice(0, 2));
  d.github({ checks: { "*": { qualite: "IN_PROGRESS" } } });
  const r = lot(d, 30, 31);
  assert.equal(r.status, 3, sortie(r));
  assert.match(dernier(r), /CI du lot #32 toujours en attente après 60 min : lots suspendus/);
  assert.equal(pull(d, 32).state, "closed");
  assert.deepEqual(fusions(d), []);
});

test("CI du lot encore en cours après 60 min : `attenteCi` d'origin/develop prolonge l'attente, chaque verrou est rafraîchi, et le lot passe ; à la borne, sortie 3 qui dit la durée", () => {
  const jouer = (attenteCi, etats) => {
    const { d } = monter(trois.slice(0, 2), { ...CONTRAT, attenteCi });
    d.github({ checks: { "*": { qualite: etats } } });
    return { d, r: lot(d, 30, 31) };
  };
  // Une CI verte à 75 min (une lecture toutes les 30 s) : la durée par défaut fermerait le lot (test ci-dessus).
  const { d, r } = jouer(100, [...Array(150).fill("IN_PROGRESS"), "SUCCESS"]);
  assert.equal(r.status, 0, sortie(r));
  assert.equal(fusions(d).length, 1);
  // Un verrou expire à 90 min : celui de chaque PR prise est rafraîchi au début, puis toutes les 30 min d'attente.
  const rafraichis = d.journal().filter((e) => e.methode === "PATCH" && /, tour \d/.test(JSON.stringify(e)));
  assert.equal(rafraichis.length, 6, "deux PR, au début, à 30 min et à 60 min");
  const borne = jouer(61, "IN_PROGRESS").r;
  assert.equal(borne.status, 3, sortie(borne));
  assert.match(dernier(borne), /CI du lot #32 toujours en attente après 61 min : lots suspendus/);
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
