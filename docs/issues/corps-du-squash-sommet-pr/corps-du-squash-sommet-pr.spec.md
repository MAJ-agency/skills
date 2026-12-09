# Le corps du squash ne reprend que les commits de la PR

État : correctif reporté d'un projet le 2026-12-09, où il tourne depuis le 2026-12-04. Part de `main` (9.39.0).

## Le problème

Quand develop bouge pendant la CI d'une PR, `passer.sh` remet la branche à jour et recommence (deux reprises au plus). Le corps du squash reprend alors les messages des commits de develop fusionnés entre-temps. Dans un projet, le 2026-12-04, deux PR sont entrées avec 635 et 652 lignes de messages. commitlint les a refusées au push sur develop, et la livraison vers main est restée bloquée.

## Faits établis

1. `passer.sh` lit le corps par `git log --no-merges "$depart..$origine"`.
2. À chaque reprise du contrôle d'ascendance, `origine=$sommet` : `origine` devient le sommet que le capitaine vient de pousser, qui contient le merge de develop.
3. `--no-merges` écarte le commit de merge, pas les commits de develop qu'il ramène : `depart` a été calculé avant la reprise.

## La décision

Le corps du squash se lit jusqu'au sommet de la PR à l'arrivée du capitaine, gardé dans `sommet_pr`, que les reprises ne déplacent pas. `origine` garde ses autres usages.

## Tickets

1. [Lire le corps jusqu'au sommet de la PR](issues/1-lire-le-corps-jusqu-au-sommet-de-la-pr.issue.md)
