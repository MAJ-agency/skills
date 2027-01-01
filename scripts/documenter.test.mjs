// Banc du skill `documenter` (9.49.0) : un skill commun à tous les projets, qui applique la fiche du projet
// `.claude/rules/documentation.md` sans la recopier ; le gabarit de la fiche, et la fiche que le socle monorepo en tire,
// chargée par chemin ; le hook, le contrôle et la procédure de consolidation ; les listes qui la nomment ; les
// branchements (socles, architecte, relectures) ; le critère « Redite » des relectures (son texte est tenu par
// `relecture.test.mjs`, ici seulement sa présence là où un projet la lit). Le hook et le contrôle ont leurs bancs, sous
// `skills/chaine/documenter/references/scripts/`.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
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
const GABARIT = "skills/chaine/documenter/references/documentation.md";
const SECTIONS = [
  "La loi",
  "Quelle information va où",
  "Comment citer",
  "Avant d'écrire : les trois questions",
  "Quand une décision change, en renverse ou en amende une autre",
  "Le glossaire",
  "Ce qu'on ne fait jamais",
  "Contrôles avant le commit",
  "Ce qui la fait tenir",
];
const lignes = (t) => t.replace(/\n$/, "").split("\n").length;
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
    "par l'identifiant de la règle **et** par les mots de son énoncé",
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

test("la fiche du socle : chargée par chemin, ses sections, remplie pour l'arborescence du socle, sans marque restante", () => {
  const fiche = lire(FICHE);
  const entete = fiche.match(/^---\n([\s\S]*?)\n---\n/)?.[1] ?? "";
  const chemins = [...entete.matchAll(/^ {2}- "([^"]+)"$/gm)].map((m) => m[1]);
  assert.deepEqual(chemins, ["docs/**", "GLOSSARY.md", "**/CLAUDE.md", "**/README.md", ".claude/rules/**", ".claude/skills/**", "apps/*/docs/**"]);
  assert.ok(lignes(fiche) <= 200, "la fiche tient dans le budget de 200 lignes du socle");
  assert.doesNotMatch(fiche, /\{\{/, "aucune marque {{…}} restante dans la fiche posée");
  exiger(FICHE, [
    "**Elle est au dépôt.** Tirée du gabarit du skill `documenter` du plugin `maj-skills`",
    "Une différence se garde dans le dépôt, jamais dans le plugin.",
    "Le skill `maj-skills:documenter`, chargé avant toute écriture de documentation",
    "`docs/metier/regles/<ctx>/RULE_<CTX>_<TRI>-<n>.md`",
    "`docs/features/<feature>/<ctx>/SPEC_<CTX>_<TRI>-<n>-<slug>.spec.md`",
    "`docs/programmes/<nom>.programme.md`",
    "`docs/questions-ouvertes.md`",
    "Glossaire : `GLOSSARY.md`.",
    "Fichiers de règle : `docs/metier/regles/**/RULE_*.md`.",
    "Hors du contrôle des redites : `docs/sources/**`, `docs/agents/gabarits/**`.",
    "Hors de la fiche : aucun.",
    "- `pnpm check:contexte` : le contrôle `scripts/verify/documentation.mjs`",
  ]);
  // Générique : ni projet, ni personne, ni décision d'un projet client.
  assert.doesNotMatch(fiche, /\bP-9[0-9]\b|\bP-10[0-9]\b/, "aucune décision d'un projet client");
});

test("le gabarit de la fiche : ses sections communes, ses paths: et ses marques {{…}} explicites, son budget", () => {
  const gabarit = lire(GABARIT);
  assert.deepEqual(titres(gabarit).slice(1), SECTIONS, "les sections communes, dans l'ordre, et aucune autre");
  assert.ok(lignes(gabarit) <= 200, "le gabarit tient sous 200 lignes");
  const entete = gabarit.match(/^---\n([\s\S]*?)\n---\n/)?.[1] ?? "";
  assert.match(entete, /^paths:\n {2}\{\{[^}]+\}\}$/, "les paths: sont une marque à remplir");
  const marques = [...gabarit.matchAll(/\{\{([^}]+)\}\}/g)].map((m) => m[1]);
  for (const m of ["le motif des fichiers de règle", "les dossiers de la documentation", "le fichier de la règle", "le glossaire", "le fichier du glossaire"])
    assert.ok(marques.includes(m), `marque « {{${m}}} »`);
  assert.ok(marques.some((m) => m.startsWith("les commandes de contrôle du dépôt")), "les commandes de contrôle sont une marque");
  assert.ok(marques.some((m) => m.startsWith("les chemins de la documentation")), "les paths: sont une marque");
  // La table : la colonne « Son seul endroit » porte les marques, sauf la ligne commune des points d'entrée.
  const table = gabarit.split("\n").filter((l) => l.startsWith("| ") && !l.startsWith("| Information") && !l.startsWith("| ---"));
  assert.ok(table.length >= 10);
  for (const l of table.filter((x) => !x.includes("`README.md`"))) assert.match(l.split(" | ")[1], /^\{\{[^}]+\}\}$/, `ligne de table sans marque : ${l}`);
  exiger(GABARIT, ["Glossaire : `{{le fichier du glossaire}}`.", "Interdit dans une entrée : « doit »,", "Fichiers de règle : `{{le motif des fichiers de règle}}`.", "Hors du contrôle des redites :", "`scripts/agent/garde-documentation.mjs`", "`scripts/verify/documentation.mjs`"]);
  // Les exemples sont inventés.
  assert.doesNotMatch(gabarit, /\bP-9[0-9]\b|\bP-10[0-9]\b/);
});

