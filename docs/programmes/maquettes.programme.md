# Maquettes — carte du programme

Chaque écran d'un projet est dessiné et validé avant d'être codé, puis retrouvé d'un clic depuis sa feature, son ticket ou sa règle. Cette carte est la mémoire durable de l'architecte : une session cloud repart d'un conteneur neuf, seul ce qui est commité survit. Une session de suite lit cette carte, puis la source, et reprend à la phase écrite sans reposer une question tranchée.

## Fiche

Phase: grilling — tour 1 posé au produit le 2027-01-01, réponses attendues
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

Le découpage est une question du grilling (`## Fog`).

| n°  | Chantier | Dépôt | Spec | Carte | Conducteur | État |
| --- | -------- | ----- | ---- | ----- | ---------- | ---- |

## Decisions-so-far

Décisions du produit, avant le premier tour (2027-01-01), toutes à porter dans la spec :

- P-1 — Le projet pilote est le projet web et mobile qui a déjà ses planches dans son dépôt.
- P-2 — D'Impeccable, seul le détecteur est repris.
- P-3 — Un écran est lié à sa feature, à ses tickets et à leur nomenclature. Raisons du produit : afficher un écran en un clic dans Anchorpost, et une recette de meilleure qualité.
- P-4 — Les maquettes se font dès le grilling, et à chaque règle fonctionnelle nouvelle, spec ou ticket modifiés ; design et ergonomie se valident à ce moment, avant le développement.
- P-5 — La méthode s'applique aussi en cours de projet, et permet une repasse globale : design system, maquettes, puis refonte des interfaces.
- P-6 — Le design system et les maquettes sont dans le même artefact.
- P-7 — Dans un projet à plusieurs contextes, les maquettes se tiennent par contexte.

## Fog

- Ce que couvre le premier chantier, et l'ordre des suivants.
- Qui valide une maquette, et ce qui rend une validation caduque.
- Qui fait foi entre le canevas et le dépôt quand ils diffèrent.
- À partir de quand une modification d'écran demande une maquette.
- Comment une variante de contexte se rattache à l'écran commun.
- Jusqu'où va la repasse globale sur un projet en cours.

## Coût

| Rôle       | Ticket | Session                              | Modèle | Contexte max | Coût $    |
| ---------- | ------ | ------------------------------------ | ------ | ------------ | --------- |
| architecte | —      | architecte maquettes du 2027-01-01   | —      | à relever    | à relever |

## Passation

Aucune : l'architecte du 2027-01-01 est en cours.

## Journal

- 2027-01-01 — Carte créée. Plugin chargé en 10.16.0, marketplace en 11.0.1 : le fichier du marketplace est suivi ; aucune différence sur le rôle de l'architecte, hors une précision sur un banc.
- 2027-01-01 — CI (`analyse-ci`, lecture) : `skills`, 83 PR, attente 591 s, 1,63 CI complète par PR, échecs au plus 0,7 % ; `anchorpost`, 61 PR, attente 2 548 s (seuil de 15 min dépassé, analyse complète à lancer), 1,26 CI complète par PR, échecs au plus 3,8 % (`qualite`). Les deux autres dépôts : relevé en cours (357 et 1 264 PR fusionnées à lire).
- 2027-01-01 — Relevé des écrans, par un sous-agent, avant le tour 1. Projet pilote : 824 tickets, 211 avec une ligne `Maquette:`, aucune ne désigne un fichier absent ; 48 tickets à écran sur 96 n'en ont pas ; 157 planches, dont 14 qu'aucun ticket ne cite et 28 absentes de la table du README ; 9 tickets nomment 10 planches jamais recopiées ; 17 liens de canevas distincts ; la validation est notée à quatre endroits, sans date ni statut par planche ; trois écrans ont changé après validation sans que leur planche suive, ou l'inverse. Projet à plusieurs contextes : 315 specs et 4 538 tickets sur sept contextes et le commun, 662 lignes `Maquette:` dont 42 citent une planche ou un prototype ; un même écran change de champs, d'étapes et de moyens de paiement selon le contexte, par configuration. Le gabarit de spec n'a aucune place pour un écran ou un parcours.
