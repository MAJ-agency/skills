---
name: documenter
description: Procédure stricte et obligatoire pour écrire ou modifier n'importe quelle documentation d'un dépôt du socle — règle métier (créer ou amender), spec, ticket, ADR, entrée du glossaire, carte de chantier ou de programme, question ouverte, documentation d'architecture ou de méthode, README, CLAUDE.md, fiche ou skill de .claude — à charger avant le premier mot écrit, par toute session, sous-agent rédacteur compris, et par le produit qui l'appelle lui-même avec ce qu'il veut écrire en mots libres (« une spec pour l'export », « amender la règle RULE_ALL_LIC-3 », « une ADR sur la file de messages », « un ticket pour … »). Classe la demande d'après la table « quelle information va où » de la fiche du projet `.claude/rules/documentation.md`, passe par le gabarit ou le skill qui fait autorité pour chaque type (tickets, criticite, gabarit d'ADR), puis applique toujours la même procédure : les trois questions avec les recherches réellement jouées, une décision qui change répercutée partout, les contrôles, les recherches écrites dans le message de commit. Le hook garde-documentation refuse l'écriture d'un fichier des chemins de la fiche tant que la session ne l'a pas chargé par l'outil Skill. Porte aussi le gabarit de la fiche, le hook, le contrôle de la documentation et la procédure de mise en conformité d'un dépôt existant. Une information à un seul endroit, partout ailleurs une citation.
argument-hint: '<ce que je veux écrire, en mots libres>'
---

# Documenter

Les règles de la documentation vivent dans une seule fiche, celle du dépôt : **`.claude/rules/documentation.md`**, tirée du gabarit [`references/documentation.md`](references/documentation.md) et remplie pour la structure du dépôt. Ce skill ne les recopie pas et n'en ajoute aucune : il dit dans quel ordre les appliquer. Là où il nomme une section, c'est une section de cette fiche.

**Chaque étape est obligatoire**, à chaque écriture de documentation, si petite soit-elle : une ligne de glossaire, une case de carte, un mot d'un ticket. Une étape sautée se dit dans le message de commit, avec sa raison ; elle ne se saute jamais en silence.

**Une seule entrée** : `/maj-skills:documenter <ce que je veux écrire, en mots libres>`. Sans argument (le skill chargé par une session avant d'écrire), l'entrée est ce que la session s'apprête à écrire.

## 1. Lire la fiche en entier

Lire `.claude/rules/documentation.md` du début à la fin, avant le premier mot écrit, même si elle a déjà été lue plus tôt dans la session : une compaction a pu l'effacer du contexte.

**Le dépôt n'a pas de fiche** : le dire en une phrase, et proposer sa pose (section « Poser dans un dépôt ») ; jusque-là, le gabarit [`references/documentation.md`](references/documentation.md) tient lieu de fiche, ses marques `{{…}}` lues comme la convention du skill `tickets`. Rien ne s'écrit d'après une règle de mémoire.

## 2. Classer la demande

Pour chaque information de la demande, la table de la fiche (« Quelle information va où ») donne son type et son seul endroit : règle métier, spec, ticket, ADR, glossaire, carte, décision, question ouverte, documentation d'architecture ou de méthode, README ou `CLAUDE.md`. Dire en une ligne, avant d'écrire, ce qui va être écrit et où :

```text
Je vais écrire : <type> dans <fichier ou dossier> ; <type> dans <…> ; et citer <identifiant> dans <…>.
```

Une demande qui touche plusieurs types les liste tous (une spec qui porte deux règles neuves : deux règles, une spec, une décision dans la carte). Une information que la table ne range nulle part ne s'écrit pas dans un document voisin : la loi de la fiche, point 4. Une demande ambiguë (« documente l'export ») : la question au demandeur, une seule, avant d'écrire.

## 3. Passer par ce qui fait autorité pour le type

Ce skill ne redit le contenu d'aucun gabarit ni d'aucun skill : il y renvoie.

| Type                          | Ce qui fait autorité                                                                                                                                                                                                 |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| spec, ticket                  | le skill `tickets` : numérotation (`next-id.mjs`), gabarit, réservation, ticket « prêt pour agent » ; un ticket prêt est relu seul avant le code (`revue-de-ticket avant <ID>`)                                       |
| règle métier                  | la section « Règle métier » plus bas                                                                                                                                                                                 |
| ADR                           | le format de `docs/methode/decisions.md` (« ADR — quand en écrire une », MADR simplifié), le numéro par `node scripts/docs/next-id.mjs ADR <CTX> <TRI>`                                                             |
| glossaire                     | la section « Le glossaire » de la fiche, et les règles de tenue en tête du glossaire                                                                                                                              |
| question ouverte              | `docs/questions-ouvertes.md`, au format de son en-tête                                                                                                                                                               |
| carte, décision               | le gabarit de carte du skill `tickets` (`carte.map.md`, `programme.md`) : une décision est une ligne de `## Decisions-so-far`, qui dit ce qu'elle tranche et où c'est écrit ; une décision remplacée se barre ou le dit |
| méthode, architecture, README | l'endroit que donne la table ; un `CLAUDE.md` ou un `README.md` renvoie, il ne redit pas                                                                                                                              |

