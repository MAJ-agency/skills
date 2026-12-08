# Relecture après une simple mise à jour avec la base

État : décision du produit du 2026-12-08 (correction d'un défaut relevé en exploitation, régime 8). Part de `main` (9.31.1).

## Le problème

Dans un projet en régime 8, une branche de PR reçoit une fusion de develop, faite par l'auteur ou par le capitaine, sans conflit à résoudre. Le tour de relecture suivant relit toute la PR. Cas vécu : un tour a coûté 37 $ alors que son seul changement était la mise à jour avec develop.

Deux mécanismes existent déjà pour l'éviter :

- le Relecteur garde un verdict quand le contenu propre de la PR n'a pas changé (`meme-contenu.sh`, « même contenu propre ») ;
- à partir du deuxième tour, la session de relecture ne relit que le delta depuis le sommet du tour précédent (`relecture-bornee`, ticket 3, 9.15.0).

## Pourquoi ces mécanismes n'ont pas joué

Relevé du 2026-12-08 sur `main` (9.31.1). Ce relevé ne dispose pas de l'historique de la PR du constat : les causes ci-dessous viennent du code, et chacune suffit à faire relire toute la PR.

1. **Le Relecteur ne lance un tour que si le contenu a changé.** Sur une fusion de la base propre, `meme-contenu.sh` dit « même » (vérifié par un dépôt jouet : fusion de develop qui touche une autre ligne d'un fichier de la PR, sortie 0). Un tour neuf vient donc d'une fusion que ce calcul dit « différente » : un conflit résolu à la main, une fusion dont l'arbre n'est pas celui de la fusion calculée, ou une fusion suivie d'un autre commit. La correction porte sur ce que relit ce tour.
2. **Après un tour validé, la session n'a pas de tour précédent.** « Le tour précédent » est le dernier tour `refusé` (`relecture/SKILL.md`, étape 7). Sur une PR déjà validée, le tour qui suit la mise à jour n'en a pas : la session ne joue pas `delta` et relit le diff entier.
3. **Après un tour refusé, le geste se replie dès que la base touche un fichier de la PR.** `gestes.sh delta` écrit `repli : la base fusionnée depuis le sommet précédent touche des fichiers de la PR`, même sans conflit et même quand la base a changé une ligne éloignée. Le diff entier est alors relu. Le banc de `relecture-bornee` (ticket 3) tenait ce repli pour voulu.
4. **Hors de ces deux cas, le delta ordinaire compare le sommet au sommet relu fichier par fichier.** Pour un fichier que la PR et la base changent toutes deux, il porterait ce que la base a écrit dans ce fichier.

## La décision

Quand le nouveau sommet ne diffère du dernier sommet relu, que son tour soit refusé ou validé, que par des fusions de la base sans autre commit, le tour relit seulement :

- **la résolution de chaque fusion** : ce qu'elle change par rapport à la fusion automatique (`git show --remerge-diff`), vide sans résolution à la main. L'axe Règles la lit, comme celle d'une PR de mise à jour ;
- **les fichiers de la PR dont le diff propre a changé** : le diff de la PR au nouveau sommet comparé au diff de la PR au sommet relu, aux numéros de ligne près. Un passage que la base déplace sans le toucher ne compte pas. Une ligne de la base qui entre dans le contexte d'un changement de la PR compte.

Ce que la base apporte n'est jamais relu dans ce tour : develop l'a déjà fait relire. Une résolution à la main se relit toujours en entier.

## Décisions de conception

- **Une fusion de la base** : un commit à deux parents, sur la ligne des premiers parents du sommet, dont le second parent est déjà dans `origin/<base>`. Un commit à un parent qui ne touche que des index dispensés (`dispenses.txt`, que `C1` régénère) ne rompt pas la règle : c'est le commit `docs: régénère les index après mise à jour avec develop`. Tout autre commit fait revenir au delta ordinaire.
- **Après un tour validé**, la session joue le même geste avec le mot `fusion` : le geste n'écrit un delta que pour la fusion de la base seule, et se replie sur le diff entier sinon. Ce tour validé ne sert qu'au delta, jamais à la borne des tours suivants : la relecture d'une PR validée qui change pour une autre raison reste entière, comme aujourd'hui. Choix confirmé par l'architecte au nom du produit le 2026-12-08.
- **La règle haute ne change pas** : une PR qui exige deux relectures se relit en entier à chaque tour.

## Hors périmètre

- Une sous-PR de sujet qui fusionne develop directement reste relue en entier, par conception : une sous-PR reçoit develop par son sujet, que le capitaine met à jour, et une session de travail ne remet jamais sa branche à jour avec develop (décision de l'architecte du 2026-12-08, aucun garde ajouté).

## Tickets

1. [La fusion de la base seule dans le geste `delta`](issues/1-fusion-de-la-base-seule.issue.md)
