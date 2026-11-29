# Ce que contient la racine, et pourquoi

Inventaire des gabarits du socle monorepo, avec la raison d'être de chacun. À lire quand une règle du socle paraît arbitraire. Ce que contient chaque **service** est décrit dans le `CONTENU.md` de son skill.

## Méthode — `methode/`

Cinq documents qui font autorité sur la façon de travailler.

| Fichier              | Ce qu'il porte                                                                                                                     |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `grilling.md`        | L'arbre de décision et sa **frontière** ; le déroulé par tours, chaque question accompagnée d'une recommandation et écrite pour se lire sans ouvrir le dépôt ; « les faits sont ton travail, les décisions sont celles de l'humain » ; le cycle `candidate → validated` qu'aucune machine ne franchit, la réalisation calculée ; le re-grilling daté d'une décision. |
| `decisions.md`       | Les **trois critères** pour écrire une ADR (difficile à défaire, surprenante, vrai arbitrage) ; le format MADR ; les règles de tenue du glossaire ; le registre de règles métier ; la documentation vivante en trois couches ; comment écrire pour un agent. |
| `nomenclature.md`    | La grammaire `<TYPE>_<CTX>_<TRI>-<n>` et ses six types, les contextes (`ALL` toujours écrit, un dossier `all/` toujours présent), l'arborescence de `docs/`, le registre des trigrammes et la procédure d'en créer un. |
| `conception.md`      | Le vocabulaire des **modules profonds** (module, interface, profondeur, couture, adapter, levier, localité) ; la boucle TDD et ses anti-patterns ; la revue sur deux axes. |
| `pare-feu-ci.md`     | « Aucun invariant critique ne dépend d'un relecteur » ; l'activation d'un gate **au sprint où apparaît la surface qu'il protège** ; le catalogue des gates, dont les deux branches du gate d'isolation. |

## Configuration — `racine/` et `husky/`

- **`package.json`** — les scripts orchestrés par Turborepo (`build`, `lint`, `typecheck`, `test`, `check:cycles`, `check:gates`) et `pnpm check` qui les enchaîne ; lint-staged. **`commitlint.config.mjs`** : Conventional Commits en français, en-tête à 120 caractères, corps libre, commits de fusion GitHub ignorés, liste d'en-têtes historiques tolérés par comparaison stricte. `check:gates` est le point d'accroche des gates propres à chaque brique (frontières d'architecture, dérive de contrat, cliquet de dette) : une brique qui en a expose un script `check:gates`, la racine n'a pas à le connaître. Aucune dépendance de service : chaque service porte les siennes.
- **`turbo.json`** — chaque tâche dépend de `^build` : sans ça, `typecheck` ment sur les paquets partagés non construits.
- **`eslint.config.mjs`** — les règles communes, et **le chargement des règles de chaque brique** depuis `packages/<paquet>/eslint.rules.mjs` et `apps/<service>/eslint.rules.mjs`. La racine ne connaît aucune stack. **Un seul bloc `no-restricted-imports` par groupe de fichiers** : en flat config, deux blocs qui matchent le même fichier ne fusionnent pas leurs options, le dernier écrase le premier. C'est un piège coûteux, d'où un bloc par couche, dans le fichier du service.
- **`tsconfig.base.json`** — strict, `noUncheckedIndexedAccess`, `noImplicitOverride`. Chaque brique l'étend.
- **`README.md` et `CLAUDE.md`** — génériques, avec des **zones d'insertion** `<!-- socle:… -->` où chaque service dépose ses lignes. Les marqueurs restent : ils permettent d'ajouter un service après coup.
- **`GLOSSARY.md`** — le glossaire, **qui se construit au grilling** ; le nom qu'attendent les skills de Matt Pocock, et l'entrée de chaque terme est son nom en code (`ADR_ALL_ARC-4`).
- **`.claude/settings.json`** — les marketplaces `mattpocock` et `maj` et leurs plugins activés, pour que Claude Code propose les skills à l'ouverture du dépôt. Sans hooks : `graphify claude install` ajoute les siens par-dessus.
- **`.claude/rules/dependances.md`** — la fiche transverse des dépendances, chargée par tout `package.json` : les peers (et dépendances optionnelles) qu'un outil posé exige sont déclarés dans le `package.json` qui pose l'outil (le cas fondateur : `vite` à côté de `vitest`), et React, react-dom, `@types/react`, TypeScript et Zod n'ont qu'une version, par le catalogue de `pnpm-workspace.yaml`.
- **`.claude/rules/tests.md`** — la fiche transverse des tests (nommage, tests creux interdits, couverture, propriétés, commandes), chargée par chemin dès qu'un test est lu ou écrit. Sa zone `<!-- socle:tests -->` ferme le tableau des types : chaque service y insère sa ligne à infrastructure. Branche `TENANT-B` pour les tests d'isolation.
- **`.env.example` et `.prettierignore`** — un en-tête générique ; chaque service ajoute son bloc en fin de fichier. `.prettierignore` porte aussi le bloc `socle:poses-du-plugin` : les dossiers de `scripts/` que les skills posent (`agent`, `chaine`, `docs`, `github`, `verify`), du code vendu que le projet ne modifie jamais et que la CI du plugin tient ; Prettier et lint-staged le suivent d'eux-mêmes, `eslint.config.mjs` le lit pour ses `ignores`. Sans lui, le lint de la racine trouvait 14 erreurs dans les scripts posés et chaque commit les reformatait (ticket 91) ; `scripts/dossiers-poses.test.mjs` du plugin tient la liste égale aux dossiers posés.
- **`gitignore`** — stocké sans point pour ne pas s'appliquer au dépôt du skill ; ignore `graphify-out/` (graphe local, reconstruit en continu), `.husky/*.local` (gardes de la machine) et tout `.claude/` sauf `settings.json`, `rules/`, `chaine.json` et `skills/` (les skills propres au projet, `P-21`, sont du dépôt ; ceux du plugin vivent hors du dépôt).
- **Husky** — `commit-msg` (commitlint) ; `pre-commit` : point d'extension local `.husky/pre-commit.local` (non versionné), lint-staged (Prettier **et ESLint** sur les fichiers stagés — les frontières d'architecture se voient au commit) — avec `--no-warn-ignored` : ESLint 9 avertit pour chaque fichier de configuration qu'on lui passe et que sa config ignore, et `--max-warnings 0` en ferait un refus de commit puis `check:commit` (typecheck + tests sans infrastructure, cache Turborepo) ; `pre-push` : `pnpm check` complet. La boucle courte est sur le chemin de l'agent, qui commite souvent et ne pousse presque jamais. Plus les **relais** `post-commit` / `post-checkout` vers graphify, indispensables parce que Husky détourne `core.hooksPath`.
- **`scripts/check.mjs`** — la porte unique, étapes de la moins chère à la plus chère, et un message par échec qui dit **quoi faire** : c'est ce message que l'agent lit. Les suites qui exigent une base (`*.db.spec.ts`, `test:db`) sont hors de la porte et tournent en CI avec le service.

