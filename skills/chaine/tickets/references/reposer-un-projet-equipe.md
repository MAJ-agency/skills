# Reposer un projet déjà équipé

L'architecte du projet mène la repose dans une seule PR, sur un ticket dont la ligne `Sensibles:` est accordée. Les commandes se lancent depuis le projet. `<skill>` est le dossier du skill `tickets` dans le plugin, à défaut `~/.claude/plugins/marketplaces/maj/skills/chaine/tickets`. Les « six dossiers » sont `scripts/agent/`, `scripts/chaine/`, `scripts/ci/`, `scripts/docs/`, `scripts/github/` et `scripts/verify/`.

## Les neuf étapes

1. **Comparer, avant toute copie.** `node <skill>/scripts/comparer-copies.mjs` ne modifie rien. [`comparer-les-copies.md`](comparer-les-copies.md) explique chaque ligne. L'ordre compte : une repose efface une adaptation sans le dire.
2. **Relever les tests du projet.** Noter les tests que `check:bancs` joue et que le plugin n'a jamais posés, et chaque motif que le projet a ajouté à cette commande. Chercher aussi les tickets `Type: défaut` à `Fait` qui nomment un test du plugin :

   ```bash
   grep -rlE 'scripts/(agent|chaine|ci|docs|github|verify)/[^ ]*\.test\.mjs' docs --include='*.issue.md'
   ```

   Pour chacun, nommer un test du projet qui prouve la correction. Sinon, passer le ticket à `Type: task` et écrire sous `## Comments` que le plugin joue ce test.
3. **Trancher chaque copie différente** : proposer le changement au plugin, l'abandonner, ou le conserver.
   - Un script conservé se déclare maintenant sous `adaptes` de `.claude/scripts-poses.json`, avec ses tests et les aides qu'ils utilisent (`SKILL.md`, « Le relevé des scripts posés »). La commande de l'étape 6 lit cette déclaration. Sans relevé, créer le fichier avec la seule clé `adaptes`.
   - Un projet qui a activé sa base locale écrit : `"scripts/agent/demarrage.mjs": { "raison": "La base locale est activée.", "tests": ["scripts/agent/regles.test.mjs"] }`.
   - Un test du plugin conservé sans script adapté change de nom, et ses aides aussi. Ce sont alors des fichiers du projet, que Prettier et ESLint lisent : les mettre en forme et corriger ce qu'ESLint signale.
4. **Vérifier le contrat.** `cheminsSensibles` de `.claude/chaine.json` couvre `.claude/**` et `scripts/docs/poses-du-plugin.mjs`. `.gitignore` porte la ligne `!.claude/scripts-poses.json`.
5. **Reposer les scripts**, sauf ceux qui sont déclarés, par l'étape de pose de chaque skill.
   - Aucun test n'est reposé, sauf les tests déclarés et leurs aides. Ceux-là prennent la version du plugin en même temps que les scripts. Si le projet les a modifiés, reporter son changement dans cette version. Un test resté à une ancienne version jugerait des scripts neufs et échouerait. Toute repose suivante fait de même.
   - Puis `node scripts/docs/poses-du-plugin.mjs` met à jour le bloc de `.prettierignore`.
6. **Retirer les tests et leurs aides** : `node <skill>/scripts/retirer-les-tests.mjs`. La commande supprime les fichiers identiques à une version publiée, et conserve ceux qu'une déclaration nomme. Au premier refus, elle ne supprime rien et nomme chaque fichier à trancher. Les trancher, puis la relancer.
7. **Changer les commandes.**
   - `check:bancs` sort de `package.json`, de `scripts/check.mjs` et de `scripts/chemins-documentation.json`. `check:tests-du-projet` y entre (`SKILL.md`, étape 1). Les motifs relevés à l'étape 2 deviennent ses arguments.
   - La CI est reposée. Un job du projet qui jouait `check:bancs` à part disparaît, ou joue la nouvelle commande sans `CHECK_BASE`.
   - Les phrases d'un `CLAUDE.md`, d'un `README.md` ou d'une fiche qui citent `check:bancs` ou un test retiré changent. Les fiches `tests.md`, `documentation-seule.md` et `perimetre-ci.md` reprennent celles des gabarits.
8. **Écrire le relevé** : `node <skill>/scripts/ecrire-scripts-poses.mjs`, puis jouer `pnpm check`.
9. **Comparer deux listes** : les tests que `pnpm check:tests-du-projet` annonce, et ceux des étapes 2 et 3. La seconde liste comprend les `*.test.mjs` déclarés, placés directement dans l'un des six dossiers. Le test d'un autre outil est joué par la commande de cet outil. Un nom manquant arrête la PR.

## Les PR déjà ouvertes

Une PR ouverte avant la repose, et qui change un script copié, échoue au contrôle une fois à jour avec `develop`. Son auteur déclare le changement ou le retire.
