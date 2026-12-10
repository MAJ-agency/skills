// Banc du skill `documenter` (9.47.0) : un skill commun à tous les projets, qui applique la fiche du projet
// `.claude/rules/documentation.md` sans la recopier ; la fiche, posée par le socle monorepo, chargée par chemin ; les
// listes qui la nomment ; l'architecte qui charge le skill ; le critère « Redite » des relectures (son texte est tenu par
// `relecture.test.mjs`, ici seulement sa présence là où un projet la lit).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const RACINE = fileURLToPath(new URL("..", import.meta.url));
const lire = (chemin) => readFileSync(join(RACINE, chemin), "utf8");
const plat = (t) => t.replace(/\s+/g, " ");
const exiger = (chemin, phrases) => {
  const texte = plat(lire(chemin));
  for (const p of phrases) assert.ok(texte.includes(plat(p)), `${chemin} : « ${p} » attendu`);
};
const SKILL = "skills/chaine/documenter";
const FICHE = "skills/monorepo/socle-monorepo/references/racine/.claude/rules/documentation.md";
const titres = (texte) => [...texte.matchAll(/^#{1,6} (.+)$/gm)].map((m) => m[1].trim());

test("le skill se lance de lui-même, par une entrée libre, et sa description dit ses usages", () => {
  const skill = lire(`${SKILL}/SKILL.md`);
  const entete = skill.match(/^---\n([\s\S]*?)\n---\n/)?.[1] ?? "";
  assert.match(entete, /^name: documenter$/m);
  assert.match(entete, /^argument-hint: '<ce que je veux écrire, en mots libres>'$/m);
  assert.doesNotMatch(entete, /disable-model-invocation/, "le produit et toute session l'appellent : pas de disable-model-invocation");
  const description = entete.match(/^description: (.+)$/m)?.[1] ?? "";
  for (const usage of ["règle métier", "spec", "ticket", "ADR", "glossaire", "carte", "question ouverte", "README", "sous-agent", "le produit", "mots libres", ".claude/rules/documentation.md"])
    assert.ok(description.includes(usage), `description : « ${usage} »`);
});

test("la procédure : sept étapes numérotées, dans l'ordre, et le mode règle métier", () => {
  const skill = lire(`${SKILL}/SKILL.md`);
  const etapes = titres(skill).filter((t) => /^\d+\. /.test(t));
  assert.deepEqual(
    etapes.map((t) => t.split(".")[0]),
    ["1", "2", "3", "4", "5", "6", "7"],
    "sept étapes, numérotées sans trou",
  );
  assert.deepEqual(etapes, [
    "1. Lire la fiche en entier",
    "2. Classer la demande",
    "3. Passer par ce qui fait autorité pour le type",
    "4. Pour chaque information, les trois questions, recherches jouées",
    "5. Quand une décision change, en renverse ou en amende une autre",
    "6. Jouer les contrôles",
    "7. Écrire les recherches jouées dans le message de commit",
  ]);
  exiger(`${SKILL}/SKILL.md`, [
    "**Une seule entrée** : `/maj-skills:documenter <ce que je veux écrire, en mots libres>`.",
    "**Chaque étape est obligatoire**",
    "Je vais écrire : <type> dans <fichier ou dossier>",
    "Une demande qui touche plusieurs types les liste tous",
    "**Une réponse donnée sans recherche jouée ne compte pas.**",
    "sous une ligne `Recherches jouées :`",
    "le skill `tickets` : numérotation (`next-id.mjs`), gabarit, réservation, ticket « prêt pour agent »",
    "`node scripts/docs/next-id.mjs ADR <CTX> <TRI>`",
    "`docs/questions-ouvertes.md`, au format de son en-tête",
  ]);
  exiger(`${SKILL}/SKILL.md`, [
    "## Règle métier",
    "`/maj-skills:documenter amender la règle RULE_ALL_LIC-3 : <ce qui change>`",
    "`/maj-skills:documenter une règle nouvelle : <ce qu'elle exige>`",
    "d'après le gabarit de règle du skill `tickets` (`docs/agents/gabarits/regle.md` du projet)",
    "**Le format de l'en-tête suit le pivot des règles**, lu comme le skill `criticite` le lit (étape 1 : la clé `regles.schema` de `.claude/chaine.json`, sinon l'index Anchorpost)",
    "Une règle nouvelle naît `candidate`.",
    "`grep -rn \"<RULE_…>\" docs GLOSSARY.md`",
    "le skill `criticite` se lance sur la règle, comme il le demande, avant tout code",
    "va dans la carte du programme, ou du chantier, si le projet en a une",
    "## Pour un sous-agent qui rédige",
  ]);
});

test("le skill cite la fiche du projet et ne recopie jamais ses règles ; chaque section qu'il nomme existe dans le gabarit", () => {
  const skill = lire(`${SKILL}/SKILL.md`);
  const fiche = lire(FICHE);
  assert.ok(skill.includes("**`.claude/rules/documentation.md`**"), "le skill nomme la fiche du projet");
  const sectionsFiche = titres(fiche);
  for (const n of ["Quelle information va où", "Avant d'écrire : les trois questions", "Comment citer", "Le glossaire", "Ce qu'on ne fait jamais", "Quand une décision change, en renverse ou en amende une autre", "Contrôles avant le commit"]) {
    assert.ok(skill.includes(`« ${n} »`) || skill.includes(`## 5. ${n}`), `le skill nomme la section « ${n} » de la fiche`);
    assert.ok(sectionsFiche.includes(n), `la section « ${n} », que le skill nomme, existe dans la fiche`);
  }
  // Ni la table, ni les interdits du glossaire, ni la loi : seulement cités.
  for (const recopie of ["Ne contient jamais", "« seulement si », « sauf si »", "Chaque information a exactement un endroit", "Une citation n'est jamais une paraphrase"])
    assert.ok(!skill.includes(recopie), `le skill recopie la fiche : « ${recopie} »`);
});

test("le gabarit de la fiche : chargé par chemin, la loi, la table, les citations, le glossaire, les interdits, ce qui la fait tenir", () => {
  const fiche = lire(FICHE);
  const entete = fiche.match(/^---\n([\s\S]*?)\n---\n/)?.[1] ?? "";
  const chemins = [...entete.matchAll(/^ {2}- "([^"]+)"$/gm)].map((m) => m[1]);
  assert.deepEqual(chemins, ["docs/**", "GLOSSARY.md", "**/CLAUDE.md", "**/README.md", ".claude/rules/**", ".claude/skills/**"]);
  assert.ok(fiche.replace(/\n$/, "").split("\n").length <= 200, "la fiche tient dans le budget de 200 lignes du socle");
  for (const t of [
    "La loi",
    "Quelle information va où",
    "Comment citer",
    "Avant d'écrire : les trois questions",
    "Quand une décision change, en renverse ou en amende une autre",
    "Le glossaire",
    "Ce qu'on ne fait jamais",
    "Contrôles avant le commit",
    "Ce qui la fait tenir",
  ])
    assert.ok(titres(fiche).includes(t), `la fiche : section « ${t} »`);
  exiger(FICHE, [
    "**Elle est au projet.** Posée par le socle avec la convention par défaut (celle du skill `maj-skills:tickets`), elle s'adapte à la structure du projet",
    "Une différence se garde dans le projet, jamais dans le plugin.",
    "Le skill `maj-skills:documenter`, chargé avant toute écriture de documentation",
    "`docs/metier/regles/<ctx>/RULE_<CTX>_<TRI>-<n>.md`",
    "`docs/features/<feature>/<ctx>/SPEC_<CTX>_<TRI>-<n>-<slug>.spec.md`",
    "`docs/programmes/<nom>.programme.md`",
    "`docs/questions-ouvertes.md`",
  ]);
  // Générique : ni projet, ni personne, ni décision d'un projet client.
  assert.doesNotMatch(fiche, /\bP-9[0-9]\b|\bP-10[0-9]\b/, "aucune décision d'un projet client");
});

test("la fiche est posée par le socle et nommée là où un projet la cherche ; le skill est dans toutes les listes", () => {
  exiger("skills/monorepo/socle-monorepo/references/TABLE-RACINE.md", ["| `references/racine/.claude/rules/documentation.md` | `.claude/rules/documentation.md`"]);
  exiger("skills/monorepo/socle-monorepo/references/CONTENU.md", ["- **`.claude/rules/documentation.md`** — la fiche transverse de la documentation"]);
  exiger("skills/monorepo/socle-monorepo/references/racine/CLAUDE.md", [
    "`documentation.md` pour toute documentation",
    "**Avant d'écrire la moindre ligne de documentation, charger le skill `maj-skills:documenter`**",
    "`documenter` ≥ 9.47",
  ]);
  exiger("skills/monorepo/socle-monorepo/references/racine/README.md", ["(tests.md, dependances.md, documentation.md)"]);
  const integrees = JSON.parse(lire("skills/monorepo/socle-monorepo/references/scripts/verify/references-agent-integrees.json"))["skills-plugins"];
  assert.ok(integrees.includes("maj-skills:documenter"), "le gate references-agent d'un projet accepte maj-skills:documenter");
  const plugin = JSON.parse(lire(".claude-plugin/plugin.json"));
  assert.ok(plugin.skills.includes(`./${SKILL}`));
  exiger("README.md", ["| [`documenter`](skills/chaine/documenter/SKILL.md)", "    documenter/\n      SKILL.md ", "`/maj-skills:documenter` avant toute écriture de documentation"]);
  exiger(`${SKILL}/references/CONTENU.md`, ["**Le skill cite la fiche, il ne la recopie jamais**"]);
  assert.ok(lire("NOTES-DE-VERSION.md").includes(`## ${plugin.version} — `), "la note de la version");
  assert.ok(lire("NOTES-DE-VERSION.md").includes("**Nouveau skill `documenter`**"));
});

test("l'architecte charge le skill pour toute documentation, et le fait charger à un sous-agent rédacteur", () => {
  exiger("skills/chaine/architecte/SKILL.md", [
    "**Toute documentation qu'il écrit** (carte, spec, règle, glossaire, ADR, question ouverte, corps de PR de documentation) passe par le skill `documenter` (`/maj-skills:documenter`) : il le charge avant d'écrire, et le message de chaque sous-agent qu'il lance pour rédiger lui dit de le charger",
  ]);
  exiger(`${SKILL}/SKILL.md`, ["« Avant d'écrire, charge le skill `maj-skills:documenter`"]);
});

test("les relectures lisent la fiche sur la base et jugent la redite ; non concernée sans la fiche", () => {
  for (const [chemin, id] of [
    ["skills/chaine/relecture/references/prompt-documentation.md", "D10"],
    ["skills/chaine/relecture/references/prompt-tickets.md", "K8"],
    ["skills/chaine/relecture/references/prompt-regles-metier.md", "M6"],
    ["skills/chaine/relecture/references/prompt-documentation-simple.md", "U8"],
  ]) {
    exiger(chemin, ["les fiches .claude/rules/*.md", `La fiche .claude/rules/documentation.md, que ${id} cite, est l'une de ces fiches : absente de {{BASE}}, ${id} est non concerné.`]);
  }
  exiger("skills/chaine/revue-de-ticket/references/prompt-documentation.md", [
    "La fiche .claude/rules/documentation.md, que D10 cite, est l'une de ces fiches : absente du dépôt, D10 est non concerné.",
    "tout écart bloquant de D10",
  ]);
  exiger("skills/chaine/revue-de-ticket/references/criteres-documentation.md", ["D10 Redite — fiche .claude/rules/documentation.md."]);
});