## Registre et questions ouvertes — `racine/docs/metier/regles/all/`, `racine/docs/questions-ouvertes.md`

Le dossier du registre du contexte `ALL` est posé vide (`.gitkeep`) : le dossier de contexte existe toujours, même dans un projet qui n'en a qu'un (`ADR_ALL_ARC-1`). Une règle est un fichier `RULE_ALL_<TRI>-<n>.md` à en-tête YAML ; le gabarit vient avec le skill `tickets`.

Livré **vide, avec son format d'entrée** (date, source, ce que ça bloque) et la règle de déplacement quand la question est tranchée — vers une ADR, le registre ou le glossaire. Même précédent que `GLOSSARY.md` : un fichier à nom fixe, cité par la méthode, existe dès le départ ; ce sont les dossiers thématiques qui naissent avec leur premier document.

## Skills Matt Pocock — `agents/`

Les trois fichiers de configuration (`issue-tracker.md`, `triage-labels.md`, `domain.md`) tels que `setup-matt-pocock-skills` les produirait, **déjà corrigés** : tracker sous `docs/features/`, ADR citées `ADR_ALL_ARC-1`, règles d'écriture déléguées à `methode/`. À copier seulement si la skill amont ne peut pas tourner.

## Sources — `sources/README.md`

« Une source n'est pas une spécification. » Le dossier des entrées brutes, exclu de la nomenclature.

## ADR — `adr/`

- **`ADR_ALL_ARC-1`** — les identifiants à type et contexte, `<TYPE>_<CTX>_<TRI>-<n>`, avec ses alternatives écartées. Transverse, donc à la racine du socle.
- **`ADR_ALL_ARC-N` (registre)** — le registre des règles métier : un fichier par règle, deux statuts, une réalisation calculée depuis les tests, un annuaire généré. Numéro attribué à la pose.
- **`ADR_ALL_ARC-4`** — la langue des identifiants de code : anglais et généralistes, prose dans la langue du projet, `GLOSSARY.md` porte la correspondance. Sans branche.
- **`ADR_ALL_ARC-3`** — la forme de l'authentification par client, **à sections** : garder celles des clients installés. Remplace le ticket `3` dès qu'un client existe.

