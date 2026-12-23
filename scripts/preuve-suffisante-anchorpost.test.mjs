// Bancs de la part de `skills` de la preuve suffisante (SPEC_ALL_ANC-5 § 8, tickets 83 à 89 de gouverner-nos-boucles) :
// les textes que les skills posent, lus à plat comme dans `depot.test.mjs` (blancs et sauts de ligne réduits à une
// espace : une phrase exigée peut changer de ligne, une phrase glissée au milieu d'un passage le rompt).
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

const RACINE = new URL("..", import.meta.url).pathname;
const SKILLS_CHAINE = "skills/chaine";
const lignes = (w) => w.split(/\r?\n/);
const plat = (t) => t.replace(/\s+/g, " ");
const exiger = (chemin, phrases) => {
  const texte = plat(readFileSync(join(RACINE, chemin), "utf8"));
  const absentes = phrases.filter((p) => !texte.includes(plat(p)));
  assert.deepEqual(absentes, [], `${chemin} : passages absents : ${absentes.join(" | ")}`);
};
const FICHE_ANCHORPOST = `${SKILLS_CHAINE}/anchorpost/references/rules/anchorpost.md`;

// K5 de la preuve suffisante (SPEC_ALL_ANC-5 § 8) : le skill `anchorpost` suit la CLI 2.0.x, au pivot 3.
test("le skill anchorpost suit la CLI 2.0.x : manifeste au schéma 3, passage au pivot 3", () => {
  const ANCHORPOST = `${SKILLS_CHAINE}/anchorpost`;
  const manifeste = JSON.parse(readFileSync(join(RACINE, ANCHORPOST, "references/manifest.json"), "utf8"));
  assert.equal(manifeste.schema, "3");
  assert.equal(manifeste.sufficiency, "observe", "un projet adopte en observe ; enforce est une décision du produit");
  assert.deepEqual(Object.keys(manifeste.contexts[0].floor), ["date", "proven", "partial"]);
  assert.match(manifeste.$comment, /prouvées \(un cas nominal déclaré, chaque cas attendu prouvé et, dès medium, chaque famille répondue\)/, "le commentaire du gabarit dit « prouvée » comme la CLI");
  exiger(`${ANCHORPOST}/SKILL.md`, [
    "2. `pnpm exec anchorpost migrate manifest` (le plan, rien n'est écrit), puis `pnpm exec anchorpost migrate manifest --apply` : la commande que nomme l'alerte `manifest-schema-old`.",
    "Jamais `init --force`.",
    "## Passer au pivot 3 (`pivot-3`)",
    "3. Chaque règle sans criticité ni cas (l'alerte de projet de l'index compte celles qui ont des preuves ; les autres ont chacune leur alerte, « sans criticité » ou « aucun cas ») se classe par le skill `criticite`, une règle à la fois, avant tout code qui la touche",
    "5. Le passage à `enforce` est une décision du produit, projet par projet",
  ]);
  // Les décisions 2 et 3 du ticket, en leur substance : le manifeste sensible, le plancher qu'on relève, `enforce` écrit par une personne.
  exiger(`${ANCHORPOST}/SKILL.md`, [
    "en `enforce`, une règle `validated` sans criticité ou une règle moyenne ou haute dont une famille n'a pas de réponse (des avertissements en `observe`)",
    "`anchorpost migrate manifest` le réécrit au schéma 3 tel que la CLI le lit déjà, sans rien y générer",
    "5. `.claude/chaine.json` : `anchorpost/manifest.json` dans `cheminsSensibles` (le plancher, `sufficiency` et `featureCriticality` ne se baissent que par une personne).",
    "Puis, à la main, le plancher relevé d'après la mesure du jour, avec une date nouvelle et la personne qui le pose (`floor { date, by, proven, partial }`)",
    "une PR où une personne écrit `\"sufficiency\": \"enforce\"`.",
  ]);
  // Le passage par `migrate manifest` (A-213, question 1), en sa substance : l'arbre propre, ce que la commande écrit et refuse, la raison d'une feature basse.
  exiger(`${ANCHORPOST}/SKILL.md`, [
    "Commiter : la commande suivante exige un arbre propre.",
    ": la commande que nomme l'alerte `manifest-schema-old`.",
    "sa date gardée, jamais re-mesuré",
    "elle refuse, sans rien écrire, une clé que le schéma 3 perdrait",
    "la commande la refuse, et `init` aussi ; le manifeste se réécrit alors au schéma 3 à la main, aux mêmes conversions, avec la `reason` que donne la personne nommée par `by` : une session ne l'écrit pas à sa place, elle la demande dans sa PR.",
  ]);
  exiger(`${ANCHORPOST}/references/fragments/admin.md`, [
    "- [ ] **Le passage à `enforce`** de la preuve suffisante est une décision du produit : la personne écrit `\"sufficiency\": \"enforce\"` dans le manifeste, par une PR.",
  ]);
  // La note 8.3.0 : ce qu'un projet repose, et l'ordre du retrait de la ligne de registre.
  exiger("NOTES-DE-VERSION.md", [
    "- **Reposer la fiche** `.claude/rules/anchorpost.md`, dans un dépôt au pivot 3 (un dépôt au schéma 2 la repose au point 4 de « Passer au pivot 3 »)",
    "et ajouter `anchorpost/manifest.json` aux `cheminsSensibles` de `.claude/chaine.json` (étape 4, point 5)",
    "retire d'abord de `.npmrc` les lignes `@maj-agency:registry=…` et `…_authToken=…`, puis installe la CLI",
    "la CLI (≥ 2.0.2), `anchorpost migrate manifest` qui écrit le manifeste au schéma 3 tel que la CLI le lit déjà",
  ]);
});

