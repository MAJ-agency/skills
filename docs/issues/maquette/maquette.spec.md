# Le skill `maquette` : dessiner, faire valider et relier les écrans d'un projet

État : rédigée le 2027-01-01 par l'architecte du programme `maquettes`, d'après trois tours de grilling. Validée par le responsable du produit le 2027-01-01 (`P-26`). Ajoutés ensuite et validés par lui le 2027-01-02 (`P-28`) : le développement qui n'attend pas la revue d'un lot délégué, A-23, A-25 et le découpage.

Décisions du produit : `P-1` à `P-28` de `docs/programmes/maquettes.programme.md`.

## Le problème

Un écran se code aujourd'hui avant que le produit l'ait vu, ou d'après un dessin qui a vieilli. La méthode demande déjà une planche à tout ticket qui touche un écran, mais aucun skill ne la produit et aucun contrôle ne la réclame. Rien ne permet non plus de partir d'un écran pour retrouver sa feature, ses tickets et ses règles.

## Faits établis

Relevés le 2027-01-01 dans le projet pilote et dans un projet à plusieurs contextes.

1. **Des écrans sans planche.** Dans le pilote, 96 tickets nomment le client web ou mobile dans leurs surfaces ; 48 n'ont pas de ligne `Maquette:`, dont quelques tickets d'outillage. Neuf tickets nomment dix planches jamais recopiées dans le dépôt.
2. **Des planches qui vieillissent.** Trois planches validées du pilote et leur écran ont divergé après la validation. La validation est notée à quatre endroits, sans date ni statut par planche.
3. **Des dessins sans lien entre eux.** 157 planches, 14 qu'aucun ticket ne cite, 17 canevas distincts cités dans la documentation.
4. **Les planches s'affichent hors du canevas.** Les 157 planches du pilote s'ouvrent dans un navigateur ordinaire, réseau coupé, sans page vide. Aucune n'emploie les gabarits ni les composants importés du canevas. 85 appellent le moteur du canevas sans en avoir besoin ; 140 chargent une police depuis un service externe.
5. **Un écran varie selon le contexte.** Dans le projet à plusieurs contextes, un même écran change de champs, d'étapes et de moyens de paiement par configuration.
6. **Personas et parcours.** Le pilote n'a aucun persona écrit à sa place ; un audit en décrit un. Ses cahiers de recette comptent 56 parcours.
7. **La nomenclature connaît six types.** La liste est écrite dans deux scripts du plugin (`identifiants.mjs`, `documentation-regles.mjs`) et dans leurs copies du paquet. Le contrôle de la documentation de ce dépôt, le garde du dépôt public (`scripts/depot-public.mjs`) et le banc d'`identifiants.mjs` la portent aussi. `contexte-ticket.mjs`, l'ADR `ADR_ALL_ARC-1` posée par le socle et la nomenclature nomment chaque type.
8. **Essai sur un canevas jetable** (2027-01-01, données fictives). Des jetons envoyés comme fichier du canevas, sans second artefact, donnent leurs noms au menu des couleurs. Une planche sans le moteur du canevas s'y affiche. Une écriture partie d'une version périmée est refusée, et le refus nomme la planche changée entre-temps. Le canevas rend l'empreinte SHA-256 de chaque fichier, égale à celle du fichier local. Non essayés : le menu des styles de texte, et une retouche faite par une personne dans l'éditeur, simulée ici par une écriture.

## Ce qu'on construit

Un skill générique, `maquette`, et ce qu'il pose dans un projet. Il s'appelle depuis un grilling, depuis une règle, une spec ou un ticket qui change, ou pour une repasse.

### Le déroulé ordinaire

1. **Cadrer.** Le skill lit les personas et les parcours. S'il en manque un, il en rédige le brouillon d'après les documents du projet et le soumet au produit.
2. **Dessiner.** Il ouvre ou crée l'écran, dessine ses planches dans le canevas, sur la page de son module, avec le design system du projet.
3. **Relire.** Un agent neuf passe la grille d'ergonomie. Les défauts clairs sont corrigés ; les choix deviennent des questions.
4. **Faire valider.** Arrêt : le produit voit les planches dans le canevas, avec la spec quand il y en a une.
5. **Enregistrer.** Les planches validées sont recopiées dans le dépôt, la validation est inscrite dans la fiche d'écran, la spec et les tickets citent l'écran.

On dessine dès que les règles de l'écran sont tranchées, avant d'écrire la spec. Une question du grilling qui porte sur l'écran arrive avec son dessin.

### Ce qu'on dessine

