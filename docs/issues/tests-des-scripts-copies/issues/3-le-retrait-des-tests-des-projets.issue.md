# Le retrait des tests des projets

Status: Fait — PR #420
Type: task
Label: contre-revue
Modèle: opus — une commande qui supprime des fichiers dans les projets, et la fin d'un contrôle : une erreur efface un test adapté, ou laisse un projet sans vérification.
Blocked by: 1, 2
Dépendances: aucune nouvelle — les scripts n'emploient que `node:` et `git`
Fichiers chauds: sous `skills/chaine/tickets/` : `SKILL.md`, `references/CONTENU.md`, `references/comparer-les-copies.md`, `references/reposer-un-projet-equipe.md`, `references/scripts/docs/poses-du-plugin.mjs` et son test, `references/scripts/verify/tests-du-projet.mjs` et son test, `references/scripts/verify/tickets-gate.test.mjs`, `scripts/retirer-les-tests.mjs` et son test, `scripts/comparer-copies.mjs`, `scripts/ecrire-scripts-poses.test.mjs`, `scripts/empreintes.json` ; sous `skills/monorepo/documentation-seule/` : `SKILL.md`, `references/CONTENU.md`, `references/documentation-seule.md`, `references/chemins-documentation.json`, `references/scripts/verify/documentation-seule.mjs` et son test, les trois fichiers `jouer-les-bancs*` ; sous `skills/monorepo/socle-monorepo/` : `SKILL.md`, `references/CONTENU.md`, `references/TABLE-RACINE.md`, `references/racine/scripts/check.mjs`, `references/racine/.prettierignore`, `references/racine/.claude/rules/tests.md` ; sous `skills/monorepo/socle-tests/` : `SKILL.md`, `references/CONTENU.md` ; sous `skills/chaine/socle-chaine-de-production/` : `SKILL.md`, `references/CONTENU.md`, `references/retrait-codeowners.md`, `references/adr/ADR_ALL_ARC-N-ci-sur-circleci.md`, `references/agent/regles.mjs`, `references/ci/ci.yml`, `references/circleci/config.yml`, `references/fragments/readme-commandes.md`, `references/fragments/readme-prerequis.md`, `references/rules/perimetre-ci.md`, `references/scripts/ci/perimetre.mjs` et son test, `references/scripts/ci/comparer-fusion.mjs`, `scripts/changer-de-ci.mjs` et son test ; les `SKILL.md` d'`anchorpost`, `documenter`, `fusionner`, `relecture`, `revue-adversariale`, `revue-de-ticket`, `sujet`, et `skills/chaine/sujet/references/CONTENU.md` ; sous `scripts/` : `pose-du-socle.mjs`, `poses.test.mjs`, `references-posees.test.mjs`, `dossiers-poses.test.mjs`, `depot.test.mjs`, `check-doc-seule.test.mjs`, `socle-pose-passe-son-gate.test.mjs`, `empreintes-des-scripts.test.mjs`, `bancs-lisent.json`, `bancs-durees.json` ; `README.md`, `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md` ; la spec de ce ticket, celle de `strategie-de-ci` et celle de `documentation-seule`

Spec : [`../tests-des-scripts-copies.spec.md`](../tests-des-scripts-copies.spec.md), faits 1 à 7 et 10, `A-34`, `A-37`, `A-39`, `A-40`, `A-42`, `A-43`, `A-44`, « Ce que cela change ailleurs », « Un projet déjà équipé ».

## Le besoin

Chaque projet rejoue les tests du plugin, que ce dépôt joue déjà. Le relevé du ticket 2 vérifie maintenant les scripts copiés. Ce ticket retire les tests des projets, donne à un projet déjà équipé la commande et les étapes du retrait, et garde les tests des scripts adaptés.

## Où

- **À créer** : `skills/chaine/tickets/scripts/retirer-les-tests.mjs` et son test, jamais copiés ; `skills/chaine/tickets/references/scripts/verify/tests-du-projet.mjs`, posé, et son test, qui reste ici ; `skills/chaine/tickets/references/reposer-un-projet-equipe.md`.
- **À supprimer** : `jouer-les-bancs.mjs`, `jouer-les-bancs-temoin.cjs` et `jouer-les-bancs.test.mjs`.
- **À changer** : le reste des fichiers chauds.

## Ce que la session porte

- **Une PR** : le code, les tests, les skills, les trois specs, la version **majeure** du plugin (11.0.0 si rien ne passe avant), sa note, le relevé `empreintes.json`, le `Status:` final.
- Aucun test ne change de place dans ce dépôt, hors les trois fichiers supprimés.
- **Un commit par étape, chacun poussé** : les listes et le contrôle ; `check:tests-du-projet` ; la commande de retrait ; la fin de `check:bancs` ; la pose et les tests de ce dépôt ; les skills et les specs ; la version. Raison : le ticket touche beaucoup de fichiers, et la contre-revue le lit étape par étape. Il reste entier : une pose sans tests, un contrôle qui les refuse et la commande qui les retire ne fonctionnent qu'ensemble.

## Faits relevés pour ce ticket (2026-12-31, plugin 10.16.0)

