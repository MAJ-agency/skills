# Reposer un projet déjà équipé

L'architecte du projet mène la repose dans une seule PR, sur un ticket dont la ligne `Sensibles:` est accordée. Les commandes se lancent depuis le projet. `<skill>` est le dossier du skill `tickets` dans le plugin, à défaut `~/.claude/plugins/marketplaces/maj/skills/chaine/tickets`. Les « six dossiers » sont `scripts/agent/`, `scripts/chaine/`, `scripts/ci/`, `scripts/docs/`, `scripts/github/` et `scripts/verify/`.

Un projet posé avant la 10.0.0 passe d'abord au paquet des preuves (`SKILL.md`, « Reposer un projet déjà posé »).

## Les neuf étapes

1. **Comparer, avant toute copie.** `node <skill>/scripts/comparer-copies.mjs` ne modifie rien. [`comparer-les-copies.md`](comparer-les-copies.md) explique chaque ligne. L'ordre compte : une repose efface une adaptation sans le dire.
2. **Relever les tests du projet.** Noter les tests que `check:bancs` joue et que le plugin n'a jamais posés, et chaque motif que le projet a ajouté à cette commande. Un motif sur les fichiers placés directement dans l'un des six dossiers ne se note pas : la nouvelle commande les trouve seule. Chercher aussi les tickets `Type: défaut` à `Fait` qui nomment un test du plugin :

   ```bash
   grep -rlE 'scripts/(agent|chaine|ci|docs|github|verify)/[^ ]*\.test\.mjs' docs --include='*.issue.md'
   ```

   Pour chacun, nommer un test du projet qui prouve la correction. Sinon, passer le ticket à `Type: task` et écrire sous `## Comments` que le plugin joue ce test.
3. **Trancher chaque copie différente** : proposer le changement au plugin, l'abandonner, ou le conserver.
   - Un script conservé se déclare maintenant sous `adaptes` de `.claude/scripts-poses.json`, avec ses tests et les aides qu'ils utilisent (`SKILL.md`, « Le relevé des scripts posés »). La commande de l'étape 6 lit cette déclaration. Sans relevé, créer le fichier avec la seule clé `adaptes`.
   - Un projet qui a activé sa base locale écrit : `"scripts/agent/demarrage.mjs": { "raison": "La base locale est activée.", "tests": ["scripts/agent/regles.test.mjs"] }`.
   - Un test du plugin conservé sans script adapté change de nom, et ses aides aussi. Ce sont alors des fichiers du projet, que Prettier et ESLint lisent : les mettre en forme et corriger ce qu'ESLint signale.
4. **Vérifier le contrat.** `cheminsSensibles` de `.claude/chaine.json` couvre `.claude/**` et `scripts/docs/poses-du-plugin.mjs`. `.gitignore` porte la ligne `!.claude/scripts-poses.json`. Reprendre le `$comment` de `.claude/chaine.json` du gabarit `references/chaine.json` du skill `socle-chaine-de-production` : il décrit le sens des clés, et ce texte change avec elles.
5. **Reposer les scripts** des six dossiers, sauf ceux qui sont déclarés, par l'étape de pose de chaque skill. Les autres fichiers que copient ces étapes (contrat, hooks, fiches, CI) ne se recopient pas : les notes de version et l'étape 7 disent ce qui y change.
   - **Lire les notes depuis la version de départ.** C'est la version du plugin que porte `.claude/scripts-poses.json`. Sans ce fichier, ou s'il a été créé à l'étape 3 avec la seule clé `adaptes`, lire toutes les notes depuis la pose de la chaîne. La date de cette pose est celle du commit qui a ajouté `.claude/chaine.json`. La version de départ est celle que le plugin portait à cette date, lue dans un clone complet du plugin, `<clone>` ([`comparer-les-copies.md`](comparer-les-copies.md), « Sans accès `gh` au dépôt du plugin ») :

     ```bash
     d=$(git log --diff-filter=A --format=%cI -- .claude/chaine.json | tail -n 1) && echo "$d"
     git -C <clone> show "$(git -C <clone> rev-list -1 --first-parent --before="$d" main):.claude-plugin/plugin.json" | grep '"version"'
     ```

     Dans le doute, partir d'une version plus ancienne : lire trop de notes ne coûte que du temps, en sauter laisse un fichier ancien.
   - **Garder les données du projet.** Ces fichiers JSON sont les siens, et la copie d'un dossier entier les effacerait : `scripts/chemins-documentation.json`, `scripts/ci/jobs.json`, `scripts/docs/index-generes.json`, `scripts/verify/glossaire-dette.json`, `scripts/verify/preuves-grille.json`, `scripts/verify/references-agent-dette.json`, `scripts/verify/references-agent-integrees.json` et `scripts/verify/tickets-dette.json`. Y ajouter seulement les entrées ou les clés du gabarit qui manquent. Une dette du gabarit est vide : rien à y prendre. Un fichier absent se copie du gabarit, s'il y est. Puis lire `git diff` sur ces fichiers : aucune ligne du projet n'est partie.
   - **Mettre à jour chaque script déclaré.** Le comparer à l'original actuel du plugin et y reporter ce que le plugin a changé, pour que seule l'adaptation du projet les distingue. Le faire avant l'étape 8 : à la première écriture, le relevé prend l'original actuel pour point de départ, et un changement oublié ne serait plus jamais signalé.
   - Aucun test n'est reposé, sauf les tests déclarés et leurs aides. Ceux-là prennent la version du plugin en même temps que les scripts. Si le projet les a modifiés, reporter son changement dans cette version. Un test resté à une ancienne version jugerait des scripts neufs et échouerait. Toute repose suivante fait de même.
   - Puis `node scripts/docs/poses-du-plugin.mjs` met à jour le bloc de `.prettierignore`.
