---
name: analyse-ci
description: Mesure la CI d'un dépôt et propose des réglages, sans rien changer. Un script en lecture seule lit GitHub (GitHub Actions, ou CircleCI par ses statuts de commit). `lecture` rend trois indicateurs sur les PR fusionnées des 14 derniers jours — l'attente d'une CI complète, le nombre de CI complètes par PR, le taux d'échec par contrôle — et demande une analyse complète quand un seuil est dépassé. `complete` ajoute les durées et la part du temps machine par job, les runs annulés, les runs rejoués après une mise à jour et les PR de documentation seule. L'analyse complète suit un ordre fixe et finit par des propositions soumises au produit une à une. À utiliser à chaque session d'architecte pour la lecture, et quand on demande « analyse la CI », « pourquoi la CI est lente », « combien de fois la CI rejoue » ou « quels réglages de CI pour ce dépôt ».
argument-hint: '[lecture | complete] [--depot <propriétaire>/<nom>] [--jours <n> | --du <date> --au <date>] [--appels <n>]'
---

# Analyser la CI d'un dépôt

Ce skill mesure et propose. **Il ne change rien** : ni la CI, ni un hook, ni un réglage de GitHub, ni la clé `ci`. Une proposition acceptée devient un ticket, qu'une autre session code.

## Le script

```bash
node <dossier du skill>/scripts/analyse-ci.mjs lecture
node <dossier du skill>/scripts/analyse-ci.mjs complete
```

