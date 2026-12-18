# Le paquet vide publié, et la sonde du registre

Status: ready-for-agent
Type: task
Label: contre-revue
Modèle: opus — un paquet neuf dans un espace de travail pnpm, un workflow de publication à clé et à OIDC, son banc, puis trois installations d'un paquet privé à faire et à juger, deux publications réelles, et une conclusion qui tranche le registre.
Blocked by: —
Dépendances: aucune nouvelle
Fichiers chauds: `paquet/package.json` (à créer), `paquet/index.mjs` (à créer), `paquet/index.test.mjs` (à créer), `pnpm-workspace.yaml` (à créer), `pnpm-lock.yaml`, `package.json` (script `test`), `.github/workflows/publier-paquet.yml` (à créer), `scripts/publier-paquet.test.mjs` (à créer), `README.md` (« Structure »), `docs/issues/paquet-des-skills/issues/1-paquet-vide-et-sonde.issue.md`

Spec : [`../paquet-des-skills.spec.md`](../paquet-des-skills.spec.md), validée le 2026-12-18 (`P-8`) : faits 6 à 8, `A-5`, `A-6`, `A-10`, « Ce que fait le produit », ticket prévu 1 ; licence tranchée par `P-9`. Programme : carte `docs/programmes/preuves-sans-anchorpost.programme.md`, chantier 4.

## Le besoin

Les tickets 2 et 3 supposent un paquet privé que chaque endroit qui installe les dépendances d'un projet sait installer. Rien ne le prouve encore. Ce ticket crée le paquet, vide, le publie, et installe la version publiée là où elle devra l'être. Le résultat tranche le registre (`A-6`) et la voie de publication.

## Ce que la session porte

- **Deux PR.** La PR 1 porte le code : le paquet, l'espace de travail, le workflow, les bancs. Un `workflow_dispatch` ne se lance que si le fichier est sur la branche par défaut : la publication attend la fusion de la PR 1. La PR 2 porte la version `0.0.2`, la sonde sous `## Comments`, la conclusion et le `Status:` final.
- **La livraison** de chaque PR suit le prompt de lancement (`Label: contre-revue`). Après la PR 1, la session écrit à l'architecte, puis attend son message : la PR fusionnée.
- **Chemins sensibles.** Ce dépôt n'a pas de contrat `.claude/chaine.json` : pas de chemins sensibles, pas de ligne `Sensibles:`. Les deux workflows touchés sont relus par la contre-revue.
- **Les secrets.** La session ne lit aucun secret : le proxy le refuse. Elle apprend qu'un secret manque par le run, dont les messages le nomment. Ce ticket a besoin de deux secrets de ce dépôt : `NPM_TOKEN_PREMIERE` (« Ce que fait le produit », point 2) et `NPM_TOKEN`, une clé de lecture (point 4, ici pour ce dépôt).
- **Aucune clé n'est écrite** dans un fichier du dépôt, une variable d'environnement de la session, un commentaire ou un message. Une sortie copiée sous `## Comments` est relue avant d'être écrite.

## Décisions

Chaque décision est tranchée ; la session ne les rouvre pas. Un doute qui reste est une question à l'architecte, posée avant le code.

### Le paquet (`A-5`)

