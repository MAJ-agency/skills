# La méthode et les gabarits disent où s'écrit un coût

Status: ready-for-agent
Type: fonctionnalité
Blocked by: 1, 2
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/chantier/SKILL.md`, `skills/chaine/architecte/SKILL.md`, `skills/chaine/passation-architecte/SKILL.md`, `skills/chaine/socle-chaine-de-production/references/docs-agents/chaine-de-production.md`, `NOTES-DE-VERSION.md`

Spec : [`../couts-dossier.spec.md`](../couts-dossier.spec.md), décisions `A-1` à `A-3`.

## Où

- Gabarits `carte.map.md` et `programme.md`, et `couts.md` (à créer).
- Les skills `chantier`, `architecte`, `passation-architecte`, `socle-chaine-de-production`, `tickets`, `sujet`, et leurs références ; la fiche `documentation.md` du gabarit et du socle ; `CONTEXT.md`.
- Les notes de version et la version du plugin.

## Décisions

- Le conducteur écrit dans le fichier de son chantier quand il fait archiver une session, et pour lui-même à sa relève ou à la clôture. L'architecte écrit dans le fichier du programme, pour les sessions qu'aucun chantier ne compte (décision du produit du 2026-12-22).

## Surfaces

| Surface | Preuve |
| --- | --- |
| Les gabarits de carte n'ont plus de section « Coût » et portent la ligne `Coûts:` ; le gabarit de coûts a ses colonnes | `scripts/depot.test.mjs` |
| Aucun skill n'envoie plus un coût dans une carte | `scripts/bascule.test.mjs` |
| Un socle posé à neuf passe son propre gate avec `docs/couts/index.md` | `scripts/socle-pose-passe-son-gate.test.mjs` |

## Vérification

- `pnpm test`, `node scripts/verify/documentation.mjs`, `node scripts/attribution.mjs`
