# La repose par le skill `documentation-seule` dans un projet existant, puis l'essai réel

Status: Fait — PR #350
Type: task
Modèle: sonnet — une procédure de repose écrite dans le skill, puis un essai sur un dépôt jouet.
Blocked by: 2
Dépendances: aucune nouvelle
Fichiers chauds: `skills/monorepo/documentation-seule/SKILL.md` (section « Reposer dans un dépôt existant »), `skills/monorepo/documentation-seule/references/CONTENU.md`, `NOTES-DE-VERSION.md`, `.claude-plugin/plugin.json`, `graphify-out/` ; dans `MAJ-agency/essai-relecture-8` : `.claude/rules/documentation-seule.md`, `scripts/chemins-documentation.json`, `scripts/check.mjs`, `scripts/verify/documentation-seule.mjs`, `.husky/pre-push`, `package.json`, `.circleci/config.yml` ou `.github/workflows/ci.yml`

Spec : [`../documentation-seule.spec.md`](../documentation-seule.spec.md) (règles 8 à 10 ; A-7, A-10, A-11, A-14 ; section « Vérification »). Suit le ticket [2](2-declarations-des-skills.issue.md).

## Le besoin

Un projet posé avant les tickets 1 et 2 garde l'ancien mode, à liste fixe (A-10), et n'a pas la fiche. Il lui faut une procédure pour reprendre le nouveau mode, écrite dans le skill (règle 8), et une preuve que ce mode tient sur un vrai dépôt.

## Ce qui est à faire

1. **La section « Reposer dans un dépôt existant »** du `SKILL.md` de `documentation-seule`. La procédure compte sept étapes :
   - reprendre le module et son test, le gabarit des déclarations, `check.mjs` et le pre-push ;
   - poser la fiche et remplir ses trois marques (A-14) ;
   - reporter dans `controles` les chemins que le projet avait ajoutés à son ancienne liste ;
   - scinder `check:tickets` (A-6) ;
   - déclarer chaque étape propre au projet, `"lit": []` si elle ne lit aucun fichier de documentation, jusqu'à ce que `check:documentation-seule` passe ;
   - pour chaque gate de brique, dire s'il lit `docs/` (A-7), et l'écrire dans la section « Cas propres au dépôt » de la fiche ;
   - une PR qui ne touche qu'un ticket prouve le résultat.

   Un projet dont la commande de contrôle n'est pas le `check.mjs` du socle garde son système (A-11). La procédure lui pose seulement la fiche, remplie pour sa commande de contrôle et son fichier de déclarations (A-14), et fait ouvrir dans ce projet un ticket qui note les écarts à la spec.
2. **L'essai réel** sur `MAJ-agency/essai-relecture-8`, par la procédure ci-dessus. Une PR ne modifie qu'un ticket du dépôt.
   - Attendu au pre-push : la sortie nomme les étapes jouées (`check:contexte`, `check:tickets`) et les étapes sautées.
   - Attendu en CI : le journal de `qualite` dit la même chose, et `test-db` s'arrête avec un statut vert.

   Puis la même PR reçoit un fichier de code : tout joue. Puis elle ajoute une étape à `check.mjs` sans déclaration : `check:documentation-seule` la refuse. Les journaux et la sortie du pre-push, copiés dans la PR de ce ticket, font preuve.
3. **La version.** La mineure suivante de `main`, avec sa note. « Ce qu'un projet fait pour en profiter » renvoie à la section de repose du skill.

## Hors périmètre

- La repose des projets clients : chacun la fait par un ticket du projet, avec la procédure de ce ticket.

## Comments

- 2026-12-21 — Session du ticket. Choix non tranchés par le ticket, pris du côté prudent :
  - Le dépôt d'essai (`MAJ-agency/essai-relecture-8`) datait d'avant le périmètre de CI : la section dit de reprendre `perimetre.mjs`, `jobs.json` et leur fiche, et d'ajouter l'étape de périmètre à la CI existante, sans la remplacer par le gabarit.
  - La repose commence par une PR qui ne porte que le ticket du dépôt : en relecture indépendante, l'accord « Sensibles: » se lit sur la base avant la PR qui touche un chemin sensible. Le numéro du ticket est libre dans la spec du dépôt.
  - `scripts/ci/**`, le module `documentation-seule.mjs` et le fichier des déclarations rejoignent `cheminsSensibles` du dépôt.
  - Un banc joue `check.mjs` et le pre-push en mode documentation seule : la sortie « jouées / sautée » est la preuve de la surface.
  - Pages de la documentation de GitHub sous `## Comments` du ticket de repose : écartées par l'architecte, le domaine n'est pas joignable depuis les sessions. La citation se fera dans le plugin.
  - Version : 9.67.0, la suivante de `main` (9.66.0) après la résolution du conflit du 2026-12-22.
