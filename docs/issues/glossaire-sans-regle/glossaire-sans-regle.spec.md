# Le glossaire ne définit que des mots

État : décision du produit du 2026-12-09, transmise par l'architecte. Part de `main` (9.41.1). Livrée en 9.43.0 (une autre PR ouverte prend la 9.42.0).

## Le problème

Dans un projet posé par ces skills, le glossaire s'était mis à porter des règles : ce qui bloque, un seuil, une valeur par défaut, des renvois à des décisions et à des règles. Une règle vivait alors en deux endroits ; quand une décision la renversait, la copie du glossaire continuait de l'énoncer, et une session la lisait comme un fait. La méthode posée (`docs/methode/decisions.md`) disait déjà « un glossaire et rien d'autre », sans dire ce qu'une entrée ne porte jamais, et rien ne le vérifiait.

## La décision

1. **Une entrée du glossaire** dit ce que le mot désigne, son nom en code, les mots à éviter, ce qu'il ne faut pas confondre avec lui. Jamais un énoncé de règle (ce qui bloque, compte, est refusé, est obligatoire ou permis, une condition, un calcul, un seuil, une valeur par défaut), jamais un renvoi à une décision (`A-n`, `P-n`), à une règle (`RULE_…`), à une ADR ou à une spec. Une règle s'écrit une seule fois, dans son fichier de règle ; la spec et les tickets la citent par son identifiant sans la reformuler.
2. **Une PR qui touche `GLOSSARY.md`** retire les énoncés de règle et les renvois des entrées qu'elle touche.
3. **Une décision qui en renverse ou en amende une autre** : avant le commit, la session cherche dans `GLOSSARY.md` et tout `docs/` chaque endroit qui cite l'ancienne (par identifiant et par ses mots) et les corrige tous dans le même commit ; la recherche jouée va dans le corps de la PR.
4. **Un gate machine tient le point 1** : `scripts/verify/glossaire.mjs` (skill `socle-monorepo`, qui pose le glossaire et la méthode), règles pures dans `glossaire-regles.mjs`, bancs `node --test`. Il refuse, dans chaque `GLOSSARY.md` suivi, une ligne qui porte un identifiant de la nomenclature (les types de `scripts/docs/identifiants.mjs`), une décision `A-<n>` ou `P-<n>`, ou un marqueur normatif de la liste fermée `MARQUEURS`. Branché dans `check:contexte`, à côté des autres gates de ce que lisent les agents.
5. **La relecture** bloque un énoncé de règle ou un renvoi dans une entrée du glossaire touchée par le diff : `D1` (skills `revue-de-ticket` et `relecture`, mot pour mot), `U1` de l'axe Documentation simple, `M4` de l'axe Règles métier.

## La frontière du gate

Ne sont pas jugés : le préambule (tout ce qui précède le premier titre `## `), une section `## ` dont le titre commence par « Règles de tenue » ou « Tenue du glossaire » (le glossaire qui se décrit lui-même) jusqu'au titre `#` ou `##` suivant, et le contenu des commentaires HTML (le gabarit d'une entrée). Tout le reste est jugé ligne à ligne. L'entrée d'une ligne est le nom de la dernière ligne `**nom** …`, ou la première cellule d'une ligne de tableau ; une ligne hors entrée a pour clé `§ <titre>`.

## L'adoption par étapes

`scripts/verify/glossaire-dette.json`, à exceptions décroissantes, sur le modèle de la dette du gate `tickets` : la clé `entrees` (`<fichier>#<entrée>`) n'existe pas à la pose et s'écrit une seule fois, par `--geler` ; elle ne grandit jamais ; `--elaguer` retire les entrées éteintes. `--base <réf>` refuse une entrée gelée que le diff touche : la CI de la chaîne (skill `socle-chaine-de-production`, les deux variantes) le joue sur chaque PR, à l'étape « Glossaire, entrées touchées par la PR ».

## Tickets

1. [Le gate du glossaire et la consigne](issues/1-gate-et-consigne.issue.md)
