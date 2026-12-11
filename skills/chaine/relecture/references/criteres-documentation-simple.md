# Critères de l'axe Documentation simple (liste fermée)

L'axe reçoit le **diff**, la section `## Criticité` du corps de la PR quand elle existe, et la déclaration de périmètre de la PR (le commentaire `Périmètre — …`) quand elle existe (pour `U6` seul), et lit la documentation du dépôt dans l'arbre à part, les fiches (`CLAUDE.md`, `.claude/rules/`) et la clé `regles` du contrat `.claude/chaine.json` sur la base, dans le dossier de la session. Il ne se joue que sur une PR de pure documentation en relecture simple, à la place des axes Documentation, Tickets et Règles métier. Il ne rend que des écarts rattachés à l'un de ces critères. Un écart à `U1` à `U6` est un constat **bloquant** ; un constat `U7` est toujours un **doute** ; `U8`, qui redit `D10` de l'axe Documentation mot pour mot, dit lui-même lesquels de ses constats bloquent ; ce que le dépôt ne permet pas de trancher est un **doute**. Les chemins sont des rôles : le glossaire du projet (`GLOSSARY.md`, ou `CONTEXT.md`), le registre de règles (`docs/metier/regles/<ctx>/RULE_<CTX>_<TRI>-<n>.md`), les ADR (`docs/adr/` ou `docs/architecture/adr/`).

```text
U1  Contradiction — docs/agents/issue-tracker.md, docs/methode/decisions.md. Ce que le diff écrit
    contredit un autre texte du dépôt (spec, ticket, règle, ADR, glossaire, méthode), ou deux textes
    du diff se contredisent. Écart : les deux passages, chacun cité par son fichier et sa ligne.
    Écart aussi, contre docs/methode/decisions.md § GLOSSARY.md : une entrée du glossaire que le
    diff ajoute ou change et qui porte un énoncé de règle ou un renvoi à une décision, une règle,
    une ADR ou une spec (le sens de `D1`).
U2  Décision manquante — docs/agents/chaine-de-production.md § 3 (« Décisions »),
    docs/methode/decisions.md. Un ticket ou une spec du diff laisse ouvert un choix qu'un agent
    devrait trancher en codant (le sens de `K3`) ; une décision structurante que le diff écrit sans
    ADR ni décision du registre qui la couvre (le sens de `D3`).
U3  Preuve sans sa surface — docs/agents/chaine-de-production.md § 3 (« Surfaces »). Une surface
    qu'un ticket ou une spec du diff nomme sans preuve, ou une preuve (un banc, une commande) qui
    n'exerce pas la surface qu'elle prétend prouver (le sens de `K5`).
U4  Règle haute — skill criticite. Seulement si le projet est au pivot 3 (skill criticite, étape 1) :
    la clé regles.schema du contrat .claude/chaine.json de la base vaut 3, ou, sans cette clé,
    l'index commis anchorpost/anchorpost.json porte "schema": "3" ; l'axe le lit dans le contrat
    ou l'index, jamais dans ce que dit la PR. Un écart à une règle de criticité haute : son énoncé contredit, un de ses cas perdu,
    ou un geste sur sa criticité (règle créée ou réénoncée, `criticality`, `cases`,
    `notApplicableFamilies` écrits ou changés, règle retirée d'une ligne `Règles:`) sans sa trace
    dans la section « Criticité » de la PR (le sens de `M1` à `M4`, pour les seules règles hautes).
    Le niveau se lit dans l'arbre à part, au fichier de la règle et à son entrée de l'index
    anchorpost/anchorpost.json s'il existe, et dans les lignes `criticality` que le diff retire ; le plus haut
    l'emporte. Dans le doute, haute : un niveau qui ne se lit pas, ou une règle qui n'en porte
    aucun.
U5  Validation — skill criticite. Seulement si le projet est au pivot 3 (le sens de U4). Quelle que soit
    la criticité de la règle : dans la PR d'un agent, un `by` de criticité autre que `agent` (le
    sens de `D8` et de `M1`) ; une validation `validated` (`validation.status`) écrite ou changée
    sans sa `date`, ou avec un `by` absent ou qui vaut `agent` (le sens de `M3`) : seule une
    personne valide.
U6  Périmètre — docs/agents/chaine-de-production.md § 5 (« Périmètre, règle 3 »). Seulement si la PR
    porte une déclaration de périmètre (l'entrée « Déclaration de périmètre »). Une décision, un
    fait ou une ADR que la déclaration ne nomme pas est un bloquant. Sa correction est le retrait,
    jamais l'ajout de ce qui manque autour. Écart : une ADR que le diff crée, ou une décision qu'il
    écrit (au registre, dans une ADR, un README ou la méthode), dont l'identifiant est absent de la
    ligne `Décisions:` de la déclaration. Écart : une décision ou un fait nouveau qu'un ticket, une
    spec ou une carte du diff énonce, et que ni la ligne `Décisions:` ni la ligne `Sujets:` de la
    déclaration ne nomment. Écart : une règle métier que le diff crée ou réénonce, ou une décision
    de criticité qu'il écrit (un niveau, une validation), absente de la ligne `Décisions:` de la
    déclaration.
U7  Forme — skill passe-de-forme. Un défaut de pure rédaction, qui ne changerait ni ce qu'un agent
    coderait à partir du texte ni la preuve. Jamais bloquant : toujours un doute, rendu avec sa
    correction mot pour mot, à l'une des deux formes remplacer `<ancien>` par `<nouveau>` ou ajouter
    après `<ancre>` la ligne `<nouvelle>`.
U8  Redite — fiche .claude/rules/documentation.md de la base. Seulement si la base porte cette
    fiche ; sans elle, le critère est non concerné. La fiche donne à chaque information un seul
    endroit, et partout ailleurs une citation par son identifiant. Écart : une
    information que le diff écrit à un second endroit et qui contredit sa source ; l'énoncé d'une
    règle métier recopié hors de son fichier (dans une spec, un ticket, une carte, le glossaire ou
    une autre règle), même fidèle ; une citation (règle, cas, spec, ticket, ADR, décision) que le
    diff écrit, ou dont il change la source, et qui ne dit plus vrai. Toute autre redite, qui dit
    la même chose que sa source sans recopier une règle, est un doute, rendu avec la citation qui la
    remplacerait.
```
