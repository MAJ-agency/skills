# Une seule règle pour le brouillon, et des prompts qui ne contredisent pas les skills

Status: needs-triage
Type: task
Modèle: opus — la boucle du capitaine, les hooks d'agent et la méthode, lus par toutes les sessions.
Blocked by: 1
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/fusionner/SKILL.md`, `skills/chaine/fusionner/scripts/boucle.sh`, `skills/chaine/fusionner/scripts/passer.sh`, `skills/chaine/fusionner/scripts/github.sh`, `skills/chaine/fusionner/scripts/circuit-des-brouillons.test.mjs`, `skills/chaine/fusionner/scripts/messages-du-regime.test.mjs`, `skills/chaine/sujet/scripts/sujet.sh`, `skills/chaine/revue-de-ticket/SKILL.md`, `skills/chaine/passe-de-forme/SKILL.md`, `skills/chaine/architecte/references/lancement.md`, `skills/chaine/socle-chaine-de-production/references/docs-agents/chaine-de-production.md`, `skills/chaine/socle-chaine-de-production/references/agent/regles.mjs` et son test, `skills/chaine/socle-chaine-de-production/references/CONTENU.md`, les ADR gabarits `chaine-de-production` et `ci-sur-circleci`, `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`, `graphify-out/`

Spec : [`../strategie-de-ci.spec.md`](../strategie-de-ci.spec.md) (règles 1 à 3 et 11 ; A-3, A-11 à A-13).

## Le besoin

Plusieurs textes des skills font ouvrir une PR hors brouillon, ou la font sortir du brouillon par la session. Le capitaine d'un projet sort la PR du brouillon avant de la mettre à jour (fait 6).

## Ce qui est à faire

1. **Les textes contraires à la règle 1.** Chacun dit que la PR reste en brouillon et que le capitaine l'en sort :
   - `sujet.sh`, message « régime 8 : relecture indépendante » de `demarrer`, et le banc `messages-du-regime.test.mjs` qui le lit ;
   - `revue-de-ticket/SKILL.md`, « Puis PR hors brouillon (ou rouverte hors brouillon…) » ;
   - `CONTENU.md` du socle de la chaîne, « rouge sur une PR en brouillon » ;
   - `passe-de-forme/SKILL.md`, étape 6 et liste des gestes interdits (A-11) ;
   - `socle-chaine-de-production/SKILL.md`, « Changer de CI » ;
   - les commentaires de tête de `perimetre.mjs` qui disent que le capitaine relance la CI à la sortie du brouillon.
2. **Le repli A-38 disparaît (A-12)** de `chaine-de-production.md` § 5, des deux ADR gabarits et de tout texte qui y renvoie. Le régime 7 suit la même règle.
3. **L'ordre du capitaine (règles 2 et 3).** Dans `boucle.sh`, un brouillon validé est d'abord mis à jour avec sa base, ses index générés régénérés. La ligne `À SORTIR DU BROUILLON` ne s'écrit qu'ensuite.
   - Une fonction de `github.sh` lit si la base exige une branche à jour : les rulesets (`rules/branches/<base>`), puis la protection classique (`branches/<base>/protection`). Illisible : mise à jour.
   - Une base `sujet/…` est toujours mise à jour. Une base qui n'exige rien ne l'est pas.
   - Un conflit renvoie la PR à sa session, qui la garde en brouillon.
   - `passer.sh` refuse toujours de fusionner un brouillon.
4. **Les hooks (A-13).** `regles.mjs` laisse passer `gh api graphql` quand la requête est lisible et ne porte qu'une seule mutation, `markPullRequestReadyForReview` ou `convertPullRequestToDraft`. Toute autre mutation, une seconde mutation, ou une requête illisible (`query=@fichier`, `--input`, `$`) reste refusée.
5. **La règle 11**, écrite une fois dans `lancement.md`. `architecte/SKILL.md` et `chantier/SKILL.md` y renvoient. Côté session qui reçoit la consigne, la même règle est dans les consignes communes de `chaine-de-production.md`, qui y renvoie aussi.
6. **La version** : la mineure suivante de `main`, avec sa note. La note dit ce qu'un projet repose.

## Tests attendus

- `circuit-des-brouillons.test.mjs` : un brouillon validé en retard est mis à jour, puis annoncé ; un brouillon à jour est annoncé tout de suite ; un conflit renvoie ; une base sans exigence n'est pas mise à jour ; une règle illisible fait mettre à jour ; une sous-PR est toujours mise à jour.
- `regles.test.mjs` : les deux mutations passent, seules ; les formes refusées du point 4, chacune par un test.
- Un banc de texte refuse, dans les skills, une consigne qui fait sortir une PR du brouillon par sa session.

## Hors périmètre

- La procédure du capitaine sans la chaîne : ticket [1](1-ci-de-skills.issue.md).
- Les gabarits de CI et `admin.md` : ticket [4](4-gabarits-de-ci-des-projets.issue.md).

## Comments
