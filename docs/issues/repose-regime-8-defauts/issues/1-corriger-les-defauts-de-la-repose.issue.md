# Corriger les défauts relevés à la repose du régime 8

Status: needs-triage
Type: task
Blocked by: —
Dépendances: aucune
Fichiers chauds: `skills/chaine/tickets/references/scripts/verify/tickets-regles.mjs`, `skills/chaine/tickets/references/scripts/verify/tickets.mjs`, `skills/chaine/socle-chaine-de-production/references/agent/regles.mjs`, `skills/chaine/tickets/references/scripts/docs/poses-du-plugin.mjs`, `skills/chaine/tickets/references/gabarits/ticket.issue.md`, `skills/chaine/sujet/scripts/environnement-des-bancs.test.mjs`, `skills/chaine/fusionner/scripts/pre-controle.sh`

Spec : [`../repose-regime-8-defauts.spec.md`](../repose-regime-8-defauts.spec.md). Part de `main`.

## Le besoin

Voir la spec, défauts 1 à 6.

## Comments

- 2027-01-01 — Défaut 3 revu à l'essai du retrait des tests : deux commandes refusées à tort dans une même session. Sa cause est dans la spec. À sortir en ticket à part si le reste attend : la correction est courte, et le refus touche toute session.
