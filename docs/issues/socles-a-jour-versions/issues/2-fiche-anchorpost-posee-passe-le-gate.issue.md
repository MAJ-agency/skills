# La fiche `.claude/rules/anchorpost.md` posée telle quelle passe le gate `references-agent`

Status: ready-for-agent
Type: task
Modèle: sonnet — quatre lignes d'une fiche à récrire, un banc à ajouter.
Blocked by: —
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/anchorpost/references/rules/anchorpost.md`, un banc sous `scripts/` (nouveau, ou `scripts/socle-pose-passe-son-gate.test.mjs`), `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md` (touchés aussi par les tickets versions 1 et CI 1 : le second livré se remet à jour avec `main`, A-3)

Programme : [`../../../programmes/socles-a-jour.programme.md`](../../../programmes/socles-a-jour.programme.md) (A-30). Spec : [`../socles-a-jour-versions.spec.md`](../socles-a-jour-versions.spec.md) (règle 4 : un projet neuf posé par les skills passe ses contrôles). Part de `main`.

## Le besoin

Constaté le 2026-11-29 sur `atalian-offer-generator` (ticket SPEC_ALL_SOC-1.14 de ce projet, PR #12) : la fiche que pose le skill `anchorpost` (8.10.6) cite entre accents graves des chemins et des identifiants que le projet n'a pas forcément, et le gate `references-agent` du socle (`check:contexte`, `skills/monorepo/socle-monorepo/references/scripts/verify/references-agent.mjs`) les refuse ; sa dette n'accepte aucune entrée nouvelle. Une pose verbatim échoue donc au pre-push. Lignes relevées dans `skills/chaine/anchorpost/references/rules/anchorpost.md` :

- l. 13 : l'exemple d'identifiant `SPEC_FNSMR_PAY-3.02` (et ses voisins `RULE_ALL_LIC-3`, `ADR_ALL_ARC-11`, `REQ_ALL_LIC-7`, à vérifier) ;
- l. 15 : `anchorpost/identifiers-resolutions.json` (fichier optionnel) ;
- l. 49 : `scripts/verify/preuves.mjs` (posé par `socle-tests`, absent d'un projet qui ne l'a pas posé) ;
- l. 60 : `anchorpost/epics-assignments.json` (fichier optionnel).

**Quand le ticket est fait :**

1. La fiche ne met plus entre accents graves un exemple ni un fichier que la pose ne garantit pas (A-30) : un exemple s'écrit de façon que le gate ne le lise pas comme une référence (lis `references-agent-regles.mjs` pour savoir ce qu'il ignore, par exemple un gabarit `<…>`), un fichier optionnel est nommé avec la condition de son existence et sans la forme que le gate vérifie. Toute autre ligne de la fiche qui tomberait sous le même défaut est corrigée de même ; le sens de la fiche ne change pas.
2. Un banc pose la fiche dans un dépôt jouet tel que le pose le socle (chaîne et Anchorpost, sans `socle-tests`), joue le gate `references-agent` et le trouve vert ; avant la correction, il était rouge (à montrer dans la PR).
3. Le gate n'est pas assoupli et sa dette ne reçoit aucune entrée.
4. Plugin : version patch suivante de `main` à la livraison, avec sa note dans `NOTES-DE-VERSION.md` (ce qu'un projet qui a adapté sa fiche à la main peut faire : reposer la fiche).

## Comments
