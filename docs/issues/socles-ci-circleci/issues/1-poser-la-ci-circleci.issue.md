# Le socle de la chaîne pose la CI CircleCI, un vert prouve une vérification

Status: ready-for-agent
Type: task
Modèle: opus — généraliser un modèle éprouvé en gabarits paramétrés, corriger D1, adapter gates et bancs.
Blocked by: —
Dépendances: aucune nouvelle dans le `package.json` du dépôt `skills` ; la CLI CircleCI se télécharge dans la CI du projet, vérifiée par SHA-256, comme dans le modèle.
Fichiers chauds: `skills/chaine/socle-chaine-de-production/**` (SKILL.md, `CONTENU.md`, `references/admin.md`, gabarits `ci/`, `chaine.json`, `docs-agents/chaine-de-production.md`, `references/fragments/claude-md-fusion.md`, `references/scripts/github/pr-titre.mjs` et `pr-titre.test.mjs`), `skills/monorepo/socle-monorepo/references/racine/scripts/check.mjs`, `skills/monorepo/socle-monorepo/references/racine/package.json` (chaud aussi dans le ticket du chantier 1 : le second des deux livré se remet à jour avec `main`, A-3 du programme), `skills/chaine/sujet/scripts/sujet.sh`, `skills/chaine/sujet/SKILL.md`, `skills/chaine/fusionner/scripts/messages-du-regime.test.mjs`, `skills/chaine/chantier/references/regime-7.md`, `scripts/pose-du-socle.mjs`, `scripts/depot.test.mjs`, `scripts/sautes-admis.mjs`, `scripts/socle-pose-passe-son-gate.test.mjs`, `scripts/chaine-seule.test.mjs`, `scripts/poses.test.mjs`, `scripts/bascule.test.mjs`, `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`

Programme : [`../../../programmes/socles-a-jour.programme.md`](../../../programmes/socles-a-jour.programme.md). Spec : [`../socles-ci-circleci.spec.md`](../socles-ci-circleci.spec.md) (faits 1 à 5, règles 1, 2, 3, 5, 6, 7, A-13, A-14, A-17, A-19, A-20, A-21, A-24). Part de `main`.

## Le besoin

Voir la spec. Un projet neuf posé par le socle a une CI CircleCI qui tourne, et aucun vert sur un sommet qui n'a rien vérifié.

**Quand le ticket est fait :**

1. `socle-chaine-de-production` pose `.circleci/config.yml`, `scripts/ci/perimetre.mjs` (avec son test), les gates `circleci-durcie` et `circleci-valider` (avec leurs tests), et l'ADR « CI sur CircleCI » ; il ne pose plus `ci/ci.yml`, `ci/pr-titre.yml` ni zizmor (A-13). Le titre de PR se contrôle par le job `pr-titre` du workflow `pr`, avec le contexte du jeton de lecture, **non exigé** : le capitaine reste le juge (A-24). Le `config.yml` ne pose pas `mutation` : c'est le ticket 2. Rien ne nomme un projet (règle 2) ; les paramètres sont ceux de la pose (nom du dépôt, scope, paquet API).
2. `perimetre` est **rouge** sur une PR en brouillon ; sur une branche sans PR, il relit la PR par l'API pendant au plus 3 minutes, puis rouge avec la note « aucune PR : pousser après l'ouverture de la PR » ; vert-arrêté sur une base hors develop, main et `sujet/` (règle 3, A-21). Un test pour chaque cas, dont la PR ouverte pendant l'attente ; l'attente est injectable (horloge ou délai en paramètre). La méthode dit partout : sortir du brouillon, puis le dernier push. Là où elle est écrite : `docs-agents/chaine-de-production.md` § 5 (l. 130), `skills/chaine/sujet/scripts/sujet.sh` (`demande_de_relecture`, l. 475, figé par `skills/chaine/fusionner/scripts/messages-du-regime.test.mjs` l. 97), `skills/chaine/chantier/references/regime-7.md` (l. 17), `skills/chaine/socle-chaine-de-production/references/fragments/claude-md-fusion.md` (l. 7) et `skills/chaine/sujet/SKILL.md` (l. 80).
3. `check.mjs` (posé par `socle-monorepo`) gagne `check:circleci` et le mode `CHECK_DOC_SEULE` ; la liste des chemins de documentation se pose avec lui.
4. Tout lecteur de `.github/workflows/` sous `skills/chaine/socle-chaine-de-production/` est adapté ou retiré. Il y en a deux : le job `zizmor` de `references/ci/ci.yml` (l. 74), qui part avec le gabarit (A-13), et le test de `references/scripts/github/pr-titre.test.mjs` (l. 308), qui lit `ci/pr-titre.yml` : il part avec ce gabarit, ou lit le job `pr-titre` du `config.yml`. Les checks exigés et leurs lecteurs hors du socle : ticket 2 (règle 5).
5. `.circleci/**` et `scripts/ci/**` sont dans `cheminsSensibles` (règle 6).
6. `admin.md` est la recette CircleCI de la règle 7, dans l'ordre où l'admin la joue ; le SKILL.md dit, à la fin de la pose, ce que l'admin fait à la main.
7. Parmi les bancs qui figent Actions, seuls ceux des gabarits changent, et exigent désormais CircleCI : `scripts/depot.test.mjs` (l. 1332-1360, le workflow `pr-titre` du socle), `scripts/pose-du-socle.mjs` (l. 278-279), `scripts/sautes-admis.mjs` (l. 12) et le test sauté de `pr-titre.test.mjs` (l. 308). Les lignes de `depot.test.mjs` qui jugent la CI du dépôt `skills` lui-même restent (fait 6). Aucun banc n'est sauté ni assoupli. Un banc pose le socle dans un dépôt jouet et y joue `circleci-durcie` ; le test de `circleci-valider` joue contre un faux binaire `circleci` mis sur le PATH : aucun saut.
8. L'image `cimg/node` suit la majeure Node posée sur `main` au moment de la livraison, si le ticket du chantier 1 ne l'a pas déjà alignée (A-17). La commande `installer` installe pnpm comme le chantier 1 l'a écrit pour la Node retenue (corepack ou autre). postgres reste en 16 (A-22 de la spec du chantier 1).
9. Plugin : majeure suivante de `main` (A-19), avec sa note dans `NOTES-DE-VERSION.md` : ce qui change, et ce qu'un projet existant fait (la bascule, la recette de l'admin, la règle 3 de la méthode).

## Les modèles

Lis-les dans leurs dépôts (A-20) : attache `MAJ-agency/atalian-offer-generator` (branche `develop`) et `MAJ-agency/anchorpost` (PR #434, par les outils GitHub MCP) en lecture par `add_repo`. Si `add_repo` est refusé, écris-le à l'architecte (`send_message`) : il te transmet les fichiers par message. Le relevé détaillé t'est remis par message par l'architecte. Ce que les modèles ont de propre à leur projet ne se recopie pas.

## Hors périmètre

Les lecteurs hors du socle de la chaîne : `fusionner`, `chantier`, `tickets`, `socle-tests`, `socle-mobile-expo` (ticket 2). Les versions des outils (chantier 1) : les `package.json` gabarits n'y sont touchés que pour les scripts `check:circleci`.

## Comments
