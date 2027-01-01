# Conduire beaucoup de sessions en même temps

État : à valider par l'architecte. Source : trois constats d'un premier projet, le 2027-01-01, avec une dizaine de conducteurs ouverts.

## Le problème

Les skills `architecte` et `chantier` supposent que le contexte d'une session se lit à tout moment, et qu'une session lancée démarre. Les deux sont faux quand beaucoup de sessions sont ouvertes.

## Tickets

1. [Relever le contexte à temps, et lancer sous un plafond de sessions](issues/1-contexte-et-places-de-session.issue.md)
