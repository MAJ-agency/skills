# Le skill `passation-architecte` et le coût de chaque session sur sa PR

Status: Fait — MAJ-agency/skills#323
Type: task
Modèle: opus
Blocked by: —
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/passation-architecte/` (neuf), `skills/chaine/architecte/SKILL.md` (§ 6), `skills/chaine/socle-chaine-de-production/references/docs-agents/chaine-de-production.md` (§ 5, étape 7 ; § 6, « Relevé des coûts »), `.claude-plugin/plugin.json`, `README.md`, `NOTES-DE-VERSION.md`, `skills/monorepo/socle-monorepo/references/scripts/verify/references-agent-integrees.json`

Spec : [`../passation-architecte.spec.md`](../passation-architecte.spec.md) (décisions du produit 1 et 2, A-1, A-2).

## Le besoin

Les décisions 1 et 2 de la spec.

## Où

- `skills/chaine/passation-architecte/SKILL.md`, `references/messages.md`, `references/prompt-de-suite.md`, `references/CONTENU.md` : neufs.
- `skills/chaine/architecte/SKILL.md` § 6 : le renvoi au skill.
- `chaine-de-production.md` § 5, étape 7 : le commentaire `Coût — …` ; § 6, « Relevé des coûts » : ce qu'il vaut.
- `.claude-plugin/plugin.json` (`skills`, `version` 9.55.0), `README.md` (tableau, invocation, arbre), `NOTES-DE-VERSION.md`, `references-agent-integrees.json` (`skills-plugins`).

## Vérification

- `pnpm test` vert.
- `node scripts/verify/documentation.mjs` et `node scripts/attribution.mjs` verts.
