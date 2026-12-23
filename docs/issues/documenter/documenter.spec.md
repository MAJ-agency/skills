# Le skill `documenter` et ce qui le fait respecter

Status: Fait
Type: task

## Le problème

Dans un projet, une même information (énoncé d'une règle métier, décision, définition) redite dans des specs, des tickets, des cartes et le glossaire divergeait à chaque décision. Le responsable du produit a décidé : une information à un seul endroit, partout ailleurs une citation. Le premier projet l'a mis en œuvre seul : une fiche de règles de documentation propre au dépôt, un skill local qui la fait appliquer, un hook qui refuse d'écrire de la documentation sans le skill, un contrôle du glossaire et des énoncés recopiés, puis une PR qui a nettoyé toute sa documentation.

Le plugin doit porter la partie générique, pour que tout dépôt la reçoive à la pose et qu'un dépôt existant la reçoive à sa repose. Chaque dépôt garde ses propres règles dans `.claude/rules/documentation.md`.

## Ce qui existe déjà

La PR MAJ-agency/skills#299 (branche `feat/documenter`) porte le skill `skills/chaine/documenter/`, la fiche posée par `socle-monorepo`, le critère « Redite » des axes de documentation et la mention dans `architecte`. Elle annonce le hook et le contrôle comme « une seconde étape ».

## Ce qui est livré

- La #299 complétée : ticket 1.
- Le gel des redites qu'une consolidation laisse : ticket 2.
- Les suites d'identifiants et le gabarit de règle : ticket 4.

## Hors périmètre

- Recopier un skill du plugin dans un projet.
- Toute règle propre à un dépôt dans le skill ou les gabarits : elle va dans la fiche du dépôt, aux marques `{{…}}`.
