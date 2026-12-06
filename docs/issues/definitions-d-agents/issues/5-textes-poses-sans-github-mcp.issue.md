# Les textes et messages de la chaîne donnent `gh api` en REST en premier, et la sortie du brouillon sans outil MCP passe par le repli A-38

Status: ready-for-agent
Type: task
Modèle: sonnet — une liste fermée de textes et de messages à reprendre, une règle déjà écrite (A-38) à citer, les bancs qui les épinglent ; les décisions sont prises ici.
Blocked by: aucun (3 et 4 fusionnés)
Dépendances: aucune nouvelle
Fichiers chauds (communs avec le ticket 3 de « socles CI CircleCI » : `chantier/SKILL.md`, `fusionner/SKILL.md`, `fusionner/references/CONTENU.md`, `plugin.json`, `NOTES-DE-VERSION.md` ; la PR fusionnée en second fusionne `main` dans sa branche et prend la version suivante) : la liste du point 1, et les bancs qui épinglent ces textes : `scripts/bascule.test.mjs` (l. 115, 171), `scripts/relecture.test.mjs` (l. 61), `scripts/depot.test.mjs` (l. 1050, 1055, 1531, 1535), `skills/chaine/sujet/scripts/sujet.test.mjs` (l. 889-890), `skills/chaine/tickets/references/scripts/docs/ticket-libre.test.mjs` (l. 15, 132-138), `skills/chaine/tickets/references/scripts/docs/avancement.test.mjs` (l. 111), `skills/monorepo/socle-monorepo/references/scripts/docs/next-id.test.mjs` (l. 212-219), `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`, `graphify-out/`

Programme : « définitions d'agents », suite du 2026-12-02 (ticket [3](3-github-par-gh-api.issue.md)). Part de `main`. Numéros de ligne relevés le 2026-12-06 sur `main` 9.23.0 ; une première réalisation, la PR #227, est fermée sans fusion, trop loin de `main` (voir `## Comments`).

## Le besoin

Les sessions cloud du compte n'ont aucun outil GitHub MCP ; `gh api` en REST fonctionne, GraphQL est refusé (ticket 3, faits 1 et 2). Des textes de la chaîne, dont des fichiers posés dans les projets (le `CLAUDE.md` d'un projet prescrit ainsi l'outil MCP en session cloud), donnent encore l'outil MCP comme voie, et des messages de scripts le nomment. Un geste n'a aucune voie en REST : **la sortie du brouillon** (`PATCH pulls/<n>` n'accepte pas `draft` ; seule la mutation GraphQL `markPullRequestReadyForReview` le fait).

## Ce qui est à faire

