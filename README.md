# skills

Skills d'ingénierie maison, installables comme **un seul plugin Claude Code**. Même forme que [`mattpocock/skills`](https://github.com/mattpocock/skills) : un plugin, plusieurs skills groupés par catégorie.

Ces skills ne portent **aucune règle métier**. Ce sont des règles de configuration, d'architecture et de méthode — réutilisables d'un projet à l'autre.

## Installer

Le dépôt est **public** : aucun accès à demander, aucune authentification GitHub pour installer.

```bash
claude plugin marketplace add MAJ-agency/skills
claude plugin install maj-skills@maj
```

Une installation, tous les skills disponibles. Pour mettre à jour, deux commandes — la première rafraîchit le catalogue, la seconde installe la nouvelle version, puis redémarrer Claude Code :

```bash
claude plugin marketplace update maj
claude plugin update maj-skills@maj
```

Ce qu'un projet fait après une mise à jour, version par version : [`NOTES-DE-VERSION.md`](NOTES-DE-VERSION.md).

**Dans un environnement cloud** (sessions Claude Code sur claude.ai), le script de configuration de l'environnement de chaque projet installe le plugin depuis GitHub et le met à jour. Il ne se rejoue pas à chaque session : l'environnement garde un instantané du disque pris à son dernier passage, et toute session, celles lancées par une autre comprises, part de cet instantané, avec la version du plugin qu'il porte ; le script ne repasse qu'à un changement du script ou des hôtes autorisés, ou à l'expiration de l'instantané (environ sept jours, documentation de Claude Code, page des environnements cloud). Une mise à jour jouée dans la session change les fichiers du marketplace, pas les skills déjà chargés : une session lancée par l'architecte se met à niveau en tête de son prompt (`skills/chaine/architecte/references/lancement.md`, § « La mise à niveau »). `install` ne touche pas à un plugin déjà présent.

```bash
claude plugin marketplace add MAJ-agency/skills || true
claude plugin install maj-skills@maj || true
claude plugin marketplace update maj || true
claude plugin update maj-skills@maj || true
```

## Les skills

### `monorepo/`

| Skill                                                       | Ce qu'il fait                                                                                                                                                        |
| ----------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`socle-monorepo`](skills/monorepo/socle-monorepo/SKILL.md) | Amorce la racine d'un monorepo pnpm/Turborepo — hooks, méthode, documentation, outillage agent — puis installe les services choisis                                  |
| [`socle-tests`](skills/monorepo/socle-tests/SKILL.md)       | Pose les gates de qualité des tests : tests creux refusés (lint + AST), couverture du diff sur Vitest, propriétés `fast-check`, score de mutation Stryker, trois ADR |
| [`documentation-seule`](skills/monorepo/documentation-seule/SKILL.md) | Sur un diff de documentation seule, le pre-push et la CI ne jouent que les contrôles qui lisent les fichiers touchés : chaque contrôle déclare ses chemins dans `scripts/chemins-documentation.json`, et `check:documentation-seule` refuse un oubli. Posé par `socle-monorepo` |

Invocation : `/maj-skills:socle-monorepo`. C'est le point d'entrée d'un projet neuf : il demande quels services installer et invoque leur skill, puis `socle-tests` et, après le premier push, `socle-chaine-de-production` quand ils sont cochés. Un dépôt amorcé sort complet : socle, gates de tests, chaîne de production.

### `packages/`

| Skill                                                       | Ce qu'il fait                                                                                                                              |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| [`socle-contrats`](skills/packages/socle-contrats/SKILL.md) | Pose `packages/contracts` (schémas Zod, types inférés, formes de réponse) et ses règles ; `packages/utils` à la première fonction partagée |

Invocation : `/maj-skills:socle-contrats`. Invoqué par `socle-monorepo` avant tout service : c'est ce que l'API et ses clients partagent.

### `backend/`

| Skill                                                                  | Ce qu'il fait                                                                                             |
| ---------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| [`socle-nest-hexagonal`](skills/backend/socle-nest-hexagonal/SKILL.md) | Amorce un backend NestJS hexagonal complet dans le monorepo, et dépose en tickets ce qui reste à trancher |

Invocation : `/maj-skills:socle-nest-hexagonal`. Lancé seul dans un dépôt vide, il pose d'abord la racine via `socle-monorepo`.

### `frontend/`

| Skill                                                       | Ce qu'il fait                                                                                                                                              |
| ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`socle-web-next`](skills/frontend/socle-web-next/SKILL.md) | Amorce un client web Next.js App Router — routes minces, features feuilles verrouillées par le lint, un seul client HTTP à cookies — et dépose ses tickets |

