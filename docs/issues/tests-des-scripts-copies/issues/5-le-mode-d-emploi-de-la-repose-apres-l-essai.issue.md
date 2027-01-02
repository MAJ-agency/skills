# Le mode d'emploi de la repose, corrigé après l'essai

Status: Fait — PR #438
Type: task
Modèle: sonnet — du texte à corriger dans cinq fichiers, chaque correction décidée ici.
Blocked by: 4
Dépendances: aucune
Fichiers chauds: `skills/chaine/tickets/references/reposer-un-projet-equipe.md`, `skills/chaine/tickets/references/comparer-les-copies.md`, `skills/monorepo/socle-monorepo/references/methode/decisions.md`, `skills/monorepo/socle-monorepo/references/sources/README.md`, `skills/monorepo/socle-monorepo/references/adr/ADR_ALL_ARC-4-langue-des-identifiants-de-code.md`, `scripts/depot.test.mjs`, `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`, `skills/chaine/tickets/scripts/empreintes.json`

Spec : [`../tests-des-scripts-copies.spec.md`](../tests-des-scripts-copies.spec.md), « Un projet déjà équipé ».

## Le besoin

L'essai ([ticket 4](4-l-essai-sur-le-depot-d-essai.issue.md)) a suivi à la lettre `reposer-un-projet-equipe.md`. Quatre étapes sont incomplètes, et deux conseils manquent. Les corriger avant la mise à niveau d'un autre projet (`Q-1`).

## Décisions

1. **Étape 8 : `git add -A` avant `pnpm check`.** Sans lui, `tickets.mjs` liste par `git ls-files` les fichiers supprimés à l'étape 6, puis s'arrête sur `ENOENT`. L'étape le dit, avec sa raison en une phrase. Écarté : changer le script, pour un cas que seule une repose rencontre.
2. **Étape 5 : la version de départ.** Avec un relevé `.claude/scripts-poses.json` qui porte une version du plugin, celle-là. Sans lui, ou avec un fichier créé à l'étape 3 pour la seule clé `adaptes`, lire toutes les notes depuis la pose de la chaîne : la date est celle du commit qui a ajouté `.claude/chaine.json`, et la version, celle de `.claude-plugin/plugin.json` du plugin à cette date, lue dans le clone de la décision 4. En lire trop ne coûte que du temps ; en sauter laisse un fichier ancien. Écarté : la version que nomme `comparer-copies.mjs`, qui est la plus haute qui porte ce contenu.
3. **Étape 4 : `$comment` de `.claude/chaine.json`** se reprend du gabarit de `socle-chaine-de-production`. Raison : il décrit le sens des clés, et ce texte change avec elles.
4. **`comparer-les-copies.md` : sans accès `gh` au dépôt du plugin.** Le dépôt est public : un clone complet dans un dossier temporaire, hors du projet (`git clone --bare`, sans `--filter` ni `--depth`), puis `git cat-file blob <objet>` à la place de l'appel `gh api`. Le clone installé du plugin ne suffit pas : il est superficiel. Un clone `--filter=blob:none` non plus : essayé le 2027-01-02, GitHub refuse l'objet demandé seul. Le clone complet a pris 2 secondes, 16 Mo. Si le clone est refusé aussi, la session demande le texte à l'architecte ; elle ne tranche pas le fichier sans l'avoir lu. L'étape 6 renvoie à cette section.
5. **Étape 7 : la déclaration de `check:tests-du-projet`.** Rappeler de compléter `lit` quand un test du projet lit de la documentation, en renvoyant à l'étape 1 de `SKILL.md`. À l'essai, un test qui lisait `GLOSSARY.md` était sauté sur une PR de documentation seule.
6. **La revue d'une repose**, après l'étape 9 : donner aux relecteurs `git diff -D origin/develop...HEAD`, qui réduit un fichier supprimé à son en-tête, avec la liste des fichiers supprimés. Le diff entier faisait 37 046 lignes à l'essai, celui-là 3 501.
7. **L'ancienne nomenclature.** `<TRI>-<N>` devient `ADR_<CTX>_<TRI>-<n>` dans `decisions.md` (lignes 38 et 40), `<TYPE>_<CTX>_<TRI>-<n>-<slug>.md` dans `sources/README.md` (ligne 9), et `RULE_<CTX>_<TRI>-<n>` dans l'ADR sur la langue (ligne 22) ; `scripts/depot.test.mjs` exige cette dernière phrase mot pour mot et change avec elle. Écarté : un ticket à part, pour quatre lignes de la même montée de version.

