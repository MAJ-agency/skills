---
name: socle-nest-hexagonal
description: Amorce un backend NestJS hexagonal complet dans un monorepo — le service, ses paquets de contrats, ses règles d'architecture verrouillées par la machine, sa documentation et les tickets de ce qui reste à trancher. Pose la racine du monorepo via socle-monorepo si elle n'existe pas. Use when starting a new backend project, scaffolding a NestJS service, or adding an API to an existing monorepo.
---

# Socle NestJS hexagonal

Amorce un backend NestJS qui démarre, ses règles d'architecture, ses gardes de couche et ce qui reste à trancher — dans un monorepo dont la racine est posée par `/maj-skills:socle-monorepo`.

**Ce socle ne contient aucune règle métier**, et n'en contiendra jamais : il ne porte que de la configuration, de l'architecture et de la méthode. Le métier arrive après, par le grilling.

Tous les gabarits vivent dans [`references/`](references/). Les copier **verbatim** puis substituer les placeholders : ce sont des fichiers éprouvés, pas des suggestions à reformuler.

## Avant de commencer — vérifier le terrain

1. **La racine est-elle posée ?** Si `pnpm-workspace.yaml` est absent, **invoquer `/maj-skills:socle-monorepo`** avec `api` comme seul service : il pose la racine, l'outillage, la méthode, les contrats, puis revient ici. Ne pas poser la racine à la main.
2. **Les contrats sont-ils posés ?** Si `packages/contracts/` est absent, **invoquer `/maj-skills:socle-contrats`** : l'API en dépend (`ErrorDto`, document OpenAPI).
3. Si `apps/api/` existe déjà, **s'arrêter et demander** : appliquer le socle par-dessus écraserait des fichiers.
4. Les placeholders (`{{PROJET}}`, `{{PROJET_SNAKE}}`, `{{SCOPE}}`, `{{TITRE}}`, `{{DESCRIPTION}}`, `{{LANGUE}}`, `{{DATE}}`) sont ceux fixés par `socle-monorepo`. S'ils ne sont pas dans la conversation, les relire dans `package.json` (`name`, `description`) et `CLAUDE.md` (titre, langue).

## Étape 1 — les deux questions

**Si `socle-monorepo` les a déjà posées, ne pas les reposer** : les réponses sont dans la conversation. Sinon, poser les deux en un tour, chacune avec sa recommandation, puis attendre :

1. **Multi-tenance** — le service isole-t-il des organisations clientes dans une même base ? _(Recommandé : **non**.)_ Elle décide de la signature du port de transaction, d'une colonne sur chaque table et d'un gate CI.
2. **Gestion de rôles** — plusieurs profils aux droits différents ? _(Recommandé : **non**.)_ Indépendante de la première.

Chaque réponse choisit une **branche** dans les fichiers qui en portent deux, entre marqueurs `<!-- ══ TENANT-A ══ -->` / `TENANT-B` et `ROLES-A` / `ROLES-B` : `ADR_ALL_ARC-2`, `apps/api/CLAUDE.md`, `ARCHITECTURE_GUIDELINES.md`, les tickets `4` et `5`, les règles `references/rules/*`. **Garder la branche choisie, supprimer l'autre et les marqueurs**, dans chaque fichier, à la copie — y compris quand un marqueur tombe au milieu d'un bloc de code ou d'une liste. Un fichier livré avec ses deux branches n'a rien décidé. Cas limite : `rules/isolation-tenant.md` est **entièrement** sous `TENANT-B` — en mono-tenant, il ne reste rien, donc **ne pas le copier**.

> **Ne pas poser d'autres questions ici.** L'hébergement, la nature du client, l'authentification, la base de données : tout ça part en tickets à l'étape 4. Les poser maintenant, c'est demander d'arbitrer avant de savoir.

## Étape 2 — poser le service

Copier `references/` vers le dépôt selon cette table, puis substituer les placeholders **dans tous les fichiers copiés**.

