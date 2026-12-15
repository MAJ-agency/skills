# Le contrôle `documentation` lit le nom du glossaire dans la fiche du dépôt

Status: ready-for-agent
Type: task
Modèle: sonnet — une ligne de plus lue dans la fiche, avec sa valeur par défaut, et les bancs qui la prouvent ; la décision est prise (A-9).
Blocked by: —
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/documenter/references/scripts/verify/documentation.mjs` (l. 11, l. 76), `documentation-regles.mjs`, `documentation.test.mjs`, `skills/chaine/documenter/references/documentation.md` (section « Le glossaire »), `skills/chaine/documenter/SKILL.md` (l. 40), `scripts/documenter.test.mjs`, `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`, `graphify-out/`

Spec : [`../documenter-sur-skills.spec.md`](../documenter-sur-skills.spec.md) (A-9). Part de `main`.

## Le besoin

Le contrôle ne juge que les fichiers nommés `GLOSSARY.md` (`documentation.mjs` l. 76). Un dépôt dont le glossaire porte un autre nom, comme `CONTEXT.md` dans `skills`, n'a donc aucun glossaire contrôlé, sans que rien ne le dise.

## Ce qui est à faire

0. Charger `maj-skills:documenter` par l'outil Skill avant toute écriture de documentation ; le message de commit liste `Recherches jouées :`.
1. **Le gabarit de fiche** : dans la section « Le glossaire », une ligne `Glossaire : \`{{le fichier du glossaire}}\`.`
2. **Le contrôle** lit cette ligne (un ou plusieurs chemins entre accents graves). Ligne absente : `GLOSSARY.md` et `*/GLOSSARY.md`, comme aujourd'hui, pour qu'une fiche déjà posée ne change pas de sens. Ligne présente mais sans chemin lisible, ou marque `{{…}}` non remplie : échec, comme pour les autres lignes de la fiche (l. 68-70). Un chemin nommé qui n'existe pas : échec, avec le chemin.
3. **Le skill** (`SKILL.md` l. 40) dit « en tête du glossaire » au lieu de « en tête de `GLOSSARY.md` ».
4. **Bancs** : la ligne absente garde le comportement d'aujourd'hui ; un glossaire `CONTEXT.md` nommé est jugé ; une marque non remplie et un chemin absent échouent ; `scripts/documenter.test.mjs` suit le gabarit. Aucun banc sauté ni assoupli.
5. **Version** : la mineure suivante de `main`, avec sa note ; « Ce qu'un projet fait pour en profiter » : rien s'il a `GLOSSARY.md` ; sinon ajouter la ligne à sa fiche et reposer `documentation.mjs` et `documentation-regles.mjs`.

## Preuve

`pnpm test` vert, et les quatre cas du point 4.

## Comments
