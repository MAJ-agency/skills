# La racine d'un dépôt sans API, et tous les hooks de graphify

Status: Fait — PR MAJ-agency/skills#398
Type: bug
Modèle: sonnet — des gabarits à corriger et deux relais de hook, avec leurs bancs.
Blocked by: 11
Dépendances: aucune nouvelle
Fichiers chauds: `skills/monorepo/socle-monorepo/SKILL.md` (étapes 3 et 6), `skills/monorepo/socle-monorepo/references/` (`racine/CLAUDE.md`, `racine/README.md`, `tickets/1-modeliser-le-domaine.issue.md`, `husky/`), `skills/backend/socle-nest-hexagonal/SKILL.md` (étape 4), `skills/chaine/socle-chaine-de-production/references/husky/post-merge`, `skills/chaine/socle-chaine-de-production/references/scripts/docs/index-fusion.test.mjs`, `scripts/pose-du-socle.mjs`, `scripts/socle-pose-passe-son-gate.test.mjs`, `scripts/bancs-lisent.json`, `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`, `graphify-out/`

Spec : [`../strategie-de-ci.spec.md`](../strategie-de-ci.spec.md) (A-30). Suite du ticket [11](11-pose-du-socle-sans-blocage.issue.md).

## Le défaut

Relevé le 2026-12-28, en posant la chaîne seule, sans api, web ni mobile :

- les tickets `2`, `3` et `8` parlent de `main.ts`, d'`apps/api/CLAUDE.md` et du port `IAppLoggerService`, que le projet n'a pas ;
- `CLAUDE.md` dit que « les services démarrent », et le `README.md` décrit des paquets et une API absents ;
- `graphify claude install` écrit aussi un hook `SessionStart`, avec le chemin absolu de son binaire, et l'étape 3 n'en parle pas ;
- `graphify hook install` pose quatre hooks git, et la racine n'en relaie que deux : `post-merge` et `post-rewrite` ne jouent jamais. Il écrit aussi un `.gitattributes`, dont l'étape 3 ne dit rien.

## Ce qui est à faire

1. **Les tickets.** Sans `api`, l'étape 6 de `socle-monorepo` ne copie pas les tickets `2`, `3` et `8`. Pendant la pose initiale, `socle-monorepo` seul copie ces tickets, à l'étape 6. Quand l'API s'ajoute plus tard, dans un projet où `docs/features/socle/all/issues/` existe déjà, `socle-nest-hexagonal` copie ceux des trois qui manquent, depuis les gabarits de `socle-monorepo`, sauf si une ADR du projet a déjà tranché leur question. Avec un client web ou mobile, la règle actuelle du ticket `3` ne change pas.
2. **Le ticket `1`** ne cite plus `application/`.
3. **`CLAUDE.md`** : « Les services démarrent et les gardes de qualité mordent » devient « Les gardes de qualité mordent ».
4. **`README.md`** : la sous-section « Comment une feature traverse le dépôt » commence par une phrase qui dit qu'elle décrit le dépôt une fois ses services posés.
5. **Le chemin de graphify.** La première correction de l'étape 3 vaut pour chaque hook de `.claude/settings.json` qui appelle graphify, `SessionStart` compris.
6. **Les relais.** `references/husky/` reçoit `post-merge` et `post-rewrite`, au modèle de `post-commit`. Le `post-merge` de la chaîne, qui remplace celui de la racine, joue d'abord le même relais, puis son geste actuel. Le relais garde l'entrée standard pour `post-rewrite`, et ne fait jamais échouer git.
7. **`.gitattributes`** : l'étape 3 dit que la ligne de graphify se commite telle quelle. Elle ne gêne pas `check:index-fusion`, qui ne lit que les lignes de son pilote.
8. **La version** : le correctif suivant de `main`, avec sa note. La note dit à un projet déjà posé de reprendre les deux relais.

## Tests attendus

| Comportement | Preuve |
| --- | --- |
| La racine posée sans `api` n'a ni ticket `02`, ni `03`, ni `08`, et aucun des fichiers `README.md`, `CLAUDE.md` et `docs/features/**` posés ne cite `main.ts`, `IAppLoggerService` ou `apps/api/CLAUDE.md` | `scripts/socle-pose-passe-son-gate.test.mjs`, test neuf |
| `CLAUDE.md`, le ticket `1` et le `README.md` posés portent les textes des points 2 à 4 | même fichier, test neuf |
| Un hook graphify factice dans `.git/hooks/post-merge` et `post-rewrite` est joué, avec ses arguments et son entrée standard ; s'il échoue ou s'il manque, le relais sort en 0 | même fichier, test neuf, pour la racine puis pour la chaîne |
| Le `post-merge` posé par la chaîne joue le hook graphify factice, puis `index-fusion.mjs apres-fusion` avec son argument : un script factice à la place d'`index-fusion.mjs` et le hook factice écrivent dans un même journal, lu dans l'ordre ; le second joue aussi quand le premier échoue | `scripts/socle-pose-passe-son-gate.test.mjs`, test neuf, sur le vrai gabarit |
| Avec la ligne de graphify dans `.gitattributes`, `index-fusion.mjs --check` est vert | `skills/chaine/socle-chaine-de-production/references/scripts/docs/index-fusion.test.mjs`, test neuf |
| Les consignes des points 1, 5 et 7 sont dans les deux skills | `scripts/socle-pose-passe-son-gate.test.mjs`, test de texte neuf |
| La version et sa note | `scripts/depot.test.mjs`, ses tests actuels sur la version et la première note ; le conseil de reprendre les deux relais : le test de texte de la ligne ci-dessus |
| La conduite d'une session qui suit ces textes | sans test : aucun banc ne joue une session |

## Hors périmètre

- Les fiches et la méthode qui citent `apps/api/` comme exemple.
- La fiche `documentation.md` et le gel : ticket 11.

## Comments

2026-12-28 — Relu seul avant le code, deux passages par deux agents neufs : chaque bloquant est corrigé dans le ticket. Les corrections du second passage n'ont pas été relues — maj-skills:axe-de-relecture, Sonnet

2026-12-28 — Choix pris en codant, hors de ce que le ticket écrit :

- Le test de texte vit dans `scripts/pose-du-socle-textes.test.mjs`, et non dans le banc de pose : il lit des `SKILL.md` (`.claude/rules/documentation-seule.md`).
- Les deux relais neufs sortent en 0 sous `sh -e`, le mode de Husky. `post-commit` et `post-checkout`, inchangés, rendent encore l'échec de leur hook graphify sous ce mode : non traité ici, signalé à l'architecte.
- L'encadré d'état du `README.md` posé perd aussi « Les services démarrent », comme `CLAUDE.md` : la note de version le promet.
- `README.md` et les `CONTENU.md` de `socle-monorepo` et de la chaîne décrivaient l'ancien jeu de tickets et de relais : complétés.
