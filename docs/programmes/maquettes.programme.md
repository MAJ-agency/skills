# Maquettes — carte du programme

Chaque écran d'un projet est dessiné et validé avant d'être codé, puis retrouvé d'un clic depuis sa feature, son ticket ou sa règle. Cette carte est la mémoire durable de l'architecte : une session cloud repart d'un conteneur neuf, seul ce qui est commité survit. Une session de suite lit cette carte, puis la source, et reprend à la phase écrite sans reposer une question tranchée.

## Fiche

Phase: spec — spec du chantier 1 validée le 2027-01-01 (P-26) ; ordre de mise en œuvre réglé avec l'architecte du programme preuves-sans-anchorpost, conducteur à lancer
Responsable: le responsable du produit
Architecte: architecte maquettes du 2027-01-01
Objectif: un skill générique dessine les écrans d'un projet dans un canevas, les fait valider avant le code et les relie aux features, aux tickets et aux règles, sur un projet neuf comme en cours de projet.
Dépôts: `MAJ-agency/skills` (le skill et ce qu'il pose) ; `MAJ-agency/anchorpost` (l'affichage d'un écran) ; le projet pilote et un projet à plusieurs contextes, lus pour l'instant sans écriture
Source: la conversation du produit avec cette session (2027-01-01), résumée dans `## Source` — entrée brute, ni spec ni décision
Capitaines: `skills` : à lire au lancement du premier chantier ; `anchorpost` : idem
Relecteurs: `skills` : absent (dépôt sans la chaîne)

## Source

Demande du produit, 2027-01-01 : améliorer nettement la recette des applications. Un agent doit vérifier les règles et les comportements possibles de l'utilisateur, porter un regard exigeant sur l'ergonomie selon le persona et le métier, et s'appuyer sur un design system clair, à jour et visible. Le plan proposé en réponse comptait quatre morceaux : le socle de contexte (personas, parcours), la recette fonctionnelle, la revue d'ergonomie et le design system. Le produit a ensuite demandé de griller le skill qui dessine les maquettes.

## Chantiers

L'ordre est celui de P-8.

| n°  | Chantier | Dépôt | Spec | Carte | Conducteur | État |
| --- | -------- | ----- | ---- | ----- | ---------- | ---- |
| 1   | Le skill `maquette` : dessiner, faire valider, relier | `skills` | [`maquette.spec.md`](../issues/maquette/maquette.spec.md) | — | — | spec validée le 2027-01-01 (P-26), pas lancé |
| 2   | La repasse du projet pilote, module par module | projet pilote | — | — | — | après le 1 |
| 3   | L'affichage d'un écran dans Anchorpost | `anchorpost` | — | — | — | après le 2 |
| 4   | La revue d'ergonomie par persona | `skills` | — | — | — | après le 3 |

## Decisions-so-far

Décisions du produit, avant le premier tour (2027-01-01), toutes à porter dans la spec :

- P-1 — Le projet pilote est le projet web et mobile qui a déjà ses planches dans son dépôt.
- P-2 — D'Impeccable, seul le détecteur est repris.
- P-3 — Un écran est lié à sa feature, à ses tickets et à leur nomenclature. Raisons du produit : afficher un écran en un clic dans Anchorpost, et une recette de meilleure qualité.
- P-4 — Les maquettes se font dès le grilling, et à chaque règle fonctionnelle nouvelle, spec ou ticket modifiés ; design et ergonomie se valident à ce moment, avant le développement.
- P-5 — La méthode s'applique aussi en cours de projet, et permet une repasse globale : design system, maquettes, puis refonte des interfaces.
- P-6 — Le design system et les maquettes sont dans le même artefact.
- P-7 — Dans un projet à plusieurs contextes, les maquettes se tiennent par contexte.

Tour 1, validé par le produit le 2027-01-01 (« Oui à tout »), à porter dans la spec :

- P-8 — Les quatre chantiers se font dans l'ordre du tableau `## Chantiers` ; le premier porte une courte grille d'ergonomie en attendant le quatrième.
- P-9 — Le canevas fait foi pendant la discussion, la copie du dépôt dès la validation.
- P-10 — Une personne nommée par projet valide, avec sa date sur chaque écran ; un lot délégué à un agent est marqué comme tel et reste à revoir.
- P-11 — Une nouvelle validation est demandée quand change ce que l'utilisateur voit, comprend ou peut faire ; une correction de texte ou de chiffre met la planche à jour sans elle.
- P-12 — Le lien se fait avec l'écran, qui garde son identité ; ses planches en sont les dessins, un par état ou par appareil `[terme]`. Écrit dans `CONTEXT.md`.
- P-13 — L'écran commun est dessiné une fois ; un contexte n'a sa variante que s'il change l'organisation de l'écran ou ses étapes `[terme]`. Écrit dans `CONTEXT.md`.

Tour 2, validé par le produit le 2027-01-01 (« Oui à tout »), à porter dans la spec :

- P-14 — Un écran a son propre type dans la nomenclature, `SCR`, sur le modèle des autres (`SCR_ALL_LIC-3`) ; les planches déjà nommées gardent leur nom de fichier.
- P-15 — Un contrôle arrête avant le développement un ticket qui touche un écran sans planche validée ; il ne vaut que pour les tickets écrits après la pose, et une exception porte sa raison et une planche à faire.
- P-16 — On dessine dès que les règles de l'écran sont tranchées, avant d'écrire la spec ; la spec et ses écrans se valident ensemble ; une question qui porte sur l'écran arrive avec son dessin.
- P-17 — Une seule proposition par écran ; deux ou trois seulement pour un vrai choix d'organisation.
- P-18 — Un changement du design system se valide une fois, sur sa page du canevas ; les planches suivent sans nouvelle validation.
- P-19 — La repasse du projet pilote commence par les contrats ; chaque écran part d'une capture du réel et se classe « à garder », « à retoucher » ou « à refaire », et le produit valide ce tri avant tout dessin.

Tour 3, validé par le produit le 2027-01-01 (« Oui à tout »). P-8 à P-25 sont portées par `docs/issues/maquette/maquette.spec.md` :

- P-20 — Aucun écran ne se dessine pour un persona que le produit n'a pas validé ; cinq personas au plus par projet ou par contexte `[terme]`.
- P-21 — Les parcours reviennent comme une liste dans le dépôt, hors d'Anchorpost `[terme]` ; la décision du 2026-11-14 qui les en retire tient.
- P-22 — La grille d'ergonomie a sept questions, les mêmes pour tous les projets ; un projet y ajoute ses principes.
- P-23 — Un second agent, étranger au dessin, passe la grille avant le produit, qui ne reçoit que les vrais choix.
- P-24 — Quatre états sont dessinés quand ils existent : normal, vide, refus ou erreur, chargé ; le mobile s'ajoute si le persona l'utilise.
- P-25 — Chaque livraison joint une capture de l'écran réel, que l'agent de revue compare à la planche ; aucune comparaison au pixel près.
- P-26 — 2027-01-01. La spec du chantier 1 est validée ; sa mise en œuvre se décide avec l'architecte qui crée le paquet des skills (`docs/programmes/preuves-sans-anchorpost.programme.md`). Écrit dans `docs/issues/maquette/maquette.spec.md` et dans `## Chantiers`.
- P-27 — 2027-01-01. Le programme ouvre ses PR dans `MAJ-agency/skills`, d'abord celle de la spec et de la carte, puis une par ticket, et l'architecte en donne l'ordre de fusion une fois chacune relue. Écrit dans cette ligne seule.

## Fog

- Le chantier 2 attend que le paquet des skills soit installé dans le projet pilote (A-16 de la spec) ; aucun projet n'a encore rendu compte de cette installation.
- _(tranché le 2027-01-01, A-15 à A-20 de la spec)_ La mise en œuvre du chantier 1 à côté du paquet des skills : où naissent les scripts, quand changent le type `SCR` et le gate `tickets`, dans quelle version. Demandé à l'architecte du paquet le 2027-01-01.
- _(tranché, P-8)_ Ce que couvre le premier chantier, et l'ordre des suivants.
- _(tranché, P-10 et P-11)_ Qui valide une maquette, et ce qui rend une validation caduque.
- _(tranché, P-9)_ Qui fait foi entre le canevas et le dépôt quand ils diffèrent.
- _(tranché, P-11)_ À partir de quand une modification d'écran demande une maquette.
- _(tranché, P-13)_ Comment une variante de contexte se rattache à l'écran commun.
- _(tranché, P-19)_ Jusqu'où va la repasse globale sur un projet en cours, et par quel module du projet pilote elle commence.
- _(tranché, P-14)_ L'identifiant d'un écran dans la nomenclature.
- _(tranché, P-15)_ Ce qui arrête un ticket à écran sans planche validée, et ce qu'il advient des tickets déjà écrits.
- _(tranché, P-16 et P-17)_ Le moment du grilling où l'on dessine, et le nombre de propositions.
- _(tranché, P-18)_ Ce que devient une planche validée quand le design system change.
- _(tranché, P-20 et P-21)_ Les personas et les parcours : ce qu'il en faut avant de dessiner, et où ils vivent.
- _(tranché, P-22 et P-23)_ La grille d'ergonomie du premier chantier, et qui la passe avant le produit.
- _(tranché, P-24)_ Les états qu'un écran a toujours en planche.
- _(tranché, P-25)_ La comparaison de l'écran codé à sa planche.

## Coût

| Rôle       | Ticket | Session                              | Modèle | Contexte max | Coût $    |
| ---------- | ------ | ------------------------------------ | ------ | ------------ | --------- |
| architecte | —      | architecte maquettes du 2027-01-01   | —      | à relever    | à relever |

## Passation

Aucune : l'architecte du 2027-01-01 est en cours.

## Journal

- 2027-01-01 — Carte créée. Plugin chargé en 10.16.0, marketplace en 11.0.1 : le fichier du marketplace est suivi ; aucune différence sur le rôle de l'architecte, hors une précision sur un banc.
- 2027-01-01 — CI (`analyse-ci`, lecture) : `skills`, 83 PR, attente 591 s, 1,63 CI complète par PR, échecs au plus 0,7 % ; `anchorpost`, 61 PR, attente 2 548 s (seuil de 15 min dépassé, analyse complète à lancer), 1,26 CI complète par PR, échecs au plus 3,8 % (`qualite`). Projet pilote, échantillon : 283 PR sur 357 : attente 1 939 s et échecs de `e2e` à 10,8 %, deux seuils dépassés, 1,51 CI complète par PR. Projet à plusieurs contextes, échantillon : 126 PR sur 1 264 : les trois indicateurs inconnus (commits de trois PR non lus), 33 runs refusés sans démarrer.
- 2027-01-01 — Relevé des écrans, par un sous-agent, avant le tour 1. Projet pilote : 824 tickets, 211 avec une ligne `Maquette:`, aucune ne désigne un fichier absent ; 48 tickets à écran sur 96 n'en ont pas ; 157 planches, dont 14 qu'aucun ticket ne cite et 28 absentes de la table du README ; 9 tickets nomment 10 planches jamais recopiées ; 17 liens de canevas distincts ; la validation est notée à quatre endroits, sans date ni statut par planche ; trois écrans ont changé après validation sans que leur planche suive, ou l'inverse. Projet à plusieurs contextes : 315 specs et 4 538 tickets sur sept contextes et le commun, 662 lignes `Maquette:` dont 42 citent une planche ou un prototype ; un même écran change de champs, d'étapes et de moyens de paiement selon le contexte, par configuration. Le gabarit de spec n'a aucune place pour un écran ou un parcours.
- 2027-01-01 — Tour 1 validé. Relevé pour le tour 2, projet pilote : le module des contrats est le plus avancé (53 tickets faits sur 56, un seul en cours ou prêt) ; planning et paie ont 34 et 27 tickets en cours ou prêts.
- 2027-01-01 — Tour 2 validé. `pnpm test` : 25 échecs dans ce conteneur, dus aux dépendances absentes et à l'historique git tronqué ; les deux complétés, les bancs en échec sont rejoués un à un.
- 2027-01-01 — Relevé pour le tour 3. Projet pilote : aucun persona écrit, sauf un responsable de secteur décrit dans un audit du planning ; 56 parcours dans sept cahiers de recette. Projet à plusieurs contextes : cinq personas dans un document, deux dans un autre. Dans Anchorpost, la notion de parcours a été retirée « pour le moment » par le produit le 2026-11-14.
- 2027-01-01 — Tour 3 validé, grilling fini. Vérifié pour la spec : les 157 planches du projet pilote s'affichent dans un navigateur, réseau coupé, aucune vide. Spec du chantier 1 écrite, soumise au produit.
- 2027-01-01 — Spec du chantier 1 validée par le produit. Question envoyée à l'architecte du paquet des skills ; aucun conducteur lancé.
- 2027-01-01 — Réponse de l'architecte du paquet : ordre, versions et fichiers à éviter inscrits dans la spec (A-15 à A-20). Essai sur un canevas jetable joué par l'architecte, concluant pour les couleurs et pour la protection des retouches (fait 8). Le nombre de sessions du compte est au plafond ce soir.
- 2027-01-01 — Accord du produit pour les PR du programme (P-27). PR de la spec et de la carte ouverte en brouillon, relue par un agent neuf avant l'ordre de fusion.
