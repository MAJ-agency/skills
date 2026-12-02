# Le socle posé en « chaîne seule » passe `format:check` : les gabarits au format qu'ils posent, et les lignes insérées restent dans leur table

Status: en cours — session du ticket 126, branche `ticket-126-socle-format-check`
Type: task
Modèle: opus — vingt gabarits de quatre skills à reformater, cinq tables à zone d'insertion à mettre hors de portée de Prettier, deux gestes de la pose (`trancher`, `inserer`) à sortir de `poserLaChaineSeule` et à corriger, les phrases des deux `SKILL.md` qui les écrivent, un garde qui gagne un gate et deux tests neufs ; un reformatage naïf passe pour juste et détache en silence les lignes que les skills insèrent (« La cause », 3). Les choix sont écrits ci-dessous et ont été joués sur une copie ; qui veut en changer un l'écrit à son lanceur, il ne tranche pas.
Label: contre-revue
Blocked by: —
Dépendances: `prettier` — accord du produit, 2026-12-02
Fichiers chauds: `scripts/pose-du-socle.mjs` (`trancher`, 220-223 ; le bloc d'`inserer`, 327-343 ; le bloc `anchorpost`, 364-396, le routage 391-393) ; `scripts/socle-pose-passe-son-gate.test.mjs` (l'en-tête, 1-5 ; l'import, 13 ; après le `lint`, 83-84 ; deux tests neufs en fin de fichier) ; `package.json` et `pnpm-lock.yaml` du plugin (par `pnpm add -D`, jamais à la main) ; les vingt gabarits de « Les fichiers » et les six fragments `readme-ou-vit-quoi.md` ; `skills/monorepo/socle-monorepo/SKILL.md` (44, 54) ; `skills/chaine/socle-chaine-de-production/SKILL.md` (43, 53) ; `scripts/bascule.test.mjs` (225, une assertion) ; `.claude-plugin/plugin.json` et `NOTES-DE-VERSION.md`. **Seul dans sa PR.** Les tickets 96 et 104, qui changeaient `docs-agents/chaine-de-production.md` et devaient passer avant (ticket 114, « Hors périmètre »), sont `Fait` (PR 170 et 177). La PR #161, ouverte depuis le 2026-11-24 et en conflit avec `main`, change `docs-agents/chaine-de-production.md` et `fragments/claude-md-fusion.md` : si elle entre la première, la session reformate le gabarit sur `main` à jour ; sinon, la PR #161 reprend le gabarit reformaté. Aucune autre PR ouverte ne touche ces fichiers hors des fichiers de version. Aucun ticket ouvert des programmes `socles-a-jour-versions` et `socles-ci-circleci` ne les touche (le ticket 3 de `socles-ci-circleci`, `needs-triage`, ne touche que `fusionner`, `chantier` et `sujet`). Lignes lues sur `origin/main` à `19e61af` (plugin 9.3.3), relues à `50c50f2` (plugin 9.3.4) : aucun de ces fichiers n'a changé entre les deux.

## Le besoin

Ticket 114, décision 6 et « Hors périmètre » : le garde `scripts/socle-pose-passe-son-gate.test.mjs` pose un socle en « chaîne seule » et y joue `lint` et `check:contexte`, mais pas Prettier, parce que des fichiers posés ne sont pas au format que le projet exige (`format:check`, gabarit `socle-monorepo/references/racine/package.json:20`). Un projet neuf commite ces fichiers par `lint-staged`, qui les reformate au premier commit : le défaut ne se voit pas au jour de la pose, il se paie après (« La cause », 3). Le besoin : **les gabarits posent des fichiers que `prettier --check .` accepte, les lignes que les skills insèrent restent dans leur table, et le garde joue `format:check`, vert.**

## Les fichiers

Relevé sur `origin/main` à `19e61af`, sur la pose de `poserLaChaineSeule` (179 fichiers posés, 183 avec Anchorpost), par `prettier --check .` (Prettier 3.10.1, la configuration et le `.prettierignore` posés). **19 fichiers en « chaîne seule », 20 avec Anchorpost** (le ticket 114 en comptait 18 à `3daedcd` : les deux workflows `.github/workflows/` ont quitté la pose avec la CI CircleCI ; l'ADR de la CI, `scripts/check.mjs` et les quatre gabarits de tickets s'y sont ajoutés). `.circleci/config.yml` passe.

| Fichier posé | Gabarit source | Ce que Prettier change |
| --- | --- | --- |
| `.claude/rules/tests.md` | `skills/monorepo/socle-monorepo/references/racine/.claude/rules/tests.md` | la table des types (zone `socle:tests`), une ligne vide avant `<!-- socle:tests -->` et `<!-- socle:tests-commandes -->`, deux lignes vides laissées par la branche `TENANT-B` retirée |
| `CLAUDE.md` | `…/socle-monorepo/references/racine/CLAUDE.md`, plus `…/socle-chaine-de-production/references/fragments/claude-md-routing.md` (et celui d'Anchorpost) | la table de routage, les deux lignes du fragment collées sans alignement (elles tombent hors de la table, « La cause », 2) |
| `README.md` | `…/socle-monorepo/references/racine/README.md`, plus les fragments `readme-ou-vit-quoi.md`, `readme-prerequis.md`, `readme-commandes.md` du socle de la chaîne | les tables des prérequis, des commandes et des règles, une ligne vide avant chaque marqueur qui suit une table ou une liste, l'arbre de la chaîne hors de tout bloc de code (ses espaces fondus) |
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
2. **Les zones d'insertion qui ferment une table.** `socle-monorepo/SKILL.md:54` : les marqueurs `<!-- socle:<zone> -->` sont l'endroit où chaque skill insère « une ligne de table, un paragraphe, un bloc » ; `:130` : la zone `socle:tests` « ferme le tableau », et chaque service insère « immédiatement au-dessus ». Une recherche sur tous les marqueurs `<!-- socle:* -->` des gabarits (ils ne vivent que dans `socle-monorepo/references/racine/`) et sur les tables de fragments des `SKILL.md` en trouve **cinq** qui ferment une table, et cinq seulement :

   | Zone | Gabarit | Qui y insère |
   | --- | --- | --- |
   | `socle:tests` | `.claude/rules/tests.md:14-18` (marqueur `:18`) | chaque service, sa ligne de suites (`socle-monorepo/SKILL.md:130`) |
   | `socle:prerequis` | `README.md:91-96` (marqueur `:96`) | le socle de la chaîne, `socle-nest-hexagonal`, `socle-mobile-expo` |
   | `socle:commandes` | `README.md:119-123` (marqueur `:123`) | le socle de la chaîne, `socle-nest-hexagonal`, `socle-web-next`, `socle-mobile-expo` |
   | `socle:regles` | `README.md:133-140` (marqueur `:140`) | `readme-regles.md` de `socle-nest-hexagonal` (`SKILL.md:58`), `socle-web-next` (`:43`), `socle-mobile-expo` (`:46`), `socle-contrats` (`:35`) |
   | `socle:routing` | `CLAUDE.md:11-23` (marqueur `:23`) | le socle de la chaîne, Anchorpost, les quatre services |

   Les sept autres zones ne ferment pas de table : `socle:ou-vit-quoi` (sous un bloc de code, « La cause », 6), `socle:demarrage` et `socle:avant-code` (sous un paragraphe ou un autre marqueur), `socle:lire-ensuite`, `socle:regles-transverses` et `socle:tests-commandes` (collées à une liste, « Zones collées à une liste »). La cinquième zone de table est déjà cassée : une ligne vide sépare la table du marqueur (`CLAUDE.md:22`), si bien que les lignes que le socle de la chaîne, Anchorpost et chaque service insèrent forment un paragraphe à part, pas des lignes de la table ; un projet posé l'affiche ainsi.
3. **Un reformatage naïf casse la composition.** Joué sur une copie : `prettier --write` sur les vingt gabarits, puis la pose rejouée. Il reste **6 fichiers rouges** (`.claude/rules/tests.md`, `CLAUDE.md`, `README.md`, `docs/features/…/SPEC_ALL_SOC-1-socle.07.issue.md`, `docs/methode/nomenclature.md`, `docs/methode/pare-feu-ci.md`), et Prettier a inséré une ligne vide entre chaque table et le marqueur qui la ferme (`socle:tests`, `socle:prerequis`, `socle:commandes`, `socle:regles`) : les lignes insérées ensuite tombent hors de leur table, sans qu'aucun gate le voie. Prettier sépare toujours une table du commentaire HTML qui la suit, et réaligne toutes les colonnes d'une table sur sa ligne la plus large : aucune forme du gabarit ne reste au format une fois des lignes insérées, puisque leur largeur dépend des skills posés.
4. **Une table qui porte un placeholder** : `nomenclature.md:157` (`{{TITRE}}`). Sa largeur change à la substitution ; la table n'est au format que pour un titre de neuf caractères.
5. **Le tranchage des branches** (`socle-monorepo/SKILL.md:44` ; `pose-du-socle.mjs:222-223`) retire les marqueurs et la branche écartée, pas la ligne vide qui les suit : deux lignes vides restent à chaque marqueur retiré entre deux lignes vides (`tests.md`, ticket `7`, `pare-feu-ci.md`). Prettier exige une ligne vide autour d'un commentaire HTML : le gabarit ne peut pas s'en passer, c'est le geste qui doit l'emporter. Retirer la ligne qui suit sans condition collerait deux paragraphes quand aucune ligne vide ne précède le marqueur (`texte` puis le marqueur puis une ligne vide puis `Suite` donnerait `texte` et `Suite` sur deux lignes d'un même paragraphe).
6. **La zone `socle:ou-vit-quoi`** (`README.md:83`) suit la fermeture du bloc de code de l'arbre. Les fragments des quatre services (`socle-nest-hexagonal`, `socle-web-next`, `socle-mobile-expo`, `socle-contrats`) portent leur propre bloc de code ; ceux du socle de la chaîne et d'Anchorpost n'en portent pas : leurs lignes d'arbre se lisent comme un paragraphe, leurs espaces fondus. `socle-chaine-de-production/SKILL.md:53` dit pourtant qu'un fragment d'arborescence va « à l'intérieur de son bloc de code, pas en dessous » : ni la pose ni le marqueur, placé sous la fermeture du bloc, ne le permettent. Aucun des six fragments ne finit par une ligne vide, et `inserer` (`pose-du-socle.mjs:335`) retire les lignes vides finales d'un fragment : un bloc de code collé au marqueur, Prettier le refuse.
7. **Un geste qu'Anchorpost écrit et que la pose ne suit pas** : `anchorpost/SKILL.md:98` insère `references/fragments/readme-ou-vit-quoi.md` dans la zone du `README.md` ; le bloc `anchorpost` de `poserLaChaineSeule` (`:364-396`) ne le fait pas, et insère son routage par un `replace` à lui (`:391-393`). `inserer` (`:328-337`) est une fonction locale au bloc `:327-343`, qui ne lit que les fragments du socle de la chaîne (`join(C, 'fragments', fragment)`) : ni le bloc `anchorpost` ni un banc ne peuvent l'appeler.

## Décisions

Jouées sur une copie de `main` à `50c50f2` (« Vérification », 2 et 3). Elles s'appliquent dans cet ordre : les décisions 3 à 6 changent la forme de cinq gabarits et de deux gestes avant que la décision 7 reformate.

1. **La dépendance** : `prettier`, à la borne du gabarit (`^3.10.1`, `socle-monorepo/references/racine/package.json:34`), en dépendance de développement du plugin, par `pnpm add -D` à la racine, comme les quatre paquets de la décision 2 du ticket 114. Le jouet la lit par le lien de `node_modules`.
2. **Le garde** : `scripts/socle-pose-passe-son-gate.test.mjs` joue `format:check`, lu dans le `package.json` posé, par `jouer`, juste après `lint` (`:83-84`), dans les deux passages (sans et avec Anchorpost) : sortie 0 exigée. L'en-tête (`:5`) dit que `format:check` est joué (ticket 126) ; `pnpm` reste non joué.
3. **Les cinq tables à zone d'insertion** (`socle:tests`, `socle:prerequis`, `socle:commandes`, `socle:regles`, `socle:routing`, « La cause », 2) : la table et son marqueur se touchent, sans ligne vide entre eux (la ligne vide de `CLAUDE.md:22` est retirée), et le tout se place entre `<!-- prettier-ignore-start -->`, sur la ligne qui précède l'en-tête de la table, et `<!-- prettier-ignore-end -->`, sur la ligne qui suit le marqueur. Prettier ne touche plus ce qui est entre les deux : les lignes insérées restent dans la table, quelle que soit leur largeur. `socle-monorepo/SKILL.md:54` le dit en une phrase qui nomme les cinq zones : une zone qui ferme une table a son marqueur collé à la dernière ligne de la table, et le tout se tient entre ces deux commentaires.
4. **La table des contextes** (`nomenclature.md:155-157`) : `<!-- prettier-ignore -->` sur la ligne qui précède son en-tête.
5. **Le tranchage** : un marqueur de branche retiré, ou une branche écartée retirée avec ses marqueurs, emporte la ligne vide qui le suit **seulement si une ligne vide le précède** ; sinon, seule la ligne du marqueur part. `socle-monorepo/SKILL.md:44` le dit en une phrase. `trancher` sort de `poserLaChaineSeule` et devient une fonction exportée de `pose-du-socle.mjs`, pure (texte en entrée, texte en sortie), qui joue quatre remplacements dans cet ordre : une branche `B` précédée d'une ligne vide (lookbehind `(?<=\n\n)`), avec la ligne vide qui suit son marqueur de fin ; une branche `B` sans cette condition ; un marqueur `A` précédé d'une ligne vide, avec la ligne vide qui le suit ; un marqueur `A` seul. Le lookbehind, qui ne consomme rien, laisse deux marqueurs voisins se lire chacun sur le texte d'origine.
6. **La zone `socle:ou-vit-quoi` et le geste d'insertion** :
   - les six fragments `readme-ou-vit-quoi.md` (socle de la chaîne, Anchorpost, `socle-nest-hexagonal`, `socle-web-next`, `socle-mobile-expo`, `socle-contrats`) portent leur propre bloc de code et finissent par une ligne vide ; ils se posent en dessous du bloc de l'arbre déjà dessiné, dans son style ;
   - `inserer` sort du bloc `:327-343` et devient une fonction exportée de `pose-du-socle.mjs` : `inserer(projet, fichier, marqueur, dossier, fragment, substituer = (t) => t)`, le dossier des fragments en paramètre ; `marqueur` à `null` ajoute en fin de fichier, comme aujourd'hui ; elle garde la ligne vide finale d'un fragment qui en a une, et une seule fin de ligne aux autres (une ligne de table reste collée au marqueur) ; le bloc du socle de la chaîne l'appelle avec `join(C, 'fragments')` et son `substituer` ;
   - le bloc `anchorpost` l'appelle avec `join(A, 'fragments')` pour `claude-md-routing.md` au-dessus de `<!-- socle:routing -->` (à la place du `replace` de `:391-393`) et pour `readme-ou-vit-quoi.md` au-dessus de `<!-- socle:ou-vit-quoi -->` du `README.md`, comme `anchorpost/SKILL.md:98` le dit ;
   - `socle-chaine-de-production/SKILL.md:43` dit qu'un fragment s'insère tel quel, sa ligne vide finale comprise ; la phrase de `:53` devient : « Un fragment d'arborescence porte son propre bloc de code et finit par une ligne vide : il se pose en dessous du bloc de l'arbre déjà dessiné, dans le même style (indentation ou `├──`). »
7. **Le reformatage** : `prettier --config skills/monorepo/socle-monorepo/references/racine/.prettierrc --write` sur les vingt gabarits sources de « Les fichiers », et sur eux seuls, après les décisions 3 et 4. Les fragments de tables (`claude-md-routing.md`, `readme-prerequis.md`, `readme-commandes.md`, `readme-regles.md`) ne se reformatent pas : leurs lignes vivent dans une zone ignorée.
8. **Le banc qui compare des cellules alignées** : `scripts/bascule.test.mjs:225` cherche dans § 1 de `docs-agents/chaine-de-production.md` les chaînes `"| Relecteur            | un par dépôt "` et `"| Session de relecture | une par PR et par tour "`, alignées sur la largeur des colonnes de `main` ; le reformatage les réaligne et le banc rougit (joué : `# fail 1`, « rôles : « | Relecteur            | un par dépôt  » »). L'assertion passe aux motifs `/^\| Relecteur +\| un par dépôt /m`, `/^\| Session de relecture +\| une par PR et par tour /m` et `/poser `à-fusionner` \(une livraison de sujet exceptée\) ;/` (`assert.match`) : ils disent la même chose sans dépendre de la largeur d'une colonne. Aucun autre banc du dépôt ne rougit (« Vérification », 3).
9. **La version** : la mineure suivante de `main` au moment de livrer (les gabarits posés changent de forme et la convention des zones change). La note dit qu'un projet déjà posé peut rejouer à la main les décisions 3 et 4 dans ses fichiers, et retirer la ligne vide au-dessus de `<!-- socle:routing -->` de son `CLAUDE.md` pour que les lignes de routage rentrent dans la table.

## Où

| Fichier | Ce qui change |
| --- | --- |
| `package.json`, `pnpm-lock.yaml` | `prettier` (décision 1), par `pnpm add -D` |
| `scripts/socle-pose-passe-son-gate.test.mjs` | `format:check` (décision 2), l'import de `inserer` et `trancher`, les deux tests neufs (« Les tests à écrire », 2 et 3), l'en-tête |
| `scripts/pose-du-socle.mjs` | `trancher` exportée et corrigée (décision 5) ; `inserer` exportée, le bloc de la chaîne et le bloc `anchorpost` qui l'appellent (décision 6) |
| les cinq gabarits à table de zone (`racine/.claude/rules/tests.md`, `racine/README.md` pour trois zones, `racine/CLAUDE.md`), `methode/nomenclature.md` | décisions 3 et 4, puis 7 |
| les six `references/fragments/readme-ou-vit-quoi.md` | décision 6 |
| les vingt gabarits de « Les fichiers » | décision 7 |
| `skills/monorepo/socle-monorepo/SKILL.md` (44, 54) | les phrases des décisions 5 et 3 |
| `skills/chaine/socle-chaine-de-production/SKILL.md` (43, 53) | les phrases de la décision 6 |
| `scripts/bascule.test.mjs` | l'assertion de `:225` (décision 8) |
| `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md` | la version, la note |

## Les tests à écrire

Tous dans `scripts/socle-pose-passe-son-gate.test.mjs`.

1. **`format:check` dans le garde** (décision 2) : dans le test existant, après l'assertion de `lint`, `const format = await jouer('format:check', scripts['format:check'])`, puis `assert.equal(format.status, 0, \`format:check : ${dire(format)}\`)`. L'assertion de `TMPDIR` vide reste en fin de test.
2. **Les lignes insérées restent dans leur table**, un test neuf, pour chacun des deux passages (sans et avec Anchorpost), sans `lint` ni `git` : `poserLaChaineSeule` dans un dossier neuf, sous un `mkdtempSync` retiré en `finally`. Puis, pour chacune des cinq zones (`CLAUDE.md`, `socle:routing`), (`README.md`, `socle:prerequis`), (`README.md`, `socle:commandes`), (`README.md`, `socle:regles`), (`.claude/rules/tests.md`, `socle:tests`) :
   - le test écrit un fragment d'une ligne de table connue, plus large que toutes les colonnes de la table (`| essai-126 <zone> | une ligne insérée par le test, plus large que toutes les colonnes de la table, pour qu'un réalignement se voie |`), dans un dossier de fragments à lui, et l'insère par `inserer(projet, fichier, '<!-- <zone> -->', dossier, '<zone>.md')`, le geste du socle ;
   - la ligne sous le marqueur est `<!-- prettier-ignore-end -->` ;
   - en remontant depuis le marqueur les lignes qui commencent par `|`, on en trouve au moins une ; la deuxième ligne de ce bloc est une ligne de séparation (`/^\| *:?-{3,}/`), et la ligne au-dessus du bloc est `<!-- prettier-ignore-start -->` ;
   - la ligne insérée par le test est l'une des lignes de ce bloc ;
   - pour `socle:routing` seulement, où la pose insère de vrais fragments : chaque ligne non vide de `socle-chaine-de-production/references/fragments/claude-md-routing.md` est l'une des lignes du bloc, et, avec Anchorpost, chaque ligne non vide de `anchorpost/references/fragments/claude-md-routing.md` aussi.

   Et pour (`README.md`, `socle:ou-vit-quoi`), où la pose insère de vrais fragments : les lignes qui commencent par `├──` sont au moins six (le fragment de la chaîne), et chacune est dans un bloc de code (un nombre impair de lignes ouvrant ou fermant un bloc, ```` ``` ````, au-dessus d'elle) ; avec Anchorpost, une ligne qui commence par `anchorpost/ ` **existe** et est dans un bloc de code ; sans Anchorpost, aucune.
3. **`trancher`**, un test neuf, sur la fonction exportée :
   - `trancher('texte\n<!-- ══ /TENANT-A ══ -->\n\nSuite')` vaut `'texte\n\nSuite'` (aucune ligne vide avant le marqueur : la ligne vide qui suit reste, les paragraphes ne se collent pas) ;
   - `trancher('texte\n\n<!-- ══ /TENANT-A ══ -->\n\nSuite')` vaut `'texte\n\nSuite'` ;
   - `trancher('a\n\n<!-- ══ TENANT-B ══ -->\n\nY\n\n<!-- ══ /TENANT-B ══ -->\n\nZ\n')` vaut `'a\n\nZ\n'` ;
   - `trancher('a\n<!-- ══ ROLES-B ══ -->\nY\n<!-- ══ /ROLES-B ══ -->\n\nZ\n')` vaut `'a\n\nZ\n'`.
4. **Aucune nouvelle assertion de nombre de fichiers** : le seuil `poses.length >= 150` reste.
5. **Aucun repère éclaté** (contre-relecture du tour 1), un test neuf, pour chacun des deux passages : `poserLaChaineSeule` dans un dossier neuf ; aucune ligne d'un fichier posé (hors images et polices) ne répond à `/\{ \{[^{}\n]*\} \}/`, la forme que Prettier donne à un repère `{{…}}` lu comme un objet dans un en-tête YAML. L'en-tête de `tickets/references/gabarits/regle.md` garde sa forme de `main`, et le `.prettierignore` posé porte `docs/agents/gabarits/regle.md`.

## Mutations

Chacune seule, le fichier remis après : chacune rouge. Toutes jouées en écrivant ce ticket, sur la copie du correctif complet.

| Mutation | Rougit |
| --- | --- |
| la protection de `socle:regles` retirée du gabarit `README.md` (les deux commentaires `prettier-ignore-*` autour de sa table), puis le gabarit reformaté | le test 2, dans les deux passages (la ligne insérée par le test tombe hors de la table) ; pas `format:check` : en « chaîne seule », rien n'est inséré à cette zone, c'est pourquoi le test insère lui-même |
| la ligne vide remise entre la table de `CLAUDE.md` et `<!-- socle:routing -->` (dans la zone ignorée) | le test 2, dans les deux passages ; pas `format:check` |
| l'appel d'`inserer` pour le `readme-ou-vit-quoi.md` d'Anchorpost retiré du bloc `anchorpost` | le test 2 avec Anchorpost (la ligne `anchorpost/` manque) |
| `trancher` qui retire la ligne vide suivant un marqueur `A` sans regarder la ligne qui précède (le lookbehind ôté) | le test 3 |
| le fragment `readme-ou-vit-quoi.md` de la chaîne sans son bloc de code | le garde (`format:check`, deux passages) et le test 2 (deux passages) |
| la ligne vide finale retirée du même fragment | le garde, `format:check`, deux passages |
| `<!-- prettier-ignore -->` retiré de `nomenclature.md` | le garde, `format:check`, deux passages |
| `regle.md` (gabarit `tickets`) reformaté par Prettier | le test 5, deux passages |
| la ligne `docs/agents/gabarits/regle.md` retirée du `.prettierignore` posé | le garde, `format:check`, deux passages |

## Vérification

1. Le garde : `env -u NODE_PATH node --test scripts/socle-pose-passe-son-gate.test.mjs`, rouge avec les gabarits de `main` et les tests neufs écrits, vert après ; sa durée recopiée dans la PR.
2. Joué en écrivant ce ticket, Prettier 3.10.1 ajouté à une copie : sur `19e61af`, la pose de `main` donne 19 et 20 fichiers rouges ; le reformatage naïf (« La cause », 3), 6 et 6, et quatre tables coupées. Sur `50c50f2`, les décisions 1 à 8 appliquées : **0 fichier rouge dans les deux passages** ; le fichier du garde, cinq tests (les deux passages du garde, les deux du test 2, le test 3), verts en 4,4 s ; les sept mutations rouges, chacune comme la table le dit. `lint`, la liste gelée des douze références et `check:contexte` restent verts : la ligne d'une référence gelée bouge, pas la référence.
3. La suite entière, seule, en tâche de fond, sans `NODE_PATH` : `env -u NODE_PATH timeout 1800 pnpm test`, sortie 0, `# fail 0`, `# tests` égal à `# pass` plus `# skipped`, le relevé recopié dans la PR à partir du compte de `main` au départ, plus les trois tests neufs (le test 2 en deux passages, le test 3). La session lit le job `bancs` de sa PR avant de rendre la main (l'installation de la CI y prend `prettier`). Joué en écrivant ce ticket : `main` à `19e61af`, 1746 tests, 1746 passés, en 22 min ; la copie de `50c50f2` (aucun banc changé depuis `19e61af`) avec les décisions 1 à 8 et les trois tests neufs, **1749 tests, 1749 passés, 0 échec**, en 16 min, sortie 0 (1746 de `main`, plus les deux passages du test 2 et le test 3).
4. `node --test scripts/depot-public.test.mjs` à la racine : 0 échec.

## Zones collées à une liste (`A-280`)

Les trois zones collées à une liste, `socle:lire-ensuite` (`README.md:129`, sous l'élément `2.`), `socle:regles-transverses` (`README.md:145`, entre deux éléments) et `socle:tests-commandes` (`.claude/rules/tests.md:81`), ne ferment pas de table et ne sont pas couvertes par la décision 3. Le reformatage de la décision 7 leur met une ligne vide de chaque côté. Joué : la pose « chaîne seule » du correctif, puis les fragments de `socle-nest-hexagonal` insérés par `inserer` à toutes leurs zones : `README.md` est rouge à `format:check` en deux endroits, `readme-lire-ensuite.md` (l'élément `3.` tombe après une ligne vide, collé au marqueur) et `readme-regles-transverses.md` (le paragraphe de continuation, collé au marqueur). Le garde « chaîne seule » ne le voit pas : rien n'y est inséré. Deux voies : étendre la décision 3 à ces trois zones (la liste et son marqueur entre `prettier-ignore-start` et `prettier-ignore-end`), ou le laisser à un ticket qui pose les services sous Prettier. Le ticket ne tranche pas ; tant que l'architecte n'a rien écrit, la session ne touche pas à ces trois zones au-delà du reformatage de la décision 7.

**Tranché par l'architecte (`A-280`)** : ces trois zones restent hors de ce ticket, au-delà du reformatage de la décision 7. Un ticket de pose avec services les traite : c'est la seule pose où un fragment y est inséré, et le seul garde qui puisse prouver le correctif.

## Ce qui n'a pas été établi

- **Une pose avec services** (api, web, mobile, contrats, `socle-tests`) sous Prettier : seule l'insertion des fragments de `socle-nest-hexagonal` dans `README.md` et `CLAUDE.md` a été jouée (« Zones collées à une liste »). Leurs lignes de table tombent dans les cinq zones ignorées (décision 3) et leurs fragments d'arbre suivent la décision 6 ; leurs autres gabarits (`apps/*/CLAUDE.md`, guidelines, ADR) n'ont pas été passés à Prettier.
- **L'alignement de la pose sur les `SKILL.md`** (ticket 114, même section) : la décision 6 en corrige un écart, rien ne garantit qu'il n'y en a pas d'autre.
- La durée de l'installation de la CI du plugin avec `prettier` : non mesurée sous CircleCI ni sous Actions.

## Hors périmètre

- Les tables du `CLAUDE.md` d'un projet déjà posé : la note de version dit le geste, aucun script ne le joue.
- Le jeu de `pnpm check` entier sur le jouet : `lint`, `format:check` et `check:contexte` seulement.
- Passer les gabarits de tous les skills à Prettier dans un gate du plugin : le garde ne lit que ce que la pose « chaîne seule » pose.

## Comments

- 2026-12-02 — Session du ticket, tour 2 (contre-relecture non conforme au sommet `814e4b0`). Le reformatage avait éclaté les repères de l'en-tête YAML de `tickets/references/gabarits/regle.md` (`title: { { … } }`, la ligne `sources`). L'en-tête est rendu à sa forme de `main`. Le gabarit posé est mis hors de portée de Prettier par une ligne du `.prettierignore` du socle. Les deux voies ont été essayées : `# prettier-ignore` dans l'en-tête YAML tient aussi, mais il serait recopié dans chaque règle écrite d'après le gabarit. Test 5 et deux mutations ajoutés, toutes deux rouges. `git diff origin/main -- skills | grep "{ {"` est vide : aucun autre repère des dix-neuf autres gabarits n'a changé.

- 2026-12-02 — Session du ticket. Décisions 1 à 9 appliquées telles qu'écrites, sur `main` à `29fb692` (plugin 9.3.4) ; version 9.4.0. Le garde, rouge avant les gabarits (quatre tests rouges sur cinq, `trancher` déjà corrigé), puis vert : cinq tests sur cinq en 4,3 s. Les sept mutations rejouées, chacune seule, chacune rouge comme la table le dit. `env -u NODE_PATH timeout 1800 pnpm test` : 1749 tests, 1749 passés, 0 échec, 0 sauté, en 16 min 20 s, sortie 0 (1746 de `main`, aucun banc changé depuis `19e61af`, plus les trois tests neufs). Choix pris prudemment : le fragment d'arborescence de la chaîne garde ses `├──` dans son bloc de code (le test 2 les exige) ; `/maj-skills:revue-de-ticket` n'est pas jouée, ni le ticket ni le dépôt ne l'invoquent et `Label: contre-revue` confie la contre-relecture à l'architecte.

- 2026-11-30 — Architecte. Statut `needs-info` : le ticket est relu et prêt, il n'attend que l'accord du produit sur la dépendance `prettier` ; il passe `ready-for-agent` quand la ligne `Dépendances:` porte cet accord.

- 2026-11-30 — Architecte. Relecture neuve « pas prêt » (huit constats) ; ticket corrigé par le rédacteur selon les arbitrages, delta lu par l'architecte : cinq zones de table, test d'insertion par zone, tranchage sûr, `inserer` exportée, trois mutations neuves. `pnpm test` : 1749 sur 1749 sur une copie de `main` à `50c50f2` avec le correctif. Zones collées à une liste renvoyées à un ticket de pose avec services (`A-280`). La dépendance `prettier` attend toujours l'accord du produit.

- 2026-11-30 — Repris par l'agent rédacteur sur les constats de la relecture et les arbitrages de l'architecte : cinq zones de table (`socle:regles` ajoutée, liste établie par une recherche sur tous les marqueurs et les `SKILL.md`), `socle:tests` à `:18`, le test de composition qui insère sa propre ligne à chaque zone, la présence exigée de la ligne `anchorpost/`, la règle sûre de `trancher` et son test, `inserer` sortie du bloc avec le dossier des fragments en paramètre, la phrase de `socle-chaine-de-production/SKILL.md:53`, trois mutations neuves. Le correctif complet rejoué sur `50c50f2` et la suite entière jouée jusqu'au bout (« Vérification », 3). Les zones collées à une liste vont à l'architecte (« Zones collées à une liste »).

- 2026-11-30 — Architecte (`A-279`). Décisions 3 à 6 confirmées : un reformatage seul sortirait en silence les lignes insérées de leur table, et `socle:routing` est déjà cassé sur `main`. Version mineure confirmée, `Type: task` gardé. La dépendance `prettier` à la racine du plugin attend l'accord du produit : la session ne part pas avant que la ligne `Dépendances:` le dise. La suite entière (`pnpm test`) n'a pas été rejouée après la décision 8 : la session la joue.

- 2026-11-30 — Écrit par un agent rédacteur sur `origin/main` à `19e61af` (plugin 9.3.3), sur la suite annoncée par le ticket 114 (décision 6, « Hors périmètre ») : la pose rejouée, Prettier joué sur l'arbre posé, puis les décisions jouées sur une copie. Les PR ouvertes et les tickets ouverts des programmes `socles-a-jour-versions` et `socles-ci-circleci` relus pour les fichiers chauds. Les décisions 3 à 6 dépassent le reformatage que le ticket 114 annonçait : l'architecte les confirme ou les change avant le départ.
