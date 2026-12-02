# `socle-tests` insère couverture, preuves et mutation dans les deux CI

Status: en cours — ci-6-socle-tests-deux-ci
Type: task
Modèle: opus — des marqueurs et une insertion à dupliquer pour un second gabarit, un workflow de mutation à rétablir, deux ADR gabarits, les bancs d'insertion.
Blocked by: 5
Dépendances: aucune nouvelle
Fichiers chauds: `skills/monorepo/socle-tests/SKILL.md` (l. 17, 32-35, 38), `skills/monorepo/socle-tests/references/CONTENU.md`, `skills/monorepo/socle-tests/references/` (fragments CircleCI, `ci/mutation.yml` à recréer, ADR gabarits `score-de-mutation` et `tests-sans-infrastructure`), `skills/chaine/socle-chaine-de-production/references/ci/ci.yml` (marqueurs), `scripts/pose-du-socle.mjs` (`FRAGMENTS_SOCLE_TESTS` l. 60, `insererSocleTests` l. 71-93, `poserLeSocle` l. 128), `scripts/poses.test.mjs` (l. 81), `scripts/preuve-suffisante-socle-tests.test.mjs` (l. 123), `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`, `graphify-out/`

Programme : [`../../../programmes/socles-a-jour.programme.md`](../../../programmes/socles-a-jour.programme.md). Spec : [`../socles-ci-circleci.spec.md`](../socles-ci-circleci.spec.md) (A-46, A-47). Suit le ticket [5](5-les-deux-ci-posees.issue.md).

## Le besoin

`socle-tests` insère dans `.circleci/config.yml`, à ses marqueurs (A-34), la couverture du diff dans `test-db`, le rapport de preuves dans `qualite` et le job `mutation` (`SKILL.md` l. 32-35 ; `insererSocleTests`, `pose-du-socle.mjs` l. 71-93). Après le ticket 5, le gabarit `ci.yml` d'Actions existe sans ces morceaux : un projet qui passe sur Actions perdrait la couverture du diff, les preuves et la mutation.

## Décisions

- **A-46 — Mêmes marqueurs dans `ci.yml`.** Le gabarit Actions porte des marqueurs de commentaire de même nom que ceux de `config.yml` (`# socle-tests:test-db-apres`, `# socle-tests:qualite-apres`), et `socle-tests` y insère des fragments Actions, pendants de ses fragments CircleCI, par une insertion pendante d'`insererSocleTests`. « Sans `.circleci/config.yml`, rien n'est inséré » (`SKILL.md` l. 32) devient : chaque fichier présent reçoit ses fragments.
- **A-47 — Mutation sous Actions.** Un workflow `.github/workflows/mutation.yml`, rétabli depuis sa dernière version, au parent du commit qui l'a retiré (`git log --diff-filter=D -- skills/monorepo/socle-tests/references/ci/mutation.yml` ; d'après la carte, la PR #204, `e40f745`) et mis à jour : même cadence que sous CircleCI (chaque push sur `develop` pour les règles ; `workflow_dispatch` avec `cible: noyau` pour le noyau), et relecture de la mesure précédente par l'artefact du run précédent (possible sans jeton nouveau ; sous CircleCI, A-33 reste). Les ADR gabarits `score-de-mutation` et `tests-sans-infrastructure` (qui cite `circleci-agent step halt`, l. 17) disent les deux CI.

## Ce qui est à faire

1. Les marqueurs dans `ci.yml` et les fragments Actions, l'insertion et son banc.
2. `mutation.yml` rétabli et mis à jour, posé par `socle-tests` ; ses empreintes sont celles du ticket 5 (A-43) ; il passe `actions-durcie`.
3. `preuve-suffisante-socle-tests.test.mjs` l. 123 (absence de `references/ci`) s'inverse ; aucun autre banc n'est sauté ni assoupli ; `pnpm test` vert.
4. **Version** : la mineure suivante de `main`, avec sa note ; « Ce qu'un projet fait pour en profiter » : reposer `socle-tests`.

## Décisions complémentaires (seconde relecture, A-52)

