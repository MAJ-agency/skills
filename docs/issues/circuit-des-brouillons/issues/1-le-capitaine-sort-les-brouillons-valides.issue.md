# Le capitaine sort les brouillons validés ; un brouillon n'est jamais vérifié

Status: Fait (plugin 9.38.0)
Type: task
Modèle: opus — le circuit de toutes les PR du régime 8 : la CI, la file, la boucle, l'agent capitaine, la méthode et deux ADR.
Blocked by: —
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/socle-chaine-de-production/references/scripts/ci/perimetre.mjs` et son banc, `references/ci/ci.yml`, `references/ci/pr-titre.yml`, `references/circleci/config.yml`, `references/adr/ADR_ALL_ARC-N-ci-sur-circleci.md`, `references/adr/ADR_ALL_ARC-N-chaine-de-production.md`, `references/admin.md`, `references/docs-agents/chaine-de-production.md`, `references/fragments/claude-md-fusion.md`, `skills/chaine/fusionner/scripts/{github.sh,file.sh,boucle.sh,passer.sh,pre-controle.sh,relancer-ci.sh}`, `skills/chaine/sujet/scripts/{sujet.sh,faux-gh.mjs}`, `skills/chaine/fusionner/SKILL.md`, `references/CONTENU.md`, les `SKILL.md` de `relecteur`, `revue-de-ticket`, `sujet`, `architecte`, `chantier`, `socle-chaine-de-production`, `tickets/references/agents/issue-tracker.md`, `NOTES-DE-VERSION.md`, `.claude-plugin/plugin.json`

Spec : [`../circuit-des-brouillons.spec.md`](../circuit-des-brouillons.spec.md) (décisions B1 à B7, `P-79`).

## Ce qui est fait

- **B1** : `perimetre.mjs` arrête un brouillon vert sans rien vérifier, sous CircleCI (au lieu du rouge) et sous GitHub Actions (`pret` faux). Les gabarits de CI, l'ADR de la CI (points 4 à 6, table, alternatives, conséquences) et l'ADR de la chaîne (amendement du circuit des brouillons) disent l'exception.
- **Le vert du brouillon n'est jamais lu** : `sortie_du_brouillon` et le second argument de `checks_commit` (github.sh), passés par `file.sh`, `attendre_ci` et `sujet.sh fusionner`.
- **B3 et B6** : `file.sh` lit « brouillon validé » ; `boucle.sh` (`choisir_brouillons`, `date_de_validation`) écrit `[#n] À SORTIR DU BROUILLON (<base>, validée le <date>)`, une sous-PR par sujet, sans limite vers develop, et fait attendre les autres. `fusionner/SKILL.md`, « Les brouillons validés » : le geste de l'agent capitaine, son repli en session cloud, la relance, le `Monitor`.
- **B2** : `relancer-ci.sh` ; la case « Relance CircleCI » de la recette de l'admin.
- **B4** : pas de réouverture d'une PR validée ; la case « Sortie du brouillon par le capitaine » ; A-38 restreint à une sortie avant toute relecture, dans la méthode.
- **B5** : `pre-controle.sh`, `passer.sh --pre-controle` et `sujet.sh fusionner --pre-controle` acceptent un brouillon ; la méthode (§ 5, étape 5), le fragment de `CLAUDE.md`, le tracker de tickets, la revue de ticket, `sujet`, `architecte`, `chantier` et `relecteur` disent que la PR reste en brouillon.
- **B7** : sans changement de code ; une PR sortie du brouillon devient « CI en cours » ou « prête (sans CI) », et l'éligibilité se joue comme avant sur une PR « CI en cours ».

## Preuves

- `skills/chaine/socle-chaine-de-production/references/scripts/ci/perimetre.test.mjs` : un brouillon s'arrête vert sans rien vérifier sous CircleCI et sous Actions ; seul un pipeline `api` le vérifie. Les quatre attentes d'avant (rouge sous CircleCI, vérifié sous Actions) changent avec la décision `P-79`, et le banc le dit.
- `skills/chaine/fusionner/scripts/circuit-des-brouillons.test.mjs` : la file et la boucle sur trois sujets et deux PR vers develop (la première validée sort, les autres attendent, un sujet tenu ne sort rien, vers develop sans limite, aucune écriture sur GitHub) ; un vert commencé avant la sortie du brouillon n'est pas lu, un vert commencé après l'est ; le pré-contrôle sur un brouillon.
- `skills/chaine/fusionner/scripts/relancer-ci.test.mjs` : l'appel à l'API (projet, branche, jeton dans l'en-tête et jamais en argument), sans objet sous Actions, jeton absent, appel refusé, réponse illisible, branche refusée.

## Comments
