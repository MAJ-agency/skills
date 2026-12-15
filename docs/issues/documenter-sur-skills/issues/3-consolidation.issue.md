# La consolidation de la documentation du dépôt `skills`, et l'entrée du contrôle dans sa CI

Status: Fait — PR #311
Type: task
Modèle: l'architecte (`consolidation.md` § 2 : la branche est tenue par l'architecte seul), sous-agents rédacteurs par zone
Blocked by: 2
Dépendances: aucune nouvelle
Fichiers chauds: `CONTEXT.md`, `docs/adr/`, `docs/issues/`, `docs/programmes/`, `docs/agents/`, `CLAUDE.md`, `README.md`, `.github/workflows/ci.yml`

Spec : [`../documenter-sur-skills.spec.md`](../documenter-sur-skills.spec.md) (A-6, A-7, P-1).

## Le besoin

Une fois la fiche, le hook et le contrôle posés (ticket 2), la documentation existante se met en conformité une fois, par la procédure `skills/chaine/documenter/references/consolidation.md`, puis le contrôle entre dans la CI.

## Ce qui est à faire

1. Le gel est décidé (P-1) : au début du ticket, le redire aux architectes en activité sur `skills` ; à la fusion, le lever et le leur dire (`consolidation.md` § 1 et § 5).
2. La branche `docs/consolidation-<date>`, tenue par l'architecte seul (§ 2).
3. Les zones, dans l'ordre de A-6, chacune un commit poussé, les huit catégories de § 3 cherchées et corrigées, le message de commit de § 4. Un dossier de `docs/issues/` et la carte de `docs/programmes/` qui le suit forment une zone. Une documentation encore sur une branche non fusionnée entre d'abord par un commit « (état brut) » (§ 3) ; s'il n'y en a aucune, le corps de la PR le dit.
4. Avant la PR (§ 5) : le contrôle complet passe, sans `--geler` ni dette nouvelle ; il entre dans la CI par le job `documentation` de A-5. Si des écarts restent trop nombreux pour une seule PR, la PR est fusionnée sans eux, puis le produit décide : une PR à part gèle la dette (`--geler`) et fait entrer le contrôle.
5. Une PR, son corps listant les zones.

## Hors périmètre

- Le texte des skills (A-7).

## Comments
