# Aucun tour neuf tant que le tour précédent attend un verdict

Status: Fait (plugin 9.39.0)
Type: task
Blocked by: —
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/fusionner/scripts/decision-relecteur.mjs` (avant la règle 6), `skills/chaine/fusionner/scripts/decision-relecteur.test.mjs`, `skills/chaine/relecteur/references/CONTENU.md`, la méthode (§ 5)

Spec : [`../couper-les-tours.spec.md`](../couper-les-tours.spec.md), décision 2.

## Ce qui est fait

Avant la règle 6, la décision attend le dernier tour quand il porte sur un autre sommet que la tête, n'est ni refusé ni validé, et a une session sans verdict, sans échéance passée ni session `morte` ou `plafond`. Elle rend `rien`, raison `attente-du-tour-precedent`, avec les attendues et l'échéance. Le calcul d'échéance est celui de l'attente d'un tour refusé (A-265, A-269, A-270).

## Écart accepté

La consigne disait « tant que le dernier tour attend un verdict », sans exception. Un tour déjà refusé n'est pas attendu : son refus est son issue, et le tour neuf part sans attendre ses autres verdicts. Le banc A-265 (`decision-relecteur.test.mjs`) le tient : une PR dont le contenu change pendant l'attente d'un tour refusé repart aussitôt. L'architecte a accepté l'écart le 2026-12-08 : A-265 fait foi.

## Preuves

`decision-relecteur.test.mjs`, test « P-79 (2026-12-08) — aucun tour neuf… » : un push pendant le tour 1 rend `rien`. Le tour 2 part après le verdict, après l'échéance, ou dès que l'attendue est morte. Sur la tête elle-même, l'attente de la règle 5 ne change pas. L'histoire H9 change avec la décision et le dit. Sans le correctif, les deux échouent.

## Comments