## Tickets — `tickets/`

Ce que la racine a délibérément laissé ouvert, en six tickets : `1` modéliser le domaine (bloquant : presque tout en dépend), `2` hébergement, `3` client et forme de l'authentification (**tranché d'office si un client est installé**), `7` pare-feu CI, `8` observabilité, `9` registre des règles métier. Les numéros `4`–`6` sont réservés à l'API, `10`–`12` au web, `13`–`15` au mobile, `16` et suivants aux services à venir.

Les adapter au projet réel. Un ticket qui pose une question déjà tranchée est du bruit.

- **`scripts/verify/budget-contexte.mjs`**, **`references-agent.mjs`** — ce que lisent les agents reste court et vrai : `CLAUDE.md` et chaque `.claude/rules/*.md` tiennent en 200 lignes, chaque règle a un `paths:` qui désigne des fichiers ; toute référence (chemin, commande `/x`, skill `plugin:x`, section « § … ») citée dans `CLAUDE.md`, les règles et `docs/agents/` existe. Sur un premier projet, un audit avait trouvé treize références fausses qu'une session lisait comme des faits. Règles pures testées ; `pnpm check:contexte` dans `pnpm check`.
- **`scripts/docs/identifiants.mjs`** — la grammaire `<TYPE>_<CTX>_<TRI>-<n>` de `docs/methode/nomenclature.md` (`ADR_ALL_ARC-1`) en un seul module : les six types, l'identifiant de spec, de ticket, de règle et de demande, les noms de fichiers, le slug de branche. Les gates de la racine (`references-agent`), de `socle-tests` (`tests-creux`), du skill `tickets` et de la chaîne l'importent ; aucun n'écrit la grammaire de son côté. Elle vit ici, avec la nomenclature qu'elle code : un gate du socle n'a pas à dépendre d'un skill de chaîne. Changer la convention, c'est changer ce fichier et `identifiants.test.mjs`.
- **`scripts/docs/next-id.mjs`** (avec `next-id-branches.mjs`) — le prochain numéro d'un type, d'un contexte et d'un trigramme (`ADR ALL ARC`), lu dans les noms de fichiers de l'arbre **et** des branches distantes `sujet/*` et `docs/*` : une spec écrite sur une branche non fusionnée a déjà reçu le même numéro qu'une autre, deux fois. Une règle n'a pas de slug (`RULE_ALL_LIC-3.md`) et une règle existante garde ses zéros (`RULE_FNSMR_LIC-05` compte pour 5) : le numéro se lit par `identifiantDuFichier` et `lireIdentifiant`. La racine numérote déjà ses ADR et la nomenclature le prescrit : le script doit exister sans la chaîne. `next-id.test.mjs` porte son propre dépôt jouet (un `origin` nu local, un PATH sans `gh`).
- **`scripts/docs/pr-ouvertes.mjs`** — les PR ouvertes du dépôt et leurs fichiers (`lirePrOuvertes`), l'état de la ou des PR d'une branche (`prDeBranche`), par `gh api` en REST (GraphQL est refusé depuis les sessions cloud). Une PR d'une autre session ajoute un ticket que ni develop ni une branche de sujet ne montrent, et ni son titre ni sa branche ne portent toujours l'identifiant : `SPEC_ALL_INF-26.45` a été pris deux fois. `ticket-libre.mjs` (skill `tickets`) l'utilise, `next-id` la réutilisera ; elle vit ici, avec `next-id`, parce que le socle ne dépend pas d'un skill posé après lui. `gh` absent ou en échec à un seul appel : `verifiees: false`, jamais une liste partielle. `pr-ouvertes.test.mjs` injecte `gh`.
- **`scripts/docs/environnement-de-banc.mjs`** — `environnementDeBanc(base = process.env)`, l'environnement que tous les bancs des skills donnent aux processus qu'ils lancent : sans `GIT_*` (sous un hook git, ils visent le vrai dépôt), sans `FORCE_COLOR` (sous un terminal, `node --test` le pose et la sortie d'un enfant porterait des séquences ANSI), sans `NODE_TEST_CONTEXT` ni variables du capitaine, avec `NO_COLOR=1`. `depot-jouet.mjs` du skill `sujet` le réexporte ; `scripts/un-seul-environnement-de-banc.test.mjs` du plugin refuse qu'un banc en recopie le filtre. Posé avec son test, que `next-id.test.mjs` et `coverage-diff.test.mjs` supposent.
