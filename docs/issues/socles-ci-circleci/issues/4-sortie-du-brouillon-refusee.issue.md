# Quand GitHub refuse la sortie du brouillon, la session rouvre sa PR hors brouillon

Status: Fait — PR #211
Type: task
Modèle: sonnet — une règle de méthode et une case de la recette de l'admin, recopiées là où la méthode s'écrit, bancs de texte à l'appui ; la décision est prise (A-38).
Blocked by: —
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/socle-chaine-de-production/references/docs-agents/chaine-de-production.md` (§ 5, étape 5, l. 130), `skills/chaine/socle-chaine-de-production/references/admin.md` (l. 14 et 18), `skills/chaine/sujet/scripts/sujet.sh` (l. 478, fonction `demande_de_relecture` : « PR hors brouillon, puis le dernier push »), `skills/chaine/fusionner/scripts/messages-du-regime.test.mjs` (l. 97), `skills/chaine/chantier/SKILL.md` (l. 67, PR de cadrage du conducteur), `skills/chaine/chantier/references/regime-7.md`, `skills/chaine/socle-chaine-de-production/SKILL.md` (l. 39), `skills/chaine/socle-chaine-de-production/references/CONTENU.md` (l. 31), `skills/chaine/socle-chaine-de-production/references/adr/ADR_ALL_ARC-N-ci-sur-circleci.md` (l. 24 et 46), `skills/chaine/socle-chaine-de-production/references/scripts/ci/perimetre.mjs` (l. 97, la note qu'une session lit quand sa PR est rouge), `skills/chaine/socle-chaine-de-production/references/scripts/ci/perimetre.test.mjs` (l. 72), `skills/chaine/socle-chaine-de-production/references/circleci/config.yml` (l. 6-8), `skills/chaine/socle-chaine-de-production/references/fragments/claude-md-fusion.md`, `skills/chaine/architecte/SKILL.md` (l. 108), `skills/chaine/sujet/SKILL.md`, `skills/chaine/tickets/references/agents/issue-tracker.md` (l. 29-30), `skills/chaine/revue-de-ticket/SKILL.md` (l. 19 et 58), `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`

Programme : [`../../../programmes/socles-a-jour.programme.md`](../../../programmes/socles-a-jour.programme.md). Spec : [`../socles-ci-circleci.spec.md`](../socles-ci-circleci.spec.md) (règle 3, A-14, A-38). Part de `main` (9.1.0).

## Le besoin

Constat du 2026-11-29, relayé par l'architecte du programme du troisième projet : sur le troisième projet, GitHub a refusé trois fois au compte des sessions la sortie du brouillon (« … does not have permission to mark the pull request … ready for review »), quand le même geste a réussi sur le deuxième projet. Or la règle 3 de la spec (9.0.0) fait sortir la PR du brouillon avant le dernier push : sur un tel dépôt, une session ne peut plus finir seule, et sa PR reste rouge (`perimetre` rouge sur un brouillon).

**Quand le ticket est fait :**

1. A-38 est écrite partout où la méthode « sortir du brouillon, puis pousser » est écrite (la liste des fichiers chauds ; chercher aussi par `grep -rn "brouillon" skills/`). Le repli s'écrit en entier dans `chaine-de-production.md` § 5, étape 5. Chaque autre mention le reçoit en une phrase, ou un renvoi au § 5 ; aucune ne le contredit. Ce que le § 5 dit :
   - **Quand** : GitHub refuse à la session la sortie du brouillon.
   - **L'ordre des gestes**, tous dans le même tour :
     1. Fermer la PR brouillon (`update_pull_request`, `state: closed`). GitHub refuse deux PR ouvertes de même tête et même base.
     2. Ouvrir la neuve hors brouillon (`create_pull_request`, `draft: false`), depuis la même branche, avec la même base, le même titre et le même corps.
     3. Lui poser la même liste d'étiquettes que l'ancienne (`issue_write`, `labels` : `hors-sujet`, `prio:haute`, `ci-complète`…, celles que portait l'ancienne).
     4. Commenter l'ancienne avec le nouveau numéro (`add_issue_comment`) : « Fermée : sortie du brouillon refusée par GitHub ; rouverte hors brouillon en #<n> ».
     5. Rejouer le contrôle « titre (#n) » avec le nouveau numéro (120 caractères, commitlint).
     6. Republier sur la PR neuve la déclaration `Périmètre — …` et les commentaires liés de la section `## Criticité`, s'il y en avait.
     7. Poser `Status: Fait — PR #<n>` (le nouveau numéro) dans le ticket, commiter, puis pousser : ce push crée le pipeline qui compte. Jamais de commit vide.
   - **Pourquoi d'une traite** : entre la fermeture et la réouverture, `ticket-libre.mjs` verrait le ticket LIBRE. La branche d'une PR fermée y est ignorée (`skills/monorepo/socle-monorepo/references/scripts/docs/pr-ouvertes.mjs` l. 77, `skills/chaine/tickets/references/scripts/docs/ticket-libre.mjs` l. 99).
   - **La branche est gardée** : ce n'est pas un abandon. L'abandon ferme la PR et supprime la branche (`issue-tracker.md` l. 30).
   - **Le régime** : la PR neuve suit le régime de sa propre date d'ouverture (`skills/chaine/fusionner/scripts/passer.sh` l. 141 lit son `created_at` ; `skills/chaine/chantier/references/regime-7.md` l. 5). Après la réouverture, la session relit son régime : la ligne `régime 8 : …` que donne `sujet.sh demarrer`, ou la règle de `relecture.depuis`. Elle livre selon lui.
   - **Le dire** : la session dit le repli, le nouveau numéro et son régime à qui l'a lancée (conducteur ou architecte), qui le note au journal de sa carte.
   - **Si GitHub refuse aussi la fermeture** : la session s'arrête et l'écrit à qui l'a lancée. Elle n'improvise rien. `admin.md` le dit (point 2).
   - **Les autres mentions** : le conducteur suit le même repli pour sa PR de cadrage (`chantier/SKILL.md` l. 67), l'architecte pour la sienne (`architecte/SKILL.md` l. 108). La note de `perimetre.mjs` (l. 97), celle qu'une session lit quand sa PR est rouge, nomme le repli ; son banc `perimetre.test.mjs` (l. 72) la suit. `issue-tracker.md` (l. 29-30) nomme les outils du repli. `revue-de-ticket/SKILL.md` (l. 19 et 58) dit « sortie du brouillon, ou rouverte hors brouillon (A-38) ».
