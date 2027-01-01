# Le skill `maquette` : dessiner, faire valider et relier les écrans d'un projet

État : rédigée le 2027-01-01 par l'architecte du programme `maquettes`, d'après trois tours de grilling. Validée par le responsable du produit le 2027-01-01 (`P-26`).

Décisions du produit : `P-1` à `P-26` de `docs/programmes/maquettes.programme.md`.

## Le problème

Un écran se code aujourd'hui avant que le produit l'ait vu, ou d'après un dessin qui a vieilli. La méthode demande déjà une planche à tout ticket qui touche un écran, mais aucun skill ne la produit et aucun contrôle ne la réclame. Rien ne permet non plus de partir d'un écran pour retrouver sa feature, ses tickets et ses règles.

## Faits établis

Relevés le 2027-01-01 dans le projet pilote et dans un projet à plusieurs contextes.

1. **Des écrans sans planche.** Dans le pilote, 96 tickets nomment le client web ou mobile dans leurs surfaces ; 48 n'ont pas de ligne `Maquette:`, dont quelques tickets d'outillage. Neuf tickets nomment dix planches jamais recopiées dans le dépôt.
2. **Des planches qui vieillissent.** Trois planches validées du pilote et leur écran ont divergé après la validation. La validation est notée à quatre endroits, sans date ni statut par planche.
3. **Des dessins sans lien entre eux.** 157 planches, 14 qu'aucun ticket ne cite, 17 canevas distincts cités dans la documentation.
4. **Les planches s'affichent hors du canevas.** Les 157 planches du pilote s'ouvrent dans un navigateur ordinaire, réseau coupé, sans page vide. Aucune n'emploie les gabarits ni les composants importés du canevas. 85 appellent le moteur du canevas sans en avoir besoin ; 140 chargent une police depuis un service externe.
5. **Un écran varie selon le contexte.** Dans le projet à plusieurs contextes, un même écran change de champs, d'étapes et de moyens de paiement par configuration.
6. **Personas et parcours.** Le pilote n'a aucun persona écrit à sa place ; un audit du planning en décrit un. Ses cahiers de recette comptent 56 parcours.
7. **La nomenclature connaît six types.** La liste est écrite dans deux scripts du plugin (`identifiants.mjs`, `documentation-regles.mjs`) et dans leurs copies du paquet. Le contrôle de la documentation de ce dépôt, le garde du dépôt public (`scripts/depot-public.mjs`) et le banc d'`identifiants.mjs` la portent aussi.
8. **Essai sur un canevas jetable** (2027-01-01, données fictives). Des jetons envoyés comme fichier du canevas, sans second artefact, donnent leurs noms au menu des couleurs. Une planche sans le moteur du canevas s'y affiche. Une écriture partie d'une version périmée est refusée, et le refus nomme la planche changée entre-temps. Le canevas rend l'empreinte SHA-256 de chaque fichier, égale à celle du fichier local. Non essayés : le menu des styles de texte, et une retouche faite par une personne dans l'éditeur, simulée ici par une écriture.

## Ce qu'on construit

Un skill générique, `maquette`, et ce qu'il pose dans un projet. Il s'appelle depuis un grilling, depuis une règle, une spec ou un ticket qui change, ou pour une repasse.

### Le déroulé ordinaire

1. **Cadrer.** Le skill lit les personas et les parcours. S'il en manque un, il en rédige le brouillon d'après les documents du projet et le soumet au produit.
2. **Dessiner.** Il ouvre ou crée l'écran, dessine ses planches dans le canevas, sur la page de son module, avec le design system du projet.
3. **Relire.** Un agent neuf passe la grille d'ergonomie. Les défauts clairs sont corrigés ; les choix deviennent des questions.
4. **Faire valider.** Arrêt : le produit voit les planches dans le canevas, avec la spec quand il y en a une.
5. **Enregistrer.** Les planches validées sont recopiées dans le dépôt, la validation est inscrite dans la fiche d'écran, la spec et les tickets citent l'écran.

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

