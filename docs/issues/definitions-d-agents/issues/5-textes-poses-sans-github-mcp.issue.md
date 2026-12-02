# Les textes et messages de la chaîne donnent `gh api` en REST en premier, et la sortie du brouillon sans outil MCP passe par le repli A-38

Status: ready-for-agent
Type: task
Modèle: sonnet — une liste fermée de textes et de messages à reprendre, une règle déjà écrite (A-38) à citer, les bancs qui les épinglent ; les décisions sont prises ici.
Blocked by: 3, 4
Dépendances: aucune nouvelle
Fichiers chauds: la liste du point 1, et `scripts/bascule.test.mjs` (l. 171), `skills/chaine/sujet/scripts/sujet.test.mjs` (l. 723-730), `skills/chaine/tickets/references/scripts/docs/ticket-libre.test.mjs` (l. 11-15, 132-138), `avancement.test.mjs` (l. 111-132), `scripts/bascule.test.mjs` (l. 115, 171), `scripts/relecture.test.mjs` (l. 61, 508), `scripts/depot.test.mjs` (l. 1106, 1111), `skills/monorepo/socle-monorepo/references/scripts/docs/next-id.test.mjs` (l. 212-219), `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`, `graphify-out/`

Programme : « définitions d'agents », suite du 2026-12-02 (ticket [3](3-github-par-gh-api.issue.md)). Part de `main` après le ticket 3.

## Le besoin

Les sessions cloud du compte n'ont aucun outil GitHub MCP ; `gh api` en REST fonctionne, GraphQL est refusé (ticket 3, faits 1 et 2). Des textes de la chaîne, dont des fichiers posés dans les projets (le `CLAUDE.md` d'un projet prescrit ainsi l'outil MCP en session cloud), donnent encore l'outil MCP comme voie, et des messages de scripts le nomment. Un geste n'a aucune voie en REST : **la sortie du brouillon** (`PATCH pulls/<n>` n'accepte pas `draft` ; seule la mutation GraphQL `markPullRequestReadyForReview` le fait).

## Ce qui est à faire

