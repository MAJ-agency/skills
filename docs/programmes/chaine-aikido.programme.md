# Chaîne et Aikido : carte du programme

Ce programme rend la chaîne de production moins chère et plus rapide. Il suit l'analyse du 4 décembre 2026 : diagnostic du coût de la relecture et de la CI, plus la place qu'Aikido peut prendre. Cette carte est la mémoire durable de l'architecte : une session cloud repart d'un conteneur neuf, et seul ce qui est commité survit. Une session de suite lit cette carte, puis la source. Elle reprend à la phase écrite et ne repose aucune question déjà tranchée.

## Fiche

Phase: suivi — chantiers 1 à 6 livrés, chantier 7 à moitié (`## Chantiers`) ; reste le ticket 2 du contrôle des renvois, à écrire, et T5, qui attendent la mesure du troisième projet (`## Passation`, points 2 et 3) ; aucune session du programme en vie depuis le 2026-12-06 ; `main` en 9.53.0 le 2026-12-15
Responsable: le responsable du produit
Architecte: architecte chaine-aikido du 2026-12-05 (session ouverte par le produit depuis l'application, mode « Auto », dépôts `skills` et `anchorpost`), arrêtée le 2026-12-06 à la demande du produit, limite hebdomadaire du compte atteinte ; précédente : architecte chaine-aikido du 2026-12-04
Objectif: réduire le coût en jetons et en minutes de CI de la chaîne, et son délai de livraison, sans baisser ce qu'un vert prouve.
Dépôts: `MAJ-agency/skills` (le plugin). Les projets ne reçoivent les changements que par une repose du plugin, faite par leur propre architecte ou leur propre ticket.
Source: l'analyse « chaîne et Aikido » du 2026-12-04 et les mesures CircleCI du même jour, tenues hors du dépôt (elles nomment des projets clients). Leur plan d'action est résumé dans `## Source`. C'est une entrée brute, ni une spec ni une décision.
Capitaines: `skills` : aucun du programme en vie depuis le 2026-12-06 ; précédents, archivés : capitaine skills du 2026-12-04, capitaine skills du 2026-12-05 (2) à (4), capitaine skills du 2026-12-06 (5)
Relecteurs: `skills` : absent (dépôt sans la chaîne)

## Source

Le plan d'action de l'analyse, réduit à ce qui touche le plugin :

- **Lot A, la passe de forme (T10).** Le nom et le principe sont décidés (P-1).
- **Lot B, empêcher la forme de relancer des tours.**
  - Chaque bloquant porte une justification : ce qu'un agent coderait différemment.
  - Plafond automatique au troisième refus.
  - Décidé : P-14.
- **Lot C, réduire le coût d'un tour.**
  - T1, valeurs par défaut du gabarit ; décidé : P-7 ;
  - T2, à partir du deuxième tour, ne relire que le delta ; décidé : P-14 ;
  - T3, un seul axe pour une PR de documentation ; décidé : P-7 ;
  - T5, cadrer par vague ; non décidé (`## Fog`).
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
| 4   | Lot C : coût de la relecture   | `skills` | `docs/issues/cout-relecture/` | l'architecte | ticket 1 fusionné (#240, 9.11.0), ticket 4 de `passe-de-forme` fusionné (#243, 9.11.1), ticket 2 fusionné (#245, 9.12.0) ; **chantier livré** |
| 5   | Lot B et T2 : relecture bornée | `skills` | `docs/issues/relecture-bornee/` | l'architecte | livré : spec (#251), ticket 1 (#253, 9.13.0), ticket 2 (#254, 9.14.0), ticket 3 (#255, 9.15.0), ticket 4 (#260, 9.16.0) |
| 6   | P-16 : second avis             | `skills` | `docs/issues/second-avis/`    | l'architecte | livré : spec et tickets (#263, #264), ticket 1 (#266, 9.20.0), ticket 2 (#268, 9.22.0) |
| 7   | P-17 : contrôle des renvois    | `skills` | `docs/issues/controle-des-renvois/` | l'architecte | spec et ticket 1 (#263, #264) ; ticket 1 fusionné (#267, 9.19.0) ; ticket 2 à écrire (geste `gestes.sh renvois`, sortie lue par l'axe Tickets sous K4), après la mesure du troisième projet (`## Passation`, point 3) |

