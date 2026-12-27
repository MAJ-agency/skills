# Les deux tranches de `rapides` se répartissent selon la durée des bancs

Status: Fait — PR #385
Type: amélioration
Modèle: sonnet — la répartition par poids existe déjà (`repartir`, `scripts/tranches.mjs`) ; il s'agit de l'appliquer à `rapides` avec des durées mesurées.
Blocked by: 2
Dépendances: aucune nouvelle
Fichiers chauds: `scripts/bancs.mjs`, `scripts/bancs-durees.json` (nouveau), `scripts/bancs.test.mjs`, `.github/workflows/ci.yml` (en-tête), `.claude/rules/documentation-seule.md`

Spec : [`../strategie-de-ci.spec.md`](../strategie-de-ci.spec.md) (règle 9 ; A-23).

## Le besoin

`rapides` se coupe en deux par `node --test-shard`, qui répartit les fichiers selon leur ordre, sans connaître leur durée. Un banc ajouté décale toute la répartition. Les mesures sont sous `## Comments` du ticket [1](1-ci-de-skills.issue.md).

## Ce qui est à faire

1. **Les durées** sont dans `scripts/bancs-durees.json` : pour chaque banc de `rapides`, son chemin et sa durée en secondes, un entier à partir de 1. Une mesure s'arrondit à la seconde supérieure.
2. **`node scripts/bancs.mjs mesurer`** joue les bancs de `rapides` et réécrit ce fichier en entier, trié par chemin. Un banc rouge : le fichier n'est pas réécrit, la commande nomme le banc et sort en erreur. Rien de l'ancien fichier n'est repris. La commande joue tous les bancs d'un seul appel à `node --test`, sans option de parallélisme, comme `jouer`.
3. **`jouer rapides --tranche <i>/<n>`** répartit les bancs par `repartir`, avec leur durée pour poids, au lieu de `--test-shard`. Le même jeu de bancs donne toujours la même répartition, sur chaque machine.
4. **Un banc sans durée** joue, avec pour poids la médiane des durées du fichier, ou 1 si le fichier n'en a aucune. Seuls comptent les bancs qui existent, choisis ou non sur une PR de documentation seule. Pour un nombre pair de durées, la médiane est la plus grande des deux valeurs du milieu. Une durée dont le banc n'existe plus est ignorée. Ni l'un ni l'autre ne rend la CI rouge.
5. **Un fichier de durées absent, illisible ou mal formé** (une seule durée invalide suffit) : chaque banc pèse 1, même ceux dont la durée est valide, et la commande l'écrit sur une ligne. Tout joue.
6. **Une PR de documentation seule** : le choix des bancs se fait d'abord, comme aujourd'hui, puis la répartition porte sur les bancs choisis.
7. **Une tranche vide** s'arrête verte et l'écrit. Elle ne lance jamais `node --test` sans fichier, qui jouerait tous les tests qu'il trouve.
8. **Le refus.** `<i>` et `<n>` sont des entiers, `<n>` à partir de 1, `<i>` de 1 à `<n>` : `1/1` et `1/3` sont admis. Un autre `--tranche` (`3/2`, `0/2`, `1/0`, `a/2`, sans valeur) sort en erreur avant de rien jouer. `--tranche` ne vaut que pour `rapides`.
9. **La première mesure** est dans la PR, avec le total de chaque tranche. L'en-tête de `ci.yml` et la fiche `documentation-seule.md` (« Ajouter un banc ») disent quand remesurer : quand l'écart entre les deux tranches gêne, jamais à chaque banc ajouté.

## Tests attendus

Dans `scripts/bancs.test.mjs` :

- sur le vrai dépôt, les deux tranches forment ensemble tous les bancs de `rapides`, chacun une seule fois ;
- des durées très inégales : la répartition est celle de `repartir`, et l'ajout d'un banc d'une seconde ne déplace pas les bancs longs ;
- deux appels de suite donnent la même répartition ;
- un banc sans durée joue, avec la médiane pour poids, pour un nombre impair et pour un nombre pair de durées ; sur un choix de bancs réduit, la médiane est la même ; aucune durée dans le fichier : poids 1 ; une durée sans banc ne change rien, médiane comprise ;
- fichier absent, illisible, mal formé (une durée nulle, négative, décimale ou en texte parmi des durées valides) : tout joue, la répartition est celle de poids tous égaux à 1, et la ligne le dit ;
- documentation seule : les deux tranches jouent ensemble chaque banc choisi, une fois ; un seul banc choisi : l'autre tranche est verte, écrit qu'elle est vide et n'a lancé aucun test ;
- `1/1` joue tout, `1/3` à `3/3` jouent ensemble chaque banc une fois ; chaque `--tranche` refusé du point 8, et `--tranche` sur `poses` et `references` ;
- `mesurer`, sur un petit dépôt fabriqué : le fichier écrit est trié et bien formé, les durées arrondies à la seconde supérieure, et la durée d'un banc disparu n'y est plus ; avec un banc rouge, le fichier ne change pas, la commande nomme le banc et sort en erreur ;
- `mesurer` et `jouer` lancent `node --test` une seule fois, sans option de parallélisme (les arguments passés sont lus).

En service : la CI complète suivante donne la durée des deux tranches, à comparer aux mesures du ticket 1. L'architecte l'écrit ici.

## Hors périmètre

- Une troisième machine, et la coupe d'un banc long en plusieurs fichiers : la mesure de ce ticket dira si l'une d'elles est utile.
- `poses` et `references`.

## Comments

2026-12-26 — Relu seul avant le code, deux passages par deux agents neufs : chaque bloquant du premier est corrigé dans le ticket, chaque doute y a sa réponse. Second passage : aucun écart — maj-skills:axe-de-relecture, Opus

2026-12-26 — Choix que le ticket ne tranchait pas :

- **Format de `scripts/bancs-durees.json`.** Un objet `{ "<chemin du banc>": <secondes> }`. Toute autre forme est « mal formée ».
- **Relevé des durées.** `mesurer` ajoute à `node --test` un rapporteur, `scripts/bancs-durees-releve.mjs`, qui relève la fin de chaque fichier. La durée d'un banc est celle qu'il prend quand les autres tournent en même temps, comme dans la CI.
- **Ligne de tranche.** `jouer rapides --tranche` écrit le nombre de bancs et le poids total de sa tranche.
- **Banc du vrai dépôt.** Il passe sans `scripts/bancs-durees.json` : sinon `mesurer`, qui le joue, ne pourrait pas créer le fichier.

2026-12-26 — Première mesure, sur une session cloud à quatre cœurs : 134 bancs, joués en 861 s. La tranche 1 compte 66 bancs pour 1 292 s de durées cumulées, la tranche 2 compte 68 bancs pour 1 292 s. Le banc le plus long, `une-sous-pr-a-la-fois.test.mjs`, dure 425 s.

2026-12-26 — Durée réelle des deux tranches, sur les deux CI complètes de MAJ-agency/skills#385 : 442 s et 412 s, puis 520 s et 503 s. Avant le ticket, sur trois CI : 595 à 617 s pour la tranche 1, 424 à 460 s pour la tranche 2. Dans la première CI, `poses (2)` est le job le plus long (452 s) ; dans la seconde, c'est `rapides (1)`.
