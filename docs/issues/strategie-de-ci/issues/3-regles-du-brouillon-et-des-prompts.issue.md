# Une seule règle pour le brouillon, et des prompts qui ne contredisent pas les skills

Status: Fait — PR #374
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
   - Une fonction de `github.sh` lit si la base exige une branche à jour : les rulesets (`rules/branches/<base>`), puis la protection classique (`branches/<base>/protection`). Les deux sources se lisent. L'une des deux exige une branche à jour : la réponse est oui. Aucune ne l'exige : la réponse est non ; sur la protection classique, un 404 dont le message est « Branch not protected » veut dire aucune exigence ; tout autre 404 est une lecture qui a échoué. Aucune ne l'exige, mais l'une des deux n'a pas pu être lue (403, autre 404, 5xx, réponse mal formée) : la règle est illisible, et la branche est mise à jour.
   - Une base `sujet/…` est toujours mise à jour. Une base qui n'exige rien ne l'est pas. Une base `main` ou `staging` ne l'est jamais, même illisible : `file.sh` n'y classe aucun brouillon validé, et la fonction répond non.
   - Un conflit renvoie la PR à sa session, qui la garde en brouillon. Tout autre échec de la mise à jour laisse la PR en brouillon et dans la file : la boucle l'écrit et la reprend au tour suivant.
   - `passer.sh` refuse toujours de fusionner un brouillon.
4. **Les hooks (A-13).** `regles.mjs` laisse passer `gh api graphql` quand la requête est lisible et ne porte qu'une seule mutation, `markPullRequestReadyForReview` ou `convertPullRequestToDraft`. Toute autre mutation, une seconde mutation, ou une requête illisible (`query=@fichier`, `--input`, une expansion du shell) reste refusée. Une variable GraphQL entre apostrophes (`'mutation($id: ID!) {…}'`) n'est pas une expansion : elle passe.
5. **La règle 11**, en deux endroits, chacun lu par celui qu'elle concerne. `lancement.md` porte la part de celui qui lance : renvoyer au skill, demander l'accord du produit pour un écart, et l'écrire dans le prompt comme un écart, avec sa raison. `architecte/SKILL.md` et `chantier/SKILL.md` y renvoient. Les consignes communes de `chaine-de-production.md` portent la part de la session lancée : signaler une consigne contraire avant de l'appliquer. Aucun des deux textes ne reprend la part de l'autre.
6. **La version** : la mineure suivante de `main`, avec sa note. La note dit ce qu'un projet repose.

## Tests attendus

- `circuit-des-brouillons.test.mjs` : un brouillon validé en retard est mis à jour, puis annoncé ; un brouillon à jour est annoncé tout de suite ; un conflit renvoie ; une base sans exigence n'est pas mise à jour ; une règle illisible fait mettre à jour ; une sous-PR est toujours mise à jour ; une base `main` ou `staging` ne l'est jamais ; la mise à jour d'un brouillon régénère les index générés.
- La lecture de l'exigence, source par source : ruleset seul, protection classique seule, aucune des deux ; « Branch not protected », un autre 404, un 403, un 5xx et une réponse mal formée, sur chacune des deux sources, l'autre n'exigeant rien.
- `passer.sh` refuse encore de fusionner un brouillon. Une mise à jour de brouillon qui échoue autrement que par un conflit laisse la PR en brouillon et dans la file.
- `regles.test.mjs` : les deux mutations passent, seules ; les formes refusées du point 4, chacune par un test.
- Un banc de texte, sur les skills et leurs références :
  - il refuse une consigne qui fait sortir une PR du brouillon par sa session, ou qui fait ouvrir ou rouvrir une PR hors brouillon, passe de forme comprise ;
  - il refuse tout renvoi au repli de A-38 (« rouvrir hors brouillon ») ;
  - il vérifie que `fusionner` fait écrire à l'administrateur par le capitaine quand GitHub refuse la sortie du brouillon ;
  - il vérifie que chaque part de la règle 11 est à son endroit, et que `architecte/SKILL.md` et `chantier/SKILL.md` y renvoient.

## Hors périmètre

- La procédure du capitaine sans la chaîne : ticket [1](1-ci-de-skills.issue.md).
- Les gabarits de CI et `admin.md` : ticket [4](4-gabarits-de-ci-des-projets.issue.md).

## Comments

2026-12-26 — Relu seul avant le code, deux passages par deux agents neufs : chaque bloquant est corrigé dans le ticket, chaque doute y a sa réponse. Les corrections du second passage n'ont pas été relues — maj-skills:axe-de-relecture, Sonnet

2026-12-26 — Choix faits en codant, là où le ticket ne tranchait pas :

- **La commande de mise à jour.** `sujet.sh relancer --brouillon` reprend la mise à jour des sous-PR et accepte aussi une base `develop`. Le verrou du passage ne se pose que s'il y a une mise à jour à pousser.
- **Un refus du hook pre-push** n'est pas un conflit : la PR reste en brouillon et dans la file, sans renvoi, comme le point 3 le demande.
- **Une PR de mise à jour d'un sujet** (`maj/<nom>`) n'est pas mise à jour : une seconde fusion la ferait refuser. La boucle l'annonce telle quelle, et le passage la juge.
- **Les deux mutations GraphQL** passent quand toute la commande se lit : des commandes simples, sans variable du shell, redirection ni substitution. Une valeur `@fichier` et `--input` restent refusées.
- **Documentation de GitHub lue le 2026-12-26** : [règles d'une branche](https://docs.github.com/en/rest/repos/rules) (`strict_required_status_checks_policy`), [protection de branche](https://docs.github.com/en/rest/branches/branch-protection) (`required_status_checks.strict`), [mutations des PR](https://docs.github.com/en/graphql/reference/pulls). Le message « Branch not protected » n'y est pas écrit : il vient du ticket, et `checks_exiges` s'appuyait déjà dessus.
- **Textes corrigés en plus de la liste** : `tickets/references/agents/issue-tracker.md` (CI d'un brouillon), `architecte/SKILL.md` (§ 7, régime 7), `fusionner/SKILL.md` (pré-contrôle) et `CONTENU.md` du socle (brouillon sous GitHub Actions).
- **Limite relevée, non traitée ici, reprise par le ticket [7](7-reveil-sur-un-brouillon-valide.issue.md).** `veille.sh` ne relance pas la boucle quand une PR devient un brouillon validé, ni après un `BROUILLON NON MIS À JOUR` : la PR attend le prochain changement de la file ou la veille suivante. Ce comportement existait avant ce ticket pour les brouillons validés.
