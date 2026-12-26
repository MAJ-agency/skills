# La CI de `skills` : brouillon vert, sortie du brouillon par le capitaine, `poses` en deux parts

Status: Fait — PR #371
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
   - `node scripts/bancs.mjs jouer poses --part <i>/2` joue une part. Le découpage par `--test-shard` ne convient pas : le groupe n'a qu'un fichier. `scripts/poses.test.mjs` choisit donc lui-même ses travaux.
   - L'unité répartie est le travail que rend `travaux` (`scripts/tranches.mjs`) : une tranche de noms, ou un banc joué entier. Un même banc peut donc se partager entre les deux parts. La répartition est fixe pour une liste donnée : chaque travail, du plus lourd au plus léger, va à la part la moins chargée.
   - Sans `--part`, tout joue : `pnpm test` ne change pas.
   - Chaque travail est dans une seule part, et les deux parts ensemble portent tous les travaux. Chaque part prouve que ses propres tests ont tourné une fois. Le plancher est `PLANCHER` sans `--part`, et la moitié pour une part.
   - Les tests de la fin du fichier, sur les déclarations des étapes posées, tournent dans la part 1.
   - La PR donne la durée mesurée de chaque part. Aucune borne n'est exigée.
   - Le job `poses` devient une matrice de deux parts, avec `fail-fast: false`. `bancs` lit son résultat comme aujourd'hui : une part rouge le rend rouge.
3. **La procédure du capitaine sans la chaîne (`lancement.md`).**
   - **Exigence d'une branche à jour (A-3).** Elle se lit par `gh api repos/<dépôt>/rules/branches/<base>` : le champ `strict_required_status_checks_policy` d'une règle `required_status_checks`. Sans cette règle ou avec `false`, le capitaine lit `gh api repos/<dépôt>/branches/<base>`, champ `protection.enabled`. `false` : la branche à jour n'est pas exigée, et il n'y a pas de mise à jour. `true` : une protection classique existe, dont le détail est réservé à un administrateur ; elle vaut « exigée ». Une lecture en échec vaut aussi « exigée ».
   - **Retard.** Il se lit par `gh api repos/<dépôt>/compare/<base>...<sommet>`, champ `behind_by`, et non par `mergeable_state`, qui ne le dit pas sur un brouillon.
   - **Mise à jour.** Une PR qui porte l'ordre et le label, en brouillon ou non, et qui est en retard sur une base qui l'exige, est mise à jour par `gh api -X PUT repos/<dépôt>/pulls/<n>/update-branch -f expected_head_sha=<sommet lu>`. Le capitaine relit ensuite le sommet, vérifie que son premier parent est le sommet lu et que le second est dans l'historique de la base, puis écrit le commentaire `mise à jour du capitaine : <ancien sha> → <nouveau sha>`, les deux sha complets. Ce commentaire suit les règles d'un ordre : corps exact, pied de page automatique toléré, `author_association` de confiance, jamais édité. Il n'est ni un ordre ni un renvoi.
   - **Conflit.** GitHub refuse la mise à jour (422) et `mergeable_state` vaut `dirty`. Tout autre refus laisse la PR au réveil suivant, sans renvoi. Au conflit, le capitaine renvoie la PR par le renvoi « motif le conflit » qui existe déjà, compté dans le plafond de trois. Le renvoi « en retard » disparaît, avec ses exceptions de plafond.
   - **Sortie du brouillon.** Le capitaine la fait après la mise à jour, par les deux voies que nomme `fusionner/SKILL.md` (« Les brouillons validés »).
   - **Validité de l'ordre (A-2).** Le sommet fusionné est le sommet ordonné, ou le bout d'une chaîne de commentaires de mise à jour du capitaine, non édités, qui part de lui. Une contre-relecture se juge sur le sommet ordonné : une fusion de `main` faite par le capitaine ne l'annule pas. Tout autre commit annule l'ordre, et la PR est renvoyée comme aujourd'hui pour un sommet qui a bougé.
   - **Contrôles (A-19).** Ils se lisent sur le sommet fusionné. Un `bancs` ne compte que si le `perimetre` du même run (même `check_suite.id`) existe et n'est pas `skipped`. Parmi ceux-là, le plus grand `id` décide. Aucun : `bancs` est en cours. Les autres check-runs, CodeQL et Aikido compris, se lisent comme aujourd'hui : ils vérifient aussi un brouillon.
   - La phrase « Tu ne mets jamais une branche à jour toi-même » disparaît.
4. **`architecte/SKILL.md`, § 7.** Dans un dépôt sans la chaîne, l'architecte ouvre sa PR en brouillon et ne la sort plus. Il pose l'ordre et le label sur le brouillon.
5. **La version** : la mineure suivante de `main`, avec sa note.

## Tests attendus

