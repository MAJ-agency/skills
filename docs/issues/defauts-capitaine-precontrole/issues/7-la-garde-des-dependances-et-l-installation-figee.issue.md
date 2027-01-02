# La garde des dépendances laisse passer une installation figée, même enchaînée

Status: needs-info
Type: défaut
Blocked by: —

Spec : [`../defauts-capitaine-precontrole.spec.md`](../defauts-capitaine-precontrole.spec.md).

## Le défaut

Relevé dans un projet, pas rejoué ici. Le hook d'agent qui garde les dépendances refuse `pnpm install --frozen-lockfile --prefer-offline` quand la commande est enchaînée à d'autres dans un script. Cette commande n'ajoute rien.

## À trancher au triage

- Rejouer le refus avec le hook du plugin : la copie du projet peut être plus ancienne.
- La forme exacte de la commande refusée, à demander au projet.

## Comments

- 2027-01-01 — Le projet précise : la commande est refusée enchaînée par `&&`, et passe seule. Rejoué sur `decisionCommande` en 11.0.2, elle passe partout : seule, avant ou après `&&`, redirigée, ou suivie d'un tube. Le refus vient donc d'une copie plus ancienne ou d'une autre partie de la ligne. Attend la ligne exacte refusée et la version de la copie ; sans elles après la prochaine repose du projet, `wontfix`.