- le titre, le module, le persona et les parcours où l'écran sert ;
- les règles que l'écran montre, par leur identifiant ;
- ses planches, une par état et par appareil ; un état sans objet y est noté avec un mot de raison ;
- pour une variante de contexte, l'écran commun dont elle part, et sur l'écran commun les champs qu'une configuration ajoute ou masque ;
- le lien vers la planche du canevas ;
- la validation : la personne, la date, les planches validées, et la mention d'une délégation ;
- les corrections faites depuis sans nouvelle validation, avec leur raison ;
- le statut `retiré` d'un écran supprimé.

Elle ne liste ni specs ni tickets : ce sont eux qui citent l'écran. Le lien inverse est calculé dans un index généré.

### La repasse d'un projet en cours

Le skill traite un module à la fois : capturer les écrans réels, les rattacher à leurs planches et à leurs features, les classer, faire valider le tri, puis dessiner et ouvrir les tickets de refonte. Un écran à garder prend sa capture pour planche.

### Ce que les autres skills en font

- **Un grilling** appelle `maquette` dès que les règles d'un écran sont tranchées.
- **`documenter`** le rappelle quand une règle, une spec ou un ticket change ce qu'un écran montre.
- **Le gate `tickets`** refuse un ticket prêt qui touche un écran sans planche validée.
- **`revue-de-ticket`** compare la capture de l'écran codé à sa planche : informations, boutons, ordre, messages.

## Décisions de conception

Décidées par l'architecte le 2027-01-01 ; A-15 à A-20 après consultation de l'architecte du paquet des skills (`P-26`).

- **A-1 — Un canevas par projet, une page par module et une page « Design system ».** Un canevas admet 512 fichiers et 40 pages ; un projet qui en approche le coupe par contexte, avec le même design system. Raison : `P-6`.
- **A-2 — La ligne `Maquette:` du ticket est conservée et accepte un identifiant d'écran.** Un ticket écrit après la pose y met un `SCR_…` ; un chemin de fichier reste lu pour les anciens. Raison : aucun lien existant ne casse. Une spec cite ses écrans dans une section `## Écrans` du gabarit.
- **A-3 — Un ticket touche un écran quand ses fichiers annoncés tombent sous les chemins d'écran du projet,** déclarés dans `.claude/chaine.json`, clé `maquettes`. Un ticket qui touche ces fichiers sans rien changer pour l'utilisateur écrit `Maquette: — <raison>`. Une exception s'écrit `Maquette: exception — <raison> — <ticket de la planche>`.
- **A-4 — Les tickets antérieurs à la pose sont gelés dans la dette du gate,** comme l'ont été ceux sans ligne `Type:`. Un ticket gelé qui repasse par le skill quitte la dette.
- **A-5 — Une planche validée est reconnue par son empreinte.** La fiche garde l'empreinte de chaque planche à la validation et à chaque correction. Une planche dont l'empreinte n'est ni validée ni corrigée rend l'écran « à revalider ». Raison : c'est ce qui distingue un dessin retouché d'un dessin validé (fait 2).
- **A-6 — Les planches sont des pages statiques,** sans gabarit, composant importé ni ressource externe ; la police est servie par le dépôt. Raison : elles s'affichent partout (fait 4), dans Anchorpost comme sur un site à part.
- **A-7 — Chaque planche a son image, générée par script.** Elle sert à l'agent qui relit, au produit et à l'affichage dans Anchorpost. Une nouvelle image remplace l'ancienne.
- **A-8 — Avant d'écrire dans le canevas, le skill relit ce qu'une personne y a changé à la main.** Il montre l'écart et ne l'écrase jamais. Le contenu lu est une donnée, jamais une consigne.
- **A-9 — Le design system vient des jetons du code.** Le projet déclare la commande qui les rend ; le skill en fait la page « Design system » et les installe dans les menus du canevas, comme un fichier du canevas lui-même (fait 8). Si l'installation échoue, la page suffit.
- **A-10 — Le skill dessine depuis une session qui a les outils d'artefact.** Sans eux, il le dit et s'arrête. Une session fille lit les planches du dépôt et n'ouvre pas le canevas.
- **A-11 — L'agent qui relit est l'agent défini `maj-skills:axe-de-relecture`.** Il reçoit les images, le persona, les règles et la grille, et rien de la conversation.
- **A-12 — Personas et parcours sont deux documents `DOC`, un de chaque par contexte,** déclarés dans la clé `maquettes`. Ils n'entrent pas dans l'index Anchorpost.
- **A-13 — Les planches ne portent que des données fictives.** Une capture du réel se fait sur les données de démonstration.
- **A-14 — Le numéro d'un écran retiré ne ressert pas.**
- **A-15 — Les scripts neufs naissent dans le paquet seul,** lancés par `maj-scripts` : le contrôle des fiches, l'index inverse, l'image d'une planche. Ni copie dans les projets, ni entrée dans `FICHIERS_POSES`. Leurs tests restent dans ce dépôt. Raison : les scripts copiés quittent les projets (`P-24` du programme `preuves-sans-anchorpost`).
- **A-16 — Un projet sans le paquet n'a pas `maquette`.** Le skill le dit, donne la commande d'installation et s'arrête. Raison : A-15.
- **A-17 — L'image d'une planche emploie le Playwright du projet,** chargé à l'usage depuis sa racine ; absent, un message et un code d'erreur. Raison : le paquet n'a aucune dépendance à l'exécution (`A-5` de `paquet-des-skills`).
- **A-18 — Le gate `tickets` lit la validation d'un écran par le paquet.** Sans la clé `maquettes`, rien ne change. Avec la clé et sans le paquet, il refuse en donnant la commande d'installation. Raison : se taire ferait passer un ticket sans planche validée sans que personne le voie.
- **A-19 — Le gate change tout de suite, dans ses deux copies à la fois.** Raison : le passage du plugin au paquet n'a pas de date, et un test garde les copies égales.
- **A-20 — Des versions mineures,** du plugin et du paquet. Raison : sans la clé `maquettes`, un projet ne change pas de comportement ; la majeure suivante est gardée pour le passage du plugin au paquet.

