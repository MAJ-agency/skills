# Parcours sur appareil en CI — la méthode

Compagnon de `apps/mobile/CLAUDE.md` et de `MOBILE_GUIDELINES.md`. À lire avant d'écrire le job CI des parcours (ticket « Poser les parcours de bout en bout sur appareil »), et par toute session qui touche ce workflow. Méthode tirée d'un premier projet : elle donne les règles et leurs raisons, jamais les réglages d'un projet (identifiant d'app, noms de parcours, comptes d'un seed, numéros de job). Les identifiants du code restent en anglais, la prose en français.

Chaque section suit le même ordre : le symptôme vécu, la règle, l'extrait, ce qu'on lit quand ça casse, puis ce qui vaut **sous CircleCI**, la CI que pose le socle de la chaîne (`.circleci/config.yml`). La méthode a été mesurée sur un premier projet sous GitHub Actions, Maestro sur un émulateur Android ; les extraits de Maestro et des scripts valent partout. L'émulateur Android sous CircleCI est **à éprouver sur un premier projet** : cette référence n'en donne aucun extrait, pour ne pas en inventer un.

## 1. L'émulateur à 4 cœurs et 4 Go

**Symptôme.** Sur un premier projet, les parcours clignotaient : l'émulateur perdait le lancement de l'app après `launchApp: { clearState: true }`. Par défaut, l'action donne 2 cœurs et un peu plus de 2,5 Go ; affamé (rendu logiciel, services de l'image, API et base sur le même runner), l'émulateur laisse tomber le lancement.

**Règle.** Régler l'émulateur à 4 cœurs, 4 Go, sans animations (les réglages mesurés : `cores: 4`, `ram-size: 4096M`, animations coupées). Plus de cœurs rétrécit la fenêtre de la panne sans la fermer : d'où le point 2.

**Quand ça casse.** Un parcours qui attend l'écran d'entrée et ne le voit jamais : lire le point 2 avant de monter encore les ressources.

**Sous CircleCI.** La règle tient : au moins 4 cœurs et 4 Go à l'émulateur, sans animations. La façon de le lancer (image, classe de ressource, accélération matérielle) est à éprouver sur un premier projet ; le premier passage vert se note dans l'ADR du projet, avec ses réglages.

## 2. Le sous-flux de démarrage à froid : une relance unique et comptée

**Symptôme.** Le `pm clear` de `clearState` retire la tâche de l'app de façon asynchrone et peut tuer le processus que Maestro vient de lancer. Dans le tampon `events` : `am_kill … remove task` juste après `am_proc_start`, sans `am_proc_bound`.

**Règle.** Chaque parcours commence par un sous-flux commun (`e2e/commons/cold-start.yaml`) : attendre l'écran d'entrée 30 s ; sinon relancer **une fois** l'activité (`launchApp` avec `stopApp: false`, sans `clearState`) ; puis attendre 60 s. Aucune commande du parcours n'est rejouée : ce n'est pas un `retry`. La relance laisse un marqueur (un `evalScript` qui écrit une ligne), que le workflow compte à chaque run (« relances : N ») dans les journaux de Maestro (lignes `JsConsole:` de `--debug-output` et de `~/.maestro/tests/`, pas dans `events`), avec le nombre de lancements de l'app lu dans `events`. Au-delà d'une relance par run en moyenne, c'est un défaut à reprendre, pas un réglage à tolérer.

```yaml
# e2e/commons/cold-start.yaml
appId: ${APP_ID}
---
- launchApp:
    clearState: true
- extendedWaitUntil:
    visible:
      id: home-screen
    timeout: 30000
    optional: true
- runFlow:
    when:
      notVisible:
        id: home-screen
    commands:
      - evalScript: ${console.log('COLD_START_RELAUNCH')}
      - launchApp:
          stopApp: false
- extendedWaitUntil:
    visible:
      id: home-screen
    timeout: 60000
```

**Cette exception à « jamais un `retry` » se décide par une ADR du projet**, avec son seuil et sa sortie (à quelle condition on retire la relance).

**Quand ça casse.** Le compte « relances : N » monte : lire `events` pour le nombre de lancements et la cause (`am_kill`, `am_anr`).

**Sous CircleCI.** Rien ne change : le sous-flux est de Maestro, le compte se lit dans les journaux du job.

## 3. `hide_error_dialogs`

**Symptôme.** Un dialogue « Application Not Responding » d'un autre processus (le lanceur) reste au premier plan et masque l'app ; un tap sur « Attendre » ne le ferme pas toujours.

**Règle.** Le script de l'émulateur pose `hide_error_dialogs` juste avant Maestro, relit la valeur et imprime la fenêtre au premier plan. Le réglage cache aussi les dialogues de l'app : **le point 4 est donc obligatoire avec lui**, sinon un ANR de l'app ne se voit plus.

```sh
timeout 20 adb shell settings put global hide_error_dialogs 1
timeout 20 adb shell settings get global hide_error_dialogs
timeout 20 adb shell dumpsys window | grep mCurrentFocus
```

**Quand ça casse.** Un parcours vert mais lent, ou un écran masqué : `mCurrentFocus` dit quelle fenêtre tient le premier plan.

**Sous CircleCI.** Rien ne change : ce sont des commandes `adb`, jouées par le script de l'émulateur.

