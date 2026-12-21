# Le contrôle documentation tient la fiche à la structure du dépôt

Status: Fait — PR #345
Type: fonctionnalité
Blocked by: —
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/documenter/references/scripts/verify/documentation.mjs`, `documentation-regles.mjs`, `documentation.test.mjs` (et leurs copies sous `scripts/verify/`), `skills/chaine/documenter/references/documentation.md`, `skills/monorepo/socle-monorepo/references/racine/.claude/rules/documentation.md`, `.claude/rules/documentation.md`

Spec : [`../fiche-et-structure.spec.md`](../fiche-et-structure.spec.md), décisions `A-1` à `A-3`. Part de `main`.

## Où

- `documentation-regles.mjs` : `motifsHorsFiche`, `endroitDe`, `endroitsNommes`, `endroitPresent`, `endroitsDisparus`, `documentsHorsFiche`.
- `documentation.mjs` : les règles 3 et 4 de l'en-tête, la marque de la ligne « Hors de la fiche », les deux écarts ajoutés à la liste des erreurs.
- Le gabarit de fiche, la fiche de `socle-monorepo` (`apps/*/docs/**` dans les `paths:`, pour les guides que posent les socles de service) et celle de ce dépôt (`agents/*.md`, `.claude/rules/**`) : la ligne « Hors de la fiche », et le paragraphe du contrôle sous « Ce qui la fait tenir ».
- `SKILL.md` et `references/CONTENU.md` du skill `documenter`.

## Décisions

- `A-1`, `A-2`, `A-3` de la spec.
- Le plugin monte sa version (mineure), avec sa note dans `NOTES-DE-VERSION.md`.

## Surfaces

| Surface | Preuve |
| --- | --- |
| Les endroits se lisent dans la colonne « Son seul endroit » et la ligne « Fichiers de règle », `./` de tête retiré, table sans `|` de tête et `\|` échappé compris ; ce qui n'est pas un chemin du dépôt est ignoré | `documentation.test.mjs` « fiche : les endroits nommés se lisent dans la colonne « Son seul endroit » et la ligne « Fichiers de règle » » |
| La ligne « Hors de la fiche » donne des motifs ; absente, aucun | `documentation.test.mjs` « fiche : la ligne « Hors de la fiche : » donne des motifs ; absente : aucun » |
| Absent et déplacé dans l'historique : refusé, avec sa destination ; absent sans déplacement, ou présent : passe | `documentation.test.mjs` « endroits disparus : absent et déplacé dans l’historique, refusé ; absent sans déplacement, ou présent, passe » |
| Un dossier renommé par `git mv` est refusé avec son commit et sa destination ; un dossier jamais créé passe | `documentation.test.mjs` « contrôle : un dossier nommé par la fiche puis déplacé est refusé, avec le commit ; un dossier jamais créé passe » |
| Un dossier vidé par `git rm` sans déplacement passe | `documentation.test.mjs` « contrôle : un dossier nommé par la fiche et vidé sans être déplacé passe » |
| Un `.md` hors des `paths:` est refusé ; écarté par la ligne, il passe ; la marque du gabarit, accents graves dedans, échoue | `documentation.test.mjs` « contrôle : un document .md hors des paths: est refusé ; couvert par « Hors de la fiche : », il passe » |

## Vérification

- `node --test skills/chaine/documenter/references/scripts/verify/documentation.test.mjs`
- `node scripts/verify/documentation.mjs` sur ce dépôt
- `pnpm test`