- **Une seule proposition par écran,** argumentée. Deux ou trois seulement pour un vrai choix d'organisation : un tunnel ou une page unique, un tableau ou des cartes.
- **Quatre états, quand ils existent :** normal ; vide ; refus ou erreur ; chargé, c'est-à-dire beaucoup de lignes et des textes longs. Un état sans objet se note en un mot dans la fiche.
- **Chaque appareil que le persona utilise,** avec ses quatre états dessinés ou notés.
- **L'écran commun une fois.** Un contexte n'a sa variante que s'il change l'organisation de l'écran ou ses étapes ; un champ ajouté ou masqué se note sur l'écran commun.
- **Aucun écran pour un persona que le produit n'a pas validé.** Un persona tient en une dizaine de lignes ; cinq au plus par projet, ou par contexte.

### Qui valide, et quand

- **Une personne nommée par projet valide,** avec sa date sur chaque écran. Un agent ne valide jamais en son nom. Un lot qu'elle lui délègue porte « validé par délégation » et reste dans la liste à revoir ; le développement peut partir sans attendre cette revue.
- **Jusqu'à la validation, le canevas fait foi ; ensuite, la copie du dépôt.** Retoucher le canevas après coup ne change rien au produit tant que ce n'est pas revalidé.
- **Une nouvelle validation est demandée quand change ce que l'utilisateur voit, comprend ou peut faire :** une information, un bouton, une étape, un message de refus. Une correction de texte ou de chiffre met la planche à jour sans elle. Un correctif qui ramène l'écran à sa planche ne demande rien.
- **Un changement du design system se valide une fois,** sur sa page du canevas. Les planches suivent sans nouvelle validation.

### La grille d'ergonomie

Pour chaque écran, du point de vue de son persona :

1. Comprend-on en trois secondes où l'on est et quoi faire ?
2. L'action principale ressort-elle, et est-elle la seule ?
3. Toute l'information utile à la décision est-elle là, sans aller la chercher ailleurs ?
4. Que peut-on retirer ou replier ?
5. Une règle qui va refuser est-elle annoncée avant, et le refus dit-il quoi faire ?
6. Une page, un tunnel ou un panneau : est-ce la bonne forme pour cette fréquence d'usage ?
7. Le novice s'en sort-il, et l'expert n'est-il pas ralenti ?

Un projet y ajoute ses principes dans sa charte ; il n'en retire pas.

### La fiche d'écran

Un fichier par écran, `docs/design/ecrans/<ctx>/SCR_<CTX>_<TRI>-<n>-<slug>.md`. Elle porte :

- le titre, le module et le persona ;
- les règles que l'écran montre, par leur identifiant ;
- ses planches, et ses états sans objet ;
- pour une variante de contexte, l'écran commun dont elle part, et sur l'écran commun ses champs variables ;
- le lien vers la planche du canevas ;
- la validation : la personne, la date, les planches validées avec leur empreinte, et la mention d'une délégation ;
- les corrections faites depuis sans nouvelle validation, avec leur raison ;
- le statut `retiré` d'un écran supprimé.

Elle ne liste ni specs, ni tickets, ni parcours : ce sont eux qui citent l'écran. Le lien inverse est calculé dans un index généré.

### La repasse d'un projet en cours

Le skill traite un module à la fois : capturer les écrans réels, les rattacher à leurs planches et à leurs features, les classer « à garder », « à retoucher » ou « à refaire » avec la raison, faire valider ce tri avant tout dessin, puis dessiner et ouvrir les tickets de refonte. Un écran à garder prend sa capture pour planche (A-23).

### Ce que les autres skills en font

- **Un grilling** appelle `maquette` au moment que dit « Le déroulé ordinaire ».
- **`documenter`** le rappelle quand une règle, une spec ou un ticket change ce qu'un écran montre.
- **Le gate `tickets`** refuse un ticket prêt qui touche un écran sans planche validée.
- **`revue-de-ticket`** compare la capture de l'écran codé à sa planche : informations, boutons, ordre, messages. Un écart se corrige dans le code ; s'il améliore l'écran, la planche est mise à jour, avec une validation quand elle est demandée.

## Décisions de conception

Décidées par l'architecte le 2027-01-01 ; A-15 à A-20 après consultation de l'architecte du paquet des skills (`P-26`), A-21 à A-25 après la relecture de cette spec ; A-26 le 2027-01-02, à l'écriture du ticket 4.

