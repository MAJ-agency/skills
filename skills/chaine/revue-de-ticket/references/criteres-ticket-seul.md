# Critères de la relecture du ticket seul, avant le code (liste fermée)

Le relecteur reçoit le **contexte du ticket** (`scripts/chaine/contexte-ticket.mjs <ID>` : le ticket, sa ligne de spec, ses règles, chaque fichier de règle tel que le dépôt l'écrit, puis les identifiants cités ailleurs), et lit lui-même `cheminsSensibles` dans `.claude/chaine.json`. Aucun diff : le code n'est pas écrit. Il ne rend que des écarts rattachés à l'un de ces quatre critères ; tout écart est **bloquant**. Ce que le ticket et les règles ne permettent pas de trancher est un **doute**, qui ne bloque pas.

Le gate `tickets` juge déjà la forme : qu'une ligne de `## Surfaces` nomme un fichier de test, un titre ou `sans test : <raison>`. Ces critères jugent ce qu'il ne lit pas.

```text
A1  Comportement sans test qui le prouve — ticket § « Surfaces ». Chaque comportement que le
    besoin, les décisions ou la ligne `Règles:` du ticket font exister a sa ligne dans la table
    de `## Surfaces`, et la preuve de chaque ligne nomme un test qui exerce ce comportement : son
    fichier de test, ou le titre exact du test. Un comportement que le ticket décrit sans ligne,
    un test nommé qui n'exercerait pas le comportement de sa ligne (un fichier d'un autre module,
    un titre qui dit autre chose), ou un `sans test : <raison>` dont la raison ne dit pas pourquoi
    aucun test automatique ne peut le prouver (un comportement qu'un test tiendrait, marqué sans
    test par commodité) sont des écarts.
A2  Comportement ambigu — ticket § « Décisions », « Surfaces ». Un comportement qui admet deux
    lectures, chacune donnant un autre code ou un autre test (« les lignes récentes » sans
    borne, « refuse un doublon » sans dire ce qui fait un doublon, un ordre, un arrondi, un
    fuseau ou un cas vide non dits) est un écart. Le relecteur écrit les deux lectures.
A3  Contradiction avec une règle citée — les règles des lignes `Règles:` et `Prouve:`, rendues
    dans le contexte. Une décision, une surface ou un test annoncé du ticket qui contredit
    l'énoncé d'une de ces règles (un seuil, un refus, une exception, un cas attendu de sa clé
    `cases` que le ticket dit autrement) est un écart. Le relecteur cite la phrase de la règle.
A4  Fichier sensible sans ligne `Sensibles:` — `cheminsSensibles` de `.claude/chaine.json`. Un
    chemin que le ticket fait modifier (section « Où », ligne `Fichiers chauds:`) et qu'un motif
    de `cheminsSensibles` couvre est couvert par la ligne `Sensibles:` de l'en-tête du ticket ;
    une ligne absente, `Sensibles: —`, ou une ligne qui ne couvre pas ce chemin, est un écart.
    Sans `.claude/chaine.json`, ou sans `cheminsSensibles`, A4 n'est pas concerné.
```
