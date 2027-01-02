# Preuves des cas sans Anchorpost — carte du programme

Un projet au pivot 3 sans Anchorpost sait, pour chaque cas d'une règle, quel test écrire, à quel niveau, et une machine puis une revue vérifient que ce test existe au bon niveau. Cette carte est la mémoire durable de l'architecte : une session cloud repart d'un conteneur neuf, seul ce qui est commité survit. Une session de suite lit cette carte, puis la source, et reprend à la phase écrite sans reposer une question tranchée.

## Fiche

Phase: suivi — chantier 1 livré le 2026-12-17 (PR #300, plugin 9.54.0) ; chantier 2 : contrôle en place dans le projet client, en avertissement ; chantier 4, le paquet des skills, livré le 2026-12-23 (plugin 10.0.0) ; chantier 3 livré le 2026-12-26 (paquet des skills 0.1.1, CLI Anchorpost 2.0.5) ; chantier 5 : spec validée le 2026-12-27, tickets 1 et 2 faits le 2026-12-30 (paquet 0.2.0), ticket 5 repris par le chantier 6, tickets 3 et 4 après le compte rendu du premier projet, l'installation y étant en cours ; chantier 6, le retrait des tests des scripts copiés : spec validée le 2026-12-31 (P-24), ticket 3 fait le 2027-01-01 (MAJ-agency/skills#420, plugin 11.0.0), ticket 4, l'essai, fait le 2027-01-02 ; mise à niveau des projets ouverte (P-25), `anchorpost` en premier ; `Q-2` au produit
Responsable: le responsable du produit
Architecte: architecte preuves-sans-anchorpost du 2027-01-02 (mode « Auto » ; tient aussi le programme de la spec `strategie-de-ci`) ; précédents : architecte preuves-sans-anchorpost du 2027-01-01, arrêté par le produit le 2027-01-02 (mode « Auto », autre compte ; tenait aussi le programme de la spec `strategie-de-ci`), architecte preuves-sans-anchorpost du 2026-12-30, arrêté par le produit le 2026-12-31 (mode « Auto » ; `skills` et `anchorpost` en écriture), architecte preuves-sans-anchorpost du 2026-12-28, arrêté par le produit le 2026-12-29 (mode « Auto », autre compte ; dépôts `skills`, `anchorpost`, et les deux projets en lecture), et architecte preuves-sans-anchorpost du 2026-12-15, arrêté par le produit le 2026-12-28
Objectif: sans Anchorpost, chaque cas d'une règle reçoit son niveau de preuve exigé, calculé depuis la criticité, le ticket le porte, la session l'implémente, un contrôle et la revue le vérifient.
Dépôts: `MAJ-agency/skills` (chantier 1) ; le projet client sans Anchorpost (chantier 2, attaché à son tour) ; le projet suivi par Anchorpost (repose facultative) ; `MAJ-agency/anchorpost` (lu au chantier 1, écrit au chantier 3 seulement).
Source: le prompt de lancement du produit (2026-12-15), résumé dans `## Source` — entrée brute, ni spec ni décision.
Capitaines: `skills` : capitaine skills du 2027-01-02, pour tous les programmes ; précédents : capitaine skills du 2027-01-01, arrêté le 2027-01-02, et capitaine skills du 2026-12-30, archivé ; `anchorpost` : aucun de ce programme depuis le 2026-12-28
Relecteurs: `skills` : absent (dépôt sans la chaîne)

## Source

Prompt de lancement, 2026-12-15, résumé. Un projet au pivot 3 par son contrat (`"regles": { "schema": 3 }`), sans Anchorpost, a ses cas posés par le skill `criticite`, mais le niveau exigé de chaque cas (P0, P1, P2) n'est ni écrit, ni demandé au découpage, ni vérifié : la grille « criticité → niveau » ne vaut que pour un projet suivi par Anchorpost, le gate `tickets` et la revue ne jugent la preuve suffisante qu'avec l'index. Référence à reproduire : la CLI Anchorpost (`apps/cli/src/build/cases.ts`, `requiredLevels` et `casesOf` ; `apps/cli/src/proofs/categories.ts` ; `apps/cli/src/proofs/scan.ts`, dont on ne reprend que le simple : étiquette sur `it`, `test` ou `describe`, test mort sans valeur de preuve). Point de départ du chantier 1 : la PR #300 (brouillon, en conflit, numérotée 9.49.0), qui apporte `preuves-cas.mjs` sans le niveau.

Grille de la CLI : basse ou à classer, une preuve par cas ; moyenne, une preuve P1 ou P2 pour un refus ou une entrée invalide ; haute, en plus, une preuve P2 pour un cas normal.

## Chantiers

Dans l'ordre où ils se font.

| n°  | Chantier                                                                       | Dépôt                  | Spec                                                                                                                                                   | Carte                        | Conducteur                          | État                                                                                                                                                                                                                                                                                                                                                                                                    |
| --- | ------------------------------------------------------------------------------ | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | La grille, le niveau exigé, le contrôle et la revue, sans index                | `skills`               | [`criticite-sans-anchorpost.spec.md`](../issues/criticite-sans-anchorpost/criticite-sans-anchorpost.spec.md), amendée par le ticket 3                  | sans carte de chantier (A-2) | l'architecte (A-2)                  | livré le 2026-12-17 (PR #300)                                                                                                                                                                                                                                                                                                                                                                           |
| 2   | Repose dans le projet client sans Anchorpost, premier passage                  | le projet client       | —                                                                                                                                                      | —                            | l'architecte du projet client (P-4) | contrôle des preuves en place sur `develop`, en avertissement (relevé du 2026-12-28)                                                                                                                                                                                                                                                                                                                    |
| —   | Repose facultative dans le projet suivi par Anchorpost                         | ce projet              | —                                                                                                                                                      | —                            | —                                   | à proposer au produit (P-1)                                                                                                                                                                                                                                                                                                                                                                             |
| 4   | Le paquet des skills, d'abord le calcul des preuves                            | `skills`               | [`paquet-des-skills.spec.md`](../issues/paquet-des-skills/paquet-des-skills.spec.md)                                                                   | —                            | l'architecte                        | spec validée le 2026-12-18 (P-8) ; ticket 1 fait, `0.0.1` publiée sur GitHub Packages (P-10, P-11) ; ticket 2 fait, `0.1.0` publiée avec le calcul des preuves (P-12) ; livré le 2026-12-23 : ticket 3 fait, le plugin 10.0.0 utilise le paquet (MAJ-agency/skills#362, MAJ-agency/skills#364) ; tickets 4 et 5 faits (MAJ-agency/skills#390, MAJ-agency/skills#391)                                    |
| 3   | La CLI Anchorpost sur la grille commune du paquet des skills (P-15)            | `skills`, `anchorpost` | [`cli-sur-la-grille-commune.spec.md`](../issues/cli-sur-la-grille-commune/cli-sur-la-grille-commune.spec.md)                                           | sans carte de chantier       | l'architecte                        | premier pas avant le ticket 3 du chantier 4 (P-13) : `SPEC_ALL_ANC-4.62`, la CLI telle qu'elle est sur GitHub Packages, fait le 2026-12-23, `2.0.4` publiée (anchorpost#517) ; spec validée le 2026-12-26 (P-16) ; livré le 2026-12-26 : ticket 1 fait, `0.1.1` publiée (MAJ-agency/skills#370, MAJ-agency/skills#372) ; ticket prévu 2 fait, `SPEC_ALL_ANC-4.63`, CLI `2.0.5` publiée (anchorpost#521) |
| 5   | Les scripts des tickets et de la documentation dans le paquet des skills (P-5) | `skills`               | [`tickets-et-documentation-dans-le-paquet.spec.md`](../issues/tickets-et-documentation-dans-le-paquet/tickets-et-documentation-dans-le-paquet.spec.md) | —                            | l'architecte                        | spec validée le 2026-12-27 (P-18) ; ticket 1 fait le 2026-12-30 (P-20, MAJ-agency/skills#403) ; ticket 2 fait le 2026-12-30 (P-23, MAJ-agency/skills#414), `0.2.0` publiée ; ticket 5 repris par le chantier 6 (P-24) ; tickets 3 et 4 après le compte rendu du premier projet (P-17)                                                                                                                                                                                                                                                                                      |
| 6   | Les tests des scripts copiés quittent les projets, puis les scripts passent dans le paquet (P-24) | `skills` | [`tests-des-scripts-copies.spec.md`](../issues/tests-des-scripts-copies/tests-des-scripts-copies.spec.md) | — | l'architecte | spec validée le 2026-12-31 (P-24), sa question Q-2 ouverte ; tickets 1 et 2 faits le 2026-12-31 (MAJ-agency/skills#418, MAJ-agency/skills#417) ; ticket 3 fait le 2027-01-01 (MAJ-agency/skills#420, plugin 11.0.0) ; ticket 4, l'essai, fait le 2027-01-02 ; ticket 5, le mode d'emploi corrigé, prêt |

## Decisions-so-far

Décisions du produit :

- P-1 — 2026-12-15, prompt de lancement. Sans Anchorpost, la chaîne tient de bout en bout : le skill `criticite` pose criticité et cas, inchangé ; chaque cas reçoit un niveau exigé calculé (criticité de la règle, genre du cas), jamais écrit à la main ; le conducteur le reporte dans le ticket ; un contrôle et la revue vérifient. Avec un index, le script compare son compte à l'index et signale chaque écart. Aux chantiers 1 et 2, le dépôt `anchorpost` n'est pas touché ; une seule grille partout, celle des skills, viendra au chantier 3. La repose dans le projet suivi par Anchorpost se propose, elle ne se fait pas d'office. Écrit dans cette carte ; le ticket 3 l'écrit dans la spec.

- P-2 — 2026-12-15. Ticket 3 : un troisième passage de relecture seule, puis le lancement, même avec des constats, une fois ceux-ci corrigés. Écrit dans `## Comments` du ticket 3.

- P-3 — 2026-12-17. Les deux alertes Aikido de la PR #300 (`preuves-cas.mjs`, lignes 121 et 727) sont écartées comme fausses alertes, par une réponse « @AikidoSec ignore » sur chaque fil, postée par l'architecte. Écrit sur la PR #300.

- P-4 — 2026-12-17. Le chantier 2 se fait maintenant, avec `maj-skills`, et c'est l'architecte du projet client qui le mène, sur un prompt que le produit lui transmet ; un kit de skills sur mesure du projet reprendra plus tard les mêmes fichiers. Écrit dans ce prompt, hors du dépôt.

- P-5 — 2026-12-17 (amendée par P-15 pour la CLI Anchorpost, précisée par P-24 pour l'ordre). Un seul calcul des preuves à terme : il entre dans un paquet des skills, qui commence par ce calcul et sa grille ; les autres scripts posés par les skills y entrent ensuite, famille par famille. Le chantier 3 devient : la CLI Anchorpost utilise ce paquet. L'architecte de ce programme ouvre le chantier du paquet. Écrit dans `## Chantiers`.

- P-6 — 2026-12-18. Le paquet des skills est privé à l'organisation `maj-agency` : seuls ses comptes l'installent, avec une clé de lecture. Écrit dans la spec `paquet-des-skills` et dans `## Fog`.

- P-7 — 2026-12-18. La CLI Anchorpost devient privée elle aussi, pour dépendre du paquet des skills : seuls les comptes de `maj-agency` l'installent, avec une clé de lecture. Revient sur la publication publique de la CLI (Anchorpost `ADR_ALL_ARC-16`). Écrit dans `## Chantiers` (chantier 3) et dans `## Fog`.

- P-8 — 2026-12-18. La spec du chantier 4 est validée : paquet privé sur ~~npmjs.com~~ (registre remplacé par P-11), d'abord le calcul des preuves, trois tickets. Écrit dans l'en-tête de `docs/issues/paquet-des-skills/paquet-des-skills.spec.md`.

- P-9 — 2026-12-18. Le paquet des skills n'a pas de licence : il est privé, pas open source. Répond à Q-1 ; écrit dans la spec `paquet-des-skills`, `## Questions au produit`.

- P-10 — 2026-12-18. Le ticket 1 du chantier 4 se lance après deux passages de relecture seule corrigés, sans troisième passage. Écrit dans `## Comments` de `docs/issues/paquet-des-skills/issues/1-paquet-vide-et-sonde.issue.md`.

- P-11 — 2026-12-21. Le paquet des skills et la CLI Anchorpost sont publiés sur GitHub Packages, privés à l'organisation, et non sur npmjs.com : l'organisation npm `maj-agency` n'a pas d'offre payante. Remplace le registre de P-8. Écrit dans la spec `paquet-des-skills` (`A-11`, `## Ce que fait le produit`), dans `## Chantiers` (chantiers 3 et 4) et dans le ticket 1.
- P-12 — 2026-12-22. Le ticket 2 du chantier 4 se lance après un troisième passage de relecture seule, choisi par le produit après deux passages corrigés. Fichier : `docs/issues/paquet-des-skills/issues/2-calcul-et-grille-dans-le-paquet.issue.md`.
- P-13 — 2026-12-22. La CLI Anchorpost passe d'abord sur GitHub Packages, telle qu'elle est, par un ticket d'`anchorpost` (`SPEC_ALL_ANC-4.62`, décision `A-494` de sa carte) ; le ticket 3 du chantier 4 vient ensuite ; le chantier 3, où la CLI utilise le calcul du paquet, reste après, sans urgence. Règle la question de `## Fog` sur l'ordre de la ligne de scope.
- P-14 — 2026-12-23. La session du ticket 3 du chantier 4 se lance dès la fusion du ticket, sans autre question. Écrit dans `## Comments` de `docs/issues/paquet-des-skills/issues/3-le-plugin-passe-au-paquet.issue.md`.
- P-15 — 2026-12-26. La CLI Anchorpost partage avec le paquet des skills la grille seule, pas la lecture des tests. Amende P-5. Écrit dans `docs/issues/cli-sur-la-grille-commune/cli-sur-la-grille-commune.spec.md` et dans `## Chantiers`.
- P-16 — 2026-12-26. La spec du chantier 3 est validée. Écrit dans `docs/issues/cli-sur-la-grille-commune/cli-sur-la-grille-commune.spec.md`. La CLI Anchorpost reste privée (P-7) : la dépendance qui motivait P-7 n'a plus lieu (`A-14` de cette spec), la distribution ne change pas (P-11).
- P-17 — 2026-12-27 (amendée par P-20 pour le ticket 1, puis par P-23 pour les tickets 2 et 5). La spec du premier lot de scripts à entrer dans le paquet, ceux des tickets et de la documentation, se prépare sans attendre l'installation du paquet dans un premier projet ; le code attend le compte rendu de cette installation. Écrit dans `docs/issues/tickets-et-documentation-dans-le-paquet/tickets-et-documentation-dans-le-paquet.spec.md` et dans `## Chantiers`.
- P-18 — 2026-12-27. La spec du chantier 5 est validée, sa question Q-2 comprise. Écrit dans `docs/issues/tickets-et-documentation-dans-le-paquet/tickets-et-documentation-dans-le-paquet.spec.md` et dans `## Chantiers`.
- P-19 — 2026-12-29. Dans le premier projet, une session ajoute le paquet à la place du produit, avec un jeton de lecture qu'il enregistre lui-même dans l'environnement des sessions. Écrit dans `## Journal`.
- P-20 — 2026-12-30 (amendée par P-23 pour les tickets 2 et 5). Le ticket 1 du chantier 5 se lance sans attendre le compte rendu du premier projet ; les tickets suivants l'attendent. Amende P-17. Écrit dans `docs/issues/tickets-et-documentation-dans-le-paquet/tickets-et-documentation-dans-le-paquet.spec.md` et dans `## Chantiers`.
- P-21 — 2026-12-30. Les contrôles d'un lot rouge ne sont pas relancés avant la dichotomie, pour le moment. Écrit dans `docs/issues/scripts-communs-a-tous/issues/8-un-lot-attend-sa-ci-sans-borne.issue.md`.
- P-22 — 2026-12-30. Le capitaine attend la CI d'un lot aussi longtemps qu'elle tourne, et la lit moins souvent après une heure. Écrit dans `docs/issues/scripts-communs-a-tous/scripts-communs-a-tous.spec.md` (`A-6` à `A-9`) et son ticket 8.
- P-23 — 2026-12-30 (le ticket 5 est remplacé, P-24). Le produit lève l'attente du compte rendu du premier projet pour l'entrée des scripts de contrôle dans le paquet, tickets 2 et 5 du chantier 5 ; les tickets 3 et 4 l'attendent toujours. Amende P-17 et P-20. Écrit dans `docs/issues/tickets-et-documentation-dans-le-paquet/tickets-et-documentation-dans-le-paquet.spec.md` et dans `## Chantiers`.
- P-24 — 2026-12-31. Les tests des scripts copiés quittent les projets, puis les scripts passent dans le paquet, famille par famille ; l'essai se fait sur le dépôt d'essai avant tout vrai projet. Précise P-5. Écrit dans `docs/issues/tests-des-scripts-copies/tests-des-scripts-copies.spec.md`, dans `docs/issues/tickets-et-documentation-dans-le-paquet/tickets-et-documentation-dans-le-paquet.spec.md` et dans `## Chantiers`.
- P-25 — 2027-01-02. Les tests copiés quittent les projets maintenant, un projet à la fois. Répond à `Q-1` ; écrit dans `docs/issues/tests-des-scripts-copies/tests-des-scripts-copies.spec.md`.
- P-26 — 2027-01-02. L'architecte pose lui-même l'ordre de fusion des PR de ses deux programmes dans `skills`, après les avoir relues. Écrit ici.

Décisions de l'architecte :

- A-1 — La clé du contrat est `regles.preuves`, valeurs `observe` (défaut, avertit) et `enforce` (refuse). Raison : c'est la forme que propose le prompt, elle se place à côté de `regles.schema` et reprend les deux mots de l'exigence de preuves d'Anchorpost.
- A-2 — Le chantier 1 tient en un ticket hors chantier (ticket 3 de `criticite-sans-anchorpost`), sans conducteur : l'architecte en tient la place. Raison : un seul ticket, qui reprend une PR existante ; un conducteur n'ajouterait qu'un relais.
- A-3 — Le ticket 3 reprend la branche de la PR #300 : mise à jour avec `main` par un merge, version renumérotée. Raison : le prompt le demande, et la branche porte déjà le comptage et ses bancs.
- A-4 — Les choix techniques du ticket 3 (forme du fichier de grille, repose, sorties des commandes, portée du contrôle, causes de la comparaison) sont tranchés dans ses décisions. Écrit dans `docs/issues/criticite-sans-anchorpost/issues/3-niveau-exige-des-cas.issue.md` et dans la spec. Raison : un choix technique se tranche dans le ticket qui le code, pas dans la carte.

## Fog

- Dette gelée pour les cas sans preuve d'avant la repose, ou rattrapage complet avant `enforce` : posée au produit par l'architecte du projet client, après le premier passage (P-4).
- Repose facultative dans le projet suivi par Anchorpost : à proposer au produit, chantier 1 fini.
- _(tranché le 2026-12-26, P-15)_ Chantier 3 et l'amendement de `RULE_ALL_ANC-28` : la règle n'est pas amendée, `A-17` de `docs/issues/cli-sur-la-grille-commune/cli-sur-la-grille-commune.spec.md`.
- _(tranché le 2026-12-18, P-6)_ Le paquet des skills est privé ; son nom, sa numérotation, son registre et ses clés sont tranchés dans la spec `paquet-des-skills`.
- _(tranché le 2026-12-22)_ Une session cloud installe-t-elle un paquet privé ? Oui : la sonde, `## Comments` de `docs/issues/paquet-des-skills/issues/1-paquet-vide-et-sonde.issue.md`.
- L'installation du paquet à part (`paquet-des-skills.mjs`) n'a pas de délai maximal face à un registre qui ne répond pas : relevé par le premier projet le 2026-12-29, à traiter avec son compte rendu.
- Les versions de la CLI Anchorpost publiées sur npmjs.com avant P-11 : les laisser, les déprécier ou les retirer. À poser au produit.
- Le jeton `read:packages` des sessions cloud et des postes : sa durée, et qui le renouvelle. À poser au produit avant la première repose.
- _(tranché, A-1)_ Le nom et les valeurs de la clé du contrat.

## Coût

<!-- La colonne « Session » porte le libellé de la session, unique dans le dépôt : « <rôle> <ticket, chantier ou programme> du <date> », jamais son identifiant ; on la retrouve par `list_sessions` et ses étiquettes. Une session qui en suit une autre du même libellé le même jour ajoute un rang, « architecte <programme> du <date> (2) ». -->

| Rôle      | Ticket                        | Session                                          | Modèle | Contexte max | Coût $ |
| --------- | ----------------------------- | ------------------------------------------------ | ------ | ------------ | ------ |
| ticket    | `criticite-sans-anchorpost` 3 | ticket criticite-sans-anchorpost 3 du 2026-12-15 | Opus   | 606 k        | 60,2   |
| ticket    | `paquet-des-skills` 1         | ticket paquet-des-skills 1 du 2026-12-18         | Opus   | 409 k        | 24,83  |
| ticket    | `paquet-des-skills` 2         | ticket paquet-des-skills 2 du 2026-12-22         | Opus   | 432 k        | 15,31  |
| capitaine | —                             | capitaine skills du 2026-12-22                   | Sonnet | 129 k        | 0,87   |
| capitaine | —                             | capitaine skills du 2026-12-22 (2)               | Sonnet | 111 k        | 0,39   |
| capitaine | —                             | capitaine skills du 2026-12-22 (3)               | Sonnet | 122 k        | 0,76   |
| capitaine | —                             | capitaine skills du 2026-12-22 (4)               | Sonnet | 123 k        | 0,60   |
| ticket    | `SPEC_ALL_ANC-4.62`           | ticket SPEC_ALL_ANC-4.62 du 2026-12-22           | Sonnet | 368 k        | 7,14   |
| capitaine | —                             | capitaine anchorpost du 2026-12-22               | Sonnet | 554 k        | 26,42  |
| ticket    | `paquet-des-skills` 3         | ticket paquet-des-skills 3 du 2026-12-23         | Opus   | 591 k        | 25,48  |
| capitaine | —                             | capitaine skills du 2026-12-23                   | Sonnet | 141 k        | 1,33   |
| ticket    | `cli-sur-la-grille-commune` 1 | ticket cli-sur-la-grille-commune 1 du 2026-12-26 | Sonnet | 265 k        | 4,68   |
| ticket    | `SPEC_ALL_ANC-4.63`           | ticket SPEC_ALL_ANC-4.63 du 2026-12-26           | Opus   | 370 k        | 13,63  |
| capitaine | —                             | capitaine anchorpost du 2026-12-28               | Sonnet | 253 k        | 4,41   |
| architecte | —                             | architecte preuves-sans-anchorpost du 2026-12-15 | —      | —            | —      |
| architecte | —                             | architecte preuves-sans-anchorpost du 2026-12-28 | —      | 234 k        | 14,29  |
| ticket    | `tickets-et-documentation-dans-le-paquet` 1 | ticket tickets-et-documentation-dans-le-paquet 1 du 2026-12-30 | Sonnet | 211 k | 1,94 |
| ticket    | `scripts-communs-a-tous` 9 | ticket scripts-communs-a-tous 9 du 2026-12-30 | Opus | 264 k | 11,03 |
| ticket    | `tickets-et-documentation-dans-le-paquet` 2 | ticket tickets-et-documentation-dans-le-paquet 2 du 2026-12-30 | Sonnet | 291 k | 2,80 |
| ticket    | `scripts-communs-a-tous` 8 | ticket scripts-communs-a-tous 8 du 2026-12-30 | Opus | 349 k | 12,08 |
| ticket    | — | report de l'attente d'un lot dans un premier projet, du 2026-12-30 | Opus | 347 k | 31,36 |
| ticket    | `tests-des-scripts-copies` 1 | ticket tests-des-scripts-copies 1 du 2026-12-31 | Opus | 361 k | 7,83 |
| ticket    | `tests-des-scripts-copies` 2 | ticket tests-des-scripts-copies 2 du 2026-12-31 | Opus | 247 k | 9,70 |
| ticket    | `tests-des-scripts-copies` 3 | ticket tests-des-scripts-copies 3 du 2026-12-31 | Opus | 222 k | 10,35 (relevé d'étape, avant la fin de son dernier tour) |
| capitaine | — | capitaine skills du 2026-12-30 | Sonnet | 348 k | 10,29 |
| architecte | — | architecte preuves-sans-anchorpost du 2026-12-30 | — | 349 k | 106,26 |
| ticket    | `tests-des-scripts-copies` 3 | ticket tests-des-scripts-copies 3 du 2027-01-01 | Opus | 400 k | 12,92 |
| ticket    | `scripts-communs-a-tous` 11 | ticket scripts-communs-a-tous 11 du 2027-01-01 | Opus | 442 k | 7,60 |
| ticket    | `scripts-communs-a-tous` 12 | ticket scripts-communs-a-tous 12 du 2027-01-01 | Opus | 659 k | 15,40 |
| ticket    | `tests-des-scripts-copies` 4 | essai du retrait du 2027-01-01 | Opus | 463 k | 23,41 |
| sonde     | `tests-des-scripts-copies` 4 | démarrage d'une session neuve, du 2027-01-02 | Haiku | 96 k | 0,01 |
| capitaine | — | capitaine skills du 2027-01-01 | Sonnet | 260 k | 6,03 |
| architecte | — | architecte preuves-sans-anchorpost du 2027-01-01 | Opus | 331 k | 88,12 (relevé avant la remise du prompt de suite) |
| capitaine | — | capitaine skills du 2027-01-02 | Sonnet | à relever | à relever |
| ticket    | `tests-des-scripts-copies` 5 | ticket tests-des-scripts-copies 5 du 2027-01-02 | Sonnet | 256 k | 4,18 |
| ticket    | `socles-ci-circleci` 8 | ticket socles-ci-circleci 8 du 2027-01-02 | Sonnet | 142 k | 0,73 |
| ticket    | `defauts-capitaine-precontrole` 4 | ticket defauts-capitaine-precontrole 4 du 2027-01-02 | Opus | 386 k | 9,15 |
| ticket    | `pose-du-socle` 2 | ticket pose-du-socle 2 du 2027-01-02 | Sonnet | à relever | à relever |

## Passation

Le 2027-01-02, le produit demande la passation à un nouvel architecte, sur un autre compte. L'architecte sortant tenait aussi le programme de la spec [`strategie-de-ci`](../issues/strategie-de-ci/strategie-de-ci.spec.md), que le successeur reprend.

- **Chantier 6** : les tickets 1 à 4 sont faits. Le compte rendu de l'essai est sous les `## Comments` du ticket 4. Le ticket 5 est prêt et relu ; il passe avant toute mise à niveau d'un projet.
- **Attend le produit** : `Q-2` de la spec du retrait ; un moment pour le second essai de l'installation (ticket 5 de `strategie-de-ci`).
- **Sessions** : toutes celles du compte sortant sont arrêtées ; celles du successeur sont dans `## Coût`.
- **Avec le programme `maquettes`** : son ticket 3 change `paquet/` et les listes de tests. `strategie-de-ci` 18, `standard-documentation` 9 et `lecture-blocked-by` 1 touchent les mêmes fichiers : se coordonner avec son architecte avant d'en lancer un.
- **Avant le ticket 3 du chantier 5** : une PR ne doit pas fournir elle-même la grille qui la juge.

## Journal

- 2026-12-15 — Programme ouvert. Plugin 9.51.0 (marketplace à jour). PR #300 relevée : brouillon, en conflit avec `main`, sommet `ec2aca0`.
- 2026-12-15 — Ticket 3 écrit et spec amendée (sous-agent). Premier passage de relecture seule : sept bloquants, un doute, corrigés. Second passage : six bloquants nouveaux, corrigés ; le ticket repasse `needs-triage`, comme la procédure le veut, et un troisième passage attend le produit.
- 2026-12-15 — Le produit choisit un troisième passage, puis le lancement (P-2). Troisième passage : cinq bloquants et un doute, corrigés ; ticket `ready-for-agent`. Session du ticket 3 lancée, sur la branche de la PR #300.
- 2026-12-15 — Le produit gèle la documentation de `skills` jusqu'à la consolidation (P-1 de `docs/issues/documenter-sur-skills/`, PR #306). Les PR déjà ouvertes finissent : #300 et #303 n'attendent pas. Un capitaine de `skills` est en vie ; la session du ticket 3 est prévenue.
- 2026-12-15 — ~~Le banc « copies-reformatees 1 » échoue aussi sur `main`.~~ Faux : la session du ticket 3 l'a rejoué avec les dépendances installées, il passe.
- 2026-12-15 — PR #300 livrée au sommet `51df2fe` : 2 223 tests, aucun échec ; essai sur une copie du projet suivi par Anchorpost : 89 cas, aucun écart avec l'index. Mise à jour avec `main` au tour donné par l'orchestrateur de la file (version 9.54.0, sommet `d69f07b`).
- 2026-12-15 — Le capitaine renvoie #300 : le contrôle « Aikido Security: check code » signale des lectures de fichier comme une attaque possible. La session ajoute la garde `cheminSur`, testée ; deux alertes restent (`preuves-cas.mjs`, lignes 121 et 727), lues par l'architecte : fausses alertes, chaque lecture passe par la garde. Aikido n'est pas un contrôle exigé de `main`, mais le capitaine ne fusionne pas en rouge. Le mode automatique refuse aux sessions la réponse « @AikidoSec ignore » : décision posée au produit.
- 2026-12-15 — Gel de la documentation de `skills` levé (PR #311, 9.53.1). Sur l'ordre de l'orchestrateur, la carte (#303) passe avant #300.
- 2026-12-17 — Le produit écarte les deux alertes Aikido (P-3). #300 mise à jour avec `main` au tour donné par l'orchestrateur, sommet `ca07d0c`, CI complète verte. Le check-run « perimetre » reste affiché `in_progress` après sa réussite, et le capitaine ne fusionne pas sur ce statut : l'architecte relance ce seul job, qui rend un check-run terminé.
- 2026-12-17 — #300 fusionnée dans `main` à 12 h 01 UTC (`d9f3c42`), arbre identique au sommet `ca07d0c` ; plugin 9.54.0 au marketplace, grille et script présents. Session du ticket 3 archivée. Chantier 1 livré.
- 2026-12-17 — Le produit confie le chantier 2 à l'architecte du projet client (P-4) : cette session ne peut pas lui écrire, il tourne sur un autre compte. Le produit décide un seul calcul dans un paquet des skills (P-5).
- 2026-12-18 — Chantier 4 ouvert. Le produit choisit un paquet des skills privé (P-6), puis une CLI Anchorpost privée elle aussi (P-7) : un paquet public ne peut pas dépendre d'un paquet privé.
- 2026-12-18 — Spec du chantier 4 écrite (sous-agent), PR #331 ; validée par le produit (P-8). La licence du paquet (Q-1) reste ouverte.
- 2026-12-18 — Le produit tranche Q-1 : pas de licence (P-9). Il crée la clé de la première publication et l'enregistre comme secret `NPM_TOKEN_PREMIERE` du dépôt (non vérifiable par l'architecte : le proxy refuse la lecture des secrets).
- 2026-12-18 — Ticket 1 écrit (sous-agent), deux passages de relecture seule (neuf bloquants et trois doutes, puis cinq et trois), corrigés. Le produit lance sans troisième passage (P-10).
- 2026-12-18 — PR #336 (paquet vide, workflow de publication, banc) contre-relue conforme et fusionnée.
- 2026-12-21 — Le produit enregistre le secret `NPM_TOKEN` ; l'essai à blanc passe. La publication réelle est refusée par npmjs.com (`E402` : paquets privés réservés aux offres payantes) ; rien n'est publié. Le produit choisit GitHub Packages pour le paquet et pour la CLI Anchorpost (P-11).
- 2026-12-22 — PR #351 fusionnée : la sonde du ticket 1 réussit sur ses quatre points (paquet privé, session cloud par le jeton `read:packages` du proxy, CI d'un autre dépôt de l'organisation, worktree du capitaine). Ticket 1 fait, `0.0.1` publiée.
- 2026-12-22 — Ticket 2 écrit (sous-agent), deux passages de relecture seule (dix constats, puis six), corrigés ; troisième passage décidé par le produit (P-12) : un doute, tranché. PR #354 (le ticket) fusionnée.
- 2026-12-22 — PR #355 (le code) : CodeQL signale le motif `seul`, repris tel quel du plugin, polynomial une fois exporté en bibliothèque ; la session le corrige dans `paquet/` seul, avec un test, et l'alerte Aikido est écartée comme pour #300 (P-3). Contre-relue conforme, fusionnée.
- 2026-12-22 — `0.1.0` publiée depuis `main` et installée par le job `installer` ; PR #356 (compte rendu) fusionnée. Ticket 2 fait.
- 2026-12-22 — Deux capitaines tournent un moment sur `skills` ; l'architecte arrête le sien et le relance quand l'autre a fini.
- 2026-12-22 — Le produit fixe l'ordre (P-13) : la CLI d'abord. Ticket `SPEC_ALL_ANC-4.62` écrit (sous-agent), deux passages de relecture seule (cinq bloquants et trois doutes, puis trois doutes), tranchés ; anchorpost#516 fusionnée ; un capitaine et la session du ticket lancés sur `anchorpost`.
- 2026-12-23 — anchorpost#517 et anchorpost#518 fusionnées : la CLI `2.0.4` est sur GitHub Packages et s'installe depuis une session cloud. Session du ticket et capitaine d'`anchorpost` archivés.
- 2026-12-23 — Ticket 3 du chantier 4 écrit (sous-agent) ; `A-12` ajoutée à la spec. Deux passages de relecture seule (cinq bloquants et deux doutes, puis quatre bloquants), corrigés. Lancement dès la fusion (P-14).
- 2026-12-23 — MAJ-agency/skills#361 (le ticket 3) fusionnée, session du ticket lancée. MAJ-agency/skills#362 (le registre, plugin 9.72.0) : un bloquant à la contre-relecture, une raison attribuée à tort à une ADR d'Anchorpost, corrigé ; fusionnée.
- 2026-12-23 — MAJ-agency/skills#364 (le calcul, plugin 10.0.0) contre-relue conforme, fusionnée ; MAJ-agency/skills#365 (compte rendu) fusionnée. Ticket 3 fait, chantier 4 livré. Ce qui n'a jamais été vérifié est dans `## Comments` de `docs/issues/paquet-des-skills/issues/3-le-plugin-passe-au-paquet.issue.md`.
- 2026-12-23 — Session du ticket 3 archivée. Le coût du capitaine du 2026-12-23 est relevé avant ses deux dernières fusions.
- 2026-12-26 — Chantier 3 ouvert par le produit. Le relevé montre deux lectures des tests très différentes et une grille identique ; le produit choisit de partager la grille seule (P-15). Spec écrite, puis validée (P-16). Ticket 1 écrit.
- 2026-12-26 — MAJ-agency/skills#370 et MAJ-agency/skills#372 fusionnées : ticket 1 fait, paquet `0.1.1` publié et installé. Session archivée.
- 2026-12-26 — `SPEC_ALL_ANC-4.63` écrit, deux passages de relecture seule corrigés ; anchorpost#519 (le ticket) puis anchorpost#521 (le code, contre-relue conforme) fusionnées. Aikido signale une lecture de fichier sur anchorpost#521, contrôle non exigé de `develop` : fausse alerte selon la session et l'architecte ; l'écarter est posé au produit.
- 2026-12-26 — CLI `2.0.5` publiée et installée depuis une session cloud ; les résultats sont dans `## Comments` de `SPEC_ALL_ANC-4.63`. Chantier 3 livré, session du ticket archivée.
- 2026-12-26 — Le capitaine d'`anchorpost` lancé par ce programme sert aussi un autre programme : il reste en vie, son coût n'est pas relevé ici.
- 2026-12-26 — À la demande du produit, l'architecte lui remet un prompt pour installer le paquet dans un premier projet, mené par un architecte d'un autre compte ; son compte rendu est attendu.
- 2026-12-27 — Spec du chantier 5 rédigée et soumise au produit, avec sa question Q-2.
- 2026-12-27 — Spec du chantier 5 validée (P-18).
- 2026-12-27 — Ticket 1 du chantier 5 écrit, deux passages de relecture seule (deux bloquants corrigés, puis aucun).
- 2026-12-27 — Un premier projet signale un défaut du paquet 0.1.1 ; corrigé par le ticket 4 du chantier 4 (`A-28`).
- 2026-12-28 — Version 0.1.2 du paquet publiée. Le produit accepte un réglage de l'emplacement du paquet (`A-29`, ticket 5 du chantier 4).
- 2026-12-28 — MAJ-agency/skills#391 (ticket 5 du chantier 4, plugin 10.7.0) fusionnée. Le capitaine d'`anchorpost` du 2026-12-22 est relevé par un autre, arrêté le même jour.
- 2026-12-28 — Le produit arrête le programme, puis le reprend avec un nouvel architecte, sur un autre compte.
- 2026-12-28 — Relevé du nouvel architecte. Premier projet : l'installation dans un dossier à part est commencée ; elle attend que le produit ajoute le paquet depuis son poste. Le compte rendu (P-17) n'est pas écrit.
- 2026-12-28 — Une session d'un autre programme corrige dans `skills` des scripts que le ticket 1 du chantier 5 copie (`ticket-libre`, `vagues`, `archiver-tickets`, `next-id`) : le ticket 1 part après sa fusion.
- 2026-12-29 — MAJ-agency/skills#397 (plugin 10.9.0, corrections communes de scripts) relue par l'architecte, 254 tests rejoués sans échec, fusionnée par le produit.
- 2026-12-29 — Premier projet : le paquet 0.1.2 est ajouté par une session (P-19), contrôles du projet verts. Une session neuve joue l'essai d'installation en lecture seule : six étapes sans échec. L'essai de déploiement reste à faire.
- 2026-12-29 — La limite de sessions simultanées de l'organisation bloque plusieurs heures l'essai du premier projet et le capitaine de `skills`.
- 2026-12-29 — Passation à un nouvel architecte, sur demande du produit.
- 2026-12-30 — Un nouvel architecte reprend le programme. Coût de l'architecte du 2026-12-28 : relevé avant la fin de sa passation, il est donc incomplet. L'accès en lecture au paquet est vérifié, version 0.1.2.
- 2026-12-30 — Premier projet : son architecte ne signale qu'un défaut du paquet, celui de `## Fog` sur le délai d'installation. L'installation y attend une autre livraison, sans date ; le registre injoignable et le déploiement sans jeton ne sont pas essayés.
- 2026-12-30 — Ticket 1 du chantier 5 relu contre `main` : six des seize scripts copiés ont changé avec MAJ-agency/skills#397, sans import nouveau ; ses décisions tiennent. Session lancée (P-20), après trois refus du service de création des sessions.
- 2026-12-30 — CI de `skills` : aucun seuil du skill `analyse-ci` dépassé. CI d'`anchorpost` : analyse complète jouée, attente médiane de 2 620 s sur 74 runs complets du 2026-12-17 au 2026-12-30, au-dessus du seuil ; la suite revient au programme `strategie-de-ci`.
- 2026-12-30 — MAJ-agency/skills#403 (ticket 1 du chantier 5) contre-relue sans bloquant, trois retouches vérifiées, fusionnée. Aucune version publiée.
- 2026-12-30 — Ticket 2 du chantier 5 écrit, puis coupé : les contrôles restent au ticket 2, la comparaison des copies passe au ticket 5. Le produit les lance sans attendre le compte rendu (P-23).
- 2026-12-30 — Défauts de la file de fusion signalés par le premier projet : lots relevés, P-21 et P-22 prises, ticket 8 de `scripts-communs-a-tous` écrit.
- 2026-12-30 — MAJ-agency/skills#413 (ticket 8 de `scripts-communs-a-tous`, plugin 10.14.0) fusionnée.
- 2026-12-30 — MAJ-agency/skills#414 (ticket 2 du chantier 5) fusionnée ; paquet `0.2.0` publié.
- 2026-12-30 — MAJ-agency/skills#415 (ticket 9 de `scripts-communs-a-tous`, plugin 10.14.1) fusionnée.
- 2026-12-31 — Spec `tests-des-scripts-copies` validée (P-24) : chantier 6 ouvert, tickets 1 et 2 écrits, ticket 5 du chantier 5 clos sans être codé.
- 2026-12-31 — MAJ-agency/skills#418 (ticket 1 du chantier 6, plugin 10.15.0) et MAJ-agency/skills#417 (ticket 2, plugin 10.16.0) fusionnées. Tickets 3 et 4 écrits, puis relus seuls par un agent neuf : deux bloquants, corrigés.
- 2026-12-31 — Passation à un nouvel architecte, autre compte, demandée par le produit : le quota hebdomadaire du compte est épuisé, la session du ticket 3 du chantier 6 s'est arrêtée en cours de travail.
- 2027-01-01 — Un nouvel architecte reprend le programme, et celui de `strategie-de-ci`. Capitaine de `skills` et session du ticket 3 du chantier 6 lancés. MAJ-agency/skills#419 (tickets 3 et 4 du chantier 6) fusionnée.
- 2027-01-01 — CI de `skills`, du 2026-12-19 au 2027-01-01 : attente médiane de 597 s, 1,65 CI complète par PR, aucun seuil dépassé. CI d'`anchorpost` : attente médiane de 2 548 s, au-dessus du seuil, déjà analysée le 2026-12-30.
- 2027-01-01 — MAJ-agency/skills#420 (ticket 3 du chantier 6, plugin 11.0.0) contre-relue conforme et fusionnée. MAJ-agency/skills#421 (cinq tickets de défauts relevés) fusionnée.
- 2027-01-01 — Un défaut de la file de fusion, reproduit par l'architecte, devient le ticket 11 de `scripts-communs-a-tous` ; MAJ-agency/skills#422 (plugin 11.0.1) contre-relue conforme et fusionnée. Sessions des deux tickets archivées.
- 2027-01-01 — Le plafond de sessions du compte retarde deux départs, puis le capitaine, de vingt minutes à une demi-heure. Trois constats de l'architecte du premier projet deviennent le ticket 1 de `conduite-des-sessions`.
- 2027-01-01 — MAJ-agency/skills#424 (documentation) et MAJ-agency/skills#423 (ticket 12 de `scripts-communs-a-tous`, plugin 11.0.2) fusionnées, la seconde contre-relue conforme après un renvoi du capitaine : un test jugeait le code de sortie d'une seule version de git. Session du ticket 12 archivée.
- 2027-01-01 — Essai du retrait commencé. Ses constats vont au ticket 5 du chantier 6 et au ticket 1 de `repose-regime-8-defauts`. Ticket 13 de `scripts-communs-a-tous` écrit. L'architecte du programme `maquettes` consulte celui-ci sur le paquet : ses scripts neufs y naîtront, et le ticket 3 du chantier 5 ne le retarde pas.
- 2027-01-01 — La repose du dépôt d'essai, contre-relue conforme, est fusionnée par le produit ; son contenu est celui du sommet relu.
- 2027-01-02 — L'essai du retrait est fini : la mesure 1 est fusionnée par le produit, et la CI qui suit la fusion ne rejoue rien. Ticket 4 fait.
- 2027-01-02 — MAJ-agency/skills#425 entrée. Ticket 5 du retrait trié, relu, prêt.
- 2027-01-02 — MAJ-agency/skills#431 entrée. `Q-1` du retrait posée au produit.
- 2027-01-02 — Passation à un nouvel architecte, autre compte, demandée par le produit. Le capitaine de `skills` s'arrête après l'entrée de la PR de passation.
- 2027-01-02 — Un nouvel architecte reprend le programme, et celui de `strategie-de-ci`. Accès en écriture vérifié, plugin 11.1.0 à jour. Capitaine de `skills` et session du ticket 5 du chantier 6 lancés.
- 2027-01-02 — CI de `skills`, du 2026-12-20 au 2027-01-02 : attente médiane de 569 s, 1,54 CI complète par PR, aucun seuil dépassé. CI d'`anchorpost` : attente médiane de 2 449 s, 1,22 CI complète par PR, attente au-dessus du seuil, déjà analysée le 2026-12-30.
- 2027-01-02 — CI du premier projet : les trois indicateurs sont inconnus. Le plafond d'appels arrête la lecture à 120 PR sur 1 507.
- 2027-01-02 — Tickets prêts relus contre `main` avant leur lancement. `hooks-git-absents` 1 était livré par MAJ-agency/skills#342 : clos. `dependances-hors-sujet` 1 est codé dans MAJ-agency/skills#402, ouverte : pas de session. `pose-du-socle` 2 est récrit ; il part après `socles-ci-circleci` 8, qui change le même fichier de test. Sessions de `socles-ci-circleci` 8 et de `defauts-capitaine-precontrole` 4 lancées.
- 2027-01-02 — MAJ-agency/skills#434 et MAJ-agency/skills#439 entrées (plugin 11.2.0). Le mode « Auto » a refusé l'ordre de fusion à deux sessions de ticket ; le produit le confie à l'architecte (P-26).
- 2027-01-02 — `Q-1` tranchée (P-25). Premier projet : `anchorpost`, chaîne posée en 9.51.0. La comparaison de ses copies, sans rien modifier, en nomme 20 à trancher. Sa mise à niveau attend l'entrée du ticket 5.
- 2027-01-02 — MAJ-agency/skills#437, MAJ-agency/skills#438 et MAJ-agency/skills#440 entrées (plugin 11.2.1) : le mode d'emploi de la mise à niveau est corrigé. MAJ-agency/skills#442, le ticket 2 de `pose-du-socle`, est relue et ordonnée ; sa pose complète révèle un défaut, écrit au ticket 3.
- 2027-01-02 — `anchorpost` : les deux tickets de sa mise à niveau sont écrits et relus. Ils attendent l'accord du produit sur les fichiers sensibles et sur la dépendance, et l'accès du dépôt au paquet.
