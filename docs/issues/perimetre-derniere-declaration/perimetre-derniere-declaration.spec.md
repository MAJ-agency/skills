# Déclaration de périmètre : seule la dernière compte

État : décision du produit du 2026-12-08 (correction d'un défaut relevé en exploitation, régime 8). Part de `main` (9.31.1). Elle remplace, pour ce point seul, la règle 1 du programme « périmètre figé » (`docs/issues/perimetre-fige/`), qui disait « Seul le premier commentaire de cette forme compte ».

## Le problème

Une PR de documentation déclare son périmètre par un commentaire `Périmètre — <objet>`, suivi de ses lignes `Fichiers:`, `Décisions:` et `Sujets:`. Le Relecteur ne retenait que la première déclaration. Un commentaire ne se modifie pas : une déclaration modifiée rend la lecture illisible. Une première déclaration fausse bloquait donc la PR à jamais :

- une déclaration qui oublie un fichier : `Périmètre dépassé` à chaque demande, même après une déclaration corrigée, qui était ignorée ;
- une déclaration presque à la forme (une ligne manque) ou modifiée : lecture illisible à chaque passage, sans remède.

## Faits établis

Relevé du 2026-12-08 sur `main` (9.31.1).

1. **La lecture.** `fusionner/scripts/decision-relecteur.mjs` : `lireMarques` range chaque déclaration à la forme dans `perimetres`, dans l'ordre des commentaires. Une déclaration modifiée ou presque à la forme va dans `presque`, qui rend la lecture illisible. Le contrôle du périmètre (`perimetre`, règle 6) prenait `marques.perimetres[0]`.
2. **Le corps de la PR n'est pas lu.** Le Relecteur ne lit que les commentaires (`relecteur.mjs`, route `issues/<n>/comments`). La décision A-1 du périmètre figé l'a voulu : le corps d'une PR se modifie sans trace.
3. **La session de relecture** retenait « le premier commentaire » de cette forme (`relecture/SKILL.md`, étape 1) et le donnait aux axes de documentation. Son repli « périmètre déclaré depuis le tour précédent » relit le diff entier quand la déclaration retenue est plus récente que la première distribution du tour précédent.
4. **La règle écrite.** `chaine-de-production.md` § 5, règle 1 du périmètre (« Seul le premier commentaire de cette forme compte, et il n'est jamais modifié »), le glossaire (« Périmètre ») et le commentaire de tête de `decision-relecteur.mjs`.

## La décision

- **Seule la dernière déclaration compte** : le commentaire `Périmètre — …` à la forme, intact, d'un compte qui compte, le plus récent. Les plus anciennes sont ignorées, qu'elles soient justes, fausses, presque à la forme ou modifiées.
- **Le plus récent est le dernier posé** : l'ordre des commentaires, comme pour toute marque de la chaîne (en-tête de `decision-relecteur.mjs`). La date de modification ne compte pas.
- **Le corps de la PR ne compte jamais**, même s'il porte une ligne `Périmètre — …`. Raison : il se modifie sans trace et n'a pas de date de déclaration fiable (A-1). Le corps et les commentaires n'ont donc pas à se départager : seul un commentaire déclare.
- **Les commentaires restent immuables.** Une déclaration se corrige par une déclaration neuve, jamais en modifiant l'ancienne. Une dernière déclaration modifiée ou presque à la forme reste une lecture illisible, comme avant.

## Décisions de conception

- **Le contrôle du Relecteur prend la dernière déclaration**, à chaque passage. Il joue tant que la PR n'a pas de distribution, ou dès qu'une déclaration précède la première distribution. Une PR distribuée sans déclaration finit sans, comme avant : une déclaration écrite après son premier tour ne rouvre pas le contrôle.
- **Une déclaration neuve après un tour élargit ce que les tours suivants admettent.** C'est le prix de la correction. Elle ne fait pas entrer de contenu sans relecture : la session relit le diff entier au tour qui suit une déclaration neuve (repli « périmètre déclaré depuis le tour précédent »), et les critères `D9`, `K7` et `M5` jugent le contenu contre la déclaration retenue.
- **Une déclaration abîmée ou modifiée n'est illisible que si aucune déclaration à la forme, intacte, n'est plus récente qu'elle.**

## Confirmation de l'architecte

Le 2026-12-08, l'architecte confirme les trois choix, au nom du produit, qui lui a délégué les choix techniques (`P-79`) :

1. La dernière déclaration valide remplace la règle 1 du périmètre figé, et la décision du 2026-12-08 est citée.
2. Une déclaration neuve après un tour élargit les fichiers admis. Le tour suivant relit le diff entier, par le repli existant.
3. Une déclaration tardive sur une PR distribuée sans déclaration ne rouvre pas le contrôle.

## Tickets

1. [Seule la dernière déclaration compte](issues/1-seule-la-derniere-declaration.issue.md)
