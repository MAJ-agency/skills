# Le socle backend installe eslint-plugin-boundaries et contrôle les imports entre modules

Status: needs-triage
Type: task
Modèle: sonnet — une configuration de lint et son banc ; les décisions sont prises dans la spec.
Blocked by: aucun
Dépendances: `eslint-plugin-boundaries` et `eslint-import-resolver-typescript`, en `devDependencies` du `package.json` racine du plugin, pour le banc (fait 5 de la spec), et dans le gabarit `apps/api/package.json`
Fichiers chauds: `skills/backend/socle-nest-hexagonal/references/squelette/apps/api/eslint.rules.mjs`, `skills/backend/socle-nest-hexagonal/references/squelette/apps/api/package.json`, `skills/backend/socle-nest-hexagonal/references/api/CLAUDE.md`, `skills/backend/socle-nest-hexagonal/references/api/docs/ARCHITECTURE_GUIDELINES.md`, `skills/backend/socle-nest-hexagonal/SKILL.md`, `skills/chaine/revue-adversariale/references/criteres-socle.md`, `skills/monorepo/socle-monorepo/references/methode/pare-feu-ci.md`, `package.json`, `pnpm-lock.yaml`, `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`, `graphify-out/`

Spec : [`../frontieres-par-le-lint.spec.md`](../frontieres-par-le-lint.spec.md) (faits 1 à 6, règles 1 à 3, décisions 1 à 5). Part de `main`.

## Le besoin

La spec, § « Le problème » et « Faits établis ».

## Quand le ticket est fait

1. **Les dépendances** : les deux paquets sont dans les `devDependencies` du gabarit `apps/api/package.json`, à la dernière version publiée, vérifiée sur npm le jour du ticket et citée dans la PR (décision 1).
2. **La configuration** : `apps/api/eslint.rules.mjs` déclare les éléments de la décision 2 et la règle de dépendances du plugin, avec le résolveur TypeScript sur le `tsconfig.json` du service. Elle ne nomme aucun module (décision 5). La liste des dossiers qui ne sont pas des modules et celle des cibles permises entre modules sont écrites une seule fois, en tête du fichier, avec un renvoi au point « MUST — between modules » de `apps/api/CLAUDE.md` et la phrase qui dit comment un projet l'assouplit (règle 3). Le message de refus cite ce point.
3. **Le nom du port de repository** : le gabarit nomme `<entité>.repository.ts` un port de repository sous `domain/<module>/spi/` (décision 3), là où `apps/api/CLAUDE.md` et `ARCHITECTURE_GUIDELINES.md` décrivent les ports SPI et leur arbre.
4. **Le banc** : un banc nouveau pose le socle backend dans un dépôt jouet, sans installation ni réseau, en lisant les dépendances par le lien `node_modules`, comme `scripts/socle-pose-passe-son-gate.test.mjs`. Il vérifie que `pnpm lint` passe sur le socle posé, puis que chaque sonde ci-dessous le fait échouer, et que le message cite le point « MUST — between modules » :
   - un cas d'usage de `application/a/` qui importe la classe d'un service de `application/b/services/` ;
   - un fichier de `application/a/` qui importe `domain/b/spi/<entité>.repository.ts` ;
   - le même import écrit par un chemin relatif (`../../b/…`) ;
   - un fichier de `infrastructure/a/` qui importe un contrôleur de `infrastructure/b/` ;
   - un troisième module `c`, créé par le banc après la pose sans toucher à `eslint.rules.mjs`, dont un cas d'usage importe la classe d'un service de `application/b/services/`, puis un fichier de `application/a/` qui importe la classe d'un service de `application/c/services/` (décision 5).

   Et que ces imports passent : un port de `application/b/ports/`, un type de `domain/b/models/`, `infrastructure/b/b.module.ts` depuis `infrastructure/a/a.module.ts`, un fichier de `domain/shared/`.
5. **Le skill** : l'étape de `SKILL.md` qui vérifie que les gardes de couche mordent ajoute une sonde entre deux modules, à créer, voir échouer, puis supprimer.
6. **La documentation** : `apps/api/CLAUDE.md` dit que le lint contrôle les imports entre modules (§ « Golden rule » et § « Contract boundaries »), `ARCHITECTURE_GUIDELINES.md` aussi, `pare-feu-ci.md` de `socle-monorepo` nomme le plugin parmi ce que contrôle le lint d'un service, et le critère S1 dit ce que le lint contrôle et ce que la revue garde (décision 4).
7. **Plugin** : version mineure suivante de `main` à la livraison, avec sa note dans `NOTES-DE-VERSION.md`, qui dit qu'un projet déjà posé reçoit la configuration par son propre ticket (hors périmètre de la spec) et ce qu'il copie : les deux dépendances, le bloc de `eslint.rules.mjs`, et la liste des cibles adaptée à son arbre et à ses ADR.

## Comments