Version : correctif du plugin, avec sa note.

## Surfaces

- `git diff` des deux modes d'emploi, collé sous `## Comments` avec, pour chaque décision de 1 à 6, la ligne qui la porte et son étape : 1 à l'étape 8, 2 à l'étape 5, 3 à l'étape 4, 4 dans `comparer-les-copies.md` avec le renvoi de l'étape 6, 5 à l'étape 7, 6 après l'étape 9.
- Les commandes de la décision 2, jouées dans ce dépôt ou un dépôt jouet, rendent une date puis une version ; sorties collées.
- `git grep -nE '<TRI>-<N>' skills/monorepo/socle-monorepo/references` : aucune ligne.
- La commande de la décision 4, jouée dans un dépôt jouet avec un `<objet>` pris dans `empreintes.json` : sa sortie est collée sous `## Comments`, ou le refus du clone.
- `git diff -D` sur une suppression, dans un dépôt jouet : l'en-tête seul.
- `pnpm test` : aucun échec. `node scripts/verify/documentation.mjs` : vert.

## Comments

- 2027-01-02 — Relecture du ticket seul, deux passages : trois bloquants au premier (un fichier chaud, la version de départ, les surfaces), corrigés ; prêt au second.
- 2027-01-02 — **Livré**, MAJ-agency/skills#438, plugin 11.2.1 (11.1.1 avant la fusion de `main`). Les preuves des surfaces :

  | Décision | Fichier et ligne | Étape |
  | --- | --- | --- |
  | 1 | `reposer-un-projet-equipe.md`, ligne 50 | 8 |
  | 2 | `reposer-un-projet-equipe.md`, lignes 23 à 31 | 5 |
  | 3 | `reposer-un-projet-equipe.md`, ligne 21 | 4 |
  | 4 | `comparer-les-copies.md`, ligne 22 et suivantes ; renvoi dans `reposer-un-projet-equipe.md`, ligne 35 | 6 |
  | 5 | `reposer-un-projet-equipe.md`, ligne 38 | 7 |
  | 6 | `reposer-un-projet-equipe.md`, lignes 53 à 60 | après 9 |

  Les commandes de la décision 2, dans un dépôt jouet dont le commit qui ajoute `.claude/chaine.json` est daté du 2026-12-20 :

  ```
  2026-12-20T10:00:00+00:00
    "version": "9.62.0",
  ```

  La décision 4, dans le même dépôt jouet, avec l'objet `daecc1ecdffa0cd7a8d9267253ba42984c395294` de `scripts/docs/couts.mjs` dans `empreintes.json`. Le clone complet a réussi (15 Mo). La commande du mode d'emploi, Prettier compris, sur la copie mise en forme : aucune sortie, `diff` sort en 0. Avec une ligne ajoutée à la copie :

  ```
  240a241
  > // ligne ajoutée
  ```

  `git diff -D HEAD~1...HEAD` sur la suppression de ce fichier, puis la liste des fichiers supprimés :

  ```
  diff --git a/scripts/couts.mjs b/scripts/couts.mjs
  deleted file mode 100644
  index daecc1e..0000000
  scripts/couts.mjs
  ```

  `git grep -nE '<TRI>-<N>' skills/monorepo/socle-monorepo/references` : aucune ligne, code 1. `pnpm test` : 3101 tests, 3101 réussis, aucun sauté. `node scripts/verify/documentation.mjs` : OK.

  **Écart avec la décision 4.** Dans cette session, un clone `--filter=blob:none` a fourni l'objet demandé seul : le refus que le ticket rapporte ne s'est pas reproduit. Le mode d'emploi garde la consigne (ni `--filter` ni `--depth`) sans affirmer ce refus.

  Le `git diff` des deux modes d'emploi :

  ````diff
  diff --git a/skills/chaine/tickets/references/comparer-les-copies.md b/skills/chaine/tickets/references/comparer-les-copies.md
  index 8ec8b16..608eda6 100644
  --- a/skills/chaine/tickets/references/comparer-les-copies.md
  +++ b/skills/chaine/tickets/references/comparer-les-copies.md
  @@ -18,3 +18,19 @@ o=$(mktemp) && gh api repos/MAJ-agency/skills/git/blobs/<objet> --jq .content |
   ```

   Aucun écart : la copie est seulement remise en forme, elle peut être reposée, ou supprimée si le plugin ne la copie plus. Sinon, lire l'écart. S'il ne porte que sur des commentaires, la copie peut venir d'une version plus ancienne, dont le code est le même. Pour un `.sh`, comparer sans Prettier.
  +
  +### Sans accès `gh` au dépôt du plugin
  +
  +Le dépôt du plugin est public. Le cloner en entier dans un dossier temporaire, hors du projet. `<clone>` est ce dossier :
  +
  +```bash
  +c=$(mktemp -d) && git clone --bare https://github.com/MAJ-agency/skills "$c" && echo "$c"
  +```
  +
  +Puis, à la place de l'appel `gh api`, lire l'objet dans ce clone :
  +
  +```bash
  +o=$(mktemp) && git -C <clone> cat-file blob <objet> > "$o" && pnpm exec prettier --stdin-filepath <chemin> --ignore-path /dev/null < "$o" | diff - <chemin>
  +```
  +
  +Le clone installé du plugin ne suffit pas : il est superficiel, il n'a pas les anciennes versions. N'ajouter à la commande ni `--filter` ni `--depth` : un clone partiel ou superficiel ne contient pas tous les textes. Si le clone est refusé aussi, demander le texte à l'architecte. Ne pas trancher le fichier sans l'avoir lu.
  diff --git a/skills/chaine/tickets/references/reposer-un-projet-equipe.md b/skills/chaine/tickets/references/reposer-un-projet-equipe.md
  index 038150b..66cf026 100644
  --- a/skills/chaine/tickets/references/reposer-un-projet-equipe.md
  +++ b/skills/chaine/tickets/references/reposer-un-projet-equipe.md
  @@ -18,15 +18,24 @@ Un projet posé avant la 10.0.0 passe d'abord au paquet des preuves (`SKILL.md`,
      - Un script conservé se déclare maintenant sous `adaptes` de `.claude/scripts-poses.json`, avec ses tests et les aides qu'ils utilisent (`SKILL.md`, « Le relevé des scripts posés »). La commande de l'étape 6 lit cette déclaration. Sans relevé, créer le fichier avec la seule clé `adaptes`.
      - Un projet qui a activé sa base locale écrit : `"scripts/agent/demarrage.mjs": { "raison": "La base locale est activée.", "tests": ["scripts/agent/regles.test.mjs"] }`.
      - Un test du plugin conservé sans script adapté change de nom, et ses aides aussi. Ce sont alors des fichiers du projet, que Prettier et ESLint lisent : les mettre en forme et corriger ce qu'ESLint signale.
  -4. **Vérifier le contrat.** `cheminsSensibles` de `.claude/chaine.json` couvre `.claude/**` et `scripts/docs/poses-du-plugin.mjs`. `.gitignore` porte la ligne `!.claude/scripts-poses.json`.
  +4. **Vérifier le contrat.** `cheminsSensibles` de `.claude/chaine.json` couvre `.claude/**` et `scripts/docs/poses-du-plugin.mjs`. `.gitignore` porte la ligne `!.claude/scripts-poses.json`. Reprendre le `$comment` de `.claude/chaine.json` du gabarit `references/chaine.json` du skill `socle-chaine-de-production` : il décrit le sens des clés, et ce texte change avec elles.
   5. **Reposer les scripts** des six dossiers, sauf ceux qui sont déclarés, par l'étape de pose de chaque skill. Les autres fichiers que copient ces étapes (contrat, hooks, fiches, CI) ne se recopient pas : les notes de version et l'étape 7 disent ce qui y change.
  +   - **Lire les notes depuis la version de départ.** C'est la version du plugin que porte `.claude/scripts-poses.json`. Sans ce fichier, ou s'il a été créé à l'étape 3 avec la seule clé `adaptes`, lire toutes les notes depuis la pose de la chaîne. La date de cette pose est celle du commit qui a ajouté `.claude/chaine.json`. La version de départ est celle que le plugin portait à cette date, lue dans un clone complet du plugin, `<clone>` ([`comparer-les-copies.md`](comparer-les-copies.md), « Sans accès `gh` au dépôt du plugin ») :
  +
  +     ```bash
  +     d=$(git log --diff-filter=A --format=%cI -- .claude/chaine.json | tail -n 1) && echo "$d"
  +     git -C <clone> show "$(git -C <clone> rev-list -1 --first-parent --before="$d" main):.claude-plugin/plugin.json" | grep '"version"'
  +     ```
  +
  +     Dans le doute, partir d'une version plus ancienne : lire trop de notes ne coûte que du temps, en sauter laisse un fichier ancien.
      - **Garder les données du projet.** Ces fichiers JSON sont les siens, et la copie d'un dossier entier les effacerait : `scripts/chemins-documentation.json`, `scripts/ci/jobs.json`, `scripts/docs/index-generes.json`, `scripts/verify/glossaire-dette.json`, `scripts/verify/preuves-grille.json`, `scripts/verify/references-agent-dette.json`, `scripts/verify/references-agent-integrees.json` et `scripts/verify/tickets-dette.json`. Y ajouter seulement les entrées ou les clés du gabarit qui manquent. Une dette du gabarit est vide : rien à y prendre. Un fichier absent se copie du gabarit, s'il y est. Puis lire `git diff` sur ces fichiers : aucune ligne du projet n'est partie.
      - **Mettre à jour chaque script déclaré.** Le comparer à l'original actuel du plugin et y reporter ce que le plugin a changé, pour que seule l'adaptation du projet les distingue. Le faire avant l'étape 8 : à la première écriture, le relevé prend l'original actuel pour point de départ, et un changement oublié ne serait plus jamais signalé.
      - Aucun test n'est reposé, sauf les tests déclarés et leurs aides. Ceux-là prennent la version du plugin en même temps que les scripts. Si le projet les a modifiés, reporter son changement dans cette version. Un test resté à une ancienne version jugerait des scripts neufs et échouerait. Toute repose suivante fait de même.
      - Puis `node scripts/docs/poses-du-plugin.mjs` met à jour le bloc de `.prettierignore`.
  -6. **Retirer les tests et leurs aides** : `node <skill>/scripts/retirer-les-tests.mjs`. La commande supprime les fichiers identiques à une version publiée, et conserve ceux qu'une déclaration nomme. Elle supprime de même les anciens scripts que le plugin ne pose plus. Noter ceux que sa sortie nomme (`supprimé : …`, sans `.test.mjs`) : l'étape 7 retire leurs appels. Au premier refus, elle ne supprime rien et nomme chaque fichier à trancher. Les trancher, puis la relancer.
  +6. **Retirer les tests et leurs aides** : `node <skill>/scripts/retirer-les-tests.mjs`. La commande supprime les fichiers identiques à une version publiée, et conserve ceux qu'une déclaration nomme. Elle supprime de même les anciens scripts que le plugin ne pose plus. Noter ceux que sa sortie nomme (`supprimé : …`, sans `.test.mjs`) : l'étape 7 retire leurs appels. Au premier refus, elle ne supprime rien et nomme chaque fichier à trancher. Les trancher, puis la relancer. Sans accès `gh` au dépôt du plugin, [`comparer-les-copies.md`](comparer-les-copies.md), « Sans accès `gh` au dépôt du plugin », donne le moyen de lire le texte d'une version.
   7. **Changer les commandes.**
      - `check:bancs` sort de `package.json`, de `scripts/check.mjs` et de `scripts/chemins-documentation.json`. `check:tests-du-projet` y entre (`SKILL.md`, étape 1). Les motifs relevés à l'étape 2 deviennent ses arguments, s'ils trouvent encore un fichier : sinon la commande sort en 2.
  +   - Compléter la clé `lit` de `check:tests-du-projet` quand un test du projet lit de la documentation (`SKILL.md`, étape 1). Sinon, une PR de documentation seule saute ce test.
      - Chaque ancien script noté à l'étape 6 perd ses appels. `git grep -n <nom du fichier>` les montre : `package.json`, `scripts/check.mjs`, `scripts/chemins-documentation.json`, `gatesRapides` de `.claude/chaine.json`, `.husky/`, la CI. La note de version qui l'a retiré dit ce qui le remplace.
      - La CI est reposée d'après le gabarit, sans perdre ce que le projet y a mis. Garder les morceaux insérés avant les marqueurs `# socle-tests:` (skill `socle-tests`), le découpage de chaque job de `ci.machines`, les valeurs du projet à la place des marques du gabarit, et chaque job, étape, variable ou déclencheur que le projet a ajouté ou changé. Puis comparer les jobs avant et après, `<ci>` étant `.github/workflows/ci.yml` ou `.circleci/config.yml` :

  @@ -38,9 +47,18 @@ Un projet posé avant la 10.0.0 passe d'abord au paquet des preuves (`SKILL.md`,
        Aucune ligne `<` : aucun job n'a disparu, sauf un job de `check:bancs`. Lire aussi `git diff origin/develop -- <ci>`, et expliquer dans la PR chaque ligne retirée ; sous CircleCI, la liste des jobs de chaque workflow en fait partie. `pnpm check:ci` refuse un découpage perdu.
      - Un job du projet qui jouait `check:bancs` à part disparaît, ou joue la nouvelle commande sans `CHECK_BASE`.
      - Les phrases d'un `CLAUDE.md`, d'un `README.md` ou d'une fiche qui citent `check:bancs` ou un test retiré changent. Les fiches `tests.md`, `documentation-seule.md` et `perimetre-ci.md` reprennent le texte des gabarits, en gardant ce que le projet y a écrit.
  -8. **Écrire le relevé** : `node <skill>/scripts/ecrire-scripts-poses.mjs`. Si elle dit qu'un script est adapté et que l'original du plugin a changé, suivre ce message, puis la relancer, jusqu'à ce qu'il disparaisse. Puis jouer `pnpm check`.
  +8. **Écrire le relevé** : `node <skill>/scripts/ecrire-scripts-poses.mjs`. Si elle dit qu'un script est adapté et que l'original du plugin a changé, suivre ce message, puis la relancer, jusqu'à ce qu'il disparaisse. Puis jouer `git add -A`, et ensuite `pnpm check`. Sans `git add -A`, `tickets.mjs` liste encore, par `git ls-files`, les fichiers supprimés à l'étape 6, et s'arrête sur `ENOENT`.
   9. **Comparer deux listes** : les tests que `pnpm check:tests-du-projet` annonce, et ceux des étapes 2 et 3. La seconde liste comprend les `*.test.mjs` déclarés, placés directement dans l'un des six dossiers. Le test d'un autre outil est joué par la commande de cet outil. Un nom manquant arrête la PR.

  +## La revue de la repose
  +
  +Donner aux relecteurs la sortie de `git diff -D origin/develop...HEAD`, qui réduit un fichier supprimé à son en-tête, avec la liste des fichiers supprimés :
  +
  +```bash
  +git diff -D origin/develop...HEAD
  +git diff --name-only --diff-filter=D origin/develop...HEAD
  +```
  +
   ## Les PR déjà ouvertes

   Une PR ouverte avant la repose, et qui change un script copié, échoue au contrôle une fois à jour avec `develop`. Son auteur déclare le changement ou le retire.
  ````
