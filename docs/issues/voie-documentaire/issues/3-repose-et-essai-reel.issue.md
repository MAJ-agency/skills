# La repose de la voie documentaire dans un projet existant, puis l'essai réel

Status: ready-for-agent
Type: task
Modèle: sonnet — une procédure de repose écrite, puis un essai sur un dépôt jouet.
Blocked by: 2
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/architecte/SKILL.md` (§ 8), `skills/monorepo/socle-monorepo/references/CONTENU.md`, `NOTES-DE-VERSION.md`, `.claude-plugin/plugin.json`, `graphify-out/` ; dans `MAJ-agency/essai-relecture-8` : `scripts/chemins-documentation.json`, `scripts/check.mjs`, `scripts/verify/voie-documentaire.mjs`, `.husky/pre-push`, `package.json`, `.circleci/config.yml` ou `.github/workflows/ci.yml`

Spec : [`../voie-documentaire.spec.md`](../voie-documentaire.spec.md) (A-7, A-10, A-11 ; section « Vérification »). Suit le ticket [2](2-declarations-des-skills.issue.md).

## Le besoin

Un projet posé avant les tickets 1 et 2 garde l'ancien mode, à liste fixe (A-10). Il lui faut une procédure pour reprendre le nouveau mode, et une preuve que ce mode tient sur un vrai dépôt.

## Ce qui est à faire

1. **La procédure de repose**, écrite à l'endroit où l'architecte repose déjà un dépôt (`architecte/SKILL.md`, § 8), ou dans une section à part si ce paragraphe ne vaut que pour le régime 8 : la session le décide et le dit dans sa PR. La procédure compte six étapes :
   - reprendre `chemins-documentation.json`, `voie-documentaire.mjs` et son test, `check.mjs` et le pre-push des gabarits ;
   - reporter dans `controles` les chemins que le projet avait ajoutés à son ancienne liste ;
   - scinder `check:tickets` (A-6) ;
   - déclarer chaque étape propre au projet, `"lit": []` si elle ne lit aucun fichier de documentation ;
   - pour chaque gate de brique, dire s'il lit `docs/` (A-7) ;
   - une PR qui ne touche qu'un ticket prouve le résultat.

   Un projet dont la commande de contrôle n'est pas le `check.mjs` du socle n'est pas reposé : la procédure le dit, et fait ouvrir dans ce projet un ticket qui note les écarts à la spec (A-11).
2. **L'essai réel** sur `MAJ-agency/essai-relecture-8`, par la procédure ci-dessus. Une PR ne modifie qu'un ticket du dépôt.
   - Attendu au pre-push : la sortie nomme les étapes jouées (`check:contexte`, `check:tickets`) et les étapes sautées.
   - Attendu en CI : le journal de `qualite` dit la même chose, et `test-db` s'arrête avec un statut vert.

   Puis la même PR reçoit un fichier de code. Attendu : tout joue. Les journaux et la sortie du pre-push, copiés dans la PR de ce ticket, font preuve.
3. **La version.** La mineure suivante de `main`, avec sa note. « Ce qu'un projet fait pour en profiter » renvoie à la procédure.

## Hors périmètre

- La repose des projets clients : chacun la fait par un ticket du projet, avec la procédure de ce ticket.

## Comments
