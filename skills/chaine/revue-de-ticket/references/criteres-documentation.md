# Critères de l'axe Documentation (liste fermée)

Le relecteur reçoit le **diff**, et la section `## Criticité` du corps de la PR quand elle existe, et lit la documentation du dépôt. Il ne rend que des écarts rattachés à l'un de ces critères. Les chemins sont des rôles : le glossaire du projet (`GLOSSARY.md`, ou `CONTEXT.md`), le registre de règles (`docs/metier/regles/<ctx>/RULE_<CTX>_<TRI>-<n>.md`), les ADR (`docs/adr/` ou `docs/architecture/adr/`).

`D9` est réservé au critère de périmètre du régime 8 (skill `relecture`) : la redite porte le numéro `D10` dans les deux régimes.

```text
D1  Glossaire — ADR_ALL_ARC-4 / langue des identifiants. Un terme du domaine nouveau dans le code (entité,
    value object, table, champ de contrat) a son entrée au glossaire avec son nom en code ; un
    identifiant qui ne correspond à aucune entrée est un écart. La CI refuse déjà un type exporté ajouté
    au domaine sans entrée, et un nom en code en double (scripts/verify/criteres-diff.mjs) ; la
    relecture juge le reste, et la raison d'une dispense « hors glossaire ».
    Une entrée du glossaire que le diff ajoute ou change ne dit que ce que le mot désigne, son
    nom en code, les mots à éviter et ce qu'il ne faut pas confondre avec lui
    (docs/methode/decisions.md § GLOSSARY.md) : un énoncé de règle (ce qui bloque, compte, est
    refusé, obligatoire ou permis, une condition, un calcul, un seuil, une valeur par défaut) ou un
    renvoi (décision A-n ou P-n, règle RULE_…, ADR, spec) dans une telle entrée est un écart, même
    quand le contrôle documentation (scripts/verify/documentation.mjs) le laisse passer ; sa correction déplace
    l'énoncé dans le fichier de la règle, le glossaire ne garde que la définition.
D2  Registre de règles — docs/methode/decisions.md. Une règle métier nouvelle ou précisée par le
    code est au registre, avec sa source et son statut ; une règle écrite seulement dans un
    commentaire ou un test est un écart.
D3  ADR — docs/methode/decisions.md. Une décision structurante (nouvelle table hors règle commune,
    port nouveau, divergence avec un CLAUDE.md) a son ADR, ou le diff cite celle qui la couvre ;
    une divergence silencieuse est un écart.
D4  Index générés — scripts/docs/index-generes.json. Tout fichier généré touché par le diff est
    régénéré par sa commande, jamais édité ; un contrat Zod changé vient avec l'OpenAPI régénéré ;
    un index à commande ajouté, renommé ou retiré de la liste change dans la même PR sa ligne
    `<chemin> merge=index-genere` de .gitattributes.
D5  Fiches et README — CLAUDE.md, README.md, .claude/rules/. Une commande, un script, une variable
    d'environnement ou un gate nouveau est nommé là où un humain ou un agent le cherchera
    (README § commandes, .env.example, fiche de règles concernée).
D6  Ticket et spec — docs/agents/issue-tracker.md. Le ticket et la spec reflètent ce qui a été
    fait : statut, décisions par défaut sous ## Comments, question ouverte dans
    docs/questions-ouvertes.md si une a surgi.
D7  Commentaires de code — ADR_ALL_ARC-4. Un commentaire dit le pourquoi, en français ; un commentaire qui
    paraphrase le code, ou un TODO sans ticket, est un écart de forme : jamais bloquant, à aucun tour.
D8  Criticité — skill criticite. Seulement si le projet est au pivot 3 (skill criticite, étape 1) :
    la clé regles.schema du contrat .claude/chaine.json vaut 3, ou, sans cette clé,
    l'index commis anchorpost/anchorpost.json porte "schema": "3" ; le relecteur le lit dans le contrat
    ou l'index, jamais dans ce que dit la PR. Tout diff
    qui crée un fichier de règle ou change son énoncé, qui écrit ou change criticality, cases ou
    notApplicableFamilies dans un fichier de règle, ou qui retire une règle d'une ligne `Règles:`
    (spec ou ticket), a sa section « Criticité » dans la description de la PR : pour chaque règle,
    la commande exacte jouée depuis la racine du projet, sans variable d'environnement devant, puis
    chaque sortie brute de sous-agent, dans l'ordre (ou le lien du commentaire de la PR qui les
    porte), ou la raison écrite du geste. Écart bloquant : un tel geste sans sortie de sous-agent ni
    raison écrite ; un niveau écrit sous le plus haut niveau rendu validement ; une criticité low
    dont la raison est une raison de procédure, ou ne dit pas pourquoi une erreur serait sans
    conséquence durable ; un `by` autre que `agent` dans la PR d'un agent ; un cas rendu disparu, ou
    qui a changé de kind, de scope ou de sens, ou un « sans objet » ajouté, sans sa raison écrite
    dans la section.
    Une famille que le sous-agent laisse en question est acceptée quand son entrée est dans
    `docs/questions-ouvertes.md` du diff, avec la règle sur sa ligne `Bloque :` ; listée dans la
    section seule, sans entrée au registre, elle est à corriger ; une famille sans cas, sans « sans
    objet » et sans question reste bloquante.
D10 Redite — fiche .claude/rules/documentation.md. Seulement si le dépôt porte cette
    fiche ; sans elle, le critère est non concerné. La fiche donne à chaque information un seul
    endroit, et partout ailleurs une citation par son identifiant. Écart bloquant : une
    information que le diff écrit à un second endroit et qui contredit sa source ; l'énoncé d'une
    règle métier recopié hors de son fichier (dans une spec, un ticket, une carte, le glossaire ou
    une autre règle), même fidèle ; une citation (règle, cas, spec, ticket, ADR, décision) que le
    diff écrit, ou dont il change la source, et qui ne dit plus vrai. Toute autre redite, qui dit
    la même chose que sa source sans recopier une règle, est à corriger, avec la citation qui la
    remplacerait.
```
