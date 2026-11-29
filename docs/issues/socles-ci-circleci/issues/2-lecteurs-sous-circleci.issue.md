# Les skills qui lisent la CI la lisent sous CircleCI : avancement, tests, mobile

Status: ready-for-agent
Type: task
Modèle: opus — adapter des lecteurs bash et node à des statuts de commit, porter un workflow Actions en job CircleCI, bancs à l'appui.
Blocked by: —
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/fusionner/scripts/github.sh`, `skills/chaine/fusionner/scripts/checks-exiges-vides.test.mjs`, `skills/chaine/sujet/scripts/faux-gh.mjs` et `faux-gh.test.mjs`, `skills/chaine/tickets/references/scripts/docs/avancement.mjs` et `avancement.test.mjs`, `skills/monorepo/socle-tests/**` (SKILL.md, `references/CONTENU.md`, `references/ci/mutation.yml`, `references/scripts/verify/coverage-diff.mjs`, `preuves.mjs` et leurs tests, ADR `tests-sans-infrastructure` et `score-de-mutation`), `skills/mobile/socle-mobile-expo/references/mobile/docs/MOBILE_CI.md`, `scripts/mobile-en-ci.test.mjs`, `scripts/preuve-suffisante-socle-tests.test.mjs`, `scripts/pose-du-socle.mjs`, `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`

Programme : [`../../../programmes/socles-a-jour.programme.md`](../../../programmes/socles-a-jour.programme.md). Spec : [`../socles-ci-circleci.spec.md`](../socles-ci-circleci.spec.md) (fait 5, règle 5, A-13, A-32, A-33, A-16, A-19, A-24, A-27, A-29). Part de `main` (9.0.0, ticket 1 fusionné par la PR #198).

## Ce que #198 a déjà posé, et qui ne se refait pas

Le gabarit `.circleci/config.yml` (workflows `pr` et `push`, jobs `perimetre`, `qualite`, `commits`, `test-db`, `pr-titre`), `scripts/ci/perimetre.mjs`, les gates `circleci-durcie` et `circleci-valider`, `check:circleci`, `CHECK_DOC_SEULE`, `pr-titre.mjs` sous `CIRCLECI`, l'ADR « CI sur CircleCI », la recette `admin.md` (checks exigés, case « CI CircleCI », point 5), les chemins sensibles, la méthode « sortir du brouillon, puis pousser ». `checks_commit()` de `github.sh` (l. 719-731) lit déjà les statuts de commit (`commits/<sha>/status`, l. 722 et 729) à côté des check-runs : `file.sh`, `attendre_ci()` et `sujet.sh` (l. 1083-1088) voient donc déjà `ci/circleci: <job>`. Aucun de ces points n'est à refaire.

## Le besoin

**Quand le ticket est fait :**

1. *(Déplacé au ticket 3, A-32 : la relance ou le renvoi du capitaine sous CircleCI.)*
2. **Les lecteurs des checks lisent les statuts de commit (règle 5).**
   - `skills/chaine/tickets/references/scripts/docs/avancement.mjs` : `ci()` (l. 166-193) ne lit que `check-runs` (l. 172). Il lit aussi `commits/<sha>/status` : `failure` et `error` comptent rouges, `pending` en cours, `success` vert. Le commentaire d'en-tête (l. 14) suit. `avancement.test.mjs` couvre une PR verte, une rouge et une en cours sous CircleCI seul.
   - `skills/chaine/fusionner/scripts/github.sh` : le message de `reglage_checks_vides()` (l. 742) ne nomme plus zizmor (A-13). Il nomme les checks de `develop` (`ci/circleci: perimetre`, `qualite`, `commits`, `test-db`, jamais `pr-titre`, A-24) et renvoie à `docs/agents/chaine-admin.md`, case « CI CircleCI », point 5. `checks-exiges-vides.test.mjs` (l. 25), qui fige le message, suit.
   - `checks_exiges()` (l. 745-768) ne lit que `develop` : c'est la seule branche où le capitaine fusionne vers une cible protégée par checks (aucun ruleset sur `sujet/*`, A-29). Aucune lecture de `main` n'est ajoutée.
3. **`socle-tests` sous CircleCI.**
   - `references/ci/mutation.yml` (workflow Actions) disparaît. À sa place, un fragment `references/circleci/mutation.yml` : le job `mutation`, ajouté au workflow `push`, sur `develop` seule (filtre de branche), `requires: [perimetre]` (A-16). Il joue `mutation:regles` à chaque push de `develop` et `mutation` (le noyau) seulement sur un pipeline déclenché à la main avec un paramètre de pipeline `cible` (`regles` par défaut, `noyau`). La synthèse va dans le journal du job, la mesure en artefact (`store_artifacts`).
   - La relecture de la mesure précédente (artefact Actions lu par `gh`) n'a pas d'équivalent sans jeton CircleCI (même raison que A-15) : la synthèse dit « aucune mesure précédente », et la PR le note (A-33). `scripts/preuve-suffisante-socle-tests.test.mjs` (l. 68-103, qui lit `mutation.yml` et exige `$GITHUB_STEP_SUMMARY` et l'artefact Actions) juge le fragment CircleCI.
   - Le job `mutation` n'est jamais un check exigé : il n'est pas dans le workflow `pr`. Le gabarit `config.yml` du socle de la chaîne ne le porte pas (`scripts/depot.test.mjs`, l. 1344, reste vrai) : `socle-tests` l'insère à la pose, si `.circleci/config.yml` existe ; sinon il le dit.
   - Étape 4 du `SKILL.md` (l. 32) : plus de `${{ github.event.pull_request.base.ref }}` ni de `zizmor`. La couverture (`pnpm check:coverage --base "origin/$BASE"`) s'insère dans le job `test-db` après `test:db`, la base lue dans `/tmp/espace/ci/perimetre.json` (`jq -r .base`), sur un pipeline `evenement` `pr` seul, avec la commande `branches-de-base` et un `checkout` complet. Le rapport de preuves (`preuves.mjs --base "origin/$BASE"`) s'insère de même dans `qualite`. `references/CONTENU.md` (l. 25, 31, 35) suit.
   - Un banc pose le gabarit `config.yml`, y insère ce que pose `socle-tests` (couverture, preuves, `mutation`), et y joue `circleci-durcie` : vert. `scripts/pose-du-socle.mjs` (l. 281, pose de `config.yml`) fait la même insertion, pour que les bancs posés jouent la config d'un projet réel.
   - `references/scripts/verify/coverage-diff.mjs` (l. 330-331) : sous `CIRCLECI=true` comme sous `GITHUB_ACTIONS=true`, les suites sur base sont exigées. `coverage-diff.test.mjs` (l. 85-88, l. 287) retire aussi `CIRCLECI` de l'environnement du banc, et couvre le cas `CIRCLECI=true`.
   - `references/scripts/verify/preuves.mjs` (l. 21, l. 170-172) : sans `GITHUB_STEP_SUMMARY`, le rapport entier va sur la sortie standard (le journal du job CircleCI). `preuves.test.mjs` (l. 88, l. 241) couvre les deux cas.
   - ADR gabarit `tests-sans-infrastructure` (l. 5, l. 16-17) : le point 3 (« `qualite` rejoue `pnpm check` tel quel, sans filtre de chemins ») dit le mode `CHECK_DOC_SEULE` et l'arrêt vert de `test-db` sur un diff de documentation seule. ADR gabarit `score-de-mutation` (l. 17, l. 19) : le workflow manuel `Mutation` et le passage du dimanche deviennent le job `mutation` du workflow `push` ; plus de relecture de l'artefact précédent.
4. **Mobile.** `skills/mobile/socle-mobile-expo/references/mobile/docs/MOBILE_CI.md` (130 lignes, extraits Actions : `reactivecircus/android-emulator-runner`, l. 14 ; `actions/upload-artifact`, l. 113 ; filtre `paths`, § 7, l. 122-130) garde ses sept règles, et dit pour chacune ce qui vaut sous CircleCI : l'artefact par `store_artifacts`, le tri par `perimetre` et `sauter-si` au lieu de `paths` (un job arrêté vert publie son statut), et l'émulateur Android « à éprouver sur un premier projet », sans extrait inventé. `scripts/mobile-en-ci.test.mjs` (l. 18-32) suit : les jetons propres à Actions sortent de sa liste, ceux de la méthode (`stopApp: false`, `am_anr`, `am_crash`, `timeout: 30000`) restent, et rien d'un projet n'y entre.
5. **Plugin** : mineure suivante de `main` (A-19), 9.1.0 si rien n'est fusionné avant, avec sa note dans `NOTES-DE-VERSION.md` : ce qui change, et ce qu'un projet existant fait (reposer les scripts de `fusionner` et de `tickets`, insérer les étapes de `socle-tests` dans sa config CircleCI, retirer `.github/workflows/mutation.yml`).
6. `pnpm test` vert. Aucun banc n'est sauté ni assoupli.

## Hors périmètre

La CI du dépôt `skills` (fait 6). La relance CircleCI des jobs rouges, tant que l'architecte n'a pas amendé A-15 (encadré). Le gabarit `config.yml` du socle de la chaîne, hors de l'insertion de `socle-tests` à la pose. La bascule des projets existants.

## Comments
