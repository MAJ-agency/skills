# Versions des socles

Programme : [`../../programmes/socles-a-jour.programme.md`](../../programmes/socles-a-jour.programme.md), chantier 1. État : validée par le produit le 2026-11-29 (`P-2`).

## Le problème

Un projet neuf posé par les skills socles part avec des versions vieilles d'une à trois majeures (vitest 2, TypeScript 5.7, pnpm 9, Expo SDK 57, Zod 3…). La première montée qu'un robot propose casse : sur le troisième projet, vitest 2 → 4 ne démarrait pas, car vitest 4 attend vite en dépendance optionnelle (peer) et aucun `package.json` ne le déclarait ; seul un vite 5 restait résolu. Le produit y a accordé `vite ^7` en devDependency.

## Faits établis

Relevé du 2026-11-29 sur `main` (plugin 8.10.6), registre npm et nodejs.org : [`releve-2026-11-29.md`](releve-2026-11-29.md) (chaque occurrence en fichier:ligne, les peers de chaque dernière majeure, les tests qui figent des versions). Ce qui pèse sur les choix :

1. vitest est posé en `^2.1.8` en cinq endroits ; vite n'est déclaré nulle part. La dernière est vitest 5.1.2 : vite y est un peer **obligatoire** (`^6.4||^7||^8`), Node `^22.12||^24||>=26`. Le message de `coverage-diff.mjs` installe `@vitest/coverage-v8` sans version, dont le peer est le vitest exact de même numéro.
2. TypeScript 7.0.2 n'expose plus l'API compilateur classique : `tests-creux.mjs` (`require("typescript")`) casse, typescript-eslint 8 demande `<6.1.0`, `@nestjs/schematics` 12 demande `^6`. La seule majeure acceptée par tous est la 6.
3. nestjs-zod 5.6.0 n'accepte que `@nestjs/common ^10||^11` : NestJS 12 est bloqué tant qu'il garde ce peer. Il accepte Zod 4.
4. ESLint 10 : `eslint-plugin-import` 2.32.0 et `eslint-plugin-jsx-a11y` 6.10.2 plafonnent à ESLint 9.
5. Web et mobile résolvent deux React différents (19.3.x et 19.2.3 exact). Expo SDK 58 attend React 19.3.0 et React Native 0.88.1 ; les versions `latest` de reanimated et worklets dépassent son bundle. NativeWind 5 n'est qu'en rc.
6. pnpm est figé en 9.15.4 (dernière : 12.23.0) ; Node : `.nvmrc` 24, `engines >=22`, `@types/node ^22`, LTS active 26.13.1. Plusieurs dernières versions demandent Node ≥ 22.12, jusqu'à `^22.22.3||^24.15`.
7. Aucun test du dépôt ne fige les versions des `package.json` gabarits ; `socle-pose-passe-son-gate.test.mjs` lint les gabarits avec l'ESLint et le TypeScript du dépôt lui-même.

## Ce qui change, vu par le produit

- Un projet neuf posé par les socles part avec la dernière majeure de chaque outil, quand elles fonctionnent ensemble.
- Une version qui ne peut pas monter reste à la sienne, et la raison est écrite là où elle est posée (et dans la note de version) : on sait pourquoi, et quand la relever.
- Toute dépendance optionnelle qu'un outil exige pour démarrer est déclarée dans le `package.json` du projet : une montée proposée par un robot ne casse plus pour ça.
- La preuve : un monorepo neuf, posé par les skills de bout en bout, passe `pnpm check`.

## Règles

1. **Dernière majeure compatible.** Chaque version posée par les sept socles (`socle-monorepo`, `socle-tests`, `socle-nest-hexagonal`, `socle-web-next`, `socle-mobile-expo`, `socle-contrats`, `socle-chaine-de-production`) monte à la dernière majeure stable qui fonctionne avec les autres ; les plages restent en `^` sauf là où l'outil impose une version exacte (bundle Expo).
2. **Une version qui reste a sa raison.** Écrite en une ligne à côté de la version (commentaire du gabarit, ou ligne du SKILL.md), avec la condition qui la débloquera.
3. **Peers déclarés.** Toute dépendance optionnelle (peer, `peerDependenciesMeta.optional` compris) qu'un outil posé exige pour fonctionner est déclarée explicitement dans le `package.json` gabarit qui pose l'outil. La règle s'écrit dans une fiche nouvelle posée par `socle-monorepo` : `skills/monorepo/socle-monorepo/references/racine/.claude/rules/dependances.md`, frontmatter `paths: ["**/package.json"]`, avec sa ligne dans la table de `skills/monorepo/socle-monorepo/references/racine/CLAUDE.md` (l. 21). Aucune fiche de dépendances n'existe aujourd'hui : la seule fiche de `.claude/rules/` est `tests.md`.
4. **Prouvé sur un dépôt jouet.** Un monorepo neuf, posé par les skills (racine, api, web, mobile, contrats, tests, chaîne), installé et passé par `pnpm check` vert ; la commande et sa sortie dans la PR.
5. **Une seule version par outil dans le monorepo** (React, react-dom, `@types/react`, TypeScript, Zod) : tous les paquets qui les déclarent passent par le catalogue pnpm (A-23).

## Décisions de conception

