# Copies reformatées : les skills écrivent eux-mêmes le bloc `socle:poses-du-plugin`, et la relecture nomme une copie reformatée

État : correction validée par le produit le 2026-12-08, défaut relevé en exploitation. Part de `main` (9.31.1).

## Le problème

Le skill `relecture` retire du diff relu une copie d'un script du plugin seulement si elle est identique, octet pour octet, au fichier du plugin (`copies.txt`, plugin 9.31.0). Dans un projet en régime 8, `prettier --write` (le hook lint-staged, ou `prettier --write .`) avait reformaté ces copies : guillemets simples en doubles, retours à la ligne. Elles n'étaient plus identiques. Environ 10 000 lignes de scripts sont entrées dans le diff relu d'une PR de mise à niveau de la chaîne. Cette PR a coûté plus de 300 $ de relecture sur dix tours. Le projet a corrigé à la main : il a ajouté les 45 chemins des copies à son `.prettierignore`, sous un bloc de commentaire.

## Faits établis

Relevé du 2026-12-08 sur `main` (9.31.1).

1. **Le bloc existe dans le gabarit seulement.** Le `.prettierignore` du gabarit de `socle-monorepo` porte le bloc `# socle:poses-du-plugin` … `# /socle:poses-du-plugin` : les dossiers `scripts/agent/`, `chaine/`, `ci/`, `docs/`, `github/` et `verify/`. `eslint.config.mjs` du gabarit le lit pour ses `ignores` ; `scripts/dossiers-poses.test.mjs` tient la liste égale aux dossiers que les skills posent. Un projet posé avant ce bloc, ou dont le `.prettierignore` l'a perdu, ne le reçoit d'aucun skill : `socle-chaine-de-production` disait seulement « un projet posé sans ce bloc l'ajoute ».
2. **Les skills qui posent des scripts sous `scripts/`** : `socle-monorepo`, `tickets`, `socle-chaine-de-production` (et ses hooks d'agent), `socle-tests`, `anchorpost`, `fusionner`, `sujet`, `revue-adversariale`, `revue-de-ticket`, et `relecture`, qui recopie les scripts de deux voisins. `socle-nest-hexagonal` pose `scripts/db/`, qui reste au projet.
3. **Les formateurs posés par le socle.** lint-staged (`prettier --write`, `eslint` avec `--no-warn-ignored`) et `pnpm format` (`prettier --write .`) suivent `.prettierignore`. Le hook d'après-édition (`scripts/agent/apres-edition.mjs`) passe à Prettier tout fichier `lintable` qu'un agent écrit, sous `scripts/` compris : il suit lui aussi `.prettierignore`, donc reformate une copie quand le bloc manque. `index-fusion.mjs regenerer` ne touche que les index générés. Aucun `eslint --fix` n'est posé.
4. **La relecture** compare l'empreinte de chaque fichier changé sous ces dossiers à celles des fichiers du plugin (`copies_du_plugin` de `gestes.sh`). Une copie reformatée n'a pas la même empreinte : elle est relue en entier, et rien ne dit pourquoi.

## Décisions

1. **Une seule liste, un outil.** `scripts/docs/poses-du-plugin.mjs`, posé par `tickets` (toujours posé avant les autres skills de la chaîne), écrit ou met à jour le bloc dans `.prettierignore` : il le crée en fin de fichier s'il manque, remplace la liste entre les deux marqueurs, ne touche rien hors du bloc, garde les fins de ligne. Un second passage ne change rien. `--check` sort en 1 si le bloc manque ou diffère, avec le remède. Un bloc mal formé (marqueur seul, en double, inversé) n'est jamais réécrit : sortie 2.
2. **Chaque skill qui pose des scripts le joue** à son étape « poser », pose ou repose. Les chemins ajoutés à la main par un projet restent : l'outil ne les touche pas.
3. **Avant la relecture.** `check:tickets` joue `poses-du-plugin.mjs --check` : un bloc absent rougit `pnpm check` au pre-push et en CI, chez l'auteur.
4. **Le hook d'après-édition** ne passe plus les dossiers posés à Prettier, même sans le bloc. Sa liste est recopiée dans `regles.mjs` (un import manquant ferait tomber toutes les gardes) ; un banc du plugin la tient égale. Amendée le 2026-12-28 par `A-5` de [`scripts-communs-a-tous`](../scripts-communs-a-tous/scripts-communs-a-tous.spec.md).
5. **Une copie reformatée reste relue.** La comparaison à la mise en forme près est approchée : `gestes.sh diff` nomme la copie (`reformatees.txt`, « copies reformatées du plugin, relues »), avec le remède, et le verdict la nomme. Elle ne sort jamais du diff relu sur cette comparaison. Sortir du diff une copie reformatée serait une décision du produit, non prise ici.

## Tickets

1. [Le bloc écrit par les skills, la copie reformatée nommée](issues/1-bloc-ecrit-par-les-skills.issue.md)
