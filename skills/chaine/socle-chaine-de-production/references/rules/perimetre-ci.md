---
paths:
  - "scripts/ci/**"
  - "apps/*/package.json"
  - "packages/*/package.json"
  - ".circleci/config.yml"
  - ".claude/chaine.json"
  - ".github/workflows/ci.yml"
---

# Périmètre de la CI — tenir scripts/ci/jobs.json

`scripts/ci/perimetre.mjs` est le même dans tous les projets ; ce qui est propre au projet est dans `scripts/ci/jobs.json`. Ce fichier dit quels **jobs lourds** une PR vers `develop` ou vers un sujet lance, d'après les chemins qu'elle touche. Aujourd'hui, un seul job lourd : `test-db`, sous le drapeau `api`.

- **`drapeaux`** : un nom de drapeau (minuscules, chiffres, `_`) et ses chemins. Le drapeau est vrai si le diff touche un de ces chemins. Le job le lit par `sauter-si: drapeaux: pret <nom>` sous CircleCI, et par `steps.perimetre.outputs.<nom>` sous Actions.
- **`sansJobLourd`** : les chemins qu'aucun job lourd ne vérifie (un client web ou mobile qui n'appelle la base que par l'API).

Ce qui reste vrai, quel que soit le fichier :

1. Une PR vers `main` ou `staging`, et un push que la CI doit vérifier (« Après une fusion », plus bas), lancent **tous** les jobs lourds. Une PR de documentation seule n'en lance aucun, quelle que soit sa base.
2. Un fichier qui n'est ni de la documentation (le classement de `scripts/chemins-documentation.json`, lu par `scripts/verify/documentation-seule.mjs`, le même que pour le pre-push et `pnpm check` ; un `.md` sous `apps/` ou `packages/` n'en est pas), ni sous un drapeau, ni sous `sansJobLourd` lance tous les jobs lourds. Un dossier nouveau ne fait donc jamais sauter un test : au pire, il les fait tous tourner.
3. `pnpm check:perimetre` refuse un dossier de `apps/` ou de `packages/` qu'aucun chemin ne classe : à la création d'une app ou d'un paquet, l'ajouter dans la même PR.

Comment classer :

- Un dossier dont le code atteint la base, ou qu'importe l'API (contrats, utilitaires partagés), va sous `api`. **Dans le doute, sous `api`.** Le classer à tort sous `sansJobLourd` fait sauter `test-db` sur une PR qui en a besoin, et la comparaison d'après fusion ne le voit pas : elle se fie au même classement. Le classer à tort sous `api` ne coûte qu'un job de trop.
- Un chemin plus fin qu'un dossier est permis (`packages/ui/` sous `sansJobLourd`, `packages/` sous `api`) : le préfixe le plus long ne gagne pas ; un fichier sous un chemin d'un drapeau le rend vrai.
- Un nouveau job lourd prend un nouveau drapeau ici, et la même condition dans les deux CI.
- La couverture du diff (socle-tests) joue dans `test-db`. Une PR vers `develop` qui saute `test-db` la joue dans `qualite`, sans base. Une sous-PR de sujet qui saute `test-db` ne la joue qu'au pre-push, et la PR de livraison la rejoue sur tout le sujet. `pnpm check:ci` refuse une CI où cette étape manque.
- Un chemin sous `sansJobLourd` n'a donc aucune suite sur base (`vitest.db.config.ts`) : sa couverture se mesure sans Postgres.

## Les réglages de la CI — la clé `ci` de `.claude/chaine.json`

Le `$comment` de `.claude/chaine.json` décrit chaque réglage et ses valeurs. Qui l'applique :

- **`testDb`**, **`brouillon`** et **`apresFusionDevelop`** : `scripts/ci/perimetre.mjs` les lit à chaque run. Rien d'autre à changer.
- **`prePush`** : le hook `.husky/pre-push` le lit à chaque push. Avec `qualite+test-db`, les suites Postgres demandent une base locale allumée.
- **`machines`** : le découpage du job s'écrit à la main dans le fichier de CI (`parallelism:` sous CircleCI, `strategy.matrix` sous Actions).

Un réglage différent du gabarit demande une ADR, citée dans `ci.ecarts`. `pnpm check:ci` refuse un écart sans ADR, et une CI ou un hook qui ne font pas ce que dit la clé.

## Les tests des scripts installés — `check:bancs`

Sur une PR, `check:bancs` ne joue ces tests que si le diff touche ce qu'ils lisent. La fiche `.claude/rules/documentation-seule.md` décrit la liste et la commande.

- **La base.** Le job `qualite` pose `CHECK_BASE=origin/<base de la PR>` sur toute PR, quand `evenement` vaut `pr` dans le périmètre. Sur un push, ou dans un pipeline lancé à la main sur `develop`, `main` ou `staging`, il ne la pose pas : tous ces tests jouent.
- **Un job à part.** Un projet qui joue `check:bancs` dans un job séparé y pose `CHECK_BASE` de la même façon. Sans elle, ce job joue tout.
- **Vers `main` ou `staging`**, seule une PR de documentation seule les saute.

## Après une fusion

Un push sur `develop`, `main` ou `staging` lance toujours la CI. `scripts/ci/comparer-fusion.mjs` compare alors le commit poussé à la PR fusionnée. Son en-tête donne les conditions. Quand la PR a pu sauter un job lourd ou les tests des scripts installés, la CI du commit précédent doit aussi être verte. Si les conditions sont toutes remplies, chaque job s'arrête vert. Sinon, ou dans le doute, tout joue. Un pipeline CircleCI lancé à la main joue tout.

Le journal de l'étape « Périmètre des changements » dit le résultat et sa raison, par exemple « Contrôle complet : aucune PR associée à ce commit ». Les autres workflows (mutation, déploiement, workflow du projet) ne sont pas concernés : ils tournent comme avant.

`scripts/ci/jobs.json` est sous `scripts/ci/**`, un chemin sensible de `.claude/chaine.json` : le modifier demande la relecture sensible.
