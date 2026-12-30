# Les défauts du socle de la chaîne, dans un dépôt sans API

Status: needs-triage
Type: bug
Modèle: opus — il modifie la garde des commandes (`regles.mjs`) : une erreur y ouvrirait un contournement des hooks git.
Blocked by: —
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/socle-chaine-de-production/SKILL.md`, `skills/chaine/socle-chaine-de-production/references/` (`ci/ci.yml`, `ci/pr-titre.yml`, `circleci/config.yml`, `chaine.json`, `docs-agents/pieges.md`, `agent/regles.mjs` et son banc), `skills/chaine/socle-chaine-de-production/scripts/changer-de-ci.mjs` et son banc, `skills/monorepo/socle-tests/references/actions/mutation.yml`, `.github/workflows/` (`ci.yml`, `attribution.yml`, `publier-paquet.yml`), `skills/chaine/revue-de-ticket/scripts/contexte-ticket.test.mjs`, `skills/chaine/tickets/references/scripts/verify/` (`tickets-gate.test.mjs`, `tickets.test.mjs`), `scripts/pose-du-socle-textes.test.mjs`, `scripts/socle-pose-passe-son-gate.test.mjs`, `scripts/depot.test.mjs`, `scripts/bancs-lisent.json`, `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`

Spec : [`../strategie-de-ci.spec.md`](../strategie-de-ci.spec.md) (A-32, A-33). Suite des tickets [11](11-pose-du-socle-sans-blocage.issue.md) et [12](12-racine-sans-api-et-hooks-graphify.issue.md). Les défauts de `socle-monorepo` sont au ticket [14](14-defauts-de-la-racine-du-socle.issue.md).

## Le défaut

Relevé le 2026-12-29, en posant la 10.9.0 sur le dépôt d'essai, neuf et sans API, sous GitHub Actions. Relu le 2026-12-30 sur la 10.10.0 : chaque défaut y est encore. « Étape n » désigne une étape de `socle-chaine-de-production`.

1. **`test-db` est vert sans rien tester.** Sans API, `pnpm --filter @<scope>/<projet>-api test:db` écrit « No projects matched the filters » et sort en 0. Il fait de même si le paquet de l'API change de nom.
2. **`pr-titre` est rouge sur la PR de la pose.** Il exige une section de revue, et aucune étape ne parle de cette PR.
3. **Le message de commit imposé pour les ADR est refusé.** L'étape 4 impose un en-tête de 153 caractères ; `commitlint.config.mjs` en accepte 120.
4. **Aucune étape ne dit où pousser la pose.** L'étape 2, point 9, crée `develop` depuis `main` ; les commits de la chaîne viennent après, à l'étape 4, qui ne nomme ni branche, ni push, ni PR.
5. **Le compte des hooks est périmé.** L'étape 3 attend « quatre hooks présents (deux graphify, deux agent) ». Le fragment de la chaîne en porte six, la racine ajoute `garde-documentation`, et graphify 0.9.138 en a posé trois.
6. **La recherche des repères oubliés trouve des fichiers corrects.** L'étape 3 cherche `{{[A-Z_]+}}` partout : elle trouve les gabarits de `docs/agents/gabarits/` et le banc `double-relecture.test.mjs`, qui doivent garder leurs repères.
7. **La pose réclame un Relecteur inutile.** L'étape 3 finit par demander un Relecteur avant la première PR, alors que le gabarit `chaine.json` pose `relecture.mode` à `suspendue`. Dans l'étape 2, point 2, la phrase sur `mode` attache « ni Relecteur ni session de relecture » à `active`. Le `$comment` de `chaine.json` dit que le gabarit vaut `active`.
8. **L'en-tête des deux gabarits de CI dit que les deux CI sont posées.** `ci/ci.yml` : « Posée avec .circleci/config.yml : une seule des deux est active ». `circleci/config.yml` porte la phrase inverse. L'étape 2, point 6, n'en pose qu'une.
9. **Des bancs du plugin comptent comme des preuves du projet.** `maj-preuves` lit des titres étiquetés dans les textes d'essai de `contexte-ticket.test.mjs`, `tickets-gate.test.mjs` et `tickets.test.mjs`. `check:tickets` écrit trois avertissements à chaque passage. Plus grave : une règle du projet nommée `RULE_ALL_SOC-1`, avec un cas `nominal`, est rendue « prouvée » par `tickets-gate.test.mjs`, sans aucun test du projet.
10. **`/graphify` est refusé une fois la chaîne posée.** `garde-commandes` refuse trois blocs du skill de graphify 0.9.138 : celui qui écrit `graphify-out/.graphify_python` au début, celui qui l'écrit s'il manque, et celui du nettoyage final. Deux causes : la garde compte `2>/dev/null` comme un fichier écrit, et elle refuse un programme donné par une variable affectée plusieurs fois.
11. **Deux actions visent Node.js 20**, que GitHub a déclaré obsolète : chaque run porte l'avertissement. Ce sont `actions/checkout` v4.4.0 et `actions/setup-node` v4.4.0, dans `ci.yml`, `pr-titre.yml` et le `mutation.yml` de `socle-tests`. Les trois workflows du dépôt `skills` portent les mêmes versions.

## Ce qui est à faire

1. **`test-db`**, dans `ci/ci.yml` et `circleci/config.yml`. L'étape « Suites Postgres de l'API (test:db) » regarde d'abord si `apps/api/` existe. Absent : elle écrit « Aucune API dans ce dépôt : test-db n'a rien à vérifier. » et sort en 0. Présent : elle joue la commande avec `--fail-if-no-match`, qui sort en 1 si le paquet est introuvable. `scripts/ci/perimetre.mjs` ne change pas. `changer-de-ci.mjs` lit `{{SCOPE}}` et `{{PROJET}}` dans cette commande : son expression, son message et la phrase de « Changer de CI » acceptent l'ancienne forme et la nouvelle.
2. **La PR de la pose**, à l'étape 4. Avant le premier commit : `git switch -c chore/chaine-de-production origin/develop`. Après le dernier : pousser cette branche et ouvrir une PR en brouillon vers `develop`. Jamais de push direct dans `develop`. L'étape dit aussi comment cette PR entre : sa description dit qu'elle entre sans revue ; `pr-titre` y reste rouge et ne bloque pas ; l'administrateur du dépôt la sort du brouillon, attend que les contrôles exigés soient verts sur ce sommet, puis la fusionne. Un vert obtenu sur un brouillon ne suffit pas : des jobs n'y jouent pas. La session ne sort pas la PR du brouillon et ne la fusionne pas.
3. **Le message des ADR** devient `docs(adr): consigne la chaîne de production, les sujets, la recette, la relecture indépendante et la CI`.
4. **Les hooks**, à l'étape 3 : les nommer au lieu de les compter. Le texte demande les six du fragment `settings-hooks.json`, `garde-documentation`, ceux de graphify, et `pnpm check:settings` vert.
5. **Les repères**, à l'étape 3 : la recherche devient `git grep -nE '\{\{[A-Z_]+\}\}' -- ':!docs/agents/gabarits' ':!scripts/**/*.test.mjs'`, jouée après `git add -A`, et ne rend rien.
6. **Le Relecteur.** L'étape 3 ne demande d'en lancer un que si `relecture.mode` vaut `active`. L'étape 2, point 2, dit d'abord ce que fait `suspendue`, la valeur du gabarit, puis ce que fait `active`. Le `$comment` de `chaine.json` dit que le gabarit vaut `suspendue`, et que `active` est la valeur lue sans la sous-clé.
7. **L'en-tête des gabarits de CI** : dire que le dépôt ne porte que cette CI, et que l'entrée `changer-de-ci` du skill la remplace par l'autre.
8. **Les textes d'essai des trois bancs** : leurs titres étiquetés s'écrivent en deux morceaux réunis à l'exécution, pour que `titresEtiquetes` de `paquet/preuves.mjs` n'en lise aucun dans le fichier. Le comportement testé ne change pas, et le paquet non plus.
9. **graphify et la garde.**
   - Dans `regles.mjs`, `ecritPuisExecute` ne compte plus une redirection vers `/dev/null` comme un fichier écrit. Rien d'autre ne change dans la garde. Le bloc du nettoyage final passe alors.
   - `docs-agents/pieges.md` donne la commande qui remplace les deux blocs restants. La garde l'accepte, et elle a été jouée le 2026-12-30 :

     ```bash
     mkdir -p graphify-out && uv tool run --from graphifyy python -c "import os, sys; open('graphify-out/.graphify_python', 'w', encoding='utf-8').write(sys.executable); open('graphify-out/.graphify_root', 'w', encoding='utf-8').write(os.getcwd())"
     ```
10. **Les actions**, dans les trois gabarits et dans les trois workflows de `skills`, épinglées à deux versions qui tournent sous Node.js 24. Les empreintes ont été lues le 2026-12-30 dans les dépôts `actions/checkout` et `actions/setup-node`, par `git ls-remote --tags` et le `action.yml` de chaque étiquette :
    - `actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1` ;
    - `actions/setup-node@249970729cb0ef3589644e2896645e5dc5ba9c38 # v6.5.0`.

    Seules les lignes `uses:` changent. Dans `publier-paquet.yml`, `setup-node` écrit les mêmes lignes de registre et de jeton ; il n'écrit plus `always-auth`, que ce workflow n'utilise pas.