1. **Aucun des 84 scripts suivis n'importe une des six aides.** Ils ne les citent qu'en commentaire. Retirer les aides ne casse donc aucun script posé. La phrase de `tickets/SKILL.md` « Les scripts de ce skill importent […] `environnement-de-banc.mjs` » ne vaut que pour les tests.
2. **`scripts/agent/regles.test.mjs` n'a besoin d'aucune aide.** Copié avec les seuls scripts de `scripts/agent/`, `postgres` et `base-test` activés dans `demarrage.mjs`, il passe : 120 tests sur 120.
3. **Une aide en appelle d'autres.** Les deux `depot-jouet.mjs` chargent `scripts/docs/environnement-de-banc.mjs`. Celui de `scripts/chaine/` lance aussi `faux-gh.mjs`.
4. **Prettier refuserait un test gardé.** Avec la configuration du gabarit, il réécrit 93 des 94 tests et aides. Seul le bloc `socle:poses-du-plugin` les en protège.
5. **`node --test` accepte un motif sans fichier (sortie 0) et refuse un nom sans fichier (sortie 1).** Essai sous Node 22.24.
6. **La règle 11 du contrôle `tickets`** refuse un ticket `Type: défaut` à `Fait` dont un test nommé n'existe plus. Un projet peut y avoir nommé un test du plugin.
7. **Les autres gardes ne changent pas.** `tests-creux` et `coverage-diff` ne lisent que des tests TypeScript. `revue-exigee` demande la revue pour tout `scripts/`. `garde-commandes` et `garde-fichiers` n'ont aucune règle propre aux `*.test.mjs`.

## Décisions

Chaque décision est tranchée. Un doute qui reste est une question à l'architecte, posée avant le code.

### Les listes et le contrôle (`poses-du-plugin.mjs`)

1. **`FICHIERS_POSES`** perd ses 88 tests et les six aides. Il gagne `scripts/verify/tests-du-projet.mjs`. `SCRIPTS_SUIVIS` devient donc 85 scripts : les 84 d'avant et celui-là.
2. **`TESTS_DU_PLUGIN`**, exporté, nomme les 92 fichiers qui restent dans le plugin, par leur chemin de projet : 87 des 88 tests, celui de `tests-du-projet.mjs`, et les quatre aides que garde `AIDES_DES_TESTS` (les deux `depot-jouet.mjs`, `faux-gh.mjs`, `environnement-de-banc.mjs`). Un test ajouté plus tard au plugin y entre. Raison : un projet peut copier un dossier entier par habitude ; le contrôle doit le voir.
3. **`FICHIERS_RETIRES`** réunit 109 fichiers : les 92 de `TESTS_DU_PLUGIN`, les trois `jouer-les-bancs*`, et les 14 anciens fichiers à `original: null` dans `empreintes.json` (les sept scripts d'aujourd'hui et sept tests). Raison : `A-37` ; ces sept tests manquaient à la liste.
4. **Un fichier de `FICHIERS_RETIRES` présent est refusé**, sauf dans deux cas :
   - il est l'un des sept anciens scripts, et une clé de `adaptes`, comme aujourd'hui ;
   - il est un test ou une aide, et une déclaration le nomme par son chemin exact, sous `tests` ou `fichiers`. Nommer un dossier ne garde aucun de ses fichiers. Raison : un seul dossier nommé garderait tous les tests.
   - Les trois `jouer-les-bancs*` n'ont aucune exception. Raison : `A-37`.
   - Une clé de `adaptes` reste un script suivi ou un des sept anciens scripts, jamais un test ni une aide. Raison : une adaptation porte sur un script.
5. **`tests` d'une déclaration nomme au moins un `*.test.mjs` placé directement dans un des six dossiers posés.** Les autres entrées restent libres. Raison : `check:tests-du-projet` cherche là ; sans cela, une déclaration verte ne ferait jouer aucun test. Écarté : exiger que toutes les entrées soient des `*.test.mjs`, ce qui refuserait un test d'un autre outil nommé en plus.
6. **Un relevé absent est refusé** (`A-43`), code 1, sans autre vérification du relevé. Le bloc et `eslint.config.mjs` restent jugés.
7. **Le bloc de `.prettierignore` garde les lignes de `TESTS_DU_PLUGIN`** et perd celles des trois `jouer-les-bancs*`. Le bloc est donc `FICHIERS_POSES` et `TESTS_DU_PLUGIN`, triés ensemble comme aujourd'hui, puis `DONNEES`. Raison : le fait 4 ; un test gardé serait sinon rouge à `format:check`. Écarté : un bloc calculé d'après `adaptes`, que le projet devrait récrire à chaque déclaration. L'en-tête du bloc ne change pas.
8. **Les messages exacts**, une ligne par écart. `ecrire-scripts-poses.mjs` emploie les mêmes fonctions, donc les mêmes refus et les mêmes textes ; il ne change pas.
   - relevé absent : `.claude/scripts-poses.json : absent ; la repose est à moitié faite, la terminer (skill « tickets » du plugin, « Reposer un projet déjà posé »)`
   - test ou aide : `<chemin> : test ou aide du plugin, que les projets ne gardent plus ; le supprimer, ou le nommer sous « tests » ou « fichiers » de la déclaration d'un script adapté, dans .claude/scripts-poses.json`
   - `jouer-les-bancs*` : `<chemin> : le plugin ne pose plus ce fichier ; le supprimer, et remplacer check:bancs par check:tests-du-projet (skill « tickets » du plugin, « Reposer un projet déjà posé »)`
   - ancien script : le message d'aujourd'hui
   - déclaration : `<script> : déclaré sous « adaptes », mais aucun de ses tests n'est un « *.test.mjs » d'un dossier de scripts posés, donc check:tests-du-projet n'en joue aucun`

