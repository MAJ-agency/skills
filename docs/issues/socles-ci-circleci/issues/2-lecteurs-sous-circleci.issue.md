# Les skills qui lisent la CI la lisent sous CircleCI : capitaine, avancement, tests, mobile

Status: needs-triage
Type: task
Modèle: opus
Blocked by: 1
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/fusionner/scripts/boucle.sh`, `skills/chaine/fusionner/scripts/file.sh`, `skills/chaine/fusionner/scripts/github.sh`, `skills/chaine/fusionner/scripts/checks-exiges-vides.test.mjs`, `skills/chaine/chantier/SKILL.md`, `skills/chaine/tickets/references/scripts/docs/avancement.mjs`, `skills/monorepo/socle-tests/**` (`mutation.yml`, SKILL.md, `coverage-diff.mjs`, `preuves.mjs`, ADR tests-sans-infrastructure ; `SKILL.md` et `coverage-diff.mjs` touchés aussi par le ticket du chantier 1 : le second des deux livré se remet à jour avec `main`, A-3 du programme), `skills/mobile/socle-mobile-expo/references/mobile/docs/MOBILE_CI.md`, `scripts/mobile-en-ci.test.mjs`, `scripts/preuve-suffisante-socle-tests.test.mjs`

Programme : [`../../../programmes/socles-a-jour.programme.md`](../../../programmes/socles-a-jour.programme.md). Spec : [`../socles-ci-circleci.spec.md`](../socles-ci-circleci.spec.md) (faits 4 et 5, règles 4 et 5, A-13, A-15, A-16, A-19, A-24, A-27, A-29). Part de `main` après la fusion du ticket 1.

## Le besoin

**Quand le ticket est fait :**

1. `boucle.sh` reconnaît une CI CircleCI (statuts `ci/circleci: …`), n'appelle pas l'API Actions, et renvoie une PR rouge avec le contrôle nommé (règle 4) ; `file.sh` et `chantier/SKILL.md` disent de même ; bancs à l'appui.
2. Les lecteurs lisent les statuts de commit autant que les check-runs (règle 5) : `fusionner/scripts/github.sh` (`checks_exiges()` et l'attente de la CI ; c'est le `scripts/chaine/github.sh` que pose l'étape 0 de `fusionner`), `avancement.mjs` (qui ne lit que les check-runs) et `boucle.sh`. Les checks exigés sont ceux que l'admin pose dans les rulesets : sur `develop`, les `ci/circleci: <job>` du workflow `pr` (aucun sur `sujet/*`, A-29), `pr-titre` excepté (A-24) ; sur `main`, ceux du workflow `push` de mêmes noms, sans `perimetre` (A-27). Le message de réglage de `github.sh` (l. 595) ne nomme plus zizmor (A-13) ; `checks-exiges-vides.test.mjs`, qui le fige, suit.
3. `socle-tests` : `mutation` est un job du workflow `push` (A-16) ; l'étape CI du SKILL.md ne cite plus `${{ github.event }}` ; `coverage-diff.mjs` reconnaît CircleCI (`CIRCLECI`) ; `preuves.mjs` écrit son rapport hors `$GITHUB_STEP_SUMMARY` quand il n'existe pas (artefact CircleCI) ; l'ADR tests-sans-infrastructure s'accorde au mode `CHECK_DOC_SEULE`.
4. `MOBILE_CI.md` décrit la CI mobile sous CircleCI, ou dit ce qui reste à éprouver ; `mobile-en-ci.test.mjs` suit.
5. Plugin : mineure suivante de `main` (A-19), avec sa note.

À préciser à la fusion du ticket 1 (relu par un agent neuf avant le lancement).

## Comments
