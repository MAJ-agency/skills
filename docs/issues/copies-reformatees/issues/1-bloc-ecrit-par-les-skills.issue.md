# Le bloc `socle:poses-du-plugin` écrit par les skills, la copie reformatée nommée par la relecture

Status: Fait (plugin 9.32.0)
Type: task
Modèle: opus — un outil posé dans les projets, l'étape « poser » de dix skills, une garde d'agent et un geste de la relecture ; une comparaison approchée qui ne doit jamais sortir un fichier du diff relu.
Blocked by: —
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/tickets/references/scripts/docs/poses-du-plugin.mjs`, `skills/chaine/relecture/scripts/gestes.sh`, `skills/chaine/socle-chaine-de-production/references/agent/regles.mjs`, les `SKILL.md` des skills qui posent des scripts, `scripts/dossiers-poses.test.mjs`, `scripts/relecture.test.mjs`, `scripts/pose-du-socle.mjs`

Spec : [`../copies-reformatees.spec.md`](../copies-reformatees.spec.md). Part de `main` (9.31.1).

## Le besoin

Dans un projet en régime 8, une PR de mise à niveau de la chaîne ne relit pas les scripts copiés du plugin. Pour cela, Prettier ne doit jamais les reformater : le bloc `socle:poses-du-plugin` de `.prettierignore` est écrit par chaque pose, sans geste à la main. Quand une copie a quand même été reformatée, la relecture le dit, avec le remède.

## Ce qui est fait

- **L'outil** `poses-du-plugin.mjs` (skill `tickets`, `references/scripts/docs/`) et son banc : écriture, mise à jour, idempotence, CRLF, bloc mal formé, `--check`.
- **Les étapes « poser »** de `tickets`, `socle-chaine-de-production` (étape 2.12), `socle-tests`, `anchorpost`, `fusionner`, `sujet`, `revue-adversariale`, `revue-de-ticket` et `relecture` jouent l'outil après leur copie ; `socle-monorepo` le joue à une repose, sans recopier le gabarit sur le `.prettierignore` du projet. La phrase « un projet posé sans ce bloc l'ajoute » est retirée.
- **`check:tickets`** joue `poses-du-plugin.mjs --check` (skill `tickets`, et la pose de banc `pose-du-socle.mjs`).
- **Le hook d'après-édition** : `lintable` (`regles.mjs`) refuse les dossiers posés, même sans le bloc.
- **La relecture** : `reformatees_du_plugin` de `gestes.sh` compare, à la mise en forme près (sans blancs, sans barre oblique inverse, guillemets doubles lus simples, sans point-virgule, sans virgule finale, sans parenthèses), chaque fichier changé sous les dossiers posés à un fichier du plugin de même nom. Une copie reformatée reste au diff relu ; le geste `diff` la nomme, avec le remède, et le verdict la nomme (« Copies reformatées du plugin, relues »). Les 138 scripts `.mjs` du plugin passés à Prettier à ses réglages par défaut sont tous reconnus.

## Preuves

- `skills/chaine/tickets/references/scripts/docs/poses-du-plugin.test.mjs` : l'outil.
- `scripts/dossiers-poses.test.mjs` : une seule liste (outil, gabarit, `regles.mjs`, les deux motifs de `gestes.sh`) ; chaque skill qui pose des scripts joue l'outil ; `check:tickets` le vérifie.
- `scripts/relecture.test.mjs`, « copies-reformatees 1 » : une copie passée au vrai Prettier reste relue et se nomme ; une copie adaptée et une copie conforme ne se nomment pas.
- `skills/chaine/socle-chaine-de-production/references/agent/regles.test.mjs`, `lintable`.

## Comments

- Laissé au produit : sortir du diff relu une copie reformatée. La comparaison est approchée (une parenthèse ou une barre oblique inverse changée ne se voit pas) : elle nomme, elle ne dispense pas.
