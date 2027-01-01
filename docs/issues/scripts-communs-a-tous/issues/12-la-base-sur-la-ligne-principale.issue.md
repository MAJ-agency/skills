# Une PR n'entre que si son diff part de la ligne principale de sa cible

Status: Fait — PR #423
Type: fix
Label: contre-revue
Modèle: opus — une erreur laisse entrer un changement que personne n'a jugé, ou renvoie des PR saines.
Blocked by: 11
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/fusionner/scripts/github.sh`, `skills/chaine/fusionner/scripts/passer.sh`, `skills/chaine/fusionner/scripts/lot.sh`, `skills/chaine/fusionner/scripts/integration.sh`, `skills/chaine/fusionner/scripts/boucle.sh`, `skills/chaine/fusionner/scripts/meme-contenu.sh`, `skills/chaine/fusionner/scripts/fusionner.test.mjs`, `skills/chaine/fusionner/scripts/sujet-fusionner.test.mjs`, `skills/chaine/fusionner/scripts/circuit-des-brouillons.test.mjs`, `skills/chaine/fusionner/scripts/lots.test.mjs`, `skills/chaine/fusionner/scripts/integration-banc.test.mjs`, `skills/chaine/fusionner/scripts/meme-contenu.test.mjs`, `skills/chaine/fusionner/SKILL.md`, `skills/chaine/fusionner/references/CONTENU.md`, `skills/chaine/fusionner/references/integration.md`, `skills/chaine/sujet/scripts/sujet.sh`, `skills/chaine/sujet/scripts/sujet.test.mjs`, `skills/chaine/sujet/scripts/depot-jouet.mjs`, `skills/chaine/sujet/SKILL.md`, `skills/chaine/tickets/scripts/empreintes.json`, `docs/issues/scripts-communs-a-tous/issues/11-plusieurs-bases-communes-avec-develop.issue.md`, `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`

Spec : [`../scripts-communs-a-tous.spec.md`](../scripts-communs-a-tous.spec.md). Suite du [ticket 11](11-plusieurs-bases-communes-avec-develop.issue.md).

## Le défaut

Le ticket 11 refuse une PR vers `develop` qui a plusieurs bases communes avec elle. Deux cas restent.

**A. Une sous-PR vers un sujet.** `sujet.sh` liste ses fichiers depuis un seul `git merge-base`. Quand la sous-PR et son sujet ont reçu `develop` chacun de son côté, ils ont deux bases. Ce que la sous-PR annule peut manquer à la liste. Rejoué : `a-juger` sort en 0 sans le fichier, que la fusion remet à son ancien contenu.

**B. Une PR vers `develop`, avec une seule base.** Un premier commit change un fichier, un second l'annule. La relecture ne voit rien de ce fichier, à raison. Puis `develop` reçoit le premier commit par un merge. La base devient ce commit, et la fusion annule maintenant le fichier dans `develop`. `meme-contenu.sh` garde le verdict. Déduit du code, à rejouer.

## La règle

**Une PR n'entre que si elle a une seule base commune avec sa cible, et que cette base est sur la ligne des premiers parents de la cible.**

Raison : avec une seule base, la fusion ne change dans la cible que ce que montre le diff depuis cette base. Et si cette base change pour un même sommet, c'est qu'un de ses commits est entré par un autre chemin : la nouvelle base sort de la ligne principale, et le contrôle rejoué refuse la PR. Le diff relu reste donc celui qui entre, à deux conditions : rejouer le contrôle chaque fois que la cible est relue, et que la cible n'avance jamais par avance rapide sur un commit venu d'ailleurs, qui entrerait sur sa ligne principale. Un sujet reçoit donc `develop` par une fusion, même sans commit à lui (décision 17).

Essayée avec git 2.43.0 :

| n° | Cas | Réponse |
| --- | --- | --- |
| 1 | Deux bases, la PR annule un fichier, ou une ligne d'un fichier qu'elle change aussi | refus |
| 2 | Cas B, avec ou sans autre changement dans le même fichier | refus |
| 3 | Cas B, puis la cible renomme le fichier | refus |
| 4 | Sous-PR et sujet ont reçu `develop` chacun de son côté | refus, même si rien n'est annulé |
| 5 | PR partie d'une autre, entrée ensuite par un merge | refus, même si rien n'est annulé |
| 6 | Une ligne « refus », la cible fusionnée ensuite dans la branche | entre |
| 7 | PR ordinaire ; la cible a avancé, merges compris ; elle change les mêmes fichiers | entre |
| 8 | La sous-PR a reçu un `develop` que son sujet n'a pas | entre tant que le sujet ne l'a pas ; refus ensuite, que le sujet ait ou non des commits à lui (décision 17) |
| 9 | PR partie de `develop`, reciblée sur un sujet qui a déjà ses commits | refus si son point de départ est entré dans le sujet par une fusion ; entre s'il est sur la ligne principale du sujet |

Les refus sans danger des lignes 4, 5, 8 et 9 sont voulus. Accepter une base de la ligne de `develop` vers un sujet rouvrirait le défaut : le verdict a pu être rendu sur une base plus ancienne, où l'annulation ne se voit pas. Mesure sur les mises à jour passées des PR de deux dépôts : aucun refus sur 492 dans celui-ci ; dans un projet, 3,5 % des 3 119 mises à jour depuis `develop`, et 1,7 % des 2 190 mises à jour depuis un sujet.

## Décisions

1. **Une fonction de `github.sh` remplace `base_avec_develop`** : elle prend le sommet et la cible. Retours inchangés : 0 et la base ; 1, le motif et le remède ; 2, panne.
2. **Les motifs** : ceux du ticket 11, avec le nom de la cible à la place de `develop`, et un troisième : « la base commune avec <cible> n'est pas sur sa ligne principale : fusionner <cible> dans la branche, puis redemander la relecture ».
3. **Le contrôle se joue avant chaque mise à jour de la branche.** Une mise à jour fait entrer le changement caché dans la branche, et la trace disparaît.
4. **`passer.sh`, `lot.sh`, `integration.sh`** : aux mêmes endroits et avec les mêmes suites qu'au ticket 11. Seule la règle change.
5. **`sujet.sh`** : dans `fichiers_a_juger`, donc dans `a-juger` ; dans `fusionner`, après `rafraichir` et avant chaque mise à jour, tour suivant compris ; sous l'ascendance documentaire, qui dispense de la mise à jour, avant la fusion ; dans `relancer`, avec ou sans `--brouillon`, avant la mise à jour et avant le verdict `conflit`. Refus : sortie 4. Panne : sortie 11. Sur la ligne 8, `fusionner` rafraîchit le sujet, puis refuse la sous-PR : le remède fonctionne alors, et le commentaire du code le dit.
6. **Dispensées** : une livraison de sujet, telle que `passer.sh` la reconnaît (`sujet/<nom>`, ou `livraison/…` prouvée par `livraison_intermediaire`), y compris dans `relancer` ; et une PR de mise à jour, qui garde ses propres contrôles.
7. **`boucle.sh`** : la sortie 4 de `relancer --brouillon` renvoie la PR avec son motif, comme la sortie 2 le fait pour un conflit. Aujourd'hui, elle la laisserait en brouillon à chaque tour, sans rien dire à l'auteur.
8. **Un conflit et un refus ensemble** : le refus passe d'abord. Son remède règle les deux.
9. **`meme-contenu.sh`** : V qui ne tient pas la règle vers la cible du moment rend `différent`, pour `develop` comme pour un sujet, à la place que le ticket 11 a fixée. Panne : `illisible`. Il la calcule par `p`, sans sourcer `github.sh`. Raison : sans cela, le remède suffirait à faire entrer la PR sur l'ancien verdict.
10. **Étape 5 ter de `passer.sh`** : `revue_du_capitaine` relit `develop`. Après elle, `passer.sh` vérifie que `develop` est encore contenu dans le sommet. Sinon sortie 5, rien n'entre.
11. **Une panne n'est pas un refus.** Quand un objet manque, `git merge-base --all` de git 2.43.0 sort en 1, comme pour « aucune base ». Sur une sortie 1, le code joue donc `git rev-list --count <a> <b>`, qui sort alors en 128 : un échec est une panne. Cela vaut dans la fonction de la décision 1, dans `meme-contenu.sh` et dans `sans_commit_du_lot`. Aucun texte d'erreur n'est lu.
12. **`exiger_une_base`** sort en 5 même si le retour à l'état propre échoue, quand git est en panne.
13. **`regrouper` et `ouvrir --specs`** reciblent comme aujourd'hui. Quand la PR reciblée ne tient pas la règle vers son sujet, un commentaire donne le motif et le remède : celui de `regrouper`, à la place de « Rien à faire côté session » ; `ouvrir --specs`, qui n'en pose aucun sinon, en pose un.
14. **Écarté : comparer les fichiers, puis les lignes, que la fusion change à ceux du diff relu.** Essayé : des changements cachés passent encore, et des PR saines sont refusées quand même.
15. **Les restes du ticket 11** : un banc du clone superficiel d'`integration.sh` ; le commentaire de `baseEnPanne` qui cite une fonction absente ; l'en-tête « Sorties » d'`integration.sh` ; dans `integration.md`, une PR d'intégration refusée en sortie 4 se défait par `integration.sh sortir` ; dans la décision 4 du ticket 11, la phrase « Après le dernier tour, l'étape 5 bis garantit que `develop` n'a pas bougé », que la décision 10 remplace ; dans sa décision 8 et dans l'en-tête de `meme-contenu.sh`, ce qui est dit d'une cible `sujet/<nom>`, que la décision 9 remplace.
16. **La version** : la corrective suivante de `main`, avec sa note, qui demande de reposer ensemble les scripts changés.
17. **`rafraichir` fait recevoir `develop` au sujet par `git merge --no-ff`**, et lui seul. En avance rapide, un sujet sans commit à lui prenait ce `develop` pour ligne principale : une sous-PR qui l'avait fusionné puis annulé y trouvait sa base, et entrait sur un verdict rendu depuis l'ancienne. Une PR de mise à jour avance aussi le sujet par avance rapide, sans danger : sa fusion a le sommet du sujet pour premier parent, et ses retouches sont jugées une à une. `clore` compare le dernier `develop` reçu quand le sujet livré n'a de plus que des fusions de `develop` à l'arbre même de celui-ci.
18. **`sujet.sh fusionner`, après le second contrôle du verdict**, qui relit le sujet : le sujet n'est plus contenu dans le sommet, sortie 5, rien n'entre. Sous l'ascendance documentaire, les bases communes se contrôlent encore, puis ce que le sujet apporte se rejuge : autre chose que de la documentation, sortie 5.
19. **`integration.sh` ne réunit pas une PR qui partage avec une PR déjà réunie des commits absents de `develop`** : ce qu'elle en annule disparaîtrait, sans que son diff contre `develop` le montre. `sans_commit_du_lot` passe dans `github.sh`, et se joue avant chaque fusion de la construction. La PR est écartée avec son motif et passera seule ; git en panne : sortie 5.
20. **Le sujet que nomme une livraison, illisible, n'est pas un sujet absent** (`rapatrier_sujet` de `github.sh`) : sortie 5 de `passer.sh`, 11 de `relancer`.

## Surfaces

Tests neufs, dates des commits fixées. Les lignes sont celles du tableau de la règle.

| Surface | Preuve |
| --- | --- |
| Lignes 2 et 5, avant le passage ; ligne 2 pendant la CI | `fusionner.test.mjs` : sortie 4, le motif, rien n'est poussé, `develop` inchangé |
| Ligne 2, puis le remède, sans relecture neuve, puis avec | `fusionner.test.mjs` : verdict manquant, puis la PR entre |
| Ligne 7, `develop` ayant avancé par un merge | `fusionner.test.mjs` : la PR entre |
| Ligne 2 avec un conflit | `fusionner.test.mjs` : sortie 4 |
| Panne au contrôle, à un second tour, retour à l'état propre en échec compris | `fusionner.test.mjs` : sortie 5, aucun renvoi |
| 5 ter : `develop` avance pendant la relecture du verdict | `fusionner.test.mjs` : sortie 5, rien n'entre |
| Objet manquant à `git merge-base --all` ; aucune base commune, objets présents | `fusionner.test.mjs`, `meme-contenu.test.mjs`, `lots.test.mjs` (`sans_commit_du_lot`) : panne ; refus |
| Lignes 1, 2 et 4 par `a-juger` ; ligne 8 | `sujet.test.mjs` : sortie 4, le motif ; la liste |
| `fusionner` de `sujet.sh` : refus né de `rafraichir`, puis du sujet qui avance pendant la CI, puis sous l'ascendance documentaire | `sujet-fusionner.test.mjs` : sortie 4, rien n'est poussé sur la sous-PR, qui n'entre pas |
| Ligne 1, puis le remède, sans relecture neuve, puis avec | `sujet-fusionner.test.mjs` : verdict manquant, puis la sous-PR entre |
| Panne au contrôle dans `sujet.sh` | `sujet-fusionner.test.mjs` : sortie 11, aucun renvoi |
| `relancer`, avec et sans `--brouillon`, puis avec un conflit ; une livraison `sujet/…`, puis `livraison/…` | `sujet.test.mjs` : sortie 4, rien n'est poussé ; mise à jour faite |
| Ligne 8 par `fusionner`, le sujet avec, puis sans commit à lui ; au passage suivant ; après le remède | `sujet-fusionner.test.mjs` : sujet rafraîchi par une fusion, sortie 4 ; de même ; le fichier annulé est dans la liste, la sous-PR entre |
| Le sujet avance pendant la relecture du verdict, sous-PR à jour, puis sous l'ascendance documentaire | `sujet-fusionner.test.mjs` : sortie 5, rien n'entre |
| Un sujet livré, rafraîchi depuis, puis avec un contenu à lui | `sujet-clore.test.mjs` : supprimé ; sortie 4 |
| PR d'intégration : une PR partie d'une autre et qui l'annule, puis une panne | `integration-banc.test.mjs` : écartée avec le motif, l'autre garde son changement ; sortie 5, aucune branche poussée |
| Origin en panne à la lecture du sujet d'une livraison | `fusionner.test.mjs`, `sujet.test.mjs` : sortie 5 ; sortie 11 |
| Une sous-PR refusée pour sa base commune, lue par le Relecteur | `relecteur.test.mjs` : l'intitulé dit « base commune », la ligne va à l'auteur |
| Ligne 9 par `regrouper`, puis par `ouvrir --specs` ; une PR reciblée sur un sujet neuf ; une PR partie de la ligne principale du sujet | `sujet.test.mjs` : reciblée, le commentaire donne le remède ; « Rien à faire côté session » ; de même, et elle entre |
| Un brouillon refusé par `relancer` | `circuit-des-brouillons.test.mjs` : renvoyé avec le motif |
| V qui ne tient pas la règle, cible `develop`, puis sujet ; panne | `meme-contenu.test.mjs` : `différent` ; `illisible` |
| Ligne 2 dans un lot, première puis suivante ; lot ouvert, à la reprise puis après la CI | `lots.test.mjs` : mêmes suites qu'au ticket 11 |
| Ligne 2 dans une PR d'intégration ; clone superficiel | `integration-banc.test.mjs` : écartée avec le motif ; complété |

## Vérification

Les bancs des lignes 1 et 2 échouent sur le code d'avant. Aucun banc existant n'est assoupli. Un banc sain que la règle refuse s'écrit à l'architecte avant d'être changé. Puis `node scripts/empreintes-des-scripts.mjs` après la montée de version, et `pnpm test` en entier sur le sommet livré.

## Hors périmètre

- **Une livraison de sujet** : chaque sous-PR a été jugée.
- **Une PR sans verdict** (régime 7, ou relecture suspendue) : le refus l'arrête ; la revue de son auteur après le remède n'est pas vérifiée.
- **Le fragment de `CLAUDE.md` posé dans les projets**, qui interdit de remettre la branche à jour : le motif du refus dit l'exception.

## Comments

- 2027-01-01 : relecture du ticket seul, avant le code. Deux passages sur une première règle, abandonnée (décision 14) ; un sur celle-ci, deux bloquants, traités : lignes 8 et 9, décisions 5 et 13.
- 2027-01-01 — Rejoué sur le code d'avant : le cas A et le cas B montrent tous deux le défaut. Dans le cas B, `passer.sh` sort en 0 sur le verdict gardé, et le fichier est annulé dans `develop`.
- 2027-01-01 — Choix pris en codant :
  - **Ligne 9 et décision 13 corrigées**, avec l'accord de l'architecte : la ligne 9 refusait dès que le sujet contenait le point de départ, plus que la règle ; la décision 13 supposait un commentaire de `ouvrir --specs` qui n'existait pas.
  - **Décision 5, ascendance documentaire.** Le contrôle se rejoue encore après la relecture du verdict, qui relit le sujet : sans lui, un banc montre que la sous-PR entrait.
  - **Décision 7.** La sortie 4 de `relancer --brouillon` est aussi celle d'une tête gardée : elle est renvoyée de même.
  - **Décision 8.** `passer.sh` voit aussi un conflit après la CI (étape 5 bis) : le contrôle s'y joue avant la sortie 2.
  - **Décision 10.** La vérification passe avant la lecture du verdict rendu : `develop` ayant avancé, un refus vu à cet instant se redit au passage suivant, avec son vrai motif.
  - **Décision 13.** Bases illisibles après un reciblage : `regrouper` ne dit plus « Rien à faire », il renvoie au pré-contrôle.
  - **Deux bancs de `meme-contenu.test.mjs` changés**, écrits à l'architecte avant, avec son accord. « Deux bases de fusion » : un verdict rendu à deux bases avec le sujet vaut `différent` (décision 9). « Une PR bâtie sur un sujet livré entre-temps » : son assertion se joue avant la livraison du sujet, et une seconde, après, attend le refus de la règle.
  - **Fichiers de plus.** `skills/chaine/relecture/SKILL.md` et `skills/chaine/sujet/references/CONTENU.md` disent la sortie 4 de `a-juger`, et la spec liste ce ticket.
- 2027-01-01 — Contre-relecture de l'architecte, trois bloquants, corrigés : décisions 17, 18 et 19, et la ligne 8. La décision 20 et les textes des sorties 4 viennent du même passage. Choix pris en les codant :
  - **Décision 17.** L'âge d'un sujet, dans `etat`, ne compte plus les fusions : un sujet vide, rafraîchi pendant des jours, se dirait « VIEUX » dès sa première sous-PR. Un banc existant de `sujet.test.mjs` change (« etat : un sujet sans commit propre ni PR… ») : il attendait un sujet au commit même de `develop` ; il attend son arbre, et `develop` en second parent.
- 2027-01-01 — Seconde passe de l'architecte, aucun bloquant. `demarrer` replace sur le sujet toute branche sans commit propre, même quand elle en contient le sommet : au sommet de `develop`, devant un sujet en retard, elle serait refusée dès qu'il est rafraîchi. Avec des commits, elle garde aussi le contrôle d'avant (aucun commit de `develop` absent du sujet), pour la même raison. La recette de la PR de mise à jour fusionne par `--no-ff` : sans lui, devant un sujet sans commit à lui, elle ne produirait aucune fusion. `clore` dit la cause quand un commit d'index le fait refuser.
- 2027-01-01 — Décision 11 : la sortie 1 sur un objet manquant dépend de la version de git. En 2.56.1, celle de la CI, `git merge-base --all` sort en 255, que le code lisait déjà comme une panne. Les bancs jouent les deux comportements par un faux git.
