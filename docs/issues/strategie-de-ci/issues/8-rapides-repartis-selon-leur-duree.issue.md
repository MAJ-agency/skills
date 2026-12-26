# Les deux parts de `rapides` se répartissent selon la durée des bancs

Status: needs-triage
Type: amélioration
Modèle: sonnet — la répartition par durée existe déjà pour `poses` (`scripts/tranches.mjs`), il s'agit de l'appliquer à `rapides`.
Blocked by: 2
Dépendances: aucune nouvelle
Fichiers chauds: `scripts/bancs.mjs`, `scripts/tranches.mjs`, `scripts/bancs.test.mjs`

Spec : [`../strategie-de-ci.spec.md`](../strategie-de-ci.spec.md) (règle 9 ; A-23).

## Le besoin

`rapides` se coupe en deux par `node --test-shard`, qui répartit les fichiers selon leur ordre, sans connaître leur durée. Un banc ajouté décale toute la répartition. Les mesures sont sous `## Comments` du ticket [1](1-ci-de-skills.issue.md).

## Ce qui est à faire

1. Répartir les bancs de `rapides` en deux parts de durée voisine, chaque fichier dans une part et une seule.
2. Un banc sans durée connue joue quand même.
3. La répartition vaut aussi quand le ticket 2 ne garde qu'une partie des bancs, sur une PR de documentation seule.

## À préciser avant de le rendre prêt

- D'où viennent les durées, et comment elles restent à jour sans travail à la main.
- Les tests attendus.

## Comments
