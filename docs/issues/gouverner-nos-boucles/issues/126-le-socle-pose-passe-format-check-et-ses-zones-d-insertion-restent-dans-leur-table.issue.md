# Le socle posé en « chaîne seule » passe `format:check` : les gabarits au format qu'ils posent, et les lignes insérées restent dans leur table

Status: ready-for-agent
Type: task
Modèle: opus — vingt gabarits de quatre skills à reformater, quatre tables à zone d'insertion à mettre hors de portée de Prettier, deux gestes de la pose (`trancher`, `inserer`) et les phrases des deux `SKILL.md` qui les écrivent, un garde qui gagne un gate et un banc de composition neuf ; un reformatage naïf passe pour juste et détache en silence les lignes que les skills insèrent (« La cause », 3). Les choix sont écrits ci-dessous et ont été joués sur une copie ; qui veut en changer un l'écrit à son lanceur, il ne tranche pas.
Label: contre-revue
Blocked by: —
Dépendances: `prettier`
Fichiers chauds: `scripts/pose-du-socle.mjs` (`trancher`, 220-223 ; `inserer`, 328-335 ; le bloc `anchorpost`, 364-394) ; `scripts/socle-pose-passe-son-gate.test.mjs` (l'en-tête, 1-5 ; après le `lint`, 83-84 ; un test neuf) ; `package.json` et `pnpm-lock.yaml` du plugin (par `pnpm add -D`, jamais à la main) ; les vingt gabarits de « Les fichiers » et les six fragments `readme-ou-vit-quoi.md` ; `skills/monorepo/socle-monorepo/SKILL.md` (44, 54) ; `skills/chaine/socle-chaine-de-production/SKILL.md` (43) ; `scripts/bascule.test.mjs` (225, une assertion) ; `.claude-plugin/plugin.json` et `NOTES-DE-VERSION.md`. **Seul dans sa PR.** Les tickets 96 et 104, qui changeaient `docs-agents/chaine-de-production.md` et devaient passer avant (ticket 114, « Hors périmètre »), sont `Fait` (PR 170 et 177). La PR #161, ouverte depuis le 2026-11-24 et en conflit avec `main`, change `docs-agents/chaine-de-production.md` et `fragments/claude-md-fusion.md` : si elle entre la première, la session reformate le gabarit sur `main` à jour ; sinon, la PR #161 reprend le gabarit reformaté. Aucune autre PR ouverte ne touche ces fichiers hors des fichiers de version. Aucun ticket ouvert des programmes `socles-a-jour-versions` et `socles-ci-circleci` ne les touche (le ticket 3 de `socles-ci-circleci`, `needs-triage`, ne touche que `fusionner`, `chantier` et `sujet`). Lignes lues sur `origin/main` à `19e61af` (plugin 9.3.3).

## Le besoin

Ticket 114, décision 6 et « Hors périmètre » : le garde `scripts/socle-pose-passe-son-gate.test.mjs` pose un socle en « chaîne seule » et y joue `lint` et `check:contexte`, mais pas Prettier, parce que des fichiers posés ne sont pas au format que le projet exige (`format:check`, gabarit `socle-monorepo/references/racine/package.json:20`). Un projet neuf commite ces fichiers par `lint-staged`, qui les reformate au premier commit : le défaut ne se voit pas au jour de la pose, il se paie après (« La cause », 3). Le besoin : **les gabarits posent des fichiers que `prettier --check .` accepte, les lignes que les skills insèrent restent dans leur table, et le garde joue `format:check`, vert.**

## Les fichiers

Relevé sur `origin/main` à `19e61af`, sur la pose de `poserLaChaineSeule` (179 fichiers posés, 183 avec Anchorpost), par `prettier --check .` (Prettier 3.10.1, la configuration et le `.prettierignore` posés). **19 fichiers en « chaîne seule », 20 avec Anchorpost** (le ticket 114 en comptait 18 à `3daedcd` : les deux workflows `.github/workflows/` ont quitté la pose avec la CI CircleCI ; l'ADR de la CI, `scripts/check.mjs` et les quatre gabarits de tickets s'y sont ajoutés). `.circleci/config.yml` passe.

| Fichier posé | Gabarit source | Ce que Prettier change |
| --- | --- | --- |
| `.claude/rules/tests.md` | `skills/monorepo/socle-monorepo/references/racine/.claude/rules/tests.md` | la table des types (zone `socle:tests`), une ligne vide avant `<!-- socle:tests -->` et `<!-- socle:tests-commandes -->`, deux lignes vides laissées par la branche `TENANT-B` retirée |
| `CLAUDE.md` | `…/socle-monorepo/references/racine/CLAUDE.md`, plus `…/socle-chaine-de-production/references/fragments/claude-md-routing.md` (et celui d'Anchorpost) | la table de routage, les deux lignes du fragment collées sans alignement (elles tombent hors de la table, « La cause », 2) |
| `README.md` | `…/socle-monorepo/references/racine/README.md`, plus les fragments `readme-ou-vit-quoi.md`, `readme-prerequis.md`, `readme-commandes.md` du socle de la chaîne | les tables des prérequis et des commandes, une ligne vide avant chaque marqueur qui suit une table, l'arbre de la chaîne hors de tout bloc de code (ses espaces fondus) |
| `commitlint.config.mjs` | `…/socle-monorepo/references/racine/commitlint.config.mjs` | apostrophes en guillemets, la liste des types repliée |
| `eslint.config.mjs` | `…/socle-monorepo/references/racine/eslint.config.mjs` | une ligne de plus de 100 colonnes repliée (`:90`) |
| `scripts/check.mjs` | `…/socle-monorepo/references/racine/scripts/check.mjs` | un ternaire tenu sur une ligne |
| `docs/adr/ADR_ALL_ARC-10-ci-sur-circleci.md` | `…/socle-chaine-de-production/references/adr/ADR_ALL_ARC-N-ci-sur-circleci.md` | une table |
| `docs/agents/chaine-admin.md` | `…/socle-chaine-de-production/references/admin.md` | l'indentation de « 3 bis », une ligne vide avant une liste |
| `docs/agents/chaine-de-production.md` | `…/socle-chaine-de-production/references/docs-agents/chaine-de-production.md` | des tables, des emphases |
| `docs/agents/gabarits/demande.md` | `skills/chaine/tickets/references/gabarits/demande.md` | des tables |
| `docs/agents/gabarits/regle.md` | `…/tickets/references/gabarits/regle.md` | des tables |
| `docs/agents/gabarits/spec.spec.md` | `…/tickets/references/gabarits/spec.spec.md` | des tables |
| `docs/agents/gabarits/ticket.issue.md` | `…/tickets/references/gabarits/ticket.issue.md` | des tables |
| `docs/features/socle/all/issues/SPEC_ALL_SOC-1-socle.03.issue.md` | `…/socle-monorepo/references/tickets/3-client-et-forme-de-l-authentification.issue.md` | une table, `*…*` en `_…_` |
| `docs/features/socle/all/issues/SPEC_ALL_SOC-1-socle.07.issue.md` | `…/socle-monorepo/references/tickets/7-pare-feu-ci.issue.md` | deux lignes vides laissées par la branche `TENANT-B` retirée |
| `docs/features/socle/all/issues/SPEC_ALL_SOC-1-socle.09.issue.md` | `…/socle-monorepo/references/tickets/9-registre-des-regles-metier.issue.md` | deux lignes vides de suite |
| `docs/methode/decisions.md` | `…/socle-monorepo/references/methode/decisions.md` | une table |
| `docs/methode/nomenclature.md` | `…/socle-monorepo/references/methode/nomenclature.md` | des tables, dont celle des contextes, qui porte `{{TITRE}}` (`:157`) |
| `docs/methode/pare-feu-ci.md` | `…/socle-monorepo/references/methode/pare-feu-ci.md` | deux lignes vides laissées par chaque marqueur de branche retiré |
| `anchorpost/manifest.json` (avec Anchorpost seulement) | `skills/chaine/anchorpost/references/manifest.json` | le tableau `documents` tenu sur une ligne |

## La cause, à la source

Lignes lues sur `origin/main` à `19e61af` (plugin 9.3.3).

1. **Des gabarits jamais passés par Prettier.** Quatorze des vingt fichiers ne demandent qu'un `prettier --write` sur leur gabarit : leur forme ne dépend de rien d'autre.
2. **Les zones d'insertion qui ferment une table.** `socle-monorepo/SKILL.md:54` : les marqueurs `<!-- socle:<zone> -->` sont l'endroit où chaque skill insère « une ligne de table, un paragraphe, un bloc » ; `:130` : la zone `socle:tests` « ferme le tableau », et chaque service insère « immédiatement au-dessus ». Quatre zones ferment une table : `socle:tests` (`.claude/rules/tests.md:19`), `socle:prerequis` (`README.md:96`), `socle:commandes` (`README.md:123`) et `socle:routing` (`CLAUDE.md:23`). La quatrième est déjà cassée : une ligne vide sépare la table du marqueur (`CLAUDE.md:22`), si bien que les lignes que le socle de la chaîne, Anchorpost et chaque service insèrent forment un paragraphe à part, pas des lignes de la table ; un projet posé l'affiche ainsi.
3. **Un reformatage naïf casse la composition.** Joué sur une copie : `prettier --write` sur les vingt gabarits, puis la pose rejouée. Il reste **6 fichiers rouges** (`.claude/rules/tests.md`, `CLAUDE.md`, `README.md`, `docs/features/…/SPEC_ALL_SOC-1-socle.07.issue.md`, `docs/methode/nomenclature.md`, `docs/methode/pare-feu-ci.md`), et Prettier a inséré une ligne vide entre chaque table et le marqueur qui la ferme (`socle:tests`, `socle:prerequis`, `socle:commandes`) : les lignes insérées ensuite tombent hors de leur table, sans qu'aucun gate le voie. Prettier sépare toujours une table du commentaire HTML qui la suit, et réaligne toutes les colonnes d'une table sur sa ligne la plus large : aucune forme du gabarit ne reste au format une fois des lignes insérées, puisque leur largeur dépend des skills posés.
4. **Une table qui porte un placeholder** : `nomenclature.md:157` (`{{TITRE}}`). Sa largeur change à la substitution ; la table n'est au format que pour un titre de neuf caractères.
5. **Le tranchage des branches** (`socle-monorepo/SKILL.md:44` ; `pose-du-socle.mjs:222-223`) retire les marqueurs et la branche écartée, pas la ligne vide qui les suit : deux lignes vides restent à chaque marqueur retiré (`tests.md`, ticket `7`, `pare-feu-ci.md`). Prettier exige une ligne vide autour d'un commentaire HTML : le gabarit ne peut pas s'en passer, c'est le geste qui doit l'emporter.
6. **La zone `socle:ou-vit-quoi`** (`README.md:83`) suit la fermeture du bloc de code de l'arbre. Les fragments des quatre services (`socle-nest-hexagonal`, `socle-web-next`, `socle-mobile-expo`, `socle-contrats`) portent leur propre bloc de code ; ceux du socle de la chaîne et d'Anchorpost n'en portent pas : leurs lignes d'arbre se lisent comme un paragraphe, leurs espaces fondus. Aucun des six ne finit par une ligne vide, et `inserer` (`pose-du-socle.mjs:335`) retire les lignes vides finales d'un fragment : un bloc de code collé au marqueur, Prettier le refuse.
7. **Un geste qu'Anchorpost écrit et que la pose ne suit pas** : `anchorpost/SKILL.md:98` insère `references/fragments/readme-ou-vit-quoi.md` dans la zone du `README.md` ; le bloc `anchorpost` de `poserLaChaineSeule` (`:364-394`) ne le fait pas.

## Décisions

Jouées sur une copie de `main` à `19e61af` (« Vérification », 2). Elles s'appliquent dans cet ordre : les décisions 3 à 6 changent la forme de quatre gabarits avant que la décision 7 les reformate.

1. **La dépendance** : `prettier`, à la borne du gabarit (`^3.10.1`, `socle-monorepo/references/racine/package.json:34`), en dépendance de développement du plugin, par `pnpm add -D` à la racine, comme les quatre paquets de la décision 2 du ticket 114. Le jouet la lit par le lien de `node_modules`.
2. **Le garde** : `scripts/socle-pose-passe-son-gate.test.mjs` joue `format:check`, lu dans le `package.json` posé, par `jouer`, juste après `lint` (`:83-84`), dans les deux passages (sans et avec Anchorpost) : sortie 0 exigée. L'en-tête (`:5`) dit que Prettier est joué (ticket 126) ; `pnpm` reste non joué.
3. **Les quatre tables à zone d'insertion** (`socle:tests`, `socle:prerequis`, `socle:commandes`, `socle:routing`) : la table et son marqueur se touchent, sans ligne vide entre eux (la ligne vide de `CLAUDE.md:22` est retirée), et le tout se place entre `<!-- prettier-ignore-start -->`, sur la ligne qui précède l'en-tête de la table, et `<!-- prettier-ignore-end -->`, sur la ligne qui suit le marqueur. Prettier ne touche plus ce qui est entre les deux : les lignes insérées restent dans la table, quelle que soit leur largeur. `socle-monorepo/SKILL.md:54` le dit en une phrase : une zone qui ferme une table se tient avec elle entre ces deux commentaires, et le marqueur reste collé à la dernière ligne.
4. **La table des contextes** (`nomenclature.md:155-157`) : `<!-- prettier-ignore -->` sur la ligne qui précède son en-tête.
5. **Le tranchage** : retirer un marqueur de branche, ou une branche écartée avec ses marqueurs, retire aussi la ligne vide qui suit. `socle-monorepo/SKILL.md:44` le dit ; `trancher` (`pose-du-socle.mjs:222-223`) le fait (`\n\n?` en fin de chacun des deux motifs).
6. **La zone `socle:ou-vit-quoi`** : les six fragments `readme-ou-vit-quoi.md` (socle de la chaîne, Anchorpost, `socle-nest-hexagonal`, `socle-web-next`, `socle-mobile-expo`, `socle-contrats`) portent leur propre bloc de code et finissent par une ligne vide ; `inserer` (`:335`) garde la ligne vide finale d'un fragment qui en a une, et une seule fin de ligne aux autres (les lignes de table restent collées au marqueur). `socle-chaine-de-production/SKILL.md:43` le dit : un fragment s'insère tel quel, sa ligne vide finale comprise. Le bloc `anchorpost` de `poserLaChaineSeule` insère le fragment d'Anchorpost au-dessus de `<!-- socle:ou-vit-quoi -->` du `README.md`, comme `anchorpost/SKILL.md:98` le dit.
7. **Le reformatage** : `prettier --config skills/monorepo/socle-monorepo/references/racine/.prettierrc --write` sur les vingt gabarits sources de « Les fichiers », et sur eux seuls. Le fragment `claude-md-routing.md` et les fragments de tables ne se reformatent pas : leurs lignes vivent dans une zone ignorée.
8. **Le banc qui compare des cellules alignées** : `scripts/bascule.test.mjs:225` cherche dans § 1 de `docs-agents/chaine-de-production.md` les chaînes `"| Relecteur            | un par dépôt "` et `"| Session de relecture | une par PR et par tour "`, alignées sur la largeur des colonnes de `main` ; le reformatage les réaligne et le banc rougit (joué : `# fail 1`, « rôles : « | Relecteur            | un par dépôt  » »). L'assertion passe aux motifs `/^\| Relecteur +\| un par dépôt /m` et `/^\| Session de relecture +\| une par PR et par tour /m` (`assert.match`) : ils disent la même chose sans dépendre de la largeur d'une colonne ; la troisième chaîne, hors table, garde son texte. Aucun autre banc du dépôt ne rougit au reformatage (« Vérification », 3).
9. **La version** : la mineure suivante de `main` au moment de livrer (les gabarits posés changent de forme et la convention des zones change). La note dit qu'un projet déjà posé peut rejouer à la main les décisions 3 et 4 dans ses fichiers, et retirer la ligne vide au-dessus de `<!-- socle:routing -->` de son `CLAUDE.md` pour que les lignes de routage rentrent dans la table.

## Où

| Fichier | Ce qui change |
| --- | --- |
| `package.json`, `pnpm-lock.yaml` | `prettier` (décision 1), par `pnpm add -D` |
| `scripts/socle-pose-passe-son-gate.test.mjs` | `format:check` (décision 2), le test de composition (« Les tests à écrire », 2), l'en-tête |
| `scripts/pose-du-socle.mjs` | `trancher` (décision 5), `inserer` et le fragment d'Anchorpost (décision 6) |
| les quatre gabarits à table de zone, `nomenclature.md` | décisions 3 et 4, puis 7 |
| les six `references/fragments/readme-ou-vit-quoi.md` | décision 6 |
| les vingt gabarits de « Les fichiers » | décision 7 |
| `skills/monorepo/socle-monorepo/SKILL.md`, `skills/chaine/socle-chaine-de-production/SKILL.md` | les phrases des décisions 3, 5 et 6 |
| `scripts/bascule.test.mjs` | l'assertion de `:225` (décision 8) |
| `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md` | la version, la note |

## Les tests à écrire

1. **`format:check` dans le garde** (décision 2) : dans le test existant, après l'assertion de `lint`, `const format = await jouer('format:check', scripts['format:check'])`, puis `assert.equal(format.status, 0, \`format:check : ${dire(format)}\`)`. L'assertion de `TMPDIR` vide reste en fin de test.
2. **Les lignes insérées restent dans leur table**, un test neuf du même fichier, pour chacun des deux passages, sans `lint` ni `git` : `poserLaChaineSeule` dans un dossier neuf, puis, pour chaque couple (`CLAUDE.md`, `socle:routing`), (`README.md`, `socle:prerequis`), (`README.md`, `socle:commandes`), (`.claude/rules/tests.md`, `socle:tests`) :
   - la ligne au-dessus du marqueur commence par `|` ;
   - en remontant les lignes qui commencent par `|`, on atteint une ligne d'en-tête suivie d'une ligne `| ---` (ou `| :--`), et la ligne au-dessus de l'en-tête est `<!-- prettier-ignore-start -->` ;
   - la ligne sous le marqueur est `<!-- prettier-ignore-end -->` ;
   - chaque ligne non vide du fragment inséré dans la zone (celui du socle de la chaîne ; avec Anchorpost, aussi `anchorpost/references/fragments/claude-md-routing.md` pour `socle:routing`) est l'une des lignes remontées.

   Et pour (`README.md`, `socle:ou-vit-quoi`) : chaque ligne `├──` du fragment de la chaîne se trouve entre une ligne d'ouverture et une ligne de fermeture de bloc de code ; avec Anchorpost, la ligne `anchorpost/` du fragment d'Anchorpost aussi.
3. **Aucune nouvelle assertion de nombre de fichiers** : le seuil `poses.length >= 150` reste.

## Mutations

Chacune seule, le fichier remis après : chacune rouge.

| Mutation | Rougit |
| --- | --- |
| `<!-- prettier-ignore-start -->` retiré au-dessus de la table de `CLAUDE.md` | le garde, `format:check` |
| la ligne vide remise entre la table de `CLAUDE.md` et `<!-- socle:routing -->` (dans la zone ignorée) | le test de composition, pas `format:check` : c'est pourquoi il existe |
| `trancher` sans `\n\n?` | le garde, `format:check` (`tests.md`, ticket `7`, `pare-feu-ci.md`) |
| le fragment `readme-ou-vit-quoi.md` de la chaîne sans son bloc de code | le garde, `format:check`, et le test de composition |
| la ligne vide finale retirée du même fragment | le garde, `format:check` (`README.md`) |
| `<!-- prettier-ignore -->` retiré de `nomenclature.md` | le garde, `format:check` |
| `scripts/check.mjs` du gabarit remis sur `main` | le garde, `format:check` |

## Vérification

1. Le garde : `env -u NODE_PATH node --test scripts/socle-pose-passe-son-gate.test.mjs`, rouge avec les gabarits de `main` et le test neuf écrits, vert après ; sa durée recopiée dans la PR.
2. Joué en écrivant ce ticket, sur une copie de `main` à `19e61af`, Prettier 3.10.1 ajouté à la copie : la pose de `main` donne 19 et 20 fichiers rouges ; le reformatage naïf (« La cause », 3), 6 et 6, et trois tables coupées ; les décisions 3 à 7 appliquées, **0 et 0** (« All matched files use Prettier code style! »). Le garde avec `format:check` : vert en 8,3 s (3,5 s sans), rouge (sortie 1 de `format:check`, deux échecs) sur les gabarits de `main`. `lint`, la liste gelée des douze références et `check:contexte` restent verts : la ligne d'une référence gelée bouge, pas la référence.
3. La suite entière, seule, en tâche de fond, sans `NODE_PATH` : `env -u NODE_PATH timeout 1800 pnpm test`, sortie 0, `# fail 0`, `# tests` égal à `# pass` plus `# skipped`, le relevé recopié dans la PR à partir du compte de `main` au départ, plus le test neuf (deux passages). La session lit le job `bancs` de sa PR avant de rendre la main (l'installation de la CI y prend `prettier`). Joué en écrivant ce ticket : `main` à `19e61af`, 1746 tests, 1746 passés, en 22 min ; la copie avec les décisions 1 à 7, 1745 passés et 1 échec, `scripts/bascule.test.mjs:225` (décision 8) ; l'assertion de la décision 8 écrite, `scripts/bascule.test.mjs` seul passe à 20 sur 20 (la suite entière n'a pas été rejouée après).
4. `node --test scripts/depot-public.test.mjs` à la racine : 0 échec.

## Ce qui n'a pas été établi

- **Une pose avec services** (api, web, mobile, contrats, `socle-tests`) sous Prettier : non jouée. Leurs lignes de table tombent dans les zones ignorées (décision 3) et leurs fragments d'arbre suivent la décision 6 ; leurs autres gabarits (`apps/*/CLAUDE.md`, guidelines, ADR) n'ont pas été passés à Prettier.
- **L'alignement de la pose sur les `SKILL.md`** (ticket 114, même section) : la décision 6 en corrige un écart, rien ne garantit qu'il n'y en a pas d'autre.
- La durée de l'installation de la CI du plugin avec `prettier` : non mesurée sous CircleCI ni sous Actions.

## Hors périmètre

- Les tables du `CLAUDE.md` d'un projet déjà posé : la note de version dit le geste, aucun script ne le joue.
- Le jeu de `pnpm check` entier sur le jouet : `lint`, `format:check` et `check:contexte` seulement.
- Passer les gabarits de tous les skills à Prettier dans un gate du plugin : le garde ne lit que ce que la pose « chaîne seule » pose.

## Comments

- 2026-11-30 — Architecte (`A-279`). Décisions 3 à 6 confirmées : un reformatage seul sortirait en silence les lignes insérées de leur table, et `socle:routing` est déjà cassé sur `main`. Version mineure confirmée, `Type: task` gardé. La dépendance `prettier` à la racine du plugin attend l'accord du produit : la session ne part pas avant que la ligne `Dépendances:` le dise. La suite entière (`pnpm test`) n'a pas été rejouée après la décision 8 : la session la joue.

- 2026-11-30 — Écrit par un agent rédacteur sur `origin/main` à `19e61af` (plugin 9.3.3), sur la suite annoncée par le ticket 114 (décision 6, « Hors périmètre ») : la pose rejouée, Prettier joué sur l'arbre posé, puis les décisions jouées sur une copie. Les PR ouvertes et les tickets ouverts des programmes `socles-a-jour-versions` et `socles-ci-circleci` relus pour les fichiers chauds. Les décisions 3 à 6 dépassent le reformatage que le ticket 114 annonçait : l'architecte les confirme ou les change avant le départ.