- `scripts/depot.test.mjs` : les quatre types ; `bancs` vert sur un brouillon avec sa ligne ; `bancs` rouge sur une valeur inconnue de `draft`, et sur une part de `poses` rouge ou annulée.
- `scripts/bancs.test.mjs` : l'union des deux parts est la liste complète, sans doublon ; sur une liste de poids connus, chaque travail va à la part attendue, et deux appels rendent la même répartition ; une part mal écrite (`3/2`, `0/2`, `a/2`) est refusée.
- `scripts/bancs.test.mjs`, encore : sans `--part`, la liste est complète et le plancher entier ; avec une part, le plancher est la moitié. Une part dont un test n'a pas tourné, ou a tourné deux fois, est rouge. Les tests sur les déclarations des étapes posées tournent dans la part 1 et sont sautés dans la part 2.
- `scripts/depot.test.mjs`, encore : le job `poses` est une matrice de deux parts, avec `fail-fast: false`, et chacune joue `--part <i>/2`.
- Un banc de texte sur `lancement.md` : l'exigence et ses réponses, le retard, la mise à jour et son commentaire, le conflit et les autres refus, la contre-relecture jugée sur le sommet ordonné, la sortie du brouillon par ses deux voies, la validité de l'ordre, le `bancs` écarté. Il vérifie que « en retard » n'est plus un motif de renvoi.
- Un banc de texte sur `architecte/SKILL.md`, § 7 : la PR s'ouvre en brouillon, et porte l'ordre et le label sans en sortir.
- La procédure elle-même n'a pas de test automatique : un agent la lit et l'exécute. La vérification en service la prouve.

## Vérification en service

La PR de ce ticket suit encore l'ancienne règle (`circuit-des-brouillons`, A-5), en vigueur jusqu'à sa fusion : sa session la sort du brouillon. Elle montre déjà le `bancs` vert du brouillon, puis la CI complète, car la CI d'une PR lit le `ci.yml` de sa branche.

Après la fusion, l'architecte relance le capitaine avec le nouveau texte. La première PR suivante prouve la procédure : mise à jour si elle est en retard, sortie du brouillon par le capitaine, une seule CI complète, fusion. L'architecte écrit le résultat sous `## Comments`.

## Hors périmètre

- La documentation seule : ticket [2](2-documentation-seule-de-skills.issue.md).
- Les textes et les hooks posés dans les projets : ticket [3](3-regles-du-brouillon-et-des-prompts.issue.md).

## Comments

2026-12-26 — Relu seul avant le code, deux passages par deux agents neufs : chaque bloquant est corrigé dans le ticket, chaque doute y a sa réponse. Les corrections du second passage n'ont pas été relues — maj-skills:axe-de-relecture, Sonnet

2026-12-26 — Livré par la PR #371. Choix que le ticket ne tranchait pas :

- **Part de `poses`.** `bancs.mjs` transmet la part à `scripts/poses.test.mjs` par la variable `POSES_PART`, et la retire quand `--part` est absent. `--part` est refusé hors de `poses`. À charge égale, un travail va à la première part. La répartition et le choix d'une part sont dans `scripts/tranches.mjs`.
- **Sauts admis.** Un saut admis (`scripts/sautes-admis.mjs`) ne se juge que dans la part dont un travail joue ce test. Sinon, l'autre part serait rouge.
- **Lecture de `behind_by` en échec.** Le capitaine laisse la PR au réveil suivant.
- **Mise à jour sans commentaire.** Si le capitaine s'arrête entre la mise à jour et son commentaire, le réveil suivant renvoie la PR pour un sommet qui a bougé : rien ne prouve alors que le commit vient de lui.
- **Refus de la sortie du brouillon.** Le capitaine l'écrit à l'administrateur dans son compte rendu, comme le veut A-12.
- **Anciens renvois « en retard ».** Leur exception de plafond a disparu : ceux qu'une PR ouverte porte déjà comptent parmi les trois.
- **Durées de `poses`, mesurées en local** (quatre cœurs, les parts jouées l'une après l'autre) : 693 s en un seul bloc, 405 s pour la part 1 et 386 s pour la part 2, 71 travaux chacune. Le bloc unique tournait en même temps que d'autres bancs : sa durée est un peu surestimée.

2026-12-26 — Vérification en service, sur MAJ-agency/skills#374, première PR passée par le nouveau circuit (relevé de l'architecte) :

- **Brouillon.** À 15 h 49 UTC, `bancs` est vert en sept secondes, et `perimetre`, `documentation`, `rapides`, `references` et `poses` sont sautés.
- **Ordre et label** posés sur le brouillon à 16 h 24. Le capitaine sort la PR du brouillon à 16 h 34. La branche était déjà à jour avec `main` : la mise à jour par le capitaine reste à constater sur une autre PR.
- **Une seule CI complète**, de 16 h 34 à 16 h 44, puis la fusion à 16 h 47.
- **Durée : 627 s**, soit celle du fait 1. `poses` ne fixe plus l'attente (402 s et 392 s), mais `rapides` dure 617 s et 424 s. Sur la CI de MAJ-agency/skills#371, le même jour, `rapides` durait 351 s et 456 s, pour un run de 494 s. Entre les deux, un banc ajouté a changé la répartition des fichiers entre les deux parts. Suite : ticket [8](8-rapides-repartis-selon-leur-duree.issue.md).
