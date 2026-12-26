# Les gabarits de CI des projets : `test-db` selon le diff, rien après une fusion dans `develop`, la clé `ci` et `check:ci`

Status: needs-triage
Type: task
Modèle: opus — les deux CI, un script de CI sensible, le contrat de la chaîne et un gate nouveau.
Blocked by: 3
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/socle-chaine-de-production/references/chaine.json`, `skills/chaine/socle-chaine-de-production/references/ci/ci.yml`, `skills/chaine/socle-chaine-de-production/references/circleci/config.yml`, `skills/chaine/socle-chaine-de-production/references/scripts/ci/perimetre.mjs` et son test, `skills/chaine/socle-chaine-de-production/references/scripts/verify/` (`ci.mjs` nouveau, et son test), `skills/chaine/socle-chaine-de-production/references/admin.md`, `skills/chaine/socle-chaine-de-production/references/rules/perimetre-ci.md`, l'ADR gabarit `ci-sur-circleci`, `skills/chaine/socle-chaine-de-production/SKILL.md`, `skills/chaine/socle-chaine-de-production/scripts/changer-de-ci.mjs`, `scripts/pose-du-socle.mjs`, `scripts/references-posees.test.mjs`, `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`, `graphify-out/`

Spec : [`../strategie-de-ci.spec.md`](../strategie-de-ci.spec.md) (règles 4 à 10 ; A-4, A-9, A-10, A-14, A-15, A-20).

## Le besoin

Voir le fait 6 : `test-db` joue sur toute PR vers `develop`, la CI complète rejoue après chaque fusion dans `develop`, et les réglages n'ont pas d'endroit unique.

## Ce qui est à faire

1. **La clé `ci`** dans le gabarit `chaine.json`, avec la forme de A-14 et les valeurs de A-20. Le `$comment` du fichier la décrit. Un projet sans la clé reçoit les valeurs par défaut.
2. **`test-db` selon le diff.** Dans `perimetre.mjs`, une PR vers `develop` suit `jobs.json`, comme une PR vers un sujet. Avec `testDb` à `toujours`, elle joue `test-db` dans tous les cas. Vers `main`, tout joue. Un job sauté s'arrête vert, comme aujourd'hui : il reste exigé.
3. **Après une fusion dans `develop`.** Avec `rien`, un push sur `develop` ne lance aucun job, sous les deux CI. Un pipeline lancé à la main sur `develop` et le workflow planifié `mutation` tournent toujours. Avec `tout`, rien ne change. `main` garde sa CI complète à chaque push.
4. **`check:ci`** (`node scripts/verify/ci.mjs`), étape de `check.mjs`. Il refuse, avec un message qui nomme le réglage :
   - une valeur hors de A-20 ;
   - une valeur différente du défaut sans entrée dans `ecarts`, ou une entrée qui cite une ADR absente de `docs/adr/` ;
   - une CI ou un hook pre-push qui ne font pas ce que dit la clé : la commande du pre-push, les jobs joués en brouillon, le lancement sur `develop`, et le nombre de machines (`parallelism` ou matrice).

   Le gabarit ne fournit pas de découpage de `qualite` : un projet qui passe `machines` au-dessus de 1 l'écrit dans sa CI. Un job absent de la CI du projet, comme `parcours`, n'est pas vérifié. Dans `scripts/chemins-documentation.json`, le contrôle déclare `"lit": ["docs/adr/"]`.
5. **`admin.md`.**
   - `develop` exige une branche à jour. La case dit que `apresFusionDevelop: "rien"` en dépend.
   - `main` et `staging` gardent leurs checks exigés, sans « Require branches to be up to date before merging » (A-4).
   - Une case nouvelle : la production ne déploie qu'un commit de `main` dont la CI est verte (règle 6), avec l'endroit du réglage chez l'hébergeur.
   - Une case nouvelle : Aikido est actif sur le dépôt (A-9).
6. **Les textes** : l'ADR gabarit `ci-sur-circleci`, `perimetre-ci.md` et la table d'équivalence des deux CI disent le nouveau comportement. `changer-de-ci.mjs` garde la clé et ses écarts.
7. **La version** : la mineure suivante de `main`, avec sa note. La note demande à un projet de vérifier la règle de `develop` avant de reposer la CI.

## Tests attendus

- `perimetre.test.mjs`, sous les deux CI : vers `develop`, un diff sans API saute `test-db`, un diff d'API le joue, un diff illisible le joue ; `toujours` le joue ; vers `main`, tout joue.
- Le banc de `check:ci` : un cas vert par CI, puis chaque refus du point 4.
- `references-posees.test.mjs` : un projet posé passe `check:ci`, sous chaque CI.
- Les gates `check:actions` et `check:circleci` acceptent les deux gabarits.

## Hors périmètre

- Le formulaire : ticket [5](5-formulaire-a-la-pose.issue.md).
- La repose dans les projets existants.

## Comments