test("la fiche anchorpost dit comment écrire une criticité, un cas, une étiquette de cas, et ce que dit compare", () => {
  exiger(FICHE_ANCHORPOST, [
    "## Criticité et cas attendus (pivot 3, CLI Anchorpost ≥ 2.0.0)",
    "Une règle déclarée en `Règles:` par une feature dont `featureCriticality` fixe le niveau prend le plus haut des deux ; une règle sans l'une ni l'autre est « à classer », jamais « basse ».",
    "une étiquette qui nomme un cas que la règle ne déclare pas est refusée par `anchorpost check`",
    "Un agent ne lève jamais un écart en baissant un niveau, un cas ou un plancher : il le dit dans sa PR, et la personne décide.",
    "C'est un chemin sensible : un agent n'y baisse ni un plancher, ni une criticité, ni `sufficiency`.",
    "`scope` (`business` un cas que la MOA reconnaît, `technical` un cas que seule l'équipe voit)",
    "la nomme sur `Prouve:`, jamais sur `Règles:` : la criticité d'une feature ne descend que par `Règles:`.",
    "Ses écarts, entre autres (la liste fermée est celle du README de la CLI) :",
    "- **`criticality`** : `level` (`low`, `medium`, `high`), `by` (`agent`, ou une clé de `roles` du manifeste, que seule la personne écrit), `reason` (obligatoire pour `low`), et `date` (`AAAA-MM-JJ`), facultative",
    "- **`cases`** : chaque cas a `id` (minuscules, chiffres, tirets, unique dans la règle), `title`, `kind` (`nominal` le cas normal, `edge` un cas limite, `invalid` une entrée invalide, `refusal` un refus)",
    "**Un test qui prouve un cas le nomme après un `#`** : `it('[RULE_ALL_LIC-3#lien-expire] refuse un lien expiré')`",
    "## Ce que dit `anchorpost compare`",
    "En `observe`, ce sont des avertissements et la commande sort 0 ; en `enforce`, elle sort 1.",
    "Un ticket qui prouve une règle sans la réaliser la nomme sur `Prouve:`, jamais sur `Règles:`",
    "une règle est « prouvée » quand elle déclare un cas `nominal`, que chacun de ses cas l'est et, dès `medium`, que chacune des dix familles a sa réponse",
    "un cas qui la porte (un cas `invalid` répond à `invalid-input`), ce « sans objet » motivé, ou une question ouverte dont la ligne `Bloque :` nomme la règle, qui la laisse « partielle ».",
    "« partielle » quand elle a une preuve sans l'être (un cas sans preuve au niveau exigé, que `realisation.cases` compte ; aucun cas déclaré ; pas de cas `nominal` ou une famille sans réponse, que `realisation.missing` nomme).",
  ]);
  const lignesFiche = readFileSync(join(RACINE, FICHE_ANCHORPOST), "utf8").split("\n").length;
  assert.ok(lignesFiche < 200, `${FICHE_ANCHORPOST} : ${lignesFiche} lignes, moins de deux cents (budget-contexte)`);
});