1. **`paquet/package.json`** porte exactement ces clés : `name` `@maj-agency/skills` ; `version` `0.0.1` ; `type` `module` ; `engines` `{ "node": ">=22" }` ; `exports` `{ ".": "./index.mjs" }` ; `files` `["index.mjs"]` ; `license` `UNLICENSED` (`P-9`) ; `publishConfig` `{ "access": "restricted", "registry": "https://registry.npmjs.org/" }`. Ni `dependencies`, ni `private`, ni `scripts`.
2. **`paquet/index.mjs`** n'exporte que `version`, la chaîne de `package.json`, écrite en dur.
3. **`pnpm-workspace.yaml`**, à la racine, déclare le seul paquet `paquet`. `pnpm install` régénère `pnpm-lock.yaml` (l'importeur `paquet`), commité avec le reste.
4. **`paquet/index.test.mjs`** est un banc `node --test`, sans dépendance. Le script `test` de `package.json` reçoit le motif `'paquet/*.test.mjs'`. `scripts/bancs.mjs` lit ses motifs dans ce script : le banc entre de lui-même dans le groupe `rapides`, ce que `scripts/bancs.test.mjs` vérifie. `scripts/bancs.mjs` et `.github/workflows/ci.yml` ne changent pas. Un fichier sous `paquet/` n'est pas de la documentation seule (`DOCUMENTATION_SEULE`) : il fait jouer les bancs de pose, et c'est voulu.
5. **`README.md`**, section « Structure » : deux lignes, `paquet/` (le paquet `@maj-agency/skills`, privé, publié par `publier-paquet.yml`) et `pnpm-workspace.yaml`. Rien d'autre du `README.md` ne change.

### Le workflow (`A-6`)

`.github/workflows/publier-paquet.yml` suit le workflow de publication de la CLI Anchorpost (fait 8), avec ces écarts. Il passe les deux tests de `scripts/depot.test.mjs` qui lisent tous les workflows : aucune expression `${{ }}` dans un `run:` (tout passe par `env:`), et chaque action épinglée par une empreinte de 40 caractères suivie de `# v<version>`, celles de `ci.yml`.

6. **Le déclencheur.** `workflow_dispatch` seul, deux entrées : `version` (texte, requise) et `publier` (booléen, `false` par défaut). Sans rien cocher : essai à blanc. `run-name` dit la version, puis `PUBLICATION` ou `ESSAI À BLANC`.
7. **Les droits.** `permissions: {}` au niveau du workflow. Job `publier` : `contents: read` et `id-token: write`, rien d'autre. Job `installer` : `contents: read` seul. `concurrency` : groupe `publier-paquet`, sans annulation.
8. **Contrôler la version et la branche** (étape du job `publier`, après le checkout). Refus, avec un message `::error::` qui dit la cause :
   - une version hors du format `X.Y.Z` ;
   - un lancement depuis une étiquette ;
   - une version différente de celle de `paquet/package.json` de la branche lancée ;
   - une branche autre que `main`, sauf pour une version `0.0.x`. Les versions `0.0.x` sont celles de la sonde : la `0.0.2` part de la branche de la PR 2.
9. **Node et npm.** `actions/setup-node`, `node-version: 22`, `registry-url: https://registry.npmjs.org`. Pas de pnpm dans ce job : `npm pack` et `npm publish` suffisent, le paquet n'a aucune dépendance. L'étape qui exige npm 11.5.1 au moins est reprise de la CLI Anchorpost, telle quelle.
10. **Lire le registre** (étape `Refuser une version déjà publiée`). Un paquet restreint ne se lit qu'avec une clé : l'étape lit `NPM_TOKEN` (secret de lecture) dans `NODE_AUTH_TOKEN`. Elle joue `npm view "$PACKAGE" versions --json` :
    - `NPM_TOKEN` vide : refus, message « secret NPM_TOKEN absent : un paquet restreint ne se lit pas sans clé de lecture » ;
    - la liste contient `VERSION` : refus, « la version <VERSION> de @maj-agency/skills est déjà publiée » ;
    - une liste sans `VERSION` : le paquet existe, sortie `premiere=false` ;
    - `E404` : le paquet n'existe pas, sortie `premiere=true` ;
    - toute autre erreur : sa sortie d'erreur affichée, puis refus, « registre illisible ».
11. **L'archive.** `npm pack` dans `paquet/`, vers `$RUNNER_TEMP`. Puis une vérification : le `package.json` de l'archive porte `PACKAGE` et `VERSION`, et l'archive ne contient que `package/package.json` et les chemins de `files` (un dossier couvre ce qui est dessous). Un autre fichier : refus, qui le nomme.
12. **Publier.** `npm publish "$ARCHIVE" --access restricted`, avec `--dry-run` en essai à blanc. La clé `NPM_TOKEN_PREMIERE` n'est lue que si `premiere=true` : elle passe alors dans `NODE_AUTH_TOKEN`. Sinon, seule la publication de confiance OIDC sert. L'étape écrit une ligne, avant `npm publish` :
    - `premiere=true`, clé présente : « clé de première publication » ;
    - `premiere=true`, clé absente : « publication de confiance » ;
    - `premiere=false` : « publication de confiance (le paquet existe : la clé de première publication n'est pas lue) ».
13. **Le résumé** du run dit la version, la branche, l'essai ou la publication, et la ligne de la décision 12.
14. **Le job `installer`** (sonde b, gardé). Il joue la CI d'un projet (`A-10`) après chaque vraie publication : `needs: publier`, `if: inputs.publier`. Il pose pnpm (`pnpm/action-setup`, `version: 10.28.0`) et Node 22, sans checkout. Son script :
    - refuse si `NPM_TOKEN` est vide, avec le message de la décision 10 ;
    - crée un dossier jetable sous `$RUNNER_TEMP`, avec un `package.json` minimal et un `.npmrc` dont la seule ligne est `//registry.npmjs.org/:_authToken=${NPM_TOKEN}`, écrite telle quelle (un heredoc au délimiteur entre apostrophes : le shell ne la développe pas) ;
    - répète `npm view "$PACKAGE@$VERSION" version` jusqu'à ce que la version paraisse, dans la limite du `timeout-minutes` du job ;
    - joue `pnpm add "$PACKAGE@$VERSION"`, puis importe le paquet et compare sa `version` à `VERSION` : égale, il l'écrit ; différente, refus.

    Raison de le garder : il prouve à chaque version ce que la CI d'un projet fera, avec la même ligne de `.npmrc`. Il ne coûte qu'un job, sur un lancement à la main.

### La sonde

15. **Après la fusion de la PR 1, la première version.** La session lance le workflow sur `main`, d'abord en essai à blanc, puis en publication :

    ```sh
    gh api -X POST repos/MAJ-agency/skills/actions/workflows/publier-paquet.yml/dispatches -f ref=main -f 'inputs[version]=0.0.1' -f 'inputs[publier]=false'
    ```

    Puis la même commande avec `inputs[publier]=true`. Elle lit chaque run (`gh run list --workflow publier-paquet.yml`, puis `gh run view <id> --log`). Si l'API refuse la forme des entrées, la session note la forme acceptée.

16. **Quand la session s'arrête.** Elle s'arrête, et l'écrit à l'architecte avec la ligne d'erreur du run, si : un secret manque (messages des décisions 10 et 14, ou `ENEEDAUTH`, `E401` à la publication) ; npm refuse un paquet privé (`E402`, abonnement). Ce sont des gestes du produit (« Ce que fait le produit », points 1, 2 et 4). Elle ne contourne rien : ni paquet public, ni autre registre.
17. **(a) La session cloud.** La session appelle `request_credential`, hôte `registry.npmjs.org`, pour une clé de lecture. La clé saisie, elle joue, dans un dossier jetable du scratchpad, sans `.npmrc` : `npm view @maj-agency/skills version`, puis `pnpm add @maj-agency/skills@0.0.1`. En cas d'échec, elle rejoue avec un `.npmrc` qui porte la ligne de `A-10` et `NPM_TOKEN` à une valeur factice, que le proxy doit remplacer. La documentation de l'outil prévient que le proxy peut ne pas traiter un registre public de paquets : un refus de l'outil, du formulaire ou du proxy se note tel quel, avec son message.
18. **(b) La CI.** Le job `installer` du run de publication. La session note son lien, sa conclusion et la ligne de version qu'il écrit.
19. **(c) Le worktree du capitaine.** Dans le scratchpad, un dépôt git jouet : un `package.json` qui dépend de `@maj-agency/skills` `0.0.1`, son `pnpm-lock.yaml`, commités. Puis `git worktree add`, et dans le worktree `pnpm install --frozen-lockfile --prefer-offline` (fait 6). La clé passe par le même chemin que (a).
20. **(d) La publication de confiance.** La session demande à l'architecte la déclaration du produit sur npmjs.com (« Ce que fait le produit », point 3), et attend sa réponse. Puis, sur la branche de la PR 2 : `paquet/package.json` et `paquet/index.mjs` passent à `0.0.2`, commit, push. Elle lance le workflow avec `-f ref=<branche de la PR 2>`, `inputs[version]=0.0.2`, en essai à blanc puis en publication. Le run doit écrire la ligne « publication de confiance (le paquet existe : … ) » de la décision 12. Puis `npm view @maj-agency/skills version` rend `0.0.2`, par le chemin de (a).
21. **Sous `## Comments`.** Une entrée datée par installation, (a) à (d) : la commande jouée, sa sortie (ou le lien du run), et « réussie » ou « échouée : <cause> ». Puis deux lignes de conclusion :
    - « registre : npmjs.com — <raison> » si (a), (b) et (c) ont réussi ; sinon « registre : GitHub Packages — <installation échouée, cause> », comme le prévoit `A-6`. GitHub Packages n'est pas sondé par ce ticket : la ligne le dit.
    - « publication : confiance OIDC — <raison> » si (d) a réussi ; sinon « publication : clé — <message de npm> ».

    Une cause qui ne tient pas au registre (un formulaire refusé, un outil absent) se dit comme telle. L'architecte écrit la décision nouvelle ; la session ne touche ni la spec ni la carte.

22. **Le `Status:` final**, dans la PR 2 : `Fait — PR #<numéro de la PR 2>`. L'entrée de `## Comments` qui ouvre la sonde nomme la PR 1.

### Les notes de version

23. **Pas de version du plugin, pas de note.** `.claude-plugin/plugin.json` ne livre que ses listes `skills` et `agents`. Ni `paquet/`, ni `.github/workflows/`, ni `scripts/` du dépôt n'y sont. Précédent : ticket 2 de `circuit-des-brouillons`. `NOTES-DE-VERSION.md` et `.claude-plugin/plugin.json` ne changent pas. Le paquet a sa propre version (`A-5`) ; sa première note de version vient avec le ticket 3, quand le plugin s'en sert.

## Surfaces

| Surface                                             | Preuve                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| --------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `paquet/package.json`, décision 1                   | `paquet/index.test.mjs` : chaque clé à sa valeur exacte ; ni `dependencies`, ni `private`, ni `scripts`                                                                                                                                                                                                                                                                                                                                                     |
| `paquet/index.mjs`, décision 2                      | même banc : les clés du module importé sont `["version"]`, et `version` égale celle de `package.json`                                                                                                                                                                                                                                                                                                                                                       |
| Le banc du paquet joue avec les autres, décision 4  | `scripts/bancs.test.mjs` (inchangé) : partition exacte, `paquet/index.test.mjs` compris                                                                                                                                                                                                                                                                                                                                                                     |
| L'espace de travail, décision 3                     | `pnpm install --frozen-lockfile` à la racine, sortie 0, puis `pnpm test` vert ; la CI de la PR 1 (jobs `rapides`, `poses`, `references`)                                                                                                                                                                                                                                                                                                                    |
| Expressions et actions épinglées, décisions 6 à 14  | `scripts/depot.test.mjs` (inchangé) : « aucun workflow n'écrit d'expression dans un `run:` », « aucun workflow n'utilise que des actions épinglées par empreinte »                                                                                                                                                                                                                                                                                          |
| Déclencheur et droits, décisions 6 et 7             | `scripts/publier-paquet.test.mjs` (à créer), sans lecteur YAML, comme les lecteurs de `depot.test.mjs` : `on:` ne porte que `workflow_dispatch`, `publier` vaut `false` par défaut ; `permissions: {}` au niveau du workflow ; le job `publier` a exactement `contents: read` et `id-token: write`, le job `installer` exactement `contents: read` ; aucun autre job                                                                                        |
| Contrôle de la version et de la branche, décision 8 | même banc : le script de l'étape, extrait par son nom et joué sous `bash` dans un dossier jouet qui a `paquet/package.json` en `0.0.2`. Refus pour `1.2`, pour une étiquette, pour `0.0.3`, pour `0.1.0` sur `feat/x` ; passe pour `0.0.2` sur `main` et sur `feat/x`                                                                                                                                                                                       |
| Lecture du registre, décision 10                    | même banc : le script de l'étape, joué sous `bash` avec un faux `npm` en tête du `PATH`. `NODE_AUTH_TOKEN` vide : refus, message qui nomme `NPM_TOKEN`. `["0.0.1","0.0.2"]` pour `0.0.2` : refus « déjà publiée ». `["0.0.1"]` : `premiere=false` dans `GITHUB_OUTPUT`. `E404` : `premiere=true`. `E401` : refus « registre illisible »                                                                                                                     |
| L'archive, décision 11                              | même banc : le script joué sur une archive faite par `tar` d'un dossier jouet. Conforme : passe. Un fichier hors de `files` : refus qui le nomme. Un autre nom ou une autre version : refus                                                                                                                                                                                                                                                                 |
| Publier, décision 12                                | même banc : le script joué avec un faux `npm` qui écrit ses arguments et `NODE_AUTH_TOKEN`. Essai : `publish <archive> --access restricted --dry-run`. Publication : sans `--dry-run`. `premiere=true` avec la clé : la ligne « clé de première publication », la clé dans `NODE_AUTH_TOKEN`. `premiere=true` sans la clé : « publication de confiance ». `premiere=false` avec la clé : la ligne de la décision 12, et la clé absente de `NODE_AUTH_TOKEN` |
| Le job `installer`, décision 14                     | même banc : `needs: publier` et `if: inputs.publier` ; le script contient la ligne `//registry.npmjs.org/:_authToken=${NPM_TOKEN}` à l'exact ; joué sous `bash` avec `NPM_TOKEN` vide, il refuse avant tout appel à `npm` ou `pnpm` (le faux `npm` n'est pas appelé)                                                                                                                                                                                        |
| La première version, décisions 15 et 16             | sans test : deux runs réels. Leurs liens et conclusions sous `## Comments`                                                                                                                                                                                                                                                                                                                                                                                  |
| Les installations (a) à (d), décisions 17 à 20      | sans test : gestes réels, chacun noté sous `## Comments` avec sa commande et sa sortie (décision 21)                                                                                                                                                                                                                                                                                                                                                        |
| La conclusion, décision 21                          | sans test : les deux lignes sous `## Comments`, lues par l'architecte et la contre-revue                                                                                                                                                                                                                                                                                                                                                                    |
| `README.md`, décision 5                             | sans test : la contre-revue lit les deux lignes                                                                                                                                                                                                                                                                                                                                                                                                             |
| Pas de version du plugin, décision 23               | `scripts/depot.test.mjs` (inchangé), test « la règle d'ascendance du plugin 7.16.0 » : vert sans changer `plugin.json` ni `NOTES-DE-VERSION.md`                                                                                                                                                                                                                                                                                                             |

## Vérification

- `node --test paquet/index.test.mjs scripts/publier-paquet.test.mjs scripts/depot.test.mjs scripts/bancs.test.mjs`, puis `pnpm test` à la racine (tous les bancs, aucun sauté ni assoupli).
- `node scripts/verify/documentation.mjs --base origin/main` et `node scripts/attribution.mjs`.
- `graphify update .`

## Hors périmètre

- Le calcul des preuves dans le paquet : ticket 2. Le plugin qui passe au paquet, et `.npmrc` dans les projets : ticket 3.
- Une sonde de GitHub Packages : seulement si l'architecte la décide après ce ticket.
- Retirer le secret `NPM_TOKEN_PREMIERE` : un geste du produit. Le workflow ne le lit plus dès que le paquet existe (décision 12).
- La spec et la carte du programme : l'architecte y écrit la décision qui suit la sonde.

## Comments