// La fiche que pose le socle est le gabarit, chaque marque remplie : mêmes sections, aucune en plus, et chaque texte
// hors marque identique, aux blancs et à l'alignement des tables près (le projet la passe à Prettier). Une même marque
// répétée est remplie partout de la même façon.
test("parité : la fiche posée par socle-monorepo est tirée du gabarit, chaque marque remplie ou gardée", () => {
  const gabarit = lire(GABARIT);
  const fiche = lire(FICHE);
  assert.deepEqual(titres(fiche), titres(gabarit), "mêmes sections, aucune en plus");
  const norme = (t) => t.replace(/-{3,}/g, "---").replace(/\s+/g, " ").trim();
  const echapper = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const vues = new Map();
  let motif = "";
  let dernier = 0;
  const g = norme(gabarit);
  for (const m of g.matchAll(/\{\{([^}]+)\}\}/g)) {
    motif += echapper(g.slice(dernier, m.index));
    if (vues.has(m[1])) motif += `\\k<m${vues.get(m[1])}>`;
    else {
      vues.set(m[1], vues.size);
      motif += `(?<m${vues.size - 1}>.+?)`;
    }
    dernier = m.index + m[0].length;
  }
  motif += echapper(g.slice(dernier));
  assert.ok(vues.size >= 15, `${vues.size} marques distinctes lues`);
  assert.ok(new RegExp(`^${motif}$`, "s").test(norme(fiche)), "la fiche du socle diffère du gabarit hors de ses marques");
});

test("le gabarit de la fiche porte, ligne « Interdit dans une entrée », la liste fermée de l'ancien gate glossaire", async () => {
  const { motsInterdits } = await import(join(RACINE, SKILL, "references/scripts/verify/documentation-regles.mjs"));
  const anciens = [
    "doit", "doivent", "devra", "devront", "obligatoire", "obligatoires", "obligatoirement",
    "interdit", "interdite", "interdits", "interdites", "interdiction", "autorisé", "autorisée", "autorisés", "autorisées",
    "est permis", "est permise", "sont permis", "sont permises", "ne peut", "ne peuvent", "jamais", "toujours",
    "bloque", "bloquent", "bloquant", "bloquante", "bloquants", "bloquantes",
    "refus", "refuse", "refusent", "refusé", "refusée", "refusés", "refusées",
    "seulement si", "uniquement si", "sauf si", "à condition que", "à condition de", "au moins", "au plus", "au minimum", "au maximum",
    "par défaut",
  ];
  assert.deepEqual(motsInterdits(lire(GABARIT)), anciens);
  assert.deepEqual(motsInterdits(lire(FICHE)), anciens, "la fiche du socle aussi");
});