| Source                              | Destination                                        |
| ----------------------------------- | -------------------------------------------------- |
| `references/squelette/apps/api/*`   | `apps/api/` — dont `eslint.rules.mjs`, chargé par l'ESLint racine |
| `references/squelette/compose.yaml` | `compose.yaml` (racine) — PostgreSQL local          |
| `references/squelette/scripts/db/demarrer-local.sh` | `scripts/db/demarrer-local.sh` — allume la base de `compose.yaml`, avec ou sans Docker (session cloud) ; exécutable |
| `references/api/CLAUDE.md`          | `apps/api/CLAUDE.md`                               |
| `references/api/docs/*`             | `apps/api/docs/`                                   |
| `references/adr/ADR_ALL_ARC-2-*`         | `docs/adr/` — **après avoir tranché ses deux sections** (isolation, rôles) |
| `references/tickets/*`              | `docs/features/socle/all/issues/SPEC_ALL_SOC-1-socle.<NN>.issue.md` (`socle-monorepo` étape 6) |
| `references/rules/*`                | `.claude/rules/` — règles à portée de chemins (`paths:`), chargées par Claude Code quand on touche la base ou le tenant ; **une branche par marqueur**, et `isolation-tenant.md` n'existe qu'en multi-tenant |

Puis **composer les fichiers partagés du dépôt** — chaque fragment s'insère **immédiatement au-dessus** du marqueur de sa zone, sans supprimer le marqueur :

| Fragment                                          | Fichier            | Zone                             |
| ------------------------------------------------- | ------------------ | -------------------------------- |
| `references/fragments/claude-md-routing.md`       | `CLAUDE.md`        | `<!-- socle:routing -->`          |
| `references/fragments/claude-md-avant-code.md`    | `CLAUDE.md`        | `<!-- socle:avant-code -->`       |
| `references/fragments/readme-ou-vit-quoi.md`      | `README.md`        | `<!-- socle:ou-vit-quoi -->`      |
| `references/fragments/readme-prerequis.md`        | `README.md`        | `<!-- socle:prerequis -->`        |
| `references/fragments/readme-demarrage.md`        | `README.md`        | `<!-- socle:demarrage -->`        |
| `references/fragments/readme-commandes.md`        | `README.md`        | `<!-- socle:commandes -->`        |
| `references/fragments/readme-lire-ensuite.md`     | `README.md`        | `<!-- socle:lire-ensuite -->`     |
| `references/fragments/readme-regles.md`           | `README.md`        | `<!-- socle:regles -->`           |
| `references/fragments/readme-regles-transverses.md` | `README.md`      | `<!-- socle:regles-transverses -->` |
| `references/fragments/tests-types.md`             | `.claude/rules/tests.md` | `<!-- socle:tests -->`       |
| `references/fragments/tests-commandes.md`         | `.claude/rules/tests.md` | `<!-- socle:tests-commandes -->` |
| `references/fragments/env.example.txt`            | `.env.example`     | **en fin de fichier**             |
| `references/fragments/prettierignore.txt`         | `.prettierignore`  | **en fin de fichier**             |

**Ne pas créer** `apps/api/src/db/` ni `docs/architecture/` : ils naissent avec leur premier fichier.

Détail de ce que contient le squelette et pourquoi : [`references/CONTENU.md`](references/CONTENU.md).

## La règle — chaque variable exigée en production atteint chaque conteneur

**Chaque variable que la configuration exige en production est fournie à chaque conteneur ou job qui lance l'API** : le service, le job de migrations, une tâche planifiée — tout ce qui démarre la même image passe par la même validation au démarrage. Cas vécu sur un projet : une PR a rendu deux variables obligatoires en production ; un job de migrations qui lance la même image ne les recevait pas, et les fichiers de déploiement n'étaient pas dans le diff. Aucun relecteur ne pouvait le voir ; le job aurait échoué au premier déploiement.

La règle ne dépend d'aucun outil de déploiement ; la machine la tient en trois morceaux, posés avec le squelette :

- **La liste vient du schéma.** `productionRequiredVariables` (`apps/api/src/config/env-configuration.ts`) : les variables dont le schéma refuse l'absence, ni `.default()` ni `.optional()`. Jamais une liste recopiée.
- **Le format et l'emplacement des fichiers de déploiement se déclarent** dans `apps/api/src/config/deployment.ts`. Si l'hébergement est déjà décidé à la pose (le ticket `2` est converti en ADR), les déclarer tout de suite ; sinon `format: null`.
- **Le test** `apps/api/src/config/deployment-env.spec.ts` lit les fichiers déclarés par le **lecteur de leur format**, retient tout conteneur qui lance l'image de l'API, et nomme chaque variable qui manque à chacun. Sans format déclaré, il est un `it.todo` qui cite `SPEC_ALL_SOC-1.02` : visible dans chaque `pnpm test`, accepté par `tests-creux` parce qu'il porte son ticket, jamais un test sauté en silence.

