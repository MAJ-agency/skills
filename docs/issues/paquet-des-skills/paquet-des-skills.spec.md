# Le paquet des skills, d'abord le calcul des preuves des cas

Programme : [`../../programmes/preuves-sans-anchorpost.programme.md`](../../programmes/preuves-sans-anchorpost.programme.md), chantier 4. État : validée par le produit le 2026-12-18 (`P-8`), sur les décisions du produit `P-5`, `P-6` et `P-7` de cette carte. Part de `main` (plugin 9.57.0).

## Le problème

Le calcul des preuves des cas vit dans le plugin, sous `skills/chaine/tickets/references/scripts/verify/` : `preuves-cas.mjs` et sa grille, `preuves-grille.json`. Le skill `tickets` les copie dans chaque projet, sous `scripts/verify/`. Chaque projet garde donc sa copie, que seule une repose met à jour, et la CLI Anchorpost tient son propre calcul. `P-5` veut un seul calcul, dans un paquet des skills ; ce chantier crée ce paquet et y met d'abord ce calcul.

## Faits établis

Relevés à la source, sur `main`.

1. `preuves-cas.mjs` compte 777 lignes, en ESM, et n'importe que des modules `node:`. Il charge à l'exécution `casDeRegle` et `enTeteDeRegle` de `double-relecture.mjs` (skill `fusionner`), cherché à côté du script, puis dans `scripts/chaine/` du projet, puis dans le plugin (`lecteurDEnTete`, l. 382-388).
2. Ses modes : le rapport en JSON, `--exigences <ticket>`, `--controle [--base <ref>]` et `--reposer-grille <grille du plugin>` (en-tête du script). Il lit `.claude/chaine.json` (`regles.schema`, `regles.preuves`), `anchorpost/anchorpost.json`, `anchorpost/manifest.json`, `docs/metier/regles`, la grille posée à côté de lui et les fichiers de test.
3. Deux scripts l'importent : `tickets.mjs` du skill `tickets` (l. 297-313, pour `lireGrille`) et `contexte-ticket.mjs` du skill `revue-de-ticket` (l. 312-338, pour `rapport`).
4. Le skill `tickets` (`SKILL.md`, étape de la copie) copie `references/scripts/verify/*` vers `scripts/verify/` du projet, garde la grille du projet, la repose par `--reposer-grille` en gardant `cheminsDuProjet`, et met `preuves-cas.mjs --controle` dans `check:tickets`. `tickets-regles.mjs` et plusieurs fiches des skills (`relecture`, `revue-de-ticket`, `chantier`, `architecte`, le gabarit de ticket, la fiche `tests.md` de `socle-monorepo`) nomment `scripts/verify/preuves-cas.mjs` ou sa grille.
5. `double-relecture.mjs` est un script du capitaine, que le skill `fusionner` copie dans `scripts/chaine/` du projet.
6. Le capitaine installe les dépendances de son worktree (`pnpm install --frozen-lockfile --prefer-offline`, skill `fusionner`, « Mise en place »), comme le hook de démarrage `demarrage.mjs` quand le lockfile a changé (skill `socle-chaine-de-production`).
7. Ce dépôt n'a pas d'espace de travail pnpm : son `package.json` racine, privé, ne sert qu'aux bancs. Sa CI (`.github/workflows/ci.yml`) tourne sous Node 22 et pnpm 10 ; aucun workflow ne publie sur npm. Sa licence est MIT.
8. Anchorpost publie sa CLI par un workflow (`.github/workflows/publier-cli.yml` du dépôt `anchorpost`) : déclenché à la main, essai à blanc par défaut, publication de confiance OIDC (`id-token: write`), un secret facultatif pour la seule première version. Sa décision de distribution est `ADR_ALL_ARC-16` d'Anchorpost, que `P-7` remplace.

## Ce qui change, vu par le produit

Un projet ajoute `@maj-agency/skills` à ses dépendances de développement. Il ne garde plus de copie du calcul : il le reçoit par une mise à jour du paquet. La CLI Anchorpost : chantier 3 de la carte (`P-15`). Chaque endroit qui installe les dépendances d'un projet porte une clé de lecture (`P-6`).

## Décisions de conception (architecte)

