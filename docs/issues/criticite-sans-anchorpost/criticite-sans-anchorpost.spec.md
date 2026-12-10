# La criticité sans l'outil Anchorpost

État : évolution demandée par le produit le 2026-12-09, transmise par l'architecte. Part de `main` (9.42.0).

## Le problème

Le skill `criticite` (étape 1) décidait du pivot 3 en lisant le seul champ `schema` de l'index Anchorpost commis, `anchorpost/anchorpost.json`. Un projet qui retire l'outil Anchorpost (sa CLI, son paquet, son dossier `anchorpost/` et son index) tout en gardant le format strict des règles métier (`criticality: { level, by, reason }`, `cases`, `notApplicableFamilies`) voyait donc le skill s'arrêter, et chaque règle rester « à classer ». Les critères de relecture qui ne se jouent qu'au pivot 3 (`D8`, `M1` à `M3`, `U4`, `U5`) tombaient de même.

## La décision

Décision du produit : on garde la criticité et tout le format ; seul l'outil Anchorpost part.

- Le pivot des règles se lit aussi dans le contrat du projet, `.claude/chaine.json`, clé `regles: { "schema": 3 }`. Ordre : la clé du contrat si elle est présente, qui décide seule ; sinon l'index Anchorpost s'il existe (rétrocompatibilité) ; sinon le projet n'est pas au pivot 3.
- Le skill `criticite` lit le pivot par un script, `scripts/pivot-regles.mjs`, au lieu d'une commande en ligne. Un contrat ou un index illisible, ou un `regles.schema` qui n'est pas un entier, l'arrête.
- Les critères de relecture qui supposaient l'index suivent la même lecture : `D8` (relecture et revue de ticket), `M1` à `M3`, `U4`, `U5`. En relecture, le contrat se lit sur la base, dans le dossier de la session, comme les fiches : les six prompts d'axe y autorisent la seule clé `regles`. L'architecte, le conducteur, le skill `tickets` et la méthode des tickets disent la même condition.
- Le gabarit de `.claude/chaine.json` porte `"regles": { "schema": 3 }`, documentée dans son `$comment`.
- Le skill `anchorpost` dit, dans ce qu'il ne fait pas, qu'un projet qui retire l'outil pose cette clé.

Deuxième décision du produit, le 2026-12-10 : la revue de ticket reste la garde des PR de code, donc la vérification des preuves cas par cas doit fonctionner sans la CLI.

- `scripts/verify/preuves-cas.mjs` (skill `tickets`) remplace le comptage de la CLI quand le projet est au pivot 3 par la clé du contrat et n'a pas d'index au pivot 3 : les cas de l'en-tête de chaque règle (lus par `casDeRegle` de `double-relecture.mjs`, sans bibliothèque YAML), les tests qui portent l'étiquette `[RULE_…#cas]`, rendus en JSON avec chemin et titre, et les étiquettes qui visent un cas non déclaré. Avec un index au pivot 3, l'index reste lu.
- La branche « cas déclarés » de `T3` (relecture et revue de ticket) lit ce compte dans la section « Preuves des cas » du contexte (`contexte-ticket.mjs`) : un cas sans preuve est un écart, une étiquette vers un cas non déclaré aussi. Le niveau d'un test (`P1`, `P2`) n'est compté par aucune machine : l'axe le juge sur le test.
- La preuve suffisante du gate `tickets` lit la criticité et les cas dans l'en-tête de chaque règle, toujours en `observe`, et signale les étiquettes vers un cas non déclaré.
- `double-relecture.mjs` lisait déjà le niveau dans l'en-tête quand il n'y a pas d'index : rien n'y change.
- `M2` et le gabarit de règle ne supposent plus la fiche ni l'index.

Hors du périmètre : le niveau des preuves et `level-too-low`, les preuves rangées dans un fichier de cas (`cas/*.json`), et le gate `preuves` de `socle-tests`, relais de `anchorpost compare`, qui ne fait rien sans index.

## Tickets

1. [Lire le pivot des règles dans le contrat](issues/1-pivot-dans-le-contrat.issue.md)
2. [Compter les preuves des cas sans la CLI](issues/2-preuves-des-cas-sans-la-cli.issue.md)