- **Acquis du ticket 5** : le checkout de la tête avec `fetch-depth: 0` dans tous les jobs (A-48), aucun `git fetch` (A-48), `perimetre.json` à `/tmp/espace/ci/perimetre.json` et les `if:` d'étape (A-49). Les fragments Actions s'y tiennent et ne fetchent rien ; l'étape `branches-de-base` de CircleCI n'a pas de pendant sous Actions.
- **L'insertion** : un dossier `references/actions/` de `socle-tests`, une constante `FRAGMENTS_SOCLE_TESTS_ACTIONS` et une fonction `insererSocleTestsActions(texte, { api })` dans `pose-du-socle.mjs`, appelée par `poserLeSocle` juste après l'insertion CircleCI, et jouée par `poses.test.mjs`.
- **`mutation.yml`** : posé seulement si `apps/api/` existe, comme le job CircleCI ; `permissions: contents: read, actions: read` (lire l'artefact du run précédent par le `GITHUB_TOKEN`, sans écriture) ; `actions/upload-artifact` et `actions/download-artifact` épinglés par empreinte, reprises du gabarit rétabli et vérifiées par la session contre leur étiquette chez GitHub (`gh api repos/actions/<action>/git/ref/tags/<version>`), le résultat noté dans la PR ; le banc des empreintes de ce ticket couvre `mutation.yml` avec ces deux actions en plus. `${{ inputs.cible }}` n'entre jamais dans un `run:` (A-51) : il se lit par `if:` ou `env:`.

## Hors périmètre

- Les gabarits de la chaîne : ticket 5.

## Comments

- (2026-12-02, session du ticket) Choix non tranchés par le ticket, pris prudemment :
  - `insererSocleTestsActions(texte, { api })` (décision du ticket) rend `{ ci, mutation }` : le `ci.yml` inséré, et le workflow de mutation à poser sous `.github/workflows/mutation.yml`, `null` sans `apps/api/` (`api: false`), comme le job CircleCI absent. Les deux fragments de `ci.yml` ne dépendent pas de `apps/api/`.
  - Le marqueur `# socle-tests:jobs` quitte `ci.yml` : A-46 nomme deux marqueurs, et la mutation a son workflow. Rien ne s'y insérait.
  - La couverture du diff sous Actions porte `DATABASE_URL` et `DATABASE_MIGRATOR_URL` dans l'`env:` de son étape, comme l'étape `test:db` : sous Actions, l'environnement est par étape. Le fragment emploie `{{PROJET_SNAKE}}`, que `socle-tests` substitue comme le socle de la chaîne.
  - `mutation.yml` : la saisie `cible` vaut `regles` par défaut, comme le paramètre CircleCI (le gabarit rétabli disait `noyau`). Le job porte `if: github.ref == 'refs/heads/develop'` : un déclenchement à la main sur une autre branche est sauté ; le workflow n'est jamais un check exigé.
  - La mesure précédente : `gh api` trouve le run du dernier artefact `mesure-regles` de develop, puis `actions/download-artifact` le télécharge par `run-id`, à la place de `gh run download` du gabarit rétabli : les deux actions d'artefact du ticket servent. Un téléchargement en échec (`continue-on-error`) laisse la synthèse dire qu'aucune baisse ne se juge.
  - Comme dans `ci.yml` (A-50) : pnpm par `npm install --global pnpm@12`, ni `pnpm/action-setup` ni cache (le gabarit rétabli avait les deux). Le checkout de `mutation.yml` garde la référence de l'événement, sans `fetch-depth: 0` : la mutation ne lit pas l'historique.
  - Empreintes des actions d'artefact vérifiées par `git ls-remote --tags` (l'appel `gh api repos/actions/<action>/...` est refusé dans cette session, hors du périmètre de ses dépôts) : `upload-artifact` v4.6.2 → `ea165f8d65b6e75b540449e92b4886f43607fa02`, `download-artifact` v4.3.0 → `d3f86a106a0bac45b974a628896c90dbdf5c8093`, étiquettes légères (l'empreinte est celle du commit).
- (2026-12-02, session du ticket) Recette d'un service tiers (critère T8 de la revue). `docs.github.com` ne répond pas depuis la session ; les sources du fournisseur ont été lues par git à la place, ce jour. `actions/download-artifact` à `v4.3.0` (`action.yml`) : entrées `name`, `path`, `github-token` (« required when downloading artifacts from … a different workflow run ») et `run-id`. `actions/upload-artifact` à `v4.6.2` : entrées `if-no-files-found` et `retention-days`. La description OpenAPI de l'API REST (`github/rest-api-description`, fichier `descriptions/api.github.com/api.github.com.json` au commit `2ffaf02fb335954c9f580adf4b92df39505123e3` du 2026-12-02) : `GET /repos/{owner}/{repo}/actions/artifacts` prend `name` et `per_page` ; un artefact porte `expired`, `created_at` et `workflow_run` avec `id`, `head_branch`, `repository_id` et `head_repository_id`. Le filtre de la mesure précédente n'emploie que ces champs. La même description dit de cet appel : « Anyone with read access to the repository can use this endpoint » ; le jeton du workflow y a accès par `actions: read`. Non vérifié ici, faute de page lisible : la présence de la CLI `gh` sur l'image `ubuntu-24.04` des runners et le détail des droits que `actions: read` donne au jeton. Le gabarit rétabli employait déjà `gh api` sous la même permission ; le premier run du workflow sur develop le confirme.
- (2026-12-02, session du ticket) Le checkout de `mutation.yml` reste sans `fetch-depth: 0` : A-48 et A-52 visent les jobs de `ci.yml` et ses fragments (« Les fragments Actions s'y tiennent »), et la mutation ne lit pas l'historique.
