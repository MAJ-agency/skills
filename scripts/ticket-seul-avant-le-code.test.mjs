// Banc de la relecture d'un ticket seul, avant le code. Un ticket écrit sans dire quel test prouve chaque
// comportement attendu ne se découvrait qu'à la relecture de la PR, plusieurs tours plus tard. Deux mesures : le gate
// `tickets` refuse un ticket prêt dont une ligne de `## Surfaces` ne nomme pas son test (banc du skill `tickets`) ; et
// un sous-agent neuf relit le ticket seul, sur quatre points bloquants, dès qu'il passe à `ready-for-agent` et avant le
// lancement de la session qui le code. Ce banc tient la seconde : le mode `avant` de `revue-de-ticket`, ses critères
// et son prompt, et les trois endroits de la chaîne qui le jouent (chantier, architecte, tickets), plus le gabarit.
// Les textes sont lus à plat (blancs et sauts de ligne réduits à une espace).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const RACINE = fileURLToPath(new URL("..", import.meta.url));
const lire = (chemin) => readFileSync(join(RACINE, chemin), "utf8");
const plat = (t) => t.replace(/\s+/g, " ");
const CHAINE = "skills/chaine";
const REVUE = `${CHAINE}/revue-de-ticket`;
const AVANT = "## Avant le code : le ticket seul (`avant <ID>`)";
const section = (texte, titre) => {
  const debut = texte.indexOf(`${titre}\n`);
  if (debut === -1) return null;
  const fin = texte.indexOf("\n## ", debut + titre.length);
  return texte.slice(debut, fin === -1 ? undefined : fin);
};
const blocDeCode = (texte) => /```text\n([\s\S]*?)```/.exec(texte)?.[1] ?? "";

test("revue-de-ticket : les critères du ticket seul sont une liste fermée de quatre, A1 à A4, chacun bloquant", () => {
  const criteres = lire(`${REVUE}/references/criteres-ticket-seul.md`);
  const bloc = blocDeCode(criteres);
  assert.deepEqual(bloc.match(/^A\d+ /gm), ["A1 ", "A2 ", "A3 ", "A4 "], "quatre critères, dans l'ordre");
  const titres = bloc.split("\n").filter((l) => /^A\d /.test(l)).map((l) => l.replace(/ — .*/, ""));
  assert.deepEqual(titres, [
    "A1  Comportement sans test qui le prouve",
    "A2  Comportement ambigu",
    "A3  Contradiction avec une règle citée",
    "A4  Fichier sensible sans la marque du régime",
  ]);
  assert.match(plat(criteres), /tout écart est \*\*bloquant\*\*/);
  assert.match(plat(criteres), /Aucun diff/);
});

test("revue-de-ticket : le prompt du ticket seul fait lire les règles d'abord, reçoit critères et contexte, et ni diff ni remarque de forme", () => {
  const prompt = plat(lire(`${REVUE}/references/prompt-ticket-seul.md`));
  for (const morceau of ["{{PROJET}}", "<critères>", "<contexte>", "avant de juger, tu lis d'abord", "Tu travailles en lecture seule", "« aucun écart »", "Critères non concernés : A…"])
    assert.ok(prompt.includes(morceau), `le prompt contient « ${morceau} »`);
  assert.ok(!prompt.includes("<diff>"), "aucun diff : le code n'est pas écrit");
  assert.ok(prompt.indexOf("avant de juger, tu lis d'abord") < prompt.indexOf("Tu travailles en lecture seule"), "les règles lues avant la liste de lecture");
  assert.match(prompt, /toute remarque de forme/, "la forme ne bloque pas");
});

