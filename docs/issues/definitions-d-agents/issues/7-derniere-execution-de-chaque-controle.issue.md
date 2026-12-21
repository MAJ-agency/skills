# Le capitaine d'un dépôt sans la chaîne ne lit que la dernière exécution de chaque contrôle

Status: ready-for-agent
Type: task
Modèle: sonnet — une phrase de procédure à réécrire dans `architecte/references/lancement.md` et le banc qui l'épingle ; la décision est prise ici.
Blocked by: aucun
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/architecte/references/lancement.md`, `scripts/depot.test.mjs`, `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`

Programme : « définitions d'agents », suite du 2026-12-21 (décision `P-3` de la spec). Part de `main`.

## Le besoin

Un même contrôle peut tourner deux fois sur un même sommet : quand une session modifie le titre ou le corps d'une PR juste après un push, le workflow `.github/workflows/attribution.yml` repart (`types: [opened, edited, synchronize, reopened]`), et sa clé `concurrency` (`cancel-in-progress: true`) annule l'exécution en cours. Le sommet porte alors deux check-runs du même nom : l'un `cancelled`, l'autre `success`.

La procédure du capitaine d'un dépôt sans la chaîne (bloc « Procédure : » de `skills/chaine/architecte/references/lancement.md`, phrase « Contrôles : ») lit tous les check-runs du sommet, et compte un `cancelled` comme rouge. Elle renvoie donc une PR dont le contrôle a fini vert. Cas vécus : la PR #335 et la PR #333 de `MAJ-agency/skills`, en décembre 2026.

Le capitaine de la chaîne complète ne fait pas cette erreur : `checks_commit` (`skills/chaine/fusionner/scripts/github.sh`) garde un check-run par nom, celui dont l'`id` est le plus grand.

## Ce qui est à faire

1. **La procédure.** La phrase « Contrôles : » dit que le capitaine regroupe les check-runs du sommet par `name` et ne garde, pour chaque nom, que celui dont l'`id` est le plus grand ; les autres ne sont pas lus. Les états « en cours », « rouge » et « vert » se jugent sur ces seuls check-runs, avec les conclusions déjà listées, `cancelled` compris. Ainsi :
   - un `cancelled` suivi d'un `success` du même nom : le contrôle est vert ;
   - un `success` suivi d'un `cancelled` du même nom, ou un `cancelled` seul : le contrôle est rouge ;
   - un check-run du même nom encore en cours, d'`id` plus grand : le contrôle est en cours.
   Les statuts de commit (`commits/<P>/status`) ne changent pas : la liste `statuses` donne déjà le dernier statut de chaque contexte.
2. **Le banc.** Dans `scripts/depot.test.mjs`, le banc de la liste des phrases de la procédure exige la nouvelle phrase, mot pour mot, en plus de celle des conclusions rouges, qui reste exigée. Un banc se réécrit, il ne s'assouplit pas.
3. **Les autres textes.** `git grep -n "check-runs" -- skills/chaine/architecte` : tout autre texte qui décrit la lecture des contrôles par le capitaine sans la chaîne dit la même chose.
4. **Version et note.** Le plugin prend une version mineure, la suivante de `main` au moment de livrer. `NOTES-DE-VERSION.md` dit qu'un capitaine sans la chaîne déjà lancé garde l'ancienne procédure jusqu'à sa relance.

## Hors périmètre

- La procédure du capitaine de la chaîne complète, qui lit déjà le dernier check-run de chaque nom.
- Le workflow `attribution.yml` et sa clé `concurrency`.
- Le plafond des renvois.

## Comments
