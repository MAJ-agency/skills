# Le capitaine d'un dépôt sans la chaîne et l'architecte joignent GitHub par `gh api` en REST, sans les outils GitHub MCP (correctif)

Status: ready-for-agent
Type: task
Modèle: sonnet — une procédure écrite à reprendre appel par appel, ses bancs à remplacer par leurs équivalents (jamais assouplis), deux paragraphes de l'architecte ; les décisions sont prises ici.
Blocked by: —
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/architecte/references/lancement.md` (« Le capitaine d'un dépôt » : le paragraphe l. 56 et la procédure l. 59), `skills/chaine/architecte/SKILL.md` (§ 1, l. 33 ; § 7, l. 110-111), `skills/chaine/architecte/references/CONTENU.md` (l. 3, 5), `scripts/depot.test.mjs` (l. 722-746, 759, 763-764, 905-912, 940, 1530-1544), `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`, `graphify-out/`

Programme : « définitions d'agents », suite décidée par le produit le 2026-12-02 (« moi je veux bien faire la correction »). Spec : [`../definitions-d-agents.spec.md`](../definitions-d-agents.spec.md) ; ce ticket n'en change aucune décision. Suites : tickets [4](4-lectures-paginees-page-par-page.issue.md) (pagination des scripts) et [5](5-textes-poses-sans-github-mcp.issue.md) (les autres textes, posés dans les projets). Part de `main` (9.4.0).

## Le besoin

1. **Aucun outil GitHub MCP dans les sessions cloud du compte.** `ToolSearch « github »` ne rend aucun outil `mcp__github__*`, sur `skills` comme sur un projet passé sur CircleCI (compte rendu d'un capitaine de ce projet, 2026-12-02).
2. **`gh api` en REST fonctionne ; GraphQL est refusé** (HTTP 403, « GitHub GraphQL is not available from Claude Code sessions; use the REST API »). `gh auth status` déclare pourtant le jeton invalide : il ne prouve rien.
3. **La procédure du capitaine d'un dépôt sans la chaîne exige les outils MCP** (`lancement.md` l. 56 : « une session cloud n'a pas `gh` » ; l. 59 : « Tu lis et tu écris GitHub par les seuls outils GitHub MCP »), et `depot.test.mjs` l. 908-910 interdit `gh` dans cette procédure. Le 2026-11-30, un capitaine lancé ainsi a été archivé faute d'outils ; un autre, dont le prompt faisait correspondre chaque outil à son appel `gh api`, a fusionné les PR #216 et #190.
4. **Le mode « Auto » a refusé une fois la fusion par `gh api`** (2026-12-02, un capitaine de `skills` arrêté sur « autoriser les appels gh api -X PUT repos/MAJ-agency/skills/pulls/*/merge »), alors que `.claude/settings.json` de `skills` (l. 48) porte `Bash(gh api:*)` et que le même appel a réussi le 2026-11-30. Constaté, sans cause établie.

## Ce qui est à faire

1. **La procédure** (`lancement.md` l. 59). Elle dit « par le seul `gh api` en REST », sans nommer les voies interdites (son banc les refuse, point 4). Chaque outil nommé aujourd'hui est remplacé par son appel, dans la même phrase :
   - `list_pull_requests` → `gh api "repos/<dépôt>/pulls?state=open&base=<branche par défaut>&per_page=100&page=N"` ;
   - `pull_request_read` `get` → `gh api repos/<dépôt>/pulls/<n>` (`draft`, `base.ref`, `head.sha`, `head.repo.full_name`, `mergeable_state`, `labels`) ;
   - `get_comments` → `gh api "repos/<dépôt>/issues/<n>/comments?per_page=100&page=N"` ;
   - `add_issue_comment` → `gh api repos/<dépôt>/issues/<n>/comments -f body=<corps>` ;
   - `issue_write` (retrait du label) → `gh api -X DELETE "repos/<dépôt>/issues/<n>/labels/%C3%A0-fusionner"` ;
   - `get_check_runs` → `gh api "repos/<dépôt>/commits/<P>/check-runs?per_page=100&page=N"` (une page est un objet : sa longueur est celle de `.check_runs`) ; `get_status` → `gh api repos/<dépôt>/commits/<P>/status` ;
   - `merge_pull_request` → `gh api -X PUT repos/<dépôt>/pulls/<n>/merge -f sha=<P> -f merge_method=squash`, jamais `rebase`.
   Pagination : `per_page=100&page=N` jusqu'à une page de moins de cent éléments. `--jq` est admis pour extraire un champ. Le fait 4 y entre : si le mode « Auto » refuse un appel, le capitaine écrit la commande refusée et le message dans son compte rendu et à l'architecte, et ne cherche aucune autre voie. Aucune règle de fusion ne change (forme de l'ordre, pied de page admis, renvois, plafonds, verdicts, contrôles).
2. **Le paragraphe qui précède** (l. 56). Il perd « Le capitaine sans chaîne agit par les outils GitHub MCP » (remplacé par « agit par `gh api` en REST »), « une session cloud n'a pas `gh` » et « ces outils ne lisent pas la timeline ». Nouvelle raison du commentaire au sommet : il lie le label au sommet relu, et c'est la règle de ce dépôt ; la procédure ne lit pas la timeline. `CONTENU.md` l. 3 (« et sur `gh api` en REST ») et l. 5 (« la file relue par `gh api` en REST ») disent la même voie. La procédure ne vaut que pour un dépôt sans les gardes du socle : dans un dépôt qui les a, `RAISON_GH_ECRIT` (`regles.mjs` l. 2855) refuse la fusion par `gh api`, et c'est le capitaine du skill `fusionner` qui fusionne.
3. **L'architecte.** `SKILL.md` § 1, l. 33 : la ligne « l'outil GitHub MCP » devient « `gh api` en REST », vérifié par une lecture REST (`gh api repos/<dépôt> --jq .full_name`), jamais par `gh auth status`. § 7, l. 110-111 : `pull_request_read` `get` devient `gh api repos/<dépôt>/pulls/<n>` (`head.sha`, `head.repo.full_name`).
4. **Les bancs** (`depot.test.mjs`), remplacés par leurs équivalents, jamais assouplis :
   - titre l. 908, motif l. 910 : la procédure contient `gh api` et ne correspond pas à `/gh pr|gh issue|graphql|--paginate|timeline|isCrossRepository|mergeStateStatus/i`. `\bjq\b` sort du motif parce que `--jq` est admis (point 1), et pour cette seule raison. Le titre et les messages (l. 759, 940) le disent ;
   - l. 727 : la phrase de la fusion devient `` `gh api -X PUT repos/<dépôt>/pulls/<n>/merge -f sha=<P> -f merge_method=squash`, jamais `rebase` `` (ou la phrase exacte écrite au point 1) ;
   - l. 738 et 744 : `get_check_runs` et `get_comments` deviennent leurs appels du point 1, `page=N` compris ;
   - un cas de plus : la procédure contient `per_page=100&page=N` ;
   - l. 1530-1544 : le refus de `update_pull_request_branch` et `get_commit` gagne leurs formes REST, `update-branch` et `repos/<dépôt>/commits/<P>` sans `/check-runs` ni `/status`.
5. **Preuve** : `pnpm test` vert (dont `node --test scripts/depot.test.mjs`), `graphify update .`, et `git grep -n "GitHub MCP\|mcp__github\|pull_request_read" -- skills/chaine/architecte/` vide.
6. **Version** : le correctif suivant de `main` au moment de livrer, avec sa note ; « Ce qu'un projet fait pour en profiter » : rien, le texte est lu dans le plugin.

## Hors périmètre

- Les scripts et leur pagination : ticket 4.
- Les autres textes qui nomment l'outil MCP, dont ceux posés dans les projets : ticket 5.
- La garde des écritures par `gh` : `ecritParGh` de `regles.mjs` (constantes l. 2893-2896, fonction dès l. 2907) refuse déjà `gh api` vers `pulls/<n>/merge` et `git/refs`, testé par `regles.test.mjs` ; `garde-github.mjs` ne garde que les outils MCP. Rien à changer.
- L'autorisation des appels par le mode « Auto ».

## Comments
