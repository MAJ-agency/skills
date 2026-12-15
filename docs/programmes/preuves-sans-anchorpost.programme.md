# Preuves des cas sans Anchorpost — carte du programme

Un projet au pivot 3 sans Anchorpost sait, pour chaque cas d'une règle, quel test écrire, à quel niveau, et une machine puis une revue vérifient que ce test existe au bon niveau. Cette carte est la mémoire durable de l'architecte : une session cloud repart d'un conteneur neuf, seul ce qui est commité survit. Une session de suite lit cette carte, puis la source, et reprend à la phase écrite sans reposer une question tranchée.

## Fiche

Phase: suivi — chantier 1 : PR #300 livrée, en attente de la décision du produit sur deux alertes Aikido
Responsable: le responsable du produit
Architecte: architecte preuves-sans-anchorpost du 2026-12-15 (mode « Auto » ; dépôts `skills`, `anchorpost` en lecture, le projet suivi par Anchorpost en lecture)
Objectif: sans Anchorpost, chaque cas d'une règle reçoit son niveau de preuve exigé, calculé depuis la criticité, le ticket le porte, la session l'implémente, un contrôle et la revue le vérifient.
Dépôts: `MAJ-agency/skills` (chantier 1) ; le projet client sans Anchorpost (chantier 2, attaché à son tour) ; le projet suivi par Anchorpost (repose facultative) ; `MAJ-agency/anchorpost` (lu au chantier 1, écrit au chantier 3 seulement).
Source: le prompt de lancement du produit (2026-12-15), résumé dans `## Source` — entrée brute, ni spec ni décision.
Capitaines: `skills` : « skills — Capitaine de fusion », lancé le 2026-12-15 à 13 h 46 UTC par l'architecte « définitions d'agents »
Relecteurs: `skills` : absent (dépôt sans la chaîne)

## Source

Prompt de lancement, 2026-12-15, résumé. Un projet au pivot 3 par son contrat (`"regles": { "schema": 3 }`), sans Anchorpost, a ses cas posés par le skill `criticite`, mais le niveau exigé de chaque cas (P0, P1, P2) n'est ni écrit, ni demandé au découpage, ni vérifié : la grille « criticité → niveau » ne vaut que pour un projet suivi par Anchorpost, le gate `tickets` et la revue ne jugent la preuve suffisante qu'avec l'index. Référence à reproduire : la CLI Anchorpost (`apps/cli/src/build/cases.ts`, `requiredLevels` et `casesOf` ; `apps/cli/src/proofs/categories.ts` ; `apps/cli/src/proofs/scan.ts`, dont on ne reprend que le simple : étiquette sur `it`, `test` ou `describe`, test mort sans valeur de preuve). Point de départ du chantier 1 : la PR #300 (brouillon, en conflit, numérotée 9.49.0), qui apporte `preuves-cas.mjs` sans le niveau.

Grille de la CLI : basse ou à classer, une preuve par cas ; moyenne, une preuve P1 ou P2 pour un refus ou une entrée invalide ; haute, en plus, une preuve P2 pour un cas normal.

## Chantiers

Dans l'ordre où ils se font.

| n°  | Chantier                                                        | Dépôt            | Spec                                                                                                                                  | Carte                        | Conducteur         | État                          |
| --- | --------------------------------------------------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------- | ------------------ | ----------------------------- |
| 1   | La grille, le niveau exigé, le contrôle et la revue, sans index | `skills`         | [`criticite-sans-anchorpost.spec.md`](../issues/criticite-sans-anchorpost/criticite-sans-anchorpost.spec.md), amendée par le ticket 3 | sans carte de chantier (A-2) | l'architecte (A-2) | ticket 3 à écrire             |
| 2   | Repose dans le projet client sans Anchorpost, premier passage   | le projet client | —                                                                                                                                     | —                            | —                  | attend le chantier 1          |
| —   | Repose facultative dans le projet suivi par Anchorpost          | ce projet        | —                                                                                                                                     | —                            | —                  | à proposer au produit (P-1)   |
| 3   | La CLI Anchorpost lit la grille du projet                       | `anchorpost`     | —                                                                                                                                     | —                            | —                  | attend la décision du produit |

## Decisions-so-far

Décisions du produit :

- P-1 — 2026-12-15, prompt de lancement. Sans Anchorpost, la chaîne tient de bout en bout : le skill `criticite` pose criticité et cas, inchangé ; chaque cas reçoit un niveau exigé calculé (criticité de la règle, genre du cas), jamais écrit à la main ; le conducteur le reporte dans le ticket ; un contrôle et la revue vérifient. Avec un index, le script compare son compte à l'index et signale chaque écart. Aux chantiers 1 et 2, le dépôt `anchorpost` n'est pas touché ; une seule grille partout, celle des skills, viendra au chantier 3. La repose dans le projet suivi par Anchorpost se propose, elle ne se fait pas d'office. Écrit dans cette carte ; le ticket 3 l'écrit dans la spec.

