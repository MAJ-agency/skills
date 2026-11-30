# PR de documentation à périmètre figé — carte du programme

Une PR de documentation déclare son périmètre à l'ouverture et le garde jusqu'à sa fusion : sa relecture indépendante converge avant le plafond. Cette carte est la mémoire durable de l'architecte : une session cloud repart d'un conteneur neuf, seul ce qui est commité survit. Une session de suite lit cette carte, puis la source, et reprend à la phase écrite sans reposer une question tranchée.

## Fiche

Phase: fini — tickets 1, 2, 3 et 5 fusionnés (#172, #173, #188, #208) ; ticket 4 retiré (P-5) ; preuve réelle au `## Fog`
Responsable: le responsable du produit
Architecte: architecte perimetre-fige du 2026-11-30 (reprise ouverte par le produit le 2026-11-30, mode « Auto », pour le suivi de la preuve réelle) ; précédente : architecte perimetre-fige du 2026-11-27 (2)
Objectif: une règle du régime 8, écrite dans les skills et vérifiée par des bancs et par un essai réel — périmètre déclaré, corrections limitées aux constats du verdict, fait nouveau renvoyé en suite, décision de plafond écrite par l'architecte.
Dépôts: `MAJ-agency/skills` (skills `relecture`, `relecteur`, `fusionner`, `architecte`, `chantier`, `socle-chaine-de-production`, glossaire `CONTEXT.md`) ; `MAJ-agency/essai-relecture-8` (l'essai réel) ; les projets reçoivent la règle par la mise à jour du plugin et la repose des scripts.
Source: le prompt d'ouverture de cette session (2026-11-27), résumé dans `## Source` — entrée brute, ni spec ni décision.
Capitaines: `skills` : capitaine skills du 2026-11-28 (lancé le 2026-11-28 par l'architecte de « gouverner nos boucles », procédure d'un dépôt sans la chaîne) ; précédent, archivé : capitaine skills du 2026-11-27
Relecteurs: `skills` : absent (dépôt sans la chaîne)

## Chantiers

| n°  | Chantier | Dépôt | Spec | Carte | Conducteur | État |
| --- | -------- | ----- | ---- | ----- | ---------- | ---- |
| 1   | Périmètre figé | `skills`, puis `essai-relecture-8` pour l'essai | [`perimetre-fige.spec.md`](../issues/perimetre-fige/perimetre-fige.spec.md) | sans carte de chantier (A-7) | l'architecte (A-7) | spec validée le 2026-11-27 ; PR #165 fusionnée le 2026-11-27 ; ticket 1 fusionné (#172, 8.6.0) ; tickets 1 et 2 fusionnés (#172 8.6.0, #173 8.8.0) ; fini : tickets 1 à 3 fusionnés (#172, #173, #188) ; ticket 4 retiré (P-5) ; ticket 5 fusionné (#208, 9.2.0, P-6) |

## Decisions-so-far

Décisions du produit :

- P-1 — (2026-11-27, prompt d'ouverture) Les quatre premiers points de l'objectif sont demandés : périmètre déclaré à l'ouverture, corrections limitées aux constats du verdict, fait nouveau renvoyé à une autre PR ou à un ticket, et, au plafond d'une PR de l'architecte, décision de plafond écrite par l'architecte lui-même. Ses mots : « il en a le droit ».
- P-2 — (2026-11-27) `Q-1` : aux tours 2 et 3 d'une PR de documentation, un constat nouveau sur un texte que l'auteur n'a pas touché ne bloque plus (spec, règle 5). Sa réponse à « doit-il encore bloquer la PR ? » : « ok non ».
- P-3 — (2026-11-27) `Q-2` : les constats « écartés au tri » ne sont pas transmis au tour suivant ; un constat faux qui revient se traite en clarifiant le texte (A-9). Le produit a lu cette conclusion et n'a rien objecté ; sa réponse « ok non » la couvre.

Décisions de l'architecte : A-1 à A-19, écrites avec leur raison dans la spec (`## Décisions de conception`) ; A-16 à A-19, prises après la fusion de la spec, y sont reportées par cette branche :

- A-16 — (2026-11-27) L'entrée `**Suite**:` du glossaire (`CONTEXT.md`, § « Relecture indépendante ») est écrite par le ticket 3, qui porte le tri « renvoyé en suite » ; elle se donne dans la ligne de situation de son prompt. Raison : la revue de ticket du ticket 1 a relevé que la marque `Suite — <objet> — <ticket ou PR>` n'a pas d'entrée au glossaire ; le ticket 2 n'ajoute que « PR de documentation » et « Périmètre ».
- A-17 — (2026-11-27) Le ticket 2 part de `main` après la fusion de la PR #170 du programme « gouverner nos boucles », relue à la source. Ordre d'entrée convenu : #169, #172, #170, #171. Raison : #170 modifie en profondeur `decision-relecteur.mjs`, `relecteur.mjs`, `relecteur/SKILL.md`, les deux `CONTENU.md`, l'étape 5 de `chaine-de-production.md` et `scripts/relecteur.test.mjs`, que le ticket 2 touche ; partir après elle évite de les recouper.
- A-18 — (2026-11-28) L'ADR de la relecture indépendante (point 2) est amendée d'une phrase par le ticket 3, donnée dans la ligne de situation de son prompt : le Relecteur pose aussi `à-reprendre` sur un périmètre absent ou dépassé, sans session de relecture (A-2). Raison : la session du ticket 2 l'a relevé ; l'ADR n'est pas dans le périmètre du ticket 2.
- A-19 — (2026-11-28) Les tickets 2 et 3 montent la version mineure, non la majeure. Raison : comme pour 8.4.0 à 8.7.0, un projet qui ne repose pas ses scripts ne voit rien changer, et un projet qui les repose le fait par une PR qu'il relit.
- P-4 — (2026-11-28) PR #175 au plafond de trois renvois sans défaut de contenu : fermée, et le même travail rouvert dans une PR neuve sur la même branche, remise à jour avec `main`. Réponse du produit à la recommandation : « oui ok ».
- P-5 — (2026-11-28) Le ticket 4 (essai réel sur `essai-relecture-8`) est retiré, `wontfix`. Raison : il demanderait une configuration CircleCI du dépôt d'essai, et les bancs des tickets 2 et 3 tiennent la mécanique ; la preuve se prend sur la première PR de documentation d'un projet en régime 8. Réponse du produit à la recommandation : « oui ok ».
- P-6 — (2026-11-29) Une erreur de forme de l'ordre de fusion ne fait plus avancer une PR vers le plafond, et le capitaine en dit la vraie cause : ticket 5. Réponse du produit à la proposition : « ok ».
- A-20 — (2026-11-29) Un commentaire d'un compte `OWNER`, `MEMBER` ou `COLLABORATOR`, non édité, qui n'est pas un renvoi du capitaine, dont le corps contient la chaîne `à-fusionner au sommet ` sans être un ordre de la forme exacte, est un « ordre mal formé » : ordre entre accents graves, texte avant la ligne, citation `> …`, paragraphe après (ticket 5, décision 3). Raison : P-6 veut qu'aucune erreur de forme n'avance une PR vers le plafond ; une fausse alerte (un commentaire qui cite l'ordre) ne coûte qu'un renvoi qui ne compte pas.
- A-21 — (2026-11-30) La carte reste sur `main` tant que la preuve réelle (P-5, `## Fog`) n'est pas notée au journal ; la PR qui la note retire ensuite la carte de `main`, comme le skill `architecte` le demande désormais à la phase `fini` (l'historique la garde). Raison : le suivi ouvert a besoin d'un lieu écrit jusqu'à la preuve.

## Fog

- Preuve en conditions réelles (P-5) : la première PR de documentation d'un projet en régime 8, après la fusion du ticket 3, converge-t-elle avant le plafond ? À noter au journal, avec l'URL de la PR.

- _(tranché, P-2)_ `Q-1` — Aux tours 2 et 3 d'une PR de documentation, un constat nouveau sur un texte inchangé depuis le tour précédent cesse-t-il de bloquer ? Recommandation : oui. Posée au produit le 2026-11-27.
- _(tranché, P-3)_ `Q-2` — Les constats « écartés au tri » sont-ils transmis au tour suivant ? Recommandation : non. Posée au produit le 2026-11-27.
- Deux sessions relisent un même tour et un seul verdict refusé suffit à refuser le tour ; leurs verdicts divergent en nombre et en gravité (spec, « Faits établis », fait 6). Hors de ce programme : à reprendre si la non-convergence persiste après la règle.
- La PR #6 du troisième projet a été fusionnée le 2026-11-27 sans commentaire `Décision de plafond`. Rien à faire ici : c'est le fait que la règle A-5 évite.

## Coût

| Rôle | Ticket | Session | Modèle | Contexte max | Coût $ |
| ---- | ------ | ------- | ------ | ------------ | ------ |
| architecte | — | architecte perimetre-fige du 2026-11-27 | — | — | — |
| architecte (suite) | — | architecte perimetre-fige du 2026-11-27 (2) | opus | 506 k | 55,70 (au 2026-11-28, 18 h 55 UTC) |
| ticket 1 (archivée) | 1 | session du ticket perimetre-fige 1 du 2026-11-27 | sonnet | 149 k | 2,12 |
| ticket 2 (archivée) | 2 | session du ticket perimetre-fige 2 du 2026-11-28 | opus | 405 k | 15,91 |
| ticket 3 (archivée) | 3 | session du ticket perimetre-fige 3 du 2026-11-28 | opus | 381 k | 16,85 |
| ticket 5 (archivée) | 5 | session du ticket perimetre-fige 5 du 2026-11-29 | sonnet | 189 k | 2,77 |
| architecte (reprise) | — | architecte perimetre-fige du 2026-11-30 | opus | — | — |
| capitaine `skills` (doublon, archivé) | — | capitaine skills du 2026-11-27 (2) | sonnet | 112 k | 0,47 |

## Passation

Mise à jour le 2026-11-30, à la reprise.

- **Où en est le chantier.** Fini. Tickets 1 à 3 fusionnés dans `main` : #172 (8.6.0), #173 (8.8.0), #188 (8.10.0, remplace la #175, P-4). Ticket 4 retiré (P-5). Ticket 5 fusionné : #208 (9.2.0, P-6, A-20).
- **Ce qui attend le produit.** Rien.
- **Suivi ouvert.** La preuve en conditions réelles (P-5, `## Fog`) : noter au journal la première PR de documentation d'un projet en régime 8 et si elle converge avant le plafond. Puis retirer la carte de `main` (A-21).
- **Sessions en vie.** Aucune lancée par ce programme. Le capitaine de `skills` (capitaine skills du 2026-11-28) est celui de « gouverner nos boucles ».
- **Environnement d'une session de suite.** `MAJ-agency/skills` seul ; la carte vit sur `main`.

## Journal

- 2026-11-27 — Programme ouvert par le produit. Plugin chargé 8.4.0, marketplace 8.4.0. Relevés faits par deux sous-agents : les commentaires des PR #5 et #6 du troisième projet, et le texte actuel des skills du régime 8. L'architecte du programme « définitions d'agents » (architecte definitions-d-agents du 2026-11-27) a été prévenu avant tout fichier de skill : son ticket 2 ne touche ni `relecture/`, ni `relecteur/`, ni `chaine-de-production.md` ; il touche `architecte/SKILL.md` § 5, les fichiers de version et `scripts/depot.test.mjs`. Accord : les tickets de ce programme partent de `main` après la fusion de son ticket 2. Spec écrite ; `Q-1` et `Q-2` posées au produit. Alerte d'usage déjà notée par l'autre carte : limite hebdomadaire du compte, levée le 2026-11-29 à 19 h UTC.
- 2026-11-27 20 h 47 UTC — PR brouillon #165 ouverte, périmètre déclaré dans son corps ; quatre contrôles verts. Le ticket 2 du programme « définitions d'agents » est livré (PR #166, 8.5.0), pas encore fusionné. Le produit demande s'il peut archiver la session : passation écrite, rappel programmé supprimé.
- 2026-11-27 21 h 10 UTC — L'architecte du programme « définitions d'agents » écrit que la PR #166 est fusionnée sur `main` (plugin 8.5.0) : les tickets de ce programme peuvent partir de `main`, en 8.6.0. Son programme passe à un architecte d'un autre compte, qui ne peut pas écrire à cette session, et son capitaine est archivé : ce programme lance son propre capitaine pour `skills` à la première PR prête.
- 2026-11-27 — A-9 ajoutée à la spec après un échange avec le produit sur les deux constats faux répétés de la PR #6 : l'auteur peut clarifier un passage écarté au tri comme « faux ». Les deux passages eux-mêmes sont dans le troisième projet (`GLOSSARY.md:320`, ticket `.14:77`) : leur correction revient au programme du troisième projet, cette session n'y écrit pas.
- 2026-11-27 — Le produit tranche `Q-1` et `Q-2` (`P-2`, `P-3`) : spec validée. Le produit n'a pas archivé la session : la passation ci-dessus reste écrite, l'architecte continue. Tickets confiés à un sous-agent.
- 2026-11-27 — Quatre tickets écrits par un sous-agent, commités, non relus. Son rapport : versions mineures 8.6.0, 8.7.0, 8.8.0 (le README dit « majeure quand un skill existant change de contrat » : l'usage des notes 8.4.0 et 8.5.0 est la mineure, retenue) ; `chantier/SKILL.md` ne porte pas l'ancienne règle du plafond (A-5 corrigée) ; un bloquant nomme le lieu de l'écart et non celui de la correction (A-10) ; deux lectures de « PR de documentation » (A-11) ; l'axe Tickets ne reçoit pas la criticité (A-12) ; le critère `D9` casse un banc d'égalité avec le régime 7, que le ticket 3 borne à `D1`–`D8` ; `relecteur/SKILL.md` dit que le Relecteur ne lit pas le corps d'un verdict, alors que le script le lira pour lui (ticket 2). Avant le ticket 4 : accord du produit sur le chemin sensible, Relecteur et capitaine à lancer sur `essai-relecture-8` ; le « relevé tardif » ne se provoque pas à coup sûr, le ticket 4 traite les trois issues.
- 2026-11-27 21 h 40 UTC — Session de suite ouverte par le produit (architecte perimetre-fige du 2026-11-27 (2)), sans message de la précédente. Plugin chargé 8.4.0, marketplace 8.5.0 : le fichier du marketplace fait foi. Branche remise à jour avec `main` (#167). Suite de la passation : relecture des quatre tickets par un agent neuf.
- 2026-11-27 21 h 42 UTC — Capitaine de `skills` lancé (capitaine skills du 2026-11-27 (2)), procédure d'un dépôt sans la chaîne, entière dans son prompt. Relecture des quatre tickets en cours par un agent neuf.
- 2026-11-27 21 h 45 UTC — L'architecte de « définitions d'agents » (reprise : architecte definitions-d-agents du 2026-11-27 (2)) signale un capitaine de `skills` déjà en vie (capitaine skills du 2026-11-27), vérifié par `get_session`. Le capitaine lancé ici, en double, est archivé, son réveil supprimé d'abord. Point de contact du ticket 3 : garder verts `scripts/agents.test.mjs` et les passages recopiés de `scripts/depot.test.mjs` ; aucun numéro de version réservé, la première PR livrée prend la suivante de `main`.
- 2026-11-27 22 h UTC — Première relecture des tickets par un agent neuf : 10 bloquants (A-10, A-11, A-12 non portés ; paraphrases de la spec ; partie auteur des règles 3 et 4 portée par aucun ticket ; surfaces sans preuve) et 5 doutes, tranchés par l'architecte : A-13 (les règles 1 à 4, côté auteur, mot pour mot dans `chaine-de-production.md` § 5, par le ticket 2) et A-14 (version : la mineure suivante de `main` à la livraison) ; fait 7 de la spec accordé à A-5. Corrections faites par un sous-agent (`13098d9`), puis seconde relecture du diff entier par un agent neuf.
- 2026-11-27 22 h 20 UTC — Seconde relecture par un agent neuf : 6 bloquants de forme (contradictions internes, preuves qui n'exercent pas la surface) et 7 doutes, tranchés par l'architecte ; corrigés par un sous-agent (`361c3f2`). Défaut prudent du ticket 3 accepté : « le tour précédent » est le dernier tour `refuse` avec `nonCompte: false`, et non `compte`, qui écarterait les tours d'avant une décision de plafond. A-15 : pas de troisième relecture ; un écart restant se tranche par la session du ticket.
- 2026-11-27 22 h 25 UTC — PR #165 sortie du brouillon, corps mis à jour (périmètre : `P-1` à `P-3`, `A-1` à `A-15`, complété avant toute relecture), ordre `à-fusionner au sommet 36bfd22…` et label. CI verte ; `main` avancé en 8.5.1 (#168) : `main` fusionné dans la branche, ordre reposé au sommet `7203bdf…`. `pnpm test` local : 2 échecs de `tests-creux` posé, faute de `node_modules` dans la session ; `bancs` vert en CI.
- 2026-11-27 22 h 41 UTC — PR #165 fusionnée par le capitaine (`78f6f85`) ; diff fusionné relu à la source : les six fichiers du périmètre, identiques au sommet ordonné.
- 2026-11-27 22 h 57 UTC — Session du ticket 1 lancée depuis `main` (session du ticket perimetre-fige 1 du 2026-11-27, sonnet). La carte se tient désormais sur la branche `claude/clever-babbage-p00ozi`.
- 2026-11-27 23 h 33 UTC — Ticket 1 livré : PR #172 (8.6.0), ordre et label posés par la session ; diff lu à la source par l'architecte, dans le périmètre du ticket (ADR, `architecte` § 5, tableau des rôles, glossaire en renvoi, banc, version). Deux doutes de sa revue tranchés : `Arbitrage — … — écarté` au plafond maintenu (règle 6, P-1, A-5) ; entrée `Suite` du glossaire renvoyée au ticket 3 (A-16). Deux échecs locaux de `references-posees` (faute de `node_modules`) déjà vus sur `main`.
- 2026-11-27 23 h 45 UTC — Coordination avec l'architecte de « gouverner nos boucles » (architecte gouverner-nos-boucles du 2026-11-27), qui partage le capitaine : file au premier entré, le second fusionne `main` et reprend la version suivante. Ses tickets qui touchent `architecte/SKILL.md`, `chantier/SKILL.md`, `chaine-de-production.md` et `scripts/bascule.test.mjs` partent de `main` après la fusion du ticket 2 ; je le lui écris à cette fusion, lue à la source.
- 2026-11-27 23 h 45 UTC — A-17 convenue avec l'architecte de « gouverner nos boucles » : le ticket 2 attend la fusion de #170.
- 2026-11-28 00 h 16 UTC — PR #172 fusionnée par le capitaine le 2026-11-27 à 23 h 54 UTC (`7e63b12`, 8.6.0) ; arbre fusionné identique au sommet ordonné `78a4f81`, lu à la source. Session du ticket 1 archivée (finie, aucun réveil en attente ; 2,12 $). Le ticket 2 attend la fusion de #170 (A-17).
- 2026-11-28 01 h 41 UTC — #169 (8.6.1) et #170 (8.7.0, `6f05d71`) fusionnées, lues sur `main` ; l'architecte de « gouverner nos boucles » l'a écrit. Ticket 2 lancé depuis `main` (session du ticket perimetre-fige 2 du 2026-11-28, opus) : repères à relire à la source après #170, version 8.8.0 attendue (A-14), entrée `Suite` laissée au ticket 3 (A-16).
- 2026-11-28 02 h 40 UTC — Ticket 2 livré : PR #173 (8.8.0 ; `main` passé en 8.7.1 par #171, fusionné par la session), ordre au sommet `344a7db`. Fichiers lus à la source : tous dans `Fichiers chauds:` du ticket, hors le ticket lui-même. Deux questions tranchées : A-18 (ADR point 2 au ticket 3), A-19 (mineure). Neuf choix par défaut prudent notés sous `## Comments` du ticket.
- 2026-11-28 03 h 12 UTC — PR #173 fusionnée par le capitaine à 02 h 51 UTC (`2436313`, 8.8.0) ; arbre identique au sommet ordonné `344a7db`, lu à la source. Session du ticket 2 archivée (finie, aucun réveil ; 15,91 $). Fusion écrite à l'architecte de « gouverner nos boucles ». Ticket 3 lancé depuis `main` (session du ticket perimetre-fige 3 du 2026-11-28, opus), avec A-16 et A-18 dans sa ligne de situation, 8.9.0 attendue.
- 2026-11-28 03 h 42 UTC — Ticket 3 livré : PR #175 (8.9.0), ordre au sommet `1b5d188`. Fichiers lus à la source : ceux du ticket, plus `CONTEXT.md` (A-16), l'ADR de la relecture indépendante et son banc `scripts/bascule.test.mjs` (A-18). Question de sa revue (D6) : A-16 à A-19 reportées dans la spec par cette branche.
- 2026-11-28 03 h 45 UTC — Question posée au produit : l'accord sur `scripts/chaine/**` d'`essai-relecture-8`, pour le ticket 4.
- 2026-11-28 04 h 13 UTC — PR #175 renvoyée par le capitaine à 04 h 07 UTC : conflit avec `main` après la #174 (8.8.1, « gouverner nos boucles »). Session du ticket 3 prévenue : fusion de `main` par commit de merge, version suivante, ordre reposé. Accord du produit pour le ticket 4 toujours attendu.
- 2026-11-28 04 h 30 UTC — #175 reprise par sa session au sommet `7d6b49a` (main fusionné, 8.9.0), lue à la source : mêmes 19 fichiers, seule la note de version change.
- 2026-11-28 04 h 47 UTC — La #176 (« gouverner nos boucles ») entre à `c15f90a` et prend 8.9.0 : la session du ticket 3 est priée de fusionner `main` sans attendre le renvoi et de prendre 8.10.0. Recoupement dit à l'autre architecte : `scripts/bascule.test.mjs` seul (une assertion, A-18) avec son ticket 104.
- 2026-11-28 05 h 11 UTC — PR #175 au plafond de trois renvois du capitaine (signalé par l'architecte de « définitions d'agents », relu à la source) : un conflit après #174, puis deux « le sommet a bougé », parce que les ordres de 04 h 30 et 05 h 05 de la session ajoutaient un paragraphe après la ligne `à-fusionner au sommet <sha>`. Au sommet `f709ea1` : 4 contrôles verts, aucun verdict. Question posée au produit (nouvelle PR, recommandée, ou fusion à la main). Fait à reprendre dans le skill : le prompt d'une session de ticket dit la forme exacte de l'ordre, mais une session l'a enrichie ; un banc ou un message de refus plus explicite l'éviterait.
- 2026-11-28 11 h 55 UTC — Capitaine de `skills` remplacé par l'architecte de « gouverner nos boucles » (contexte plein) : capitaine skills du 2026-11-28. `main` en 8.9.9 ; plus aucune PR de l'autre programme ouverte. #175 toujours au plafond ; décision du produit attendue depuis 05 h 30 UTC, rappelée à 06 h 31, 07 h 33, 09 h 37, 11 h 39.
- 2026-11-28 — Le produit demande si l'essai (ticket 4) est encore utile, CircleCI demandant de la configuration par dépôt. Proposé : ticket 4 en `wontfix`, la preuve prise sur la première PR de documentation d'un projet en régime 8. Réponse attendue.
- 2026-11-28 — P-4 : #175 fermée par l'architecte avec un commentaire ; la session du ticket 3 fusionne `main` (8.9.9), rejoue les tests et ouvre une PR neuve avec un ordre de la forme exacte.
- 2026-11-28 — P-5 : ticket 4 retiré (`wontfix`, ligne sous `## Comments` du ticket) ; la preuve réelle passe au `## Fog`.
- 2026-11-28 18 h 55 UTC — PR #188 fusionnée (`a5d6c98`, 8.10.0) ; arbre identique au sommet ordonné `0134c1b`, lu à la source. Session du ticket 3 archivée (aucun réveil ; 16,85 $). Fusion écrite à l'architecte de « gouverner nos boucles ». Programme fini ; #187 sortie du brouillon.
- 2026-11-29 — P-6 : ticket 5 écrit (`docs/issues/perimetre-fige/issues/5-ordre-mal-forme.issue.md`), à relire par un agent neuf avant son lancement.
- 2026-11-29 18 h 30 UTC — #205 (ticket 5) fusionnée, arbre identique au sommet ordonné. Session du ticket perimetre-fige 5 du 2026-11-29 lancée depuis `main` (sonnet), 9.2.0 attendue.
- 2026-11-29 18 h 52 UTC — Alerte d'usage : le compte approche de sa limite hebdomadaire, levée le 2026-12-04 à 18 h UTC ; dite au produit.
- 2026-11-29 19 h 05 UTC — Le dépôt est public : plus de nom, de dépôt client ni d'identifiant de session dans les textes ; ordre d'entrée convenu avec l'architecte de « gouverner nos boucles » (#208 avant sa #209).
- 2026-11-29 19 h 46 UTC — PR #208 (ticket 5) fusionnée par le capitaine skills de « socles à jour » (`3fe8a77`, 9.2.0), contrôles verts avant la fusion, après une remise sur `main` ; arbre identique au sommet ordonné `ab77a12`, lu à la source ; l'ordre de la session posé seul sur sa ligne. Session du ticket 5 archivée (2,77 $). Programme fini.
- 2026-11-29 22 h 50 UTC — Carte remise sur `main` après la réécriture des cartes au libellé (#212, ticket 124 de « gouverner nos boucles »).
- 2026-11-30 — Reprise par l'architecte perimetre-fige du 2026-11-30, ouverte par le produit. Plugin chargé 8.4.0, marketplace 9.3.3 : le fichier du marketplace fait foi. Aucune session du programme en vie. Preuve réelle : aucune PR de documentation en régime 8 ouverte depuis la fusion du ticket 3 dans les dépôts de cette session ; le projet où le constat est né n'y est pas. A-21 prise.

## Source

Prompt d'ouverture du 2026-11-27 (résumé). Constat, sur le troisième projet, régime 8 : les PR de documentation #5 et #6 ont atteint le plafond de trois tours refusés et ont été fusionnées à la main ; la relecture ne convergeait pas parce que la PR grossissait en cours de route ; deux faux positifs identiques revenaient à chaque tour. Objectif en cinq points : (1) périmètre déclaré à l'ouverture (fichiers, décisions, sujets) ; (2) entre deux tours, la session ne corrige que les constats du verdict ; (3) un fait nouveau, une décision nouvelle ou une ADR qu'un constat révèle part dans une autre PR ou un ticket, cité en suite ; (4) au plafond, l'architecte écrit la décision de plafond lui-même ; (5) à étudier : transmettre ou non les constats « écartés au tri ». Hors périmètre : les définitions d'agents, programme voisin (PR `MAJ-agency/skills#163`). Consigne : l'architecte applique la règle à sa propre PR de documentation.
