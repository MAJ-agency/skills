# ADR_ALL_ARC-{{N}} — Réglage de CI `<réglage>` : `<valeur>` au lieu du défaut

- Statut : **accepté**
- Date : {{DATE}}
- Portée : la CI du projet et la clé `ci` de `.claude/chaine.json`

## Contexte

Le socle de la chaîne de production donne à chaque réglage de CI une valeur par défaut. Pour `<réglage>`, cette valeur est `<défaut>`. Le projet en choisit une autre.

## Décision

**`ci.<réglage>` vaut `<valeur>`.** <effet de l'option choisie, repris de `formulaire-ci.json`>

Raison : <raison donnée par le responsable du produit ; pour `apresFusionDevelop` à `tout` imposé par `develop` : « `develop` n'exige pas une branche à jour ».>

## Alternatives écartées

- **Garder `<défaut>`** — <ce que ce choix ne donne pas au projet>.

## Conséquences

`ci.ecarts` cite cette ADR pour `<réglage>`, et `pnpm check:ci` refuse le réglage sans elle. Au retour à la valeur par défaut, la session retire l'entrée de `ci.ecarts` et passe le statut de cette ADR à « remplacée ».
