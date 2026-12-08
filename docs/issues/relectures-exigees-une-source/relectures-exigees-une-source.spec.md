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

## Limite connue

Le capitaine lit le nombre que le Relecteur a écrit à la distribution. Si l'exigence baisse en cours de tour (le contrat de la base change), le Relecteur juge avec la nouvelle valeur et le capitaine avec l'ancienne, plus haute : la PR est renvoyée, jamais fusionnée avec moins de relectures qu'écrit. Si l'exigence monte, le Relecteur écrit une distribution `(complète)` avec la nouvelle valeur et retire `à-fusionner` (règle 3) ; le capitaine la lit au passage suivant.

## Tickets

1. [Le Relecteur écrit le nombre exigé, le capitaine le lit](issues/1-nombre-exige-dans-la-distribution.issue.md)
