# Compter les preuves des cas sans la CLI

Status: Fait (plugin 9.49.0)
Type: task
Blocked by: 1
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/tickets/references/scripts/verify/preuves-cas.mjs`, `skills/chaine/tickets/references/scripts/verify/preuves-cas.test.mjs`, `skills/chaine/tickets/references/scripts/verify/tickets.mjs`, `skills/chaine/tickets/references/scripts/verify/tickets-regles.mjs`, `skills/chaine/tickets/references/scripts/verify/tickets-gate.test.mjs`, `skills/chaine/revue-de-ticket/scripts/contexte-ticket.mjs`, `skills/chaine/revue-de-ticket/scripts/contexte-ticket.test.mjs`, `skills/chaine/relecture/references/criteres-ticket.md`, `skills/chaine/revue-de-ticket/references/criteres-ticket.md`, `skills/chaine/relecture/references/prompt-ticket.md`, `skills/chaine/revue-de-ticket/references/prompt-ticket.md`, `skills/chaine/relecture/references/criteres-regles-metier.md`, `skills/chaine/tickets/references/gabarits/regle.md`, `scripts/depot.test.mjs`, `NOTES-DE-VERSION.md`

Spec : [`../criticite-sans-anchorpost.spec.md`](../criticite-sans-anchorpost.spec.md).

## Ce qui est fait

- `preuves-cas.mjs` : la source (`en-têtes`, `index`, `hors-pivot`), les cas de chaque règle, les tests étiquetés de chaque cas, les étiquettes sans cas, en JSON ; sortie 2 sur un contrat, un index ou un en-tête illisible, ou une règle introuvable. Le lecteur d'en-tête et le script lui-même se prennent à côté du script qui les lance, jamais dans l'arbre relu.
- `contexte-ticket.mjs` : la section « Preuves des cas », pour les seules règles du ticket.
- Gate `tickets` : la preuve suffisante sur l'en-tête des règles, en `observe`, et les étiquettes vers un cas non déclaré.
- `T3` (deux régimes), les deux prompts de l'axe Ticket, `M2`, le gabarit de règle.

## Preuves

- `preuves-cas.test.mjs` : un cas prouvé, un cas sans preuve, une étiquette vers un cas inexistant ou une règle absente, l'index qui garde l'ancien chemin, et les refus.
- `tickets-gate.test.mjs`, test « K3, gate : au pivot 3 par la clé du contrat, sans index… ».
- `contexte-ticket.test.mjs`, test « au pivot 3 par la clé du contrat, sans index : « Preuves des cas »… ».
- `scripts/depot.test.mjs` et `scripts/relecture.test.mjs` tiennent les textes changés.

## Comments
