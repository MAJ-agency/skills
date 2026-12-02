# Le socle de la chaîne pose les deux CI, CircleCI et GitHub Actions : un projet passe de l'une à l'autre par des réglages, sans changer le dépôt

Status: ready-for-agent
Type: task
Modèle: opus — deux gabarits Actions à rétablir et mettre à jour, `perimetre.mjs` à faire lire l'environnement d'Actions, une garde de durcissement, la pose, l'ADR, la recette de l'admin dans les deux sens, des bancs qui figent l'absence d'Actions à inverser sans en sauter aucun.
Blocked by: —
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/socle-chaine-de-production/SKILL.md` (description l. 3, l. 16, étape 6 l. 39, l. 62, l. 71, l. 75), `skills/chaine/socle-chaine-de-production/references/ci/ci.yml` et `references/ci/pr-titre.yml` (à recréer), `references/scripts/ci/perimetre.mjs` et son banc, `references/scripts/github/pr-titre.mjs` et son banc, `references/scripts/verify/circleci-durcie.mjs` et `circleci-valider.mjs` (l. 3), `skills/chaine/chantier/SKILL.md` (l. 67), `skills/chaine/tickets/references/agents/issue-tracker.md` (l. 27), `scripts/socle-pose-passe-son-gate.test.mjs` (l. 88, 117-120), `references/scripts/verify/actions-durcie.mjs` et son banc (neufs), `references/circleci/config.yml` (commentaires seulement), `references/admin.md` (l. 10, 14, 16, 17, 39), `references/adr/ADR_ALL_ARC-N-ci-sur-circleci.md`, `references/CONTENU.md`, `references/docs-agents/chaine-de-production.md` (l. 130), `skills/chaine/fusionner/scripts/github.sh` (`reglage_checks_vides`, l. 742) et `checks-exiges-vides.test.mjs`, `scripts/pose-du-socle.mjs` (`VOISINS` l. 50-58, l. 346-377), `scripts/poses.test.mjs` (l. 35-40), `scripts/depot.test.mjs` (l. 1483, 1488), `scripts/sautes-admis.mjs`, `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`, `README.md` (l. 81), `graphify-out/`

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

## Décisions complémentaires (seconde relecture, A-48 à A-51)

- **A-48 — Checkout et accès à `origin` sous Actions.** Chaque job de `ci.yml` et `pr-titre.yml` extrait la tête de la PR, jamais la fusion d'essai : `actions/checkout` avec `ref: ${{ github.event.pull_request.head.sha }}` (sur un `push` : le `GITHUB_SHA` par défaut), `fetch-depth: 0`, `persist-credentials: false`. Les branches de base se lisent sous `refs/remotes/origin/*` (`git for-each-ref`, comme `pr-titre.mjs` l. 138). **Aucun job d'Actions ne fait de `git fetch`**, `commits` compris ; sous `GITHUB_ACTIONS=true`, `perimetre.mjs` ne fetche rien.
- **A-49 — Aucun appel à l'API ni jeton sous Actions pour le périmètre.** La PR, son état de brouillon, sa base et son sommet viennent de `GITHUB_EVENT_PATH` ; `ci.yml` garde `permissions: contents: read`. `perimetre.mjs` écrit le même fichier, au chemin que lisent les jobs (`/tmp/espace/ci/perimetre.json`), et écrit `pret`, `code`, `doc` dans `$GITHUB_OUTPUT`. L'arrêt vert d'un job se fait par des `if:` **d'étape** (`if: steps.perimetre.outputs.code == 'true'`), jamais par un `if:` de job sur `draft` (A-41). `pr-titre.mjs` reprend sous Actions la confirmation écrite pour CircleCI après CodeQL (#198) : la tête égale à `GITHUB_HEAD_REF`, la base prise par `for-each-ref`, les valeurs de l'événement passées par `env:` et confirmées par git.
- **A-50 — Ce qui est repris de la CI de `skills`.** Les empreintes des actions seules (`actions/checkout`, `actions/setup-node`), pas leurs entrées. Node par `.nvmrc` ; pnpm installé par `npm install --global pnpm@<majeure de config.yml>` sans `sudo`, après `setup-node` ; ni `pnpm/action-setup`, ni cache. Le banc des empreintes couvre `ci.yml` et `pr-titre.yml`.
- **A-51 — La garde refuse toute expression `${{ … }}` dans un `run:`**, comme `depot.test.mjs` (l. 72-87, 132-137) pour la CI de `skills`, et pas seulement `github.event.*`.

## Points ajoutés à « Ce qui est à faire »

- Le point 5 (recette) dit aussi les réglages propres à Actions : actions autorisées, permissions par défaut du jeton en lecture, approbation des PR de fourches.
- Le point 7 (ADR) réécrit aussi le point 3 (l. 22, `circleci-agent step halt` : son pendant sous Actions, A-49), le point 6 (l. 25, « Pas de relance par le capitaine » : faux sous Actions, où `boucle.sh` relance) et la ligne « Rester sur GitHub Actions | Il ne démarre plus » (l. 34).
- Le point 8 : `scripts/socle-pose-passe-son-gate.test.mjs` joue aussi `check:actions`.

## Hors périmètre

- `socle-tests` sous les deux CI (couverture, preuves, mutation) : ticket 6.
- Le traitement d'un rouge CircleCI : ticket 3 et la PR #182.
- La CI du dépôt `skills` ; le passage réel d'un projet existant.

## Comments

- (2026-12-02, session du ticket) Choix non tranchés par le ticket, pris prudemment :
  - Sous Actions, une PR vers une base hors `develop`, `main` et `sujet/` rend `pret` faux (arrêt vert), comme sous CircleCI : les déclencheurs de `ci.yml` n'en produisent pas. A-42 (« `pret` vrai pour tout `pull_request` ») vaut pour les bases que les déclencheurs couvrent.
  - Sous Actions, un `push` hors `develop` et `main`, ou un autre événement, est **rouge** (aucun déclencheur ne le produit ; rouge plutôt qu'un vert sans vérification).
  - Sous Actions, `de` et `base_sha` valent le merge-base calculé par git avec `origin/<base>`, pas le `base.sha` de l'événement : la valeur est confirmée par git (A-49).
  - `perimetre.mjs` écrit aussi `titre` dans `$GITHUB_OUTPUT` (en plus de `pret`, `code`, `doc`) : `pr-titre.yml` s'en sert pour son `if:` d'étape.
  - `actions-durcie` refuse aussi `pull_request_target`, que zizmor refusait : aucune dépendance nouvelle.
  - `check:actions` n'entre pas dans la liste `etapes` de la documentation seule (`chemins-documentation.json`, `socle-monorepo`) : un diff de documentation ne touche aucun workflow.
  - Les marqueurs `# socle-tests:qualite-apres`, `test-db-apres` et `jobs` sont placés dans `ci.yml` pour le ticket 6.
  - Postgres de `test-db` épinglé par empreinte, comme sous CircleCI.
  - Les gabarits YAML portent des guillemets doubles : le `format:check` du projet posé (Prettier) les exige.
- (2026-12-02, session du ticket) Recette d'un service tiers (critère T8 de la revue) : les pages de documentation de GitHub (réglages Actions d'un dépôt, événements, désactivation d'un workflow, checks exigés et jobs sautés, variables par défaut, `GITHUB_OUTPUT`) et de CircleCI (« Stop Building ») n'ont pas pu être lues depuis la session : les hôtes `docs.github.com` et `circleci.com` ne se résolvent pas dans son réseau. Les libellés de la variante GitHub Actions de `admin.md` et la commande d'arrêt de CircleCI sont donc écrits sans vérification datée. L'admin les confronte à la console au premier passage ; un libellé différent se corrige dans `admin.md`.
