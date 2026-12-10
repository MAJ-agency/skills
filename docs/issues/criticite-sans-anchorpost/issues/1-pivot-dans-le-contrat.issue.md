# Lire le pivot des règles dans le contrat

Status: Fait (plugin 9.45.0)
Type: task
Blocked by: —
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/criticite/SKILL.md`, `skills/chaine/criticite/scripts/pivot-regles.mjs`, `skills/chaine/criticite/scripts/pivot-regles.test.mjs`, `skills/chaine/criticite/references/CONTENU.md`, `skills/chaine/relecture/references/criteres-*.md`, `skills/chaine/relecture/references/prompt-*.md`, `skills/chaine/revue-de-ticket/references/criteres-documentation.md`, `skills/chaine/revue-de-ticket/references/prompt-documentation.md`, `skills/chaine/revue-de-ticket/references/CONTENU.md`, `skills/chaine/architecte/SKILL.md`, `skills/chaine/chantier/SKILL.md`, `skills/chaine/tickets/SKILL.md`, `skills/chaine/tickets/references/agents/issue-tracker.md`, `skills/chaine/socle-chaine-de-production/references/chaine.json`, `skills/chaine/socle-chaine-de-production/references/CONTENU.md`, `skills/chaine/anchorpost/SKILL.md`, `scripts/depot.test.mjs`, `scripts/relecture.test.mjs`, `NOTES-DE-VERSION.md`, `.claude-plugin/plugin.json`

Spec : [`../criticite-sans-anchorpost.spec.md`](../criticite-sans-anchorpost.spec.md).

## Ce qui est fait

- `pivot-regles.mjs` : la clé `regles.schema` de `.claude/chaine.json` d'abord, l'index `anchorpost/anchorpost.json` ensuite, sinon `absent` ; sortie 2 sur un contrat ou un index illisible, ou une clé de mauvaise forme.
- L'étape 1 du skill `criticite` lance ce script ; sa description ne fait plus de l'index Anchorpost la condition.
- `D8`, `M1` à `M3`, `U4`, `U5` : « seulement si le projet est au pivot 3 », lu dans le contrat puis l'index.
- Gabarit de `.claude/chaine.json` : `"regles": { "schema": 3 }`, documentée.

## Preuves

`skills/chaine/criticite/scripts/pivot-regles.test.mjs` : la clé du contrat seule (pivot 3), la clé qui décide contre l'index, l'index seul (rétrocompatibilité), ni l'un ni l'autre (`absent`), et les refus d'un contrat, d'un index ou d'une clé illisibles. `scripts/depot.test.mjs` et `scripts/relecture.test.mjs` tiennent les textes changés.

## Comments
