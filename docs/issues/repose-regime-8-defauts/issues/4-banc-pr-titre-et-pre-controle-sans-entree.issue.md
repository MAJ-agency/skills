# Le banc de pr-titre et le pré-contrôle sans entrée standard

Status: needs-triage
Type: task
Blocked by: —
Dépendances: aucune
Fichiers chauds: `skills/chaine/socle-chaine-de-production/references/scripts/github/pr-titre.test.mjs`, `skills/chaine/fusionner/scripts/pre-controle.sh`

Spec : [`../repose-regime-8-defauts.spec.md`](../repose-regime-8-defauts.spec.md). Part de `main`.

## Le besoin

Deux constats, relevés en reposant la chaîne sur un projet du socle sous GitHub Actions.

1. **Le banc de `pr-titre.mjs` impose l'étape Périmètre au projet.** Le test du workflow (`pr-titre.test.mjs`, l. 524-535) lit `.github/workflows/pr-titre.yml` du projet et exige une étape `id: perimetre` qui lance `node scripts/ci/perimetre.mjs`. Un projet qui a décidé de ne pas jouer le périmètre dans sa CI ne peut pas poser ce workflow sans faire rougir le banc. Il n'a pas d'autre choix que de ne pas poser `pr-titre.yml` du tout, ou de modifier la copie du test.
2. **Le pré-contrôle attend son entrée standard.** Lancé alors que son entrée standard reste ouverte, `pre-controle.sh` se bloque : un `node -e` qu'il appelle attend l'entrée. Il faut le lancer avec `< /dev/null`.

## Attendu

- Le banc du workflow ne juge l'étape Périmètre que si le projet joue le périmètre en CI (une clé du contrat, ou la présence de l'étape), et un projet sans périmètre en CI peut poser `pr-titre.yml` avec un banc vert. Un test couvre ce cas.
- `pre-controle.sh` ne lit jamais son entrée standard sans l'avoir demandée : chaque `node -e` qu'il lance reçoit `< /dev/null`, ou l'équivalent. Un test du banc lance le pré-contrôle avec une entrée ouverte et vérifie qu'il se termine.

## Comments
