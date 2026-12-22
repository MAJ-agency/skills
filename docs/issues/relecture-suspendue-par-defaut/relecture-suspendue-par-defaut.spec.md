# La relecture indépendante est suspendue dans le gabarit

Status: ready-for-agent

## Le besoin

Un projet neuf posé par `socle-chaine-de-production` démarre aujourd'hui avec la relecture indépendante active (`relecture.mode` à `active` dans le gabarit du contrat). Il lui faut alors un Relecteur vivant dès sa première PR, sans quoi aucune PR n'entre. Le produit veut qu'un projet démarre sans relecture indépendante et l'active quand il le décide, par la PR d'une ligne que décrit déjà `chaine-de-production.md` (« L'interrupteur de la relecture »). Demandé par le produit le 2026-12-21.

## Décisions de conception

- A-1 — 2026-12-21. Le gabarit `skills/chaine/socle-chaine-de-production/references/chaine.json` porte `"mode": "suspendue"`. Un projet posé ensuite démarre en régime 8 suspendu : la session qui livre pose elle-même `à-fusionner` après sa revue de ticket, ses tests et `pnpm check`.
- A-2 — 2026-12-21. Une sous-clé `mode` absente vaut toujours `active` : un contrat d'avant la sous-clé garde sa relecture, et aucun script de la chaîne ne change. Seul le gabarit change.
- A-3 — 2026-12-21. Les textes posés chez le projet le disent dès la pose : le fragment de `CLAUDE.md`, `chaine-de-production.md`, l'ADR de la relecture indépendante, le `SKILL.md` et le `CONTENU.md` du socle.

## Tickets

- `issues/1-gabarit-relecture-suspendue.issue.md`