- **A-5 — Le nom, la source et la version.** Le paquet s'appelle `@maj-agency/skills`. Sa source vit dans un dossier `paquet/` à la racine de ce dépôt, déclaré comme espace de travail pnpm. Il est en ESM, exige Node 22 au moins et n'a aucune dépendance à l'exécution. Sa version est propre au paquet (semver), indépendante de celle du plugin ; le skill `tickets` nomme la version minimale qu'il exige. Raison : le plugin change souvent sans toucher au calcul.
- **A-6 — Le registre et la publication.** ~~Le paquet est publié sur npmjs.com, en accès restreint à l'organisation (`P-6`). Un workflow de ce dépôt le publie : déclenché à la main, essai à blanc par défaut, publication de confiance OIDC. La première version part par une clé de publication que crée le produit. Si la sonde (ticket 1) montre qu'une session cloud ou la CI d'un projet ne peut pas installer un paquet privé de npmjs.com, le repli est GitHub Packages, sous le même nom ; le choix final s'écrit après la sonde, par une décision nouvelle. Raison : la CLI Anchorpost est déjà publiée ainsi, et le même geste sert aux deux paquets.~~ Remplacée le 2026-12-21 par `A-11` (`P-11`) : l'organisation npm n'a pas d'offre payante, et npmjs.com a refusé la première publication (erreur `E402`).
- **A-7 — Le contenu de la première version.** Le paquet porte le calcul (le rapport, `--exigences` et `--controle` de `preuves-cas.mjs`) et la grille. Une commande `maj-preuves` garde ces modes, leurs sorties et leurs codes de retour. Une bibliothèque, `@maj-agency/skills/preuves`, exporte le calcul pour la CLI Anchorpost. La lecture de l'en-tête d'une règle (`casDeRegle`, `enTeteDeRegle`) entre dans le paquet ; `double-relecture.mjs` garde sa copie tant que sa famille n'y est pas entrée, et un banc de ce dépôt vérifie que les deux lisent pareil. Raison : le calcul ne dépend plus d'un script du capitaine cherché à trois endroits, et les sorties gardées laissent `check:tickets` et les relectures inchangés hors du nom de la commande.
- **A-8 — La grille.** La grille commune vient du paquet. Le projet ne garde que `cheminsDuProjet`, dans `scripts/verify/preuves-grille.json`. `--reposer-grille` disparaît : quand le ticket 3 le code, il remplace la décision 5 du ticket 3 de `criticite-sans-anchorpost` (`../criticite-sans-anchorpost/issues/3-niveau-exige-des-cas.issue.md`). Raison : une mise à jour du paquet suffit à changer la grille commune, et la part du projet reste à lui.
- **A-9 — Le plugin passe au paquet** (précisée par `A-12`). `preuves-cas.mjs` et la grille quittent `references/scripts/verify/`. `tickets.mjs` et `contexte-ticket.mjs` lisent le calcul dans le paquet installé ; `check:tickets` appelle `maj-preuves --controle`. Le skill `tickets` pose le paquet (~~`pnpm add -Dw @maj-agency/skills`, la ligne de clé dans `.npmrc`, le secret de CI~~ `A-12`) et dit comment reposer un projet déjà posé : retirer la copie, réduire la grille à `cheminsDuProjet`. Dans un projet sans le paquet, `tickets.mjs` le dit et donne la commande d'installation. Raison : une seule source du calcul, et un projet non reposé sait quoi faire.
- **A-10 — Les clés de lecture.** ~~En CI de chaque projet : un secret de lecture, `NPM_TOKEN`, et la ligne `//registry.npmjs.org/:_authToken=${NPM_TOKEN}` dans `.npmrc`. En session cloud : une clé enregistrée dans l'environnement, si la sonde montre que cette voie marche. En local : la connexion npm de la personne. Le capitaine et le hook de démarrage, qui lancent `pnpm install`, en ont besoin aussi. Raison : un paquet privé ne s'installe qu'avec une clé, et chacun de ces endroits installe les dépendances (faits 6 et 7).~~ Remplacée le 2026-12-21 par `A-11` (`P-11`).
- **A-11 — Le registre GitHub Packages et ses clés** (`P-11`). Le paquet est publié sur GitHub Packages (`https://npm.pkg.github.com`), sous le même nom, et reste privé à l'organisation (`P-6`). Le workflow de ce dépôt le publie avec le jeton qu'Actions donne au run (`GITHUB_TOKEN`, droit `packages: write`) : ni clé de publication, ni publication de confiance OIDC. Il garde son déclenchement à la main et son essai à blanc par défaut. Un projet fait pointer le scope `@maj-agency` vers ce registre dans son `.npmrc` (`@maj-agency:registry=https://npm.pkg.github.com`) ; ce réglage vaut pour tout le scope, donc aussi pour la CLI Anchorpost (chantier 3 de la carte). Pour lire le paquet : en CI d'un projet de l'organisation, le `GITHUB_TOKEN` du run, si le paquet donne l'accès en lecture à ce dépôt ; en session cloud et en local, un jeton GitHub classique avec le droit `read:packages`. La sonde du ticket 1 vérifie trois points : le paquet publié depuis ce dépôt public est bien privé ; une session cloud l'installe ; la CI d'un projet l'installe. Raison : GitHub Packages est compris dans l'offre GitHub de l'organisation, et les dépôts y sont déjà.
- **A-12 — Le registre dans un projet, et le périmètre du ticket 3** (2026-12-23). Le `.npmrc` d'un projet porte la seule ligne du scope ; le jeton vient de la configuration de l'utilisateur, jamais d'un fichier du dépôt. Le ticket 3 couvre aussi la recette d'accès du socle de la chaîne, ses gabarits de CI, `sujet.sh` et le skill `anchorpost`. Raison : pnpm 12 ignore un jeton écrit dans le `.npmrc` d'un projet ; la même ligne de scope sert au paquet et à la CLI Anchorpost. Précise `A-9`. Écrit dans `issues/3-le-plugin-passe-au-paquet.issue.md`, dont la table des essais porte les preuves.
- **A-28 — Le lecteur d'en-têtes admet quatre écritures de plus, et une règle illisible n'arrête plus le compte en `observe`** (2026-12-27, ticket 4 ; amende `A-143` de [`relecture-independante.spec.md`](../gouverner-nos-boucles/relecture-independante.spec.md)). Les écritures admises sont dites en tête de `paquet/en-tete-de-regle.mjs`. La liste reste fermée et sans bibliothèque YAML : le capitaine joue ce lecteur sans `node_modules`, et une écriture ambiguë y reste refusée. En `enforce`, ou quand la règle illisible est celle demandée, le refus demeure, toutes les règles illisibles nommées. Un numéro de règle qui commence par zéro est lu, comme le skill `tickets` l'admet. Raison : un premier projet a des règles valides en YAML que le lecteur refusait, et des règles que le compte omettait sans le dire.
- **A-29 — Le paquet peut s'installer dans un dossier à part** (2026-12-28, ticket 5 ; accord du produit). La clé facultative `paquet.dossier` de `.claude/chaine.json` nomme ce dossier ; la marche à suivre est dans le skill `tickets`, « Le paquet dans un dossier à part ». Le contrat lu est celui du projet qui porte les scripts, parce que la relecture joue le code de la base. L'installation passe par le script `prepare` : un seul endroit à changer, au lieu de chaque script de la chaîne qui joue `pnpm install`. Raison : l'hébergement d'un premier projet installe les dépendances sans jeton.

