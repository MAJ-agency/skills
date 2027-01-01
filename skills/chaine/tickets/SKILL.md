---
name: tickets
description: Convention et outillage des specs, tickets, règles et demandes d'un dépôt — identifiants `<TYPE>_<CTX>_<TRI>-<n>` (`SPEC_ALL_SOC-1`, `RULE_NORD_LIC-05`) et tickets `.<NN>`, fichiers sous docs/features/<feature>/<ctx>/, docs/metier/regles/<ctx>/ et docs/demandes/<ctx>/, en-têtes `Status:`, `Type:` et `Règles:` à vocabulaire fermé et vérifiés, ticket « prêt pour agent », réservation d'un ticket entre sessions parallèles, vagues et avancement d'un chantier, archivage. Pose les scripts et les gabarits dans le projet, et migre des tickets existants. Use when creating a spec, a ticket, a rule or a request, numbering a document, checking whether a ticket is free before coding, computing waves or progress of a project, or migrating a repo's tickets to this convention.
argument-hint: '[poser | migrer <feature> <CTX> <TRI> | libre <id> | prochain <TYPE> <CTX> <TRI> | vagues <SPEC> | avancement <sujet/x|SPEC>]'
---

# Tickets

Une seule convention pour les specs et les tickets, et les scripts qui la lisent. Les skills `chantier`, `sujet` et `fusionner` ne connaissent le format d'un ticket que par ces scripts.

**Ce skill décide la convention, il ne la discute pas** : un dépôt qui en a une autre migre (étape 3). Tous les gabarits et scripts vivent dans [`references/`](references/) ; les scripts sont **copiés dans le projet**, pas appelés depuis le plugin : la CI et les hooks git doivent les trouver sans plugin installé.

## La convention

La grammaire des identifiants est celle du socle, `docs/methode/nomenclature.md` (`ADR_ALL_ARC-1`) : `<TYPE>_<CTX>_<TRI>-<n>`, le type, le contexte (`ALL` toujours écrit), le trigramme du sujet, le numéro. Le code de cette grammaire (`scripts/docs/identifiants.mjs`) et la numérotation (`next-id.mjs`, aussi celle des tickets) sont posés par `socle-monorepo` ; ce skill pose les scripts et les gabarits de quatre types qui s'en servent : `SPEC` et ses tickets, `RULE`, `REQ`.

| Quoi                        | Forme                                                                     | Exemple                                                  |
| --------------------------- | ------------------------------------------------------------------------- | -------------------------------------------------------- |
| Identifiant d'une spec      | `SPEC_<CTX>_<TRI>-<n>` ; `n` unique par contexte et trigramme dans tout `docs/` | `SPEC_ALL_SOC-1`, `SPEC_NORD_LIC-3`               |
| Identifiant d'un ticket     | `<spec>.<NN>`, index à deux chiffres dans la spec                         | `SPEC_ALL_SOC-1.03`                                      |
| Identifiant d'une règle     | `RULE_<CTX>_<TRI>-<n>` ; un identifiant existant ne se renomme pas, sauf pour résoudre une collision de sigles avant la première lecture par Anchorpost     | `RULE_ALL_LIC-3`, `RULE_NORD_LIC-05`                    |
| Identifiant d'une demande   | `REQ_<CTX>_<TRI>-<n>`                                                     | `REQ_ALL_LIC-7`                                          |
| Fichier de spec             | `docs/features/<feature>/<ctx>/<ID>-<slug>.spec.md`                       | `docs/features/socle/all/SPEC_ALL_SOC-1-socle.spec.md`   |
| Fichier de ticket           | `…/<ctx>/issues/<ID>-<slug>.<NN>.issue.md`, un fichier par ticket         | `issues/SPEC_ALL_SOC-1-socle.03.issue.md`                |
| Carte d'un chantier         | `<ID>-<slug>.map.md`, même identifiant que la spec                        |                                                          |
| Carte d'un programme        | `docs/programmes/<nom-en-kebab>.programme.md`, sans identifiant ; gabarit `programme.md`, hors du gate des cartes de chantier | `docs/programmes/gouverner-nos-boucles.programme.md` |
| Fichier de règle            | `docs/metier/regles/<ctx>/<ID>.md`, sans slug : le titre est dans l'en-tête | `docs/metier/regles/all/RULE_ALL_LIC-3.md`             |
| Fichier de demande          | `docs/demandes/<ctx>/<ID>-<slug>.md`                                      | `docs/demandes/all/REQ_ALL_LIC-7-licence-famille.md`     |
| Branche d'un ticket         | `<type>/<id en minuscules, tirets bas et point en tirets>-<nom>`          | `feat/spec-all-soc-1-03-couche-base`                     |
| Titre de PR                 | se termine par l'identifiant                                              | `feat(api): couche base (SPEC_ALL_SOC-1.03)`             |
| `Status:` (ticket, demande) | vocabulaire fermé : `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`, `en cours — <branche>`, `Fait — PR #<n>` ; pour une demande, `Fait — <spec>` | |
| `Type:` (ticket)            | obligatoire, vocabulaire fermé : `task`, `défaut`, `grilling`, `research` | `Type: défaut`                                           |
| `Règles:` (ticket, demande) | facultative ; les règles que le travail réalise ou corrige, par leur identifiant complet, chacune existant dans le registre de son contexte | `Règles: RULE_ALL_LIC-3, RULE_NORD_LIC-05` |
| `Prouve:` (ticket)          | facultative ; les règles que le ticket prouve sans les réaliser (il écrit leurs tests, pas leur code), jamais une règle de `Règles:` ; la criticité d'une feature ne descend que par `Règles:` | `Prouve: RULE_ALL_LIC-4` |

