# Le gabarit du contrat suspend la relecture indépendante

Status: Fait — PR #347
Type: fonctionnalité
Blocked by: —
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/socle-chaine-de-production/references/chaine.json`, `references/docs-agents/chaine-de-production.md`, `references/fragments/claude-md-fusion.md`, `references/adr/ADR_ALL_ARC-N-relecture-independante.md`, `references/CONTENU.md`, `SKILL.md`, `scripts/bascule.test.mjs`

Spec : [`../relecture-suspendue-par-defaut.spec.md`](../relecture-suspendue-par-defaut.spec.md), décisions `A-1` à `A-3`. Part de `main`.

## Où

- `references/chaine.json` : `"mode": "suspendue"`.
- `chaine-de-production.md` (« L'interrupteur de la relecture »), `CONTENU.md`, `SKILL.md` (étape 2) et l'ADR (point 16) : `suspendue` dans le gabarit, `active` sans la sous-clé.
- `fragments/claude-md-fusion.md` (« Relecture indépendante ») : ce que fait la session qui livre tant que la relecture est suspendue.

## Décisions

- `A-1`, `A-2`, `A-3` de la spec.

## Surfaces

| Surface | Preuve |
| --- | --- |
| Le gabarit du contrat porte `"mode": "suspendue"` | `scripts/bascule.test.mjs` « le gabarit du contrat porte la clé relecture, lue par le capitaine telle quelle ; la phrase des clés du socle les compte (A-100, A-108, A-128) ; décision du 2026-12-07 : `double` et `plafondTours` à leurs défauts » (l'égalité profonde de `gabarit.relecture`) |
| Une sous-clé absente se lit toujours `active` | `skills/chaine/fusionner/scripts/relecture-suspendue.test.mjs` et `skills/chaine/relecteur/scripts/relecteur.test.mjs`, cas « mode absent », inchangés |
