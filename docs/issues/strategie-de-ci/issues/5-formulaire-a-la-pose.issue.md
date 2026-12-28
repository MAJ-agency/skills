# Le formulaire des réglages de CI, à la pose et à la repose

Status: Fait — PR #383
Type: task
Modèle: sonnet — un texte de skill et un gabarit d'ADR, sur des réglages déjà définis.
Blocked by: 4
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/socle-chaine-de-production/SKILL.md` (étape 1), `skills/chaine/socle-chaine-de-production/references/formulaire-ci.json` (nouveau) et son banc, `skills/chaine/socle-chaine-de-production/references/adr/ADR_ALL_ARC-N-ecart-de-ci.md` (nouveau), `skills/chaine/architecte/SKILL.md` (§ 8), `scripts/depot.test.mjs`, `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`, `graphify-out/`

Spec : [`../strategie-de-ci.spec.md`](../strategie-de-ci.spec.md) (règle 10 ; A-14, A-16, A-20). Suit le ticket [4](4-gabarits-de-ci-des-projets.issue.md).

## Le besoin

À la pose, les questions sont du texte libre, et aucune ne porte sur la stratégie de CI.

## Ce qui est à faire

1. **Le texte du formulaire** est dans `references/formulaire-ci.json` : les deux appels, leurs questions, leurs options dans l'ordre, l'option recommandée, l'effet et l'exemple de chacune, et la valeur qu'elle écrit. L'étape 1 du skill le lit et ne le recopie pas.
2. **Premier appel** de l'outil `AskUserQuestion`, deux questions :
   - « Quels réglages de CI ? » : « Garder tous les réglages recommandés », puis « Choisir un par un » ;
   - « Quelle CI ? » : GitHub Actions, puis CircleCI, chacune avec sa raison.
3. **Second appel**, seulement après « Choisir un par un », quatre questions : `testDb`, `apresFusionDevelop`, `brouillon`, `prePush`. Le choix recommandé est le premier et porte « (Recommandé) ». Chaque option dit son effet en une phrase, avec un exemple. Les options sont les valeurs de A-20. Pour `brouillon`, un choix unique : rien de plus, `qualite`, ou `qualite` et `test-db`.
   - Avant le premier appel, la session lit si `develop` exige une branche à jour. La valeur de `apresFusionDevelop` en découle (A-20) :
     - `develop` n'existe pas encore, ou l'exige : la question se pose, et `rien` est recommandé. Sur un dépôt neuf, la case de `admin.md` pose cette exigence ;
     - `develop` existe et ne l'exige pas : la question ne se pose pas. La valeur est `tout`. La première question du premier appel le dit, et dit que la case de `admin.md` permettrait `rien` ;
     - la protection est illisible : la session demande en texte si la case « Require branches to be up to date before merging » est cochée, puis suit la réponse.
4. **Un écart** est une valeur différente du défaut de A-14.
   - La session demande sa raison en texte, écrit l'ADR depuis le gabarit nouveau et la cite dans `ci.ecarts`. Pour un `tout` imposé par `develop`, elle ne demande rien : la raison est ce fait.
   - `testDb`, `brouillon` et `prePush` ne demandent aucun autre changement : `perimetre.mjs` et le hook lisent la clé (ticket 4). Avec `tout`, la session change aussi les déclencheurs du fichier de CI, comme le skill les donne pour chaque CI.
   - Le choix entre CircleCI et GitHub Actions n'est pas un écart : il a déjà son ADR.
5. **Les trois autres questions** de l'étape 1 (chemins sensibles, filles par vague, migrations) gardent leur texte. Elles se posent en texte, dans un seul message, avant le premier appel.
6. **La repose des réglages de CI**, un paragraphe à part dans `architecte/SKILL.md`, § 8, indépendant du régime comme « La repose de la documentation ».
   - La première question a trois options, dans cet ordre : « Garder tous les réglages recommandés », « Garder les réglages en place », « Choisir un par un ».
   - La question « Quelle CI ? » n'est pas posée : changer de CI est l'entrée `changer-de-ci`.
   - Chaque question du second appel dit la valeur en place. Dans un projet sans la clé, la session la lit dans la CI et le hook pre-push ; illisible, elle écrit « inconnue ». Avec « Garder les réglages en place », elle pose la question des seuls réglages « inconnus ».
   - `machines` n'est jamais changé par le formulaire, « Garder tous les réglages recommandés » compris.
   - Un écart gardé, qui a déjà son ADR, ne redemande rien. Un écart gardé sans ADR suit le point 4. Un retour au défaut retire l'entrée de `ci.ecarts`, et l'ADR passe à « remplacée ».
7. **Sans l'outil** `AskUserQuestion`, les mêmes questions se posent en texte, dans le même ordre.
8. **La version** : la mineure suivante de `main`, avec sa note.

## Tests attendus

- Le banc de `formulaire-ci.json` :
  - au plus quatre questions par appel ; GitHub Actions avant CircleCI ;
  - chaque réglage de A-20 a sa question, sauf `machines`, dont la question est refusée ;
  - chaque valeur écrite passe `check:ci`, avec une ADR citée quand elle n'est pas le défaut ;
  - la première est le défaut du gabarit `chaine.json` et porte « (Recommandé) », et chaque option a son effet et son exemple ;
  - la variante de la repose a ses trois options, dans l'ordre, sans la question de la CI ; la variante d'un `develop` sans exigence n'a pas de question sur `apresFusionDevelop`, et sa première question porte l'annonce de `tout` et de la case de `admin.md`.
- Un banc pose la chaîne avec `tout` et les déclencheurs que donne le skill, sous chaque CI : `check:ci` passe.
- Un banc de texte : l'étape 1 renvoie au fichier, garde ses trois autres questions mot pour mot et nomme le repli en texte ; `architecte/SKILL.md` porte la repose des réglages de CI.
- Une pose avec un écart passe `check:ci` ; la même sans l'ADR est refusée.
- Un essai du formulaire dans une vraie session, sur un dépôt vide. La PR en donne les réponses et la clé `ci` obtenue. Un second essai rejoue la repose sur ce même dépôt.
- Sans test automatique : la conduite de la session (l'ordre des questions et des appels, le second appel après « Choisir un par un » seulement, la lecture de la protection et des valeurs en place, la raison demandée, l'ADR écrite, gardée ou passée à « remplacée »). Une session lit une consigne, et aucun banc ne la joue ; les deux essais le montrent.

## Hors périmètre

- Une interface hors de Claude Code.

## Comments

2026-12-26 — Relu seul avant le code, deux passages par deux agents neufs : chaque bloquant est corrigé dans le ticket, chaque doute y a sa réponse. Les corrections du second passage n'ont pas été relues — maj-skills:axe-de-relecture, Sonnet

2026-12-26 — Choix faits en codant, là où le ticket ne tranchait pas :

- **Les deux essais dans une vraie session ne sont pas joués.** La session qui a codé n'avait personne pour répondre au formulaire : une question part à l'architecte, jamais au produit. La conduite de la session reste donc non prouvée. L'architecte a accepté, le 2026-12-26, de livrer sans eux : les deux essais restent à faire après la fusion, et il les organise avec le produit.
- **« (Recommandé) »** est ajouté à « CircleCI » et à la première option de chaque réglage. « Garder tous les réglages recommandés » garde son libellé.
- **La protection de `develop`** se lit aux deux endroits que GitHub cumule, comme le fait `fusionner` (rulesets et ancienne protection).
- **Une ADR par écart**, numérotée à la pose après les ADR du socle (étape 2, point 8 bis).
- **Le banc** est dans `skills/chaine/socle-chaine-de-production/scripts/formulaire-ci.test.mjs` : `pnpm test` ne joue pas un banc posé à la racine de `references/`.
- **Fichiers touchés hors de la liste** : `CONTENU.md` du socle de la chaîne (le gabarit d'ADR neuf, et le renvoi à la « question 4 » qui n'existe plus), `README.md` et `scripts/bancs-lisent.json`.

2026-12-27 — Le responsable du produit tranche : GitHub Actions est la CI recommandée à la pose, CircleCI reste proposé en second. L'architecte écrit la décision dans la spec, sous `A-26`. Le point 2 et les tests attendus sont mis à jour, et « (Recommandé) » porte sur GitHub Actions, non sur « CircleCI » comme noté plus haut. À la repose, le formulaire nomme la CI en place. L'architecte confie à ce ticket un fichier hors liste : `references/adr/ADR_ALL_ARC-N-ci-sur-circleci.md`, dont le contexte disait que GitHub Actions ne démarrait plus aucun job.