Le dossier de contexte s'écrit en minuscules (`all/`, `nord/`) et **existe toujours**, même dans un projet à un seul contexte. Le contexte d'une spec, d'un ticket, d'une règle ou d'une demande est celui de son identifiant ; un ticket ne cite que des règles de son contexte ou du contexte `ALL`.

**Un ticket `Type: défaut`** nomme dans la colonne « Preuve » de `## Surfaces` les tests qui prouvent la correction : le fichier de test entre accents graves, puis le titre exact de chaque test entre guillemets (`` `apps/api/src/licence.spec.ts` « [RULE_ALL_LIC-3] refuse une licence expirée » ``) ; le gate refuse un défaut `Fait` qui n'en nomme aucun, ou dont un test nommé n'existe pas ou est désactivé (`it.skip`, `test.skip`, `xit`, `describe.skip`, `it.todo`, sur le test ou un bloc qui l'englobe). Le skill `recette-humaine` produit ses tickets de défaut ainsi : `Type: défaut`, `Règles:` reprises de l'inventaire, la ligne `D-n` de l'inventaire et le test rouge cités dans le corps.

## Étape 1 — poser (`poser`)

Dans un dépôt dont la racine est posée (`pnpm-workspace.yaml` présent) et qui porte la grammaire du socle (`scripts/docs/identifiants.mjs`, `next-id.mjs`, `next-id-branches.mjs` et `pr-ouvertes.mjs`). L'un des quatre manque : s'arrêter, et poser `/maj-skills:socle-monorepo` d'abord. Ce skill ne pose pas ces quatre fichiers, et ne les remplace pas.

**Avant la copie, le paquet `@maj-agency/skills`**, privé à l'organisation, à la version `^0.1.0` au moins :

1. L'accès au registre : la case « Lire les paquets privés de l'organisation » de `docs/agents/chaine-admin.md`, posé par `socle-chaine-de-production` (gabarit `admin.md`).
2. La ligne `@maj-agency:registry=https://npm.pkg.github.com` dans `.npmrc`, ajoutée au fichier s'il existe, sans toucher au reste, et pas deux fois.
3. `pnpm add -D -w @maj-agency/skills@^0.1.0`. Dans un dépôt où les hooks d'agent sont posés, `.npmrc` et la CI entrent d'abord dans `develop` par une première PR, et `pnpm add` se joue dans une seconde, comme pour la CLI Anchorpost (skill `anchorpost`, étape 1, point 2). Une pose neuve, d'avant les hooks, fait tout d'un coup.
4. À la place des points 2 et 3, dans un projet dont une machine installe les dépendances sans jeton (un hébergement, par exemple) : « Le paquet dans un dossier à part », plus bas.

| Source                                    | Destination                                   |
| ----------------------------------------- | --------------------------------------------- |
| `references/scripts/docs/*`, sans les `*.test.mjs` ni `depot-jouet.mjs` | `scripts/docs/`, à côté de la grammaire du socle |
| `references/scripts/verify/*`, sans les `*.test.mjs` | `scripts/verify/`                  |
| `references/agents/issue-tracker.md`      | `docs/agents/issue-tracker.md` (remplace celui de `setup-matt-pocock-skills`) |
| `references/agents/triage-labels.md`      | `docs/agents/triage-labels.md`                |
| `references/gabarits/*`                   | `docs/agents/gabarits/`                       |

`scripts/docs/renvois.mjs` importe la grammaire du socle et `scripts/verify/tickets-regles.mjs`, posé par la ligne `references/scripts/verify/*` : sans la grammaire, il sort en 2 et la nomme. La même ligne pose `scripts/verify/cas-criticite.mjs` : la CI du socle de la chaîne le joue sur chaque PR (job `qualite`, documentation seule comprise) ; il refuse un cas rendu par la dernière sortie du classeur de criticité (section `## Criticité` du corps de la PR) qui n'est ni dans `cases` de la règle, ni sous `extensions.casNonRetenus` avec sa raison (décision de l'architecte du 2026-12-08). Il lit les en-têtes par `scripts/chaine/double-relecture.mjs` (skill `fusionner`).

**Le calcul des preuves des cas** vient du paquet `@maj-agency/skills`, jamais d'une copie. Au pivot 3, sa commande `maj-preuves` compte pour chaque cas déclaré les tests qui portent son étiquette, le niveau de chacun d'après son chemin, et rend `no-proof` ou `level-too-low` (sortie JSON) ; avec un index Anchorpost au pivot 3, elle compare son compte à l'index et nomme la cause de chaque écart. Le gate et le contexte de la revue de ticket (`contexte-ticket.mjs`, section « Preuves des cas ») utilisent le même calcul. La grille commune est dans le paquet. Un projet qui a des chemins de test à lui écrit `scripts/verify/preuves-grille.json`, avec la seule clé `cheminsDuProjet` (et `$comment`) ; les autres n'ont pas ce fichier. Le gate et le contexte lisent celui du projet qui les lance, jamais celui de l'arbre relu.

