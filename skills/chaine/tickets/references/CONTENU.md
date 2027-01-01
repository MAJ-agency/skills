# Ce que contient le skill tickets, et pourquoi

## Ce que le skill exige : `scripts/docs/identifiants.mjs`, `next-id.mjs`, `next-id-branches.mjs`, `pr-ouvertes.mjs`

La grammaire `<TYPE>_<CTX>_<TRI>-<n>` en un seul module, la numérotation et la lecture des PR ouvertes, posées par `socle-monorepo` (son `references/CONTENU.md`) : les gates de la racine et de `socle-tests` la lisent aussi, sans dépendre de ce skill. Tous les scripts ci-dessous l'importent (`./identifiants.mjs`, `../docs/identifiants.mjs`) ; aucun n'écrit la grammaire de son côté.

## `ticket-libre.mjs`

Trois sources croisées avant de commencer : la ligne `Status:` sur `develop` et sur chaque sujet (et tout autre fichier de ticket du même numéro, sur develop, un sujet ou l'arbre de travail : un ticket créé sur un sujet et pas encore livré prend son numéro), les branches distantes qui portent le slug, les PR ouvertes. Une PR ouverte prend le ticket par son titre, sa branche **ou ses fichiers** : `SPEC_ALL_XYZ-1.45` a été pris deux fois, la PR de la première session ajoutait le fichier du ticket sans citer l'identifiant (`pr-ouvertes.mjs`, `pulls/<n>/files` en REST). Une branche dont la seule PR est fermée ne prend plus le ticket : abandonner, c'est fermer la PR, mais une session cloud ne peut pas supprimer la branche. Une branche sans PR compte (réservation avant la PR brouillon), et une branche dont la tête n'est plus celle de sa PR fermée aussi. Sans `gh` authentifié (session cloud), il ne conclut pas et donne les recherches MCP à faire : un « libre » faux coûte un ticket codé deux fois.

## `vagues.mjs`

Les vagues d'un chantier d'après les tickets : bloquants faits, fichiers chauds disjoints, au plus N. Il propose, le conducteur décide : trois sous-PR d'une même vague sont revenues en conflit sur un fichier chaud commun quand les vagues se faisaient à la main.

## `renvois.mjs`

Les renvois faux d'un ticket ou d'une spec (un fichier absent, une fonction citée à des lignes où elle n'est plus, un ticket `.23` qui n'existe pas) sont une cause fréquente de refus en relecture, sous `K4` (« Référence morte »), et chaque tour de relecture coûte une session Opus. Le produit a décidé (P-17) qu'un script les trouve avant la relecture : la session auteur le joue avant le dernier push et corrige ses renvois. Le script retire la part mécanique de `K4` sans la remplacer : ce qu'il ne lit pas (le contenu d'une ligne citée, les commandes, les sections), l'axe Tickets le juge toujours. Il cherche les identifiants avec sa propre fonction, `chercherIdentifiant`, pour qu'aucun projet n'ait à reposer `contexte-ticket.mjs` (skill `revue-de-ticket`) ; un banc du plugin, `scripts/renvois-et-contexte.test.mjs`, tient les deux recherches égales, type par type.

## `avancement.mjs`, `avancement-regles.mjs`

Le tableau d'avancement en une commande : le produit demandait « en % ? » cinq fois par jour, chaque réponse coûtant un tour du conducteur sur un gros contexte.

## `couts.mjs`, `couts-regles.mjs`, `migrer-couts.mjs`

Le coût de chaque session, dans un fichier par chantier et par programme sous `docs/couts/` (spec `docs/issues/couts-dossier/`). `couts-regles.mjs` porte la forme d'un fichier, lue par l'index, par le gate et par la reprise. `couts.mjs` génère l'index ; il ne demande à git que `docs/couts/`, parce que la liste entière de `docs/` dépasse 1 Mio dans un dépôt réel et l'arrêtait. Le gate juge la forme et les plafonds, pas la fraîcheur de l'index : le capitaine le régénère après chaque fusion. `migrer-couts.mjs` déplace les sections `## Coût` des cartes d'un dépôt existant et n'écrit rien si le total change.

## `archiver-tickets.mjs`

Les tickets faits depuis 180 jours sortent du chemin des gates et de la réservation, sans quitter git ; les liens sont réécrits.

## `scripts/docs/paquet-des-skills.mjs`

L'emplacement du paquet `@maj-agency/skills` : la racine, ou le dossier que nomme `paquet.dossier` du contrat. Né d'un projet dont l'hébergement installe les dépendances sans jeton de lecture. Le gate et le contexte de la revue de ticket importent le paquet par ce module ; `installer` tient le dossier à jour de son lockfile. Le réglage lu est celui du projet qui porte les scripts, jamais celui de l'arbre relu.

## `migrer-tickets.mjs`

Le passage d'une feature vers cette convention (`migrer <feature> <CTX> <TRI>`), depuis le format du socle d'avant le standard ou depuis `<TRI>-<n>` sans type ni contexte : fichiers rangés sous `<feature>/<ctx>/`, liens et mentions réécrits, `Type: task` posé sur un ticket qui n'en a pas. C'est le seul script qui lit une ancienne forme, pour la convertir. Dry-run par défaut.

## `poses-du-plugin.mjs`, et `ecrire-scripts-poses.mjs` du skill

`poses-du-plugin.mjs` tient la liste des fichiers posés, écrit le bloc de `.prettierignore` et vérifie, par `--check`, ce bloc et le relevé `.claude/scripts-poses.json`. Il exporte l'empreinte, la lecture du relevé et le contrôle des déclarations, que l'écriture importe : les deux jugent de la même façon. `ecrire-scripts-poses.mjs` reste dans le plugin, sous `scripts/` du skill, parce qu'il compare aux originaux (`A-35` à `A-39` de la spec `docs/issues/tests-des-scripts-copies/`). L'usage est dans le `SKILL.md`, « Le relevé des scripts posés ».

## `scripts/verify/coherence-doc.mjs`

Les contrôles de cohérence de la documentation (décision du produit du 2026-12-08) : sur une PR de documentation de quatre tours, 75 bloquants de relecture ont été classés, dont une cinquantaine qu'une machine prend avant la relecture. Un contrôle par fonction exportée, chacun avec un banc qui échoue sans lui ; ils ne jugent que les fichiers que la branche change, jamais la documentation d'avant. `check:tickets` le joue contre `origin/develop`, le hook pre-commit sur l'index (`--indexe`), la CI contre la base de la PR avec « une PR, un ticket » (`--pr`). Le contrôle des cas rendus par le classeur de criticité vit dans `cas-criticite.mjs`. Le compte des preuves des cas sans l'outil Anchorpost vit dans le paquet `@maj-agency/skills` (décision du produit du 2026-12-10 : la revue de ticket reste la garde des PR de code ; `A-7` de la spec `docs/issues/paquet-des-skills/` : le calcul vient du paquet) : les cas de l'en-tête de chaque règle, les tests qui portent leur étiquette, les étiquettes vers un cas non déclaré ; le gate `tickets` et `contexte-ticket.mjs` le lisent au pivot 3 : sans index, pour le compte et le niveau ; avec un index, pour le niveau du fichier prévu (gate) et la comparaison donnée pour information (contexte).

## `scripts/verify/tickets.mjs`, `tickets-regles.mjs`, `tickets-dette.json`

Le gate : vocabulaire fermé de `Status:` et de `Type:`, `Règles:` (chaque ligne de l'en-tête ; `—` seul, jamais avec une autre) dont chaque identifiant existe dans le registre de son contexte ou de `ALL`, `Prouve:` lue de même (les règles prouvées sans être réalisées, jamais une de `Règles:`), la preuve suffisante d'un ticket prêt quand l'index Anchorpost commis est au pivot 3 (chaque règle citée classée, chaque cas attendu nommé dans `## Surfaces` ; refus en `enforce`, avertissement en `observe` ; sans index, au pivot 3 par la clé `regles.schema` du contrat, lue dans l'en-tête de chaque règle par le paquet `@maj-agency/skills`, au mode `regles.preuves` du contrat ; le niveau du fichier prévu de chaque cas aussi, index ou non ; sans le paquet, une ligne dit la part non jugée ; rien hors du pivot 3), `Blocked by:` qui existent, `Sujet:` bien formé (une carte de chantier peut en nommer plusieurs, séparés par des virgules), identifiant porté par une seule spec, carte de chantier complète (ligne `Migrations:` bien formée si présente, horodatages de 12 ou 14 chiffres), deux cartes ouvertes jamais sur le même horodatage de migration (une carte `fini` ne réserve plus : sinon deux chantiers se découvrent à la livraison du second ; aucune section `## Rétro` n'est exigée), lignes `Sensibles:` (des chemins puis l'accord, ou `—`) et `Relecture: double` bien formées quand elles sont là (la seconde exigée d'un ticket ouvert qui cite une règle haute au seul réglage `relecture.double: criticite`), `Règles: —` pour un ticket qui ne réalise aucune règle, format prêt pour agent, le test qui prouve chaque comportement de `## Surfaces` d'un ticket prêt (son fichier ou son titre exact, ou `sans test : <raison>` écrit dans le ticket : un ticket écrit sans dire quel test prouve chaque comportement se découvrait à la relecture du code, plusieurs tours plus tard), tests nommés par un défaut `Fait` présents et actifs, et, en régime 8, l'en-tête de chaque fichier de règle du registre lisible par `enTeteDeRegle` du calcul de la double relecture (un en-tête illisible exigeait seulement deux relectures, PR après PR, sans être corrigé : il fait désormais échouer la CI, le fichier et la ligne nommés ; sans `scripts/chaine/double-relecture.mjs`, le gate le dit et ne juge pas). La dette gelée ne grandit jamais.

## `scripts/comparer-copies.mjs`, `scripts/empreintes.json`

La commande n'est pas copiée dans les projets. Un projet a adapté des scripts copiés ; une repose, ou la suppression des copies, efface ces changements sans le dire. La commande les nomme avant. Le relevé porte les empreintes de toutes les versions publiées, parce que le plugin installé n'a pas son historique git. Il est écrit dans le dépôt du plugin par `scripts/empreintes-des-scripts.mjs` (`README.md`).

Chaque version a deux empreintes. Celle du contenu décide seule qu'une copie est conforme. Celle des lexèmes reconnaît une copie que Prettier a reformatée, pour la comparer à la bonne version ; elle ignore les parenthèses et les points-virgules, donc deux codes différents peuvent avoir la même. Une telle copie est « à vérifier », jamais conforme. Chaque version porte aussi l'identifiant git de son contenu, `objet` : un numéro de version peut désigner deux contenus, et cet identifiant donne le bon sur GitHub. Il se calcule du contenu seul, donc une fusion ne périme pas le relevé.

## `agents/`, `gabarits/`

Le tracker et les labels tels que les skills de Matt Pocock les attendent (`docs/agents/`), complétés par la réservation, l'archivage et le ticket prêt pour agent ; les gabarits d'une spec, d'un ticket, d'une carte de chantier, d'une carte de programme (`programme.md` : la mémoire de l'architecte, que le gate des cartes `*.map.md` ne lit pas), d'un fichier de coûts (`couts.md`), d'une règle (`regle.md` : en-tête YAML validé, énoncé en markdown) et d'une demande (`demande.md`).

## `depot-jouet.mjs` et les tests

Chaque script a son test ; ceux qui parlent à git tournent sur un dépôt jouet, avec un `origin` nu local et un PATH sans `gh`, comme une session cloud. Un projet ne reçoit ni les tests ni `depot-jouet.mjs` : ce dépôt les joue, ici et dans un projet d'essai. Les tests jouent les scripts par `script()` et `module()` de `depot-jouet.mjs` : dans le projet d'essai, ceux de `scripts/` tels quels ; dans le plugin, une copie où la grammaire de `socle-monorepo` est posée à côté, comme dans un projet.

Les dossiers temporaires du banc (`depotJouet()`, la copie des scripts, `dossierTemporaire(prefixe)`) sont retirés à la sortie du processus de test ; `GARDER_JOUETS=1` les garde pour lire un échec ; un signal d'arrêt les laisse.

Le niveau exigé des cas (décision du produit du 2026-12-15, spec `docs/issues/criticite-sans-anchorpost/`, ticket 3) : sans Anchorpost, chaque cas reçoit un niveau exigé calculé, jamais écrit à la main. La grille commune vient du paquet `@maj-agency/skills` (`A-8` de la spec `docs/issues/paquet-des-skills/`), qui en est la source (`A-13` de la spec `docs/issues/cli-sur-la-grille-commune/`) : elle porte les niveaux acceptés par criticité et par genre de cas, et la table des chemins de test. Le projet ne garde que `cheminsDuProjet`, dans `scripts/verify/preuves-grille.json` ; `maj-preuves`, le gate et `contexte-ticket.mjs` le lisent. Deux options de `maj-preuves` : `--exigences <ticket>`, les lignes de `## Surfaces` que le conducteur remplit au découpage, et `--controle`, jouée par `check:tickets`, qui juge les règles que touche le diff au mode `regles.preuves` du contrat. Avec un index au pivot 3, le compte se compare à l'index ; chaque écart est un avertissement qui nomme sa cause probable, et l'index reste la référence pour la MOA.
