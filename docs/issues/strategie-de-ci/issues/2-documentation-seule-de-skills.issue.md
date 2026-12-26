# La documentation seule dans `skills` : chaque banc déclare ce qu'il lit

Status: Fait — PR #373
Type: task
Modèle: opus — une déclaration fausse fait sauter un banc ; il faut lire le code de chaque banc.
Blocked by: 1
Dépendances: aucune nouvelle
Fichiers chauds: `scripts/bancs.mjs`, `scripts/bancs.test.mjs`, `scripts/bancs-lisent.json` (nouveau), `.github/workflows/ci.yml`, `scripts/depot.test.mjs`, `.claude/rules/documentation-seule.md` (nouveau), `NOTES-DE-VERSION.md`, `graphify-out/`

Spec : [`../strategie-de-ci.spec.md`](../strategie-de-ci.spec.md) (règle 7 ; A-7). Suit le ticket [1](1-ci-de-skills.issue.md).

## Le besoin

Une PR de documentation seule joue encore tous les bancs du groupe `rapides` (fait 3).

## Ce qui est à faire

1. **Les déclarations.** `scripts/bancs-lisent.json` donne, pour chaque banc des motifs de `pnpm test`, les chemins de documentation du dépôt qu'il lit. La forme est celle de la clé `controles` du skill `documentation-seule`, et la comparaison d'un chemin déclaré à un fichier passe par la fonction `correspond` de son module (`skills/monorepo/documentation-seule/references/scripts/verify/documentation-seule.mjs`).
   - Les chemins se relèvent dans le code du banc et des scripts qu'il appelle. Un dossier `docs/` créé dans un projet temporaire n'est pas une lecture du dépôt.
   - Dans le doute, la session déclare un chemin plus large, ou ne déclare rien et inscrit le banc dans une liste `inconnus` : il joue alors toujours.
   - Les bancs de `poses` et de `references` sautent déjà sur un diff de documentation seule. Ils se déclarent aussi : seule la déclaration « ne lit aucune documentation » (`[]`) est admise pour eux. Un banc de ces groupes qui lit un fichier de documentation, ou qui est dans `inconnus`, passe dans `rapides`.
2. **Le choix des bancs.** `node scripts/bancs.mjs jouer rapides --base <ref>` ne joue, sur un diff de documentation seule, que les bancs qui lisent un fichier du diff. `DOCUMENTATION_SEULE` reste la définition du diff de documentation seule, `SKILL.md` compris.
   - Un diff vide ou illisible, un fichier de déclarations illisible ou un banc non déclaré font jouer.
   - Un fichier renommé compte pour ses deux chemins, l'ancien et le nouveau (`git diff --no-renames`). Un script déplacé sous `docs/` n'est donc pas de la documentation seule.
   - Sans `--base`, tous les bancs du groupe jouent, comme aujourd'hui.
   - Aucun banc à jouer : la commande sort verte et l'écrit.
   - Le choix se fait avant les tranches. Chaque tranche écrit la même ligne, pour le groupe entier : le nombre de bancs choisis, le nombre de bancs sautés et le nom des bancs choisis. `--test-shard` répartit ensuite les bancs choisis.
3. **`ci.yml`.** `rapides` reçoit la base par `env:`, avec l'historique complet (`fetch-depth: 0`). `documentation` joue toujours. `poses` et `references` ne changent pas.
4. **Le contrôle.** Un banc de `scripts/bancs.test.mjs` refuse un banc absent des déclarations et de `inconnus`, et une déclaration sans banc. Le message nomme le fichier.
5. **La fiche** `.claude/rules/documentation-seule.md`, tirée du gabarit du skill, avec pour chemins `scripts/bancs.mjs`, `scripts/bancs-lisent.json`, `scripts/**/*.test.mjs` et `skills/**/*.test.mjs`.
6. **La note de version**, si la livraison change un fichier que le plugin distribue ; sinon, aucune version.

## Tests attendus

- Un ticket seul modifié : les bancs qui lisent `docs/` jouent, les autres non.
- Un `SKILL.md` modifié : les bancs qui lisent ce fichier jouent.
- Tout joue sur un diff mêlé (`docs/` et un script), un diff vide, un diff illisible, un fichier de déclarations illisible, et sans `--base`. Un banc non déclaré ou dans `inconnus` joue.
- Aucun banc choisi : la sortie est verte, avec sa phrase. La ligne du journal porte les deux nombres et les noms.
- Deux tranches jouées sur le même diff écrivent la même ligne ; ensemble, elles jouent les bancs choisis, chacun de leurs tests une fois, et aucun autre banc.
- Un fichier renommé : un script déplacé sous `docs/` fait tout jouer ; un document déplacé fait jouer les bancs qui lisent l'ancien ou le nouveau chemin.
- `scripts/depot.test.mjs` : dans `ci.yml`, `rapides` reçoit la base par `env:`, la passe à la commande et a `fetch-depth: 0`.
- Le contrôle du point 4 : un banc sans déclaration, une déclaration sans banc, et un banc de `poses` ou de `references` qui déclare une lecture ou figure dans `inconnus` sont refusés, chacun avec le nom du fichier.
- La vérification des déclarations, jouée une fois par la session, sur tous les bancs. Dans une copie jetable du dépôt, elle retire les fichiers de documentation qu'un banc ne déclare pas (`docs/`, les `SKILL.md`, les `.md` de la racine), puis joue ce banc. Les bancs aux mêmes déclarations se jouent ensemble. Un banc qui échoue a une déclaration à corriger. La PR donne le résultat, banc par banc.

## Vérification en service

La première PR qui ne touche que `docs/` après la livraison. Son journal donne les bancs joués, et la durée de son run se compare au fait 1.

## Hors périmètre

- Un choix des bancs sur un diff de code.

## Comments

2026-12-26 — Relu seul avant le code, deux passages par deux agents neufs : chaque bloquant est corrigé dans le ticket, chaque doute y a sa réponse. Les corrections du second passage n'ont pas été relues — maj-skills:axe-de-relecture, Sonnet

2026-12-26 — Livré par la PR #373. Choix que le ticket ne tranchait pas :

- **`--base` mal employé.** Sans valeur, ou sur un autre groupe que `rapides`, la commande sort en erreur avant de jouer un banc. Une référence introuvable est un diff illisible : tout joue.
- **La ligne du journal.** Avec `--base`, elle s'écrit aussi quand tout joue, avec la raison. Sans `--base`, rien de plus ne s'écrit.
- **`lourds` et les renommages.** La commande `lourds` lit le même diff que `jouer` : un script déplacé sous `docs/` fait donc jouer aussi `poses` et `references`.
- **Un banc à la fois dans `controles` et dans `inconnus`** est refusé par le contrôle.
- **Aucune version.** La livraison ne change aucun fichier que le plugin distribue.
- **Aucun banc dans `inconnus`.** Les lectures de chacun se relèvent.
- **`README.md`**, hors de la liste des fichiers, renvoie à la fiche pour qui ajoute un banc.
- **La vérification des déclarations** est jouée sur les 137 bancs, celui de la PR #374 compris, sans échec. Son résultat, banc par banc, est dans la PR.

2026-12-26 — Vérification en service, sur MAJ-agency/skills#375, première PR de documentation seule après la livraison (relevé de l'architecte). La même PR a passé la CI complète deux fois. Avant #373, `rapides` durait 595 s et 452 s. Après, les deux tranches durent 23 s et 13 s, `poses` et `references` sont sautés, et un banc sur 133 est choisi : `scripts/depot-public.test.mjs`. Relu : `scripts/depot.test.mjs` ne lit aucun des quatre fichiers de cette PR.
