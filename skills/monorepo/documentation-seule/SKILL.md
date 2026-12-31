---
name: documentation-seule
description: Diff de documentation seule — le hook pre-push et la CI ne jouent que les contrôles qu'un diff de documentation peut faire échouer, d'après les déclarations de scripts/chemins-documentation.json (le classement des chemins, et pour chaque contrôle les chemins qu'il lit). À charger avant d'ajouter, de retirer ou de modifier un contrôle de la commande de contrôle (scripts/check.mjs), du hook pre-push ou de la CI, pour déclarer ce qu'il lit ; pour poser le système dans un dépôt neuf et pour le reposer dans un dépôt existant. Porte le module de décision et son contrôle (check:documentation-seule), le gabarit des déclarations et le gabarit de la fiche .claude/rules/documentation-seule.md. Use when adding a check to pnpm check, the pre-push hook or CI, or when a documentation-only PR runs the whole pipeline.
---

# Diff de documentation seule

Quand un diff ne touche que de la documentation, le hook pre-push et la CI ne jouent que les contrôles que ce diff peut faire échouer. Chaque contrôle déclare les chemins qu'il lit. Un contrôle qui ne lit aucune documentation ne joue pas. Un contrôle qui lit un fichier du diff joue.

Les règles de déclaration vivent dans la fiche du dépôt, **`.claude/rules/documentation-seule.md`**, tirée du gabarit [`references/documentation-seule.md`](references/documentation-seule.md). Ce skill ne les recopie pas : il dit quand les appliquer, et comment poser le système.

## Quand le charger

- **Ajouter, retirer ou modifier un contrôle** de la commande de contrôle, du hook pre-push ou de la CI. Le contrôle reçoit sa déclaration dans le même commit (section suivante).
- **Poser** le système dans un dépôt neuf : `socle-monorepo` le fait (section « Poser dans un dépôt »).
- **Reposer** le système dans un dépôt déjà posé (section « Reposer dans un dépôt existant »).

## Déclarer un contrôle

1. Lire la fiche `.claude/rules/documentation-seule.md` en entier. Le dépôt n'a pas de fiche : le dire, et proposer la pose ; jusque-là, le gabarit [`references/documentation-seule.md`](references/documentation-seule.md) tient lieu de fiche.
2. Relever dans le code du script les chemins qu'il ouvre, comme le dit la section « Déclarer un contrôle » de la fiche. Écrire `"lit": []` s'il n'ouvre aucun fichier de documentation. Élargir dans le doute.
3. Écrire la déclaration dans le fichier des déclarations que nomme la fiche (`scripts/chemins-documentation.json` dans un dépôt du socle).
4. Jouer `pnpm check:documentation-seule` : il nomme tout contrôle sans déclaration et toute déclaration orpheline.
5. Écrire dans la PR, contrôle par contrôle, les chemins relevés et la ligne de code qui ouvre chacun.

Un skill qui insère une étape dans `scripts/check.mjs` ou un contrôle dans le pre-push insère aussi sa déclaration, par les mêmes étapes.

## Poser dans un dépôt

`socle-monorepo` pose le système dans un dépôt neuf (`references/TABLE-RACINE.md` de ce skill-là). Ce que la pose copie :

| Source (ce skill)                                        | Destination                                                               |
| -------------------------------------------------------- | ------------------------------------------------------------------------- |
| `references/scripts/verify/documentation-seule.mjs`      | `scripts/verify/documentation-seule.mjs`                                  |
| `references/scripts/verify/documentation-seule.test.mjs` | `scripts/verify/`, à côté du module                                       |
| `references/scripts/verify/jouer-les-bancs*`             | `scripts/verify/` : la commande de `check:bancs`, son témoin et leur test |
| `references/chemins-documentation.json`                  | `scripts/chemins-documentation.json`                                      |
| `references/documentation-seule.md`                      | `.claude/rules/documentation-seule.md`                                    |

Les trois marques `{{…}}` de la fiche se remplissent pour le dépôt. Pour un dépôt du socle :

- les `paths:` : `scripts/check.mjs`, `scripts/chemins-documentation.json`, `.husky/pre-push`, `package.json`, `.circleci/config.yml`, `.github/workflows/ci.yml` et `scripts/verify/**`, un motif par ligne ;
- la commande de contrôle : `scripts/check.mjs` ;
- le fichier des déclarations : `scripts/chemins-documentation.json`.

`scripts/check.mjs` et `.husky/pre-push` restent dans `socle-monorepo`, qui les fait appeler le module. `package.json` reçoit `check:documentation-seule` (`node scripts/verify/documentation-seule.mjs --verifier`), et `scripts/check.mjs` l'étape du même nom.

Après la copie, `node scripts/docs/poses-du-plugin.mjs` (posé par `tickets`, s'il est là) met à jour le bloc `socle:poses-du-plugin` de `.prettierignore`. Puis écrire le relevé (skill `tickets`, « Le relevé des scripts posés »).

## Reposer dans un dépôt existant

Un dépôt posé avant ce skill garde l'ancien mode : une liste fixe d'étapes en CI, ou rien. Il n'a pas la fiche. La repose lui donne le mode décrit par la spec. Elle se joue dans une PR du dépôt, avec son propre ticket, réservé comme le demandent ses règles ; la PR touche des chemins sensibles (`.husky/`, la CI, `.claude/`) et suit le régime de relecture du dépôt.

**D'abord, une PR qui ne porte que le ticket.** Un dépôt en relecture indépendante refuse une PR qui modifie un chemin sensible quand la ligne `Sensibles:` du ticket n'est pas déjà sur sa branche de base. Le ticket de repose entre donc dans la base par sa propre PR, relue et fusionnée avant la PR de code. Son numéro est libre dans la spec du dépôt : un numéro que la spec réserve à un autre skill ne se prend pas. Sa ligne `Sensibles:` nomme `.husky/**`, la CI, `.claude/**`, `scripts/ci/**`, `scripts/verify/documentation-seule.mjs` et `scripts/chemins-documentation.json`, avec l'accord de la personne qui le donne ; son `## Où` nomme tous les fichiers que la repose change, dont ceux des étapes 4 à 6 ci-dessous.

**Avant de commencer, regarder la commande de contrôle du dépôt.**

- C'est le `scripts/check.mjs` du socle : suivre les sept étapes ci-dessous.
- C'est un autre script, par exemple un script shell : le dépôt garde son système. La session pose seulement la fiche, remplie pour sa commande de contrôle et son fichier de déclarations (les trois marques de la section précédente). Elle compare ensuite le système du dépôt aux règles 1 à 10 de la spec et ouvre, dans ce dépôt, un ticket qui note chaque écart. Elle ne remplace rien.

**Les sept étapes.**

1. **Reprendre les pièces.** Copier `scripts/verify/documentation-seule.mjs`, les trois fichiers `jouer-les-bancs*` et leurs tests depuis ce skill, puis `chemins-documentation.json` (le gabarit des déclarations). Reporter dans le `scripts/check.mjs` du dépôt les parties que le gabarit de `socle-monorepo` ajoute (`references/racine/scripts/check.mjs`) : l'en-tête, la lecture des déclarations, la fonction qui choisit les étapes, la ligne qui l'appelle quand `CHECK_DOC_SEULE=1`. Les étapes du dépôt restent telles quelles. Les commentaires du gabarit sont en français : un commentaire en anglais reste à traduire. Faire de même pour `.husky/pre-push` (la fin du gabarit, `references/husky/pre-push`, depuis « Diff de documentation seule »). Ajouter à `package.json` le script `check:documentation-seule` et, à `check.mjs`, l'étape du même nom.
2. **Poser la fiche.** Copier `references/documentation-seule.md` vers `.claude/rules/documentation-seule.md` et remplir ses trois marques (A-14) : les `paths:` (la commande de contrôle, le fichier des déclarations, le pre-push, `package.json`, la configuration de la CI et le dossier des gates), le nom de la commande de contrôle et celui du fichier des déclarations. Aucune marque `{{…}}` ne doit rester.
3. **Reporter l'ancienne liste.** Si le dépôt a un `scripts/chemins-documentation.json` à l'ancienne forme (clé `etapes`), relever les chemins que le projet y avait ajoutés au gabarit d'alors, dans `prefixes` et dans `exclus`, et les écrire dans les mêmes clés du nouveau fichier. Les étapes de `etapes` reçoivent leur déclaration à l'étape 5. Tant que `controles` manque, `check.mjs` lit encore `etapes` comme avant (A-10) : rien ne casse entre deux PR.
4. **Scinder `check:tickets`** (A-6). Dans `package.json`, `check:tickets` garde `tickets.mjs` et les contrôles de documentation que le dépôt y a placés. Les `node --test` des scripts posés passent dans une étape `check:bancs`, ajoutée à `check.mjs` entre les étapes de documentation et `typecheck` ; sa commande et sa déclaration, `horsDocumentation` comprise, sont celles de l'étape 1 du skill `tickets`. Remplacer ensuite, dans le dépôt, les mentions qui disent que les bancs jouent « dans `check:tickets` » : le `README.md`, la fiche des tests, les commentaires. Y ajouter `check:bancs`, `check:documentation-seule` et `check:perimetre`, et dire dans la documentation de la garde locale (le `README.md`, la méthode du pare-feu de la CI) que, sur un diff de documentation seule, le pre-push et la CI ne jouent que les étapes déclarées. Si la CI joue `pnpm check:tickets` ou `pnpm check:gates` en plus de `pnpm check`, retirer ces lignes : `pnpm check` les joue déjà, et un diff de documentation seule ne doit pas les rejouer.
5. **Déclarer chaque étape du dépôt.** Pour chaque étape de `check.mjs` que le gabarit ne connaît pas, suivre « Déclarer un contrôle » ci-dessus : relever dans son code les fichiers qu'elle ouvre, écrire `"lit": []` si aucun n'est de la documentation. Rejouer `pnpm check:documentation-seule` jusqu'à ce qu'il ne nomme plus rien. Le gate `check:contexte` des dépôts du socle vérifie les skills cités par leur nom qualifié : ajouter `maj-skills:documentation-seule` à la liste `skills-plugins` de `scripts/verify/references-agent-integrees.json`.
6. **Dire ce que lit chaque gate de brique** (A-7). Le gabarit déclare `check:gates` en `"lit": []`, ce qui ne vaut que pour les gates que posent les socles. Pour chaque gate de brique du dépôt (`check:arch`, `openapi:check`, cliquet de dette, bundle, tests qui lisent un `.md`), relever s'il ouvre un fichier de `docs/` ou un `.md`. Si oui, remplacer `[]` par ces chemins. Dans les deux cas, l'écrire dans la section « Cas propres au dépôt » de la fiche : le nom du contrôle, ce qu'il lit, pourquoi. Écrire aussi un banc qui joue `scripts/check.mjs` avec `CHECK_DOC_SEULE=1`, et le pre-push, dans un dépôt jouet dont les outils sont de faux binaires qui notent leur appel : un diff qui ne touche qu'un ticket joue `check:tickets` et `check:contexte` et laisse les autres étapes sautées avec leur raison, un diff mêlé de code joue tout, et une étape ajoutée sans déclaration est refusée.
7. **Prouver par une PR qui ne touche qu'un ticket.** Voir la section suivante.

**La CI.** Si le dépôt n'a pas `scripts/ci/perimetre.mjs`, la CI joue toujours tout. Reprendre alors de `socle-chaine-de-production` les fichiers `scripts/ci/perimetre.mjs` et `scripts/ci/comparer-fusion.mjs`, leurs tests et `scripts/ci/jobs.json`, avec le script `check:perimetre` (déclaré `"lit": []`). Ajouter dans chaque job de la CI l'étape « Périmètre des changements » en première étape après l'installation de Node, dont les étapes suivantes lisent la sortie `pret`. Le job de qualité joue `pnpm check` avec `CHECK_DOC_SEULE=1` et `CHECK_BASE=origin/<base>` quand la sortie `doc` est vraie, et avec `CHECK_BASE` seule sur toute autre PR, comme le fait `references/ci/ci.yml` de `socle-chaine-de-production`. Les jobs lourds (`test-db`) lisent le drapeau `api` et s'arrêtent avec un statut vert sinon. La CI du dépôt garde sa forme : ne pas la remplacer par le gabarit. Copier aussi `references/rules/perimetre-ci.md` de `socle-chaine-de-production` vers `.claude/rules/` : le message de `check:perimetre` et `jobs.json` y renvoient. La fiche cite des chemins d'exemple (`packages/ui/`) : si le contrôle des références du dépôt les refuse parce qu'ils n'existent pas, les remplacer par une description. Ajouter `scripts/ci/**`, `scripts/verify/documentation-seule.mjs` et `scripts/chemins-documentation.json` à `cheminsSensibles` de `.claude/chaine.json` : un chemin qui décide ce que vérifient les jobs exigés demande la relecture sensible. Si le dépôt a une ADR sur la langue des identifiants avec une liste fermée de scripts posés, une ADR élargit cette liste aux fichiers de la repose (`scripts/ci/`, le fichier des déclarations, `CHECK_DOC_SEULE`, `CHECK_BASE`, les trois noms de scripts). Si ESLint ou Prettier lisent `scripts/ci/`, l'ajouter aux dossiers qu'ils ignorent, comme les autres scripts posés.

**Prouver le résultat.** Une fois la PR de repose fusionnée, ouvrir une seconde PR qui ne modifie qu'un ticket du dépôt, puis lui faire jouer trois cas :

- **Un ticket seul.** La sortie du pre-push nomme les étapes jouées (`check:contexte`, `check:tickets`) et les étapes sautées, avec la raison de chacune. Le journal du job de qualité dit la même chose, et le job lourd s'arrête avec un statut vert.
- **Un fichier de code ajouté à la PR.** Tout joue.
- **Une étape ajoutée à `check.mjs` sans déclaration.** `check:documentation-seule` la refuse en nommant l'étape. Cette dernière modification ne se fusionne pas : la PR est fermée, ou le commit est annulé par un commit de plus.

Copier la sortie du pre-push et les journaux de CI dans la PR du dépôt qui a fait la repose.

## Ne jamais

- Ajouter un contrôle sans sa déclaration, ou retirer un contrôle en laissant sa déclaration.
- Déclarer `"lit": []` pour un contrôle qui ouvre un fichier de documentation, pour qu'il saute.
- Recopier dans ce skill, dans un `CLAUDE.md` ou dans un prompt la liste des déclarations ou du classement : le fichier des déclarations fait foi.
