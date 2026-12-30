# Les contrôles des tickets et de la documentation dans le paquet

Status: Fait — PR #414
Type: task
Label: contre-revue
Modèle: sonnet — des copies à l'octet et un petit module : tout est tranché, et les surfaces le prouvent.
Blocked by: —
Dépendances: aucune nouvelle — le paquet n'a toujours aucune dépendance (`A-5`), les bancs n'emploient que `node:`, `git` et `prettier`, déjà à la racine
Fichiers chauds: `paquet/package.json`, `paquet/index.mjs`, `paquet/index.test.mjs`, `paquet/maj-scripts.mjs`, `paquet/maj-scripts.test.mjs`, `paquet/en-tete-de-regle.mjs`, `paquet/scripts/**`, `scripts/copies-du-paquet.test.mjs`, `scripts/paquet-et-plugin.test.mjs`, `docs/issues/tickets-et-documentation-dans-le-paquet/issues/2-les-controles-des-tickets-et-de-la-documentation-dans-le-paquet.issue.md`

Spec : [`../tickets-et-documentation-dans-le-paquet.spec.md`](../tickets-et-documentation-dans-le-paquet.spec.md), validée (`P-18`) : faits 1, 4, 5 et 6, `A-19`, `A-20`, `A-22`, `A-24`, `A-26`, `A-27`, `A-31`, `A-32`, ticket prévu 2. Programme : carte `docs/programmes/preuves-sans-anchorpost.programme.md`, chantier 5. Part de `main`, le ticket 1 fusionné, le paquet `0.1.2` publié.

## Le besoin

Le paquet porte les scripts de suivi (ticket 1), pas les contrôles. Ce ticket y ajoute `tickets`, `cas-criticite`, `coherence-doc`, `documentation`, `budget-contexte` et `references-agent`, lancés par `maj-scripts`. Le paquet passe à la version `0.2.0`. Les projets gardent leurs copies : rien ne change pour eux.

## Où

- `paquet/scripts/verify/` — copies à créer : `tickets.mjs`, `cas-criticite.mjs`, `coherence-doc.mjs` de `skills/chaine/tickets/references/scripts/verify/` ; `documentation.mjs`, `documentation-regles.mjs` de `skills/chaine/documenter/references/scripts/verify/` ; `budget-contexte.mjs`, `references-agent.mjs`, `references-agent-regles.mjs` de `skills/monorepo/socle-monorepo/references/scripts/verify/`.
- `paquet/scripts/docs/paquet-des-skills.mjs` (à créer) — le module propre au paquet (décision 2). Son modèle est `skills/chaine/tickets/references/scripts/docs/paquet-des-skills.mjs`, que lit `tickets.mjs`.
- `paquet/maj-scripts.mjs`, `paquet/en-tete-de-regle.mjs`, `paquet/index.mjs`, `paquet/package.json`, et les bancs `paquet/maj-scripts.test.mjs`, `paquet/index.test.mjs`, `scripts/copies-du-paquet.test.mjs`, `scripts/paquet-et-plugin.test.mjs` — modifiés.
- `reglesDeLIndex` et `comparable` : dans `skills/chaine/fusionner/scripts/double-relecture.mjs`.

## Ce que la session porte

- **Une PR**, le code, les bancs et le `Status:` final. La livraison suit le prompt de lancement (`Label: contre-revue`).
- **Le plugin ne change pas.** Aucun fichier sous `skills/` n'est modifié, ni `.claude-plugin/plugin.json`, ni `NOTES-DE-VERSION.md`.
- **Elle ne publie rien.** L'architecte lance le workflow « Publier le paquet des skills » après la fusion.
- **Chemins sensibles.** Ce dépôt n'a pas de contrat `.claude/chaine.json` : pas de ligne `Sensibles:`.

## Les essais du 2026-12-30

Joués sur `main` (`fca1ddb`), sous Node 22.24. L'archive de `pnpm pack`, avec les huit copies, est déballée dans un dépôt jouet selon l'arborescence de pnpm : dossier `node_modules/.pnpm/`, lien symbolique `node_modules/@maj-agency/skills`, lanceur `node_modules/.bin/maj-scripts`. Aucune installation par un gestionnaire de paquets n'a été jouée.

