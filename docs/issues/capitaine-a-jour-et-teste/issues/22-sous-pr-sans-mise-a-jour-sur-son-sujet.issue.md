# Le capitaine fusionne une sous-PR verte dans son sujet sans la remettre à jour, quand le projet le règle

Status: needs-triage
Type: task
Modèle: à fixer au triage
Blocked by: —
Dépendances: — (aucune dépendance nouvelle)
Fichiers chauds: `skills/chaine/fusionner/SKILL.md`, `skills/chaine/fusionner/scripts/github.sh`, `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`

Demandé par le responsable du produit le 2026-12-05, sur un constat de l'architecte d'un programme (plugin 9.12.3).

## Le besoin

**Le constat.** Le skill `fusionner` remet à jour, puis reteste, toute sous-PR en retard sur son sujet. La seule exception est l'ascendance documentaire, que le projet règle par la clé `ascendanceDocumentaire`. Une CI complète dure de 25 à 30 minutes. Le capitaine ne fait passer qu'une sous-PR à la fois par sujet. Chaque fusion ou chaque carte poussée sur le sujet remet donc les autres sous-PR en retard. Le 2026-12-05, un projet a enchaîné trois CI sur une même sous-PR, aucune fusion entre 19 h 40 et 23 h 00, et douze PR validées en attente.

**La pratique d'un deuxième projet.** Le capitaine y fusionne une sous-PR dans son sujet dès que sa CI légère est verte, sans mise à jour. GitHub ne l'interdit pas : une branche `sujet/*` n'a pas de règle « Require branches to be up to date ». La protection porte sur la livraison : la PR du sujet vers `develop` est mise à jour et passe la CI complète, que `develop` exige à jour.

**Le risque, accepté par le produit.** Deux sous-PR correctes chacune peuvent casser le sujet une fois réunies : un renommage d'un côté, un appel de l'ancien nom de l'autre. La casse se voit à la mise à jour suivante d'une sous-PR, ou à la livraison du sujet, jamais dans `develop`.

**Le contournement pris en attendant.** Le premier projet règle `"ascendanceDocumentaire": { "chemins": ["**"] }`. Le capitaine ne remet plus à jour une sous-PR quand les fichiers apportés par le sujet ne sont pas touchés par elle et ne sont ni un index généré, ni un chemin sensible, ni de l'outillage. Ce réglage détourne une clé pensée pour la documentation. Ce ticket en fait un réglage nommé.

## Quand le ticket est fait

1. Une clé de `.claude/chaine.json`, lue sur `origin/develop`, dit si les sous-PR d'un sujet entrent sans mise à jour. Son nom et sa forme se fixent au triage.
2. Réglée, une sous-PR à jour ou en retard entre dans son sujet dès que ses checks exigés sont verts au sommet relu, sans mise à jour ni nouvelle CI. Le contrôle de l'arbre du squash suit la même règle que l'ascendance documentaire : arbre testé, plus le seul apport du sujet.
3. Restent mises à jour et retestées : une sous-PR en conflit avec son sujet, et celles que le projet exclut par motifs (par exemple les migrations).
4. Non réglée, rien ne change.
5. `ADR` du socle des branches de sujet, et `socle-chaine-de-production`, disent le choix et son risque.

## Comments

- 2026-12-05 — Ouvert par l'architecte d'un programme, sur la demande du responsable du produit : « fais comme [le deuxième projet] ».
