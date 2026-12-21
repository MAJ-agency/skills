# Les textes et messages de la chaîne donnent `gh api` en REST en premier

Status: Fait — PR #335
Type: task
Modèle: sonnet — une liste fermée de fichiers à reprendre, des équivalents REST écrits ici, les bancs qui épinglent ces textes ; les décisions sont prises ici.
Blocked by: aucun (3 et 4 fusionnés)
Dépendances: aucune nouvelle
Fichiers chauds : les fichiers du point 1, et les bancs qui épinglent leurs textes : `skills/chaine/sujet/scripts/sujet.test.mjs`, `skills/chaine/tickets/references/scripts/docs/ticket-libre.test.mjs`, `skills/chaine/tickets/references/scripts/docs/avancement.test.mjs`, `skills/monorepo/socle-monorepo/references/scripts/docs/next-id.test.mjs`, `scripts/bascule.test.mjs`, `scripts/depot.test.mjs` ; `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`, `graphify-out/`

Programme : « définitions d'agents », suite du 2026-12-02 (ticket [3](3-github-par-gh-api.issue.md)). Part de `main`.

## Le besoin

Les sessions cloud du compte n'ont aucun outil GitHub MCP ; `gh api` en REST fonctionne, GraphQL est refusé (ticket 3, faits 1 et 2). Des textes de la chaîne, dont des fichiers posés dans les projets (le fragment `CLAUDE.md` de la fusion, la méthode de la chaîne, le suivi des tickets), donnent encore l'outil MCP comme voie, et des messages de scripts le nomment.

## Ce qui est à faire

1. **La liste fermée.** Chaque mention trouvée par `git grep -n "GitHub MCP\|mcp__github\|pull_request_read\|update_pull_request\|issue_write\|add_issue_comment\|merge_pull_request\|list_pull_requests\|create_pull_request\|search_pull_requests\|get_files\|actions_list\|actions_run_trigger" -- skills/` dans les fichiers ci-dessous se reprend : `gh api` en REST en premier, l'outil MCP en seconde voie s'il est chargé. Les numéros de ligne ne sont pas donnés : le `git grep` sur la branche fait foi.
   - Skills : `chantier/SKILL.md` (la PR de cadrage, et la relance du dernier run CI), `chantier/references/CONTENU.md`, `chantier/references/regime-7.md` ; `revue-adversariale/SKILL.md` ; `sujet/SKILL.md` ; `tickets/SKILL.md` ; `relecture/SKILL.md`, `relecture/references/cas-limites.md` ; `revue-de-ticket/SKILL.md`, `revue-de-ticket/references/prompt-documentation.md` ; `fusionner/SKILL.md` (le retrait de `fusion-bloquée`), `fusionner/references/CONTENU.md`, `fusionner/scripts/demande.mjs`.
   - Posés dans les projets : `socle-chaine-de-production/references/fragments/claude-md-fusion.md` ; `socle-chaine-de-production/references/labels.sh` ; `tickets/references/agents/issue-tracker.md` ; `tickets/references/scripts/docs/avancement.mjs` ; `tickets/references/scripts/docs/ticket-libre.mjs` ; `socle-monorepo/references/scripts/docs/next-id.mjs`.
   - Messages de `sujet/scripts/sujet.sh` : le reciblage d'une PR de specs et l'ouverture de la PR de livraison.
   - `socle-chaine-de-production/references/agent/regles.mjs` : le message du push refusé pendant `à-relire` (le retrait de l'étiquette s'écrit en REST d'abord) et `RAISON_GH_ECRIT`. Les règles ne changent pas. `RAISON_GH_ECRIT` n'a pas d'équivalent REST, puisque la règle refuse `pulls/<n>/update-branch` : il nomme d'abord « git merge puis un push ordinaire », puis `update_pull_request_branch`.
   - `chantier/SKILL.md`, relance du dernier run CI (`actions_list`, `actions_run_trigger`) : sous GitHub Actions, `gh api "repos/<dépôt>/actions/runs?head_sha=<sommet>&per_page=50"`, puis `gh api -X POST repos/<dépôt>/actions/runs/<id>/rerun` ; la phrase sur CircleCI de cette ligne ne change pas.

   **Hors périmètre, nommément.**
   - La sortie du brouillon et tout ce qui la décrit : elle suit P-79 (`docs/issues/circuit-des-brouillons/circuit-des-brouillons.spec.md`, B3 à B5), que ce ticket ne change pas. Sont donc exclus : `fusionner/SKILL.md` (« Les brouillons validés »), `fusionner/scripts/boucle.sh` et `circuit-des-brouillons.test.mjs`, `socle-chaine-de-production/references/admin.md` (la case de la sortie du brouillon), `references/adr/ADR_ALL_ARC-N-chaine-de-production.md`, et `references/docs-agents/chaine-de-production.md` § 5, étape 5, repli A-38 compris.
   - La garde des outils MCP, l'outil restant une seconde voie : `garde-github.mjs` et son banc, `garde-illisible.test.mjs`, les listes d'outils de `regles.mjs` (`OUTILS_GITHUB_*`) et `regles.test.mjs`, `settings-json-regles.mjs`, `settings-hooks.json`, `socle-chaine-de-production/SKILL.md` (étape des hooks) et `references/CONTENU.md`.
   - `architecte/` (ticket 3).

   Une mention trouvée par le `git grep` et absente de ces deux listes s'écrit sous `## Comments`, et se reprend de même si elle est de même nature.
2. **Les équivalents REST**, à écrire tels quels :
   - `search_pull_requests` → `gh api -X GET search/issues -f q='<termes> repo:<dépôt> is:pr is:open'` ;
   - `get_files` → `gh api "repos/<dépôt>/pulls/<n>/files?per_page=100&page=N"` ;
   - `list_pull_requests` (`head`) → `gh api "repos/<dépôt>/pulls?state=open&head=<propriétaire>:<branche>&per_page=100&page=N"` ; avec `base` → `…/pulls?state=open&base=<branche>&per_page=100&page=N` ; avec `state: "all"` → `state=all` ;
   - `create_pull_request` → `gh api repos/<dépôt>/pulls -f title=… -f head=… -f base=… -f body=… -F draft=true` ;
   - `update_pull_request` (`base`, titre, corps) → `gh api -X PATCH repos/<dépôt>/pulls/<n> -f base=…` ; (`state` fermé) → `-f state=closed` ;
   - `issue_write` (labels) → `gh api repos/<dépôt>/issues/<n>/labels -f "labels[]=<label>"`, retrait par `-X DELETE …/labels/<label encodé>` ;
   - `add_issue_comment` → `gh api repos/<dépôt>/issues/<n>/comments -f body=…`.

   Un message affiché **après un échec de `gh`** (`sujet.sh`, `ticket-libre.mjs`, `next-id.mjs`, `avancement.mjs`) ne redonne pas `gh api` en premier : il dit de rejouer l'appel REST nommé une fois, puis l'outil MCP s'il est chargé, sinon d'écrire l'échec à qui a lancé la session.
3. **Les bancs** qui épinglent ces textes (fichiers chauds) suivent par leurs équivalents, jamais assouplis.
4. **Preuve** : `pnpm test` vert, hors les tests rouges aussi sur `origin/main` dans le même conteneur, nommés dans la PR. Le corps de la PR range chaque ligne du `git grep` du point 1 dans une classe : « REST d'abord » (le bloc de texte, sur une ou plusieurs lignes, nomme `gh api` avant l'outil MCP), « message après échec » (point 2), « exclusion nommée », « banc », ou « sans équivalent REST » (`RAISON_GH_ECRIT`). Aucune ligne sans classe. Puis `graphify update .`.
5. **Version** : la mineure suivante de `main` au moment du push, avec sa note. « Ce qu'un projet fait pour en profiter » : reposer le fragment `CLAUDE.md` de la fusion, `issue-tracker.md`, `labels.sh`, et les scripts `avancement.mjs`, `ticket-libre.mjs` et `next-id.mjs`.

