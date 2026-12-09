# Un index généré que la PR supprime, hors du diff relu

État : correctif demandé par le produit le 2026-12-09, transmis par l'architecte. Part de `main` (9.41.0).

## Le problème

Le geste `diff` du skill `relecture` (`gestes.sh`, `diff_relu`) ne dispense de lecture qu'un index à commande déclaré par la base **et** par la tête (`comm -12 index-base index-tete`). Une PR qui supprime un index généré et retire sa déclaration de `scripts/docs/index-generes.json` le fait donc relire en entier. Cas vécu dans un projet : un index de 15 791 lignes supprimé, relu à chaque tour par une relecture double, de l'ordre de 50 à 95 $ par tour, et des axes « non exécuté » quand les sous-agents n'arrivaient pas à le lire.

## La décision

Un fichier que la base déclare index à commande par un chemin littéral, et que la PR supprime (statut `D` dans `git diff origin/<base>...HEAD`), sort du diff relu, même quand la tête ne le déclare plus. Il va dans `index-supprimes.txt`, et « Hors du diff relu » le nomme au verdict, « index généré supprimé ».

Rien d'autre ne change : un index que la PR modifie, ou crée, sans que la base le déclare reste relu (la garde voulue par l'intersection). La liste des index elle-même ne sort jamais du diff relu. `C1` et la fusion de la base seule continuent de lire `dispenses.txt` seul.

## Tickets

1. [Dispenser l'index que la PR supprime](issues/1-dispenser-l-index-supprime.issue.md)