Le projet a un gabarit ou une convention qui diffère : c'est le sien qui vaut, et sa fiche le dit.

## 4. Pour chaque information, les trois questions, recherches jouées

Appliquer la section « Avant d'écrire : les trois questions » de la fiche, **information par information**, non fichier par fichier : la table de l'étape 2 répond à la première, et ce qui vit ailleurs se cite selon « Comment citer » ; les recherches que la fiche prescrit, avec les mots clés **et** les identifiants de l'information, sont **réellement jouées**, et ce qu'elles rendent est lu ; ce qu'elles montrent se règle comme la fiche le dit.

Garder chaque commande jouée, telle quelle : elle va dans le message de commit (étape 7). **Une réponse donnée sans recherche jouée ne compte pas.** Pour une entrée du glossaire, relire aussi « Le glossaire » ; pour tout le reste, « Ce qu'on ne fait jamais ».

## 5. Quand une décision change, en renverse ou en amende une autre

Suivre la section de la fiche du même nom, **toutes ses étapes, dans l'ordre**, avant le commit. Ses recherches sont jouées et gardées comme à l'étape 4.

## 6. Jouer les contrôles

Jouer chaque commande de la section « Contrôles avant le commit » de la fiche, dont le contrôle `scripts/verify/documentation.mjs`, et corriger tout écart **dans la documentation**, jamais en contournant le contrôle, en changeant la fiche pour le faire taire, ni en gelant une dette nouvelle.

## 7. Écrire les recherches jouées dans le message de commit

Le corps du message de commit liste, sous une ligne `Recherches jouées :`, chaque commande des étapes 4 et 5, une par ligne, telle qu'elle a été jouée, puis, s'il y en a, les étapes sautées et leur raison. Un commit de documentation sans cette liste est incomplet : la relecture la lit pour juger une redite ou une citation périmée.

## Règle métier

Une règle métier se crée ou s'amende par ce skill : `/maj-skills:documenter amender la règle RULE_ALL_LIC-3 : <ce qui change>`, ou `/maj-skills:documenter une règle nouvelle : <ce qu'elle exige>`, par le produit ou par une session. Les étapes 1 à 7 jouent ; ces gestes s'y ajoutent, à l'étape 3 :

1. **Le fichier.** Il se lit et s'écrit d'après le gabarit de règle du skill `tickets` (`docs/agents/gabarits/regle.md` du projet) : l'énoncé une fois dans le corps, les cas dans l'en-tête. Une règle nouvelle prend son numéro par `node scripts/docs/next-id.mjs RULE <CTX> <TRI>`, son trigramme au registre de `docs/methode/nomenclature.md`. **Le format de l'en-tête suit le pivot des règles**, lu comme le skill `criticite` le lit (étape 1 : la clé `regles.schema` de `.claude/chaine.json`, sinon l'index Anchorpost) ; hors du pivot 3, ni `criticality`, ni `cases`, ni `notApplicableFamilies`.
2. **Le statut.** Une règle nouvelle naît `candidate`. `validated` ne s'écrit que sur la parole d'une personne qui tranche, avec sa date et son nom ; un agent ne l'écrit jamais de lui-même. Un passage qui ne vaut plus se barre dans le fichier, avec la date et la source, comme le gabarit le dit.
3. **Qui la cite.** Retrouver chaque spec, ticket, carte, entrée du glossaire et autre règle qui la cite ou la redit, par les recherches de la section « Quand une décision change, en renverse ou en amende une autre » de la fiche, par l'identifiant de la règle **et** par les mots de son énoncé, puis corriger comme elle le dit (étape 5).
4. **La criticité.** À toute création et à tout changement d'énoncé, le skill `criticite` se lance sur la règle, comme il le demande, avant tout code ; sa commande et ses sorties brutes vont dans la section `## Criticité` de la PR. Un sous-agent qui rédige ne le lance pas : la session qui l'a lancé le lance, le fichier écrit. Hors du pivot 3, le skill le dit et s'arrête : la règle reste « à classer ».
5. **La décision.** La décision qui crée ou change la règle va dans la carte du programme, ou du chantier, si le projet en a une (`## Decisions-so-far`, une ligne, avec les fichiers changés) ; sinon dans la section `## Décisions` de la spec qui porte la règle.

