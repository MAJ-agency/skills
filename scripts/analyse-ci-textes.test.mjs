// Les textes du skill `analyse-ci` (spec strategie-de-ci, A-17) : l'ordre de l'analyse complète et le contenu d'une
// proposition, la lecture à chaque session d'architecte avec ses signaux, et le renvoi depuis la pose de la chaîne. Le
// comportement du script est jugé par `skills/chaine/analyse-ci/scripts/analyse-ci.test.mjs`.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const RACINE = fileURLToPath(new URL("..", import.meta.url));
const lire = (chemin) => readFileSync(join(RACINE, chemin), "utf8");
const section = (texte, titre) => {
  const corps = texte.split(`\n${titre}\n`);
  assert.equal(corps.length, 2, `« ${titre} » une seule fois`);
  return corps[1].split(/^## /m)[0];
};
const SKILL = lire("skills/chaine/analyse-ci/SKILL.md");

test("l'analyse complète suit ses six étapes, dans l'ordre", () => {
  const etapes = [...section(SKILL, "## L'analyse complète").matchAll(/^(\d)\. \*\*(.+?)\.\*\*/gm)].map((m) => `${m[1]} ${m[2]}`);
  assert.deepEqual(etapes, [
    "1 Inventaire des contrôles",
    "2 Mesures",
    "3 Nature des échecs",
    "4 Doublons entre le pre-push et la CI",
    "5 Règles de protection des branches, comparées à la clé `ci`",
    "6 Proposition",
  ]);
});

test("une proposition donne le réglage, la mesure et le gain attendu comme un objectif ; une question à la fois, et rien ne change", () => {
  const proposition = section(SKILL, "## La proposition");
  assert.deepEqual([...proposition.matchAll(/^- \*\*(.+?)\*\*/gm)].map((m) => m[1]), ["le réglage", "la mesure qui la fonde", "le gain attendu"]);
  assert.match(proposition, /^- \*\*le gain attendu\*\*, présenté comme un objectif/m);
  assert.ok(proposition.includes("La session soumet les propositions au produit **une à la fois**"));
  assert.ok(SKILL.includes("Ce skill mesure et propose. **Il ne change rien**"));
});

test("architecte, § 1 : la lecture à chaque session, les trois indicateurs au premier compte rendu, les quatre signaux", () => {
  const ligne = section(lire("skills/chaine/architecte/SKILL.md"), "## 1. Vérifier l'environnement")
    .split("\n")
    .find((l) => l.startsWith("**La CI de chaque dépôt, lue à chaque session.**"));
  assert.ok(ligne, "le paragraphe de la lecture");
  for (const attendu of [
    "skills/chaine/analyse-ci/scripts/analyse-ci.mjs lecture",
    "écrit les trois indicateurs dans son premier compte rendu : l'attente, les CI complètes par PR et le taux d'échec par contrôle",
    "Il ne lance l'analyse complète du même skill que sur l'un de ces quatre signaux : un seuil dépassé",
    "la pose de la chaîne sur un dépôt qui a déjà une CI",
    "la mise en service d'un changement de CI",
    "ou une demande",
  ])
    assert.ok(ligne.includes(attendu), attendu);
});

test("le plafond d'appels : le skill dit ce qu'il faut savoir, et l'architecte écrit la taille de l'échantillon", () => {
  assert.match(SKILL, /^argument-hint: '.*\[--appels <n>\]'$/m);
  const plafond = section(SKILL, "## Le plafond d'appels");
  for (const attendu of [
    "Toutes les sessions partagent cette limite",
    "1 000 appels par lecture. `--appels <n>` donne un autre plafond",
    "Ce chiffre ne garantit rien",
    "**Au premier refus pour limite atteinte**, le script s'arrête en erreur (sortie 2), sans rapport",
    "échantillon : <n> PR sur <N>",
  ])
    assert.ok(plafond.includes(attendu), attendu);
  assert.ok(section(lire("skills/chaine/architecte/SKILL.md"), "## 1. Vérifier l'environnement").includes("il écrit sa taille avec les indicateurs (« échantillon : <n> PR sur <N> »)"));
});

test("socle-chaine-de-production renvoie à l'analyse avant de remplacer la CI d'un dépôt", () => {
  const terrain = section(lire("skills/chaine/socle-chaine-de-production/SKILL.md"), "## Avant de commencer — vérifier le terrain");
  const ligne = terrain.split("\n").find((l) => l.includes("**Le dépôt a déjà une CI**"));
  assert.ok(ligne?.includes("`/maj-skills:analyse-ci complete`"), ligne);
});