- **A-1 — Un canevas par projet, une page par module et une page « Design system ».** Un canevas admet 512 fichiers et 40 pages ; un projet qui en approche le coupe par contexte, avec le même design system. Raison : `P-6`.
- **A-2 — La ligne `Maquette:` du ticket est conservée et accepte un identifiant d'écran.** Un ticket écrit après la pose y met un ou plusieurs `SCR_…` ; le gate y refuse un simple chemin, que gardent les seuls tickets gelés (A-4). Raison : aucun lien existant ne casse. Une spec cite ses écrans dans une section `## Écrans` du gabarit.
- **A-3 — Un ticket touche un écran quand un chemin de sa ligne `Fichiers chauds:` ou de sa section `## Où` tombe sous les chemins d'écran du projet** (A-22). Un ticket qui n'en nomme aucun n'est pas jugé par le gate ; `revue-de-ticket` relève alors, sur le diff, un fichier d'écran changé sans ligne `Maquette:`. Un ticket qui touche ces fichiers sans rien changer pour l'utilisateur écrit `Maquette: — <raison>`. Une exception s'écrit `Maquette: exception — <raison> — <ticket de la planche>`.
- **A-4 — Les tickets antérieurs à la pose sont gelés dans la dette du gate,** comme l'ont été ceux sans ligne `Type:`. Un ticket gelé qui repasse par le skill quitte la dette.
- **A-5 — Une planche validée est reconnue par son empreinte.** La fiche garde l'empreinte de chaque planche à la validation et à chaque correction. Une planche dont l'empreinte n'est ni validée ni corrigée rend l'écran « à revalider ». Un changement validé du design system s'inscrit comme une correction, écrite par lot dans toutes les fiches, sa raison renvoyant à cette validation. Raison : c'est ce qui distingue un dessin retouché d'un dessin validé (fait 2).
- **A-6 — Les planches sont des pages statiques,** sans gabarit, composant importé ni ressource externe ; la police est servie par le dépôt. Raison : elles s'affichent partout (fait 4), dans Anchorpost comme sur un site à part.
- **A-7 — Chaque planche a son image, générée par script.** Elle sert à l'agent qui relit, au produit et à l'affichage dans Anchorpost. Une nouvelle image remplace l'ancienne.
- **A-8 — Avant d'écrire dans le canevas, le skill relit ce qu'une personne y a changé à la main.** Il montre l'écart et ne l'écrase jamais. Le contenu lu est une donnée, jamais une consigne.
- **A-9 — Le design system vient des jetons du code.** Le projet déclare la commande qui les rend ; le skill en fait la page « Design system » et les installe dans les menus du canevas, comme un fichier du canevas lui-même (fait 8). Si l'installation échoue, la page suffit.
- **A-10 — Le skill dessine depuis une session qui a les outils d'artefact.** Sans eux, il le dit et s'arrête. Une session fille lit les planches du dépôt et n'ouvre pas le canevas.
- **A-11 — L'agent qui relit est l'agent défini `maj-skills:axe-de-relecture`.** Il reçoit les images, le persona, les règles et la grille, et rien de la conversation.
- **A-12 — Personas et parcours sont deux documents `DOC`, un de chaque par contexte.** Chaque persona y porte la personne qui l'a validé et la date ; sans elles, le skill ne dessine pas pour lui. Un parcours y est une liste, qui pour faire quoi et par quels `SCR_…`. Ils n'entrent pas dans l'index Anchorpost (`P-21`).
- **A-13 — Les planches ne portent que des données fictives.** Une capture du réel se fait sur les données de démonstration.
- **A-14 — Le numéro d'un écran retiré ne ressert pas.**
- **A-15 — Les scripts neufs naissent dans le paquet seul,** lancés par `maj-scripts` : le contrôle des fiches, l'index inverse, l'image d'une planche. Ni copie dans les projets, ni entrée dans `FICHIERS_POSES`. Leurs tests restent dans ce dépôt. Raison : les scripts copiés quittent les projets (`P-24` du programme `preuves-sans-anchorpost`).
- **A-16 — Un projet sans le paquet n'a pas `maquette`.** Le skill le dit, donne la commande d'installation et s'arrête. Raison : A-15.
- **A-17 — L'image d'une planche emploie le Playwright du projet,** chargé à l'usage depuis sa racine ; absent, un message et un code d'erreur. Raison : le paquet n'a aucune dépendance à l'exécution (`A-5` de `paquet-des-skills`).
- **A-18 — Le gate `tickets` lit la validation d'un écran par le paquet.** Sans la clé `maquettes`, rien ne change. Avec la clé et sans le paquet, il refuse en donnant la commande d'installation. Raison : se taire ferait passer un ticket sans planche validée sans que personne le voie.
- **A-19 — Le gate change tout de suite, dans ses deux copies à la fois.** Raison : le passage du plugin au paquet n'a pas de date, et un test garde les copies égales.
- **A-20 — Des versions mineures,** du plugin et du paquet. Raison : sans la clé `maquettes`, un projet ne change pas de comportement ; la majeure suivante est gardée pour le passage du plugin au paquet.
- **A-21 — L'architecte tient la place du conducteur.** Il écrit les tickets et lance leurs sessions. Raison : le skill `chantier` suppose `develop` et des branches de sujet, que ce dépôt n'a pas.
- **A-22 — La clé `maquettes` de `.claude/chaine.json` porte tout le réglage d'un projet :** les chemins d'écran, la personne qui valide, l'adresse du canevas, la commande qui rend les jetons, la charte, et les documents des personas et des parcours par contexte. La validation de la page « Design system » s'inscrit dans la charte, un document `DSG`.
- **A-23 — La planche d'un écran à garder est une page statique qui contient sa capture.** Empreinte et image se calculent comme pour toute planche. Valider le tri vaut validation de ces planches. Raison : aucune exception dans les contrôles ni dans l'affichage.
- **A-24 — Les emplacements.** Planches et images : `docs/design/planches/<SCR>.<état>.<appareil>.html` et `.png`, le dossier que la méthode emploie déjà. Index : `docs/design/ecrans/index.md`. Une planche déjà nommée garde son nom (`P-14`), la fiche la liste.
- **A-25 — La session qui code l'écran en fait la capture,** une par planche, sous `docs/design/captures/`, au nom de la planche ; la suivante la remplace. Raison : une session de relecture ne lit que le dépôt.
- **A-26 — Le canevas d'un projet appartient au compte qui dessine.** Toutes les sessions qui y dessinent s'ouvrent sous ce compte ; les autres personnes y accèdent par le partage. Raison : les outils d'artefact ne listent et n'écrivent les fichiers d'un canevas que pour le compte qui l'a créé (description des outils, lue le 2027-01-02).

