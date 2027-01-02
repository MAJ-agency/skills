# `sujet.sh livrer` refuse un sujet qui n'apporte rien

Status: needs-triage
Type: défaut
Blocked by: —

Spec : [`../scripts-communs-a-tous.spec.md`](../scripts-communs-a-tous.spec.md).

## Le défaut

Depuis la 11.0.2, un sujet sans commit à lui reçoit `develop` par une fusion. Il a donc des commits de plus que `develop`, pour le même contenu. `livrer`, lancé à la main sur ce sujet, ouvrirait une PR sans aucun fichier changé. Vu à la lecture du code, pas rejoué. Le capitaine n'est pas touché : `livrer-prets` ne livre qu'un sujet qui a un commit propre.

## Piste

`livrer` sort en 4 avant tout push quand l'arbre du sujet est celui de `origin/develop`, avec un motif qui le dit.

## Comments