6. **Retirer les tests et leurs aides** : `node <skill>/scripts/retirer-les-tests.mjs`. La commande supprime les fichiers identiques à une version publiée, et conserve ceux qu'une déclaration nomme. Elle supprime de même les anciens scripts que le plugin ne pose plus. Noter ceux que sa sortie nomme (`supprimé : …`, sans `.test.mjs`) : l'étape 7 retire leurs appels. Au premier refus, elle ne supprime rien et nomme chaque fichier à trancher. Les trancher, puis la relancer. Sans accès `gh` au dépôt du plugin, [`comparer-les-copies.md`](comparer-les-copies.md), « Sans accès `gh` au dépôt du plugin », donne le moyen de lire le texte d'une version.
7. **Changer les commandes.**
   - `check:bancs` sort de `package.json`, de `scripts/check.mjs` et de `scripts/chemins-documentation.json`. `check:tests-du-projet` y entre (`SKILL.md`, étape 1). Les motifs relevés à l'étape 2 deviennent ses arguments, s'ils trouvent encore un fichier : sinon la commande sort en 2.
   - Compléter la clé `lit` de `check:tests-du-projet` quand un test du projet lit de la documentation (`SKILL.md`, étape 1). Sinon, une PR de documentation seule saute ce test.
   - Chaque ancien script noté à l'étape 6 perd ses appels. `git grep -n <nom du fichier>` les montre : `package.json`, `scripts/check.mjs`, `scripts/chemins-documentation.json`, `gatesRapides` de `.claude/chaine.json`, `.husky/`, la CI. La note de version qui l'a retiré dit ce qui le remplace.
   - La CI est reposée d'après le gabarit, sans perdre ce que le projet y a mis. Garder les morceaux insérés avant les marqueurs `# socle-tests:` (skill `socle-tests`), le découpage de chaque job de `ci.machines`, les valeurs du projet à la place des marques du gabarit, et chaque job, étape, variable ou déclencheur que le projet a ajouté ou changé. Puis comparer les jobs avant et après, `<ci>` étant `.github/workflows/ci.yml` ou `.circleci/config.yml` :

     ```bash
     jobs() { awk '/^[^ #]/ { j = /^jobs:/ } j && /^  [A-Za-z0-9_-]+:/ { print $1 }' | sort; }
     diff <(git show origin/develop:<ci> | jobs) <(jobs < <ci>)
     ```

     Aucune ligne `<` : aucun job n'a disparu, sauf un job de `check:bancs`. Lire aussi `git diff origin/develop -- <ci>`, et expliquer dans la PR chaque ligne retirée ; sous CircleCI, la liste des jobs de chaque workflow en fait partie. `pnpm check:ci` refuse un découpage perdu.
   - Un job du projet qui jouait `check:bancs` à part disparaît, ou joue la nouvelle commande sans `CHECK_BASE`.
   - Les phrases d'un `CLAUDE.md`, d'un `README.md` ou d'une fiche qui citent `check:bancs` ou un test retiré changent. Les fiches `tests.md`, `documentation-seule.md` et `perimetre-ci.md` reprennent le texte des gabarits, en gardant ce que le projet y a écrit.
8. **Écrire le relevé** : `node <skill>/scripts/ecrire-scripts-poses.mjs`. Si elle dit qu'un script est adapté et que l'original du plugin a changé, suivre ce message, puis la relancer, jusqu'à ce qu'il disparaisse. Puis jouer `git add -A`, et ensuite `pnpm check`. Sans `git add -A`, `tickets.mjs` liste encore, par `git ls-files`, les fichiers supprimés à l'étape 6, et s'arrête sur `ENOENT`.
9. **Comparer deux listes** : les tests que `pnpm check:tests-du-projet` annonce, et ceux des étapes 2 et 3. La seconde liste comprend les `*.test.mjs` déclarés, placés directement dans l'un des six dossiers. Le test d'un autre outil est joué par la commande de cet outil. Un nom manquant arrête la PR.

## La revue de la repose

Donner aux relecteurs la sortie de `git diff -D origin/develop...HEAD`, qui réduit un fichier supprimé à son en-tête, avec la liste des fichiers supprimés :

```bash
git diff -D origin/develop...HEAD
git diff --name-only --diff-filter=D origin/develop...HEAD
```

## Les PR déjà ouvertes

Une PR ouverte avant la repose, et qui change un script copié, échoue au contrôle une fois à jour avec `develop`. Son auteur déclare le changement ou le retire.
