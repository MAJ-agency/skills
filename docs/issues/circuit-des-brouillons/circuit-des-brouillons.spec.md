# Circuit des brouillons : une sous-PR ne passe la CI complète qu'une fois

État : décisions du produit du 2026-12-08, prises par l'architecte au nom du produit (`P-79`). Part de `main` (9.37.0). Décisions de l'architecte A-1 à A-4 du 2026-12-15, pour le ticket 2.

## Le problème

Dans un projet en régime 8, une sous-PR passe la CI complète plusieurs fois : à sa sortie du brouillon, par la session qui l'a écrite, avant même sa relecture ; puis à chaque mise à jour avec son sujet ; puis encore au passage du capitaine. Les tours de relecture refusés en ajoutent. Le produit veut qu'une sous-PR ne passe la CI complète qu'une fois, juste avant sa fusion.

Le dépôt `skills` lui-même paie une CI complète sur ses PR en brouillon, sans que personne ne lise ce résultat (faits 8 à 10, ticket 2).

## Faits établis

Relevé du 2026-12-08 sur `main` (9.37.0).

1. **La session sort sa PR du brouillon avant sa demande de relecture** (`chaine-de-production.md` § 5, étape 5), puis pousse : sous CircleCI, ce dernier push crée le pipeline ; sous GitHub Actions, `ready_for_review` lance un run.
2. **Une PR en brouillon est rouge sous CircleCI** (`perimetre.mjs`, « PR en brouillon : ROUGE »), et vérifiée sous GitHub Actions. Le modèle d'avant arrêtait les brouillons verts, et y avait renoncé : le sommet sorti du brouillon sans push gardait ces verts, et le capitaine pouvait fusionner un sommet que rien n'avait vérifié (ADR « CI sur CircleCI ou GitHub Actions », Contexte).
3. **Le capitaine saute un brouillon** (`passer.sh` l. 162, `sujet.sh` l. 1016) et le pré-contrôle de la session le refuse (`pre-controle.sh` l. 59). `file.sh` le lit « brouillon ».
4. **GitHub ne sort une PR du brouillon que par GraphQL** (`markPullRequestReadyForReview`) : l'API REST ne le permet pas. Les scripts du capitaine n'utilisent que `gh api` en REST, et la garde des agents refuse une mutation GraphQL. L'outil GitHub MCP `update_pull_request` (`draft: false`) le fait.
5. **Sous CircleCI (organisation OAuth), la sortie du brouillon ne crée aucun pipeline** : seul un push, ou un déclenchement par l'API, en crée un.
6. **Le repli A-38** (GitHub refuse la sortie du brouillon : fermer la PR, en rouvrir une hors brouillon) crée une PR neuve, sans les distributions, les verdicts ni la déclaration de périmètre de l'ancienne.
7. **Le Relecteur relit déjà les brouillons** : `relecteur.mjs` liste toutes les PR ouvertes, et `decision-relecteur.mjs` ne lit pas `draft`.

Relevé du 2026-12-15 sur `main` (9.53.1), pour la CI du dépôt `skills`.

8. **La CI de `skills` vérifie tout sur un brouillon.** Le workflow `CI` (`.github/workflows/ci.yml`) se déclenche sur `pull_request` vers `main`, sans ligne `types:`. GitHub prend alors ses types par défaut : `opened`, `synchronize`, `reopened`. Chaque push sur un brouillon joue tous les jobs ; la sortie du brouillon n'en lance aucun.
9. **Ce que coûte un brouillon.** Le 2026-12-15, une PR de carte de programme restée en brouillon a lancé huit CI : 79 minutes de jobs, sur 141 pour tout le dépôt depuis la veille. Un push coûte environ 18 minutes de jobs sur une PR de documentation, environ 35 sur une PR de code.
10. **Le capitaine de `skills` ne lit pas ce vert.** Il suit la « Procédure d'un dépôt sans la chaîne » (`skills/chaine/architecte/references/lancement.md` l. 59) : il ignore un brouillon ; il lit les contrôles par `check-runs`, le dernier run de chaque nom ; il tient `success`, `neutral` et `skipped` pour verts. Il ne date pas les checks par la sortie du brouillon, à la différence du capitaine du skill `fusionner` (« Un vert du brouillon n'est jamais lu », plus bas).

## Les décisions (`P-79`)