1. **La liste fermée**, chaque mention reprise : `gh api` en REST en premier, l'outil MCP en seconde voie s'il est chargé.
   - Skills : `chantier/SKILL.md` l. 44 et 68, `chantier/references/CONTENU.md` l. 3, `chantier/references/regime-7.md` l. 21 ; `revue-adversariale/SKILL.md` l. 62 ; `sujet/SKILL.md` l. 15 et 100 ; `tickets/SKILL.md` l. 64, 66 et 88 ; `relecture/SKILL.md` l. 44 (avec `relecture.test.mjs`), 151 et 176, `relecture/references/cas-limites.md` l. 50 ; `revue-de-ticket/SKILL.md` l. 40 et 58, `revue-de-ticket/references/prompt-documentation.md` l. 45 ; `fusionner/SKILL.md` l. 33 ; `fusionner/references/CONTENU.md` l. 83 ; `fusionner/scripts/demande.mjs` l. 8 ; `fusionner/scripts/pre-controle.sh` l. 60 (le motif « PR en brouillon » : la correction passe par le repli A-38 du point 3).
   - Posés dans les projets : `socle-chaine-de-production/references/fragments/claude-md-fusion.md` l. 7 ; `socle-chaine-de-production/references/docs-agents/chaine-de-production.md` l. 133-134 ; `socle-chaine-de-production/references/admin.md` l. 16 ; `socle-chaine-de-production/references/labels.sh` l. 7-8 ; `tickets/references/agents/issue-tracker.md` l. 23, 27 et 29 ; `tickets/references/scripts/docs/avancement.mjs` l. 18, 19 et 227 ; `tickets/references/scripts/docs/ticket-libre.mjs` l. 19, 130 et 138-142 ; `socle-monorepo/references/scripts/docs/next-id.mjs` l. 16 et 113.
   - Messages de `sujet/scripts/sujet.sh` : l. 49, 153, 600-601, 1469-1473.
   - `socle-chaine-de-production/references/agent/regles.mjs` l. 293 (message du push refusé pendant `à-relire` : le retrait de l'étiquette s'écrit en REST d'abord) et l. 2939-2940 (`RAISON_GH_ECRIT`) : les messages nomment la voie REST en premier ; les règles ne changent pas. `RAISON_GH_ECRIT` n'a pas d'équivalent REST, puisque la règle refuse `pulls/<n>/update-branch` : il nomme d'abord « git merge puis un push ordinaire », puis `update_pull_request_branch`.
   - `chantier/SKILL.md` l. 85 (`actions_list`, `actions_run_trigger`) : sous GitHub Actions, `gh api "repos/<dépôt>/actions/runs?head_sha=<sommet>&per_page=50"` puis `gh api -X POST repos/<dépôt>/actions/runs/<id>/rerun` ; la phrase sur CircleCI de cette ligne vient du ticket 3 de « socles CI CircleCI ».
   **Hors périmètre, nommément** (la garde des outils MCP reste légitime, l'outil restant une seconde voie) : `garde-github.mjs` l. 5-6 et son banc, `garde-illisible.test.mjs`, `regles.mjs` l. 2941-2956 et `regles.test.mjs`, `settings-json-regles.mjs` l. 16, `settings-hooks.json` l. 28, `socle-chaine-de-production/SKILL.md` l. 37 et `references/CONTENU.md` l. 17 ; `architecte/` (ticket 3).
   Une mention trouvée par `git grep -n "GitHub MCP\|mcp__github\|pull_request_read\|update_pull_request\|issue_write\|add_issue_comment\|merge_pull_request\|list_pull_requests\|create_pull_request\|search_pull_requests\|get_files\|actions_list\|actions_run_trigger" -- skills/` et absente de cette liste s'écrit sous `## Comments`, et se reprend de même si elle est de même nature.
2. **Les équivalents REST**, à écrire tels quels :
   - `search_pull_requests` → `gh api -X GET search/issues -f q='<termes> repo:<dépôt> is:pr is:open'` ;
   - `get_files` → `gh api "repos/<dépôt>/pulls/<n>/files?per_page=100&page=N"` ;
   - `list_pull_requests` (`head`) → `gh api "repos/<dépôt>/pulls?state=open&head=<propriétaire>:<branche>&per_page=100&page=N"` ; avec `base` → `…/pulls?state=open&base=<branche>&per_page=100&page=N` ; avec `state: "all"` → `state=all` ;
   - `create_pull_request` → `gh api repos/<dépôt>/pulls -f title=… -f head=… -f base=… -f body=… -F draft=true` ;
   - `update_pull_request` (`base`, titre, corps) → `gh api -X PATCH repos/<dépôt>/pulls/<n> -f base=…` ; (`state` fermé) → `-f state=closed` ;
   - `issue_write` (labels) → `gh api repos/<dépôt>/issues/<n>/labels -f "labels[]=<label>"`, retrait par `-X DELETE …/labels/<label encodé>` ;
   - `add_issue_comment` → `gh api repos/<dépôt>/issues/<n>/comments -f body=…`.
   Un message affiché **après un échec de `gh`** (`sujet.sh` l. 600, 1469 ; `ticket-libre.mjs` l. 130 et 138 ; `next-id.mjs` l. 113 ; `avancement.mjs` l. 227) ne redonne pas `gh api` en premier : il dit de rejouer l'appel REST nommé une fois, puis l'outil MCP s'il est chargé, sinon d'écrire l'échec à qui a lancé la session.
3. **La sortie du brouillon.** Partout où un texte la fait par `update_pull_request` `draft: false` : sans l'outil MCP, la session passe directement par le repli A-38 de `chaine-de-production.md` § 5, étape 5 (fermer la PR brouillon, rouvrir hors brouillon par `POST pulls` depuis la même branche, reprendre base, titre, corps et étiquettes, puis pousser). Les gestes (1) à (4) de `chaine-de-production.md` l. 134 s'écrivent en REST (`PATCH pulls/<n> -f state=closed`, `POST pulls`, `POST issues/<n>/labels`, `POST issues/<n>/comments`). L'essai d'`admin.md` l. 16 devient l'essai du repli (le compte ferme et rouvre une PR de test). La PR de cadrage d'un chantier (`chantier/SKILL.md` l. 44) rouverte ainsi change de numéro : le conducteur écrit le nouveau numéro dans la carte du chantier.
4. **Les bancs** qui épinglent ces textes (fichiers chauds) suivent par leurs équivalents, jamais assouplis.
5. **Preuve** : `pnpm test` vert, hors les tests rouges aussi sur `origin/main` dans le même conteneur, nommés dans la PR ; le corps de la PR range chaque ligne du `git grep` du point 1 dans une classe : « REST d'abord » (le bloc de texte, sur une ou plusieurs lignes, nomme `gh api` avant l'outil MCP), « message après échec » (point 2), « exclusion nommée », « banc », ou « sans équivalent REST » (`RAISON_GH_ECRIT`) ; aucune ligne sans classe ; `graphify update .`.
6. **Version** : la mineure suivante de `main` au moment du push, avec sa note ; « Ce qu'un projet fait pour en profiter » : reposer le fragment `CLAUDE.md` de la fusion, `chaine-de-production.md`, `issue-tracker.md`, `labels.sh`, les scripts `avancement.mjs`, `ticket-libre.mjs` et `next-id.mjs`.

## Hors périmètre

- La procédure du capitaine sans chaîne et l'architecte : ticket 3. La pagination : ticket 4.

## Comments

- 2026-12-06 — Numéros de ligne revus par l'architecte sur `main` 9.23.0 ; trois mentions ajoutées à la liste (`chantier/references/regime-7.md`, `fusionner/SKILL.md`, `fusionner/scripts/pre-controle.sh`), `regles.mjs` l. 293 aussi. La PR #227, première réalisation de ce ticket (9.6.0), est fermée sans fusion : sa base est loin de `main`, et presque aucune de ses lignes n'y est. Sa liste de fichiers et ses équivalents REST restent ceux de ce ticket.
- 2026-12-06 — Relu par un agent neuf ; corrigé : grep élargi (`create_pull_request`, `search_pull_requests`, `get_files`, `actions_list`, `actions_run_trigger`), `chantier/SKILL.md` l. 85, `ticket-libre.mjs` l. 130 parmi les messages après échec, `list_pull_requests` par `base` et `state=all`, `RAISON_GH_ECRIT` sans équivalent REST, preuve par classement des lignes, bancs désignés.
