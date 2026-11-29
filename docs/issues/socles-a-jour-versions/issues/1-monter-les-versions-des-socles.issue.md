# Monter les versions posées par les sept socles, peers déclarés, prouvé sur un dépôt jouet

Status: ready-for-agent
Type: task
Modèle: sonnet — relevé déjà fait, décisions prises dans la spec (A-4 à A-12) ; travail de gabarits et de preuve.
Blocked by: —
Dépendances: aucune nouvelle dans le `package.json` du dépôt `skills` (A-10) ; vite et les peers dans les gabarits couverts par P-1.
Fichiers chauds: les `package.json` gabarits des sept socles, `.nvmrc`, `skills/monorepo/socle-tests/scripts/coverage-diff.mjs`, `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`, `package.json` et `pnpm-lock.yaml` du dépôt (si A-10 s'applique)

Programme : [`../../../programmes/socles-a-jour.programme.md`](../../../programmes/socles-a-jour.programme.md). Spec : [`../socles-a-jour-versions.spec.md`](../socles-a-jour-versions.spec.md) (règles 1 à 5, A-4 à A-12). Relevé : [`../releve-2026-11-29.md`](../releve-2026-11-29.md). Part de `main`.

## Le besoin

Voir la spec. Un projet neuf part avec la dernière majeure de chaque outil qui fonctionne avec les autres ; ce qui reste a sa raison écrite ; les peers exigés sont déclarés.

**Quand le ticket est fait :**

1. Chaque occurrence du relevé est à la version choisie (règle 1), ou garde la sienne avec sa raison en une ligne et la condition qui la débloquera (règle 2). Les versions du relevé sont relues au registre le jour du ticket (`npm view <pkg> version peerDependencies peerDependenciesMeta --json`) : une version sortie depuis le 2026-11-29 se prend.
2. vite est déclaré là où vitest est posé, `@vitest/coverage-v8` suit vitest exactement, le message de `coverage-diff.mjs` nomme la version (A-7). Tout autre peer exigé par un outil posé est déclaré (règle 3).
3. La règle 3 de la spec est écrite dans les règles que pose `socle-monorepo` (le fichier de règles des dépendances qu'il pose ; à défaut le plus proche, et le dire dans la PR), en une phrase avec son pourquoi (le cas vitest / vite).
4. React, `@types/react`, TypeScript et Zod n'ont qu'une version dans un monorepo posé (règle 5) ; les usages dépréciés par Zod 4 dans les gabarits (`error.flatten()` de l'env mobile…) sont remplacés ; nestjs-zod à une version qui accepte Zod 4.
5. Node, pnpm, `engines`, `packageManager`, `onlyBuiltDependencies` selon A-8.
6. **Preuve (règle 4)** : dans un dossier du scratchpad hors du dépôt, un monorepo neuf posé en suivant les skills (`socle-monorepo` avec api, web, mobile ; `socle-contrats` ; `socle-tests` ; `socle-chaine-de-production`), `git init`, `pnpm install`, `pnpm check` **vert**. Les commandes et la fin de leur sortie dans la PR (section « Preuve »). Un échec qui oblige à garder une version : la version reste (règle 2), la raison dans la PR. Le dépôt jouet n'est ni poussé ni créé sur GitHub.
7. Les bancs du dépôt passent (`pnpm test` ou la commande du README) ; un banc qui fige une version change avec elle, jamais il ne s'assouplit.
8. Le plugin monte la mineure suivante de `main` à la livraison (A-12), avec sa note dans `NOTES-DE-VERSION.md` : ce qui change, la liste des versions qui restent et pourquoi, et ce qu'un projet existant peut faire (rien n'est obligatoire).

## Hors périmètre

La CI : fichiers `ci/`, `.circleci/`, `MOBILE_CI.md`, scripts `circleci-*` (chantier 2, en parallèle ; A-11). Si une montée exige de toucher la CI, l'écrire à l'architecte.

## Comments