| Essai | Résultat |
| --- | --- |
| Les six contrôles, par la copie du projet puis par `maj-scripts` | mêmes sorties et mêmes codes, au pivot 3 en `enforce` et en régime 8 compris |
| `tickets`, une grille de projet qui range un dossier en P2, avec `paquet-des-skills.mjs` recopié tel quel dans le paquet | **la grille du projet est ignorée, sans que rien le dise** : code 1 au lieu de 0 |
| Le même, avec le module de la décision 2, `tickets.mjs` inchangé | mêmes sorties, code 0 ; une grille mal formée : code 2 des deux côtés |
| Un réglage `paquet` mal formé dans `.claude/chaine.json` | code 2 par la copie du projet ; par le paquet, code 0 si le module ne lit pas ce réglage, code 2 et même message s'il le lit |
| `coherence-doc` par le lanceur, puis dans un projet atteint par un lien, puis sous un dossier à espace et à accent | joué, code 0 |
| `node --preserve-symlinks-main <lien>/maj-scripts.mjs coherence-doc` | **rien n'est joué, aucune sortie, code 0** ; avec le chemin réel du script (décision 4), le contrôle est joué |
| `cas-criticite` depuis un sous-dossier, ou depuis un autre dossier avec `PROJET_RACINE` | code 2, « double-relecture.mjs introuvable » |
| Sans `scripts/chaine/double-relecture.mjs` dans le projet | `tickets` (`relecture.double: criticite`) et `cas-criticite` : code 2 et même message des deux côtés |
| Un fichier de données absent | `glossaire-dette.json` : code 0, aucune dette ; `tickets-dette.json`, `references-agent-dette.json`, `references-agent-integrees.json` : code 1, l'erreur `ENOENT` de Node, qui nomme le fichier. Pareil des deux côtés, la trace de Node mise à part |
| `tickets --elaguer` par `maj-scripts` | écrit `scripts/verify/tickets-dette.json` du projet ; le paquet ne change pas |

## Décisions

Chaque décision est tranchée ; la session ne les rouvre pas. Un doute qui reste est une question à l'architecte, posée avant le code.

1. **Les copies** (`A-27`). Les huit fichiers de `## Où` sont copiés sans changer un octet. Avec ceux du ticket 1, `paquet/scripts/` porte vingt-quatre copies. Les messages d'usage restent ceux des originaux jusqu'au ticket 3.
2. **Le module propre au paquet** (`A-32`), `paquet/scripts/docs/paquet-des-skills.mjs`, est le seul fichier de `paquet/scripts/` qui n'est pas une copie. Il exporte :
   - `ReglageMalForme` et `dossierDuReglage(projet)`, repris de l'original : mêmes réglages admis, mêmes refus, mêmes messages ;
   - `importerLePaquet()`, asynchrone : il joue `dossierDuReglage` sur `PROJET_RACINE`, pour qu'un réglage mal formé reste refusé, puis rend les exports de `../../preuves.mjs`, où `lireGrille` ignore son argument et lit la grille du projet de `PROJET_RACINE` ;
   - `commandeDInstallation()`, qui rend `null` : `tickets.mjs` ne l'appelle que si le paquet manque.

   Il n'exporte pas `installer` et ne fait rien quand on le lance.