## Ce que fait le produit

Avant le 2026-12-21 (`A-6`, remplacée) : ~~1. Vérifier que l'organisation npm `maj-agency` permet les paquets privés (abonnement payant). 2. Créer la clé de la première publication et l'enregistrer comme secret de ce dépôt, sous le nom `NPM_TOKEN_PREMIERE`, celui qu'emploie déjà Anchorpost pour le même geste. 3. Après la première version, déclarer la publication de confiance sur npmjs.com. 4. Créer une clé de lecture, et l'enregistrer comme secret `NPM_TOKEN` de ce dépôt (le workflow de publication et sa sonde l'utilisent), puis dans la CI (`NPM_TOKEN`) et les environnements des projets.~~

Depuis `A-11` :

1. Après la première publication, vérifier dans les réglages du paquet, sur GitHub, qu'il est privé, et donner l'accès en lecture aux dépôts des projets qui l'installent.
2. Créer un jeton GitHub classique avec le droit `read:packages`, et l'enregistrer dans les environnements des sessions cloud et sur les postes.
3. Supprimer les clés npm créées pour `A-6` et les secrets `NPM_TOKEN` et `NPM_TOKEN_PREMIERE` de ce dépôt : plus rien ne les emploie.

## Les tickets prévus

1. Le paquet vide publié, et la sonde : une session cloud, la CI d'un projet et le worktree du capitaine installent-ils un paquet privé ? Le paquet publié depuis ce dépôt public est-il privé ? Elle vérifie le registre de `A-11`.
2. Le calcul et la grille dans le paquet, la commande `maj-preuves` et la bibliothèque, leurs bancs repris des bancs actuels, première publication (`A-7`, `A-8`).
3. Le plugin passe au paquet : skill `tickets`, `tickets.mjs`, `contexte-ticket.mjs`, `tickets-regles.mjs`, `check:tickets`, les fiches du fait 4, la repose, les notes de version (`A-9`, `A-12`).
4. Le correctif du lecteur d'en-têtes et du compte, version 0.1.2 (`A-28`).
5. L'installation du paquet dans un dossier à part (`A-29`).

La repose dans chaque projet se fait par l'architecte de ce projet.

## Questions au produit

- ~~**Q-1** — Le paquet porte-t-il la licence MIT du dépôt ?~~ Tranchée le 2026-12-18 (`P-9`) : le paquet n'a pas de licence ; son `package.json` porte `"license": "UNLICENSED"`.

## Hors périmètre

- Les autres familles de scripts copiés par les skills : chacune entre dans le paquet par son propre chantier (`P-5`).
- La CLI Anchorpost : le chantier 3 (`P-7`, `P-15`).
- La repose dans les projets.