- A-4 — TypeScript monte en 6, pas en 7. Raison : fait 2 ; la 7 casse `tests-creux.mjs` et typescript-eslint. À relever quand typescript-eslint accepte la 7 et que `tests-creux` lit l'AST autrement.
- A-5 — NestJS reste en 11 tant que nestjs-zod n'accepte pas 12. Raison : fait 3.
- A-6 — ESLint reste en 9 si les plugins posés plafonnent encore à 9 le jour du ticket ; sinon 10. `eslint-plugin-import` est déclaré dans le gabarit web (`skills/frontend/socle-web-next/references/squelette/apps/web/package.json`, l. 40) mais importé nulle part : il peut être retiré (retirer n'est pas ajouter). ESLint 10 alors si `eslint-plugin-jsx-a11y` et les autres plugins posés l'acceptent. Raison : fait 4 ; le ticket le vérifie au registre.
- A-7 — vitest monte à la dernière (5), avec vite déclaré en devDependency dans chaque paquet qui pose vitest, et `@vitest/coverage-v8` à la version de vitest **installé** : celle de `vitest/package.json`, résolu depuis le paquet (pas la plage du `package.json` du paquet). `socle-tests` l'installe en `@<cette version>` (forme de `skills/monorepo/socle-tests/SKILL.md`, l. 25) ; le message de `skills/monorepo/socle-tests/references/scripts/verify/coverage-diff.mjs` (l. 289) la lit de même et la nomme. Raison : fait 1 et règle 3 ; le peer de `@vitest/coverage-v8` est le vitest exact, qu'une plage `^` ne donne pas.
- A-8 — Node : la majeure retenue est la plus haute que toute la chaîne accepte (26 si `@nestjs/schematics` et les autres l'acceptent, sinon 24). `.nvmrc` vaut cette majeure ; `@types/node` est à cette majeure ; `engines` porte le plancher réel de la chaîne d'outils, la plage la plus étroite qu'exigent les outils posés (relevé, § 8 point 9, ex. `^22.22.3 || ^24.15 || >=26`), écrite telle quelle. pnpm monte à la dernière majeure, avec l'autorisation des scripts de build pour les paquets qui compilent à l'installation (`@swc/core`, esbuild…). Le nom de la clé (`onlyBuiltDependencies` ou son successeur) et son fichier (`.npmrc` ou `pnpm-workspace.yaml`) se lisent dans la documentation de la version de pnpm retenue, le jour du ticket. Corepack : Node 25 et suivantes peuvent ne plus l'embarquer ; le ticket vérifie comment pnpm s'installe avec la Node retenue (corepack ou autre) et l'écrit dans `skills/monorepo/socle-monorepo/references/racine/README.md`, § Prérequis (ligne pnpm, l. 94) et § Démarrage (bloc de `pnpm install`, l. 100-102) ; la commande `installer` du `config.yml` s'y aligne, par ce chantier ou par le ticket 1 du chantier 2 (A-11 ; A-17 de la spec du chantier 2). Raison : fait 6 ; le ticket le prouve sur le dépôt jouet.
- A-9 — Expo monte au SDK 58 avec les versions de son `bundledNativeModules.json`, jamais `latest` ; NativeWind reste en 4 / Tailwind 3 tant que NativeWind 5 est en rc. Raison : fait 5.
- A-10 — Le dépôt `skills` monte aussi son propre TypeScript et ESLint quand c'est nécessaire pour linter les gabarits (fait 7) ; ce n'est pas une dépendance nouvelle. Une dépendance **nouvelle** dans le `package.json` du dépôt `skills` attend l'accord humain : la session l'écrit à l'architecte et ne l'ajoute pas. vite et les peers déclarés dans les **gabarits** sont couverts par P-1.
- A-11 — Ce chantier ne touche pas à la CI (fichiers `ci/`, `.circleci/`, `MOBILE_CI.md`) : c'est le chantier 2. Il touche les `package.json` gabarits, `.nvmrc`, `packageManager`, les SKILL.md et les règles. Une exception, si le gabarit `.circleci/config.yml` du socle de la chaîne existe sur `main` à la livraison : sa ligne `cimg/node` et sa commande `installer` (A-17 de la spec du chantier 2). Raison : les deux chantiers vont en parallèle (P-1).
- A-12 — Version du plugin : mineure suivante de `main` à la livraison (A-3). Raison : un projet existant n'est pas touché ; un projet neuf part à jour.
- A-22 — postgres reste en 16 dans ce chantier (`skills/backend/socle-nest-hexagonal/references/squelette/compose.yaml`, l. 3). Le chantier 2 garde 16 aussi : une montée de postgres est hors programme. Raison : `compose.yaml` et l'image de CI bougent ensemble, et la CI est au chantier 2.
- A-23 — Catalogue pnpm : `catalog:` dans `skills/monorepo/socle-monorepo/references/racine/pnpm-workspace.yaml` pour react, react-dom, `@types/react`, typescript et zod. Versions : react, react-dom et `@types/react` à celle du bundle Expo ; typescript selon A-4 ; zod à la dernière 4. **Tous** les paquets qui les déclarent (racine, api, web, mobile, contracts, utils) les référencent par `catalog:`. Le mobile garde `expo.install.exclude: ["typescript"]` (`skills/mobile/socle-mobile-expo/references/squelette/apps/mobile/package.json`, l. 53-56). La preuve joue `expo install --check` (ou `--fix` en lecture) et le script `doctor` du mobile : ils doivent accepter `catalog:`. Sinon la session le dit, et react passe en version exacte, identique dans chaque paquet (repli écrit). Raison : des `^` d'un côté et une version exacte de l'autre résolvent deux versions (fait 5).

## Hors périmètre

- Les projets existants (le troisième projet, le deuxième projet, anchorpost…) : ils montent par leurs propres tickets.
- La CI (chantier 2).
