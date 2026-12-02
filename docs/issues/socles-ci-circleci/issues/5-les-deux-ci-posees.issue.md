# Le socle de la chaîne pose les deux CI, CircleCI et GitHub Actions : un projet passe de l'une à l'autre par des réglages, sans changer le dépôt

Status: ready-for-agent
Type: task
Modèle: opus — deux gabarits Actions à rétablir et mettre à jour, `perimetre.mjs` à faire lire l'environnement d'Actions, une garde de durcissement, la pose, l'ADR, la recette de l'admin dans les deux sens, des bancs qui figent l'absence d'Actions à inverser sans en sauter aucun.
Blocked by: —
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/socle-chaine-de-production/SKILL.md` (description l. 3, l. 16, étape 6 l. 39, l. 62, l. 71, l. 75), `skills/chaine/socle-chaine-de-production/references/ci/ci.yml` et `references/ci/pr-titre.yml` (à recréer), `references/scripts/ci/perimetre.mjs` et son banc, `references/scripts/ci/pr-titre.mjs` et son banc (si la lecture de l'événement change), `references/scripts/verify/actions-durcie.mjs` et son banc (neufs), `references/circleci/config.yml` (commentaires seulement), `references/admin.md` (l. 10, 14, 16, 17, 39), `references/adr/ADR_ALL_ARC-N-ci-sur-circleci.md`, `references/CONTENU.md`, `references/docs-agents/chaine-de-production.md` (l. 130), `skills/chaine/fusionner/scripts/github.sh` (`reglage_checks_vides`, l. 742) et `checks-exiges-vides.test.mjs`, `scripts/pose-du-socle.mjs` (`VOISINS` l. 50-58, l. 346-377), `scripts/poses.test.mjs` (l. 35-40), `scripts/depot.test.mjs` (l. 1483, 1488), `scripts/sautes-admis.mjs`, `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`, `README.md` (l. 81), `graphify-out/`

Programme : [`../../../programmes/socles-a-jour.programme.md`](../../../programmes/socles-a-jour.programme.md). Spec : [`../socles-ci-circleci.spec.md`](../socles-ci-circleci.spec.md) (amendement P-3, A-40 à A-47). Suite : ticket [6](6-socle-tests-sous-les-deux-ci.issue.md), `socle-tests` sous les deux CI. Part de `main` (9.4.0).

## Le besoin

Décision du produit du 2026-12-02 (P-3) : « je veux pouvoir demain repasser sur GitHub sans m'embêter, sans faire de changement », puis « oui » à « garde-t-on les deux CI dans le plugin ? ». Depuis le ticket 1 (PR #198, 9.0.0), le socle ne pose plus que CircleCI ; les gabarits Actions supprimés se lisent au parent de `fa5319c` (`git show fa5319c^:skills/chaine/socle-chaine-de-production/references/ci/ci.yml`, idem `pr-titre.yml`).

Ce qui lit déjà les deux CI : `checks_commit` de `github.sh` (statuts de commit, avant le ticket 2), `avancement.mjs` (ticket 2, PR #204), `coverage-diff.mjs` (l. 331), `preuves.mjs` (l. 172), et la relance d'un run Actions rouge par `boucle.sh` (l. 336-348). Le traitement d'un rouge CircleCI reste au ticket 3.

## Décisions (spec, A-40 à A-45)

- **Les deux posées, une active (A-40).** L'étape 6 pose `.circleci/config.yml`, `.github/workflows/ci.yml` et `.github/workflows/pr-titre.yml`. La CI active se choisit sur les plateformes ; le dépôt ne change pas.
- **Actions vérifie aussi les brouillons (A-41).** Aucun `if:` sur `draft` : sous Actions, un job sauté compte comme réussi (ADR, l. 13), ce serait D1. Chaque vert d'Actions est une vraie vérification ; la sortie du brouillon (`ready_for_review`) relance un run sur le même sommet. La règle « sortir du brouillon, puis pousser » reste écrite comme règle de CircleCI ; elle est sans effet sous Actions.
- **Le même périmètre sous les deux CI (A-42).** `perimetre.mjs` lit aussi l'environnement d'Actions (`GITHUB_ACTIONS=true` : `GITHUB_EVENT_NAME`, `GITHUB_EVENT_PATH` pour la PR, sa base et son sommet, `GITHUB_SHA`, `GITHUB_REF_NAME`, `GITHUB_REPOSITORY`, le `GITHUB_TOKEN` du workflow en lecture) et écrit le même `perimetre.json`. Sous Actions, `pret` est vrai pour tout événement `pull_request` (brouillon compris, A-41) et pour un `push` sur `develop` ou `main`. Chaque job d'Actions joue `perimetre.mjs` en première étape et lit le fichier comme sous CircleCI (documentation seule, arrêt de `test-db`, plage de `commits`, base de la couverture et des preuves). Aucun job `perimetre` sous Actions.
- **Noms et checks exigés (A-43).** `ci.yml` : jobs `qualite`, `commits`, `test-db` (ceux du workflow `pr` de CircleCI moins `perimetre` et `pr-titre`), sans `name:` qui les renomme. `pr-titre.yml` : un job `pr-titre`, non exigé. Déclencheurs : `ci.yml`, `pull_request` vers `develop`, `main`, `sujet/**` (`types: [opened, synchronize, reopened, ready_for_review]`) et `push` sur `develop` et `main` ; `pr-titre.yml`, `pull_request` vers `develop` et `sujet/**`, avec `edited` en plus. Checks exigés sous Actions : `qualite`, `commits`, `test-db`, sur `develop` comme sur `main`. Actions épinglées par empreinte, les mêmes empreintes et versions que `.github/workflows/ci.yml` du dépôt `skills` (un banc le vérifie, comme `depot.test.mjs` l. 257). `permissions: contents: read` (plus `pull-requests: read` pour `pr-titre.yml`), `persist-credentials: false`, Node par `.nvmrc`, pnpm installé comme la commande `installer` de `config.yml` (l. 96-116).
- **La garde (A-44).** `references/scripts/verify/actions-durcie.mjs`, posée à côté de `circleci-durcie` : aucune valeur `${{ github.event.* }}` ni `${{ github.head_ref }}` dans un `run:`, permissions déclarées et sans écriture, actions épinglées par empreinte de 40 caractères, `persist-credentials: false`. Elle entre dans un script `check:actions`, inséré par la pose dans `package.json` et `scripts/check.mjs` comme `check:circleci` (A-26 ; `pose-du-socle.mjs` l. 369, 376). `zizmor` ne revient pas.
- **L'ADR (A-45).** Le fichier garde son nom `ADR_ALL_ARC-N-ci-sur-circleci.md` (figé par `pose-du-socle.mjs` l. 349 et l'étape 8) ; son titre devient « CI sur CircleCI ou GitHub Actions » ; son point 1 (« Le socle ne pose plus … ») est réécrit ; la décision P-3 et A-40 à A-44 y entrent, sans nom de projet client. Les renvois au titre (`admin.md` l. 10, `config.yml` l. 1, `circleci-durcie.mjs` l. 3, `circleci-valider.mjs` l. 3, `perimetre.mjs` l. 4, `chaine-de-production.md` l. 130, `CONTENU.md`, `chantier/SKILL.md`, `tickets/references/agents/issue-tracker.md`, le `SKILL.md` du socle) prennent le nouveau titre.

## Ce qui est à faire

1. Les deux gabarits Actions, d'après A-41 à A-43.
2. `perimetre.mjs` et son banc : les cas Actions (PR, PR brouillon, push sur `develop`, push ailleurs), à côté des cas CircleCI, qui ne changent pas.
3. `actions-durcie.mjs` et son banc (cas rouges et verts) ; `check:actions` inséré par la pose.
4. La pose : `scripts/pose-du-socle.mjs` (`VOISINS`, `poserLaChaineSeule`) pose les deux workflows ; `scripts/poses.test.mjs` les compte dans `FICHIERS_POSES`. Le banc du `pr-titre.yml` rétabli lit le workflow du plugin sans saut (`scripts/sautes-admis.mjs` reste vide).
5. La recette de l'admin (`admin.md`) dans les deux sens : activer l'une, désactiver l'autre (sinon les deux tournent et facturent), remplacer les checks exigés. Les l. 16 et 17 (retirer les anciens checks d'Actions, désactiver l'ancien workflow) et la vérification l. 39 (variante Actions : `qualite`, `commits`, `test-db`) sont réécrites.
6. `reglage_checks_vides` (`github.sh` l. 742) nomme les checks des deux CI et la case de la recette ; `checks-exiges-vides.test.mjs` suit.
7. Le `SKILL.md` du socle (description, l. 16, étape 6, l. 62, l. 71, l. 75), `CONTENU.md`, `README.md` l. 81 disent les deux CI.
8. Bancs : `depot.test.mjs` l. 1483 (absence de `references/ci`) s'inverse en présence des deux gabarits ; l. 1488 reste (aucun `.github/workflows` dans `config.yml`) si aucun commentaire de `config.yml` n'en a besoin. Un banc vérifie l'égalité des noms (A-43). Aucun autre banc n'est sauté ni assoupli ; `pnpm test` vert.
9. **Version** : la mineure suivante de `main`, avec sa note ; « Ce qu'un projet fait pour en profiter » : un projet posé avant reçoit les workflows Actions, `actions-durcie.mjs` et `check:actions` en reposant l'étape 6 ; aucun projet n'a à changer de CI.

## Hors périmètre

- `socle-tests` sous les deux CI (couverture, preuves, mutation) : ticket 6.
- Le traitement d'un rouge CircleCI : ticket 3 et la PR #182.
- La CI du dépôt `skills` ; le passage réel d'un projet existant.

## Comments
