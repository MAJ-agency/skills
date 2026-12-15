# La CI de `skills` ne vérifie pas les brouillons

Status: Fait — PR #313
Type: task
Modèle: sonnet
Blocked by: —
Dépendances: aucune nouvelle
Fichiers chauds: `.github/workflows/ci.yml`, le banc (`scripts/depot.test.mjs`, `scripts/bancs.test.mjs` ou un banc neuf sous `scripts/`), `docs/issues/circuit-des-brouillons/issues/2-la-ci-de-skills-ne-verifie-pas-les-brouillons.issue.md`

Spec : [`../circuit-des-brouillons.spec.md`](../circuit-des-brouillons.spec.md) (faits 8 à 10, A-1, A-3 à A-5 ; B1 de `P-79` pour l'écart que A-1 assume).

## Le besoin

Une PR de `skills` en brouillon joue toute la CI à chaque push, et personne ne lit ce résultat (faits 8 à 10). Ce ticket arrête ces jobs sur un brouillon ; la CI complète tourne au premier push hors brouillon.

## Ce qui est à faire

Les décisions sont dans la spec, A-1, A-3 à A-5 ; elles ne se recopient pas ici. Ce qui suit les applique.

1. **Les déclencheurs (A-5).** Dans `.github/workflows/ci.yml`, sous `on.pull_request`, aucune ligne `types:` : la seule ligne reste `branches: ['main']`. ~~La ligne `types: [opened, synchronize, reopened, ready_for_review]`~~ (barré le 2026-12-15 : A-2 remplacée par A-5).
2. **La garde de brouillon (A-1, A-3).** Les jobs sont les clés écrites directement sous `jobs:`, avec deux espaces d'indentation. Chacun, sauf `bancs`, porte au niveau du job la ligne `if: github.event.pull_request.draft == false`. `poses` et `references` ont déjà un `if:` : leur ligne devient `if: github.event.pull_request.draft == false && needs.perimetre.outputs.lourds == 'true'`.
3. **`bancs` sur un brouillon (A-1).** Le job garde `if: always()` et tourne toujours. Son étape reçoit `BROUILLON: ${{ github.event.pull_request.draft }}` dans son `env:` : aucune expression dans un `run:` (test « aucun workflow n'écrit d'expression dans un `run:` » de `scripts/depot.test.mjs`). Le script lit `BROUILLON` avant tout le reste ; chaque ligne qu'il écrit va sur la sortie standard, comme la ligne `perimetre=…` d'aujourd'hui :
   - `true` : il écrit la ligne « brouillon : rien n'est vérifié ; la CI tourne au premier push hors brouillon », puis sort en erreur ;
   - `false` : il applique la règle d'aujourd'hui (point 4) ;
   - toute autre valeur, vide comprise : il écrit la ligne « brouillon : valeur inconnue : <valeur lue> », puis sort en erreur.

   Les lignes du script d'aujourd'hui restent telles quelles, après ce test de `BROUILLON`, dont la ligne de contrôle `[ "$PERIMETRE" = success ] && [ "$RAPIDES" = success ] && [ "$DOCUMENTATION" = success ] || exit 1`.
4. **Hors brouillon, rien ne change (A-3).** Les commandes des jobs et la règle de `bancs` restent celles d'aujourd'hui. Dans le test « le workflow de contrôle se lance sur toute PR vers main et joue tous les groupes de bancs » de `scripts/depot.test.mjs` :
   - l'assertion `!aLigne(w, /^\s+types:/)` (« pas de filtre types: ») reste ; seul son message change, pour citer A-5 ;
   - les autres assertions restent, dont celle de la ligne de contrôle de `bancs` (point 3).
5. **L'en-tête de `ci.yml`.** Le commentaire de tête dit la garde de brouillon, l'absence de ligne `types:`, le dernier push hors brouillon, et cite A-1 et A-5 de la spec `circuit-des-brouillons` pour l'écart avec le gabarit des projets.
6. **Le banc.** Voir « Preuves attendues ».

## Preuves attendues

| Surface | Preuve |
| --- | --- |
| A-5, les types | l'assertion « pas de filtre types: » du test du point 4 |
| A-1, la garde | le même banc liste les clés écrites directement sous `jobs:` et vérifie la ligne `if:` de niveau job de chacune, à l'exact : `if: github.event.pull_request.draft == false && needs.perimetre.outputs.lourds == 'true'` pour `poses` et `references`, `if: always()` pour `bancs`, `if: github.event.pull_request.draft == false` pour toutes les autres ; un job ajouté sans cette ligne le rougit |
| A-1, l'état de brouillon | le même banc trouve, dans le job `bancs`, la ligne exacte `BROUILLON: ${{ github.event.pull_request.draft }}` |
| A-1, `bancs` rouge | le banc extrait le script du job `bancs` et le joue sous `bash` avec `BROUILLON=true` : sortie non nulle, la ligne de A-1 écrite |
| `bancs`, valeur inconnue | le même script, joué avec `BROUILLON=oui` puis avec `BROUILLON` vide : sortie non nulle, et la ligne « brouillon : valeur inconnue : oui » écrite pour la première |
| A-3, hors brouillon | le même script, joué avec `BROUILLON=false` : vert pour `perimetre`, `rapides` et `documentation` à `success` et `poses`, `references` à `success` ou `skipped` ; rouge pour toute autre valeur de chacun |
| non-régression | `pnpm test` vert, dont `scripts/depot.test.mjs` et `scripts/bancs.test.mjs` |
| l'en-tête de `ci.yml` (point 5) | sans test : un commentaire ne s'exécute pas ; la revue de la PR le lit |
| la CI réelle | sans test : seul GitHub lance un run sur un push. Le run du brouillon est noté sous `## Comments`, le run du dernier push dans un commentaire de la PR (« Livraison ») |

Le banc vit dans `scripts/` (par exemple dans `scripts/depot.test.mjs`, à côté des lecteurs du workflow, ou dans un banc neuf). Un banc neuf `scripts/*.test.mjs` entre de lui-même dans le groupe `rapides` de `scripts/bancs.mjs` : `bancs.test.mjs` le vérifie. Le banc ne prend aucune dépendance : pas de lecteur YAML, comme les lecteurs de `depot.test.mjs`.

## Livraison

Ce dépôt n'a pas la chaîne : la PR va vers `main`, et son capitaine suit la « Procédure d'un dépôt sans la chaîne » (`skills/chaine/architecte/references/lancement.md`). Un événement `pull_request` lit le workflow dans la PR elle-même : la PR du ticket joue sa propre `ci.yml`.

Le dernier push se fait hors brouillon (A-5), et c'est le seul push qui joue la CI complète.

1. La session ouvre sa PR en brouillon, avec le code et le banc. Elle attend la fin du run. Attendu : seul `bancs` démarre, rouge, avec la ligne de A-1 ; les autres jobs sont sautés. Elle note ce run sous `## Comments` (son lien, la conclusion de chaque job, sa durée).
2. La session sort la PR du brouillon (outil GitHub MCP `update_pull_request`, `draft: false`). Attendu : aucun run.
3. La session écrit `Status: Fait — PR #<n>`, et pousse ce dernier commit, avec la mise à jour avec `main` si elle est due. Attendu : CI complète sur ce sommet ; `bancs` vert ; aucun check-run de brouillon sur ce sommet. La session note ce run dans un commentaire de la PR : son lien et la conclusion de chaque job.
4. Sur ce même sommet, la session écrit un commentaire dont le corps est la seule ligne `à-fusionner au sommet <sha>` (le sha complet), puis pose le label `à-fusionner`.

**Pas de version du plugin, pas de note de version.** `.claude-plugin/plugin.json` ne livre que ses listes `skills` et `agents` : ni `.github/workflows/`, ni `scripts/` du dépôt n'y sont. Le point 4 de « Ajouter un skill » du `README.md` demande un bump pour un changement du contenu du plugin. La PR #309 (`4ffcf52`), qui ne touchait que des scripts et la configuration du dépôt, n'en a pris aucun. `NOTES-DE-VERSION.md` et `.claude-plugin/plugin.json` ne changent pas.

## Hors périmètre

- CodeQL et Aikido (A-4).
- `.github/workflows/attribution.yml` : un autre workflow, que ce ticket ne touche pas.
- Le gabarit des projets, `skills/chaine/socle-chaine-de-production/references/ci/ci.yml` : il garde B1.

## Comments

2026-12-15 — Relu seul avant le code, par quatre relectures neuves (critères A1 à A4) : chaque écart bloquant corrigé, le dernier doute levé (la sortie des lignes du script).

2026-12-15 — Run du brouillon de la PR #313 (https://github.com/MAJ-agency/skills/actions/runs/49637806868) : `bancs` en échec en 3 secondes, avec la ligne « brouillon : rien n'est vérifié ; la CI tourne à la sortie du brouillon » ; `perimetre`, `rapides`, `poses`, `references` et `documentation` sautés (0 s). Durée du run : 8 secondes.

2026-12-15 — Architecte : le sommet 4059994 de la PR #313 portait deux `bancs`, l'échec du run de brouillon et le succès du run de la sortie du brouillon ; le capitaine lit les deux (fait 10 corrigé). A-2 est remplacée par A-5 : plus de ligne `types:`, le dernier push se fait hors brouillon. Points 1, 3, 4, 5, « Preuves attendues » et « Livraison » mis à jour ; la PR, déjà hors brouillon, applique les points 3 et 4 de « Livraison ».

2026-12-15 — Run du brouillon après A-5, sommet `ff6f86f` (https://github.com/MAJ-agency/skills/actions/runs/49652625751) : `bancs` en échec avec la ligne « brouillon : rien n'est vérifié ; la CI tourne au premier push hors brouillon » ; `perimetre`, `rapides`, `poses`, `references` et `documentation` sautés.