// Ticket 3 de paquet-des-skills, décision 6 : la CLI est privée, sur GitHub Packages (Anchorpost `ADR_ALL_ARC-24`).
const CASE_DU_REGISTRE = "« Lire les paquets privés de l'organisation »";
const etape1 = () => plat(readFileSync(join(RACINE, SKILLS_CHAINE, "anchorpost/SKILL.md"), "utf8").split("## Étape 1")[1].split("## Étape 2")[0]);
test("le skill anchorpost dit la CLI privée sur GitHub Packages : la ligne du scope se pose avant l'installation", () => {
  const ANCHORPOST = `${SKILLS_CHAINE}/anchorpost`;
  const ADR = `${ANCHORPOST}/references/adr/ADR_ALL_ARC-N-index-anchorpost.md`;
  const ADMIN = `${ANCHORPOST}/references/fragments/admin.md`;
  exiger(`${ANCHORPOST}/SKILL.md`, ["La CLI est un paquet **privé** de l'organisation, publié sur GitHub Packages (Anchorpost `ADR_ALL_ARC-24`).", "généré par la CLI, paquet privé de l'organisation"]);
  exiger(ADR, ["**La CLI est un paquet privé de l'organisation, sur GitHub Packages** (Anchorpost `ADR_ALL_ARC-24`)", "- **Paquet public sur npmjs.com** —", "Un jeton de lecture partout où `pnpm install` tourne"]);
  exiger(ADMIN, ["est un paquet privé de l'organisation", CASE_DU_REGISTRE, "**Jamais une valeur de clé dans le dépôt.**"]);
  const e = etape1();
  const [laCase, ligne, ajout] = [CASE_DU_REGISTRE, "`@maj-agency:registry=https://npm.pkg.github.com` dans `.npmrc`", "pnpm add -D -w @maj-agency/anchorpost"].map((x) => e.indexOf(x));
  assert.ok(laCase >= 0 && laCase < ligne && ligne < ajout, "l'accès, puis la ligne du scope, puis l'installation");
  const description = /^description: (.*)$/m.exec(readFileSync(join(RACINE, ANCHORPOST, "SKILL.md"), "utf8"))[1];
  assert.doesNotMatch(description, /npmjs/, "la description ne nomme plus npmjs.com");
  for (const f of [`${ANCHORPOST}/SKILL.md`, ADR, ADMIN]) {
    const texte = plat(readFileSync(join(RACINE, f), "utf8"));
    assert.doesNotMatch(texte, /sans jeton|sans clé|aucun(?:e)? (?:jeton|clé) (?:n'est|à)|paquet (?:npm )?\**public\**(?! sur npmjs\.com\*\* —| ne peut pas)/i, `${f} : la CLI n'est plus dite publique ni sans jeton`);
    assert.doesNotMatch(texte, /(?:retire|retirer|retirées)[^.]{0,60}(?:lignes? de GitHub Packages|ces deux lignes|@maj-agency:registry)/i, `${f} : la ligne du scope ne se retire plus`);
  }
});

test("une CLI venue de npmjs.com : pnpm update dans la PR qui pose la ligne du scope, avec --latest pour une 1.x", () => {
  assert.ok(etape1().includes("**Un dépôt dont la CLI vient de npmjs.com** joue `pnpm update -w @maj-agency/anchorpost` **dans la PR qui pose la ligne du scope** : sinon `pnpm install --frozen-lockfile` échoue."));
  exiger(`${SKILLS_CHAINE}/anchorpost/SKILL.md`, [
    "1. La ligne du scope présente dans `.npmrc` (étape 1, point 1), puis `pnpm update -w @maj-agency/anchorpost`, jusqu'à la 2.0.4 au moins",
    "Un dépôt en 1.x joue à la place `pnpm update -w --latest @maj-agency/anchorpost`, dans la même PR que la ligne du scope",
  ]);
});

// Ticket 92, puis ticket 3 de paquet-des-skills : la CLI 2.0.4, et `floor.by` une clé de `roles` (A-284 d'Anchorpost).
test("le skill anchorpost installe la CLI à ^2.0.4, partout, et dit que floor.by est une clé de roles", () => {
  const ANCHORPOST = `${SKILLS_CHAINE}/anchorpost`;
  // Aucune installation de la CLI à une autre plage que ^2.0.4, dans aucun texte du plugin hors des tickets : `@^2` seul,
  // ou `@^2.0.3`, garde une 2.0.x plus ancienne déjà installée ; de même la forme de dépendance `"@maj-agency/anchorpost": "<plage>"`.
  const textes = (dossier) =>
    readdirSync(join(RACINE, dossier), { withFileTypes: true }).flatMap((e) =>
      e.isDirectory() ? (e.name === "node_modules" ? [] : textes(join(dossier, e.name))) : /\.(md|json|mjs|sh|ya?ml)$/.test(e.name) ? [join(dossier, e.name)] : [],
    );
  const plages = [...textes("skills"), "README.md"].flatMap((f) =>
    [...readFileSync(join(RACINE, f), "utf8").matchAll(/@maj-agency\/anchorpost(?:@|"\s*:\s*")(\S*)/g)].filter((m) => !/^\^2\.0\.4[`"]/.test(m[1])).map((m) => `${f} : ${m[0]}`),
  );
  assert.deepEqual(plages, [], "la CLI s'installe à ^2.0.4");
  exiger(`${ANCHORPOST}/SKILL.md`, [
    "installe la CLI `@maj-agency/anchorpost` (≥ 2.0.4, privée à l'organisation, sur GitHub Packages)",
    "Ce skill suit la **CLI 2.0.4 et les suivantes**",
    "2. `pnpm add -D -w @maj-agency/anchorpost@^2.0.4` (`@^2` seul garde une 2.0.x plus ancienne déjà installée ;",
    "(`migrate manifest` est de la 2.0.2 et garde la mise en forme du manifeste depuis la 2.0.3)",
    "(`floor { date, by, proven, partial }`) ; `by` est une clé de la table `roles` du manifeste, que la personne écrit elle-même, et qui y figure déjà sur la base",
    "la personne qui en relève un écrit son nom en `floor.by`, une clé de `roles`.",
    "Facultative pour un projet où personne ne signe de `by` : toute personne qui signe un `by` du manifeste (par exemple un plancher, une criticité de feature, une validation des preuves) y figure ; sans elle, aucun `by` n'est connu.",
    "lit en plus une aide de garde importée par un espace de noms, par défaut, par un baril, ou méthode d'un objet ou d'une classe exportés",
    "deux formes restent non lues (README de la CLI, « Limites tenues par la revue »)",
    "qui y figure déjà sur la base : une personne ajoutée à `roles` dans la PR même n'y signe pas, elle s'y ajoute par une PR à part, avant.",
  ]);
  exiger("README.md", ["la CLI (≥ 2.0.4), le manifeste au schéma 3"]);
  exiger(FICHE_ANCHORPOST, [
    "**`floor.by` est une clé de `roles`** : la personne qui relève un plancher figure dans la table `roles` du manifeste, avec son rôle, et écrit elle-même son nom en `floor.by` ; un agent n'y écrit jamais de nom.",
    "La règle vaut dès maintenant : `compare` tient déjà pour un écart la baisse d'un plancher sans `floor.by` connu des `roles` de la base (une personne ajoutée à `roles` dans la PR même n'y signe pas : elle s'y ajoute par une PR à part, avant), et la CLI 2.0.4 alertera, dans la santé de l'index (une alerte, jamais un refus), un `floor.by` que `roles` ne connaît pas.",
  ]);
  const manifeste = JSON.parse(readFileSync(join(RACINE, ANCHORPOST, "references/manifest.json"), "utf8"));
  assert.match(manifeste.$comment, /avec une date nouvelle et la personne qui le pose \(`by`, une clé de `roles`\)/, "le gabarit dit floor.by une clé de roles");
  assert.equal("by" in manifeste.contexts[0].floor, false, "init n'écrit pas floor.by : le gabarit ne porte aucun nom");
  exiger("NOTES-DE-VERSION.md", [
    "**Le skill `anchorpost` installe la CLI à `^2.0.3`**",
    "**`floor.by` est une clé de `roles`**",
    "et `page !== context`, qui gardait la sienne, la fait tomber",
    "l'index peut perdre des règles prouvées",
  ]);
  assert.doesNotMatch(plat(readFileSync(join(RACINE, ANCHORPOST, "SKILL.md"), "utf8")), /ne rend plus de preuve/, "la 2.0.3 lit des formes en plus, elle ne garantit pas tout");
});
