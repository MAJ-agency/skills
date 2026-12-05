# Chaîne et Aikido : carte du programme

Ce programme rend la chaîne de production moins chère et plus rapide. Il suit l'analyse du 4 décembre 2026 : diagnostic du coût de la relecture et de la CI, plus la place qu'Aikido peut prendre. Cette carte est la mémoire durable de l'architecte : une session cloud repart d'un conteneur neuf, et seul ce qui est commité survit. Une session de suite lit cette carte, puis la source. Elle reprend à la phase écrite et ne repose aucune question déjà tranchée.

## Fiche

Phase: suivi — lots D et A livrés (#230, #231 ; #233 à #235, 9.10.0) ; lots B et C en attente du produit (A-2)
Responsable: le responsable du produit
Architecte: architecte chaine-aikido du 2026-12-04 (session ouverte par le produit depuis l'application, mode « Auto », dépôts `skills`, `anchorpost`, le deuxième et le troisième projet)
Objectif: réduire le coût en jetons et en minutes de CI de la chaîne, et son délai de livraison, sans baisser ce qu'un vert prouve.
Dépôts: `MAJ-agency/skills` (le plugin). Les projets ne reçoivent les changements que par une repose du plugin, faite par leur propre architecte ou leur propre ticket.
Source: l'analyse « chaîne et Aikido » du 2026-12-04 et les mesures CircleCI du même jour, tenues hors du dépôt (elles nomment des projets clients). Leur plan d'action est résumé dans `## Source`. C'est une entrée brute, ni une spec ni une décision.
Capitaines: `skills` : capitaine skills du 2026-12-04 (lancé à 23 h 05 UTC ; procédure d'un dépôt sans la chaîne, donnée en entier dans son prompt)
Relecteurs: `skills` : absent (dépôt sans la chaîne)

## Source

Le plan d'action de l'analyse, réduit à ce qui touche le plugin :

- **Lot A, la passe de forme (T10).** Le nom et le principe sont décidés (P-1).
- **Lot B, empêcher la forme de relancer des tours.**
  - Chaque bloquant porte une justification : ce qu'un agent coderait différemment.
  - Plafond automatique au troisième refus.
  - Proposé, non décidé.
- **Lot C, réduire le coût d'un tour.** Proposé, non décidé :
  - T1, valeurs par défaut du gabarit ;
  - T2, à partir du deuxième tour, ne relire que le delta ;
  - T3, un seul axe pour une PR de documentation ;
  - T5, cadrer par vague.
- **Lot D, la CI.** Choix de la CI à la pose et drapeaux par job. Livré (#230).
- **Mesure de la CI** (action 16). Faite le 2026-12-04, en lecture seule. Constats :
  - le deuxième projet porte 99 % des crédits ;
  - 19 % des crédits sont perdus en passages annulés ;
  - `develop` n'y a jamais été vert sur la semaine ;
  - la mutation coûte presque rien.
- **Hors plugin, chez les projets :**
  - chemins sensibles `scripts/ci/**` ;
  - retour du troisième projet et d'`anchorpost` sur GitHub Actions ;
  - branchement d'Aikido.

  Ce travail revient à l'architecte de chaque projet, pas à ce programme.

## Chantiers

Pas de conducteur : des tickets hors chantier, lancés par l'architecte (A-1).

| n°  | Chantier                       | Dépôt    | Spec                          | Conducteur   | État                                                                                                                                                                                                                                 |
| --- | ------------------------------ | -------- | ----------------------------- | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | Lot D : CI choisie à la pose   | `skills` | —                             | l'architecte | fusionné (#230, 9.7.0)                                                                                                                                                                                                               |
| 2   | CI du dépôt en jobs parallèles | `skills` | —                             | l'architecte | fusionné (#231, 9.7.1)                                                                                                                                                                                                               |
| 3   | Lot A : passe de forme         | `skills` | `docs/issues/passe-de-forme/` | l'architecte | spec et trois tickets en série, prêts après cinq relectures par un agent neuf, entrés dans `main` (#232) ; ticket 1 fusionné (#233, 9.8.0) ; ticket 2 fusionné (#234, 9.9.0) ; ticket 3 fusionné (#235, 9.10.0) ; **chantier livré** |

## Decisions-so-far

Décisions du produit :

- P-1 — (2026-12-04) Lot A : un skill `passe-de-forme`.
  - Les relecteurs notent les défauts de forme et leur correction dans leur verdict ; la passe les applique en une PR.
  - Trois gardes : corrections des verdicts seulement, documentation seulement, aucun changement de sens.
  - Le conducteur la déclenche en fin de vague au-delà d'un seuil, toujours avant la livraison, et à la demande avant une recette.
  - Relecture légère de sa PR.
- P-2 — (2026-12-04) La règle « dans le doute, le défaut bloque » est gardée.
- P-3 — (2026-12-04) La mutation reste hebdomadaire. Ses survivants donneront plus tard des tickets automatiques (`## Fog`).
- P-4 — (2026-12-04) Retour du troisième projet et d'`anchorpost` sur GitHub Actions. Les réglages d'administrateur sont faits par le produit. La config CircleCI est retirée du troisième projet.
- P-5 — (2026-12-04) Le nettoyage des workflows du deuxième projet attend (« on verra plus tard »).
- P-6 — (2026-12-04, mandat) « continuer tout le travail autant que tu peux jusqu'à demain […] ouvre-toi un capitaine et go ».

Décisions de l'architecte :

- A-1 — Pas de conducteur ni de sujet. Des tickets hors chantier, lancés par l'architecte et relus par un agent neuf. Raison : `skills` n'a pas la chaîne (ni `develop`, ni `.claude/chaine.json`). C'est l'usage des programmes précédents de ce dépôt.
- A-2 — Les lots B et C ne sont pas écrits avant une décision du produit. Raison : ils changent le coût et la sévérité de la relecture, donc ce que le produit paie et ce qu'il reçoit. Ce n'est pas un choix technique.
- A-3 — La carte, la spec et les tickets du programme entrent dans `main` par une PR de documentation, fusionnée par le capitaine. Les sessions de ticket ne partent qu'ensuite. Raison : une session lancée lit `main`.

## Fog

- Lots B et C : à faire décider par le produit. Question à poser au réveil du produit, avec la recommandation :
  - valider T1 et T3, qui sont sans risque sur ce qu'un vert prouve ;
  - mesurer avant T2 (action 15).
- Tickets automatiques pour les survivants de mutation (P-3). Plus tard, sans date. Ils vivent dans `socle-tests`.
- Chemins sensibles `scripts/ci/**` dans les deux projets clients (action 4). C'est à proposer à l'architecte de chaque projet. Ce n'est pas un travail du plugin.

## Coût

| Session                                | Rôle       | Coût relevé                                            |
| -------------------------------------- | ---------- | ------------------------------------------------------ |
| architecte chaine-aikido du 2026-12-04 | architecte | 68,93 $ au 2026-12-04 23 h UTC (contexte 314 k jetons) |
| capitaine skills du 2026-12-04         | capitaine  | à relever                                              |

## Passation

Au réveil du produit, les décisions à lui demander :

1. Fusionner `skills#229`. C'est le correctif de la relecture, relu et juste, avec la CI verte. Toute relecture du troisième projet est arrêtée sans lui, dont sa PR #54 (retrait de CircleCI). Le mode « Auto » a refusé que l'architecte pose l'ordre : le produit pose le label `à-fusionner` et le commentaire `à-fusionner au sommet f84599529fac1e78000b37ae901179096cbc6998`.
2. Lots B et C. Recommandation : valider T1 et T3, et mesurer (action 15) avant T2 et le lot B.
3. Passe de forme, Q-1 et Q-4 (spec `passe-de-forme`). La réponse par défaut est livrée : la livraison à la main n'est pas gardée, et la vague suivante attend la passe.
4. Dans le troisième projet, après la fusion de #54 : supprimer le contexte CircleCI de lecture GitHub et révoquer son jeton.

À la relève, la session de suite :

1. lit cette carte ;
2. relève le capitaine par `list_sessions` (tag `role:capitaine`, titre « Skills — Capitaine de fusion ») ;
3. reprend le chantier 3 à son état.

Elle ne pose au produit que les questions de `## Fog`.

## Journal

- 2026-12-05 2 h 48 UTC — #235 (ticket 3, 9.10.0) fusionnée ; lot A livré en entier, environ 19 $ de sessions de ticket ; session archivée. Plus rien dans `skills` ne se lance sans décision du produit.
- 2026-12-05 2 h 06 UTC — #234 (ticket 2, 9.9.0) fusionnée, CI verte ; session archivée ; ticket 3 lancé (Opus, base `main`).
- 2026-12-05 1 h 13 UTC — #233 (ticket 1, 9.8.0) fusionnée par le capitaine ; session du ticket 1 archivée ; ticket 2 lancé (Sonnet, base `main`).
- 2026-12-05 0 h 43 UTC — Contrôle de vie.
  - Ticket 1 de la passe de forme : PR #233 poussée, bancs en cours, 11,40 $.
  - Dans le troisième projet, toute relecture est arrêtée tant que `skills#229` n'est pas fusionnée. Son Relecteur s'est arrêté (519 k de contexte), et sept PR attendent, dont celle qui retire CircleCI (#54, CI verte). La fusion de `#229` attend l'accord du produit : le mode « Auto » a refusé que je pose l'ordre.
- 2026-12-05 0 h 10 UTC — #232 fusionnée par le capitaine. Session du ticket passe-de-forme 1 lancée (Opus, base `main`).
- 2026-12-05 vers 0 h 30 UTC — Lot A : cinq tours de relecture par un agent neuf, tous les bloquants repris ; décisions A-11, A-12, A-15 révisées dans la spec. Tickets prêts.
- 2026-12-04 23 h 52 UTC — Contrôle de vie.
  - Le capitaine `skills` tourne. Aucune PR n'a l'ordre de fusion.
  - Lot A : la spec et trois tickets sont écrits, puis repris après trois relectures par un agent neuf. Un quatrième tour est en cours.
  - Hors programme, le troisième projet : la PR qui retire la config CircleCI est ouverte (P-4) et sa relecture est demandée.
  - `anchorpost#469` (SOC-1.28 wontfix) est fusionnée.
  - Le correctif `skills#229` de l'architecte du troisième projet (relecture en sortie 12 depuis la 9.6.0) est relu et juste. Le mode « Auto » a refusé que je pose son ordre de fusion : il attend le produit.
- 2026-12-04 23 h UTC — Mode architecte ouvert par le produit (P-6). Carte écrite. Capitaine de `skills` lancé. Spec et ticket du lot A confiés à un sous-agent.
- 2026-12-04 — PR #230 (9.7.0, lot D et CI choisie à la pose) et PR #231 (9.7.1, CI du dépôt en jobs parallèles, environ 18 min ramenées à 9 min) fusionnées.
- 2026-12-04 — Mesure CircleCI faite en lecture seule (action 16). Le rapport reste hors du dépôt.
