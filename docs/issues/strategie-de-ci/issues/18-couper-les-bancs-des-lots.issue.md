# `lots.test.mjs` est coupé en trois fichiers

Status: Fait — PR MAJ-agency/skills#445
Type: task
Modèle: sonnet — un déplacement de tests sans changement ; la preuve est mécanique.
Blocked by: ticket 3 de `tests-des-scripts-copies` (PR MAJ-agency/skills#420), qui change les listes où un test se déclare
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/fusionner/scripts/lots.test.mjs`, `skills/chaine/fusionner/references/CONTENU.md`, `skills/chaine/tickets/references/scripts/docs/poses-du-plugin.mjs`, `skills/chaine/tickets/references/scripts/docs/poses-du-plugin.test.mjs`, `scripts/bancs-durees.json`, `scripts/bancs-lisent.json`, `skills/chaine/tickets/scripts/empreintes.json`, `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`

Spec : [`../strategie-de-ci.spec.md`](../strategie-de-ci.spec.md) (règle 9, A-23). Suite du ticket [8](8-rapides-repartis-selon-leur-duree.issue.md).

## Le besoin

`lots.test.mjs` dure 707 secondes dans `scripts/bancs-durees.json` : c'est le banc le plus long, devant `une-sous-pr-a-la-fois.test.mjs` (525 s), sur un total de 3 671 s. Un fichier ne se partage pas entre deux tranches, et ses tests se jouent l'un après l'autre. Il fixe donc un plancher à la durée de la sienne, quelle que soit la répartition. Il fait aussi 1 341 lignes.

## Ce qui est à faire

1. **Trois fichiers**, aux coupures que le fichier a déjà :

   | Fichier | Contenu |
   | --- | --- |
   | `lots.test.mjs` | `--taille`, construction, CI, dichotomie et boucle (l. 109 à 300 environ) |
   | `lots-reprise.test.mjs` | arrêt, attente, reprise, verrous et abandon (l. 315 à 815 environ) |
   | `lots-contenu.test.mjs` | contenu du lot, commits falsifiés, hooks et index (l. 817 à la fin) |

2. **Une aide commune**, `lots-jouet.mjs`, reçoit ce que plusieurs fichiers emploient : `poserHorloge`, `monter`, `valide`, `lancerEnGroupe` et les autres. Ce qui ne sert qu'à un fichier y reste.
3. **Les listes** : `bancs-durees.json`, `bancs-lisent.json`, `CONTENU.md`, et celles de `poses-du-plugin.mjs`.
4. **Les durées sont remesurées** par `node scripts/bancs.mjs mesurer`, pas divisées à la main.

## Décisions

1. **Le nom `lots.test.mjs` reste à l'un des trois.** Raison : sur la branche du ticket bloquant, un test supprimé ou renommé entre dans `ANCIENS_TESTS`, et le retrait dans les projets devrait le connaître.
2. **Les deux tests neufs entrent dans `TESTS_DU_PLUGIN`, et l'aide dans cette liste et dans `AIDES_DES_TESTS`.** `resteDansLePlugin` (`scripts/pose-du-socle.mjs`) ne reconnaît une aide qu'à cette seconde liste ; il ne change pas. Ces listes sont fermées, lues sur `feat/retrait-des-tests-copies` : un nom oublié y serait posé dans un projet, ou refusé. Les nombres que compte `poses-du-plugin.test.mjs` suivent : c'est le seul test que ce ticket modifie.
3. **Aucun test déplacé ne change** : ni titre, ni corps, ni délai. Seuls changent les imports et la place. Un test qu'il faudrait modifier pour le déplacer est une question à l'architecte.
4. **Écarté : accélérer les tests dans la même PR.** Le relecteur ne pourrait plus prouver que rien n'est perdu.
5. **Écarté : jouer les tests du fichier en parallèle.** Plusieurs mesurent des délais réels et des signaux.
6. **Aucune PR qui change `lots.test.mjs` n'est menée en même temps.** Le ticket 4 de `defauts-capitaine-precontrole` y ajoute des tests. Celui qui arrive après part du fichier dans son état du moment.
7. **La version** : la corrective suivante de `main`, avec sa note. Aucun projet n'a rien à faire.

## Surfaces

| Surface | Preuve |
| --- | --- |
| Aucun test perdu, ajouté ni renommé | sans test : la comparaison ne sert qu'une fois, avec un fichier qui n'existe plus ensuite ; la liste triée des titres, lue par `nomsDesTests` de `scripts/tranches.mjs` avant et après, est collée dans la PR |
| Aucun corps changé | sans test : même raison ; `git diff --color-moved=zebra`, lu par le relecteur : hors imports et exports, tout est déplacé |
| Chaque banc est déclaré dans `bancs-lisent.json` | `scripts/bancs.test.mjs`, « chaque banc du dépôt a sa déclaration, et chaque déclaration son banc » |
| Les trois bancs ont leur durée mesurée | sans test : un banc sans durée est admis et pèse la médiane ; la sortie de `mesurer` est collée dans la PR |
| `CONTENU.md` nomme les trois fichiers et l'aide | sans test : texte d'un inventaire, lu par le relecteur |
| Les deux tests et l'aide ne se posent pas dans un projet | sur la branche du ticket bloquant : `scripts/dossiers-poses.test.mjs`, qui compare les listes aux fichiers du plugin ; `poses-du-plugin.test.mjs`, « les listes : ce qui reste dans le plugin, ce qui est retiré, et le bloc », nombres mis à jour |
| Les deux tranches de `rapides` sont plus proches | sans test : durées lues sur la CI de la PR, avant et après, notées sous `## Comments` |

## Vérification

Les trois fichiers joués seuls, puis la CI de la PR hors brouillon.

## Hors périmètre

- `une-sous-pr-a-la-fois.test.mjs` et `fusionner.test.mjs` (470 s), les suivants.
- Le nombre de tranches de `rapides`.

## Comments

- La durée de chaque test n'a pas été mesurée à l'écriture. Si l'un des trois fichiers dépasse encore 400 secondes, la session le note ici, et l'architecte décide d'une autre coupe.
- 2027-01-01 — Relu seul avant le code, deux passages par deux agents neufs : cinq bloquants au premier, corrigés ; aucun au second, un doute répondu (décision 2) — maj-skills:axe-de-relecture, Sonnet

2027-01-02 — Durées, sur une session cloud à quatre cœurs.

- Par `mesurer` (tous les bancs de `rapides` ensemble) : `lots.test.mjs` 193 s, `lots-reprise.test.mjs` 399 s, `lots-contenu.test.mjs` 485 s. `lots-contenu.test.mjs` dépasse 400 secondes.
- Chaque fichier joué seul : 162 s, 252 s et 372 s.
- `fusionner.test.mjs`, que ce ticket ne change pas, est mesuré à 688 s (470 s auparavant). C'est désormais le banc le plus long.
- Les durées des deux tranches sur la CI ne sont pas lues : la PR reste en brouillon, et aucun job n'y tourne. D'après les durées mesurées, chaque tranche pèse 2 334 s.

2027-01-02 — Choix que le ticket ne tranchait pas.

- Les deux tests des discussions de revue, ajoutés en fin de fichier par le ticket 4 de `defauts-capitaine-precontrole`, vont dans `lots.test.mjs` : ils portent sur la construction et sur la CI.
- La décision 2 ne prévoyait que `poses-du-plugin.test.mjs`. `skills/chaine/tickets/scripts/retirer-les-tests.test.mjs` change aussi : les trois fichiers neufs sortent de son « projet d'avant », qui ne les a jamais reçus, comme `tests-du-projet.test.mjs`. Son compte reste 94.
- Dans `poses-du-plugin.test.mjs`, le compte du test « un test du plugin resté dans un projet est refusé » suit aussi (99 à 102).

2027-01-02 — Décision de l'architecte sur `lots-contenu.test.mjs` : pas d'autre coupe. Les deux tranches pèsent 2 334 s chacune, et aucun fichier ne fixe plus leur durée.
