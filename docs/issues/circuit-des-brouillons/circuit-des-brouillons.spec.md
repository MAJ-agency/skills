# Circuit des brouillons : une sous-PR ne passe la CI complète qu'une fois

État : décisions du produit du 2026-12-08, prises par l'architecte au nom du produit (`P-79`). Part de `main` (9.37.0).

## Le problème

Dans un projet en régime 8, une sous-PR passe la CI complète plusieurs fois : à sa sortie du brouillon, par la session qui l'a écrite, avant même sa relecture ; puis à chaque mise à jour avec son sujet ; puis encore au passage du capitaine. Les tours de relecture refusés en ajoutent. Le produit veut qu'une sous-PR ne passe la CI complète qu'une fois, juste avant sa fusion.

## Faits établis

Relevé du 2026-12-08 sur `main` (9.37.0).

1. **La session sort sa PR du brouillon avant sa demande de relecture** (`chaine-de-production.md` § 5, étape 5), puis pousse : sous CircleCI, ce dernier push crée le pipeline ; sous GitHub Actions, `ready_for_review` lance un run.
2. **Une PR en brouillon est rouge sous CircleCI** (`perimetre.mjs`, « PR en brouillon : ROUGE »), et vérifiée sous GitHub Actions. Le modèle d'avant arrêtait les brouillons verts, et y avait renoncé : le sommet sorti du brouillon sans push gardait ces verts, et le capitaine pouvait fusionner un sommet que rien n'avait vérifié (ADR « CI sur CircleCI ou GitHub Actions », Contexte).
3. **Le capitaine saute un brouillon** (`passer.sh` l. 162, `sujet.sh` l. 1016) et le pré-contrôle de la session le refuse (`pre-controle.sh` l. 59). `file.sh` le lit « brouillon ».
4. **GitHub ne sort une PR du brouillon que par GraphQL** (`markPullRequestReadyForReview`) : l'API REST ne le permet pas. Les scripts du capitaine n'utilisent que `gh api` en REST, et la garde des agents refuse une mutation GraphQL. L'outil GitHub MCP `update_pull_request` (`draft: false`) le fait.
5. **Sous CircleCI (organisation OAuth), la sortie du brouillon ne crée aucun pipeline** : seul un push, ou un déclenchement par l'API, en crée un.
6. **Le repli A-38** (GitHub refuse la sortie du brouillon : fermer la PR, en rouvrir une hors brouillon) crée une PR neuve, sans les distributions, les verdicts ni la déclaration de périmètre de l'ancienne.
7. **Le Relecteur relit déjà les brouillons** : `relecteur.mjs` liste toutes les PR ouvertes, et `decision-relecteur.mjs` ne lit pas `draft`.

## Les décisions (`P-79`)