3. **`maj-scripts`** lance six noms de plus : les six contrôles, dans `scripts/verify`. Les modules `tickets-regles`, `documentation-regles`, `references-agent-regles` et `paquet-des-skills` sont des noms inconnus.
4. **Le chemin réel.** `maj-scripts` passe à Node le chemin du script après `realpathSync`. Ce chemin se calcule depuis le chemin réel de `maj-scripts.mjs` (`realpathSync` de son adresse) : un lien vers le seul fichier de la commande marche aussi sous `--preserve-symlinks-main`. Raison : `coherence-doc` compare son adresse à `process.argv[1]` et se tait quand elles diffèrent. Le script à lancer, introuvable : `maj-scripts : <message de l'erreur>` sur la sortie d'erreur, sortie 2.
5. **L'en-tête des règles** (`A-31`). `paquet/en-tete-de-regle.mjs` gagne `reglesDeLIndex`, corps et messages inchangés, avec `comparable` et le nom de l'index, non exportés. `tickets` et `cas-criticite` lisent toujours `scripts/chaine/double-relecture.mjs` du projet. Leur repli relatif ne mène à aucun fichier du paquet, et rien n'est mis à sa place : sans le lecteur du projet, le résultat est celui d'aujourd'hui.
6. **`cas-criticite`** juge le dossier courant et ne lit pas `PROJET_RACINE`. Il se lance depuis la racine du projet, comme son usage le dit. La commande ne change pas de dossier pour lui, car `--corps` et `--perimetre` peuvent être des chemins relatifs.
7. **Les données du projet** (`A-20`) se lisent et s'écrivent dans `scripts/verify/` du projet. Le paquet n'en livre aucune, pas même vide. Un fichier absent donne le résultat du tableau des essais ; ce ticket ne change pas ces messages.
8. **Les versions** (`A-26`). `paquet/package.json` et `paquet/index.mjs` passent à `0.2.0`. `files`, `bin` et `exports` ne changent pas. Un projet en `^0.1.0` ne reçoit pas `0.2.0` par une mise à jour ordinaire : le ticket 3 change la plage exigée.
9. **Les bancs.** `scripts/copies-du-paquet.test.mjs` passe à vingt-quatre copies et déclare à part le seul fichier propre au paquet. Les tests des scripts restent dans leurs skills, inchangés.

## Surfaces

Le dépôt jouet de `paquet/maj-scripts.test.mjs` reçoit aussi les scripts du skill `documenter`, `double-relecture.mjs` sous `scripts/chaine/`, et un lien `node_modules/@maj-agency/skills` vers `paquet/` : sans ce lien, la copie du projet ne juge pas les preuves, et l'égalité des rendus ne prouve rien. « Même rendu » : sortie standard, sortie d'erreur et code égaux à ceux de `node scripts/verify/<script>.mjs` joué dans le projet.

