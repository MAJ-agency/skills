# Refus d'une PR de documentation trop grande

Status: Fait (plugin 9.39.0)
Type: task
Blocked by: —
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/fusionner/scripts/decision-relecteur.mjs` (`perimetre`, `ecrireTaille`, la marque `Taille dépassée`), `skills/chaine/fusionner/scripts/revue-exigee.mjs` (`lireCleRelecture`), `skills/chaine/relecteur/scripts/relecteur.mjs` (`contrat`, `faitsDuPerimetre`, `decoupage`), `skills/chaine/socle-chaine-de-production/references/chaine.json`, l'ADR de la relecture indépendante (point 15)

Spec : [`../couper-les-tours.spec.md`](../couper-les-tours.spec.md), décision 4.

## Ce qui est fait

- `relecture.tailleDocumentation`, `{ fichiers }`, se valide comme les autres sous-clés : mal formée, la clé est illisible.
- Le Relecteur calcule un découpage : un groupe par fichier de règle du diff, avec les specs et tickets dont la ligne `Règles:` le cite, le reste « hors règle ».
- La décision refuse la distribution, écrit `Taille dépassée — <k> fichiers, plafond <n>` et le découpage, puis tient `à-reprendre` sans réécrire tant qu'aucune demande neuve n'arrive.

## Preuves

`skills/chaine/relecteur/scripts/relecteur.test.mjs`, test « taille… » : refus, découpage et rejeu. À la taille, sans la clé ou pour du code : distribuée. Quatre clés mal formées : contrat illisible. Sans le correctif, le test échoue.

## Comments
