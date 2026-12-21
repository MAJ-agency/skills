# Un texte envoyé à un shell par un tube est refusé par la garde de commandes

Status: Fait — PR #346
Type: défaut
Modèle: opus — la garde de commandes est un contrôle de sécurité, et le ticket 35 a montré qu'une règle trop fine s'y contourne.
Blocked by: —
Dépendances: —
Fichiers chauds: `skills/chaine/socle-chaine-de-production/references/agent/regles.mjs` (`decisionCommande`) ; `skills/chaine/socle-chaine-de-production/references/agent/regles.test.mjs` ; `.claude-plugin/plugin.json` ; `NOTES-DE-VERSION.md`

## Le besoin

La session du ticket 132 (MAJ-agency/skills#307, plugin 9.52.0) a fermé le cas d'un fichier écrit puis exécuté dans la même commande. Elle a laissé ouvert, hors de son périmètre, le cas où aucun fichier n'est écrit : un texte construit par la commande est envoyé à un shell par un tube. Exemples relevés par cette session, acceptés par la garde sur `main` à `5809b04` :

```text
echo <texte en base64> | base64 -d | bash
printf '<texte avec des échappements \x..>' | sh
```

Bash exécute alors le texte décodé, qui peut porter une commande que la garde refuse quand elle est tapée en clair (par exemple un push forcé).

## Décisions

1. La garde refuse une commande dont un tube alimente un interpréteur de shell (`bash`, `sh`, `zsh`, `dash`, `ksh`, `fish`, et ces noms précédés d'un chemin ou de `env`), quand l'interpréteur lit son programme sur l'entrée standard : sans argument de script, sans `-c`.
2. La décision se prend sans relire le texte envoyé : il est construit par la commande et ne se lit pas avec certitude (ticket 35, `A-283`).
3. L'union des lectures reste monotone : aucun refus actuel ne se perd (bancs `A-51 ter` et `CONTOURNEMENTS_35` de `regles.test.mjs`).

## Vérification

- Les deux commandes du besoin, et leurs variantes (`| /bin/bash`, `| env bash`, `| bash -s`, un tube dans `$(…)`), entrent au banc comme refus attendus : rouges sur `main`, vertes avec le correctif.
- Des commandes voisines restent acceptées : `echo x | grep x`, `printf … | tee f`, `bash script.sh < entree.txt` sans tube.
- `pnpm test` entier passe.

## Limite

Un agent qui a besoin d'envoyer un texte à un shell écrit d'abord un fichier, puis le relit et le lance par deux commandes séparées : la garde juge alors chacune.

## Comments

- 2026-12-15 — Écrit par l'architecte A d'après le compte rendu de la session du ticket 132. `needs-triage` : à trier avant lancement.
- 2026-12-21 — Fait par MAJ-agency/skills#346, plugin 9.65.0. La garde refuse une commande dont un tube alimente un shell qui lit son programme sur l'entrée standard (`tubeVersUnShell`, `regles.mjs`). Le tube compte où qu'il soit, `>(…)` compris. Un programme ou un argument illisible compte comme un shell qui lit l'entrée standard. Ce refus passe après ceux de git et du push : une commande déjà refusée garde sa raison. Le banc compte 33 commandes refusées, rouges sur `main`, et 14 commandes voisines acceptées.
