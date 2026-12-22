// Banc du skill `passe-de-forme` (ticket 2) : ses gardes, ses étapes, ses sous-commandes (celles de l'usage du
// script), son prompt, les trois moments du conducteur, le rôle `forme` du gabarit de carte et le README.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const RACINE = fileURLToPath(new URL("..", import.meta.url));
const lire = (chemin) => readFileSync(join(RACINE, chemin), "utf8");
const SKILL = "skills/chaine/passe-de-forme";
const exiger = (chemin, phrases) => {
  const texte = lire(chemin);
  for (const p of phrases) assert.ok(texte.includes(p), `${chemin} : « ${p} » attendu`);
};

test("le skill est un rôle marqué, ses gardes sont écrites, aucun --force ni reset", () => {
  const skill = lire(`${SKILL}/SKILL.md`);
  assert.match(skill, /^---\nname: passe-de-forme\ndescription: .+\nargument-hint: '<base>'\ndisable-model-invocation: true\n---\n/);
  exiger(`${SKILL}/SKILL.md`, [
    "N'appliquer que par `appliquer`, ne défaire que par `retirer`.",
    "Ne jamais éditer un fichier à la main ; ne jamais écrire le corps dans le dépôt ; ne jamais ajouter, reformuler ou « améliorer » un texte.",
    "Un `etat` autre qu'`applicable` ne s'applique pas ; dans le doute sur le sens, ne pas appliquer.",
    "`mktemp -d`",
    "la PR **hors brouillon** vers la base",
    "Aucun brouillon, donc aucune sortie de brouillon ni second push",
    "juste après l'ouverture : la déclaration `Périmètre — passe de forme`",
    "`Forme — passe #<p>`",
    "`Forme — passe sans PR`",
    "`git ls-remote --heads origin <branche>`",
    "`git fetch -q --unshallow origin`",
    "scripts/chaine/demande.mjs",
    "scripts/chaine/corrections-de-forme.mjs compter develop --seuil 1",
    "## Hors chantier",
    "## Ne jamais",
  ]);
  assert.doesNotMatch(skill, /--force|reset/);
});

test("chaque sous-commande que le skill cite existe dans l'usage du script", () => {
  const usage = spawnSync("node", [join(RACINE, "skills/chaine/fusionner/scripts/corrections-de-forme.mjs")], { encoding: "utf8" });
  const texte = usage.stdout + usage.stderr;
  const skill = lire(`${SKILL}/SKILL.md`);
  const cites = new Set([...skill.matchAll(/corrections-de-forme\.mjs (\w+)/g)].map((m) => m[1]));
  for (const c of ["lister", "appliquer", "retirer"]) if (skill.includes(`\`${c} `)) cites.add(c);
  assert.ok(cites.has("compter") && cites.has("lister") && cites.has("appliquer") && cites.has("retirer"));
  for (const c of cites) assert.ok(texte.includes(`corrections-de-forme.mjs ${c} `), `sous-commande « ${c} » absente de l'usage`);
});

test("le prompt commence par une phrase, nomme le fichier du skill dans le marketplace et la ligne « Lancée par : »", () => {
  const texte = lire(`${SKILL}/references/prompt.md`);
  const i = texte.indexOf("```text\n") + "```text\n".length;
  const bloc = texte.slice(i, texte.indexOf("\n```", i)).split("\n");
  assert.match(bloc[0], /^Tu es la session de passe de forme/);
  assert.ok(!bloc[0].startsWith("/"));
  assert.ok(bloc.some((l) => l.startsWith("Lancée par : ")));
  assert.ok(bloc.join("\n").includes("~/.claude/plugins/marketplaces/maj/skills/chaine/passe-de-forme/SKILL.md"));
  assert.ok(bloc.some((l) => l.startsWith("Outils : ") && l.includes("select:mcp__claude-code-remote__send_message")));
});

test("le conducteur : compter, seuil, sonnet et low, role:forme, attente de la fusion, point 6 bis", () => {
  const chantier = lire("skills/chaine/chantier/SKILL.md");
  exiger("skills/chaine/chantier/SKILL.md", [
    "corrections-de-forme.mjs compter sujet/<nom>",
    "`--seuil 1`",
    "`model` `sonnet`, `effort` `low`",
    "\"role:forme\"",
    "la vague suivante, ou la livraison, attend la fusion de sa PR",
    "6 bis. Avant une recette",
    "rôle `forme`",
    "**Avant de proposer `livrer` à la main**",
    "ou après la marque `Forme — passe sans PR` que la session de la passe pose sur les PR sources",
    "**Le produit peut dire de sauter la passe**",
    "`- AAAA-MM-JJ — livraison à la main sans passe de forme, sur la parole du produit : <n> corrections en attente`",
    "poussée par `sujet.sh carte <nom>` ; puis `sujet.sh livrer`",
    "`sujet.sh livrer` n'est pas gardé",
  ]);
  exiger("skills/chaine/chantier/references/CONTENU.md", ["la passe due part d'abord ; le produit peut la faire sauter"]);
  exiger("skills/chaine/sujet/SKILL.md", ["le conducteur lance la passe due avant de le proposer, sauf si le produit dit de la sauter"]);
  assert.ok(!chantier.includes("il dit combien de corrections de forme restent en attente"));
  assert.ok(!chantier.includes("Hors chantier"), "chantier ne dit rien du hors chantier");
  assert.ok(chantier.indexOf("\n6 bis. ") > chantier.indexOf("\n6. Vague entièrement") && chantier.indexOf("\n6 bis. ") < chantier.indexOf("\n7. Le produit"));
});

test("le rôle forme : gabarit de coûts, tableau des rôles, plugin, README, liste des références, version", () => {
  const couts = lire("skills/chaine/tickets/references/gabarits/couts.md");
  assert.ok(couts.includes("« Rôle » : fille, conducteur, architecte, capitaine, relecteur, relecture (une session de relecture d'une PR), forme (une session de passe de forme), "));
  assert.ok(couts.includes("Le gate `tickets` ne juge au plafond que fille et conducteur."));
  assert.ok(couts.includes("« forme demo du 2026-11-29 »"));
  exiger("skills/chaine/socle-chaine-de-production/references/docs-agents/chaine-de-production.md", ["| Passe de forme", "skill `passe-de-forme`"]);
  const plugin = JSON.parse(lire(".claude-plugin/plugin.json"));
  const skills = plugin.skills;
  assert.equal(skills[skills.indexOf("./skills/chaine/relecteur") + 1], "./skills/chaine/passe-de-forme");
  assert.ok(JSON.parse(lire("skills/monorepo/socle-monorepo/references/scripts/verify/references-agent-integrees.json"))["skills-plugins"].includes("maj-skills:passe-de-forme"));
  exiger("README.md", ["| [`passe-de-forme`](skills/chaine/passe-de-forme/SKILL.md)", "    passe-de-forme/\n      SKILL.md "]);
  assert.ok(lire("NOTES-DE-VERSION.md").includes(`## ${plugin.version} — `));
});