## Decisions-so-far

Décisions du produit :

- P-1 — (2026-12-04) Lot A : un skill `passe-de-forme`.
  - Les relecteurs notent les défauts de forme et leur correction dans leur verdict ; la passe les applique en une PR.
  - Trois gardes : corrections des verdicts seulement, documentation seulement, aucun changement de sens.
  - Le conducteur la déclenche en fin de vague au-delà d'un seuil, toujours avant la livraison, et à la demande avant une recette.
  - Relecture légère de sa PR.
  - Spec : `docs/issues/passe-de-forme/passe-de-forme.spec.md`.
- P-2 — (2026-12-04) La règle « dans le doute, le défaut bloque » est gardée.
- P-3 — (2026-12-04) La mutation reste hebdomadaire. Ses survivants donneront plus tard des tickets automatiques (`## Fog`).
- P-4 — (2026-12-04) Retour du troisième projet et d'`anchorpost` sur GitHub Actions. Les réglages d'administrateur sont faits par le produit. La config CircleCI est retirée du troisième projet.
- P-5 — (2026-12-04) Le nettoyage des workflows du deuxième projet attend (« on verra plus tard »).
- P-7 — (2026-12-05) T1 et T3 validés.
  - T1 : le gabarit `chaine.json` pose `documentationSimple: true` et le couple `sensible` à Opus en effort élevé. `securityReview: "livraison"` ne s'y pose pas d'office : il suppose Aikido branché, et la documentation dit quand basculer.
  - T3 : avec `documentationSimple`, une PR de pure documentation a un seul axe, qui ne bloque que ce qui ferait coder un agent de travers (contradiction, décision manquante, preuve qui ne teste pas sa surface, écart à une règle haute). La forme va à la passe de forme.
  - Spec : `docs/issues/cout-relecture/cout-relecture.spec.md`.
- P-8 — (2026-12-05) Passe de forme, Q-1 et Q-4.
  - Q-1 : réponse B. Le conducteur lance la passe due avant de proposer au produit une livraison à la main ; le produit peut lui dire de la sauter, et la carte du chantier le note. Une consigne du conducteur, pas un verrou de `sujet.sh livrer`, pour que la parole du produit suffise.
  - Q-4 : réponse A, la vague suivante attend la fusion de la passe (déjà livré).
  - Écrit dans `docs/issues/passe-de-forme/passe-de-forme.spec.md` et `docs/issues/passe-de-forme/issues/4-passe-avant-livraison-a-la-main.issue.md`.