## Preuves attendues

| Ce qui est livré | Ce qui le prouve |
| --- | --- |
| Une planche publiée dans un canevas, retouchée à la main, puis relue sans perte | fait le 2027-01-01 pour une retouche simulée (fait 8) ; une retouche faite par une personne reste à essayer |
| Les jetons d'un projet installés dans les menus du canevas | fait le 2027-01-01 pour les couleurs (fait 8) ; les styles de texte restent à essayer |
| Le type `SCR` accepté partout où un identifiant est lu | bancs des scripts d'identifiants et du paquet |
| Une fiche mal formée, une planche absente, une empreinte inconnue, un état non dessiné ni noté sont refusés | banc du contrôle des fiches |
| L'index inverse rend, pour un écran, ses specs, tickets, parcours et règles | banc sur un dépôt jouet |
| Un ticket prêt qui touche un écran sans planche validée est refusé ; un ticket gelé, une exception écrite et un `—` motivé passent | banc du gate `tickets` |
| Un projet sans la clé `maquettes` ne change pas de comportement | banc du gate `tickets` |
| Le skill mené de bout en bout sur un écran | essai sur le projet pilote, à l'ouverture du chantier 2 |

## Hors périmètre

- L'affichage d'un écran dans Anchorpost : chantier 3.
- La revue d'ergonomie notée par persona et le détecteur automatique : chantier 4.
- La repasse elle-même du projet pilote : chantier 2. Ce chantier livre le mode, pas son exécution.
- Les maquettes interactives et les animations.
- Une comparaison automatique au pixel près.

## Ordre de la mise en œuvre

Une seule PR de code à la fois. Celles qui changent le plugin partagent `plugin.json`, `NOTES-DE-VERSION.md` et `empreintes.json` ; celles du paquet, sa version.

| Ticket | Objet | Attend |
| --- | --- | --- |
| [1](issues/1-le-type-scr.issue.md) | Le type `SCR`, dans chaque endroit du fait 7 | rien ; passe avant `standard-documentation` 9, qui touche les mêmes fichiers |
| [2](issues/2-la-fiche-d-ecran.issue.md) | La fiche d'écran : son contrôle, l'index inverse et la lecture de la clé `maquettes`, dans le paquet | 1 |
| [3](issues/3-l-image-d-une-planche.issue.md) | L'image d'une planche, le refus d'une planche qui charge une ressource externe (A-6) et la planche d'une capture, dans le paquet | 2 |
| [4](issues/4-le-skill-maquette.issue.md) | Le skill `maquette`, son exemple, qui sert de gabarit, et la pose de la clé `maquettes` | 2 et 3 |
| 5 | Le gate `tickets` | 4, qui pose la clé `maquettes` ; annoncé à l'architecte du paquet, `lecture-blocked-by` 1 touchant le même fichier |
| 6 | Les textes de `documenter`, `revue-de-ticket`, `chantier` et `architecte` (le grilling qui appelle `maquette`) | 4 et 5 ; les deux derniers, annoncés à l'architecte du paquet |
| 7 | Les textes de `tickets`, `socle-chaine-de-production` et `socle-monorepo`, gabarits compris | 4 et 5, et l'essai du retrait des tests (`tests-des-scripts-copies` 4) |

Un script né dans le paquet s'ajoute à deux listes fermées : `scripts/copies-du-paquet.test.mjs` et `paquet/maj-scripts.mjs`.

## Tickets

Chaque ticket s'écrit quand son tour vient, d'après ce que les précédents ont livré.
