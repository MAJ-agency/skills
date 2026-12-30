# Le formulaire de CI d'un projet sans API

Status: Fait — PR MAJ-agency/skills#411
Type: task
Modèle: sonnet — un formulaire en JSON, trois textes de skill, une clé acceptée par un contrôle, et leurs bancs.
Blocked by: 13
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/socle-chaine-de-production/SKILL.md` (étapes 1 et 2), `skills/chaine/socle-chaine-de-production/references/` (`formulaire-ci.json`, `chaine.json`, `scripts/verify/ci.mjs` et son banc), `skills/chaine/socle-chaine-de-production/scripts/formulaire-ci.test.mjs`, `skills/chaine/architecte/SKILL.md` (§ 8), `skills/backend/socle-nest-hexagonal/SKILL.md`, `scripts/pose-du-socle-textes.test.mjs`, `scripts/bancs-lisent.json`, `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`

Spec : [`../strategie-de-ci.spec.md`](../strategie-de-ci.spec.md) (A-20, A-32, A-35). Suite du ticket [5](5-formulaire-a-la-pose.issue.md). Suit le ticket [13](13-defauts-du-socle-de-la-chaine.issue.md), qui touche les mêmes fichiers.

## Le besoin

Dans un projet sans API, le formulaire demande quand jouer `test-db`, et propose `test-db` sur un brouillon et avant un push. Ce contrôle n'y a rien à vérifier.

## Ce qui est à faire

1. **Savoir s'il y a une API.** La session regarde si `apps/api/` existe, avant le premier appel. C'est le critère de l'étape `test:db` (ticket 13, point 1).
2. **Ce qui disparaît.** Dans `formulaire-ci.json`, `"exigeApi": true` marque la question `testDb`, et les options « qualite et test-db » des questions `brouillon` et `prePush`. Sans API, la session retire ce qui est marqué, puis toute question à qui il reste moins de deux options.

   | Question | Sans API |
   | --- | --- |
   | `testDb` | ne se pose pas |
   | `prePush` | ne se pose pas : il ne lui reste qu'une option |
   | `brouillon` | se pose, avec « Rien de plus » et `qualite` |
   | `reglages`, `ci`, `apresFusionDevelop` | inchangées |

   L'exemple de « Garder tous les réglages recommandés » parle des tests de base de données. Il devient, avec ou sans API : « Par exemple, la CI ne joue aucun job du projet sur un brouillon. »
3. **Ce qui s'écrit.** Une question qui ne se pose pas écrit sa première option : `testDb` vaut `si-concerne`, `prePush` vaut `qualite`. `brouillon` et `apresFusionDevelop` suivent les réponses. La clé `ci` reçoit aussi `"sansApi": true`. Ces valeurs ne sont pas des écarts : ni raison, ni ADR.
4. **La clé `sansApi`.** `check:ci` l'accepte, avec `true` pour seule valeur. Le gabarit `chaine.json` ne la porte pas ; son `$comment` dit qui l'écrit et qui la retire. Rien d'autre ne la lit : ni `perimetre.mjs`, ni le hook.
5. **Ce que la session dit**, en une ligne, avant le premier appel. Le texte est dans `formulaire-ci.json`, sous `sansApi.annonce` : « Ce projet n'a pas d'API : les questions sur les tests de base de données ne vous sont pas posées. Elles le seront à l'arrivée de l'API. »
6. **La repose sans API**, dans « La repose des réglages de CI » d'`architecte/SKILL.md`. Les points 1 à 5 y valent, avec une différence : un réglage dont la question ne se pose pas garde sa valeur en place, et prend la valeur recommandée si elle est inconnue ou si la personne garde tous les réglages recommandés.
   - Avant l'affichage, l'architecte retire `test-db` des valeurs en place de `brouillon` et de `prePush` : `qualite` et `test-db` devient `qualite`. Une valeur revenue au défaut suit la règle actuelle du retour au défaut (`ci.ecarts`, ADR « remplacée »).
   - Il le dit en une ligne, sous `sansApi.retrait` : « Les tests de base de données sont retirés des réglages en place, car ce projet n'a pas d'API. » Rien à retirer : la ligne ne s'affiche pas.
7. **L'arrivée de l'API.** `apps/api/` existe et `ci.sansApi` vaut `true` : les questions n'ont jamais été posées.
   - C'est un troisième cas où cette repose se joue, avec la demande du produit et l'absence de la clé `ci`.
   - L'architecte joue la repose ordinaire entière, celle d'un projet avec API. `testDb`, `brouillon` et `prePush` y comptent comme « inconnus », puisque la personne n'a jamais vu tous leurs choix : « Garder les réglages en place » les pose donc, comme tout réglage inconnu. Les autres réponses ont leur sens habituel. Puis il retire `sansApi`, quelle que soit la réponse : la clé ne sert qu'à déclencher cette repose.
   - Le skill `socle-nest-hexagonal`, quand la chaîne est posée et que la clé porte `sansApi`, dit à la personne que cette repose est à faire. Il ne pose pas les questions lui-même.
8. **La version** : la mineure suivante de `main`, avec sa note. Un projet déjà posé reprend `scripts/verify/ci.mjs`. Un projet posé sans API avant cette version a déjà répondu à ces questions : il n'a pas la clé, et rien ne change pour lui.

## Tests attendus

Sauf mention contraire, dans `skills/chaine/socle-chaine-de-production/scripts/formulaire-ci.test.mjs`, dont la fonction `appels` reçoit la variante sans API.

| Comportement | Preuve |
| --- | --- |
| Sans API, le second appel pose `apresFusionDevelop` et `brouillon` seulement ; `brouillon` a deux options ; chaque question respecte les bornes de l'outil | test neuf, et le test actuel des bornes, étendu à la variante |
| Sans API, aucun texte affiché ne cite `test-db`, valeur en place comprise, à la pose comme à la repose ; « base de données » n'est que dans `sansApi.annonce` et `sansApi.retrait` | test neuf |
| « La repose des réglages de CI » dit de retirer `test-db` des valeurs en place de `brouillon` et de `prePush` avant l'affichage ; `sansApi.retrait` est, mot pour mot, le texte du point 6 | test neuf |
| Une chaîne posée sans API avec les valeurs ainsi réduites passe `check:ci` : `prePush` sans écart, `brouillon` à `qualite` avec son ADR | test neuf |
| À l'arrivée de l'API, « La repose des réglages de CI » compte `testDb`, `brouillon` et `prePush` comme inconnus, et « Garder les réglages en place » les pose | test neuf |
| `sansApi.annonce` est, mot pour mot, le texte du point 5 | test neuf |
| L'exemple de « Garder tous les réglages recommandés » est, mot pour mot, celui du point 2, avec et sans API | test neuf |
| Avec une API, les questions, leurs options et leur ordre ne changent pas, à cet exemple près | test neuf |
| Une chaîne posée avec chaque réponse possible sans API et `sansApi` passe `check:ci`, sans ADR pour `testDb` et `prePush`, sous les deux CI | test neuf |
| `sansApi` à `false`, ou d'un autre type, est refusé ; une clé `ci` sans `sansApi` passe | `skills/chaine/socle-chaine-de-production/references/scripts/verify/ci.test.mjs`, test neuf |
| Le gabarit `chaine.json` ne porte pas `sansApi`, et son `$comment` la décrit | test neuf |
| L'étape 1 dit le critère `apps/api/`, ce qui se retire, les valeurs écrites et l'annonce, sans recopier le formulaire ; l'étape 2 dit d'écrire `sansApi` | test neuf |
| « La repose des réglages de CI » dit la repose sans API et ses valeurs, le troisième cas, la repose entière qu'il déclenche, et le retrait de `sansApi` quelle que soit la réponse | test neuf |
| `socle-nest-hexagonal` signale la repose à faire quand la clé porte `sansApi` | `scripts/pose-du-socle-textes.test.mjs`, test neuf |
| La note nomme `scripts/verify/ci.mjs`, à reprendre dans un projet déjà posé | même fichier, test neuf |
| La première note est celle de la version de `plugin.json` | `scripts/depot.test.mjs`, ses tests actuels |
| La version monte | sans test : aucun contrôle du dépôt ne la compare à celle de `main` ; lue sur le diff de la PR |
| La conduite d'une session qui suit ces textes | sans test : aucun banc ne joue une session ; lue sur une pose sans API du dépôt d'essai |

## Hors périmètre

- Une API retirée d'un projet déjà posé.
- L'étape `test:db` de la CI : ticket 13.

## Comments

2026-12-30 — Relu seul deux fois avant le code : 4, puis 1 bloquant et 1 doute, tous corrigés. Les dernières corrections ont été relues par l'architecte, sans nouveau passage — maj-skills:axe-de-relecture, Sonnet

2026-12-30 — Choix faits pendant le code, non tranchés par le ticket :

- L'exemple de « Choisir un par un » parle du hook avant un push, alors que sans API la question `prePush` ne se pose pas. Il reste tel quel : le point 2 ne change que l'exemple de « Garder tous les réglages recommandés ».
- La repose sans API d'un projet posé avant cette version écrit `sansApi`, que son ancien `check:ci` refuse. `architecte/SKILL.md` dit donc de reprendre d'abord `scripts/verify/ci.mjs` et son banc.
- Le banc du formulaire contrôle la liste des clés de `formulaire-ci.json` : `sansApi` s'y ajoute.
