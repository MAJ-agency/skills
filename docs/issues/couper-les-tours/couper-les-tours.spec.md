# Couper les tours d'une PR de documentation

État : décisions de l'architecte du 2026-12-08, au nom du produit (`P-79`). Part de `main` (9.38.0).

## Le problème

Une PR de documentation seule d'un projet en régime 8, d'une quarantaine de fichiers, a enchaîné plus de dix tours de relecture en une journée. Sur une autre PR de documentation de quatre tours, 75 bloquants ont été classés. Le produit veut des résultats vite. Le plan validé a deux PR. Celle-ci réduit d'abord le nombre de tours, et la PR 2 (9.40.0) ajoute les contrôles de cohérence du skill `tickets`.

## Les décisions

1. **Cas rendus par le classeur de criticité** (contrôle P5) : chaque cas rendu par la dernière sortie du classeur est écrit dans la règle (`cases`), ou écarté sous `extensions.casNonRetenus` avec sa raison. Le dernier bloquant de la PR du constat venait de là. Contrôlé en CI, sur toute PR, documentation seule comprise. Livré en 9.41.0 : la 9.39.0 a été fusionnée avec les trois autres changements, avant lui.
2. **Aucun tour neuf tant que le tour précédent attend un verdict.** Un push pendant un tour ne relance rien avant que ce tour s'achève, par son verdict, son délai ou une session hors service. Un tour déjà refusé a son issue : le tour neuf part sans attendre ses autres verdicts.
3. **Après le plafond, un cas manquant part en suite.** Après une décision de plafond finale ou le plafond d'office, un constat de l'axe Règles métier qui ne cite que des critères de complétude des cas part sous « Relevés tardifs », même sur une règle haute. La liste de ces critères se lit dans la grille (`M2` aujourd'hui), jamais dans un script.
4. **Refus d'une PR de documentation trop grande.** `relecture.tailleDocumentation`, `{ fichiers }`, sans valeur par défaut : sans la clé, pas de contrôle. Au-delà, le Relecteur ne distribue pas la PR, écrit `Taille dépassée — <k> fichiers, plafond <n>` avec un découpage proposé par règle, et pose `à-reprendre`.

## Clé de la raison d'un cas non retenu

La clé d'abord décidée, `casNonRetenus` à la racine de l'en-tête, heurte le schéma de la CLI Anchorpost. Dans `@maj-agency/anchorpost` 2.0.4, l'en-tête d'une règle est un `strictObject` (`RuleFileSchema`, `.strict()`) : une clé inconnue y est refusée par `anchorpost check`. Le schéma prévoit une clé libre, `extensions` (`record(string, unknown)`). Décision de l'architecte du 2026-12-08 (`P-79`), voie 1 : la raison s'écrit sous `extensions.casNonRetenus` (`[{ id, reason }]`). Vérifié sur le paquet `@maj-agency/anchorpost` 2.0.4 : `ruleFileSchema.safeParse` accepte un en-tête qui porte `extensions.casNonRetenus`, et refuse `casNonRetenus` à la racine (« Unrecognized key »). Ce banc n'est pas rejoué dans le dépôt : la CLI n'est pas une dépendance du plugin, et aucune n'est ajoutée.

## Tickets

1. [Aucun tour neuf tant que le tour précédent attend un verdict](issues/1-attente-du-tour-precedent.issue.md)
2. [Après le plafond, un cas manquant part en suite](issues/2-cas-manquant-apres-le-plafond.issue.md)
3. [Refus d'une PR de documentation trop grande](issues/3-taille-de-documentation.issue.md)
4. [Les cas rendus par le classeur de criticité, en CI](issues/4-cas-rendus-par-le-classeur.issue.md)