- **B1 — Brouillon sans vérification.** Sur une PR en brouillon, chaque job de la CI s'arrête tout de suite, vert, sans rien vérifier, sous GitHub Actions comme sous CircleCI (sous CircleCI, au lieu du rouge d'avant ; sous Actions, par les `if:` d'étape, jamais un `if:` de job). Ce vert ne prouve rien et n'est jamais lu comme une preuve : le capitaine refuse un brouillon, et GitHub n'en fusionne aucun. L'exception est écrite dans l'ADR de la chaîne et dans celui de la CI.
- **B2 — Relance CircleCI par l'API.** Le capitaine, après la sortie du brouillon, relance le pipeline de la branche par l'API CircleCI, avec un jeton en variable d'environnement (`CIRCLECI_TOKEN`) ; l'hôte `circleci.com` et le jeton sont une case de la recette de l'admin. Jamais de commit de fusion ni de commit vide pour relancer. Sous GitHub Actions, `ready_for_review` relance déjà tout.
- **B3 — Le capitaine sort du brouillon.** La boucle écrit `[#n] À SORTIR DU BROUILLON`, une PR par sujet, dans l'ordre des validations ; une PR hors sujet n'a pas la limite d'une par sujet. L'agent capitaine fait le geste par l'outil MCP `update_pull_request` (`draft: false`). En session cloud, `gh api repos/{owner}/{repo}/pulls/{n}/ccr/ready_for_review` sert de repli : un repli propre à l'environnement des sessions cloud, pas une route de GitHub. Il relance ensuite le pipeline si le projet est sous CircleCI, puis la boucle reprend la PR : mise à jour avec le sujet, CI complète une fois, fusion, puis la suivante sort du brouillon. Le conducteur garde l'ordre des tickets. La mise à jour du capitaine ne fait pas tomber la validation (déjà vrai : `meme-contenu.sh`).
- **B4 — Refus de GitHub.** Si GitHub refuse la sortie du brouillon, pas de réouverture : le capitaine l'écrit à l'admin (case de `chaine-admin.md`). A-38 reste valable seulement pour une sortie du brouillon avant toute relecture, et la méthode le dit.
- **B5 — Relecture d'un brouillon.** La session demande la relecture sur sa PR en brouillon ; le Relecteur relit les brouillons ; le pré-contrôle accepte un brouillon ; la revue de ticket se joue avant la demande de relecture. Une session de travail ne sort jamais sa PR du brouillon.
- **B6 — Une PR hors sujet** (vers develop) suit le même circuit, sans la limite d'une par sujet.
- **B7 — L'éligibilité « dès la file »** (A-243) se joue juste après la sortie du brouillon.

## Décisions de conception

- **Un vert du brouillon n'est jamais lu.** Le défaut du premier modèle (fait 2) ne revient pas : `checks_commit` (github.sh) reçoit la date de la dernière sortie du brouillon de la PR (`sortie_du_brouillon`, l'événement `ready_for_review` de ses événements) et ignore tout check commencé avant, et tout statut écrit avant. `file.sh`, `attendre_ci` et `sujet.sh fusionner` la lui passent. Un sommet sorti du brouillon dont la CI n'a pas été relancée se lit « prête (sans CI) », jamais « prête ».
- **L'ordre des validations** : la dernière pose de `à-fusionner` (événement `labeled`, `date_de_validation`), puis le plus petit numéro. Une sous-PR sort du brouillon quand son sujet n'a aucune sous-PR en route (hors brouillon) ; les autres brouillons validés attendent leur tour, et la boucle le dit.
- **`file.sh`** lit « brouillon validé » (vers develop) et « sujet/<nom> : brouillon validé » (sous-PR) un brouillon qui porte `à-fusionner`. Un brouillon de fourche, ou empilé sur une autre PR, reste « brouillon » et ne sort pas. Un brouillon vers develop dont le ticket déclare un sujet est d'abord reciblé sur le sujet.
- **La boucle ne fait pas le geste.** Elle écrit la ligne, que le `Monitor` de l'agent capitaine suit ; elle ne pose rien sur GitHub. La ligne revient à chaque tour tant que la PR est en brouillon.
- **`relancer-ci.sh`** (skill `fusionner`, posé dans `scripts/chaine/`) : un `POST` à l'API v2 de CircleCI, le projet lu sur l'URL du distant, le jeton passé à curl par un en-tête lu sur un descripteur, jamais en argument ni dans un journal. Sans `.circleci/config.yml` : sans objet. Jeton absent : sortie 3 ; appel refusé : sortie 5 ; le capitaine le dit à l'admin, sans renvoi.
- **Régime 7.** Rien ne change pour la session : elle sort sa PR du brouillon elle-même, puis pose `à-fusionner` ; A-38 reste son repli. Un brouillon qui porte `à-fusionner` est sorti par le capitaine comme en régime 8.

## Tickets

1. [Le capitaine sort les brouillons validés](issues/1-le-capitaine-sort-les-brouillons-valides.issue.md)