Un lecteur est fourni : **Docker Compose** (`apps/api/src/utils/tests/deployment/compose-reader.ts`, YAML lu sans dépendance par un sous-ensemble qui refuse ce qu'il ne sait pas lire). Un autre format (manifestes Kubernetes, gabarits d'infrastructure, fichier de plateforme) : écrire son lecteur à côté, selon le contrat que décrit `production-variables.ts`, l'ajouter à `DeploymentDeclaration` et au `switch` du test — le typage refuse un format sans lecteur —, et le prouver par un test qui échoue quand on retire une variable d'un conteneur. Une fois le format déclaré, les fichiers de déploiement deviennent des entrées de la tâche `test` de l'API, sinon le cache de Turborepo rejoue un vert sur un fichier de déploiement modifié — `apps/api/turbo.json`, chemins adaptés :

```json
{ "extends": ["//"], "tasks": { "test": { "inputs": ["$TURBO_DEFAULT$", "$TURBO_ROOT$/deploy/**"] } } }
```

## Étape 3 — vérifier, puis seulement conclure

Ne pas annoncer que ça marche sans l'avoir constaté :

```bash
pnpm install
pnpm --filter @<scope>/<projet>-api openapi:emit   # émet apps/api/openapi.json — AVANT le premier check, sinon openapi:check le déclare absent
pnpm check                                         # build · lint · typecheck · cycles · gates (check:arch + openapi:check)
pnpm --filter @<scope>/<projet>-api dev            # puis curl localhost:3000/health
```

`openapi.json` est généré, jamais édité à la main, et **committé** : c'est le témoin que `openapi:check` compare aux schémas Zod à chaque `pnpm check`.

Si la chaîne est posée (`scripts/docs/index-generes.json` existe), y ajouter l'entrée `{ "chemin": "apps/api/openapi.json", "commande": "pnpm --filter @<scope>/<projet>-api openapi:emit", "verification": "pnpm --filter @<scope>/<projet>-api openapi:check" }`.

Si la chaîne est posée et que la clé `ci` de `.claude/chaine.json` porte `sansApi`, dire à la personne que la repose des réglages de CI est à faire, avec l'architecte (skill `architecte`, « La repose des réglages de CI ») : les questions sur les tests de base de données ne lui ont pas encore été posées. Ce skill ne pose pas les questions lui-même.

`openapi:check` est aussi ce qui fait charger les sources de `packages/contracts` **par Node**, en direct : si les contrats ont été posés avant l'API, **rejouer ici la sonde de barrel** de `socle-contrats` (son étape 3 : `src/probe-sujet.ts` ré-exporté avec l'extension `.ts`, `pnpm check`, retrait) — elle n'avait pas encore d'API pour prouver le chargement.

Vérifier aussi que **les gardes de couche mordent** — c'est ce qui distingue une règle écrite d'une règle appliquée. Créer un fichier de sonde important `Logger` depuis `@nestjs/common` dans `application/`, confirmer que `pnpm lint` échoue, **puis le supprimer**. Si le lint ne mord pas, c'est que `apps/api/eslint.rules.mjs` n'est pas chargé par l'ESLint racine. Même geste **entre deux modules** : une classe exportée par `application/sonde-b/services/sonde.service.ts`, importée depuis `application/sonde-a/`, doit faire échouer `pnpm lint` à la racine **et** `pnpm --filter @<scope>/<projet>-api lint`, avec un message qui cite « MUST — between modules » ; puis supprimer les deux dossiers.

Vérifier que la règle de déploiement est tenue : sans format déclaré, `pnpm --filter @<scope>/<projet>-api test` affiche **un `todo`** (`deployment-env.spec.ts`, `SPEC_ALL_SOC-1.02`) ; avec un format déclaré, le test passe, puis **échoue** quand on retire une variable exigée d'un conteneur des fichiers de déploiement (le retrait s'annule ensuite).

