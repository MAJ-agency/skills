# Le classement, les déclarations et la décision dans `socle-monorepo`

Status: ready-for-agent
Type: task
Modèle: opus — un module pur et son banc, un changement de format avec compatibilité, le hook pre-push.
Blocked by: aucun
Dépendances: aucune nouvelle
Fichiers chauds: `skills/monorepo/socle-monorepo/references/racine/scripts/chemins-documentation.json`, `skills/monorepo/socle-monorepo/references/racine/scripts/check.mjs` (l. 10-13, 55-73), `skills/monorepo/socle-monorepo/references/racine/scripts/verify/voie-documentaire.mjs` (nouveau) et son test, `skills/monorepo/socle-monorepo/references/husky/pre-push` (l. 64), `skills/monorepo/socle-monorepo/SKILL.md`, `skills/monorepo/socle-monorepo/references/CONTENU.md` (l. 33), `scripts/check-doc-seule.test.mjs`, `scripts/pose-du-socle.mjs`, `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`, `graphify-out/`

Spec : [`../voie-documentaire.spec.md`](../voie-documentaire.spec.md) (règles 1 à 5 ; A-1 à A-5, A-7, A-10).

## Le besoin

Aujourd'hui, `check.mjs` ne joue qu'une liste fixe d'étapes sur un diff de documentation seule, et le pre-push joue tout (faits 1 à 3 de la spec). Ce ticket pose dans `socle-monorepo` le classement élargi, les déclarations par étape et la décision, puis les branche dans `check.mjs` et dans le pre-push.

## Ce qui est à faire

1. **Le format.** `chemins-documentation.json` prend le classement de la règle 1 (`prefixes: ["docs/"]`, `extensions: [".md"]`, les `exclus` de la règle 1) et la clé `controles` de la règle 2. Le gabarit déclare les étapes que pose `socle-monorepo` : `"lit": []` pour celles de A-7, et pour `check:contexte` les chemins que lisent `budget-contexte.mjs`, `references-agent.mjs` et `documentation.mjs` (A-8). La session les relève dans le code de ces trois scripts et les écrit dans sa PR. La clé `etapes` disparaît du gabarit. Le texte de la clé `_` dit le nouveau format.
2. **Le module** `scripts/verify/voie-documentaire.mjs` (A-5), pur et testé :
   - `classer(fichiers, chemins)` rend `documentation` ou `code` (règle 1) ;
   - `correspond(declare, fichier)` applique la forme des chemins (règle 2) ;
   - `decider({ branche, fichiers, chemins })` rend, pour chaque nom d'étape, s'il joue, avec les replis de la règle 3 ;
   - en ligne de commande, `--base <ref>` lit le diff (commits de la branche, arbre de travail, non suivis : règle 4) et imprime les noms d'étapes à jouer, un par ligne, ou `*` si tout joue.
3. **`check.mjs`.** En mode `CHECK_DOC_SEULE=1`, il appelle le module avec `$CHECK_BASE` (sinon `origin/develop`, sinon `origin/main`) et ne joue que les étapes retenues. Si `controles` manque et que `etapes` est là, il garde le comportement d'aujourd'hui (A-10). Il imprime les étapes jouées et, pour chaque étape sautée, la raison en une ligne. Le commentaire d'en-tête (l. 10-13) suit.
4. **Le pre-push.** Avant `pnpm run check` (l. 64), le hook appelle `classer`. Sur un diff de documentation seule, il lance `CHECK_DOC_SEULE=1 pnpm run check`. Il écrit dans un commentaire comment un skill qui ajoute un contrôle au pre-push le fait dépendre de sa déclaration (règle 5) : `socle-tests` s'en sert au ticket 2.
5. **La pose.** `SKILL.md` (étape 2) et `CONTENU.md` (l. 33) décrivent le module, le format et la nouvelle conduite du pre-push. `scripts/pose-du-socle.mjs` copie le module et son test. Le bloc `socle:poses-du-plugin` les compte.
6. **Les bancs.** `scripts/check-doc-seule.test.mjs` couvre les cas de la section « Vérification » de la spec qui relèvent de `socle-monorepo`, dans un monorepo posé sans la chaîne. Un banc du module couvre `classer`, `correspond` et `decider`. Aucun banc n'est sauté ni assoupli. `pnpm test` est vert.
7. **La version.** La mineure suivante de `main` (A-10), avec sa note. « Ce qu'un projet fait pour en profiter » renvoie au ticket 3.

## Hors périmètre

- Les étapes et les contrôles que posent les autres skills : ticket 2.
- `perimetre.mjs` et les deux CI : ticket 2.

## Comments
