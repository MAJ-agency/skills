# Le nombre de relectures exigé : une seule source

État : décision du produit du 2026-12-08 (correction d'un défaut relevé en exploitation, régime 8). Part de `main` (9.31.1).

## Le problème

Le nombre de verdicts validés qu'une PR exige (un, ou deux pour le code sensible) se calculait à deux endroits, par le même script, `double-relecture.mjs` :

- le **Relecteur** le calcule pour distribuer les sessions et décider de la règle 2, avec les scripts de son worktree, placé sur la base ;
- le **capitaine** le recalcule à ses deux contrôles (éligibilité, avant la fusion), par `revue-exigee.mjs`. Il joue `passer.sh` et `sujet.sh fusionner` dans le worktree où il place la branche de la PR (`git switch -C capitaine/<n>`). Le calcul qu'il joue peut donc être celui de la branche.

Une PR qui modifie ce calcul change sa propre exigence. Cas vécu dans un projet en régime 8 : une PR de mise à niveau de la chaîne exigeait une relecture chez le Relecteur et deux chez le capitaine. Elle est restée bloquée.

## La décision

Une seule source : le Relecteur.

1. **Le Relecteur écrit le nombre dans chaque distribution**, en dernier : ` — exigés <n>`. Par exemple `Relecture — tour 2 — sommet <sha> — sessions <s1> — exigés 1`. La distribution est écrite par le Relecteur, d'après son propre calcul depuis la base. Le verdict, lui, est écrit par la session de relecture, qui ne calcule pas ce nombre : ce n'est pas le bon endroit.
2. **Le capitaine lit ce nombre** dans le tour qui juge le sommet (le dernier tour qui porte sur son contenu, « même contenu propre » compris), à la dernière distribution du tour qui le porte. Une distribution `(complète)` relève le nombre quand l'exigence monte en cours de tour. Le capitaine compte ensuite autant de verdicts validés de sessions distinctes, comme la règle 2 du Relecteur (`tourValide`). Il ne joue plus `double-relecture.mjs` d'à côté.
3. **Un tour distribué sans la valeur** (une PR en vol au moment de la mise à niveau) : le capitaine calcule le nombre avec le `double-relecture.mjs` de `origin/<base>`, lu dans git et posé dans un dossier temporaire avec la grammaire de la base. Jamais celui qui est à côté de lui. Raison : renvoyer ces PR obligerait chaque PR déjà validée à un nouveau tour de relecture, pour un défaut qui ne vient pas d'elle ; le calcul de la base est celui que le Relecteur joue lui-même. Ce repli ne sert plus quand toutes les PR en vol ont été distribuées après la mise à niveau. Un calcul de la base absent ou illisible : lecture illisible, la PR saute (7), jamais renvoyée. Un outil manquant (sortie 69) : panne (3).

## Décisions de l'architecte du 2026-12-08 (`P-79`)

1. **Une exigence qui change en cours de tour.** La valeur qui compte est la **dernière** que le Relecteur a écrite pour le tour qui juge le sommet. Quand le Relecteur valide avec un nombre autre que celui que le tour porte déjà (le contrat de la base a changé), il l'écrit dans une ligne de validation, `Validation — tour <k> — sommet <sha> — exigés <n>`, avec l'étiquette `à-fusionner`, ou seule quand l'étiquette est déjà posée. Le capitaine lit la plus récente des valeurs du tour, distributions et lignes de validation. Il ne la compare jamais à un calcul fait de son côté : aucune boucle n'est possible. Cela remplace la limite que la première version de cette spec laissait ouverte.
2. **Le capitaine joue depuis la base les scripts qui jugent.** `revue-exigee.mjs` (la revue, le régime, le verdict, le nombre exigé) et `chemins-sensibles.mjs` (la garde des sensibles) se lisent dans `origin/<base>` (`git archive`), posés dans un dossier temporaire, jamais à côté du capitaine. Ce qui jouait encore la branche : `passer.sh` ou `sujet.sh fusionner` lancés à la main depuis le worktree du capitaine. `passer.sh` se copie avant de changer de branche, mais `PASSER_OUTILS` pointe sur `scripts/chaine/` de ce worktree. Après `git switch -C capitaine/<n>`, ce dossier porte la branche de la PR : le second contrôle (juste avant la fusion) jouait le `revue-exigee.mjs` de la branche, et avec lui ses calculs. `sujet.sh fusionner` de même, par `$ici`. La boucle (`boucle.sh`) joue une copie de `origin/develop` qu'elle refait à chaque tour (`<git-common-dir>/boucle-outils`) : elle ne jouait pas la branche. Pour une sous-PR, elle jouait le develop, et non le sujet. Les scripts qui jugent sont désormais ceux du sujet.
3. **Une sous-PR se juge avec les scripts de son sujet** (`origin/sujet/<nom>`), plus avec la copie de develop de la boucle. Le sujet ne change que par des sous-PR relues et par la reprise de develop : la règle « la base de la PR » tient.

## Tickets

1. [Le Relecteur écrit le nombre exigé, le capitaine le lit](issues/1-nombre-exige-dans-la-distribution.issue.md)
