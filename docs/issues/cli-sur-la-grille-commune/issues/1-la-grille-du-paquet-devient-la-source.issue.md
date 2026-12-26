# La grille du paquet devient la source, version 0.1.1

Status: ready-for-agent
Type: task
Label: contre-revue
Modèle: sonnet — une clé retirée d'un JSON et de son contrôle, des commentaires et deux bancs ajustés, un numéro de version, puis une publication par un workflow existant.
Blocked by: —
Dépendances: aucune nouvelle
Fichiers chauds: `paquet/preuves-grille.json`, `paquet/preuves-grille.test.mjs`, `paquet/preuves.mjs`, `paquet/preuves.test.mjs`, `paquet/package.json`, `paquet/index.mjs`, `paquet/index.test.mjs`

Spec : [`../cli-sur-la-grille-commune.spec.md`](../cli-sur-la-grille-commune.spec.md), validée le 2026-12-26 (`P-16`) : fait 7, `A-13`, ticket prévu 1. Programme : carte `docs/programmes/preuves-sans-anchorpost.programme.md`, chantier 3. Part de `main`, le paquet à la version `0.1.0`.

## Le besoin

`paquet/preuves-grille.json` se dit encore copie de la CLI Anchorpost. Ce ticket en fait la source (`A-13`), sans changer une valeur, et publie le paquet. Le ticket 2, dans `anchorpost`, fait lire cette grille à la CLI.

## Où

- `paquet/preuves-grille.json` — la clé `reference` et les lignes de `$comment` (décisions 1 et 2).
- `paquet/preuves.mjs` — `causeDeGrilleMalFormee` et le commentaire de tête (décisions 1 et 3).
- `paquet/preuves-grille.test.mjs`, `paquet/preuves.test.mjs` — les bancs (décisions 4 et 5).
- `paquet/package.json`, `paquet/index.mjs`, `paquet/index.test.mjs` — la version (décision 6).

## Ce que la session porte

- **Deux PR.** La PR 1 porte le code, les bancs et la version. Après sa fusion, la session publie (décision 7). La PR 2 porte les entrées de `## Comments` et le `Status:` final.
- **La livraison** de chaque PR suit le prompt de lancement (`Label: contre-revue`).
- Ce dépôt n'a pas de contrat `.claude/chaine.json` : pas de ligne `Sensibles:`.

## Décisions

