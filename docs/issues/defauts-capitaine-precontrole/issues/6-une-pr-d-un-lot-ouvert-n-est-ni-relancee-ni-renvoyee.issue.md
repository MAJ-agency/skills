# Une PR prise dans le lot ouvert d'un autre capitaine n'est ni relancée ni renvoyée

Status: needs-triage
Type: défaut
Blocked by: —

Spec : [`../defauts-capitaine-precontrole.spec.md`](../defauts-capitaine-precontrole.spec.md).

## Le défaut

Relevé dans un projet, pas rejoué ici. Deux capitaines tiennent la même file. Le premier a une PR dans son lot ouvert. La boucle du second voit un contrôle rouge sur cette PR : elle relance ses contrôles, puis la renvoie. La PR perd son étiquette pendant que le lot la teste.

## Attendu

`boucle.sh` ne relance ni ne renvoie une PR qu'un autre capitaine vivant tient.

## À trancher au triage

- Si le verrou du passage suffit à le savoir, ou s'il faut lire la liste du lot.

## Comments