test("le skill tient sous 200 lignes, cite le gabarit, le hook, le contrôle et la consolidation, sans recopier une règle", () => {
  const skill = lire(`${SKILL}/SKILL.md`);
  assert.ok(lignes(skill) <= 200, `${lignes(skill)} lignes`);
  exiger(`${SKILL}/SKILL.md`, [
    "[`references/documentation.md`](references/documentation.md)",
    "[`references/consolidation.md`](references/consolidation.md)",
    "**Le hook** `scripts/agent/garde-documentation.mjs`",
    "sous `maj-skills:documenter` ou sous `documenter` (un skill local)",
    "**Le contrôle** `scripts/verify/documentation.mjs`",
    "## Poser dans un dépôt",
    '"command": "node \\"$CLAUDE_PROJECT_DIR\\"/scripts/agent/garde-documentation.mjs", "timeout": 30, "onFailure": "block"',
  ]);
  // Une règle de la fiche n'est jamais recopiée dans le skill : aucune ligne de la fiche du socle n'y figure.
  const plats = plat(skill);
  for (const l of lire(FICHE).split("\n").filter((x) => x.length > 60 && !x.startsWith("|")))
    assert.ok(!plats.includes(plat(l)), `le skill recopie la fiche : « ${l.slice(0, 80)}… »`);
  for (const recopie of ["recherche par identifiant et par ses mots", "chaque endroit trouvé corrigé dans le même commit"])
    assert.ok(!skill.includes(recopie), `le skill recopie la fiche : « ${recopie} »`);
});

test("la consolidation : gel ou prévenance, la branche, les zones, l'état brut, les huit catégories, le commit, avant la PR", () => {
  const C = `${SKILL}/references/consolidation.md`;
  exiger(C, [
    "**Demander au produit** le gel des écritures de documentation et la suspension de la relecture",
    "**Sans gel**, prévenir chaque conducteur dont une branche ouverte touche la documentation",
    "Une branche `docs/consolidation-<date>`",
    "**tenue par l'architecte seul**",
    "**le glossaire**, **les ADR**, **chaque feature**",
    "**`docs/agents/`**, **les index générés**, **`CLAUDE.md`**",
    "Une zone, un commit poussé",
    "un commit « (état brut) »",
    "`Recherches jouées :`, puis chaque commande `grep` lancée",
    "les index générés régénérés, avec leur commande",
    "**Le contrôle complet**",
    "**Le pré-contrôle**",
  ]);
  const categories = [...lire(C).matchAll(/^(\d)\. \*\*([^*]+)\*\*/gm)].map((m) => m[2]);
  for (const c of ["Décision à deux endroits", "Phrase périmée", "Énoncé de règle recopié", "Glossaire", "Règle ou ADR rendue fausse", "Outil retiré encore cité", "Décision orale hors du dépôt", "Tables des specs"])
    assert.ok(categories.includes(c), `catégorie « ${c} »`);
});

