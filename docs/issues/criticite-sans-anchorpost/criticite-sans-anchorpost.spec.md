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

Hors du périmètre : ce qui lit le contenu de l'index et non son seul pivot reste lié à Anchorpost (la branche « cas déclarés » de `T3`, qui lit ce que la CLI a compté ; la preuve suffisante du gate `tickets` ; le niveau lu à l'index par `double-relecture.mjs`). Sans index, ces lectures prennent leur repli existant.

## Tickets

1. [Lire le pivot des règles dans le contrat](issues/1-pivot-dans-le-contrat.issue.md)
