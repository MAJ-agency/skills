# Le contrôle des redites accepte une suite d'identifiants, et le gabarit de règle ne se recopie plus

Status: Fait — PR #367
Type: task
Blocked by: —
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/documenter/references/scripts/verify/` (et ses copies sous `scripts/verify/`), `skills/chaine/tickets/references/gabarits/regle.md`, `NOTES-DE-VERSION.md`, `.claude-plugin/plugin.json`

Spec : [`../documenter.spec.md`](../documenter.spec.md). Part de `main` (10.0.0).

## Contexte

Deux refus du contrôle `documentation` relevés dans un projet, alors que l'auteur suivait la fiche :

- `mots()` découpe `RULE_NORD_LIC-1` en quatre mots. Trois identifiants de suite, cités par une règle et par un autre document, atteignent `SEUIL` : le contrôle accuse une citation.
- Le dernier paragraphe du gabarit de règle (l'étiquette des tests, la réalisation) est recopié dans chaque règle écrite d'après lui. Le même paragraphe dans un autre document est accusé de recopier la règle.

## Où

- `documentation-regles.mjs` : `IDENTIFIANT_ENTIER`, `mots()`, `ecartsDeRedites()`, et l'en-tête du fichier ; l'en-tête de `documentation.mjs`.
- `regle.md` : le dernier paragraphe retiré, un renvoi dans le commentaire du gabarit.
- Les textes qui décrivent ce que le contrôle refuse : la fiche de documentation (gabarit de `documenter`, celle de `socle-monorepo`, celle de ce dépôt), `CONTENU.md` de `documenter` et de `socle-monorepo`.

## À livrer

1. Un passage dont tous les mots viennent d'identifiants entiers n'est pas une redite. Un seul mot d'énoncé dans le passage, et il est jugé. Une forme abrégée (`FIN-03`) n'est pas un identifiant entier.
2. Le gabarit de règle ne porte plus son dernier paragraphe. Rien n'est ajouté ailleurs : l'étiquette des tests est déjà dans `.claude/rules/tests.md` de `socle-monorepo`, la réalisation dans `docs/methode/decisions.md` (« Registre des règles métier »). Le commentaire du gabarit y renvoie. Aucun test ni aucun skill ne lit ce paragraphe (recherche dans `skills/`, `scripts/` et `paquet/`, dont `criticite`, `anchorpost` et `recette-humaine`).

## Surfaces

Les tests sont ceux de `documentation.test.mjs`.

| Surface | Preuve |
| --- | --- |
| Trois identifiants de suite passent : virgules, accents graves, cellules de tableau, lignes | « redite : une suite de trois identifiants entiers passe, séparés par des virgules, entre accents graves ou en cellules de tableau » |
| La suite passe avec un ticket et un cas, et coupée au milieu d'un identifiant | « redite : une suite d’identifiants passe avec un ticket et un cas, et coupée au milieu d’un identifiant » |
| Des identifiants et un seul mot d'énoncé recopiés sont refusés | « redite : des identifiants et un seul mot d’énoncé recopiés sont refusés, le mot après ou avant » |
| Un énoncé recopié qui contient des identifiants est refusé, et compté une fois | « redite : un énoncé recopié qui contient des identifiants est refusé, et compté une fois » |
| Une forme abrégée ou collée à une lettre reste jugée | « redite : un identifiant abrégé, sans type, ou collé à une lettre n’est pas un identifiant entier : la suite reste jugée » |
| Une fin de ligne CRLF, ou une dernière ligne sans fin de ligne, ne change pas le jugement | « redite : fin de ligne CRLF, dernière ligne sans fin de ligne, même jugement d’une suite d’identifiants » |
| `mots()` marque chaque mot sans changer le découpage | « mots : chaque mot dit s’il vient d’un identifiant entier ; les mots eux-mêmes ne changent pas » |
| Le gabarit de règle sans son dernier paragraphe | sans test : un texte retiré, que la relecture juge |

## Vérification

- `node --test skills/chaine/documenter/references/scripts/verify/documentation.test.mjs`
- `node scripts/verify/documentation.mjs`
- `pnpm test`
