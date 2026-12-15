# coherence-doc choisit sa base comme check:preuves

Status: needs-triage
Type: task
Blocked by: —
Dépendances: aucune
Fichiers chauds: `skills/chaine/tickets/references/scripts/verify/coherence-doc.mjs`, `skills/chaine/tickets/references/scripts/verify/coherence-doc.test.mjs`

Spec : [`../repose-regime-8-defauts.spec.md`](../repose-regime-8-defauts.spec.md). Part de `main`.

## Le besoin

`check:tickets` lance `coherence-doc.mjs` sans `--base`. Le script compare alors à `origin/develop`, écrit en dur (`option('--base') ?? 'origin/develop'`). Sur une branche de travail qui vise un sujet, la base commune avec `origin/develop` est ancienne : le pre-push juge tous les fichiers que le sujet a changés, et pas seulement ceux de la branche. L'en-tête du script annonce pourtant « les seuls fichiers que la branche change ».

Constat sur un projet du socle : après la mise à jour d'un sujet avec `develop`, le pre-push de la branche de mise à jour a rendu 82 erreurs sur 51 fichiers que la branche n'avait pas touchés. Aucun push n'était possible.

`preuves.mjs` règle déjà ce cas : `--base-auto` lit `PRE_PUSH_REFS` et prend la branche visée, comme `coverage-diff --base-auto`.

## Attendu

- `coherence-doc.mjs` accepte `--base-auto`, avec la même règle de choix que `preuves.mjs`.
- `check:tickets`, dans le gabarit `package.json` et partout où le plugin pose la commande, l'appelle avec `--base-auto` au pre-push. La CI garde `--base origin/<base de la PR>`.
- Un test du banc couvre une branche qui vise un sujet plus ancien que `develop` : seuls les fichiers de la branche sont jugés.

Hors périmètre : la PR de livraison d'un sujet vers `develop` reste jugée sur tout le sujet, et c'est voulu.

## Comments