`<dossier du skill>` est le dossier de base donné au chargement (à défaut, `~/.claude/plugins/marketplaces/maj/skills/chaine/analyse-ci`). Le script se joue depuis un clone du dépôt à mesurer, ou avec `--depot <propriétaire>/<nom>`. Il ne fait que des lectures, par `gh api`. Une lecture dure environ une demi-minute pour 70 PR fusionnées. Ses appels à GitHub sont plafonnés (« Le plafond d'appels »).

- **La période** : les 14 derniers jours du calendrier UTC, celui du lancement compris. `--jours <n>` en change la longueur ; `--du <AAAA-MM-JJ> --au <AAAA-MM-JJ>` donne deux dates, comprises.
- **La population** : les PR fusionnées dans la période, et tous leurs runs de PR.
- **Un run complet** : lancé hors brouillon, conclu en succès ou en échec, sans aucun job refusé. Un job refusé puis relancé compte pour son dernier essai.
- **La CI lue** : celle dont le fichier est sur la branche par défaut, `.github/workflows/ci.yml` ou `.circleci/config.yml`. Le script s'arrête s'il n'en trouve aucune, ou s'il trouve les deux : donner alors `--ci actions` ou `--ci circleci`. Un workflow qui porte un autre nom se donne par `--workflow <chemin>`.

**Avant la première lecture d'un dépôt sous GitHub Actions, vérifier le chemin du workflow** : il doit partir lui-même sur `pull_request`. Un `ci.yml` appelé par un autre workflow (`workflow_call`) n'a aucun run à son nom : donner à `--workflow` celui qui l'appelle.

## Le plafond d'appels

GitHub limite le nombre d'appels par heure et par compte. **Toutes les sessions partagent cette limite** : une lecture qui l'épuise arrête les autres.

- **Le plafond** : 1 000 appels par lecture. `--appels <n>` donne un autre plafond. Chaque appel compte, une relance comprise.
- **Le reste lu** : avant de lire, le script demande à GitHub les appels qui restent au compte. La moitié de ce reste remplace le plafond quand elle est plus basse. **Ce chiffre ne garantit rien** : GitHub peut le rendre haut alors qu'il refuse les appels. À zéro, le script s'arrête et donne l'heure de la remise à zéro.
- **L'annonce** : avant de lire les PR, la sortie d'erreur donne le nombre de PR fusionnées, les appels prévus et le plafond.
- **Au premier refus pour limite atteinte**, le script s'arrête en erreur (sortie 2), sans rapport ni compte partiel. Ne pas le rejouer tout de suite : attendre la remise à zéro de la limite.
- **Lire un échantillon** : au plafond, le script ne commence aucune autre PR. La sortie écrit « échantillon : <n> PR sur <N> » en tête et sur chaque indicateur. Les nombres, les parts et les seuils ne portent que sur ces <n> PR, et aucun total n'est extrapolé. Les PR sont prises dans un ordre tiré de leur numéro, sans lien avec leur date. Aucune PR lue : chaque indicateur est « inconnu ». Pour lire davantage, relever `--appels` ou réduire la période.

## La sortie

Quatre points à savoir pour lire la sortie :

- **« inconnu »** : une lecture a échoué, et l'indicateur en dépend. La sortie nomme la lecture. Rejouer le script ; ne jamais estimer la valeur à la main.
- **Le taux d'échec** ne porte que sur les runs complets. Dans un run annulé, un contrôle de synthèse échoue parce que les autres jobs sont annulés, et ce n'est pas un défaut.
- **« Refusés sans démarrer »** : la CI a refusé des jobs sans les lancer, le plus souvent parce que les crédits ou le quota sont épuisés. Ces runs n'entrent dans aucun des trois indicateurs. Dire la ligne au produit dès qu'elle paraît : ces runs n'ont pas vérifié leurs PR, en tout ou en partie.
- **Sous CircleCI**, une annulation peut être comptée comme un échec : les statuts de commit ne distinguent pas toujours les deux.

## La lecture

`lecture` rend les trois indicateurs. Elle écrit « analyse complète à lancer : <indicateur> » pour chaque seuil dépassé. Une ligne dit les seuils comparés, et si chacun est commun ou propre au projet.

- **Les seuils communs** sont dans le script (`SEUILS`). Un contrôle joué moins de dix fois dans la période n'est pas comparé au seuil du taux d'échec.
- **Un seuil propre à un projet** remplace le seuil commun, par exemple pour un projet dont la CI est longue. Il s'écrit dans `.claude/chaine.json`, clé `analyseCi.seuils`, que le script lit sur la branche par défaut. Chaque nom est facultatif : `attenteMinutes` (en minutes), `ciParPr` (un nombre de CI complètes) et `tauxEchecPourcent` (en pour cent).

  ```json
  "analyseCi": { "seuils": { "attenteMinutes": 45 } }
  ```

  **Le produit fixe ce seuil, après une analyse complète ; une session ne l'écrit jamais d'elle-même.** Un nom inconnu, une valeur mal formée ou un fichier illisible donne une ligne « erreur, aucun seuil comparé » : la corriger, puis rejouer la lecture.

L'architecte joue cette lecture ; les signaux qui lancent une analyse complète sont dans `architecte/SKILL.md` § 1.

## L'analyse complète

Six étapes, dans cet ordre. Chacune s'appuie sur la précédente.

1. **Inventaire des contrôles.** Lister chaque job de la CI et chaque commande du hook pre-push, avec ce qui les déclenche : brouillon, base de la PR, diff, push sur une branche. Lire le fichier de la CI, `.husky/pre-push`, `scripts/ci/jobs.json`, `scripts/chemins-documentation.json` et la clé `ci` de `.claude/chaine.json`, quand ils existent.
2. **Mesures.** Jouer `complete` sur la période. Noter le job qui finit le dernier : c'est lui qui fixe l'attente.
3. **Nature des échecs.** Lire le journal de chaque exécution en échec, ou d'un échantillon dont la taille est dite. Classer chaque échec : défaut du code, test instable, panne d'un service, réglage de la CI. Une cause qui n'est pas trouvée se dit « inconnue ».
4. **Doublons entre le pre-push et la CI.** Relever chaque contrôle joué aux deux endroits, avec sa durée de chaque côté.
5. **Règles de protection des branches, comparées à la clé `ci`.** Lire les règles de chaque branche qui reçoit des PR (`gh api repos/{owner}/{repo}/rules/branches/<branche>`) : les contrôles exigés, et si la branche doit être à jour. Relever chaque écart avec la clé `ci`, par exemple `apresFusionDevelop` à `comparer` alors que `develop` n'exige aucun contrôle : la CI rejoue alors tout après chaque fusion. Un dépôt sans la clé `ci` : le dire, et comparer au fichier de la CI.
6. **Proposition.** Écrire les propositions, dans la forme ci-dessous.

## La proposition

Chaque proposition donne trois choses :

- **le réglage** : ce qui change, dans quel fichier ou à quel réglage de GitHub, et qui le fait ;
- **la mesure qui la fonde** : le nombre, la période et le nombre de runs lus ;
- **le gain attendu**, présenté comme un objectif à vérifier après la mise en service, jamais comme un résultat acquis.

Aucune proposition ne retire un contrôle avant la fusion. Une proposition qui change un réglage de la clé `ci` suit `.claude/rules/perimetre-ci.md` du projet, « Les réglages de la CI ».

La session soumet les propositions au produit **une à la fois**, celle au plus grand gain d'abord, et attend sa réponse avant de poser la suivante. La session d'un architecte pose la question elle-même ; toute autre session l'envoie à l'architecte. Une proposition refusée se note avec sa raison, et n'est pas reposée sans mesure nouvelle.

## Ne jamais

- Modifier la CI, un hook, la clé `ci` ou une règle de protection pendant l'analyse.
- Donner un nombre que le script a rendu « inconnu ».
- Proposer un réglage sans la mesure qui le fonde.
- Lancer une analyse complète sans l'un des signaux de `architecte/SKILL.md` § 1.
