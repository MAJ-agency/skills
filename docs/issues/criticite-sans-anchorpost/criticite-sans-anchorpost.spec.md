# La criticité sans l'outil Anchorpost

État : évolution demandée par le produit le 2026-12-09, transmise par l'architecte. Part de `main` (9.42.0). Amendée le 2026-12-10 (ticket 2) et le 2026-12-15 (ticket 3).

## Le problème

Le skill `criticite` (étape 1) décidait du pivot 3 en lisant le seul champ `schema` de l'index Anchorpost commis, `anchorpost/anchorpost.json`. Un projet qui retire l'outil Anchorpost (sa CLI, son paquet, son dossier `anchorpost/` et son index) tout en gardant le format strict des règles métier (`criticality: { level, by, reason }`, `cases`, `notApplicableFamilies`) voyait donc le skill s'arrêter, et chaque règle rester « à classer ». Les critères de relecture qui ne se jouent qu'au pivot 3 (`D8`, `M1` à `M3`, `U4`, `U5`) tombaient de même.

## La décision

Décision du produit : on garde la criticité et tout le format ; seul l'outil Anchorpost part.

- Le pivot des règles se lit aussi dans le contrat du projet, `.claude/chaine.json`, clé `regles: { "schema": 3 }`. Ordre : la clé du contrat si elle est présente, qui décide seule ; sinon l'index Anchorpost s'il existe (rétrocompatibilité) ; sinon le projet n'est pas au pivot 3.
- Le skill `criticite` lit le pivot par un script, `scripts/pivot-regles.mjs`, au lieu d'une commande en ligne. Un contrat ou un index illisible, ou un `regles.schema` qui n'est pas un entier, l'arrête.
- Les critères de relecture qui supposaient l'index suivent la même lecture : `D8` (relecture et revue de ticket), `M1` à `M3`, `U4`, `U5`. En relecture, le contrat se lit sur la base, dans le dossier de la session, comme les fiches : les six prompts d'axe y autorisent la seule clé `regles`. L'architecte, le conducteur, le skill `tickets` et la méthode des tickets disent la même condition.
- Le gabarit de `.claude/chaine.json` porte `"regles": { "schema": 3 }`, documentée dans son `$comment`.
- Le skill `anchorpost` dit, dans ce qu'il ne fait pas, qu'un projet qui retire l'outil pose cette clé.

Hors du périmètre, à cette décision : ce qui lit le contenu de l'index et non son seul pivot (la branche « cas déclarés » de `T3`, la preuve suffisante du gate `tickets`, le niveau lu à l'index par `double-relecture.mjs`). ~~Sans index, ces lectures prennent leur repli existant.~~ Remplacé le 2026-12-10, puis le 2026-12-15 : voir ci-dessous.

## Deuxième décision du produit, le 2026-12-10

La revue de ticket reste la garde des PR de code : la vérification des preuves cas par cas doit fonctionner sans la CLI.

- `scripts/verify/preuves-cas.mjs` (skill `tickets`) compte les preuves des cas quand le projet est au pivot 3 par la clé du contrat et n'a pas d'index au pivot 3 : les cas de l'en-tête de chaque règle (lus par `casDeRegle` de `double-relecture.mjs`), les tests qui portent l'étiquette `[RULE_…#cas]`, et les étiquettes qui visent un cas non déclaré.
- La branche « cas déclarés » de `T3` lit ce compte dans la section « Preuves des cas » du contexte (`contexte-ticket.mjs`).
- La preuve suffisante du gate `tickets` lit la criticité et les cas dans l'en-tête de chaque règle.
- `M2` et le gabarit de règle ne supposent plus la fiche ni l'index.

Ticket 2. ~~Hors du périmètre : le niveau des preuves et `level-too-low`.~~ Remplacé le 2026-12-15.

## Troisième décision du produit, le 2026-12-15

`P-1` de la carte `docs/programmes/preuves-sans-anchorpost.programme.md`. Sans Anchorpost, la chaîne tient de bout en bout : le skill `criticite` pose la criticité et les cas, inchangé ; chaque cas reçoit un niveau exigé calculé par une grille, jamais écrit à la main ; le conducteur le reporte dans le ticket ; un contrôle par une machine et la revue vérifient que chaque test existe au bon niveau. Avec un index Anchorpost, le script compare son compte à l'index et signale chaque écart ; l'index reste la référence pour la MOA.

- La grille « criticité → niveau » et la table « chemin du test → niveau » vivent dans un fichier de données du skill `tickets`, copié dans chaque projet ; ses valeurs sont d'abord celles de la CLI Anchorpost, à l'identique.
- La clé `regles.preuves` du contrat vaut `observe` (le défaut) ou `enforce` (décision `A-1` de la carte).
- La branche « cas déclarés » de `T3` se choisit sur le pivot lu dans le contrat, puis dans l'index, et juge le niveau sans index.
- Un projet qui n'a pas reposé ses scripts garde son comportement : chaque consigne neuve dit son repli.

Ticket 3, qui livre aussi le ticket 2 (décision `A-3` de la carte).

Hors du périmètre : le dépôt `anchorpost` (qu'il lise la grille du projet viendra plus tard, sur décision du produit) ; les preuves rangées dans un fichier de cas (`cas/*.json`) ; le gate `preuves` de `socle-tests`, relais de `anchorpost compare`.

## Tickets

1. [Lire le pivot des règles dans le contrat](issues/1-pivot-dans-le-contrat.issue.md)
2. Compter les preuves des cas sans la CLI (`issues/2-preuves-des-cas-sans-la-cli.issue.md`, sur la branche de la PR #300, livré avec le ticket 3)
3. [Le niveau exigé de chaque cas : calculé, porté par le ticket, vérifié sans Anchorpost](issues/3-niveau-exige-des-cas.issue.md)