Contrôler enfin qu'il ne reste **aucun placeholder `{{…}}`** (chercher `{{[A-Z_]+}}` — les doubles accolades JSX ne comptent pas) dans les fichiers posés, que les marqueurs `<!-- socle:… -->` sont toujours dans `README.md` et `CLAUDE.md`, et qu'**aucun marqueur de branche `══` ne subsiste** dans `apps/api/`, `docs/` ni `.claude/rules/`.

## Étape 4 — déposer les tickets

Les gabarits de `references/tickets/` deviennent `docs/features/socle/all/issues/`, dans la plage `4`–`6` réservée à l'API : couche base de données, authentification, journal d'audit. Les tickets transverses (`1` domaine, `2` hébergement, `3` client, `7` CI, `8` observabilité, `9` règles métier) sont déposés par `socle-monorepo`, qui ne les pose pas tous dans un projet sans `api` (son étape 6).

**L'API ajoutée plus tard.** Pendant la pose initiale, `socle-monorepo` seul les copie, à son étape 6. Quand `docs/features/socle/all/issues/` existe déjà, copier ici ceux des tickets `2`, `3` et `8` qui manquent (ni dans `issues/`, ni dans `issues/archive/`), depuis les gabarits `skills/monorepo/socle-monorepo/references/tickets/` du plugin, sous le nom et avec les substitutions de son étape 6, sauf si une ADR du projet a déjà tranché leur question (un ticket `3` converti en `ADR_ALL_ARC-3`, par exemple). Les ajouter à l'ordre des tickets de la spec du socle.

**Adapter chaque ticket à ce qui est déjà connu du projet.** Un ticket qui pose une question déjà tranchée est du bruit : le supprimer, ou le convertir en ADR. Si `socle-monorepo` a converti le ticket `3` en ADR (un client web ou mobile est installé), faire pointer `5` vers cette ADR.

Le `todo` de `deployment-env.spec.ts` cite `SPEC_ALL_SOC-1.02` (l'hébergement) : si ce ticket est supprimé ou converti en ADR, l'hébergement est connu — déclarer le format de déploiement dans `apps/api/src/config/deployment.ts` au lieu de laisser un `todo` qui cite un ticket absent.

**Ne pas commiter** : l'historique est écrit par `socle-monorepo` à la fin, une fois tous les services posés.

## Ce que ce skill ne fait pas

- **Aucune règle métier.** Ni entité, ni use case, ni code d'erreur de domaine. La table de correspondance code → statut HTTP est livrée **vide**, avec sa procédure d'ajout.
- **Aucune couche base de données.** L'environnement valide `DATABASE_URL`, mais rien ne s'y connecte : le schéma dépend d'un domaine qui n'existe pas encore. C'est le ticket `4`.
- **Aucun front.** Un client a son propre skill.
- **Aucune décision d'hébergement**, donc `trust proxy` reste non configuré — le défaut échoue du bon côté.
- **Ni racine, ni méthode, ni outillage** : c'est `socle-monorepo`. **Ni contrats** : c'est `socle-contrats`, l'API les consomme.

## Anti-patterns

| Tentation                                            | Pourquoi c'est faux                                                                       |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| « Je reformule les gabarits à ma sauce »             | Ce sont des règles éprouvées. Les paraphraser en perd la précision.                          |
| « Je pose la racine moi-même, c'est trois fichiers » | La racine est une seule source, dans `socle-monorepo`. Deux copies divergent.                |
| « Je mets mes règles de couche dans l'ESLint racine » | La racine ne connaît aucune stack. Elles vivent dans `apps/api/eslint.rules.mjs`, un bloc par couche. |
| « Je pose `trust proxy: 1`, c'est l'usage »          | C'est inventer une topologie. Trop haut, l'attaquant choisit son IP.                         |
| « Je tranche l'authentification tout de suite »      | Sa forme dépend du client. Cookies pour un navigateur, jetons pour du mobile, rien pour un pass. |
| « J'ajoute la variable au schéma, le déploiement suivra » | Le job qui lance la même image n'est pas dans le diff. La variable entre dans chaque conteneur des fichiers de déploiement dans la même PR, et `deployment-env.spec.ts` le vérifie. |
| « Je liste les conteneurs de l'API à vérifier »      | Le conteneur oublié est celui qu'on n'a pas listé. Le lecteur retient tout ce qui lance l'image de l'API. |
| « J'annonce que le socle tourne »                    | Pas avant `pnpm check` vert et `/health` qui répond 200.                                      |
