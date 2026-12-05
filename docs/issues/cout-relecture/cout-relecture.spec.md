# Coût de la relecture : valeurs par défaut du gabarit et un seul axe pour une PR de documentation

État : décisions du produit du 2026-12-05 (P-7 de la carte `chaine-aikido`) ; décisions de conception à relire par l'architecte. Part de `main` (9.10.1).

## Le problème

Une relecture coûte cher, surtout en documentation. Une PR de pure documentation lance jusqu'à trois axes, Documentation, Tickets et Règles métier. Chacun est un sous-agent Opus qui relit tout le diff. Une PR sensible tourne en effort extra. Le produit a validé deux baisses de coût (lot C de l'analyse « chaîne et Aikido ») :

- **T1** : le gabarit du contrat pose des valeurs moins chères ;
- **T3** : une PR de pure documentation n'a plus qu'un axe, qui ne bloque que ce qui ferait coder un agent de travers. La forme part à la passe de forme.

## Faits établis

Relevé du 2026-12-05 sur `main` (9.10.1).

1. **Le gabarit du contrat.** `skills/chaine/socle-chaine-de-production/references/chaine.json` : `relecture.sensible` vaut `{ "modele": "opus", "effort": "xhigh" }` (l. 17), `documentationSimple` vaut `false` (l. 18), `securityReview` vaut `"pr"` (l. 19). Son `$comment` (l. 2) décrit chaque sous-clé ; il ne dit pas quand passer `securityReview` à `livraison`.
2. **Les textes qui énoncent ces valeurs.**
   - `socle-chaine-de-production/references/CONTENU.md` l. 5 : « Opus en effort moyen et Opus en effort extra » ; « `documentationSimple`, `false` dans le gabarit » ; « `securityReview`, `pr` dans le gabarit ».
   - `socle-chaine-de-production/SKILL.md` l. 23 : « relu en régime sensible (effort extra, `/security-review`) ».
   - `socle-chaine-de-production/references/docs-agents/chaine-de-production.md` l. 23 (tableau des rôles, ligne « Session de relecture ») : « Opus, effort moyen ; effort extra pour une PR sensible ». l. 42 (§ 5, point 4 bis) : « Une règle de criticité haute veut deux verdicts validés de deux sessions », sans l'exception de la relecture simple.
   - `socle-chaine-de-production/references/adr/ADR_ALL_ARC-N-relecture-independante.md` l. 22 (point 9, « sur option ») et l. 25 (point 12, « `pr` par défaut »).
   - `relecteur/references/CONTENU.md` l. 13 : « `opus`/`medium` et `opus`/`xhigh` par défaut, `A-128`. Le lot 6c la pose dans le gabarit du socle avec ces valeurs. »
   - `NOTES-DE-VERSION.md` (9.6.0, l. 98) est historique : il ne change pas.
