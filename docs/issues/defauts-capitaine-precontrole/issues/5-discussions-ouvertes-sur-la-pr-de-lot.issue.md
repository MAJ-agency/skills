# Un lot arrêté par une discussion ouverte sur sa propre PR se refait sans la PR en cause

Status: needs-triage
Type: défaut
Blocked by: 4

Spec : [`../defauts-capitaine-precontrole.spec.md`](../defauts-capitaine-precontrole.spec.md).

## Le défaut

Relevé dans un projet, pas rejoué ici. Un robot d'analyse ouvre ses discussions sur la PR du lot, et pas seulement sur les PR réunies. Quand la base exige que les discussions soient résolues, le lot va au bout de sa CI, puis GitHub refuse la fusion.

Le ticket 4 lit les discussions de chaque PR réunie. Il ne lit pas celles de la PR du lot.

## Attendu

`lot.sh` lit les discussions de la PR du lot après son ouverture. Il nomme la PR d'où vient le fichier en cause, et propose de refaire le lot sans elle.

## À trancher au triage

- Le moment de la lecture : le robot écrit quelques minutes après l'ouverture.
- Un fichier que plusieurs PR du lot changent.

## Comments
