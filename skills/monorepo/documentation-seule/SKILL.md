---
name: documentation-seule
description: Diff de documentation seule — le hook pre-push et la CI ne jouent que les contrôles qu'un diff de documentation peut faire échouer, d'après les déclarations de scripts/chemins-documentation.json (le classement des chemins, et pour chaque contrôle les chemins qu'il lit). À charger avant d'ajouter, de retirer ou de modifier un contrôle de la commande de contrôle (scripts/check.mjs), du hook pre-push ou de la CI, pour déclarer ce qu'il lit ; et pour poser le système dans un dépôt. Porte le module de décision et son contrôle (check:documentation-seule), le gabarit des déclarations et le gabarit de la fiche .claude/rules/documentation-seule.md. Use when adding a check to pnpm check, the pre-push hook or CI, or when a documentation-only PR runs the whole pipeline.
---

# Diff de documentation seule

Quand un diff ne touche que de la documentation, le hook pre-push et la CI ne jouent que les contrôles que ce diff peut faire échouer. Chaque contrôle déclare les chemins qu'il lit. Un contrôle qui ne lit aucune documentation ne joue pas. Un contrôle qui lit un fichier du diff joue.

Les règles de déclaration vivent dans la fiche du dépôt, **`.claude/rules/documentation-seule.md`**, tirée du gabarit [`references/documentation-seule.md`](references/documentation-seule.md). Ce skill ne les recopie pas : il dit quand les appliquer, et comment poser le système.

## Quand le charger

- **Ajouter, retirer ou modifier un contrôle** de la commande de contrôle, du hook pre-push ou de la CI. Le contrôle reçoit sa déclaration dans le même commit (section suivante).
- **Poser** le système dans un dépôt neuf : `socle-monorepo` le fait (section « Poser dans un dépôt »).

## Déclarer un contrôle

1. Lire la fiche `.claude/rules/documentation-seule.md` en entier. Le dépôt n'a pas de fiche : le dire, et proposer la pose ; jusque-là, le gabarit [`references/documentation-seule.md`](references/documentation-seule.md) tient lieu de fiche.
2. Relever dans le code du script les chemins qu'il ouvre, comme le dit la section « Déclarer un contrôle » de la fiche. Écrire `"lit": []` s'il n'ouvre aucun fichier de documentation. Élargir dans le doute.
3. Écrire la déclaration dans le fichier des déclarations que nomme la fiche (`scripts/chemins-documentation.json` dans un dépôt du socle).
4. Jouer `pnpm check:documentation-seule` : il nomme tout contrôle sans déclaration et toute déclaration orpheline.
5. Écrire dans la PR, contrôle par contrôle, les chemins relevés et la ligne de code qui ouvre chacun.

Un skill qui insère une étape dans `scripts/check.mjs` ou un contrôle dans le pre-push insère aussi sa déclaration, par les mêmes étapes.

## Poser dans un dépôt

`socle-monorepo` pose le système dans un dépôt neuf (`references/TABLE-RACINE.md` de ce skill-là). Ce que la pose copie :

| Source (ce skill)                                        | Destination                              |
| -------------------------------------------------------- | ---------------------------------------- |
| `references/scripts/verify/documentation-seule.mjs`      | `scripts/verify/documentation-seule.mjs` |
| `references/scripts/verify/documentation-seule.test.mjs` | `scripts/verify/`, à côté du module      |
| `references/chemins-documentation.json`                  | `scripts/chemins-documentation.json`     |
| `references/documentation-seule.md`                      | `.claude/rules/documentation-seule.md`   |

Les trois marques `{{…}}` de la fiche se remplissent pour le dépôt. Pour un dépôt du socle :

- les `paths:` : `scripts/check.mjs`, `scripts/chemins-documentation.json`, `.husky/pre-push`, `package.json`, `.circleci/config.yml`, `.github/workflows/ci.yml` et `scripts/verify/**`, un motif par ligne ;
- la commande de contrôle : `scripts/check.mjs` ;
- le fichier des déclarations : `scripts/chemins-documentation.json`.

`scripts/check.mjs` et `.husky/pre-push` restent dans `socle-monorepo`, qui les fait appeler le module. `package.json` reçoit `check:documentation-seule` (`node scripts/verify/documentation-seule.mjs --verifier`), et `scripts/check.mjs` l'étape du même nom.

Après la copie, `node scripts/docs/poses-du-plugin.mjs` (posé par `tickets`, s'il est là) met à jour le bloc `socle:poses-du-plugin` de `.prettierignore`.

## Ne jamais

- Ajouter un contrôle sans sa déclaration, ou retirer un contrôle en laissant sa déclaration.
- Déclarer `"lit": []` pour un contrôle qui ouvre un fichier de documentation, pour qu'il saute.
- Recopier dans ce skill, dans un `CLAUDE.md` ou dans un prompt la liste des déclarations ou du classement : le fichier des déclarations fait foi.