3. **Les défauts du code.** Sans la sous-clé, le Relecteur prend `DEFAUTS` (`relecteur/scripts/relecteur.mjs` l. 121) : `sensible` à `opus`/`xhigh`, `documentationSimple` à `false`. `lireCleRelecture` (`fusionner/scripts/revue-exigee.mjs` l. 436-453) rend `documentationSimple: r.documentationSimple === true`, donc `false` sans la sous-clé. `documentationSimple` est née en 9.6.0 (2026-12-04) : un projet posé avant n'a pas la sous-clé dans son contrat.
4. **Les bancs qui tiennent ces valeurs.** `scripts/bascule.test.mjs` l. 305 exige le gabarit mot pour mot (`effort: "xhigh"`, `documentationSimple: false`) ; l. 309 relit le gabarit par `lireCleRelecture` (`documentationSimple: false`) ; l. 311-312 exige la ligne `DEFAUTS` de `relecteur.mjs`, avec le commentaire « Les valeurs par défaut du Relecteur sont celles du gabarit (P-64) ». `relecteur/scripts/relecteur.test.mjs` monte un contrat sans `sensible` (l. 19, `CONTRAT`) et attend `xhigh` des `DEFAUTS` (l. 153, 340, 660, 670, 674, 825, 846, 1118, 1253).
5. **Ce que fait déjà `documentationSimple`.** `relectureSimple` (`revue-exigee.mjs` l. 243-245) : vrai quand le réglage vaut `true` et qu'aucun fichier n'exige la revue (`exigeRevue`, l. 230). Le Relecteur (`relecteur.mjs` l. 269-274) et le capitaine passent alors `--documentation-simple` à `double-relecture.mjs`. Seules la descente d'une règle haute et un en-tête illisible exigent encore deux verdicts (`double-relecture.mjs` l. 13-18, l. 1000). Le couple de la session suit (`relecteur.mjs` l. 357) : `ordinaire` pour un verdict, `sensible` pour deux. Rien ne change dans la session elle-même : elle joue tous ses axes.
6. **Le choix des axes dans la session.** `relecture/SKILL.md`, étape 4 (l. 77-93). `gestes.sh axes` (`relecture/scripts/gestes.sh` l. 415-475) écrit « revue exigée : non », « revue exigée : oui », ou « revue exigée : oui, un fichier qu'aucune ligne de la table ne couvre est du code : » suivi de ces fichiers (l. 425-438). Il lit déjà le contrat de la base par `lireCleRelecture` pour `securityReview` (l. 440-452), en passant un mot, jamais le chemin du module, en `process.argv[1]` (correctif 9.10.1). Il ne lit pas `documentationSimple`. La table (l. 83-91) donne à une PR de pure documentation les axes Tickets (un ticket, une spec, une carte), Règles métier (une règle, une criticité, le glossaire) et Documentation (le reste). L'axe Règles ne s'y ajoute que pour un fichier hors de la table (l. 91) ; la PR n'est alors plus « revue exigée : non ».
7. **Les axes.** `relecture/SKILL.md` étape 6 (l. 113-127) : un sous-agent `maj-skills:axe-de-relecture` par axe (Opus, lecture seule, `agents/axe-de-relecture.md`), son prompt et sa liste fermée (l. 119-125). Les trois axes de documentation reçoivent `<périmètre>` ; Documentation et Règles métier reçoivent aussi `<criticité>`. Les critères qui jugent le fond sont dispersés : `D3` (une décision sans ADR), `D9`, `K7` et `M5` (le périmètre), `K3` (décision laissée ouverte), `K5` (surface sans preuve), `M1` à `M4` (criticité, cas, vocabulaire d'une règle).
8. **Le tri.** `relecture/SKILL.md` étape 7 : « De pure rédaction » (l. 139) range sous « Pour la passe de forme » tout constat qui ne changerait ni le code écrit à partir du texte ni la preuve. La borne des tours suivants (l. 142) et la décision de plafond finale (l. 150) gardent bloquant « un constat de l'axe Règles métier sur une règle de criticité haute ». `CONTEXT.md` l. 76 le redit.
9. **Le verdict.** `relecture/references/verdict.md` l. 16-22 : une ligne par axe sous « Axes et contrôles », puis la ligne `Session`. `fusionner/scripts/verdict.mjs` ne lit que l'en-tête, les bloquants du tableau, les écartés « faux » et la rubrique « Pour la passe de forme » : aucune machine ne lit les lignes des axes.
10. **Les bancs du skill `relecture`.** `scripts/relecture.test.mjs` : `PROMPTS` et `AXES` (l. 34-35) ; les listes fermées (l. 211-216) ; les marqueurs de chaque prompt (l. 284-299) ; la table de l'étape 4 à huit lignes et la table de l'étape 6 (l. 485-524) ; le geste `axes` joué sur une sous-PR de code (test l. 897, sortie exacte l. 1012). `scripts/agents.test.mjs` l. 142-165 : chaque prompt fait lire les règles d'abord.
11. **Qui livre la forme.** Depuis 9.8.0, la rubrique « Pour la passe de forme » porte des puces que `corrections-de-forme.mjs` lit (spec `passe-de-forme`, A-1) : `` remplacer `<ancien>` par `<nouveau>` `` ou `` ajouter après `<ancre>` la ligne `<nouvelle>` ``.

## Ce que le produit a décidé (2026-12-05, P-7)

1. **T1.** Le gabarit `chaine.json` pose `documentationSimple: true` et le couple `sensible` à Opus en effort élevé (`high`). `securityReview` reste `"pr"` : `"livraison"` suppose un outil d'analyse externe (Aikido) branché, et la documentation dit quand basculer.
2. **T3.** Avec `documentationSimple`, une PR de pure documentation a un seul axe. Il ne bloque que ce qui ferait coder un agent de travers : une contradiction, une décision manquante, une preuve qui ne teste pas sa surface, un écart à une règle de criticité haute. La forme va à la passe de forme.

## Ce qui change, vu par le produit

- Un projet posé après ce changement relit ses PR de documentation en une session ordinaire, avec un seul sous-agent.
- Une PR sensible coûte moins : effort élevé au lieu d'extra.
- Un projet déjà posé ne change pas tant qu'il ne modifie pas son contrat. La note de version dit comment.
- Une PR de documentation n'est plus refusée pour de la forme : la forme part en corrections, appliquées par la passe de forme.

## Décisions de conception

- **A-1 — Le gabarit seul change de valeurs.** `chaine.json` l. 17 : `"sensible": { "modele": "opus", "effort": "high" }` ; l. 18 : `"documentationSimple": true` ; l. 19 inchangée. Raison : décision 1 du produit.
- **A-2 — Les défauts du code ne changent pas.** `DEFAUTS` de `relecteur.mjs` (l. 121) garde `xhigh` et `false` ; `lireCleRelecture` garde `false` sans la sous-clé. Le lien « les défauts du Relecteur sont ceux du gabarit » (P-64, commentaire de `bascule.test.mjs` l. 311) devient « les défauts du Relecteur sont ceux du gabarit d'avant la 9.11.0 : un contrat sans la sous-clé garde son comportement ». Raison : un projet posé avant la 9.6.0 n'a pas `documentationSimple` (fait 3). Changer le défaut du code changerait sa relecture sans PR ni accord. Un contrat posé ne se réécrit pas, ni par le gabarit ni par le code.
- **A-3 — Un projet adopte les valeurs par une PR de son contrat.** La note de version le dit : sur `develop`, `.claude/chaine.json`, `relecture.documentationSimple` à `true` et `relecture.sensible.effort` à `"high"`. `.claude/**` est un chemin sensible du gabarit : un ticket dont la ligne `Sensibles:` couvre `.claude/chaine.json`, l'accord du produit, et `/security-review` comme toute PR sensible. La clé se lit sur la base de chaque PR : un sujet ouvert prend les valeurs quand le capitaine lui reporte `develop`. `depuis` ne bouge pas. Raison : le produit décide de ce qu'il paie, projet par projet.
- **A-4 — Quand passer `securityReview` à `livraison`.** Une phrase, la même partout où le réglage est décrit : « à passer à `livraison` une fois un outil d'analyse externe (Aikido, par exemple) branché sur le dépôt et lancé sur chaque PR ; d'ici là, `pr` ». Elle s'écrit dans le `$comment` du gabarit, dans `socle-chaine-de-production/references/CONTENU.md` l. 5, dans `chaine-de-production.md` § 5 point 4 bis (l. 42), et dans le point 12 de l'ADR (l. 25). Raison : décision 1 du produit ; `livraison` retire `/security-review` des sous-PR, ce que seul un outil externe compense.
- **A-5 — Qui dit « relecture simple » dans la session : le geste `axes`.** Quand il écrit « revue exigée : non » (et seulement alors), `axes` écrit une ligne de plus, juste après : « relecture simple : oui », ou « relecture simple : non, <cause> ». « oui » exige les quatre :
  1. aucun fichier hors de la table (la ligne est « revue exigée : non », pas « revue exigée : oui, un fichier … ») ;
  2. le contrat de `origin/<base>` lu par `lireCleRelecture` rend un objet dont `documentationSimple` vaut `true` ;
  3. `relectureSimple` existe dans le `revue-exigee.mjs` de la base et rend vrai (`lireBase('origin/<base>')`) ;
  4. `double-relecture.mjs --documentation-simple` de la base, joué comme le Relecteur le joue (`--base <base> --tete <sommet> --titre <titre> --branche <tête>`, `fichiers.txt` sur l'entrée standard), sort en 0.

  Toute autre issue rend « non », avec sa cause : `documentationSimple` absent ou `false`, contrat sans clé ou illisible, `relectureSimple` absent (scripts posés d'avant), deux verdicts exigés (sortie 20 : descente d'une règle haute ou en-tête illisible), calcul en échec (toute autre sortie). Jamais « oui » sur un échec. La lecture du contrat se fait dans le même appel `node --input-type=module` que `securityReview`, le premier argument restant un mot. Raison : la session juge comme le Relecteur, avec ses calculs ; une PR où le Relecteur a mis deux sessions au couple `sensible` garde tous ses axes ; dans le doute, plus d'axes, jamais moins.

- **A-6 — Un axe neuf, « Documentation simple ».** Sur « relecture simple : oui », il remplace Documentation, Tickets et Règles métier. Les contrôles de l'étape 5 ne changent pas (`C1` toujours ; `C3` et `C4` sont sans objet, une PR sans fichier qui exige la revue ne touche aucun chemin sensible). Même agent, `maj-skills:axe-de-relecture`, même repli. Deux fichiers neufs : `relecture/references/prompt-documentation-simple.md` et `relecture/references/criteres-documentation-simple.md`. Le prompt suit la forme des trois prompts de documentation : `{{PROJET}}`, `{{ARBRE}}`, `{{BASE}}`, `{{DIFF}}`, `<critères>`, `<criticité>`, `<périmètre>`, les règles lues d'abord dans `{{BASE}}`, le diff par son chemin en dernier, la liste « Fichiers du diff lus : ». Il lit, pour vérifier un point, ce que lisent les trois prompts de documentation réunis. Raison : décision 2 du produit ; un sous-agent au lieu de trois.
- **A-7 — Les critères de l'axe, `S1` à `S6`, liste fermée.**
  - `S1 Contradiction` : le diff écrit une chose que contredit un autre texte du dépôt (spec, ticket, règle, ADR, glossaire, méthode), ou deux de ses propres textes se contredisent.
  - `S2 Décision manquante` : un ticket ou une spec laisse un choix ouvert qu'un agent devrait trancher en codant ; une décision structurante écrite sans ADR ni décision qui la couvre (le sens de `K3` et de `D3`).
  - `S3 Preuve sans sa surface` : une surface sans preuve, ou une preuve (un banc, une commande) qui n'exerce pas la surface qu'elle prétend prouver (le sens de `K5`).
  - `S4 Règle haute` : un écart à une règle de criticité haute, lue sur la base ou sur la tête, la plus haute l'emportant : son énoncé contredit, ses cas perdus, sa criticité changée sans trace (le sens de `M1` à `M4`, limité aux règles hautes).
  - `S5 Périmètre` : `D9`, `K7` et `M5` réunis, seulement si la PR porte une déclaration (voir Q-1).
  - `S6 Forme` : un défaut de pure rédaction. Toujours un doute, jamais bloquant, rendu avec sa correction mot pour mot, aux deux formes de la rubrique (fait 11).

  Un écart hors de cette liste n'est pas rendu. Raison : les quatre catégories du produit, plus le périmètre qui borne le régime 8 et la forme qui nourrit la passe.

- **A-8 — Le tri.** Un constat `S1` à `S5` passe le tri comme celui d'un autre axe, « De pure rédaction » compris. Un constat `S6` va sous « Pour la passe de forme », sa correction recopiée telle quelle ; une correction qui ne se lit pas aux deux formes devient un doute du tableau. La borne des tours suivants et la décision de plafond finale gardent bloquant un constat `S4`, comme celui de l'axe Règles métier sur une règle haute (`relecture/SKILL.md` l. 142, 147, 150 ; `CONTEXT.md` l. 76). Raison : la règle haute bloque à tout tour, quel que soit l'axe qui la voit.
- **A-9 — Le verdict.** `verdict.md` : une ligne `- Documentation simple : <joué | non exécuté, et la cause | sans objet>` sous « Axes et contrôles », après `Règles métier`. En relecture simple, les lignes Documentation, Tickets et Règles métier valent `sans objet (relecture simple)`. Hors relecture simple, `Documentation simple` vaut `sans objet`. L'en-tête ne change pas : `verdict.mjs` ne change pas. Raison : fait 9.
- **A-10 — Rien ne change hors de la session.** Ni `relecteur.mjs`, ni `revue-exigee.mjs`, ni `double-relecture.mjs`, ni `verdict.mjs`, ni l'agent `axe-de-relecture`, ni le capitaine. Un projet n'a rien à reposer : `gestes.sh`, les prompts et les critères vivent dans le plugin, et `axes` joue les scripts que le projet a déjà posés (`relectureSimple` depuis 9.6.0). Raison : le Relecteur et le capitaine tiennent déjà la relecture simple (fait 5).
- **A-11 — Versions.** Ticket 1 : mineure (le gabarit change ce qu'une pose écrit). Ticket 2 : mineure (un axe, un prompt et une liste de critères ajoutés). La suivante de `main` à l'ouverture de chaque PR. Raison : `README.md` l. 203, « mineure pour un skill ou un gabarit ajouté ».
- **A-12 — Deux tickets en série.** 1 : T1, les valeurs et leurs textes. 2 : T3, l'axe unique. Raison : ils écrivent les mêmes phrases (`$comment` du gabarit, `CONTENU.md` l. 5, point 9 de l'ADR, `chaine-de-production.md`), plus `NOTES-DE-VERSION.md` et `plugin.json`. Le ticket 4 de `passe-de-forme` ne touche aucun de ces textes : il peut partir en parallèle de l'un ou l'autre ; la seconde PR fusionnée reprend `main` et prend la version suivante.

## Questions ouvertes

Deux questions restent au produit. Le ticket 2 suit la réponse par défaut écrite pour chacune ; une autre réponse changera un critère, sans ticket de plus.

- **Q-1 — Le périmètre déclaré bloque-t-il encore ?** Le produit a nommé quatre catégories. Le périmètre (`D9`, `K7`, `M5`) n'en est pas une : il refuse une décision qu'une PR de documentation écrit sans la déclarer. Par défaut : il bloque encore (`S5`). Raison : c'est la garde du régime 8 sur ce qu'une PR de documentation décide ; sans elle, une décision passerait sans que personne ne l'ait vue.
- **Q-2 — La trace de criticité d'une règle qui n'est pas haute.** `D8` et `M1` à `M3` exigent la section « Criticité » de la PR pour toute règle créée ou réénoncée. En relecture simple, seul `S4` en garde le fond, pour les règles hautes. Par défaut : pour une règle qui n'est pas haute, un manque de trace n'est plus bloquant (l'axe ne le rend pas). Raison : la décision 2 du produit, lue à la lettre ; la double relecture et la criticité portent sur la PR de code (point 9 de l'ADR). Si le produit veut la garder, elle devient `S7`.

## Hors périmètre

- Changer le contrat d'un projet posé (A-3) ; poser `securityReview: "livraison"` dans le gabarit.
- Le modèle de l'agent `axe-de-relecture` (Opus) ; un axe sur Sonnet.
- Les PR qui touchent du code : leurs axes ne changent pas.
- T2 (ne relire que le delta au deuxième tour), T5 et le lot B : en attente d'une décision du produit.

## Tickets

| Ticket                                              | Objet                                                                                        | Modèle | Bloqué par |
| --------------------------------------------------- | -------------------------------------------------------------------------------------------- | ------ | ---------- |
| [1](issues/1-valeurs-du-gabarit.issue.md)           | Le gabarit pose `documentationSimple: true` et `sensible` en effort élevé ; leurs textes     | sonnet | —          |
| [2](issues/2-un-axe-pour-la-documentation.issue.md) | Un seul axe, « Documentation simple », pour une PR de pure documentation en relecture simple | opus   | 1          |

En parallèle de l'un ou l'autre : le ticket [4 de `passe-de-forme`](../passe-de-forme/issues/4-passe-avant-livraison-a-la-main.issue.md) (Q-1 de cette spec-là, réponse B), sonnet.
