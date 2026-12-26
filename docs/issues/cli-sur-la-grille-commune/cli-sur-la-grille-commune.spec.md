# La CLI Anchorpost sur la grille commune

Programme : [`../../programmes/preuves-sans-anchorpost.programme.md`](../../programmes/preuves-sans-anchorpost.programme.md), chantier 3. État : validée par le produit le 2026-12-26 (`P-16`), sur sa décision `P-15`.

## Le problème

La grille des niveaux de preuve est écrite deux fois : dans `paquet/preuves-grille.json` de ce dépôt, et dans le code de la CLI Anchorpost. Les deux portent aujourd'hui les mêmes valeurs. Une exigence qui change doit être changée aux deux endroits, et aucun contrôle ne compare les deux fichiers.

## Faits relevés (2026-12-26)

1. Dans `MAJ-agency/anchorpost` (`develop`, `c0090ab8`), la grille tient en deux endroits : `requiredLevels` (`apps/cli/src/build/cases.ts`) pour les niveaux acceptés, `DEFAULT_CATEGORY_PATTERNS`, `TEST_EXTENSIONS` et `TEST_FILE_NAME` (`apps/cli/src/proofs/categories.ts`) pour le niveau d'un chemin de test. `requiredLevels` sert aussi à `apps/cli/src/compare/changes.ts`.
2. La CLI donne en plus une catégorie à chaque motif (`unit`, `api-integration`, `e2e-web`…). La grille du paquet n'en a pas.
3. La CLI lit les tests par l'analyseur de TypeScript (`apps/cli/src/proofs/scan.ts`, 10 647 lignes). Le paquet les lit ligne à ligne ; ses limites sont en tête de `paquet/preuves.mjs`.
4. `maj-preuves`, joué sur `anchorpost` au même commit : 89 cas déclarés, 38 prouvés, comme l'index, et aucun écart dans la comparaison.
5. Les deux applications Scalingo d'Anchorpost installent tout l'espace de travail, dépendances de développement comprises (`ADR_ALL_ARC-23` d'Anchorpost). Une dépendance de la CLI vers un paquet privé demanderait donc un jeton de lecture à chaque mise en ligne, à chaque job de CI et sur chaque poste.
6. Ce dépôt est public : `paquet/preuves-grille.json` se télécharge sans jeton, à un commit donné.
7. La grille du paquet se présente comme une reprise de la CLI : `$comment`, `reference`, et le banc `paquet/preuves-grille.test.mjs`.
8. Dans `anchorpost`, la branche `sujet/preuve-suffisante-cas` (`SPEC_ALL_ANC-11`, chantier en cours) réécrit `matchesGlob`, dans `categories.ts`. Elle ne change aucune valeur de la grille.

## Ce qui change, vu par le produit

Une exigence de preuve se change à un seul endroit, la grille du paquet. La CLI la reçoit par une commande de mise à jour, et le workflow de publication refuse une version de la CLI dont la grille est en retard. Les résultats de la CLI ne changent pas. Aucun jeton nouveau n'est nécessaire.

## Décisions de conception (architecte)

- **A-13 — La source.** `paquet/preuves-grille.json` devient la source de la grille ; la CLI la reprend. `reference` disparaît, `$comment` et le banc du paquet ne disent plus que les valeurs viennent de la CLI. Aucune valeur ne change. Raison : le fait 7 dit l'inverse de `P-15`.
- **A-14 — Une copie contrôlée, pas une dépendance.** Le dépôt `anchorpost` commite un fichier de grille, écrit par une commande et jamais à la main, avec son commit d'origine et son empreinte. `pnpm check` recalcule l'empreinte sans réseau et refuse un fichier retouché. Raison : le fait 5. Écarté : la dépendance `@maj-agency/skills` de la CLI, pour ce même fait.
- **A-15 — La mise à jour.** La commande télécharge la grille de la branche `main` de ce dépôt et réécrit le fichier. Un mode de contrôle compare sans écrire ; le workflow « Publier la CLI » le joue et refuse la publication en cas d'écart. Raison : `pnpm check` ne doit pas dépendre du réseau, et une version publiée doit porter la grille du jour.
- **A-16 — Ce que la CLI conserve.** Sa lecture des tests (`P-15`) et la catégorie de chaque motif, notion d'Anchorpost. Un motif de la grille sans catégorie fait échouer un test de la CLI, qui le nomme. Raison : les faits 2 et 3.
- **A-17 — Aucun changement de résultat.** Les tests actuels de `cases.spec.ts` et de `categories.spec.ts` passent sans modification, et l'index d'Anchorpost régénéré est identique. Raison : `RULE_ALL_ANC-28` d'Anchorpost, validée par la MOA, reste la règle que la grille réalise ; elle n'est pas amendée. Une exigence nouvelle passe d'abord par elle.

## Les tickets prévus

1. `MAJ-agency/skills` : la grille du paquet devient la source, et le paquet est publié (`A-13`).
2. `MAJ-agency/anchorpost`, ticket de `SPEC_ALL_ANC-4` : la copie contrôlée, la commande et ses deux contrôles, le code de la CLI qui lit la grille (`A-14` à `A-17`), puis la publication de la CLI. Il attend le ticket 1.

## Questions au produit

Aucune.

## Hors périmètre

- Une lecture commune des tests (`P-15`).
- La repose de la version nouvelle de la CLI dans les projets.
