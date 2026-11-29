# Les skills qui lisent la CI la lisent sous CircleCI : capitaine, avancement, tests, mobile

Status: needs-triage
Type: task
Modèle: opus
Blocked by: 1
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/fusionner/scripts/boucle.sh`, `skills/chaine/fusionner/scripts/file.sh`, `skills/chaine/chantier/SKILL.md`, `skills/chaine/tickets/scripts/avancement.mjs`, `skills/monorepo/socle-tests/**` (`mutation.yml`, SKILL.md, `coverage-diff.mjs`, `preuves.mjs`, ADR tests-sans-infrastructure), `skills/mobile/socle-mobile-expo/references/MOBILE_CI.md`, `scripts/mobile-en-ci.test.mjs`, `scripts/preuve-suffisante-socle-tests.test.mjs`

Programme : [`../../../programmes/socles-a-jour.programme.md`](../../../programmes/socles-a-jour.programme.md). Spec : [`../socles-ci-circleci.spec.md`](../socles-ci-circleci.spec.md) (faits 4 et 5, règles 4 et 5, A-15, A-16, A-19). Part de `main` après la fusion du ticket 1.

## Le besoin

**Quand le ticket est fait :**

1. `boucle.sh` reconnaît une CI CircleCI (statuts `ci/circleci: …`), n'appelle pas l'API Actions, et renvoie une PR rouge avec le contrôle nommé (règle 4) ; `file.sh` et `chantier/SKILL.md` disent de même ; bancs à l'appui.
2. `avancement.mjs` lit les statuts de commit autant que les check-runs (règle 5).
3. `socle-tests` : `mutation` est un job du workflow `push` (A-16) ; l'étape CI du SKILL.md ne cite plus `${{ github.event }}` ; `coverage-diff.mjs` reconnaît CircleCI (`CIRCLECI`) ; `preuves.mjs` écrit son rapport hors `$GITHUB_STEP_SUMMARY` quand il n'existe pas (artefact CircleCI) ; l'ADR tests-sans-infrastructure s'accorde au mode `CHECK_DOC_SEULE`.
4. `MOBILE_CI.md` décrit la CI mobile sous CircleCI, ou dit ce qui reste à éprouver ; `mobile-en-ci.test.mjs` suit.
5. Plugin : mineure suivante de `main` (A-19), avec sa note.

À préciser à la fusion du ticket 1 (relu par un agent neuf avant le lancement).

## Comments