- P-9 — (2026-12-05) Pas de liste privée de mots pour le dépôt public : « on va pas maintenir une liste comme ça. la règle est simplement qu'on ne parle pas de projet clients ni de personne dans ce repo ». La couche 2 du banc (workflow « Dépôt public », secret `DEPOT_PUBLIC_MOTS`, ticket 125 de `gouverner-nos-boucles`) est retirée ; la couche 1 (`pnpm test`) et la règle d'écriture restent. Ticket 129 de `gouverner-nos-boucles`.
- P-10 — (2026-12-05) Aikido Code Quality à l'essai sur les PR : commentaires « High and above », aucun échec de check. Non bloquant, on regarde ce qu'il trouve (l'analyse recommandait de garder nos axes et nos gates).
- P-11 — (2026-12-05) Aikido Deep Review non activé sur les PR : le produit le lance à la main, de temps en temps.
- P-12 — (2026-12-05) Aikido branché sur les dépôts de l'organisation, `skills` compris : échec de gate à « High and above », analyses de dépendances, SAST, IaC et secrets. Le check `Aikido Security: check code` devient exigé (`develop` et `main`) après environ une semaine d'observation ; aucun check existant n'est retiré avant. Ensuite seulement, `secret-detection` du deuxième projet sort au nettoyage (P-5), et `relecture.securityReview` passe à `livraison` dans les projets.
- P-13 — (2026-12-05) Réponse A : le troisième projet, en régime 8, reçoit la nouvelle version dès la fusion de T3, en mise à jour simple. `anchorpost` et le quatrième projet, en régime 7, passent au régime 8 plus tard, une fois la relecture allégée vue sur quelques PR du troisième projet. Raison : mesurer le gain avant de payer deux bascules.
- P-14 — (2026-12-05) Lancer le lot B (arrêt de la relecture au troisième refus, chaque bloquant justifié par ce qu'un agent coderait autrement) et T2 (à partir du deuxième tour, ne relire que le delta). Raison : la mesure du 2026-12-05 dans le troisième projet, 732 $ de relecture pour 22 PR entre 18 h 40 et 22 h UTC, dont la moitié sur quatre PR refusées surtout pour la forme (une PR à 167 $ sur six tours). T5 attend le résultat de ces deux-là. Spec : `docs/issues/relecture-bornee/relecture-bornee.spec.md`. Amendée par P-18 (plafond de la documentation).
- P-15 — (2026-12-06) Le troisième projet garde `relecture.securityReview: livraison` avant qu'Aikido soit exigé. Raison : la sécurité reste bloquante à la livraison, et `/security-review` ne tourne plus à chaque tour de relecture, ce qui baisse le coût mesuré le 2026-12-05. L'écart noté le 2026-12-05 est levé.
- P-16 — (2026-12-06) Second avis à la validation : une PR qui exige deux relectures n'en reçoit plus qu'une par tour ; la seconde session n'est lancée qu'au même sommet, quand la première valide. Un refus de la première renvoie la PR à l'auteur sans attendre de second verdict. Raison : mesure du troisième projet du 2026-12-06, 79 tours à deux verdicts, dont 11 seulement où une session valide et l'autre refuse ; dans les autres refus, le second verdict n'apporte rien. Spec : `docs/issues/second-avis/second-avis.spec.md`. Amendée par P-18 (ce qui exige deux relectures).
- P-17 — (2026-12-06) Contrôle des renvois : un script vérifie que les fichiers, les lignes et les identifiants cités dans un ticket ou une spec existent sur la branche, avant la relecture. Raison : les renvois faux (critère K4) sont une cause fréquente de refus mesurée chez le troisième projet, et une machine les trouve en quelques secondes. Spec : `docs/issues/controle-des-renvois/controle-des-renvois.spec.md`.
- P-18 — (2026-12-07) Relecture allégée, trois décisions : une seule relecture, deux pour un chemin sensible ; un plafond de deux tours pour une PR de documentation ; la forme ne relance aucun tour. Amende P-14 et P-16. Écrit dans `skills/chaine/relecture/SKILL.md`, `skills/chaine/relecteur/SKILL.md` et `skills/chaine/fusionner/scripts/double-relecture.mjs`, par MAJ-agency/skills#279 (9.29.0), dont le message de commit est la seule trace écrite ; reportée ici à la consolidation du 2026-12-15.
- P-19 — (2026-12-18) Les scripts de la chaîne sont exclus de l'analyse SAST d'Aikido. Raison : leurs lectures de fichiers à chemin calculé sortent en « High » à chaque nouveau script et bloquent la fusion ; ce sont des faux positifs (cinq sur MAJ-agency/skills#325, deux sur #265). ~~Réglage fait par le produit dans le tableau de bord d'Aikido ; aucun fichier du dépôt ne change.~~ Amendée le 2026-12-18 : le tableau de bord n'accepte pas de joker ; l'exclusion est écrite dans `.aikido`, à la racine du dépôt, qui exclut aussi ces chemins de la détection des secrets, accepté par le produit (le dépôt ne porte aucun secret).
- P-6 — (2026-12-04, mandat) « continuer tout le travail autant que tu peux jusqu'à demain […] ouvre-toi un capitaine et go ».

Décisions de l'architecte :

- A-1 — Pas de conducteur ni de sujet. Des tickets hors chantier, lancés par l'architecte et relus par un agent neuf. Raison : `skills` n'a pas la chaîne (ni `develop`, ni `.claude/chaine.json`). C'est l'usage des programmes précédents de ce dépôt.
- A-2 — Les lots B et C ne sont pas écrits avant une décision du produit. Raison : ils changent le coût et la sévérité de la relecture, donc ce que le produit paie et ce qu'il reçoit. Ce n'est pas un choix technique.
- A-3 — La carte, la spec et les tickets du programme entrent dans `main` par une PR de documentation, fusionnée par le capitaine. Les sessions de ticket ne partent qu'ensuite. Raison : une session lancée lit `main`.
- A-4 — (2026-12-05) Ticket 131 : un ticket qui déclare son sujet (lui ou sa spec) lit sa ligne `Dépendances:` sur la copie de ce sujet ; un ticket sans sujet déclaré garde l'intersection de toutes ses copies ; la garde de `Sensibles:` reste stricte. Raison : sans sujet, la ligne s'écrit sur `develop` et les sujets en héritent ; l'union laisserait une copie périmée ou sans rapport accorder un paquet retiré. Seul le cas remonté par le troisième projet change. Pour un ticket sans sujet déclaré, amendée par `A-1` de `docs/issues/dependances-hors-sujet/dependances-hors-sujet.spec.md` (2026-12-26, pas encore codée).
- A-5 — (2026-12-05) Ticket 131 : `Sujet: sujet/demo_x` se lit `sujet/demo`, sans borne de fin, comme `sujet.sh`. Raison : les deux lectures restent alignées, et un nom de sujet avec un tiret bas est invalide de toute façon.
- A-6 — (2026-12-05) Relecture bornée : les choix techniques de la spec `relecture-bornee` sont tranchés par l'architecte et écrits dans la spec. Un seul écart à la proposition : une PR relue par deux sessions (règle de criticité haute) est toujours relue en entier, jamais en delta. Raison : l'objectif du programme est de réduire le coût sans baisser ce qu'un vert prouve. Après la relecture de la spec par un agent neuf : après le plafond d'office, seule une redemande de l'auteur remet la PR dans la file ; un rejeu du Relecteur la garde à `à-reprendre`.

## Fog

- _(tranché, P-7)_ T1 et T3.
- _(tranché, P-14)_ Lot B et T2 lancés ; T5 attend leur résultat.
- Le ticket 2 du contrôle des renvois (P-17) est-il encore utile ? Depuis P-18, un renvoi de ligne faux va à la passe de forme et ne relance plus de tour ; un identifiant faux reste refusé sous `K4`. Question au produit, relevée à la consolidation du 2026-12-15.
- Tickets automatiques pour les survivants de mutation (P-3). Plus tard, sans date. Ils vivent dans `socle-tests`.
- _(tranché, A-4 ; livré par #249)_ Le hook d'agent des dépendances (scripts d'agent du socle `socle-chaine-de-production`) prend l'intersection des lignes `Dépendances:` des copies d'un ticket sur tous les sujets : une copie sans cette ligne sur un second sujet fait refuser une dépendance accordée sur le sujet déclaré. Remonté par le troisième projet le 2026-12-05, contourné chez lui. Ticket 131 de `gouverner-nos-boucles`, hors programme mais lancé par l'architecte : lire le sujet déclaré, sinon l'union des copies.
- _(tranché, P-15)_ Le troisième projet pose `relecture.securityReview: livraison` dans sa repose (sa PR #62, ses A-75 et P-79). P-12 ne le prévoit qu'après qu'Aikido est exigé, et P-5 lie à ce moment le retrait de `secret-detection`. Écart porté au produit le 2026-12-05 ; le produit le valide le 2026-12-06.
- Second avis : un tour double redevenu simple, dont la règle 5 remplace la seconde session sans la mention (`r1, r3 (remplace r2)`), se lit ensuite comme un tour d'avant ; si la PR redevient double, ce `validé` compte comme avis double. Cas voisin de la limite tolérée de A-14, noté à la contre-relecture de #268, sans ticket.
- Repose des scripts posés : rien ne fait vérifier à l'architecte d'un projet que ses scripts `scripts/chaine/` suivent la version du plugin ; il repose sur demande. Ticket possible pour le skill `architecte`, non décidé.
- _(tranché le 2026-12-17, spec `docs/issues/documentation-seule/documentation-seule.spec.md`)_ Hook pre-push d'une PR de documentation seule : la CI ne joue que les contrôles de documentation (`scripts/chemins-documentation.json`), le hook joue tout. Les tickets et les specs ne sont pas de la documentation seule. Le même tri dans le hook est retenu.
- _(tranché le 2026-12-18, P-19)_ Aikido signale en « High » la lecture d'un fichier à chemin calculé dans les scripts locaux de la chaîne (deux faux positifs ignorés par le produit sur #265). Avant qu'Aikido soit exigé (P-12), exclure ces scripts de l'analyse SAST ou baisser cette règle pour eux, réglage d'Aikido fait par le produit.
- Chemins sensibles `scripts/ci/**` dans les deux projets clients (action 4). C'est à proposer à l'architecte de chaque projet. Ce n'est pas un travail du plugin.

## Coût

| Session                                        | Rôle       | Coût relevé                                               |
| ---------------------------------------------- | ---------- | --------------------------------------------------------- |
| architecte chaine-aikido du 2026-12-04         | architecte | 68,93 $ au 2026-12-04 23 h UTC (contexte 314 k jetons)    |
| capitaine skills du 2026-12-04                 | capitaine  | 80,97 $, session archivée (contexte trop gros)            |
| capitaine skills du 2026-12-05 (2)             | capitaine  | 0,33 $, session archivée (contexte 106 k jetons)          |
| capitaine skills du 2026-12-05 (3)             | capitaine  | 0,81 $                                                    |
| ticket cout-relecture 1 du 2026-12-05          | ticket     | 1,14 $, session archivée (contexte 139 k jetons)          |
| ticket passe-de-forme 4 du 2026-12-05          | ticket     | 0,94 $, session archivée (contexte 126 k jetons)          |
| ticket cout-relecture 2 du 2026-12-05          | ticket     | 6,08 $, session archivée (contexte 267 k jetons)          |
| ticket 129 gouverner-nos-boucles du 2026-12-05 | ticket     | 1,36 $, session archivée (contexte 135 k jetons)          |
| ticket 130 gouverner-nos-boucles du 2026-12-05 | ticket     | 0,62 $, session archivée (contexte 125 k jetons)          |
| ticket 131 gouverner-nos-boucles du 2026-12-05 | ticket     | 1,92 $, session archivée (contexte 158 k jetons)          |
| architecte chaine-aikido du 2026-12-05         | architecte | 33,45 $ au 2026-12-06 à 1 h 25 UTC, session ouverte       |
| ticket relecture-bornee 1 du 2026-12-05        | ticket     | 2,25 $, session archivée (contexte 162 k jetons)          |
| ticket relecture-bornee 2 du 2026-12-05        | ticket     | 5,04 $, session archivée (contexte 235 k jetons)          |
| ticket relecture-bornee 3 du 2026-12-06        | ticket     | 6,19 $, session archivée (contexte 288 k jetons)          |
| ticket relecture-bornee 4 du 2026-12-06        | ticket     | 5,35 $, session archivée (contexte 198 k jetons)          |
| capitaine skills du 2026-12-05 (4)             | capitaine  | 1,01 $, session archivée (contexte 133 k jetons)          |
| capitaine skills du 2026-12-06 (5)             | capitaine  | 2,31 $, session archivée (arrêtée par la limite du compte) |
| ticket controle-des-renvois 1 du 2026-12-06    | ticket     | 10,89 $, session archivée                                 |
| ticket second-avis 1 du 2026-12-06             | ticket     | 1,45 $, session archivée (contexte 140 k jetons)          |
| ticket second-avis 2 du 2026-12-06             | ticket     | 13,28 $, session archivée (contexte 343 k jetons)         |
| architecte chaine-aikido du 2026-12-05         | architecte | à relever par le produit dans l'application (compte à sa limite) |

## Passation

État au 2026-12-06, 17 h 45 UTC. `main` est à 5680f19, plugin 9.23.0. Aucune session du programme n'est en vie : le produit fusionne lui-même les PR ordonnées.

1. Le troisième projet (son architecte, ouvert par le produit) repose les scripts de la chaîne en 9.23.0 quand le produit le lui demande : lot B et T2, second avis, livraisons avant les sujets (#269), index générés sans conflit (#265). L'architecte d'un projet met à jour les skills qu'il suit à son lancement, mais ne repose pas `scripts/chaine/` de lui-même.
2. Mesure « après » dans le troisième projet, sur cette version : coût de relecture par PR et nombre de tours, à comparer aux 732 $ pour 22 PR du 2026-12-05. T5 se décide sur cette mesure.
3. Ticket 2 de `controle-des-renvois` : à écrire, relire par un agent neuf, entrer dans `main` par une PR de documentation, puis lancer. Le produit veut d'abord voir, sur la mesure, si les renvois faux restent une cause fréquente de refus.
4. PR anciennes, hors programme, en conflit et en retard de 60 à 80 commits sur `main` : #227, #226, #182. Mises de côté par le produit.
5. Plus tard, dans cet ordre : repose au régime 8 d'`anchorpost` et du quatrième projet après quelques PR mesurées du troisième (§ 8 du skill `architecte`) ; Aikido exigé par le produit après l'observation ; puis `securityReview: livraison` dans les projets et le retrait de `secret-detection` (P-5) ; tickets automatiques des survivants de mutation.

Gestes du produit en attente :

1. Dans le troisième projet, #54 fusionnée : supprimer le contexte CircleCI de lecture GitHub et révoquer son jeton.
2. Rendre `zizmor` exigé sur `develop` du quatrième projet.
3. Rendre `Aikido Security: check code` exigé sur `develop` et `main`, après l'observation (P-12).

À la relève, la session de suite lit cette carte et reprend la liste ci-dessus. Elle ne pose au produit que les questions de `## Fog`.

## Journal

- 2026-12-06 17 h 45 UTC — Le produit fusionne lui-même : #268 (15 h 53, d9b9626, 9.22.0, second avis), #252 et #221 (documentation, hors programme), #269 (17 h 10, e60005d, 9.22.1), #265 (17 h 30, 5680f19, 9.23.0). #268 : contre-relue non conforme (trois « à corriger »), puis conforme ; l'architecte y fusionne `main` (#259 avait pris 9.21.0) et rétablit une cellule de `chaine-de-production.md` que `scripts/bascule.test.mjs` lit. #269 reprend #162 en un seul commit : ses commits portaient la ligne d'attribution refusée (P-69) ; #162 fermée. #265 : deux alertes « High » d'Aikido, lecture de fichier à chemin calculé dans des scripts locaux, vérifiées comme faux positifs et ignorées par le produit. #161, #56 et #44, sans historique commun avec `main`, sont fermées par le produit.
- 2026-12-06 13 h UTC — Le capitaine (5) s'arrête : limite hebdomadaire du compte atteinte. À la demande du produit, l'architecte archive toutes les sessions du programme et écrit le prompt de passation.
- 2026-12-06 12 h UTC — #267 fusionnée (11 h 50, ea3ca11, 9.19.0, `renvois.mjs`) après une contre-relecture non conforme (le test de la base commune ne la prouvait pas), puis conforme ; #266 fusionnée (12 h 04, 12c2d63, 9.20.0). Session du ticket second-avis 2 lancée.

- 2026-12-06 10 h UTC — #260 fusionnée (60bafa7, 9.16.0) : un push vers une PR `à-relire` est refusé en régime 8. A-8 corrigée avant la fusion : l'avertissement n'accorde plus de permission (`permissionDecision` retiré). P-16 et P-17 : specs `second-avis` et `controle-des-renvois` écrites par deux agents, tranchées par l'architecte, relues trois fois chacune par un agent neuf ; bloquants corrigés après chaque relecture, les derniers vérifiés par l'architecte.
- 2026-12-06 2 h UTC — #256 fusionnée (ca586f0), capitaine (4) archivé. P-15 : le produit valide `securityReview: livraison` pour le troisième projet ; son architecte prévenu, avec la liste des versions 9.13.0 à 9.15.0 et la mesure attendue.
- 2026-12-06 1 h 30 UTC — **Lot B et T2 livrés.** #251 (spec) fusionnée à 22 h 57 ; #253 (ticket 1, 9.13.0) à 23 h 40 ; #254 (ticket 2, 9.14.0) à 0 h 22 ; #255 (ticket 3, 9.15.0) à 1 h 24. Chaque arbre fusionné est identique au sommet ordonné. Sessions archivées : 2,25 $, 5,04 $ et 6,19 $. Un premier lancement du capitaine (4) renvoyait à un fichier illisible pour lui : archivé avant tout geste, relancé avec la procédure entière.
- 2026-12-05 22 h 45 UTC — Spec `relecture-bornee` et ses trois tickets relus par un agent neuf : quatre bloquants (bancs existants que les tickets 2 et 3 changeaient sans les nommer, rejeu du Relecteur après le plafond d'office) et cinq mineurs, tous corrigés. Capitaine (3) archivé, 0,81 $. Capitaine (4) lancé pour la PR de cette spec.
- 2026-12-05 20 h 45 UTC — #248 fusionnée à 20 h 10 (carte et ticket 131). Session du ticket 131 lancée (Sonnet) ; #249 fusionnée à 20 h 41 (0bb34ca, 9.12.3), arbre identique au sommet livré ; session archivée, 1,92 $. A-5 notée.
- 2026-12-05 19 h 40 UTC — #244 fusionnée par le capitaine (3) à 19 h 16 (b9dad5e, 9.12.2), arbre identique au sommet relu conforme. #248 (cette carte et le ticket 131) renvoyée pour retard sur `main`, `main` fusionnée dans la branche, ordre reposé.
- 2026-12-05 19 h UTC — Architecte de suite ouvert par le produit. Capitaine skills (3) lancé (Sonnet). #244 : la fusion de `main` faite par le produit (3748e54) avait mêlé l'entrée 9.12.1 de `main` et celle du ticket ; contenu du ticket vérifié identique au sommet relu conforme (b694abd), hors fichiers de version ; passée en 9.12.2 (cc0c2df), contre-relecture lancée. Ticket 131 (hook des dépendances) confié à un sous-agent.
- 2026-12-05 entre 14 h et 18 h 40 UTC — Capitaine skills du 2026-12-04 archivé à 80,97 $ (contexte trop gros) ; capitaine (2) lancé, puis archivé à la passation (0,33 $). #247 (ticket 130, 9.12.1) fusionnée, session archivée (0,62 $). #244 renvoyée pour conflit après #247, `main` fusionnée dans la branche par le produit ; session du ticket 129 archivée (1,36 $).
- 2026-12-05 14 h UTC — #245 (ticket cout-relecture 2, T3, 9.12.0) fusionnée à 12 h 44 : **lot C livré**, session archivée, 6,08 $. #243 (passe-de-forme 4, 9.11.1) fusionnée à 11 h 58, session archivée, 0,94 $. #244 (ticket 129) reprise en 9.12.1 après un ordre mal formé (un saut de ligne final), relue conforme. Le troisième projet : sa repose (#62 de son dépôt, plugin 9.10.1, `documentationSimple: true`) est en relecture ; aucun script posé ne change de 9.10.1 à 9.12.0 ; il pose `securityReview: livraison` sur sa propre décision, écart à la recommandation de l'architecte porté au produit. Sa relecture a levé quatre constats sur le plugin : ticket 130 écrit, en relecture par un agent neuf. Sa PR 58 en est au tour 8 en double relecture : coût à relever pour la mesure du lot B.
- 2026-12-05 11 h 55 UTC — Troisième projet : #54 fusionnée par le produit (squash, b306ea7), la configuration CircleCI a quitté le dépôt ; reste au produit le contexte CircleCI de lecture GitHub et son jeton. Aikido branché sur les dépôts de l'organisation (P-10 à P-12), check `Aikido Security: check code` non exigé pendant l'observation, aucun check retiré d'ici là. Un quatrième projet entre dans le programme : chaîne en régime 7, CI GitHub Actions, `zizmor` non exigé sur `develop` ; sa repose du socle part avec celle du troisième projet. #243 (passe-de-forme 4) et #244 (ticket 129, relue conforme par l'architecte) livrées, toutes deux en 9.11.1 : la seconde fusionnée prendra 9.11.2. Le capitaine de `skills` coûte environ 2,80 $ par réveil (contexte de 650 k jetons, 62,66 $ au total) : à relancer neuf.
- 2026-12-05 11 h 27 UTC — #241 (ticket 129, documentation) fusionnée ; session du ticket 129 lancée (Sonnet, base `main`), son diff relu par l'architecte avant fusion. La session du ticket passe-de-forme 4, endormie depuis 10 h 11 sans PR (une suite de tests lancée sans réveil), relancée par message.
- 2026-12-05 11 h 19 UTC — #240 (ticket cout-relecture 1, 9.11.0) fusionnée ; session archivée, 1,14 $. Session du ticket cout-relecture 2 lancée (Opus, base `main`). #241 : branche mise à jour par le produit, ordre reposé au nouveau sommet.
- 2026-12-05 11 h 10 UTC — Le produit écarte la liste privée du dépôt public (P-9) : le secret n'a jamais été créé, le workflow « Dépôt public » était rouge à chaque push sur `main` depuis le 2026-12-02. Ticket 129 de `gouverner-nos-boucles` écrit, en relecture par un agent neuf. #240 (T1) corrigée par sa session, ordre reposé à `bb75d70`.
- 2026-12-05 9 h 52 UTC — #238 fusionnée. Sessions des tickets cout-relecture 1 et passe-de-forme 4 lancées en parallèle (Sonnet, base `main`). Le ticket cout-relecture 2 suit sa cinquième relecture par un agent neuf, sur une branche locale, avant sa PR de documentation.
- 2026-12-05 10 h UTC — Lot C : spec `cout-relecture` et tickets relus trois fois par un agent neuf. Ticket 1 (T1) et ticket 4 de `passe-de-forme` (Q-1) prêts ; ticket 2 (T3) en reprise (`needs-info`). La PR de documentation entre les quatre fichiers, les sessions des tickets 1 et 4 partent après sa fusion.
- 2026-12-05 9 h UTC — Le produit valide T1 et T3 (P-7) et répond à Q-1 (B) et Q-4 (A) (P-8). Tickets à écrire, relire par un agent neuf, puis lancer. Le troisième projet : #54 refusée au tour 1 (deux bloquants de ticket, l'en-tête de `ci.yml` et la preuve de l'ADR) ; reprise poussée, `SPEC_ALL_SOC-1.31` ouvert pour l'en-tête.
- 2026-12-05 8 h 31 UTC — `skills#229` (9.10.1) fusionnée par le produit : la relecture ne sort plus en 12. L'architecte du troisième projet en est prévenu ; la relance de son Relecteur et la PR #54 sont de son ressort.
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