11. **La version** : le correctif suivant de `main`, avec sa note. Un projet déjà posé reprend les gabarits de sa CI, `scripts/agent/regles.mjs`, `docs/agents/pieges.md` et les trois bancs.

## Tests attendus

| Comportement | Preuve |
| --- | --- |
| Sous chaque CI, la commande de l'étape `test:db`, lue dans le fichier posé et jouée avec un faux `pnpm` : sans `apps/api/`, la phrase, la sortie 0 et aucun appel à `pnpm` ; avec `apps/api/`, un appel qui porte `--fail-if-no-match` ; `pnpm` en échec, l'étape en échec | `scripts/socle-pose-passe-son-gate.test.mjs`, test neuf |
| Le `ci.yml` et le `config.yml` posés passent `check:actions` ou `check:circleci`, et `check:ci` | les bancs actuels de ces contrôles ; `scripts/depot.test.mjs`, ses deux assertions sur la commande mises à jour |
| `changer-de-ci` lit les deux formes de la commande, dans les deux sens | `skills/chaine/socle-chaine-de-production/scripts/changer-de-ci.test.mjs`, test neuf |
| Chaque en-tête de commit imposé par l'étape 4 a 120 caractères au plus | `scripts/pose-du-socle-textes.test.mjs`, test neuf |
| L'étape 4 nomme la branche, son départ d'`origin/develop`, le push de cette branche et la PR en brouillon vers `develop` ; elle interdit le push direct dans `develop`, et aucune de ses commandes n'en fait un | même fichier, test neuf |
| L'étape 4 dit que la description annonce l'absence de revue, que `pr-titre` reste rouge sans bloquer ; elle donne dans cet ordre les gestes de l'administrateur : sortir du brouillon, attendre les contrôles exigés verts sur ce sommet, fusionner ; elle dit qu'un vert de brouillon ne suffit pas, et que la session ne sort pas la PR du brouillon ni ne la fusionne | même fichier, test neuf |
| L'étape 3 nomme chaque script de `settings-hooks.json`, lu dans le fragment, `garde-documentation`, les hooks de graphify et `pnpm check:settings` vert, sans aucun compte | même fichier, test neuf |
| La commande de recherche, lue dans l'étape 3 et jouée sur la chaîne posée, ne rend rien ; un repère ajouté à `docs/agents/chaine-admin.md` est trouvé | `scripts/socle-pose-passe-son-gate.test.mjs`, test neuf |
| L'étape 3 lie le Relecteur à `active` ; l'étape 2, point 2, attache « ni Relecteur ni session de relecture » à `suspendue` ; l'étape 2 et le `$comment` donnent au gabarit la valeur que porte sa clé `relecture.mode`, et le `$comment` dit que `active` est la valeur lue sans la sous-clé | `scripts/pose-du-socle-textes.test.mjs`, test neuf |
| L'en-tête de chacun des deux gabarits de CI dit que le dépôt ne porte que cette CI et que `changer-de-ci` la remplace par l'autre ; aucun ne dit être posé avec l'autre | même fichier, même test |
| Aucun banc posé ne porte de titre que `titresEtiquetes` lit ; une règle fictive `RULE_ALL_SOC-1`, ajoutée au projet posé, n'est pas « prouvée » | `scripts/socle-pose-passe-son-gate.test.mjs`, test neuf |
| Une redirection vers `/dev/null`, puis un programme que la garde ne peut pas lire : accepté. Deux formes, que la garde actuelle refuse : `rm x 2>/dev/null; $(cat p.txt) s.py`, et la même avec `$P`, que la commande n'affecte pas. Un programme donné par une variable affectée deux fois, ou par une substitution, reste refusé, au motif des hooks git. Les refus de `ECRIT_PUIS_EXECUTE` restent des refus. La commande de `pieges.md` : acceptée | `skills/chaine/socle-chaine-de-production/references/agent/regles.test.mjs`, test neuf et ses tests actuels |
| Les trois gabarits et les trois workflows de `skills` portent les deux empreintes du point 10, et aucune v4 de ces deux actions | `scripts/depot.test.mjs`, test neuf ; son test actuel sur les empreintes communes aux gabarits et à la CI de `skills` |
| `publier-paquet.yml` publie encore | `scripts/publier-paquet.test.mjs` pour sa forme ; la publication elle-même sans test : lue sur un essai à blanc du workflow, puis sur la première version publiée |
| L'avertissement Node.js 20 a disparu | sans test : seul un run réel l'écrit ; lu sur la première CI du dépôt d'essai après sa repose |
| La note nomme les fichiers qu'un projet déjà posé reprend, ceux du point 11 | `scripts/pose-du-socle-textes.test.mjs`, test neuf |
| La première note est celle de la version de `plugin.json` | `scripts/depot.test.mjs`, ses tests actuels |
| La version monte | sans test : aucun contrôle du dépôt ne la compare à celle de `main` ; lue sur le diff de la PR |
| La conduite d'une session qui suit ces textes | sans test : aucun banc ne joue une session |

## Hors périmètre

- La question `test-db` du formulaire dans un projet sans API : `Q-2` de la spec.
- La durée de `check:bancs` : traitée à part.
- Les citations de `apps/api/CLAUDE.md` dans `criteres-revue.md` : l'étape 3 les fait déjà geler.

## Comments