### La commande de retrait

9. **`node <dossier du skill tickets>/scripts/retirer-les-tests.mjs`**, sans argument, lancée depuis le projet, jamais copiée. Elle lit `empreintes.json` et compare par `comparer` de `comparer-copies.mjs`, qui exporte pour elle `racineDuProjet` et `lireLeReleve`. Elle lit `adaptes` par `lireReleve(racine, { premiere: true })`. Elle ne se joue que si le fichier est lancé en commande, par un lien symbolique aussi.
10. **Ce qu'elle regarde** : les 109 fichiers de `FICHIERS_RETIRES`, et eux seuls. Elle ne touche ni un script suivi, ni un JSON, ni un test du projet, ni `package.json`, ni `scripts/check.mjs`.
11. **Tout ou rien.** Elle calcule d'abord tous les refus. S'il y en a un, elle les nomme tous, ne supprime rien et sort en 1. Raison : un retrait à moitié fait laisserait un test gardé sans son aide.
    - **Gardé** : un fichier que la décision 4 admet, modifié ou non.
    - **Supprimé** : un fichier `conforme` au sens de `comparer`, non gardé. Elle ne supprime que des fichiers, jamais un dossier.
    - **Refusé** : un fichier `à vérifier` ou `différente`, non gardé.
    - **Refusé aussi** : une aide à supprimer que cite un fichier qui reste. Les fichiers qui restent sont les fichiers gardés, et tout autre fichier `.mjs`, `.cjs`, `.js`, `.ts` ou `.sh` du projet entier, hors scripts suivis et hors fichiers à supprimer, tel que le liste `git ls-files --cached --others --exclude-standard`. Raison : le test gardé, ou un test du projet rangé ailleurs, échouerait sans elle.
