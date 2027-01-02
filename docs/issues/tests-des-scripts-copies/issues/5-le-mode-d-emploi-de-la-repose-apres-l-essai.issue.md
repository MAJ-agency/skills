# Le mode d'emploi de la repose, corrigé après l'essai

Status: needs-triage
Type: task
Blocked by: 4

Spec : [`../tests-des-scripts-copies.spec.md`](../tests-des-scripts-copies.spec.md), « Un projet déjà équipé ».

## Le besoin

L'essai a suivi à la lettre `skills/chaine/tickets/references/reposer-un-projet-equipe.md`. Quatre étapes sont incomplètes, et deux conseils manquent. Les corriger avant la mise à niveau d'un autre projet (`Q-1`).

1. **Étape 8 : `pnpm check` s'arrête sur une erreur de lecture (`ENOENT`, dans `tickets.mjs`)** tant que les fichiers supprimés à l'étape 6 ne sont pas indexés. `git add -A` avant la commande suffit. À trancher : l'écrire dans l'étape, ou faire lire l'arbre de travail au script.
2. **Étape 5 : la version de départ.** Les notes de version se lisent depuis la version posée, que rien ne donne dans un projet sans relevé. `comparer-copies.mjs` nomme une version par copie : dire de partir de la plus ancienne. À l'essai, `docs/agents/pieges.md`, `.husky/post-commit` et `.husky/post-checkout` n'ont été vus qu'en lisant toutes les notes.
3. **Étapes 4 et 5 : la clé `$comment` de `.claude/chaine.json`.** Rien ne dit de la reprendre du gabarit. Le contrat du dépôt d'essai décrivait encore l'ancien sens d'`attenteCi`.
4. **Étape 6 : comparer un fichier refusé** demande `gh api` sur le dépôt du plugin. Une session dont l'accès GitHub se limite à son projet ne l'a pas. Elle compare à l'original du plugin installé quand la version nommée est la même ; dire quoi faire sinon.
5. **La déclaration de `check:tests-du-projet`.** Aucune étape ne rappelle de la compléter quand un test du projet lit de la documentation (skill `tickets`). À l'essai, un test qui lisait `GLOSSARY.md` était sauté sur une PR de documentation seule ; la revue l'a vu.
6. **La revue d'une repose.** Le diff de `diff-revue.sh` fait 37 046 lignes, surtout des tests supprimés. `git diff -D` le ramène à 3 501.

## À trancher au triage

- L'ancienne nomenclature `<TRI>-<N>` dans deux gabarits de `socle-monorepo` : `references/methode/decisions.md` et `references/sources/README.md`. Dans ce ticket, ou à part.

## Comments