## Hors périmètre

- La procédure du capitaine sans chaîne et l'architecte : ticket 3. La pagination : ticket 4. La sortie du brouillon : P-79.

## Comments

- 2026-12-06 — Numéros de ligne revus par l'architecte sur `main` 9.23.0 ; trois mentions ajoutées à la liste (`chantier/references/regime-7.md`, `fusionner/SKILL.md`, `fusionner/scripts/pre-controle.sh`), `regles.mjs` l. 293 aussi. La PR #227, première réalisation de ce ticket (9.6.0), est fermée sans fusion : sa base est loin de `main`, et presque aucune de ses lignes n'y est. Sa liste de fichiers et ses équivalents REST restent ceux de ce ticket.
- 2026-12-06 — Relu par un agent neuf ; corrigé : grep élargi (`create_pull_request`, `search_pull_requests`, `get_files`, `actions_list`, `actions_run_trigger`), `chantier/SKILL.md` l. 85, `ticket-libre.mjs` l. 130 parmi les messages après échec, `list_pull_requests` par `base` et `state=all`, `RAISON_GH_ECRIT` sans équivalent REST, preuve par classement des lignes, bancs désignés.
- 2026-12-18 — Réécrit par l'architecte sur `main` 9.57.0, sur décision du produit du même jour. Le point 3 d'avant (la sortie du brouillon par le repli A-38) est retiré : P-79 l'a remplacé, la session ne sort plus sa PR du brouillon. Les mentions de la sortie du brouillon passent en exclusions nommées ; `fusionner/scripts/pre-controle.sh` n'a plus de mention. Les numéros de ligne sont retirés : le `git grep` fait foi.
- 2026-12-18 — Fait, PR #335, version 9.59.0. Mention trouvée hors des deux listes, laissée en place : `references/docs-agents/chaine-de-production.md`, § 5, étape 5, qui donne `issue_write` pour poser `à-relire`. Elle est dans l'exclusion nommée de ce ticket (§ 5, étape 5), et elle suit P-79 ; elle reste à reprendre avec la sortie du brouillon. `scripts/depot.test.mjs`, `scripts/bascule.test.mjs` et `scripts/relecture.test.mjs` épinglaient aussi des textes repris : ils suivent par leurs équivalents. Six tests rouges, les mêmes sur `origin/main` dans le conteneur, nommés dans la PR.
