# Le lint du socle backend contrôle les imports de la couche infrastructure

Status: Fait — PR #363
Type: task
Modèle: sonnet — une configuration de lint et son banc ; les décisions sont prises dans la spec, et l'essai a montré la forme qui marche.
Blocked by: aucun (le ticket 1 est dans `main`)
Dépendances: aucune nouvelle
Fichiers chauds: `skills/backend/socle-nest-hexagonal/references/squelette/apps/api/eslint.rules.mjs`, `skills/backend/socle-nest-hexagonal/references/api/CLAUDE.md`, `skills/backend/socle-nest-hexagonal/references/api/docs/ARCHITECTURE_GUIDELINES.md`, `skills/chaine/revue-adversariale/references/criteres-socle.md`, `skills/monorepo/socle-monorepo/references/methode/pare-feu-ci.md`, `scripts/frontieres-entre-modules.test.mjs`, `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`, `graphify-out/`

Spec : [`../frontieres-par-le-lint.spec.md`](../frontieres-par-le-lint.spec.md) (faits 9 et 10, règles 4 et 5, décisions 9 à 13). Part de `main`.

## Le besoin

La spec, faits 9 et 10.

## Quand le ticket est fait

1. **La configuration** : `apps/api/eslint.rules.mjs` applique les règles 4 et 5. La liste des dossiers d'adaptateurs concrets (décision 9) est écrite une seule fois, en tête du fichier, avec les trois autres, et les deux règles la lisent. Un commentaire dit comment un projet l'adapte. La règle 4 a son propre bloc `no-restricted-imports`. Les politiques de la règle 5 s'ajoutent au bloc « Entre deux modules » : ESLint remplace les options d'une règle quand un second bloc la déclare pour les mêmes fichiers.
2. **Les messages** : chaque refus cite la section de `apps/api/CLAUDE.md` qui porte la règle, « Golden rule » pour la règle 5 et « Infrastructure » pour la règle 4. Un import entre deux modules garde le message du ticket 1, « MUST — between modules », auquel s'ajoute celui de la règle 4 quand elle le refuse aussi (décision 10).
3. **Le banc** : `scripts/frontieres-entre-modules.test.mjs` reçoit les cas ci-dessous. Comme aujourd'hui, chaque lint est joué depuis la racine et depuis `apps/api`, avec le même résultat. Pour chaque refus, le banc vérifie aussi que le message cite la section attendue (point 2).

   a. Le squelette posé passe toujours le lint, et les cas du ticket 1 gardent leur résultat.

   b. Chaque import ci-dessous est refusé :
   - un contrôleur de `infrastructure/a/` importe `kysely` ; `kysely/helpers/postgres` ; `@db/types` ; le même fichier de `src/db/` par un chemin relatif ; le port `domain/a/spi/<entité>.repository.ts` de son propre module ;
   - un contrôleur de `infrastructure/a/` importe la classe d'un repository de `infrastructure/providers/` ; un planificateur (`scheduler/`) de `infrastructure/a/` l'importe par un chemin relatif ;
   - un fichier de `infrastructure/app/` et un fichier de `infrastructure/shared/`, qui ne sont pas des `*.module.ts`, importent cette même classe ;
   - un fichier `*.spec.ts` de `infrastructure/a/` importe cette même classe (décision 13) ;
   - un contrôleur de `infrastructure/a/` importe le port `domain/b/spi/<entité>.repository.ts` d'un autre module : les messages sont celui du ticket 1 et celui de la règle 4. Quand le banc retire l'exception du ticket 1, ce contrôleur reste refusé par la règle 4 (décision 10).

   c. Chaque import ci-dessous passe :
   - un contrôleur de `infrastructure/a/` importe un port de `domain/a/api/`, et un port de `domain/a/spi/` qui n'est pas un `*.repository.ts` (décision 11) ;
   - `infrastructure/a/a.module.ts` importe `kysely`, le port de repository de `domain/a/spi/` et la classe d'un repository de `infrastructure/providers/` ;
   - un repository de `infrastructure/providers/` importe `kysely`, `@db/types`, le port qu'il implémente et un fichier voisin ; son fichier `*.spec.ts` l'importe ;
   - un fichier de `infrastructure/app/` et un fichier de `infrastructure/shared/` importent `kysely`, `@db/types` et un port de repository (décision 12) ;
   - un fichier de `src/health/` importe `kysely` et une classe de `infrastructure/providers/` (décision 12).

   d. Un projet range ses repositories dans leur module : le banc ajoute à la liste le motif `infrastructure/*/**/*.repository{,.spec}.ts`, puis écrit `infrastructure/a/a.repository.ts`, qui importe `kysely` et le port de repository de `domain/a/spi/`.
   - Passent : ce fichier ; `infrastructure/a/a.module.ts`, un `*.module.ts` de `infrastructure/app/` et le test voisin `a.repository.spec.ts`, qui l'importent ; ce test importe aussi `kysely`.
   - Sont refusés : un fichier de `infrastructure/app/` et un fichier de `infrastructure/shared/`, qui ne sont pas des `*.module.ts` et qui l'importent ; un contrôleur de `infrastructure/a/` qui l'importe par un chemin relatif (option `checkInternals`, fait 10), et, depuis `infrastructure/b/`, un `*.module.ts` et un `*.repository.ts` qui l'importent, avec le message du ticket 1 (décision 10).
4. **La documentation** : `apps/api/CLAUDE.md` dit, au point « concrete adapter classes » de « Golden rule » et dans « Infrastructure », ce que le lint contrôle et où adapter la liste, et sa section « Infrastructure » énonce l'interdiction de la règle 4, qui n'y est pas écrite. Sa dernière phrase de « Contract boundaries », `ARCHITECTURE_GUIDELINES.md`, `pare-feu-ci.md` de `socle-monorepo` et le critère S1 suivent. S1 garde les cas de la décision 12.
5. **Plugin** : version mineure suivante de `main` à la livraison, avec sa note dans `NOTES-DE-VERSION.md`, qui dit ce qu'un projet déjà posé copie par son propre ticket, et qu'il adapte d'abord la liste des dossiers d'adaptateurs à son arbre.

## Comments

- 2026-12-23 — Relu seul avant le code, premier passage : deux bloquants et un doute, corrigés — maj-skills:axe-de-relecture, Sonnet.
- 2026-12-23 — Relu seul avant le code, second passage : trois bloquants, corrigés et mesurés dans l'essai du fait 10, sans troisième passage — maj-skills:axe-de-relecture, Sonnet.
- 2026-12-26 — Au codage : la règle 4 écrite dans son propre bloc, indépendante de la règle 1. Écrite comme prévu, elle laissait un contrôleur importer le port de repository d'un autre module dans un projet qui permet ce port entre modules. Décision 10, points 1, 2 et 3b corrigés.