1. **La clé `reference` disparaît** de `paquet/preuves-grille.json`, et de la liste des clés exigées par `causeDeGrilleMalFormee` : cette liste devient `['grille', 'extensions', 'nomDeTest', 'chemins', 'cheminsDuProjet']`. Une grille qui porte encore `reference` n'est pas refusée pour cela : comme avant, seule une clé absente ou mal formée est une cause. La grille d'un projet, elle, refuse toujours `reference` parmi les clés en trop : ce contrôle ne change pas.
2. **`$comment`.** La première ligne devient : « La grille commune des niveaux de preuve, lue par la bibliothèque @maj-agency/skills/preuves et par la commande maj-preuves. Elle est la source : la CLI Anchorpost en reprend les valeurs. » La ligne `reference : …` est retirée. Les lignes `grille`, `extensions`, `nomDeTest` et `chemins` perdent leur renvoi au code de la CLI (`requiredLevels (cases.ts)`, `TEST_EXTENSIONS de categories.ts`, `TEST_FILE_NAME de categories.ts`, `la table DEFAULT_CATEGORY_PATTERNS de categories.ts`) ; `chemins` devient « chemins : la table des chemins de test, dans l'ordre ; … », le reste de sa phrase inchangé. La dernière ligne, sur `cheminsDuProjet`, ne change pas.
3. **Les commentaires de `paquet/preuves.mjs`** qui disent que la table `chemins` est « celle de la CLI », ou que la grille vient de la CLI, le disent au contraire : la table est celle de la grille commune. Les commentaires qui comparent la **lecture** des tests à celle de la CLI ne changent pas (`P-15`). Aucune autre ligne de code ne change, et la liste des noms exportés non plus.
4. **`paquet/preuves-grille.test.mjs`.** Le commentaire de tête dit que le banc fixe les valeurs de la grille commune, dont la CLI Anchorpost est un lecteur ; les lignes « Référence », « Cas copiés de … » sont retirées. Le titre « la grille reprend requiredLevels de la CLI » devient « la grille : les niveaux acceptés par criticité et par genre de cas », « la table des chemins reprend DEFAULT_CATEGORY_PATTERNS » devient « la table des chemins : le niveau de chaque chemin de test ». Toutes leurs assertions restent, à l'identique ; la fonction locale `requiredLevels` devient `attendus`. Le troisième test devient « la grille commune : ses clés, ses extensions, aucun chemin de projet » : ses trois assertions sur `extensions` et `cheminsDuProjet` restent, celles sur `reference` sont remplacées par une sur les clés, `Object.keys(lireGrilleCommune())` vaut exactement `['$comment', 'grille', 'extensions', 'nomDeTest', 'chemins']`, et par deux sur `$comment` : sa première ligne est, à l'exact, celle de la décision 2 ; aucune de ses lignes ne commence par `reference :` ni ne contient `requiredLevels`, `DEFAULT_CATEGORY_PATTERNS`, `TEST_EXTENSIONS`, `TEST_FILE_NAME`, `categories.ts`, `cases.ts` ou « à l'identique ».
5. **`paquet/preuves.test.mjs`.** Dans « la grille commune mal formée », la forme `delete g.reference` / `reference absent` devient `delete g.extensions` / `extensions absent`. La constante `ANCIENNE` (l'ancienne grille entière d'un projet, l. 64) devient `{ $comment: COMMUNE.$comment, reference: {}, ...COMMUNE, cheminsDuProjet: [] }`, avec `const COMMUNE = lireGrilleCommune();` juste avant, sans autre changement : `$comment` reste sa première clé, `reference` la deuxième, et chaque test qui l'emploie garde ses assertions, dont le message exact « porte reference, grille, extensions, nomDeTest, chemins ». Un test neuf, « une grille commune qui porte encore reference est lue » : `causeDeGrilleMalFormee({ ...lireGrilleCommune(), cheminsDuProjet: [], reference: {} })` rend `null`.
6. **La version est `0.1.1`** dans `paquet/package.json`, `paquet/index.mjs` et les deux assertions de `paquet/index.test.mjs`. Un correctif, pas `0.2.0` : la plage `^0.1.0` que pose le skill `tickets` le reçoit, et aucune sortie de `maj-preuves` ne change. Les mentions « `^0.1.0` » et « antérieur à 0.1.0 » sous `skills/` et `scripts/` ne changent pas. Si un cas de `scripts/publier-paquet.test.mjs` dépend de la version de `paquet/package.json`, seule la version attendue y change.
7. **La publication**, après la fusion de la PR 1 : les décisions 17 et 18 de `../../paquet-des-skills/issues/2-calcul-et-grille-dans-le-paquet.issue.md` valent ici, avec `inputs[version]=0.1.1`.
8. **Sous `## Comments`**, dans la PR 2 : la PR 1, le lien et les lignes de chaque run, puis « version 0.1.1 publiée et installée » ou « version 0.1.1 non publiée — <cause> ». `Status:` devient `Fait — PR #<numéro de la PR 2>`.
9. ~~**Pas de version du plugin, pas de note** : ni `NOTES-DE-VERSION.md`, ni `.claude-plugin/plugin.json`, ni aucun fichier sous `skills/` ne change.~~ Amendée par l'architecte le 2026-12-26 : deux phrases du skill `tickets` (`SKILL.md` et `references/CONTENU.md`) disaient encore que la grille reprend les valeurs de la CLI. La PR 1 les corrige, passe le plugin à 10.1.1 et ajoute sa note dans `NOTES-DE-VERSION.md`. Rien d'autre sous `skills/` ne change.

