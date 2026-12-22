# L'index et le gate lisent `docs/couts/`

Status: ready-for-agent
Type: fonctionnalité
Blocked by: —
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/tickets/references/scripts/docs/couts.mjs`, `skills/chaine/tickets/references/scripts/verify/tickets.mjs`, `skills/chaine/tickets/references/scripts/verify/tickets-regles.mjs`, `skills/chaine/sujet/scripts/sujet.sh`

Spec : [`../couts-dossier.spec.md`](../couts-dossier.spec.md), décisions `A-1` à `A-6`. Part de `main`.

## Où

- `skills/chaine/tickets/references/scripts/docs/couts-regles.mjs` (à créer) : les règles pures, partagées par l'index, le gate et la reprise.
- `couts.mjs` : l'index `docs/couts/index.md` ; `tickets.mjs` et `tickets-regles.mjs` : la forme, la ligne `Coûts:`, les plafonds ; `coherence-doc.mjs` : le fichier de coûts du sujet est couvert comme sa carte.
- `sujet.sh`, commande `carte <nom>`.
- `index-generes.json` et `chaine.json` du socle de la chaîne.

## Décisions

- `A-1` à `A-6` de la spec.

## Surfaces

| Surface | Preuve |
| --- | --- |
| L'index se génère depuis `docs/couts/` seul, et le script tient dans un dépôt où la liste de `docs/` dépasse 1 Mio | `skills/chaine/tickets/references/scripts/docs/couts.test.mjs` |
| Avec la clé de transition, l'index lit aussi la section « Coût » des cartes ; sans elle, non | `skills/chaine/tickets/references/scripts/docs/couts.test.mjs` |
| `--verify` refuse un index périmé et un fichier mal formé | `skills/chaine/tickets/references/scripts/docs/couts.test.mjs` |
| Le gate refuse un fichier mal formé, une carte sans ligne `Coûts:`, une section restée hors transition, un plafond atteint sans sa ligne | `skills/chaine/tickets/references/scripts/verify/tickets-gate.test.mjs` |
| `sujet.sh carte` pousse le fichier de coûts du sujet, et refuse celui d'un autre sujet, l'index et une création | `skills/chaine/sujet/scripts/sujet-carte.test.mjs` |

## Vérification

- `pnpm test`
