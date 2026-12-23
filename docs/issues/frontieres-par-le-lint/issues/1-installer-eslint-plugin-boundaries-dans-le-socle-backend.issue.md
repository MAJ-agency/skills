# Le socle backend installe eslint-plugin-boundaries et contrôle les imports entre modules

Status: ready-for-agent
Type: task
Modèle: sonnet — une configuration de lint et son banc ; les décisions sont prises dans la spec.
Blocked by: aucun
Dépendances: `eslint-plugin-boundaries` et `eslint-import-resolver-typescript`, en `devDependencies` du `package.json` racine du plugin, pour le banc (fait 5 de la spec), et dans le gabarit `apps/api/package.json`
Fichiers chauds: `skills/backend/socle-nest-hexagonal/references/squelette/apps/api/eslint.rules.mjs`, `skills/backend/socle-nest-hexagonal/references/squelette/apps/api/package.json`, `skills/backend/socle-nest-hexagonal/references/api/CLAUDE.md`, `skills/backend/socle-nest-hexagonal/references/api/docs/ARCHITECTURE_GUIDELINES.md`, `skills/backend/socle-nest-hexagonal/SKILL.md`, `skills/chaine/revue-adversariale/references/criteres-socle.md`, `skills/monorepo/socle-monorepo/references/methode/pare-feu-ci.md`, `package.json`, `pnpm-lock.yaml`, `scripts/frontieres-entre-modules.test.mjs`, `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`, `graphify-out/`

Spec : [`../frontieres-par-le-lint.spec.md`](../frontieres-par-le-lint.spec.md) (faits 1 à 8, règles 1 à 3, décisions 1 à 8). Part de `main`.

## Le besoin

La spec, § « Le problème » et « Faits établis ».

## Quand le ticket est fait

1. **Les dépendances** : les deux paquets sont dans les `devDependencies` du gabarit `apps/api/package.json`, à la dernière version publiée, vérifiée sur npm le jour du ticket et citée dans la PR (décision 1).
2. **La configuration** : `apps/api/eslint.rules.mjs` déclare les éléments de la décision 2 et la règle de dépendances du plugin, avec la racine et le résolveur de la décision 7. Elle ne nomme aucun module (décision 5). Trois listes sont écrites une seule fois, en tête du fichier, et la règle les lit : les dossiers hors module, les cibles permises entre modules, leurs exceptions (décision 6). Un commentaire renvoie au point « MUST — between modules » de `apps/api/CLAUDE.md` et dit comment un projet l'assouplit (règle 3). Le message de refus cite ce point.
3. **Le nom du port de repository** : le gabarit nomme `<entité>.repository.ts` un port de repository sous `domain/<module>/spi/` (décision 3), là où `apps/api/CLAUDE.md` et `ARCHITECTURE_GUIDELINES.md` décrivent les ports SPI et leur arbre.
4. **Le banc** : `scripts/frontieres-entre-modules.test.mjs`, nouveau, pose le socle backend dans un dépôt jouet, sans installation ni réseau, en lisant les dépendances par le lien `node_modules`, comme `scripts/socle-pose-passe-son-gate.test.mjs`. Il joue le lint deux fois, par `eslint .` à la racine et par `eslint src` depuis `apps/api`, et attend le même résultat (décision 7).

   a. Le socle posé passe le lint.

   b. Chaque import ci-dessous est refusé, et le message cite « MUST — between modules » :
   - `application/a/` importe la classe d'un service de `application/b/services/`, par l'alias ;
   - le même import, par un chemin relatif (`../b/services/…`) ;
   - `application/a/` importe par `import type` le port `domain/b/spi/<entité>.repository.ts` ;
   - `application/a/` importe une interface de mapper de `application/b/<feature>/<action>/ports/` ;
   - `domain/a/` importe `domain/b/services/`, et le réexporte par `export … from` ;
   - `infrastructure/a/` importe un contrôleur de `infrastructure/b/` ;
   - un fichier `*.spec.ts` de `application/a/` importe la classe d'un service de `application/b/services/` ;
   - un troisième module `c`, créé après la pose sans toucher à `eslint.rules.mjs` : `application/c/` importe la classe d'un service de `application/b/services/`, et `application/a/` celle d'un service de `application/c/services/` (décision 5).

   c. Chaque import ci-dessous passe :
   - depuis `application/a/` : `application/b/ports/`, `domain/b/api/<feature>/`, un port de `domain/b/spi/` qui n'est pas un `*.repository.ts`, `domain/b/models/`, `domain/b/errors/`, `domain/b/events/`, `domain/shared/`, et le port de repository de son propre module `domain/a/spi/` ;
   - depuis `infrastructure/a/a.module.ts` : `infrastructure/b/b.module.ts` et un adaptateur de `infrastructure/providers/` ;
   - depuis chacun des quatre dossiers hors module, un import que la règle refuserait à un module, par exemple un contrôleur de `infrastructure/b/` depuis `infrastructure/app/`, ou `domain/b/spi/<entité>.repository.ts` depuis `infrastructure/providers/` ; et, depuis `infrastructure/a/`, un fichier de chacun de ces quatre dossiers (décision 8) ;
   - depuis `src/app.module.ts`, hors des trois couches, un contrôleur de `infrastructure/b/` (décision 2) ;
   - depuis `application/a/`, un import introuvable de `@application/b/` (décision 8).

   d. Un projet assouplit la liste (règle 3). Le banc retire du fichier posé l'exception `*.repository.ts` : l'import du port de repository de `b` depuis `application/a/` passe, et celui de la classe d'un service de `b` reste refusé. Puis il ajoute la cible `domain/*/services/**` : l'import de `domain/b/services/` depuis `application/a/`, refusé avant, passe.

   e. Les deux paquets sont dans les `devDependencies` du `apps/api/package.json` posé : le lien `node_modules` ne le prouve pas.
5. **Le skill** : l'étape de `SKILL.md` qui vérifie que les gardes de couche mordent ajoute une sonde entre deux modules, à créer, voir échouer, puis supprimer.
6. **La documentation** : le point « MUST — between modules » de `apps/api/CLAUDE.md` nomme les dossiers permis et l'exception de la décision 6 (il ne cite aujourd'hui ni les événements de domaine, ni le dossier des fonctions pures partagées) et compte `infrastructure/shared/` parmi les dossiers qui ne sont pas des modules (décision 2). `apps/api/CLAUDE.md` dit que le lint contrôle les imports entre modules (§ « Golden rule » et § « Contract boundaries »), `ARCHITECTURE_GUIDELINES.md` aussi, `pare-feu-ci.md` de `socle-monorepo` nomme le plugin parmi ce que contrôle le lint d'un service, et le critère S1 dit ce que le lint contrôle et ce que la revue garde (décision 4).
7. **Plugin** : version mineure suivante de `main` à la livraison, avec sa note dans `NOTES-DE-VERSION.md`, qui dit qu'un projet déjà posé reçoit la configuration par son propre ticket (hors périmètre de la spec) et ce qu'il copie : les deux dépendances, le bloc de `eslint.rules.mjs`, et les trois listes adaptées à son arbre et à ses ADR.

## Comments

- 2026-12-23 — Relu seul avant le code, premier passage : six bloquants, corrigés — maj-skills:axe-de-relecture, Sonnet.
- 2026-12-23 — Relu seul avant le code, second passage : quatre bloquants et un doute, corrigés — maj-skills:axe-de-relecture, Sonnet.
