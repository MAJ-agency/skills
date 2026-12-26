# La documentation seule dans `skills` : chaque banc déclare ce qu'il lit

Status: needs-triage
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
2. **Le choix des bancs.** `node scripts/bancs.mjs jouer rapides --base <ref>` ne joue, sur un diff de documentation seule, que les bancs qui lisent un fichier du diff. `DOCUMENTATION_SEULE` reste la définition du diff de documentation seule, `SKILL.md` compris.
   - Un diff vide ou illisible, un fichier de déclarations illisible ou un banc non déclaré font jouer.
   - Aucun banc à jouer : la commande sort verte et l'écrit.
   - Le journal donne le nombre de bancs joués et sautés, et le nom des bancs joués.
3. **`ci.yml`.** `rapides` reçoit la base par `env:`, avec l'historique complet (`fetch-depth: 0`). `documentation` joue toujours. `poses` et `references` ne changent pas.
4. **Le contrôle.** Un banc de `scripts/bancs.test.mjs` refuse un banc absent des déclarations et de `inconnus`, et une déclaration sans banc. Le message nomme le fichier.
5. **La fiche** `.claude/rules/documentation-seule.md`, tirée du gabarit du skill, avec pour chemins `scripts/bancs.mjs`, `scripts/bancs-lisent.json`, `scripts/**/*.test.mjs` et `skills/**/*.test.mjs`.
6. **La note de version**, si la livraison change un fichier que le plugin distribue ; sinon, aucune version.

## Tests attendus

- Un ticket seul modifié : les bancs qui lisent `docs/` jouent, les autres non.
- Un `SKILL.md` modifié : les bancs qui lisent ce fichier jouent.
- Un diff mêlé (`docs/` et un script), un diff vide, un diff illisible, un banc non déclaré : tout joue, ou le banc joue.
- Une vérification des déclarations : pour un échantillon de bancs déclarés sans lecture de `docs/`, la session les joue dans une copie du dépôt sans `docs/`. Ils passent. Le résultat est dans la PR.

## Vérification en service

La première PR qui ne touche que `docs/` après la livraison. Son journal donne les bancs joués, et la durée de son run se compare au fait 1.

## Hors périmètre

- Un choix des bancs sur un diff de code.

## Comments