2. `admin.md` gagne, dans la recette CircleCI (près de la l. 14), une case : vérifier que le compte des sessions peut sortir une PR du brouillon sur le dépôt (un essai sur une PR jetable) ; sinon, le réglage à donner (droit d'écriture du compte, ou permission « Pull requests: write » de l'application GitHub qu'utilisent les sessions), et dire que la méthode a un repli (point 1). Elle dit aussi que si GitHub refuse même la fermeture, la session s'arrête : l'admin règle le droit.
3. Le message de `sujet.sh` qui dit la règle (l. 478, `demande_de_relecture`), et son banc `messages-du-regime.test.mjs` (l. 97), disent le repli en une phrase. Le banc garde `à-relire,\njamais à-fusionner`.
4. Plugin : patch suivante de `main` à la livraison, avec sa note dans `NOTES-DE-VERSION.md`. Pour un dépôt déjà posé, la note met dans « à faire » la vérification par l'admin du droit de sortie du brouillon (le troisième projet compris).
5. `pnpm test` vert, aucun banc sauté ni assoupli.

## Hors périmètre

Le capitaine (ticket 3). Les projets existants : ils reçoivent la règle par la repose.

## Comments

- Décision prise par défaut (la consigne d'écriture du dépôt interdit tout nom de projet dans les fichiers livrés) : la note de version 9.1.1 dit « un projet où ce droit manque déjà » et ne nomme pas le projet cité au point 4 ; la vérification de l'admin le couvre sans le nommer.
- Un test de contexte (`scripts/references-posees.test.mjs`, `scripts/socle-pose-passe-son-gate.test.mjs`) échoue sans `pnpm install` : ce n'est pas une régression, `node_modules` manque dans une session neuve.
