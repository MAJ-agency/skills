# Les gabarits de CI des projets : `test-db` selon le diff, rien après une fusion dans `develop`, la clé `ci` et `check:ci`

Status: Fait — PR #377
Type: task
Modèle: opus — les deux CI, un script de CI sensible, le contrat de la chaîne et un gate nouveau.
Blocked by: 3
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/socle-chaine-de-production/references/chaine.json`, `skills/chaine/socle-chaine-de-production/references/ci/ci.yml`, `skills/chaine/socle-chaine-de-production/references/circleci/config.yml`, `skills/chaine/socle-chaine-de-production/references/scripts/ci/perimetre.mjs` et son test, `skills/chaine/socle-chaine-de-production/references/scripts/verify/` (`ci.mjs` nouveau, et son test), `skills/monorepo/socle-monorepo/references/husky/pre-push`, `scripts/check-doc-seule.test.mjs`, `scripts/depot.test.mjs`, `skills/chaine/socle-chaine-de-production/references/admin.md`, `skills/chaine/socle-chaine-de-production/references/rules/perimetre-ci.md`, l'ADR gabarit `ci-sur-circleci`, `skills/chaine/socle-chaine-de-production/SKILL.md`, `skills/chaine/socle-chaine-de-production/scripts/changer-de-ci.mjs`, `scripts/pose-du-socle.mjs`, `scripts/references-posees.test.mjs`, `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`, `graphify-out/`

Spec : [`../strategie-de-ci.spec.md`](../strategie-de-ci.spec.md) (règles 4 à 10 ; A-4, A-9, A-10, A-14, A-15, A-20).

## Le besoin

Voir le fait 6 : `test-db` joue sur toute PR vers `develop`, la CI complète rejoue après chaque fusion dans `develop`, et les réglages n'ont pas d'endroit unique.

## Ce qui est à faire

1. **La clé `ci`** dans le gabarit `chaine.json`, avec la forme de A-14 et les valeurs de A-20. Le `$comment` du fichier la décrit. Un projet sans la clé, ou sans l'un de ses réglages, reçoit la valeur par défaut. Qui applique chaque réglage :
   - `perimetre.mjs` lit `testDb` et `brouillon` à l'exécution ;
   - le hook pre-push lit `prePush` à l'exécution. Avec `qualite+test-db`, il joue `test-db` dans les mêmes cas qu'une PR vers `develop` : selon `jobs.json` et `testDb`, jamais pour de la documentation seule ;
   - `machines` et `apresFusionDevelop` s'écrivent dans le fichier de CI, qui ne peut pas lire la clé avant de démarrer : `check:ci` vérifie qu'ils disent la même chose.
2. **`test-db` selon le diff.** Dans `perimetre.mjs`, une PR vers `develop` suit `jobs.json`, comme une PR vers un sujet. Avec `testDb` à `toujours`, `test-db` joue sur toute PR hors brouillon, sous-PR de sujet comprise. Vers `main` ou `staging`, tout joue. Une PR de documentation seule saute toujours `test-db`, comme aujourd'hui. Les deux CI et `perimetre.mjs` reconnaissent `staging` comme `main` ; un projet sans `staging` n'y voit aucun changement. Un job inscrit dans `brouillon` joue en brouillon dans les mêmes cas qu'il jouerait hors brouillon : `test-db` y suit `testDb`, `jobs.json` et le saut de la documentation seule. Un job sauté s'arrête vert, comme aujourd'hui : il reste exigé.
3. **Après une fusion dans `develop`.** Avec `rien`, un push sur `develop` ne lance aucun job, sous les deux CI. Le workflow planifié `mutation` tourne toujours. Sous CircleCI, un pipeline lancé à la main sur `develop` aussi ; GitHub Actions n'a pas ce lancement aujourd'hui, et ce ticket n'en ajoute pas. Avec `tout`, la CI est celle d'aujourd'hui. `main` et `staging` ont la CI complète à chaque push.
4. **`check:ci`** (`node scripts/verify/ci.mjs`), étape de `check.mjs`. Il refuse, avec un message qui nomme le réglage :
   - une valeur hors de A-20, ou dans `brouillon` un nom qui n'est pas un job de la CI du projet ; `perimetre`, qui joue déjà sur un brouillon, est refusé aussi ;
   - une valeur différente du défaut sans entrée dans `ecarts`, ou une entrée qui cite une ADR absente de `docs/adr/` ;
   - une CI ou un hook pre-push qui ne font pas ce que dit la clé : un hook qui ne lit pas `prePush`, une CI dont les jobs ne passent pas par `perimetre.mjs` pour les jobs joués en brouillon, le lancement sur `develop`, et le nombre de machines (`parallelism` ou matrice).

   Le gabarit ne fournit pas de découpage de `qualite` : un projet qui passe `machines` au-dessus de 1 l'écrit dans sa CI. C'est la règle 9 appliquée après une mesure, celle du skill `analyse-ci`. Dans `machines`, un job absent de la CI du projet, comme `parcours`, n'est pas comparé à la CI ; sa valeur et son écart restent vérifiés. Dans `scripts/chemins-documentation.json`, le contrôle déclare `"lit": ["docs/adr/"]`.
5. **`admin.md`.**
   - `develop` exige une branche à jour. La case dit que `apresFusionDevelop: "rien"` en dépend.
   - `main` et `staging` gardent leurs checks exigés, sans « Require branches to be up to date before merging » (A-4).
   - Une case nouvelle : la production ne déploie qu'un commit de `main` dont la CI est verte (règle 6), avec l'endroit du réglage chez l'hébergeur.
   - Une case nouvelle : Aikido est actif sur le dépôt (A-9).
6. **Les textes** : l'ADR gabarit `ci-sur-circleci`, `perimetre-ci.md` et la table d'équivalence des deux CI disent le nouveau comportement. `changer-de-ci.mjs` garde la clé et ses écarts. Il écrit les déclencheurs de la nouvelle CI d'après `apresFusionDevelop`. Pour un job dont `machines` dépasse 1, il signale le découpage à reporter à la main, et `check:ci` refuse tant qu'il manque.
7. **La version** : la mineure suivante de `main`, avec sa note. La note demande à un projet de vérifier la règle de `develop` avant de reposer la CI.

## Tests attendus

- `perimetre.test.mjs`, sous les deux CI : vers `develop`, un diff sans API saute `test-db`, un diff d'API le joue, un diff illisible le joue ; `toujours` le joue, vers `develop` et vers un sujet ; la documentation seule le saute, `toujours` compris ; vers `main` et `staging`, tout joue. En brouillon, un job de `brouillon` joue et les autres s'arrêtent verts. Une clé absente ou partielle donne les valeurs par défaut.
- `scripts/depot.test.mjs`, sur les déclencheurs des deux gabarits : une PR vers `develop`, `main`, `staging` et un sujet lance la CI ; avec `rien`, un push sur `develop` ne lance rien, un push sur `main` ou `staging` lance tout, `mutation` reste planifié, et un pipeline CircleCI lancé à la main sur `develop` tourne. Avec `tout`, un push sur `develop` lance tout.
- `scripts/check-doc-seule.test.mjs`, sur le hook pre-push : chaque valeur de `prePush`, la clé absente et la clé partielle ; avec `qualite+test-db`, un diff d'API joue `test-db`, un diff sans API et un diff de documentation seule le sautent.
- Le banc de `check:ci` : un cas vert par CI, un cas vert sans la clé, un avec une clé partielle, un avec `parcours` dans la clé et absent de la CI, puis chaque refus du point 4.
- `check.mjs` joue `check:ci` ; sur un diff de documentation seule, il le joue si le diff touche `docs/adr/` et le saute sinon (`scripts/check-doc-seule.test.mjs`).
- `changer-de-ci.test.mjs` : la clé `ci` et ses écarts sont intacts après un changement de CI, dans les deux sens ; avec `tout`, la nouvelle CI passe `check:ci` ; un `machines` au-dessus de 1 est signalé.
- `references-posees.test.mjs` : un projet posé passe `check:ci`, sous chaque CI.
- Les gates `check:actions` et `check:circleci` acceptent les deux gabarits.

## Hors périmètre

- Le formulaire : ticket [5](5-formulaire-a-la-pose.issue.md).
- La repose dans les projets existants.

## Comments

2026-12-26 — Relu seul avant le code, deux passages par deux agents neufs : chaque bloquant est corrigé dans le ticket, chaque doute y a sa réponse. Les corrections du second passage n'ont pas été relues — maj-skills:axe-de-relecture, Sonnet

2026-12-26 — Choix faits en codant, là où le ticket ne tranchait pas :

- **Couverture du diff** (décision `A-24` de l'architecte, 2026-12-26). Elle jouait dans `test-db` seul : une PR vers `develop` sans API l'aurait perdue avant la fusion. Elle joue alors dans `qualite`, sans base, et `check:ci` refuse une CI où elle manque. Raison : la règle 7 ne saute un job que si le diff ne peut pas le faire échouer, et un fichier web ou mobile sans test fait échouer la couverture. Vérifié dans `coverage-diff.mjs` : seul un paquet qui a `vitest.db.config.ts` demande une base.
- **PR de `develop` vers `main` sous CircleCI.** Un push sur `develop` ne publie plus ses contrôles exigés. Sa sortie du brouillon lance le pipeline : `admin.md` demande de l'ouvrir en brouillon.
- **`brouillon` sous CircleCI.** `pret` reste faux dans le périmètre, qui donne la liste des jobs ; la commande `sauter-si` y cherche le job courant. Une CI non reposée ne joue donc rien en brouillon, et `check:ci` le dit.
- **Une valeur de `testDb` que le périmètre ne connaît pas** vaut `toujours` : elle fait jouer plus, et `check:ci` la refuse.
- **`check:ci` refuse aussi** un réglage inconnu, une matrice calculée et un `when:` qu'il ne sait pas lire. Un job que `machines` ne nomme pas vaut 1.
- **Le hook joue `test:db` par `pnpm --recursive --if-present`** : le gabarit du hook n'a pas de placeholder, et un projet sans API n'échoue pas.
- **`changer-de-ci.mjs` n'a pas été essayé sur une copie d'un dépôt réel** : la session n'a accès qu'à ce dépôt. Ses bancs jouent les deux poses jouets, dans les deux sens.
- **Fichiers touchés hors de la liste** : `CONTENU.md` et `jobs.json` du socle de la chaîne, `socle-tests` et la fiche `tests.md` (`A-24`), la règle 3, A-21 et A-27 de `socles-ci-circleci`, `CONTEXT.md` (deux entrées), la méthode `pare-feu-ci.md` (le réglage `ci.prePush`) `scripts/bascule.test.mjs`, qui compte les clés du contrat, et `scripts/preuve-suffisante-socle-tests.test.mjs`.