## Surfaces

| Surface                                                                   | Preuve                                                                                                                                                   |
| ------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Les clés de la grille commune et le texte de `$comment`, décisions 1 et 2 | `paquet/preuves-grille.test.mjs`, « la grille commune : ses clés, ses extensions, aucun chemin de projet »                                               |
| Aucune valeur ne change, `A-13`                                           | même banc, les deux premiers tests, assertions inchangées ; `git diff origin/main -- paquet/preuves-grille.json` ne touche que `$comment` et `reference` |
| `reference` n'est plus exigée, décision 1                                 | `paquet/preuves.test.mjs`, « une grille commune qui porte encore reference est lue », et les autres tests, qui lisent la grille sans elle                |
| `reference` reste refusée dans la grille d'un projet, décision 1          | même banc, « la grille du projet aux clés en trop : le message exact, $comment admise », ses assertions inchangées, sur `ANCIENNE` de la décision 5      |
| Une clé absente reste refusée, décision 5                                 | même banc, « la grille commune mal formée », forme `extensions absent`                                                                                   |
| Les commentaires de `preuves.mjs`, décision 3                             | sans test : la contre-revue lit le diff                                                                                                                  |
| La version, décision 6                                                    | `paquet/index.test.mjs`                                                                                                                                  |
| La publication et le compte rendu, décisions 7 et 8                       | sans test : deux runs réels, leurs liens et leurs lignes sous `## Comments`, lus à la contre-revue de la PR 2                                            |
| Le plugin, décision 9 amendée                                             | sans test : la contre-revue lit le diff                                                                                                                  |

## Vérification

- `node --test paquet/*.test.mjs scripts/paquet-et-plugin.test.mjs scripts/publier-paquet.test.mjs`, puis `pnpm test`.
- `node scripts/verify/documentation.mjs --base origin/main` et `node scripts/attribution.mjs`.
- `graphify update .`

## Hors périmètre

- La CLI Anchorpost : ticket prévu 2 de la spec.
- Toute valeur de la grille.

## Comments

- 2026-12-26 — Ticket écrit par l'architecte, d'après la spec (ticket prévu 1).
- 2026-12-26 — Relu seul avant le code, premier passage : deux bloquants (la preuve du refus de `reference` dans la grille d'un projet, la preuve du texte de `$comment`), corrigés aux décisions 4 et 5 — maj-skills:axe-de-relecture, Sonnet.
- 2026-12-26 — Relu seul avant le code, second passage : un bloquant (l'ordre des clés de `ANCIENNE`), corrigé à la décision 5 et vérifié en jouant les décisions 1, 5 et 6 dans une copie jetable du dépôt — maj-skills:axe-de-relecture, Sonnet.
- 2026-12-26 — Décision 9 amendée par l'architecte : deux phrases du skill `tickets` corrigées, plugin 10.1.1. Trouvé par la revue de ticket (axe Documentation).
- 2026-12-26 — PR 1 : MAJ-agency/skills#370, fusionnée.
- 2026-12-26 — Essai à blanc de la version 0.1.1 sur `main` : https://github.com/MAJ-agency/skills/actions/runs/51963565551. Job `publier` réussi, job `installer` non joué (essai à blanc). Ligne « le paquet existe ; la version 0.1.1 n'est pas publiée ».
- 2026-12-26 — Publication de la version 0.1.1 sur `main` : https://github.com/MAJ-agency/skills/actions/runs/51963630605. Jobs `publier` et `installer` réussis. Lignes « installé : @maj-agency/skills@0.1.1 » et « maj-preuves : hors-pivot, sortie 0 ».
- 2026-12-26 — version 0.1.1 publiée et installée.
