# Le socle de la chaîne pose la CI CircleCI, un vert prouve une vérification

Status: ready-for-agent
Type: task
Modèle: opus — généraliser un modèle éprouvé en gabarits paramétrés, corriger D1, adapter gates et bancs.
Blocked by: —
Dépendances: aucune nouvelle dans le `package.json` du dépôt `skills` ; la CLI CircleCI se télécharge dans la CI du projet, vérifiée par SHA-256, comme dans le modèle.
Fichiers chauds: `skills/chaine/socle-chaine-de-production/**` (SKILL.md, `CONTENU.md`, `references/admin.md`, gabarits `ci/`, `chaine.json`, `docs-agents/chaine-de-production.md`), `skills/monorepo/socle-monorepo` (`check.mjs`), `scripts/pose-du-socle.mjs`, `scripts/depot.test.mjs`, `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`

Programme : [`../../../programmes/socles-a-jour.programme.md`](../../../programmes/socles-a-jour.programme.md). Spec : [`../socles-ci-circleci.spec.md`](../socles-ci-circleci.spec.md) (faits 1 à 5, règles 1, 2, 3, 5, 6, 7, A-13, A-14, A-16, A-17, A-19, A-20). Part de `main`.

## Le besoin

Voir la spec. Un projet neuf posé par le socle a une CI CircleCI qui tourne, et aucun vert sur un sommet qui n'a rien vérifié.

**Quand le ticket est fait :**

1. `socle-chaine-de-production` pose `.circleci/config.yml`, `scripts/ci/perimetre.mjs` (avec son test), les gates `circleci-durcie` et `circleci-valider` (avec leurs tests), et l'ADR « CI sur CircleCI » ; il ne pose plus `ci/ci.yml`, `ci/pr-titre.yml` ni zizmor (A-13). Le titre de PR se contrôle dans le pipeline (règle 1). Rien ne nomme un projet (règle 2) ; les paramètres sont ceux de la pose (nom du dépôt, scope, paquet API).
2. `perimetre` est **rouge** sur une PR en brouillon et sur une branche sans PR, vert-arrêté sur une base hors develop, main et `sujet/` (règle 3), avec un test pour chaque cas. `chaine-de-production.md` § 5 dit : sortir du brouillon, puis le dernier push.
3. `check.mjs` (posé par `socle-monorepo`) gagne `check:circleci` et le mode `CHECK_DOC_SEULE` ; la liste des chemins de documentation se pose avec lui.
4. Le gate des checks exigés lit les jobs du workflow `pr` de `.circleci/config.yml` (règle 5) ; `scripts/chaine/github.sh` et tout lecteur de `.github/workflows/` du socle de la chaîne sont adaptés.
5. `.circleci/**` et `scripts/ci/**` sont dans `cheminsSensibles` (règle 6).
6. `admin.md` est la recette CircleCI de la règle 7, dans l'ordre où l'admin la joue ; le SKILL.md dit, à la fin de la pose, ce que l'admin fait à la main.
7. Les bancs du dépôt qui figeaient Actions (`depot.test.mjs`, `pose-du-socle.mjs`, `sautes-admis.mjs`…) exigent désormais CircleCI ; aucun banc n'est sauté ni assoupli. Un banc pose le socle dans un dépôt jouet et y joue `circleci-durcie` (et `circleci config validate` si la CLI est disponible dans la session ; sinon le dire dans la PR).
8. L'image `cimg/node` suit la majeure Node posée sur `main` au moment de la livraison (A-17).
9. Plugin : majeure suivante de `main` (A-19), avec sa note dans `NOTES-DE-VERSION.md` : ce qui change, et ce qu'un projet existant fait (la bascule, la recette de l'admin, la règle 3 de la méthode).

## Les modèles

Lis-les dans leurs dépôts (A-20) : attache `MAJ-agency/atalian-offer-generator` (branche `develop`) et `MAJ-agency/anchorpost` (PR #434, par les outils GitHub MCP) en lecture par `add_repo`. Le relevé détaillé t'est remis par message par l'architecte. Ce que les modèles ont de propre à leur projet ne se recopie pas.

## Hors périmètre

Les lecteurs hors du socle de la chaîne : `fusionner`, `chantier`, `tickets`, `socle-tests`, `socle-mobile-expo` (ticket 2). Les versions des outils (chantier 1) : les `package.json` gabarits n'y sont touchés que pour les scripts `check:circleci`.

## Comments
