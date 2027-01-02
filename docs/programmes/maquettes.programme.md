# Maquettes — carte du programme

Chaque écran d'un projet est dessiné et validé avant d'être codé, puis retrouvé d'un clic depuis sa feature, son ticket ou sa règle. Cette carte est la mémoire durable de l'architecte : une session cloud repart d'un conteneur neuf, seul ce qui est commité survit. Une session de suite lit cette carte, puis la source, et reprend à la phase écrite sans reposer une question tranchée.

## Fiche

Phase: suivi — chantier 1 : spec validée (P-26, P-28), tickets 1 et 2 livrés, ticket 3 écrit
Responsable: le responsable du produit
Architecte: architecte maquettes du 2027-01-01
Objectif: un skill générique dessine les écrans d'un projet dans un canevas, les fait valider avant le code et les relie aux features, aux tickets et aux règles, sur un projet neuf comme en cours de projet.
Dépôts: `MAJ-agency/skills` (le skill et ce qu'il pose) ; `MAJ-agency/anchorpost` (l'affichage d'un écran) ; le projet pilote et un projet à plusieurs contextes, lus pour l'instant sans écriture
Source: la conversation du produit avec cette session (2027-01-01), résumée dans `## Source` — entrée brute, ni spec ni décision
Capitaines: `skills` : capitaine skills du 2027-01-01, pour tous les programmes ; `anchorpost` : idem
Relecteurs: `skills` : absent (dépôt sans la chaîne)

## Source

Demande du produit, 2027-01-01 : améliorer nettement la recette des applications. Un agent doit vérifier les règles et les comportements possibles de l'utilisateur, porter un regard exigeant sur l'ergonomie selon le persona et le métier, et s'appuyer sur un design system clair, à jour et visible. Le plan proposé en réponse comptait quatre morceaux : le socle de contexte (personas, parcours), la recette fonctionnelle, la revue d'ergonomie et le design system. Le produit a ensuite demandé de griller le skill qui dessine les maquettes.

## Chantiers

L'ordre est celui de P-8.

| n°  | Chantier | Dépôt | Spec | Carte | Conducteur | État |
| --- | -------- | ----- | ---- | ----- | ---------- | ---- |
| 1   | Le skill `maquette` : dessiner, faire valider, relier | `skills` | [`maquette.spec.md`](../issues/maquette/maquette.spec.md) | — | l'architecte (A-21 de la spec) | spec validée (P-26, P-28), tickets 1 et 2 livrés, ticket 3 écrit |
| 2   | La repasse du projet pilote, module par module | projet pilote | — | — | — | après le 1 |
| 3   | L'affichage d'un écran dans Anchorpost | `anchorpost` | — | — | — | après le 2 |
| 4   | La revue d'ergonomie par persona | `skills` | — | — | — | après le 3 |

## Decisions-so-far

Toutes du 2027-01-01. Sauf mention, « spec » est `docs/issues/maquette/maquette.spec.md`.

Avant le premier tour :

- P-1 — Le projet pilote est le projet web et mobile qui a déjà ses planches dans son dépôt. Écrit dans cette ligne seule.
- P-2 — D'Impeccable, seul le détecteur est repris. Écrit dans la spec, « Hors périmètre » : il revient au chantier 4.
- P-3 — Un écran est lié à sa feature, à ses tickets et à leur nomenclature, pour l'afficher en un clic dans Anchorpost et pour une recette de meilleure qualité. Écrit dans la spec, « La fiche d'écran ».
- P-4 — Design et ergonomie se valident avant le développement, dès le grilling et à chaque règle, spec ou ticket qui change. Écrit dans la spec, « Le déroulé ordinaire ».
- P-5 — La méthode s'applique aussi en cours de projet, et permet une repasse globale. Écrit dans la spec, « La repasse d'un projet en cours ».
- P-6 — Le design system et les maquettes sont dans le même artefact. Écrit dans la spec, A-1.
- P-7 — Dans un projet à plusieurs contextes, les maquettes se tiennent par contexte. Écrit dans la spec, « Ce qu'on dessine ».

Tour 1 (« Oui à tout ») :

- P-8 — L'ordre des quatre chantiers, et une courte grille d'ergonomie dès le premier. Écrit dans `## Chantiers` et dans la spec, « La grille d'ergonomie ».
- P-9 — Qui fait foi, du canevas ou du dépôt. Écrit dans la spec, « Qui valide, et quand ».
- P-10 — Qui valide un écran, et ce que vaut une délégation. Écrit dans la spec, « Qui valide, et quand ».
- P-11 — Ce qui demande une nouvelle validation. Écrit dans la spec, « Qui valide, et quand ».
- P-12 — Le lien se fait avec l'écran, pas avec ses dessins `[terme]`. Écrit dans `CONTEXT.md` et dans la spec, « La fiche d'écran ».
- P-13 — Quand un contexte a sa variante `[terme]`. Écrit dans `CONTEXT.md` et dans la spec, « Ce qu'on dessine ».

Tour 2 (« Oui à tout ») :

- P-14 — Un écran a son propre type dans la nomenclature, `SCR` ; les planches déjà nommées gardent leur nom. Écrit dans `docs/issues/maquette/issues/1-le-type-scr.issue.md` et dans la spec, A-24.
- P-15 — Un contrôle arrête un ticket à écran sans planche validée, écrit après la pose ; une exception porte sa raison. Écrit dans la spec, A-3 et A-4.
- P-16 — Le moment du grilling où l'on dessine, et la validation de la spec avec ses écrans. Écrit dans la spec, « Le déroulé ordinaire ».
- P-17 — Le nombre de propositions par écran. Écrit dans la spec, « Ce qu'on dessine ».
- P-18 — La validation d'un changement du design system. Écrit dans la spec, « Qui valide, et quand », et A-5.
- P-19 — La repasse du projet pilote commence par son module métier le plus avancé, et le tri se valide avant tout dessin. Écrit dans cette ligne pour le module, dans la spec pour le tri, « La repasse d'un projet en cours ».

Tour 3 (« Oui à tout ») :

- P-20 — Pas de dessin sans persona validé, et un nombre borné de personas `[terme]`. Écrit dans `CONTEXT.md` et dans la spec, « Ce qu'on dessine », et A-12.
- P-21 — Les parcours reviennent comme une liste dans le dépôt, hors d'Anchorpost `[terme]` ; la décision du 2026-11-14 qui les en retire tient. Écrit dans `CONTEXT.md` et dans la spec, A-12.
- P-22 — Une grille de sept questions, la même pour tous les projets. Écrit dans la spec, « La grille d'ergonomie ».
- P-23 — Un second agent passe la grille avant le produit. Écrit dans la spec, « Le déroulé ordinaire », et A-11.
- P-24 — Les états et les appareils dessinés. Écrit dans la spec, « Ce qu'on dessine ».
- P-25 — Chaque livraison joint une capture de l'écran réel, comparée à la planche. Écrit dans la spec, « Ce que les autres skills en font », et A-25.

Après le grilling :

- P-26 — La spec du chantier 1 est validée ; sa mise en œuvre se décide avec l'architecte qui crée le paquet des skills (`docs/programmes/preuves-sans-anchorpost.programme.md`). Écrit dans la spec, A-15 à A-20, et dans `## Chantiers`.
- P-27 — Le programme ouvre ses PR dans `MAJ-agency/skills`, d'abord celle de la spec et de la carte, puis une par ticket, et l'architecte en donne l'ordre de fusion une fois chacune relue. Écrit dans cette ligne seule.
- P-28 — Le 2027-01-02, le découpage en sept tickets, les trois ajouts à la spec et le lancement du ticket 1 dans une session neuve sont validés. Écrit dans la spec, « Ordre de la mise en œuvre », « Qui valide, et quand », A-23 et A-25.

## Fog

- _(tranché le 2027-01-02, P-28)_ Les ajouts à la spec postérieurs à sa validation.
- Le chantier 2 attend que le paquet des skills soit installé dans le projet pilote (A-16 de la spec) ; aucun projet n'a encore rendu compte de cette installation.
- _(tranché le 2027-01-01, A-15 à A-20 de la spec)_ La mise en œuvre du chantier 1 à côté du paquet des skills : où naissent les scripts, quand changent le type `SCR` et le gate `tickets`, dans quelle version. Demandé à l'architecte du paquet le 2027-01-01.
- _(tranché le 2027-01-01, P-8)_ Ce que couvre le premier chantier, et l'ordre des suivants.
- _(tranché le 2027-01-01, P-10 et P-11)_ Qui valide une maquette, et ce qui rend une validation caduque.
- _(tranché le 2027-01-01, P-9)_ Qui fait foi entre le canevas et le dépôt quand ils diffèrent.
- _(tranché le 2027-01-01, P-11)_ À partir de quand une modification d'écran demande une maquette.
- _(tranché le 2027-01-01, P-13)_ Comment une variante de contexte se rattache à l'écran commun.
- _(tranché le 2027-01-01, P-19)_ Jusqu'où va la repasse globale sur un projet en cours, et par où elle commence.
- _(tranché le 2027-01-01, P-14)_ L'identifiant d'un écran dans la nomenclature.
- _(tranché le 2027-01-01, P-15)_ Ce qui arrête un ticket à écran sans planche validée, et ce qu'il advient des tickets déjà écrits.
- _(tranché le 2027-01-01, P-16 et P-17)_ Le moment du grilling où l'on dessine, et le nombre de propositions.
- _(tranché le 2027-01-01, P-18)_ Ce que devient une planche validée quand le design system change.
- _(tranché le 2027-01-01, P-20 et P-21)_ Les personas et les parcours : ce qu'il en faut avant de dessiner, et où ils vivent.
- _(tranché le 2027-01-01, P-22 et P-23)_ La grille d'ergonomie du premier chantier, et qui la passe avant le produit.
- _(tranché le 2027-01-01, P-24)_ Les états qu'un écran a toujours en planche.
- _(tranché le 2027-01-01, P-25)_ La comparaison de l'écran codé à sa planche.

## Coût

| Rôle       | Ticket | Session                              | Modèle | Contexte max | Coût $    |
| ---------- | ------ | ------------------------------------ | ------ | ------------ | --------- |
| architecte | —      | architecte maquettes du 2027-01-01   | —      | à relever    | à relever |
| ticket | 1 | skills maquette 1 du 2027-01-02 | Sonnet | 270 000 | 4,39 |
| ticket | 2 | skills maquette 2 du 2027-01-02 | Sonnet | 319 000 | 5,41 |

## Passation

Écrite le 2027-01-02 : le produit change d'architecte, la session de suite s'ouvre depuis un autre compte.

- **Chantier 1.** Tickets 1 et 2 dans `main`. Le ticket 3 est prêt, relu deux fois, et n'est pas commencé : sa session a été créée, son démarrage refusé par la limite de sessions du compte, puis archivée sans avoir rien fait. Aucune branche n'existe pour lui. Les tickets 4 à 7 restent à écrire, chacun quand son tour vient.
- **Chantiers 2 à 4.** Pas commencés.
- **Ce qui attend le produit.** Rien. Aucune question posée n'est sans réponse.
- **Sessions en vie.** Aucune du programme. Le capitaine de `skills` sert tous les programmes et reste sur l'ancien compte : il lit les ordres sur les PR, pas l'auteur.
- **Accords.** L'architecte du programme `preuves-sans-anchorpost` laisse passer le ticket 3 avant ses tickets `strategie-de-ci` 18 et `standard-documentation` 9, et prévient avant d'en lancer un. Il est prévenu avant les tickets 5 à 7 (spec, « Ordre de la mise en œuvre »).
- **À part.** L'analyse complète de la CI du projet pilote, due depuis le relevé du 2027-01-01, n'est pas faite.
- **L'environnement de la suite.** Les quatre dépôts de la fiche, avec le droit de pousser sur `skills`. Le canevas d'essai appartient à l'ancien compte ; il ne sert plus, son résultat est dans la spec (fait 8).

## Journal

- 2027-01-01 — Carte créée. Plugin chargé en 10.16.0, marketplace en 11.0.1 : le fichier du marketplace est suivi ; aucune différence sur le rôle de l'architecte, hors une précision sur un banc.
- 2027-01-01 — CI (`analyse-ci`, lecture) : `skills`, 83 PR, attente 591 s, 1,63 CI complète par PR, échecs au plus 0,7 % ; `anchorpost`, 61 PR, attente 2 548 s (seuil de 15 min dépassé, déjà analysée le 2026-12-30 par l'architecte de `strategie-de-ci`), 1,26 CI complète par PR, échecs au plus 3,8 % (`qualite`). Projet pilote, échantillon : 283 PR sur 357 : attente 1 939 s et échecs de `e2e` à 10,8 %, deux seuils dépassés, 1,51 CI complète par PR. Projet à plusieurs contextes, échantillon : 126 PR sur 1 264 : les trois indicateurs inconnus (commits de trois PR non lus), 33 runs refusés sans démarrer.
- 2027-01-01 — Relevé des écrans, par un sous-agent, avant le tour 1 : faits 1 à 3 et 5 de la spec. Le gabarit de spec n'a aucune place pour un écran ou un parcours.
- 2027-01-01 — Tour 1 validé.
- 2027-01-01 — Tour 2 validé. `pnpm test` : 25 échecs dans ce conteneur, dus aux dépendances absentes et à l'historique git tronqué ; les deux complétés, les bancs en échec sont rejoués un à un.
- 2027-01-01 — Relevé pour le tour 3 : fait 6 de la spec. Dans le projet à plusieurs contextes, deux documents décrivent déjà des personas. Dans Anchorpost, la notion de parcours a été retirée « pour le moment » par le produit le 2026-11-14.
- 2027-01-01 — Tour 3 validé, grilling fini. Affichage des planches hors du canevas vérifié (fait 4 de la spec). Spec du chantier 1 écrite, soumise au produit.
- 2027-01-01 — Spec du chantier 1 validée par le produit. Question envoyée à l'architecte du paquet des skills ; aucun conducteur lancé.
- 2027-01-01 — Réponse de l'architecte du paquet : ordre, versions et fichiers à éviter inscrits dans la spec (A-15 à A-20). Essai sur un canevas jetable joué par l'architecte, concluant pour les couleurs et pour la protection des retouches (fait 8). Le nombre de sessions du compte est au plafond ce soir.
- 2027-01-01 — Accord du produit pour les PR du programme (P-27). PR de la spec et de la carte ouverte en brouillon, relue par un agent neuf avant l'ordre de fusion.
- 2027-01-01 — Relecture de la PR par un agent neuf : aucun bloquant, huit corrections et neuf doutes, tous traités. Le contenu de P-9 à P-25 est écrit dans la spec, A-21 à A-25 ajoutées, découpage en sept tickets, ticket 1 écrit.
- 2027-01-02 — MAJ-agency/skills#426 (spec, carte, ticket 1) fusionnée à 7 h 40 UTC, contenu égal au sommet relu. Incident : CI verte la veille au soir, mais le réveil du capitaine de 19 h 20 UTC perdu, la limite de machines de l'organisation étant atteinte ; veille relancée par un message le lendemain, douze heures perdues. Suite : lire l'état du capitaine dès qu'une PR verte ne bouge plus.
- 2027-01-02 — Session du ticket 1 lancée. L'architecte du paquet n'a aucune PR sur ces fichiers et attend que celle-ci soit entrée ; la place de session est donnée par l'architecte d'un autre programme. Le compte est en alerte d'usage hebdomadaire jusqu'au 8 janvier, 2 h UTC : une session à la fois.
- 2027-01-02 — Ticket 1 livré : MAJ-agency/skills#427, fusionnée, `581719af` ; plugin 11.1.0, paquet 0.3.0. Contre-relecture : trois corrections demandées et faites ; la suite complète a ensuite trouvé un tableau mal aligné, corrigé avant l'ordre. Ticket 2 écrit, relu seul avant le code : cinq bloquants et cinq doutes corrigés.
- 2027-01-02 — MAJ-agency/skills#428 (ticket 2, carte) fusionnée, `3419ae2f`. Session du ticket 2 lancée à 9 h 41 UTC ; l'architecte du paquet garde deux de ses tickets après cette PR, à prévenir quand elle est entrée.
- 2027-01-02 — Ticket 2 livré : MAJ-agency/skills#429 ; paquet 0.4.0. Quatre tours de contre-relecture, suite complète verte. Un premier ordre de fusion retiré : l'analyse de sécurité de GitHub était rouge sur le sommet et n'avait pas été lue ; un ordre ne se donne plus sans avoir lu tous les contrôles du sommet, brouillon compris. Deux cas de banc et une précision de retrait passent au ticket 3, écrit, relu seul avant le code : cinq bloquants et quatre doutes corrigés.
- 2027-01-02 — MAJ-agency/skills#430 (ticket 3, carte) fusionnée, `a3cd7818`. Session du ticket 3 créée à 12 h 53 UTC, jamais démarrée : limite de sessions du compte, encore atteinte après la libération de trois places. Archivée pour qu'elle ne parte pas en double.
- 2027-01-02 — Passation à un nouvel architecte, autre compte, décidée par le produit.