12. **Une aide est citée** quand son nom de fichier est écrit dans le texte, commentaires compris. Un nom précédé de `docs/` ou de `chaine/` désigne l'aide de ce dossier. Sinon, il désigne celle du dossier du fichier, et, si ce dossier n'en a pas ou n'est pas l'un des six, toutes les aides de ce nom. La recherche suit les aides citées par une aide : un seul passage les nomme toutes (fait 3). Raison : lire les imports manquerait `new URL('depot-jouet.mjs', DOCS)`, la forme des tests de `scripts/agent/`. Une aide nommée en trop se déclare ; une aide oubliée casse un test.
13. **Les messages exacts.** Les refus vont sur la sortie d'erreur.
    - `à vérifier` : `<chemin> : la mise en forme diffère de la version <version> du plugin (objet <objet>) et le code peut différer ; le comparer, puis le supprimer, ou le nommer sous « tests » ou « fichiers » de la déclaration d'un script adapté, dans .claude/scripts-poses.json`
    - `différente` : `<chemin> : modifié par le projet ; le comparer, puis le supprimer, le renommer s'il devient un test du projet, ou le nommer sous « tests » ou « fichiers » de la déclaration d'un script adapté, dans .claude/scripts-poses.json`
    - un des sept anciens scripts, `à vérifier` ou `différente` : `<chemin> : le plugin ne pose plus ce script, et le projet l'a modifié ; le comparer, puis le supprimer, ou le déclarer sous « adaptes » de .claude/scripts-poses.json`
    - un `jouer-les-bancs*`, de même : `<chemin> : modifié par le projet, et aucune déclaration ne garde ce fichier ; reprendre le changement ailleurs, puis le supprimer`
    - aide citée, une ligne par fichier qui la cite : `<aide> : <fichier> en a besoin ; la nommer sous « fichiers » de la déclaration du script adapté, ou, pour un test du projet, la copier sous un autre nom et changer le test`
    - fin d'un refus : `retirer-les-tests : <n> refus, rien n'est supprimé`
    - succès, sur la sortie normale : `supprimé : <chemin>`, `gardé : <chemin>, déclaré par <script>`, puis `retirer-les-tests : <n> supprimé(s), <n> gardé(s)`. Un fichier gardé a une seule ligne ; si plusieurs déclarations le nomment, leurs scripts sont écrits dans l'ordre alphabétique, séparés par `, `. Les deux nombres comptent des fichiers
14. **Les sorties** : 0, retrait fait, ou plus rien à retirer ; 1, au moins un refus ; 2, usage ou panne. Rien n'est supprimé en 1 ni en 2.
    - Usage : `usage : node retirer-les-tests.mjs, sans argument, depuis le projet`.
    - Panne, `retirer-les-tests : <cause>` : hors d'un dépôt git, un relevé du projet ou du plugin illisible ou mal formé, un chemin illisible, un des six dossiers, ou `scripts/`, qui est un lien symbolique. Raison du dernier cas : la commande supprimerait hors du projet.
15. **`regles.test.mjs`.** Un projet qui a activé sa base locale a déclaré `demarrage.mjs` avec ce test (note 10.16.0). La commande garde alors ce test, et lui seul, par la décision 4. Avant la 10.16.0, ce test échouait dès l'activation : l'étape 5 le remplace par celui du plugin (décision 27). Il n'a pas de `fichiers` à ajouter (fait 2). La déclaration, écrite dans la note et dans `reposer-un-projet-equipe.md` : `"scripts/agent/demarrage.mjs": { "raison": "La base locale est activée.", "tests": ["scripts/agent/regles.test.mjs"] }`.

### `check:tests-du-projet`

16. **La commande** : `"check:tests-du-projet": "node scripts/verify/tests-du-projet.mjs"`. Le skill `tickets` pose le script et l'étape. Le script lit les six dossiers dans `DOSSIERS_POSES` de `../docs/poses-du-plugin.mjs`. Il prend les `*.test.mjs` placés directement dans ces dossiers, comme les motifs d'aujourd'hui, puis les fichiers donnés en argument, sans doublon, triés.
17. **Un argument est un fichier.** Le shell a déjà développé les motifs. Un argument qui n'est pas un fichier : `check:tests-du-projet — <argument> : aucun fichier de ce nom`, sortie 2, rien n'est joué. Un argument qui commence par `-` sort en 2 avec `usage : node scripts/verify/tests-du-projet.mjs [fichier de test…]`. Raison : le fait 5 ; un motif devenu vide serait vert.
18. **La sortie** : `check:tests-du-projet — <n> fichier(s) de test :`, puis un chemin par ligne, puis la sortie de `node --test`. Aucun fichier : `check:tests-du-projet — aucun test du projet`, sortie 0, sans lancer `node --test`.
19. **Le code** est celui de `node --test`, ou 128 plus le numéro du signal qui l'a arrêté. `SIGINT`, `SIGTERM` et `SIGHUP` reçus sont transmis. Ce code est repris de `jouer-les-bancs.mjs`. `NODE_TEST_CONTEXT` est retiré de l'environnement. Raison : avec cette variable, un `node --test` enfant ne rend pas ses échecs.
20. **L'étape et la déclaration.** Dans `scripts/check.mjs`, elle prend la place de `check:bancs`, avec le conseil `un test du projet, ou d'un script qu'il a adapté, est rouge : le message nomme le test.` Sa déclaration posée est `{ "nom": "check:tests-du-projet", "lit": [] }`. Un projet dont un test lit de la documentation la complète, d'après la fiche `documentation-seule.md`.

### La fin de `check:bancs`

21. **`documentation-seule.mjs`** perd `deciderLesBancs`, `deciderLesBancsDuDepot`, `horsDocumentationDesBancs`, les contrôles de `horsDocumentation`, leurs constantes et la règle 5 de l'en-tête. Une entrée `check:bancs` restée dans un projet est déjà refusée : `check:documentation-seule` refuse une déclaration sans contrôle. La fiche `documentation-seule.md` perd la section `horsDocumentation` et sa part de « Ce qui vérifie ».
22. **`perimetre.mjs`** perd `BANCS_SI_TOUCHES` et `bancsSautes` ; `jobArrete` ne regarde plus que les jobs. **`comparer-fusion.mjs`** : l'en-tête seul (condition 5). La fiche `perimetre-ci.md` perd sa section sur ces tests et leur mention dans « Après une fusion » ; les points 7 et 11 du gabarit d'ADR `ci-sur-circleci` perdent la leur.
23. **Les deux fichiers de CI** posent `CHECK_BASE` seulement si `evenement` vaut `pr` et `doc` vaut `true`. Le commentaire du job le dit. `check.mjs` ne change que dans son en-tête.
24. **Les specs.**
    - `strategie-de-ci` : `A-31` se barre, avec « Remplacée par `A-34` et `A-40` de `tests-des-scripts-copies` » ; les règles 5 et 7 perdent leur part sur ces tests, et `A-29` sa dernière phrase.
    - `documentation-seule` : `A-6` et `A-7` reçoivent « `check:bancs` : remplacé par `check:tests-du-projet`, `A-40` de `tests-des-scripts-copies` ».
    - La spec de ce ticket : les neuf étapes d'« Un projet déjà équipé » et le paragraphe sur les PR déjà ouvertes laissent la place à un lien vers `reposer-un-projet-equipe.md`. Raison : la méthode d'un skill vit dans le skill, à un seul endroit.

### Les skills

25. **Les étapes de pose ne copient plus ni test ni aide.** Chaque table ou liste qui le demandait change :
    - les skills : `tickets`, `fusionner`, `sujet`, `relecture`, `revue-adversariale`, `revue-de-ticket`, `documenter`, `anchorpost`, `socle-chaine-de-production`, `socle-monorepo` (`TABLE-RACINE.md`), `socle-tests`, `documentation-seule` ;
    - la forme, pour un dossier : `references/scripts/docs/*`, « sans les `*.test.mjs` » ; et sans l'aide, nommée, dans les trois dossiers qui en ont une : ceux de `tickets`, de `socle-monorepo` et de `sujet` ;
    - `changer-de-ci.mjs` ne copie plus les tests des contrôles d'une CI, et retire encore ceux de l'ancienne ;
    - les commandes de vérification `node --test scripts/github/*.test.mjs` et `node --test scripts/agent/*.test.mjs` (`socle-chaine-de-production`) et `node --test scripts/verify/*.test.mjs` (`socle-tests`, `CONTENU.md` de `tickets`) quittent la pose d'un projet ;
    - `tickets` exige quatre fichiers de la grammaire au lieu de cinq, et `socle-tests` ne demande plus `environnement-de-banc.mjs` ;
    - « Vérifier : `pnpm check:tickets` vert », dans la pose de `tickets`, se joue une fois le relevé écrit, donc à la fin du socle quand un socle appelle ce skill. Raison : un relevé absent est maintenant un refus ;
    - la copie d'un seul fichier manquant (« Reposer un projet déjà posé ») se fait sans son test ;
    - `retrait-codeowners.md` ne cite plus `scripts/agent/regles.test.mjs` comme un fichier posé.
    - Un test copié par erreur est refusé par l'écriture du relevé, que chaque pose joue à la fin.
26. **Où va le texte.** `tickets/SKILL.md`, `fusionner/SKILL.md` et `relecture/SKILL.md` sont à 200 lignes, leur plafond. Aucun ne gagne une ligne : leurs phrases changent sur place. Les étapes de repose vont dans `skills/chaine/tickets/references/reposer-un-projet-equipe.md`. Le premier paragraphe de « Reposer un projet déjà posé » y renvoie, et perd ce que le fichier dit.
27. **`reposer-un-projet-equipe.md`** porte les neuf étapes de la spec, dans l'ordre, avec les commandes, le paragraphe sur les PR déjà ouvertes, et ces précisions :
    - **étape 2** : chercher aussi les tickets `Type: défaut` à `Fait` qui nomment un test du plugin (fait 6), par `grep -rlE 'scripts/(agent|chaine|ci|docs|github|verify)/[^ ]*\.test\.mjs' docs --include='*.issue.md'`. Pour chacun : nommer un test du projet qui prouve la correction, ou passer le ticket à `Type: task` et écrire sous `## Comments` que le plugin joue ce test. Raison : la dette du contrôle ne couvre pas ce cas, et changer la règle 11 est hors du périmètre de la spec ;
    - **étape 3** : la déclaration s'écrit ici, avant le retrait, parce que la commande la lit. Elle nomme les aides que ses tests utilisent. À défaut de relevé, le fichier porte la seule clé `adaptes`. Un test du plugin gardé sans script adapté change de nom, et ses aides aussi. Ce sont alors des fichiers du projet, hors du bloc de `.prettierignore` : les mettre en forme et corriger ce que dit ESLint ;
    - **étape 4** : la ligne `!.claude/scripts-poses.json` de `.gitignore`, si le projet saute la 10.16.0 ;
    - **étape 5** : aucun test n'est reposé, sauf ceux qu'une déclaration nomme, avec leurs aides. Ceux-là prennent la version du plugin en même temps que les scripts ; si le projet les a modifiés, reporter son changement dans cette version. Raison : un test gardé d'une version ancienne juge des scripts neufs, et devient rouge. Toute repose suivante fait de même. Puis `node scripts/docs/poses-du-plugin.mjs` met le bloc à jour ;
    - **étape 6** : la commande de la décision 9 ; sur un refus, trancher chaque fichier nommé, puis la relancer ;
    - **étape 7** : les motifs que le projet avait ajoutés à `check:bancs` deviennent des arguments de `check:tests-du-projet`. Un job de CI du projet qui jouait `check:bancs` à part disparaît, ou joue la nouvelle commande sans `CHECK_BASE`. Les phrases d'un `CLAUDE.md`, d'un `README.md` ou d'une fiche qui citent `check:bancs` ou un test retiré changent ; les fiches `tests.md`, `documentation-seule.md` et `perimetre-ci.md` reprennent celles des gabarits ;
    - **étape 9** : la seconde liste comprend les tests nommés par les déclarations, mais seulement les `*.test.mjs` placés directement dans un des six dossiers. Le test d'un autre outil est joué par la commande de cet outil.
28. **`comparer-les-copies.md`** : un test ou une aide sans ligne se supprime par la commande de retrait, il ne se repose pas. La fiche `tests.md` du gabarit dit : les tests que le projet écrit pour ses scripts jouent par `check:tests-du-projet` ; les scripts copiés du plugin sont vérifiés par leur relevé, dans `check:tickets`.
29. **`README.md` de ce dépôt** : un test rangé sous `references/`, ou dans un dossier de scripts posé, n'est plus posé dans un projet ; il entre dans `TESTS_DU_PLUGIN`. Un tel test doit encore passer hors du plugin, dans le projet d'essai.

### Ce dépôt joue encore les tests dans un projet d'essai

30. **`pose-du-socle.mjs`** a deux gestes distincts. `poserLaRacineSeule` et `poserLaChaineSeule` posent ce qu'un projet reçoit : ni test, ni aide. `poserLeSocle`, qui sert à `references-posees.test.mjs`, pose de même, puis copie à leur chemin de projet les tests rangés sous `references/` qui concernent la CI choisie, et les aides. `declarerLesBancs` et tout ce qui écrit `horsDocumentation` disparaissent.
31. **`references-posees.test.mjs`** lance `node --test --test-concurrency=1 --test-reporter=tap <tests>` au lieu de `jouer-les-bancs.mjs`. **`poses.test.mjs`** copie toujours les dossiers entiers, garde ses tranches et lance `node --test` sans témoin. Les deux gardent leurs planchers, les tests sautés admis, et leurs régimes et CI d'aujourd'hui. Aucun test ne cesse d'être joué hors du plugin, sauf celui de `jouer-les-bancs.mjs`. Raison du témoin supprimé : il vérifiait `horsDocumentation`, qui n'existe plus.
32. **Les tests de ce dépôt qui supposaient des tests posés** :
    - `dossiers-poses.test.mjs` : les fichiers des dossiers de pose sont exactement `FICHIERS_POSES`, plus `TESTS_DU_PLUGIN` ; `FICHIERS_RETIRES` est `TESTS_DU_PLUGIN`, plus ce que l'historique montre posé et qui ne l'est plus, tests compris ; les imports que « Reposer un projet déjà posé » doit nommer se lisent dans les scripts, sans les tests ni les aides ;
    - `empreintes-des-scripts.test.mjs` : les fichiers sans original passent de 14 à 17 ; `FICHIERS_POSES` et `FICHIERS_RETIRES` y sont tous ;
    - `check-doc-seule.test.mjs` et `depot.test.mjs` : les tests de `A-31` partent, ceux des surfaces ci-dessous les remplacent ;
    - `socle-pose-passe-son-gate.test.mjs` : « aucun banc posé […] ne porte de titre étiqueté » lit les tests de `TESTS_DU_PLUGIN` dans le plugin. Raison : un projet peut encore garder l'un d'eux, et `maj-preuves` le lirait.
33. **`bancs-lisent.json`** : l'entrée de `jouer-les-bancs.test.mjs` part ; celles de `retirer-les-tests.test.mjs` et de `tests-du-projet.test.mjs` entrent, `"lit": []`. `bancs-durees.json` perd l'entrée du fichier supprimé.

### La version

34. **La note de la majeure** dit, dans cet ordre : les tests quittent les projets ; un relevé absent est refusé ; `check:tests-du-projet` remplace `check:bancs` ; ce que `tests` d'une déclaration exige (décision 5) ; les trois vérifications qui disparaissent (`A-42`). « Ce qu'un projet fait » : suivre `reposer-un-projet-equipe.md`, dans une PR dont le ticket a sa ligne `Sensibles:` accordée ; la déclaration de `demarrage.mjs` (décision 15) ; ramener `machines.qualite` à 1 s'il avait été augmenté pour ces tests, avec le découpage du fichier de CI ; prévenir les auteurs des PR ouvertes qui changent un script copié.
35. **Après la montée de version**, jouer `node scripts/empreintes-des-scripts.mjs`, puis `poses-du-plugin.mjs` dans `skills/monorepo/socle-monorepo/references/racine/`.

## Surfaces

`P` : `poses-du-plugin.test.mjs`. `W` : `ecrire-scripts-poses.test.mjs`. `R` : `retirer-les-tests.test.mjs`. `T` : `tests-du-projet.test.mjs`. `D` : `scripts/dossiers-poses.test.mjs`. `S` : `documentation-seule.test.mjs`. `G` : `scripts/depot.test.mjs`. `K` : `scripts/check-doc-seule.test.mjs`. Chaque refus vérifie le code, le fichier nommé et le texte exact.

| Surface | Preuve |
| --- | --- |
| Relevé absent, bloc conforme puis différent | `P` « un relevé absent est refusé » : code 1 dans les deux cas, les deux écarts dans le second |
| Un test, une aide, un ancien test présents, non déclarés | `P` « un test du plugin resté dans un projet est refusé » |
| Les mêmes, nommés sous `tests`, puis sous `fichiers` ; leur dossier seul nommé | `P` « une déclaration garde ses tests et ses aides » : code 0, puis 1 pour le dossier |
| Chacun des trois `jouer-les-bancs*`, même nommé par une déclaration | `P` « rien ne garde jouer-les-bancs » |
| Un test ou une aide en clé de `adaptes` | `P` « une adaptation porte sur un script » |
| `tests` sans `*.test.mjs`, avec un `*.test.mjs` hors des six dossiers, dans un sous-dossier, puis avec un bon et un autre fichier | `P` « une déclaration nomme un test que la commande joue » : trois refus, puis code 0 |
| Les 84 scripts suivis d'avant y sont encore, plus `tests-du-projet.mjs` | `P` « le retrait des tests ne change pas les scripts suivis » |
| Un test gardé n'est lu ni par Prettier ni par ESLint ; un test du projet l'est | `D` « Prettier et ESLint lisent un script du projet… », étendu |
| Un test ou une aide ajoutés au plugin sans entrer dans `TESTS_DU_PLUGIN` | `D` « la liste du bloc est celle des fichiers que les skills posent… », étendu |
| `FICHIERS_RETIRES` et l'historique, tests compris | `D` « les scripts retirés sont ceux de l'historique… », étendu |
| L'écriture refuse un test resté, et ne change pas le relevé | `W` « l'écriture refuse », étendu |
| Une pose neuve sous chaque CI : aucun `*.test.mjs` ni aide sous `scripts/`, contrôle vert | `W` « une pose neuve », étendu |
| Un projet entier d'avant, avec des tests d'une version ancienne et en `\r\n` | `R` « le retrait » : les 94 tests et aides partent, aucun autre fichier ne change, sorties exactes |
| Second passage ; projet sans aucun test | `R` « plus rien à retirer » : code 0 |
| Un test reformaté, un test changé d'un octet, un dossier et un lien à la place d'un test, un ancien script changé, un `jouer-les-bancs.mjs` changé | `R` « un fichier modifié arrête tout » : code 1, tous nommés, rien de supprimé |
| Un test modifié et déclaré ; un ancien script déclaré | `R` « ce qui est déclaré reste » |
| `demarrage.mjs` adapté et déclaré avec `regles.test.mjs` seul | `R` « la base locale activée » : ce test reste seul, il passe, puis l'écriture et le contrôle sont verts |
| Un test gardé qui cite `depot-jouet.mjs`, par `./`, par `../docs/`, par `new URL(nom, DOCS)` ; un test du projet qui cite une aide, dans un des six dossiers, puis dans `apps/` | `R` « une aide encore utile arrête tout » : les aides et celles qu'elles appellent, nommées en un passage |
| Une aide nommée par deux déclarations | `R` « ce qui est déclaré reste » : une seule ligne, les deux scripts nommés |
| Un script adapté, déclaré avec son test et ses aides | `R` « les aides déclarées restent » : code 0, `vagues.test.mjs` passe ensuite dans le projet |
| Un script suivi modifié, un JSON, un test du projet | `R` « ce que la commande ne touche pas » : octets inchangés |
| Un argument, hors d'un dépôt git, relevé du projet mal formé, un dossier posé qui est un lien | `R` « l'usage et les pannes sortent en 2 » : rien de supprimé |
| Lancée d'un sous-dossier, avec un `GIT_DIR` hérité, par un lien symbolique | `R` « la racine est celle du dossier courant » |
| Chaque fichier de `FICHIERS_RETIRES` a ses versions dans `empreintes.json` | `scripts/empreintes-des-scripts.test.mjs` « le relevé couvre les fichiers posés et les anciens », étendu |
| Un test dans chacun des six dossiers, `scripts/github/` compris, un dans un sous-dossier, un en argument, un en double | `T` « les tests du projet jouent » : nombre et noms exacts, le sous-dossier absent |
| Aucun test | `T` « aucun test » : code 0, texte exact, `node --test` non lancé |
| Argument sans fichier, dossier, motif non développé, option | `T` « un argument est un fichier » : code 2, rien n'est joué |
| Un test rouge ; un test arrêté par un signal ; `NODE_TEST_CONTEXT` hérité | `T` « le code est celui des tests » |
| `SIGTERM` envoyé à la commande pendant un test long | `T` « un signal arrête les tests » : le test enfant est arrêté, code 143 |
| `check:bancs` resté dans `chemins-documentation.json` sans son étape | `S` « verifier : un contrôle sans déclaration et une déclaration orpheline… », cas `check:bancs` ajouté |
| Une PR de documentation seule saute `check:tests-du-projet` ; un diff de code, et le pre-push d'un diff d'`apps/`, le lancent | `K`, attendus changés |
| Les deux CI : `CHECK_BASE` posée sur une PR de documentation, absente sur une PR de code et sur un push | `G` « … la commande de qualite … », attendus changés |
| `jobArrete` ne dépend que des jobs ; `comparer-fusion` rend les mêmes réponses | `perimetre.test.mjs`, attendus changés ; `comparer-fusion.test.mjs`, inchangé |
| Changer de CI ne pose aucun test, et retire ceux de l'ancienne | `changer-de-ci.test.mjs`, étendu |
| Tous les tests du plugin passent dans le projet d'essai, régimes et CI d'aujourd'hui | `scripts/references-posees.test.mjs`, `scripts/poses.test.mjs`, planchers inchangés |
| Aucun texte de `skills/` ni de `scripts/` ne dit plus `check:bancs`, `jouer-les-bancs`, `horsDocumentation` ni `BANCS_SI_TOUCHES`, hors `poses-du-plugin.mjs`, `retirer-les-tests.mjs`, `empreintes.json`, `reposer-un-projet-equipe.md` et les tests | `G` « check:bancs a quitté les skills », à créer |
| `reposer-un-projet-equipe.md` : les neuf étapes dans l'ordre, chaque script cité existe, l'étape 5 dit de reprendre les tests déclarés ; `SKILL.md` y renvoie | `G` « la repose d'un projet équipé », à créer |
| La note : relevé absent, trois vérifications, `machines.qualite`, déclaration de `demarrage.mjs` | `G` « la note de la majeure », à créer |
| Les textes de pose des skills | sans test : un texte se relit ; la contre-revue joue la recherche ci-dessous, et la pose neuve de `W` prouve le résultat |

## Vérification

- `pnpm test` à la racine, aucun test sauté ni assoupli.
- `grep -rnE "\.test\.mjs|node --test" skills --include=SKILL.md --include=CONTENU.md --include=TABLE-RACINE.md` : aucune ligne ne demande de copier un test ni de le jouer dans un projet.
- `poses-du-plugin.mjs`, joué dans `skills/monorepo/socle-monorepo/references/racine/`, ne change plus rien.
- `node scripts/verify/documentation.mjs --base origin/main`, `node scripts/attribution.mjs`, `graphify update .`

## Hors périmètre

- L'essai sur le dépôt d'essai et la mesure de `qualite` : ticket 4.
- Changer ce que `tickets.mjs` accepte (fait 6).
- Retirer des projets les scripts qui passent dans le paquet : ticket 3 de la spec du paquet.

## Comments

- 2026-12-31 — Relu seul par un agent neuf avant le code : un bloquant (un test gardé restait à son ancienne version) et huit doutes, corrigés dans les décisions 11, 12, 13, 15, 25 et 27 et dans les surfaces.
- 2026-12-31 — Décision 7 corrigée avec l'accord de l'architecte : le bloc conserve les cinq JSON de `FICHIERS_POSES`. Prettier refuserait sinon `references-agent-integrees.json`.
- 2026-12-31 — Choix faits pendant le code :
  - `retirer-les-tests.mjs` compte un fichier refusé parmi les fichiers qui restent : les aides dont il a besoin sont nommées dans le même passage. Un nom plus long (`mon-depot-jouet.mjs`) n'est pas une citation. La commande vérifie le droit d'écriture des dossiers avant la première suppression.
  - `tests-du-projet.mjs` échappe les caractères de motif dans les chemins donnés à `node --test`.
  - Une déclaration dont `tests` est vide ne reçoit que le refus « elle ne nomme aucun test ».
  - `poserLeSocle` a l'option `tests: false`, pour que `changer-de-ci.test.mjs` compare ce qu'un projet reçoit.
  - La fiche `tests.md` du gabarit désigne aussi `scripts/check.mjs`. Sans cela, un projet neuf sans aucun test échouait à `check:contexte` : aucun fichier ne répondait aux `paths:` de la fiche.
- 2026-12-31 — Arrêt demandé par le produit, le travail change de session. Les étapes 1 à 5 sont finies. L'étape 6 est commencée : les textes des skills et `reposer-un-projet-equipe.md` sont écrits. Il reste :
  1. **Étape 6** : relire `skills/chaine/sujet/references/CONTENU.md` et `skills/monorepo/socle-monorepo/references/CONTENU.md` (ce qu'ils disent des tests et de leurs aides) ; `README.md` (décision 29) ; les trois specs (décision 24) ; les tests « check:bancs a quitté les skills » et « la repose d'un projet équipé » dans `scripts/depot.test.mjs`.
  2. **Étape 7** : la version 11.0.0, la note (décision 34), le test « la note de la majeure », puis la décision 35.
  3. **La vérification** : `pnpm test` n'a pas été joué en entier. `references-posees`, `poses` et `socle-pose-passe-son-gate` (sans `circleci` dans le PATH) sont verts, joués avant les derniers textes pour les deux premiers.
  4. **La PR de documentation qui ajoute ce ticket** (branche `docs/tickets-3-et-4-du-retrait`) n'est pas dans `main`. Ce fichier en est une copie : après sa fusion, fusionner `main` ici et conserver cette version du fichier.
- 2027-01-01 — Reprise et fin : les quatre points ci-dessus sont faits. `main` est fusionnée, avec la version de ce fichier de la branche. Le résultat de `pnpm test` est dans la PR.
  - Deux tests en plus des surfaces, demandés par l'architecte : le bloc garde les cinq JSON de `FICHIERS_POSES` ; un dossier où l'on ne peut pas écrire arrête la commande avant la première suppression. Le second prouve le refus sous `root` aussi : il y lance la commande sous un autre utilisateur, à qui le projet jouet est donné.
  - Trois fichiers changés hors des « Fichiers chauds » : `skills/chaine/architecte/SKILL.md` et `skills/chaine/revue-adversariale/references/CONTENU.md` disaient encore qu'un test est posé dans un projet ; `scripts/documenter.test.mjs` citait les lignes changées de `TABLE-RACINE.md`. Le `SKILL.md` d'`anchorpost` ne change pas : il ne copie aucun test.
  - La note de version répète la déclaration de `demarrage.mjs` et l'avis aux PR ouvertes, comme le demandent les décisions 15 et 34.
  - Revue de ticket : deux zones de code et une de textes, aucun bloquant. Aucun essai sur un dépôt réel : c'est le ticket 4.
- 2027-01-01 — Contre-relecture de l'architecte : le code est accepté, huit corrections de texte sont faites. Trois d'entre elles précisent la décision 27 : seuls les motifs hors des six dossiers, qui trouvent encore un fichier, deviennent des arguments ; l'étape 5 garde les huit fichiers JSON que le projet remplit ; l'étape 7 repose la CI sans perdre ce que le projet y a mis. Choix fait en corrigeant : pour un projet d'avant la 10.0.0, la PR B du passage au paquet et les neuf étapes sont une seule PR. Séparée, la PR B serait rouge : elle copie le nouveau contrôle, qui refuse un relevé absent.