test("branchements : socle-monorepo pose la fiche, le hook dans settings.json et le contrôle dans check:contexte", () => {
  const settings = JSON.parse(lire("skills/monorepo/socle-monorepo/references/racine/.claude/settings.json"));
  assert.deepEqual(settings.hooks.PreToolUse, [
    { matcher: "Edit|Write|MultiEdit|NotebookEdit", hooks: [{ type: "command", command: 'node "$CLAUDE_PROJECT_DIR"/scripts/agent/garde-documentation.mjs', timeout: 30, onFailure: "block" }] },
  ]);
  const pkg = JSON.parse(lire("skills/monorepo/socle-monorepo/references/racine/package.json"));
  assert.match(pkg.scripts["check:contexte"], /&& node scripts\/verify\/documentation\.mjs$/);
  assert.doesNotMatch(pkg.scripts["check:contexte"], /glossaire/);
  exiger("skills/monorepo/socle-monorepo/references/TABLE-RACINE.md", [
    "tirée du gabarit du skill `documenter` (`skills/chaine/documenter/references/documentation.md`)",
    "| `skills/chaine/documenter/references/scripts/verify/*` (du plugin), sans le `*.test.mjs` | `scripts/verify/`",
    "| `skills/chaine/documenter/references/scripts/agent/*` (du plugin), sans le `*.test.mjs` | `scripts/agent/`",
  ]);
  exiger("skills/monorepo/socle-monorepo/SKILL.md", ["`node scripts/verify/documentation.mjs --geler`"]);
  for (const f of ["glossaire.mjs", "glossaire-regles.mjs", "glossaire.test.mjs", "glossaire-dette.json"])
    assert.ok(!existsSync(join(RACINE, "skills/monorepo/socle-monorepo/references/scripts/verify", f)), `${f} retiré de socle-monorepo`);
  for (const f of ["agent/garde-documentation.mjs", "agent/garde-documentation-regles.mjs", "agent/garde-documentation.test.mjs", "verify/documentation.mjs", "verify/documentation-regles.mjs", "verify/documentation.test.mjs", "verify/glossaire-dette.json"])
    assert.ok(existsSync(join(RACINE, SKILL, "references/scripts", f)), `${f} dans le skill documenter`);
});

test("branchements : socle-chaine-de-production, la CI, l'architecte § 8, la revue de ticket et les relectures", () => {
  exiger("skills/chaine/socle-chaine-de-production/SKILL.md", [
    "4 ter. **La documentation**",
    "vérifier qu'ils y sont, et que la fusion du fragment de hooks a gardé l'entrée de `garde-documentation`",
    "(`node scripts/verify/documentation.mjs --base`)",
  ]);
  for (const ci of ["skills/chaine/socle-chaine-de-production/references/ci/ci.yml", "skills/chaine/socle-chaine-de-production/references/circleci/config.yml"]) {
    exiger(ci, ['node scripts/verify/documentation.mjs --base "origin/$(jq -r .base "$f")"']);
    assert.doesNotMatch(lire(ci), /glossaire\.mjs/);
  }
  const architecte = lire("skills/chaine/architecte/SKILL.md");
  const s8 = architecte.slice(architecte.indexOf("## 8. La repose d'un dépôt au régime 8"), architecte.indexOf("## Ne jamais"));
  assert.ok(plat(s8).includes(plat("**La repose de la documentation**, indépendante du régime")), "§ 8 : la repose de la documentation");
  assert.ok(s8.includes("`references/consolidation.md`"), "§ 8 renvoie à la consolidation");
  for (const f of ["skills/chaine/relecture/references/criteres-documentation.md", "skills/chaine/revue-de-ticket/references/criteres-documentation.md"])
    exiger(f, ["le contrôle documentation (scripts/verify/documentation.mjs)"]);
});

test("la fiche est posée par le socle et nommée là où un projet la cherche ; le skill est dans toutes les listes", () => {
  exiger("skills/monorepo/socle-monorepo/references/TABLE-RACINE.md", ["| `references/racine/.claude/rules/documentation.md` | `.claude/rules/documentation.md`"]);
  exiger("skills/monorepo/socle-monorepo/references/CONTENU.md", ["- **`.claude/rules/documentation.md`** — la fiche transverse de la documentation"]);
  exiger("skills/monorepo/socle-monorepo/references/racine/CLAUDE.md", [
    "`documentation.md` pour toute documentation",
    "**Avant d'écrire la moindre ligne de documentation, charger le skill `maj-skills:documenter`**",
    "`documenter` ≥ 9.49",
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
