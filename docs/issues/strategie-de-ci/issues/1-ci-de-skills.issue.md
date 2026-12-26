# La CI de `skills` : brouillon vert, sortie du brouillon par le capitaine, `poses` en deux parts

Status: needs-triage
Type: task
Modèle: opus — la procédure du capitaine et le contrôle exigé de `main`, où une erreur laisserait passer une PR non vérifiée.
Blocked by: aucun
Dépendances: aucune nouvelle
Fichiers chauds: `.github/workflows/ci.yml`, `scripts/bancs.mjs`, `scripts/bancs.test.mjs`, `scripts/poses.test.mjs`, `scripts/depot.test.mjs`, `skills/chaine/architecte/references/lancement.md` (« Procédure d'un dépôt sans la chaîne »), `skills/chaine/architecte/SKILL.md` (§ 7), `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`, `graphify-out/`

Spec : [`../strategie-de-ci.spec.md`](../strategie-de-ci.spec.md) (règles 1 à 5 et 9 ; A-1, A-2, A-3, A-8, A-19).

## Le besoin

Dans `skills`, la session sort elle-même sa PR du brouillon, puis pousse un dernier commit (fait 4). Une PR en retard sur `main` repart à sa session (fait 2). Le job `poses` fixe l'attente (fait 1).

## Ce qui est à faire

1. **`ci.yml`, le brouillon (A-1).**
   - `pull_request` déclare les quatre types de A-1.
   - Sur un brouillon, `bancs` sort vert. Il écrit : « brouillon : rien n'est vérifié ; la CI complète tourne à la sortie du brouillon ». Les autres jobs restent sautés. Une valeur inconnue de `draft` reste rouge.
   - Le commentaire de tête dit le nouveau comportement et cite la spec `strategie-de-ci`.
2. **`poses` en deux parts (A-8).**
   - `node scripts/bancs.mjs jouer poses --part <i>/2` joue une part. Le découpage par `--test-shard` ne convient pas : le groupe n'a qu'un fichier. `scripts/poses.test.mjs` choisit donc lui-même les bancs posés de sa part.
   - Sans `--part`, tout joue : `pnpm test` ne change pas.
   - Chaque banc posé est dans une seule part, et les deux parts ensemble portent tous les bancs. Le plancher de tests joués (`PLANCHER`) vaut pour chaque part.
   - Les deux parts ont des durées proches. La session écrit dans sa PR les durées mesurées.
   - Le job `poses` devient une matrice de deux parts, avec `fail-fast: false`. `bancs` lit son résultat comme aujourd'hui : une part rouge le rend rouge.
3. **La procédure du capitaine sans la chaîne (`lancement.md`).**
   - **Mise à jour.** Une PR en brouillon qui porte l'ordre et le label, et qui est en retard, est mise à jour par `gh api -X PUT repos/<dépôt>/pulls/<n>/update-branch -f expected_head_sha=<sommet lu>`. La règle de protection de la base décide (A-3). Elle se lit par `gh api repos/<dépôt>/rules/branches/<base>`, champ `strict_required_status_checks_policy`. La même mise à jour vaut pour une PR déjà sortie du brouillon et de nouveau en retard.
   - **Conflit.** Le capitaine renvoie la PR à sa session. Le renvoi « en retard » ne sert plus que dans ce cas.
   - **Sortie du brouillon.** Le capitaine la fait par les deux voies que nomme `fusionner/SKILL.md` (« Les brouillons validés »).
   - **Validité de l'ordre (A-2).** Le sommet fusionné est le sommet ordonné, ou ce sommet suivi des seuls commits de fusion de `main` que `update-branch` crée : deux parents, le second dans l'historique de `main`, et `web-flow` pour auteur du commit chez GitHub (`committer.login`). Tout autre commit annule l'ordre, et la PR est renvoyée.
   - **Contrôles.** Ils se lisent sur le sommet fusionné, et non sur le sommet ordonné. Tout check-run antérieur à la dernière sortie du brouillon est écarté (A-19). Un contrôle exigé sans check-run postérieur est en cours, jamais vert.
   - La phrase « Tu ne mets jamais une branche à jour toi-même » disparaît.
4. **`architecte/SKILL.md`, § 7.** Dans un dépôt sans la chaîne, l'architecte ouvre sa PR en brouillon et ne la sort plus. Il pose l'ordre et le label sur le brouillon.
5. **La version** : la mineure suivante de `main`, avec sa note.

## Tests attendus

- `scripts/depot.test.mjs` : les quatre types ; `bancs` vert sur un brouillon avec sa ligne ; `bancs` rouge sur une valeur inconnue de `draft`, et sur une part de `poses` rouge ou annulée.
- `scripts/bancs.test.mjs` : l'union des deux parts est la liste complète, sans doublon ; une part mal écrite (`3/2`, `0/2`, `a/2`) est refusée.
- Les bancs qui lisent `lancement.md` suivent le nouveau texte. Ils vérifient la mise à jour, la validité de l'ordre et les check-runs écartés.

## Vérification en service

La CI d'une PR lit le `ci.yml` de sa branche : la PR de ce ticket montre donc elle-même le brouillon vert, puis une CI complète à la sortie du brouillon. Le capitaine en service garde l'ancienne procédure jusqu'à la fusion : pour cette PR seulement, l'architecte la sort du brouillon. Il relance ensuite le capitaine avec le nouveau texte.

## Hors périmètre

- La documentation seule : ticket [2](2-documentation-seule-de-skills.issue.md).
- Les textes et les hooks posés dans les projets : ticket [3](3-regles-du-brouillon-et-des-prompts.issue.md).

## Comments
