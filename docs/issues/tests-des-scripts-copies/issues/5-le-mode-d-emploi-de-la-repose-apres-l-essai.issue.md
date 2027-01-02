# Le mode d'emploi de la repose, corrigé après l'essai

Status: ready-for-agent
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
