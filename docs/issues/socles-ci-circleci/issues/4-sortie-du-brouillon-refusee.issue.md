# Quand GitHub refuse la sortie du brouillon, la session rouvre sa PR hors brouillon

Status: ready-for-agent
Type: task
Modèle: sonnet — une règle de méthode et une case de la recette de l'admin, recopiées là où la méthode s'écrit, bancs de texte à l'appui ; la décision est prise (A-38).
Blocked by: —
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/socle-chaine-de-production/references/docs-agents/chaine-de-production.md` (§ 5, étape 5, l. 130), `skills/chaine/socle-chaine-de-production/references/admin.md` (l. 14 et 18), `skills/chaine/sujet/scripts/sujet.sh` (le message qui dit « sortir du brouillon avant le dernier push »), `skills/chaine/fusionner/scripts/messages-du-regime.test.mjs`, `skills/chaine/chantier/references/regime-7.md`, `skills/chaine/socle-chaine-de-production/references/fragments/claude-md-fusion.md`, `skills/chaine/sujet/SKILL.md`, `skills/chaine/tickets/references/agents/issue-tracker.md`, `skills/chaine/revue-de-ticket/SKILL.md`, `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`

Programme : [`../../../programmes/socles-a-jour.programme.md`](../../../programmes/socles-a-jour.programme.md). Spec : [`../socles-ci-circleci.spec.md`](../socles-ci-circleci.spec.md) (règle 3, A-14, A-38). Part de `main` (9.1.0).

## Le besoin

Constat du 2026-11-29, relayé par l'architecte du programme Atalian : sur `atalian-offer-generator`, GitHub a refusé trois fois au compte des sessions la sortie du brouillon (« … does not have permission to mark the pull request … ready for review »), quand le même geste a réussi sur `fedora`. Or la règle 3 de la spec (9.0.0) fait sortir la PR du brouillon avant le dernier push : sur un tel dépôt, une session ne peut plus finir seule, et sa PR reste rouge (`perimetre` rouge sur un brouillon).

**Quand le ticket est fait :**

1. A-38 est écrite partout où la méthode « sortir du brouillon, puis pousser » est écrite (la liste des fichiers chauds ; chercher aussi par `grep -rn "brouillon" skills/` et n'en laisser aucun qui la contredise) : si GitHub refuse la sortie du brouillon, la session ferme sa PR brouillon (commentaire : « Fermée : sortie du brouillon refusée par GitHub ; rouverte hors brouillon en #<n> »), en ouvre une neuve **hors brouillon** depuis la même branche, avec le même titre et le même corps, met le nouveau numéro dans la ligne `Status: Fait — PR #<n>` du ticket, puis pousse : ce push crée le pipeline qui compte. Elle le dit à qui l'a lancée (conducteur ou architecte), qui le note au journal de sa carte. Jamais de commit vide.
2. `admin.md` gagne, dans la recette CircleCI (près de la l. 14), une case : vérifier que le compte des sessions peut sortir une PR du brouillon sur le dépôt (un essai sur une PR jetable) ; sinon, la réglage à donner (droit d'écriture du compte, ou permission « Pull requests: write » de l'application GitHub qu'utilisent les sessions), et dire que la méthode a un repli (point 1).
3. Le message de `sujet.sh` qui dit la règle, et son banc `messages-du-regime.test.mjs`, disent le repli en une phrase.
4. Plugin : patch suivante de `main` à la livraison, avec sa note dans `NOTES-DE-VERSION.md`.
5. `pnpm test` vert, aucun banc sauté ni assoupli.

## Hors périmètre

Le capitaine (ticket 3). Les projets existants : ils reçoivent la règle par la repose.

## Comments