Puis `node scripts/docs/poses-du-plugin.mjs`, posé par la première ligne : il écrit ou met à jour le bloc `socle:poses-du-plugin` de `.prettierignore` (les fichiers que les skills posent sous `scripts/`, un par ligne ; un script que le projet écrit à côté n'y est pas), sans rien toucher hors du bloc ; un second passage ne change rien. Prettier, lint-staged et ESLint ne reformatent alors jamais les scripts copiés. Sans lui, un `prettier --write` reformate les copies, qui ne sont plus identiques au plugin, et la relecture les relit en entier. Chaque skill qui pose des scripts sous `scripts/` le rejoue après sa copie, puis écrit le relevé (« Le relevé des scripts posés », plus bas).

Puis dans `package.json` racine, deux scripts. `check:tickets` : `node scripts/verify/tickets.mjs && node scripts/verify/coherence-doc.mjs && maj-preuves --controle && node scripts/docs/poses-du-plugin.mjs --check` (`--check` refuse un bloc `socle:poses-du-plugin` absent ou différent, et une `eslint.config.mjs` qui le lit encore comme des dossiers, avant toute relecture ; il vérifie aussi les scripts posés contre leur relevé, et refuse un test du plugin resté dans le projet). `check:tests-du-projet` : `node scripts/verify/tests-du-projet.mjs`. Ce script joue les `*.test.mjs` placés directement dans les six dossiers de scripts posés : ceux que le projet écrit, et ceux des scripts qu'il a adaptés. Un fichier de test rangé ailleurs se donne en argument. Sans aucun test, il le dit et sort en 0. Dans `scripts/check.mjs`, une étape `check:tickets` après `lint`, puis une étape `check:tests-du-projet`, avec le conseil « un test du projet, ou d'un script qu'il a adapté, est rouge : le message nomme le test. » La CI du socle de la chaîne les joue ; sans ce socle, les ajouter au job de qualité. Chaque étape reçoit sa déclaration dans `scripts/chemins-documentation.json` (skill `documentation-seule`, « Déclarer un contrôle ») : `check:tests-du-projet` déclare `"lit": []`, à compléter si un test du projet lit de la documentation ; `check:tickets` lit `["docs/", "**/*.issue.md", "GLOSSARY.md", "CONTEXT.md"]`, ce qu'ouvrent `tickets.mjs`, `coherence-doc.mjs` et `maj-preuves` (`poses-du-plugin.mjs` n'ouvre aucune documentation : `.prettierignore`, `eslint.config.mjs`, le relevé et les scripts posés). Un dépôt sans ce fichier n'en écrit pas. `maj-preuves --controle` juge les règles que touche le diff entre `origin/develop` (ou `--base <ref>`) et l'arbre de travail, fichiers non suivis non ignorés compris : une règle dont le fichier change, nommée par une étiquette d'un test changé, ou citée par `Règles:` ou `Prouve:` d'un ticket changé ; une ligne par cas sans preuve ou de niveau trop bas, par étiquette sans cas, par test étiqueté hors de la grille, et les écarts de la comparaison avec un index. Le mode est `regles.preuves` du contrat : `observe` (défaut) avertit, `enforce` refuse (sortie 1) ; avec un index au pivot 3, il ne rend que la comparaison et les tests hors table, jamais un refus.

`docs/methode/nomenclature.md` § exclusions : les fichiers `.spec.md`, `.issue.md` et `.map.md` suivent cette convention, pas la nomenclature générale (leur identifiant est celui de la spec).

Si le projet a déjà un `scripts/verify/tickets-dette.json`, le garder : la dette d'un projet ne se remplace pas par celle du skill. Puis `node scripts/verify/tickets.mjs --geler-types` : à l'arrivée du gate de `Type:`, il gèle sous la clé `types` les tickets qui n'en ont pas encore ; une fois la clé écrite, il refuse de la rejouer. De même, `node scripts/verify/tickets.mjs --geler-fiches` gèle sous la clé `fiches` les cartes de chantier dont la fiche ne nomme pas encore `Responsable:` et `Conducteur:` : pour elles seule l'ancienne règle vaut (`Architecte:` non vide), et `--elaguer` en retire une carte dès qu'elle porte les deux lignes. Aucune carte n'est à réécrire.

Vérifier, une fois le relevé écrit : `pnpm check:tickets` vert (le gate dit `tickets : OK — 0 tickets` sur un dépôt sans ticket). Quand un socle appelle ce skill, cette vérification se joue à la fin du socle. Ne pas commiter si un socle appelle ce skill : il écrit l'historique.

### Le relevé des scripts posés

`.claude/scripts-poses.json`, commité, porte la version du plugin et l'empreinte de chaque script posé, sans les JSON, les tests ni leurs aides. `poses-du-plugin.mjs --check` refuse un relevé absent, un script qui n'est plus celui du plugin, et un test ou une aide du plugin qu'aucune déclaration ne nomme.

**Écrire le relevé**, depuis le projet, après la dernière copie : `node <dossier de ce skill>/scripts/ecrire-scripts-poses.mjs`, pris dans la version du plugin d'où viennent les copies, et jamais copié dans le projet. Un socle qui appelle plusieurs skills le joue une seule fois, à la fin. Toute repose de scripts le rejoue. L'écriture exige que tous les scripts présents viennent de cette même version : si elle refuse des scripts que personne n'a touchés, reposer d'abord tous les scripts, puis la relancer. Sortie 1 : rien n'est écrit, et chaque fichier refusé est nommé avec son remède. Sortie 2 : usage ou panne.

**Un script adapté par le projet** se déclare dans le relevé, sous `adaptes` : `{ "<chemin du script>": { "raison": "…", "tests": ["…"], "fichiers": ["…"] } }`. `tests` nomme au moins un `*.test.mjs` placé directement dans un des six dossiers de scripts posés : `check:tests-du-projet` le joue. `fichiers`, facultatif, nomme ce dont les tests ont besoin, chaque fichier par son chemin. À la première écriture, créer le fichier avec la seule clé `adaptes`. Un script du projet qui porte le nom d'un script retiré du plugin se déclare de même. Quand l'écriture dit que l'original a changé : reprendre le changement dans la copie, retirer la ligne du script sous `scripts`, puis relancer.

### Le paquet dans un dossier à part

Le paquet peut quitter les dépendances de la racine pour un dossier qui l'installe seul, hors de l'espace de travail pnpm. Une machine sans jeton installe alors le reste du projet. Ici le dossier s'appelle `outils` :

1. **`outils/`**, commité : `package.json` (`{ "name": "outils", "private": true }`, et le même `packageManager` que la racine) ; `.npmrc`, avec la ligne du scope ; `pnpm-workspace.yaml`, sans lequel pnpm agirait sur l'espace de travail de la racine :

   ```yaml
   packages: ["."]
   # pnpm 12 refuse un paquet publié depuis moins de 24 heures ; celui-ci vient de l'organisation.
   minimumReleaseAgeExclude: ["@maj-agency/*"]
   ```

2. **Le paquet**, ajouté par une personne, sur son poste (les hooks d'agent refusent `--dir` sur un ajout) : `pnpm --dir outils add -D @maj-agency/skills@^0.1.0`, son lockfile commité. S'il était à la racine : `pnpm remove -w @maj-agency/skills`.
3. **Le réglage**, une fois le lockfile écrit, dans `.claude/chaine.json` : `"paquet": { "dossier": "outils" }`, un nom de dossier de la racine. Écrit avant le lockfile, il ferait sortir `paquet-des-skills.mjs installer` en 2.
4. **L'installation** : ajouter ` && node scripts/docs/paquet-des-skills.mjs installer` au script `prepare` de la racine. `pnpm install` installe alors aussi `outils/`. Sans jeton, elle le dit et n'échoue pas. Un hébergement qui installe avant d'avoir copié `scripts/` échoue sur ce script : copier `scripts/docs/` d'abord, ou installer avec `--prod`.
5. **`check:tickets`** commence par `node scripts/docs/paquet-des-skills.mjs installer &&`, parce que pnpm 12 ne joue pas `prepare` quand la racine est déjà à jour, et appelle `outils/node_modules/.bin/maj-preuves` au lieu de `maj-preuves`. De même, `pnpm exec maj-preuves` devient `outils/node_modules/.bin/maj-preuves`, lancé depuis la racine.

`tickets.mjs` et `contexte-ticket.mjs` lisent alors le paquet dans ce dossier seulement. `sujet.sh carte` et le capitaine l'ajoutent aux dépendances des dossiers temporaires où ils jouent le contrôle. Un réglage mal formé sort en 2.

### Comparer les copies d'un projet

Une repose remplace les scripts du projet sans dire lesquels il avait modifiés. La commande `node <dossier du skill>/scripts/comparer-copies.mjs` le dit avant, et ne modifie rien. Elle reste dans le plugin et se lance depuis le projet, sans argument. `<dossier du skill>` est le dossier de base donné au chargement de ce skill, à défaut `~/.claude/plugins/marketplaces/maj/skills/chaine/tickets`. Elle compare avec toutes les versions publiées les scripts copiés sous `scripts/agent/`, `scripts/chaine/`, `scripts/ci/`, `scripts/docs/`, `scripts/github/` et `scripts/verify/`, tests compris, et ceux que le plugin n'y copie plus.

**Elle ne dit rien** des autres fichiers copiés : `scripts/github/labels.sh`, `scripts/db/demarrer-local.sh`, `scripts/check.mjs`, `apps/web/scripts/verify-debt-imports.mjs`, les hooks de `.husky/`, la CI et les fichiers JSON que le projet remplit. Les comparer à la main avant une repose.

Chaque ligne écrite nomme une copie à lire avant la repose. [`references/comparer-les-copies.md`](references/comparer-les-copies.md) dit ce que veut dire chaque ligne, avec la commande qui retrouve le texte de la version nommée, et quoi faire d'un fichier que le plugin ne copie plus. L'architecte du projet décide pour chaque copie modifiée : proposer son changement au plugin, l'abandonner, ou le conserver.

### Reposer un projet déjà posé

Les neuf étapes sont dans [`references/reposer-un-projet-equipe.md`](references/reposer-un-projet-equipe.md), avec leurs commandes. Les suivre dans l'ordre. Un projet posé avant la 10.0.0 commence par le passage au paquet, plus bas : l'accès, puis la PR A. Sa PR B et les neuf étapes sont ensuite une seule PR, parce que les nouveaux scripts refusent un relevé absent : l'étape 1 avant toute copie, tout ce que demande la PR B avant l'étape 6, et `pnpm check` à l'étape 8.

**La grammaire du socle, avant les neuf étapes.** Les scripts de ce skill importent `identifiants.mjs` et `pr-ouvertes.mjs`, que pose `socle-monorepo`. Un projet posé avant l'un des deux ne l'a pas : `ticket-libre.mjs` s'arrête sur `ERR_MODULE_NOT_FOUND`. Copier le seul fichier qui manque, sans son test, depuis `~/.claude/plugins/marketplaces/maj/skills/monorepo/socle-monorepo/references/scripts/docs/` vers `scripts/docs/`, dans la même PR. Une repose entière de `socle-monorepo` n'est pas nécessaire.

Un projet posé avant la 10.0.0 garde sa copie du calcul des preuves. Il passe au paquet dans cet ordre :

1. **L'accès**, par une personne : la case « Lire les paquets privés de l'organisation » de `docs/agents/chaine-admin.md`, reprise du gabarit `admin.md` de `socle-chaine-de-production` si le projet ne l'a pas.
2. **PR A, le registre** : la ligne du scope dans `.npmrc`, la CI reposée, et `pnpm update -w @maj-agency/anchorpost` si la CLI Anchorpost vient de npmjs.com. Elle est fusionnée dans `develop` avant la suite.
3. **PR B, le calcul, une seule**, sur un sujet, sa branche à jour de `develop` :
   - `pnpm add -D -w @maj-agency/skills@^0.1.0`, prévu par la ligne `Dépendances:` du ticket ;
   - la copie de `references/scripts/` (table ci-dessus), puis `contexte-ticket.mjs` reposé par `revue-de-ticket` et `sujet.sh` par `sujet` ;
   - `git rm --ignore-unmatch scripts/verify/preuves-cas.mjs scripts/verify/preuves-cas.test.mjs scripts/verify/preuves-grille.test.mjs` ;
   - la grille réduite, par la commande ci-dessous ;
   - `check:tickets` changé dans `package.json` (ci-dessus) ;
   - la fiche `.claude/rules/tests.md` (gabarit de `socle-monorepo`) et le gabarit de ticket reposés ;
   - `pnpm check` vert.

La CLI Anchorpost déclarée aussi dans un autre `package.json` : `pnpm update -r @maj-agency/anchorpost` à la place de `pnpm update -w`, qui ne traite que la racine ; GitHub Packages n'a pas les versions antérieures à la 2.0.4. Un projet qui n'a pas la commande `check:tickets` l'écrit dans la PR B, avec son étape dans `scripts/check.mjs`, comme à la pose.

**Réduire la grille.** La commande conserve `cheminsDuProjet` tel quel et rien d'autre. Elle supprime le fichier si la liste est vide ou absente. Elle échoue sans rien écrire si le JSON est illisible ou si `cheminsDuProjet` n'est pas une liste. Sans fichier, elle ne fait rien ; un second passage ne change rien.

```bash
node -e '
const fs = require("node:fs");
const f = "scripts/verify/preuves-grille.json";
if (!fs.existsSync(f)) process.exit(0);
const g = JSON.parse(fs.readFileSync(f, "utf8"));
if (g === null || typeof g !== "object" || Array.isArray(g)) throw new Error(f + " : pas un objet JSON");
const chemins = "cheminsDuProjet" in g ? g.cheminsDuProjet : [];
if (!Array.isArray(chemins)) throw new Error(f + " : cheminsDuProjet pas une liste");
if (chemins.length === 0) fs.rmSync(f);
else if (Object.keys(g).length > 1) fs.writeFileSync(f, JSON.stringify({ cheminsDuProjet: chemins }, null, 2) + "\n");
'
```

**Entre-temps.** Avant la PR A, et entre A et B, le calcul ne change pas : le projet garde sa copie et ses scripts. Après A, toute machine qui installe a besoin du jeton si le projet a la CLI Anchorpost. La PR B ne se coupe pas : l'ancien script refuse une grille réduite (sortie 2) ; au pivot 3, le nouveau gate refuse une grille entière (sortie 2) ; `check:tickets` échoue si `maj-preuves` n'est pas installé. Une branche ouverte avant B garde l'ancien calcul jusqu'à sa mise à jour ; le hook de démarrage et le capitaine réinstallent quand le lockfile change.

## Étape 2 — au quotidien

- **Numéroter** : `node scripts/docs/next-id.mjs SPEC ALL SOC` (ou `RULE ALL LIC`, `ADR ALL ARC`, `REQ NORD PAY`). Pour un ticket : `node scripts/docs/next-id.mjs SPEC_ALL_SOC-1` → `79` (deux chiffres). Fait lui-même un fetch, puis lit l'arbre, `origin/develop`, les branches `sujet/*` et `docs/*` et les fichiers des PR ouvertes ; sans `gh`, le numéro sort et la sortie d'erreur nomme l'appel REST à rejouer une fois pour lire les PR ouvertes, puis l'outil GitHub MCP s'il est chargé. **Réserver aussitôt** (branche et PR brouillon) : deux sessions qui numérotent dans la même minute prennent encore le même numéro.
- **Le niveau exigé, au découpage** : `pnpm exec maj-preuves --exigences <ticket>` rend, pour chaque cas des règles de `Règles:` et `Prouve:`, la ligne à coller dans `## Surfaces` (`` | RULE_ALL_LIC-3#lien-expire | `{{fichier de test prévu}}` « [RULE_ALL_LIC-3#lien-expire] … » — refusal, niveau exigé : P1 ou P2 | ``) : on y met le fichier de test prévu et le titre du test, rien d'autre. Sortie 1 : une règle à classer ou sans cas, nommée avec `/maj-skills:criticite`. Sortie 2 : ticket illisible, règle introuvable, grille mal formée. Sans le paquet, le niveau exigé se lit dans la grille de la fiche des tests du projet (`.claude/rules/tests.md`).
- **Créer une spec, un ticket, une règle ou une demande** : copier le gabarit de `docs/agents/gabarits/` (`spec.spec.md`, `ticket.issue.md`, `regle.md`, `demande.md`), nommer d'après la table, `Status: needs-triage` tant qu'il n'est pas prêt, `Type:` dès la création ; une règle naît `candidate`, écrite par la session qui écrit la spec qui la porte, à l'étape de la spec ; toute session qui crée un fichier de règle ou change son énoncé lance sur elle le skill `criticite` avant tout code ; si le projet est au pivot 3 (skill `criticite`, étape 1 : la clé `regles.schema` du contrat `.claude/chaine.json`, sinon l'index Anchorpost), elle la classe et porte la commande jouée et chaque sortie brute dans la section `## Criticité` de sa PR, sinon le skill s'arrête ; seul un humain écrit `validated`. Un ticket `ready-for-agent` porte `Modèle:`, `Fichiers chauds:`, `Dépendances:` s'il ajoute un paquet, les quatre sections `## Où`, `## Décisions`, `## Surfaces`, `## Vérification`, et `Label: contre-revue` dès que `Fichiers chauds:` touche un motif de `cheminsSensibles` (`.claude/chaine.json`) : `docs/agents/chaine-de-production.md` § 3. Le gate le refuse sinon. **Chaque comportement attendu dit son test avant le code** : une ligne par comportement dans le tableau de `## Surfaces`, et dans sa colonne « Preuve » le fichier de test entre accents graves (`` `apps/api/src/licence.spec.ts` ``) ou le titre exact du test entre « » ; un comportement qu'aucun test automatique ne peut prouver porte `sans test : <raison>` (vérifié à la main, par qui et comment ; ou prouvé par un autre ticket, nommé), écrit dans le ticket, jamais par défaut. Le gate refuse un ticket prêt dont une ligne n'a ni l'un ni l'autre, en nommant le ticket, la ligne et le comportement ; `needs-triage` et `needs-info` ne sont pas jugés. **Avant de lancer la session qui le code**, le ticket passé à `ready-for-agent` est relu seul par un sous-agent neuf : `/maj-skills:revue-de-ticket avant <ID>` (« Avant le code : le ticket seul »).
- **Avant de coder** : `node scripts/docs/ticket-libre.mjs SPEC_ALL_SOC-1.03`. Sortie 0 libre, 1 pris (ligne `Status:`, autre fichier de ticket du même numéro sur develop, un sujet ou l'arbre de travail, branche distante sauf celle d'une PR fermée, PR ouverte par son titre, sa branche ou ses fichiers), 3 libre côté git mais PR non vérifiées (session cloud : les appels REST que le script nomme, à rejouer une fois, puis l'outil GitHub MCP s'il est chargé, dont la lecture des fichiers des PR ouvertes). Puis réserver : branche, `Status: en cours — <branche>`, PR brouillon. Procédure complète : `docs/agents/issue-tracker.md` § « Réserver un ticket ». Plusieurs tickets regroupés dans une même PR par le conducteur : chacun vérifié et réservé, la branche sur le premier, le titre les citant tous (même section, point 5).
- **Renvois** : `node scripts/docs/renvois.mjs --base origin/<base de la PR>`, joué par la session auteur avant le dernier push, celui de `Status: Fait — PR #<n>` (`docs/agents/chaine-de-production.md` § 5, point 5). Il vérifie que les fichiers, les lignes, les noms cités avec leurs lignes (`` `nom` l. N-M ``) et les identifiants que citent les tickets, les specs et les cartes du diff existent dans l'arbre du sommet, et écrit une ligne par renvoi faux, `<texte>:<ligne> — <renvoi> — <cause>`, puis une ligne de compte. La session joue le script ; en sortie 1, elle corrige chaque renvoi, commite et rejoue, jusqu'à la sortie 0 ; puis `demande.mjs`. Sortie 2 : usage, grammaire absente ou git en échec. Un fichier à créer s'écrit avec sa marque : `` `chemin` (à créer) ``, ou `(nouveau`, `(neuf`, `(retiré`, `(hors du dépôt` ; l'annonce vaut dans le texte, sa spec, les tickets de sa spec et ceux de `Blocked by:`. Cinq faux positifs connus, et leur remède dans le texte : un fichier d'un autre dépôt cité sans `(hors du dépôt`, ou un fichier annoncé par un ticket de `Blocked by:` que le script n'a pas lu ; un fichier à créer qu'aucun texte n'annonce ; un `l. N` qui vise le premier de deux chemins d'une même ligne, rattaché au dernier ; un identifiant donné en exemple hors d'un bloc de code ; un mot entre accents graves suivi de `l. N-M` qui n'est pas du code, cherché comme un nom. Le remède : la marque (`(à créer)`, `(hors du dépôt)`), le chemin entier, ou un bloc de code. Ses faux négatifs connus sont dans l'en-tête du script ; l'axe Tickets de la relecture les garde sous `K4`.
- **Vagues d'un chantier** : `node scripts/docs/vagues.mjs SPEC_ALL_SOC-1 --max 6` propose les vagues (bloquants faits, fichiers chauds disjoints) ; le conducteur décide.
- **Avancement** : `node scripts/docs/avancement.mjs sujet/<nom>` ou `SPEC_ALL_SOC-1`, `--json` pour une page. Sans `gh`, sortie 3 et la recherche MCP à faire.
- **Coûts de production** : un fichier par chantier et par programme, `docs/couts/<nom>.md`, au gabarit `couts.md`, créé avec la carte, dont la ligne `Coûts:` le nomme. `node scripts/docs/couts.mjs` en génère l'index, `docs/couts/index.md` ; `--verify` refuse un index périmé ou un fichier mal formé. On corrige le fichier du chantier ou du programme, jamais l'index. Un dépôt dont les cartes portent encore une section `## Coût` : « Reprendre les coûts », plus bas.
- **Archiver** : `node scripts/docs/archiver-tickets.mjs` (dry-run), `--appliquer` : les tickets faits depuis plus de 180 jours passent dans `issues/archive/`. Une fois par mois, par le capitaine, jamais en CI.
- **Gate** : `pnpm check:tickets`. Il vérifie `Status:`, `Type:`, `Règles:` et `Prouve:` (chaque règle citée existe dans le registre de son contexte ou de `ALL` ; une règle n'est jamais sur les deux lignes), `Blocked by:`, `Sujet:`, le format prêt pour agent, le test qui prouve chaque comportement de `## Surfaces` d'un ticket prêt (ou son `sans test : <raison>`), les tests nommés par un défaut `Fait`, et, en régime 8, l'en-tête de chaque fichier de règle du registre, lu par le calcul de la double relecture : illisible, le gate échoue, le fichier et la ligne nommés. **La preuve suffisante** (projet suivi par Anchorpost, index commis au pivot 3) : un ticket prêt dont `Règles:` ou `Prouve:` cite une règle sans criticité ou sans cas attendu dans l'index, ou dont `## Surfaces` ne nomme pas chaque cas attendu de ces règles (`RULE_ALL_LIC-3#lien-expire`, avec la preuve qui le portera), est refusé si l'index dit `enforce`, signalé en `observe` ; sans index au pivot 3 mais au pivot 3 par la clé `regles.schema` du contrat (un projet qui a retiré l'outil Anchorpost), la criticité et les cas se lisent dans l'en-tête de chaque règle, au mode `regles.preuves` du contrat (`observe` par défaut), et chaque étiquette de test `[RULE_…#cas]` qui vise un cas non déclaré est signalée ; index ou non, le premier chemin entre accents graves de la colonne « Preuve » de la ligne de chaque cas est le fichier prévu, et un niveau que la grille refuse, un fichier qu'aucun motif ne range ou une ligne sans fichier prévu (ni `sans test : prouvé par <ticket>`) sont des écarts ; une grille, un contrat ou un en-tête de règle mal formés : sortie 2 ; une ligne `sans test :` dispense du fichier prévu seulement quand elle dit `prouvé par <ticket>` ; sans le paquet `@maj-agency/skills` : une ligne le dit avec la commande d'installation, la part qu'il porte n'est pas jugée ; hors du pivot 3, rien n'est jugé. Une dette (tickets prêts d'avant le gate, tickets sans `Type:` d'avant son gate, cartes, identifiants en double) se gèle dans `scripts/verify/tickets-dette.json` et ne grandit jamais ; `--elaguer` retire les entrées éteintes. Un ticket ouvert dont `Règles:` couvre plus d'un groupe de règles (un couple `<CTX>_<TRI>`, une règle `ALL` rejoignant le groupe de son trigramme) est refusé : une PR, un ticket.
- **Cohérence de la documentation** : `scripts/verify/coherence-doc.mjs`, joué par `check:tickets`, par le hook pre-commit (`--indexe`) et en CI sur une PR (`--base origin/<base> --pr`), sur les seuls fichiers que la branche change. Erreurs : un terme en gras de l'énoncé d'une règle absent du glossaire ; un passage barré d'une règle encore écrit, non barré, ailleurs ; un cas (`RULE_…#cas`) d'une règle ni sur `Règles:` ni sur `Prouve:`, ou laissé (`sans test : prouvé par .NN`, `laissé à .NN`) à un ticket qui ne le cite pas ; un ticket cité hors de la chaîne `Blocked by:` ; la colonne « Bloqué par » de la spec qui diffère des tickets ; une entrée du registre `docs/questions-ouvertes.md` qui n'est pas une question, ou tranchée sans réponse, et une question renvoyée au registre sans entrée ; une décision que la carte marque remplacée (`- ~~A-n …~~`, `(remplacée par A-m)`, `remplace A-n`) encore citée par un ticket. Avertissement : une entrée du glossaire liée à une règle modifiée et laissée telle quelle. Sur une PR, chaque fichier du diff est couvert par le ticket de la branche (`Fichiers:`, `Fichiers chauds:`, ses règles, sa spec, sa carte ; index générés exclus) : de la documentation non couverte est une erreur, du code un avertissement.

## Étape 3 — migrer un dépôt (`migrer <feature> <CTX> <TRI>`)

Pour un dépôt au format du socle d'avant le standard (`docs/features/<feature>/<feature>.spec.md` et `issues/<N>-<slug>.issue.md`, ou `<TRI>-<n>-<slug>.spec.md` sans type ni contexte) :

1. Inscrire le trigramme de la feature au registre de `nomenclature.md` s'il n'y est pas.
2. `node scripts/docs/migrer-tickets.mjs <feature> <CTX> <TRI>` : dry-run, relire. `--n <n>` pour forcer le numéro.
3. `--appliquer` : `git mv` de la spec et des tickets dans `<feature>/<ctx>/`, liens relatifs et mentions réécrits dans tous les `docs/**/*.md`, lignes `Blocked by:` / `Bloqué par :` passées en `Blocked by: NN`, `Type: task` posé sur les tickets qui n'en ont pas. Puis `pnpm check:tickets` et `git diff` relu : les statuts hors vocabulaire (`done`, `À faire`) se corrigent à la main.
4. Une feature par passage ; un ticket au-delà de 99 refuse : découper la feature.

Un registre de règles en tableau markdown et les ADR, design et guides sans type se migrent par `anchorpost migrate` (skill `anchorpost`), qui réécrit les identifiants dans tout le dépôt.

## Reprendre les coûts d'un dépôt existant

Pour un dépôt dont les cartes portent encore une section `## Coût`. Une PR vers la branche d'intégration, `hors-sujet` :

1. Reposer les scripts et les gabarits (étape 1), et `scripts/chaine/sujet.sh` (skill `sujet`) : l'ancien refuse au conducteur d'écrire dans `docs/couts/`.
2. Un chantier est en cours : ajouter `"couts": { "transition": true }` à `.claude/chaine.json`. L'index et le gate lisent alors aussi la section `## Coût` des cartes, et un chantier en cours finit comme il a commencé.
3. `node scripts/docs/migrer-couts.mjs` : à blanc, relire ce qu'il déplacerait. Il traite les cartes des chantiers finis et celles des programmes, laisse celles en cours, et compare le total avant et après. Un coût illisible ou un en-tête inattendu l'arrête : corriger la carte qu'il nomme.
4. `node scripts/docs/migrer-couts.mjs --appliquer`, puis `pnpm exec prettier --write docs/couts` et les cartes changées, `node scripts/docs/index-fusion.mjs --ecrire` (`.gitattributes` nomme le nouvel index), `git add -A` et `pnpm check:tickets`. Le script supprime `docs/agents/couts.md` et change son entrée dans `scripts/docs/index-generes.json`.
5. **La fin de la transition**, quand les chantiers en cours sont clos : rejouer les points 3 et 4, puis retirer la clé `couts`. Le gate refuse le retrait tant qu'une carte porte des lignes de coût.

Le modèle de chaque session n'a pas de colonne dans `docs/couts/` : l'historique de la carte le garde.

## Ce que ce skill ne fait pas

- **Aucun contenu de ticket.** Il pose la forme ; le découpage est l'affaire du conducteur de chantier, sur la spec que le grilling a validée.
- **Aucun appel GitHub en écriture.** Réserver une PR, poser un label : `gh api` en REST, puis l'outil GitHub MCP s'il est chargé, décrits dans `issue-tracker.md`.
- **Aucune branche de sujet.** C'est le skill `sujet`.

## Anti-patterns

| Tentation                                                   | Pourquoi c'est faux                                                                                   |
| ----------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| « Je numérote à la main, le prochain est évident »          | Une spec sur une branche de sujet non fusionnée porte peut-être déjà ce numéro. Le script lit les branches. |
| « `Status: done`, c'est pareil que `Fait` »                 | Les scripts lisent un vocabulaire fermé ; `done` est invisible pour `ticket-libre` et l'avancement.    |
| « `Règles : LIC-05, voir aussi la section 3 de l'ADR » »     | Une ligne libre n'est lue par personne. `Règles:` ne porte que des identifiants complets, et le gate vérifie que chacun existe. |
| « Le projet n'a qu'un contexte, j'omets `ALL` »             | Le jour où un second contexte arrive, tout se renomme. `ALL` s'écrit toujours, et `all/` existe toujours. |
| « Je commence, je réserverai après le premier commit »      | Trois sessions ont codé le même ticket. La réservation, c'est la branche poussée et la PR brouillon, avant la première ligne. |
| « Un seul fichier avec tous les tickets, c'est plus lisible » | Un ticket est un fichier : c'est ce qu'une session réserve, cite et livre.                            |
| « Je déclare les deux conventions dans un fichier de config » | Deux formats à parser et à tester dans chaque script, pour toujours. On migre.                         |
