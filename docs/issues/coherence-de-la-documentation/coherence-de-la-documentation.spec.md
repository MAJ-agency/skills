# Contrôles de cohérence de la documentation et « une PR, un ticket »

État : plan validé par l'architecte au nom du produit le 2026-12-08 (`P-79`), PR 2 du plan ; la PR 1 (9.39.0) porte le contrôle des cas rendus par le classeur de criticité. Part de `main` (9.38.0).

## Le problème

Sur une PR de documentation de quatre tours, dans un projet en régime 8, 75 bloquants de relecture ont été classés. Une cinquantaine sont des incohérences qu'une machine reconnaît sans se tromper : un terme en gras absent du glossaire, un ancien énoncé encore écrit ailleurs, un cas cité par un ticket qui ne porte pas sa règle, un ticket cité hors de la chaîne `Blocked by:`. Chacune a coûté un tour de relecture.

## La décision

Le skill `tickets` porte un script de contrôles, `scripts/verify/coherence-doc.mjs`. Il est joué à trois moments :

- avant le commit, par le hook pre-commit, sur les fichiers indexés (`--indexe`) ;
- avant le push, par `check:tickets`, contre `origin/develop` ;
- en CI sur une PR, contre la base de la PR, avec « une PR, un ticket » (`--pr`).

Il ne juge que les fichiers que la branche change : un projet n'a pas à réécrire sa documentation d'avant pour que le gate passe. Sans base lisible, il ne juge rien, et le dit.

Par ordre de rendement :

1. Un terme en gras de l'énoncé d'une règle est absent du glossaire (`GLOSSARY.md`, sinon `CONTEXT.md`). Seuls les termes en gras comptent : les noms en code sont des identifiants, rapprochés du glossaire par sa colonne « nom en code ». Erreur.
2. Un passage barré (`~~…~~`, trois mots ou plus) d'une règle est encore écrit, non barré, dans une spec, un ticket, le glossaire ou une autre règle. Erreur.
3. Une entrée du glossaire qui cite une règle que la branche modifie est laissée telle quelle. Avertissement.
4. Une ligne de `## Surfaces` cite un cas (`RULE_…#cas`) d'une règle que le ticket ne porte ni sur `Règles:` ni sur `Prouve:`. Ou elle laisse ce cas à un autre ticket (`sans test : prouvé par .NN`, `laissé à .NN`), qui ne le cite pas dans ses `## Surfaces`. Erreur.
5. Un ticket cité dans le corps d'un ticket (identifiant complet, ou `.NN` de la même spec ; hors en-tête et `## Comments`) n'est pas sur sa chaîne `Blocked by:`, ni en amont ni en aval, de proche en proche. Erreur.
6. La colonne « Bloqué par » du tableau `## Tickets` d'une spec diffère de la ligne `Blocked by:` du ticket. C'est une comparaison, pas un index généré. Erreur.
7. Une entrée du registre `docs/questions-ouvertes.md` dont le titre n'est pas une question, ou qui porte « Tranchée le » avec une date sans réponse. Un ticket qui renvoie au registre une question (`« …? »`, ou un lien `questions-ouvertes.md#ancre`) qui n'y a pas d'entrée. Erreur.
8. Les cas rendus par le classeur de criticité : PR 1, `cas-criticite.mjs`.
9. Un ticket cite une décision (`A-n`) que la carte de son sujet marque remplacée. Erreur.

**Une PR, un ticket.** Sur une PR, chaque fichier du diff est couvert par le ticket de la branche :

- ses lignes `Fichiers:` et `Fichiers chauds:` ;
- les fichiers des règles de `Règles:` et `Prouve:` ;
- le ticket lui-même, sa spec et la carte de son sujet.

Les index générés sont exclus. Un fichier de documentation non couvert est une erreur, un fichier de code un avertissement. Le gate `tickets` refuse aussi un ticket ouvert dont `Règles:` couvre plus d'un groupe de règles. Un groupe est un couple `<CTX>_<TRI>` (par exemple `ALL_CHF`), jamais le seul `<CTX>`.

## Décisions de conception

- **Les formes lues.**
  - Une décision remplacée s'écrit barrée (`- ~~A-2 — …~~`), se dit remplacée (`- A-2 — … (remplacée par A-5)`), ou est nommée par celle qui la remplace (`- A-5 — remplace A-2 : …`). Le gabarit de carte le dit.
  - Un cas laissé à un autre ticket s'écrit `sans test : prouvé par .NN` (la forme du gabarit de ticket) ou `laissé à .NN`.
  - Une question renvoyée au registre s'écrit entre guillemets français, ou par un lien vers son ancre.
- **Une règle de socle et son instance.** Une règle `ALL` rejoint le groupe du même trigramme dans un autre contexte : `RULE_ALL_LIC-3` et `RULE_NORD_LIC-5`, qui l'instancie, forment un seul groupe. Deux contextes non `ALL` du même trigramme restent deux groupes.
- **Le code non couvert reste un avertissement.** `Fichiers chauds:` dit les fichiers où un conflit est à craindre, pas chaque fichier qu'un ticket de code touche, ses tests par exemple. En faire une erreur refuserait la plupart des PR de code. La documentation, elle, doit être couverte.
- **La chaîne `Blocked by:` se lit dans les deux sens.** Un ticket qui laisse un cas à son successeur le cite légitimement. L'écart est un ticket hors de la chaîne, ni en amont ni en aval.

## Tickets

1. [Les contrôles et leur branchement](issues/1-les-controles-et-leur-branchement.issue.md)
