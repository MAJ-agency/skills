# Le contrôle `documentation` gèle les redites qu'une consolidation laisse

Status: Fait
Type: task
Blocked by: 1
Dépendances: aucune nouvelle
Modèle: opus
Fichiers chauds: `skills/chaine/documenter/references/scripts/verify/`, `skills/chaine/documenter/references/consolidation.md`, `skills/chaine/documenter/references/CONTENU.md`, `NOTES-DE-VERSION.md`, `.claude-plugin/plugin.json`

Spec : [`../documenter.spec.md`](../documenter.spec.md).

## Contexte

Dans le premier projet équipé, la consolidation fusionnée laisse plus de 2 600 écarts, dont plus de 2 500 redites. Le contrôle ne savait geler que le glossaire : il restait hors de la commande de contrôle, et rien ne refusait une redite nouvelle. Le produit a choisi de geler l'existant et de brancher le contrôle.

## À livrer

1. `--geler` écrit la clé `redites` (`<document>#<fichier de la règle>` → nombre) à côté de `entrees`, chaque clé une seule fois ; sortie 2 quand les deux existent.
2. Une redite au-delà du nombre gelé de son couple est refusée ; une redite gelée sur une ligne que la PR touche (`--base`) n'est plus couverte.
3. `--elaguer` abaisse les nombres jusqu'aux redites présentes ; la sortie OK nomme les redites gelées et les éteintes.
4. La consolidation et `CONTENU.md` disent le gel sur décision du produit ; note de version 9.50.0.

## Tests

`node --test skills/chaine/documenter/references/scripts/verify/documentation.test.mjs` : clé stable quand les lignes bougent, nombre dépassé, ligne touchée, gel unique, élagage, dette du glossaire déjà gelée.

## Comments

- 2026-12-12 — Fait par l'architecte du programme de documentation du premier projet, à la décision du produit (gel de l'existant, contrôle branché).
