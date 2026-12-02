# Les sessions de la chaîne joignent GitHub par `gh api` en REST, sans les outils GitHub MCP, et les lectures paginent page par page (correctif)

Status: ready-for-agent
Type: task
Modèle: sonnet — des procédures écrites à reprendre sur `gh api`, une fonction de lecture à paginer elle-même, bancs à l'appui ; les décisions sont prises ici.
Blocked by: —
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/architecte/SKILL.md` (§ 1, la ligne « l'outil GitHub MCP »), `skills/chaine/architecte/references/lancement.md` (« Le capitaine d'un dépôt », procédure d'un dépôt sans la chaîne), `skills/chaine/fusionner/scripts/github.sh` (`lire_github`, l. 543-600, et l. 38), `skills/chaine/fusionner/scripts/boucle.sh`, `skills/chaine/fusionner/scripts/file.sh`, `skills/chaine/sujet/scripts/sujet.sh` (les `gh api --paginate`), leurs bancs (`faux-gh.mjs` et les `*.test.mjs` qui le servent), `skills/chaine/relecture/SKILL.md` (l. 157), `skills/chaine/tickets/SKILL.md` (l. 85), `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`, `graphify-out/`

Programme : « définitions d'agents », suite décidée par le produit le 2026-12-02 (« moi je veux bien faire la correction »). Spec : [`../definitions-d-agents.spec.md`](../definitions-d-agents.spec.md) ; ce ticket n'en change aucune décision. Part de `main` (9.4.0).

## Le besoin

Faits relevés du 2026-11-30 au 2026-12-02 :

1. **Aucun outil GitHub MCP dans les sessions cloud du compte.** `ToolSearch « github »` ne rend aucun outil `mcp__github__*`, sur le dépôt `skills` comme sur un projet passé sur CircleCI (compte rendu d'un capitaine de ce projet, 2026-12-02).
2. **`gh api` en REST fonctionne ; GraphQL est refusé** (HTTP 403, « GitHub GraphQL is not available from Claude Code sessions; use the REST API »). `gh auth status` déclare pourtant le jeton invalide : il ne prouve rien, l'accès passe par le proxy de la session.
3. **Un capitaine lancé selon `lancement.md` ne peut rien faire.** La procédure d'un dépôt sans la chaîne dit « Tu lis et tu écris GitHub par les seuls outils GitHub MCP » et « une session cloud n'a pas `gh` ». Le 2026-11-30, un capitaine lancé ainsi a été archivé faute d'outils ; un autre, dont le prompt portait une ligne « GitHub : » qui fait correspondre chaque outil à son appel `gh api`, a fusionné les PR #216 et #190.
4. **Les scripts de la chaîne passent déjà par `gh api` REST** (`github.sh` : « Tout passe par l'API REST (`gh api`), jamais par `gh pr` »). Mais ils lisent les listes par `gh api --paginate`, dont la documentation de l'environnement des sessions dit qu'il peut s'arrêter sans erreur après la première page : une file de plus de cent PR ou une PR de plus de cent commentaires serait lue en partie (le dernier ordre, le dernier renvoi manqués).
5. **Le mode « Auto » a refusé une fois la fusion par `gh api`** (2026-12-02 : un capitaine de `skills` s'est arrêté sur « autoriser les appels gh api -X PUT repos/MAJ-agency/skills/pulls/*/merge »), quand le même appel a réussi le 2026-11-30 pour un autre capitaine. Ce ticket ne règle pas cette autorisation (elle n'est pas dans le dépôt) ; il fait seulement dire au capitaine, quand l'appel est refusé, la commande refusée et le message, dans son compte rendu et à l'architecte, sans réessayer autrement.

## Ce qui est à faire

1. **`lancement.md`, procédure d'un dépôt sans la chaîne.** GitHub se lit et s'écrit par `gh api` en REST, et par lui seul (ni `gh pr`, ni `gh issue`, ni GraphQL). Chaque geste nommé par son appel : liste des PR ouvertes vers la branche par défaut (`pulls?state=open&base=…`), lecture d'une PR (`pulls/<n>` : `draft`, `base.ref`, `head.sha`, `head.repo.full_name`, `mergeable_state`, `labels`), commentaires (`issues/<n>/comments`), écriture d'un commentaire (`POST issues/<n>/comments`), retrait du label (`DELETE issues/<n>/labels/<label encodé>`), contrôles (`commits/<P>/check-runs` et `commits/<P>/status`), fusion (`PUT pulls/<n>/merge`, `sha` = P, `merge_method=squash`). Pagination explicite `per_page=100&page=N` jusqu'à une page de moins de cent éléments, jamais `--paginate`. Le paragraphe qui précède la procédure perd « une session cloud n'a pas `gh` » et dit la même voie. Le fait 5 y entre : appel refusé par le mode « Auto », compte rendu, aucune autre voie. Les règles de fusion ne changent pas (forme de l'ordre, renvois, plafonds, verdicts, contrôles).
2. **`architecte/SKILL.md` § 1.** La ligne « l'outil GitHub MCP » devient « `gh api` en REST » : on vérifie par une lecture REST du dépôt (par exemple `gh api repos/<propriétaire>/<dépôt> --jq .full_name`), jamais par `gh auth status`. Les autres mentions de l'outil GitHub MCP dans les skills (`relecture/SKILL.md` l. 157, `tickets/SKILL.md` l. 85, et celles qu'un `git grep "GitHub MCP"` trouve sous `skills/`) donnent `gh api` en premier et gardent l'outil MCP comme seconde voie s'il est chargé.
3. **La pagination des scripts.** D'abord la preuve : un essai réel, dans la session, d'une liste de plus de cent éléments lue par `gh api --paginate` et page par page (par exemple les PR fermées de `skills`), le résultat noté sous `## Comments`. Si les deux lectures rendent le même nombre, `--paginate` reste et le ticket le dit ; sinon, `lire_github` pagine elle-même (pages `page=1, 2, …` jusqu'à une page de moins de `per_page` éléments, une page illisible fait échouer toute la lecture comme aujourd'hui), et chaque `gh api --paginate` direct (`github.sh` l. 38, `sujet.sh` l. 1503, 1593, 1837-1838) passe par elle ou pagine de même. Bancs : `faux-gh.mjs` sert une liste sur plusieurs pages ; une lecture qui ne lirait que la première page rougit.
4. **Le hook `garde-github.mjs` ne change pas.** Un banc vérifie qu'il refuse l'écriture d'un sujet, de `develop` ou de `main` faite par `gh api` (fusion, push par l'API des références) comme par l'outil MCP ; s'il ne le fait pas, l'écart s'écrit sous `## Comments` et part à l'architecte, sans corriger le hook dans ce ticket.
5. **Version** : le correctif suivant de `main` au moment de livrer, avec sa note ; « Ce qu'un projet fait pour en profiter » : reposer les scripts de `fusionner` et de `sujet` si le point 3 les a changés, rien sinon.

## Hors périmètre

- La CI (CircleCI ou GitHub Actions) : programme « socles à jour ».
- L'autorisation des appels `gh api` par le mode « Auto » : un réglage hors du dépôt.
- Le `CLAUDE.md` d'un projet déjà posé : chaque projet reprend le fragment par sa propre PR.

## Comments
