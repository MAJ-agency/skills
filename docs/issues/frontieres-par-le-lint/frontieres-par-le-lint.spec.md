# Le lint du socle backend contrôle les imports entre modules

État : demande du responsable du produit du 2026-12-23 ; pas encore validée par le produit.

## Le problème

Depuis la version 9.63.0 (#328), le gabarit `apps/api/CLAUDE.md` du socle backend dit ce qu'un module peut importer d'un autre module (§ « Golden rule — dependency direction », point « MUST — between modules »). Seule la revue le juge, par le critère S1 de `skills/chaine/revue-adversariale/references/criteres-socle.md`. Un import interdit n'est donc vu qu'à la relecture d'une PR, et seulement si le relecteur le voit.

Dans le premier projet, un audit a trouvé 69 fichiers qui importaient une classe concrète d'un autre module, sans qu'aucun contrôle ne les refuse (note de version 9.63.0).

## Faits établis

1. Le gabarit `skills/backend/socle-nest-hexagonal/references/squelette/apps/api/eslint.rules.mjs` contrôle les couches par `no-restricted-imports` : `domain/` et `application/` n'importent pas `infrastructure/`. Il ne contrôle rien entre deux modules d'une même couche.
2. `no-restricted-imports` compare des motifs de chemin écrits dans l'import. Il ne sait pas à quel module appartient le fichier qui importe, ni résoudre un chemin relatif (`../autre/…`) vers son module.
3. `eslint-plugin-boundaries` classe chaque fichier dans un élément (une couche, un module) d'après son chemin, et juge chaque import d'après l'élément du fichier et celui de sa cible. Avec `eslint-import-resolver-typescript`, il résout les alias de `tsconfig.json` et les chemins relatifs.
4. Les gabarits ne citent plus `eslint-plugin-boundaries` depuis la 9.63.0, parce que le socle ne l'installe pas.
5. L'ESLint racine posé par `socle-monorepo` (`references/racine/eslint.config.mjs`) charge l'`eslint.rules.mjs` de chaque brique. Le banc `scripts/socle-pose-passe-son-gate.test.mjs` pose un socle et joue son lint en lisant les dépendances du plugin par un lien vers `node_modules`, sans installation. Aucun banc ne pose aujourd'hui le socle backend pour jouer son lint.
6. Le gabarit ne fixe pas le nom de fichier d'un port de repository sous `domain/<module>/spi/`.
7. Essai du 2026-12-23 sur un dépôt jouet (`eslint-plugin-boundaries` 7.4.5, `eslint-import-resolver-typescript` 4.4.6, ESLint 9.39.5, les deux paquets installés dans `apps/api` par pnpm) : le plugin déduit le module du nom du dossier, sans liste de modules, et juge de la même façon un alias, un chemin relatif, un `import type` et un `export … from`.
8. Le même essai montre deux pièges. Sans racine déclarée (réglage `boundaries/root-path`), le plugin lit ses motifs depuis le dossier courant : lancé depuis `apps/api`, comme le fait le script `lint` du service, il ne refuse plus rien et sort en succès. Et un motif de négation (`!(*.repository).ts`) refuse aussi les ports permis de `spi/`.

## Ce qui change, vu par le produit

- Dans un projet posé par le socle backend, `pnpm lint` refuse un import d'un autre module que la liste du point « MUST — between modules » ne permet pas. Son message cite cette liste.
- Un projet qui assouplit la liste par une ADR change la configuration du lint au même endroit, et le lint suit l'ADR.

## Règles

1. **Le lint refuse un import interdit entre modules.** Il refuse, entre deux modules différents, tout import vers autre chose que les cibles de la décision 6, quelle que soit la couche du fichier qui importe, fichiers de test compris.
2. **Un chemin relatif se juge comme un alias.** `../autre/…` qui sort d'un module est jugé d'après le module de sa cible.
3. **La configuration suit la liste du gabarit.** Les cibles permises entre modules et leurs exceptions sont écrites une seule fois, en tête de l'`eslint.rules.mjs` du service, avec un renvoi au point « MUST — between modules ». Un projet qui permet davantage ajoute une cible ou retire une exception, avec l'identifiant de son ADR en commentaire.

## Décisions de conception

1. **Les dépendances** (`eslint-plugin-boundaries`, `eslint-import-resolver-typescript`) entrent dans les `devDependencies` de `apps/api/package.json` du gabarit, à la dernière version publiée vérifiée sur npm, comme les autres dépendances des socles (`docs/issues/socles-a-jour-versions/`). La configuration vit dans `apps/api/eslint.rules.mjs`, jamais dans l'ESLint racine, qui ne connaît aucune stack.
2. **Les éléments.** Un module est un dossier de premier niveau d'une couche (`domain/<module>`, `application/<module>`, `infrastructure/<module>`), comme le dit le gabarit. Quatre dossiers ne sont pas des modules : `domain/shared/`, `infrastructure/app/`, `infrastructure/providers/` et `infrastructure/shared/`. Le gabarit oublie le dernier, que le squelette pose pourtant (journal, horloge, identifiants, filtre d'erreurs). Un fichier hors des trois couches (`main.ts`, `app.module.ts`, `config/`, `health/`…) n'appartient à aucun module.
3. **Le port de repository se reconnaît à son nom de fichier.** Le gabarit nomme `<entité>.repository.ts` un port de repository sous `domain/<module>/spi/`, et le lint refuse ce fichier depuis un autre module. Un port écrit pour les autres modules porte un autre nom.
4. **La revue garde ce que le lint ne voit pas.** Tout fichier `*.module.ts` peut importer un adaptateur de `infrastructure/providers/`, et le lint ne sait pas à quel module cet adaptateur sert. Un module qui déclare le provider d'un autre module (`{ provide: X, useClass: AutreAdaptateur }`) reste donc jugé par la revue. Le critère S1 dit que le lint contrôle les imports entre modules, et garde ce cas.
5. **La configuration ne liste pas les modules.** Elle décrit les dossiers, et le plugin déduit le module d'un fichier du nom de son dossier. Un module créé dans le projet est contrôlé dès son premier fichier, sans modification de la configuration. Ce qui diffère d'un projet à l'autre est écrit en tête de l'`eslint.rules.mjs` du service : les cibles permises entre modules et leurs exceptions (décision 6), et les dossiers qui ne sont pas des modules (décision 2).
6. **Les cibles permises depuis un autre module**, en dossiers : `domain/<module>/api/`, `spi/`, `models/`, `errors/` et `events/` ; `application/<module>/ports/` ; `infrastructure/<module>/*.module.ts`. Une seule exception, refusée : `*.repository.ts` sous `spi/` (décision 3). Tout le reste est refusé, dont `domain/<module>/services/` et les interfaces de mapper sous `application/<module>/<feature>/<action>/ports/`. Une fonction pure partagée avec un autre module vit donc sous `models/`. `events/` est permis parce qu'un module s'abonne aux événements de domaine d'un autre.
7. **La racine est déclarée.** `eslint.rules.mjs` donne au plugin la racine du dépôt et au résolveur le `tsconfig.json` du service par des chemins absolus, calculés depuis l'emplacement du fichier (fait 8). Le lint rend le même résultat depuis la racine et depuis `apps/api`.
8. **Ce qui est hors module n'est pas jugé par cette règle**, ni comme fichier qui importe, ni comme cible. Par exemple, `infrastructure/app/` compose les modules, et un adaptateur de `infrastructure/providers/` implémente le port de repository de son module. Un import que le résolveur ne trouve pas n'est pas jugé non plus : `tsc` le refuse déjà.

## Hors périmètre

- Les règles de lint de la couche infrastructure (un contrôleur n'importe ni Kysely ni un repository, seul un `*.module.ts` importe un adaptateur concret) : une décision à part.
- Les projets déjà posés : chacun reçoit la configuration par son propre ticket.
- Un projet qui n'utilise pas le gabarit `socle-nest-hexagonal` garde ses propres contrôles.

## Tickets

- [`issues/1-installer-eslint-plugin-boundaries-dans-le-socle-backend.issue.md`](issues/1-installer-eslint-plugin-boundaries-dans-le-socle-backend.issue.md)