- P-2 — 2026-12-15. Ticket 3 : un troisième passage de relecture seule, puis le lancement, même avec des constats, une fois ceux-ci corrigés. Écrit dans `## Comments` du ticket 3.

Décisions de l'architecte :

- A-1 — La clé du contrat est `regles.preuves`, valeurs `observe` (défaut, avertit) et `enforce` (refuse). Raison : c'est la forme que propose le prompt, elle se place à côté de `regles.schema` et reprend les deux mots de l'exigence de preuves d'Anchorpost.
- A-2 — Le chantier 1 tient en un ticket hors chantier (ticket 3 de `criticite-sans-anchorpost`), sans conducteur : l'architecte en tient la place. Raison : un seul ticket, qui reprend une PR existante ; un conducteur n'ajouterait qu'un relais.
- A-3 — Le ticket 3 reprend la branche de la PR #300 : mise à jour avec `main` par un merge, version renumérotée. Raison : le prompt le demande, et la branche porte déjà le comptage et ses bancs.
- A-4 — Les choix techniques du ticket 3 (forme du fichier de grille, repose, sorties des commandes, portée du contrôle, causes de la comparaison) sont tranchés dans ses décisions. Écrit dans `docs/issues/criticite-sans-anchorpost/issues/3-niveau-exige-des-cas.issue.md` et dans la spec. Raison : un choix technique se tranche dans le ticket qui le code, pas dans la carte.

## Fog

- Dette gelée pour les cas sans preuve d'avant la repose, ou rattrapage complet avant `enforce` : à poser au produit avant le passage à `enforce` du chantier 2.
- Repose facultative dans le projet suivi par Anchorpost : à proposer au produit, chantier 1 fini.
- Chantier 3 et l'amendement de `RULE_ALL_ANC-28` : à poser au produit, chantier 1 fini.
- _(tranché, A-1)_ Le nom et les valeurs de la clé du contrat.

## Coût

<!-- La colonne « Session » porte le libellé de la session, unique dans le dépôt : « <rôle> <ticket, chantier ou programme> du <date> », jamais son identifiant ; on la retrouve par `list_sessions` et ses étiquettes. Une session qui en suit une autre du même libellé le même jour ajoute un rang, « architecte <programme> du <date> (2) ». -->

| Rôle   | Ticket                        | Session                                          | Modèle | Contexte max | Coût $          |
| ------ | ----------------------------- | ------------------------------------------------ | ------ | ------------ | --------------- |
| ticket | `criticite-sans-anchorpost` 3 | ticket criticite-sans-anchorpost 3 du 2026-12-15 | Opus   | 559 k        | 47,3 (en cours) |

## Passation

Aucune.

## Journal

- 2026-12-15 — Programme ouvert. Plugin 9.51.0 (marketplace à jour). PR #300 relevée : brouillon, en conflit avec `main`, sommet `ec2aca0`.
- 2026-12-15 — Ticket 3 écrit et spec amendée (sous-agent). Premier passage de relecture seule : sept bloquants, un doute, corrigés. Second passage : six bloquants nouveaux, corrigés ; le ticket repasse `needs-triage`, comme la procédure le veut, et un troisième passage attend le produit.
- 2026-12-15 — Le produit choisit un troisième passage, puis le lancement (P-2). Troisième passage : cinq bloquants et un doute, corrigés ; ticket `ready-for-agent`. Session du ticket 3 lancée, sur la branche de la PR #300.
- 2026-12-15 — Le produit gèle la documentation de `skills` jusqu'à la consolidation (P-1 de `docs/issues/documenter-sur-skills/`, PR #306). Les PR déjà ouvertes finissent : #300 et #303 n'attendent pas. Un capitaine de `skills` est en vie ; la session du ticket 3 est prévenue.
- 2026-12-15 — ~~Le banc « copies-reformatees 1 » échoue aussi sur `main`.~~ Faux : la session du ticket 3 l'a rejoué avec les dépendances installées, il passe.
- 2026-12-15 — PR #300 livrée au sommet `51df2fe` : 2 223 tests, aucun échec ; essai sur une copie du projet suivi par Anchorpost : 89 cas, aucun écart avec l'index. Mise à jour avec `main` au tour donné par l'orchestrateur de la file (version 9.54.0, sommet `d69f07b`).
- 2026-12-15 — Le capitaine renvoie #300 : le contrôle « Aikido Security: check code » signale des lectures de fichier comme une attaque possible. La session ajoute la garde `cheminSur`, testée ; deux alertes restent (`preuves-cas.mjs`, lignes 121 et 727), lues par l'architecte : fausses alertes, chaque lecture passe par la garde. Aikido n'est pas un contrôle exigé de `main`, mais le capitaine ne fusionne pas en rouge. Le mode automatique refuse aux sessions la réponse « @AikidoSec ignore » : décision posée au produit.
- 2026-12-15 — Gel de la documentation de `skills` levé (PR #311, 9.53.1). Sur l'ordre de l'orchestrateur, la carte (#303) passe avant #300.