## 4. Le compteur d'incidents par processus, lu dans `events`

**Symptôme.** Avec les dialogues cachés, un parcours peut passer vert alors que l'app a eu un ANR ou un crash en coulisse.

**Règle.** Le workflow enregistre `adb logcat -b events` pendant les parcours, puis lit les lignes `am_anr` et `am_crash` (format `EventLogTags.logtags` d'AOSP : `[user,pid,processus,…]`) et les compte par processus. Par principe, un ANR ou un crash de l'app rend le run rouge, même quand les parcours sont verts ; l'app, c'est son identifiant, ou `<identifiant>:<suffixe>` pour un processus secondaire. Un `events` illisible aussi : sans lui, rien ne dit que l'app n'a pas eu d'incident caché. Un incident d'un autre processus est compté et imprimé, jamais rouge.

```sh
adb logcat -b events -v time > events.log &   # pendant les parcours
node scripts/ci/incidents-events.mjs events.log "$APP_ID"
# entrée : le journal events et l'identifiant de l'app ; sortie : un compte par processus ;
# code 0 sans incident de l'app, 1 sinon (ou journal illisible)
```

Le script est un petit fichier du projet (`scripts/ci/<nom>.mjs`) avec son banc : la référence en donne l'entrée, la sortie et les codes, pas le code.

**Quand ça casse.** Le job est rouge avec des parcours verts : la sortie du script nomme le processus et la ligne de `events`.

**Sous CircleCI.** Rien ne change : le script et son banc sont du projet, sa sortie va dans le journal du job.

## 5. Un timeout propre à l'étape Maestro

**Symptôme.** Une étape bloquée (le gestionnaire de SDK, une image système) attendait le timeout du job, parfois des dizaines de minutes.

**Règle.** Un délai propre à l'étape Maestro, réglé sur la durée normale mesurée plus la pire relance, et un autre sur l'étape de build, à part. Chaque `adb shell` du diagnostic tourne sous `timeout 20` : un diagnostic qui se bloque ne doit pas masquer l'échec qu'il explique.

**Quand ça casse.** Une étape tuée par son délai : le journal s'arrête là, c'est elle qui était bloquée, pas le job entier.

**Sous CircleCI.** Une étape n'a pas de durée maximale, seulement un délai sans sortie (`no_output_timeout`, 10 minutes par défaut) : le délai de l'étape se pose dans la commande (`timeout`), et `no_output_timeout` borne une étape muette.

```yaml
- run:
    name: Parcours Maestro
    no_output_timeout: 10m
    command: timeout 30m ./scripts/ci/run-maestro.sh   # durée normale mesurée + pire relance, à recalculer
```

## 6. Un diagnostic par parcours en échec

**Symptôme.** Un rouge ne disait pas pourquoi : il fallait télécharger l'artefact et l'ouvrir.

**Règle.** Le rouge se lit dans le journal du job. Pour chaque flux en échec : les dernières commandes Maestro avec leur statut et leur erreur (fichiers `commands-*.json` du `--debug-output` et de `~/.maestro/tests/`), l'écran réel à l'échec (`uiautomator dump`, ses `text`, `resource-id`, `content-desc`), le `logcat` de JS et des erreurs, la fin du journal de l'API. Puis l'artefact, sur un échec seulement.

**Sous CircleCI.** Le diagnostic est une étape `when: on_fail` ; l'artefact, `store_artifacts`, qui n'a pas d'option `when:` et se joue même après une étape en échec (pas après une annulation ni à la durée maximale du job).

```yaml
- run:
    name: Diagnostic Maestro en texte
    when: on_fail
    command: ./scripts/ci/diagnostic-maestro.sh   # un bloc par flux ; chaque adb sous `timeout 20`
- store_artifacts:
    path: maestro-debug
    destination: maestro-debug
```

**Quand ça casse.** Le diagnostic est vide : le flux n'a pas écrit son `--debug-output`, ou l'émulateur est mort avant — le point 5 le dit.

## 7. Le filtre `paths`

**Symptôme.** Le workflow des parcours se relançait sur un commit de documentation seule.

**Règle.** Le filtre `paths` d'un `pull_request` juge le diff de toute la PR, pas celui du dernier commit : un commit de documentation seule sur une PR qui a touché l'app relance les parcours. La référence décrit ce comportement, elle ne le contourne pas.

Et un workflow sauté par son filtre laisse un check exigé « en attente » : un workflow filtré par `paths` ne devient pas un check exigé. Pour entrer au gate, le workflow perd son filtre `paths`, ou le tri passe dans un job qui conclut toujours. Le parcours entre au gate quand il est vert trois fois de suite (ticket des parcours sur appareil).

**Quand ça casse.** Une PR bloquée sur « en attente » : le check exigé vient d'un workflow que `paths` a sauté.

**Sous CircleCI.** Pas de filtre `paths` : chaque push crée un pipeline, et un job absent du pipeline ne publie aucun statut. Le tri passe par le job `perimetre` et la commande `sauter-si` de la config du socle : le job des parcours fait partie du workflow, lit le périmètre et s'arrête vert quand le diff ne touche pas l'app (`circleci-agent step halt`). Un job arrêté vert publie son statut : il peut devenir un check exigé. Le périmètre juge le diff de toute la PR, comme `paths`.