## Pour un sous-agent qui rédige

Une session qui fait rédiger de la documentation par un sous-agent lui écrit, en tête de son message : « Avant d'écrire, charge le skill `maj-skills:documenter` (ou, s'il n'est pas dans ta liste, lis `~/.claude/plugins/marketplaces/maj/skills/chaine/documenter/SKILL.md`) et suis-le ; rends les recherches jouées avec ton travail. » Elle recopie ces recherches dans son message de commit.

## Ce qui vérifie

- **Le hook** `scripts/agent/garde-documentation.mjs` refuse `Write`, `Edit`, `MultiEdit` et `NotebookEdit` sur un fichier des `paths:` de la fiche tant que la transcription de la session (ou du sous-agent) ne porte pas l'appel de ce skill par l'outil `Skill`, sous `maj-skills:documenter` ou sous `documenter` (un skill local). Il cite la consigne : charger le skill, puis recommencer.
- **Le contrôle** `scripts/verify/documentation.mjs`, dans la commande de contrôle du dépôt, juge ce qui se voit sans lire le sens : le glossaire contre la ligne « Interdit dans une entrée » de la fiche, et les redites d'un énoncé de règle. Une règle au statut `obsolete` ou `rejected` n'est pas lue : son texte n'est plus une règle, et sa ligne de résultat les compte. Il remplace le gate `glossaire` et reprend sa dette.
- **La relecture** juge le reste contre la fiche (critère « Redite »).

## Poser dans un dépôt

Le gabarit de fiche, le hook et le contrôle sont dans ce skill, sous `references/` ; `socle-monorepo` les pose dans un dépôt neuf, `architecte` dans un dépôt existant (§ 8, « La repose de la documentation »). La pose, pour qui la fait à la main :

1. **La fiche.** Copier `references/documentation.md` vers `.claude/rules/documentation.md`, puis remplir **chaque** marque `{{…}}` pour la structure du dépôt : les `paths:`, la colonne « Son seul endroit » de la table, la ligne « Fichiers de règle », la ligne « Hors du contrôle des redites », la ligne « Hors de la fiche » (les fichiers `.md` suivis qui ne sont pas de la documentation, ou « aucun »), la nomenclature, les dossiers des recherches, les commandes de contrôle. Rien d'autre ne change à la pose ; une règle propre au dépôt s'ajoute ensuite dans sa fiche, jamais dans le plugin.
2. **Le hook.** Copier `references/scripts/agent/garde-documentation.mjs` et `garde-documentation-regles.mjs`, sans leur test, sous `scripts/agent/`, puis le brancher dans `.claude/settings.json`, sous `hooks.PreToolUse` : `{ "matcher": "Edit|Write|MultiEdit|NotebookEdit", "hooks": [{ "type": "command", "command": "node \"$CLAUDE_PROJECT_DIR\"/scripts/agent/garde-documentation.mjs", "timeout": 30, "onFailure": "block" }] }`.
3. **Le contrôle.** Copier `references/scripts/verify/documentation.mjs`, `documentation-regles.mjs`, `glossaire-dette.json` (sauf si le dépôt a déjà le sien, gardé tel quel), sans leur test, sous `scripts/verify/`, puis ajouter `node scripts/verify/documentation.mjs` à la commande de contrôle du dépôt, à la place de `node scripts/verify/glossaire.mjs` s'il l'avait (et retirer `glossaire.mjs`, `glossaire-regles.mjs`, `glossaire.test.mjs`). En CI, sur une PR : `node scripts/verify/documentation.mjs --base <base de la PR>`.
Après la copie, `node scripts/docs/poses-du-plugin.mjs` (posé par `tickets`, s'il est là) écrit ou met à jour le bloc `socle:poses-du-plugin` de `.prettierignore` : les scripts copiés restent des copies conformes du plugin. Puis écrire le relevé (skill `tickets`, « Le relevé des scripts posés »).

4. **Un dépôt dont la documentation n'est pas encore conforme** : la mise en conformité suit [`references/consolidation.md`](references/consolidation.md), et le contrôle n'entre dans la commande de contrôle qu'avec elle.

## Ne jamais

- Écrire d'après une règle de la fiche citée de mémoire, sans l'avoir relue (étape 1).
- Recopier dans ce skill, dans un `CLAUDE.md` ou dans un prompt une règle de la fiche : on la cite.
- Répondre « elle n'existe pas encore » sans avoir joué la recherche.
- Laisser pour « plus tard » une redite ou une citation périmée que la recherche a montrée.
- Écrire `validated`, baisser une criticité, ou retirer une règle d'une ligne `Règles:` pour en baisser la criticité : gestes d'une personne.
