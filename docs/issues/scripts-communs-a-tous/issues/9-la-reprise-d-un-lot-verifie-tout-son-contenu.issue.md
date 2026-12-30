# La reprise d'un lot vérifie tout son contenu

Status: Fait — PR #415
Type: fix
Label: contre-revue
Modèle: opus — une erreur ferme un lot sain, ou fait entrer dans develop un commit que personne n'a jugé.
Blocked by: —
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/fusionner/scripts/lot.sh`, `skills/chaine/fusionner/scripts/lots.test.mjs`, `skills/chaine/fusionner/SKILL.md`, `skills/chaine/fusionner/references/CONTENU.md`, `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`

Spec : [`../scripts-communs-a-tous.spec.md`](../scripts-communs-a-tous.spec.md), fait 10, `A-10`. Suite du [ticket 8](8-un-lot-attend-sa-ci-sans-borne.issue.md).

## Ce que la session porte

- **Une PR** : le code, les bancs, le skill et sa référence `CONTENU.md` si une phrase devient fausse, la version corrective du plugin et sa note, le `Status:` final.
- **Hors du ticket** : `passer.sh`, `sujet.sh`, `boucle.sh`, `veille.sh`.
- Un doute qui reste est une question à l'architecte, posée avant le code.

## Décisions

1. **Rien d'autre que ses PR.** À la reprise, chaque commit de la ligne des premiers parents du sommet écrit dans le corps, au-dessus de develop, est l'un de ceux que le capitaine écrit :
   - la fusion d'une PR de la liste, une seule fois, à l'arbre recalculé ;
   - la fusion d'un ancêtre d'`origin/develop`, à l'arbre recalculé ;
   - un commit qui ne touche que des index générés ;
   - le sommet de la première PR, entrée par avance rapide : ce qui y mène est à elle.

   Tout autre commit ferme le lot, sortie 5, et le message nomme ce commit.
2. **L'arbre se recalcule par `git merge-tree`**, sans toucher l'arbre de travail. Un conflit hors index est un refus. L'exception des index ne vaut que pour ceux qui ont une `commande`, la liste lue sur `origin/develop` : ils sont régénérés. La reprise ne juge pas leur contenu, dans la mise à jour de develop poussée sans être écrite dans le corps non plus. La CI ne le juge pas quand `index-a-jour.sh` les dispense, parce que leur chemin est littéral. Le capitaine les régénère au lot suivant, ou à la mise à jour suivante, après `pnpm install` : develop a pu changer un générateur. Un index sans `commande` se compare comme tout fichier. Son conflit est un refus : dès la construction, où la PR attend le lot suivant, et à la mise à jour avec develop, où il compte comme un conflit.
3. **L'ordre.** Avant tout `git switch`, `pnpm install` ou régénération d'index, donc avant `mise_a_jour_du_sommet` : les PR relues, le contrôle de la décision 1, puis `passer.sh --eligibilite` sur chaque PR prise. Le contrôle d'éligibilité d'après la CI reste, par la même fonction. Une fois la PR du lot ouverte, seules les sorties 0, 4 et 7 de `--eligibilite` jugent la PR ; toute autre est une panne (décision 6). Un régime illisible, en sortie 0, se relit une fois ; encore illisible, il ferme le lot, car une clé mal formée sur develop bloquerait sinon la file sans fin.
4. **Une PR prise se relit aussi** sur sa base (develop), sa fourche et sa tête (`sujet/`, `livraison/`), à la reprise et après la CI. « Base d'une autre PR ouverte » ne s'y relit pas : une PR empilée ouverte pendant l'attente fermerait un lot sain.
5. **Aucun commit partagé avec une PR du lot**, à la construction comme à la reprise. Tout ancêtre commun entre la PR et le lot qui la reçoit est dans develop. Sinon ce que la PR annule d'une autre disparaît, sans que son diff contre develop le montre. À la construction, la PR attend le lot suivant.
6. **Une panne ne juge rien.** git, GitHub ou `origin` en échec pendant un de ces contrôles laisse le lot ouvert, sortie 5. Un `git rev-list` en échec n'est pas lu comme un refus, `mise_a_jour_du_sommet` comprise, ni `ascendance` en échec, ni la liste des conflits illisible ou `pnpm install` en échec à la mise à jour avec develop ; à la construction, où aucun lot n'est encore ouvert, une panne du contrôle de la décision 5 termine les verrous, sortie 5 (`sortir_ferme`), et n'est pas lue comme un partage.
7. **Un clone incomplet.** À la reprise, un clone superficiel est complété avant tout calcul, et la branche de chaque PR prise est rapatriée par un refspec explicite : un clone `--single-branch` ne l'a pas.
8. **Un hook git qui change le contenu d'un commit du lot.** Le lot serait fermé à sa reprise. Avant chaque push du lot, à la construction comme à la mise à jour, le contrôle de la décision 1 joue donc sur toute la ligne, commits d'index compris.
   - Sur la fusion d'une PR, à la construction, il joue dès la fusion : la PR n'entre pas dans le lot. Première de la file, elle passe seule.
   - Sur un commit d'index ou une mise à jour, un écart ferme le lot avant le push, avec sa raison, sortie 3 : celle d'un hook qui refuse ce même commit. Le message nomme aussi l'autre cause possible : la `commande` d'un index qui écrit un index déclaré sans `commande`.
9. **Les mêmes fusions sur toute machine.** `lot.sh` fixe `merge.directoryRenames=conflict`, `merge.renames=true` et `diff.algorithm=histogram` pour toutes ses commandes git et pour ce qu'il lance, à la suite des `GIT_CONFIG_*` déjà posés. Un lot construit sur une machine réglée autrement serait sinon fermé à sa reprise ailleurs.

## Surfaces

Toutes dans `lots.test.mjs`.

| Surface | Preuve |
| --- | --- |
| Corps du lot réécrit, avec un commit de plus, une fusion de PR à l'arbre changé, une branche étrangère, une fusion de develop à l'arbre changé, la première ou la dernière PR retirée de la liste | un cas par forme : lot fermé, rien n'entre, aucun `pnpm` joué |
| Un conflit hors index gardé dans le commit de fusion | lot fermé, rien n'entre |
| Une PR partie d'une autre PR du lot et qui l'annule | refusée à la construction, lot fermé à la reprise |
| À la reprise, une liste qui nomme une PR sans verdict, reciblée hors develop, de fourche, ou une livraison de sujet | lot fermé, aucun `git switch` ni `pnpm` joué ; la PR sans verdict aussi avec une mise à jour poussée dont le sommet n'est pas écrit |
| À la reprise, panne de git au contrôle du contenu, `git rev-list` en échec dans `mise_a_jour_du_sommet`, `origin` illisible ou `passer.sh` en sortie 3 à l'éligibilité | un cas par panne : lot ouvert, puis repris et fusionné |
| Panne de git au contrôle de la décision 5, à la construction | sortie 5, verrous terminés, la PR n'est pas dite « hors du lot » |
| develop change un générateur d'index et sa dépendance, avec et sans conflit d'index | la mise à jour du lot installe avant de régénérer ; `pnpm install` en échec : lot ouvert, arbre propre, puis repris et fusionné |
| Mise à jour poussée, non écrite dans le corps, dont l'index n'est pas celui que la commande rend à la reprise : générateur changé par develop, index reformaté par un hook, dans un commit à part ou dans la fusion | repris et fusionné |
| Régime illisible à la reprise : une fois, puis toujours | repris et fusionné ; lot fermé après deux essais |
| Après la CI : une PR reciblée ; `ascendance` en échec, conflits de la mise à jour illisibles, `--eligibilite` en sortie 3 | lot fermé ; lot ouvert, puis repris et fusionné |
| Lot construit avec d'autres réglages de fusion que ceux de la décision 9, develop ayant renommé un dossier, puis repris sur un clone sans réglage | la PR en conflit attend le lot suivant dès la construction ; le lot est repris et fusionné |
| Une entrée `GIT_CONFIG_*` déjà posée | elle reste lue |
| Un hook qui change le contenu d'une PR : première de la file, puis suivante | elle passe seule ; elle attend le lot suivant |
| Un hook qui change le contenu de la mise à jour avec develop, ou du commit d'index à la construction | aucun push, la raison écrite, sortie 3 |
| La `commande` d'un index qui écrit aussi un index sans `commande` | aucun push, la raison le nomme, sortie 3 |
| Un index sans `commande` : touché par un commit de plus ; en conflit à la construction, puis à la mise à jour | lot fermé, rien n'entre ; la PR attend le lot suivant ; lot dissous comme sur un conflit |
| Un lot sain n'est pas fermé : première PR en avance rapide et par fusion, index reformaté par un hook `pre-commit`, conflit d'index, une et deux mises à jour avec develop, develop avancé pendant l'arrêt, PR qui a déjà fusionné develop, clone superficiel, clone `--single-branch`, PR empilée ouverte pendant l'attente | un cas par forme : repris et fusionné |

Chaque banc de refus échoue sur le code d'avant. Aucun banc existant n'est assoupli : un message attendu peut changer si le refus tombe plus tôt, jamais le résultat.

## Limite connue

- Sous un motif `*`, un fichier en trop n'est pas vu, car la régénération ne le retire pas.
- La liste des index se lit sur le develop du moment. Changée sur develop pendant l'attente, elle peut fermer un lot sain, par exemple quand un index y perd sa `commande`.
- Un index à `commande` faux entre dans develop si sa branche ou une PR le porte et que la CI le dispense. Le lot suivant le régénère.
- Décision 9 : l'effet des réglages est mesuré avec git 2.43 seulement. Il n'est pas mesuré sur un git plus récent.

## Comments

- 2026-12-30 — Défaut trouvé par la revue de sécurité du report de la 10.14.0 dans un projet, et reproduit sur le faux GitHub des bancs.
- 2026-12-30 — Relu seul par un agent neuf : quatre bloquants, corrigés dans les décisions 2, 3, 6 et 8 et dans les surfaces.
- 2026-12-30 — Choix pris en codant :
  - **Décision 2, la liste des index.** Elle se relit après chaque rapatriement de `develop`. Illisible, elle compte comme une panne.
  - **Décision 2, deux PR qui changent un même index sans `commande`.** Elles peuvent entrer dans un même lot quand git les fusionne sans conflit : le choix des PR ne change pas, et la fusion se recalcule.
  - **Décision 2, une `commande` qui écrit aussi un index déclaré sans `commande`.** Le commit d'index du lot touche alors cet index, et le contrôle d'avant le push arrête le lot, sortie 3. Le remède est dans la note de version.
  - **Décision 5, la place du contrôle à la construction.** Il vient après l'éligibilité, qui complète un clone superficiel.
- 2026-12-30 — Contre-revue de la PR par l'architecte : le ticket disait à tort que la CI juge les index régénérés. Décisions 2, 3, 6 et 8, surfaces et limites corrigées ; décision 9 ajoutée après un essai de `git merge-tree` sous plusieurs réglages : `merge.directoryRenames` change le résultat d'une fusion ; `merge.renames`, `merge.renameLimit` et `diff.algorithm` ne l'ont pas changé.
- 2026-12-30 — Comparer les index régénérés à la reprise : essayé, puis écarté par l'architecte. Un hook qui reformate un index, ou un générateur changé par develop, faisait fermer un lot sain. Seul un compte qui écrit déjà sur le dépôt peut fausser cet index.
