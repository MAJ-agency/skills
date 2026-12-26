# Le hook d'agent lit l'accord d'une dépendance sur `develop` quand le ticket n'a pas de sujet

État : écrite le 2026-12-26 sur un défaut remonté par un projet. Le responsable du produit a validé le principe le même jour (lire `develop` pour un ticket sans sujet) ; `A-1` à `A-4` attendent l'architecte du plugin.

## Le problème

Un ticket sans sujet part de `develop` et y revient par une PR directe. Sa ligne `Dépendances:` est validée et fusionnée sur `develop`. Le hook ne lit cette ligne que sur les branches de sujet connues de la copie locale du dépôt. Il refuse donc un paquet accordé quand aucun sujet ne porte le ticket, ou quand la copie locale n'a pas les branches de sujet. Dans le projet qui l'a remonté, un ticket est resté bloqué trois jours.

## Périmètre

Dedans : la lecture de la ligne `Dépendances:` par `garde-commandes.mjs`, et le message de refus.

Dehors : la ligne `Sensibles:`, que `garde-fichiers.mjs` lit aussi sur les seules branches de sujet.

## Décisions de conception

- **A-1 — Un ticket sans sujet déclaré.** Un paquet passe s'il figure sur la ligne de la copie de `develop`, ou si la lecture sur les sujets l'accorde déjà (`docs/issues/gouverner-nos-boucles/issues/131-la-ligne-dependances-se-lit-sur-le-sujet-declare-du-ticket.issue.md`, décision 1). Amende la décision 3 de ce ticket et `A-4` de `docs/programmes/chaine-aikido.programme.md`. Raison : seul le capitaine écrit sur `develop`, après relecture ; une session ne peut pas s'y accorder un paquet. Écarté : `develop` seule, qui refuserait un paquet que le conducteur a ajouté sur un sujet sans que le ticket le déclare.
- **A-2 — Un ticket qui déclare son sujet** ne lit jamais `develop` pour l'accord. Sa déclaration se cherche sur les copies des sujets et sur celle de `develop`, puis dans la spec aux mêmes endroits.
- **A-3 — Les sommets lus sont ceux d'`origin`.** `git ls-remote` les donne. Un commit absent de la copie locale est récupéré par son identifiant, sans déplacer aucune branche locale. Une récupération qui échoue vaut une ligne illisible, donc un refus. Raison : une session cloud peut n'avoir que sa propre branche.
- **A-4 — Deux messages de refus.** Le premier dit que le paquet n'est pas sur la ligne lue. Le second dit que la ligne n'a pas pu être lue. Raison : le message d'aujourd'hui réunit les deux cas ; dans le projet qui a remonté le défaut, la session en a tiré une cause fausse.

## Tickets

1. [La ligne `Dépendances:` d'un ticket sans sujet se lit aussi sur `develop`](issues/1-la-ligne-dependances-d-un-ticket-sans-sujet-se-lit-aussi-sur-develop.issue.md)
