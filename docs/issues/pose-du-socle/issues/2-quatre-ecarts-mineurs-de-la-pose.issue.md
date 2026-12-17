# Quatre écarts mineurs d'une pose complète

Status: ready-for-agent
Type: task

Relevés par la pose complète du ticket `5` du lot `standard-documentation` (PR #43), sur un dépôt vide : monorepo, contrats, api, web, tests, chaîne. Aucun ne casse `pnpm check` ; chacun laisse un projet posé moins propre que promis.

## Où

Les points 1 et 4 sont livrés depuis (voir le commentaire du 2026-12-15) ; restent les points 2 et 3.

1. **(livré) `docs/agents/couts.md` jamais généré à la pose.** Il est déclaré comme index généré (`scripts/docs/index-generes.json`, `node scripts/docs/couts.mjs`), mais la pose de `socle-chaine-de-production` ne le crée pas : le premier passage du capitaine le régénère et produit un diff hors sujet. La pose le génère une fois (registre vide) et le commit avec le reste.
2. **Pas de ligne `test:db` dans `.claude/rules/tests.md`.** `socle-monorepo/SKILL.md` (zone `<!-- socle:tests -->` et `<!-- socle:tests-commandes -->`) dit que chaque service y insère la ligne de ses suites à infrastructure et leur commande ; `socle-nest-hexagonal` ne le fait pas pour `*.db.spec.ts` et `pnpm --filter … test:db`. Ajouter le fragment et l'étape qui l'insère.
3. **`apps/web/AGENTS.md` écrit par Next.** `create-next-app` (ou l'installation de Next) pose un `AGENTS.md` que le socle ne prévoit pas et que `references-agent` ou le budget de contexte ne connaissent pas. Le skill `socle-web-next` le supprime après la génération, ou le remplace par un renvoi vers `apps/web/CLAUDE.md` ; trancher et le dire dans le `SKILL.md`.
4. **(livré) Ligne vide de Prettier avant une zone `socle:`.** Prettier insère une ligne vide entre un tableau markdown et le commentaire `<!-- socle:… -->` qui le suit ; une pose suivante qui insère « immédiatement au-dessus » du marqueur coupe alors le tableau. Soit les gabarits portent déjà la ligne vide et l'insertion se fait au-dessus de la ligne vide, soit le marqueur passe dans la dernière ligne du tableau ; trancher par l'essai.

## Décisions

- Correctifs de `main`, un patch du plugin.
- Chaque point se **reproduit d'abord** sur une pose (dépôt vide du scratchpad, skills lus dans le clone) ; un point qui ne se reproduit pas sur `main` est noté tel dans la PR et laissé.

## Surfaces

| Surface       | Preuve                                                                             |
| ------------- | ---------------------------------------------------------------------------------- |
| `test:db`     | `.claude/rules/tests.md` du projet posé contient la ligne et la commande `test:db` |
| `AGENTS.md`   | `apps/web/AGENTS.md` absent (ou renvoi), `references-agent` vert                   |

## Vérification

`pnpm test` ; une pose complète sur un dépôt vide, `pnpm check` vert, sorties dans la PR.

## Comments

- 2026-11-10 — Ouvert par l'architecte du lot `standard-documentation` sur le relevé de la pose du ticket `5`.
- 2026-12-15 — État sur `main` (9.53.0), relevé à la consolidation de la documentation. Point 1 livré : `socle-chaine-de-production/SKILL.md`, étape 3, génère chaque index de la liste à la pose, `docs/agents/couts.md` compris (`MAJ-agency/skills#159`, 8.3.2). Point 4 livré : une table et le marqueur qui la ferme se tiennent entre `<!-- prettier-ignore-start -->` et `<!-- prettier-ignore-end -->` (`socle-monorepo/SKILL.md`, « Les zones d'insertion » ; `MAJ-agency/skills#219`, 9.4.0, et `MAJ-agency/skills#307`, 9.52.0). Points 2 et 3 ouverts : aucun skill de service n'insère sa ligne `test:db` à la zone `socle:tests`, et `socle-web-next/SKILL.md` ne dit rien d'`apps/web/AGENTS.md`.
