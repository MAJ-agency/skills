# Les index générés hors du diff propre du Relecteur

État : correctif demandé par l'architecte le 2026-12-08, au nom du produit. Part de `main` (9.37.0).

## Le problème

Dans un projet en régime 8, une PR de documentation vers develop touche une règle. Le hook pre-push du projet exige qu'un index généré soit à jour. L'auteur le régénère et le commite. Le Relecteur écrit alors « Périmètre dépassé » sur cet index, que la déclaration de périmètre ne nomme pas. Une PR de documentation qui touche une règle ou une source ne peut donc plus passer vers develop.

## Faits établis

1. `relecteur.mjs`, fonction `liste()` : vers develop, le diff propre est `git diff` depuis la base commune, index générés compris. Vers un sujet, c'est `sujet.sh a-juger`, qui ne retire les index que de la résolution d'une PR de mise à jour : une sous-PR ordinaire les garde aussi.
2. Le contrôle du périmètre (`decision-relecteur.mjs`, règle 6) compare ce diff propre aux fichiers que la déclaration nomme.
3. `lireBase` (`revue-exigee.mjs`) donne déjà les index dispensés : ceux que `scripts/docs/index-generes.json` de la base déclare par un chemin littéral avec une `commande`, et, pour un sujet, ceux que develop déclare aussi. `C1` et le capitaine les régénèrent.

## La décision

Le diff propre que lit le Relecteur ne compte jamais ces index, quelle que soit la base. Le contrôle du périmètre, le delta du périmètre, les chemins sensibles et le nombre de relectures exigé portent sur ce même diff. Un index déclaré sans `commande`, ou par un motif, reste au diff propre : rien ne le régénère.

## Tickets

1. [Retirer les index dispensés du diff propre](issues/1-retirer-les-index-dispenses.issue.md)
