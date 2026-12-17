# Le capitaine fusionne la mise à jour d'un sujet resté d'avant la repose

Status: needs-triage
Type: task
Blocked by: —
Dépendances: aucune
Fichiers chauds: `skills/chaine/fusionner/scripts/github.sh`, `skills/chaine/fusionner/scripts/revue-exigee.mjs`

Spec : [`../repose-regime-8-defauts.spec.md`](../repose-regime-8-defauts.spec.md). Part de `main`.

## Le besoin

`regime_de_la_pr` (`github.sh`) lit `revue-exigee.mjs` sur la base de la PR, puis appelle `regimeDeLaPr`. Lire le script sur la base est voulu : une PR ne juge pas sa propre exigence.

Constat sur un projet du socle, après la repose du régime 8 sur `develop` : le sujet en cours avait encore les scripts d'avant la repose. Son `revue-exigee.mjs` n'exporte pas `regimeDeLaPr`. La PR qui met le sujet à jour avec `develop` est écartée par la boucle du capitaine (« sous-PR non éligible », `TypeError: m.regimeDeLaPr is not a function`). Or c'est cette PR qui apporte les nouveaux scripts au sujet : elle ne peut pas entrer par la boucle, et une personne a dû la fusionner à la main.

## Attendu

- Quand le `revue-exigee.mjs` de la base n'exporte pas `regimeDeLaPr`, `regime_de_la_pr` rend `7` : une base qui n'a pas ce script n'a pas reçu le régime 8. Ni erreur, ni sortie illisible.
- La mise à jour d'un sujet avec `develop` passe alors la boucle comme toute sous-PR, sous le régime de sa base.
- Un test du banc de `github.sh` couvre une base dont `revue-exigee.mjs` n'exporte pas `regimeDeLaPr`.

## Comments
