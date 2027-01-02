# Notes de version

La plus récente en haut. Les scripts de la chaîne sont copiés dans chaque projet par `poser` : une version publiée ne change rien chez un projet qui ne les repose pas. Chaque note dit ce qui change, puis ce qu'un projet fait pour en profiter.

## 11.2.3 — 2027-01-02

Spec `docs/issues/strategie-de-ci/`, ticket 18 : le banc des lots du capitaine est coupé en trois.

### Ce qui change

- **`lots.test.mjs` est coupé en trois bancs** : `lots.test.mjs` (construction, CI, dichotomie, boucle), `lots-reprise.test.mjs` et `lots-contenu.test.mjs`. Leur aide commune est `lots-jouet.mjs`. Aucun test n'est ajouté, retiré, renommé ni modifié.
- **La CI de ce dépôt** peut répartir les trois bancs entre ses deux tranches de `rapides` : leurs durées sont remesurées.

### Ce qu'un projet fait pour en profiter

- Rien. Ces fichiers restent dans le plugin : aucun projet ne les reçoit.

## 11.2.2 — 2027-01-02

Lot `docs/issues/pose-du-socle/`, ticket 2 : deux écarts d'une pose complète.

### Ce qui change

- **La fiche des tests d'un projet avec API nomme les suites de base.** `socle-nest-hexagonal` insère dans `.claude/rules/tests.md` la ligne des fichiers `*.db.spec.ts` et la commande `test:db`.
- **`next dev` n'écrit plus `apps/web/AGENTS.md`.** Le `next.config.ts` posé désactive cette écriture, et le `package.json` posé demande `next` 16.5.3 ou plus.

### Ce qu'un projet fait pour en profiter

- Un projet avec API : insérer les fragments `tests-types.md` et `tests-commandes.md` aux zones que donne la table de `socle-nest-hexagonal`, en remplaçant `{{SCOPE}}` et `{{PROJET}}`.
- Un projet avec client web : ajouter `agentRules: false` et `experimental: { agentUpgrade: false }` à `apps/web/next.config.ts`, passer `next` à `^16.5.3`, puis supprimer `apps/web/AGENTS.md` s'il a été écrit par Next.

## 11.2.1 — 2027-01-02

Spec `docs/issues/tests-des-scripts-copies/`, ticket 5 : le mode d'emploi de la repose, corrigé après l'essai.

### Ce qui change

- **`reposer-un-projet-equipe.md`** (skill `tickets`) complète les étapes 4, 5, 7 et 8, et dit quoi donner aux relecteurs d'une repose.
- **`comparer-les-copies.md`** dit comment lire le texte d'une version sans accès `gh` au dépôt du plugin.
- **Trois gabarits du socle** (`decisions.md`, le `README.md` des sources, l'ADR sur la langue) écrivent les identifiants sous la forme de la nomenclature actuelle.

### Ce qu'un projet fait pour en profiter

- Rien à reposer : les deux modes d'emploi se lisent dans le plugin, à la prochaine repose.
- Les trois documents déjà posés sont au projet : il y corrige la forme des identifiants à la main.

## 11.2.0 — 2027-01-02

Spec `docs/issues/defauts-capitaine-precontrole/`, ticket 4 : une discussion de revue ouverte se voit avant la CI.

### Ce qui change

- **Le pré-contrôle et le capitaine lisent les discussions de revue**, quand la base de la PR exige qu'elles soient toutes résolues avant une fusion. Une seule ouverte renvoie la PR en sortie 4. Le motif nomme le fichier et la ligne de chaque discussion, et demande à l'auteur de la marquer comme résolue. Avant, le capitaine attendait toute la CI, GitHub refusait la fusion, et la boucle s'arrêtait pour toute la file.
- **Le capitaine les relit juste avant la fusion** : une discussion peut s'ouvrir pendant la CI. Une PR d'un lot et une sous-PR d'un sujet passent par le même contrôle.
- **Une règle que le compte du capitaine ne peut pas lire compte comme exigée.** Lire l'ancienne protection de branche demande souvent un droit d'administrateur. Le motif le dit alors.
- **Une base qui n'a pas cette règle ne change pas** : aucune discussion n'y est lue.

### Ce qu'un projet fait pour en profiter

- Reposer ensemble, dans une même PR du projet, les trois scripts `github.sh`, `passer.sh` et `sujet.sh`, puis relancer le capitaine avec une copie neuve de ses outils. `passer.sh` et `sujet.sh` appellent une fonction neuve de `github.sh` : sans elle, ils sortent en 5 sur chaque PR.
- Le pré-contrôle joue les scripts de la base : il voit les discussions une fois cette PR entrée dans develop.

## 11.1.0 — 2027-01-02

Spec `docs/issues/maquette/`, ticket 1 : le type `SCR`, un écran, entre dans la nomenclature. Paquet des skills : `0.3.0`.

### Ce qui change

- **Un septième type, `SCR`,** placé après `DSG` : `SCR_ALL_LIC-3` désigne un écran. Il se numérote par `next-id.mjs`, se cherche comme une ADR et un contrôle le juge comme les autres identifiants. Seule une spec porte un index : `SCR_ALL_LIC-3.02` n'est pas un identifiant.
- **La nomenclature** range les fiches d'écran sous `docs/design/ecrans/<ctx>/`. Le type `DSG` garde la charte et les jetons.
- **Le dossier d'un ticket** (`contexte-ticket.mjs`) rend un écran cité sous le libellé « écran ».

### Ce qu'un projet fait pour en profiter

- Rien ne change tant qu'il ne repose rien.
- Pour citer des écrans : reposer ensemble, dans une même PR du projet, `identifiants.mjs`, `documentation-regles.mjs`, `renvois.mjs` et `contexte-ticket.mjs`, avec leurs tests dans un projet qui les a encore. L'ancien test d'`identifiants.mjs` fige la liste des types, et l'ancien `contexte-ticket.mjs` n'a pas de libellé pour un écran.
- La nomenclature et l'ADR des identifiants posées dans un projet sont à lui : il y ajoute le type à la main.

## 11.0.2 — 2027-01-01

Spec `docs/issues/scripts-communs-a-tous/`, ticket 12 : une PR n'entre que si son diff part de la ligne principale de sa cible.

### Ce qui change

- **La règle de la 11.0.1 s'étend aux sous-PR d'un sujet, et à la place de la base.** Une PR a une seule base commune avec sa cible, develop ou son sujet, et cette base est sur la ligne des premiers parents de la cible. Sans cela, ce qu'une PR annule pouvait entrer sans que la relecture l'ait vu : quand une sous-PR et son sujet ont reçu develop chacun de son côté, ou quand la cible a reçu par un merge un commit de la PR. `passer.sh` et `sujet.sh` la renvoient en sortie 4, avec le motif et le remède. Le refus tombe aussi quand la PR n'annule rien.
- **Le contrôle se rejoue avant chaque mise à jour de la branche**, et passe avant un conflit. Un brouillon refusé est renvoyé à sa session, au lieu de rester en brouillon sans un mot.
- **Un verdict rendu sur un sommet qui ne tient pas la règle ne vaut que pour lui**, pour un sujet comme pour develop.
- **`passer.sh` n'appelle plus la fusion quand develop a avancé pendant la relecture du verdict** : sortie 5, reprise au tour suivant.
- **Un sujet reçoit develop par une fusion, jamais en avance rapide**, même sans commit à lui. `clore` sait qu'un sujet livré porte alors des fusions qui n'apportent rien.
- **`sujet.sh fusionner` n'appelle plus la fusion quand le sujet a avancé pendant la relecture du verdict** : sortie 5, de même.
- **Une PR d'intégration ne réunit plus une PR partie d'une autre** déjà réunie : elle pouvait en annuler une part sans le montrer.
- **Un objet git manquant est une panne**, plus jamais « aucune base commune » ; origin en panne à la lecture du sujet d'une livraison aussi.
- **`demarrer`** replace sur le sujet une branche sans commit partie d'un develop que le sujet a reçu par une fusion : sa PR serait refusée.
- **`regrouper` et `ouvrir --specs`** disent dans un commentaire quoi faire, quand la PR reciblée ne tient pas la règle vers son sujet.

### Ce qu'un projet fait pour en profiter

- Reposer ensemble, dans une même PR du projet, les sept scripts `github.sh`, `passer.sh`, `lot.sh`, `integration.sh`, `boucle.sh`, `meme-contenu.sh` et `sujet.sh`, puis relancer le capitaine avec une copie neuve de ses outils. Une fonction de `github.sh` a changé de nom : un script reposé sans les autres sort en 5 ou en 11 sur chaque PR, ou garde l'ancienne règle.
- Une PR renvoyée pour ce motif : son auteur fusionne la cible que le motif nomme dans sa branche, puis redemande la relecture. Une PR partie d'une autre, et une sous-PR qui a fusionné develop elle-même, sont les cas ordinaires.
- À la mise à niveau, une sous-PR ouverte qui a fusionné develop elle-même, et dont le verdict est antérieur, se fait relire une fois de plus.

## 11.0.1 — 2027-01-01

Spec `docs/issues/scripts-communs-a-tous/`, ticket 11 : une PR qui n'a pas exactement une base commune avec develop n'entre pas.

### Ce qui change

- **Une PR dont la liste de fichiers pouvait être incomplète est refusée.** Quand develop a reçu un commit de la PR et que la PR a reçu un commit de develop, git trouve plusieurs bases communes. Un fichier que la PR annule pouvait alors entrer sans avoir été jugé, même sur un chemin sensible. `passer.sh` renvoie cette PR en sortie 4, et l'auteur l'apprend dès le pré-contrôle. Une PR sans base commune est refusée de même.
- **Un lot ne prend pas cette PR**, et une PR d'intégration l'écarte. Un lot déjà ouvert qui en contient une est fermé, et ses PR repassent.
- **Le verdict rendu sur un tel sommet ne vaut que pour lui.** L'auteur fusionne develop dans sa branche, puis redemande la relecture.
- **`lot.sh` et `integration.sh` complètent un clone superficiel** avant de choisir les PR.

### Ce qu'un projet fait pour en profiter

- Reposer ensemble, dans une même PR du projet, les cinq scripts `github.sh`, `passer.sh`, `lot.sh`, `integration.sh` et `meme-contenu.sh`, puis relancer le capitaine avec une copie neuve de ses outils. Les trois scripts `passer.sh`, `lot.sh` et `integration.sh` appellent une fonction neuve de `github.sh` : sans elle, ils sortent en 5 sur chaque PR.
- Une PR renvoyée pour ce motif : son auteur fusionne develop dans sa branche, puis redemande la relecture.

## 11.0.0 — 2027-01-01

Spec `docs/issues/tests-des-scripts-copies/`, ticket 3 (`A-34`, `A-37`, `A-40`, `A-42` à `A-44`) : un projet ne joue plus les tests du plugin.

### Ce qui change

- **Les tests du plugin quittent les projets.** Les skills ne copient plus ni ces tests ni leurs aides : ce dépôt les joue déjà. Le contrôle des scripts posés (`poses-du-plugin.mjs --check`) refuse ceux qui restent, sauf ceux que nomme la déclaration d'un script adapté. Une commande les retire : `retirer-les-tests.mjs`, dans le skill `tickets`.
- **Un relevé absent est refusé.** Depuis la 10.16.0, `check:tickets` avertissait seulement quand `.claude/scripts-poses.json` manquait.
- **`check:tests-du-projet` remplace `check:bancs`.** Elle joue les tests que le projet écrit dans les six dossiers de scripts posés, `scripts/github/` compris, et ceux de ses scripts adaptés. Elle écrit leur nombre et leurs noms. Les trois fichiers `jouer-les-bancs*` et la clé `horsDocumentation` disparaissent.
- **`tests` d'une déclaration nomme au moins un `*.test.mjs`** placé directement dans l'un des six dossiers de scripts posés. Sinon, `check:tests-du-projet` n'en jouerait aucun.
- **Trois vérifications disparaissent des projets**, sans remplacement :
  - `commitlint.config.mjs` accepte les commits du capitaine ;
  - `.husky/pre-push` laisse passer la suppression d'une branche ;
  - la configuration de Stryker se charge.

### Ce qu'un projet fait pour en profiter

- Suivre les neuf étapes de `reposer-un-projet-equipe.md` (skill `tickets`), dans une seule PR, sur un ticket dont la ligne `Sensibles:` est accordée. Commencer par la comparaison : une repose efface les changements du projet.
- Un projet qui a activé sa base locale écrit cette déclaration sous `adaptes` du relevé, avant le retrait : `"scripts/agent/demarrage.mjs": { "raison": "La base locale est activée.", "tests": ["scripts/agent/regles.test.mjs"] }`.
- Ramener `machines.qualite` à 1 dans `.claude/chaine.json`, s'il avait été augmenté pour ces tests, et retirer le découpage correspondant du fichier de CI.
- Prévenir les auteurs des PR ouvertes qui changent un script copié : le contrôle les refuse une fois à jour avec `develop`. Ils déclarent le changement ou le retirent.

## 10.16.0 — 2026-12-31

Spec `docs/issues/tests-des-scripts-copies/`, ticket 2 (`A-35` à `A-39`, `A-43`) : un projet vérifie que ses scripts copiés sont ceux du plugin.

### Ce qui change

- **Un relevé des scripts posés**, `.claude/scripts-poses.json`, porte la version du plugin et l'empreinte de chaque script. Seul le plugin l'écrit, par `ecrire-scripts-poses.mjs` (skill `tickets`, « Le relevé des scripts posés »). Il n'écrit rien si une copie diffère de l'original sans être déclarée.
- **`check:tickets` vérifie les scripts posés** (`poses-du-plugin.mjs --check`). Il refuse un script changé, reformaté ou supprimé, une repose à moitié faite, et un ancien script du plugin encore là. Relevé absent : il avertit, sans refuser. Une version majeure à venir en fera un refus.
- **Un script adapté se déclare** dans le relevé, sous `adaptes`, avec sa raison et ses tests.
- **Activer `postgres` et `base-test` dans `scripts/agent/demarrage.mjs` ne fait plus échouer `scripts/agent/regles.test.mjs`.** Ce test exigeait que les deux étapes restent désactivées : il était rouge dans tout projet qui les activait, comme le script le demande. Il fournit maintenant lui-même la liste des étapes, et vérifie aussi les deux étapes activées.
- **Les gabarits suivent** : `.gitignore` laisse passer le relevé, `.prettierignore` l'exclut de Prettier, et `scripts/docs/poses-du-plugin.mjs` est un chemin sensible.

### Ce qu'un projet fait pour en profiter

- Comparer les copies (skill `tickets`, « Comparer les copies d'un projet »), reposer les scripts, sauf ceux que le projet a adaptés, puis jouer `node scripts/docs/poses-du-plugin.mjs`.
- Ajouter `!.claude/scripts-poses.json` à `.gitignore`, après `.claude/*`.
- Ajouter `scripts/docs/poses-du-plugin.mjs` à `cheminsSensibles` de `.claude/chaine.json`, et vérifier que `.claude/**` y est : il couvre le relevé.
- Déclarer les scripts adaptés, écrire le relevé et le commiter, dans la même PR. Un projet qui a activé `postgres` ou `base-test` dans `scripts/agent/demarrage.mjs` déclare ce script, avec sa raison et le test `scripts/agent/regles.test.mjs`.
- Ensuite, réécrire le relevé à chaque repose de scripts : sinon `check:tickets` est rouge.

## 10.15.0 — 2026-12-31

Spec `docs/issues/tests-des-scripts-copies/`, ticket 1 (`A-41`) : une commande compare les copies d'un projet avec les versions du plugin.

### Ce qui change

- **`comparer-copies.mjs`, dans le skill `tickets`**, nomme les scripts copiés qu'un projet a modifiés. Elle les compare avec toutes les versions publiées par le plugin et ne modifie rien.
- **La repose d'un projet commence par cette commande** (skill `tickets`, « Reposer un projet déjà posé »).

### Ce qu'un projet fait pour en profiter

- Rien à reposer : la commande reste dans le plugin. Mettre le plugin à jour, puis la lancer depuis le projet avant la prochaine repose (skill `tickets`, « Comparer les copies d'un projet »).

## 10.14.1 — 2026-12-30

Spec `docs/issues/scripts-communs-a-tous/`, ticket 9 (`A-10`) : la reprise d'un lot vérifie tout son contenu.

### Ce qui change

- **La reprise vérifie que le lot ne contient que ses PR** avant d'installer ou d'exécuter quoi que ce soit. Un commit que le capitaine n'écrit pas ferme le lot, et le journal nomme ce commit.
- **Chaque PR de la liste est relue et jugée éligible dès la reprise**, comme juste avant la fusion.
- **Une panne de git ou d'un contrôle laisse le lot ouvert** : la boucle le reprend au tour suivant.
- **Une PR qui partage des commits avec une PR du lot attend le lot suivant**, comme une PR dont un hook git change le contenu à la fusion.
- **Un hook git qui change autre chose que des index régénérés**, dans un commit d'index ou une mise à jour du lot, arrête le lot avant son push, et la boucle passe les PR seules.
- **La mise à jour du lot avec develop installe les dépendances** avant de régénérer les index.
- **Un index généré sans `commande` se compare comme tout fichier** : dans un lot, son conflit n'est plus résolu par le capitaine. Le contenu d'un index à `commande` n'est pas jugé à la reprise : le lot suivant, ou la mise à jour suivante, le régénère.
- **`lot.sh` fixe trois réglages git**, quelle que soit la configuration de la machine : `merge.directoryRenames=conflict`, `merge.renames=true` et `diff.algorithm=histogram`. Un lot se recalcule ainsi à l'identique sur une autre machine.

### Ce qu'un projet fait pour en profiter

- Reposer les scripts de la chaîne par « poser », dans une PR du projet, puis relancer le capitaine avec une copie neuve de ses outils. Un projet qui a posé la 10.14.0 et réglé la clé `lots` le fait sans attendre.
- Dans `scripts/docs/index-generes.json`, si la `commande` d'un index en écrit aussi un autre, déclarer la même `commande` sur les deux. Sinon, le lot est arrêté avant son push.
- Un lot ouvert par la 10.14.0 se reprend. S'il porte ce que cette version refuse, il est fermé et ses PR repassent.

## 10.14.0 — 2026-12-30

Spec `docs/issues/scripts-communs-a-tous/`, ticket 8 (`A-6` à `A-9`) : un lot attend sa CI jusqu'à son verdict, et survit à l'arrêt du capitaine.

### Ce qui change

- **L'attente de la CI d'un lot n'a plus de borne.** La clé `attenteCi` ne vaut plus que pour une PR seule.
- **Un arrêt du capitaine ne ferme plus le lot.** La PR du lot, sa branche et les verrous de ses PR restent en place, et le lancement suivant de la boucle reprend le même lot, sur une autre machine aussi.
- **Une panne de GitHub ne ferme plus un lot** : la boucle fait sa pause, puis le reprend.
- **`lot.sh --abandonner <PR du lot> <motif>`** ferme un lot en attente, la boucle arrêtée. Aucun autre geste du capitaine ne le ferme.
- **Une ligne au journal à chaque heure d'attente** nomme les contrôles que le lot attend.

### Ce qu'un projet fait pour en profiter

- Reposer les scripts de la chaîne par « poser », dans une PR du projet, puis relancer le capitaine avec une copie neuve de ses outils.
- Ajouter `CI en cours depuis|EN ATTENTE` au filtre du `Monitor` d'un capitaine déjà lancé.
- Un lot ouvert par une version antérieure ne porte pas la marque que la reprise cherche : le laisser finir, ou le fermer à la main, avant de relancer.

## 10.13.0 — 2026-12-30

Spec `docs/issues/strategie-de-ci/`, ticket 17 (`A-35`) : les réglages de CI d'un projet sans API.

### Ce qui change

- **Sans `apps/api/`, le formulaire de CI ne pose plus les questions sur les tests de base de données.** La session le dit en une ligne. La clé `ci` reçoit alors `"sansApi": true`.
- **La repose des réglages de CI suit la même règle.** Elle retire `test-db` des réglages en place d'un projet sans API.
- **À l'arrivée de l'API, l'architecte repose les réglages de CI**, et la personne répond aux questions qu'elle n'a pas encore vues. `socle-nest-hexagonal` le signale.
- **`check:ci` accepte la clé `sansApi`**, avec `true` pour seule valeur.

### Ce qu'un projet fait pour en profiter

- Un projet déjà posé reprend `scripts/verify/ci.mjs` et son banc `ci.test.mjs`.
- Un projet posé sans API avant cette version a déjà répondu à ces questions : il n'a pas la clé, et rien ne change pour lui.

## 10.12.0 — 2026-12-30

`analyse-ci` plafonne ses appels à GitHub, dont la limite est partagée par toutes les sessions d'un compte.

### Ce qui change

- **Un plafond de 1 000 appels par lecture**, que `--appels <n>` remplace. La moitié des appels qui restent au compte le remplace quand elle est plus basse.
- **Un échantillon au-delà** : le script lit des PR en entier jusqu'au plafond, et la sortie écrit « échantillon : <n> PR sur <N> » en tête et sur chaque indicateur.
- **L'arrêt au premier refus** pour limite atteinte : erreur, sans rapport, et aucun autre appel.
- **Un workflow sans run se voit avant la première PR**, et non après la lecture de toutes.
- **L'annonce** : avant de lire les PR, le script donne leur nombre, les appels prévus et le plafond.

### Ce qu'un projet fait pour en profiter

- Mettre à jour le plugin. Rien n'est à reposer dans le projet.

## 10.11.1 — 2026-12-30

Spec `docs/issues/strategie-de-ci/`, ticket 14 (`A-32`) : les défauts de la racine du socle, dans un dépôt sans API.

### Ce qui change

- **Les huit questions de la pose ont une recommandation**, dont le nom du projet, la portée npm, le titre et la description.
- **Le ticket `1` posé ne suppose plus d'API ni de client** : il décrit la première tranche verticale à travers les briques installées.
- **Le ticket `7` posé dit ce qu'il reste à faire** quand la chaîne de production est posée, et quand elle ne l'est pas.
- **`/graphify` se joue une seule fois**, après la chaîne et Anchorpost quand elles sont posées.
- **Un hook graphify en échec ne fait plus échouer `git commit` ni `git checkout`.**

### Ce qu'un projet fait pour en profiter

Un projet déjà posé reprend les deux relais, `.husky/post-commit` et `.husky/post-checkout`.

## 10.11.0 — 2026-12-30

Spec `docs/issues/strategie-de-ci/`, ticket 15 (`A-31`) : dans un projet, les tests des scripts installés par les skills ne jouent que si le diff touche ce qu'ils lisent.

### Ce qui change

- **`check:bancs` décide s'il joue.** Sa commande devient `node scripts/verify/jouer-les-bancs.mjs`, suivie des mêmes fichiers. Elle compare le diff depuis `CHECK_BASE` aux chemins que déclare l'entrée `check:bancs` de `scripts/chemins-documentation.json`, dont la clé nouvelle `horsDocumentation`. Si le diff n'en touche aucun, les tests sont sautés et le journal dit pourquoi. La réponse est la même dans `pnpm check`, au pre-push et en CI.
- **Dans le doute, tout joue** : base absente ou inconnue, déclaration absente ou mal formée, PR de code vers `main` ou `staging`, branche `develop`, `main`, `staging`, `sujet/…` ou `livraison/…`, push.
- **La liste reste complète.** Quand les tests jouent, la commande note chaque fichier du projet que Node lit, et échoue si l'un d'eux n'est pas déclaré.
- **La CI pose `CHECK_BASE` sur toute PR**, et plus seulement sur une PR de documentation seule.
- **Après une fusion**, si la PR a pu sauter ces tests, la CI du commit précédent doit être verte. Sinon, tout rejoue.
- **`tickets.mjs`** ne cherche la commande d'installation du paquet des skills que si le paquet manque. Ses messages ne changent pas.

### Ce qu'un projet fait pour en profiter

- Reposer dans la même PR : `scripts/verify/documentation-seule.mjs` et les trois fichiers `jouer-les-bancs*` (`documentation-seule`) ; `scripts/verify/tickets.mjs`, la commande `check:bancs` et sa déclaration (`tickets`, étape 1) ; `scripts/ci/perimetre.mjs` et la commande du job `qualite` (`socle-chaine-de-production`).
- **Un projet qui joue `check:bancs` dans un job à part** pose `CHECK_BASE=origin/<base de la PR>` dans ce job, sur une PR et jamais sur un push. Sans elle, ce job joue tout.
- Une repose partielle ne saute rien à tort : sans la déclaration, sans `CHECK_BASE` ou avec l'ancien `perimetre.mjs`, les tests jouent tous.
- Un test écrit par le projet qui lit un autre fichier fait échouer `check:bancs` : ajouter le chemin que nomme le message, comme le dit `.claude/rules/documentation-seule.md`, à reposer aussi.

## 10.10.1 — 2026-12-30

Spec `docs/issues/strategie-de-ci/`, ticket 13 (`A-32`, `A-33`) : les défauts du socle de la chaîne, trouvés en le posant sur un dépôt neuf et sans API.

### Ce qui change

- **`test-db` ne sort plus vert sans rien tester.** Sans `apps/api/`, l'étape dit que le dépôt n'a pas d'API et sort verte. Avec `apps/api/`, elle est rouge si le paquet de l'API ne se trouve pas, par exemple après un changement de nom.
- **L'étape 4 du socle de la chaîne dit comment la pose entre** : sa branche, sa PR en brouillon vers `develop`, et les gestes de l'administrateur, qui la fusionne sans revue. Le message de commit des ADR tient dans les 120 caractères admis.
- **L'étape 3 nomme les hooks attendus** au lieu de les compter, donne une recherche des repères oubliés qui écarte les fichiers corrects, et ne demande un Relecteur que si `relecture.mode` vaut `active`.
- **Quatre bancs posés ne comptent plus comme des preuves du projet.** `maj-preuves` lisait leurs textes d'essai : une règle du projet nommée `RULE_ALL_SOC-1` pouvait être rendue « prouvée » sans aucun test.
- **`/graphify` se joue une fois la chaîne posée.** `garde-commandes` ne compte plus `2>/dev/null` comme un fichier écrit, et `docs/agents/pieges.md` donne la commande qui remplace les deux blocs encore refusés.
- **`actions/checkout`, `actions/setup-node` et `actions/upload-artifact`** passent à des versions qui tournent sous Node.js 24.

### Ce qu'un projet fait pour en profiter

Un projet déjà posé reprend dans une même PR :

- les gabarits de sa CI : `.circleci/config.yml` sous CircleCI ; `.github/workflows/ci.yml`, `pr-titre.yml` et, s'il l'a, `mutation.yml` sous GitHub Actions ;
- `scripts/agent/regles.mjs`, et son banc `regles.test.mjs` ;
- `docs/agents/pieges.md` ;
- les quatre bancs : `scripts/chaine/contexte-ticket.test.mjs`, `scripts/verify/tickets-gate.test.mjs`, `scripts/verify/tickets.test.mjs` et, avec `socle-tests`, `scripts/verify/tests-creux.test.mjs`.

## 10.10.0 — 2026-12-29

Trois skills : un pour faire jouer une recette par un agent, deux pour le planning d'un produit.

### Ce qui change

- **`lancer-recette`** : un agent joue en local un cahier de recette déjà écrit, remplit la page du cahier cas par cas, et livre un prompt pour faire corriger les anomalies.
- **`creation-planning`** : une page qui montre les jalons de chaque module, avec leur statut, leur date et leur avancement. Le responsable valide le tableau avant le dessin.
- **`mise-a-jour-planning`** : la mise à jour de cette page à partir de l'état réel, avec le résumé de ce qui a changé.
- **La page de `cahier-de-recette`** signe « par l'agent » un résultat saisi par `lancer-recette`.

### Ce qu'un projet fait pour en profiter

- Mettre à jour le plugin. Rien n'est à reposer dans le projet.
- Une page de recette déjà publiée se republie à la même adresse pour afficher « par l'agent » : ses résultats restent.

## 10.9.0 — 2026-12-28

Spec `docs/issues/scripts-communs-a-tous/`, tickets 1 à 7 : ce qu'un projet avait dû adapter dans sa copie des scripts, et qui sert à tous.

### Ce qui change

- **L'attente de la CI se règle.** La clé facultative `attenteCi` de `.claude/chaine.json` allonge l'attente d'une PR ou d'un lot, de 60 à 100 minutes. Sans elle, rien ne change : 60 minutes.
- **Une liste de `docs/` de plus de 1 Mio se lit partout.** `ticket-libre.mjs`, `vagues.mjs`, `archiver-tickets.mjs`, `avancement.mjs` et `migrer-tickets.mjs` ne s'arrêtent plus sur `ENOBUFS`. `next-id.mjs` ne saute plus une branche en silence, ce qui pouvait rendre un numéro déjà pris. Les hooks `garde-fichiers` et `garde-commandes` lisent à nouveau la ligne du ticket.
- **Sous macOS**, le capitaine ne conclut plus « CI non déclenchée » quand develop exige plusieurs contrôles, `sujet.sh etat` ne s'arrête plus, `boucle.sh --arreter` trouve la boucle par `lsof`, la boucle voit l'absence de `identifiants.mjs`, et `archiver-tickets.mjs` cherche avec une classe POSIX.
- **Le bloc `socle:poses-du-plugin` de `.prettierignore` liste les fichiers posés**, et plus des dossiers entiers. Prettier et ESLint lisent donc les scripts que le projet a écrits dans `scripts/docs/`, `scripts/verify/` et les autres dossiers posés.
- **La repose du skill `tickets`** nomme les fichiers de `socle-monorepo` que ses scripts importent, dont `pr-ouvertes.mjs`, et dit comment en prendre un seul.
- **Le paquet dans un dossier à part** : l'ordre des gestes est corrigé, et un dossier qui déclare le paquet sans le réglage est nommé avec le réglage à écrire.
- **La relecture d'une PR de mise à jour lance `/security-review`** quand un fichier de la liste est sans écart contre la base, copie conforme du plugin et index à commande compris : `c4-verifier` ne le compte plus comme manquant.

### Ce qu'un projet fait pour en profiter

- Reposer dans la même PR `tickets`, `fusionner`, `sujet` et les hooks d'agent (`socle-chaine-de-production`), puis `scripts/docs/next-id-branches.mjs` et `next-id.test.mjs` (`socle-monorepo`).
- **Dans `eslint.config.mjs`**, remplacer la dernière ligne de la lecture du bloc par `.map((ligne) => (ligne.endsWith("/") ? `${ligne}**` : ligne))`. `node scripts/docs/poses-du-plugin.mjs --check` refuse l'ancienne lecture.
- Jouer `node scripts/docs/poses-du-plugin.mjs`, puis `pnpm format` et `pnpm lint` : les scripts du projet dans ces dossiers sont lus pour la première fois, et peuvent porter des écarts. Supprimer un ancien script du plugin qui n'est plus posé.
- Des serveurs de CI souvent occupés : ajouter `"attenteCi": 90` à `.claude/chaine.json`.

## 10.8.2 — 2026-12-28

Spec `docs/issues/strategie-de-ci/`, ticket 12 (`A-30`) : un projet sans API ne reçoit que des textes qui le concernent, et tous les hooks de graphify jouent.

### Ce qui change

- **Sans `api`, `socle-monorepo` ne copie pas les tickets `2`, `3` et `8`**, qui portent sur le code de l'API. `socle-nest-hexagonal` copie ceux qui manquent quand l'API s'ajoute plus tard.
- **`CLAUDE.md`, le ticket `1` et le `README.md` posés** ne promettent plus de service ni de couche absents.
- **Deux relais de plus, `post-merge` et `post-rewrite`** : `graphify hook install` pose quatre hooks, et deux seulement étaient relayés. Le `post-merge` de la chaîne joue ce relais avant de régénérer les index.
- **L'étape 3 de `socle-monorepo`** fait retirer le chemin absolu de graphify de chaque hook, `SessionStart` compris, et dit que la ligne de `.gitattributes` se commite.

### Ce qu'un projet fait pour en profiter

Un projet déjà posé avec graphify reprend les deux relais, `post-merge` et `post-rewrite`, exécutables, dans `.husky/`. `post-rewrite` vient de `references/husky/` de `socle-monorepo` ; `post-merge`, de celui de `socle-chaine-de-production` si le projet a la chaîne, sinon de `socle-monorepo`.

## 10.8.1 — 2026-12-28

Spec `docs/issues/strategie-de-ci/`, ticket 11 (`A-30`) : la pose d'un projet neuf va jusqu'au premier push sans blocage.

### Ce qui change

- **Le premier push de `main` passe.** `socle-monorepo` fait geler les deux références vers des fichiers que seule la chaîne pose, et `socle-chaine-de-production` les retire une fois ses fichiers posés.
- **`git add -A` précède le premier `pnpm check`**, qui ne lit que les fichiers suivis.
- **Les contrats ne se posent que pour `api`, `web` ou `mobile`.**
- **`docs/agents/` est copié du socle.** La pose n'invoque plus `setup-matt-pocock-skills`, et les tickets restent en markdown, avec ou sans remote GitHub.
- **Les ADR posées citent le registre par son numéro**, par le repère `{{ADR_REGISTRE}}`.
- **Les questions 1 et 3 de la chaîne** ont une recommandation sans API, et la question 3 une seule avec.
- **Le gabarit d'ADR d'`anchorpost` passe `format:check`.**

### Ce qu'un projet fait pour en profiter

Rien pour un projet déjà posé.

## 10.8.0 — 2026-12-28

Spec `docs/issues/strategie-de-ci/`, ticket 10 (`A-28`, `A-29`) : après une fusion, la CI d'un projet ne rejoue tout que si c'est utile.

### Ce qui change

- **Un push sur `develop`, `main` ou `staging` lance toujours la CI**, sous GitHub Actions comme sous CircleCI. Un script neuf, `scripts/ci/comparer-fusion.mjs`, compare le commit poussé à la PR fusionnée. Si le code est identique et que les contrôles de la PR sont verts, chaque job s'arrête vert. Sinon, ou dans le doute, tout joue. Un push direct, sans PR, est donc vérifié.
- **Quand la PR a pu sauter un job**, par exemple `test-db` sur une PR qui ne touche que le web, la CI du commit précédent doit aussi être verte. Après une CI rouge ou annulée, tout rejoue jusqu'au premier vert.
- **Le journal du périmètre dit pourquoi**, par exemple « Contrôle complet : le contrôle « test-db » est rouge sur la PR #12 ».
- **`ci.apresFusionDevelop` vaut `comparer`, par défaut, ou `tout`.** La valeur `rien` disparaît, et `check:ci` la refuse. `check:ci` refuse aussi une CI qu'un push sur l'une des trois branches ne lance pas.
- **Le formulaire de la CI** propose ces deux valeurs. La session ne lit plus la protection de `develop` avant de le poser.

### Ce qu'un projet fait pour en profiter

- Reposer dans la même PR le fichier de CI (`.github/workflows/ci.yml` ou `.circleci/config.yml`, en reportant ce qui est propre au projet), `scripts/ci/perimetre.mjs`, `scripts/ci/comparer-fusion.mjs`, `scripts/verify/ci.mjs`, leurs bancs, et `.claude/rules/perimetre-ci.md`.
- Dans `.claude/chaine.json`, remplacer `"apresFusionDevelop": "rien"` par `"comparer"`, et reprendre la description de la clé `ci` du `$comment` du gabarit. Un projet à `tout` garde sa valeur et son ADR.
- Reporter les points 2, 4, 7 et 11, la table et les conséquences dans son ADR « CI sur CircleCI ou GitHub Actions ».
- **Sous CircleCI**, avant de reposer la config : ajouter le droit _Commit statuses: read_ au jeton du contexte `<dépôt>-github-lecture`, qui a déjà _Pull requests: read_ et _Contents: read_. Sans lui, tout rejoue après chaque fusion. `docs/agents/chaine-admin.md` dit la limite de ce jeton quand CodeQL ou Aikido est exigé.
- **Sous GitHub Actions**, aucun jeton à créer.
- La première fusion après la repose peut tout rejouer : le commit précédent n'a pas encore de contrôle de push.

## 10.7.0 — 2026-12-28

Spec `docs/issues/paquet-des-skills/`, ticket 5 (`A-29`).

### Ce qui change

- **Le paquet `@maj-agency/skills` peut s'installer dans un dossier à part**, que nomme la clé facultative `paquet.dossier` de `.claude/chaine.json`. Un hébergement qui installe les dépendances du projet n'a alors pas besoin du jeton de lecture. Sans la clé, rien ne change.
- **La repose du skill `tickets`** dit comment monter la CLI Anchorpost quand plusieurs `package.json` la déclarent, et quoi faire sans commande `check:tickets`.

### Ce qu'un projet fait pour en profiter

- Reposer `tickets`, `revue-de-ticket`, `sujet` et `fusionner`. Les poser ensemble : `tickets.mjs` et `depot-jouet.mjs` importent le nouveau `scripts/docs/paquet-des-skills.mjs`.
- Pour installer le paquet à part : skill `tickets`, « Le paquet dans un dossier à part ».

## 10.6.2 — 2026-12-27

Spec `docs/issues/paquet-des-skills/`, ticket 4 (`A-28`) : des en-têtes de règle valides en YAML étaient refusés. Avec elle, la version 0.1.2 du paquet `@maj-agency/skills`.

### Ce qui change

- **Le contrôle des tickets et le calcul de la double relecture lisent quatre écritures de plus** dans l'en-tête d'une règle : un texte qui commence par `«`, `—` ou `§`, une clé entre guillemets, une liste en ligne dans un mappage en ligne, un texte sous sa clé ou qui continue sur les lignes suivantes.
- **Le contrôle des tickets nomme toutes les règles illisibles** avant de refuser, au lieu de la première seule. Il refuse aussi au mode `observe`.
- **`maj-preuves` (0.1.2) ne s'arrête plus à la première règle illisible** au mode `observe` : il les nomme toutes et compte les autres. Au mode `enforce`, il refuse toujours.
- **`maj-preuves` (0.1.2) compte les règles dont le numéro commence par zéro**, par exemple `RULE_NORD_LIC-05`. Avant, elles manquaient sans message : le nombre de cas non prouvés peut monter.

### Ce qu'un projet fait pour en profiter

- Passer le paquet à 0.1.2 : `pnpm update -r @maj-agency/skills`.
- Reposer `scripts/chaine/double-relecture.mjs` (`/maj-skills:fusionner poser`) et `scripts/verify/tickets.mjs` (`/maj-skills:tickets poser`).

## 10.6.1 — 2026-12-27

Spec `docs/issues/strategie-de-ci/`, ticket 6 : `analyse-ci` ne compte plus comme une CI complète un run que la CI a refusé.

### Ce qui change

- **Un run dont un job n'a jamais démarré n'est plus un run complet**, par exemple quand les crédits de CircleCI sont épuisés. Avant, il comptait comme une CI complète en échec, d'une durée nulle : l'attente était trop basse et le taux d'échec trop haut.
- **La sortie signale ces runs** par une ligne « Refusés sans démarrer », car ils n'ont pas vérifié leurs PR.

### Ce qu'un projet fait pour en profiter

- Rien à reposer. Rejouer `lecture` sur un dépôt sous CircleCI déjà mesuré : ses chiffres peuvent changer.

## 10.6.0 — 2026-12-27

Spec `docs/issues/strategie-de-ci/`, ticket 6 (`A-17`, `A-27`) : un skill mesure la CI d'un dépôt et propose des réglages.

### Ce qui change

- **Un skill neuf, `analyse-ci`.** Son script lit GitHub en lecture seule, sous GitHub Actions ou CircleCI. `lecture` rend l'attente d'une CI complète, le nombre de CI complètes par PR et le taux d'échec par contrôle, puis les compare aux seuils. `complete` ajoute les mesures d'une analyse complète. Le skill ne change aucun réglage : il soumet ses propositions au produit, une à la fois.
- **L'architecte joue `lecture` à chaque session** (skill `architecte`, § 1) et écrit les trois indicateurs dans son premier compte rendu.
- **La pose de la chaîne** renvoie à ce skill pour un dépôt qui a déjà une CI.
- **Une clé facultative du contrat, `analyseCi.seuils`**, donne à un projet ses propres seuils.

### Ce qu'un projet fait pour en profiter

- Rien à reposer : le script se lance depuis le plugin.
- Vérifier quel workflow part sur une PR, et le donner par `--workflow` si ce n'est pas `.github/workflows/ci.yml`.
- Ne pas écrire `analyseCi.seuils` d'avance : le produit fixe un seuil propre au projet après une analyse complète.
- Pour citer le skill dans la documentation du projet : reprendre `scripts/verify/references-agent-integrees.json` (skill `socle-monorepo`).

## 10.5.0 — 2026-12-27

Spec `docs/issues/strategie-de-ci/`, ticket 5 : la pose demande les réglages de CI par un formulaire.

### Ce qui change

- **La pose pose les réglages de CI dans un formulaire** (outil `AskUserQuestion`), après les trois autres questions, qui restent en texte. La personne garde tous les réglages recommandés ou les choisit un par un, et choisit la CI dans le même formulaire. GitHub Actions est la CI recommandée, CircleCI reste proposé. Sans l'outil, les mêmes questions se posent en texte. Les textes sont dans `references/formulaire-ci.json` du skill `socle-chaine-de-production`.
- **La session lit la protection de `develop` avant le formulaire.** Si `develop` n'exige pas une branche à jour, la CI rejoue après chaque fusion (`apresFusionDevelop` à `tout`), et le formulaire le dit.
- **Un réglage différent du défaut reçoit son ADR**, depuis le gabarit neuf `ADR_ALL_ARC-N-ecart-de-ci.md`.
- **La repose des réglages de CI** est une section du skill `architecte` (§ 8). Le formulaire y nomme la CI en place et ne la change pas.

### Ce qu'un projet fait pour en profiter

- Rien à reposer. Un projet sous CircleCI garde sa CI. Pour revoir ses réglages, le demander à l'architecte du projet.

## 10.4.2 — 2026-12-26

Spec `docs/issues/strategie-de-ci/`, ticket 9 (`A-25`) : le pré-contrôle ne se bloque plus quand son entrée standard est ouverte et n'envoie rien.

### Ce qui change

- **`pre-controle.sh` ne lit plus son entrée standard.** Avant, dans une session cloud, lancé au premier plan, il attendait sans fin.
- **`regime_de_la_pr` (`github.sh`) ne lit plus l'entrée standard de son appelant.** `passer.sh`, `renvoyer.sh` et `sujet.sh` utilisent aussi cette fonction.

### Ce qu'un projet fait pour en profiter

- Reprendre du plugin `scripts/chaine/github.sh` et `scripts/chaine/pre-controle.sh` (skill `fusionner`, « poser »).
- Une session qui joue le pré-contrôle du plugin installé finit, même avant cette repose.

## 10.4.1 — 2026-12-26

Spec `docs/issues/strategie-de-ci/`, ticket 7 (`A-22`) : la veille du capitaine voit une PR validée qui est encore en brouillon, et un ordre de fusion reste valable avec plusieurs lignes vides.

### Ce qui change

- **`veille.sh` relance la boucle quand une PR devient « brouillon validé »**, vers `develop` ou vers un sujet, ou quand elle est à regrouper dans le sujet de son ticket (« vers sujet/<nom> »). Avant, cette PR attendait un autre changement de la file, ou la veille suivante.
- **Un brouillon que la boucle n'a pas pu mettre à jour a un second essai, et un seul par veille** (skill `fusionner`, « Boucle »).
- **Un brouillon validé qui attend son tour dans son sujet est suivi** comme une sous-PR prête : la boucle repart quand la PR qu'il attend change d'état ou quitte la file.
- **Dans un dépôt sans la chaîne, une ou plusieurs lignes vides séparent la ligne d'ordre du pied de page** (`architecte/references/lancement.md`). Le commentaire de mise à jour du capitaine suit la même règle.

### Ce qu'un projet fait pour en profiter

- Reposer les scripts du skill `fusionner` (« poser »), puis copier de nouveau `veille.sh` et relancer la veille du capitaine : une veille en cours garde l'ancienne version.
- Pour l'architecte de `skills` : relancer le capitaine avec la procédure à jour.

## 10.4.0 — 2026-12-26

Spec `docs/issues/strategie-de-ci/`, ticket 4 : la CI des projets ne joue que ce que le diff peut faire échouer, et ses réglages ont un seul endroit.

### Ce qui change

- **La clé `ci` de `.claude/chaine.json`** porte les réglages de la CI et du hook pre-push (`A-14`, `A-20`). Le `$comment` du gabarit décrit chaque réglage. Sans la clé, les valeurs du gabarit s'appliquent.
- **`test-db` suit le diff sur une PR vers `develop`**, comme sur une PR vers un sujet. Vers `main` ou `staging`, tout joue. La couverture du diff (`socle-tests`), qui joue dans `test-db`, joue dans `qualite` quand une PR vers `develop` saute `test-db`.
- **Un push sur `develop` ne lance plus la CI**, sous CircleCI comme sous GitHub Actions. La mutation planifiée tourne toujours.
- **La branche `staging`** est reconnue comme `main`.
- **Un contrôle neuf, `check:ci`** (`scripts/verify/ci.mjs`) : il refuse une valeur inconnue, un écart sans ADR, et une CI ou un hook pre-push qui ne font pas ce que dit la clé (`A-15`).
- **`changer-de-ci`** conserve la clé, écrit les déclencheurs qu'elle demande et signale les découpages à reporter.
- **La recette de l'administrateur** demande que `main` et `staging` n'exigent pas une branche à jour (`A-4`), que la production ne déploie qu'un commit de `main` dont la CI est verte, et qu'Aikido soit actif sur le dépôt (`A-9`).

### Ce qu'un projet fait pour en profiter

- **D'abord, vérifier la règle de `develop`** : `gh api repos/{owner}/{repo}/rules/branches/develop --jq '.[] | select(.type == "required_status_checks") | .parameters.strict_required_status_checks_policy'` rend `true`. Sinon, cocher « Require branches to be up to date before merging » avant de reposer la CI, ou écrire `"apresFusionDevelop": "tout"` avec son ADR dans `ci.ecarts`.
- Ajouter la clé `ci` du gabarit à `.claude/chaine.json`.
- Reposer dans la même PR le fichier de CI, `scripts/ci/perimetre.mjs` et son banc, `scripts/verify/ci.mjs` et son banc, `.husky/pre-push` (en reportant les contrôles que d'autres skills y ont ajoutés) et `.claude/rules/perimetre-ci.md`.
- Avec `socle-tests` : reposer aussi le fragment `qualite-apres.yml` de sa CI. `check:ci` est rouge sans lui.
- Ajouter le script `check:ci` à `package.json`, son étape à `scripts/check.mjs` après `check:perimetre`, et sa déclaration `"lit": ["docs/adr/"]` à `scripts/chemins-documentation.json`.
- Reporter le point 11 dans son ADR « CI sur CircleCI ou GitHub Actions », et jouer les cases modifiées de `docs/agents/chaine-admin.md`.
- Sous CircleCI, ouvrir en brouillon la PR de `develop` vers `main`, puis la sortir du brouillon : ce geste lance sa CI.

## 10.3.1 — 2026-12-26

Spec `docs/issues/documenter/`, ticket 4 : le contrôle des redites accepte une suite d'identifiants, et le gabarit de règle ne fait plus recopier la même phrase dans chaque règle.

### Ce qui change

- **Le contrôle `documentation` accepte un passage fait uniquement d'identifiants entiers** (`RULE_NORD_LIC-1, RULE_NORD_LIC-2, RULE_NORD_LIC-3`), avec leurs cas (`#licence-expiree`) et leurs tickets (`SPEC_ALL_SOC-1.02`). Trois identifiants de suite comptaient pour douze mots, et le contrôle les refusait. Un passage qui contient un seul mot d'énoncé reste jugé, comme une suite de formes abrégées (`FIN-03`).
- **Le gabarit de règle (`regle.md`, skill `tickets`) perd son dernier paragraphe**, sur l'étiquette des tests et la réalisation. Chaque règle le recopiait, et le contrôle le comptait comme une redite. Un commentaire du gabarit renvoie à `.claude/rules/tests.md` et à `docs/methode/decisions.md`, qui portent déjà ces deux consignes.

### Ce qu'un projet fait pour en profiter

- Reposer le contrôle (skill `documenter`, « Poser dans un dépôt », point 3) et le gabarit `docs/agents/gabarits/regle.md` (skill `tickets`).
- Jouer `node scripts/verify/documentation.mjs --elaguer` : la dette baisse des redites gelées qui n'étaient que des suites d'identifiants.
- Retirer ce paragraphe des règles déjà écrites, dans une PR à part.
- Reporter dans sa fiche `.claude/rules/documentation.md`, sous « Ce qui la fait tenir », l'exception des identifiants entiers.

## 10.3.0 — 2026-12-26

Spec `docs/issues/strategie-de-ci/`, ticket 3 : une seule règle pour le brouillon, et des prompts qui ne contredisent pas les skills.

### Ce qui change

- **Une PR reste en brouillon jusqu'à ce que le capitaine l'en sorte.** `sujet.sh demarrer`, les skills `revue-de-ticket`, `passe-de-forme`, `architecte` et `socle-chaine-de-production` disaient encore le contraire (`A-11`). Le repli « fermer la PR et la rouvrir hors brouillon » disparaît (`A-12`).
- **Le capitaine met la branche à jour avant de sortir la PR du brouillon** (skill `fusionner`, « Les brouillons validés » ; `A-3`). La CI complète vérifie ainsi le code qui sera fusionné. La boucle lit sur GitHub si la base exige une branche à jour. Un conflit renvoie la PR à sa session ; tout autre échec s'écrit `BROUILLON NON MIS À JOUR` au journal.
- **`sujet.sh relancer --brouillon <pr>`** est la commande de cette mise à jour.
- **Les hooks d'agent laissent passer deux mutations GraphQL**, `markPullRequestReadyForReview` et `convertPullRequestToDraft`, une par requête, écrites en clair (`A-13`).
- **Un écart avec un skill** s'écrit dans le prompt de lancement comme un écart, avec sa raison et l'accord du responsable du produit (`architecte/references/lancement.md`). La session lancée signale une consigne contraire avant de l'appliquer (`chaine-de-production.md` § 5).

### Ce qu'un projet fait pour en profiter

- Reposer ensemble les scripts de la chaîne (`scripts/chaine/`) : `boucle.sh` appelle une option neuve de `sujet.sh` et une fonction neuve de `github.sh`.
- Reposer `scripts/agent/regles.mjs` et son banc, selon la consigne « Un fichier que les gardes chargent s'écrit d'un seul coup » de `chaine-de-production.md` § 5.
- Reposer `docs/agents/chaine-de-production.md` et `scripts/ci/perimetre.mjs`, dont seuls les commentaires changent.
- Reporter dans ses ADR « chaîne de production » et « CI sur CircleCI ou GitHub Actions » les passages modifiés sur la sortie du brouillon.
- Relancer la veille du capitaine, avec le filtre du `Monitor` du skill `fusionner`.

## 10.2.0 — 2026-12-26

Spec `docs/issues/strategie-de-ci/`, ticket 1 : dans un dépôt sans la chaîne, le capitaine met la PR à jour et la sort du brouillon.

### Ce qui change

- **La procédure du capitaine d'un dépôt sans la chaîne** (skill `architecte`, `references/lancement.md`) traite aussi les PR en brouillon. Quand la règle de protection exige une branche à jour, le capitaine met la PR à jour, l'écrit dans un commentaire, puis la sort du brouillon. Le renvoi « en retard » disparaît.
- **L'ordre de fusion reste valable** après une mise à jour faite par le capitaine. Tout autre commit l'annule, comme avant.
- **Le contrôle `bancs` d'un brouillon ne compte pas** : le capitaine attend celui de la CI complète.
- **L'architecte**, dans un dépôt sans la chaîne, ouvre sa PR en brouillon et ne la sort plus (skill `architecte`, § 7).
- Dans le dépôt `skills` seulement : `bancs` est vert sur un brouillon, la sortie du brouillon lance la CI, et le job `poses` se joue sur deux machines.

### Ce qu'un projet fait pour en profiter

- Un projet qui a la chaîne : rien. Son capitaine suit le skill `fusionner`, qui ne change pas.
- Un dépôt sans la chaîne : relancer son capitaine avec la nouvelle procédure. Elle nomme les contrôles `bancs` et `perimetre` du dépôt `skills` ; un autre dépôt y met les siens.

## 10.1.1 — 2026-12-26

Spec `docs/issues/cli-sur-la-grille-commune/`, ticket 1 : deux phrases du skill `tickets` disaient que la grille des niveaux de preuve reprend les valeurs de la CLI Anchorpost.

### Ce qui change

- **La grille commune du paquet `@maj-agency/skills` est la source** (`A-13`). Le skill `tickets` et la description de ses références (`CONTENU.md`) ne disent plus que ses valeurs viennent de la CLI Anchorpost.

### Ce qu'un projet fait pour en profiter

Rien à reposer.

## 10.1.0 — 2026-12-26

Spec `docs/issues/frontieres-par-le-lint/`, ticket 2 : le lint du socle backend contrôle les imports de la couche infrastructure.

### Ce qui change

- **Un adaptateur d'entrée n'accède pas à la base** (skill `socle-nest-hexagonal`, `apps/api/eslint.rules.mjs`). Dans `infrastructure/<module>/`, le lint refuse à un contrôleur, un webhook ou une tâche planifiée l'import de Kysely, de `src/db/` et d'un port de repository.
- **Seul un `*.module.ts` importe un adaptateur concret**, ou un autre adaptateur. Une quatrième liste en tête du fichier, `ADAPTATEURS_CONCRETS`, nomme leurs dossiers : `infrastructure/providers/` dans le gabarit.
- **Le gabarit `apps/api/CLAUDE.md`** énonce l'interdiction faite aux adaptateurs d'entrée, et le critère S1 dit ce que la revue juge encore.
- Le banc `scripts/frontieres-entre-modules.test.mjs` vérifie les imports refusés, les imports permis et la section que cite chaque message.

### Ce qu'un projet fait pour en profiter

Un projet déjà posé le fait par son propre ticket, après celui de la 9.71.0 :

- Adapter d'abord `ADAPTATEURS_CONCRETS` à son arbre. Un projet qui range ses repositories dans le dossier de leur module y ajoute `infrastructure/*/**/*.repository{,.spec}.ts`, et le motif de ses autres adaptateurs.
- Reprendre du gabarit `eslint.rules.mjs` la liste, les constantes, le bloc des adaptateurs d'entrée et le bloc « Entre deux modules ».
- Reporter les passages de `apps/api/CLAUDE.md` (« Golden rule », « Infrastructure », « Contract boundaries ») et la fin du critère S1 dans `docs/agents/criteres-revue.md`.

## 10.0.0 — 2026-12-23

Spec `docs/issues/paquet-des-skills/`, ticket 3, deuxième PR : le calcul des preuves des cas quitte les projets et vient du paquet privé `@maj-agency/skills`. **Version majeure** : le skill `tickets` ne pose plus `preuves-cas.mjs` ni la grille, et exige ce paquet.

### Ce qui change

- **`preuves-cas.mjs` et sa grille ne sont plus dans le plugin** (décision `A-9`). Leur calcul est celui du paquet, avec les mêmes sorties. La commande est `maj-preuves` : `check:tickets` joue `maj-preuves --controle`, et le découpage joue `pnpm exec maj-preuves --exigences <ticket>`.
- **La grille commune vient du paquet** (décision `A-8`). Un projet ne conserve dans `scripts/verify/preuves-grille.json` que ses `cheminsDuProjet` ; la commande `--reposer-grille` disparaît.
- **`tickets.mjs` et `contexte-ticket.mjs` utilisent le paquet installé.** Sans lui, au pivot 3, ils le disent avec la commande d'installation, et leur sortie ne change pas. Hors du pivot 3, ils ne disent rien et ne lisent plus la grille.
- **`sujet.sh carte` lie le `node_modules` du dépôt** dans le worktree où il joue le gate `tickets`, pour que le gate y trouve le paquet.

### Ce qu'un projet fait pour en profiter

- D'abord l'accès au registre : la case « Lire les paquets privés de l'organisation » de `docs/agents/chaine-admin.md` (note 9.72.0).
- Puis la section « Reposer un projet déjà posé » du skill `tickets`, dans son ordre : une PR pour le registre, puis une seule PR pour le calcul. Un projet qui repose les scripts sans installer le paquet a un `check:tickets` rouge.
- Un projet qui ne repose pas garde sa copie et reste vert.

## 9.72.0 — 2026-12-23

Spec `docs/issues/paquet-des-skills/`, ticket 3, première PR : un projet lit les paquets privés de l'organisation (`@maj-agency/skills`, `@maj-agency/anchorpost`) à chaque endroit où `pnpm install` tourne.

### Ce qui change

- **La recette du registre est écrite à un seul endroit** : la case « Lire les paquets privés de l'organisation » de `docs/agents/chaine-admin.md` (gabarit du skill `socle-chaine-de-production`). Elle couvre l'accès du dépôt, la CI, la session cloud, le poste et le déploiement, et dit ce qui n'a jamais été vérifié (décisions `A-11` et `A-12`).
- **Les gabarits de CI lisent le registre privé.** Sous GitHub Actions, `ci.yml`, `pr-titre.yml` et `mutation.yml` donnent le jeton du run à la seule étape `pnpm install`. Sous CircleCI, chaque job qui installe porte un second contexte, `<dépôt>-paquets-lecture`.
- **Le skill `anchorpost` installe la CLI à `^2.0.4`, privée, sur GitHub Packages.** Il disait la CLI publique sur npmjs.com et faisait retirer la ligne du registre : c'était faux depuis la 2.0.4.

### Ce qu'un projet fait pour en profiter

- Un projet déjà posé n'a rien à faire pour rester vert.
- Pour installer un paquet privé : jouer la case « Lire les paquets privés de l'organisation », reprise du gabarit, puis reposer la CI. **Sous CircleCI, créer le contexte `<dépôt>-paquets-lecture` avant de reposer `.circleci/config.yml`.**
- **Un projet dont la CLI Anchorpost vient de npmjs.com** la met à jour dans la PR qui ajoute la ligne du scope à `.npmrc` (skill `anchorpost`, étape 1, point 2 ; « Passer au pivot 3 », point 1, pour une CLI en 1.x). Sans cette mise à jour, `pnpm install --frozen-lockfile` échoue.

## 9.71.0 — 2026-12-23

Spec `docs/issues/frontieres-par-le-lint/`, ticket 1 : le lint du socle backend contrôle les imports entre modules, que seule la revue jugeait depuis la 9.63.0.

### Ce qui change

- **`pnpm lint` refuse un import interdit entre deux modules** (skill `socle-nest-hexagonal`, `apps/api/eslint.rules.mjs`, `eslint-plugin-boundaries` avec `eslint-import-resolver-typescript`). Le message cite le point « MUST — between modules » du gabarit `apps/api/CLAUDE.md`. Un alias et un chemin relatif sont jugés de la même façon.
- **Aucun module n'est nommé dans la configuration** : un module nouveau est contrôlé dès son premier fichier. Trois listes en tête du fichier portent ce qu'un projet adapte : les dossiers qui ne sont pas des modules, les cibles permises et leurs exceptions.
- **Le gabarit `apps/api/CLAUDE.md` nomme les dossiers permis** : il ajoute les événements de domaine (`events/`), place sous `models/` une fonction pure partagée, et compte `infrastructure/shared/` parmi les dossiers qui ne sont pas des modules. Un port de repository s'y nomme `<entity>.repository.ts`.
- **Le critère S1** garde ce que le lint ne voit pas : un provider déclaré pour un autre module, et une liste assouplie sans ADR.
- Un banc nouveau, `scripts/frontieres-entre-modules.test.mjs`, pose le squelette et compare les imports refusés à ceux attendus, depuis la racine et depuis `apps/api`.

### Ce qu'un projet fait pour en profiter

Un projet déjà posé le fait par son propre ticket :

- Ajouter `eslint-plugin-boundaries` et `eslint-import-resolver-typescript` aux `devDependencies` de `apps/api/package.json`.
- Reprendre du gabarit `eslint.rules.mjs` les imports et les listes en tête du fichier, et le bloc « Entre deux modules ».
- Adapter les trois listes à son arbre et à ses ADR, et renommer ses ports de repository en `<entity>.repository.ts`.
- Reporter le point « MUST — between modules » de `apps/api/CLAUDE.md` et la fin du critère S1 dans `docs/agents/criteres-revue.md`.

## 9.70.0 — 2026-12-22

Spec `docs/issues/fiche-et-structure/`, ticket 1 : le contrôle `documentation` tient la fiche de documentation à la structure du dépôt.

### Ce qui change

- **Un endroit que la fiche nomme et qui a été déplacé est refusé** (décision `A-1`). Un dossier ou un fichier de la colonne « Son seul endroit » de la table, ou de la ligne « Fichiers de règle », absent de l'arbre et que l'historique du clone montre déplacé (le commit qui en a retiré le dernier fichier en a renommé un ailleurs), fait échouer le contrôle, avec le commit et la destination : la fiche se corrige dans la PR qui change la structure. Un endroit qui n'a jamais existé, ou vidé sans être déplacé, passe ; un déplacement plus ancien que la fenêtre d'un clone superficiel n'est pas vu.
- **Un document hors de la fiche est refusé** (décision `A-2`). Tout fichier `.md` suivi que les `paths:` de la fiche ne couvrent pas fait échouer le contrôle, sauf s'il est écarté par la nouvelle ligne « Hors de la fiche : » (motifs entre accents graves, ou « aucun »).
- **Le gabarit de fiche** porte la ligne « Hors de la fiche » et rappelle que les `paths:` couvrent la fiche elle-même ; la fiche posée par `socle-monorepo` couvre `apps/*/docs/**`, où les socles de service posent leurs guides.

### Ce qu'un projet fait pour en profiter

- Reposer `scripts/verify/documentation.mjs`, `documentation-regles.mjs` et `documentation.test.mjs` (skill `documenter`, `references/scripts/verify/`).
- Jouer `node scripts/verify/documentation.mjs`, puis compléter sa fiche dans la même PR : chaque document qu'il dit hors de la fiche entre dans les `paths:` (et dans la table) ou dans une ligne « Hors de la fiche : » ; chaque endroit disparu se corrige dans la table.

## 9.69.0 — 2026-12-22

Spec `docs/issues/couts-dossier/` : le suivi des coûts quitte les cartes pour un dossier `docs/couts/`.

### Ce qui change

- **Un fichier de coûts par chantier et par programme**, `docs/couts/<nom>.md`, au gabarit `couts.md` : une ligne par session, avec son libellé, son rôle, son ticket, ses tokens et son coût. Le conducteur écrit dans celui de son chantier, l'architecte dans celui du programme. La carte n'a plus de section « Coût » : la ligne `Coûts:` de sa fiche nomme le fichier.
- **L'index `docs/couts/index.md`** remplace le registre `docs/agents/couts.md`. `couts.mjs` le génère et ne demande à git que `docs/couts/` : la liste entière de `docs/` dépassait 1 Mio dans un dépôt réel et arrêtait le script. L'index compte aussi les sessions des programmes, que l'ancien registre ne lisait pas.
- **Le gate `tickets` contrôle les coûts** : la forme de chaque fichier, la ligne `Coûts:` de la carte dès `4-vague-1`, les plafonds, et une section « Coût » restée dans une carte. `couts.mjs --verify` refuse un index périmé.
- **`sujet.sh carte <nom>` pousse aussi le fichier de coûts du sujet**, un commit par fichier.
- **Une clé de transition**, `"couts": { "transition": true }` dans `.claude/chaine.json` : l'index et le gate lisent alors encore la section « Coût » des cartes.
- **Un script de reprise**, `migrer-couts.mjs` : il déplace les sections des cartes et n'écrit rien si le total diffère avant et après.

### Ce qu'un projet fait pour en profiter

- Suivre « Reprendre les coûts d'un dépôt existant » du skill `tickets`, dans une seule PR : reposer les scripts et les gabarits de `tickets`, et `sujet.sh` ; ajouter la clé de transition si un chantier est en cours ; jouer `migrer-couts.mjs` à blanc, puis avec `--appliquer`.
- Reposer aussi `docs/agents/chaine-de-production.md`, et reporter dans la fiche `.claude/rules/documentation.md` la ligne sur le coût d'une session.
- Un projet qui repose le gate sans jouer la reprise voit `check:tickets` refuser chaque carte qui porte des coûts : le message nomme le script.
- Le modèle de chaque session n'est pas repris : l'historique des cartes le garde.

## 9.68.0 — 2026-12-22

Spec `docs/issues/hooks-git-absents/`, ticket 1 : une session ne pousse plus sans les hooks git du projet.

### Ce qui change

- **Le démarrage réinstalle les hooks git absents.** Husky pose `core.hooksPath` et le dossier `.husky/_` par `pnpm install` (script `prepare`). Un `node_modules` déjà là, une installation sans scripts ou un dossier effacé laissaient la session sans hook, et git ne le disait pas. Le hook de démarrage a une étape `hooks-git` : quand le dépôt versionne `.husky/` et que les hooks ne sont pas actifs, il lance `pnpm exec husky` et le dit en une ligne.
- **La garde de commandes refuse `git push` sans hooks actifs.** Sa raison nomme le dossier manquant et dit de lancer `pnpm exec husky`, puis de repousser. Quand l'état des hooks ne se lit pas, le push est refusé aussi : un push dont git ne sait pas lire les hooks n'est pas contrôlé.

### Ce qu'un projet fait pour en profiter

- Reposer `scripts/agent/` (`demarrage.mjs`, `garde-commandes.mjs`, `regles.mjs`, `entree.mjs`) : la correction est dans ces fichiers, un projet déjà posé ne la reçoit pas sans repose.

## 9.67.0 — 2026-12-22

Spec `docs/issues/documentation-seule/`, ticket 3 : le skill `documentation-seule` dit comment reposer le mode dans un dépôt existant, et la procédure est essayée sur un dépôt réel.

### Ce qui change

- **Une section « Reposer dans un dépôt existant »** dans le skill `documentation-seule`. Elle donne sept étapes : reprendre les pièces, poser la fiche, reporter l'ancienne liste, scinder `check:tickets`, déclarer chaque étape du dépôt, dire ce que lit chaque gate de brique, prouver le résultat par une PR qui ne touche qu'un ticket. Elle dit aussi quoi faire quand le dépôt n'a pas le périmètre de la CI, et quand sa commande de contrôle n'est pas le `check.mjs` du socle : le dépôt garde son système, reçoit la fiche, et un ticket du dépôt note les écarts à la spec.
- **L'essai réel** : la procédure a été jouée sur un dépôt du socle posé avant le mode. Une PR qui ne modifie qu'un ticket y joue `check:contexte` et `check:tickets` au pre-push et en CI, et le job `test-db` s'arrête avec un statut vert. Les journaux sont dans la PR de ce ticket.

### Ce qu'un projet fait pour en profiter

- Un projet posé avant le mode suit la section « Reposer dans un dépôt existant » du skill `documentation-seule`. Sans repose, rien ne change chez lui.

## 9.66.0 — 2026-12-21

Spec `docs/issues/relecture-suspendue-par-defaut/`, ticket 1 : un projet neuf démarre avec la relecture indépendante suspendue.

### Ce qui change

- **Le gabarit du contrat porte `"relecture": { "mode": "suspendue" }`** (décision `A-1`). Un projet posé par `socle-chaine-de-production` démarre sans Relecteur : la session qui livre pose elle-même `à-fusionner` après sa revue de ticket, ses tests et `pnpm check`, et le capitaine fusionne sans verdict. L'activer est la PR d'une ligne de `chaine-de-production.md`, « L'interrupteur de la relecture ».
- **Une sous-clé `mode` absente vaut toujours `active`** (`A-2`) : aucun script ne change.
- Le fragment de `CLAUDE.md`, `chaine-de-production.md`, l'ADR de la relecture indépendante, le `SKILL.md` et le `CONTENU.md` du socle le disent (`A-3`).

### Ce qu'un projet fait pour en profiter

Rien. Un projet déjà posé garde son contrat : son `mode` reste ce qu'il est. Pour suspendre sa relecture, il joue la bascule de `chaine-de-production.md`.

## 9.65.0 — 2026-12-21

Ticket 133 de `gouverner-nos-boucles` : la garde de commandes refuse un texte envoyé par un tube à un shell.

### Ce qui change

- **Garde de commandes** (`regles.mjs`, `decisionCommande`) : une commande dont un tube alimente un shell qui lit son programme sur l'entrée standard est refusée, quel que soit le texte envoyé. Exemples : `echo <base64> | base64 -d | bash`, `printf '…\x66…' | sh`. Le shell est reconnu par son nom, son chemin (`/bin/bash`) ou derrière `env`, `command`, `exec`, `timeout` ou `busybox`. Il lit l'entrée standard quand il reçoit `-s`, ou ni script ni chaîne `-c`. Le tube compte où qu'il soit : dans une substitution, une chaîne `bash -c`, un `eval`, ou une substitution de processus `>(sh)`. Avant, ces commandes passaient : le ticket 132 ne refusait que le texte écrit dans un fichier puis lancé. `echo x | grep x`, `cat entree.txt | bash scripts/test.sh` et `echo x | bash -c 'wc -l'` restent acceptés. Aucun refus existant ne tombe, et aucune raison de refus existante ne change.

### Ce qu'un projet fait pour en profiter

- Reposer `scripts/agent/regles.mjs` depuis `socle-chaine-de-production`.

## 9.64.0 — 2026-12-21

Spec `docs/issues/definitions-d-agents/`, ticket 7 : le capitaine d'un dépôt sans la chaîne ne lit que la dernière exécution de chaque contrôle.

### Ce qui change

- **Un contrôle relancé ne renvoie plus la PR à tort** (décision `P-3`). Quand une session modifie le titre ou le corps d'une PR juste après un push, le workflow `attribution` repart et annule l'exécution en cours : le sommet porte deux check-runs du même nom, l'un `cancelled`, l'autre `success`. Le capitaine sans la chaîne lisait les deux et comptait le `cancelled` comme rouge. Il regroupe maintenant les check-runs du sommet par `name` et ne garde que celui dont l'`id` est le plus grand. Le capitaine de la chaîne complète le faisait déjà.

### Ce qu'un projet fait pour en profiter

- Relancer le capitaine d'un dépôt sans la chaîne : un capitaine déjà lancé garde l'ancienne procédure jusqu'à sa relance.

## 9.63.0 — 2026-12-21

Retour d'un audit des imports entre modules dans le premier projet : 69 fichiers importaient une classe concrète d'un autre module, et aucun critère de revue ne le relevait.

### Ce qui change

- **Le critère S1 de la revue adversariale juge les imports entre modules** (`criteres-socle.md`). D'un autre module, un fichier n'importe que ce que permet la liste du `apps/api/CLAUDE.md` du projet, jamais une classe concrète ; un module ne déclare pas le provider d'un autre module. Le relecteur résout un chemin relatif avant de juger : `../autre/…` franchit un module comme un alias.
- **Le gabarit `apps/api/CLAUDE.md` du socle backend dit ce qu'est un module et ce qu'il peut importer d'un autre** (§ « Golden rule — dependency direction »). Chaque module fournit aux autres les interfaces dont ils ont besoin : des ports qu'il exporte par jeton depuis son module Nest. Un autre module utilise ces ports, les types de domaine qu'ils portent et le module Nest, jamais une classe concrète ni le port de repository d'un autre module. Un projet qui permet davantage, par exemple le port de repository d'un autre module, l'écrit dans une ADR et dans cette liste, et la revue juge contre elle. La décision « inter-module communication via exposed port only » renvoie à cette liste. `ARCHITECTURE_GUIDELINES.md` montre les trois erreurs fréquentes : un cas d'usage qui dépend de la classe d'un service d'un autre module, un module qui déclare l'adaptateur d'un autre, un cas d'usage qui utilise le port de repository d'un autre module.
- **Les gabarits ne citent plus `eslint-plugin-boundaries`**, que le socle n'installe pas : `apps/api/CLAUDE.md`, `ARCHITECTURE_GUIDELINES.md` et `pare-feu-ci.md` disent ce que `no-restricted-imports` contrôle, et ce que la revue juge.
- **Le critère A4 de la relecture du ticket seul suit le régime du dépôt** (`criteres-ticket-seul.md`). En régime 7, il demande `Label: contre-revue`, comme le gate `tickets`, et plus une ligne `Sensibles:` que ce régime n'exige pas. Dans le premier projet, il avait rendu un faux bloquant.

### Ce qu'un projet fait pour en profiter

- Reporter dans `docs/agents/criteres-revue.md` la fin du critère S1, depuis `skills/chaine/revue-adversariale/references/criteres-socle.md`.
- Reporter dans `apps/api/CLAUDE.md` le point « MUST — between modules » et la nouvelle décision « inter-module communication ». Un projet dont un module utilise le port de repository d'un autre choisit : ajouter au module qui possède les données un port exporté pour les autres, ou écrire une ADR qui le permet et compléter la liste du point « MUST — between modules ». Puis corriger les phrases qui citent `eslint-plugin-boundaries` dans `apps/api/CLAUDE.md`, `apps/api/docs/ARCHITECTURE_GUIDELINES.md` et `docs/methode/pare-feu-ci.md`, sauf si le projet l'a installé.
- Rien à poser pour A4 : le skill `revue-de-ticket` lit ses critères dans le plugin.

## 9.62.0 — 2026-12-19

Spec `docs/issues/defauts-capitaine-precontrole/`, tickets 1 à 3 : trois défauts du capitaine et du pré-contrôle relevés en exploitation.

### Ce qui change

- **Un index généré en Markdown n'exige plus de revue, où qu'il soit** (ticket 1, décision `A-1`). Le capitaine régénère les index quand il met une PR à jour. Un index Markdown rangé sous `scripts/` faisait alors renvoyer une PR de tickets faute de section de revue. L'index est dispensé s'il est déclaré en littéral, avec sa `commande`, dans `scripts/docs/index-generes.json` de la base, et si son chemin finit par `.md`. Un index qui n'est pas du Markdown exige la revue, partout. Un index sensible, sous `.claude/`, `.github/` ou `.husky/`, un `CLAUDE.md` ou le fichier des critères l'exige aussi (`A-4`).
- **Le pré-contrôle juge avec les scripts de la base, comme le capitaine** (ticket 3, décision `A-3`). `pre-controle.sh` jouait `github.sh`, `passer.sh` et `sujet.sh` de la branche de la session. Une branche partie avant une mise à niveau de la chaîne gardait les anciens : son pré-contrôle était vert, puis le capitaine, qui joue ceux de develop, renvoyait la PR. Le pré-contrôle extrait maintenant ces scripts d'`origin/develop`, ou d'`origin/sujet/<nom>` pour une sous-PR. S'il ne peut pas les lire, ou si la copie de la base rend un code inattendu, il sort en 3 et dit de rejouer après `git fetch origin <base>`.
- **Un contrôle exigé figé en attente se dit, et n'arrête plus la boucle** (ticket 2, décision `A-2`). Un statut CircleCI exigé restait parfois « en attente » alors que le workflow était fini et vert. La boucle attendait la PR sans fin, sans rien dire. Un contrôle exigé non conclu que rien n'a mis à jour depuis 60 minutes ou plus est maintenant « CI figée ». La boucle le dit une fois par sommet, dans son journal et par un commentaire sur la PR, avec les deux façons de relancer : « Rerun workflow » dans la CI, ou un push de la session. Elle ne fusionne pas la PR et ne la renvoie pas. Quand l'attente d'un passage atteint sa limite, `passer.sh` nomme le contrôle encore en attente, et la boucle met la PR de côté au lieu de s'arrêter. `sujet.sh fusionner` ne rejoue plus l'attente sur une sous-PR figée.

### Ce qu'un projet fait pour en profiter

- Ticket 1 : reposer la copie de `scripts/chaine/revue-exigee.mjs`.
- Ticket 3 : reposer la copie de `scripts/chaine/pre-controle.sh`. Une session qui joue le pré-contrôle du plugin installé en profite sans repose.
- Ticket 2 : reposer les copies de `scripts/chaine/github.sh`, `file.sh`, `boucle.sh`, `passer.sh`, `veille.sh` et `sujet.sh`.

## 9.61.0 — 2026-12-18

Spec `docs/issues/documentation-seule/`, ticket 2 : les étapes que posent la chaîne, `socle-tests` et `anchorpost` déclarent ce qu'elles lisent, et la CI prend son classement dans le module `documentation-seule`.

### Ce qui change

- **`check:tickets` se scinde** (skill `tickets`). `check:tickets` garde `tickets.mjs`, `coherence-doc.mjs`, `preuves-cas.mjs --controle` et `poses-du-plugin.mjs --check`. Les `node --test` des scripts posés passent dans une étape `check:bancs`. Un ticket modifié lance donc le contrôle des tickets, et plus les bancs.
- **Chaque étape posée a sa déclaration** dans `scripts/chemins-documentation.json`. `check:bancs`, `check:settings`, `check:index-fusion`, `check:circleci`, `check:actions`, `check:perimetre`, `check:tests-creux` et `check:coverage` ne lisent aucune documentation. `check:tickets` lit `docs/`, tout fichier `*.issue.md`, `GLOSSARY.md` et `CONTEXT.md`. `check:anchorpost` et `check:preuves` lisent `docs/`, `GLOSSARY.md`, les chemins que déclare le manifeste d'Anchorpost, et le manifeste. Les `SKILL.md` de `tickets`, `socle-chaine-de-production`, `socle-tests` et `anchorpost` disent chacun ce qu'ils déclarent.
- **Le pre-push de `socle-tests`** ne lance la couverture du diff et les preuves que selon leur déclaration. Sur un diff de documentation seule, il ne lance jamais la couverture du diff.
- **`scripts/ci/perimetre.mjs`** prend son classement dans `scripts/verify/documentation-seule.mjs` (`classer`) et retire sa fonction `documentationSeule`. Le pre-push, `pnpm check` et la CI classent donc un diff de la même façon. Sans le module, aucun diff n'est de la documentation seule : la CI vérifie tout.
- **`changer-de-ci`** (entrée du skill `socle-chaine-de-production`, 9.58.0) retire la déclaration de l'étape de l'ancienne CI et écrit celle de la nouvelle, quand les étapes de la chaîne sont déclarées.
- **Les deux CI** passent à `pnpm check` la base de la PR, `CHECK_BASE=origin/<base>`, lue dans `perimetre.json`, sur un diff de documentation seule.

### Ce qu'un projet fait pour en profiter

- Un projet neuf l'a à la pose des socles. Un projet existant l'obtient à la repose par le skill `documentation-seule` (ticket 3 de la spec). Sans repose, rien ne change chez lui.

## 9.60.0 — 2026-12-18

Programme « définitions d'agents », ticket 6 (décision `P-2`).

### Ce qui change

- **Le renvoi « en retard » ne compte plus dans le plafond de trois renvois** (skill `architecte`, `references/lancement.md`). Le capitaine d'un dépôt sans la chaîne renvoie une PR en retard sur la branche par défaut. Chaque fusion met en retard les autres PR ouvertes : une PR sans défaut atteignait le plafond et partait au produit. Le capitaine reconnaît ce renvoi à son corps, qui commence par `à-fusionner retiré par le capitaine : en retard sur `. Le capitaine de la chaîne complète n'est pas concerné.

### Ce qu'un projet fait pour en profiter

- Un capitaine sans la chaîne déjà lancé garde l'ancienne procédure jusqu'à sa relance : le relancer pour qu'il lise la nouvelle.

## 9.59.1 — 2026-12-18

### Ce qui change

- **La navigation de la page du cahier de recette nomme chaque parcours** (skill `cahier-de-recette`, `references/page/gabarit.html`). Chaque bouton du haut de la page, qui menait à un parcours par son seul code (`R1`, `R2`…), porte aussi son titre (« R1 Prendre une première licence »), repris en infobulle. Sur un écran de 600 px ou moins, le bouton garde le seul code, pour que la barre fixe reste basse. Demandé par le produit pendant une recette.

### Ce qu'un projet fait pour en profiter

- Régénérer la page (`cahier.mjs page`) et la republier à la même adresse (phase 3, point 2) : les résultats déjà saisis restent, attachés aux identifiants des cas.

## 9.59.0 — 2026-12-18

Programme « définitions d'agents », ticket 5 : les sessions cloud du compte n'ont aucun outil GitHub MCP, et `gh api` en REST fonctionne. Les textes et les messages de la chaîne nomment donc `gh api` en premier.

### Ce qui change

- **Les skills et les fichiers posés dans les projets** donnent l'appel `gh api` en REST d'abord, puis l'outil GitHub MCP s'il est chargé : ouverture d'une PR, lecture et réécriture de son corps, commentaire, pose et retrait d'une étiquette, relance du dernier run CI sous GitHub Actions, lecture des PR ouvertes et de leurs fichiers.
- **Les messages affichés après un échec de `gh`** (`sujet.sh`, `ticket-libre.mjs`, `next-id.mjs`, `avancement.mjs`) disent de rejouer une fois l'appel REST nommé, puis d'utiliser l'outil GitHub MCP s'il est chargé, sinon d'écrire l'échec à qui a lancé la session.
- **Les messages des règles de garde** (`regles.mjs`) : le retrait de `à-relire` avant un push s'écrit d'abord en REST ; une PR se met à jour par `git merge` puis un push ordinaire, ou par l'outil `update_pull_request_branch` s'il est chargé. Les règles elles-mêmes ne changent pas.
- Ne change pas : la sortie du brouillon (décision `P-79`) et la garde des outils MCP, l'outil restant une seconde voie.

### Ce qu'un projet fait pour en profiter

- Reposer le fragment `CLAUDE.md` de la fusion, `issue-tracker.md`, `labels.sh`, les scripts `avancement.mjs`, `ticket-libre.mjs` et `next-id.mjs`, et `regles.mjs` de la garde des commandes.

## 9.58.0 — 2026-12-18

### Ce qui change

- **Changer de CI par le skill** (skill `socle-chaine-de-production`, P-4). L'entrée `/maj-skills:socle-chaine-de-production changer-de-ci <circleci|actions>` remplace la recette en prose de l'étape 6. La session vérifie la CI posée, part d'une branche `chore/ci-<cible>`, joue le script `scripts/changer-de-ci.mjs` du skill puis `pnpm check`, et ouvre la PR par `gh api`. Le script retire les fichiers, les gates et le script `check:circleci` de l'ancienne CI, pose ceux de la nouvelle, et y insère les fragments de `socle-tests` quand il est posé. Il refuse, sans rien écrire, un projet qui ne porte pas exactement l'autre CI. Un banc du plugin vérifie qu'un projet posé sous une CI puis changé vers l'autre est égal, fichier pour fichier, au même projet posé directement sous l'autre, dans les deux sens.
- `socle-tests`, la case **CI** de `chaine-admin.md` et l'ADR « CI sur CircleCI ou GitHub Actions » renvoient à cette entrée.
- Spec et ticket : `docs/issues/socles-ci-circleci/` (ticket 7, A-54).

### Ce qu'un projet fait pour en profiter

- Rien, tant qu'il ne change pas de CI. Pour en changer : mettre à jour le plugin, puis invoquer l'entrée.

## 9.57.0 — 2026-12-18

Spec `docs/issues/documentation-seule/`, ticket 1 : sur un diff qui ne touche que de la documentation, le pre-push et `pnpm check` ne jouent que les contrôles que ce diff peut faire échouer.

### Ce qui change

- **Un skill nouveau, `documentation-seule`** (famille `monorepo`). Il dit comment déclarer un contrôle et porte le module de décision, son contrôle, le gabarit des déclarations et le gabarit de la fiche `.claude/rules/documentation-seule.md`. `socle-monorepo` le pose dans un dépôt neuf (`TABLE-RACINE.md`).
- **Le classement et les déclarations, dans `scripts/chemins-documentation.json`.** Le gabarit quitte `socle-monorepo` pour le skill. Il classe comme documentation tout `docs/` et tout `.md`, hors de `scripts/`, `.claude/`, `.github/`, `.husky/`, `.circleci/`, `apps/` et `packages/`. Sa clé `controles` déclare, pour chaque étape, les chemins qu'elle lit ; `"lit": []` pour une étape qui ne lit aucune documentation. La clé `etapes` disparaît du gabarit.
- **`scripts/check.mjs`** décide étape par étape en `CHECK_DOC_SEULE=1`, d'après le diff depuis `$CHECK_BASE` (sinon `origin/develop`, sinon `origin/main`). Il imprime les étapes jouées et la raison de chaque étape sautée. Une étape non déclarée, une liste illisible, un diff vide ou une branche `develop`, `main`, `sujet/…` ou `livraison/…` font tout jouer. Une liste à l'ancienne forme (`etapes`) garde son sens.
- **Le pre-push** classe le diff avant `pnpm run check`, depuis la base que choisit le module (le sujet visé par le push, sinon la plus proche de `origin/develop` et des `origin/sujet/*`, sinon `origin/main`), et lance `CHECK_DOC_SEULE=1 pnpm run check` sur un diff de documentation seule. Un commentaire du hook dit comment un contrôle ajouté au pre-push dépend de sa déclaration.
- **Une étape `check:documentation-seule`** (`node scripts/verify/documentation-seule.mjs --verifier`) refuse une étape de `check.mjs` ou un contrôle du pre-push sans déclaration, et une déclaration orpheline.
- Les étapes que posent la chaîne, `socle-tests` et `anchorpost` ne sont pas encore déclarées : elles jouent sur tout diff, et `check:documentation-seule` les refuse jusqu'à leur déclaration (ticket 2 de la spec).

### Ce qu'un projet fait pour en profiter

- Un projet neuf l'a à la pose de `socle-monorepo`. Un projet existant attend la repose par le skill `documentation-seule` (ticket 3 de la spec) ; sans repose, rien ne change chez lui.

## 9.56.0 — 2026-12-17

### Ce qui change

- **Le contrôle de la documentation ne lit plus une règle retirée** (skill `documenter`, `scripts/verify/documentation.mjs`). Une règle dont l'en-tête porte le statut `obsolete` ou `rejected` (la ligne `status:` sous `validation:`, sinon au premier niveau) n'entre plus dans l'index des redites : son texte n'est plus une règle. Un document qui le reprend, souvent celui qui l'a remplacée, n'est plus signalé. Une règle sans statut lisible reste lue. La ligne de résultat dit combien de règles ont été laissées de côté. Dans le premier projet, 45 des redites gelées reprenaient une règle retirée.

### Ce qu'un projet fait pour en profiter

- Reposer `scripts/verify/documentation.mjs`, `documentation-regles.mjs` et leur test (skill `documenter`, « Poser dans un dépôt », point 3), puis `node scripts/verify/documentation.mjs --elaguer` pour retirer de la dette les redites qui ne sont plus vues. Une redite gelée sous une règle retirée peut reparaître sous la règle en vigueur qui reprend le même texte (une règle découpée en plusieurs) : c'est une vraie redite, qui se corrige par une citation de la règle en vigueur, jamais par un nouveau gel.
- Reprendre dans la fiche du dépôt la phrase ajoutée à « Ce qui la fait tenir ».

## 9.55.0 — 2026-12-17

### Ce qui change

- **Le skill `passation-architecte`** dit, geste par geste, la passation d'un architecte de programme à son successeur, quand le produit la décide, sur le même compte (les sessions continuent) ou vers un autre compte (toutes les sessions s'arrêtent) : relevé à la source des sessions (`list_sessions` lu jusqu'à sa dernière page), des PR, des sujets et des réveils ; un message d'arrêt direct à chaque session, fille comprise ; les réponses vérifiées à la source ; le coût de chaque session lu par `get_session`, jamais estimé ; la passation, les décisions et les coûts inscrits dans la carte ; le prompt de suite d'après un gabarit fixe. Côté entrant : capitaines relancés d'abord, chaque ligne « en cours » vérifiée à la source. Le skill `architecte` (§ 6) y renvoie.
- **Chaque session écrit son coût sur sa PR** (`chaine-de-production.md` § 5, étape 7) : un commentaire `Coût — <coût> $ — <jetons> jetons — <modèle> — relevé le <date> UTC`, lu par `get_session` sans identifiant, chaque fois qu'elle rend la main. C'est un relevé d'étape : la ligne de `## Coût` reste celle de `get_session` (« Relevé des coûts », § 6).

### Ce qu'un projet fait pour en profiter

- Reposer `docs/agents/chaine-de-production.md` (skill `socle-chaine-de-production`) : les filles lancées ensuite écrivent leur coût sur leur PR.
- Rien à poser pour `passation-architecte` : le produit l'invoque dans la session de l'architecte.

## 9.54.1 — 2026-12-17

### Ce qui change

- **Le banc de la grille passe dans un projet qui règle `cheminsDuProjet`** (skill `tickets`, `scripts/verify/preuves-grille.test.mjs`). Il exigeait `cheminsDuProjet` vide, alors que l'étape 1 du skill demande au projet de le régler : posé dans un projet qui range ses tests de bout en bout par ce champ, `check:tickets` échouait. Le banc n'exige plus la liste vide que dans le plugin ; posée, la grille est jugée par `lireGrille`. Un banc du dépôt joue la copie posée avec un motif de projet.

### Ce qu'un projet fait pour en profiter

- Reposer `scripts/verify/preuves-grille.test.mjs` (skill `tickets`, étape 1).

## 9.54.0 — 2026-12-15

Décisions du produit du 2026-12-10 et du 2026-12-15 : la revue de ticket reste la garde des PR de code, et sans l'outil Anchorpost la chaîne tient de bout en bout. Le skill `criticite` pose la criticité et les cas, inchangé ; chaque cas reçoit un niveau exigé calculé par une grille ; le conducteur le reporte dans le ticket ; un contrôle par une machine et la revue vérifient que chaque test existe au bon niveau. Avec un index Anchorpost, le compte se compare à l'index, qui reste la référence pour la MOA.

### Ce qui change

- **Les preuves des cas se comptent sans la CLI** (skill `tickets`, `scripts/verify/preuves-cas.mjs`). Au pivot 3, le script lit les cas et leur genre dans l'en-tête de chaque règle, cherche les tests qui portent l'étiquette `[RULE_…#cas]` (partout dans le titre, sur un test ou sur un `describe`) et écarte les tests morts (`skip`, `todo`, `skipIf`, `runIf`, `xit`…). Il rend en JSON, pour chaque cas, ses preuves, leur niveau, `prouve` et `manque` (`no-proof` ou `level-too-low`), les étiquettes qui visent un cas non déclaré et les tests étiquetés qu'aucun motif ne range.
- **La grille en données** : `scripts/verify/preuves-grille.json`, les niveaux acceptés par criticité et par genre de cas, et la table des chemins de test. Ses valeurs sont celles de la CLI Anchorpost 2.0.4, à l'identique. Un projet n'y règle que `cheminsDuProjet`. La fiche des tests du socle la redit et renvoie au fichier.
- **`--exigences <ticket>`** rend, pour chaque cas des règles du ticket, la ligne de `## Surfaces` avec son niveau exigé ; le conducteur y met le fichier de test prévu et le titre du test (`chantier` § 3, point 2, et `architecte` § 5).
- **`--controle`**, joué par `check:tickets`, juge les règles que touche le diff : les cas sans preuve, les niveaux trop bas, les étiquettes sans cas. Le mode se lit dans la clé `regles.preuves` du contrat : `observe` (le défaut) avertit, `enforce` refuse. Le gabarit du contrat porte `"regles": { "schema": 3, "preuves": "observe" }`.
- **La comparaison avec l'index** : avec un index au pivot 3, chaque écart entre le compte du script et l'index est un avertissement qui nomme le cas, les deux résultats et la cause probable ; `--controle` ne refuse alors jamais.
- **Le gate `tickets`** juge le niveau du fichier prévu de chaque cas (le premier chemin entre accents graves de la colonne « Preuve »), avec ou sans index, au mode `regles.preuves` sans index.
- **`T3` sans index** lit le niveau dans la section « Preuves des cas » du contexte : `no-proof` et `level-too-low` sont des écarts ; l'axe juge ce que le chemin ne dit pas. Le pivot se lit dans le contrat d'abord, puis dans l'index.
- `casDeRegle` (`double-relecture.mjs`, skill `fusionner`) rend aussi le genre des cas. `M2` et le gabarit de règle ne supposent plus la fiche ni l'index.
- Reste lié à Anchorpost : les preuves d'un fichier `cas/*.json`, les parcours Maestro, le gate `preuves` de `socle-tests`.
- Spec et tickets : `docs/issues/criticite-sans-anchorpost/` (tickets 2 et 3).

### Ce qu'un projet fait pour en profiter

- Reposer `tickets` (étape 1) : copier `scripts/verify/`, sans écraser `preuves-grille.json` si le projet l'a déjà, puis `node scripts/verify/preuves-cas.mjs --reposer-grille <grille du plugin>` ; ajouter `node scripts/verify/preuves-cas.mjs --controle` à `check:tickets`, après `coherence-doc.mjs` ; reprendre le gabarit de ticket.
- Reposer `fusionner` (`scripts/chaine/double-relecture.mjs`) et `revue-de-ticket` (`scripts/chaine/contexte-ticket.mjs`), et le gabarit `docs/agents/gabarits/regle.md`.
- Un projet au pivot 3 sans index peut écrire `regles.preuves` dans `.claude/chaine.json` ; passer à `enforce` est une décision du produit.
- Un projet suivi par Anchorpost : rien d'obligatoire ; la comparaison avertit sans bloquer.
- Un projet qui ne repose pas garde son comportement : chaque consigne neuve dit son repli (l'index, ou la grille de la fiche des tests du projet).

## 9.53.1 — 2026-12-15

Deux règles de la chaîne n'étaient écrites que dans le glossaire de ce dépôt et dans le code. Elles entrent dans le skill qui les applique.

### Ce qui change

- **`relecteur`** : sur une PR qui exige deux relectures, seul le `validé` d'un avis double compte ; un autre `validé` est remplacé (`decision-relecteur.mjs`).
- **`passe-de-forme`** : une marque ne compte que si elle suit le dernier verdict de la PR source ; une marque dont la PR est fermée sans fusion, ou introuvable, ne ferme rien (`corrections-de-forme.mjs`).

### Ce qu'un projet fait pour en profiter

- Rien : le code appliquait déjà ces deux règles ; seul le texte des skills les dit.

## 9.53.0 — 2026-12-15

Le contrôle `documentation` ne jugeait que les fichiers nommés `GLOSSARY.md`. Un dépôt dont le glossaire porte un autre nom, comme `CONTEXT.md`, n'avait aucun glossaire contrôlé, sans que rien ne le dise.

### Ce qui change

- **Le glossaire se nomme dans la fiche** : la section « Le glossaire » du gabarit porte une ligne `Glossaire : `<fichier>`.` ; le contrôle `documentation` lit un ou plusieurs chemins entre accents graves et juge ces fichiers. Sans la ligne, il juge `GLOSSARY.md` et `*/GLOSSARY.md`, comme avant : une fiche déjà posée ne change pas de sens. La ligne sans chemin lisible, une marque `{{…}}` non remplie ou un chemin qui n'existe pas font échouer le contrôle, avec le chemin.
- Le skill `documenter` dit « en tête du glossaire » et non plus « en tête de `GLOSSARY.md` ».

### Ce qu'un projet fait pour en profiter

- Rien, s'il a `GLOSSARY.md`.
- Sinon, ajouter à la section « Le glossaire » de sa fiche la ligne `Glossaire : `<son fichier>`.`, puis reposer `documentation.mjs` et `documentation-regles.mjs` (avec leur test) sous `scripts/verify/`.

## 9.52.0 — 2026-12-15

Trois défauts du plugin, relevés par le programme « gouverner nos boucles » (ticket 132).

### Ce qui change

- **Zones d'insertion collées à une liste** (`socle-monorepo`, décision `A-280`). Dans le `README.md` et le `.claude/rules/tests.md` posés, les listes qui portent `<!-- socle:lire-ensuite -->`, `<!-- socle:regles-transverses -->` et `<!-- socle:tests-commandes -->` se tiennent entre `<!-- prettier-ignore-start -->` et `<!-- prettier-ignore-end -->`, leur marqueur collé au dernier élément qui le précède. Les fragments des services insérés à ces zones restent des éléments de leur liste, et `format:check` accepte les deux fichiers. Le garde de pose le prouve avec les fragments de `socle-nest-hexagonal`, `socle-web-next` et `socle-mobile-expo`.
- **Garde de commandes** (`regles.mjs`, `decisionCommande`) : une commande qui écrit un fichier (redirection, `tee`, `dd of=`, `cp`, `mv`, `install`, `ln`) puis le lance (`bash`, `sh`, `.`, `source`, un interpréteur, son chemin) est refusée, quel que soit le contenu écrit. Avant, un contenu que la garde ne relit pas avec certitude passait : une variable (`g=git; $g push --force …`), un échappement de `printf`, un décodage `base64 -d`. Une écriture sans exécution reste acceptée, et les redirections d'une commande ne comptent pas contre le script qu'elle lance elle-même (`bash test.sh > "$JOURNAL"`). Aucun refus existant ne tombe.
- **Contrôle `attribution`** du dépôt `skills` : une ligne `Claude-Session:` précédée d'un caractère de format invisible (U+200B, U+200C, U+200D, U+2060, U+FEFF) est repérée comme les autres.

### Ce qu'un projet fait pour en profiter

- Reposer `scripts/agent/regles.mjs` depuis `socle-chaine-de-production`.
- Un projet déjà posé dont `format:check` refuse le `README.md` ou `.claude/rules/tests.md` après l'ajout d'un service peut entourer à la main les trois listes, comme les gabarits le font désormais.

## 9.51.0 — 2026-12-13

Cas vécu dans un projet : le capitaine réunissait à la main les PR prêtes en une PR d'intégration (#786, #822), une CI d'environ une heure pour toutes ; pendant la construction de #822, #770, déjà en passage, est entrée seule malgré le retrait de son étiquette et a mis l'intégration en conflit.

### Ce qui change

- **Intégration automatique** (skill `fusionner`, « Intégration ») : `scripts/integration.sh` et `scripts/integration.mjs`. Au-delà de `seuil` PR prêtes vers develop, la boucle les réunit dans une PR d'intégration : PR rouge, en passage, en conflit non additif ou à migration de numéro en collision écartée ; un `merge --no-ff` par PR ; conflits additifs déclarés (`additifs`) résolus en gardant les deux côtés, index régénérés ; section « Revue adversariale » qui renvoie à chaque PR ; PR réunies fermées, sans `à-fusionner`, commentées, et une ligne `PRÉVENIR` pour leur session. Intégration rouge : la fautive désignée par les annotations est sortie et renvoyée, les autres reviennent dans la file.
- `boucle.sh` : le déclencheur avant les lots, et une PR `integration/…` rouge jamais renvoyée au capitaine (`integration.sh rouge`).

### Ce qu'un projet fait pour en profiter

- Reposer les scripts (`fusionner poser`), puis ajouter à `.claude/chaine.json` de develop `"integration": { "seuil": 3, "additifs": [ … ] }` (la liste des migrations, les modules). La CI doit construire les PR depuis `integration/**`, et aucun ruleset ne doit interdire au compte du capitaine de créer ces branches.

## 9.50.0 — 2026-12-12

Cas vécu dans un projet : après sa consolidation, le contrôle `documentation` relevait encore plus de 2 600 écarts, dont plus de 2 500 redites d'énoncés de règle dans des comptes rendus, des registres et des analyses. Rien ne pouvait les geler : le contrôle restait hors de la commande de contrôle, et de nouvelles redites pouvaient entrer sans que rien ne les refuse.

### Ce qui change

- **Les redites se gèlent, une fois, avec le glossaire** (contrôle `documentation`, `skills/chaine/documenter/references/scripts/verify/`). `--geler` écrit, dans `glossaire-dette.json`, la clé `redites` à côté de `entrees` : un nombre par couple `<document>#<fichier de la règle>`, stable quand les lignes bougent. Chaque clé ne s'écrit qu'une fois ; une dette du glossaire déjà gelée reste telle quelle et seules les redites se gèlent.
- **Une redite de plus est refusée** : au-delà du nombre gelé pour son couple, et toujours quand la PR touche sa ligne (`--base`, message « redite gelée, touchée par la PR : la dette ne la couvre plus »). `--elaguer` abaisse les nombres jusqu'aux redites encore présentes.
- **La consolidation** (`references/consolidation.md`, « Avant la PR ») : une consolidation déjà fusionnée qui laisse trop d'écarts pour une seule PR les gèle, sur décision du produit, par une PR à part qui fait aussi entrer le contrôle dans la commande de contrôle.

### Ce qu'un projet fait pour en profiter

- Reposer `documentation.mjs` et `documentation-regles.mjs` (avec leur test) sous `scripts/verify/`, garder son `glossaire-dette.json`, puis, sur décision du produit, `node scripts/verify/documentation.mjs --geler` une fois et ajouter le contrôle à la commande de contrôle (`--base <base de la PR>` en CI).
- Spec et ticket : `docs/issues/documenter/` (ticket 2).

## 9.49.0 — 2026-12-11

Cas vécu dans un projet : une même règle métier, redite dans des specs, des tickets, des cartes et le glossaire, divergeait à chaque décision, et les relectures de documentation enchaînaient les tours sur des redites et des citations périmées. Décision du produit : une information à un seul endroit, partout ailleurs une citation, tenue par une fiche du projet et un skill commun à tous les projets.

### Ce qui change

- **Nouveau skill `documenter`** (`skills/chaine/documenter/`). Une entrée unique, en mots libres : `/maj-skills:documenter <ce que je veux écrire>` (« une spec pour l'export », « amender la règle RULE_ALL_LIC-3 », « une ADR sur la file de messages », « un ticket pour … »). Le produit l'appelle lui-même ; toute session le charge avant d'écrire de la documentation, sous-agent rédacteur compris ; il se lance de lui-même (pas de `disable-model-invocation`). Sept étapes obligatoires : lire la fiche du projet ; classer la demande d'après sa table, en une ligne qui dit ce qui va être écrit et où ; passer par ce qui fait autorité pour chaque type (skill `tickets` pour une spec ou un ticket, format d'ADR de `docs/methode/decisions.md`, glossaire, `docs/questions-ouvertes.md`, gabarits de carte) ; les trois questions, information par information, recherches réellement jouées ; la procédure « quand une décision change » ; les contrôles ; les recherches jouées dans le message de commit. Une section « Règle métier » : le gabarit de règle, `candidate` à la naissance, chaque spec et ticket qui la citent retrouvés par `grep` et corrigés, le skill `criticite` à toute création et tout changement d'énoncé, la décision dans la carte ; le format de l'en-tête suit le pivot des règles, lu comme le skill `criticite` le lit (la clé `regles.schema` du contrat, sinon l'index Anchorpost). Le skill cite la fiche, il ne la recopie jamais.
- **Le gabarit de la fiche** `skills/chaine/documenter/references/documentation.md`, source unique de la fiche `.claude/rules/documentation.md` de tout dépôt, chargée par chemin : la loi, la table « quelle information va où », comment citer, les trois questions, quand une décision change, le glossaire (sa ligne « Interdit dans une entrée » porte la liste fermée de l'ancien gate `glossaire`), les interdits, les contrôles, et « Ce qui la fait tenir ». Les `paths:`, la colonne « Son seul endroit », la ligne « Fichiers de règle », la ligne « Hors du contrôle des redites », la nomenclature, les dossiers des recherches et les commandes de contrôle sont des marques `{{…}}`, remplies par chaque dépôt. `socle-monorepo` pose la fiche qui en est tirée, remplie pour l'arborescence du socle, à côté de `tests.md` et `dependances.md` ; la parité est tenue par un banc. Elle est au dépôt après la pose. Le gabarit de `CLAUDE.md` la nomme, et fait charger le skill avant toute documentation ; `maj-skills:documenter` entre dans la liste du gate `references-agent`.
- **Le hook `garde-documentation`** (`references/scripts/agent/`, posé sous `scripts/agent/`, branché par le `.claude/settings.json` du socle sur `Edit|Write|MultiEdit|NotebookEdit`, `"onFailure": "block"`) : il refuse d'écrire un fichier des `paths:` de la fiche tant que la transcription de la session, ou du sous-agent, ne porte pas un appel de l'outil `Skill` à `maj-skills:documenter` ou à `documenter` (un skill local). Fiche absente ou sans `paths:` : il laisse passer.
- **Le contrôle `documentation`** (`references/scripts/verify/`, posé sous `scripts/verify/`, dans `check:contexte`) **remplace le gate `glossaire`** de `socle-monorepo` (`glossaire.mjs`, `glossaire-regles.mjs` et leur banc retirés) : même frontière, mêmes renvois, sa dette `glossaire-dette.json` reprise telle quelle (`--geler`, `--elaguer`, `--base`), mais les mots interdits se lisent dans la fiche (ligne ou section absente : il échoue). Il y ajoute la redite : aucune suite de 12 mots du corps d'un fichier de règle dans un autre document des `paths:`, aux mots normalisés près ; une suite plus courte, ou une citation par identifiant, passe. L'étape « Glossaire, entrées touchées par la PR » des deux CI de `socle-chaine-de-production` le joue sous `--base`.
- **La consolidation** (`references/consolidation.md`) : la mise en conformité de toute la documentation d'un dépôt existant, par l'architecte, dans une branche `docs/consolidation-<date>` tenue par lui seul, zone par zone, avec les huit catégories d'écart, le commit « (état brut) » et « Recherches jouées : ».
- **L'architecte** charge `documenter` avant toute documentation qu'il écrit, et le message de chaque sous-agent qu'il lance pour rédiger lui dit de le charger. Son § 8 dit la repose de la documentation dans un dépôt existant, indépendante du régime : la fiche, le hook et le contrôle, puis la consolidation. `socle-chaine-de-production` (étape 4 ter) vérifie qu'ils sont posés, ou les pose sur une racine d'avant 9.49.0.
- **Critère « Redite »** des axes de documentation, contre la fiche du projet lue sur la base : `D10` de l'axe Documentation (skills `relecture` et `revue-de-ticket`, même numéro, `D9` restant le périmètre du régime 8), redit mot pour mot par `K8` (Tickets), `M6` (Règles métier) et `U8` (Documentation simple). Bloquant : une redite qui contredit sa source, l'énoncé d'une règle recopié hors de son fichier, une citation qui ne dit plus vrai ; toute autre redite est un doute (à corriger en régime 7) ; non concerné si la base n'a pas la fiche. Les prompts disent que la fiche est l'une des fiches lues d'abord.

### Ce qu'un projet fait pour en profiter

- Poser la fiche, le hook et le contrôle comme le dit la section « Poser dans un dépôt » du skill `documenter` : `.claude/rules/documentation.md` tirée du gabarit, chaque marque remplie ; `scripts/agent/garde-documentation*.mjs` et leur branchement dans `.claude/settings.json` ; `scripts/verify/documentation*.mjs` à la place de `glossaire.mjs`, `glossaire-regles.mjs` et `glossaire.test.mjs` (la dette `glossaire-dette.json` gardée telle quelle), dans `check:contexte` et dans l'étape « Glossaire, entrées touchées par la PR » de la CI (`node scripts/verify/documentation.mjs --base …`).
- Une documentation existante qui porte des redites : la consolidation (`references/consolidation.md`) d'abord ; le contrôle n'entre dans `check:contexte` qu'avec elle.
- Ajouter `maj-skills:documenter` à la liste `skills-plugins` de `scripts/verify/references-agent-integrees.json`, s'il a ce gate, et, dans son `CLAUDE.md`, faire charger le skill avant toute écriture de documentation.
- Spec et ticket : `docs/issues/documenter/`.

## 9.48.0 — 2026-12-10

### Ce qui change

- **Un interrupteur de la relecture indépendante** (décisions du produit du 2026-12-09 et du 2026-12-10) : la sous-clé `relecture.mode` de `.claude/chaine.json`, `active` (le défaut, sans elle : rien ne change) ou `suspendue`. Une autre valeur rend la clé illisible. Le mode se lit sur la base de la PR, au moment du geste. Suspendue, une PR reste en régime 8 (gardes des fichiers sensibles, sujets, ordre de la file), mais personne ne la relit : le mode retire la session de relecture indépendante, le verdict et le Relecteur, rien d'autre :
  - le capitaine (`revue-exigee.mjs`, donc `passer.sh`, `sujet.sh fusionner`, `boucle.sh`, `lot.sh`) fusionne une PR `à-fusionner` dès ses contrôles exigés verts, sans verdict (`régime 8 : relecture suspendue, verdict non exigé (…)`) et sans lire ses commentaires ; il contrôle, comme en régime 7, la section de revue de ticket d'une PR de code et sa ligne `/security-review` sur un chemin sensible (`motifsDuCapitaine`, option `suspendue`) ; une PR de pure documentation en est dispensée ;
  - la session qui livre joue sa revue de ticket (skill `revue-de-ticket`, exigée pour toute PR de code), les tests que demande la criticité des règles de son ticket et `pnpm check`, puis le pré-contrôle (`pre-controle.sh` : « poser `à-fusionner` », `fusion-bloquée` à retirer soi-même, une PR de code sans section refusée), et pose elle-même `à-fusionner` ; `sujet.sh demarrer` et `renvoyer.sh` le disent ;
  - l'architecte ne lance ni Relecteur ni session de relecture et archive le Relecteur vivant ; le Relecteur rend chaque PR `hors-regime`, raison `relecture suspendue`, et s'arrête ; une session de relecture sort en 16 à l'étape 2 ;
  - le check `PR titre` le note, et juge la section de revue comme le capitaine.
- `github.sh` : `relecture_suspendue_sur <réf>`.
- Gabarit du contrat : `"mode": "active"` ; `chaine-de-production.md` : « L'interrupteur de la relecture », et la commande pour basculer ; ADR « relecture indépendante » : point 16.
- Spec et ticket : `docs/issues/relecture-suspendue/`.

### Ce qu'un projet fait pour en profiter

- Reposer les scripts de `fusionner` et de `sujet` (`scripts/chaine/`), `scripts/github/pr-titre.mjs` et `docs/agents/chaine-de-production.md` (`socle-chaine-de-production`), puis ajouter `"mode": "active"` sous `"depuis"` dans `.claude/chaine.json`. Des scripts d'avant ignorent la sous-clé et continuent d'exiger un verdict : reposer avant de suspendre.
- Suspendre ou réactiver : une PR d'une ligne vers `develop`, `sed -i 's/"mode": "active"/"mode": "suspendue"/' .claude/chaine.json` (l'inverse pour réactiver).

## 9.46.0 — 2026-12-09

Décision du produit : dans les projets posés par ces skills, le glossaire ne définit que des mots. Cas vécu dans un projet : le glossaire portait des règles (ce qui bloque, un seuil, une valeur par défaut) et des renvois à des décisions ; une décision renversée y laissait l'ancienne règle vivante, qu'une session lisait comme un fait.

### Ce qui change

- **La consigne** (skill `socle-monorepo`, gabarit `GLOSSARY.md` et `docs/methode/decisions.md`). Une entrée dit ce que le mot désigne, son nom en code, les mots à éviter, ce qu'il ne faut pas confondre avec lui. Jamais un énoncé de règle, jamais un renvoi à une décision (`A-n`, `P-n`), à une règle, à une ADR ou à une spec : une règle s'écrit une seule fois, dans son fichier, et la spec et les tickets la citent par son identifiant. Une PR qui touche le glossaire retire les énoncés et les renvois des entrées qu'elle touche.
- **Une décision qui en renverse ou en amende une autre** (`docs/methode/decisions.md`, nouvelle section ; skill `architecte`). Avant le commit, la session cherche dans `GLOSSARY.md` et tout `docs/` chaque endroit qui cite l'ancienne, par son identifiant et par ses mots, les corrige tous dans le même commit, et écrit la recherche jouée dans le corps de la PR.
- **Le gate `glossaire`** (skill `socle-monorepo`, `scripts/verify/glossaire.mjs`, `glossaire-regles.mjs`, `glossaire-dette.json`, dans `check:contexte`). Il refuse, dans chaque `GLOSSARY.md` suivi, hors préambule, hors section « Règles de tenue » et hors commentaires HTML, une ligne qui porte un identifiant de la nomenclature, une décision `A-<n>` ou `P-<n>`, ou un marqueur normatif de sa liste fermée ; le message nomme la ligne et l'entrée, et dit la correction. Dette à exceptions décroissantes : la clé `entrees` s'écrit une fois (`--geler`), `--elaguer` retire les entrées éteintes.
- **Une entrée gelée que la PR touche est refusée** (skill `socle-chaine-de-production`). Nouvelle étape « Glossaire, entrées touchées par la PR » du job `qualite`, sous les deux CI : `node scripts/verify/glossaire.mjs --base` contre la base de la PR.
- **La relecture bloque** un énoncé de règle ou un renvoi dans une entrée du glossaire touchée par le diff : `D1` (skills `revue-de-ticket` et `relecture`), `U1` (axe Documentation simple), `M4` (axe Règles métier).
- Spec et ticket : `docs/issues/glossaire-sans-regle/`.

### Ce qu'un projet fait pour en profiter

- Reposer `scripts/verify/glossaire.mjs`, `glossaire-regles.mjs` et `glossaire-dette.json` (`socle-monorepo`, qui exige `scripts/docs/identifiants.mjs`), ajouter `&& node scripts/verify/glossaire.mjs` au script `check:contexte` du `package.json`, et reposer `docs/methode/decisions.md` et la section « Règles de tenue » du `GLOSSARY.md`.
- Un glossaire qui porte déjà des énoncés de règle ou des renvois : `node scripts/verify/glossaire.mjs --geler` une fois, puis chaque PR qui touche une entrée gelée la corrige.
- Puis ajouter l'étape « Glossaire, entrées touchées par la PR » au job `qualite` de la CI posée (`.circleci/config.yml` ou `.github/workflows/ci.yml`), le script posé avant elle.
## 9.45.0 — 2026-12-09

Décision du produit : un projet peut retirer l'outil Anchorpost (sa CLI, son paquet, son dossier `anchorpost/` et son index) et garder la criticité et le format strict des règles métier (`criticality: { level, by, reason }`, `cases`, `notApplicableFamilies`). Jusqu'ici, sans index Anchorpost au pivot 3, le skill `criticite` s'arrêtait et la règle restait « à classer ».

### Ce qui change

- **Le pivot des règles se lit dans le contrat** (skill `criticite`, étape 1, `scripts/pivot-regles.mjs`). Ordre : la clé `regles.schema` de `.claude/chaine.json` si elle est présente, qui décide seule ; sinon le champ `schema` de l'index `anchorpost/anchorpost.json` s'il existe ; sinon le projet n'est pas au pivot 3. Un contrat ou un index illisible, ou un `regles.schema` qui n'est pas un entier, arrête le skill.
- **Les critères qui ne se jouaient qu'avec l'index au pivot 3 suivent la même lecture** : `D8` (relecture et revue de ticket), `M1` à `M3`, `U4`, `U5`. En relecture, la clé se lit sur la base, dans le dossier de la session, comme les fiches. L'architecte, le conducteur et le skill `tickets` disent la même condition.
- **Gabarit de `.claude/chaine.json`** (`socle-chaine-de-production`) : `"regles": { "schema": 3 }`, documentée dans son `$comment`.
- Ce qui lit le contenu de l'index, et non son seul pivot, reste lié à Anchorpost : la branche « cas déclarés » de `T3`, la preuve suffisante du gate `tickets`, le niveau lu par `double-relecture.mjs`.
- Spec et ticket : `docs/issues/criticite-sans-anchorpost/`.

### Ce qu'un projet fait pour en profiter

- Un projet qui retire Anchorpost, ou qui n'en a jamais eu et écrit ses règles au format strict : ajouter `"regles": { "schema": 3 }` à `.claude/chaine.json`, par une PR relue (le contrat est un chemin sensible).
- Un projet suivi par Anchorpost : rien ; l'index reste lu tant que le contrat ne porte pas la clé.

## 9.42.0 — 2026-12-09

### Ce qui change

- **Contrôles de cohérence de la documentation** (skill `tickets`, `scripts/verify/coherence-doc.mjs`). Cas vécu dans un projet en régime 8 : sur une PR de documentation de quatre tours, 75 bloquants de relecture ont été classés, dont une cinquantaine qu'une machine prend avant la relecture. Le script les refuse sur les seuls fichiers que la branche change, à trois moments : avant le commit (hook pre-commit, sur l'index), avant le push (`check:tickets`) et en CI sur une PR. Erreurs :
  - un terme en gras de l'énoncé d'une règle absent du glossaire ;
  - un passage barré d'une règle encore écrit, non barré, dans une spec, un ticket, le glossaire ou une autre règle ;
  - un cas (`RULE_…#cas`) d'une règle ni sur `Règles:` ni sur `Prouve:`, ou laissé à un ticket qui ne le cite pas ;
  - un ticket cité hors de la chaîne `Blocked by:` ;
  - la colonne « Bloqué par » d'une spec qui diffère des tickets ;
  - une entrée du registre des questions qui n'est pas une question, ou tranchée sans réponse ; une question renvoyée au registre sans entrée ;
  - une décision que la carte marque remplacée, encore citée par un ticket.

  Avertissement : une entrée du glossaire liée à une règle modifiée et laissée telle quelle. Le contrôle des cas rendus par le classeur de criticité est dans la 9.39.0.
- **Une PR, un ticket.** En CI, sur une PR, chaque fichier du diff est couvert par le ticket de la branche : `Fichiers:`, `Fichiers chauds:`, ses règles, sa spec, sa carte ; les index générés sont exclus. De la documentation non couverte est une erreur, du code un avertissement. Le gate `tickets` refuse un ticket ouvert dont `Règles:` couvre plus d'un groupe `<CTX>_<TRI>` ; une règle `ALL` rejoint le groupe de son trigramme.
- Le gabarit de carte dit comment marquer une décision remplacée.
- Spec et ticket : `docs/issues/coherence-de-la-documentation/`.

### Ce qu'un projet fait pour en profiter

- Reposer `scripts/verify/` (skill `tickets` : `coherence-doc.mjs` et `tickets-regles.mjs`), le script `check:tickets` de `package.json` (`node scripts/verify/coherence-doc.mjs` après `tickets.mjs`) et `docs/agents/gabarits/carte.map.md`.
- Reposer le hook `.husky/pre-commit` (`socle-monorepo`) et l'étape « Cohérence de la documentation (PR) » de la CI (`.github/workflows/ci.yml` ou `.circleci/config.yml`).
- Découper en un ticket par groupe un ticket ouvert qui réalise des règles de deux groupes.

## 9.41.1 — 2026-12-09

Cas vécu dans un projet : une PR supprimait un index généré de 15 791 lignes et retirait sa déclaration de la liste des index ; la relecture double le relisait à chaque tour, de l'ordre de 50 à 95 $ par tour, avec des axes « non exécuté » quand les sous-agents n'arrivaient pas à le lire.

### Ce qui change

- **Un index généré que la PR supprime sort du diff relu** (skill `relecture`, `gestes.sh diff`). Un fichier que la base déclare index à commande par un chemin littéral, et que la PR supprime, n'est plus relu, même quand la tête ne le déclare plus. Il va dans `index-supprimes.txt` ; le verdict le nomme sous « Hors du diff relu », « index généré supprimé ». Un index que la PR modifie, ou crée, sans que la base le déclare reste relu.
- Spec et ticket : `docs/issues/relecture-index-supprimes/`.

### Ce qu'un projet fait pour en profiter

- Rien : le skill se lit dans le plugin.

## 9.41.0 — 2026-12-09

Le quatrième changement prévu pour la 9.39.0, livré à part : la 9.39.0 a été fusionnée avant lui.

### Ce qui change

- **Les cas rendus par le classeur de criticité, en CI** (skill `tickets`, `scripts/verify/cas-criticite.mjs`). Cas vécu dans un projet en régime 8 : le dernier bloquant d'une PR de documentation de plus de dix tours venait d'un cas rendu par le classeur, absent de la règle. Le script lit la section `## Criticité` du corps de la PR, et refuse chaque cas de la dernière sortie du classeur qui n'est ni dans `cases` de la règle, ni sous `extensions.casNonRetenus` (`[{ id, reason }]`, la clé libre du schéma d'Anchorpost, que la CLI accepte) avec sa raison. Le job `qualite` le joue sur toute PR, documentation seule comprise, sous les deux CI. `perimetre.mjs` y écrit le corps de la PR (`corps`). L'en-tête se lit par `casDeRegle` (`double-relecture.mjs`).

### Ce qu'un projet fait pour en profiter

- Reposer `scripts/verify/cas-criticite.mjs` (`tickets poser`), `scripts/ci/perimetre.mjs` et `scripts/chaine/double-relecture.mjs`, puis ajouter l'étape « Cas rendus par le classeur de criticité (PR) » au job `qualite` de la CI posée (`.circleci/config.yml` ou `.github/workflows/ci.yml`). Un cas rendu non retenu s'écrit sous `extensions.casNonRetenus` de la règle.

## 9.39.0 — 2026-12-08

Cas vécu : une PR de documentation seule d'un projet en régime 8, d'une quarantaine de fichiers, a enchaîné plus de dix tours de relecture en une journée. Trois réglages coupent ces tours (décisions de l'architecte du 2026-12-08, au nom du produit).

### Ce qui change

- **Aucun tour neuf tant que le tour précédent attend un verdict** (skill `relecteur`, `decision-relecteur.mjs`). Un push pendant un tour ne relance plus rien avant que ce tour s'achève, par son verdict, son délai ou une session hors service (raison `attente-du-tour-precedent`). Un tour déjà refusé a son issue : le tour neuf part sans attendre ses autres verdicts.
- **Après le plafond, un cas manquant part en suite** (skill `relecture`). Après une décision de plafond finale ou le plafond d'office, un constat de l'axe Règles métier qui ne cite que des critères de complétude des cas part sous « Relevés tardifs », même sur une règle haute. La liste se lit dans la grille (ligne « Critères de complétude des cas : `M2`. »). La session écrit la décision dans `<brouillons>/plafond.txt`, et `gestes.sh controle` refuse le même bloquant admis `règle haute`.
- **Refus d'une PR de documentation trop grande** (skills `relecteur` et `fusionner`). Nouvelle sous-clé facultative `relecture.tailleDocumentation`, `{ "fichiers": <n> }`, sans valeur par défaut : sans elle, pas de contrôle. Au-delà, le Relecteur ne distribue pas la PR, écrit `Taille dépassée — <k> fichiers, plafond <n>` avec un découpage proposé par règle (un groupe par fichier de règle, avec les specs et tickets qui la citent, le reste à part), et pose `à-reprendre`.
- **Non livré : le contrôle des cas rendus par le classeur de criticité.** La clé décidée, `casNonRetenus`, est refusée par le schéma strict de la CLI Anchorpost (2.0.4) ; la décision est demandée au produit (`docs/issues/couper-les-tours/`).
- Spec et tickets : `docs/issues/couper-les-tours/`.

### Ce qu'un projet fait pour en profiter

- Reposer les scripts de la chaîne (`fusionner poser` : `decision-relecteur.mjs`, `revue-exigee.mjs`), l'ADR de la relecture indépendante (point 15) et la méthode.
- Pour limiter la taille d'une PR de documentation, poser `"tailleDocumentation": { "fichiers": <n> }` sous `relecture` dans `.claude/chaine.json`.

## 9.38.1 — 2026-12-08

### Ce qui change

- **Index générés hors du diff propre du Relecteur** (skill `relecteur`, `relecteur.mjs`). Cas vécu dans un projet en régime 8 : une PR de documentation vers develop touchait une règle. Le hook pre-push exigeait un index généré à jour ; l'auteur l'a régénéré et commité, et le Relecteur a écrit « Périmètre dépassé » sur cet index. La PR ne pouvait plus passer. Le diff propre que lit le Relecteur ne compte plus les index générés que la base déclare par un chemin littéral avec une `commande` (`lireBase` de `revue-exigee.mjs`, la liste que `C1` et le capitaine régénèrent), vers develop comme vers un sujet. Un index déclaré sans `commande`, ou par un motif, reste au diff propre.
- Ticket : `docs/issues/relecteur-index-generes/`.
- **Relance CircleCI, recette de l'admin** (skill `socle-chaine-de-production`, `chaine-admin.md`, case 3 bis). Une organisation CircleCI de type OAuth peut aussi utiliser le déclencheur « PR marked ready for review » : un admin installe une fois l'application GitHub de CircleCI, puis crée un pipeline GitHub App à côté du pipeline OAuth, avec ce seul déclencheur (https://circleci.com/docs/guides/integration/using-the-circleci-github-app-in-an-oauth-org/). La recette propose d'abord ce déclencheur, pour les deux types d'organisation. Le workflow `relancer-circleci.yml` et son secret ne restent qu'en repli. Limites écrites : une option par déclencheur ; une PR de fourche ne déclenche rien ; une config qui lit `pipeline.event.github.*` filtre d'abord `pipeline.event.name == "pull_request"`, ce que fait le gabarit.

### Ce qu'un projet fait pour en profiter

- Rien à reposer : le Relecteur joue son script depuis le plugin.
- Reposer `docs/agents/chaine-admin.md` et l'ADR de la CI. Sous CircleCI, l'admin joue la case 3 bis de la recette : le déclencheur, ou le workflow en repli.

## 9.38.0 — 2026-12-08

Circuit des sous-PR en brouillon : une sous-PR ne passe la CI complète qu'une fois (décisions du produit du 2026-12-08, `P-79`). Spec et ticket : `docs/issues/circuit-des-brouillons/`.

### Ce qui change

- **Une PR reste en brouillon jusqu'à sa validation**, une seule règle pour les deux régimes. La session ne la sort jamais du brouillon : elle pousse, joue le pré-contrôle (qui accepte désormais un brouillon) et demande la relecture sur sa PR en brouillon (en régime 7, pose `à-fusionner` sur son brouillon). Le Relecteur relit les brouillons. La revue de ticket se joue avant la demande de relecture.
- **Un brouillon n'est pas vérifié** (`perimetre.mjs`, skill `socle-chaine-de-production`). Sur une PR en brouillon, chaque job s'arrête vert tout de suite, sans rien vérifier, sous GitHub Actions comme sous CircleCI, où `perimetre` était rouge. Ce vert ne prouve rien et n'est jamais lu comme une preuve : le capitaine refuse un brouillon, GitHub n'en fusionne aucun, et le capitaine ignore désormais tout check commencé avant la dernière sortie du brouillon de la PR (`checks_commit`, événement `ready_for_review`). L'exception est écrite dans l'ADR de la chaîne et dans celui de la CI.
- **Le capitaine sort du brouillon les PR qui portent `à-fusionner`** (skill `fusionner`). `file.sh` les lit « brouillon validé ». La boucle écrit `[#n] À SORTIR DU BROUILLON (<base>, validée le <date>)` : chaque PR vers develop, et une sous-PR par sujet, la première validée, quand le sujet n'a aucune sous-PR en route ; les autres attendent leur tour. L'agent capitaine fait le geste par l'outil GitHub MCP `update_pull_request` (`draft: false`) ; en session cloud, la route `gh api -X POST repos/{owner}/{repo}/pulls/<n>/ccr/ready_for_review` sert de repli, propre à cet environnement, pas une route de GitHub (une réponse 404 ou 405 renvoie à `update_pull_request`, et le capitaine le signale à l'architecte). Puis la boucle met la PR à jour, la CI complète tourne une fois, et la PR est fusionnée.
- **La sortie du brouillon lance la CI, sans jeton CircleCI dans aucune session.** Sous GitHub Actions, `ready_for_review` relance déjà tout. Sous CircleCI : (a) organisation GitHub App, le déclencheur « PR marked ready for review » du projet, que `perimetre` lit comme une PR ; (b) organisation OAuth, le workflow `.github/workflows/relancer-circleci.yml`, posé avec la variante CircleCI, qui appelle l'API de CircleCI avec le secret du dépôt `CIRCLECI_TOKEN`. Ce workflow n'est pas une CI : il ne vérifie rien. Le gate `actions-durcie` et `check:actions` sont posés pour lui sous CircleCI aussi.
- **GitHub refuse la sortie du brouillon au capitaine** : pas de réouverture, qui perdrait les distributions et le verdict ; il l'écrit à l'admin. Le repli A-38 de la méthode (fermer, rouvrir hors brouillon) ne vaut plus que pour une sortie du brouillon avant toute relecture.

### Ce qu'un projet fait pour en profiter

- Reposer les scripts de la chaîne : `scripts/chaine/` (`fusionner` et `sujet`), et `scripts/ci/perimetre.mjs` (`socle-chaine-de-production`). Reposer la méthode (`docs/agents/chaine-de-production.md`), le fragment de `CLAUDE.md`, `docs/agents/issue-tracker.md` et les deux ADR.
- Sous CircleCI : poser `.github/workflows/relancer-circleci.yml`, `scripts/verify/actions-durcie.mjs` et son banc, le script `check:actions` et son étape dans `scripts/check.mjs` (étape 6 du socle de la chaîne). Puis jouer la case « Relance CircleCI » de `docs/agents/chaine-admin.md` selon le type de l'organisation CircleCI : **(a)** organisation GitHub App, ajouter au projet le déclencheur « PR marked ready for review » et désactiver le workflow de relance ; **(b)** organisation OAuth, créer le secret du dépôt `CIRCLECI_TOKEN` (Settings → Secrets and variables → Actions).
- Jouer la case « Sortie du brouillon par le capitaine » de `docs/agents/chaine-admin.md` : le compte du capitaine peut sortir une PR du brouillon.
- Ajouter `À SORTIR DU BROUILLON` au filtre du `Monitor` du capitaine (skill `fusionner`).

## 9.37.0 — 2026-12-08

### Ce qui change

- **Le nombre de relectures exigé a une seule source, le Relecteur** (skills `relecteur` et `fusionner`). Cas vécu dans un projet en régime 8 : une PR de mise à niveau de la chaîne exigeait une relecture chez le Relecteur et deux chez le capitaine, qui recalculait « double relecture exigée » avec les scripts de la branche de la PR ; elle est restée bloquée. Le Relecteur écrit désormais le nombre qu'il calcule depuis la base dans chaque distribution, en dernier : ` — exigés <n>`. Le capitaine (`passer.sh`, `sujet.sh fusionner`, par `revue-exigee.mjs`) ne le recalcule plus : il lit celui du tour qui juge le sommet, « même contenu propre » compris, et compte autant de verdicts validés de sessions distinctes. Le motif d'un renvoi dit d'où vient le nombre.
- **Un tour distribué avant cette version** (une PR en vol) : le capitaine calcule le nombre avec le `double-relecture.mjs` de `origin/<base>`, lu dans git, jamais celui d'à côté. Ces PR ne repassent pas en relecture.
- **Une exigence qui change en cours de tour** (décision de l'architecte, `P-79`). La valeur qui compte est la dernière que le Relecteur a écrite pour le tour : quand il valide avec un autre nombre que celui que le tour porte, il écrit `Validation — tour <k> — sommet <sha> — exigés <n>`, avec l'étiquette `à-fusionner` ou seule. Le capitaine lit la plus récente et ne la compare à aucun calcul : aucune boucle.
- **Le capitaine joue depuis la base les scripts qui jugent** (`P-79`). Lancés à la main depuis le worktree du capitaine, `passer.sh` et `sujet.sh fusionner` jouaient, après `git switch -C capitaine/<n>`, le `revue-exigee.mjs` de la branche de la PR au contrôle d'avant la fusion. `revue-exigee.mjs` et `chemins-sensibles.mjs` se lisent désormais dans `origin/<base>`, extraits dans un dossier temporaire (`outils_de_la_base` de `github.sh`). La boucle jouait déjà une copie de develop ; pour une sous-PR, c'est désormais le sujet.
- Spec et ticket : `docs/issues/relectures-exigees-une-source/`.

### Ce qu'un projet fait pour en profiter

- Reposer les scripts de la chaîne (`fusionner poser` : `decision-relecteur.mjs`, `revue-exigee.mjs`, `github.sh`, et leurs bancs ; `sujet poser` : `sujet.sh`), dans une seule PR : un `decision-relecteur.mjs` d'avant lirait une distribution neuve comme presque à la forme. Le Relecteur écrit la valeur dès que le `decision-relecteur.mjs` du projet la connaît.
- Reposer l'ADR de la relecture indépendante (point 13).

## 9.36.0 — 2026-12-08

### Ce qui change

- **Seule la dernière déclaration de périmètre compte** (skills `fusionner` et `relecture`, `decision-relecteur.mjs`). Cas vécu dans un projet en régime 8 : la première déclaration `Périmètre — …` d'une PR de documentation était fausse, et elle bloquait la PR à jamais, même après une déclaration corrigée : seule la première comptait, et un commentaire ne se modifie pas. Désormais, le Relecteur et la session de relecture retiennent la dernière déclaration à la forme, intacte. Une déclaration fausse se corrige par une déclaration neuve, puis une nouvelle demande de relecture. Une déclaration plus ancienne, juste, presque à la forme ou modifiée, ne compte plus. Le corps de la PR ne compte jamais. Une déclaration neuve après un tour fait relire le diff entier au tour suivant, comme avant.
- Spec et ticket : `docs/issues/perimetre-derniere-declaration/`.

### Ce qu'un projet fait pour en profiter

- Reposer les scripts du capitaine (`scripts/chaine/decision-relecteur.mjs`, étape 0 de `fusionner`) et `docs/agents/chaine-de-production.md` (`socle-chaine-de-production`).

## 9.35.0 — 2026-12-08

Un défaut relevé en exploitation : dans un projet en régime 8, Prettier avait reformaté les copies des scripts du plugin. Elles n'étaient plus identiques au plugin, et environ 10 000 lignes de scripts sont entrées dans le diff relu d'une PR de mise à niveau de la chaîne (plus de 300 $ de relecture sur dix tours).

### Ce qui change

- **Le bloc des scripts posés, écrit par les skills** (skill `tickets`, `scripts/docs/poses-du-plugin.mjs`). L'outil écrit ou met à jour le bloc `socle:poses-du-plugin` de `.prettierignore` : les dossiers de `scripts/` que le plugin pose. Prettier, lint-staged et ESLint ne touchent alors jamais ces copies. Il ne touche rien hors du bloc, garde les fins de ligne, et un second passage ne change rien. Chaque étape « poser » d'un skill qui pose des scripts le joue : `tickets`, `socle-chaine-de-production`, `socle-tests`, `anchorpost`, `fusionner`, `sujet`, `revue-adversariale`, `revue-de-ticket`, `relecture`, et `socle-monorepo` à une repose.
- **`check:tickets` vérifie le bloc** (`poses-du-plugin.mjs --check`) : un bloc absent ou différent rougit `pnpm check`, avant toute relecture.
- **Le hook d'après-édition** (`scripts/agent/apres-edition.mjs`, par `regles.mjs`) ne passe plus à Prettier un fichier des dossiers posés, même sans le bloc.
- **Copie reformatée** (skill `relecture`, geste `diff`). Un fichier changé sous les dossiers posés, dont le contenu est celui d'un fichier du plugin de même nom à la mise en forme près, est nommé « copie reformatée » (`reformatees.txt`), avec le remède. Il reste relu : la comparaison est approchée. Le verdict le nomme, ligne « Copies reformatées du plugin, relues ».

### Ce qu'un projet fait pour en profiter

- Reposer `scripts/docs/` (skill `tickets`), puis jouer `node scripts/docs/poses-du-plugin.mjs`. Les chemins ajoutés à la main au `.prettierignore` pour les copies peuvent alors être retirés.
- Reposer les copies que Prettier a reformatées (`scripts/chaine/`, `agent/`, `verify/`, `docs/`, `github/`, `ci/`), dans la même PR.
- Ajouter `node scripts/docs/poses-du-plugin.mjs --check` au script `check:tickets` de `package.json`, après `node scripts/verify/tickets.mjs`.
- Reposer `scripts/agent/regles.mjs` (skill `socle-chaine-de-production`, étape 2.4).

## 9.34.0 — 2026-12-08

### Ce qui change

- **Relecture après une simple mise à jour avec la base** (skill `relecture`, geste `delta`). Cas vécu dans un projet en régime 8 : un tour dont le seul changement était la fusion de develop dans la branche a relu toute la PR, pour 37 $. Deux causes, relevées dans le code : après un tour validé, la session n'avait pas de tour précédent et relisait le diff entier ; après un tour refusé, le geste se repliait sur le diff entier dès que la base touchait un fichier de la PR, même sans conflit. Désormais, quand le nouveau sommet ne diffère du sommet relu que par des fusions de la base (et des commits qui ne régénèrent que des index dispensés), le tour relit seulement la résolution de chaque fusion (`git show --remerge-diff`, vide sans résolution à la main), que l'axe Règles lit, et les fichiers dont le diff propre a changé, avec leur diff au sommet. Ce que la base apporte n'est plus relu. Après un tour validé, la session joue le geste sur le sommet de ce tour, suivi du mot `fusion` : tout autre changement que la fusion de la base se relit en entier, comme avant.
- Spec et ticket : `docs/issues/relecture-fusion-de-la-base/`.

### Ce qu'un projet fait pour en profiter

- Rien à reposer : le geste se joue depuis le plugin. Reposer l'ADR de la relecture indépendante (point 11) pour qu'elle le dise.

## 9.33.0 — 2026-12-08

### Ce qui change

- **Lots de la relecture découpés aussi sur la taille des fichiers entiers** (skill `relecture`, `gestes.sh`). Un axe lit le diff de son lot et les fichiers entiers que ce diff touche. Le découpage ne comptait que les lignes du diff : sur un projet en régime 8, un lot de l'axe Tickets de moins de 2 000 lignes portait de longs tickets, et son dernier fichier n'a jamais été lu ; la relecture, incomplète, a été rejouée. Un second plafond s'ajoute : 200 000 octets de fichiers entiers par lot (valeur acceptée par le produit), parce qu'un lot doit tenir dans une lecture complète par le sous-agent ; il se compte en octets, pas en lignes, parce qu'une ligne de prose fait plusieurs centaines d'octets. La taille de chaque fichier se lit au sommet (un fichier supprimé ou binaire compte 0). Une zone tient entière dans un lot sous les deux plafonds ; un fichier qui passe seul l'un des deux est seul dans son lot. Le diff relu, le delta et la résolution se découpent ainsi. Sous ce plafond, les lots sont ceux d'avant.

### Ce qu'un projet fait pour en profiter

- Rien : la session de relecture joue le script depuis le plugin.

## 9.31.1 — 2026-12-07

### Ce qui change

- **Exemple du gabarit de ticket** (skill `tickets`, `docs/agents/gabarits/ticket.issue.md`). Le gabarit citait en exemple le chemin `apps/api/src/licence.spec.ts`, absent des projets. Le contrôle des renvois d'un projet (`references-agent`) le refusait comme fichier introuvable. L'exemple s'écrit désormais `apps/api/src/<module>.spec.ts`, que le contrôle ignore.

### Ce qu'un projet fait pour en profiter

- Reposer `docs/agents/gabarits/ticket.issue.md`.

## 9.31.0 — 2026-12-07

Neuf défauts relevés en exploitation de la chaîne, chacun avec son test.

### Ce qui change

- **Arbitrage après une panne de relecture** (skill `relecteur`, `decision-relecteur.mjs`). Après `Relecture en panne`, le Relecteur ne faisait plus rien, même une fois la panne arbitrée : deux PR sont restées sans session de relecture. Un commentaire `Arbitrage — …` écrit après la panne du tour rouvre la distribution : chaque avis a de nouveau un remplacement, puis la panne se signale de nouveau.
- **Accord par ticket** (skill `relecture`, geste `accord`). Sur une PR qui cite plusieurs tickets, le geste nomme pour chaque chemin sensible le ou les tickets dont la ligne `Sensibles:` le couvre, ou « aucun ticket ». Il utilise le lecteur de la garde du capitaine (`chemins-sensibles.mjs`).
- **Tests `*.e2e.ts`** (skill `tickets`). Le gate reconnaît un test de bout en bout nommé `*.e2e.ts` comme preuve, comme `*.e2e-spec.ts`. Le commentaire de `sujet.sh` qui parlait d'E2E sautés dit désormais le périmètre de la CI.
- **Numéro déjà pris dans un sujet** (skill `tickets`, `ticket-libre.mjs`). Cas vécu : un ticket a été numéroté depuis develop sur un numéro qu'un autre ticket, créé sur une branche de sujet et pas encore livré, portait déjà. La réservation relève chaque fichier de ticket du numéro, sur l'arbre de travail, `origin/develop` et chaque `sujet/*`. Deux fichiers différents : le numéro est pris, et la sortie dit `next-id`.
- **Ligne `.gitattributes` d'un index** (skill `socle-chaine-de-production`). `check:index-fusion` refusait déjà une ligne `merge=index-genere` manquante. Son message dit désormais de la committer dans la même PR que l'index. Le critère `D4` de la relecture le vérifie.
- **Titre d'une livraison trop long** (skill `fusionner`, `passer.sh`, `titre-court.mjs`). Une livraison de sujet au titre de plus de 120 caractères, avec ` (#n)`, était renvoyée ; aucune session n'en étant l'auteur, elle restait sans suite. Le capitaine raccourcit lui-même son titre avant la CI : il garde le préfixe Conventional Commits, coupe à un mot et termine par « … ». Une PR ordinaire reste renvoyée.
- **Arbitrage abîmé** (skills `relecteur` et `fusionner`). Un arbitrage sans la forme de sa marque rendait la PR illisible pour toujours, car un commentaire d'arbitrage ne se modifie pas. La cause dit désormais le remède : réécrire l'arbitrage dans un commentaire neuf, puis `relecteur.mjs ecarter <n> <id>`. La commande écrit `Marque écartée — commentaire <id> : …` et refuse tout commentaire qui n'est pas un arbitrage illisible.
- **Reprise des scripts du plugin** (skill `relecture`, geste `diff`). Un fichier changé sous un dossier que le plugin pose, dont l'empreinte au sommet est celle d'un fichier du plugin, est une copie conforme : il sort du diff relu (`copies.txt`), et le verdict le nomme. Une copie adaptée reste relue. Un cas a coûté 52 $ en relecture ligne à ligne.
- **C1 en CI** (skill `socle-chaine-de-production`, `scripts/ci/index-a-jour.sh`). Le contrôle des index générés est joué dans le job exigé `qualite`, sur toute PR, sous CircleCI comme sous GitHub Actions, par le calcul du geste `c1`. La relecture garde son geste.

### Ce qu'un projet fait pour en profiter

- Reposer les scripts de la chaîne : `scripts/chaine/` (`fusionner`, avec `titre-court.mjs`, et `sujet`), `scripts/docs/ticket-libre.mjs` et `scripts/verify/tickets*.mjs` (`tickets`), `scripts/docs/index-fusion.mjs` et `scripts/ci/index-a-jour.sh` (`socle-chaine-de-production`).
- Ajouter l'étape « Index générés à jour (C1, PR) » au job `qualite` de la CI posée (`.circleci/config.yml` ou `.github/workflows/ci.yml`). Une commande d'index qui exige un service absent du job, une base de données par exemple, y échoue et se dit.

## 9.30.0 — 2026-12-07

Trois suites de l'audit de la relecture, acceptées par le produit : la CI refuse ce qu'une machine sait juger des critères `S19` et du glossaire, et un en-tête de règle illisible ; l'ADR de la relecture indépendante dit juste quand une PR se relit en entier.

### Ce qui change

- **Critères vérifiés par la machine** (recommandation 4, skill `socle-chaine-de-production`). Le script `scripts/verify/criteres-diff.mjs` lit le diff d'une PR contre sa base. La CI le joue sur toute PR, dans le job `qualite`, sous CircleCI comme sous GitHub Actions (étape « Critères vérifiés par la machine (PR) »). Il refuse deux écarts :
  - **`S19`** : une expression régulière ajoutée dans un fichier de code de production qui lit un fichier, sans test du diff qui lui donne une entrée en CRLF. La dernière ligne sans fin de ligne et la variante la plus proche restent à la relecture : une machine ne sait pas les reconnaître sans se tromper. Dispense : une ligne ajoutée `S19 : sans objet — <raison>`.
  - **Glossaire** : un nom en code ajouté en double au glossaire, ou un type exporté ajouté dans `src/domain/` d'une app ou d'un paquet (hors `domain/shared/` et hors tests) dont le nom ne contient le nom en code d'aucune entrée. Par exemple, `LicenceId` et `LicenceRepository` sont couverts par l'entrée `licence`. Dispense : `hors glossaire : <raison>` sur la déclaration ou juste au-dessus.
  - La relecture juge la raison d'une dispense, et garde chaque critère entier. Les scripts posés par le plugin sont hors règle, comme pour `S11`. Le critère `S19` (revue adversariale) et le critère `D1` (revue de ticket) le disent.
- **En-tête de règle illisible** (recommandation 7, skill `tickets`). En régime 8, le gate des tickets lit l'en-tête de chaque fichier de règle du registre avec le lecteur du calcul de la double relecture. Un en-tête illisible fait échouer la CI, avec le fichier et la ligne. Avant, il passait : le calcul exigeait seulement deux relectures sur chaque PR qui touchait la règle, sans que l'en-tête soit corrigé. Sans `scripts/chaine/double-relecture.mjs`, le gate le dit et ne juge pas les en-têtes.
- **ADR de la relecture indépendante, point 11.** « Une PR qui exige deux relectures (règle haute) se relit en entier » était inexact depuis le réglage `relecture.double` `sensibles`. La parenthèse renvoie désormais au point 13 et donne les causes : chemin sensible, migration, `Relecture: double`, descente d'une règle haute, en-tête de règle illisible, et la criticité haute au réglage `criticite`.

### Ce qu'un projet fait pour en profiter

- Reposer l'étape 6 de `socle-chaine-de-production` : `scripts/verify/criteres-diff.mjs` et son banc, le script `check:criteres-diff` de `package.json`, et l'étape de la CI (`.circleci/config.yml` ou `.github/workflows/ci.yml`).
- Reposer `scripts/verify/tickets.mjs` (skill `tickets`), puis corriger chaque en-tête de règle que `pnpm check:tickets` nomme.
- Reposer l'ADR de la relecture indépendante (point 11), les critères de la revue adversariale (`S19`) et ceux de la revue de ticket (`D1`).

## 9.29.0 — 2026-12-07

Relecture allégée, trois décisions du produit, chacune réglable dans le contrat (`.claude/chaine.json`, clé `relecture`) : une relecture par défaut et deux pour le code sensible ; deux tours au plus pour une PR de documentation ; la forme ne bloque à aucun tour.

### Ce qui change

- **Une relecture, deux pour le code sensible** (`relecture.double`, `sensibles` par défaut). `double-relecture.mjs` lit le contrat sur la base et sur develop, et exige deux relectures pour un chemin sensible (`cheminsSensibles`, même motif que `revue-exigee.mjs`), une migration (`migrations`, `apps/api/src/db/migrations/` par défaut), `Relecture: double`, un ticket introuvable, une descente de règle haute ou un en-tête de règle illisible. La criticité haute seule ne l'exige plus. `criticite` garde l'ancien calcul (plus les deux causes nouvelles). Le Relecteur, le capitaine, `corrections-de-forme` et la session de relecture lisent ce même calcul. La garde des tickets n'exige plus `Relecture: double` pour une règle haute, sauf au réglage `criticite`.
- **Deux tours pour une PR de documentation** (`relecture.plafondTours`, `{ "documentation": 2, "code": 3 }` par défaut). Le Relecteur plafonne au second tour refusé une PR que `perimetre` dit de documentation ; la suite (plafond d'office, `Décision de plafond`) ne change pas. `decision-relecteur.mjs` reçoit le plafond (`plafond`, 3 sans lui).
- **La forme ne bloque à aucun tour.** `D7` entier, `S11` dans le code de test, un renvoi de ligne, la mise en page d'un document vont à la passe de forme, dès le premier tour. `gestes.sh controle` refuse un bloquant qui cite `D7`, ou `S11` sur un fichier de test. `S11` dans le code de production reste bloquant (ADR de la langue des identifiants).
- `revue-exigee.mjs` et `relecteur.mjs` valident les deux sous-clés : mal formées, la clé est illisible. ADR de la relecture indépendante (points 2, 5, 13 et 14), gabarit du contrat, méthode, `CONTEXT.md` (« Double relecture exigée », « Constat de forme »).

### Ce qu'un projet fait pour en profiter

- Reposer les scripts de la chaîne (`poser` de `socle-chaine-de-production`, de `fusionner` et de `tickets`) : sans eux, l'ancien calcul reste. Ajouter, si l'on veut l'écrire, `"double": "sensibles"` et `"plafondTours": { "documentation": 2, "code": 3 }` sous `relecture` : les défauts s'appliquent sans. Un projet qui veut garder la double relecture des règles hautes écrit `"double": "criticite"`.
- Reposer l'ADR de la relecture indépendante pour qu'elle dise les points 13 et 14.

## 9.28.0 — 2026-12-07

Mineure : une livraison de sujet ne contient que des commits déjà relus ; le capitaine refuse celle qui porte un commit poussé à la main sur sa branche.

### Ce qui change

- **Le défaut** : une livraison de sujet entre dans develop sans relecture propre, puisque chaque sous-PR du sujet a été relue. Sur un projet, une session a poussé directement un commit ordinaire (un parent, une valeur de test changée) sur la branche `livraison/<nom>-<date>` : ce commit n'est passé par aucune relecture, et sa valeur fausse a cassé la compilation d'un autre sujet.
- **Décision du produit : ces commits sont interdits.** Une correction passe par une sous-PR vers le sujet, qui est relue ; la livraison ne contient que des commits du sujet et des commits que l'outillage produit lui-même.
- **`commits_hors_sujet <nom> <sommet>`** (skill `fusionner`, `github.sh`) : chaque commit du sommet absent d'`origin/develop` est atteignable depuis `origin/sujet/<nom>` (le sujet n'avance que sans force : il contient le sommet que la livraison a pris), ou est un commit de l'outillage, jugé commit par commit : une fusion de develop (second parent sur la ligne des premiers parents de develop, arbre = fusion calculée de ses parents aux index générés près, la forme de `meme-contenu.sh`), ou un commit à un parent qui ne touche que des index générés dispensés (`docs: régénère les index avant la livraison`, `… après mise à jour avec develop`). La dispense des index est celle que `livraison_intermediaire` appliquait déjà à l'arbre de la livraison, sortie dans `hors_index_dispenses` et partagée par les deux.
- **`passer.sh`** joue ce contrôle sur toute tête `livraison/<nom>-<date>` dont le sujet existe, dès l'éligibilité (`--eligibilite` compris), avant toute écriture : un commit étranger, sortie 4, et la boucle renvoie la livraison (`refus.sh`) avec un motif d'une ligne qui nomme chaque commit (sha court et sujet) et le remède : fermer la PR, faire la correction par une sous-PR vers `sujet/<nom>`, puis relivrer. Une telle livraison n'est plus relue en entier à la place. Contrôle illisible (réf absente, git en échec) : sortie 3, la boucle s'arrête. Le sujet se rapatrie par un refspec explicite.
- **Documentation** : la règle dans les skills `sujet` (« Livrer ») et `fusionner` (« Le verdict »), et dans l'ADR « relecture indépendante » du socle (point 4).
- **Hook d'agent** : aucun refus de `git push` vers `livraison/*` n'est ajouté. Sans `gh` utilisable, `sujet.sh livrer` d'une livraison intermédiaire demande à la session de pousser elle-même la branche jetable (`git push origin <sha>:refs/heads/livraison/…`) ; un refus simple casserait ce chemin, et le contrôle du capitaine couvre aussi un push humain.

### Ce qu'un projet fait pour en profiter

- **Reposer `scripts/chaine/`** (`/maj-skills:fusionner poser`, avec `sujet.sh` du skill `sujet`) : `github.sh`, `passer.sh` et le banc `fusionner.test.mjs`. La boucle se relance d'elle-même sur la version de develop dès que la PR qui la repose y est entrée.
- Reposer le point 4 de l'ADR « relecture indépendante » du socle.
- Une livraison ouverte avant la mise à jour qui porte un commit hors sujet sera renvoyée au passage suivant : la fermer, faire passer la correction par une sous-PR vers le sujet, puis relivrer.

## 9.27.0 — 2026-12-07

Mineure : chaque variable que la configuration de l'API exige en production atteint chaque conteneur ou job qui lance l'API ; un test du socle le vérifie dans les fichiers de déploiement.

### Ce qui change

- **La règle** (skill `socle-nest-hexagonal`, section « La règle — chaque variable exigée en production atteint chaque conteneur », et `apps/api/CLAUDE.md`). Cas vécu sur un projet : une PR a rendu deux variables obligatoires en production dans le schéma de configuration ; un job de migrations qui lance la même image ne les recevait pas, et les fichiers de déploiement n'étaient pas dans le diff. Aucun relecteur ne pouvait le voir.
- **La liste vient du schéma** : `env-configuration.ts` sépare la forme (`EnvShape`) du durcissement et exporte `productionRequiredVariables`, les variables dont le schéma refuse l'absence (`config/required-variables.ts`). Aucune liste recopiée.
- **La déclaration** : `config/deployment.ts` déclare le format et les fichiers de déploiement, `format: null` à la pose.
- **Le test** `config/deployment-env.spec.ts` : lit les fichiers déclarés, retient tout conteneur qui lance l'image de l'API, nomme chaque variable qui manque à chacun. Sans format déclaré, un `it.todo` qui cite `SPEC_ALL_SOC-1.02` (l'hébergement), visible à chaque `pnpm test`.
- **Un lecteur Docker Compose** sans dépendance (`utils/tests/deployment/compose-reader.ts` : `environment`, `env_file`, ancres et `<<`, `extends` dans le même fichier, fichiers fusionnés), qui refuse avec sa ligne une forme YAML qu'il ne sait pas lire. Le contrat d'un lecteur, et comment en écrire un pour un autre format : `utils/tests/deployment/production-variables.ts`. Banc : `skills/backend/socle-nest-hexagonal/scripts/deploiement.test.mjs`.
- **Le ticket `2`** (hébergement, `socle-monorepo`) dit comment brancher le test, et d'ajouter les fichiers de déploiement aux entrées de la tâche `test` de l'API (cache de Turborepo).

### Ce qu'un projet fait pour en profiter

- Reposer, par une PR vers `develop`, les fichiers de `apps/api/src/config/` (`env-configuration.ts` : la séparation `EnvShape` et l'export, en gardant ses propres variables ; `required-variables.ts`, `deployment.ts`, `deployment-env.spec.ts`) et `apps/api/src/utils/tests/deployment/`, puis la ligne de `apps/api/CLAUDE.md`.
- Hébergement décidé : déclarer le format, les fichiers et l'image dans `deployment.ts`, puis `apps/api/turbo.json` (`$TURBO_ROOT$/<chemin>` dans les `inputs` de `test`). Un rouge nomme le conteneur et la variable qui manque. Un format autre que Compose : écrire son lecteur selon `production-variables.ts`.

## 9.26.0 — 2026-12-07

Mineure : à partir du deuxième tour de relecture, seuls deux types de constats bloquent, la sécurité à tout tour ; chaque bloquant d'un tour borné dit ce qui l'admet, et la commande de contrôle du verdict le vérifie.

### Ce qui change

- **La règle** (skill `relecture`, étape 7). Correctif venu de la chaîne d'un projet. À partir du deuxième tour, un constat ne bloque que s'il est un bloquant du tour précédent non corrigé, ou un défaut dans ce qui a changé depuis le sommet relu au tour précédent ; tout autre défaut devient un doute (« Relevés tardifs »), que l'auteur recopie en suite dans la section `## Comments` de son ticket, et le verdict peut être `validé` avec eux, sans nouveau tour. La sécurité bloque à tout tour ; une règle métier de criticité haute et `U4` aussi, comme avant. C'est la règle du plafond appliquée dès le deuxième tour : la description du plafond dit maintenant qu'il la resserre (les lignes modifiées et les bloquants non levés n'y bloquent plus), et non une règle à part.
- **Le verdict** (`references/verdict.md`). À un tour borné (« Relevés tardifs » porte un nombre, 0 compris), la dernière cellule de chaque bloquant finit par `; admis : repris`, `; admis : modifiée`, `; admis : sécurité` ou `; admis : règle haute` ; après le plafond, seules les deux dernières. « Relevés tardifs » ne dit plus « sans objet » pour une PR de code : la borne joue sur toute PR.
- **`gestes.sh controle`** refuse, à un tour borné, un bloquant sans cette mention, un nombre de relevés tardifs qui n'est pas celui de leurs puces, et une ligne sous « Relevés tardifs » qui n'est pas une puce. « sans objet » (premier tour, `depuis` en échec) n'exige rien.
- `SKILL.md` et l'ADR de la relecture indépendante (`socle-chaine-de-production`, point 11) le disent.

### Ce qu'un projet fait pour en profiter

- Rien à reposer : la session de relecture lit le skill et joue `gestes.sh` depuis le plugin, à sa version.
- Facultatif : reposer le point 11 de l'ADR de la relecture indépendante (gabarit de `socle-chaine-de-production`).

## 9.25.0 — 2026-12-07

Mineure : une PR mise à jour avec sa branche de destination garde son verdict validé quand ses changements propres restent identiques (`git range-diff`) ; seule la CI repasse.

### Ce qui change

- **`meme-contenu.sh`** (skill `fusionner`), le calcul que le capitaine (`tourValide`, `revue-exigee.mjs`) et le Relecteur (règle 2 de `decision-relecteur.mjs`, `relecteur.mjs`) partagent déjà. Cas vécu sur un projet : une PR validée, mise à jour avec sa branche de destination par une autre voie qu'une fusion nue de la cible, recevait un nouveau tour de relecture complet. Le calcul ne disait `même` que si chaque commit de V à T était une fusion nue de la cible ou un commit d'index. Il a maintenant un second critère, quand le premier dit `différent` : l'arbre de V et celui de T, chacun posé sur sa base de fusion avec la cible, se comparent par `git range-diff` ; identiques (`=`), et chaque binaire changé aux mêmes objets des deux côtés, le calcul dit `même`, sa raison commence par « changements propres identiques ». Ainsi une fusion de l'auteur en conflit résolue sans toucher au changement de la PR, une PR réappliquée sur la cible, des commits qui s'annulent ou une sous-PR qui a fusionné develop avant que son sujet le reçoive gardent le verdict. Un conflit résolu autrement, un test modifié, une ligne voisine changée par la cible, un binaire écrasé que la cible avait changé relancent la relecture. `illisible` ne passe jamais par le second critère.
- `CONTEXT.md` (« Même contenu propre »), `fusionner/SKILL.md`, `fusionner/references/CONTENU.md` et l'ADR de la relecture indépendante (`socle-chaine-de-production`) disent le second critère.

### Ce qu'un projet fait pour en profiter

- Reposer `scripts/chaine/meme-contenu.sh` et son banc (étape 0 de `fusionner`), par une PR vers `develop` dont le ticket couvre `scripts/chaine/**` par sa ligne `Sensibles:`. Le capitaine et le Relecteur lisent ce fichier sur `develop` : le second critère vaut pour les deux dès sa fusion, sans autre pose.
- Le calcul demande toujours git ≥ 2.41 (`range-diff` y est).

## 9.24.0 — 2026-12-07

Mineure : un ticket prêt dit, avant le code, le test qui prouve chaque comportement attendu ; un sous-agent neuf le relit seul avant le lancement de la session qui le code.

### Ce qui change

- **Le gate `tickets` refuse un ticket `ready-for-agent` dont un comportement n'indique pas son test** (règle 17 de `scripts/verify/tickets.mjs`, `ecartsPreuvesDesSurfaces` de `tickets-regles.mjs`). Chaque ligne du tableau de `## Surfaces` est un comportement attendu ; sa colonne « Preuve » nomme le fichier de test entre accents graves ou le titre exact du test entre « » (le test peut ne pas exister encore). Seule exception, écrite dans le ticket et jamais par défaut : `sans test : <raison>`, pour un comportement vérifié à la main ou prouvé par un autre ticket, nommé ; sans raison, elle est refusée. Un `## Surfaces` sans tableau à colonne « Preuve », ou sans aucune ligne, est refusé aussi. Le message nomme le ticket, la ligne et le comportement. Les tickets `needs-triage`, `needs-info`, en cours ou faits ne sont pas jugés ; un ticket prêt gelé dans la dette non plus.
- **Le gabarit `ticket.issue.md`** dit la règle au-dessus du tableau de `## Surfaces`, avec une ligne d'exemple `sans test : <raison>` ; un cas attendu porté par un autre ticket s'écrit `sans test : prouvé par <ticket>`.
- **Le ticket relu seul, avant le code** : mode `avant <ID>` du skill `revue-de-ticket`. Un seul sous-agent `maj-skills:axe-de-relecture`, lancé avec `model: "sonnet"`, reçoit le contexte de `contexte-ticket.mjs` (le ticket, sa spec, ses règles citées) et une liste fermée de quatre critères bloquants : comportement sans test qui le prouve (A1), comportement ambigu (A2), contradiction avec une règle citée (A3), fichier sensible touché sans ligne `Sensibles:` (A4). Aucun diff. Chaque bloquant se corrige dans le ticket ; une ligne « Relu seul avant le code » va sous `## Comments`. Il se joue quand un ticket passe à `ready-for-agent`, avant le lancement de la session qui le code : par le conducteur au découpage (`chantier`, § 3, point 2 bis, avant la validation), par l'architecte sur un ticket hors chantier (`architecte`, § 5, qui remplace la relecture par un agent neuf sur Opus), et par toute session qui passe un ticket à `ready-for-agent` (`tickets`, Étape 2).
- **Le coût** : un sous-agent Sonnet par ticket, parfois deux après une correction, qui lit le ticket, ses règles citées, le contrat et au plus les fichiers que le ticket nomme ; jamais de diff ni de lecture du dépôt entier. Il déplace avant le code des constats qui coûtaient un tour de relecture du code.

### Ce qu'un projet fait pour en profiter

- Reposer `scripts/verify/tickets.mjs` et `tickets-regles.mjs` (`/maj-skills:tickets poser`, ligne `references/scripts/verify/*`) avec leurs bancs, et `docs/agents/gabarits/ticket.issue.md`, par une PR vers `develop` dont le ticket couvre `scripts/**` par sa ligne `Sensibles:` si le projet le range parmi ses chemins sensibles. Puis `pnpm check:tickets` : un ticket `ready-for-agent` d'avant cette version dont une ligne de `## Surfaces` n'a pas de test est refusé ; nommer son test, écrire `sans test : <raison>`, ou repasser le ticket en `needs-triage`. Un ticket prêt déjà gelé dans `tickets-dette.json` n'est pas jugé ; la dette ne grandit pas.
- Reposer `docs/agents/issue-tracker.md` (skill `tickets`) et le § 3 de `docs/agents/chaine-de-production.md` (skill `socle-chaine-de-production`), qui disent la règle et l'étape.
- Rien à reposer pour le mode `avant` : il se lit dans le plugin, et `contexte-ticket.mjs` est déjà posé par `revue-de-ticket`.

## 9.23.1 — 2026-12-07

Correctif : l'accord des fichiers sensibles (`C3`) d'une PR qui cite plusieurs tickets se lit ticket par ticket.

### Ce qui change

- **`gestes.sh accord`** (skill `relecture`). Cas vécu sur un projet : une PR dont le titre citait deux tickets joignait leurs deux chemins par « , » et lisait cette chaîne comme un seul fichier sur le sujet. Le `git show` échouait, le geste sortait en 0 sur « le ticket n'existe pas » ; aucun chemin sensible n'était couvert, et la PR restait en panne. Chaque ticket se lit maintenant à part, sur la branche de son propre sujet ; sa ligne `Sensibles:` est écrite sous son nom (`ticket lu sur <ref> : <fichier> (<id>)`). Un chemin sensible est couvert si la ligne d'au moins un des tickets le couvre. Un ticket absent de sa branche est nommé et ne couvre rien ; si aucun ne se lit, le geste le dit, sortie 0. Un ticket cité qu'aucun fichier de l'arbre à part ne porte est nommé lui aussi, sortie 12 (`C3` non exécuté).
- `SKILL.md`, `references/gestes.md` et `references/criteres-session.md` (`C3`) disent la règle à plusieurs tickets.

### Ce qu'un projet fait pour en profiter

- Rien à reposer : la session de relecture joue `gestes.sh` depuis le plugin. Une session de relecture neuve, sur un plugin à jour, relit la PR restée en panne.

## 9.23.0 — 2026-12-06

Mineure : les index générés ne sont plus jamais en conflit dans une fusion faite par une session ; un pilote de fusion git les prend de l'autre côté, puis les régénère.

### Ce qui change

- **`scripts/docs/index-fusion.mjs`** (skill `socle-chaine-de-production`, étape 2.3 bis) : le pilote de fusion `index-genere`, déclaré dans `.gitattributes` pour chaque index à commande de `scripts/docs/index-generes.json` (`ecrire`, et le gate `--check` qui refuse tout écart), et dans la configuration git de chaque clone par le script `prepare` (`installer`, qui ne fait jamais échouer `pnpm install`). Hors capitaine, il prend l'autre côté sans conflit et note le chemin ; le hook neuf **`.husky/post-merge`** régénère et refait le commit de fusion avec l'index juste ; le **`.husky/pre-commit`** du socle régénère au commit qui conclut une fusion arrêtée par un autre conflit. Chez le capitaine (`CAPITAINE_ID`, `PASSER_OUTILS`, `BOUCLE_COPIE`, branche `capitaine/<n>`), la fusion à trois voies ordinaire : `passer.sh` et `sujet.sh` gardent leur comportement. Un générateur en échec : la fusion ou le commit passe, la commande à relancer est dite, le gate de fraîcheur reste rouge.
- **La consigne `git checkout --theirs -- <index>`** sort de l'en-tête de `sujet.sh` et du skill `sujet` (« Recevoir develop dans un sujet ») : un index n'est plus en conflit.
- **`docs/agents/chaine-de-production.md` § 5, étape 4** : « régénérer les index après un merge du sujet » devient automatique.
- **Le capitaine et le pilote** : GitHub n'applique pas les pilotes de fusion. Déjà tenu : `mettre_a_jour_sous_pr` (`sujet.sh`) pousse toujours la mise à jour sur `retard` et `conflit-index`, conflit local ou non ; un index périmé sur une sous-PR à jour rougit le gate de fraîcheur de sa CI. Un banc le prouve (`sujet-fusionner.test.mjs`, retard sans conflit local dont l'index s'écarte du sujet).

### Ce qu'un projet fait pour en profiter

- Reposer l'étape 2.3 bis de `socle-chaine-de-production`, par une PR vers `develop` dont le ticket couvre `.husky/**` et `scripts/**` par sa ligne `Sensibles:` : `scripts/docs/index-fusion.mjs` et son banc, `node scripts/docs/index-fusion.mjs ecrire` (`.gitattributes`), `.husky/post-merge`, la ligne `regenerer` du gabarit `.husky/pre-commit` (avant lint-staged), `prepare` et `check:index-fusion` ; puis `pnpm install` (qui déclare le pilote) et `node --test scripts/docs/index-fusion.test.mjs`. Chaque clone déjà fait déclare le pilote à son prochain `pnpm install`.
- Reposer la ligne de l'étape 4 de `docs/agents/chaine-de-production.md` § 5 et `scripts/chaine/sujet.sh` (en-tête seul).

## 9.22.1 — 2026-12-06

### Ce qui change

- **Les livraisons vers develop passent avant la mise à jour des sujets** (skill `fusionner`, `boucle.sh`). Cas vécu sur un projet, une nuit : la boucle commençait chaque lancement par reporter develop dans tous les sujets sans sous-PR ouverte, une vingtaine, et chaque report rejouait le pre-push complet (7 à 15 minutes). Une livraison prête en tête de file à 03:29 n'a été prise qu'à 05:20, alors que chaque entrée dans develop remet les autres livraisons en retard.
- **L'ordre d'un tour** : jobs rouges relancés, sous-PR dans leur sujet, sujets finis livrés, puis une livraison vers develop (`prio:haute`, puis numéro) ; les sujets au repos ne reçoivent develop qu'en dernier, dans un tour où aucune livraison vers develop n'est prête, et plus jamais en tête de lancement. La file est relue entre deux sujets en retard : une livraison devenue prête passe avant les sujets restants (`[sujets] #<n> prête vers develop : …`), repris quand la file vers develop est de nouveau vide. Une livraison prête attend au plus une mise à jour de sujet. Un sujet déjà à jour n'est plus appelé.
- **L'arrêt et l'échéance** sont relus avant chaque mise à jour d'un sujet : passé l'échéance de la veille, plus aucun sujet n'est mis à jour (`ÉCHÉANCE`, sortie 0).
- Le refus de `sujet.sh demarrer` sur une spec absente du sujet dit que le capitaine la reporte « dès que sa file vers develop est vide », et le skill `chantier` (§ 6, point 6) de même.

### Ce qu'un projet fait pour en profiter

- **Reposer `scripts/chaine/`** (`/maj-skills:fusionner poser`, avec `sujet.sh` du skill `sujet`) et le nouveau banc `livraisons-avant-sujets.test.mjs`. La boucle se relance d'elle-même sur la version de develop dès que la PR qui la repose y est entrée.
- Sur une file qui ne se vide jamais, un sujet au repos attend develop plus longtemps qu'avant : sa livraison (`passer.sh`) le met à jour de toute façon, et un conducteur qui attend develop dans son sujet le voit à la première file vide.

## 9.22.0 — 2026-12-06

Mineure : une PR qui exige deux relectures reçoit une seule session de relecture par tour ; le Relecteur lance la seconde au même sommet, quand la première valide.

### Ce qui change

- **Une session par tour.** Une PR qui exige deux relectures reçoit une seule session de relecture par tour. Si cette session refuse, la PR revient à l'auteur aussitôt, avec un seul verdict.
- **La seconde session, quand la première valide.** Le Relecteur lance alors une seconde session, neuve, au même sommet, par le geste `completer`. La PR garde `à-relire` pendant ce second avis. Elle passe `à-fusionner` quand la seconde valide aussi. Le capitaine exige toujours deux verdicts validés de deux sessions. Chaque session relit le diff entier, à chaque tour.
- **La mention ` (double)`.** La distribution d'une PR qui exige deux relectures porte la mention ` (double)`, en dernier, par exemple `Relecture — tour 1 — sommet <sha> — sessions <s1>, <s2> (complète) (double)`. Un `validé` d'une session dont la première distribution du tour qui la nomme ne porte pas la mention ne compte pas : la session est remplacée, cause `double`. Un tour distribué avant cette version (deux sessions nommées, ou `(complète)` sans la mention) se lit comme avant : ses `validé` comptent.
- **Le remplacement, une fois par avis.** Un tour a deux avis au plus : celui de la première session et celui de la seconde. Chaque avis peut avoir un remplacement ; un second remplacement du même avis donne `Relecture en panne`.
- **Le coût.** Un tour refusé par la première session coûte une session au lieu de deux. Un tour validé en coûte deux, l'une après l'autre.

### Ce qu'un projet fait pour en profiter

- Reposer `scripts/chaine/decision-relecteur.mjs` et son banc (étape 0 de `fusionner`), par une PR vers `develop` dont le ticket couvre `scripts/chaine/**` par sa ligne `Sensibles:`. Le Relecteur et le capitaine lisent ce fichier sur `develop` : le second avis vaut dès sa fusion, pour chaque tour distribué ensuite, et `tourValide` du capitaine le suit sans autre pose.
- Un tour d'une PR double distribué avant la pose nomme deux sessions ou porte `(complète)` : c'est un tour d'avant. Une PR double validée avant la pose garde son tour validé, et le capitaine la fusionne.
- Avant cette PR : le Relecteur du projet tourne sur un plugin à la version 9.21.0 ou plus (une session neuve sur un instantané à jour, ou `claude plugin marketplace update maj`). Un `relecteur.mjs` d'avant n'écrit pas la mention ` (double)` : chaque premier `validé` d'une PR double serait remplacé (cause `double`), puis la relecture serait en panne.
- Un projet qui a reposé le script ne revient pas au script d'avant : celui-ci lirait une distribution ` (double)` comme une lecture illisible.
- Facultatif : reposer les lignes de `docs/agents/chaine-de-production.md` que cette version change.
- Sans la pose, rien ne change chez un projet : il garde deux sessions en parallèle.

## 9.21.0 — 2026-12-06

Mineure : un skill neuf, `cahier-de-recette`, la recette d'une livraison par une recetteuse humaine dans une page Claude Artifact.

### Ce qui change

- **Le cahier devient une donnée du projet** : `docs/recette/campagnes/<slug>/cahier.json`, versionné, aux identifiants de cas explicites et stables (`R1.4`). Un cas ne se supprime ni ne se renumérote : il se marque `retire` ; un cas changé porte `revise` ; `valider --precedent` le tient.
- **Un script testé**, `scripts/cahier.mjs`, lancé depuis le dossier du skill : `valider` (comptes, règles au registre, préalables et cas cités, un cas téléphone par parcours, identifiants), `page` (le gabarit et le cahier en données), `resultats` (l'avancement et les anomalies triées par gravité, en Markdown prêt pour les tickets), `branchement`.
- **Une page commune**, `references/page/gabarit.html`, publiée par campagne avec `references/page/capacites.json` ; ses résultats sont rangés sous l'identifiant du cas. Un gabarit plutôt qu'un type d'artifact : une session ne peut pas publier de type.
- **Six phases avec arrêts** : rédiger (validation humaine), préparer, publier et prévenir, lire, rejeu agent sur demande seulement (photo avant, remise en état vérifiée), trier en défaut, décision du produit ou écart du cahier.
- `recette-humaine`, phase 4 : les anomalies triées en défauts d'une campagne y entrent au même format.

### Ce qu'un projet fait pour en profiter

- Brancher le projet une fois : la section `recette` de `.claude/chaine.json` et les scripts `mettreEnPlace` et `verifierPrealables` du projet (`references/branchement.md` du skill), puis `node <dossier du skill>/scripts/cahier.mjs branchement`. Le rejeu agent demande en plus `photo` et `remiseEnEtat`.
- Rien à reposer pour le skill : le script se lance depuis le plugin. Un projet dont la documentation cite `maj-skills:cahier-de-recette` repose `scripts/verify/references-agent-integrees.json` (gabarit de `socle-monorepo`), qui l'admet désormais.

## 9.20.0 — 2026-12-06

Mineure : le Relecteur écrit la ligne « Seconde relecture » dans le prompt de toute session d'une PR qui exige deux relectures.

### Ce qui change

- Le Relecteur écrit la ligne « Seconde relecture » dans le prompt de toute session d'une PR dont `faits.exiges` vaut 2 ou plus : `distribuer`, `completer` et `remplacer`. Aujourd'hui, seule la remplaçante d'une PR double la reçoit en plus. Le texte de la ligne ne change pas. Ce ticket prépare le second avis (spec `second-avis`, ticket 2).

### Ce qu'un projet fait pour en profiter

- Rien à reposer. La ligne est écrite par le Relecteur, dans le plugin. Le Relecteur la prend à la mise à jour du plugin.

## 9.19.0 — 2026-12-06

Mineure : un script du skill `tickets` vérifie les renvois des tickets, des specs et des cartes d'une branche, et la session auteur le joue avant le dernier push.

### Ce qui change

- **`scripts/docs/renvois.mjs --base <ref> [--sommet <ref>]`** (skill `tickets`, neuf) vérifie que les fichiers, les lignes, les noms cités avec leurs lignes et les identifiants que citent les tickets, les specs et les cartes du diff existent dans l'arbre du sommet. Il ne lit que les lignes que le diff ajoute ou modifie. Il écrit une ligne par renvoi faux, avec la ligne du texte qui cite, `<texte>:<ligne> — <renvoi> — <cause>`, puis une ligne de compte. Sortie 0 sans renvoi faux, 1 avec, 2 sur un usage faux, une grammaire absente ou une commande git en échec. Aucune étape de CI.
- **La session auteur le joue avant le dernier push**, celui de `Status: Fait — PR #<n>`, et corrige ses renvois avant la demande de relecture (`chaine-de-production.md` § 5, point 5). `demande.mjs` ne change pas.
- **Le gabarit du ticket** gagne, sous `## Où`, la ligne ``- `{{fichier à créer}}` (à créer) — {{ce qu'on y fait}}`` : un fichier absent annoncé ainsi n'est pas faux.
- **Ses cinq faux positifs connus et leur remède dans le texte** (la marque, le chemin entier, un bloc de code) sont dans le skill `tickets`, étape « au quotidien » ; ses faux négatifs connus, dans l'en-tête du script.
- **Sa recherche d'identifiants**, `chercherIdentifiant`, est tenue égale à celle de `contexte-ticket.mjs` par un banc du plugin, `scripts/renvois-et-contexte.test.mjs`, que les projets ne posent pas.

### Ce qu'un projet fait pour en profiter

- Rejouer `tickets poser` : `scripts/docs/renvois.mjs` et son banc `renvois.test.mjs`, et le gabarit `docs/agents/gabarits/ticket.issue.md`.
- Reposer `docs/agents/chaine-de-production.md` § 5 (point 5). Puis la session auteur joue le script avant le dernier push de chaque PR.

## 9.18.0 — 2026-12-06

Mineure : la session auteur joue un pré-contrôle, en lecture seule, avant de poser `à-fusionner` (régime 7) ou de demander la relecture (régime 8) ; il rend les motifs du capitaine, mot pour mot, par ses propres scripts.

### Ce qui change

- **`scripts/chaine/pre-controle.sh <n>`** (skill `fusionner`, « Pré-contrôle de la session auteur ») : joué après le dernier push, il lit la PR (ouverte, hors brouillon ; en régime 7, `fusion-bloquée` encore posé ; la cible, une PR vers develop dont le ticket déclare un sujet), puis délègue à `passer.sh --pre-controle` (PR vers develop, pile) ou à `sujet.sh fusionner --pre-controle` (sous-PR, PR de mise à jour d'un sujet). Sortie 0 : poser le label ; 4 : le motif que le capitaine écrirait et la correction ; 7 : le capitaine la sauterait sans renvoi, la ligne dit quoi attendre ; 5 : illisible ; 3 : panne. Aucune écriture sur GitHub.
- **Les deux modes `--pre-controle`** jouent l'éligibilité entière dans les deux régimes (là où `--eligibilite` sort d'emblée en régime 7) : section de revue exigée selon les chemins touchés et ligne `/security-review` (régime 7), chemins sensibles contre la ligne `Sensibles:` du ticket (régime 8), PR empilée, titre, liens sur un index, ordre des migrations, et pour une PR de mise à jour sa forme (premier parent = sommet du sujet, une seule fusion de develop en premier commit, fichiers écrits = fichiers en conflit) et ses retouches. Sans `CAPITAINE_ID`, sans arbre propre exigé, sans les labels de la session ; en régime 8 sans le verdict (`revue-exigee.mjs --sans-verdict`, `REVUE_SANS_VERDICT` de `revue_du_capitaine`). Le passage du capitaine et `--eligibilite` ne changent pas.
- **Le refus « premier parent » d'une PR de mise à jour donne la recette** : partir de `origin/sujet/<nom>`, y fusionner develop, dans une branche neuve (le push forcé est refusé), comme le refus « plusieurs fusions ».
- **Une fusion pure refusée par le pre-commit** (un fichier fusionné sans conflit qui franchit une règle, une limite de lignes par exemple) : le refus « elle écrit hors des fichiers en conflit » dit de corriger d'abord ce fichier côté sujet par une sous-PR ordinaire, puis de refaire une fusion pure ; le skill `sujet` le décrit (« Recevoir develop dans un sujet »).
- **La forme de retrait de `fusion-bloquée`** que le hook d'agent laisse passer est écrite là où une session le retire (régime 7) : `gh api -X DELETE 'repos/{owner}/{repo}/issues/<n>/labels/fusion-bloquée'`, la route en clair ; encodée (`fusion-bloqu%C3%A9e`), le hook la refuse. `renvoyer.sh` la donne dans son renvoi de régime 7, avec la commande du pré-contrôle.
- **Les consignes** : `revue-de-ticket` (étape 5), `revue-adversariale` (étape 5), `sujet` (« Recevoir develop dans un sujet »), `chaine-de-production.md` § 5 (les consignes communes des filles) et `chantier/references/regime-7.md` : « jouer le pré-contrôle ; vert, alors seulement poser le label ».
- `sujet_declare_du_ticket` (`github.sh`) : la lecture du sujet déclaré par un ticket, sortie de `file.sh`, que le pré-contrôle partage.

### Ce qu'un projet fait pour en profiter

- Reposer, par une PR vers `develop` dont le ticket couvre `scripts/chaine/**` par sa ligne `Sensibles:` (régime 8) : `scripts/chaine/pre-controle.sh` (neuf, exécutable) et son banc `pre-controle.test.mjs`, `passer.sh`, `sujet.sh`, `github.sh`, `file.sh`, `renvoyer.sh` et `revue-exigee.mjs` (étape 0 des skills `fusionner` et `sujet`), puis jouer `node --test scripts/chaine/pre-controle.test.mjs scripts/chaine/fusionner.test.mjs scripts/chaine/sujet-fusionner.test.mjs`. Avant la repose, une session joue le script du plugin : `bash ~/.claude/plugins/marketplaces/maj/skills/chaine/fusionner/scripts/pre-controle.sh <n>` (il trouve `passer.sh`, `sujet.sh` et `github.sh` du plugin).
- Reposer `docs/agents/chaine-de-production.md` § 5 (étape 5 et le paragraphe « Renvoyée par le capitaine ») : les filles y lisent le pré-contrôle.

## 9.17.0 — 2026-12-06

Mineure : le capitaine peut faire passer plusieurs PR vers develop sur une seule CI, en lots (skill `fusionner`, « Lots »). Désactivé par défaut.

### Ce qui change

- **Clé facultative `lots` de `.claude/chaine.json`**, lue sur `origin/develop` seulement : `{ "taille": N }`, N de 2 à 8. Absente ou mal formée : rien ne change.
- **Un lot** : quand la PR suivante vers develop est « prête », `boucle.sh` la donne à `lot.sh` (nouveau) avec les « prête » qui la suivent. Le capitaine fusionne jusqu'à N PR groupables dans une branche `lot/<date>-<n>` (merge, jamais squash), ouvre la PR du lot, attend une seule CI sur son sommet, relit le verdict de chaque PR, rejoue la règle d'ascendance, puis fait entrer le lot par **un commit de merge** dont l'arbre est vérifié égal à l'arbre testé (sortie 12 sinon). Chaque PR prise est marquée fusionnée par GitHub, ou fermée par le capitaine avec le numéro du lot.
- **Ce qui n'entre pas dans un lot** : une PR hors régime 8, une livraison de sujet, une pile, une PR qui touche un chemin sensible, `.claude/`, les migrations, un fichier d'outillage, ou un fichier qu'une autre PR du lot touche. La première candidate non groupable passe seule, comme avant : l'ordre de la file ne change pas. Un conflit avec le lot laisse la PR au lot suivant.
- **Lot rouge** : la PR du lot est fermée, aucune PR n'est renvoyée, ses PR repassent par dichotomie (lots de moitié, puis seules, où une CI rouge les renvoie comme avant).
- **Lot impossible à juger** (CI non déclenchée sur `lot/…`, CI qui ne finit pas en 60 min, push ou PR du lot refusés) : la boucle suspend les lots jusqu'à sa fin (`LOTS SUSPENDUS`) et passe les PR seules.
- Le faux GitHub des bancs marque fusionnée une PR dont la tête entre dans sa base par la fusion d'une autre, comme GitHub.

### Ce qu'un projet fait pour en profiter

- Reposer `scripts/chaine/lot.sh`, `boucle.sh` et le banc `lots.test.mjs`, avec `depot-jouet.mjs` et `faux-gh.mjs` du skill `sujet` (étape 0 du skill `fusionner`), par une PR vers `develop` dont le ticket couvre `scripts/chaine/**` par sa ligne `Sensibles:`, puis jouer `node --test scripts/chaine/lots.test.mjs`.
- Vérifier que la CI construit une branche `lot/…` et que les checks exigés de develop y tournent : sous CircleCI, le déclencheur « All pushes » du socle suffit (le job `perimetre` lit la PR du lot, ouverte juste après le push) ; sous GitHub Actions, le `pull_request` vers develop du socle. Vérifier qu'aucun ruleset n'interdit au compte du capitaine de créer `lot/*`, et que la méthode « merge » reste permise sur develop (elle l'est pour les livraisons de sujet).
- Puis, par une PR vers `develop`, ajouter `"lots": { "taille": 4 }` à `.claude/chaine.json`. La boucle la lit au tour suivant.

## 9.16.0 — 2026-12-06

Mineure : en régime 8, la garde des commandes refuse un `git push` vers la branche d'une PR qui porte `à-relire` (spec `relecture-bornee`, ticket 4).

### Ce qui change

- **En régime 8, un push vers une PR qui porte `à-relire` est refusé** par `garde-commandes`. Le refus dit les trois cas : attendre le verdict en gardant ses commits en local, puis, refusé, corriger et pousser le tout en une fois avant de redemander la relecture ; validé, ne pas pousser ; un push qui ne peut pas attendre, retirer d'abord `à-relire`, pousser, puis redemander la relecture.
- **La lecture des étiquettes** : un appel `gh api` REST par commande, vers le dépôt de `origin`, plafonné à 10 s. Seules comptent les PR ouvertes dont la tête est dans le même dépôt que la base.
- **Une lecture en échec laisse passer le push avec un avertissement** (A-7) : `gh` absent ou refusé, délai dépassé, réponse illisible, URL de `origin` sans `<owner>/<repo>`, branche courante illisible. L'avertissement est écrit sur la sortie d'erreur et transmis à l'agent par le JSON `additionalContext` de la sortie standard (A-8).
- **La consigne de l'auteur** (`chaine-de-production.md` § 5, étape 5) le dit : plus de push tant que la PR porte `à-relire`.
- En régime 7, rien ne change : la garde n'appelle jamais GitHub.

### Ce qu'un projet fait pour en profiter

- Reposer `garde-commandes.mjs` et `regles.mjs` ensemble, avec leurs bancs (tout `references/agent/*` → `scripts/agent/`, `socle-chaine-de-production`, étape 4), par une PR vers `develop` dont le ticket couvre `scripts/agent/**` par sa ligne `Sensibles:`. Puis jouer `node --test scripts/agent/*.test.mjs`, et vérifier depuis une session que `gh api 'repos/<owner>/<repo>/pulls?state=open&per_page=1'` répond.
- Facultatif : reposer l'étape 5 de `docs/agents/chaine-de-production.md`.
- Un projet qui ne repose pas garde la garde d'avant.

## 9.15.0 — 2026-12-06

Mineure : à partir du deuxième tour, les axes d'une session de relecture ne relisent que le delta depuis le sommet du tour précédent (spec `relecture-bornee`, ticket 3).

### Ce qui change

- **Les axes relisent le delta à partir du deuxième tour** : le geste neuf `gestes.sh delta '<brouillons>' '<sommet précédent>'` écrit le diff des seuls fichiers de la PR changés depuis le sommet du tour précédent (`delta/diff.patch`, découpé en lots `lots/delta-<j>/` au-delà de 2 000 lignes). Un delta vide, une reprise au même sommet par exemple, ne lance aucun axe. Le diff entier reste calculé : `axes`, `depuis`, le tri et « Hors du diff relu » le lisent toujours.
- **La session vérifie elle-même les bloquants du verdict précédent** (étape 7 de `relecture`, « Les bloquants du tour précédent ») : levé, écarté par un arbitrage, ou non levé et repris au tableau. Aucun axe ne les reçoit.
- **Une PR relue par deux sessions (règle haute) se relit toujours en entier**, à chaque tour, et le verdict écrit `Diff relu : entier — règle haute`.
- **Les replis vers le diff entier** : cinq vus par le geste (PR de mise à jour, sommet précédent introuvable ou hors de l'histoire du sommet, base commune illisible, base fusionnée sur un fichier de la PR) et six vus par la session (étape 4 bis). Chaque cause s'écrit au verdict, `Diff relu : entier, repli : <cause>`.
- **Deux lignes neuves au corps du verdict** : `Diff relu : …` et `Bloquants du tour précédent : …`. L'en-tête ne change pas.
- `C1`, `C3` et `C4` ne changent pas : ils portent sur toute la PR.

### Ce qu'un projet fait pour en profiter

- Rien à reposer : le geste est dans le plugin et ne joue que `git`. Les sessions de relecture le prennent à la mise à jour du plugin.

## 9.14.0 — 2026-12-05

Mineure : au premier plafond d'une PR, le Relecteur pose lui-même le régime restreint (spec `relecture-bornee`, ticket 2).

### Ce qui change

- **Au premier plafond d'une PR**, le Relecteur écrit `Plafond — régime restreint — tour <k> — sommet <sha>` (geste `plafonner`, règle 1), au lieu de `Plafond — décision attendue`. Ce commentaire vaut décision de plafond finale : seuls la sécurité, les règles hautes et le critère `U4` bloquent encore.
- **L'auteur redemande la relecture sans attendre de décision** : au même sommet, un tour non compté, `(après décision finale, non compté)` ; à un sommet neuf, un tour neuf, restreint. Sans redemande, la PR reste `à-reprendre`.
- **Le second plafond reste `Plafond — décision attendue`**, que l'architecte décide comme aujourd'hui (sans programme, le conducteur ou le produit). Aucun geste ne rouvre le régime plein.
- **`decision-relecteur.mjs` lit la marque neuve** : elle vaut plafond, décision et décision finale, au même rang. Presque à sa forme, elle est une lecture illisible ; modifiée, ou d'un compte sans droit, elle ne compte pas.

### Ce qu'un projet fait pour en profiter

- Reposer `scripts/chaine/decision-relecteur.mjs` et son banc (étape 0 du skill `fusionner`), par une PR vers `develop` dont le ticket couvre `scripts/chaine/**` par sa ligne `Sensibles:`, puis jouer `node --test scripts/chaine/decision-relecteur.test.mjs`. Le Relecteur et le capitaine lisent ce fichier sur `develop` : le plafond d'office vaut pour chaque PR qui atteint son premier plafond après la fusion. Une PR déjà au plafond garde sa décision attendue.
- Facultatif : reposer les lignes 22, 42 et 135 de `docs/agents/chaine-de-production.md`.

## 9.13.0 — 2026-12-05

Mineure : chaque bloquant d'un verdict de relecture porte sa justification ; un constat de forme ne refuse plus une PR (spec `relecture-bornee`, ticket 1).

### Ce qui change

- **Chaque bloquant porte sa justification**, dans la dernière cellule du tableau du verdict, « Si le constat restait ; test qui l'aurait attrapé » : `si le constat restait : <une phrase> ; test : <le test, ou « aucun test : » et pourquoi>`. La phrase dit ce qu'un agent coderait autrement, ce que le code ferait de faux, ou la preuve qui manquerait. Le tableau garde six colonnes, et `verdict.mjs` ne change pas.
- **Un constat sans justification n'est pas bloquant** : au tri (étape 7 de `relecture`, « Sans justification »), il va sous « Pour la passe de forme » quand sa correction s'écrit à l'une des deux formes, sinon il reste au tableau, en doute. Un constat de sécurité, un constat de l'axe Règles métier sur une règle haute et un constat `U4` restent bloquants ; la session écrit alors leur justification.
- **La commande de contrôle de la session refuse un bloquant sans justification** (`gestes.sh controle`, sur `verdict` comme sur `publie`). Ce contrôle est dans le script du skill, il ne dépend pas du `verdict.mjs` de la base.
- **Les six axes rendent la justification** : leur ligne de format gagne une colonne, et leur puce « bloquant » dit ce qui rend un écart bloquant.

### Ce qu'un projet fait pour en profiter

- Rien à reposer : la relecture le prend à la mise à jour du plugin (la ligne « Version : » du prompt de session).
- Facultatif : reposer les lignes 42 et 135 de `docs/agents/chaine-de-production.md`.

## 9.12.3 — 2026-12-05

Patch : la ligne `Dépendances:` d'un ticket qui déclare son sujet se lit sur ce sujet seul (ticket 131).

### Ce qui change

- La ligne `Dépendances:` se lit sur le sujet que déclare la ligne `Sujet:` du ticket, sinon de sa spec. Une copie du ticket sur un autre sujet ne fait plus refuser une dépendance accordée. Sans sujet déclaré, toutes les copies doivent prévoir le paquet, comme avant. Une ligne `Sujet:` à plusieurs valeurs, ou des copies en désaccord, font refuser.

### Ce qu'un projet fait pour en profiter

- Reposer `garde-commandes.mjs` et `regles.mjs` ensemble (tout `references/agent/*` → `scripts/agent/`, `socle-chaine-de-production`, étape 4), puis jouer le banc, `node --test scripts/agent/*.test.mjs`.
- Un ticket dont la ligne `Dépendances:` s'écrit sur son sujet déclare ce sujet par `Sujet:`, ou sa spec le déclare. Sinon, le comportement d'avant s'applique.
- Après un changement de sujet, des copies en désaccord font refuser jusqu'à ce que toutes les copies du ticket nomment le même sujet (`develop` corrigé, puis les sujets rafraîchis).
- Un projet qui avait contourné le refus chez lui retire son contournement.
- Facultatif : reposer la ligne 76 de `docs/agents/chaine-de-production.md`.

## 9.12.2 — 2026-12-05

Patch : le banc du dépôt public perd sa liste privée de mots (`P-9`) ; seule la couche 1 reste (ticket 129).

### Ce qui change

- **Le workflow « Dépôt public » et sa liste privée sont retirés** : `.github/workflows/depot-public.yml`, `scripts/depot-public-mots.mjs` et son banc partent, avec le secret `DEPOT_PUBLIC_MOTS` qu'ils supposaient et qui n'a jamais été créé (le workflow rougissait à chaque push sur `main`). La couche 1, `scripts/depot-public.test.mjs`, reste dans `pnpm test`, et la règle d'écriture ne change pas : ni projet client ni personne dans ce dépôt.

### Ce qu'un projet fait pour en profiter

Rien : cela ne concerne que ce dépôt.

## 9.12.1 — 2026-12-05

Patch : quatre constats d'une repose, sur des bancs, un gabarit de méthode et un gabarit d'ADR (ticket 130).

### Ce qui change

- Les bancs de `corrections-de-forme` et de `double-relecture` prouvent chacune de leurs entrées piégées : une table de dix couples texte × correction pour `appliquerA` et `retirerDe`, sans `continue` ; la ligne `Prouve:` jouée en CRLF, en dernière ligne sans fin de ligne, et en variantes voisines (`Prouves:`, `Prouvé:`).
- L'étape 5 de la méthode dit ce qui vaut sous GitHub Actions : une PR en brouillon y est vérifiée, et sa sortie du brouillon relance un run sur le même sommet.
- L'ADR gabarit « chaîne de production » dit le regroupement de tickets dans une fille, entré dans la méthode en 9.6.0 (titre, point 1, section « Amendements des tickets groupés »).
- Aucun script ne change.

### Ce qu'un projet fait pour en profiter

- Facultatif : reposer `docs/agents/chaine-de-production.md` et amender son ADR « chaîne de production » de la section neuve.
- Un projet qui repose `chaine-de-production.md` repose aussi le § « Réserver un ticket » de `docs/agents/issue-tracker.md` depuis le gabarit du skill `tickets` : le § 4 de la méthode renvoie à son point 5, présent depuis 9.6.0.
- Les bancs suivent les scripts de `fusionner` à sa prochaine repose (étape 0) ; rien n'y est dû.

## 9.12.0 — 2026-12-05

Mineure : une PR de pure documentation en relecture simple n'a qu'un axe, Documentation simple (ticket 2 de la spec `cout-relecture`).

### Ce qui change

- **Un seul axe, Documentation simple** (skill `relecture`). Avec `relecture.documentationSimple` à `true` sur le contrat de la base, une PR de pure documentation a un seul axe, Documentation simple, aux critères `U1` à `U7` (`criteres-documentation-simple.md`), à la place des axes Documentation, Tickets et Règles métier. Il ne bloque que ce qui ferait coder un agent de travers (une contradiction, une décision manquante, une preuve qui n'exerce pas sa surface, un écart à une règle haute), une validation écrite par un agent et un écart au périmètre déclaré ; la forme (`U7`) part sous « Pour la passe de forme ». Une PR à deux verdicts exigés (descente d'une règle haute, en-tête illisible) garde tous ses axes.
- **`gestes.sh axes`** écrit, après « revue exigée : non », une ligne de plus : « relecture simple : oui » ou « relecture simple : non, <cause> », calculée avec `revue-exigee.mjs` et `double-relecture.mjs --documentation-simple` de la base ; jamais « oui » sur un échec, jamais une sortie en erreur pour elle. `lus` accepte le rang 6.
- **Le tri** : un constat `U4` bloque à tout tour, et après une décision de plafond finale, comme un constat de l'axe Règles métier sur une règle haute ; un bloquant de `U6` ne se renvoie pas en suite. Le verdict gagne la ligne `- Documentation simple : …`.

### Ce qu'un projet fait pour en profiter

Rien à reposer pour l'axe : le geste, le prompt et les critères vivent dans le plugin, et `axes` joue `revue-exigee.mjs` et `double-relecture.mjs` déjà posés. Un projet dont le contrat n'a pas `documentationSimple: true` ne change pas (note de la 9.11.0). Reposer l'ADR « relecture indépendante », `docs/agents/chaine-de-production.md` et `CONTEXT.md` ne s'impose pas.

## 9.11.1 — 2026-12-05

Patch : avant de proposer une livraison à la main, le conducteur lance la passe de forme due (ticket 4 de la spec `passe-de-forme`).

### Ce qui change

- **Le conducteur** (`chantier`, § 7 point 1) joue `corrections-de-forme.mjs compter sujet/<nom> --seuil 1` avant de proposer `sujet.sh livrer` à la main : passe due, il la lance et propose la livraison après la fusion de sa PR ou la marque `Forme — passe sans PR` ; sous-PR de vague ouverte ou compte illisible, il le dit et le produit choisit. Le produit peut la faire sauter : la carte le note au `## Journal` avant la livraison. `sujet.sh` ne change pas.

### Ce qu'un projet fait pour en profiter

Rien à reposer : le skill `chantier` se lit dans le plugin.

## 9.11.0 — 2026-12-05

Mineure : le gabarit de la chaîne relit en une session ordinaire une PR de pure documentation, et en effort élevé une PR sensible.

### Ce qui change

- **Le gabarit du contrat** (`socle-chaine-de-production`) pose `relecture.documentationSimple` à `true` et `relecture.sensible` en `opus`/`high`. `securityReview` reste `pr` ; la documentation (le contrat, `CONTENU.md`, `chaine-de-production.md`, l'ADR « relecture indépendante ») dit quand le passer à `livraison` : une fois un outil d'analyse externe branché sur le dépôt et lancé sur chaque PR.
- **Les défauts du Relecteur ne changent pas** : un contrat sans la sous-clé garde son comportement (`opus`/`xhigh`, `documentationSimple` à `false`).

### Ce qu'un projet fait pour en profiter

Rien n'est d'office : un contrat posé ne se réécrit pas. Pour adopter les valeurs, une PR vers `develop` qui change `.claude/chaine.json` : `relecture.documentationSimple` à `true`, `relecture.sensible.effort` à `"high"`. `.claude/**` est un chemin sensible : un ticket dont la ligne `Sensibles:` couvre `.claude/chaine.json`, l'accord du produit, `/security-review`. La clé se lit sur la base de la PR à chaque décision du Relecteur : chaque tour distribué après la fusion de ce changement prend les nouvelles valeurs ; un sujet ouvert les prend quand le capitaine lui reporte `develop`. `depuis` ne change pas. Reposer `docs/agents/chaine-de-production.md` et l'ADR « relecture indépendante » du projet pour leurs phrases neuves (facultatif).

## 9.10.1 — 2026-12-05

Patch : le geste `axes` du skill `relecture` ne sort plus en 12 à la lecture de `relecture.securityReview`.

### Ce qui change

- **`gestes.sh axes`** importait `scripts/chaine/revue-exigee.mjs` de la base en lui donnant son propre chemin pour `process.argv[1]`. Le script se croyait lancé en ligne de commande, jouait son point d'entrée et sortait en échec : toute relecture de la 9.6.0 à la 9.10.0 rendait le verdict `incomplet` (« revue-exigee.mjs en échec à la lecture de relecture.securityReview »), que le script de la base soit d'avant la 9.6.0 ou non. Le premier argument est maintenant un mot, le chemin du module le deuxième. Le banc du skill porte le cas : un `revue-exigee.mjs` qui sort en 1 quand il est le point d'entrée.

### Ce qu'un projet fait pour en profiter

Rien à reposer : le geste vit dans le plugin. Une session de relecture démarrée après la mise à jour du plugin en profite ; les verdicts `incomplet` rendus de la 9.6.0 à la 9.10.0 pour cette cause se rejouent par une relance du Relecteur.

## 9.10.0 — 2026-12-05

Mineure : la livraison automatique d'un sujet de chantier attend la passe de forme (ticket 3 de la spec `passe-de-forme`).

### Ce qui change

- **`sujet.sh livrer-prets`** (le capitaine) ne livre plus un sujet « prêt à livrer » qu'une carte de chantier nomme tant qu'une correction de forme y est en attente : il joue `corrections-de-forme.mjs compter sujet/<nom> --seuil 1`, et dit `sujet/<nom> prêt, mais passe de forme due : livraison après sa fusion`. Le conducteur lance la passe ; sa PR fusionnée et les PR sources marquées, le sujet se livre au tour suivant. Un compte en échec, ou le script introuvable, retient aussi la livraison (`corrections de forme illisibles (…) : livraison reprise au tour suivant`), jamais lu « 0 ». `--dry-run` annonce le même refus. Un sujet sans carte de chantier (spec ou tickets seuls, `sujet-auto`) n'est pas gardé, ni `livrer` à la main ; `etat` ne change pas.

### Ce qu'un projet fait pour en profiter

Reposer `sujet` (`scripts/chaine/sujet.sh`) et l'étape 0 de `fusionner`, qui pose `scripts/chaine/corrections-de-forme.mjs` à côté : sans lui, `livrer-prets` retient tout sujet de chantier et dit de reposer l'étape 0.

## 9.9.0 — 2026-12-05

Mineure : le skill `passe-de-forme`, et les trois moments où le conducteur la lance.

### Ce qui change

- **Le skill `passe-de-forme`** (`skills/chaine/passe-de-forme/`) : une session Sonnet à effort faible liste les corrections de forme en attente (`corrections-de-forme.mjs`), écarte celles dont le sens change, fait appliquer les autres, ouvre une PR de documentation hors brouillon, marque les PR sources et demande la relecture comme une fille ; renvoyée, elle retire les corrections que la relecture conteste. Aucune définition d'agent : le prompt (`references/prompt.md`) lui fait lire son fichier dans le marketplace.
- **Le conducteur** (`chantier`) : `compter sujet/<nom>` en fin de vague (`--seuil 1` après la dernière), la passe due part et la vague suivante ou la livraison attend la fusion de sa PR ; un point « 6 bis. » pour la demande avant une recette ; la livraison attend la passe due ; la session de la passe a sa ligne dans `## Coût` (rôle `forme`) et est nommée « à archiver ». Hors chantier, rien d'automatique : le skill dit comment la lancer à la main.
- **Le rôle `forme`** : le tableau des rôles de `chaine-de-production.md` (§ 1) et le gabarit de la carte.

### Ce qu'un projet fait pour en profiter

Reposer `docs/agents/chaine-de-production.md` (le rôle neuf) et `scripts/verify/references-agent-integrees.json` (le gate `references-agent` du projet refuserait sinon un texte qui cite `maj-skills:passe-de-forme`), comme la note qui fait reposer `chaine-de-production.md` ; le skill lui-même se lit dans le marketplace.

## 9.8.0 — 2026-12-05

Mineure : la rubrique « Pour la passe qualité » du verdict devient « Pour la passe de forme », à une forme que la machine contrôle, et un script compte, liste et applique les corrections de forme en attente sur une base (ticket 1 de la spec `passe-de-forme`).

### Ce qui change

- **La rubrique renommée, et sa forme.** Le verdict d'une session de relecture range ses constats de pure rédaction sous « Pour la passe de forme » (`relecture/references/verdict.md`). Chaque puce dit le texte remplacé et le texte neuf, mot pour mot, à l'une de deux formes : `` - `<fichier>:<ligne>` : <critère>, <constat> — remplacer `<ancien>` par `<nouveau>` `` ou `` - `<fichier>:<ligne>` : <critère>, <constat> — ajouter après `<ancre>` la ligne `<nouvelle>` ``. `verdict.mjs` la lit (`lireCorrections`), et la commande de contrôle de la session (`gestes.sh controle`) refuse une puce hors de ces formes, ou un nombre annoncé qui n'est pas celui des puces. Une rubrique « Pour la passe qualité » écrite avant n'est pas lue.
- **`scripts/chaine/corrections-de-forme.mjs`**, posé par l'étape 0 de `fusionner` : `compter <base> [--seuil <s>]` dit si la passe de forme est due ; `lister <base>` rend chaque correction en attente avec son état (`applicable`, `hors-documentation`, `relecture-lourde`, `texte-introuvable`, `fichier-absent`) ; `appliquer <base> <id>… --corps <fichier>` écrit les corrections nommées dans l'arbre et le brouillon du corps de la PR hors du dépôt ; `retirer <id>… --pr <p>` défait celles qu'une relecture de la passe conteste. Il ne lit que les PR fusionnées dans la base après `relecture.depuis`, hors des branches `forme/`, et une PR source marquée `Forme — passe #<p>` ou `Forme — passe sans PR` ne compte plus. Sans contrat ou sans clé `relecture`, il dit 0 sans rien lire sur GitHub. Le skill `passe-de-forme` qui le joue arrive au ticket suivant.
- **La clé `relecture.passeDeForme`** du contrat (gabarit : 10) : le seuil de corrections en attente à partir duquel la passe est due. Lue par `corrections-de-forme.mjs` seul ; une valeur autre qu'un entier ≥ 1 rend le compte illisible (sortie 21) sans toucher à la relecture.
- **`CONTEXT.md`** : l'entrée « Passe de forme » remplace l'ancienne ; l'ADR « relecture indépendante », point 10, donne la puce.

### Ce qu'un projet fait pour en profiter

Reposer l'étape 0 de `fusionner` : `verdict.mjs` et `corrections-de-forme.mjs` dans `scripts/chaine/`, avec son banc ; la session de relecture lit le `verdict.mjs` de son dossier, et la commande de contrôle juge la rubrique dès qu'il exporte `lireCorrections`. Facultatif : ajouter `"passeDeForme": 10` (ou un autre seuil) à la clé `relecture` de `.claude/chaine.json` ; sans lui, le seuil est 10.

## 9.7.1 — 2026-12-04

Correctif : la recette des réglages GitHub Actions nomme les actions tierces à autoriser, et la CI de ce dépôt joue ses bancs en jobs parallèles.

### Ce qui change

- **`references/admin.md`, réglage « Actions permissions ».** La recette disait de n'autoriser que les actions créées par GitHub. C'est juste pour les workflows posés par le socle, mais un dépôt plus ancien emploie souvent `pnpm/action-setup` ou une autre action tierce : avec ce seul réglage, sa CI s'arrête sur « not allowed ». La recette fait relever les actions des workflows du dépôt (`git grep -h "uses:" -- .github/workflows | sort -u`) et les écrire dans le champ de la liste, coche l'épinglage par empreinte obligatoire, et signale le même réglage au niveau de l'organisation. Il vaut aussi sous CircleCI, pour les workflows Actions qu'un dépôt garde.
- **La CI de ce dépôt** (pas celle des projets) joue ses bancs en groupes parallèles, par `scripts/bancs.mjs` : les bancs rapides en deux tranches, et les bancs de pose (`poses`, `references`) dans leurs propres jobs. Une PR de documentation seule (SKILL.md, notes, `docs/`) saute les bancs de pose. Le job `bancs` rassemble les résultats et garde son nom : le check exigé sur `main` ne change pas. `pnpm test` joue toujours tout, et un banc vérifie que les groupes couvrent exactement les mêmes fichiers.

### Ce qu'un projet fait pour en profiter

Rien dans le dépôt. L'admin d'un projet sous GitHub Actions relit le réglage « Actions permissions » de son dépôt (case **CI** de `chaine-admin.md`) et y ajoute les actions tierces que ses workflows emploient.

## 9.7.0 — 2026-12-04

Mineure : `test-db` ne tourne sur une sous-PR de sujet que si elle touche l'API ou un paquet, d'après un fichier de jobs lourds propre au projet ; le job `commits` devient une étape de `qualite` ; la pose demande la CI et n'en pose qu'une, aux mêmes règles de qualité ; `socle-tests` retrouve GitHub Actions ; la mutation revient au dimanche (lot D du plan « chaîne et Aikido »).

### Ce qui change

- **`scripts/ci/jobs.json`**, nouveau fichier posé avec `perimetre.mjs` : chaque clé de `drapeaux` nomme un job lourd et ses chemins (`api` : `apps/api/`, `packages/`), et `sansJobLourd` ce qu'aucun job lourd ne vérifie (`apps/web/`, `apps/mobile/`). Le périmètre écrit un drapeau par clé dans `perimetre.json`, et sous Actions dans les sorties de l'étape. Un drapeau est vrai si le diff touche un de ses chemins. Il est vrai partout sur une PR vers develop ou main, sur un push, sur un diff vide, sans fichier lisible, ou dès qu'un fichier n'est ni de la documentation, ni sous un drapeau, ni sous `sansJobLourd`. Sans fichier, `api` suit `code`, comme avant.
- **`test-db`** passe de `pret code` à `pret api` sous CircleCI, et de `outputs.code` à `outputs.api` sous Actions : une sous-PR de sujet web ou mobile ne paie plus Postgres ni les suites de l'API. La livraison du sujet les rejoue sur tout le sujet. Sous `socle-tests`, la couverture du diff tourne dans `test-db` : sur une sous-PR qui le saute, seul le hook pre-push la joue, et la PR de livraison la rejoue.
- **Le gate `check:perimetre`** (`node scripts/ci/perimetre.mjs --verifier`) refuse un `jobs.json` mal formé et un dossier de `apps/` ou `packages/` qu'aucun chemin ne classe. Il est posé dans `pnpm check` après `check:actions`.
- **La fiche `.claude/rules/perimetre-ci.md`** dit à un agent comment tenir le fichier : dans le doute, sous `api`.
- **Plus de job `commits`.** Les messages de commit se jugent en première étape de `qualite`, sous les deux CI : un démarrage, un clone et un `pnpm install` de moins par pipeline, pour quelques secondes de commitlint. Un message refusé rend `qualite` rouge, et l'étape en échec le nomme.

- **Une seule CI, choisie à la pose.** Le socle de la chaîne demande CircleCI ou GitHub Actions (question 4 de l'étape 1) et ne pose que celle-là : son fichier, son gate (`check:circleci` ou `check:actions`) et ses bancs. La CI du projet est celle dont le fichier est posé ; en changer, c'est reposer l'étape 6 avec l'autre réponse. Les deux variantes tiennent **les mêmes règles de qualité**, règle par règle : la table du point 10 de l'ADR « CI sur CircleCI ou GitHub Actions », que des bancs tiennent (mêmes commandes sous les deux CI). Raison : posées ensemble, une seule active, elles avaient dérivé sans que rien ne le voie.
- **`socle-tests` sous GitHub Actions, de nouveau.** Depuis la 9.1.0, il n'insérait ses morceaux que dans la config CircleCI : un projet sous Actions n'avait en CI ni couverture du diff, ni rapport de preuves, ni mutation. `references/actions/` les rend : la couverture du diff dans `test-db` (la base de test passe au niveau du job), le rapport de preuves dans `qualite`, et `.github/workflows/mutation.yml`.
- **La mutation des règles revient au dimanche**, sous les deux CI, comme avant la 9.1.0 : elle tournait à chaque push de develop, sur la plus grosse machine, jusqu'à une heure, pour une mesure qui ne bloque rien. Sous CircleCI, un paramètre de pipeline `planifie` (socle de la chaîne) : vide, la CI ordinaire ; `mutation`, la planification du dimanche que l'admin crée (case **CI**), ou un pipeline à la main ; `mutation-noyau`, le noyau, à la main. Le workflow `mutation` remplace le job du workflow `push` et le paramètre `cible`. Sous Actions, `schedule` du dimanche et `workflow_dispatch`. Jamais sur une PR, jamais un check exigé, sous aucune des deux.

### Ce qu'un projet fait pour en profiter

**D'abord, côté admin :** retirer `commits` (`ci/circleci: commits` sous CircleCI) des checks exigés sur `develop` et sur `main`, **dans la même heure** que la fusion de la nouvelle config : un check exigé qu'aucune CI ne publie bloque toute PR. Puis reposer `.circleci/config.yml` et `.github/workflows/ci.yml` (sans job `commits`), `scripts/ci/perimetre.mjs` et son banc, poser `scripts/ci/jobs.json` et le classer selon ses apps et paquets, poser la fiche, ajouter le script et l'étape `check:perimetre`, puis passer `test-db` sur le drapeau `api` dans `.circleci/config.yml` et `.github/workflows/ci.yml`. Ce sont des chemins sensibles : sur la branche d'un ticket dont la ligne `Sensibles:` les couvre. Pour la mutation et la CI unique : un projet qui porte les deux CI garde celle qui tourne et retire l'autre (fichiers, gate, script ; case **CI** de `chaine-admin.md`). Sous CircleCI, poser le paramètre `planifie` et ses conditions dans les workflows `pr` et `push` (gabarit), remplacer le job `mutation` du workflow `push` et le paramètre `cible` par le workflow `mutation` (fragments de `socle-tests`), puis créer la planification du dimanche. Sous Actions, insérer les fragments de `socle-tests` (`references/actions/`) et poser `.github/workflows/mutation.yml`. Un projet dont le `perimetre.mjs` est un script à lui en reprend l'idée, sans le remplacer.

## 9.6.0 — 2026-12-04

Mineure : décision de plafond finale, relecture simple des PR de pure documentation, plusieurs tickets dans une PR, constats de pure rédaction renvoyés à une passe qualité, une session de relecture neuve à chaque tour, moment de `/security-review` au choix (décisions du produit du 2026-12-04, déléguées à l'architecte).

### Ce qui change

- **La décision de plafond finale.** Passé le troisième tour refusé d'une PR, l'architecte (ou le conducteur sans programme) peut écrire sur la PR un commentaire dont la première ligne est exactement `Décision de plafond finale — tour <k> — sommet <sha> — <auteur>` (le dernier tour refusé, son sommet en 40 caractères, l'identifiant de sa session), suivie de la raison et de ses lignes `Arbitrage — … — écarté — <raison>`. `decision-relecteur.mjs` la lit : elle vaut décision de plafond (le compte repart de zéro) ; plus récente que chaque refus du dernier tour, sur une tête inchangée, la règle 4 rend `distribuer` avec la mention neuve `après décision finale, non compté` (même fraîcheur qu'un arbitrage) ; écrite sans `Plafond — décision attendue` avant elle, elle est une lecture illisible ; hors de sa forme, aussi. Elle vaut pour toute la suite de la PR, code compris : la session de relecture (skill `relecture`, étape 7) ne bloque plus que sur un constat de sécurité (`C3`, `C4`, une faille) ou de l'axe Règles métier sur une règle haute ; tout autre constat juste devient un doute sous « Relevés tardifs », le verdict peut être `validé`, et l'auteur recopie ces relevés en suite dans `## Comments` de son ticket. Skills `architecte` (§ 5), `chantier` (« Recevoir un plafond »), `relecteur`, `relecture`, ADR « relecture indépendante » (point 8), glossaire.
- **La relecture simple des PR de pure documentation**, sur option : `relecture.documentationSimple` (booléen, `false` dans le gabarit du contrat ; une autre valeur rend la clé illisible, `contrat-illisible`). À `true`, une PR dont aucun fichier n'exige la revue (`relectureSimple` de `revue-exigee.mjs`, la définition du périmètre de documentation) a une seule session, au couple `ordinaire`, même si elle touche une règle haute ou un ticket qui en cite une ; `double-relecture.mjs --documentation-simple` ne garde que la descente d'une règle haute (motif neuf `descente`, deux sessions, couple `sensible`) et un en-tête illisible. Les PR de code ne changent pas. Le Relecteur et le capitaine font le même calcul. Raison : la criticité porte sur le code qui réalise ou prouve la règle ; l'énoncé est validé par le produit.
- **Plusieurs tickets dans une PR.** Le conducteur regroupe dans une même fille et une même PR les tickets qui vont ensemble (même module, mêmes fichiers chauds, ou l'un qui débloque l'autre dans la vague), jusqu'à une PR de l'ordre de 800 lignes de diff hors fichiers générés et lockfiles. Le titre les cite tous, la branche porte le premier ; chacun est réservé et passé à `Fait` dans la même PR. `ticketsDeLaPr` (`double-relecture.mjs`, donc `chemins-sensibles.mjs`) lit chaque ticket cité par le titre ; `identifiant.mjs tickets-de-pr` les rend un par ligne, et la session de relecture donne à l'axe Ticket le contexte de chacun. Skills `chantier` (§ 3, point 3 bis), `tickets` (« Réserver un ticket », point 5), méthode `chaine-de-production.md` § 4.
- **Ce qui bloque, ce qui ne bloque pas.** La session de relecture pose à chaque constat juste une question (skill `relecture`, étape 7, « De pure rédaction ») : « un agent qui code à partir de ce texte écrirait-il un code différent, ou la preuve attendue manquerait-elle ? ». Oui, le constat garde sa gravité (contradiction entre deux documents, décision manquante, preuve qui n'exerce pas sa surface, règle métier, règle de sécurité interne). Non, il est de pure rédaction (numérotation, casse, mention de forme, ligne de glossaire d'un terme sans ambiguïté, format d'en-tête qu'aucun gate ne refuse) : un doute, à aucun tour bloquant, écrit sous la rubrique neuve « Pour la passe qualité » du verdict, avec le correctif mot pour mot. Pas de troisième gravité ; la session ne modifie toujours aucun fichier ; ce qu'un gate refuse reste refusé par lui.
- **Une session neuve à chaque tour.** La règle 6 de `decision-relecteur.mjs` (un tour neuf, sur un sommet neuf) rend `preferees: []` et nomme les sessions du tour clos dans un champ neuf, `archiver` ; `relecteur.mjs distribuer` sort en 2 s'il reçoit l'une d'elles, et le Relecteur les nomme à l'architecte (« PR <n> : session <id> du tour <k> clos, à archiver », cinquième forme de ses lignes). La reprise de la règle 4 (après arbitrage, après décision finale) et la relance d'un verdict incomplet gardent la session : le sommet ne change pas. La borne des tours suivants vaut désormais pour toute PR, code compris, avec ses exceptions (règle haute, sécurité).
- **Le moment de `/security-review`**, sur option : `relecture.securityReview`, `pr` (le défaut, comme avant) ou `livraison` (une autre valeur rend la clé illisible). À `livraison`, une sous-PR de sujet qui touche un chemin sensible n'a plus besoin de `/security-review: lancée` dans son verdict (`securityReviewExigee` de `revue-exigee.mjs`, pour le Relecteur, le capitaine et la session de relecture, dont `axes` écrit « /security-review : à la livraison du sujet ») ; la commande se lance une fois sur la PR de livraison, par une session que le conducteur lance avant `à-fusionner` (skill `chantier`, phase 5), et la fouille approfondie revient à un outil externe d'analyse. Une PR vers `develop` hors sujet la garde ; les critères de sécurité des axes restent bloquants sur chaque PR.

### Ce qu'un projet fait pour en profiter

Reposer les scripts de `fusionner` (`decision-relecteur.mjs`, `double-relecture.mjs`, `revue-exigee.mjs`, `identifiant.mjs`) par l'étape 0 du skill, puis relancer le Relecteur ; pour la relecture simple, ajouter `"documentationSimple": true` à la clé `relecture` de `.claude/chaine.json`, et pour `/security-review` à la livraison, `"securityReview": "livraison"` (un chemin sensible : sur la branche d'un ticket dont la ligne `Sensibles:` le couvre). Le reste se lit dans le plugin.

## 9.5.1 — 2026-12-02

Patch : les scripts de la chaîne lisent les listes de GitHub page par page, sans `gh api --paginate` (ticket 4 de « définitions d'agents »).

### Ce qui change

- **`lire_github <route> --paginate`** (`fusionner/scripts/github.sh`) garde son option et sa sortie, les pages écrites l'une après l'autre. À l'intérieur, la fonction lit `page=1, 2, …` avec le `per_page` de la route (100 quand elle n'en porte pas), jusqu'à une page plus courte. La longueur d'une page est celle du tableau, ou de `.check_runs` pour les check-runs d'un commit. Une page illisible fait échouer toute la lecture, sans rien écrire sur la sortie standard. Une page vide après une page pleine ne s'écrit pas. Au-delà de 50 pages, la lecture sort en 5. Raison : `gh api --paginate` suit des liens que le proxy des sessions cloud refuse ; une file de plus de cent PR ou une PR de plus de cent commentaires pouvait être lue en partie, et un ordre ou un renvoi manqué.
- **Les lectures directes par `gh api --paginate` passent par `lire_github`** : le compte des renvois (`renvois_de`), les séries de la file et la clôture d'un sujet (`sujet.sh`). Chacune garde son contrat d'échec : compte 0 et « commentaires illisibles » pour les renvois, sortie 11 pour la clôture.
- **`pr-ouvertes.mjs`** (`socle-monorepo`) lit les PR ouvertes, leurs fichiers et les PR d'une branche page par page, avec le même plafond de 50 pages. Une page en échec donne toujours « non vérifié », jamais une liste partielle.
- **Le faux GitHub des bancs** (`faux-gh.mjs`) refuse `--paginate` et respecte `page` et `per_page` sur les PR, les commentaires, les événements et les check-runs, comme GitHub. Le réglage `pageCommentaires` disparaît. Les bancs de `github.sh`, du Relecteur, du verdict du capitaine et de `pr-ouvertes.mjs` ont chacun un cas sur plusieurs pages, qui échoue quand seule la première page est lue.

### Ce qu'un projet fait pour en profiter

Reposer les scripts de `fusionner`, de `sujet` et du Relecteur (étape 0 de chaque skill), et `pr-ouvertes.mjs` (`socle-monorepo`).

## 9.5.0 — 2026-12-02

Mineure : le socle de la chaîne pose les deux CI, CircleCI et GitHub Actions ; un projet passe de l'une à l'autre par des réglages des deux plateformes, sans changer son dépôt (ticket 5 de « socles CI CircleCI », décision P-3 du produit).

### Ce qui change

- **Les workflows GitHub Actions reviennent dans le socle.** L'étape 6 de `socle-chaine-de-production` pose `.circleci/config.yml`, `.github/workflows/ci.yml` et `.github/workflows/pr-titre.yml`. `ci.yml` porte les jobs `qualite`, `commits` et `test-db`, les noms des jobs de CircleCI sans le préfixe `ci/circleci: ` ; `pr-titre.yml` porte `pr-titre`, non exigé. Une seule CI est active : l'admin l'active sur sa plateforme et désactive l'autre.
- **Sous GitHub Actions, les brouillons sont vérifiés.** Aucun job n'a de `if:` : un job sauté compterait comme réussi. Chaque job joue `scripts/ci/perimetre.mjs` en première étape, puis arrête ses étapes par un `if:` d'étape quand il n'y a rien à vérifier. La sortie du brouillon relance un run sur le même sommet.
- **`perimetre.mjs` lit aussi l'environnement d'Actions.** La PR, sa base et son sommet viennent de l'événement du run (`GITHUB_EVENT_PATH`), sans appel à l'API GitHub ni jeton. La base est prise dans les branches de `origin` que le clone connaît ; aucun job ne fait de `git fetch`. Le script écrit le même `perimetre.json` que sous CircleCI, et `pret`, `code`, `doc`, `titre` dans les sorties de l'étape.
- **`pr-titre.mjs` sous Actions** confirme par git ce que l'événement lui passe : la tête égale à `GITHUB_HEAD_REF`, la base parmi les branches de `origin`, le sommet égal à `HEAD`.
- **Un gate neuf, `actions-durcie`** (`scripts/verify/actions-durcie.mjs`, script `check:actions`, étape `check:actions` de `scripts/check.mjs` après `check:circleci`) : aucune expression `${{ … }}` dans un `run:`, permissions déclarées et en lecture, actions épinglées par empreinte de 40 caractères, `persist-credentials: false` sur chaque `actions/checkout`, aucun `pull_request_target`. zizmor ne revient pas.
- **La recette de l'admin** (`chaine-admin.md`) a une case **CI** en deux variantes, CircleCI et GitHub Actions : activer l'une, désactiver l'autre, remplacer les checks exigés. La variante Actions dit les actions autorisées, le jeton du workflow en lecture et l'approbation des PR de fourches.
- **L'ADR** `ADR_ALL_ARC-N-ci-sur-circleci.md` garde son nom de fichier ; son titre devient « CI sur CircleCI ou GitHub Actions ».
- **Le capitaine** (`fusionner`), devant une règle de checks exigés vide, nomme les checks des deux CI et renvoie à la case **CI** de la recette.

### Ce qu'un projet fait pour en profiter

- Un projet neuf : rien, les deux CI sont posées ; l'admin joue une variante de la case **CI**.
- Un projet déjà posé reprend l'étape 6 : il reçoit `.github/workflows/ci.yml`, `.github/workflows/pr-titre.yml`, `scripts/verify/actions-durcie.mjs` et son banc, le script `check:actions` et son étape de `scripts/check.mjs`, puis la nouvelle version de `scripts/ci/perimetre.mjs`, `scripts/github/pr-titre.mjs`, de l'ADR et de `docs/agents/chaine-admin.md`. Aucun projet n'a à changer de CI.

## 9.4.1 — 2026-12-02

Patch : le capitaine d'un dépôt sans la chaîne et l'architecte lisent et écrivent GitHub par `gh api` en REST, sans les outils GitHub MCP (ticket 3 de « définitions d'agents »).

### Ce qui change

- **La procédure du capitaine d'un dépôt sans la chaîne** (`architecte/references/lancement.md`) nomme, pour chaque geste, l'appel `gh api` : liste des PR ouvertes, lecture d'une PR, des commentaires, des contrôles et du statut d'un sommet, écriture d'un commentaire, retrait du label `à-fusionner`, fusion par squash avec le sha du sommet. Les lectures paginées se font par `per_page=100&page=N`. Si le mode « Auto » refuse un appel, le capitaine écrit la commande refusée et le message dans son compte rendu et à l'architecte, sans chercher une autre voie. Aucune règle de fusion ne change.
- **Le skill `architecte`** (`SKILL.md`, `CONTENU.md`) vérifie l'accès à GitHub par une lecture REST (`gh api repos/<dépôt> --jq .full_name`), jamais par `gh auth status`, et lit une PR par `gh api repos/<dépôt>/pulls/<n>`.
- **Les bancs de `depot.test.mjs`** exigent les appels `gh api` à la place des noms d'outils MCP et refusent toujours `gh pr`, `gh issue`, GraphQL, `--paginate` et la timeline.

### Ce qu'un projet fait pour en profiter

Rien : le texte est lu dans le plugin.

## 9.4.0 — 2026-12-02

Mineure : le socle posé en « chaîne seule » passe `format:check`, et les lignes que les skills insèrent restent dans leur table (ticket 126 de « gouverner nos boucles »).

### Ce qui change

- **Les gabarits posés sont au format Prettier.** Les vingt gabarits que la pose « chaîne seule » laissait rouges à `prettier --check .` (dix-neuf, plus `anchorpost/manifest.json` avec Anchorpost) sont reformatés avec la configuration `.prettierrc` du socle : `socle-monorepo` (racine, méthode, tickets), `socle-chaine-de-production` (méthode, administration, ADR de la CI), `tickets` (quatre gabarits) et `anchorpost` (manifeste).
- **Les cinq zones qui ferment une table** (`socle:tests`, `socle:prerequis`, `socle:commandes`, `socle:regles`, `socle:routing`) : le marqueur est collé à la dernière ligne de la table, et la table et son marqueur sont placés entre `<!-- prettier-ignore-start -->` et `<!-- prettier-ignore-end -->`. Prettier ne sépare plus les lignes insérées de leur table et ne réaligne plus ses colonnes. La table de routage du `CLAUDE.md` posé était déjà coupée : une ligne vide la séparait de son marqueur, et les lignes de routage du socle de la chaîne, d'Anchorpost et des services s'affichaient hors de la table. La table des contextes de `docs/methode/nomenclature.md`, dont la largeur dépend du titre du projet, porte `<!-- prettier-ignore -->`.
- **Le gabarit de règle** (`docs/agents/gabarits/regle.md`, skill `tickets`) est inscrit au `.prettierignore` posé. Son en-tête YAML porte des repères `{{…}}`, que Prettier lit comme des objets et éclate.
- **Le tranchage des branches** (`socle-monorepo`, étape 1) : un marqueur retiré emporte la ligne vide qui le suit seulement si une ligne vide le précède. Deux lignes vides ne restent plus à la place d'un marqueur, et deux paragraphes ne se collent pas.
- **Les fragments d'arborescence** (`readme-ou-vit-quoi.md` du socle de la chaîne, d'Anchorpost et des quatre services) portent leur propre bloc de code et finissent par une ligne vide : ils se posent sous le bloc de l'arbre du `README.md`. Le fragment d'Anchorpost est désormais posé, comme `anchorpost/SKILL.md` le dit.
- **Le garde du plugin** `scripts/socle-pose-passe-son-gate.test.mjs` joue `format:check` sur le socle posé, avec et sans Anchorpost ; trois tests neufs vérifient qu'une ligne insérée à chacune des cinq zones reste dans sa table, le tranchage, et qu'aucun fichier posé ne porte un repère `{{…}}` éclaté par Prettier. `prettier` entre dans les dépendances de développement du plugin.

### Ce qu'un projet fait pour en profiter

- Un projet neuf : rien, les gabarits posés sont au format.
- Un projet déjà posé peut faire à la main, dans ses fichiers : placer chacune des cinq tables à zone d'insertion et son marqueur entre `<!-- prettier-ignore-start -->` et `<!-- prettier-ignore-end -->`, le marqueur collé à la dernière ligne ; placer `<!-- prettier-ignore -->` au-dessus de la table des contextes de `docs/methode/nomenclature.md` ; retirer la ligne vide au-dessus de `<!-- socle:routing -->` de son `CLAUDE.md`, pour que les lignes de routage entrent dans la table ; ajouter `docs/agents/gabarits/regle.md` à son `.prettierignore`.

## 9.3.6 — 2026-12-02

Patch : la ligne `Claude-Session:` est omise des commits et des corps de PR du dépôt (ticket 128 de « gouverner nos boucles », `P-69`).

### Ce qui change

- Les commits et les corps de PR du dépôt `skills` ne portent plus la ligne `Claude-Session:` : la consigne est dans le `CLAUDE.md` du dépôt. Le workflow « Attribution » (`.github/workflows/attribution.yml`, `scripts/attribution.mjs`) refuse une PR dont un commit ou le corps porte la ligne. Aucun gabarit ne change.

### Ce qu'un projet fait pour en profiter

- Rien : la règle ne vaut que pour ce dépôt.

## 9.3.5 — 2026-12-02

Patch : le banc de la garde de commandes exige le refus des huit commandes qui ont contourné les correctifs du ticket 35 (ticket 127 de « gouverner nos boucles », `A-283`).

### Ce qui change

- **Huit refus attendus au banc de la garde** : `regles.test.mjs` compte un test de plus. Il exige que `decisionCommande` refuse chacune des huit commandes relevées à la relecture du ticket 35 (deux here-docs sur une ligne, here-doc dans une substitution, continuation de ligne, `!(…)` sous `extglob`, `$[ … ]`). Le test attend le refus, pas sa raison. La garde ne change pas.

### Ce qu'un projet fait pour en profiter

- Un projet qui veut ce test repose `scripts/agent/regles.test.mjs`.

## 9.3.4 — 2026-11-30

### Ce qui change

- **Le commentaire d'ordre de fusion ne porte que sa ligne** (dépôt sans la chaîne) : `architecte/SKILL.md` § 5 dit, comme le prompt d'une session de ticket hors chantier (`architecte/references/lancement.md`), que le commentaire `à-fusionner au sommet <sha>` ne porte que sa ligne, hors le pied de page automatique (un résultat de test, une note vont dans un autre commentaire, écrit avant l'ordre) ; les deux disent qu'un push après l'ordre l'annule. Cas vécu le 2026-11-28 : une PR saine portée au plafond des renvois par ces deux gestes.

### Ce qu'un projet fait pour en profiter

- Rien : le texte est lu dans le plugin.

## 9.3.3 — 2026-11-29

Patch : la règle d'écriture du dépôt public est gardée par deux couches, et quatre phrases de skills deviennent neutres (ticket 125 de « gouverner nos boucles », `A-273`, PR 3).

### Ce qui change

- **Couche 1, dans `pnpm test`** : `scripts/depot-public.test.mjs` lit chaque fichier suivi (`git ls-files`, l'arbre extrait, jamais `origin/main`), son texte et son chemin, et refuse sur toute PR, fourches comprises, sans secret : un identifiant de session, d'environnement ou de tâche planifiée ; une ligne `Responsable:` qui ne dit pas « le responsable du produit » ; une branche à initiales ; un contexte d'identifiant ou de chemin hors de `ALL`, `NORD`, `SUD`, `EST`, `DEMO`, `X` ; une adresse électronique hors des domaines réservés et des adresses de service ; un autre auteur ou titulaire que l'organisation ; un nom de projet connu par les empreintes de `scripts/noms-de-projets.mjs`, désormais sur tout l'arbre (aucune empreinte neuve). Les exceptions sont déclarées dans le banc, par chemin et par valeur, avec leur raison : l'identifiant fictif du verdict de relecture dans ses cinq fichiers, les deux gabarits à `{{…}}`, le terme `**Responsable**:` du glossaire, une ligne d'un correctif d'annexe, l'adresse jouet des annexes du ticket 74, une chaîne à `@` d'un banc de `socle-tests`. Un refus nomme le fichier, la ligne et la règle, jamais la valeur. Limite : un contexte en chemin en majuscules, ou un contexte admis suivi d'un tiret et d'un sigle, n'est pris que par la couche 2.
- **Couche 2, hors de `pnpm test`** : `scripts/depot-public-mots.mjs`, joué par le workflow neuf `.github/workflows/depot-public.yml` au push sur `main` et à la main (jamais sur une PR), cherche la liste privée du secret `DEPOT_PUBLIC_MOTS` (catégories `personne`, `depot`, `sigle`, `secteur`), en mots entiers, casse et accents ignorés. Il n'écrit que des fichiers, des numéros de ligne, des rangs d'entrée et des catégories ; un chemin qui porte une forme s'écrit par son rang dans `git ls-files`. Un chemin qui contient une forme, même collée à d'autres lettres, ne s'écrit jamais ; un lien symbolique n'est jamais suivi ; un texte que l'UTF-8 ne décode pas est aussi lu en `latin1` ; le job ne tourne que sur `main`, `workflow_dispatch` compris. Dans le secret, chaque morceau d'une forme séparé par une espace a au moins trois lettres ou chiffres (`carnet-du-pilote` est un morceau). Sorties 0, 1, et 2 si le secret manque ou est mal formé. Limites : un nom collé à d'autres lettres n'est pas une trouvaille ; une forme coupée par un retour à la ligne n'est pas trouvée ; ligatures, pleine chasse, `œ` et `æ` ne sont pas décomposés. La procédure du secret est dans le ticket 125. Limite : une PR qui touche `scripts/depot-public.mjs`, `scripts/depot-public-mots.mjs` ou ce workflow touche du code qui tourne avec le secret ; elle passe par la contre-relecture de l'architecte.
- **Les deux couches lisent l'arbre, pas l'historique** (`P-63` (2)) : ni les messages de commit (qui portent des lignes d'attribution à identifiant de session), ni les branches, ni les PR et leurs commentaires.
- **Quatre phrases neutres** : l'exemple d'une règle de l'organisation cliente sans rapport avec le logiciel devient « une règle d'un organisme extérieur sur l'équipement » (`anchorpost/SKILL.md`, `anchorpost/references/rules/anchorpost.md`, `socle-monorepo/references/methode/nomenclature.md`), et le RGAA est une obligation légale « pour un service public » (`socle-monorepo/references/methode/pare-feu-ci.md`). Les identifiants de tâche planifiée de la carte du programme deviennent « le réveil de suivi ».
- `scripts/depot.test.mjs` garde le workflow neuf (deux déclencheurs, `contents: read`, `cancel-in-progress: false`, aucun cache, `persist-credentials: false`, le secret dans le seul `env:` de l'étape qui lance le script) ; `scripts/points-d-entree.test.mjs` lance la couche 2 avec son secret vidé.

### Ce qu'un projet fait pour en profiter

- **Rien** : le banc et le workflow sont propres au dépôt `skills`, aucun skill ne les pose. Un projet qui veut les phrases neutres repose `.claude/rules/anchorpost.md` (skill `anchorpost`), `docs/methode/nomenclature.md` et `docs/methode/pare-feu-ci.md` (skill `socle-monorepo`) ; aucune règle ne change.

## 9.3.2 — 2026-11-29

Patch : quand GitHub refuse à la session la sortie du brouillon, elle rouvre sa PR hors brouillon (ticket 4 de « socles CI CircleCI », `A-38`).

### Ce qui change

- **Le repli s'écrit en entier dans `chaine-de-production.md` § 5, étape 5.** Sur un projet où le compte des sessions ne peut pas marquer une PR « ready for review », la méthode « sortir du brouillon, puis pousser » ne finissait plus. La session ferme sa PR brouillon, ouvre la neuve hors brouillon (même branche, même base, même titre, même corps), lui pose les mêmes étiquettes, commente l'ancienne avec le nouveau numéro, rejoue le contrôle du titre, republie la déclaration `Périmètre — …` et les commentaires de `## Criticité`, puis pousse `Status: Fait — PR #<n>` : tout dans le même tour, car entre la fermeture et la réouverture `ticket-libre.mjs` verrait le ticket libre. La branche est gardée (ce n'est pas un abandon). La PR neuve suit le régime de sa propre date d'ouverture : la session relit son régime et livre selon lui, puis dit le repli, le nouveau numéro et son régime à qui l'a lancée. Si GitHub refuse aussi la fermeture, elle s'arrête et l'écrit.
- Les autres mentions de la méthode le reçoivent en une phrase ou un renvoi au § 5 : le message de `sujet.sh demarrer` (et son banc `messages-du-regime.test.mjs`), la note de `perimetre.mjs` (et son banc), `issue-tracker.md` (les outils du repli), `revue-de-ticket`, `chantier` (PR de cadrage du conducteur, `regime-7.md`), `architecte`, `sujet`, le fragment `claude-md-fusion.md`, `config.yml`, l'ADR « CI sur CircleCI », `SKILL.md` et `CONTENU.md` du socle.
- **`admin.md` gagne une case** dans la recette CircleCI : vérifier que le compte des sessions peut sortir une PR du brouillon (un essai sur une PR jetable) ; sinon, donner le droit d'écriture au compte ou la permission « Pull requests: write » à l'application GitHub des sessions.

### Ce qu'un projet fait pour en profiter

- **Reposer** `docs/agents/chaine-de-production.md` et `docs/agents/issue-tracker.md`, les scripts de `sujet` (`scripts/chaine/sujet.sh`) et `scripts/ci/perimetre.mjs` avec son banc, et reporter la phrase dans le `CLAUDE.md` (fragment `claude-md-fusion.md`).
- **À faire par l'admin** : vérifier que le compte des sessions peut sortir une PR du brouillon (un essai sur une PR jetable) ; sinon régler le droit, comme la case de `chaine-admin.md` le dit. Un projet où ce droit manque déjà est concerné sans attendre.

## 9.3.1 — 2026-11-29

Patch : la session de relecture ne finit plus son tour sur le compte rendu de `/security-review` (ticket 1 de « relecture-c4 », `A-39`).

### Ce qui change

- **Une consigne explicite, à trois endroits.** Constaté deux fois sur un projet : la session de relecture finissait son tour juste après `/security-review` (`C4`), sans écrire son verdict, et la PR restait `à-relire` des heures. Le compte rendu de la commande intégrée se lisait comme une fin de tâche. `relecture/SKILL.md` (étape 5, puce `C4`) et `relecture/references/gestes.md` (puce « Sortie 0 ») disent désormais, en gras : le compte rendu n'est pas la fin du tour, la session joue aussitôt `revenir`, puis le tri (étape 7) et le verdict (étape 8), dans le même tour, sans s'arrêter ni attendre. `relecteur/references/prompt-session.md` porte la même consigne en « tu » : une ligne « Sécurité : » dans le prompt de création, avant les lignes du produit, et la même phrase dans le message de relance.
- **« Ne jamais »** : une puce de plus, « Finir son tour sur le compte rendu de `/security-review`, sans verdict. » L'ordre des étapes ne change pas : `C4` reste après les axes.
- Bancs : `scripts/relecture.test.mjs` exige la phrase à sa place (puce `C4`, puce « Sortie 0 », puce « Ne jamais ») ; `scripts/relecteur.test.mjs` l'exige dans les deux blocs de `prompt-session.md`.

### Ce qu'un projet fait pour en profiter

- **Rien à reposer** : la session de relecture lit le skill du plugin. Pour constater la correction : sur la prochaine PR à chemin sensible, le verdict est publié dans le même tour que `C4`, sans relance.

## 9.3.0 — 2026-11-29

Mineure : le dépôt prêt à être public (ticket 111 de « gouverner nos boucles », `P-63`, `P-67`, `A-253`, `A-254`, `A-272` à `A-275`). L'arbre de `main` ne nomme plus ni client, ni projet client, ni personne, ni session.

### Ce qui change

- **Une carte nomme une session par son libellé, jamais par son identifiant** (`P-67` (1)) : `<rôle> <ticket, chantier ou programme> du <date>` (« fille 3 du 2026-11-29 », « conducteur demo du 2026-11-29 »), unique dans le dépôt, dans la fiche (`Architecte:`, `Conducteur:`, `Capitaine:` / `Capitaines:`, `Relecteur:` / `Relecteurs:`), la colonne « Session » de `## Vagues`, `## Coût` et `## Dépassements`, le journal et `## Passation` (le prompt du conducteur de suite compris). Les gabarits `carte.map.md` et `programme.md` ne portent plus `session_id`. Les rôles, les tickets, les PR et les coûts restent.
- **Une session se retrouve par `list_sessions` et ses étiquettes**, jamais par un identifiant lu dans la carte : le contrôle de vie de l'architecte (`programme:<nom>`, `role:capitaine`, `role:relecteur`, reconnus au titre du dépôt) et du conducteur (`chantier:<nom>`, `role:capitaine`, `role:relecteur`), le Relecteur et le capitaine cherchés avant d'en lancer un, l'ancien conducteur et l'ancien Relecteur au prompt du successeur ; `get_session` se joue sur l'identifiant que rend `list_sessions`. Les messages entre sessions (prompts de `lancement.md`, `send_message`, lignes « à archiver ») et les commentaires de PR gardent leurs identifiants : ils ne sont pas dans l'arbre.
- **Le gate `tickets`** apparie `## Coût` et `## Dépassements` sur ce libellé (son code ne change pas, ses messages disent « sous ce libellé » et « le rôle qui mène le chantier ») ; `/^session_/` reste refusé sur `Responsable:`.
- **La PR qui clôt un programme retire sa carte et ses passations** de la branche d'intégration (`architecte`, § 2 ; l'historique les garde).
- **Retirés de l'arbre**, par catégorie (comptes lignes / fichiers par `git grep -i` sur tout l'arbre de `main` à 9.1.0 → cette version ; dépôts : les noms des trois dépôts de projets clients, formes à préfixe ou suffixe comprises ; mot du secteur : ses deux orthographes, accentuée et non, singulier et pluriel ; comptes plus larges que ceux du ticket, qui ne comptaient que deux dépôts) : les noms des dépôts de projets clients (563 / 82 → 0) ; les sigles réels de clients comme contexte d'identifiant et en chemin (152 / 35 → 0 : contextes fictifs `NORD`, `SUD`, `EST`) ; le mot qui nomme le secteur des clients (37 / 16 → 0 : « un client », `clients/<slug>/`) ; les numéros de spec réels d'un projet client (« la spec du projet ») ; le nom et les initiales du responsable du produit (15 / 14 → 0) ; les identifiants de session réels (279 / 10 → le seul fictif, dans ses deux fichiers). Les numéros de spec et de règle du produit de lecture sortent de `skills/` (dits en mots, ou remplacés par l'exemple du standard `XYZ` quand ils n'étaient qu'un exemple de forme) ; `docs/` et `scripts/` les gardent ; son nom reste (`P-67` (2)). Les coûts restent.
- **Cartes retirées** (`P-67` (3)) : celles des programmes clos `capitaine-a-jour-et-teste` (et sa passation) et `definitions-d-agents` ; les 26 liens vers elles sont devenus du texte. Les cartes de `perimetre-fige` (rouvert sur `main` pendant cette PR) et de `socles-a-jour` (en suivi), programmes vivants, restent telles quelles : elles se récrivent avec celle du programme en cours (ticket 124). `remontees-<projet>.spec.md` et sa source datée sont renommés `remontees-d-un-projet`.
- **Auteur et titulaire** (`P-67` (4)) : `.claude-plugin/plugin.json` (`author.name`), `marketplace.json` (`owner.name`) et la ligne de copyright de `LICENSE` nomment l'organisation, `MAJ-agency`, sur décision du produit ; le texte de la licence MIT ne change pas.
- **Les bancs qui gardent l'absence de noms de projets** (`depot`, `mobile-en-ci`, `tests-et-heure`, `demarrer-local-socle`) comparent les mots du texte à des empreintes (`scripts/noms-de-projets.mjs`) au lieu de les nommer.
- `docs/agents/issue-tracker.md` dit la règle d'écriture pour l'avenir.

### Ce qui reste dans l'historique (`A-254`, décidée par le produit, `P-63` (2))

L'historique git n'est pas réécrit. Les anciens commits de `main` gardent tout ce qui est retiré ici, lisibles par `git log -p`, un clone complet et GitHub, cartes retirées comprises ; les messages de commit gardent leurs lignes d'attribution à identifiant de session, et chaque commit son auteur ; les branches déjà poussées, les PR, leurs corps et leurs commentaires ne sont pas touchés ; les attributions des commits à venir et les commentaires de PR à identifiant sont hors de l'arbre.

### Ce qu'un projet fait pour en profiter

Reposer les gabarits `carte.map.md` et `programme.md` du skill `tickets`, et écrire ses cartes au libellé ; une carte déjà écrite avec des identifiants n'est pas refusée par le gate (il compare des cellules), mais sa colonne « Session » se récrit au libellé à la prochaine ligne de `## Dépassements`, la clé devant être la même dans les deux sections.

## 9.2.0 — 2026-11-29

Mineure : un ordre de fusion mal formé est renvoyé avec sa vraie cause, hors du plafond de trois (ticket 5 de « périmètre figé », `A-14`, `A-20`, `P-6`).

### Ce qui change

- **Le capitaine d'un dépôt sans la chaîne renvoie un ordre mal formé** (`architecte/references/lancement.md`, bloc « Procédure : ») : un commentaire d'un compte de confiance, non édité, qui contient `à-fusionner au sommet ` sans être un ordre de la forme exacte (accents graves, texte avant, citation, paragraphe après la ligne) est renvoyé avec le motif `ordre mal formé`, qui dit la cause et le geste attendu. Ce renvoi ne compte pas dans le plafond de trois ; au cinquième, la PR est signalée au produit une fois, jamais fusionnée. « Aucun ordre » et « sha différent de la tête » gardent le motif « le sommet a bougé après le label ».
- **Le prompt d'une session de ticket hors chantier dit que l'ordre ne porte que sa ligne** (pied de page automatique toléré) : tout compte rendu va dans un commentaire séparé, écrit avant l'ordre.
- **Les tests de `scripts/depot.test.mjs` le tiennent** : les phrases exigées, le banc du capitaine (`lireFil`, `decider`) et le cas de la #175.

### Ce qu'un projet fait pour en profiter

Rien dans un dépôt à la chaîne. Dans un dépôt sans la chaîne, un capitaine déjà lancé garde la procédure de son prompt. Pour en profiter, l'architecte supprime ses réveils (`list_triggers`, puis `delete_trigger` sur ceux dont `persistent_session_id` est la session de ce capitaine), puis `archive_session`, puis lance un capitaine neuf par le prompt de `lancement.md`, procédure nouvelle entière.

## 9.1.0 — 2026-11-29

Mineure : les lecteurs de la CI la lisent sous CircleCI (ticket 2 de « socles CI CircleCI », `A-19`).

### Ce qui change

- **`avancement.mjs` (skill `tickets`) lit les statuts de commit** (règle 5) : la CI d'une PR ouverte compte ses check-runs et les statuts de `commits/<sha>/status`, ceux que publie CircleCI (`ci/circleci: <job>`) ; `failure` et `error` comptent rouges, `pending` en cours, `success` vert.
- **Le réglage des checks exigés vides nomme les checks CircleCI** (`fusionner/scripts/github.sh`, `reglage_checks_vides()`, `A-13`, `A-24`) : `ci/circleci: perimetre`, `qualite`, `commits`, `test-db`, jamais `pr-titre` ni zizmor, avec la case « CI CircleCI », point 5, de `docs/agents/chaine-admin.md`. `checks_exiges()` ne lit toujours que `develop` (`A-29`).
- **`socle-tests` sous CircleCI** (`A-16`, `A-33` à `A-36`) : `references/ci/mutation.yml` (workflow Actions) disparaît ; `references/circleci/` porte cinq fragments que la pose insère dans `.circleci/config.yml` du socle de la chaîne, juste avant ses marqueurs `# socle-tests:<lieu>` (nouveaux dans le gabarit) : la couverture du diff dans `test-db` (checkout complet), le rapport de preuves dans `qualite`, et, avec `apps/api/`, le paramètre de pipeline `cible` (`regles` ou `noyau`) et le job `mutation` au workflow `push`, sur develop seule, jamais un check exigé. `mutation:regles` part à chaque push de develop, le noyau d'un pipeline lancé à la main avec `cible: noyau`. La synthèse va dans le journal du job, la mesure en artefact ; la mesure précédente n'est plus relue (il faudrait un jeton CircleCI) : la synthèse dit « Pas de mesure précédente lisible : aucune baisse ne se juge. »
- **`coverage-diff.mjs`** exige les suites sur base sous `CIRCLECI=true` comme sous `GITHUB_ACTIONS=true` ; **`preuves.mjs`** écrit le rapport entier sur la sortie standard sous `CIRCLECI=true` seulement (le journal du job), rien de plus en local.
- Les ADR gabarits `tests-sans-infrastructure` (mode `CHECK_DOC_SEULE`, arrêt vert de `test-db`) et `score-de-mutation` (job `mutation`, point 5 réécrit) suivent ; `SKILL.md` et `CONTENU.md` de `socle-tests` aussi.
- **`MOBILE_CI.md`** (`socle-mobile-expo`) garde ses sept règles et dit pour chacune ce qui vaut sous CircleCI : `store_artifacts`, `when: on_fail`, `no_output_timeout` et `timeout`, le tri par `perimetre` et `sauter-si` au lieu de `paths` ; l'émulateur Android y est « à éprouver sur un premier projet », sans extrait.
- Bancs : `scripts/pose-du-socle.mjs` (`insererSocleTests`) et `scripts/poses.test.mjs` posent la config avec ce que `socle-tests` y insère, que les bancs posés jouent (`circleci-durcie`) ; `scripts/preuve-suffisante-socle-tests.test.mjs` juge les fragments et la config insérée ; `scripts/mobile-en-ci.test.mjs` suit.

### Ce qu'un projet fait pour en profiter

- **Reposer les scripts** de `fusionner` (`scripts/chaine/github.sh` et `checks-exiges-vides.test.mjs`) et de `tickets` (`scripts/docs/avancement.mjs` et son banc), et, de `socle-tests`, `scripts/verify/coverage-diff.mjs`, `preuves.mjs`, `mutation-regles-synthese.mjs` et leurs bancs.
- **Insérer les étapes de `socle-tests` dans sa config CircleCI** (chemin sensible, par un ticket) : les fragments de `skills/monorepo/socle-tests/references/circleci/` aux places de leurs marqueurs (une config posée avant 9.1.0 n'a pas les marqueurs : mêmes places, à la main), `{{SCOPE}}` et `{{PROJET}}` substitués, le `- checkout` de `test-db` en `checkout: method: full` ; puis `pnpm check:circleci`.
- **Retirer `.github/workflows/mutation.yml`**, et amender les deux ADR du projet comme les gabarits.

## 9.0.1 — 2026-11-29

### Ce qui change

- **La fiche `.claude/rules/anchorpost.md` posée telle quelle passe le gate `references-agent`** (ticket versions 2, `A-30`) : quatre lignes de `skills/chaine/anchorpost/references/rules/anchorpost.md` citaient un identifiant ou un chemin qu'un projet n'a pas forcément (`SPEC_ALL_SOC-1.02`, `anchorpost/identifiers-resolutions.json`, `scripts/verify/preuves.mjs`, `anchorpost/epics-assignments.json`) et le gate les refusait, sans dette possible. Le premier devient le gabarit `SPEC_<CTX>_<TRI>-<n>.<NN>`, les deux fichiers optionnels sont nommés « s'il existe », le script de preuves se dit « posé par `socle-tests` ».
- Le banc `scripts/socle-pose-passe-son-gate.test.mjs` joue aussi une pose avec Anchorpost (option `anchorpost` de `poserLaChaineSeule`) : le gate y est vert avec les seules références gelées déjà attendues. Le gate n'est pas assoupli.

### Ce qu'un projet fait pour en profiter

- Reposer la fiche (`anchorpost`, étape 5) ; un projet qui l'a adaptée à la main y reporte ces quatre lignes.

## 9.0.0 — 2026-11-29

Majeure : le socle de la chaîne ne pose plus la même CI (`A-19` de la spec « CI CircleCI posée par le socle de la chaîne »).

### Ce qui change

- **Le socle de la chaîne pose CircleCI, plus GitHub Actions** (ticket 1 de « socles CI CircleCI », règle 1) : `.circleci/config.yml` (gabarit `references/circleci/config.yml`, sans orbe, images épinglées par empreinte, paramétré par le nom du dépôt, le scope et le paquet API), `scripts/ci/perimetre.mjs` et son banc, les gates `circleci-durcie` et `circleci-valider` (`pnpm check:circleci`, inséré par la pose dans `package.json` et `scripts/check.mjs` après `check:settings`) et l'ADR « CI sur CircleCI ». Cinq jobs, chacun un statut `ci/circleci: <job>` : `perimetre`, `qualite`, `commits`, `test-db`, `pr-titre` dans le workflow `pr` ; les quatre premiers, de mêmes noms, dans le workflow `push` de develop et main. `ci/ci.yml`, `ci/pr-titre.yml` et zizmor ne sont plus posés (`A-13`).
- **Un vert prouve une vérification** (défaut D1, règle 3, `A-21`, `A-25`) : `perimetre` est rouge sur une PR en brouillon, et sur une branche toujours sans PR après 3 minutes de relecture (« aucune PR : pousser après l'ouverture de la PR ») ; une branche `sujet/*` ou `livraison/*` sans PR se vérifie contre develop, sans attendre ; seule une PR vers une base hors develop, main et `sujet/` s'arrête verte.
- **La méthode s'inverse** : la PR sort du brouillon, **puis** le dernier push (au plus tard la ligne `Status: Fait — PR #<n>`) crée le pipeline qui compte ; jamais de commit vide pour relancer la CI. Écrit dans `chaine-de-production.md` § 5, `sujet.sh` (message du régime 8), `sujet/SKILL.md`, `chantier/SKILL.md` et `references/regime-7.md`, `issue-tracker.md` de `tickets`, `revue-de-ticket/SKILL.md` et le fragment `claude-md-fusion.md`.
- **Le check `PR titre` devient le job `pr-titre`**, non exigé (`A-24`) : sous `CIRCLECI=true`, `pr-titre.mjs` lit ses entrées dans l'API GitHub par le numéro de PR du périmètre et le jeton `GITHUB_TOKEN_LECTURE`.
- **`check.mjs` de `socle-monorepo` gagne le mode `CHECK_DOC_SEULE`** (`A-26`) : sur un diff de documentation seule, seules les étapes de la clé `etapes` de `scripts/chemins-documentation.json` (posé avec lui, au projet) tournent ; la liste blanche des chemins de documentation est dans le même fichier. Il ne suppose rien de la chaîne.
- **L'image et pnpm suivent 8.12.0** : `cimg/node:26.13.1`, épinglée par empreinte ; la commande `installer` installe pnpm 12 par `npm install --global pnpm@12` (Node 26 n'embarque plus corepack), puis `pnpm install --frozen-lockfile` passe au `packageManager`.
- **`.circleci/**` et `scripts/ci/**` sont des chemins sensibles** du contrat (règle 6) ; `scripts/ci/` entre dans le bloc `socle:poses-du-plugin` de `.prettierignore`.
- **La recette de l'admin est celle de CircleCI** (règle 7, `A-27`) : jeton GitHub en lecture (un an), contexte `<dépôt>-github-lecture` restreint au projet, projet en « All pushes » avec « Only build pull requests » décoché, annulation des workflows redondants, secrets refusés aux fourches, puis les checks exigés après un premier pipeline vert : ceux du workflow `pr` sur `develop` (sans `pr-titre`), ceux du workflow `push` sur `main` (sans `perimetre`). Aucun ruleset de checks sur `sujet/*` : il refuserait les pushes directs du capitaine.
- Les bancs `scripts/depot.test.mjs`, `scripts/pose-du-socle.mjs`, `scripts/poses.test.mjs`, `scripts/socle-pose-passe-son-gate.test.mjs` (`check:circleci` joué dans le dépôt « chaîne seule »), `scripts/check-doc-seule.test.mjs` (nouveau) et `scripts/sautes-admis.mjs` (vide : plus aucun saut admis) exigent CircleCI.

### Ce qu'un projet fait pour en profiter

- **La bascule, par un ticket du projet** (chemin sensible) : poser `.circleci/config.yml`, `scripts/ci/`, `scripts/verify/circleci-*.mjs`, `check:circleci`, `scripts/ci/*.test.mjs` dans `check:tickets`, `scripts/chemins-documentation.json` et le mode `CHECK_DOC_SEULE` de `scripts/check.mjs`, reposer `scripts/github/pr-titre.mjs`, ajouter `.circleci/**` et `scripts/ci/**` à `cheminsSensibles` et `scripts/ci/` au bloc `socle:poses-du-plugin`, l'ADR « CI sur CircleCI » ; retirer `.github/workflows/ci.yml` et `pr-titre.yml` une fois les checks CircleCI exigés.
- **La recette de l'admin** : la case « CI CircleCI » de `docs/agents/chaine-admin.md`, dans son ordre ; les checks exigés se basculent après un premier pipeline vert, et les anciens checks d'Actions se retirent en même temps.
- **La méthode** : reposer `chaine-de-production.md` et le fragment de `CLAUDE.md` ; une session sort sa PR du brouillon avant son dernier push.
- Le capitaine et les lecteurs de checks (fusionner, chantier, tickets, socle-tests) suivent par le ticket 2.

## 8.12.0 — 2026-11-29

### Ce qui change

- **Les sept socles posent la dernière majeure de chaque outil qui fonctionne avec les autres** (programme « socles à jour », chantier 1) : Node 26 (`.nvmrc` ; `engines` `^22.22.3 || ^24.15.0 || >=26.0.0`, le plancher réel de la chaîne), `@types/node` 26, pnpm 12.23.0, vitest 5, vite 8, TypeScript 6, Zod 4 (`z.url()`, `z.flattenError`, `code: "custom"`), nestjs-zod 5.6, dotenv 18, unplugin-swc 2, commitlint 21, lint-staged 17, globals 17, `@hookform/resolvers` 7, Expo SDK 58 (React 19.3.0, React Native 0.88.1, reanimated 4.7.1, worklets 0.13.0, gesture-handler ~3.3.0 : les valeurs de son `bundledNativeModules.json`, jamais `latest`).
- **Les peers qu'un outil exige sont déclarés** : `vite` à côté de `vitest` dans chaque paquet qui teste (vitest 5 ne l'embarque plus), `@vitest/coverage-v8` à la version du vitest **installé** (`socle-tests` la lit dans `vitest/package.json` ; le message de `coverage-diff.mjs` aussi, et la nomme), `@expo/log-box` au mobile. Une fiche nouvelle, `.claude/rules/dependances.md` (`paths: ["**/package.json"]`), pose la règle et son pourquoi.
- **Une seule version de React, react-dom, `@types/react`, TypeScript et Zod** : catalogue pnpm dans `pnpm-workspace.yaml`, `catalog:` dans tous les paquets qui les déclarent.
- **pnpm 12** : `linkWorkspacePackages` et `engineStrict` passent de `.npmrc` (supprimé, plus lu) à `pnpm-workspace.yaml` ; les scripts de build s'autorisent par `allowBuilds` (`@swc/core`, `esbuild`) et `@scarf/scarf` est refusé. Node 25 et suivantes n'embarquent plus corepack : le README de la racine dit `npm install --global pnpm@12`, puis pnpm passe de lui-même à la version de `packageManager`. `pnpm doctor` est devenu une commande de pnpm : le script `doctor` du mobile se joue par `pnpm run doctor`.
- **TypeScript 6** : `moduleResolution: Node16` pour l'API et les paquets, plus de `baseUrl` (les `paths` portent leur `./`), `noUncheckedSideEffectImports: false` au mobile (`import "@/global.css"`). `coverage-diff.mjs` n'envoie plus `--coverage.all` (retirée depuis vitest 4). `eslint-plugin-import`, jamais importé, n'est plus posé au web.
- **Les versions qui restent, et pourquoi** (la condition qui les relèvera est écrite dans le `CONTENU.md` du skill) : NestJS 11 (nestjs-zod 5.6 n'accepte pas Nest 12) ; ESLint 9 (`eslint-plugin-jsx-a11y` 6.10 plafonne à 9) ; TypeScript 6, pas 7 (l'API compilateur que lit `tests-creux.mjs` a disparu, typescript-eslint 8 demande `<6.1`) ; NativeWind 4 / Tailwind 3 (NativeWind 5 est en rc) ; reanimated, worklets et gesture-handler au bundle du SDK 58 ; `postgres:16` ; `@maj-agency/anchorpost` en `^2.0.3`.
- **Preuve** : un monorepo neuf posé par les skills (racine, contrats, api, web, mobile, tests, chaîne), Node 26.13.1 et pnpm 12.23.0, `pnpm install` sans avertissement de peer, `pnpm check` vert en 10 étapes ; `check:coverage` refuse une ligne ajoutée à un fichier sans test (« aucun test n'exécute ce fichier ») et accepte la retouche d'un fichier testé.
- Le `package.json` du dépôt monte ses propres `typescript` (6), `globals` (17) et `typescript-eslint` pour linter les gabarits avec ce qu'ils posent ; `pnpm-lock.yaml` régénéré avec pnpm 10.28.0, celui de la CI du dépôt.

### Ce qu'un projet fait pour en profiter

- Rien n'est obligatoire : un projet existant n'est pas touché. Un projet qui monte à la main reprend les versions ci-dessus, déclare `vite` à côté de `vitest`, installe `@vitest/coverage-v8` à la version de son vitest, et déplace `link-workspace-packages` et `engine-strict` de `.npmrc` vers `pnpm-workspace.yaml` avant de passer à pnpm 11 ou 12.

## 8.11.0 — 2026-11-29

### Ce qui change

- **L'ascendance documentaire, un réglage du projet désactivé par défaut** (cas vécu sur un projet le 2026-11-29, qui avait dû interdire les cartes sur le sujet pendant une mise à jour, décision A-65 de son programme) : sous la clé facultative `ascendanceDocumentaire` de `.claude/chaine.json` (`chemins`, `exclus`, `commande`), lue sur `origin/develop` seulement, `sujet.sh fusionner` squashe sans mise à jour ni nouvelle CI une sous-PR dont les checks exigés sont verts sur son sommet, quand son sujet, en retard sans conflit, n'apporte depuis sa base que de la documentation déclarée : fichiers ordinaires sous les `chemins` et hors des `exclus`, acceptés par la `commande`, ni index générés, ni chemins sensibles, ni le contrat ou la liste des index, ni fichiers d'outillage (manifestes, verrou, configuration d'outils), ni touchés par la sous-PR ; la `commande` se joue dans un worktree d'`origin/develop` ; le gate `tickets` du projet est rejoué, vert, sur la combinaison, puis sur le squash. La sortie le dit (`ASCENDANCE DOCUMENTAIRE : …`), comme la ligne `FUSIONNÉE` de la boucle.
- **Le contrôle 12 sous ce réglage** : arbre du squash = arbre testé + le seul delta documentaire du sujet pris par GitHub, vérifié sha pour sha (l'arbre de `git merge-tree` du sommet et du sujet) puis fichier par fichier (`arbre_documentaire`, `github.sh`) ; sinon sortie 12, `ARBRE DIFFÉRENT`, comme avant.
- **Tout le reste garde la règle d'ascendance**, le motif dit (`ascendance documentaire écartée (…)`) : réglage ou contrat illisible, delta mêlé de code, conflit d'index, gate rouge ou non joué. Les PR vers develop, les PR de mise à jour d'un sujet et `relancer` ne changent pas ; le réglage vaut aux deux régimes.
- Les bancs `sujet-fusionner.test.mjs` et `github.test.mjs` tiennent ces comportements.

### Ce qu'un projet fait pour en profiter

- Reposer `scripts/chaine/` (`/maj-skills:fusionner poser`, avec `sujet poser`) : `github.sh`, `sujet.sh` et `boucle.sh` changent ensemble.
- Pour l'activer, une PR vers `develop` (chemin sensible `.claude/**`) ajoute à `.claude/chaine.json` : `"ascendanceDocumentaire": { "chemins": ["docs/**/*.map.md"] }`, les seules cartes de chantier. N'y déclarer que ce qu'aucun gate ne lit en combinaison avec le code : la source d'un index généré, ou ce qu'un gate du projet relie au code, reste dehors (skill `fusionner`, « Ascendance documentaire »).
- Sans rien faire, rien ne change.

## 8.10.6 — 2026-11-28

### Ce qui change

- **Un sujet livré ne se rouvre plus quand sa carte est en retard** (ticket 108, `A-246`, `A-256` (6)) : `sujet.sh livre` (`sujet_livre`) dit livré, quelle que soit la phase de la carte, un sujet dont la branche est absente d'`origin` et dont la fusion de livraison est dans `develop` ; la carte en `6-nettoyage` ou `fini` suffit toujours, et une livraison intermédiaire, branche gardée, reste un sujet vivant. `demarrer` place un ticket ajouté après la livraison sur `develop` (`hors-sujet`), `regrouper` refuse le sujet (sortie 4), et `regrouper-series` saute la série dont le sujet choisi est livré, sans arrêter les suivantes (le saut se dit sur la sortie d'erreur en `--dry-run` seulement). La carte avance alors sur `develop` par des PR de documentation, sans passer en `6-nettoyage` avant la fin (`chantier/SKILL.md` § 7, point 1).
- **`clore` dit le proxy** (`A-247`) : une suppression refusée dont la sortie du push porte `HTTP 403` sort en 3 avec « refusée par le proxy de la session (HTTP 403) », et la consigne de la jouer d'un poste local ; `chantier/SKILL.md` § 7, point 4 : les branches restantes s'écrivent dans la carte, à la ligne `Branches à supprimer d'un poste local :` de la PR qui passe en `Phase: fini`, et se nomment à l'architecte (au produit sans programme).
- **`livrer` régénère les index de la tête qu'il livre** (ticket 109, `A-248`, `A-256` (7)) : arbre de travail propre exigé (sortie 6), branche locale `sujet/<nom>` aux commits non poussés refusée (sortie 4), tête d'avant rendue à la sortie ; s'ils changent, le commit `docs: régénère les index avant la livraison` part sur `sujet/<nom>` avant la PR (livraison complète, sans `gh` aussi) ou sur la branche jetable (intermédiaire ; sans `gh`, la consigne nomme son sha). Régénération, hook ou push refusés : 3, 5 ou 11, aucune PR ouverte. Le titre de `livrer-prets` ne compte pas ce commit.
- **`carte <nom>` joue le gate `tickets`** (`A-249`, `A-256` (8)) : `scripts/verify/tickets.mjs` sur le sommet qui part, dans un worktree détaché retiré dans tous les cas ; rouge : `REFUS`, sortie 9, rien de poussé ; sa sortie 2, ou le gate absent du sommet : dit, non joué, la carte part.
- Les bancs `sujet.test.mjs`, `sujet-clore.test.mjs`, `sujet-carte.test.mjs`, `fusionner.test.mjs` et `scripts/bascule.test.mjs` tiennent ces comportements ; le dépôt jouet pose un faux gate `tickets`.

### Ce qu'un projet fait pour en profiter

- Reposer `sujet.sh` (`sujet poser`).

## 8.10.5 — 2026-11-28

### Ce qui change

- **Le gabarit `index-generes.json` ne nomme plus l'API qu'un projet n'a pas** (ticket 116, `A-263`) : l'entrée `apps/api/openapi.json` en est retirée ; l'étape 3 de `socle-chaine-de-production` l'écrit, entière, pour un projet qui a `apps/api/`, et l'étape 3 de `socle-nest-hexagonal` l'ajoute quand la chaîne est posée.
- **Une phrase sur les index qui lisent un autre fichier généré** : leur `commande` le régénère d'abord (`prisma generate && …`), car `regenerer_index` la joue sur l'arbre de la fusion ; leur `verification` joue le banc qui verrait l'index faux (étape 3 et `CONTENU.md`).
- **Deux phrases corrigées** : `README.md` (un banc du plugin vit sous `scripts/` d'un skill que rien ne pose) et `CONTENU.md` (chaque cas de `regles.test.mjs` ne donne son régime et ses chemins sensibles que s'il en dépend).
- **Deux pièges** dans `pieges.md` : le pre-push joue `pnpm run check` entier (le pousser en tâche de fond, délai d'au moins quinze minutes) ; commitlint avertit `footer-leading-blank` sur une ligne de référence au milieu d'un paragraphe.
- **Le conducteur n'ouvre aucune PR de code vers `develop` hors du socle** (`A-265` (2)) : une puce de `chantier/SKILL.md` § « Ne jamais » ; un code à écrire est un ticket, qu'une fille livre.
- **Précision sur 8.0.1** : une PR de fourche vers `develop` n'est pas marquée par `file.sh` (la marque ne vaut que vers un sujet) ; la boucle la prend « prête » et `passer.sh` la saute en 7 avant tout fetch. La boucle la met de côté pour son lancement (`sautees`) : elle ne bloque aucune autre PR, et chaque lancement de la boucle la relit et la saute de nouveau.
- Les bancs `scripts/chaine-seule.test.mjs` et `scripts/bascule.test.mjs` tiennent ces textes.

### Ce qu'un projet fait pour en profiter

- Un projet sans API retire l'entrée `apps/api/openapi.json` de son `scripts/docs/index-generes.json` s'il l'a ; un projet avec API n'a rien à faire.
- Un projet repose `chantier` en mettant le plugin à jour : le skill se lit dans le plugin.

## 8.10.4 — 2026-11-28

### Ce qui change

- **Un ticket qui prouve une règle haute exige désormais deux relectures et la ligne `Relecture: double`** (ticket 115, `A-262`, qui applique `A-200` (3) et `A-202` (4)), en régime 8 : le calcul « double relecture exigée » (`double-relecture.mjs`) et la règle 14 du gate `tickets` lisent la ligne `Prouve:` comme `Règles:` ; la cause rendue porte le motif `Prouve:`, une valeur mal formée est dite « illisible » avec le nom de la ligne, et la spec ne donne pas de `Prouve:` par héritage. `chantier/SKILL.md` et `chaine-de-production.md` (§ 3) le disent.
- **La demande `À relire` dit le pied de page qu'elle tolère** : celui qu'ajoute une session cloud, exact, est retiré à la lecture ; un pied altéré fait que la demande n'est pas lue (`chaine-de-production.md`, § 5, étape 5).

### Ce qu'un projet fait pour en profiter

- Reposer `scripts/chaine/` (`/maj-skills:fusionner poser`) et `scripts/verify/` (`/maj-skills:tickets`) **ensemble** : le gate et le calcul restent d'accord.
- Les tickets ouverts d'un projet qui citent déjà une règle haute sur `Prouve:` seront refusés par le gate à la repose, faute de `Relecture: double` ; leur nombre n'a pas été relevé, la ligne est à ajouter à chacun.

## 8.10.3 — 2026-11-28

### Ce qui change

- **Le conducteur apprend ce qu'une PR attend de lui par une ligne, et ne s'abonne à aucune PR** (ticket 100, `A-233`, `A-241` (1)) : `chantier/SKILL.md` § 6, point 0 ter, dit ce qui le réveille (son réveil de 45 minutes, les lignes du Relecteur, des filles, de l'architecte, du capitaine en réponse seulement), ce qui ne le réveille pas (une distribution), et qu'une ligne se traite dans le tour qu'elle ouvre, le gel d'abord, puis son contexte, puis la ligne lue à la source. « Ne jamais » interdit `subscribe_pr_activity`.
- **Un message dont l'ordre compte part avec `priority: "next"`, jamais `now`** (ticket 103, `A-238`) : `architecte/SKILL.md` § 5 (une puce) et `chantier/SKILL.md` § 6 (point 4 bis) ; l'auteur vérifie ensuite à la source que le geste n'a pas eu lieu, et le fait défaire par un message s'il a eu lieu. Les autres messages restent sans `priority`.
- Les bancs `scripts/bascule.test.mjs` et `scripts/relecteur.test.mjs` tiennent ces textes.

### Ce qu'un projet fait pour en profiter

- Rien à reposer : ce sont des textes de skills.

## 8.10.2 — 2026-11-28

### Ce qui change

- **Le plafond du conducteur se lit à chaque tour** (ticket 102, `A-237`, `A-241` (1), (2)) : `chantier/SKILL.md` § 6, point 0, met le gel d'abord, puis son propre contexte (`get_session` sans argument, comparé à `contextePilote`), puis le motif du tour (réveil, ligne, message) ; le premier tour, où `used_tokens` peut valoir 0, se tient court. Celui des filles reste relevé à chaque réveil.
- **L'architecte relève aussi le contexte de chaque conducteur** à son contrôle de vie, après les quatre signes ; atteint et absent de `## Dépassements`, il se traite comme un plafond signalé.
- **La relève d'un conducteur est d'office** (`P-63` (3)) : au premier moment calme (aucune de ses propres PR en relecture, aucune vague en cours de lancement), le produit informé en une ligne, en six gestes écrits (`chantier/SKILL.md` § 6, point 1 bis) : (1) l'ancien écrit la passation (PR ouvertes, coût, prompt du successeur sans programme), supprime ses réveils et écrit « relève prête » ; (2) l'architecte lance le conducteur de suite, ou, sans programme, le produit l'ouvre depuis l'application ; (3) le conducteur de suite reprend (ligne `Conducteur:`, filles prévenues, PR de l'ancien passées), puis l'ancien est nommé « à archiver » ; (4) sans programme, l'ancien Relecteur est archivé avant le neuf ; (5) dans un programme, les lignes en échec vers l'ancien sont relayées par l'architecte ; (6) le prompt du successeur sans programme. Un conducteur relevé s'archive sur sa ligne « à archiver », ses PR passées.
- Le banc `scripts/bascule.test.mjs` tient ces textes ; le titre du § 6 suit.

### Ce qu'un projet fait pour en profiter

- Rien à reposer : ce sont des textes de skills. La ligne du plafond du conducteur de `chaine-de-production.md` (table des coûts) se met à jour à la repose de `socle-chaine-de-production`.

## 8.10.1 — 2026-11-28

### Ce qui change

- **Un garde du plugin pose un socle en « chaîne seule » et y joue `lint` et `check:contexte`** (ticket 114, `A-261`) : `poserLaChaineSeule` (`scripts/pose-du-socle.mjs`) pose la racine de `socle-monorepo` sans service et le socle de la chaîne, comme l'annexe du ticket 91 ; `scripts/socle-pose-passe-son-gate.test.mjs` y joue `lint`, le registre des coûts, le gel (les douze références attendues vers des briques non posées, ni plus ni moins) et `check:contexte`, tous verts. Le prochain gabarit qui rougit le lint ou `references-agent` d'un projet neuf rougit ici. Prettier n'y est pas joué.
- `eslint`, `@eslint/js`, `globals` et `typescript-eslint` en dépendances de développement du plugin (`P-63`), aux bornes du gabarit : le jouet les lit par le lien de `node_modules`.

### Ce qu'un projet fait pour en profiter

- Rien : un garde du plugin seul, aucun fichier posé ne change.

## 8.10.0 — 2026-11-28

### Ce qui change

- **La session de relecture lit le périmètre et les suites** (skill `relecture`, étape 1) : la déclaration retenue (`Périmètre — <objet>` et ses lignes `Fichiers:`, `Décisions:`, `Sujets:`, la première, jamais modifiée, d'un compte qui compte) et chaque commentaire `Suite — <objet> — <ticket ou PR>`, comme elle lit les arbitrages. Une lecture en échec n'est jamais « aucune déclaration » ni « aucune suite ».
- **Les règles ne jouent que sur une PR de documentation à déclaration retenue** : celle où `gestes.sh axes` écrit « revue exigée : non », ou « revue exigée : oui, un fichier qu'aucune ligne de la table ne couvre est du code : » (`revue-exigee.mjs` seul la reconnaît, pour la session comme pour le Relecteur). Sinon rien ne change.
- **Les trois axes de documentation reçoivent la déclaration** : une entrée neuve, `<périmètre>`, dans `prompt-documentation.md`, `prompt-tickets.md` et `prompt-regles-metier.md`, telle que GitHub la rend, ou « aucune déclaration » ; l'axe Tickets la reçoit aussi, bien qu'il ne reçoive pas la section `## Criticité`. Ni les commentaires `Suite`, ni les verdicts d'avant n'entrent dans un axe.
- **Un critère de plus par axe, « Périmètre »** : `D9`, `K7` et `M5`, qui citent `docs/agents/chaine-de-production.md` § 5 (« Périmètre, règle 3 ») : une décision, un fait ou une ADR que la déclaration ne nomme pas est un bloquant ; sa correction est le retrait. `D1` à `D8` restent le bloc du régime 7, mot pour mot ; `D9` est propre au régime 8, et `M1` redit toujours `D8`.
- **Le renvoi en suite, au tri** : un bloquant qui remplit deux conditions (le lever demande une décision, un fait ou un fichier hors du périmètre déclaré ; un commentaire `Suite` nomme un ticket ou une PR qui existe) s'écrit sous « Écartés au tri » avec le motif `suite` et la suite nommée. Un bloquant sur le périmètre déclaré, ou de `D9`, `K7`, `M5`, ne se renvoie jamais en suite ; une suite introuvable laisse le constat bloquant.
- **Les tours suivants sont bornés** : après un verdict refusé, un bloquant n'est admis que s'il porte sur une ligne modifiée depuis le sommet du tour précédent, ou s'il reprend un bloquant non levé du verdict précédent ; tout autre constat est ramené à un doute, sous une ligne neuve du verdict, `Relevés tardifs : <n | sans objet>.`, précédée d'une ligne vide, hors du tableau et de `Bloquants:`. Exception : un constat de l'axe Règles métier sur une règle de criticité haute bloque à tout tour. Les axes relisent toujours tout le diff ; la borne joue au tri.
- **Une sous-commande neuve, `gestes.sh depuis '<brouillons>' '<sommet précédent>'`** : pour chaque constat de `depuis.txt`, `modifiée` ou `inchangée` depuis ce sommet (`git diff -U0`), un fichier absent du sommet précédent `modifiée` en entier ; sortie 12, la cause écrite, sur un sommet hors de sa forme ou introuvable, un fichier hors du diff relu ou `depuis.txt` absent. Deux échecs : la borne ne joue pas pour ce tour, et le verdict le dit.
- **« Suite » entre au glossaire** (`CONTEXT.md`), et l'ADR de la relecture indépendante (point 2) dit que le Relecteur pose aussi `à-reprendre` sur un périmètre absent ou dépassé, sans session de relecture.

### Ce qu'un projet fait pour en profiter

- **Rien à reposer** pour la relecture : le skill `relecture`, ses prompts, ses critères et `gestes.sh` se lisent dans le plugin, et le mot `suite` est déjà dans le `verdict.mjs` que la 8.8.0 fait reposer. Une session de relecture suit la version du marketplace (la ligne « Version : » de son prompt).
- **L'ADR de la relecture indépendante** se met à jour à la prochaine repose du socle de la chaîne, comme toute ADR posée ; rien ne dépend de sa phrase neuve.

## 8.9.9 — 2026-11-28

### Ce qui change

- **Une PR illisible avant la relance de ses jobs rouges n'est plus relancée** (`A-243`, `A-271` (3)) : quand la lecture de la PR échoue dans `traiter_rouges` (GitHub illisible), la boucle ne relance plus ses jobs et ne la renvoie pas ; une ligne au journal le dit (`PR illisible avant la relance de ses jobs rouges`, vue par le filtre `rouges` du `Monitor`), et la PR est reprise au tour suivant. Jusqu'ici le contrôle du verdict était sauté et la relance se faisait quand même.
- Le banc du régime illisible lit, pour chaque cas, le régime attendu (7, 7, illisible) au lieu d'accepter l'un ou l'autre.

### Ce qu'un projet fait pour en profiter

- **Reposer** les scripts de `fusionner` (`boucle.sh`, posé sous `scripts/chaine/`) (`fusionner poser`). Sans repose, rien ne change.

## 8.9.8 — 2026-11-28

### Ce qui change

En régime 8 comme en régime 7 : une PR de fourche se dit fourche, et n'est jamais reciblée sur un sujet.

- **`demande.mjs` nomme la fourche et sort en 1 sur une branche sans commit** (ticket 119, `A-192`, `A-271`) : une branche absente d'`origin` est dite « un sommet jamais poussé, ou la tête d'une PR de fourche, qui ne reçoit ni verdict ni fusion : aucune demande » ; une branche née sans commit sort en 1 (« n'a aucun commit »), jamais en 12, qui reste la panne d'`origin` ou de git. `architecte/SKILL.md` fait reconnaître la fourche (`head.repo`) avant tout script : ni demande, ni `à-relire`, ni `à-fusionner`.
- **Les skills `fusionner` et `sujet` nomment la commande de la demande, le README cite `demande.mjs`** (ticket 120, `A-241`) : plus de « le commentaire `À relire` ».
- **Une PR de fourche n'est plus reciblée sur un sujet ni comptée dans une série** (ticket 121, `A-199`, `A-201`) : `file.sh` ne lit pas le sujet du ticket d'une fourche (elle est classée comme une PR directe, ni « vers sujet/<nom> », ni gelée) ; `sujet.sh regrouper` lit chaque PR avant d'ouvrir le sujet, saute les fourches (sortie 7) ; `series` les écarte ; `boucle.sh` dit la sortie 7.

### Ce qu'un projet fait pour en profiter

- **Reposer** les scripts de `fusionner` (`demande.mjs`, `file.sh`, `boucle.sh`, posés sous `scripts/chaine/`) et de `sujet` (`sujet.sh`) : `fusionner poser`, `sujet poser`. Sans repose, rien ne change.

## 8.9.7 — 2026-11-28

### Ce qui change

En régime 8 : la décision du Relecteur (`decision-relecteur.mjs`).

- **Un refus double s'annonce avec ses deux verdicts** (`A-265` (1)) : quand un tour à deux sessions est refusé par l'une et que l'autre n'a pas encore rendu, `decider` rend `rien`, raison `attente`, en règle 4 (en règle 1 au troisième tour compté), sans changer d'étiquette ni envoyer de ligne. Le refus s'annonce, ou le plafond tombe, au passage où arrive le dernier verdict : l'auteur lit tous les bloquants du tour d'un coup. Le compte des tours et `tourValide` ne changent pas ; un refus tardif sur une PR `à-fusionner` n'attend jamais (`A-270` (3)).
- **L'attente a une échéance** (`A-269`) : `relecture.delai` depuis la distribution (ou la relance) de la session attendue, comme en règle 5 ; passée l'échéance, ou dès qu'une attendue est `morte` ou `plafond`, le refus s'annonce avec les verdicts présents, sa ligne suffixée « (sans le verdict de <id>…) ». Le skill `relecteur` lit l'état des sessions attendues en règles 1 et 4 (`A-270` (1)).

### Ce qu'un projet fait pour en profiter

- **Reposer** `fusionner` (`/maj-skills:socle-chaine-de-production`, après `claude plugin marketplace update maj`) : `decision-relecteur.mjs` est copié dans `scripts/chaine/`. Sans repose, un refus double s'annonce encore au premier verdict. Le texte du skill `relecteur` se lit dans le marketplace.

## 8.9.6 — 2026-11-28

### Ce qui change

- **Le Relecteur s'arrête en 6 sans `gh`** (`A-203` (3)) : `preparer` vérifie la présence de `gh` et sort en 6, « gh (GitHub CLI) est requis par le Relecteur », comme pour `flock`. Avant, chaque lecture de GitHub échouait en 5 et la veille faisait une pause sans fin, sans une ligne à l'architecte.

### Ce qu'un projet fait pour en profiter

- Rien : `relecteur.mjs` se lance depuis le dossier du skill, jamais posé ; la mise à jour du plugin suffit.

## 8.9.5 — 2026-11-28

### Ce qui change

En régime 8 comme en régime 7 : le verrou du passage est celui de tous les passages du capitaine.

- **Un passage interrompu se relit sur GitHub et se dit au journal** (`A-245`, `A-256` (4)) : `prendre_passage` écrit un témoin `<git-common-dir>/capitaine-passages/<n>` (id du commentaire, `CAPITAINE_ID`, epoch) que `finir_passage` retire, sauf si son PATCH échoue. Au démarrage, verrou `flock` pris, la boucle relit la PR de chaque témoin : `FUSIONNÉE (passage interrompu…)` avec le sha de fusion, ou « rien n'est entré » ; elle termine le commentaire de passage si le `CAPITAINE_ID` est le sien. Une PR illisible garde le témoin. Cas 14 bis de l'essai réel : une fusion n'est plus perdue avec le conteneur du capitaine.
- Le faux GitHub des bancs garde et rend `merge_commit_sha`.

### Ce qu'un projet fait pour en profiter

- **Reposer** `github.sh` et `boucle.sh` (`fusionner poser`). Sans repose, rien ne change.

## 8.9.4 — 2026-11-28

### Ce qui change

- **Un test sauté ou en « todo » sans déclaration dans un banc posé rougit la suite du plugin** (`A-266` à `A-268`) : `scripts/poses.test.mjs` lit désormais les sauts (`skip`, `t.skip()`, `test.skip`, `it.skip`, `describe.skip`, `{ todo }`) à tout niveau et les compare à une liste fermée, `scripts/sautes-admis.mjs`, qui tient chaque saut admis avec sa raison. Un « todo » n'est jamais admis ; une entrée admise qui ne saute plus rougit aussi. `scripts/references-posees.test.mjs` lit la même liste.

### Ce qu'un projet fait pour en profiter

Rien à reposer : `scripts/poses.test.mjs`, `scripts/references-posees.test.mjs`, `scripts/tranches.mjs` et `scripts/sautes-admis.mjs` ne sont jamais posés.

## 8.9.3 — 2026-11-28

### Ce qui change

En régime 8 seulement ; rien ne change en régime 7 (le worktree propriétaire reste).

- **Le renvoi nomme la session et le conducteur de la demande** (`A-244`, `A-256` (3)) : `renvoyer.sh` lit les commentaires de la PR (`demande_de_la_pr`, par `lireMarques` en mode tolérant) et écrit `session de la demande` et `conducteur de la demande` à la place de la ligne du worktree, que le capitaine ne trouve pas en session cloud. Une demande modifiée ne compte pas (`A-227`). Sans demande intacte, ou commentaires illisibles, une ligne dit de prévenir le conducteur du chantier, sinon son lanceur ; le renvoi lui-même est posé comme avant.
- **Le geste du capitaine** (`A-236`) : `get_session` avant `send_message` ; une session archivée ou introuvable ne reçoit rien, le conducteur nommé en est prévenu.

### Ce qu'un projet fait pour en profiter

- **Reposer** `renvoyer.sh` et `github.sh` (`fusionner poser`). Sans repose, le renvoi donne encore le worktree.

## 8.9.2 — 2026-11-28

### Ce qui change

En régime 8 seulement (la clé `relecture` dans le contrat de la base) ; rien ne change en régime 7.

- **Le capitaine contrôle le verdict dès qu'il voit la PR, avant sa CI** (`A-243`, `A-256`) : `passer.sh --eligibilite <n>` et `sujet.sh fusionner --eligibilite <pr>` lisent d'abord le régime (7 ou illisible : sortie 0), puis jouent tout ce qui précède le verrou, sans verrou, commentaire, label ni push ; sorties 0, 4 (motif en dernière ligne), 7, 5, 3 (11 pour `sujet.sh`). `CAPITAINE_ID` n'est pas exigé par `sujet.sh fusionner --eligibilite`.
- **La boucle** joue l'éligibilité une fois par sommet (`<git-common-dir>/boucle-eligibles`) sur une PR vers develop « CI en cours » et sur la sous-PR « CI en cours » qui tient ou prend son sujet, et avant de relancer une CI rouge : une sortie 4 renvoie la PR aussitôt, sans attendre sa CI ni relancer ses jobs ; la sous-PR rend son sujet. Chaque contrôle écrit `[#n] éligibilité avant la CI : sortie <k>`.
- **La veille** sonde « CI en cours » sous la clé : une PR qui y entre relance la boucle une fois.

### Ce qu'un projet fait pour en profiter

- **Reposer les scripts de la chaîne** : rejouer `fusionner poser` et `sujet poser` (`passer.sh`, `boucle.sh`, `veille.sh`, `sujet.sh`). Sans repose, le verdict n'est contrôlé qu'au passage, comme avant.

## 8.9.1 — 2026-11-28

### Ce qui change

- **Les textes nomment la commande de la demande, jamais sa forme à remplir** (`A-241` (3)) : `chaine-de-production.md` (étapes 5 et 6, le renvoi), le fragment `claude-md-fusion.md`, `issue-tracker.md`, `sujet`, `chantier` et `architecte` disent `node scripts/chaine/demande.mjs` avec les arguments du cas ; la forme `À relire — sommet <sha> — …` ne s'écrit plus qu'une fois, à l'étape 5, pour la lire, avec le repli quand le script est absent (le marketplace).
- **Les deux champs, dits** (`A-235`) : le conducteur écrit `--conducteur —` sur ses propres PR, car son identifiant aux deux champs le réveillerait deux fois ; l'architecte écrit `--branche <tête de la PR> --session — --conducteur —` pour la PR d'une personne ou d'un outil.
- **L'état d'une fille se lit avant de lui écrire** (`A-236`, `A-241` (5)) : le conducteur lit `get_session` avant tout `send_message`. Une fille archivée, `completed` ou `failed` ne reçoit rien : une PR renvoyée relance une fille sur sa branche ; une PR sans étiquette reçoit sa demande par le script, puis `à-relire`.

### Ce qu'un projet fait pour en profiter

Un projet en régime 8 repose `chaine-de-production.md`, le fragment `CLAUDE.md` de la fusion et `issue-tracker.md` (PR de code, sur un ticket dont la ligne `Sensibles:` les couvre) ; un projet en régime 7 ne les repose qu'avec la clé `relecture`, par la repose, jamais seuls (`A-196` (4)). Les skills se lisent dans le plugin.

## 8.9.0 — 2026-11-28

### Ce qui change

- **La demande `À relire` est fabriquée par un script, jamais tapée** (`A-234`, `A-235`, `A-241`) : `node scripts/chaine/demande.mjs --session <id|—> --conducteur <id|—> [--branche <nom>]` écrit la ligne `À relire — sommet <sha> — Session: <…> — Conducteur: <…>`, que la session copie telle quelle dans son commentaire. Le sommet vient de git (`HEAD` poussé, ou la tête d'`origin` de `--branche`) ; un sommet non poussé, une tête détachée ou une branche absente d'`origin` sortent en 1, un appel mal formé en 2, `origin` illisible en 12. Chaque champ est `session_<lettres et chiffres>` ou `—` : « moi » et deux identifiants égaux sont refusés, `—` aux deux champs est permis.
- **Les messages des renvois et de `sujet.sh demarrer` nomment la commande**, jamais la forme (`DEMANDE_DE_RELECTURE` de `github.sh`). `FORME_DEMANDE` et la lecture de la demande par le Relecteur ne changent pas.

### Ce qu'un projet fait pour en profiter

- **Rejouer l'étape 0 de `fusionner`** : elle repose `demande.mjs` et son banc sous `scripts/chaine/`, avec `github.sh`. Les deux se posent ensemble : sans repose, les messages restent ceux d'avant et ne nomment jamais un script absent.

## 8.8.1 — 2026-11-28

### Ce qui change

- **Un Relecteur s'arrête par l'archivage de sa session, jamais par `interrupt_session`** (`A-229`) : l'interruption n'arrête que le tour en cours, pas la veille de fond, qui le réveille à sa fin ; un message ne l'arrête pas non plus. Le skill `relecteur` écrit le geste (puce « L'arrêter ») et ce que vaut « s'arrêter » : veille arrêtée, ligne « Relecteur arrêté : <cause> » à l'architecte, session vivante sans veille jusqu'à son archivage.
- **Qui archive** (`A-231`, `A-232`) : l'architecte du dépôt, sans question au produit, son coût relevé et ses réveils supprimés (puce « Archiver un Relecteur » de `lancement.md`) ; le Relecteur n'est jamais `completed`, exception à la lecture d'« Archiver ». Sans architecte en vie, le conducteur écrit au produit « Relecteur <id> à archiver : <raison> ».
- **L'ordre du remplacement** : archiver l'ancien, lire `get_session` qui le dit archivé, puis lancer le neuf. Au-delà de 500 000 tokens, l'architecte archive puis relance.

### Ce qu'un projet fait pour en profiter

Rien à reposer : du texte de skill, lu dans le marketplace. Un Relecteur déjà lancé relit son skill à son prochain lancement à neuf.

## 8.8.0 — 2026-11-28

### Ce qui change

- **Une PR de documentation déclare son périmètre** avant sa première demande de relecture (spec « périmètre figé », règle 1) : un commentaire de quatre lignes, `Périmètre — <objet>`, `Fichiers:` (chemins, ou dossiers finis par `/`, séparés par « , », aucun motif à étoile), `Décisions:` et `Sujets:`, chaque valeur non vide. Seul le premier compte ; modifié après sa création, il est une lecture illisible (`Lecture illisible — commentaire <id> : déclaration de périmètre modifiée après sa création`). Une **PR de documentation** est une PR dont le diff propre n'exige pas la revue au sens de `revue-exigee.mjs`, lu sur le contrat de la base.
- **Le Relecteur contrôle le périmètre avant de distribuer un tour neuf**, là où la règle 6 distribuerait, et là seulement : sans déclaration, le geste neuf `perimetre` pose `à-reprendre` puis écrit `Périmètre absent` ; un fichier non admis, `Périmètre dépassé — <fichiers>` (triés, séparés par « , »). Aucune session n'est lancée, aucun tour ne compte ; une ligne à l'auteur et au conducteur. Tant que la marque de refus est plus récente que la dernière demande `À relire`, le geste ne fait que tenir `à-reprendre` ; une demande neuve refait le contrôle sur la tête du moment.
- **Les fichiers admis** : au tour 1, tout le diff propre est couvert par `Fichiers:`. Ensuite, chaque fichier du **delta** (les fichiers du diff propre de la tête ou de celui du sommet du dernier tour distribué dont le contenu diffère entre ces deux sommets ; une fusion de la base dans la branche n'y entre pas) est couvert par `Fichiers:`, ou nommé par un bloquant d'un refus du dernier tour refusé (sa cellule « Fichier et ligne » et les chemins entre accents graves de son constat, `A-10`), ou par un écarté au motif `faux` (`A-9`). Un delta qui ne se calcule pas est une lecture illisible (`delta du périmètre : <cause>`).
- **La machine lit dans le corps d'un verdict les fichiers que nomment ses bloquants et ses écartés « faux »** (`fichiersNommes` de `verdict.mjs`), ces endroits seuls. Chaque puce « Écartés au tri » s'écrit désormais ``- `<fichier>:<ligne>` : <motif> — <le critère cité, s'il y en a un>, <pourquoi>``, le motif étant `sans critère`, `faux`, `arbitrage`, `develop` ou `doublon` (le lecteur accepte aussi `suite`, que le ticket 3 fera écrire) ; tout fichier d'un constat s'écrit entre accents graves. `gestes.sh controle` refuse un brouillon dont une de ces lignes ne se lit pas. Un verdict que la machine ne lit pas (une session partie d'un instantané d'avant) : le contrôle du delta ne joue pas pour ce tour, `passe` rend `distribuer` avec `faits.perimetre: 'verdict illisible'`.
- **Quatre marques neuves** dans `decision-relecteur.mjs` : `Périmètre — `, `Périmètre absent`, `Périmètre dépassé — `, `Suite — <objet> — <ticket ou PR>` ; chacune sans sa forme est une lecture illisible, et la session de relecture ne commence aucune ligne par elles.
- **La transition** : une PR dont un tour est déjà distribué sans déclaration plus ancienne que la première distribution finit sans contrôle ; une PR de code n'est jamais contrôlée.
- **La méthode** (`chaine-de-production.md` § 5, étapes 5 et 6) porte les règles 1, 2 et 3 et la partie auteur de la règle 4, mot pour mot, avec leur numéro ; le fragment `CLAUDE.md` de la fusion, `architecte` § 5 et `chantier` § 6 disent la déclaration ; « Périmètre » et « PR de documentation » entrent au glossaire.

### Ce qu'un projet fait pour en profiter

- **Rejouer l'étape 0 de `fusionner`** : elle repose `decision-relecteur.mjs`, `verdict.mjs`, `revue-exigee.mjs` et leurs bancs sous `scripts/chaine/` ; **reposer** `docs/agents/chaine-de-production.md` et le fragment `CLAUDE.md` de la fusion. Ces chemins sont sensibles (`scripts/chaine/**`, `.claude/**` du gabarit du contrat) et `docs/agents/` exige la revue : la PR de repose est une PR de code, sur un ticket dont la ligne `Sensibles:` les couvre.
- **Relancer à neuf le Relecteur du dépôt** après la mise à jour du plugin : sa session a lu son skill avant.
- **Sans repose, rien ne change** : un `relecteur.mjs` neuf devant des scripts posés d'avant ne contrôle rien et n'échoue pas ; des scripts posés neufs devant un `relecteur.mjs` d'avant non plus.

## 8.7.1 — 2026-11-27

### Ce qui change

- **Les bancs de `socle-tests` tournent dans un projet sans API** (`A-257`) : sans `apps/api/`, `mutation-regles.test.mjs` ne lève plus à l'import ; ses deux tests de configuration Stryker sont sautés avec leur raison, lue en `# SKIP`. `SKILL.md` (étapes 4 et 5) et `CONTENU.md` disent qu'un projet sans API n'a ni configuration Stryker, ni scripts `mutation`, ni `mutation.yml`.
- **Les bancs posés ne laissent plus rien dans le dossier temporaire** (`A-258`) : douze bancs retirent ce qu'ils créent (`after()`), et le garde `references-posees.test.mjs` exige son `TMPDIR` vide après chaque régime.
- **Le délai du garde tue le groupe** (`A-259`) : `jouerEnGroupe` (`scripts/pose-du-socle.mjs`) tue le groupe de processus entier au délai, sorties à part.
- **Un banc prouve le refus d'éditer un index généré** (`A-260`) : un cas de plus dans `garde-fichiers.test.mjs`.

### Ce qu'un projet fait pour en profiter

- **Reposer les bancs, pièce par pièce** : `scripts/verify/` (`/maj-skills:socle-tests`, `/maj-skills:socle-monorepo`, `/maj-skills:tickets`), `scripts/agent/` (`/maj-skills:socle-chaine-de-production`) et `scripts/docs/` (`/maj-skills:tickets`, `/maj-skills:socle-monorepo`). Un projet qui ne les repose pas garde ses bancs actuels.

## 8.7.0 — 2026-11-27

### Ce qui change

- **Quand « même contenu propre » garde un verdict ou un refus, le Relecteur l'écrit sur la PR, une fois** : une note d'une ligne, `Même contenu — sommet <tête> — tour <k> <validé|refusé> au sommet <sha du tour> — <raison>`, la raison étant la dernière ligne non vide de la sortie d'erreur de `meme-contenu.sh` pour ce sommet, ou `sans raison écrite`. `jouer` l'écrit après la pose de la nouvelle étiquette et avant le retrait des anciennes ; une note refusée rend d'abord la ligne JSON et ses lignes, puis sort en 7, et le rejeu écrit la note sans renvoyer de ligne. Une note par tête et par tour.
- **Un geste neuf, `noter`** (règle 2) : le verdict gardé, l'étiquette `à-fusionner` déjà en place, la décision rend `noter` au lieu de `rien` ; `jouer` écrit la note seule, sans toucher aux étiquettes, sans ligne. Il réveille la veille une fois par tête et par tour.
- **La sourdine de la veille tombe avec sa cause** : `--taire` prend des clés `<n>:<geste>:<règle>:<tête>`, recopiées de la ligne de `passe` (`<n>:contrat-illisible:—:*` pour une clé `relecture` mal formée, dont la cause est la base) ; un numéro seul, une clé mal formée ou deux clés pour une PR sortent en 2. La veille lève la sourdine dès que la passe rend pour la PR une autre clé (elle réveille alors), `rien`, `hors-regime`, ou ne la nomme plus ; `pause` la garde. Toute fin de veille porte en dernière ligne `SOURDINES <clé>,…` ou `SOURDINES aucune`.
- **La relance de la veille** : la session ajoute le journal de la veille finie au journal des veilles (`<scratchpad>/relecteur-veilles.log`) et relance avec sa dernière ligne `SOURDINES`, jamais avec sa mémoire ; un Relecteur relancé la reprend de là.
- **Une demande `À relire` modifiée se dit, sur la PR et à qui l'a écrite** : elle reste écartée (`A-118`) et ne donne toujours pas de destinataire aux autres lignes, mais la décision rend un geste neuf, `signaler`, avant la règle 1 : `jouer` écrit `Demande écartée — commentaire <id> modifié après sa création : redemander la relecture d'un commentaire neuf, jamais modifié` et rend une ligne à sa `Session:` et à son `Conducteur:` (à l'architecte quand elle n'en nomme aucun, ou quand son corps n'a pas la forme d'une demande) ; la session les envoie et rejoue `jouer <n>` aussitôt. La trace, hors de `dernier`, tait le signal ; sa forme abîmée est ignorée. L'étape 5 de la méthode le dit : une demande ne se modifie jamais.
- **La note est une trace, jamais une marque qui décide** (`decision-relecteur.mjs`, `ecrireNote`, `lireMarques(...).notes`) : elle n'entre pas dans `dernier`, ne change pas `tourValide` ; un commentaire au préfixe `Même contenu — ` sans la forme est une lecture illisible, pour le Relecteur comme pour le capitaine.

### Ce qu'un projet fait pour en profiter

- **Reposer `fusionner`** (étape 0) avant que son Relecteur joue la note ou `signaler` : le script de la décision est celui de `scripts/chaine/` sur son `develop`. Le skill `relecteur` est lu dans le plugin.
- **Un Relecteur en cours** relancé après la mise à jour : ses `--taire <n>` d'avant sortent en 2 ; il relance la veille sans sourdine, et une PR dont la cause tient se re-tait sous sa clé après deux échecs.

## 8.6.1 — 2026-11-27

### Ce qui change

- **`criticite` : une spec trop longue entre par son en-tête et les sections qui citent la règle.** Sous 300 000 caractères, le message est celui d'avant, octet pour octet. Au-delà, chaque spec est réduite à son en-tête et aux sections (titre de niveau 1 ou 2, en colonne 0, hors clôture de code) qui portent l'identifiant exact de la règle ; le plafond reste 300 000.
- **Le message nomme ce qui est retenu** : `<nom> (extrait : en-tête, « ## A » ; écartées : k) :`. Une puce du prompt dit au sous-agent qu'une spec peut n'arriver qu'en extrait, et que ce qu'une section écartée dirait ne se suppose pas : la situation va dans « Questions ».
- **La sortie d'erreur dit le tri**, en sortie 0 : la taille avant et après, puis une ligne par spec réduite. La section `## Criticité` de la PR la recopie sous la commande jouée.
- **Le refus ne vient plus qu'après le tri** : toujours au-delà du plafond, le script refuse en sortie 2, avec les tailles avant et après, celle de la règle et, par spec, sa taille entière et en extrait.

### Ce qu'un projet fait pour en profiter

- **Rien** : le script et le prompt sont lus dans le plugin, aucun `poser`.

## 8.6.0 — 2026-11-27

### Ce qui change

- **Au plafond de sa propre PR, l'architecte écrit la décision de plafond** (`A-5`, `P-1`) : `Décision de plafond — …`, bloquant par bloquant (corrigé dans la PR, parti en suite avec son commentaire `Suite`, ou écarté avec son `Arbitrage`), et le produit en est informé en une ligne. Avant, les skills la renvoyaient au produit.
- **Trois limites**, écrites dans `architecte/SKILL.md` § 5 seul : un bloquant sur une règle de criticité haute reste décidé par le produit (l'architecte lit le niveau dans le fichier de la règle, dans le doute le produit décide) ; l'arbitrage d'une contestation sur une PR de l'architecte reste au produit ; le produit est informé en une ligne.
- **Rien ne change** pour la PR d'une fille ou d'un conducteur. Aucun script ne change.

### Ce qu'un projet fait pour en profiter

- **Le skill `architecte`** est lu dans le plugin : rien à reposer pour lui.
- Un projet en régime 8 qui veut la règle dans ses propres documents amende le point 5 de son ADR de la relecture indépendante et repose `docs/agents/chaine-de-production.md` (tableau des rôles), dans une PR de son dépôt.

## 8.5.1 — 2026-11-27

### Ce qui change

- **`C1` ne juge plus un index dispensé, sur toute PR** (`A-223`, qui amende `A-144`) : un index à commande que la base et la tête déclarent par un chemin littéral (`dispenses.txt`, celui que « même contenu propre » dispense) va dans `c1/au-capitaine.txt`, « Index à régénérer par le capitaine », sans bloquant ni tour compté. Avant, seul l'index que la fusion avait touché, sur une PR de mise à jour, était laissé au capitaine : une ADR ajoutée sans son index régénéré faisait refuser la PR, et la correction, que « même contenu propre » dispense, ne levait pas le refus.
- **`dispenses.txt` s'écrit dans tous les cas**, liste vide comprise : `C1` le lit sur toute PR, y compris une PR de mise à jour sans conflit ni retouche.
- **`c1/index-fusion.txt` n'est plus écrit.** Tout autre fichier que la régénération change reste un bloquant, une vérification rouge aussi.

### Ce qu'un projet fait pour en profiter

- **Rien** : la session de relecture lit le skill du plugin.

## 8.5.0 — 2026-11-27

### Ce qui change

- **Les autres relectures de la chaîne se lancent par `maj-skills:axe-de-relecture`**, sans paramètre `model` : les trois axes de `revue-de-ticket` (et leurs tours de correction), le relecteur de `revue-adversariale` et ses lots, la relecture d'un ticket hors chantier que l'architecte lance, la contre-relecture de l'architecte en régime 7 et dans un dépôt sans la chaîne, la contre-revue du conducteur en régime 7. Leurs sous-agents n'ont plus que Read, Grep et Glob, tournent sur Opus et ne reçoivent plus le `CLAUDE.md` ni les fiches `.claude/rules/` de la session.
- **Les prompts de `revue-adversariale` et de `revue-de-ticket` font lire les règles d'abord** : avant de juger, l'agent lit, dans le dépôt, le `CLAUDE.md` de la racine, celui de chaque dossier que le diff touche et les fiches `.claude/rules/`, qui n'arrivent plus d'elles-mêmes. Le reste des messages ne change pas.
- **Le diff de la contre-revue et de la contre-relecture** : l'agent n'a pas Bash. La session qui le lance lui donne le diff dans un fichier (`diff-revue.sh`, ou `git diff` écrit dans le scratchpad) et lui dit de le lire.
- **Une ligne de plus dans la section de PR** : `- Agent des relecteurs :`, dans les deux gabarits `section-pr.md`, juste après `- Résultat :`. Elle nomme `maj-skills:axe-de-relecture` ou le repli.
- **Le repli** : une session dont l'instantané du plugin est antérieur à 8.4.0 n'a pas la définition. L'outil répond « Agent type 'maj-skills:axe-de-relecture' not found » ; la session relance le même message, entier, par l'agent générique, et le dit là où la relecture rend son résultat : la section de PR (`revue-de-ticket`, `revue-adversariale`), la fin du commentaire de verdict de la contre-relecture (jamais sa première ligne), le journal de la carte du chantier pour la contre-revue du conducteur, `## Comments` du ticket pour la relecture que l'architecte fait faire avant un lancement.
- **Le banc `scripts/agents.test.mjs`** tient ces skills comme ceux de 8.4.0 : le nom, le noyau du repli, la ligne de la section de PR, la phrase de lecture des règles.

### Ce qu'un projet fait pour en profiter

- **Rien à reposer** : les skills, les prompts et les gabarits de section sont lus dans le plugin. Une session lancée avant la mise à jour relit par l'agent générique et le dit.

## 8.4.0 — 2026-11-27

### Ce qui change

- **Deux définitions de sous-agents livrées par le plugin** (dossier `agents/`, liste `agents` de `.claude-plugin/plugin.json`) : `maj-skills:axe-de-relecture` (Read, Grep et Glob seulement, Opus) et `maj-skills:classeur-de-criticite` (aucun outil, Opus). Toutes deux portent `omitClaudeMd: true` : le `CLAUDE.md` et les fiches `.claude/rules/` de la session qui les lance n'entrent plus dans leur contexte. Avant, l'agent générique avait tous les outils, le modèle de la session et ces consignes ; la lecture seule et le contexte vierge ne tenaient que par le texte du prompt.
- **`relecture` lance chaque axe par `maj-skills:axe-de-relecture`, `criticite` son sous-agent par `maj-skills:classeur-de-criticite`**, sans paramètre `model`. Les messages restent les prompts des skills, fabriqués comme avant.
- **Les cinq prompts de `relecture` font lire les règles d'abord** : avant de juger, l'axe lit, dans la base, le `CLAUDE.md` de la racine, celui de chaque dossier que le diff touche et les fiches `.claude/rules/`, qui n'arrivent plus d'elles-mêmes. Le prompt de `criticite` ne change pas.
- **Le repli** : une session dont l'instantané du plugin est antérieur à 8.4.0 n'a pas les définitions (les agents se chargent au démarrage de la session, `claude plugin update` ne les recharge pas). L'outil répond « Agent type 'maj-skills:…' not found » ; la session relance le même message, entier, par l'agent générique, et le dit : la ligne `Agent des axes :` du verdict de `relecture`, toujours écrite, et, dans la section `## Criticité`, l'agent qui a rendu chaque sortie brute. Une telle session relit comme avant jusqu'au renouvellement de son instantané.
- **Un banc neuf, `scripts/agents.test.mjs`**, tient les définitions (leurs clés, leurs outils, leur modèle, leur description), la liste du plugin, chaque nom `maj-skills:<nom>` cité sous `skills/`, et les skills qui nomment leur agent avec la phrase du repli. « Agent défini » entre au glossaire (`CONTEXT.md`).

### Ce qu'un projet fait pour en profiter

- **Rien à reposer** : les définitions, les skills et les prompts qui les nomment sont lus dans le plugin. Une session lancée avant la mise à jour du plugin ne les a pas : elle se replie sur l'agent générique et le dit.

## 8.3.3 — 2026-11-23

### Ce qui change

- **Un prompt de lancement ne commence plus par une commande** : le 2026-11-23, vers 10 h UTC, dans une session cloud, `create_session` (serveur MCP `claude-code-remote`) a refusé tout prompt qui s'ouvre par « / », avec l'erreur « create_session: the new session's prompt can't open with "/" or a <system-reminder> tag, which Claude Code may read as a command. Open it with words instead, and say in plain words what to do. » Or `architecte/references/lancement.md` mettait `/maj-skills:chantier`, `/maj-skills:fusionner` et `/maj-skills:relecteur` en première ligne, seule façon de charger un skill marqué `disable-model-invocation: true`. Les prompts du conducteur, du capitaine, du Relecteur et d'une session de relecture (`relecteur/references/prompt-session.md`) s'ouvrent désormais par une phrase (« Tu es le conducteur du chantier <nom> … Ton rôle est le skill chantier de maj-skills, avec pour argument le nom du sujet : <nom> ; la suite de ce message sont tes consignes. »), la ligne « Skills : » demande de **lire** le fichier du skill sous `~/.claude/plugins/marketplaces/maj/skills/` avec l'outil de lecture, sans l'outil Skill (le plugin installé d'abord s'il manque), et la ligne « Version : » lit la version installée, met à jour, puis suit les fichiers du marketplace. Le même jour, un capitaine et deux conducteurs lancés sous cette forme ont lu le fichier et suivi la version du marketplace. La ligne « Argument : » disparaît (l'argument se dit dans la phrase d'ouverture).
- **La règle est écrite** : le prompt d'une session, d'une fille comprise (`chaine-de-production.md` § 5), ne commence jamais par « / » ni par une balise `<system-reminder>` ; `architecte`, `chantier` et `relecteur` le disent, et un banc (`scripts/depot.test.mjs`) refuse un bloc de prompt qui s'ouvre par une commande ou qui nomme celle d'un skill marqué.

### Ce qu'un projet fait pour en profiter

- **Rien à reposer** : `lancement.md` est lu par l'architecte dans le plugin. Dans un dépôt posé, reposer `socle-chaine-de-production` pour que `docs/agents/chaine-de-production.md` § 5 porte la règle ; le gabarit d'une fille, lui, n'a pas changé.

## 8.3.2 — 2026-11-23

### Ce qui change

- **Un socle posé en « chaîne seule » passe son propre gate** (ticket 91, essai réel de la pose du plugin 8.0.0 sur un dépôt neuf, `socle-monorepo` sans service puis `socle-chaine-de-production`).
- **Le lint et Prettier du projet ne lisent plus les scripts posés par le plugin** : le gabarit `.prettierignore` de `socle-monorepo` porte le bloc `socle:poses-du-plugin` (`scripts/agent/`, `scripts/chaine/`, `scripts/docs/`, `scripts/github/`, `scripts/verify/`), que Prettier et lint-staged suivent, et `eslint.config.mjs` le lit pour ses `ignores`. Au plugin 8.3.0, l'ESLint de la racine y trouvait 14 erreurs (`pnpm check` rouge dès la pose) et chaque commit reformatait les scripts posés. `scripts/dossiers-poses.test.mjs` tient la liste égale aux dossiers que les skills posent.
- **Les références d'une brique non posée se gèlent à l'allumage, et le skill le dit** : `socle-monorepo` (étape 7) nomme les quatre de `.claude/rules/tests.md` vers `socle-tests`, `socle-chaine-de-production` (étape 3) les huit de `criteres-revue.md` et `pieges.md` vers l'API, et comment les geler (`scripts/verify/references-agent-dette.json`).
- **Le registre des coûts est généré à la pose** (`socle-chaine-de-production`, étape 2.3 : `node scripts/docs/couts.mjs`) : `chaine-de-production.md` le cite, `check:contexte` était rouge sans lui.
- **La méthode posée par la racine n'a plus de lien vers une brique absente** : `conception.md` et `pare-feu-ci.md` citaient `apps/api/CLAUDE.md` et `ADR_ALL_ARC-2` par un lien, cassé dans un dépôt sans API.
- **Un seul nom pour la liste de l'admin, `docs/agents/chaine-admin.md`** : `socle-monorepo`, `anchorpost` (sa recette de l'administrateur et son ADR) et `pieges.md` nommaient `docs/agents/admin.md`, que rien ne pose.
- **Une règle de checks exigés vide sur `develop` est un réglage du dépôt, dit à la première lecture** : `checks_exiges` (`github.sh`) sort en 6 sur `RÉGLAGE DU DÉPÔT` (la branche, la règle vide, le geste de l'admin), `file.sh` sort en 6 et la boucle s'arrête (`ARRÊT : réglage du dépôt`), `passer.sh` sort en 3 et `sujet.sh fusionner` en 11 sur la même raison ; avant, toute PR s'y lisait « prête (sans CI) » et n'entrait jamais (vu deux fois à l'essai, au bout d'une heure ou plus). Devant une règle vide d'un ruleset, `checks_exiges` lit encore l'ancienne protection de branche, que GitHub cumule avec les rulesets : si elle exige des checks, ce sont eux, et rien n'est dit ; le réglage n'est dit que si aucune des deux n'en exige. `chaine-admin.md` le dit à la protection de `develop`. Un dépôt sans aucune règle de checks reste « sans CI » : rien n'y entre non plus (chaque PR « CI non déclenchée », de côté), et le capitaine ne le dit pas encore ; c'est un ticket de suite, et la ligne `RÉGLAGE DU DÉPÔT` dit d'ajouter les checks, jamais de retirer la règle.
- **Les durées de `regles.test.mjs` se bornent en étalons**, un travail fixe mesuré juste avant et juste après chaque cas : sous 20 boucles à vide sur quatre cœurs, le pire cas à 20 000 caractères prenait 13,6 s pour une borne de 10 s (2,5 s sur un poste libre) ; il y vaut 8,9 étalons pour une borne de 40, contre 7,2 sur un poste libre. Le rapport du cas « contre-relecture C1 » se compare aussi en étalons : en secondes, il rougissait sous charge.

### Ce qu'un projet fait pour en profiter

- **Ajouter le bloc `socle:poses-du-plugin`** du gabarit `socle-monorepo/references/racine/.prettierignore` à son `.prettierignore`, et à son `eslint.config.mjs` la lecture de ce bloc (`posesDuPlugin`, avec `readFileSync`) et `...posesDuPlugin` dans ses `ignores` (sans le bloc, la configuration du gabarit lève une erreur qui le dit, plutôt que de laisser ESLint relire les scripts posés) ; retirer les dossiers posés qu'il avait mis aux `ignores` à la main. Puis reposer les scripts du plugin tels quels (`git diff` contre le plugin : vide).
- **Reposer `socle-chaine-de-production`** (`references/agent/regles.test.mjs`, `references/admin.md` → `docs/agents/chaine-admin.md`, `references/docs-agents/pieges.md`) et les scripts de `fusionner` et `sujet` (`github.sh`, `file.sh`, `boucle.sh`, `passer.sh`, `sujet.sh`, `faux-gh.mjs`, `sujet-fusionner.test.mjs`, `checks-exiges-vides.test.mjs`) sous `scripts/chaine/`.
- **Un dépôt qui a un `docs/agents/admin.md`** (la section Anchorpost d'avant) la reporte dans `docs/agents/chaine-admin.md` ; rien ne lit l'autre.
- **Vérifier la règle de checks exigés de `develop`** : `gh api repos/{owner}/{repo}/rules/branches/develop --jq '[.[] | select(.type == "required_status_checks") | .parameters.required_status_checks[].context]'` rend `qualite`, `test-db` et `zizmor`, jamais `[]`.

## 8.3.1 — 2026-11-23

### Ce qui change

- **Le skill `anchorpost` installe la CLI à `^2.0.3`** (ticket 92), publiée sur npmjs.com le 2026-11-23, à l'étape 1 comme dans « Passer au pivot 3 » ; la description du skill et sa ligne du README disent ≥ 2.0.3. La 2.0.3 lit en plus une aide de garde importée par un espace de noms, par défaut, par un baril, ou méthode d'un objet ou d'une classe exportés, et une aide importée qui saute sans condition : la preuve qu'elle fait sauter ou couper tombe ; deux formes restent non lues (README de la CLI, « Limites tenues par la revue »). Elle juge une condition de saut qui compare deux fixtures de Playwright ou lit une variable au nom d'une fixture : une preuve n'y tombe plus à tort, et `page !== context`, qui gardait la sienne, la fait tomber. Elle accepte `zod` 3.25 ou 4 comme pair, et `migrate manifest` y garde la mise en forme du manifeste. `@^2` seul gardait une 2.0.x plus ancienne déjà installée.
- **`floor.by` est une clé de `roles`** : la fiche `.claude/rules/anchorpost.md`, le gabarit du manifeste et le skill disent que la personne qui relève un plancher figure dans la table `roles` et écrit elle-même son nom en `floor.by`. La règle vaut dès maintenant (`compare` tient déjà pour un écart la baisse d'un plancher sans `floor.by` connu des `roles` de la base) ; la CLI 2.0.4 alertera, dans la santé de l'index, un `floor.by` inconnu, sans rien refuser.

### Ce qu'un projet fait pour en profiter

- **Monter la CLI** : `pnpm add -Dw @maj-agency/anchorpost@^2.0.3`, puis `pnpm anchorpost:index` et `pnpm anchorpost:check` ; l'index peut perdre des règles prouvées (une preuve qu'une aide importée faisait sauter, ou qu'une condition `page !== context` gardait, tombe) : le relire, et ne baisser aucun plancher sans la personne qui le signe.
- **Reposer la fiche** `.claude/rules/anchorpost.md`, et vérifier que chaque `floor.by` du manifeste est une clé de `roles` : sinon, la personne s'y ajoute avec son rôle, ou corrige le nom, par une PR à part, avant toute baisse de plancher qu'elle signe (le manifeste est un chemin sensible ; une personne ajoutée dans la PR même n'y signe pas).

## 8.3.0 — 2026-11-22

### Ce qui change

- **Le skill `anchorpost` suit la CLI 2.0.0** (K5 de la preuve suffisante, `SPEC_ALL_ANC-5` § 8) : la CLI est publique sur npmjs.com, installée sans jeton ni `.npmrc` (`@maj-agency/anchorpost@^2`) ; la recette de l'administrateur, l'ADR et la description du skill ne parlent plus de clé ni de GitHub Packages. Le gabarit du manifeste est au schéma `"3"` (plancher `{ date, proven, partial }`, `"sufficiency": "observe"`) ; `check` refuse ce que le pivot 3 ajoute, et le manifeste entre dans `cheminsSensibles`.
- **Passer au pivot 3** : une section du skill (`pivot-3`) dit l'ordre d'un dépôt branché avant la CLI 2.0.0 : la CLI (≥ 2.0.2), `anchorpost migrate manifest` qui écrit le manifeste au schéma 3 tel que la CLI le lit déjà, le plancher relevé à la main, chaque règle « à classer » classée par le skill `criticite`, la repose des skills qui lisent le pivot 3, puis `enforce` sur décision du produit.
- **La fiche `.claude/rules/anchorpost.md`** dit comment écrire une criticité (`{ level, by, reason }`, `date` pour la personne qui baisse), des cas attendus (`id`, `title`, `kind`, `scope`, `family`), les familles sans objet et la révision des cas, l'étiquette de cas `[RULE_…#<cas>]`, la ligne `Prouve:`, et ce que dit `anchorpost compare` (ses écarts, `observe` et `enforce`).

### Ce qu'un projet fait pour en profiter

- **Reposer la fiche** `.claude/rules/anchorpost.md`, dans un dépôt au pivot 3 (un dépôt au schéma 2 la repose au point 4 de « Passer au pivot 3 »), et la section Anchorpost de `docs/agents/admin.md`, et ajouter `anchorpost/manifest.json` aux `cheminsSensibles` de `.claude/chaine.json` (étape 4, point 5) ; un dépôt qui installait la CLI depuis GitHub Packages retire d'abord de `.npmrc` les lignes `@maj-agency:registry=…` et `…_authToken=…`, puis installe la CLI, et supprime ses jetons de lecture.
- **Un dépôt au schéma 2** suit « Passer au pivot 3 » du skill, par une PR relue ; tant qu'il ne le fait pas, rien ne change pour lui.

## 8.2.1 — 2026-11-22

### Ce qui change

- **Un dépôt posé de 8.0.0 à 8.2.0 peut pousser** (ticket 90) : le banc posé `scripts/agent/regles.test.mjs` lit une copie de `regles.mjs` posée seule, et plus `./regles.mjs` : le régime, les chemins sensibles et les migrations du `.claude/chaine.json` du projet, et les index de son `scripts/docs/index-generes.json`, n'entrent plus dans ses défauts. Au régime 8, avec le gabarit (`.claude/**` sensible), son cas « `.claude/skills` » était rouge, et `check:tickets` le joue au pre-push et en CI ; un projet qui ajoute `apps/api/**` à ses chemins sensibles, ou un index `docs/*` à ses index générés, en rougissait deux cas de plus. La règle ne change pas : en régime 8, `.claude/skills/` ne s'écrit qu'avec la ligne `Sensibles:` du ticket, comme tout chemin sensible ; le banc le dit.
- **`develop.test.mjs` quitte `references/`** : banc du plugin (il lit le pre-push du gabarit de `socle-monorepo`), il vit sous `socle-chaine-de-production/scripts/`. Copié dans un projet avec `references/scripts/github/`, il y sortait en `ERR_MODULE_NOT_FOUND` à l'étape 3 du skill (`node --test scripts/github/*.test.mjs`).
- **Un garde dans le plugin** (`scripts/references-posees.test.mjs`) : tout banc rangé sous `references/` d'un skill est posé dans un dépôt jouet, à sa place de projet, avec ses voisins, les dépendances de la racine (un lien vers `node_modules` du plugin, comme un projet a les siennes) et le contrat du gabarit au régime 8 puis au régime 7, et joué ; un échec, un saut hors du seul attendu (sous-tests compris), un test « todo », un banc qui, posé, n'écrit aucun test, un banc sans place connue sous `references/` ou moins de 350 tests joués le rougit. Il ne dépend d'aucun module installé hors du dépôt : il joue les bancs sans `NODE_PATH`, et un `typescript` global du poste ne le fait plus passer.

### Ce qu'un projet fait pour en profiter

- **Reposer `socle-chaine-de-production`** : `references/agent/regles.test.mjs` → `scripts/agent/regles.test.mjs`. Un projet qui avait isolé ce banc à la main (paramètres explicites) reprend le fichier du plugin. Un `scripts/github/develop.test.mjs` copié par erreur se supprime : il ne fait pas partie de la pose (étape 9 : `develop.sh` seul).

## 8.2.0 — 2026-11-22

### Ce qui change

- **Le gate `preuves`** (K2 de la preuve suffisante, `SPEC_ALL_ANC-5` § 5) : `scripts/verify/preuves.mjs`, posé par `socle-tests`, relaie `anchorpost compare` (CLI Anchorpost ≥ 2.0.0) contre ce sur quoi le travail sera fusionné, la base choisie comme `coverage-diff --base-auto`. Il résume les règles touchées et chaque écart (cas sans preuve, niveau qui manque, criticité baissée…), rend la sortie de la CLI (1 sur un écart en `enforce`, 0 en `observe`) et, sous GitHub Actions, ajoute le rapport entier au résumé du job. Sans index commis au pivot 3, il ne fait rien. Au pre-push après `check:coverage`, en fin de tour par `gatesRapides`, en CI sur la cible de la PR.
- **La fiche des tests** porte la grille par criticité (ce qu'un cas normal, un cas limite, une entrée invalide ou un refus exigent selon que la règle est basse, moyenne ou haute), l'étiquette de cas `[RULE_ALL_LIC-2#seconde-licence]` et le niveau P2 du bout en bout d'une CLI (`*.e2e-cli.spec.ts`).
- **La mutation du `code` des règles** (K6) lit l'index au pivot 3, et y garde les règles `proven` **et** `partial` (toujours `proven` seules au schéma 2). Sa synthèse est datée et dit, par règle, la criticité et le score, ou « non mesurée » quand aucun test rejoué n'atteint son code, jamais « 0 % ». Le workflow `Mutation` publie la mesure en artefact (`mesure-regles`), relit celle du passage précédent et signale chaque baisse de score d'une règle moyenne, sans rien refuser. Le gabarit d'ADR du score de mutation le dit (point 5).

### Ce qu'un projet fait pour en profiter

- Rien, tant que son index Anchorpost n'est pas au pivot 3 : `preuves.mjs` dit « rien à comparer » (un index présent qui n'est pas un objet JSON le fait sortir en 2), la mutation garde les règles `proven` du schéma 2 ; la synthèse de la mutation porte désormais sa date, une ligne par règle et la section des baisses.
- **Reposer** (skill `socle-tests`, pièce par pièce) : `scripts/verify/preuves.mjs` et son banc (le relais importe `BASE_DEFAUT`, `baseDepuisPush`, `choisirBase` et `decisionSansBase` de `scripts/verify/coverage-diff-regles.mjs`, du socle 3.10.4 ou plus récent, et son banc lit `scripts/docs/environnement-de-banc.mjs` du socle 7.21.0 : un projet à qui l'un manque, ou qui l'a d'avant, le repose avec ; sinon le relais ne se charge pas (`coverage-diff-regles.mjs` d'avant 3.10.1), ou son banc fait échouer `check:tickets` ; dans le dépôt de la CLI elle-même, le relais s'adapte comme son `anchorpost.mjs`), le script `check:preuves`, sa ligne au pre-push après `check:coverage`, son entrée dans `gatesRapides`, l'étape de CI sur `pull_request` ; `mutation-regles.mjs`, `mutation-regles-synthese.mjs` et leurs bancs ; `.github/workflows/mutation.yml` (permission `actions: read`, étapes « Mesure précédente » et « Mesure datée ») ; la grille et l'étiquette de cas dans `.claude/rules/tests.md` ; le point 5 de l'ADR du score de mutation du projet s'amende comme le gabarit.

## 8.1.0 — 2026-11-22

### Ce qui change

- **La ligne `Prouve:`** (K3 de la preuve suffisante, `SPEC_ALL_ANC-5` § 8) : un ticket qui prouve une règle sans la réaliser (il en écrit les tests, une autre feature porte son code) la nomme sur une ligne `Prouve:` de son en-tête, jamais sur `Règles:`, qui dit ce que la feature réalise et seule lui donne sa criticité. Le gate `tickets` la lit comme `Règles:` (identifiant complet, registre, contexte), refuse `Prouve: —` et une règle citée sur les deux lignes ; la revue de ticket la rend sous « Règles du ticket », et `T3` relit les preuves de ses règles ; sa clause (d) accepte aussi un cas porté par un ticket ouvert dont la ligne `Prouve:` cite la règle, au régime 7 (`revue-de-ticket`) comme au régime 8 (`relecture`). Le gabarit de ticket porte la ligne, sous `Règles:`.
- **Le gate `tickets` juge la preuve suffisante d'un ticket prêt** (K3), quand l'index Anchorpost commis est au pivot 3 : chaque règle de `Règles:` ou de `Prouve:` a une criticité et des cas attendus dans l'index, et `## Surfaces` nomme chacun de ces cas (`RULE_ALL_LIC-3#lien-expire`), avec la preuve qui le portera ou le ticket qui la portera. Refus si l'index dit `enforce`, avertissement sinon (`observe`, le défaut) ; **sans index au pivot 3, rien ne change**. Un index présent qui n'est pas du JSON fait sortir le gate en 1.
- **La copie de lecture de `SPEC_ALL_ANC-5`** (`docs/issues/standard-documentation/preuve-suffisante.spec.md`, K1) est celle de la spec amendée (`develop` d'Anchorpost, `2be4e7e`) ; le gabarit de règle montre la `date` facultative d'une criticité et la révision des cas (`caseRevision`), les deux gestes d'une personne que lit la CLI Anchorpost 2.0.0.

### Ce qu'un projet fait pour en profiter

- Rien, tant que son index Anchorpost n'est pas au pivot 3 : le gate se comporte comme avant, deux points mis à part : la ligne `Prouve:` (une ligne nouvelle, que nul ticket ne porte encore), et un index `anchorpost/anchorpost.json` présent qui n'est pas du JSON, qui fait désormais sortir le gate en 1 quel que soit le pivot, régime 7 compris, `--elaguer` et `--geler-*` compris.
- **Reposer** `scripts/verify/tickets.mjs` et `tickets-regles.mjs` (skill `tickets`), `scripts/chaine/contexte-ticket.mjs` (skill `revue-de-ticket`, `poser` ; les critères `criteres-ticket.md` se lisent dans le plugin, rien à reposer), et les gabarits `docs/agents/gabarits/ticket.issue.md` et `regle.md`. Au pivot 3 en `observe`, `pnpm check:tickets` signale les tickets prêts qui citent une règle « à classer » ou sans cas, ou dont `## Surfaces` ne nomme pas un cas ; les corriger avant que le produit ne passe le projet en `enforce`, où ils seront refusés.

## 8.0.2 — 2026-11-22

### Ce qui change

- **Un calcul sorti en 69, ou `jq` absent, est une panne** (ticket 75, `A-192` point 1) : `double-relecture.mjs` ou `meme-contenu.sh` sorti en 69 (git plus ancien que 2.41, la grammaire des identifiants introuvable) arrête le capitaine (`revue-exigee.mjs` sort en 3, `passer.sh` en 3, `sujet.sh fusionner` en 11) et le Relecteur (sortie 6), la cause dite. Ce n'est plus une lecture illisible, qui faisait sauter chaque PR en silence chez le capitaine et la traçait à chaque délai chez le Relecteur. Sans `jq`, `github.sh` sort en 69 dès son chargement, avant tout calcul : `passer.sh` et `sujet.sh` s'arrêtent en 69, comme avant ; le Relecteur, qui lisait cette sortie « GitHub illisible » (5) et faisait une pause sans fin, s'arrête en 6 lui aussi, la cause dite (contre-relecture de la PR 153).
- **Le script du Relecteur** (ticket 76) : son usage nomme `--sondes` ; son en-tête dit qu'un plafond rejoué après un retrait refusé redit « décision de plafond attendue » à l'auteur et au conducteur, ce qui est gardé (`A-189` point 1) ; deux bancs tiennent ce plafond rejoué et une trace d'illisible qui n'est pas la marque.
- **Le texte du Relecteur** (ticket 77) : la sortie 5 de `jouer` a sa borne (à la seconde fois de suite sur la même PR, l'architecte et `--taire <n>`) et se lit, comme `create_session` en échec, « rejouer au réveil suivant », que `--attendre` suit ; chaque borne dit « de suite » ; `reecrire` d'une session hors service peut rendre `panne`, dont les lignes partent ; « un champ absent, `couple` » ; le plafond rejoué y est écrit ; la sortie 6 nomme la sortie 69 des calculs.

### Ce qu'un projet fait pour en profiter

1. Mettre à jour le plugin (comme pour 7.31.0, étape 1) : le Relecteur lit son skill et son script dans le plugin à son prochain lancement.
2. Reposer, dans une PR du projet : `/maj-skills:fusionner poser` (`revue-exigee.mjs` change), puis relancer le capitaine.

## 8.0.1 — 2026-11-22

### Ce qui change

- **Une PR de fourche est sautée par le capitaine** (ticket 78, `A-192` point 2), dans les deux régimes : `passer.sh`, `sujet.sh fusionner` et `sujet.sh relancer` la sautent sans renvoi (sortie 7), avant tout fetch de sa tête, comme le Relecteur la dit illisible. Une fourche dont la branche portait le nom d'une branche d'origin faisait juger, mettre à jour, pousser et fusionner cette branche d'origin à sa place (`relancer` la mettait à jour et la poussait pour une sous-PR sans CI, `A-199`). Une sous-PR de fourche ne tient pas son sujet, quelle que soit sa CI (`A-201`) : `file.sh` la lit « sujet/<nom> : fourche » sur la liste des PR, `boucle.sh` la dit « sous-PR de fourche, sautée », sans la mettre à jour, la renvoyer ni relancer ses jobs rouges, et l'autre sous-PR du sujet entre au même tour.
- **Une PR de mise à jour d'un sujet** (ticket 78, régime 8) : elle ne joue plus qu'une revue du capitaine au premier contrôle, son régime lu d'abord sur le sujet ; et quand aucun ticket ni aucune spec ne déclare le sujet, son motif dit son geste (un ticket du sujet accorde le chemin sensible), et plus celui d'une PR sans ticket.
- **Le hook d'édition** (ticket 79, régime 8) : l'héritage d'une copie de ticket sur un sujet se juge contre le develop d'origin ; une copie locale de develop en retard ou absente ne juge rien : la copie du sujet ne compte pas, et le refus dit de relire develop (comptée, une copie héritée d'un accord que develop a retiré l'accordait encore, `A-199` point 2). Quand le refus a un geste (relire les copies, approfondir le clone), il vient en tête, avant la demande au conducteur.
- Rien d'autre ne change en régime 7 (un dépôt sans la clé `relecture`) : la fourche y est sautée de même, sans tenir son sujet ; le premier contrôle d'une PR de mise à jour n'y jouait déjà qu'une revue, et la garde des chemins sensibles du capitaine comme le refus du hook n'y tournent pas.

### Ce qu'un projet fait pour en profiter

1. Mettre à jour le plugin (comme pour 7.31.0, étape 1).
2. Reposer, dans une PR du projet : `/maj-skills:fusionner poser` (`passer.sh`, `boucle.sh`, `file.sh`), `/maj-skills:sujet poser`, `/maj-skills:revue-adversariale poser` et `/maj-skills:socle-chaine-de-production` (le hook d'édition) ; puis relancer le capitaine.

## 8.0.0 — 2026-11-22

### Ce qui change

- **La bascule : le régime 8, la relecture indépendante, devient posable** (lot 6 du chantier « relecture indépendante »). Le gabarit `.claude/chaine.json` du socle porte la clé `relecture` (`depuis`, l'instant de la pose, placeholder `{{DEPUIS}}` ; `delai` ; `ordinaire` et `sensible`, le modèle et l'effort d'une session de relecture) : un dépôt posé avec cette version est en régime 8 dès sa première PR. Toute PR y est relue par une session de relecture que lance le Relecteur du dépôt ; la session qui code ne se relit plus et ne pose jamais `à-fusionner`. Rien n'est retiré : les scripts gardent leur branche 7, et un dépôt déjà posé reste en régime 7 tant que sa repose n'a pas posé la clé.
- **Les documents du régime 8** : `chaine-de-production.md` (les rôles, le Relecteur et la session de relecture ; la relecture dans le cycle ; la ligne `Sensibles:` et l'accord du produit avant le code ; la fille qui demande la relecture, corrige ou conteste, et son réveil de secours ; le relevé des coûts des sessions de relecture et la ligne « à archiver »), le fragment `CLAUDE.md` de la fusion, `issue-tracker.md` (livrer, c'est demander la relecture), `conception.md` et le `CLAUDE.md` du socle, les skills `criticite` et `recette-humaine`. `avancement.mjs` dit les PR « à reprendre » et « en relecture ».
- **Les skills des rôles à deux régimes** : `chantier`, `architecte`, `fusionner` et `sujet` disent en tête comment lire le régime, puis décrivent le régime 8 ; ce qui ne vaut qu'en régime 7 est dans `chantier/references/regime-7.md`. Le conducteur ne contre-relit plus, arbitre, reçoit les plafonds, et n'archive plus : il nomme ses filles et leurs sessions de relecture à l'architecte (`à archiver : …`), qui archive. Le capitaine juge par les verdicts (« Le verdict », dans `fusionner`) et n'archive plus aucune session, en régime 7 aussi (`P-62`) : il nomme à son lanceur une session finie sans tag ; une sous-PR sautée pour une lecture illisible garde son sujet. La PR de réception de develop dans un sujet demande sa relecture. L'architecte lance un Relecteur par dépôt, arbitre les PR du conducteur, décide au plafond, et mène la repose d'un dépôt au régime 8.
- **La veille du capitaine** : le `trigger_id` du réveil de garde est noté et supprimé avant l'archivage du capitaine ; la ligne `CAPITAINE_ID requis` d'une copie d'avant `--etat` se distingue d'un autre 64 ; un arrêt posé par la garde elle-même se reconnaît à son heure ; le pid du `REFUS` se dit une fois ; un arrêt demandé n'est levé que par qui l'a posé.
- **Le gate `settings-json`** refuse, quand le contrat porte la clé `relecture`, une entrée `permissions.allow` qui pré-approuve `create_session` : l'outil refuserait l'effort des sessions de relecture.
- **Une quatrième ADR** : « relecture indépendante et accord des fichiers sensibles », qui remplace l'ADR « CODEOWNERS » et amende les points 1, 4 et 5 de l'ADR de la chaîne.
- **Contre-relecture de la bascule** : l'arbitrage et la décision de plafond sont écrits à l'auteur, qui redemande la relecture ; le réveil de secours sonne à 120 minutes ; le conducteur ne pose `à-relire` ni sur un brouillon ni sur une PR en régime 7, et relève le Relecteur ; un Relecteur ne se lance qu'avec la clé ; une garde se retrouve par son nom et sa session ; `avancement.mjs` range « en relecture », et non « à reprendre », une PR renvoyée dont la relecture est redemandée.

### Ce qu'un projet fait pour en profiter

- Rien, tant que sa repose n'est pas faite : sans la clé `relecture`, tout se passe comme dans la version précédente, aux textes près (les skills `chantier`, `architecte`, `fusionner` et `sujet` renvoient à `regime-7.md`). Les documents posés (`chaine-de-production.md`, le fragment `CLAUDE.md` de la fusion, `issue-tracker.md`) ne décrivent que le régime 8 : ils ne se reposent qu'avec la clé, par la repose, jamais seuls.
- **La repose**, par l'architecte du projet (skill `architecte`, « La repose d'un dépôt au régime 8 »), dans cet ordre : l'accord du produit sur les fichiers sensibles des tickets non commencés ; le Relecteur lancé ; la PR de repose (la clé `relecture`, les scripts de `fusionner`, `sujet`, `relecture` et du socle reposés, les documents du régime 8, la quatrième ADR, les lignes `Sensibles:` accordées, `create_session` retiré des `permissions.allow`) ; puis le capitaine relancé et les conducteurs relevés.

## 7.39.0 — 2026-11-22

### Ce qui change

- **Le capitaine juge l'éligibilité par les verdicts, deux fois** (régime 8, lot 5a de la relecture indépendante) : pour une PR dont la base porte la clé `relecture` de `.claude/chaine.json` et qui a été ouverte après `depuis`, `passer.sh` et `sujet.sh fusionner` ne lisent plus la section de revue du corps ; ils exigent un tour de relecture validé pour le contenu du sommet (la règle 2 du Relecteur, `tourValide`), avant toute mise à jour et toute CI, puis de nouveau juste avant l'appel de fusion, sur le sommet fusionné. Une mise à jour du capitaine garde le verdict (« même contenu propre »). Sans tour validé : renvoi ; lecture illisible : PR sautée sans renvoi ; `à-fusionner` retirée pendant la CI : sautée. Une PR empilée en régime 8 est renvoyée. Le check `PR titre` suit le régime (variable `PR_OUVERTE` du workflow).
- **Les gardes des fichiers sensibles** (régime 8, lot 5b) : le hook d'édition refuse d'écrire un chemin sensible que la ligne `Sensibles:` du ticket de la branche, lue sur le sujet (sur develop pour un ticket sans sujet), ne couvre pas ; `passer.sh` et `sujet.sh fusionner` renvoient une PR dont le diff propre en touche un hors de cette ligne, ou sans ticket (`chemins-sensibles.mjs --garde`) ; une PR de mise à jour d'un sujet ne touche un chemin sensible qu'en conflit et couvert par un ticket du sujet.
- **Les renvois, les messages et le gate selon le régime** (régime 8, lot 5c) : `renvoyer.sh` fait redemander la relecture (`à-relire`), jamais remettre `à-fusionner` ; `sujet.sh demarrer` dit comment demander la relecture, et son refus ne conseille plus `sujet.sh rafraichir` à une session ; le gate `tickets` n'exige plus `Label: contre-revue` et exige `Relecture: double` sur un ticket ouvert qui cite une règle haute.
- **`sujet.sh etat`** liste un sujet sans commit propre ni PR ouverte, en retard sur develop et pas livré (une livraison intermédiaire tout juste entrée, A-132) : la boucle du capitaine y reporte develop.
- Rien ne change pour une PR du régime 7, ni pour un dépôt sans la clé `relecture`, hors `sujet.sh etat` (ci-dessus, A-132) et le refus de `demarrer` (A-69), voulus dans les deux régimes.
- Contre-relecture, tour 1 : un calcul absent à côté de `revue-exigee.mjs` est une panne (3), jamais une lecture illisible ; une PR poussée pendant sa lecture par `passer.sh` est sautée, jamais renvoyée faute de verdict ; `renvoyer.sh` et `demarrer` donnent la forme entière de la demande de relecture (`À relire — sommet <sha> — Session: <id> — Conducteur: <id>`, seule dans son commentaire), `renvoyer.sh` lit le régime d'une PR empilée sur develop et `demarrer` le dit aussi pour une PR vers develop ; le hook d'édition dit de relire le sujet quand sa copie locale du ticket est en retard sur origin ; le refus de `demarrer` dit de passer par le conducteur ; les motifs de la garde du capitaine disent qui demande l'accord, et son fetch élague les sujets supprimés ; une copie de ticket qu'un sujet n'a pas écrite, héritée de develop, ne compte ni pour la garde ni pour le hook (tour 2), et dans un clone superficiel, où la base de fusion ne se lit pas, le refus du hook dit de l'approfondir (tour 3) ; le gate lit la criticité comme le calcul (le plus haut niveau, en vigueur si l'index ou l'en-tête le dit) ; le faux GitHub pagine les commentaires.

### Ce qu'un projet fait pour en profiter

1. Mettre à jour le plugin (comme pour 7.31.0, étape 1).
2. Reposer, dans une PR du projet : `/maj-skills:fusionner poser`, `/maj-skills:sujet poser`, `/maj-skills:revue-adversariale poser` (la garde `--garde` de `chemins-sensibles.mjs`), `/maj-skills:socle-chaine-de-production` (le hook d'édition, `pr-titre.mjs` et son workflow) et `/maj-skills:tickets` (le gate) ; puis relancer le capitaine (les scripts de la boucle changent).
3. Rien d'autre tant que le dépôt n'est pas en régime 8 : la clé `relecture` arrive avec la bascule (lot 6).

## 7.38.3 — 2026-11-22

### Ce qui change

- **La veille du capitaine ne meurt plus en silence** (ticket 74). Le skill `fusionner` la lance avec le `timeout` de l'outil Bash à `7200000` (l'outil arrête une tâche de fond à 30 minutes par défaut, et la veille compte sur deux heures). `veille.sh` tient un verrou (`<git-common-dir>/veille.verrou` : une seconde veille sort en 9 après 3 s) et écrit son état (`<git-common-dir>/veille.etat`) ; `veille.sh --etat` dit `VEILLE VIVANTE`, `VEILLE TERMINÉE` ou `VEILLE MORTE`, sans `CAPITAINE_ID` ni réseau. Une fin sans ligne finale est une veille morte : `boucle.sh --arreter`, puis la veille relancée avec `--reprendre`, qui retire le fichier d'arrêt dès son verrou pris, avant sa préparation. Le journal de la veille s'ouvre en ajout (`>>`). Un réveil de garde (`send_later`, 60 minutes, réarmé à chaque réveil de garde) relit cet état et relance une veille morte avec son conteneur.
- Contre-relecture de la PR 150 : la boucle lancée par la veille ne reçoit plus `--reprendre` (un arrêt posé pendant le démarrage la tient arrêtée) ; un verrou de la veille qui ne s'ouvre pas sort en 6, jamais `VEILLE VIVANTE` ; la garde ne lève jamais un arrêt demandé, se réarme après une veille vivante, et une boucle qui tient le verrou sans veille a sa suite (sortie 9).

### Ce qu'un projet fait pour en profiter

1. Mettre à jour le plugin (comme pour 7.31.0, étape 1) : le capitaine lit le skill à jour à son prochain lancement.
2. Reposer les scripts dans une PR du projet : `/maj-skills:fusionner poser` (`veille.sh` change). Un capitaine en marche garde sa copie de la veille jusqu'à une nouvelle copie et une veille relancée.

## 7.38.2 — 2026-11-22

### Ce qui change

Deux bancs disent ce qu'ils tiennent (ticket 70). Pour qui joue la CI du plugin : `scripts/relecture.test.mjs` exige les trois phrases d'`A-178` à leur place, la puce `C4` de l'étape 5 du skill `relecture`, le paragraphe avant « Gravité, deux seulement : » du prompt de l'axe Règles, la puce `/security-review:` des règles du verdict, et plus seulement dans leur fichier ; le commentaire du banc du gate `tickets` dit exactement ce que `trim()` ôte d'un nom d'accord.

### Ce qu'un projet fait pour en profiter

Rien : aucun texte de skill ni aucun script posé ne change.

## 7.38.1 — 2026-11-21

### Ce qui change

Les mineurs de la contre-relecture de la PR 146, sur le skill `relecteur` (tickets 67 à 69) :

- **Une étiquette restée n'étouffe plus une ligne** : `jouer` lit les événements de la PR ; une étiquette déjà posée n'est un passage rejoué que si elle l'a été après la marque la plus récente de la PR. Restée d'un tour d'avant, le refus ou la validation se disent à l'auteur et au conducteur.
- **Le plafond pose l'étiquette avant son commentaire** : un plafond à moitié écrit se rejoue entier, et l'architecte en est prévenu.
- **Une session de relecture à un autre couple que la PR** (`couple`, la PR devenue sensible ou « double » sans push) est remplacée, une fois par tour, cause `couple` (`decision-relecteur.mjs`, `A-182`).
- **La veille** garde l'erreur d'une installation quand GitHub se tait ensuite (sortie 5) ; `--attendre` met une pause avant sa première passe, pour une veille relancée sur une sortie à rejouer ; la sortie 9 s'arrête à la seconde fois, comme 12.
- **La préparation** relit origin avant de dire une tête introuvable ; la cause « dépendances de develop » dit comment l'installation se retente.
- **Le skill** dit la suite d'un `send_message` en échec, les causes des lignes à l'architecte (`create_session` en échec, une commande coupée sans code), et une quatrième forme de ligne, une ligne perdue.
- Le faux GitHub des bancs tient les événements d'étiquette d'une PR (`GET issues/<n>/events`).
- Les bancs tiennent aussi, depuis la contre-relecture de la PR 147, la marque lue sur un commentaire à marque, une PR sans marque, des événements illisibles ou sur deux pages, la tête relue en échec, et les quatre formes des lignes à l'architecte et les bornes de 12 et d'une sortie hors de la table, chacune à sa place.

### Ce qu'un projet fait pour en profiter

1. Mettre à jour le plugin (comme pour 7.31.0, étape 1).
2. Reposer les scripts dans une PR du projet : `/maj-skills:fusionner poser` (la décision du Relecteur admet l'état `couple` ; sans repose, un Relecteur à jour qui l'écrit sort en 1 sur la décision de develop).
3. Rien d'autre tant que le dépôt n'est pas en régime 8.

## 7.38.0 — 2026-11-20

### Ce qui change

- **Le skill `relecteur`** (régime 8, lot 4 de la relecture indépendante) : le Relecteur d'un dépôt, une session par dépôt, lancée par `/maj-skills:relecteur` en première ligne. Une veille relit la file (`à-relire`, `à-fusionner`) des PR du régime 8 ; `relecteur.mjs` prend la décision du Relecteur (`decision-relecteur.mjs` de develop, la même que celle du capitaine) sur les faits des calculs de develop, pose `à-reprendre` et `à-fusionner` (la nouvelle étiquette avant l'ancienne), écrit les distributions après la création des sessions ; la session crée les sessions de relecture sur la base de la PR, leur écrit et lit leur état. Rien ne change pour une PR du régime 7.
- **Deux labels de plus, `à-relire` et `à-reprendre`** : `labels.sh` en pose neuf. Le gabarit de lancement du Relecteur est dans `architecte/references/lancement.md` ; la carte d'un programme a une ligne `Relecteurs:`, celle d'un chantier une ligne `Relecteur:`.
- **Un refus reste un refus** : sur une PR à chemin sensible, un `refusé` sans la ligne `/security-review: lancée` rend la PR à son auteur (`compter`, `decision-relecteur.mjs`) ; la limite écrite dans le skill `relecture` est retirée.
- Le faux GitHub des bancs rend la date d'ouverture d'une PR et date un commentaire posé à l'heure du banc.

### Ce qu'un projet fait pour en profiter

1. Mettre à jour le plugin (comme pour 7.31.0, étape 1).
2. Reposer les scripts dans une PR du projet : `/maj-skills:fusionner poser` (la décision du Relecteur change). Un administrateur joue `bash scripts/github/labels.sh` après avoir reposé le socle (`/maj-skills:socle-chaine-de-production`), pour créer les deux labels.
3. Rien d'autre tant que le dépôt n'est pas en régime 8 : la clé `relecture` de `.claude/chaine.json` arrive avec la bascule (lot 6). Le Relecteur se lance à la repose qui la pose.

## 7.37.3 — 2026-11-20

### Ce qui change

Trois petits correctifs (ticket 65). Pour un projet : un nom d'accord de `Sensibles:` qui porte une tabulation ou un autre caractère de contrôle est refusé, sous le message d'`A-170`. Pour qui joue la CI du plugin : l'en-tête de `codeSeul` écrit sa limite (`await`/`yield` lus comme réservés, donc une source de module) et un test tient que `poses` ne lui donne que des `.test.mjs`. Pour le skill `relecture` (qui se charge depuis le plugin, sans se poser dans un projet) : le clone de C4 reste dans le dossier de la session, et un rapport vide de `/security-review` n'est pas une preuve d'absence de faille.

### Ce qu'un projet fait pour en profiter

Rien d'obligatoire. Pour recevoir le gate `tickets` corrigé : `/maj-skills:fusionner poser` dans une PR du projet.

## 7.37.2 — 2026-11-20

### Ce qui change

La CI du plugin joue mieux ses bancs posés (ticket 64). Pour qui joue la CI du plugin : `scripts/poses.test.mjs` lit les sous-tests dans le code seul (`codeSeul` : le texte d'une chaîne ou d'un commentaire, comme un titre de commit « suite (#2) », ne fait plus jouer un banc entier ; dans le doute il se joue entier), part des travaux les plus lourds en tests, donne à chaque travail une borne qui suit son poids (60 s par test, au moins 300 s) et le tue par son groupe de processus, et prend pour délai un plafond de 1 800 s. Le bilan (part du plafond, pire cas, les trois marges les plus courtes) s'écrit dans le journal en vert comme en rouge (`# poses : …`) ; atteindre le plafond rougit et dit de découper. Pour un projet : le banc posé `double-relecture.test.mjs` date son socle et sa tête, la précondition du test « un environnement hostile … (A-122) » ne dépend plus de l'horloge ni de la version de git.

### Ce qu'un projet fait pour en profiter

Rien d'obligatoire. Pour recevoir le banc posé stable : `/maj-skills:fusionner poser` dans une PR du projet.

## 7.37.1 — 2026-11-20

### Ce qui change

Le skill `relecture` : les suites de la contre-relecture de 7.36.0 (trois mineurs), plus un trou trouvé en préparant le ticket.

- **La résolution d'une PR de mise à jour se découpe en lots** au-delà de 2 000 lignes de `resolution.patch`, comme le diff relu et par la même fonction : par zone, `lots/resolution-<j>/`, leur union vérifiée contre `resolution.txt` (« lots de la résolution : … », sortie 12). L'axe Règles se lance une fois par lot (`lus '<brouillons>' 1 resolution-<j>`). Un seul lot : la résolution entière, comme avant.
- **Un binaire que seule la résolution touche** (sans écart contre le sujet, la version de `develop` jetée par une résolution « ours ») est nommé parmi les binaires du tour, illisible ou sous un chemin sensible selon les mêmes règles : aucun axe n'a à le dire lu, le verdict le nomme. C'est le trou trouvé en préparant le ticket ; une commande de lecture en échec sort en 12 (« liste des binaires de la résolution illisible »).

Dans le dépôt du plugin seulement : un cas de banc tient la branche du tri où `develop` ne fait que retirer et où la résolution insère à ce point ; d'autres tiennent la panne de chaque lecture de binaires, les deux parents de la fusion, le diff relu et la résolution découpés ensemble.

Depuis 7.36.0, la résolution d'une PR de mise à jour se relit : `git show --remerge-diff` du commit de fusion, que l'axe Règles lit en entier ; une ligne de `develop` qu'elle retire est un constat, jamais écartée (`A-164`).

### Ce qu'un projet fait pour en profiter

Mettre à jour le plugin ; rien d'autre (rien n'appelle encore le skill, comme le dit la note 7.36.0).

## 7.37.0 — 2026-11-20

### Ce qui change

« Une sous-PR à la fois par sujet » est tenue par le capitaine, plus par le conducteur. À chaque tour de sa boucle, le capitaine ne prend qu'une sous-PR étiquetée par sujet ; les autres attendent leur tour avec leur étiquette (`[#<n>] attend son tour : #<m> passe d'abord dans sujet/<nom>` dans le journal), sans mise à jour, ni CI, ni renvoi. Qui tient le sujet le garde, avant tout ordre de numéro : une sous-PR en passage chez un autre capitaine, sinon celle que la boucle tenait au tour précédent, sinon une sous-PR dont la CI tourne ; personne ne le tient, la plus ancienne (le plus petit numéro) le prend. La suivante est prise dans le tour où celle qui tient entre ou sort de la file ; tant que le sujet reste tenu, la boucle le dit à chaque tour (`[sujet/<nom>] tenu par #<n> (<raison>)`). La veille relance la boucle quand la sous-PR qui tient un sujet change d'état ou quitte la file, et une fois quand le verrou d'un autre capitaine qui tenait un sujet a expiré. Le conducteur étiquette toutes les sous-PR prêtes d'une vague : il ne retire ni ne repose plus `à-fusionner` (skill `chantier` § 6), ce qui coûtait jusqu'à 45 minutes d'attente par sous-PR. Une PR de mise à jour d'un sujet s'ouvre, comme avant, sans sous-PR étiquetée devant elle : derrière une sous-PR plus ancienne en route, elle attend son tour, puis elle est à refaire. Une sortie 128 de `sujet.sh` est une erreur fatale de git, pas un signal : elle rend le sujet, comme toute erreur ; seules les sorties 129 et plus le tiennent comme un signal. Une lecture GitHub en panne sur une sous-PR d'un sujet ne le donne à personne : à ce tour, aucune sous-PR de ce sujet n'est prise ; le sujet est repris au prochain changement de la file, ou à la veille suivante (au pire à la fin de la veille en cours, 75 minutes par défaut). Le délai du banc des scripts posés (`scripts/poses.test.mjs`, dans ce dépôt) passe de 620 à 900 secondes (décision A-166) : ses tranches jouent désormais les cas de la boucle ; la minuterie de 300 secondes par tranche, la couverture et le plancher restent. Le banc `une-sous-pr-a-la-fois.test.mjs` se joue de nouveau en tranches (décision A-169) : le titre de commit `feat(<nom>): suite (#2)` d'un de ses dépôts jouets était lu comme un sous-test (`suite(`), ce qui le faisait jouer entier ; il devient `feat(<nom>): suite, #2`.

Deux limites connues. Deux capitaines aux mémoires séparées (`boucle-tenus` vaut pour un clone) peuvent mettre à jour deux fois la même sous-PR : une CI de plus, jamais une fusion non testée ; deux capitaines lancés au même instant sont départagés par le verrou du passage. Un nom de sujet qui porte un mot du filtre du `Monitor` du capitaine (`conflit`, `rouges`…) fait entrer ses lignes d'attente dans ce filtre et réveille le capitaine sans objet, à chaque tour.

Le bilan de fin de chantier est supprimé (décision du produit du 2026-11-18), sans rien à la place : le gate `tickets` n'exige plus de section `## Rétro` pour passer une carte à `fini`, et le skill `chantier`, la méthode, `pieges.md` et le gabarit de carte ne la demandent plus. Un incident (un renvoi, une vague ratée) donne un ticket au moment où il arrive, ou, faute de gate, une ligne de `docs/agents/pieges.md`. Une carte qui garde sa section `## Rétro` passe aussi.

Le gate `tickets` juge la forme de deux lignes d'en-tête qu'il ne lisait pas, sans les exiger : `Sensibles:` (`—`, ou des chemins puis ` — accord de <nom>, <AAAA-MM-JJ>`) et `Relecture: double`. Il les lit dans l'en-tête seul, sous les formes `X:`, `**X:**`, `- X:` et `* X:`, sans égard à la casse de la clé ; mal formée, une ligne est refusée, le fichier et la ligne nommés. Aucune garde ne les lit encore. Il accepte `Règles: —`, seul, pour un ticket qui ne réalise aucune règle. Le rôle `relecture` d'une ligne de `## Coût` passe sans être jugé au plafond et compte au registre dans le total, pas dans la part des filles. `Label: contre-revue` reste exigé comme avant.

### Ce qu'un projet fait pour en profiter

1. Mettre à jour le plugin : `claude plugin marketplace update maj`, puis `claude plugin update maj-skills@maj`, puis redémarrer Claude Code (session cloud : `lancement.md` § « La mise à niveau »).
2. Reposer les scripts du capitaine, dans une PR du projet : `/maj-skills:fusionner poser`.
3. Relancer chaque capitaine une fois cette PR entrée dans develop : `bash scripts/chaine/boucle.sh --arreter`, nouvelle copie dans `<scratchpad>/outils`, puis `CAPITAINE_ID=<id de la session> bash <scratchpad>/outils/veille.sh > <scratchpad>/veille.log 2>&1` (skill `fusionner` § « Mise en place »). La boucle se remplace d'elle-même par la version de develop ; la veille tourne sur sa copie, c'est elle qu'il faut recopier.
4. D'ici là, le conducteur garde l'ancienne discipline, une seule sous-PR étiquetée à la fois par sujet : un capitaine dont les scripts ne sont pas reposés prend encore toutes les sous-PR étiquetées d'un sujet dans le même tour. Avec plusieurs capitaines, il ne l'abandonne qu'une fois tous relancés.
5. Reposer le gate et les gabarits, dans une PR du projet : `/maj-skills:tickets poser` (`scripts/verify/tickets-regles.mjs`, `tickets.mjs` et leurs tests, `scripts/docs/couts.test.mjs`, les gabarits de ticket et de carte). Une ligne `Sensibles:` ou `Relecture:` mal formée dans l'en-tête d'un ticket rougit alors le gate : la corriger, ou la retirer.
6. Dans la même PR, reporter dans `docs/agents/chaine-de-production.md` (posé par `socle-chaine-de-production`, que le projet a pu amender) le § 2 sans rétro (le schéma du cycle, la parenthèse du point 2 et le point 7), et dans `docs/agents/pieges.md` sa phrase d'en-tête : un incident donne un ticket au moment où il arrive. Une carte déjà `fini` garde sa section `## Rétro`, sans effet.

## 7.36.0 — 2026-11-20

### Ce qui change

Le plugin porte un skill de plus, le skill `relecture` (`skills/chaine/relecture/`) : ce que joue une **session de relecture**, lancée par le Relecteur d'un dépôt et jamais par l'auteur d'une PR. Elle se place sur la base de la PR, extrait le sommet à relire dans un arbre de travail à part, y joue les scripts de la base (`diff-revue.sh`, `chemins-sensibles.mjs`, `contexte-ticket.mjs`, `sujet.sh a-juger` pour une PR vers un sujet, la régénération des index), choisit ses axes selon ce que le diff contient (Règles, Ticket, Documentation, Tickets, Règles métier), lance un sous-agent en contexte vierge par axe, trie chaque constat dans le code, puis écrit sur la PR un verdict de la forme que `verdict.mjs` lit (7.23.0). Il n'y a que deux gravités, bloquant et doute : ce que les deux skills de revue rangent « à corriger » est ici un bloquant. Un bloquant confirmé donne `refusé` même quand un axe n'a pas pu être joué ; `incomplet` veut zéro bloquant. L'échec d'un outil de la session (une installation, un réseau, un sous-agent) n'est jamais un écart de la PR : il s'écrit « non exécuté ». Toute commande dont la sortie sert à décider se lit par son code de sortie : une liste vide après un échec n'est jamais « rien à relire », et ce que la session ne peut ni lire ni jouer donne `incomplet`, avec sa cause et qui la lève. Le diff relu est vérifié contre la liste des fichiers changés : n'en sortent ni ce que la PR déclare elle-même index généré, ni un fichier texte qu'un `.gitattributes` dit binaire, ni du code rangé sous `__snapshots__/` ; le lockfile, les fichiers `.snap` et les binaires que les axes ne lisent pas sont toujours nommés au verdict. L'empreinte de ce que les axes recevront est prise avant que la session n'exécute ce que la PR déclare, et reprise après. `/security-review` ne compte pour lancée que si la session a vérifié par une commande, avant de la lancer, que le diff que la commande intégrée lit est celui de la PR. Deux axes sont neufs : Tickets (K1 à K6), pour une PR de tickets, de spec ou de carte, et Règles métier (M1 à M4), pour une règle, sa criticité ou le glossaire. La session ne colle aucun bloc de shell : chaque geste est une sous-commande d'un script du skill, `scripts/gestes.sh`, lancé depuis le dossier du skill et jamais posé dans un projet, qui s'arrête au premier échec et écrit sa cause (l'outil Bash d'une session ignore `set -e` dans un bloc collé). L'arbre à part et le clone de `/security-review` s'extraient sans les fichiers qu'une session charge comme consignes (`CLAUDE.md`, `CLAUDE.local.md`, `.claude/`, sauf `/.claude/chaine.json`) ; les axes lisent les fiches de règles sur la base, et un `CLAUDE.md` apparu pendant `C1` donne `incomplet`. Au-delà de 2 000 lignes, le script découpe les lots et vérifie leur union. Le skill ne se charge que par sa commande (`disable-model-invocation`). `CONTEXT.md` reçoit le vocabulaire de la relecture indépendante.

**Rien ne l'appelle encore** : le Relecteur et la bascule vers le régime 8 ne sont pas livrés. `revue-de-ticket` et `revue-adversariale` ne changent pas, et restent la revue de toute PR.

### Ce qu'un projet fait pour en profiter

Mettre à jour le plugin ; rien d'autre aujourd'hui. Une session de relecture demande `git` 2.40 ou plus et `jq`. Une session de relecture demande aussi `node`. Les scripts que le skill joue sont déjà dans `scripts/chaine/` d'un projet qui a posé `revue-adversariale`, `revue-de-ticket`, `fusionner` (7.23.0 ou plus, pour `verdict.mjs`) et `sujet` (7.28.0 ou plus, pour `a-juger`) : `/maj-skills:relecture poser` le vérifie et ne copie rien de plus. Un projet qui a le gate `references-agent` ajoute `maj-skills:relecture` à `scripts/verify/references-agent-integrees.json` le jour où l'un de ses textes cite le skill par son nom qualifié.

## 7.35.0 — 2026-11-19

### Ce qui change

Cinq petits correctifs (ticket 62 de `gouverner-nos-boucles`), quatre pour les projets et un dans le dépôt du plugin seulement :

- **`meme-contenu.sh` nomme le clone partiel** : dans un clone fait avec `--filter` (`remote.<nom>.promisor` ou `extensions.partialclone` dans la configuration du dépôt, ses `include` et `config.worktree` compris), le calcul rend `illisible`, sortie 21, avec pour raison « dépôt partiel : des objets manquent et ce calcul ne télécharge rien, à cloner en entier avant de l'appeler (git clone sans --filter) », au lieu d'une lecture d'objet en échec qui ne disait pas la cause. `double-relecture.mjs` lit la marque de même, `include` et `config.worktree` compris.
- **`meme-contenu.sh` et `double-relecture.mjs` demandent à git s'il admet le dépôt** (décision `A-159`), au lieu de refaire sa décision : avant toute lecture, chacun joue `git rev-parse --absolute-git-dir` dans le dossier courant, avec l'environnement de la session tel quel (sa configuration et ses variables `GIT_CONFIG_*`). Refusé par git (dépôt d'un autre propriétaire, dépôt nu sous `safe.bareRepository = explicit`, valeur de configuration que git ne lit pas, lieu de configuration relatif…) : `illisible`, sortie 21, « pas dans un dépôt git que git admet : <la ligne `fatal:` de git> ». Admis, le dépôt réel se lit toujours sans configuration d'utilisateur ni de poste, et reçoit seulement `safe.directory` pour le dossier git et l'arbre de travail que git vient d'admettre. Les deux bornes de la recherche, `GIT_CEILING_DIRECTORIES` et `GIT_DISCOVERY_ACROSS_FILESYSTEM`, sont gardées, pour la question comme pour les lectures. Deux cas restent plus stricts que git, et la raison le dit : `GIT_DIR`, `GIT_WORK_TREE` ou `GIT_COMMON_DIR` posée (le calcul les écarte et juge le dépôt du dossier courant ; la raison les nomme) ; un dépôt sous `core.worktree` d'un autre propriétaire (« plus strict que git : … », avec la cause de git). Hors ces deux cas, les deux calculs lisent ainsi exactement ce que git admet : avant, ils refaisaient sa lecture de configuration et lisaient, dans 14 cas trouvés par la contre-relecture, un dépôt que git refuse ; ils refusaient aussi un dépôt déclaré sûr par `GIT_CONFIG_COUNT` ou `GIT_CONFIG_PARAMETERS`, ce qui touchait les sessions cloud, où `GIT_CONFIG_COUNT` est toujours posée.
- **Le gabarit de règle montre `criticality` en bloc**, une clé par ligne (`level`, `by`, `reason` entre guillemets) : Prettier la laisse telle quelle à ses réglages par défaut, la réindente sans la replier sous un autre retrait, et le lecteur d'en-têtes de la double relecture la lit dans les deux cas ; la forme en ligne `{ level, by, reason }` n'est plus montrée.
- **Les noms de tests s'écrivent en français**, comme le veut l'ADR du socle sur la langue (`ADR_ALL_ARC-4`) : `.claude/rules/tests.md` demande `it('<comportement> quand <condition>')`, au présent, sans « should » ; ses exemples, la méthode du socle, la fiche Anchorpost, le gabarit de règle, les gabarits de tests (`exemple.jour-metier.spec.ts`, `exemple.property.spec.ts`) et le `CLAUDE.md` et les guides de l'API le disent de même. Aucun gate ne lisait l'ancienne forme.

Dans le dépôt du plugin seulement : `scripts/poses.test.mjs` joue les bancs posés en tranches parallèles (`scripts/tranches.mjs`), chaque test exactement une fois ; seul, il passe de 324 s à 236 s, et de 360 s à 279 s dans la suite entière, plafonds inchangés.

### Ce qu'un projet fait pour en profiter

1. Mettre à jour le plugin : `claude plugin marketplace update maj`, puis `claude plugin update maj-skills@maj`, puis redémarrer Claude Code.
2. Reposer les scripts de la chaîne, dans une PR du projet : `/maj-skills:fusionner poser` (`meme-contenu.sh`, `double-relecture.mjs` et leurs bancs). Rien à déclarer de plus : ce que la session lit avec son propre git, les deux calculs le lisent ; un « illisible » qui cite une ligne `fatal:` de git se règle comme git le demande.
3. Reporter dans le projet, par une PR, la ligne « Le nom dit le comportement » de `.claude/rules/tests.md`, ses exemples et ceux de `docs/agents/gabarits/` ; les tests déjà écrits en anglais se renomment à leur prochaine retouche, rien ne les refuse.
4. Une règle qui porte `criticality` en ligne peut être réécrite en bloc à sa prochaine retouche (`level`, `by`, `reason` entre guillemets, une clé par ligne).

## 7.34.0 — 2026-11-19

### Ce qui change

CODEOWNERS sort du plugin (décision du produit du 2026-11-18) : GitHub ne bloque plus aucune PR sur les chemins sensibles. Le socle ne pose plus `.github/CODEOWNERS`, ni son générateur `scripts/github/codeowners.mjs`, ni le gate `check:codeowners` ; le gabarit de `.claude/chaine.json` n'a plus de clé `proprietaires` ni de gate rapide sous `scripts/github/` ; `garde-fichiers` ne refuse plus l'édition de CODEOWNERS, et normalise toujours le chemin avant de juger le lockfile, un `.env` ou une migration livrée. Le capitaine n'attend plus personne : les états « attend un propriétaire » et « attend un humain » (fusion refusée faute d'approbation) sortent de `file.sh`, `passer.sh`, `boucle.sh` et `github.sh`. **Un refus de fusion de GitHub faute de revue approuvée est désormais un refus durable comme un autre : `passer.sh` sort en 3 et la boucle s'arrête**, au lieu d'attendre l'approbation. La PR refusée garde `à-fusionner` et sa place dans la file : tant que la règle demeure, chaque lancement de la boucle s'arrête de nouveau sur elle, et les PR vers `develop` placées après elle attendent ; le capitaine ne retire pas son label, le dit à son lanceur, et un humain lève la règle (skill `fusionner`, « Devant un refus durable de fusion »). L'état `humain` du plafond des renvois ne change pas. Le socle pose trois ADR ; le gabarit de l'ADR « CODEOWNERS » reste dans le plugin, marqué retiré. La liste de l'admin dit de ne pas cocher « Require review from Code Owners », tient « Required approvals » à 0 (une approbation exigée arrête désormais le capitaine), et garde « Block force pushes », « Restrict deletions » et « aucune liste de contournement ». Plus aucun texte ne donne la protection des branches de GitHub pour frontière contre une PR hostile : aucune de ses règles n'arrête ce qu'un compte de confiance fait entrer. Les chemins sensibles, la contre-revue et `/security-review` ne changent pas ; ce qui prendra la place de CODEOWNERS, l'accord du produit donné avant de toucher un fichier sensible, arrive avec la relecture indépendante.

### Ce qu'un projet fait pour en profiter

Un projet qui ne repose rien ne voit rien changer : ses scripts sont des copies, son CODEOWNERS et son gate marchent comme avant.

1. Mettre à jour le plugin : `claude plugin marketplace update maj`, puis `claude plugin update maj-skills@maj`, puis redémarrer Claude Code (session cloud : `lancement.md` § « La mise à niveau »).
2. Un projet qui n'a jamais reçu CODEOWNERS (pas de `scripts/github/codeowners.mjs`) : rien d'autre à faire.
3. Un projet qui l'a reçu (posé ou reposé depuis le plugin 7.13.0) suit, dans une seule PR vers `develop`, la marche à suivre `socle-chaine-de-production/references/retrait-codeowners.md`. **Aucun `poser` ne fait ce retrait.** Elle retire `.github/CODEOWNERS` seulement si sa première ligne est celle du générateur (`# Généré depuis .claude/chaine.json (cheminsSensibles, proprietaires) : ne pas éditer.`) : un CODEOWNERS écrit à la main reste, et se dit à qui a lancé la session. Elle retire aussi le générateur, son banc, les scripts `codeowners` et `check:codeowners`, la clé `proprietaires` et le gate rapide du contrat, repose `scripts/agent/` et les scripts du capitaine, corrige `CLAUDE.md`, la méthode et la liste de l'admin, et marque retirée l'ADR « CODEOWNERS » du projet.
4. **À l'admin, avant que la PR du retrait entre dans `develop` : décocher « Require review from Code Owners » sur `develop` et `main` si elle l'était, et tenir « Required approvals » à 0.** La boucle en marche n'attend aucune relance : au tour qui suit l'entrée de cette PR, elle prend les scripts du capitaine de `develop` (même sans le reste du retrait) et n'attend plus personne. Une revue encore exigée l'arrête alors (`ARRÊT`, sortie 3) sur la première PR de la file dont GitHub refuse la fusion, après l'avoir mise à jour avec `develop` (une CI), et de nouveau à chaque relance tant que la règle demeure : règle cochée, la première PR qui touche un chemin possédé sans qu'un propriétaire l'ait approuvée (une PR déjà approuvée passe) ; « Required approvals » à 1 ou plus, toute PR non approuvée, qu'elle touche ou non un chemin possédé.
5. **Avant que la PR du retrait entre dans `develop`, les PR qui attendaient une revue.** Relever avec l'ancien `file.sh` (le nouveau les montre `prête`) les PR « attend un propriétaire » ou « attend un humain » : la règle décochée, le capitaine reposé les fusionne sans la relecture qu'elles attendaient. Les faire relire, ou leur retirer `à-fusionner`. Le commentaire `<!-- attente-revue-capitaine -->` que l'ancien capitaine y a laissé n'est plus lu (ni attente ni renvoi) et peut être supprimé.
6. Relancer la veille de chaque capitaine une fois cette PR entrée dans `develop` (skill `fusionner` § « Mise en place ») : la boucle en marche a déjà pris les nouveaux scripts, la veille garde sa copie de `file.sh` jusqu'à sa relance.

Un projet peut reposer `scripts/agent/` et les scripts du capitaine avant de retirer le fichier : son gate `check:codeowners` reste vert tant que son contrat garde `proprietaires` et que son générateur est là.

## 7.33.0 — 2026-11-19

### Ce qui change

Le skill `fusionner` porte un calcul nouveau, `scripts/double-relecture.mjs` : il dit si une PR exige deux relectures indépendantes, parce que son ticket porte la ligne `Relecture: double` ou cite en `Règles:` une règle de criticité haute (sans cette ligne, celle de sa spec est lue), que son diff touche le fichier d'une règle haute ou un fichier que le champ `code` de cette règle nomme, ou qu'elle change le niveau d'une règle vers ou depuis « haute ». Il rend, en dernière ligne de sa sortie, « exigée », « non exigée » ou « illisible », après les causes ; une lecture en échec ne vaut jamais « non exigée ».

**Le prix, à connaître avant de l'appeler.** L'en-tête d'un fichier de règle est lu sans bibliothèque, par une liste fermée de formes de ligne : `clé: valeur`, `clé:` suivie d'un bloc, `- valeur`, `- clé: valeur`, des scalaires nus ou entre guillemets sur une ligne, un mappage `{ … }` ou une liste `[ … ]` sur une ligne, les commentaires, et les trois formes que Prettier 3 donne à un mappage ou à une liste trop longs, à ses retraits exacts : le flux entier seul sur la ligne qui suit sa clé, au retrait de la clé plus deux (la forme qu'on rencontre d'abord au réglage du socle, `printWidth: 100`, dès qu'une liste `code:` de trois chemins dépasse la ligne) ; l'ouvrant seul sur cette ligne, puis une entrée par ligne avec sa virgule, puis le fermant seul ; l'ouvrant en fin de la ligne de la clé, puis de même. Tout le reste est hors liste : scalaire en bloc (`|`, `>`), texte ou chaîne pliés sur plusieurs lignes, étiquette, ancre, alias, clé entre guillemets, clé explicite (`? `), `clé:valeur` sans espace, tabulation, espace insécable, marque d'ordre des octets. **Un seul fichier de règle dont l'en-tête porte une ligne hors liste fait répondre « exigée » à toute PR du dépôt, tant qu'il n'est pas récrit** : le calcul ne prouve pas ce qu'il ne lit pas. Un en-tête dont les lignes sont dans la liste mais que le calcul refuse au sens fait la même cause : un niveau hors de `low`, `medium`, `high`, une `criticality` sans `level`, un `code` qui n'est pas une liste de chemins (`code:` sans valeur compris), un chemin nu que YAML lit comme un nombre, un fichier sans en-tête. La sortie dit où : une cause `<règle>`, `en-tête illisible`, le fichier, la réf, et une ligne `# illisible : <réf>:<fichier> : ligne <n> : <raison>`. Restent hors liste, sous Prettier : une chaîne pliée sur deux lignes (`proseWrap: always`, qui plie aussi la raison de la forme en bloc), un texte nu à virgule dans un mappage en ligne (à mettre entre guillemets) ; et, sous `trailingComma: none` (aucune virgule après la dernière entrée) ou une largeur de retrait autre que 2 (`tabWidth: 4`), toute forme où le flux est plié sur plusieurs lignes. Le réglage du socle (`printWidth: 100`, `trailingComma: all`, retrait de 2) n'en écrit aucune de celles-là. Le gabarit `regle.md`, tant que ses jokers `{{…}}` ne sont pas remplis, est hors liste aussi. De même, un ticket que la PR nomme (titre ou branche) et qu'aucun arbre ne porte fait répondre « exigée », cause `ticket introuvable` ; un ticket archivé dans tous les arbres l'est aussi. Un index Anchorpost illisible rend tout l'arbre illisible avant que les en-têtes soient lus : « illisible », sortie 21, même à côté d'un en-tête hors liste.

Dans un dépôt superficiel, le clone par défaut d'une session cloud, il rend « illisible » et sa raison nomme la cause et le remède (`git fetch --unshallow origin`) : il n'écrit jamais dans le dépôt et ne lance aucun `fetch`, c'est à qui l'appelle d'approfondir le clone d'abord. Un dépôt partiel (cloné avec `--filter`) est « illisible » de même, cause et remède nommés. Le dépôt d'un autre propriétaire n'est lu que si une déclaration `safe.directory` l'admet : le calcul prend les déclarations que `git config --show-scope` lit hors de tout dépôt aux portées de système et d'utilisateur, et n'en retient qu'une valeur égale au chemin du dépôt, caractère pour caractère, ou `*` ; il ne voit pas une déclaration faite par `git -c`, et n'en admet aucune quand `GIT_CONFIG_COUNT` ou `GIT_CONFIG_PARAMETERS` est dans l'environnement. Aucun script ne l'appelle encore : c'est une brique de la relecture indépendante, qui arrive par étapes. L'étape 0 de `fusionner` (`poser`) le nomme parmi les scripts à copier.

### Ce qu'un projet fait pour en profiter

1. Mettre à jour le plugin : `claude plugin marketplace update maj`, puis `claude plugin update maj-skills@maj`, puis redémarrer Claude Code.
2. Rien d'autre pour l'instant : aucun script de la chaîne n'appelle ce calcul, rien ne change au passage du capitaine, et il n'y a pas à le relancer.
3. À la prochaine repose de `fusionner`, son étape 0 copie `scripts/double-relecture.mjs` dans `scripts/chaine/` avec son banc : rien à faire de plus.
4. Avant qu'un script n'appelle ce calcul : écrire les en-têtes des fichiers de règle dans les formes de la liste, la forme en bloc de préférence (`criticality:` puis `level:`, `by:`, `reason:` en retrait), que Prettier ne plie pas au réglage du socle (il en plie la raison sous `proseWrap: always`).

## 7.32.0 — 2026-11-19

### Ce qui change

Le verdict d'une contre-relecture s'écrit sur la PR, et aucun ordre de fusion ne passe un verdict non conforme (ticket 21 de `capitaine-a-jour-et-teste`). Le 2026-11-19, la PR 133 est entrée dans `main` sans les corrections d'une contre-relecture non conforme dont le verdict n'était écrit que dans une carte : aucune session ne pouvait le lire depuis la PR.

- **Le verdict s'écrit sur la PR** : toute contre-relecture d'une PR, dans un dépôt sans la chaîne, laisse en première ligne d'un commentaire `contre-relecture non conforme au sommet <sha40>` (suivie des constats) ou `contre-relecture conforme au sommet <sha40>`. Elle l'écrit avant l'ordre `à-fusionner`, jamais après.
- **Aucun ordre ne passe un verdict non conforme** : la session qui livre ou ordonne ne pose ni le commentaire ni le label si un verdict `non conforme` porte sur le sommet, ou si la PR porte un verdict et qu'aucun verdict `conforme` ne porte sur ce sommet. Le capitaine sans la chaîne (`architecte/references/lancement.md`) renvoie la PR dans ces cas, renvoi compté dans le plafond de trois, et s'arrête sur un verdict édité ou sur une première ligne qui commence par `contre-relecture non conforme` sans la forme exacte d'un verdict. Une PR sans aucun verdict suit la suite de la procédure.

### Ce qu'un projet fait pour en profiter

- Un capitaine ou une session déjà lancés gardent l'ancienne procédure jusqu'à leur relance.
- Une PR déjà ordonnée sans aucun commentaire de verdict n'est pas renvoyée pour cela ; l'architecte qui a contre-relu une PR encore ouverte y écrit son verdict.
- Les deux projets à la chaîne n'ont rien à faire : leur capitaine (`fusionner`, `revue-exigee.mjs`) ne lit pas ces commentaires, et un verdict écrit sur leurs PR n'y est qu'une information.

## 7.31.2 — 2026-11-19

### Ce qui change

Correctifs du verrou du passage de 7.31.0 (contre-relecture du ticket 4 de `capitaine-a-jour-et-teste`) :

- **Une lecture refusée du verrou est une panne** : des commentaires illisibles à sa relecture (502, réponse vide ou d'erreur) font sortir `passer.sh` et `sujet.sh fusionner` ou `relancer` en 5 (`PAUSE`, `REPRISE`), jamais en 3 ou 11 ; seul un commentaire qui ne se pose pas (écriture refusée) garde 3 (`ARRÊT`) et 11 (`ÉCHEC DU CAPITAINE`).
- **La trappe est posée avant le verrou** : un TERM (`boucle.sh --arreter`) ou un INT pendant la pose ou la relecture termine le commentaire, au lieu de le laisser vivant jusqu'à son expiration. Un signal qui tombe pendant la pose elle-même (réponse de GitHub en vol, `gh` tué avec le groupe) laisse un commentaire posé dont l'id n'est pas lu : la trappe relit alors les commentaires de la PR et termine les marques vivantes du capitaine ; une relecture en panne se dit en une ligne (le verrou expire 90 minutes après sa dernière date comptée). Cette trappe ne sort jamais en échec sous `set -euo pipefail` : une relecture lue dont une date est illisible se dit aussi en une ligne, et le code de sortie reste celui du passage (3, 5, 143…).
- **L'âge du verrou se lit dans la marque** : `<!-- capitaine:passage <id> <epoch> -->`, epoch réécrit à chaque rafraîchissement ; `updated_at` ne sert plus. Une marque de 7.31.0, sans epoch, vit 90 minutes depuis sa création. La date d'une marque est le plus tard de son epoch et de sa création : un epoch en retard (horloge en retard, `0`) ne la rajeunit pas, et un verrou vit au moins 90 minutes depuis sa pose. Un epoch en avance de plus de 5 minutes sur le capitaine qui lit est ignoré tant qu'il le reste (la marque est alors datée par sa création), puis compte quand un lecteur plus tardif le rattrape : une marque posée par une horloge en avance peut donc revivre, jusqu'à son epoch + 90 minutes. Un verrou sans nouvelles meurt 90 minutes après la plus tardive de sa création et de son epoch compté ; jamais de gel, jamais de fusion non testée (décision A-55 de l'architecte). Un epoch illisible (lettres, plus de 12 chiffres, plus de 40 caractères, vide) laisse la marque datée par sa création, jamais ignorée.
- **L'horloge des bancs ne joue que sous le faux GitHub** : `PASSAGE_HORLOGE_BANC` n'est honorée que si `FAUX_GH` est posé et non vide ; posée sans lui, elle est ignorée (horloge de la machine) et retirée de l'environnement, avec un seul avertissement sur la sortie d'erreur, donné une fois, au chargement de `github.sh`, avant tout verdict : la dernière ligne de la sortie reste le verdict que lit la boucle, même quand la trappe de fin du verrou joue après lui.

Aucune clé, aucune sortie nouvelle pour un projet.

### Ce qu'un projet fait pour en profiter

1. Mettre à jour le plugin : `claude plugin marketplace update maj`, puis `claude plugin update maj-skills@maj`, puis redémarrer Claude Code (session cloud : `lancement.md` § « La mise à niveau »).
2. Reposer les scripts, dans une PR du projet : `/maj-skills:fusionner poser`, puis `/maj-skills:sujet poser`.
3. Relancer chaque capitaine une fois cette PR entrée dans develop, avec `CAPITAINE_ID` comme en 7.31.0 : `bash scripts/chaine/boucle.sh --arreter`, nouvelle copie dans `<scratchpad>/outils`, puis `CAPITAINE_ID=<id de la session> bash <scratchpad>/outils/veille.sh > <scratchpad>/veille.log 2>&1`.

## 7.31.1 — 2026-11-19

### Ce qui change

Le conducteur d'un chantier ne met plus le sujet à jour avec develop : le capitaine seul le fait, de lui-même, au début de chaque lancement de sa boucle, et à la fin quand la file est vide, dès qu'aucune sous-PR du sujet n'est ouverte. Le skill `chantier` (§ 6, point 6) disait au conducteur de lancer `sujet.sh rafraichir` entre deux vagues ; deux sessions ont ainsi fait ce geste l'une après l'autre sur un même sujet. Le conducteur constate seulement, sans rien écrire : `git fetch -q origin '+refs/heads/develop:refs/remotes/origin/develop' '+refs/heads/sujet/<nom>:refs/remotes/origin/sujet/<nom>'`, puis `git merge-base --is-ancestor origin/develop origin/sujet/<nom>`. Le fetch porte des refspecs explicites : dans le clone `--single-branch` d'une session cloud, un fetch nu ne met pas `origin/sujet/<nom>` à jour, et le constat lirait une référence périmée. Sujet en retard : aucune vague ne part, et s'il le reste au réveil suivant le conducteur demande pourquoi à un capitaine actif ; sur `SUJET EN CONFLIT` ou `SUJET NON MIS À JOUR (sortie 3, aucun conflit)`, il lance comme avant une session fille qui ouvre la PR de mise à jour. Dans trois cas la boucle ne reporte pas develop d'elle-même (livraison du sujet ouverte, livraison intermédiaire tout juste entrée dans develop, sous-PR hors vague restée ouverte) : le conducteur demande alors au capitaine de le faire à la main, sans le faire lui-même. Un constat qui échoue (fetch en échec, sortie autre que 0 ou 1) ne vaut ni « à jour » ni « en retard » : aucune vague ne part.

### Ce qu'un projet fait pour en profiter

Mettre à jour le plugin ; aucun script à reposer, le capitaine ne se relance pas. Un conducteur déjà lancé garde son ancien skill jusqu'à sa relève : lui dire de ne plus lancer `sujet.sh rafraichir`.

## 7.31.0 — 2026-11-19

### Ce qui change

Plusieurs capitaines peuvent tenir la même file : la règle « un seul capitaine actif » disparaît. Au début de chaque passage, le capitaine pose sur la PR un commentaire « passage du capitaine <id> », et un autre capitaine saute la PR tant que ce passage n'est pas terminé (90 minutes au plus sans nouvelles). La boucle, la veille, `passer.sh`, `sujet.sh fusionner` et `sujet.sh relancer` exigent `CAPITAINE_ID`, l'id de la session du capitaine (sortie 64 sans lui ; `sujet.sh relancer`, joué à la main par la session propriétaire, ne pose alors aucun verrou et le dit ; `boucle.sh --arreter` marche sans lui). Un verrou illisible arrête le passage (`passer.sh` 3, `sujet.sh` 11), jamais un passage sans lui ; `boucle.sh --arreter` laisse 15 s entre TERM et KILL pour que le passage termine son commentaire. Le texte du socle change : fragment `claude-md-fusion.md` (« Seuls les capitaines fusionnent »), gabarit de l'ADR « chaîne de production », table des rôles de `chaine-de-production.md`.

### Ce qu'un projet fait pour en profiter

1. Mettre à jour le plugin : `claude plugin marketplace update maj`, puis `claude plugin update maj-skills@maj`, puis redémarrer Claude Code (session cloud : `lancement.md` § « La mise à niveau »).
2. Reposer les scripts, dans une PR du projet : `/maj-skills:fusionner poser`, puis `/maj-skills:sujet poser`. Dans la même PR, `CLAUDE.md` § « Fusion vers `develop` : une file, un capitaine » : remplacer « **Une seule session fusionne** : le capitaine de fusion (skill `fusionner`) » par la phrase du fragment du socle (`socle-chaine-de-production/references/fragments/claude-md-fusion.md`, l. 3). L'ADR « chaîne de production » du projet reste telle quelle : elle se révise si le projet le veut.
3. Relancer chaque capitaine une fois cette PR entrée dans develop, **avec `CAPITAINE_ID`** : `bash scripts/chaine/boucle.sh --arreter`, nouvelle copie dans `<scratchpad>/outils`, puis `CAPITAINE_ID=<id de la session> bash <scratchpad>/outils/veille.sh > <scratchpad>/veille.log 2>&1` (skill `fusionner` § « Mise en place »). Un capitaine relancé sans la variable s'arrête aussitôt, sortie 64 : `VEILLE ARRÊTÉE`.

**Le premier projet** : ses deux capitaines (un par personne) peuvent tourner ensemble une fois les scripts reposés. Son `boucle.sh` et son `passer.sh` ont divergé de ceux du plugin : reposer remplace ses versions par celles de 7.31.0. Son `CLAUDE.md` reçoit la phrase du fragment.

## 7.30.0 — 2026-11-19

### Ce qui change

`fusionner` porte un script neuf et son banc, `scripts/meme-contenu.sh` et `scripts/meme-contenu.test.mjs`. Le calcul dit si deux sommets d'une PR, celui d'un verdict de relecture et celui qu'on juge, ne sont séparés que par des fusions de la cible et des commits d'index générés : `bash scripts/chaine/meme-contenu.sh <V> <T> <B>`, sorties 0 « même », 20 « différent », 21 « illisible » (69 quand un outil manque). Seul un index à `commande`, de chemin littéral, déclaré tel sur la cible et au sommet jugé, est dispensé ; un index sans commande, déclaré par motif, déclaré plus d'une fois ou couvert aussi par un motif se juge comme tout fichier, et le fichier de la liste des index toujours. Une fusion dont le conflit porte sur autre chose qu'un tel index n'est jamais « même » : le capitaine ne résout aucun conflit de code. Il demande **git ≥ 2.41** (`--attr-source`), bash ≥ 4, `jq`, `mktemp` et `rm`, et un dossier temporaire où écrire ; il ne lit pas le réseau et n'écrit rien dans le dépôt. Rien ne l'appelle encore : il prépare la relecture indépendante.

### Ce qu'un projet fait pour en profiter

Mettre à jour le plugin ; rien d'autre aujourd'hui : aucun script de la boucle ne change, le capitaine ne se relance pas. Le script et son banc arrivent dans `scripts/chaine/` à la prochaine fois que le projet rejoue `/maj-skills:fusionner poser`.

À prévoir pour la suite : **un poste de capitaine ou de Relecteur dont le git est plus ancien que 2.41 rendra « illisible » (sortie 69) à chaque appel**. Relever `git --version` sur ces postes avant que le capitaine et le Relecteur n'appellent ce calcul. De même, **dans un dépôt superficiel** (le clone d'une session cloud, profondeur 50 par défaut), le calcul rend « illisible » et sa raison dit le remède, `git fetch --unshallow origin` : il n'approfondit rien lui-même, c'est à qui l'appelle de le faire une fois avant.

## 7.29.1 — 2026-11-19

### Ce qui change

Le capitaine d'un dépôt sans la chaîne (`architecte/references/lancement.md`, bloc « Procédure : ») renvoie une PR en retard sur la branche par défaut (`mergeable_state` `behind`) au lieu de la mettre à jour : commentaire `à-fusionner retiré par le capitaine : en retard sur <branche par défaut> : …`, label retiré, et le renvoi compte dans le plafond de trois. La garde « mise à jour signée par GitHub » (lecture du sommet par `get_commit`) disparaît : le serveur GitHub MCP d'une session cloud ne rend ni les parents ni `verification`, le capitaine ne pouvait pas la prouver et renvoyait toute PR mise à jour par GitHub (PR 111, 2026-11-18). Un sommet qui n'est pas celui de l'ordre est renvoyé, sans exception ; le capitaine n'appelle plus jamais la mise à jour de branche. Les gardes d'agent du socle ne changent pas.

### Ce qu'un projet fait pour en profiter

1. Mettre à jour le plugin : `claude plugin marketplace update maj`, puis `claude plugin update maj-skills@maj`, puis redémarrer Claude Code (session cloud : `lancement.md` § « La mise à niveau »).
2. Un capitaine sans la chaîne déjà lancé garde l'ancienne procédure jusqu'à sa relance : le relancer avec le prompt de `lancement.md`.
3. Une session qui reçoit le renvoi « en retard » fusionne elle-même la branche par défaut dans sa branche (commit de merge, jamais de rebase), pousse, attend la CI, puis repose le label et le commentaire au nouveau sommet.

## 7.29.0 — 2026-11-19

### Ce qui change

Clé de contrat facultative `fusionsSansEffet` (`.claude/chaine.json`) : pour chaque fichier qu'un hook du projet garde, l'expression des lignes sans effet et la mention à écrire. Quand une fusion jouée par le capitaine (mise à jour d'une PR avec develop, d'un sujet avec develop, d'une sous-PR avec son sujet) n'apporte à ce fichier que de telles lignes, son commit de fusion porte la mention, et le hook du projet le laisse passer. Un changement réel n'a pas de mention : le capitaine le dit, et le hook juge comme avant.

### Ce qu'un projet fait pour en profiter

1. Mettre à jour le plugin : `claude plugin marketplace update maj`, puis `claude plugin update maj-skills@maj`, puis redémarrer Claude Code (session cloud : `lancement.md` § « La mise à niveau »).
2. Reposer les scripts, dans une PR du projet : `/maj-skills:fusionner poser`, puis `/maj-skills:sujet poser`.
3. Si un hook du projet exige une mention sur un fichier, ajouter la clé à `.claude/chaine.json`, dans la même PR (le capitaine la lit sur develop). Pour un projet Prisma dont le `commit-msg` exige une migration ou `[sans-migration: <raison>]` :

   ```json
   "fusionsSansEffet": [
     {
       "fichier": "prisma/schema.prisma",
       "lignesSansEffet": "^[[:space:]]*(//.*)?$",
       "mention": "[sans-migration: commentaire seul, apporté par une mise à jour du capitaine]"
     }
   ]
   ```

   Le chemin du schéma est celui du projet ; l'expression est celle de `grep -E` (POSIX étendue : `[[:space:]]`, jamais `\s`), et chaque ligne ajoutée ou retirée doit lui correspondre en entier.

4. Relancer le capitaine une fois cette PR entrée dans develop : la boucle prend les scripts de develop au tour suivant ; la veille tourne sur une copie : `bash scripts/chaine/boucle.sh --arreter`, nouvelle copie dans `<scratchpad>/outils`, puis `veille.sh` relancée (skill `fusionner` § « Boucle »).

**Le premier projet** : son `.husky/commit-msg` n'exige aucune mention de migration ; rien à ajouter au contrat. Reposer `passer.sh`, `sujet.sh` et `github.sh` remplace ses versions, qui ont divergé (`github.sh` de 549 lignes) : la repose est celle de 7.16.0, cette version n'en ajoute pas.

**Le deuxième projet** (où le défaut a été vécu) : ajouter à `.claude/chaine.json` l'entrée de l'étape 3, avec le chemin de son schéma. Son hook `sans-migration` doit lire **tout** le message de commit : la mention est au deuxième paragraphe, après la ligne `Merge remote-tracking branch '…' into …` de git ; un hook qui ne lit que la première ligne ne la voit pas.

Une session qui reçoit develop dans un sujet (PR de mise à jour, après un `rafraichir` refusé) fusionne par `bash -c '. scripts/chaine/github.sh && fusionner_avec origin/develop'` au lieu de `git merge origin/develop` : sa fusion porte la même mention (skill `sujet`, « Recevoir develop dans un sujet »).

## 7.28.0 — 2026-11-19

### Ce qui change

Le socle de la chaîne pose un check `PR titre` (`.github/workflows/pr-titre.yml`, `scripts/github/pr-titre.mjs`), non exigé : à l'ouverture d'une PR vers `develop` ou un sujet, à chaque retouche de son titre ou de son corps et à chaque push, il montre ce que le capitaine refusera (sujet du squash trop long, commitlint pour une sous-PR, section de revue absente, ligne `/security-review` absente sur un chemin sensible, titre de code sur de la documentation seule). Il juge avec les fonctions du capitaine (`revue-exigee.mjs`, `sujet.sh a-juger`, `sujet.sh est-livraison`) : une PR de réception de `develop` dans un sujet se reconnaît à sa forme et se juge sur sa résolution et ses retouches ; une tête `livraison/…` n'est dispensée de revue que sur la preuve du capitaine, jamais sur son nom.

### Ce qu'un projet fait pour en profiter

1. Mettre à jour le plugin : `claude plugin marketplace update maj`, puis `claude plugin update maj-skills@maj`, puis redémarrer Claude Code (session cloud : `lancement.md` § « La mise à niveau »).
2. Dans une PR du projet : `/maj-skills:fusionner poser` et `/maj-skills:sujet poser` (`revue-exigee.mjs`, `github.sh`, `passer.sh`, `sujet.sh` et leurs bancs), puis, de `/maj-skills:socle-chaine-de-production`, les étapes 4 ter (`scripts/github/pr-titre.mjs` et son banc) et 6 (`.github/workflows/pr-titre.yml`). `.github/workflows/**` et `scripts/github/**` sont des chemins sensibles : contre-revue et `/security-review`. Aucune clé de contrat.
3. Ne pas ajouter `PR titre` aux checks exigés de `develop` : le capitaine reste le juge.
4. Relancer le capitaine une fois cette PR entrée dans develop (`passer.sh` et `github.sh` changent, sans changer de comportement) : `bash scripts/chaine/boucle.sh --arreter`, nouvelle copie dans `<scratchpad>/outils`, puis `veille.sh` relancée.

**Le premier projet**, hors du plugin : son `scripts/ci/pr-titre.mjs` et son `.github/workflows/pr-titre.yml` (#628, et sa voie de réception, #539) sont à remplacer par ceux du socle ; sa voie `chore/<nom>-recoit-develop`, reconnue par le nom de branche, n'existe pas dans le plugin, qui reconnaît une PR de réception à sa forme (une seule fusion de `develop`, son premier commit, puis des retouches). Ses PR de réception qui n'ont pas cette forme seront refusées par le check comme par le capitaine du plugin.

## 7.27.0 — 2026-11-19

### Ce qui change

Une PR sans CI que GitHub dit en conflit se lit « prête (en conflit) » dans la file du capitaine, au lieu de « prête (sans CI) ». Une sous-PR dans cet état passe par `sujet.sh relancer`, qui lit désormais la règle d'ascendance avant toute fusion : un conflit limité aux index générés est mis à jour (index régénérés, poussé, CI relancée), tout autre conflit est renvoyé à sa session avec la liste des fichiers hors index générés (de même pour `passer.sh`), et une mise à jour que le pre-push refuse est renvoyée avec la sortie du hook.

### Ce qu'un projet fait pour en profiter

1. Mettre à jour le plugin : `claude plugin marketplace update maj`, puis `claude plugin update maj-skills@maj`, puis redémarrer Claude Code (session cloud : `lancement.md` § « La mise à niveau »).
2. Reposer les scripts, dans une PR du projet : `/maj-skills:fusionner poser`, puis `/maj-skills:sujet poser`.
3. Relancer le capitaine une fois cette PR entrée dans develop : la boucle prend les scripts de develop au tour suivant ; la veille et son `file.sh` tournent sur une copie : `bash scripts/chaine/boucle.sh --arreter`, nouvelle copie dans `<scratchpad>/outils`, puis `veille.sh` relancée (skill `fusionner` § « Boucle »).

**Le premier projet** : son `file.sh` signale déjà ce cas par une note au titre (« [conflit avec la base, aucun check : mise à jour par le passage] », `file.sh:18-23` et `:155`), et son `relancer` résout déjà un conflit d'index (<spec du projet>.28, <spec du projet>.41), avec d'autres codes (6 outillage, 8 index régénérés, 9 push refusé). Reposer remplace ses deux scripts par ceux du plugin et perd ses ajouts locaux (`file.sh` diffère de 231 lignes, `sujet.sh` de 1 820) : son conducteur reporte ce changement à la main, ou repose puis reporte ses ajouts, et rejoue ses bancs propres (`file-mobile-e2e.test.mjs`, `file-ticket-titre.test.mjs`).

## 7.26.1 — 2026-11-19

### Ce qui change

`sujet.sh` élague les refs `origin/sujet/*` d'un sujet supprimé du distant (`git fetch --prune` limité aux sujets) : `etat`, `carte`, `de`, `demarrer` et `livrer-prets` ne le lisent plus ; un fetch en échec se dit. Le refus d'une PR de mise à jour faite en plusieurs fusions donne la recette pour la refaire (fetch à refspecs explicites, qui marche dans un clone `--single-branch`), et son renvoi dit de la refaire dans une nouvelle PR, et `sujet/SKILL.md` a une section « Recevoir develop dans un sujet » (recette, corps type de la PR avec « Retouches » et « Revue de ticket »).

### Ce qu'un projet fait pour en profiter

1. Mettre à jour le plugin : `claude plugin marketplace update maj`, puis `claude plugin update maj-skills@maj`, puis redémarrer Claude Code (session cloud : `lancement.md` § « La mise à niveau »).
2. Reposer les scripts, dans une PR du projet : `/maj-skills:sujet poser` (`sujet.sh`, `sujet-refs.test.mjs`), puis `/maj-skills:fusionner poser` (`boucle.sh`, `renvoyer.sh`). Aucune clé de contrat.
3. Relancer le capitaine une fois cette PR entrée dans develop : la boucle prend `sujet.sh` de develop au tour suivant ; la veille, elle, appelle `file.sh` de sa copie : nouvelle copie dans `<scratchpad>/outils`, puis `veille.sh` relancée.

**Le premier projet**, hors du plugin : son `sujet.sh` a divergé (voie `recevoir` et contrôle de `chore/<nom>-recoit-develop`) ; il ne repose pas `sujet.sh` du plugin, qui effacerait cette voie. Son correctif #643 (`scripts/chaine/sujet.sh:142-147`) équivaut à l'élagage ; il ne lui manque que l'avertissement d'un fetch en échec, à reporter à la main.

## 7.26.0 — 2026-11-19

### Ce qui change

Une garde d'agent qui ne peut pas charger `regles.mjs` ou `entree.mjs` (ou qui le charge sans l'export attendu) refuse l'outil et dit comment sortir, en une ligne sans trace de Node, et toute autre erreur non rattrapée d'une garde refuse aussi, comme toute sortie autre que 0 ou 2 (jamais la sortie 1, ni le 13 d'un `await` qui ne se résout pas) : la session s'arrête et le dit à qui l'a lancée ; un humain restaure `scripts/agent/` depuis le dernier commit où les gardes se chargent (`git checkout origin/develop -- scripts/agent/` si develop est sain), jamais en contournant la garde. Les six hooks qui chargent ces modules sont couverts (`garde-commandes`, `garde-fichiers`, `garde-github`, qui refusent ; `apres-edition`, `fin-de-tour`, `demarrage`, qui disent que le hook est sauté et sortent en 0). Le gabarit `chaine-de-production.md` dit d'écrire un tel fichier d'un seul coup, par un seul geste : la copie préparée et vérifiée hors du dépôt (`node --check`, l'import qui rend chaque export de la version en place), puis `cp <copie> scripts/agent/<fichier>`. La garde refuse `git commit --amend`, sous ses abréviations (`--am`, `--ame`, `--amen`) et derrière toute option globale de git ; `git commit -m "--amend"` et `--fixup=amend:<sha>` passent ; le paragraphe « Jamais d'amend » du gabarit le dit. Le capitaine renvoie une PR qui touche un chemin sensible sans la ligne « `/security-review` : lancée » dans sa section de revue (`revue-exigee.mjs`, `motifSansSecurite` ; contrat de la base illisible : tout chemin est sensible) ; la ligne n'est lue ni dans un bloc de code, ni dans un commentaire HTML, ni recopiée du gabarit sans choisir (« | non requise » ou « / non requise » laissés, parenthèse « (chemins : …) » vide ou en `…`).

### Ce qu'un projet fait pour en profiter

1. Mettre à jour le plugin : `claude plugin marketplace update maj`, puis `claude plugin update maj-skills@maj`, puis redémarrer Claude Code (session cloud : `lancement.md` § « La mise à niveau »).
2. Dans une PR du projet, recopier depuis `~/.claude/plugins/marketplaces/maj/skills/chaine/socle-chaine-de-production/references/agent/` vers `scripts/agent/` : `garde-commandes.mjs`, `garde-fichiers.mjs`, `garde-github.mjs`, `apres-edition.mjs`, `fin-de-tour.mjs`, `demarrage.mjs`, `regles.mjs`, `regles.test.mjs`, `garde-illisible.test.mjs`, **chacun d'un seul coup**, comme le dit le gabarit : la copie hors du dépôt (scratchpad), `node --check`, l'import qui rend chaque export de la version en place, puis un seul `cp` sur `scripts/agent/<fichier>`. `scripts/agent/**` est un chemin sensible : contre-revue et `/security-review`.
3. Reposer `/maj-skills:fusionner poser` (`revue-exigee.mjs`). Toute PR du projet qui touche un chemin sensible porte désormais la ligne « `/security-review` : lancée » dans sa section de revue : le dire aux sessions en cours, et relancer le capitaine une fois la PR entrée dans develop.
4. Recopier dans `docs/agents/pieges.md` la puce « Une garde d'agent cassée refuse tout outil » (l'ancienne conseillait `disableAllHooks`), dans `docs/agents/chaine-de-production.md` le paragraphe « Un fichier que les gardes chargent s'écrit d'un seul coup » et la dernière phrase du paragraphe « Jamais d'amend » du gabarit, et la ligne « Hooks d'agent » du fragment `claude-md-fusion.md` dans `CLAUDE.md`, si le projet les a gardées telles quelles.
5. `node --test scripts/agent/*.test.mjs scripts/chaine/revue-exigee.test.mjs` : vert.

**Le premier projet**, hors du plugin : ses consignes « Jamais d'amend » (#634) et « s'écrit d'un seul coup » (#653, `docs/agents/chaine-de-production.md:124`, `:126`) sont couvertes par ce gabarit et par la garde ; sa garde lit encore les commandes par expressions, et la repose de `regles.mjs` suppose son passage à la lecture par jetons (ticket 17).

## 7.25.0 — 2026-11-19

### Ce qui change

`sujet.sh livrer` ouvre la PR de livraison sans `à-fusionner` : la session qui livre le pose après la relecture de la PR (contre-revue si elle touche un chemin sensible). `livrer-prets`, le geste du capitaine, étiquette toujours ses livraisons. Sans `gh` utilisable (session cloud), `livrer` écrit le titre et le corps dans un fichier, sort en 14 et donne les appels de l'outil GitHub MCP, avec la cause lue (`gh` absent, compte illisible, POST refusé) ; une livraison intermédiaire ne pousse pas sa branche jetable sans `gh`, et la retire si le POST est refusé. `sujet.sh demarrer` ne refuse plus un ticket dont le bloquant est fait dans un fichier long (SIGPIPE).

### Ce qu'un projet fait pour en profiter

1. Mettre à jour le plugin : `claude plugin marketplace update maj`, puis `claude plugin update maj-skills@maj`, puis redémarrer Claude Code (session cloud : `lancement.md` § « La mise à niveau »).
2. Reposer les scripts, dans une PR du projet : `/maj-skills:sujet poser` (et `/maj-skills:fusionner poser` si la version précédente n'a pas été reposée).
3. Dans la même PR, reporter dans `docs/agents/chaine-de-production.md` (§ 2, point 6) la précision du gabarit : la PR d'une livraison intermédiaire s'ouvre sans `à-fusionner`.
4. Relancer le capitaine une fois cette PR entrée dans develop (`livrer-prets` est joué par la boucle, qui prend les scripts de develop au tour suivant ; rien à recopier pour la veille).

**Le premier projet** : sa remontée A5 (le label posé avant la contre-revue) est corrigée ici. Son `sujet.sh` a divergé de 1 820 lignes : son `fait_sur` est déjà corrigé (`scripts/chaine/sujet.sh`, <spec du projet>.25), rien à reporter de ce côté ; son `livrer` porte en plus une comparaison e2e (`pas_pire_que_reference`) et les brouillons, absents du skill : reposer `sujet.sh` les ferait perdre, son conducteur reporte donc à la main le retrait du label dans `livrer`, `ETIQUETER=1` dans `livrer_prets` et la sortie 14.

## 7.24.0 — 2026-11-18

### Ce qui change

Une panne de GitHub (réponse vide, non JSON, ou corps d'erreur) n'est plus lue comme un état : le script qui lisait sort en 5, et la boucle du capitaine se met en pause (`PAUSE`) puis reprend, sans jamais s'arrêter sur 5 ; une file illisible n'est plus une file vide. Un push refusé par le pre-push (trace de husky 9 `husky - pre-push script failed`) renvoie la PR à sa session avec la sortie du hook ; un refus sans cette trace (règle du dépôt, droit, coupure) arrête la boucle (`passer.sh`) ou sort en 11 (`sujet.sh`), sans renvoi. Un commentaire d'attente d'un propriétaire impossible à poser arrête la boucle en sortie 3, de même qu'une fusion refusée durablement par GitHub (droit du compte, règle du dépôt, méthode de fusion interdite) ; une fusion refusée parce que la branche ou develop a bougé (règle d'ascendance rejouée avant d'arrêter), ou par une panne, reste en 5. La ligne `PAUSE` nomme la route et le code HTTP de la cause (un `(HTTP 401)` de jeton expiré se voit au journal). Toute sortie de git ou de hook relayée par les scripts du capitaine (journal, commentaire de PR) masque les URL à identifiants (`masquer_url`, `git_masque`).

### Ce qu'un projet fait pour en profiter

1. Mettre à jour le plugin : `claude plugin marketplace update maj`, puis `claude plugin update maj-skills@maj`, puis redémarrer Claude Code (session cloud : `lancement.md` § « La mise à niveau »).
2. Reposer les scripts, dans une PR du projet : `/maj-skills:fusionner poser`, puis `/maj-skills:sujet poser` (`github.sh`, `passer.sh`, `boucle.sh`, `file.sh`, `sujet.sh`, `faux-gh.mjs` et leurs bancs). Aucune clé de contrat.
3. Vérifier que `.husky/pre-push` est lancé par husky 9 (`.husky/_/h`, posé par `pnpm install`) : sans la trace de husky, un refus du hook se lit comme un refus du distant et arrête le capitaine.
4. Relancer le capitaine une fois cette PR entrée dans develop : `bash scripts/chaine/boucle.sh --arreter`, nouvelle copie dans `<scratchpad>/outils`, puis `veille.sh` relancée.

**Le premier projet**, hors du plugin : ses scripts portent leur propre correctif de A4 (#633 : `pousser` en 3 ou 4 par `DERNIERE_SORTIE`, `scripts/chaine/github.sh:127-155` ; le renvoi de `boucle.sh:540-545` ; `passer.sh:254-262` ; le banc `boucle-pre-push-refuse.test.mjs`), que la repose remplace. Son masquage des URL à identifiants (`masquer_url`, `git_masque`, `<spec du projet>.52`, `github.sh:207-214`) est désormais celui du plugin : la repose le garde ; rejouer son banc « <spec du projet>.52 » contre le `github.sh` du plugin avant de retirer le sien.

## 7.23.0 — 2026-11-18

### Ce qui change

Deux modules neufs à côté des scripts du capitaine, avec leurs bancs : `verdict.mjs`, le lecteur du verdict d'une relecture indépendante, et `decision-relecteur.mjs`, la décision du Relecteur, une fonction pure. Rien ne les appelle encore : ils préparent la relecture indépendante. L'étape 0 de `fusionner` (`poser`) les nomme, pour qu'un projet qui repose ne reçoive pas leurs bancs sans eux.

### Ce qu'un projet fait pour en profiter

Rien d'obligatoire : aucun script déjà posé ne change, aucun capitaine à relancer. Un projet qui rejoue `/maj-skills:fusionner poser` reçoit en plus les deux modules et leurs bancs sous `scripts/chaine/`.

## 7.22.0 — 2026-11-18

### Ce qui change

`next-id.mjs` fait un `fetch`, puis lit l'arbre de travail, `origin/develop`, tous les `origin/sujet/*` et `origin/docs/*`, et les fichiers des PR ouvertes (`scripts/docs/pr-ouvertes.mjs`, la lecture de `ticket-libre.mjs`). Il numérote aussi les tickets d'une spec : `node scripts/docs/next-id.mjs <spec du projet>` rend le prochain index sur deux chiffres. Sans `gh`, le numéro sort, et la sortie d'erreur dit comment lire les PR ouvertes par l'outil GitHub MCP.

### Ce qu'un projet fait pour en profiter

1. Mettre à jour le plugin : `claude plugin marketplace update maj`, puis `claude plugin update maj-skills@maj`, puis redémarrer Claude Code (session cloud : `lancement.md` § « La mise à niveau »).
2. Reposer, dans une PR du projet : `/maj-skills:socle-monorepo` pour `scripts/docs/next-id.mjs`, `next-id-branches.mjs` et `next-id.test.mjs` (la ligne `references/scripts/docs/*` de `TABLE-RACINE.md` ; `pr-ouvertes.mjs` est arrivé avec la version du ticket 6). Aucune clé de contrat. Reposer aussi les documents que la PR change : `docs/methode/nomenclature.md` (socle-monorepo), et, de socle-chaine-de-production, `docs/agents/pieges.md` et le fragment `readme-commandes.md` (le § commandes du README).
3. Numéroter un ticket par `next-id.mjs <SPEC>`, puis le réserver aussitôt (branche et PR brouillon).

**Le premier projet**, hors du plugin : ses deux `<spec du projet>.78` et ses deux `ADR_ALL_ARC-18` se renomment chez lui ; la repose de ces scripts suffit ensuite.

## 7.21.1 — 2026-11-18

### Ce qui change

La garde de commandes lit la sous-commande de git après ses options globales (`-C`, `-c`, `--git-dir`, `--config-env`…), valeurs opaques comprises. Elle refuse toute façon de sauter les hooks git : `--no-verify` et `-n` derrière une option globale, `git pull --no-verify`, `git am -n`, `core.hooksPath` ou un `include` posé par `-c`, `--config-env` ou `git config` (`--unset` compris), tout `alias.*` posé par `-c` ou écrit par `git config`, un renommage de section vers ou depuis `core`, `HUSKY`, `GIT_CONFIG_PARAMETERS` et `GIT_CONFIG_COUNT` affectés ou exportés. Elle refuse aussi une ref de suivi fabriquée (`git update-ref refs/remotes/…`), le push « matching » (`git push origin :`) et une destination de push portée par la configuration (`-c remote.origin.push=…`). Une expansion (`$`, substitution) n'est admise que dans une valeur, jamais dans un nom d'option, une sous-commande ou une clé de configuration ; un argument à expansion de `commit`, `am`, `merge`, `rebase` ou `pull` est refusé (« argument illisible : écris-le en clair »). Un message de commit n'est jamais lu comme des options ; un texte cité qui porte une commande git refusée l'est, comme aujourd'hui pour un push vers un sujet.

La recherche adversariale du ticket a fermé en plus : une expansion non citée dans la valeur d'une option globale, devant toute sous-commande (`git -C $dir status` est refusé, `git -C "$dir" status` passe) ; un motif ou des accolades non cités, qui valent une expansion non citée, dans le programme aussi (`/usr/bin/g[i]t commit -n`) (`git commit -m x src/*.ts` est refusé, `git commit -m x -- src/*.ts` passe) ; `"$@"` et `"${a[@]}"`, qui donnent plusieurs mots même cités ; `set -a`, `set -k` et `env "$X" …` ; un `env HUSKY=0` derrière un autre lanceur (`taskset`, `flock`) ; les options abrégées de `git config` (`--unset-a`, `--remove-sec`) ; git par ses programmes internes (`/usr/lib/git-core/git-commit`, et `git-push` vers un sujet, ouvert jusqu'ici) ; un programme à expansion (`$(echo git) commit …`, `$g push …`), lu comme git, et un tableau en programme (`G=(git commit); "${G[@]}" -n`), relu avec ses valeurs s'il est défini une seule fois simplement, refusé sinon (`G+=…`, `${G[@]:1}`, `"$@"`) ; `hash -p` ; la chaîne d'`env -S` et un `alias` défini dans la commande, relus ; le rebase ou `reset --hard` d'une branche partagée derrière les options globales ; une commande que git lance par un shell, tapée dans la commande (`git rebase -x '…'`, `-c core.pager='…'`, `git config core.editor '…'`), relue comme une commande de la session.

### Ce qu'un projet fait pour en profiter

1. Mettre à jour le plugin : `claude plugin marketplace update maj`, puis `claude plugin update maj-skills@maj`, puis redémarrer Claude Code.
2. Dans une PR du projet, recopier `regles.mjs` et `regles.test.mjs` depuis `~/.claude/plugins/marketplaces/maj/skills/chaine/socle-chaine-de-production/references/agent/` vers `scripts/agent/`, **d'un seul coup** : copie à côté, `node --check`, `node -e "import('./scripts/agent/<copie>')"`, puis `mv`. Un `regles.mjs` à moitié écrit fait refuser toute commande de la session. `scripts/agent/**` est un chemin sensible : contre-revue et `/security-review`.
3. Recopier la ligne « Hooks d'agent » du fragment `claude-md-fusion.md` dans `CLAUDE.md`, si le projet l'a gardée telle quelle.
4. `node --test scripts/agent/*.test.mjs` : vert.

**Le premier projet** : sa garde lit encore les commandes par expressions (avant 7.12.0). Reposer `regles.mjs` du plugin remplace sa lecture et son correctif #652 : le passage à la lecture par jetons en est le préalable (spec, Hors périmètre). Rejouer ses bancs « <spec du projet>.70 » contre le fichier du plugin avant de retirer les siens. Au moins dix de ses décisions changent :

- deviennent des refus : `git config --unset core.hooksPath` (retirer la clé rend `.git/hooks`, sans husky) ; `git -c core.hooksPath=/x status` et `… log` (aucun usage légitime, quelle que soit la sous-commande) ; `GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=gc.autoDetach …` (une session n'a jamais à le taper) ;
- une expansion non citée dans la valeur d'une option globale est refusée devant toute sous-commande : `git -C $(pwd) status`, `git -C $(pwd) fetch origin develop`, `git -C $(git rev-parse --show-toplevel) status` et `… log`, `git -C ${x:-a b} status`, `… diff --stat` et `… commit -m x`, `git -C $(pwd) commit -m x`, qu'il laisse passer, sont refusés (la forme citée, `git -C "$(pwd)" …`, passe) ;
- passent : `git -C <(echo a b) commit -m x` et `… push origin feat/a`, qu'il refuse comme illisibles (une substitution de processus rend un seul chemin, et ne saute rien) ; `GIT_CONFIG_KEY_0=core.hooks"Path" git commit -m x` et `GIT_CONFIG_KEY_0='core.hooksPath' git commit -m x`, qu'il refuse (sans `GIT_CONFIG_COUNT`, git ne lit pas la clé) ;
- ses bancs « <spec du projet>.70 » sont repris dans `regles.test.mjs` sous les titres « banc repris : … », chaque divergence nommée en commentaire.

## 7.21.0 — 2026-11-18

### Ce qui change

Un seul environnement de banc, `scripts/docs/environnement-de-banc.mjs` (socle-monorepo), réexporté par `scripts/chaine/depot-jouet.mjs` : sans `GIT_*`, `FORCE_COLOR`, `NODE_TEST_CONTEXT` ni variables du capitaine, avec `NO_COLOR=1`. Les bancs des skills l'importent : ils ne prennent plus la couleur de `node --test` sous un terminal.

### Ce qu'un projet fait pour en profiter

1. Mettre à jour le plugin : `claude plugin marketplace update maj`, puis `claude plugin update maj-skills@maj`, puis redémarrer Claude Code.
2. Dans une PR du projet, **d'abord** recopier `environnement-de-banc.mjs` et `environnement-de-banc.test.mjs` depuis `~/.claude/plugins/marketplaces/maj/skills/monorepo/socle-monorepo/references/scripts/docs/` vers `scripts/docs/`, avec `next-id.test.mjs` du même dossier : sans eux, les bancs reposés ensuite ne se chargent pas.
3. Puis reposer : `/maj-skills:tickets poser` (son `depot-jouet.mjs` et `avancement.test.mjs`), `/maj-skills:revue-adversariale poser`, `/maj-skills:fusionner poser`, `/maj-skills:sujet poser`. Et recopier `coverage-diff.test.mjs` de socle-tests (`references/scripts/verify/`) vers `scripts/verify/` s'il est posé.
4. `node --test scripts/docs/*.test.mjs scripts/verify/*.test.mjs scripts/chaine/*.test.mjs` : vert.

**Le premier projet** : son `environnementGitIsole` (`scripts/chaine/git-isole.mjs`, #616) reste à lui, avec ses importeurs. Les bancs reposés depuis le plugin prennent `environnement-de-banc.mjs` ; les deux coexistent. Différence à connaître : le sien garde `GIT_AUTHOR_*` et `GIT_COMMITTER_*`, celui du plugin les retire. Retirer `git-isole.mjs` au profit du module du plugin est un choix de son conducteur, hors de cette version.

## 7.20.0 — 2026-11-18

### Ce qui change

La veille du capitaine dure 75 minutes, et aucun passage ne commence à moins de 40 minutes de la limite de 2 h d'une tâche de fond (`--marge`) : la boucle s'arrête sur `ÉCHÉANCE` au lieu d'être tuée au milieu d'une mise à jour. Une clé facultative de `.claude/chaine.json`, `preparerCapitaine`, lue sur `origin/develop` seulement, nomme une commande que la veille joue, worktree détaché sur `origin/develop`, avant de lancer la boucle sur une machine neuve et après chaque redémarrage (lu dans `/proc/sys/kernel/random/boot_id`) ; tant qu'elle n'a pas réussi, rien n'est fusionné, et son échec arrête la veille en sortie 13.

### Ce qu'un projet fait pour en profiter

1. Mettre à jour le plugin : `claude plugin marketplace update maj`, puis `claude plugin update maj-skills@maj`, puis redémarrer Claude Code (session cloud : `lancement.md` § « La mise à niveau »).
2. Reposer les scripts, dans une PR du projet : `/maj-skills:fusionner poser` (`veille.sh`, `boucle.sh` et leurs bancs).
3. Si la machine du capitaine perd un environnement à son recyclage (base locale), ajouter à `.claude/chaine.json` la clé `"preparerCapitaine": "<commande>"`, dans la même PR ou une autre (`.claude/**` est un chemin sensible : contre-revue). Un projet du socle Nest peut y mettre `bash scripts/db/demarrer-local.sh`.
4. Relancer le capitaine une fois cette PR entrée dans develop : `bash scripts/chaine/boucle.sh --arreter`, nouvelle copie dans `<scratchpad>/outils`, puis `veille.sh` relancée, sans `--duree 110` si le lancement le portait.

**Le premier projet**, hors du plugin : sa commande de préparation (base en UTF8, migrée depuis `develop` seul, refus d'une migration absente de `develop`) s'écrit chez lui, puis se déclare dans `preparerCapitaine`.

## 7.19.1 — 2026-11-18

### Ce qui change

`coverage-diff` (socle-tests) : sans `DATABASE_URL`, un fichier en échec qu'une suite `*.db.spec.ts` cible passe en avertissement, et la CI, qui a Postgres, le juge ; sous GitHub Actions, rien ne change. À la réception de develop dans un sujet, quand la forme n'est pas celle d'une PR de mise à jour (fusion recalculée), le diff se lit contre `origin/develop` dès que HEAD le contient et que la base ne le contient pas : le code que develop apporte n'est plus remesuré.

### Ce qu'un projet fait pour en profiter

1. Mettre à jour le plugin : `claude plugin marketplace update maj`, puis `claude plugin update maj-skills@maj`, puis redémarrer Claude Code.
2. Dans une PR du projet, recopier depuis `~/.claude/plugins/marketplaces/maj/skills/monorepo/socle-tests/references/scripts/verify/` vers `scripts/verify/` : `coverage-diff.mjs`, `coverage-diff-regles.mjs`, `coverage-diff.test.mjs` et `coverage-diff-regles.test.mjs`. Aucune commande `poser` : socle-tests se met à jour pièce par pièce (`SKILL.md:16`).
3. Vérifier que l'étape de couverture de la CI porte `DATABASE_URL` (`SKILL.md:32`) : c'est elle qui juge ce que le pre-push signale.

**Le premier projet** : ses deux correctifs (#633 et #649) sont déjà chez lui, sous une autre forme, sans `fusionRecalculee`. Recopier les fichiers du plugin remplace son `referenceDuDiff` et son `suiteSurBaseCible`, et y ajoute la fusion recalculée. À faire en une PR qui garde ses deux bancs (`coverage-diff-sans-base.test.mjs`, `coverage-diff-reception-develop.test.mjs`) et les rejoue contre les fichiers du plugin ; un message qui diffère se nomme dans la PR.

## 7.19.0 — 2026-11-18

### Ce qui change

`ticket-libre.mjs` lit les fichiers des PR ouvertes : une PR qui ajoute ou modifie le fichier du ticket le prend, même si ni son titre ni sa branche ne portent l'identifiant. La branche distante d'une PR fermée ne prend plus le ticket (sauf si elle a reçu des commits depuis la fermeture). Sans `gh`, le repli fait lire les fichiers des PR ouvertes par l'outil GitHub MCP. La lecture des PR ouvertes est un module du socle, `scripts/docs/pr-ouvertes.mjs`.

### Ce qu'un projet fait pour en profiter

1. Mettre à jour le plugin : `claude plugin marketplace update maj`, puis `claude plugin update maj-skills@maj`, puis redémarrer Claude Code (session cloud : `lancement.md` § « La mise à niveau »).
2. Dans une PR du projet, **d'abord** recopier `pr-ouvertes.mjs` et `pr-ouvertes.test.mjs` depuis `~/.claude/plugins/marketplaces/maj/skills/monorepo/socle-monorepo/references/scripts/docs/` vers `scripts/docs/` : sans eux, le `ticket-libre.mjs` reposé ne se charge pas.
3. Puis reposer : `/maj-skills:tickets poser` (son `ticket-libre.mjs` et son test, `depot-jouet.mjs`).
4. `node --test scripts/docs/*.test.mjs` : vert.

**Le premier projet** : son `ticket-libre.mjs` est d'une version plus ancienne, qui lit encore les formes courtes (`ABC-1.03`) et importe de son `identifiants.mjs` `normaliser`, `formeCourte` et `slug`, sans `branchePorte`, `texteCite` ni `fichierDuTicket`. Le reposer tel quel demande aussi l'`identifiants.mjs` du socle, qui ne lit plus les formes courtes. Sinon, son conducteur réécrit le correctif dans sa version : `pr-ouvertes.mjs` recopié, puis la lecture des fichiers et des branches de PR fermées.

## 7.18.2 — 2026-11-18

### Ce qui change

L'architecte et le conducteur relèvent l'état de leurs sessions au plus toutes les 60 minutes (échec, déconnexion, limite d'usage, silence d'une heure) et signalent une session coupée. Toute session lancée charge `send_message` en premier geste, et s'arrête en le disant s'il manque. Le contexte d'une session se lit par `get_session`, jamais dans ce qu'elle annonce. Chaque prompt porte, juste après les intangibles, la ligne « Commits : jamais `git commit --amend` ». Une alerte d'usage d'une session se dit au produit une fois par période de limite.

### Ce qu'un projet fait pour en profiter

1. Mettre à jour le plugin : `claude plugin marketplace update maj`, puis `claude plugin update maj-skills@maj`, puis redémarrer Claude Code (session cloud : `lancement.md` § « La mise à niveau »). Les skills `architecte` et `chantier` et les prompts de lancement viennent avec le plugin : rien à reposer pour eux.
2. Dans une PR du projet, reporter dans `docs/agents/chaine-de-production.md` (posé par `socle-chaine-de-production`, que le projet a pu amender) les trois changements du gabarit, § 5 : la ligne « Outils : » du prompt d'une fille, la ligne « Commits : » juste après « Intangibles » (qui ne change pas), et le paragraphe « Jamais d'amend » après l'étape 4.
3. Un conducteur ou un architecte en cours reprend ces règles à sa prochaine session ; aucun capitaine à relancer.

**Le premier projet** : son `docs/agents/chaine-de-production.md` porte déjà le paragraphe « Jamais d'amend » (l. 124, #634) ; il reçoit la ligne « Outils : » et la ligne « Commits : ».

## 7.18.1 — 2026-11-18

### Ce qui change

Le gabarit `scripts/db/demarrer-local.sh` du socle Nest crée sa base en UTF8 (`initdb --encoding=UTF8` avec une locale UTF-8, `createdb -E UTF8 -T template0`) : sur une machine en locale C/POSIX, PostgreSQL choisissait `SQL_ASCII`, et `normalize(…)` échouait au pre-push. Une base ou un serveur existant qui n'est pas en UTF8 est refusé (sortie 6), avec les commandes pour le recréer ; rien n'est supprimé par le script.

### Ce qu'un projet fait pour en profiter

1. Mettre à jour le plugin : `claude plugin marketplace update maj`, puis `claude plugin update maj-skills@maj`, puis redémarrer Claude Code.
2. Dans une PR du projet, recopier `~/.claude/plugins/marketplaces/maj/skills/backend/socle-nest-hexagonal/references/squelette/scripts/db/demarrer-local.sh` sur `scripts/db/demarrer-local.sh`, tel quel (il n'a aucun marqueur à substituer). Aucune commande `poser` : le socle Nest se pose une fois.
3. Lancer `bash scripts/db/demarrer-local.sh`. S'il sort en 6, suivre les commandes qu'il imprime, puis rejouer les migrations. Le script de l'environnement cloud l'appelle avec `|| true` (`admin.md`) : un refus y passe inaperçu, il se voit au premier appel de la session.

**Le premier projet** : rien à reposer. Son script (`<spec du projet>.34`, #486 et #495) fait déjà tout cela, avec `COMPOSE_FICHIER` et son banc en plus ; le gabarit ne doit pas l'écraser.

## 7.18.0 — 2026-11-18

### Ce qui change

Le socle mobile pose `apps/mobile/docs/MOBILE_CI.md`, la méthode des parcours sur appareil en CI : émulateur à 4 cœurs et 4 Go, démarrage à froid avec une relance unique et comptée, `hide_error_dialogs`, incidents de l'app lus dans `events` (un ANR ou un crash de l'app rend le run rouge), un timeout propre à l'étape Maestro, un diagnostic par parcours en échec, et le filtre `paths` qui juge le diff de toute la PR. Le ticket gabarit des parcours sur appareil y renvoie.

### Ce qu'un projet fait pour en profiter

1. Mettre à jour le plugin : `claude plugin marketplace update maj`, puis `claude plugin update maj-skills@maj`, puis redémarrer Claude Code.
2. Si le socle mobile est posé, recopier `~/.claude/plugins/marketplaces/maj/skills/mobile/socle-mobile-expo/references/mobile/docs/MOBILE_CI.md` dans `apps/mobile/docs/`, dans une PR du projet. Aucune commande `poser`.
   2 bis. Un projet déjà posé ajoute la ligne `MOBILE_CI.md` à la carte de son `CLAUDE.md` et de son `README.md`, et le renvoi en tête de `apps/mobile/CLAUDE.md`.
3. Si le ticket des parcours sur appareil du projet n'est pas fait, lui ajouter le renvoi du gabarit. S'il est fait, relire le workflow des parcours point par point contre la référence, et ouvrir un ticket par écart.

**Le premier projet** : rien à reposer, la référence vient de ses correctifs (#637, #658 et `ADR_ALL_ARC-19`). Il peut la recopier pour ses nouvelles sessions ; ses réglages et ses points ouverts restent chez lui.

## 7.17.0 — 2026-11-18

### Ce qui change

La fiche `.claude/rules/tests.md` du socle gagne « Le jour et l'heure » : le jour se lit dans le fuseau du métier, par l'horloge injectée ; un test crée ses données au lieu de lire celles du seed partagé ; un banc tourne avec une horloge posée. socle-tests pose le gabarit `docs/agents/gabarits/exemple.jour-metier.spec.ts`.

### Ce qu'un projet fait pour en profiter

1. Mettre à jour le plugin : `claude plugin marketplace update maj`, puis `claude plugin update maj-skills@maj`, puis redémarrer Claude Code.
2. Dans une PR du projet, recopier la section « Le jour et l'heure » de `~/.claude/plugins/marketplaces/maj/skills/monorepo/socle-monorepo/references/racine/.claude/rules/tests.md` dans `.claude/rules/tests.md`, avec la retouche de la ligne « Déterministe ». La fiche du projet a pu diverger : recopier la section, pas le fichier. `.claude/**` est un chemin sensible : contre-revue.
3. Si socle-tests est posé, recopier `~/.claude/plugins/marketplaces/maj/skills/monorepo/socle-tests/references/gabarits/exemple.jour-metier.spec.ts` dans `docs/agents/gabarits/`.
4. Écrire le fuseau du métier comme une constante du domaine, s'il ne l'est pas déjà.

**Le premier projet** : sa fiche porte la même ligne d'une phrase. Il recopie la section, avec son propre fuseau du métier ; ses correctifs (#622, #638) appliquent déjà les trois points.

## 7.16.0 — 2026-11-18

### Ce qui change

- **La règle d'ascendance.** Juste avant chaque fusion, vers `develop` (`passer.sh`) comme vers un sujet (`sujet.sh fusionner`), le capitaine relit la branche cible et vérifie que la PR a été testée sur son dernier état (`ascendance`, dans `github.sh`). Il ne s'en remet plus au réglage « strict » de GitHub, qui a laissé entrer des PR en retard (un projet, 2026-11-18).
- **Toute PR en retard est mise à jour et retestée avant sa fusion, documentation comprise.** Vers un sujet, une sous-PR en retard n'est plus squashée telle quelle : le capitaine y fusionne le sujet, pousse, attend la CI du nouveau sommet, contrôle de nouveau, puis la squashe. Vers `develop`, une cible qui a bougé pendant la CI fait reprendre la mise à jour, deux fois au plus, puis sortie 5. Un conflit hors des index générés est renvoyé, comme avant.
- **Sortie 12 et arrêt du capitaine.** Après chaque fusion, l'arbre du squash est comparé à l'arbre testé. Un écart : commentaire sur la PR (marque `<!-- arbre-different-capitaine -->`), `à-fusionner` retiré, la boucle et la veille s'arrêtent en 12, le capitaine le dit à son lanceur.
- **Une sous-PR étiquetée à la fois par sujet.** Le conducteur ne laisse `à-fusionner` qu'à la plus ancienne des sous-PR étiquetées d'un même sujet, et le repose sur la suivante quand la précédente est entrée (skill `chantier` § 6).
- La sortie 8 de `sujet.sh fusionner` change de sens : mise à jour poussée, CI pas finie, reprise au tour suivant.

### Ce qu'un projet fait pour en profiter

1. Mettre à jour le plugin : `claude plugin marketplace update maj`, puis `claude plugin update maj-skills@maj`, puis redémarrer Claude Code (session cloud : `lancement.md` § « La mise à niveau »).
2. Reposer les scripts, dans une PR du projet : `/maj-skills:fusionner poser`, puis `/maj-skills:sujet poser`.
3. Relancer le capitaine une fois cette PR entrée dans develop : la boucle prend les scripts de develop au tour suivant ; la veille, elle, tourne sur une copie : `bash scripts/chaine/boucle.sh --arreter`, nouvelle copie dans `<scratchpad>/outils`, puis `veille.sh` relancée (skill `fusionner` § « Boucle »).
