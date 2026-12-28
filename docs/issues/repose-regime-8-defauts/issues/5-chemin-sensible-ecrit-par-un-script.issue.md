# Un chemin sensible écrit par un script se voit dans la session

Status: needs-triage
Type: task
Blocked by: —
Dépendances: aucune
Fichiers chauds: `skills/chaine/socle-chaine-de-production/references/agent/fin-de-tour.mjs`, `skills/chaine/socle-chaine-de-production/references/agent/fin-de-tour.test.mjs`

Spec : [`../repose-regime-8-defauts.spec.md`](../repose-regime-8-defauts.spec.md). Part de `main`.

## Le besoin

En régime 8, `garde-fichiers.mjs` compare un chemin sensible à la ligne `Sensibles:` du ticket, mais seulement pour les outils `Edit`, `Write`, `MultiEdit` et `NotebookEdit`. Un fichier écrit par une commande Bash ne passe pas par elle.

Constat dans un projet au régime 8, le 2026-12-28 : une session a modifié par un script Python, lancé par Bash, un fichier sensible absent de la ligne `Sensibles:` de son ticket. Aucun hook n'a rien dit. La session a poursuivi son travail sur ce fichier, puis l'a remis dans son état d'origine quand sa revue de ticket l'a relevé.

Le pré-contrôle (`skills/chaine/fusionner/scripts/pre-controle.sh`) relit bien les chemins sensibles du diff, mais il ne joue qu'à la fin du ticket : le travail à refaire est alors plus grand.

## Attendu

- À la fin d'un tour, en régime 8, un chemin sensible modifié sur la branche ou dans l'arbre de travail, et absent de la ligne `Sensibles:` du ticket, est nommé à la session, avec les deux issues possibles : remettre le fichier dans l'état de sa base, ou demander l'accord.
- Le jugement réemploie la lecture de `garde-fichiers.mjs` (`lireSensibles`, `refusEdition` dans `regles.mjs`) : une seule règle, aucun second classement des chemins.
- Un fichier apporté par la fusion de la base dans la branche n'est pas signalé.
- Un test écrit le fichier par une commande, sans outil d'édition, et rougit sans la correction.

À trancher au tri : le signal retient-il la fin du tour, ou avertit-il seulement ? Lire le texte des commandes Bash pour deviner ce qu'elles écrivent n'est pas proposé : un script lancé échappe à cette lecture.

## Comments
