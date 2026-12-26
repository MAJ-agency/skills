// Une seule règle pour le brouillon, et des prompts qui ne contredisent pas les skills (spec strategie-de-ci, règles 1,
// 2 et 11 ; A-11, A-12). La session garde sa PR en brouillon, le capitaine l'en sort : aucun texte des skills ni de leurs
// références, aucun message de leurs scripts, ne dit le contraire.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const RACINE = fileURLToPath(new URL("..", import.meta.url));
const lire = (chemin) => readFileSync(join(RACINE, chemin), "utf8");
const TEXTES = execFileSync("git", ["ls-files", "-z", "skills"], { cwd: RACINE, encoding: "utf8" })
  .split("\0")
  .filter((f) => /\.(md|sh|mjs|ya?ml|json)$/.test(f) && !/\.test\.mjs$/.test(f));

/** Les consignes contraires à la règle 1, chacune sur une phrase. */
const CONTRAIRES = {
  "ouvrir, rouvrir ou livrer une PR hors brouillon": /\b(PR|ouvr\w*|rouv\w*|pouss\w*|livr\w*)\b[^.;:]{0,40}?\*{0,2}hors (du )?brouillon/i,
  "la session sort sa PR du brouillon": /\b(la session|la fille|l'auteur|l'architecte|le conducteur|son auteur)\b(?![^.;:]*\b(jamais|ne|n'|capitaine)\b)[^.;:]{0,60}\bsor(t|te|tir)\b[^.;:]{0,30}\bdu brouillon/i,
  "sortir du brouillon, puis pousser": /\bsortir (sa PR |la PR )?du brouillon\b[^.;:]{0,20}\bpuis\b/i,
  "interdire le brouillon": /\b(ouvrir un brouillon|aucun brouillon, donc)/i,
  "le repli de A-38": /repli[^.;]{0,60}A-38|A-38[^.;]{0,60}(brouillon|repli)|(brouillon|sortie)[^.;]{0,60}\(?A-38|rouv\w*[^.;]{0,30}hors brouillon/i,
};
/** Ce qui décrit un état ou un interdit, et non une consigne : la phrase où il se trouve, et pourquoi elle est juste. */
const PERMIS = [
  // L'état d'une sous-PR que le capitaine vient de sortir du brouillon.
  /une sous-PR en route \(hors brouillon\)/,
  // Sous GitHub Actions, ce que la CI vérifie.
  /une PR vers develop, main ou un sujet est vérifiée, hors brouillon/,
];
const phrases = (texte) => texte.split(/\n|(?<=[.;]) /);
const contraires = (texte) =>
  phrases(texte).flatMap((p) => (PERMIS.some((m) => m.test(p)) ? [] : Object.entries(CONTRAIRES).filter(([, m]) => m.test(p)).map(([nom]) => `${nom} : ${p.trim().slice(0, 200)}`)));

test("aucun texte des skills ne fait sortir une PR du brouillon par sa session, ni ouvrir ou rouvrir une PR hors brouillon, ni ne renvoie au repli de A-38", () => {
  assert.ok(TEXTES.includes("skills/chaine/passe-de-forme/SKILL.md") && TEXTES.includes("skills/chaine/sujet/scripts/sujet.sh"));
  const trouves = TEXTES.flatMap((f) => contraires(lire(f)).map((c) => `${f} : ${c}`));
  assert.deepEqual(trouves, []);
});

// Les phrases d'avant ce ticket : le banc les refuse, mot pour mot.
for (const ancienne of [
  "régime 8 : relecture indépendante ; PR hors brouillon (si GitHub refuse la sortie du brouillon : fermer la PR et la rouvrir hors brouillon, chaine-de-production.md § 5), puis le dernier push",
  "Puis PR hors brouillon (ou rouverte hors brouillon quand GitHub refuse la sortie, A-38)",
  "D'où la méthode : sortir du brouillon, **puis** le dernier push",
  "   - aussitôt, la PR **hors brouillon** vers la base, titre identique",
  "- Pousser en force, remettre la branche à zéro, ouvrir un brouillon, commiter à vide.",
  "En régime 7, l'architecte la pousse et l'ouvre hors brouillon",
  "**Repli : GitHub refuse la sortie du brouillon (A-38).**",
  "Le repli A-38 (fermer, rouvrir hors brouillon) ne vaut que pour une sortie du brouillon avant toute relecture.",
  "la session sort sa PR du brouillon après son dernier push",
])
  test(`refusé : « ${ancienne.trim().slice(0, 70)}… »`, () => assert.notDeepEqual(contraires(ancienne), []));
for (const juste of [
  "la session ne sort jamais sa PR du brouillon ; elle pousse, se fait relire en brouillon",
  "le capitaine sort la PR du brouillon à sa validation",
  "Ouvrir la PR autrement qu'en brouillon, ou l'en sortir : le capitaine le fait.",
])
  test(`permis : « ${juste.slice(0, 70)} »`, () => assert.deepEqual(contraires(juste), []));

test("GitHub refuse la sortie du brouillon : le skill fusionner fait écrire à l'administrateur par le capitaine, et la PR attend", () => {
  assert.match(lire("skills/chaine/fusionner/SKILL.md"), /\*\*Si GitHub refuse la sortie du brouillon\*\* : pas de réouverture[^.]*le capitaine l'écrit à l'admin, une fois[^.]*[^\n]*et la PR attend\./);
});

test("le commentaire de tête de perimetre.mjs ne dit plus que le capitaine relance la CI", () => {
  assert.doesNotMatch(lire("skills/chaine/socle-chaine-de-production/references/scripts/ci/perimetre.mjs"), /le capitaine le relance|relance du capitaine/);
});

// Règle 11 : chaque part à son seul endroit.
const LANCEMENT = "skills/chaine/architecte/references/lancement.md";
const METHODE = "skills/chaine/socle-chaine-de-production/references/docs-agents/chaine-de-production.md";
const paragraphe = (chemin, titre) => {
  const texte = lire(chemin);
  assert.equal(texte.split(titre).length, 2, `${chemin} : « ${titre} », une fois`);
  return texte.slice(texte.indexOf(titre)).split("\n\n")[0];
};
test("règle 11, la part de celui qui lance : dans lancement.md, et là seulement", () => {
  const p = paragraphe(LANCEMENT, "**Un écart avec un skill.**");
  for (const m of [/renvoie au skill et ne le reformule pas/, /demande d'abord l'accord du responsable du produit/, /comme un écart, avec sa raison/]) assert.match(p, m);
  assert.doesNotMatch(p, /consigne contraire|signale/, "la part de la session lancée est ailleurs");
  assert.match(lire(LANCEMENT), /^Écart avec le skill <nom>, « <section> » : .*Raison : /m);
  assert.doesNotMatch(lire(METHODE), /accord du responsable du produit|ne le reformule pas/);
});
test("règle 11, la part de la session lancée : dans les consignes communes, et là seulement", () => {
  const p = paragraphe(METHODE, "**Une consigne contraire à un skill.**");
  assert.match(p, /la signale à qui l'a lancée \(`send_message`\) avant de l'appliquer/);
  const texte = lire(METHODE);
  const ici = texte.indexOf("**Une consigne contraire à un skill.**");
  assert.ok(ici > texte.indexOf("## 5. Session fille : les consignes communes") && ici < texte.indexOf("\n## 6."), "dans le § 5");
  assert.doesNotMatch(lire(LANCEMENT), /consigne contraire/);
});
test("architecte et chantier renvoient à la part de celui qui lance", () => {
  for (const f of ["skills/chaine/architecte/SKILL.md", "skills/chaine/chantier/SKILL.md"]) {
    assert.match(lire(f), /lancement\.md[^\n]*« Un écart avec un skill »/, f);
    assert.doesNotMatch(lire(f), /ne le reformule pas|consigne contraire/, `${f} : un renvoi, pas une redite`);
  }
});