- **B1 — Brouillon sans vérification.** Sur une PR en brouillon, chaque job de la CI s'arrête tout de suite, vert, sans rien vérifier, sous GitHub Actions comme sous CircleCI (sous CircleCI, au lieu du rouge d'avant ; sous Actions, par les `if:` d'étape, jamais un `if:` de job). Ce vert ne prouve rien et n'est jamais lu comme une preuve : le capitaine refuse un brouillon, et GitHub n'en fusionne aucun. L'exception est écrite dans l'ADR de la chaîne et dans celui de la CI.
- **B2 — La sortie du brouillon lance la CI, sans jeton CircleCI dans aucune session.** Le produit ne veut pas de jeton CircleCI dans une session : la première forme de B2 (le capitaine relançait le pipeline par l'API avec un jeton) est retirée. Sous GitHub Actions, `ready_for_review` relance déjà tout. Sous CircleCI, la documentation dit (lue le 2026-12-08) : les déclencheurs d'un pipeline GitHub App ont un préréglage « PR marked ready for review » (« Trigger a pipeline when a PR is taken out of draft mode and marked ready for review »), réglé dans Project settings, sans jeton (https://circleci.com/docs/guides/orchestrate/github-trigger-event-options/) ; `pipeline.event.name` vaut alors `pull_request`, et `pipeline.event.action` vaut `ready_for_review` (https://circleci.com/docs/guides/orchestrate/pipeline-variables/). Elle ne décrit ces préréglages que pour les pipelines GitHub App, rien pour une organisation OAuth, que le gabarit du socle suppose. D'où :
  - **(a) Organisation CircleCI GitHub App** : la recette de l'admin ajoute au projet un déclencheur « PR marked ready for review », un déclencheur par option. Rien d'autre. `perimetre.mjs` lit ce pipeline comme celui d'une PR.
  - **(b) Organisation OAuth** : un workflow GitHub Actions posé avec la variante CircleCI, `.github/workflows/relancer-circleci.yml`. Il se déclenche sur `pull_request` de type `ready_for_review` et appelle `POST https://circleci.com/api/v2/project/gh/<org>/<dépôt>/pipeline` avec `branch` = la tête, et le secret du dépôt `CIRCLECI_TOKEN` en en-tête `Circle-Token`. L'admin crée ce secret une fois (Settings → Secrets and variables → Actions) ; aucune session ne le reçoit. Il est durci comme les autres (permissions vides, aucune action tierce, aucune expression dans un `run:`, garde contre les fourches, `concurrency`). Ce n'est pas une CI : il ne vérifie rien, et ne déroge pas à « une seule CI » de l'ADR de la CI ; le gate `actions-durcie` le lit, posé pour lui sous CircleCI aussi.
  - La recette de l'admin choisit (a) ou (b) selon le type de l'organisation ; la boucle et le capitaine n'ont plus de relance à faire.
- **B3 — Le capitaine sort du brouillon.** La boucle écrit `[#n] À SORTIR DU BROUILLON`, une PR par sujet, dans l'ordre des validations ; une PR hors sujet n'a pas la limite d'une par sujet. L'agent capitaine fait le geste par l'outil MCP `update_pull_request` (`draft: false`). En session cloud, `gh api -X POST repos/{owner}/{repo}/pulls/{n}/ccr/ready_for_review` sert de repli : un repli propre à l'environnement des sessions cloud, pas une route de GitHub ; une réponse 404 ou 405 renvoie à `update_pull_request` (`draft: false`), et le capitaine le signale à l'architecte. Puis la boucle reprend la PR : mise à jour avec le sujet, CI complète une fois, fusion, puis la suivante sort du brouillon. Le conducteur garde l'ordre des tickets. La mise à jour du capitaine ne fait pas tomber la validation (déjà vrai : `meme-contenu.sh`).
- **B4 — Refus de GitHub.** Si GitHub refuse la sortie du brouillon, pas de réouverture : le capitaine l'écrit à l'admin (case de `chaine-admin.md`). A-38 reste valable seulement pour une sortie du brouillon avant toute relecture, et la méthode le dit.
- **B5 — Relecture d'un brouillon.** La session demande la relecture sur sa PR en brouillon ; le Relecteur relit les brouillons ; le pré-contrôle accepte un brouillon ; la revue de ticket se joue avant la demande de relecture. Une session de travail ne sort jamais sa PR du brouillon.
- **B6 — Une PR hors sujet** (vers develop) suit le même circuit, sans la limite d'une par sujet.
- **B7 — L'éligibilité « dès la file »** (A-243) se joue juste après la sortie du brouillon.

## Décisions de conception

- **Un vert du brouillon n'est jamais lu.** Le défaut du premier modèle (fait 2) ne revient pas : `checks_commit` (github.sh) reçoit la date de la dernière sortie du brouillon de la PR (`sortie_du_brouillon`, l'événement `ready_for_review` de ses événements) et ignore tout check commencé avant, et tout statut écrit avant. `file.sh`, `attendre_ci` et `sujet.sh fusionner` la lui passent. Un sommet sorti du brouillon dont la CI n'a pas été relancée se lit « prête (sans CI) », jamais « prête ».
- **L'ordre des validations** : la dernière pose de `à-fusionner` (événement `labeled`, `date_de_validation`), puis le plus petit numéro. Une sous-PR sort du brouillon quand son sujet n'a aucune sous-PR en route (hors brouillon) ; les autres brouillons validés attendent leur tour, et la boucle le dit.
- **`file.sh`** lit « brouillon validé » (vers develop) et « sujet/<nom> : brouillon validé » (sous-PR) un brouillon qui porte `à-fusionner`. Un brouillon de fourche, ou empilé sur une autre PR, reste « brouillon » et ne sort pas. Un brouillon vers develop dont le ticket déclare un sujet est d'abord reciblé sur le sujet.
- **La boucle ne fait pas le geste.** Elle écrit la ligne, que le `Monitor` de l'agent capitaine suit ; elle ne pose rien sur GitHub. La ligne revient à chaque tour tant que la PR est en brouillon.
- **Le workflow de relance** (cas (b)) passe le jeton à curl par un en-tête lu sur un descripteur, jamais en argument ; sans le secret, il est rouge et le dit. En organisation GitHub App, l'admin le désactive.
- **Régime 7** (décision de l'architecte, `P-79`) : une seule règle pour les deux régimes. La PR reste en brouillon ; la session pose `à-fusionner` sur son brouillon, et le capitaine la sort du brouillon comme en régime 8.
- **La passe de forme** reste hors brouillon : rien ne change pour elle.
- **Le coût** : une lecture des événements de la PR de plus, pour chaque PR étiquetée, à chaque lecture de la file ; accepté par l'architecte.

La CI du dépôt `skills` (ticket 2), décisions de l'architecte du 2026-12-15 :

- **A-1 — Sur un brouillon, la CI de `skills` ne vérifie rien, et `bancs` est rouge.** Aucun job de bancs ne tourne : ni `perimetre`, ni `rapides`, ni `poses`, ni `references`, ni `documentation`, ni un job ajouté plus tard à `ci.yml`. Le job `bancs`, le check exigé par la protection de `main`, échoue avec la ligne « brouillon : rien n'est vérifié ; la CI tourne à la sortie du brouillon ». Raison : le capitaine de `skills` tient `skipped` pour vert et lit le dernier run de chaque nom (fait 10). Un vert de brouillon serait lu comme une preuve si aucun run ne le suivait ; un rouge ne l'est jamais, et le run lancé à la sortie du brouillon le remplace comme dernier run. C'est un écart volontaire avec B1 (vert sans rien vérifier) : B1 tient parce que le capitaine du skill `fusionner` ignore les checks d'avant la sortie du brouillon ; celui de `skills` ne le fait pas.
- **A-2 — La sortie du brouillon lance la CI complète.** `on.pull_request.types` porte `[opened, synchronize, reopened, ready_for_review]`. Raison : sans `ready_for_review`, la sortie du brouillon ne lance rien (fait 8), et le rouge de A-1 resterait le dernier run du sommet.
- **A-3 — Les jobs se sautent par une condition de job.** Chaque job de `ci.yml` sauf `bancs` porte un `if:` de job qui exige `github.event.pull_request.draft == false` ; un job qui a déjà un `if:` y ajoute cette condition. ~~La façon de sauter les jobs revient à la session : condition de job ou condition d'étape.~~ (barré le 2026-12-15, après la relecture du ticket 2 : une forme laissée libre, un banc ne peut pas la reconnaître). Une contrainte : sur une PR hors brouillon, le comportement et le coût de la CI ne changent pas. `bancs` y reste vert seulement si `perimetre`, `rapides` et `documentation` ont réussi, et si `poses` et `references` ont réussi ou ont été sautés par la règle de la documentation seule (`scripts/bancs.mjs`). Raison : seul `bancs` est exigé, et il tourne sur toute PR ; un job sauté n'y compte que par le résultat que `bancs` lit ; un job sauté au niveau du job ne démarre aucune machine, et un brouillon ne coûte que le job `bancs`. La forme de B1 (`if:` d'étape, jamais de job) vaut pour le gabarit des projets, dont chaque job est un check exigé.
- **A-4 — CodeQL et Aikido restent hors du ticket.** Ce sont des applications GitHub, hors de `ci.yml`. Raison : aucun fichier du dépôt ne règle leur déclenchement.

## Tickets

1. [Le capitaine sort les brouillons validés](issues/1-le-capitaine-sort-les-brouillons-valides.issue.md)
2. [La CI de `skills` ne vérifie pas les brouillons](issues/2-la-ci-de-skills-ne-verifie-pas-les-brouillons.issue.md)
