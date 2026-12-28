# Des règles valides en YAML sont refusées, et des règles manquent au compte

Status: Fait
Type: bug
Label: contre-revue
Blocked by: —

Spec : [`../paquet-des-skills.spec.md`](../paquet-des-skills.spec.md), `A-28`. Signalé par le produit le 2026-12-27, dans un premier projet qui installe la version 0.1.1.

## Le défaut

- `maj-preuves` s'arrête, sortie 2, à la première règle dont il ne lit pas l'en-tête. Il ne nomme pas les autres et ne rend aucun compte.
- Quatre écritures valides en YAML sont refusées : un texte nu qui commence par un signe comme `«`, `—` ou `§` ; une clé entre guillemets (`'0':`) ; une liste ou un mappage en ligne dans un autre ; un texte sous sa clé, ou qui continue sur les lignes suivantes.
- `double-relecture.mjs` porte la même lecture : la règle 18 de `tickets.mjs` refuse les mêmes en-têtes.
- Trouvé en corrigeant : une règle dont le numéro commence par zéro (`RULE_NORD_LIC-05`) manque au compte, sans message.

## Surfaces

- `paquet/en-tete-de-regle.mjs` et `skills/chaine/fusionner/scripts/double-relecture.mjs`, même texte : les quatre écritures — bancs « quatre écritures valides en YAML… » de `double-relecture.test.mjs` et parité de `scripts/paquet-et-plugin.test.mjs`.
- `paquet/preuves.mjs` et `paquet/maj-preuves.mjs` : `illisibles` dans le compte, le refus en `enforce` ou pour la règle demandée, le zéro de tête — bancs « des règles illisibles… » et « un numéro de règle qui commence par zéro… » de `paquet/preuves.test.mjs`.

- `tickets.mjs` nomme toutes les règles illisibles avant de sortir en 2 — banc de `tickets-gate.test.mjs` ; `contexte-ticket.mjs` rend `illisibles` — banc de `contexte-ticket.test.mjs`.

## Vérification

- Sur les 2 886 règles du projet qui a signalé le défaut : 59 refus avant, aucun après, et aucun écart avec PyYAML sur la criticité, le code, le statut et les cas.
- Sur le même projet, le compte porte les mêmes règles et les mêmes cas que son index Anchorpost.
- Sur des en-têtes tirés au hasard, chaque en-tête que le lecteur accepte est lu comme par PyYAML.

## Hors périmètre

- L'emplacement du paquet quand un projet l'installe hors de sa racine : à trancher avec le chantier 5 (spec [`tickets-et-documentation-dans-le-paquet`](../../tickets-et-documentation-dans-le-paquet/tickets-et-documentation-dans-le-paquet.spec.md)).
