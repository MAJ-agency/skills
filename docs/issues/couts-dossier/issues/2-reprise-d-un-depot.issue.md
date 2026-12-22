# La reprise d'un dépôt existant

Status: ready-for-agent
Type: fonctionnalité
Blocked by: 1
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/tickets/references/scripts/docs/migrer-couts.mjs` (à créer)

Spec : [`../couts-dossier.spec.md`](../couts-dossier.spec.md), décisions `A-6` à `A-8`.

## Où

- `migrer-couts.mjs` et son test, à côté de `migrer-tickets.mjs`. Sans `--appliquer`, il dit ce qu'il ferait et n'écrit rien.
- `skills/chaine/tickets/SKILL.md` : la procédure de reprise.

## Décisions

- `A-6` à `A-8` de la spec.

## Surfaces

| Surface | Preuve |
| --- | --- |
| Les sections des cartes finies et des programmes passent dans `docs/couts/`, au même total ; la carte reçoit sa ligne `Coûts:` | `skills/chaine/tickets/references/scripts/docs/migrer-couts.test.mjs` |
| Un coût illisible ou un en-tête inattendu arrête la reprise, et rien n'est écrit | `skills/chaine/tickets/references/scripts/docs/migrer-couts.test.mjs` |
| Une carte en cours reste en place, et la reprise exige alors la clé de transition | `skills/chaine/tickets/references/scripts/docs/migrer-couts.test.mjs` |
| L'ancien registre part, et la liste des index générés nomme le nouveau | `skills/chaine/tickets/references/scripts/docs/migrer-couts.test.mjs` |

## Vérification

- `pnpm test`
