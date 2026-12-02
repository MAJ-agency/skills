# Le socle pose les deux CI, CircleCI et GitHub Actions : un projet passe de l'une à l'autre par des réglages, sans changer le dépôt

Status: ready-for-agent
Type: task
Modèle: opus — rétablir et mettre à jour des gabarits supprimés, les faire tenir à côté de CircleCI sans doubler un statut exigé, une ADR amendée, la recette de l'admin dans les deux sens, bancs à l'appui.
Blocked by: —
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/socle-chaine-de-production/SKILL.md` (étape 6), `skills/chaine/socle-chaine-de-production/references/ci/` (à recréer), `skills/chaine/socle-chaine-de-production/references/circleci/config.yml`, `skills/chaine/socle-chaine-de-production/references/admin.md`, `skills/chaine/socle-chaine-de-production/references/adr/ADR_ALL_ARC-N-ci-sur-circleci.md`, `skills/chaine/socle-chaine-de-production/references/CONTENU.md`, `skills/chaine/socle-chaine-de-production/references/scripts/verify/`, `skills/monorepo/socle-tests/` (mutation), `skills/chaine/fusionner/scripts/checks-exiges-vides.test.mjs`, `scripts/pose-du-socle.mjs`, `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`, `README.md`, `graphify-out/`

Programme : [`../../../programmes/socles-a-jour.programme.md`](../../../programmes/socles-a-jour.programme.md). Spec : [`../socles-ci-circleci.spec.md`](../socles-ci-circleci.spec.md) (règle 1 amendée par P-3, A-40 à A-44). Part de `main` (9.4.0).

## Le besoin

Décision du produit du 2026-12-02 (P-3) : « je veux pouvoir demain repasser sur GitHub sans m'embêter, sans faire de changement », puis « oui » à la question « garde-t-on les deux CI dans le plugin ? ». Depuis le ticket 1 (PR #198, 9.0.0), le socle ne pose plus que CircleCI : les gabarits GitHub Actions (`references/ci/ci.yml`, `references/ci/pr-titre.yml` du socle de la chaîne, `references/ci/mutation.yml` de `socle-tests`) ont été supprimés ; ils se lisent dans l'historique, au commit parent de `fa5319c`.

Les lecteurs savent déjà lire les deux CI (ticket 2, PR #204) : `fusionner` lit les statuts `ci/circleci: <job>` et les runs Actions et relance un run Actions rouge ; `coverage-diff.mjs` exige les suites sur base sous `CIRCLECI=true` comme sous `GITHUB_ACTIONS=true` ; `preuves.mjs` garde la sortie d'Actions. Ce ticket ne touche pas à ces lecteurs, sauf écart trouvé par un banc.

## Ce qui est à faire

1. **Les deux configurations, posées toutes les deux** (A-40). L'étape 6 du `SKILL.md` du socle de la chaîne pose `.circleci/config.yml` **et** `.github/workflows/ci.yml` et `.github/workflows/pr-titre.yml`. Les gabarits Actions se rétablissent depuis le parent de `fa5319c`, puis se mettent à jour : actions épinglées par empreinte, Node par `.nvmrc` (la majeure du chantier 1), installation de pnpm comme la commande `installer` du gabarit CircleCI, mêmes jobs et **mêmes noms de jobs** que le workflow `pr` de CircleCI (`qualite`, `commits`, `test-db`…), `types: [opened, synchronize, reopened, ready_for_review]`. `socle-tests` pose de même ses deux morceaux de mutation (le job CircleCI d'aujourd'hui, et un workflow Actions rétabli).
2. **Aucune règle d'un côté qui manque de l'autre** (A-41). Ce que le gabarit CircleCI tient, le gabarit Actions le tient aussi, ou la raison de l'écart est écrite dans l'ADR : `perimetre` (D1) n'a pas d'objet sous Actions, qui se déclenche à la sortie du brouillon et ne tourne pas sur un brouillon ; le titre de PR (`pr-titre`), non exigé, sur les deux ; la couverture du diff dans `test-db` sur les deux.
3. **Les gardes des deux fichiers** (A-42). `circleci-durcie` et `circleci-valider` restent ; les workflows Actions retrouvent une garde de durcissement (aucune valeur d'événement interpolée dans un `run:`, permissions `contents: read`, actions épinglées par empreinte). L'outil `zizmor` n'est pas réintroduit s'il demande une dépendance nouvelle : la garde s'écrit alors en script, comme `circleci-durcie`. Les deux dossiers sont déjà dans `cheminsSensibles` (`.circleci/**`, `.github/workflows/**`).
4. **Le passage d'une CI à l'autre, dans la recette de l'admin** (A-43). `admin.md` décrit les deux sens, sans aucune modification du dépôt : activer la CI choisie sur sa plateforme, désactiver l'autre (sinon les deux tournent et facturent), remplacer les checks exigés de `develop` et de `main` par ceux de la CI active (leurs noms diffèrent : `ci/circleci: qualite` contre `qualite`). Le passage se prouve par la liste des checks exigés et un premier passage vert sur la CI active.
5. **L'ADR** (A-44). `ADR_ALL_ARC-N-ci-sur-circleci.md` devient « CI sur CircleCI ou GitHub Actions » : les deux posées, une active, le choix dans les plateformes ; la raison, la décision P-3. Aucun nom de projet client.
6. **Bancs.** `scripts/pose-du-socle.mjs` pose les deux fichiers sur un dépôt jouet ; un banc vérifie que les deux configurations ont les mêmes noms de jobs dans le workflow des PR ; la garde Actions a ses cas rouges et verts ; `checks-exiges-vides.test.mjs` suit la recette.
7. **Version** : la mineure suivante de `main` au moment de livrer, avec sa note : « Ce qu'un projet fait pour en profiter » dit qu'un projet posé avant cette version ne reçoit les workflows Actions qu'en les reposant (étape 6), et qu'aucun projet n'a à passer de CI.

## Hors périmètre

- La relance ou le renvoi d'un rouge CircleCI : ticket 3 et la PR #182.
- La CI du dépôt `skills` lui-même.
- Le passage réel d'un projet existant d'une CI à l'autre : chaque projet le fait par ses réglages, selon la recette.

## Comments
