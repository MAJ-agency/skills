# Les contrôles de cohérence et leur branchement

Status: Fait (plugin 9.40.0)
Type: task
Blocked by: —
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/tickets/references/scripts/verify/coherence-doc.mjs` (et son banc), `skills/chaine/tickets/references/scripts/verify/tickets-regles.mjs` (`groupesDeRegles`, `controlerTicket`), `skills/chaine/tickets/SKILL.md`, `skills/chaine/tickets/references/CONTENU.md`, `skills/chaine/tickets/references/gabarits/carte.map.md`, `skills/monorepo/socle-monorepo/references/husky/pre-commit`, `skills/chaine/socle-chaine-de-production/references/ci/ci.yml`, `skills/chaine/socle-chaine-de-production/references/circleci/config.yml`, `scripts/pose-du-socle.mjs`, `scripts/dossiers-poses.test.mjs`, `NOTES-DE-VERSION.md`, `.claude-plugin/plugin.json`

Spec : [`../coherence-de-la-documentation.spec.md`](../coherence-de-la-documentation.spec.md).

## Ce qui est fait

- `coherence-doc.mjs` : un contrôle par fonction exportée (`ecartsTermes`, `ecartsBarres`, `avertissementsGlossaire`, `ecartsCas`, `ecartsChaine`, `ecartsTableSpec`, `ecartsRegistre`, `ecartsRenvoisRegistre`, `ecartsDecisions`, `ecartsUnePrUnTicket`). Sa ligne de commande ne juge que les fichiers changés depuis la base commune (`--base`, `origin/develop` par défaut), ou ceux de l'index (`--indexe`).
- `tickets-regles.mjs` : `groupesDeRegles`, et le refus d'un ticket ouvert sur deux groupes dans `controlerTicket`.
- Branchement :
  - `check:tickets` (étape « poser » de `tickets`, et `pose-du-socle.mjs`) ;
  - le hook pre-commit du socle (`--indexe`) ;
  - l'étape « Cohérence de la documentation (PR) » des deux CI (`--base origin/<base> --pr`).

## Preuves

`skills/chaine/tickets/references/scripts/verify/coherence-doc.test.mjs` :

- un test par contrôle, avec un cas fautif et un cas juste ;
- la ligne de commande dans un dépôt jouet : la documentation d'avant n'est pas jugée, `--indexe`, `--pr`, une base absente.

Chaque test échoue quand le corps de sa fonction est retiré (`return []`).

## Comments
