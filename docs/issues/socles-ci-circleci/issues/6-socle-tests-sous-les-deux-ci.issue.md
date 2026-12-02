# `socle-tests` insère couverture, preuves et mutation dans les deux CI

Status: ready-for-agent
Type: task
Modèle: opus — des marqueurs et une insertion à dupliquer pour un second gabarit, un workflow de mutation à rétablir, deux ADR gabarits, les bancs d'insertion.
Blocked by: 5
Dépendances: aucune nouvelle
Fichiers chauds: `skills/monorepo/socle-tests/SKILL.md` (l. 32-35), `skills/monorepo/socle-tests/references/` (fragments CircleCI, `ci/mutation.yml` à recréer, ADR gabarits `score-de-mutation` et `tests-sans-infrastructure`), `skills/chaine/socle-chaine-de-production/references/ci/ci.yml` (marqueurs), `scripts/pose-du-socle.mjs` (`insererSocleTests`, l. 71-93), `scripts/preuve-suffisante-socle-tests.test.mjs` (l. 123), `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`, `graphify-out/`

Programme : [`../../../programmes/socles-a-jour.programme.md`](../../../programmes/socles-a-jour.programme.md). Spec : [`../socles-ci-circleci.spec.md`](../socles-ci-circleci.spec.md) (A-46, A-47). Suit le ticket [5](5-les-deux-ci-posees.issue.md).

## Le besoin

`socle-tests` insère dans `.circleci/config.yml`, à ses marqueurs (A-34), la couverture du diff dans `test-db`, le rapport de preuves dans `qualite` et le job `mutation` (`SKILL.md` l. 32-35 ; `insererSocleTests`, `pose-du-socle.mjs` l. 71-93). Après le ticket 5, le gabarit `ci.yml` d'Actions existe sans ces morceaux : un projet qui passe sur Actions perdrait la couverture du diff, les preuves et la mutation.

## Décisions

- **A-46 — Mêmes marqueurs dans `ci.yml`.** Le gabarit Actions porte des marqueurs de commentaire de même nom que ceux de `config.yml` (`# socle-tests:test-db-apres`, `# socle-tests:qualite-apres`), et `socle-tests` y insère des fragments Actions, pendants de ses fragments CircleCI, par une insertion pendante d'`insererSocleTests`. « Sans `.circleci/config.yml`, rien n'est inséré » (`SKILL.md` l. 32) devient : chaque fichier présent reçoit ses fragments.
- **A-47 — Mutation sous Actions.** Un workflow `.github/workflows/mutation.yml`, rétabli depuis `fa5319c^:skills/monorepo/socle-tests/references/ci/mutation.yml` et mis à jour : même cadence que sous CircleCI (chaque push sur `develop` pour les règles ; `workflow_dispatch` avec `cible: noyau` pour le noyau), et relecture de la mesure précédente par l'artefact du run précédent (possible sans jeton nouveau ; sous CircleCI, A-33 reste). Les ADR gabarits `score-de-mutation` et `tests-sans-infrastructure` (qui cite `circleci-agent step halt`, l. 17) disent les deux CI.

## Ce qui est à faire

1. Les marqueurs dans `ci.yml` et les fragments Actions, l'insertion et son banc.
2. `mutation.yml` rétabli et mis à jour, posé par `socle-tests` ; ses empreintes sont celles du ticket 5 (A-43) ; il passe `actions-durcie`.
3. `preuve-suffisante-socle-tests.test.mjs` l. 123 (absence de `references/ci`) s'inverse ; aucun autre banc n'est sauté ni assoupli ; `pnpm test` vert.
4. **Version** : la mineure suivante de `main`, avec sa note ; « Ce qu'un projet fait pour en profiter » : reposer `socle-tests`.

## Hors périmètre

- Les gabarits de la chaîne : ticket 5.

## Comments
