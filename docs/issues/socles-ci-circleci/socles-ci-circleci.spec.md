# CI CircleCI posée par le socle de la chaîne

Programme : [`../../programmes/socles-a-jour.programme.md`](../../programmes/socles-a-jour.programme.md), chantier 2. État : écrite le 2026-11-29, en attente de validation par le produit.

## Le problème

`socle-chaine-de-production` pose une CI GitHub Actions (`ci.yml`, `pr-titre.yml`). Depuis le 2026-11-26, GitHub Actions ne démarre plus aucun job dans les projets de l'organisation : un projet neuf posé par le socle n'a pas de CI qui tourne, et ses PR ne peuvent pas être fusionnées sur des contrôles verts. Trois projets sont passés à la main sur CircleCI ; le socle doit poser ce qu'ils ont éprouvé.

## Faits établis

Relevé du 2026-11-29 (lecture seule) sur `atalian-offer-generator` develop (`f26b4a2`, PR #8 fusionnée, ADR_ALL_ARC-15), la PR `anchorpost#434` (jamais exécutée : CircleCI n'a créé aucun pipeline pour ce dépôt) et `skills` `main` (8.10.6). `fedora` n'a pas été lu (accès refusé à la session) : ce que ses fichiers en disent est repris d'atalian. Le relevé détaillé, avec ses fichier:ligne, est remis à la session du ticket par message, non commité : il cite des fichiers d'un projet client.

1. **Le modèle éprouvé (atalian).** `.circleci/config.yml` sans orbe, images épinglées par empreinte (`cimg/node`, `postgres`), deux commandes (`sauter-si` : arrêt vert par `circleci-agent step halt` ; `installer` : corepack, cache pnpm, `pnpm install`), cinq jobs (`perimetre`, `qualite`, `commits`, `test-db`, `zizmor`), workflow `pr` sur toute branche hors develop et main, workflow `push` sur develop et main. `scripts/ci/perimetre.mjs` lit la PR par l'API GitHub (jeton `GITHUB_TOKEN_LECTURE` du contexte `<dépôt>-github-lecture`, sur `perimetre` seul) et écrit `pret`, `api`, `doc`. Gates `circleci-durcie` (images épinglées, aucun orbe, aucune valeur de la PR interpolée, téléchargements vérifiés par SHA-256) et `circleci-valider` (`circleci config validate`) ; `check.mjs` gagne `check:circleci` et le mode `CHECK_DOC_SEULE`.
2. **Les leçons.** Organisation CircleCI de type OAuth : aucun déclencheur à poser dans le dépôt, « Only build pull requests » décoché, le projet CircleCI doit exister avec « All pushes » ; un job exclu d'un workflow ne publie aucun statut ; le job `commits` fait `pnpm install` puis `pnpm exec` (le `pnpm dlx` de fedora échoue sur une plage de version et sur `MODULE_NOT_FOUND` de config-conventional).
3. **Défaut D1 — un vert qui n'a rien vérifié.** `perimetre.mjs` met `pret` à faux pour une PR en brouillon ou une branche sans PR, et tous les jobs s'arrêtent **verts**. En organisation OAuth, sortir une PR du brouillon ou ouvrir une PR ne crée aucun pipeline. Or la méthode (`chaine-de-production.md` § 5) fait sortir la PR du brouillon **après** le dernier push : le sommet garde les verts du brouillon, et le capitaine peut fusionner un sommet que rien n'a vérifié.
4. **Défaut D2 — la relance du capitaine.** `fusionner/scripts/boucle.sh` ne relance un contrôle rouge que par l'API Actions ; sous CircleCI il ne relance rien. `chantier/SKILL.md` suppose de même.
5. **Ce qui lit encore `.github/workflows/` ou suppose Actions dans `skills`** : socle de la chaîne (étape 6 du SKILL.md, gabarits `ci/ci.yml` et `ci/pr-titre.yml`, `CONTENU.md`, `admin.md`, `cheminsSensibles` qui ne protège ni `.circleci/**` ni `scripts/ci/**`), gates required-checks et zizmor, `scripts/chaine/github.sh`, `fusionner` (`boucle.sh`, textes de `file.sh`), `tickets/avancement.mjs` (ne lit que les check-runs, pas les statuts de commit que publie CircleCI), `socle-tests` (`mutation.yml`, étape CI de son SKILL.md, `coverage-diff.mjs` qui ne reconnaît que `GITHUB_ACTIONS`, `preuves.mjs` qui n'écrit que dans `$GITHUB_STEP_SUMMARY`), `socle-monorepo` (`check.mjs` sans mode documentation seule), `socle-mobile-expo` (`MOBILE_CI.md`), et les bancs `pose-du-socle.mjs`, `depot.test.mjs`, `preuve-suffisante-socle-tests.test.mjs`, `sautes-admis.mjs`, `mobile-en-ci.test.mjs`.
6. La CI du dépôt `skills` lui-même tourne encore sur Actions (dépôt public ; bancs verts le 2026-11-28) : hors de ce chantier.

## Ce qui change, vu par le produit

- Un projet neuf posé par le socle a une CI CircleCI qui tourne sur chaque PR, et l'admin a une recette écrite des réglages à faire à la main (CircleCI et GitHub).
- Une PR n'est jamais fusionnée sur un vert qui n'a rien vérifié (D1).
- Une PR rouge sous CircleCI est renvoyée à sa session avec le contrôle nommé, au lieu d'attendre une relance qui ne vient pas (D2).

## Règles

1. **Le socle pose CircleCI, plus Actions.** `.circleci/config.yml` paramétré (nom du projet, contexte `<dépôt>-github-lecture`, filtre du paquet API, base de test), `scripts/ci/perimetre.mjs`, les gates `circleci-durcie` et `circleci-valider`, l'étape `check:circleci` et le mode `CHECK_DOC_SEULE` de `check.mjs`, une ADR « CI sur CircleCI » ; les gabarits `ci/ci.yml` et `ci/pr-titre.yml` ne sont plus posés. Le contrôle du titre de PR devient une étape du pipeline (job `commits` ou `perimetre`).
2. **Rien de générique ne nomme un projet** : aucun nom d'atalian, d'anchorpost ou de fedora dans un gabarit.
3. **Un vert prouve une vérification (D1).** `perimetre` échoue (rouge, avec la note qui dit pourquoi) quand rien n'est vérifié parce que la PR est en brouillon ou que la branche n'a pas de PR ; il reste un arrêt vert pour une base hors develop, main et `sujet/`. La méthode change en conséquence : la PR sort du brouillon **avant** le dernier push, et ce dernier push (au plus tard la ligne `Status: Fait — PR #<n>` du ticket) déclenche le pipeline qui compte. Jamais de commit vide pour relancer la CI.
4. **Pas de relance sous CircleCI (D2).** Le capitaine reconnaît une CI CircleCI (statuts `ci/circleci: …`), ne cherche pas l'API Actions, et renvoie une PR rouge avec le contrôle nommé ; la session corrige et pousse.
5. **Les lecteurs lisent les statuts de commit** autant que les check-runs (required-checks, `avancement.mjs`, `boucle.sh`), et les checks exigés se déduisent des jobs du workflow `pr` de `.circleci/config.yml`.
6. **Chemins sensibles** : `.circleci/**` et `scripts/ci/**` rejoignent `cheminsSensibles` de `chaine.json`.
7. **Recette de l'admin** (`admin.md`) réécrite pour CircleCI : projet CircleCI avec « All pushes », « Only build pull requests » décoché, annulation des workflows redondants, secrets non passés aux forks, contexte `<dépôt>-github-lecture` restreint au projet avec `GITHUB_TOKEN_LECTURE` (jeton GitHub à grain fin, *Pull requests: read* et *Contents: read*, limité au dépôt, un an) ; checks exigés basculés vers `ci/circleci: <job>` après un premier pipeline vert.

## Décisions de conception

- A-13 — zizmor (linter de workflows Actions) n'est plus posé : il n'a plus d'objet sans `.github/workflows/` ; `circleci-durcie` tient le durcissement. Raison : règle 1.
- A-14 — D1 se tient par la règle 3 (rouge sur brouillon, méthode inversée), sans jeton d'API CircleCI. Raison : aucun réglage de plus pour l'admin, aucun crédit CI de plus (les brouillons ne lancent que `perimetre`), et un oubli de la session se voit rouge au lieu de passer vert.
- A-15 — D2 : renvoi sans relance (règle 4). Raison : une relance demanderait un jeton CircleCI dans chaque environnement de session.
- A-16 — `mutation` (socle-tests) devient un job du workflow `push` sur develop, validé par `circleci config validate` ; son premier passage réel sur un projet se note au `## Fog` de la carte. Raison : aucun modèle éprouvé (anchorpost l'a renvoyé à un ticket).
- A-17 — L'image `cimg/node` suit la majeure Node que pose le chantier 1 ; celui des deux chantiers qui livre en second aligne. Raison : les deux chantiers vont en parallèle (P-1).
- A-18 — Deux tickets en série : 1, la pose (socle de la chaîne, `check.mjs`, gates, ADR, admin, chemins sensibles, bancs) ; 2, les lecteurs (fusionner, chantier, tickets, socle-tests, mobile). Raison : le ticket 2 adapte des lecteurs à ce que pose le ticket 1.
- A-19 — Version du plugin : majeure (9.0.0, ou la suivante de `main`) au ticket 1, qui change ce que le socle pose ; mineure au ticket 2. Raison : README, « majeure quand un skill existant change de contrat ».
- A-20 — Les modèles se lisent dans leurs dépôts : la session du ticket attache `atalian-offer-generator` et `anchorpost` en lecture (`add_repo`) ; à défaut, elle le dit à l'architecte, qui lui transmet les fichiers par message. Rien d'un projet client n'est commité tel quel dans `skills` (dépôt public). Raison : `create_session` ne donne qu'un dépôt.

## Hors périmètre

- La CI du dépôt `skills` (fait 6).
- La bascule des projets existants : chacun la fait par son ticket.
- Les versions des outils (chantier 1).
