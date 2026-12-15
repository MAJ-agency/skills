# La fiche de documentation, le hook et le contrôle posés dans le dépôt `skills`

Status: ready-for-agent
Type: task
Modèle: sonnet — une fiche à remplir d'après des décisions prises, des scripts à copier tels quels, un branchement de hook, un fichier neuf ; aucun choix de conception.
Blocked by: 1
Dépendances: aucune nouvelle
Fichiers chauds: `.claude/rules/documentation.md` (neuf), `.claude/settings.json`, `scripts/agent/garde-documentation.mjs`, `scripts/agent/garde-documentation-regles.mjs`, `scripts/agent/garde-documentation.test.mjs`, `scripts/verify/documentation.mjs`, `scripts/verify/documentation-regles.mjs`, `scripts/verify/documentation.test.mjs`, `scripts/verify/glossaire-dette.json`, `scripts/copies-documenter.test.mjs` (neuf), `CLAUDE.md`, `package.json` (motif de `test`)

Spec : [`../documenter-sur-skills.spec.md`](../documenter-sur-skills.spec.md) (A-1 à A-11). Part de `main`.

## Le besoin

Après le ticket 1, le dépôt `skills` n'a toujours ni fiche `.claude/rules/documentation.md`, ni hook `garde-documentation`, ni contrôle `documentation` (spec, « Le problème »). Ce ticket les pose, sans encore faire entrer le contrôle dans la CI : la documentation existante n'est pas conforme, la consolidation (ticket 2) l'y fera entrer.

## Ce qui est à faire

0. Charger `maj-skills:documenter` par l'outil Skill avant toute écriture (la fiche, `CLAUDE.md`, `## Comments` de ce ticket) ; le message de commit liste `Recherches jouées :`.
1. **La fiche.** Copier `skills/chaine/documenter/references/documentation.md` vers `.claude/rules/documentation.md` et remplir **chaque** marque `{{…}}` d'après A-1 à A-4, A-8 et A-9 (ligne « Glossaire : `CONTEXT.md` »). Rien d'autre ne change.
2. **Le hook.** Copier `garde-documentation.mjs`, `garde-documentation-regles.mjs` et leur test de `skills/chaine/documenter/references/scripts/agent/` vers `scripts/agent/`, puis le brancher dans `.claude/settings.json` sous `hooks.PreToolUse`, exactement comme le dit le skill `documenter` (« Poser dans un dépôt », point 2).
3. **Le contrôle.** Copier `documentation.mjs`, `documentation-regles.mjs`, `glossaire-dette.json` et leur test de `skills/chaine/documenter/references/scripts/verify/` vers `scripts/verify/`. Ne pas l'ajouter à la CI (A-5). Le jouer une fois et écrire sous `## Comments` les écarts qu'il rend dans `CONTEXT.md`, entrée par entrée : c'est l'entrée du ticket 3. La partie « redites » rend zéro (A-3).
4. **Le banc d'égalité** `scripts/copies-documenter.test.mjs` : chaque copie de `scripts/agent/` et `scripts/verify/` est égale, octet à octet, à son original sous `skills/chaine/documenter/references/scripts/` (A-5, A-11).
5. **`CLAUDE.md`** : une ligne, dans la section qui convient, qui renvoie à la fiche (« La documentation s'écrit selon `.claude/rules/documentation.md`, par le skill `documenter` »), sans en recopier une règle.
6. **Les tests.** Ajouter `'scripts/agent/*.test.mjs' 'scripts/verify/*.test.mjs'` au script `test` de `package.json` ; `node scripts/bancs.mjs jouer rapides` doit les lister. Aucun banc n'est sauté ni assoupli.
7. **Version** : aucune (A-5).

## Preuve

`pnpm test` vert. L'essai du hook, noté sous `## Comments` : deux transcriptions dans le scratchpad, l'une sans appel au skill, l'autre avec la ligne `{"type":"assistant","message":{"content":[{"type":"tool_use","name":"Skill","input":{"skill":"maj-skills:documenter"}}]}}` ; pour chacune, `echo '{"tool_name":"Write","cwd":"<racine>","transcript_path":"<chemin absolu>.jsonl","tool_input":{"file_path":"<racine>/docs/x.md"}}' | node scripts/agent/garde-documentation.mjs; echo $?`, attendu 2 sans le skill, 0 avec. La sortie du contrôle sous `## Comments`.

## Comments