| Surface | Preuve |
| --- | --- |
| Les vingt-quatre copies, leur liste et le fichier propre au paquet, décisions 1 et 9 | `scripts/copies-du-paquet.test.mjs` : égalité à l'octet ; la liste exacte |
| `package.json` et la version, décision 8 | `paquet/index.test.mjs` : chaque clé à sa valeur exacte ; `version` vaut `0.2.0` aux deux endroits |
| L'archive, décisions 7 et 8 | `paquet/maj-scripts.test.mjs`, « l'archive » : les vingt-quatre copies, `paquet-des-skills.mjs`, aucun `*.test.mjs`, aucun fichier de données d'un projet |
| La liste des scripts et les noms inconnus, décision 3 | même banc : l'usage exact, quinze noms ; les quatre modules refusés en 2 |
| Même rendu des six contrôles, décision 1 | même banc : pour chacun, un appel en succès et un appel en écart |
| La grille du projet, décision 2 | même banc : `tickets` au pivot 3, `enforce`, un ticket que seule la grille du projet rend conforme : même rendu, code 0 ; sans cette grille, code 1 ; grille mal formée, code 2 |
| Le réglage `paquet`, décision 2 | même banc : réglage valide, code 0 ; réglage mal formé, même rendu, code 2 |
| Le module lit le réglage comme l'original et ne fait rien quand on le lance, décision 2 | `scripts/paquet-et-plugin.test.mjs` : `dossierDuReglage` des deux modules sur les mêmes contrats (absent, pas du JSON, sans clé, valide, `null`, clé en trop, `../x`, chaîne vide), même valeur ou même message ; la liste exacte des exports ; `commandeDInstallation()` rend `null` ; lancé, sortie vide et code 0 |
| Le chemin réel, décision 4 | `paquet/maj-scripts.test.mjs` : la commande lancée par un lien vers le dossier du paquet, puis par un lien vers le fichier `maj-scripts.mjs`, chacun avec et sans `--preserve-symlinks-main` : `coherence-doc` écrit sa ligne de résultat |
| Le script à lancer, introuvable, décision 4 | même banc : une copie du paquet sans `scripts/verify/tickets.mjs` : la sortie d'erreur commence par `maj-scripts : ` et nomme le fichier, code 2 |
| Paquet et projet sous un dossier à espace et à accent, décision 4 | même banc : `coherence-doc` et `documentation` écrivent leur ligne de résultat, code 0 |
| `reglesDeLIndex`, décision 5 | `scripts/paquet-et-plugin.test.mjs` : les quatre exports ; mêmes valeurs et mêmes refus sur des index aux schémas 2 et 3, d'un autre schéma, illisible, sans `rules`, sans `key`, à clé double, à niveau et à `code` illisibles |
| Le lecteur d'en-tête est celui du projet, décision 5 | `paquet/maj-scripts.test.mjs`, contrat à `"relecture": { "double": "criticite" }` : `double-relecture.mjs` du projet remplacé par un témoin qui refuse tout : `tickets` et `cas-criticite` rendent son refus, même rendu ; sans ce fichier, même rendu, code 2 pour les deux. À `"relecture": {}` et sans ce fichier, `tickets` écrit sa ligne « double-relecture.mjs introuvable », même rendu et même code |
| `cas-criticite` et le dossier courant, décision 6 | même banc : depuis la racine, `--corps` en chemin relatif, même rendu ; depuis `docs/`, `--corps` en chemin absolu, « double-relecture.mjs introuvable », code 2 |
| Les autres contrôles depuis un sous-dossier, `A-19` | même banc : `tickets`, `coherence-doc`, `documentation`, `budget-contexte` et `references-agent` rendent depuis `docs/` ce qu'ils rendent depuis la racine |
| Un fichier de données absent, décision 7 | même banc, un appel par fichier : le code du tableau des essais, égal à celui de la copie du projet ; au code 1, la sortie d'erreur nomme le fichier du projet |
| Une dette écrite dans le projet, décision 7 | même banc : `tickets --elaguer` change `tickets-dette.json` du projet ; aucun fichier du paquet ne change |
| Le plugin inchangé | sans test : le diff ne touche aucun fichier sous `skills/` ; la contre-revue le lit |
| Le paquet `0.2.0` publié et installé par un gestionnaire de paquets | sans test : l'architecte lance le workflow après la fusion, et son job `installer` installe la version publiée |

## Vérification

- `node --test paquet/*.test.mjs scripts/copies-du-paquet.test.mjs scripts/paquet-et-plugin.test.mjs scripts/bancs.test.mjs scripts/publier-paquet.test.mjs`, puis `pnpm test` à la racine (tous les bancs, aucun sauté ni assoupli).
- `pnpm install --frozen-lockfile`, `pnpm-lock.yaml` inchangé.
- `node scripts/verify/documentation.mjs --base origin/main` et `node scripts/attribution.mjs`.
- `graphify update .`

## Hors périmètre

- La comparaison des copies d'un projet avec les versions du plugin : ticket 5.
- Les messages d'usage, les appels du fait 7, `fin-de-tour.mjs`, la suppression des copies et la plage de version exigée : ticket 3.
- Un message plus clair quand un fichier de données manque, et `cas-criticite` lancé d'un sous-dossier : aucun résultat ne change ici.
- `poses-du-plugin.mjs` et l'original de `paquet-des-skills.mjs`, qui restent copiés dans les projets.

## Comments

- 2026-12-30 — Ticket écrit après les essais ci-dessus, puis réduit aux contrôles. Il se lance sans attendre le compte rendu du premier projet (`P-23`).
- 2026-12-30 — Relu seul par un agent neuf : trois bloquants, corrigés dans la décision 4 et quatre surfaces.
- 2026-12-30 — Choix de code : sans `PROJET_RACINE`, `paquet-des-skills.mjs` prend le dossier qui porte `scripts/`, le même repli que `tickets.mjs`. `maj-scripts` donne toujours la variable.
- 2026-12-30 — Choix des bancs : le dépôt jouet des contrôles écrit les deux fiches que `tickets` exige, à partir des listes de `tickets-regles.mjs`, au lieu de copier celles du skill. `paquet/maj-scripts.test.mjs` ne lit ainsi aucune documentation, et sa déclaration dans `scripts/bancs-lisent.json` reste `"lit": []`.