1. **La liste fermée**, chaque mention reprise : `gh api` en REST en premier, l'outil MCP en seconde voie s'il est chargé.
   - Skills : `chantier/SKILL.md` l. 44 et 67, `chantier/references/CONTENU.md` l. 3 ; `revue-adversariale/SKILL.md` l. 62 ; `sujet/SKILL.md` l. 15 et 94 ; `tickets/SKILL.md` l. 62 et 64 ; `relecture/SKILL.md` l. 44 (avec `relecture.test.mjs` l. 508) ; `relecture/SKILL.md` l. 137 et 157, `relecture/references/cas-limites.md` l. 50 ; `revue-de-ticket/SKILL.md` l. 40 et 58, `revue-de-ticket/references/prompt-documentation.md` l. 45 ; `tickets/SKILL.md` l. 85 ; `fusionner/references/CONTENU.md` l. 71 ; `fusionner/scripts/demande.mjs` l. 8.
   - Posés dans les projets : `socle-chaine-de-production/references/fragments/claude-md-fusion.md` l. 7 ; `socle-chaine-de-production/references/docs-agents/chaine-de-production.md` l. 130-131 ; `socle-chaine-de-production/references/admin.md` l. 14 ; `socle-chaine-de-production/references/labels.sh` l. 7-8 ; `tickets/references/agents/issue-tracker.md` l. 23, 27 et 29 ; `tickets/references/scripts/docs/avancement.mjs` l. 18, 19 et 227 ; `tickets/references/scripts/docs/ticket-libre.mjs` l. 19, 130 et 137-142 ; `socle-monorepo/references/scripts/docs/next-id.mjs` l. 16 et 113.
   - Messages de `sujet/scripts/sujet.sh` : l. 43, 144, 591-592, 1442-1444, 1446.
   - `socle-chaine-de-production/references/agent/regles.mjs` l. 2855 (`RAISON_GH_ECRIT`) : le message nomme `gh api` en premier ; la règle ne change pas.
   **Hors périmètre, nommément** (la garde des outils MCP reste légitime, l'outil restant une seconde voie) : `garde-github.mjs` l. 5-6 et son banc, `garde-illisible.test.mjs`, `regles.mjs` l. 2860-2871 et `regles.test.mjs`, `settings-json-regles.mjs` l. 16, `settings-hooks.json` l. 28, `socle-chaine-de-production/SKILL.md` l. 35 et `references/CONTENU.md` l. 13 ; `architecte/` (ticket 3).
   Une mention trouvée par `git grep -n "GitHub MCP\|mcp__github\|pull_request_read\|update_pull_request\|issue_write\|add_issue_comment\|merge_pull_request\|list_pull_requests" -- skills/` et absente de cette liste s'écrit sous `## Comments`, et se reprend de même si elle est de même nature.
2. **Les équivalents REST**, à écrire tels quels :
   - `search_pull_requests` → `gh api -X GET search/issues -f q='<termes> repo:<dépôt> is:pr is:open'` ;
   - `get_files` → `gh api "repos/<dépôt>/pulls/<n>/files?per_page=100&page=N"` ;
   - `list_pull_requests` (`head`) → `gh api "repos/<dépôt>/pulls?state=open&head=<propriétaire>:<branche>&per_page=100&page=N"` ;
   - `create_pull_request` → `gh api repos/<dépôt>/pulls -f title=… -f head=… -f base=… -f body=… -F draft=true` ;
   - `update_pull_request` (`base`, titre, corps) → `gh api -X PATCH repos/<dépôt>/pulls/<n> -f base=…` ; (`state` fermé) → `-f state=closed` ;
   - `issue_write` (labels) → `gh api repos/<dépôt>/issues/<n>/labels -f "labels[]=<label>"`, retrait par `-X DELETE …/labels/<label encodé>` ;
   - `add_issue_comment` → `gh api repos/<dépôt>/issues/<n>/comments -f body=…`.
   Un message affiché **après un échec de `gh`** (`sujet.sh` l. 144, 591, 1442 ; `ticket-libre.mjs` l. 137 ; `next-id.mjs` l. 113 ; `avancement.mjs` l. 227) ne redonne pas `gh api` en premier : il dit de rejouer l'appel REST nommé une fois, puis l'outil MCP s'il est chargé, sinon d'écrire l'échec à qui a lancé la session.
3. **La sortie du brouillon.** Partout où un texte la fait par `update_pull_request` `draft: false` : sans l'outil MCP, la session passe directement par le repli A-38 de `chaine-de-production.md` § 5, étape 5 (fermer la PR brouillon, rouvrir hors brouillon par `POST pulls` depuis la même branche, reprendre base, titre, corps et étiquettes, puis pousser). Les gestes (1) à (4) de `chaine-de-production.md` l. 131 s'écrivent en REST (`PATCH pulls/<n> -f state=closed`, `POST pulls`, `POST issues/<n>/labels`, `POST issues/<n>/comments`). L'essai d'`admin.md` l. 14 devient l'essai du repli (le compte ferme et rouvre une PR de test). La PR de cadrage d'un chantier (`chantier/SKILL.md` l. 44) rouverte ainsi change de numéro : le conducteur écrit le nouveau numéro dans la carte du chantier.
4. **Les bancs** qui épinglent ces textes (fichiers chauds) suivent par leurs équivalents, jamais assouplis.
5. **Preuve** : `pnpm test` vert ; le `git grep` du point 1 ne rend que des lignes où l'outil MCP vient après `gh api`, et les exclusions nommées ; `graphify update .`.
6. **Version** : la mineure suivante de `main`, avec sa note ; « Ce qu'un projet fait pour en profiter » : reposer le fragment `CLAUDE.md` de la fusion, `chaine-de-production.md`, `issue-tracker.md`, `labels.sh`, les scripts `avancement.mjs`, `ticket-libre.mjs` et `next-id.mjs`.

## Hors périmètre

- La procédure du capitaine sans chaîne et l'architecte : ticket 3. La pagination : ticket 4.

## Comments
