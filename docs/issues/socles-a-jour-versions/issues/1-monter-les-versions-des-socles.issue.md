# Monter les versions posées par les sept socles, peers déclarés, prouvé sur un dépôt jouet

Status: ready-for-agent
Type: task
Modèle: sonnet — relevé déjà fait, décisions prises dans la spec (A-4 à A-12, A-22, A-23) ; travail de gabarits et de preuve.
Blocked by: —
Dépendances: aucune nouvelle dans le `package.json` du dépôt `skills` (A-10) ; vite et les peers dans les gabarits couverts par P-1.
Fichiers chauds: les `package.json` gabarits des sept socles, dont `skills/monorepo/socle-monorepo/references/racine/package.json` (touché aussi par le ticket 1 du chantier 2, `check:circleci`) ; `skills/monorepo/socle-monorepo/references/racine/.nvmrc` ; `skills/monorepo/socle-monorepo/references/racine/pnpm-workspace.yaml` (A-23) ; `skills/monorepo/socle-monorepo/references/racine/.claude/rules/dependances.md` (nouveau) et `skills/monorepo/socle-monorepo/references/racine/CLAUDE.md` ; `skills/monorepo/socle-tests/SKILL.md` et `skills/monorepo/socle-tests/references/scripts/verify/coverage-diff.mjs` (touchés aussi par le ticket 2 du chantier 2) ; les `CONTENU.md`, `CLAUDE.md` et `README.md` cités par le relevé : `skills/monorepo/socle-monorepo/references/CONTENU.md`, `skills/monorepo/socle-tests/references/CONTENU.md`, `skills/frontend/socle-web-next/references/CONTENU.md`, `skills/mobile/socle-mobile-expo/references/CONTENU.md`, `skills/chaine/socle-chaine-de-production/references/CONTENU.md`, `skills/backend/socle-nest-hexagonal/references/api/CLAUDE.md`, `skills/packages/socle-contrats/references/packages/CLAUDE.md`, `skills/monorepo/socle-monorepo/references/racine/README.md` ; `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`, `package.json` et `pnpm-lock.yaml` du dépôt (si A-10 s'applique). Les fichiers que le chantier 2 touche aussi : le second des deux livré se remet à jour avec `main` (A-3 du programme)

Programme : [`../../../programmes/socles-a-jour.programme.md`](../../../programmes/socles-a-jour.programme.md). Spec : [`../socles-a-jour-versions.spec.md`](../socles-a-jour-versions.spec.md) (règles 1 à 5, A-4 à A-12, A-22, A-23). Relevé : [`../releve-2026-11-29.md`](../releve-2026-11-29.md). Part de `main`.

## Le besoin

Voir la spec. Un projet neuf part avec la dernière majeure de chaque outil qui fonctionne avec les autres ; ce qui reste a sa raison écrite ; les peers exigés sont déclarés.

**Quand le ticket est fait :**

1. Chaque occurrence du relevé est à la version choisie (règle 1), ou garde la sienne avec sa raison en une ligne et la condition qui la débloquera (règle 2). Les versions du relevé sont relues au registre le jour du ticket (`npm view <pkg> version peerDependencies peerDependenciesMeta --json`) : une version sortie depuis le 2026-11-29 se prend. Les lignes CI du relevé n'en sont pas (actions GitHub, zizmor, runner, `MOBILE_CI.md`, `ci.yml`) : chantier 2 (A-11). postgres reste en 16 (A-22). `eslint-plugin-import` peut être retiré du gabarit web (A-6).
2. vite est déclaré là où vitest est posé ; `@vitest/coverage-v8` s'installe en `@<version exacte de vitest lue dans le package.json du paquet>` (forme de `socle-tests/SKILL.md`, l. 25) ; le message de `coverage-diff.mjs` (l. 289) lit cette version et la nomme (A-7). Tout autre peer exigé par un outil posé est déclaré (règle 3).
3. La règle 3 de la spec est écrite dans la fiche nouvelle `skills/monorepo/socle-monorepo/references/racine/.claude/rules/dependances.md`, frontmatter `paths: ["**/package.json"]`, en une phrase avec son pourquoi (le cas vitest / vite) ; sa ligne s'ajoute à la table de `skills/monorepo/socle-monorepo/references/racine/CLAUDE.md` (l. 21, à côté de `tests.md`).
4. React, react-dom, `@types/react`, TypeScript et Zod n'ont qu'une version dans un monorepo posé (règle 5) : catalogue pnpm dans `skills/monorepo/socle-monorepo/references/racine/pnpm-workspace.yaml`, web et mobile par `catalog:`, à la version du bundle Expo (A-23) ; les usages dépréciés par Zod 4 dans les gabarits (`error.flatten()` de l'env mobile…) sont remplacés ; nestjs-zod à une version qui accepte Zod 4.
5. Node, pnpm, `engines`, `packageManager` et l'autorisation des scripts de build selon A-8 : le nom de la clé et son fichier se lisent dans la documentation de la version de pnpm retenue. Comment pnpm s'installe avec la Node retenue (corepack ou autre) est vérifié et écrit (A-8).
6. **Preuve (règle 4)** : dans un dossier du scratchpad hors du dépôt, un monorepo neuf posé en suivant les skills (`socle-monorepo` avec api, web, mobile ; `socle-contrats` ; `socle-tests` ; `socle-chaine-de-production`), `git init`, `pnpm install`, `pnpm check` **vert**. Les commandes et la fin de leur sortie dans la PR (section « Preuve »). Un échec qui oblige à garder une version : la version reste (règle 2), la raison dans la PR. Réponses aux questions des socles : mono-tenant, sans rôles, sans Anchorpost, comme `scripts/pose-du-socle.mjs` (l. 154) ; services api, web, mobile. `origin` est un dépôt nu local (`git init --bare` dans le scratchpad) ; `main` et `develop` y sont poussés. Les étapes qui exigent l'API GitHub (labels, rulesets, protections) sont sautées et listées dans la PR avec leur raison. Jamais de dépôt GitHub.
7. Les bancs du dépôt passent (`pnpm test` ou la commande du README) ; un banc qui fige une version change avec elle, jamais il ne s'assouplit.
8. Le plugin monte la mineure suivante de `main` à la livraison (A-12), avec sa note dans `NOTES-DE-VERSION.md` : ce qui change, la liste des versions qui restent et pourquoi, et ce qu'un projet existant peut faire (rien n'est obligatoire).

## Hors périmètre

La CI : fichiers `ci/`, `.circleci/`, `MOBILE_CI.md`, scripts `circleci-*` (chantier 2, en parallèle ; A-11). Une exception : la seule ligne `cimg/node` du gabarit `.circleci/config.yml` du socle de la chaîne s'aligne sur la Node retenue, si ce gabarit existe sur `main` à la livraison ; sinon le ticket 1 du chantier 2 l'aligne (A-17 de la spec du chantier 2). Si une montée exige de toucher la CI, l'écrire à l'architecte.

## Comments