test("revue-de-ticket : le mode `avant` est obligatoire, lance un seul sous-agent axe-de-relecture sur Sonnet, avec le repli, et ne bloque que sur les quatre points", () => {
  const skill = lire(`${REVUE}/SKILL.md`);
  assert.match(skill, /^argument-hint: .*avant <SPEC_ALL_SOC-1\.03>/m, "l'argument `avant <ID>`");
  const avant = section(skill, AVANT);
  assert.ok(avant, `la section « ${AVANT} »`);
  const texte = plat(avant);
  for (const morceau of [
    "**obligatoire** pour tout ticket passé à `ready-for-agent`, avant le lancement de la session qui le code",
    "Un seul sous-agent",
    "agent `maj-skills:axe-de-relecture` (paramètre `subagent_type`), **avec `model: \"sonnet\"`**",
    "relance le même message, entier, par l'agent générique",
    "references/prompt-ticket-seul.md",
    "references/criteres-ticket-seul.md",
    "contexte-ticket.mjs <ID>",
    "Seuls les quatre critères bloquent",
    "se corrige **dans le ticket**",
    "Relu seul avant le code",
    "**Coût**",
  ])
    assert.ok(texte.includes(morceau), `la section contient « ${morceau} »`);
  assert.ok(skill.indexOf(AVANT) < skill.indexOf("## Ne jamais"), "avant « Ne jamais »");
  assert.match(plat(section(skill, "## Quand")), /\*\*Avant le code, le ticket seul\*\* \(`avant <ID>`/, "« Quand » le nomme");
});

test("chantier : le point 2 bis relit chaque ticket seul après les tickets écrits et avant la validation du découpage", () => {
  const phase2 = section(lire(`${CHAINE}/chantier/SKILL.md`), "## 3. Phase 2 — specs, tickets, découpage (`Phase: 2-decoupage`)");
  assert.ok(phase2, "la phase 2 du chantier");
  const i = (marque) => phase2.indexOf(marque);
  assert.ok(i("\n2. Tickets **prêts pour agent**") > 0, "le point 2");
  assert.ok(i("\n2 bis. **Chaque ticket relu seul, avant le code** (obligatoire)") > i("\n2. Tickets"), "le point 2 bis après le point 2");
  assert.ok(i("\n4. **Validation**") > i("\n2 bis."), "avant la validation");
  const point = plat(phase2.slice(i("\n2 bis."), i("\n3. Vagues")));
  for (const morceau of ["`pnpm check:tickets` vert", "`/maj-skills:revue-de-ticket avant <ID>`", "Sonnet", "Un ticket qui garde un bloquant n'entre dans aucune vague"])
    assert.ok(point.includes(morceau), `le point 2 bis contient « ${morceau} »`);
});

test("architecte, tickets, méthode de la chaîne et gabarit : la relecture du ticket seul et la preuve de chaque comportement y sont dites", () => {
  const architecte = plat(lire(`${CHAINE}/architecte/SKILL.md`).split("\n").find((l) => l.includes("Un ticket hors chantier qu'il lance lui-même")) ?? "");
  assert.ok(architecte.includes("le mode `avant <ID>` du skill `revue-de-ticket`"), "architecte § 5 : le ticket hors chantier relu seul par le mode `avant`");
  assert.ok(architecte.includes("`model: \"sonnet\"`"), "architecte § 5 : sur Sonnet");
  const tickets = plat(lire(`${CHAINE}/tickets/SKILL.md`));
  assert.ok(tickets.includes("`/maj-skills:revue-de-ticket avant <ID>`"), "tickets : la relecture avant le code");
  assert.ok(tickets.includes("`sans test : <raison>`"), "tickets : l'exception écrite");
  const methode = plat(lire(`${CHAINE}/socle-chaine-de-production/references/docs-agents/chaine-de-production.md`));
  assert.ok(methode.includes("**Relu seul, avant le code.**"), "chaine-de-production.md § 3 : l'étape");
  assert.ok(methode.includes("`sans test : <raison>`"), "chaine-de-production.md § 3 : le gate et l'exception");
  const gabarit = lire(`${CHAINE}/tickets/references/gabarits/ticket.issue.md`);
  const surfaces = section(gabarit, "## Surfaces");
  assert.match(surfaces, /^\| Surface +\| Preuve +\|$/m, "le gabarit garde la colonne « Preuve »");
  assert.ok(plat(surfaces).includes("`sans test : <raison>`"), "le gabarit dit l'exception");
  assert.ok(plat(lire("agents/axe-de-relecture.md")).includes("la relecture d'un ticket seul avant le code"), "la définition nomme ce lanceur");
});
