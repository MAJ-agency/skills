# Socles à jour — carte du programme

Les skills socles posent un projet neuf avec des outils à jour et une CI qui tourne. Cette carte est la mémoire durable de l'architecte : une session cloud repart d'un conteneur neuf, seul ce qui est commité survit. Une session de suite lit cette carte, puis la source, et reprend à la phase écrite sans reposer une question tranchée.

## Fiche

Phase: suivi — chantier 1 livré (#201, #200) ; chantier 2 : tickets 1, 2, 4 et 5 livrés (#198, #204, #211, #224) ; ticket 3 ouvert, en attente (P-5) ; ticket 6 abandonné (P-4) ; ticket 7, changer de CI par le skill, prêt (P-4) ; ticket hors chantier `relecture-c4` livré (#210, 9.3.1)
Responsable: le responsable du produit
Architecte: aucune en vie au 2026-12-02 (journal) ; la dernière : architecte socles-a-jour du 2026-11-29 (lancée le 2026-11-29 par l'architecte du programme du troisième projet, mode « Auto »)
Objectif: les skills socles posent un projet neuf avec des outils à jour et une CI qui tourne.
Dépôts: `MAJ-agency/skills` (les sept skills socles, leurs gabarits, scripts et tests) ; lus comme modèles, sans écriture : le troisième projet (develop), `MAJ-agency/anchorpost` (PR #434) ; le deuxième projet non attaché (l'ajout a été refusé à cette session le 2026-11-29).
Source: le prompt de lancement de cette session (2026-11-29), résumé dans `## Source` — entrée brute, ni spec ni décision.
Capitaines: `skills` : le dernier lancé, capitaine skills du 2026-12-02 (journal) ; précédents, archivés : capitaine skills du 2026-11-29, capitaine skills du 2026-11-28
Relecteurs: `skills` : absent (dépôt sans la chaîne)

## Source

Prompt de lancement, 2026-11-29. Décidé par le produit le 2026-11-29 (option A, deux chantiers en parallèle) :

1. **Versions des socles** (Sonnet) : relever toutes les versions que posent `socle-monorepo`, `socle-nest-hexagonal`, `socle-web-next`, `socle-mobile-expo`, `socle-contrats`, `socle-tests` et `socle-chaine-de-production` ; les monter aux dernières majeures compatibles entre elles ; prouver sur un dépôt jouet (monorepo neuf posé par les skills, `pnpm check` vert) ; une version qui ne passe pas reste, avec sa raison écrite ; règle ajoutée aux socles : toute dépendance optionnelle (peer) qu'un outil exige est déclarée explicitement. Déclencheur : sur le troisième projet, vitest 2 → 4 ne démarre pas (vite peer optionnel, seul vite 5.4.21 résolu, tiré par unplugin-swc) ; le produit y a accordé `vite ^7` en devDependency (ticket SPEC_ALL_SOC-1.15 du troisième projet).
2. **CI CircleCI dans `socle-chaine-de-production`** (Opus) : GitHub Actions ne démarre plus aucun job dans l'organisation depuis le 2026-11-26 ; le socle doit poser la CI CircleCI éprouvée (modèles : `develop` du deuxième projet, `.circleci/config.yml`, `scripts/ci/`, ADR_ALL_ARC-89 ; la PR #8 du troisième projet, ADR_ALL_ARC-15, `.circleci/config.yml`, `scripts/ci/perimetre.mjs`, `scripts/verify/circleci-durcie.mjs`, `scripts/verify/circleci-valider.mjs`, mode CHECK_DOC_SEULE de `scripts/check.mjs` ; PR `anchorpost#434`). Leçons : organisation CircleCI OAuth (aucun déclencheur à poser, « Only build pull requests » décoché, workflow `pr` sur toute branche hors develop/main, PR lue par l'API GitHub avec un jeton du contexte `<dépôt>-github-lecture`, `pret` faux arrête tout vert) ; un job exclu ne publie aucun statut ; job `commits` avec `pnpm install` puis `pnpm exec` ; durcissement par le gate `circleci-durcie` ; les scripts et gates du socle qui lisent `.github/workflows/` sont à adapter.

## Chantiers

Les deux en parallèle (P-1).

| n°  | Chantier | Dépôt | Spec | Carte | Conducteur | État |
| --- | -------- | ----- | ---- | ----- | ---------- | ---- |
| 1   | Versions des socles | `skills` | [`socles-a-jour-versions.spec.md`](../issues/socles-a-jour-versions/socles-a-jour-versions.spec.md) | sans carte de chantier (A-1) | l'architecte (A-1) | spec validée (P-2) ; ticket 1 fusionné (PR #201, `2240dea`, 8.12.0) ; ticket 2 (fiche Anchorpost, A-30) fusionné (PR #200, `3c4a347`, 9.0.1) ; chantier livré |
| 3   | Relecture : verdict après `/security-review` (hors chantier, A-39) | `skills` | — (ticket seul) | — | l'architecte | fusionné (PR #210, 9.3.1) |
| 2   | CI CircleCI du socle de la chaîne | `skills` | [`socles-ci-circleci.spec.md`](../issues/socles-ci-circleci/socles-ci-circleci.spec.md) | sans carte de chantier (A-1) | l'architecte (A-1) | spec validée (P-2) ; ticket 1 fusionné (PR #198, `fa5319c`, 9.0.0) ; ticket 2 fusionné (PR #204, `e40f745`, 9.1.0) ; ticket 4 fusionné (PR #211, 9.3.2) ; ticket 5 fusionné (PR #224) ; ticket 3 ouvert, en attente (P-5), réécrit sur `main` par #271 (A-53), #182 fermée sans fusion le 2026-12-06 ; ticket 6 abandonné (P-4), PR #226 fermée sans fusion le 2026-12-06 ; ticket 7 prêt (P-4, A-54) |

## Decisions-so-far

Décisions du produit :

- P-1 — (2026-11-29, avant l'ouverture) Option A : deux chantiers en parallèle, « Versions des socles » sur Sonnet, « CI CircleCI » sur Opus. Une version qui ne passe pas reste, avec sa raison écrite. Toute dépendance optionnelle qu'un outil exige est déclarée explicitement.
- P-3 — (2026-12-02) « je veux pouvoir demain repasser sur GitHub sans m'embêter, sans faire de changement », puis « oui » à « garde-t-on les deux CI dans le plugin ? ». Le socle pose CircleCI et GitHub Actions ; un projet passe de l'une à l'autre par des réglages (spec CI amendée, A-40 à A-47, tickets CI 5 et 6). Question posée par l'architecte « définitions d'agents », faute d'architecte de ce programme en vie. Dépassée par la 9.7.0 (#230, lot D du programme `chaine-aikido`) : le socle ne pose plus qu'une CI, choisie à la pose ; aucune décision du produit écrite dans une carte ne la remplace nommément. Remplacée par P-4.
- P-4 — (2026-12-17) « le skill doit pouvoir installer les deux mais demande laquelle on veut installer. si on veut changer, on peut faire appel au skill pour créer la PR et faire les changements facilement ». La 9.7.0 est confirmée pour la pose ; le changement de CI devient une entrée du skill `socle-chaine-de-production`, qui fait les changements et ouvre la PR. Question posée par l'architecte « définitions d'agents ». Écrit dans `socles-ci-circleci.spec.md` (A-54), ticket 7 de `socles-ci-circleci` ; ticket 6 abandonné.
- P-5 — (2026-12-23) « Oui, OK pour tes propositions » : le ticket CI 3 n'est pas lancé et reste ouvert. La relance avec un jeton CircleCI est abandonnée ; le renvoi d'une PR rouge sous CircleCI reste à faire, à reprendre quand un projet utilise CircleCI. Raison : le projet qui l'avait constaté quitte CircleCI. Écrit dans `3-relance-ou-renvoi-sous-circleci.issue.md` (statut et `## Comments`).
- P-2 — (2026-11-29) Les deux specs sont validées : « oui », lancer les deux chantiers. Le produit a aussi accepté qu'un ticket du programme du troisième projet corrige le défaut des brouillons (D1) dans le troisième projet ; c'est l'architecte du troisième projet qui l'ouvre.

Décisions de l'architecte :

- A-1 — Pas de conducteur ni de sujet : des tickets hors chantier lancés par l'architecte, comme dans les programmes précédents de `skills`. Raison : le dépôt `skills` n'a pas la chaîne (ni `develop`, ni `.claude/chaine.json`).
- A-2 — Les modèles des dépôts tiers ne sont pas recopiés dans `skills` (dépôt public, fichiers d'un projet client) : la session du ticket les attache en lecture, et le relevé lui est remis par message (A-20). Raison : une session lancée par `create_session` ne reçoit que le dépôt `skills`.
- A-3 — La première PR livrée prend la version suivante de `main`, l'autre se remet à jour avec `main` et prend la suivante. Raison : les deux chantiers touchent les mêmes fichiers de version du plugin.

- A-28 — (2026-11-29) Le ticket CI 1 travaille sans le troisième projet : son accès a été refusé à la session par le contrôle des permissions, et l'architecte ne lui transmet pas les fichiers du troisième projet (ce serait contourner ce refus). Modèle : la PR `anchorpost#434`, seconde version généralisée du modèle, plus les faits 1 à 3 de la spec ; ce qui n'est pas éprouvé se note dans la PR, section « Non éprouvé ». Raison : A-20 prévoyait la transmission par message, mais pas contre un refus d'accès.
- A-29 — (2026-11-29) Checks exigés sur `develop` (jobs du workflow `pr`, hors `pr-titre`) et sur `main` (jobs du workflow `push`) seulement, aucun ruleset de checks sur `sujet/*` (A-27 précisée). Raison : un ruleset de checks refuse aussi les pushes directs, et le capitaine pousse sur `sujet/<nom>` sans PR (`sujet.sh` l. 426, 804, 1205) ; choix proposé par la session CI 1.
- A-30 — (2026-11-29) Le défaut de la fiche `.claude/rules/anchorpost.md` relevé sur le troisième projet (une pose verbatim échoue au gate `references-agent`) entre dans le chantier 1, ticket 2 : on corrige la fiche, pas le gate. Raison : l'objectif est qu'un projet neuf posé par les skills passe ses contrôles ; le gate n'est jamais assoupli.
- A-31 — (2026-11-29) Le jeton de lecture garde `Contents: read` en plus de `Pull requests: read` (constat S15 de la revue de ticket de #198). Raison : jeton en lecture seule limité au dépôt, demandé par la règle 7 validée ; rien à retirer avant la première vraie exécution.
- A-37 — (2026-11-29) La PR #203 (« le capitaine exige un pipeline CircleCI qui a vu la PR, sinon le déclenche », livrée par une session du programme « circleci » d'Anchorpost et remise à l'architecte) est fermée ; sa branche `fusionner-pipeline-circleci-verifie` est gardée. Raison : le défaut qu'elle traite est tenu sans jeton par #198 (A-14, A-21, A-25) ; le déclenchement d'un pipeline par l'API, avec jeton, relève du ticket CI 3 (A-32), qui pourra reprendre son code et son banc.
- A-38 — (2026-11-29) Si GitHub refuse à une session la sortie du brouillon (vu sur le troisième projet), elle ferme sa PR brouillon et en rouvre une hors brouillon depuis la même branche, puis pousse ; détail dans la spec `socles-ci-circleci` et le ticket CI 4. Raison : sans repli, la règle « sortir du brouillon, puis pousser » laisse une session incapable de finir seule. **Remplacée le 2026-12-26 par A-12 de `docs/issues/strategie-de-ci/strategie-de-ci.spec.md`.**
- A-39 — (2026-11-29) La session de relecture qui finit son tour sur le compte rendu de `/security-review`, sans verdict (vu deux fois sur la PR #12 du troisième projet), reçoit une consigne explicite à l'endroit où elle lance la commande, dans son prompt et dans « Ne jamais » ; ticket hors chantier `relecture-c4`. Raison : remontée par l'architecte du programme du troisième projet ; c'est le skill `relecture` du plugin, que ce programme modifie déjà.
- A-4 à A-12, A-22, A-23 (chantier 1) et A-13 à A-21, A-24 à A-27 (chantier 2) : écrites avec leur raison dans chaque spec, `## Décisions de conception`.

## Fog

- _(tranché, A-32)_ La PR #182 (hors programme, ouverte, sans label, 9.1.0) relance les workflows CircleCI rouges avec un jeton `CIRCLECI_TOKEN` ; le ticket CI 3 attend qu'elle soit fusionnée ou fermée. Au 2026-11-29 18 h UTC : ouverte, en conflit avec `main`, portée par son auteur ; sa question 6 au produit (« sans jeton : laisser la PR rouge dans la file, ou la renvoyer ? ») est celle que A-32 tranche (renvoyer). #182 fermée sans fusion le 2026-12-06 (A-53).
- Le job `mutation` sous CircleCI ne signale plus une baisse de score (A-33) tant qu'aucun jeton CircleCI n'est posé.
- Ticket CI 3, le jeton du capitaine (2026-12-18). Le capitaine a-t-il un jeton CircleCI, malgré P-79 ? Si oui, comment `boucle.sh` sait-il qu'il est là, quand le proxy l'ajoute sans variable `CIRCLECI_TOKEN` ? Le constat et les deux écarts sont sous `## Comments` de [`3-relance-ou-renvoi-sous-circleci.issue.md`](../issues/socles-ci-circleci/issues/3-relance-ou-renvoi-sous-circleci.issue.md). _(tranché le 2026-12-23, P-5 : la relance avec un jeton est abandonnée)_

- _(levé)_ La CI du dépôt `skills` (GitHub Actions) tourne : jobs parallèles depuis #231 (2026-12-04).
- `test-db` du troisième projet est vert en 22 s sur sa PR #8 : a-t-il vraiment tourné ? (relevé CircleCI, non vérifié).
- Le deuxième projet n'est pas lisible par cette session : ce que son `.circleci/config.yml` et ADR_ALL_ARC-89 apportent de plus que le troisième projet reste à confirmer.

## Coût

| Rôle | Ticket | Session | Modèle | Contexte max | Coût $ |
| ---- | ------ | ------- | ------ | ------------ | ------ |
| architecte | — | architecte socles-a-jour du 2026-11-29 | opus | 768 k | 65,60 (au 2026-11-29, 22 h 50 UTC) |
| capitaine `skills` | — | capitaine skills du 2026-11-29 | sonnet | 571 k | 8,74 (au 2026-11-29, 22 h 30 UTC) |
| ticket versions 1 (archivée) | versions 1 | session du ticket socles-a-jour versions 1 du 2026-11-29 | sonnet | 355 k | 11,41 |
| ticket CI 1 (archivée) | CI 1 | session du ticket socles-a-jour CI 1 du 2026-11-29 | opus | 533 k | 35,51 |
| ticket versions 2 (archivée) | versions 2 | session du ticket socles-a-jour versions 2 du 2026-11-29 | sonnet | 192 k | 2,84 |
| ticket CI 2 (archivée) | CI 2 | session du ticket socles-a-jour CI 2 du 2026-11-29 | opus | 382 k | 16,85 |
| ticket CI 4 (archivée) | CI 4 | session du ticket socles-a-jour CI 4 du 2026-11-29 | sonnet | 244 k | 4,21 |
| ticket relecture-c4 (archivée) | relecture-c4 1 | session du ticket relecture-c4 1 du 2026-11-29 | sonnet | 237 k | 3,60 |

## Passation

(Écrite quand le produit décide de changer d'architecte.)

## Journal

- 2026-11-29 — Programme ouvert par l'architecte du programme du troisième projet. Plugin installé 8.10.6, marketplace 8.10.6. `graphify` présent, plugin présent, outils de session chargés. Ajout du deuxième projet refusé par le contrôle des permissions ; le troisième projet (develop, `f26b4a2`) et `anchorpost` (`32091c3`) clonés en lecture. Deux relevés lancés en sous-agents.
- 2026-11-29 — Relevés rendus. Versions : vitest 5 exige vite en peer obligatoire ; TypeScript 7 sans API compilateur ; nestjs-zod bloque NestJS 12 ; plugins ESLint plafonnés à 9 ; deux React dans un monorepo posé. CircleCI : deux défauts du modèle, D1 (un brouillon laisse un vert qui n'a rien vérifié, la sortie du brouillon ne relance rien) et D2 (le capitaine ne relance que par l'API Actions). Le capitaine de `skills` du programme « gouverner nos boucles » est archivé. Deux specs écrites, trois tickets ; validation demandée au produit.
- 2026-11-29 — Première relecture des tickets par un agent neuf : 4 bloquants (dépôt jouet sans GitHub, fiche des dépendances absente, gate des checks exigés inexistant, branches du capitaine rouges sous la règle D1) et 13 à corriger, tranchés (A-21 à A-24) ; corrections par un sous-agent (`891ee30`) ; seconde relecture par un agent neuf.
- 2026-11-29 — Seconde relecture par un agent neuf : 3 bloquants (livraison d'un sujet sans push, place de `check:circleci`, alignement d'`installer`) et 13 à corriger, tranchés (A-25 à A-27, A-7, A-8, A-11, A-17, A-23 précisées) ; corrections `f9dda9b`. Tickets versions 1 et CI 1 prêts, en attente de la validation des specs par le produit.
- 2026-11-29 11 h 52 UTC — Réponse du produit, relayée par l'architecte du troisième projet : « oui » (P-2). Specs validées.
- 2026-11-29 11 h 55 UTC — PR #196 sortie du brouillon, ordre `à-fusionner au sommet 6b2fa04…` et label posés. Capitaine de `skills` lancé (capitaine skills du 2026-11-29). Sessions des tickets versions 1 (sonnet, session du ticket socles-a-jour versions 1 du 2026-11-29) et CI 1 (opus, session du ticket socles-a-jour CI 1 du 2026-11-29) lancées depuis `main` ; elles attendent #196 sur `main` avant leur premier commit. Le relevé CircleCI (51 Ko) n'est pas relayé en entier : un résumé est envoyé à la session CI 1, qui lit les modèles dans leurs dépôts.
- 2026-11-29 11 h 56 UTC — Versions suivies : 8.10.6 partout (tickets versions 1 et CI 1). La session CI 1 se voit refuser l'ajout du troisième projet (`anchorpost` attaché) : A-28.
- 2026-11-29 12 h 16 UTC — PR #196 fusionnée sur `main` par le capitaine (`06e37a6`), diff fusionné identique au sommet ordonné `0f1a5e6`. Les mises à jour de la carte partent de la branche `docs/socles-a-jour-suivi`.
- 2026-11-29 12 h 43 UTC — L'architecte du troisième projet signale le défaut de la fiche Anchorpost (SPEC_ALL_SOC-1.14 du troisième projet, PR #12) ; lignes vérifiées à la source ; ticket versions 2 écrit (A-30), relu par un agent neuf (2 bloquants : la forme de l'identifiant, et un banc qui pose `anchorpost/`), corrigé.
- 2026-11-29 12 h 47 UTC — Session du ticket versions 2 lancée (session du ticket socles-a-jour versions 2 du 2026-11-29, 8.10.6). PR #197 fusionnée (`d926750`).
- 2026-11-29 13 h 05 UTC — Ticket CI 1 livré : PR #198 (9.0.0), 1681 bancs verts au sommet de code, revue de ticket sans bloquant ; non éprouvé : `circleci config validate` et tout pipeline réel. S15 tranché (A-31). Le capitaine la renvoie : check CodeQL rouge ; la session corrige.
- 2026-11-29 13 h 52 UTC — #200 (versions 2) renvoyée par le capitaine pour conflit avec `main` (#199, hors programme, 8.11.0) ; la session n'a été prévenue qu'à 14 h 25, au relevé de l'architecte.
- 2026-11-29 14 h 10 UTC — Ticket versions 1 livré : PR #201 (8.12.0) ; preuve sur un dépôt jouet posé par les skills, Node 26.13.1 et pnpm 12.23.0, `pnpm check` vert, gate de couverture qui mord, 1656 bancs ; limites : `expo install --check` et expo-doctor hors ligne, étapes GitHub sautées. Constats : pnpm 12 ne lit plus `.npmrc` (réglages dans `pnpm-workspace.yaml`), Node 26 sans corepack (`npm install --global pnpm@12`), `pnpm doctor` devenu une commande de pnpm (`pnpm run doctor`). Fusionnée (`2240dea`), arbre identique au sommet ordonné `1ecaa10` ; session archivée.
- 2026-11-29 14 h 30 UTC — Alerte CodeQL de #198 lue par le produit : `js/command-line-injection`, critique, `pr-titre.mjs` l. 87 (valeurs de l'API GitHub passées en arguments). Corrigée par la session (tête, sommet et base pris dans git et l'environnement CircleCI, contrôlés contre l'API) : CodeQL vert au sommet `ab56e86` ; `main` fusionnée, `cimg/node:26.13.1` épinglée et `installer` par `sudo npm install --global pnpm@12`, vérifiés sous Docker (A-17).
- 2026-11-29 15 h 3x UTC — #198 fusionnée (`fa5319c`, 9.0.0), arbre identique au sommet ordonné `3a48551` ; session CI 1 archivée. #200 réordonnée à `3d8ff7f` (9.0.1). Ticket CI 2 précisé par un sous-agent ; le recoupement avec la PR #182 est tranché (A-32) : le volet capitaine devient le ticket 3 ; A-33 (mutation sans mesure précédente).
- 2026-11-29 16 h UTC — Ticket CI 2 relu par un agent neuf (2 bloquants : lieu de l'insertion dans les bancs, ancres de l'insertion dans `config.yml`), corrigé (A-34 à A-36) ; prêt, lancé après la fusion de cette PR de documentation.
- 2026-11-29 16 h 2x UTC — #200 fusionnée (`3c4a347`, 9.0.1), arbre identique au sommet ordonné `3d8ff7f` ; session versions 2 archivée : chantier 1 livré. #202 renvoyée (en retard sur `main`), `main` fusionnée, ordre reposé à `eaf6a20`. Session CI 2 lancée (session du ticket socles-a-jour CI 2 du 2026-11-29, opus, suit 9.0.0).
- 2026-11-29 16 h 24 UTC — Alerte d'usage : limite hebdomadaire du compte approchée (`allowed_warning`), levée le 2026-12-04 à 18 h UTC ; dite au produit.
- 2026-11-29 16 h 25 UTC — Coordination avec l'architecte du programme « circleci » d'Anchorpost (architecte circleci du 2026-11-29) : ses sessions skills, le troisième projet et le deuxième projet sur le défaut des brouillons sont arrêtées ; sa PR skills #203 m'est remise et fermée (A-37) ; la PR #15 du troisième projet et la PR #2780 du deuxième projet restent en brouillon, à fermer par leurs projets (l'architecte du troisième projet prévenu).
- 2026-11-29 16 h 51 UTC — #202 fusionnée (`7fc1a11`), arbre identique au sommet ordonné `eaf6a20`.
- 2026-11-29 17 h 29 UTC — Ticket CI 2 livré : PR #204 (9.1.0), revue de ticket sans bloquant, 1705 bancs ; non éprouvé : `circleci config validate`, aucun pipeline réel. Fusionnée (`e40f745`), arbre identique au sommet ordonné `bcb9513` ; session archivée, son réveil supprimé.
- 2026-11-29 18 h UTC — Reste au programme : le ticket CI 3, qui attend la PR #182 (hors programme, en conflit avec `main`). Le capitaine de `skills` reste en vie pour cette PR de documentation.
- 2026-11-29 18 h UTC — Deux remontées de l'architecte du troisième projet prises au programme : la sortie du brouillon refusée par GitHub (ticket CI 4, A-38) et la relecture qui finit son tour après `/security-review` (ticket `relecture-c4`, A-39) ; chacun relu par un agent neuf et corrigé.
- 2026-11-29 19 h 15 UTC — #207 fusionnée, arbre identique au sommet ordonné. Sessions des tickets CI 4 et `relecture-c4` lancées (sonnet, 9.1.0 suivie).
- 2026-11-29 19 h 15 UTC — L'architecte d'un autre programme prépare `skills` à devenir public (#209) : plus aucun identifiant de session, nom de client ni nom de personne dans le dépôt ; consigne passée aux deux sessions en cours.
- 2026-11-29 21 h 20 UTC — #210 (`relecture-c4`, 9.3.1) fusionnée après un renvoi pour conflit, arbre identique au sommet ordonné ; session archivée.
- 2026-11-29 22 h 05 UTC — #211 (CI 4, 9.3.2) fusionnée après deux renvois pour conflit (#209, #210), arbre identique au sommet ordonné ; l'autre programme a retiré sa PR de carte de la file pour lui éviter un troisième renvoi ; session archivée. Le repli de la sortie du brouillon n'a pas été joué en vrai : GitHub l'a acceptée sur `skills`.
- 2026-11-29 22 h 50 UTC — Reste : le ticket CI 3, qui attend la PR #182. Le capitaine de `skills` est archivé après la fusion de cette PR de carte.
- 2026-12-02 — Décision du produit P-3 (les deux CI posées), reçue par l'architecte « définitions d'agents », qui l'écrit ici avec la spec CI amendée et le ticket CI 5, faute d'architecte de ce programme en vie. Première relecture par un agent neuf : 2 bloquants (le brouillon sous Actions, le périmètre sous Actions) et 10 à corriger, tranchés (A-41 à A-47) ; ticket coupé en 5 (la chaîne) et 6 (`socle-tests`).
- 2026-12-02 18 h 12 UTC — Seconde relecture des tickets CI 5 et 6 par un agent neuf : 3 bloquants (accès à `origin` sous Actions, sommet vérifié, empreintes de la mutation) et 13 à corriger, tranchés (A-48 à A-52). PR de documentation #222 ouverte, ordre et label posés ; capitaine de `skills` lancé (capitaine skills du 2026-12-02). Le check CodeQL de GitHub est resté en attente plus de 50 minutes au sommet ordonné, analyses vertes ; ce commit de carte le relance.
