# La garde des dépendances laisse passer une installation figée, même enchaînée

Status: needs-triage
Type: défaut
Blocked by: —

Spec : [`../defauts-capitaine-precontrole.spec.md`](../defauts-capitaine-precontrole.spec.md).

## Le défaut

Relevé dans un projet, pas rejoué ici. Le hook d'agent qui garde les dépendances refuse `pnpm install --frozen-lockfile --prefer-offline` quand la commande est enchaînée à d'autres dans un script. Cette commande n'ajoute rien.

## À trancher au triage

- Rejouer le refus avec le hook du plugin : la copie du projet peut être plus ancienne.
- La forme exacte de la commande refusée, à demander au projet.

## Comments