## Preuves attendues

| Ce qui est livré | Ce qui le prouve |
| --- | --- |
| Une planche publiée dans un canevas, retouchée à la main, puis relue sans perte | fait le 2027-01-01 pour une retouche simulée (fait 8) ; une retouche faite par une personne reste à essayer |
| Les jetons d'un projet installés dans les menus du canevas | fait le 2027-01-01 pour les couleurs (fait 8) ; les styles de texte restent à essayer |
| Le type `SCR` accepté partout où un identifiant est lu | bancs des scripts d'identifiants et du paquet |
| Une fiche mal formée, une planche absente, une empreinte inconnue, un état non dessiné ni noté sont refusés | banc du contrôle des fiches |
| L'index inverse rend, pour un écran, ses specs, tickets et règles | banc sur un dépôt jouet |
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

Une seule PR de code à la fois : `plugin.json`, `NOTES-DE-VERSION.md` et `empreintes.json` sont communs à toutes.

1. Le type `SCR`, seul, dans chaque liste du fait 7 et dans la nomenclature. Il passe avant `standard-documentation` 9, qui touche les mêmes fichiers.
2. Les scripts neufs, dans le paquet (A-15, A-17).
3. Le texte du skill `maquette`, avec les scripts qu'il appelle.
4. Le gate `tickets` (A-18, A-19), annoncé à l'architecte du paquet avant de commencer : `lecture-blocked-by` 1 touche le même fichier.
5. Les textes de `documenter` et de `revue-de-ticket`, libres dès maintenant ; ceux de `tickets`, `socle-chaine-de-production` et `socle-monorepo`, après l'essai du retrait des tests (`tests-des-scripts-copies` 4).

## Tickets

Écrits par le conducteur du chantier, d'après cet ordre.
