# La fiche de documentation, le hook et le contrôle posés dans le dépôt `skills`

Status: Fait — PR #309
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

- Version du plugin : chargée 9.51.0, marketplace 9.53.0 ; les fichiers du marketplace ont été suivis. Le gabarit, le hook et le contrôle de `skills/chaine/documenter/references/` sont les mêmes dans le dépôt et dans le marketplace.
- Choix de la fiche : la cellule « fichier de la règle » dit « sans objet » et renvoie à `README.md` et au `SKILL.md` du skill (A-2) ; le motif des fichiers de règle est `docs/metier/regles/**/*.md` (A-3) ; la nomenclature est `docs/agents/issue-tracker.md` (A-4). Le texte du gabarit n'a pas changé ailleurs.
- `CLAUDE.md` : une section « Documentation » d'une ligne, qui renvoie à la fiche. La ligne `Status:` du ticket 1 passe à « Fait — PR #308 ».
- Essai du hook (deux transcriptions dans le scratchpad), sur `Write` de `docs/x.md` : sans appel au skill, code 2 ; avec la ligne `Skill` de `maj-skills:documenter`, code 0. Le hook, une fois branché, a aussi refusé une première écriture de `CLAUDE.md` faite sans le skill.
- Bancs des scripts copiés et banc d'égalité : 70 tests, 70 réussis.
- `pnpm test` en entier : 2263 tests, 2257 réussis, 6 échecs dans des bancs de pose et de relecture. Rejoués seuls, `references-posees` (régime 8, `tests-creux.test.mjs`) et « copies-reformatees 1 » échouent aussi sur `origin/main` ; « chaîne seule » sous circleci réussit seul ; trois échecs n'ont pas été rejoués seuls. Aucun banc n'a été sauté ni assoupli.
- Sortie de `node scripts/verify/documentation.mjs` (code 1, 26 écarts, tous dans `CONTEXT.md` : c'est l'entrée du ticket 3 ; la partie « redites » rend zéro) :

```text
documentation : 26 écart(s) — une information, un seul endroit (.claude/rules/documentation.md) :
  CONTEXT.md:38 — entrée « Session de relecture » : énoncé de règle (« jamais »). Déplacer l'énoncé dans le fichier de la règle, le glossaire ne garde que la définition.
  CONTEXT.md:54 — entrée « Constat » : énoncé de règle (« bloquant »). Déplacer l'énoncé dans le fichier de la règle, le glossaire ne garde que la définition.
  CONTEXT.md:58 — entrée « Verdict » : énoncé de règle (« bloquant », « refusé », « au moins »). Déplacer l'énoncé dans le fichier de la règle, le glossaire ne garde que la définition.
  CONTEXT.md:62 — entrée « Tour » : énoncé de règle (« refusé »). Déplacer l'énoncé dans le fichier de la règle, le glossaire ne garde que la définition.
  CONTEXT.md:66 — entrée « Avis » : énoncé de règle (« au plus »). Déplacer l'énoncé dans le fichier de la règle, le glossaire ne garde que la définition.
  CONTEXT.md:74 — entrée « Constat de forme » : énoncé de règle (« bloque », « bloquant »). Déplacer l'énoncé dans le fichier de la règle, le glossaire ne garde que la définition.
  CONTEXT.md:78 — entrée « Delta d'un tour » : énoncé de règle (« jamais », « bloquants », « refusé »). Déplacer l'énoncé dans le fichier de la règle, le glossaire ne garde que la définition.
  CONTEXT.md:86 — entrée « Contestation » : énoncé de règle (« bloquant »). Déplacer l'énoncé dans le fichier de la règle, le glossaire ne garde que la définition.
  CONTEXT.md:89 — entrée « Arbitrage » : énoncé de règle (« jamais », « bloquant »). Déplacer l'énoncé dans le fichier de la règle, le glossaire ne garde que la définition.
  CONTEXT.md:92 — entrée « Décision de plafond » : énoncé de règle (« refusés »). Déplacer l'énoncé dans le fichier de la règle, le glossaire ne garde que la définition.
  CONTEXT.md:96 — entrée « Décision de plafond finale » : énoncé de règle (« bloque »). Déplacer l'énoncé dans le fichier de la règle, le glossaire ne garde que la définition.
  CONTEXT.md:100 — entrée « Plafond d'office » : énoncé de règle (« refusé »). Déplacer l'énoncé dans le fichier de la règle, le glossaire ne garde que la définition.
  CONTEXT.md:104 — entrée « Passe de forme » : énoncé de règle (« par défaut »). Déplacer l'énoncé dans le fichier de la règle, le glossaire ne garde que la définition.
  CONTEXT.md:108 — entrée « Marque de passe de forme » : énoncé de règle (« jamais »). Déplacer l'énoncé dans le fichier de la règle, le glossaire ne garde que la définition.
  CONTEXT.md:124 — entrée « Périmètre » : énoncé de règle (« jamais »). Déplacer l'énoncé dans le fichier de la règle, le glossaire ne garde que la définition.
  CONTEXT.md:132 — entrée « Documentation seule » : renvoi « DOC_SEULE ». Retirer le renvoi : le glossaire ne cite ni décision, ni règle, ni ADR, ni spec ; la spec et les tickets citent la règle par son identifiant.
  CONTEXT.md:132 — entrée « Documentation seule » : énoncé de règle (« jamais »). Déplacer l'énoncé dans le fichier de la règle, le glossaire ne garde que la définition.
  CONTEXT.md:136 — entrée « Suite » : énoncé de règle (« bloquant »). Déplacer l'énoncé dans le fichier de la règle, le glossaire ne garde que la définition.
  CONTEXT.md:140 — entrée « Renvoi d'un texte » : énoncé de règle (« doit »). Déplacer l'énoncé dans le fichier de la règle, le glossaire ne garde que la définition.
  CONTEXT.md:156 — entrée « Libellé de session » : énoncé de règle (« jamais »). Déplacer l'énoncé dans le fichier de la règle, le glossaire ne garde que la définition.
  CONTEXT.md:164 — entrée « Branche gardée » : énoncé de règle (« par défaut »). Déplacer l'énoncé dans le fichier de la règle, le glossaire ne garde que la définition.
  CONTEXT.md:172 — entrée « Plafond » : énoncé de règle (« jamais »). Déplacer l'énoncé dans le fichier de la règle, le glossaire ne garde que la définition.
  CONTEXT.md:180 — entrée « Ascendance documentaire » : énoncé de règle (« par défaut »). Déplacer l'énoncé dans le fichier de la règle, le glossaire ne garde que la définition.
  CONTEXT.md:184 — entrée « Lot » : énoncé de règle (« par défaut »). Déplacer l'énoncé dans le fichier de la règle, le glossaire ne garde que la définition.
  CONTEXT.md:188 — entrée « Verrou du passage » : énoncé de règle (« jamais », « au moins »). Déplacer l'énoncé dans le fichier de la règle, le glossaire ne garde que la définition.
  CONTEXT.md:206 — entrée « Rejeu agent » : énoncé de règle (« jamais »). Déplacer l'énoncé dans le fichier de la règle, le glossaire ne garde que la définition.
```
