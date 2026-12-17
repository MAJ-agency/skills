# Changer de CI par le skill : `socle-chaine-de-production changer-de-ci`

Status: ready-for-agent
Type: task
Modèle: opus — un script qui défait et refait l'étape 6 et l'étape CI de `socle-tests` sur un projet déjà posé, et un banc d'aller-retour sur un dépôt jouet posé par `scripts/pose-du-socle.mjs`.
Blocked by: aucun
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/socle-chaine-de-production/SKILL.md` (étape 6, « Changer de CI »), `skills/chaine/socle-chaine-de-production/scripts/changer-de-ci.mjs` (nouveau) et son banc, `skills/chaine/socle-chaine-de-production/references/CONTENU.md`, `skills/monorepo/socle-tests/SKILL.md` (étape CI), `scripts/pose-du-socle.mjs` (lu, réutilisé), `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`, `README.md`

Programme : [`../../../programmes/socles-a-jour.programme.md`](../../../programmes/socles-a-jour.programme.md) (P-4). Spec : [`../socles-ci-circleci.spec.md`](../socles-ci-circleci.spec.md) (A-54). Ticket hors chantier, lancé par l'architecte. Il part de `main`.

## Le besoin

Le skill pose une seule CI, choisie à la pose (étape 6). Aujourd'hui, en changer suit une recette en prose (« Changer de CI », étape 6) : chaque session refait à la main la liste des fichiers à retirer et à poser. Le produit veut appeler le skill, qui fait les changements et ouvre la PR (P-4).

## Ce qui est à faire

1. **L'entrée** `/maj-skills:socle-chaine-de-production changer-de-ci <circleci|actions>`, écrite dans le `SKILL.md` à la place de la recette « Changer de CI » de l'étape 6. La session :
   - vérifie que le projet porte l'autre CI (le fichier de l'une, pas de l'autre) ; sinon elle le dit et s'arrête ;
   - part d'une branche `chore/ci-<cible>` issue de la base du projet (`develop` sous la chaîne) ;
   - joue le script, puis la commande de contrôle du projet (`pnpm check`) ;
   - commite, pousse, ouvre la PR par `gh api` (REST), dont le corps liste les fichiers changés et la case **CI** de `chaine-admin.md` à jouer par l'admin (activer la nouvelle CI, désactiver l'ancienne, remplacer les checks exigés).
2. **Le script** `scripts/changer-de-ci.mjs` du skill, joué depuis le dossier du skill avec le chemin du projet : `node changer-de-ci.mjs --vers <circleci|actions> --projet <chemin>`. Il fait, et seulement cela, ce que l'étape 6 et l'étape CI de `socle-tests` posent pour une CI et pas pour l'autre : fichiers de CI, gates et leurs bancs, scripts de `package.json`, étapes de `scripts/check.mjs`, fragments de `socle-tests` et workflow de mutation. Il ne touche à rien d'autre. Il réutilise les fonctions de pose existantes (`insererSocleTests`, `insererSocleTestsActions`) au lieu de les recopier. Sortie 0 avec la liste des fichiers changés ; sortie non nulle, sans rien écrire, si le projet ne porte pas exactement une CI.
3. **Le banc d'aller-retour** : un dépôt jouet posé sous CircleCI (`poserLeSocle(projet, { ci: 'circleci' })`), changé vers Actions par le script, est égal fichier pour fichier au même dépôt posé directement sous Actions ; et l'inverse. Un cas : un projet qui porte les deux CI (posé entre la 9.5.0 et la 9.7.0) est refusé, avec un message qui dit quelle CI retirer. Un cas : `socle-tests` non posé, les fragments ne sont pas insérés.
4. **`socle-tests`** : son `SKILL.md` renvoie à cette entrée pour un changement de CI, sans recette propre.
5. **Version** : la mineure suivante de `main`, avec sa note ; « Ce qu'un projet fait pour en profiter » : rien tant qu'il ne change pas de CI.

## Tests attendus

- Le banc d'aller-retour (point 3), dans les deux sens, plus ses deux cas de refus et le cas sans `socle-tests`.
- `pnpm test` du dépôt `skills` vert, sans banc sauté ni assoupli.

## Comments

- (2026-12-17, session du ticket) Choix non tranchés par le ticket, pris prudemment :
  - `socle-tests` est dit posé quand `scripts/verify/coverage-diff.mjs` existe (fichier posé par son étape 3) ; le workflow de mutation suit en plus `apps/api/`, comme à la pose.
  - Les valeurs de `{{PROJET}}`, `{{SCOPE}}` et `{{PROJET_SNAKE}}` se lisent dans la config retirée (`pnpm --filter @<scope>/<projet>-api test:db`, `POSTGRES_DB: <projet_snake>_test`) ; une valeur introuvable se donne par `--valeur CLE=valeur`, sinon refus sans rien écrire.
  - Le script `check:circleci` et son étape de `scripts/check.mjs` se placent juste avant `check:actions` (posé sous les deux CI), comme à la pose ; sans `check:actions`, le fichier reste tel quel.
  - Refusés sans rien écrire (sortie 1) : les deux CI posées, aucune, la CI visée déjà posée, et un `scripts/check.mjs` hors du format du gabarit autour de `check:actions` ou de `check:circleci` (l'étape ne se retire ou ne s'insère pas : sans ce refus, `package.json` et `scripts/check.mjs` divergeraient). Un appel mal formé, `--vers` inconnu compris, sort en 2.
  - La nouvelle config est celle du gabarit : une retouche propre au projet dans l'ancienne se reporte à la main, dans la même PR. Le script la signale (ligne `écart`), ainsi que chaque fichier de l'ancienne CI qu'il ne connaît pas, laissé en place (ligne `resté`) ; les gates retirés sont la liste nommée du plugin, et l'étape de `scripts/check.mjs` se retire par sa chaîne exacte, jamais par un motif (écrit dans la section « Changer de CI » du skill).
  - `scripts/pose-du-socle.mjs` est retouché, pas seulement lu : le script et l'étape `check:circleci` passent dans la table `CI` (`CI.circleci.check`) et `etapeDeCheck` est exporté, pour que la pose et le changement partagent la même définition au lieu de la recopier.
  - Hors des fichiers chauds : `references/admin.md` (case **CI**) et l'ADR « CI sur CircleCI ou GitHub Actions » (point 1 et ligne des alternatives écartées) disaient « reposer l'étape 6 » ; ils renvoient à l'entrée, faute de quoi ils contrediraient le `SKILL.md`.
- (2026-12-17, session du ticket) Essai : aucun dépôt de projet réel n'est accessible à cette session (accès GitHub limité au dépôt `skills`). Le script est essayé sur les deux poses jouets du plugin, dont `poserLaChaineSeule`, la pose la plus proche d'un projet réel (`package.json`, `scripts/check.mjs`, placeholders substitués). Le premier changement de CI sur un projet réel est à regarder avec ce constat en tête.