Invocation : `/maj-skills:socle-web-next`. Suppose la racine et les contrats posés ; la page d'accueil interroge `/health` de l'API pour prouver la chaîne complète.

### `mobile/`

| Skill                                                           | Ce qu'il fait                                                                                                                                     |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`socle-mobile-expo`](skills/mobile/socle-mobile-expo/SKILL.md) | Amorce un client mobile Expo — même architecture que le web, session par jetons dans le Keychain, bundle Metro comme gate — et dépose ses tickets |

Invocation : `/maj-skills:socle-mobile-expo`. Suppose la racine et les contrats posés ; l'écran d'accueil interroge `/health` de l'API.

### `chaine/`

| Skill                                                                             | Ce qu'il fait                                                                                                                                                                                                                                                   |
| --------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`socle-chaine-de-production`](skills/chaine/socle-chaine-de-production/SKILL.md) | Pose ce que supposent les skills de la chaîne : `develop` intègre et `main` livre, les neuf labels, les hooks d'agent, le contrat `.claude/chaine.json`, les index générés, la CI choisie à la pose, CircleCI ou GitHub Actions (un vert prouve une vérification), la méthode et cinq ADR |
| [`tickets`](skills/chaine/tickets/SKILL.md)                                       | La convention des specs et tickets (`SPEC_ALL_SOC-1`, `SPEC_ALL_SOC-1.03`), les scripts qui la lisent (numéro suivant, ticket libre, vagues, avancement, archivage, renvois, gate) et la migration d'un dépôt                                                            |
| [`anchorpost`](skills/chaine/anchorpost/SKILL.md)                                 | Branche un dépôt sur Anchorpost, le site qui montre à la MOA les règles, les preuves, les défauts et les demandes lus dans la documentation : la CLI (≥ 2.0.4), le manifeste au schéma 3, l'index généré et son gate, la fiche d'écriture (criticité, cas attendus, `compare`), la recette de l'administrateur, le passage au pivot 3 |
| [`criticite`](skills/chaine/criticite/SKILL.md)                                   | La criticité d'une règle à sa création ou au changement de son énoncé, avant tout code : un sous-agent vierge, dont le message est fabriqué par un script, rend le niveau et sa raison, les cas attendus et les dix familles ; jamais « basse » sans raison, le niveau supérieur dans le doute, un agent écrit `by: agent` et ne baisse jamais un niveau ; la commande et chaque sortie brute dans la PR ; sans index au pivot 3, il s'arrête |
| [`revue-adversariale`](skills/chaine/revue-adversariale/SKILL.md)                 | Avant `à-fusionner` : un sous-agent vierge, le diff seul, une liste fermée de critères (vingt et un du socle, plus ceux du projet), une section de PR                                                                                                           |
| [`revue-de-ticket`](skills/chaine/revue-de-ticket/SKILL.md)                       | Quand un ticket est « fini » : trois sous-agents vierges — règles (la revue adversariale), ticket (surfaces, décisions, règles et cas de bord, périmètre), documentation — une seule section de PR ; avant le code (`avant <ID>`), le ticket seul, relu par un sous-agent Sonnet sur quatre points bloquants |
| [`relecture`](skills/chaine/relecture/SKILL.md)                                   | Régime 8 : ce que joue une session de relecture, lancée par le Relecteur du dépôt et jamais par l'auteur de la PR — le sommet à relire extrait dans un arbre à part, les axes choisis selon le diff (règles, ticket, documentation, tickets, règles métier, ou un seul axe pour une PR de pure documentation en relecture simple, fichiers sensibles), chaque constat trié dans le code, puis un verdict de forme fixe sur la PR ; deux gravités, bloquant et doute |
| [`relecteur`](skills/chaine/relecteur/SKILL.md)                                   | Régime 8 : le Relecteur d'un dépôt, une session par dépôt — une veille sur la file `à-relire`, la décision du capitaine prise par un script, les sessions de relecture créées sur la base de la PR, `à-reprendre` et `à-fusionner` posées selon les verdicts ; il ne relit rien et n'arbitre rien |
| [`passe-de-forme`](skills/chaine/passe-de-forme/SKILL.md)                         | Une session Sonnet à effort faible, lancée par le conducteur en fin de vague, avant la livraison ou avant une recette : applique en une PR de documentation les corrections de forme des verdicts, écarte celles qui changent le sens, marque les PR sources ; elle ne cherche aucun défaut |
| [`sujet`](skills/chaine/sujet/SKILL.md)                                           | Un lot de PR liées sur `sujet/<nom>` dès sa première PR, entré dans develop en une PR par un commit de merge ; `demarrer`, `etat`, `livrer`, `geler` / `degeler` (le gel d'un chantier)                                                                         |
| [`fusionner`](skills/chaine/fusionner/SKILL.md)                                   | Le capitaine de fusion : la file `à-fusionner` passée une PR à la fois, les sous-PR dans leur sujet, les renvois comptés (au plafond, la PR attend un humain), les PR d'un sujet gelé laissées dans la file ; plusieurs capitaines peuvent tenir la même file |
| [`architecte`](skills/chaine/architecte/SKILL.md)                                 | L'architecte d'un programme : seul à parler au produit, il tient la carte du programme, mène le grilling jusqu'à la spec validée, lance sans lui demander conducteurs, capitaines et sessions de ticket prêtes, avec leur procédure entière et ses consignes, ouvre lui-même les PR de documentation, relaie les plafonds au produit                                   |
| [`passation-architecte`](skills/chaine/passation-architecte/SKILL.md)             | Quand le produit change d'architecte, même compte ou autre compte : relevé à la source des sessions, des PR, des sujets et des réveils, arrêt de chaque session par un message direct, coût de chaque session lu par `get_session`, passation inscrite dans la carte, prompt de suite d'après un gabarit ; côté entrant, capitaines relancés d'abord |
| [`analyse-ci`](skills/chaine/analyse-ci/SKILL.md)                                 | Mesure la CI d'un dépôt sans rien changer : l'attente, les CI complètes par PR et le taux d'échec par contrôle, lus par l'architecte à chaque session ; sur un signal, une analyse complète qui finit par des propositions soumises au produit une à une |
| [`chantier`](skills/chaine/chantier/SKILL.md)                                     | Le conducteur de chantier : depuis une spec validée, carte, tickets prêts pour agent, sujet, vagues de sessions filles, suivi sans attente active ; reprenable ; signale un plafond sans rien couper, arrête un chantier gelé                                   |
| [`recette-humaine`](skills/chaine/recette-humaine/SKILL.md)                       | La recette d'un module en quatre phases, arrêt après l'inventaire pour que le produit tranche, tests rouges, tickets de défauts                                                                                                                                 |
| [`cahier-de-recette`](skills/chaine/cahier-de-recette/SKILL.md)                   | La recette d'une livraison par une recetteuse humaine : un `cahier.json` versionné aux identifiants de cas stables, une page Claude Artifact où elle coche chaque cas, ses résultats lus et triés (défaut, décision du produit, écart du cahier) ; mise en place par l'application, rejeu agent sur demande seulement, après une photo de la base |
| [`lancer-recette`](skills/chaine/lancer-recette/SKILL.md) | Un agent joue un cahier de recette en local, comme un utilisateur : l'application et sa base démarrées avec les données de la recette, chaque cas joué à l'écran, la page du cahier remplie avec notes et captures, puis un prompt prêt à coller pour faire corriger les anomalies |
| [`creation-planning`](skills/chaine/creation-planning/SKILL.md) | Le planning de jalons d'un produit, dans une page : une ligne par module, un statut, une date et une jauge par jalon, relevés à la source ; le tableau est validé avant tout dessin |
| [`mise-a-jour-planning`](skills/chaine/mise-a-jour-planning/SKILL.md) | La mise à jour de ce planning : état réel relu jalon par jalon, dates dépassées replanifiées, résumé de ce qui a changé |
| [`maquette`](skills/chaine/maquette/SKILL.md) | Les écrans dessinés et validés avant d'être codés : le persona d'abord, les planches dans un canevas en ligne, la relecture par un agent neuf, l'arrêt pour la validation, puis les planches, leurs images et la fiche d'écran dans le dépôt. `poser` l'installe une fois dans un projet ; `repasse` reprend les écrans déjà codés d'un module. Demande le paquet `@maj-agency/skills`, en 0.5.0 ou plus |
| [`documenter`](skills/chaine/documenter/SKILL.md)                                 | Toute écriture de documentation, en mots libres (« une spec pour l'export », « amender la règle RULE_ALL_LIC-3 », « une ADR sur … ») : classe la demande d'après la table de la fiche du projet `.claude/rules/documentation.md` (tirée de son gabarit, posée par `socle-monorepo`), passe par ce qui fait autorité pour chaque type (`tickets`, `criticite`, gabarit d'ADR), puis les trois questions avec les recherches jouées, la décision qui change répercutée partout, les contrôles, les recherches dans le commit ; une information à un seul endroit, partout ailleurs une citation. Porte le gabarit de la fiche, le hook `garde-documentation` (pas d'écriture de documentation sans le skill), le contrôle `documentation` (glossaire et redites, à la place du gate `glossaire`) et la procédure de consolidation d'un dépôt existant |

Invocation : `/maj-skills:socle-chaine-de-production` une fois par dépôt (depuis `socle-monorepo`, ou à la main ; `chantier` le réclame s'il manque), qui pose les scripts des quatre autres dans `scripts/chaine/` ; `/maj-skills:tickets` et `/maj-skills:revue-adversariale` au quotidien dans une session de travail ; `/maj-skills:criticite` à toute création d'un fichier de règle et à tout changement de son énoncé, quelle que soit la session ; `/maj-skills:sujet` au début de tout ticket ; le skill `relecture` lu dans son fichier du marketplace par la session de relecture, dont le prompt s'ouvre par une phrase et jamais par « / » (régime 8 : rien ne le lance tant que le Relecteur et la bascule ne sont pas livrés) ; le skill `passe-de-forme` lu de même dans son fichier du marketplace par la session que le conducteur lance en fin de vague ; `/maj-skills:architecte`, `/maj-skills:fusionner` et `/maj-skills:chantier` chacun dans une session dédiée (l'architecte dans une session ouverte par le produit) ; `/maj-skills:passation-architecte` par le produit, dans la session de l'architecte qu'il remplace ; `/maj-skills:recette-humaine` sur un module livré ; `/maj-skills:cahier-de-recette` pour faire jouer une livraison par une recetteuse, une fois le projet branché (`poser`) ; `/maj-skills:lancer-recette` pour qu'un agent le joue d'abord en local ; `/maj-skills:creation-planning`, puis `/maj-skills:mise-a-jour-planning`, pour montrer où en est un produit ; `/maj-skills:maquette` avant de coder un écran, une fois le projet branché (`poser`) ; `/maj-skills:documenter` avant toute écriture de documentation, par toute session, sous-agent rédacteur compris (l'architecte le charge, et le message d'un sous-agent rédacteur le lui fait charger), et par le produit qui l'appelle lui-même avec ce qu'il veut écrire.

**La racine est une seule source.** `socle-monorepo` la pose ; un skill de service n'écrit que dans `apps/<service>/`, ses paquets, et des fragments insérés dans les zones `<!-- socle:… -->` de `README.md` et `CLAUDE.md`. Ses règles de lint vivent dans `apps/<service>/eslint.rules.mjs`, chargé par l'ESLint racine.

## `socle-nest-hexagonal` en deux mots

**Un service qui démarre.** NestJS 11, TypeScript strict, monorepo pnpm + Turborepo. `GET /health` répond, Swagger UI est servi hors production, le document OpenAPI est **généré depuis les schémas Zod** avec un gate anti-dérive.

**Une architecture verrouillée par la machine.** Hexagonal ports & adapters, dépendances vers l'intérieur uniquement. Les frontières ne sont pas que documentées : `no-restricted-imports` les fait échouer au lint, et `check:arch` compile `domain/` + `application/` sans `infrastructure/` pour prouver que la règle d'or tient.

**Les ports techniques déjà câblés.** Journalisation, horloge et identifiants injectés par token — jamais un `new Logger()` ni un `new Date()` en dur. Gestion des erreurs de domaine avec filtre global et table code → statut HTTP livrée **vide**, accompagnée de sa procédure d'ajout.

**Une configuration qui refuse de mentir.** L'environnement est validé par Zod au démarrage, fail-fast, avec durcissement production. Les valeurs de développement sont committées et jamais injectées en production. Sous Vitest, le `.env` de la machine n'est pas chargé : les tests restent déterministes.

**Une méthode écrite.** Cinq documents qui font autorité : comment interroger un plan (grilling), quand écrire une ADR, comment nommer un document, comment concevoir un module profond, quels invariants la machine doit garantir.

**Une documentation structurée.** Tout sous `docs/`, trié par thème — ADR, architecture, métier, features. Nomenclature `<TYPE>_<CTX>_<TRI>-<n>-<slug>.md` (`ADR_ALL_ARC-2`, `SPEC_ALL_SOC-1`, `RULE_ALL_LIC-3` ; sept types, le contexte `ALL` toujours écrit, sans zéro de tête) avec registre de trigrammes, pour qu'une référence ne casse jamais au déplacement d'un fichier.

**L'outillage agent installé** (par `socle-monorepo`). graphify avec ses hooks, les skills Matt Pocock et superpowers, et la configuration `docs/agents/` (`socle-monorepo`, étape 4).

**Neuf tickets.** Ce que le socle a délibérément laissé ouvert : modéliser le domaine, choisir l'hébergement, décider s'il y a un client, monter la couche base de données, l'authentification, le journal d'audit, le pare-feu CI, l'observabilité, le registre des règles métier. Sans API, tous ne sont pas posés (`socle-monorepo`, étape 6).

### Ce qu'il ne fait pas, volontairement

- **Aucune couche base de données.** Le schéma dépend d'un domaine qui n'existe pas encore.
- **Aucun front.** Le jour où un client naît, ses règles se reprennent en bloc.
- **Aucune décision d'hébergement**, donc `trust proxy` reste non configuré — le défaut d'Express échoue du bon côté, et poser un chiffre au hasard inventerait une topologie.
- **Aucune authentification implémentée.** Sa forme dépend du client : cookies pour un navigateur, jetons porteurs pour du mobile, signature de pass pour un portefeuille. La recette est écrite, elle attend la réponse.

## Structure

```
.claude-plugin/
  marketplace.json     le marketplace « maj », qui expose le plugin
  plugin.json          le plugin « maj-skills », qui déclare ses skills et ses agents
agents/                deux définitions de sous-agents : axe-de-relecture, classeur-de-criticite
paquet/                le paquet @maj-agency/skills, privé, publié par .github/workflows/publier-paquet.yml
pnpm-workspace.yaml    l'espace de travail pnpm : le seul paquet paquet/
skills/
  monorepo/
    socle-monorepo/
      SKILL.md         le processus, en huit étapes
      references/      racine, hooks, méthode, ADR transverses, tickets transverses
    socle-tests/
      SKILL.md         vérifier le terrain, les questions, poser, vérifier, l'historique
      references/      scripts des gates et leurs bancs, gabarits, ADR, jobs CircleCI et GitHub Actions, fragments de racine
    documentation-seule/
      SKILL.md         quand le charger, déclarer un contrôle, poser dans un dépôt
      references/      documentation-seule.md (le gabarit de la fiche, trois marques `{{…}}`), chemins-documentation.json (le gabarit du classement et des déclarations), scripts/verify/ (le module de décision, son contrôle et son banc), CONTENU.md
  packages/
    socle-contrats/
      SKILL.md         le processus, en trois étapes
      references/      paquets contracts et utils, règles des paquets, fragments de racine
  backend/
    socle-nest-hexagonal/
      SKILL.md         le processus, en quatre étapes
      references/      squelette du service, règles back, fragments de racine, tickets API
  frontend/
    socle-web-next/
      SKILL.md         le processus, en trois étapes
      references/      squelette du client, règles front, ADR_ALL_WEB-1, fragments, tickets web
  mobile/
    socle-mobile-expo/
      SKILL.md         le processus, en trois étapes
      references/      squelette Expo, règles mobile, ADR_ALL_MOB-1, fragments, tickets mobile
  chaine/
    socle-chaine-de-production/
      SKILL.md         le processus, en quatre étapes, et l'entrée changer-de-ci
      scripts/         changer-de-ci.mjs (changer la CI d'un projet posé) et son banc d'aller-retour, banc de develop.sh, banc du formulaire des réglages de CI
      references/      contrat, index générés, hooks d'agent, labels, CI, méthode, cinq ADR, fragments, liste admin, formulaire des réglages de CI et gabarit d'ADR d'écart
    tickets/
      SKILL.md         la convention, poser, au quotidien, migrer
      scripts/         comparer-copies.mjs, ecrire-scripts-poses.mjs et retirer-les-tests.mjs, lancés depuis le projet et jamais copiés, leurs bancs, empreintes.json (les versions publiées des scripts posés)
      references/      scripts (docs/, verify/) et leurs tests, tracker, labels de triage, gabarits
    anchorpost/
      SKILL.md         exiger le socle, la CLI, la structure, le manifeste, l'index et son gate, la fiche d'écriture, la recette, l'ADR, le pivot 3
      references/      manifeste, fiche d'écriture, ADR, scripts, fragments
    criticite/
      SKILL.md         quand, l'index au pivot 3, le message du sous-agent, tracer, retenir ou corriger, relancer
      scripts/         contexte-regle.mjs (le message du sous-agent) et son banc
      references/      le prompt exact du sous-agent, la source des définitions
    revue-adversariale/
      SKILL.md         poser, quand, le diff, les chemins sensibles, le sous-agent, trier, corriger
      scripts/         diff-revue.sh, chemins-sensibles.mjs
      references/      critères du socle, prompt exact, section de PR
    revue-de-ticket/
      SKILL.md         poser, quand, trois sous-agents, trier, corriger, la section de PR, le ticket seul avant le code
      scripts/         contexte-ticket.mjs et son banc
      references/      critères et prompts des trois axes et du ticket seul, section de PR
    relecture/
      SKILL.md         poser, qui le joue, la distribution, l'arbre à part, le diff relu, les axes, les contrôles de la session, trier, le verdict
      scripts/         gestes.sh, les gestes de la session de relecture, lancé depuis le dossier du skill
      references/      six prompts, six listes de critères, les sous-commandes du script, le gabarit du verdict, les cas limites
    relecteur/
      SKILL.md         qui le lance, la mise en place, ce que rend la passe, créer ou relancer les sessions, leur état, les lignes, la veille
      scripts/         relecteur.mjs (passe, jouer, distribuer, veille), lancé depuis le dossier du skill, et son banc
      references/      le prompt d'une session de relecture et son message de relance
    passe-de-forme/
      SKILL.md         les gardes, les huit étapes, la marque, hors chantier
      references/      le prompt d'une session de passe de forme
    sujet/
      SKILL.md         quand un sujet, session de travail, capitaine, livrer
      scripts/         sujet.sh, le dépôt jouet et le faux gh, les tests
    fusionner/
      SKILL.md         la règle, REST seulement, mise en place, boucle, renvoyer, fin de passage
      scripts/         github.sh, identifiant.mjs, file.sh, passer.sh, pre-controle.sh (le pré-contrôle de la session auteur), boucle.sh, renvoyer.sh, refus.sh, proprietaire.sh, revue-exigee.mjs, migrations-ordre.mjs, commits-a-relire.mjs, verdict.mjs et decision-relecteur.mjs (le verdict et la décision du Relecteur), demande.mjs (la demande `À relire`), meme-contenu.sh, double-relecture.mjs, corrections-de-forme.mjs (les corrections de forme en attente : compter, lister, appliquer, retirer), les tests
    architecte/
      SKILL.md         lire, vérifier l'environnement, la carte du programme, le grilling, lancer, suivre, changer d'architecte
      references/      les prompts de lancement d'un conducteur, d'un capitaine et d'un Relecteur
    passation-architecte/
      SKILL.md         les deux cas, côté sortant (relever, arrêter, coûts, archiver, inscrire, prompt de suite, finir), côté entrant
      references/      messages.md (les messages d'arrêt par rôle), prompt-de-suite.md (le gabarit du prompt de la session de suite), CONTENU.md
    analyse-ci/
      SKILL.md         le script, la lecture, les six étapes de l'analyse complète, la forme d'une proposition
      scripts/         analyse-ci.mjs (lecture, complete), lancé depuis le dossier du skill, et son banc
    chantier/
      SKILL.md         reprendre ou démarrer, setup, les six phases, le suivi à chaque réveil, l'arrêt d'un chantier
      references/      CONTENU.md, regime-7.md (ce qui ne vaut qu'en régime 7, cité par chantier, architecte, fusionner et sujet)
    recette-humaine/
      SKILL.md         quand, les règles du jeu, les quatre phases
      references/      la méthode : familles de défauts, grilles, gabarit de l'inventaire
    cahier-de-recette/
      SKILL.md         le script, ce qu'une campagne laisse, poser, les six phases et leurs arrêts
      scripts/         cahier.mjs (valider, page, resultats, branchement), lancé depuis le dossier du skill, et son banc
      references/      le format du cahier, la méthode et les leçons, le branchement d'un projet, le gabarit de la page et ses capacités, un cahier d'exemple anonymisé
    lancer-recette/
      SKILL.md         démarrer en local, repérer où écrire, jouer, remplir la page, livrer le prompt
      references/      prompt-de-correction.md, le gabarit du prompt livré à la fin
    creation-planning/
      SKILL.md         relever, présenter le tableau et s'arrêter, construire, mettre en ligne
      scripts/         planning.mjs (controler), et son banc
      references/      methode.md (statuts, dates, jauges, données, ton), commune aux deux skills du planning ; page/ (la page et ses données d'exemple)
    mise-a-jour-planning/
      SKILL.md         lire en ligne, relever, corriger les données, vérifier, résumer
    maquette/
      SKILL.md         les trois entrées, les vérifications d'avant tout geste, les cinq étapes et leurs arrêts, un changement après la validation
      references/      pose.md, dessin.md, canevas.md, relecture.md (le message de l'agent qui relit), repasse.md, exemple/ (un écran fictif complet, qui sert de gabarit)
    documenter/
      SKILL.md         l'entrée libre, lire la fiche, classer, ce qui fait autorité par type, les trois questions, quand une décision change, les contrôles, le commit, la règle métier, le sous-agent rédacteur, ce qui vérifie, poser dans un dépôt
      references/      documentation.md (le gabarit de la fiche `.claude/rules/documentation.md`, marques `{{…}}` à remplir), consolidation.md (la mise en conformité d'un dépôt existant), scripts/agent/ (le hook garde-documentation et son banc), scripts/verify/ (le contrôle documentation, sa dette et son banc), CONTENU.md
```

Les bancs (`pnpm test`, joués aussi par la CI) demandent Node ≥ 22, `git` et `jq` (`sudo apt install jq` ou `brew install jq`) ; sans `jq`, chaque banc de la chaîne échoue sur une ligne qui le dit.

## Ajouter un skill

1. Créer `skills/<categorie>/<nom>/SKILL.md`, avec un frontmatter `name` + `description`. La description décide **quand** le skill se déclenche : y mettre les branches, pas une paraphrase du titre.
2. Ajouter `"./skills/<categorie>/<nom>"` au tableau `skills` de `.claude-plugin/plugin.json`.
3. Ajouter une ligne au tableau ci-dessus.
4. **Bumper `version` dans `.claude-plugin/plugin.json`** — c'est ce champ que `claude plugin update maj-skills@maj` compare : sans bump, aucun changement de contenu n'est détecté chez ceux qui ont installé le plugin. Patch pour une correction, mineure pour un skill ou un gabarit ajouté, majeure quand un skill existant change de contrat. Écrire sa note en tête de `NOTES-DE-VERSION.md` (« Ce qui change », « Ce qu'un projet fait pour en profiter »).

Cette règle vaut pour **tout** changement de contenu, pas seulement l'ajout d'un skill.

Une définition de sous-agent neuve s'ajoute dans `agents/<nom>.md` et dans la liste `agents` de `.claude-plugin/plugin.json` ; un skill la lance par son nom, `maj-skills:<nom>`. Le banc `scripts/agents.test.mjs` tient la liste, le frontmatter de chaque définition et chaque nom cité sous `skills/`.

Un skill dont l'étape `poser` copie un dossier de scripts dans `scripts/chaine/` d'un projet ajoute ce dossier à `POSES` dans `scripts/poses.test.mjs` : le garde pose ses fichiers à plat, bancs compris, dans un projet d'essai et y rejoue ses bancs. Un banc de ces dossiers ne lit jamais l'arbre du plugin sans repli vers le fichier du projet. Le garde joue chaque banc en tranches parallèles (`scripts/tranches.mjs`), par les noms de ses tests (`test("…", …)` en début de ligne), chaque test exactement une fois : les tranches d'un même banc tournent en même temps, donc un banc n'écrit jamais dans un chemin fixe partagé (chaque dépôt jouet par `mkdtemp`) ; un banc qui écrit des sous-tests (`t.test`, `describe`, `it`) se joue entier, le texte des chaînes et des commentaires n'étant pas lu comme un appel (`codeSeul`) et le doute jouant entier. Les travaux partent du plus lourd (en tests) au plus léger ; la borne de chacun suit son poids (60 s par test, au moins 300 s) et le tue par son groupe de processus ; le test a pour délai un plafond de 1 800 s, et le journal montre son bilan (`# poses : …`, part du plafond, pire cas, trois marges les plus courtes). La CI joue ces travaux en deux parts, une par machine ; `node scripts/bancs.mjs jouer poses --part <i>/2` en joue une. Limite : un sous-test au nom calculé (`t.test(nom, …)`) ou un `test(` global appelé dans le corps d'un test n'est pas reconnu ; un banc de ces dossiers n'en écrit pas.

Un banc neuf déclare la documentation du dépôt qu'il lit dans `scripts/bancs-lisent.json`, comme le dit `.claude/rules/documentation-seule.md`. `node scripts/bancs.mjs jouer rapides --base <ref>` joue en local les bancs que la CI choisit pour une PR.

Un banc rangé sous `references/` d'un skill, ou dans un dossier de `POSES`, n'est pas posé dans un projet : il s'ajoute à `TESTS_DU_PLUGIN` de `tickets/references/scripts/docs/poses-du-plugin.mjs`. Il doit encore passer hors du plugin, dans le projet d'essai. Pour un banc rangé sous `references/`, `scripts/references-posees.test.mjs` le copie dans un dépôt jouet, à sa place de projet (`agent/` → `scripts/agent/`, `scripts/<d>/` → `scripts/<d>/`), avec ses voisins, les dépendances de la racine et le contrat du gabarit aux régimes 8 et 7, et le joue sans `NODE_PATH` ; un banc rangé ailleurs sous `references/` le rougit. Un banc du plugin, qui lit l'arbre du plugin (un gabarit, un autre skill), vit sous `scripts/` d'un skill que rien ne pose (hors de `POSES` de `scripts/poses.test.mjs`), jamais sous `references/`.

Un fichier ajouté à un skill pour être posé sous `scripts/` d'un projet s'ajoute à `FICHIERS_POSES` du même script. Après un ajout à l'une des deux listes, `node <chemin de ce script>`, joué dans `socle-monorepo/references/racine/`, met à jour le bloc `socle:poses-du-plugin` du gabarit `.prettierignore` : le lint et Prettier du projet ne lisent pas le code vendu du plugin, et lisent les scripts que le projet écrit à côté. `scripts/dossiers-poses.test.mjs` tient les deux listes égales aux fichiers des dossiers de pose (`references/agent/`, `references/scripts/<d>/`, les scripts posés sous `scripts/chaine/`, et tout `scripts/<d>/` qu'un `SKILL.md` nomme), hors de `scripts/db/` (un script shell, le dossier reste au projet). Un script que les skills ne posent plus passe de `FICHIERS_POSES` à `ANCIENS_SCRIPTS`, et son banc de `TESTS_DU_PLUGIN` à `ANCIENS_TESTS` ; le même banc compare `FICHIERS_RETIRES`, qui les réunit, à l'historique. Un dossier nouveau s'ajoute aussi à `DOSSIERS_POSES` de `socle-chaine-de-production/references/agent/regles.mjs`, et aux deux motifs de `relecture/scripts/gestes.sh` : le même banc les tient égaux. Ce skill joue `node scripts/docs/poses-du-plugin.mjs` à son étape « poser ».

Toute PR qui ajoute, change, déplace ou retire un script posé joue `node scripts/empreintes-des-scripts.mjs`, après sa montée de version, et commite le relevé `skills/chaine/tickets/scripts/empreintes.json`. La commande lit tout l'historique de `main` ; sur un clone superficiel, elle s'arrête et donne la commande git à jouer. `scripts/empreintes-des-scripts.test.mjs` refuse un relevé périmé. Après une mise à jour avec `main`, la PR renumérote sa version, puis rejoue la commande ; un conflit dans le relevé se règle de la même façon, en prenant l'un des deux côtés avant de la rejouer.

Rien sous `skills/` ni `scripts/` ne nomme un projet client, un client, une personne ni une session (règle d'écriture : `docs/agents/issue-tracker.md`). Un banc qui garde l'absence d'un nom de projet importe `nomsDeProjets()` (`scripts/noms-de-projets.mjs`), qui compare des empreintes SHA-256, jamais le nom en clair ; une empreinte d'un mot court se confirme par devinette : elle évite seulement d'écrire le nom. La règle d'écriture est gardée par `scripts/depot-public.test.mjs`, dans `pnpm test`, qui refuse sur toute PR des formes génériques (identifiants de plateforme, ligne `Responsable:` nominative, branche à initiales, contexte réel, adresse réelle, autre auteur, nom de projet par empreinte). Un nom de client ou de personne qu'aucune forme générique ne prend ne s'écrit pas : la règle le dit et la relecture le voit (`P-9`). Les messages de commit et les corps de PR ne portent jamais la ligne d'attribution `Claude-Session:` (`P-69`, consigne dans `CLAUDE.md`) : `.github/workflows/attribution.yml` refuse une PR qui la porte (`scripts/attribution.mjs`), et l'historique antérieur reste tel quel. Une PR qui touche l'un de ces deux fichiers se contrôle avec sa propre version : elle passe par la contre-relecture de l'architecte (ticket 128, « Limite »).

Un banc ne recopie jamais le filtre des variables `GIT_*` : il importe `environnementDeBanc()` (`scripts/docs/environnement-de-banc.mjs` du socle, réexporté par `depot-jouet.mjs`), qui retire aussi `FORCE_COLOR` et pose `NO_COLOR=1`. `scripts/un-seul-environnement-de-banc.test.mjs` refuse toute copie.

Ce qui dépasse une page va dans `references/`, atteint par un pointeur depuis `SKILL.md` — le corps du skill reste lisible, et les détails ne se chargent qu'au besoin.

> **Les liens à l'intérieur de `references/` ne résolvent pas dans ce dépôt, et c'est normal.** Ce sont des gabarits : leurs chemins relatifs visent le **projet généré**, pas l'arborescence du skill. Les cliquer depuis GitHub donne des 404 sans que rien ne soit cassé. Ce qui doit résoudre ici, ce sont les liens du `README.md`, des `SKILL.md` et de leurs `CONTENU.md`.

## Renommer

Deux chaînes à changer, et rien d'autre :

- `maj` — le nom du **marketplace**, dans `.claude-plugin/marketplace.json`. Il n'a pas à correspondre au nom du dépôt GitHub : c'est lui qu'on écrit après le `@` dans `claude plugin install <plugin>@<marketplace>`.
- `maj-skills` — le nom du **plugin**, dans les deux manifestes. C'est le préfixe d'invocation (`/maj-skills:<skill>`).

## Licence

MIT.
