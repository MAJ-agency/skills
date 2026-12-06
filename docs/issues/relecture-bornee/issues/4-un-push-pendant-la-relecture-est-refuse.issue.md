# Un push vers une PR qui porte `à-relire` est refusé par la garde des commandes

Status: prêt pour agent
Type: task
Modèle: opus — une garde d'agent qui gagne son premier appel réseau sur un `git push`, son délai, et une troisième issue en plus de « passe » et « refusé » : l'avertissement qui laisse passer quand la lecture échoue (A-7), à faire traverser `decisionDuLecteur`, l'union avec `LECTURE_7_9` et le hook sans qu'aucun refus d'avant ne se perde.
Blocked by: aucun
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/socle-chaine-de-production/references/agent/regles.mjs` (`CHAINE` l. 24, `refusEdition` l. 47-56, les raisons de push l. 273-282, `lirePushs` l. 2039-2066, `destination` l. 2069-2072, `pushSansRefspec` l. 2134-2136, `decisionCommande` l. 2772-2786, `decisionDuLecteur` l. 2802-2844), `skills/chaine/socle-chaine-de-production/references/agent/garde-commandes.mjs` (l. 50-59, l. 104-114), `skills/chaine/socle-chaine-de-production/references/agent/regles.test.mjs`, `skills/chaine/socle-chaine-de-production/references/agent/garde-commandes.test.mjs` (`depot` l. 21-41, `lancer` l. 43-49), `skills/chaine/socle-chaine-de-production/references/docs-agents/chaine-de-production.md` (§ 5, étapes 5 et 6, l. 133 et l. 135), `skills/chaine/socle-chaine-de-production/references/CONTENU.md` (l. 13), `skills/chaine/socle-chaine-de-production/references/chaine.json` (`$comment` l. 2), `NOTES-DE-VERSION.md`, `.claude-plugin/plugin.json`

Spec : [`../relecture-bornee.spec.md`](../relecture-bornee.spec.md). Ce ticket n'en vient pas : il porte la décision du produit du 2026-12-06, prise après la livraison du ticket 3. Part de `main` (9.15.0).

## Le besoin

Dans un projet en régime 8, l'auteur d'une PR pousse parfois pendant qu'un tour de relecture tourne. Le verdict porte alors sur l'ancien sommet, et le tour est perdu. Mesure du troisième projet : 16 $ perdus sur une PR.

Décision du produit du 2026-12-06 : la garde des commandes d'agent refuse un `git push` vers la branche d'une PR qui porte l'étiquette `à-relire`. Le refus dit les trois cas :

1. attendre le verdict en gardant ses commits en local ; refusé, corriger et pousser le tout en une fois, puis redemander la relecture ;
2. validé, ne pas pousser : sinon la validation tombe et un tour de plus est nécessaire ;
3. un push qui ne peut pas attendre : retirer d'abord `à-relire`, pousser, puis redemander la relecture.

La consigne de l'auteur, `chaine-de-production.md` § 5, dit la même chose.

## Ce que le code établit

- **Où se décide un refus de `git push`.** `garde-commandes.mjs` lit `tool_input.command` (l. 105), puis appelle `decisionCommande(commande, { dependancesPrevues, brancheCourante, brancheParDefaut })` (l. 110) ; un refus sort en 2, la raison sur la sortie d'erreur (l. 111-113). Les règles sont des fonctions pures de `regles.mjs`. `decisionCommande` (l. 2772) mémorise chaque fonction du contexte (`uneFois`, l. 2778-2779 et l. 2789), joue `decisionDuLecteur`, puis l'union avec `LECTURE_7_9` (l. 2785). Les refus de push sont dans `decisionDuLecteur`, l. 2828-2836, dans cet ordre : sujet, nom illisible, branche gardée, force, `gh` en écriture, destination illisible. Les dépendances suivent (l. 2837-2843).
- **Comment la destination se lit.** `lirePushs` (l. 2039-2066) rend, pour chaque `git push` de la commande, ses `refspecs` (les positionnels après le remote), `tout`, `illisible` et `force`. `destination(refspec, brancheCourante)` (l. 2069-2072) rend la branche distante qu'écrit un refspec ; `HEAD` ou `@` rendent la branche courante. Un push sans refspec pousse la branche courante (`pushSansRefspec`, l. 2134). Une destination illisible (variable, substitution, motif, `--all`, `--mirror`, `:`) est déjà refusée par `pushIllisible` (l. 2117-2124), avec `RAISON_PUSH_ILLISIBLE` (l. 281-282) : « git push dont la destination ne se lit pas […] ».
- **La garde a déjà accès au réseau, par `git` seulement.** `garde-commandes.mjs` appelle `git` avec un délai de 10 s (l. 50) : `git ls-remote` pour les dépendances (l. 80) ; `brancheParDefaut` d'`entree.mjs` aussi (l. 41-52, jusqu'à deux appels). Elle n'appelle jamais `gh`. `garde-github.mjs`, oui : `refsDeLaPr` (l. 62-76) fait un seul `gh api repos/<owner>/<repo>/pulls/<n>` avec un délai de 10 s (l. 65-70) ; une réponse illisible rend `null`, et `decisionOutilGithub` refuse alors (`brancheGardee(undefined)` vaut vrai, `regles.mjs` l. 2873-2875 et l. 2917-2920).
- **La règle du dépôt pour ce qui ne se lit pas : la garde échoue fermée.** Une entrée illisible est refusée (`garde-commandes.mjs` l. 104-108), une destination illisible aussi (`regles.mjs` l. 281-282), une base ou une tête de PR illisible aussi (`garde-github.mjs`, ci-dessus). Ce ticket s'en écarte pour la lecture des étiquettes (D5, A-7).
- **Le délai du hook.** Le fragment `settings-hooks.json` donne 60 s à `garde-commandes` (l. 17-26), « la somme de leurs pires délais, chaque appel `git` ou `gh` plafonné à 10 s » (`CONTENU.md` l. 13). Sur un push vers une branche de ticket, la garde joue aujourd'hui `brancheCourante` (10 s) et `brancheParDefaut` (20 s). Un appel `git remote get-url` et un appel `gh` de plus portent le pire cas à 50 s.
- **Le coût d'un appel `gh api`.** Mesuré le 2026-12-06 depuis une session cloud, sur ce dépôt : `gh api 'repos/<owner>/<repo>/pulls?head=…&state=open'` répond en 334 à 371 ms (trois mesures). Dans cette session, `gh auth status` dit le jeton invalide, et l'appel REST répond quand même : le proxy de la session fournit l'accès. La chaîne appelle déjà GitHub en REST depuis le cloud, jamais en GraphQL (`fusionner/scripts/github.sh` l. 5-8).
- **Le régime.** Le régime 8 d'une PR se décide par la clé `relecture` du `.claude/chaine.json` de sa base et par sa date d'ouverture (`fusionner/scripts/revue-exigee.mjs`, `regimeDeLaPr`, l. 463-477). Les gardes d'agent le lisent plus simplement, dans l'arbre de travail : `regime8 = Object.hasOwn(CHAINE, 'relecture')` (`regles.mjs` l. 52, décision A-97 citée l. 73).
- **Quand une PR porte `à-relire`.** L'auteur la pose après son dernier push et sa demande (`chaine-de-production.md` l. 133). Le Relecteur la retire au verdict : `etiqueter` pose la nouvelle étiquette et retire les trois autres des quatre (`fusionner/scripts/decision-relecteur.mjs` l. 75 et l. 614) ; `à-fusionner` sur un verdict validé (l. 676), `à-reprendre` sur un refus (l. 704). Une PR validée ne porte donc plus `à-relire` : le cas 2 du message est une consigne, la garde ne le voit pas. Un push après validation change le contenu, et le Relecteur pose `à-reprendre` (l. 687).
- **Ce que la garde ne voit pas.** Les scripts du capitaine et `sujet.sh` poussent sans passer par elle : elle lit la commande tapée, pas le contenu d'un script (`CONTENU.md` l. 13, « les scripts du capitaine et `sujet.sh`, qu'il ne lit pas, gardent leurs appels »).

## Décisions

- **D1 — Où.** Un refus de plus dans `decisionDuLecteur`, après `pushIllisible` (l. 2836) et avant les dépendances (l. 2837). Raison : un refus sans réseau (force, sujet, branche gardée, destination illisible) passe toujours avant, et la garde n'appelle GitHub que pour un push qu'elle laisserait passer. `LECTURE_7_9` ne change pas : l'union ne fait qu'ajouter des refus.
- **D2 — Seul un projet en régime 8 est concerné.** Le nouveau refus ne joue que si `regime8` est vrai : un paramètre du contexte de `decisionCommande`, par défaut `Object.hasOwn(CHAINE, 'relecture')`, comme `refusEdition` (l. 52). En régime 7, la garde n'appelle jamais GitHub. La garde ne recalcule pas le régime de chaque PR : seule une PR du régime 8 porte `à-relire` (`labels.sh` l. 21, « Régime 8 : demande une relecture indépendante »).
- **D3 — Les branches visées.** Pour chaque `git push` de la commande : la destination de chaque refspec (`destination`), ou la branche courante sans refspec. Une suppression (`:feat/x`, `--delete feat/x`) compte aussi. Le remote nommé n'est pas lu : la garde interroge toujours le dépôt de `origin`. Une destination vide (branche courante illisible) vaut une lecture en échec (D5).
- **D4 — La source : un seul appel `gh api` REST par commande.** `garde-commandes.mjs` gagne `branchesARelire()`, passée dans le contexte :
  1. `git remote get-url origin`, découpé comme le fait `sujet.sh` (l. 1835-1846) : l'hôte retiré, `.git` final retiré, puis `<owner>/<repo>`, chacun de la forme de `nomGithub` de `garde-github.mjs` (l. 53). Le dépôt est passé en clair, jamais par `{owner}/{repo}`, que `gh` résoudrait sur `GH_REPO` ou sur un autre remote (`sujet.sh` l. 1866-1868).
  2. `execFileSync('gh', ['api', '--paginate', 'repos/<owner>/<repo>/pulls?state=open&per_page=100', '--jq', '.[] | {numero: .number, tete: .head.ref, depot: .head.repo.full_name, etiquettes: [.labels[].name]} | @json'], { cwd: RACINE, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 10_000 })`. Un seul processus, plafonné à 10 s, quel que soit le nombre de branches de la commande.
  3. Rend la liste des `{ numero, tete }` des PR ouvertes dont la tête est dans le dépôt `<owner>/<repo>` (une PR d'une fork de même nom de branche ne compte pas) et dont une étiquette, normalisée en NFC, vaut `à-relire` (comme `decision-relecteur.mjs` l. 576-577). Toute erreur, `gh` absent, délai dépassé, ligne qui ne se lit pas en JSON, ou URL de `origin` sans `<owner>/<repo>` : `null`.
  La fonction n'est appelée que par la règle de D1, une fois au plus (`uneFois`).
- **D5 — Une lecture en échec laisse passer le push, avec un avertissement** (décision A-7 de l'architecte, 2026-12-06). La garde écrit l'avertissement sur la sortie d'erreur, avec la cause et ce qu'il en coûte, puis sort en 0. C'est un écart assumé à la règle « la garde échoue fermée » (`garde-commandes.mjs` l. 104-108, `regles.mjs` l. 281-282, `garde-github.mjs` l. 62-76). Cette règle vaut pour les gardes de correction. Raison : cette garde protège le coût d'un tour, pas ce qu'un vert prouve. Un verdict porté sur un ancien sommet ne compte déjà pas, puisque le Relecteur et le capitaine lisent le sommet. Refuser tout push quand `gh` ne répond pas bloquerait toute livraison d'un projet, par exemple sur un poste local sans `gh` authentifié.
- **D6 — La raison et l'avertissement**, dans `regles.mjs`, à côté de `RAISON_PUSH_ILLISIBLE` :
  - `RAISON_PUSH_A_RELIRE`, une fonction de `(branche, numero)` : « git push vers `<branche>`, la tête de la PR #`<numero>`, qui porte `à-relire` : un tour de relecture est demandé ou en cours sur son sommet, et un push le rend caduc (le verdict porterait sur l'ancien sommet, le tour serait perdu). (1) Attendre le verdict en gardant ses commits en local ; refusé (`à-reprendre`), corriger, pousser le tout en une fois, puis redemander la relecture (`chaine-de-production.md` § 5, étape 6). (2) Validé (`à-fusionner`), ne pas pousser : un push fait tomber la validation et demande un tour de plus. (3) Un push qui ne peut pas attendre : retirer d'abord `à-relire` (`issue_write`, la liste entière des étiquettes), pousser, puis redemander la relecture au nouveau sommet (étape 5). »
  - `AVERTISSEMENT_A_RELIRE_ILLISIBLE` : « avertissement : git push en régime 8 laissé passer sans que la garde lise les étiquettes des PR de `origin` (`gh` absent ou refusé, délai de 10 s, réponse illisible, URL de `origin` sans `<owner>/<repo>`, branche courante illisible). Si la PR porte `à-relire`, ce push rend le tour en cours caduc : il faudra redemander la relecture au nouveau sommet (`chaine-de-production.md` § 5, étape 5). »
- **D7 — Le nom de l'étiquette** est une constante de `regles.mjs`, `ETIQUETTE_A_RELIRE = 'à-relire'`. La garde est copiée dans `scripts/agent/` et ne peut pas importer `scripts/chaine/decision-relecteur.mjs`. Un banc du plugin tient l'accord avec `labels.sh` (l. 21) et avec `ETIQUETTES` de `decision-relecteur.mjs` (l. 75).
- **D8 — Le délai du hook reste 60 s.** Pire cas d'un push : 10 + 20 + 10 + 10 = 50 s (D4 ajoute `git remote get-url` et `gh`). Le gate `settings-json` plafonne le délai à 60 s (`CONTENU.md` l. 13) : aucune marge pour un deuxième appel `gh`, d'où un seul appel par commande (D4).

## Ce qui est à faire

1. **`regles.mjs`.**
   1. `ETIQUETTE_A_RELIRE`, `RAISON_PUSH_A_RELIRE` et `AVERTISSEMENT_A_RELIRE_ILLISIBLE` (D6, D7), exportées, après `RAISON_PUSH_ILLISIBLE` (l. 281-282).
   2. `branchesPoussees(commande, brancheCourante)`, exportée, près de `pushSansRefspec` (l. 2134) : pour chaque élément de `pushs(commande)`, la destination de chaque refspec (`destination`), ou la branche courante si `refspecs` est vide ; chaque nom passé par `nomDeBranche` ; une destination vide ou que `nomDeBranche` ne lit pas donne `null` dans la liste.
   3. `decisionCommande` (l. 2772-2786) : `branchesARelire` rejoint la liste mémorisée (l. 2778), et le contexte gagne `regime8`, par défaut `Object.hasOwn(CHAINE, 'relecture')` ; les deux sont passés à `decisionDuLecteur`, et à sa relecture des textes que git lance (l. 2825).
   4. **Une troisième forme de retour.** Aujourd'hui, `decisionDuLecteur` et `decisionCommande` rendent `null` (passe) ou `{ decision: 'refuser', raison }`, et le hook refuse sur tout retour non nul (`garde-commandes.mjs` l. 111). Ils gagnent `{ decision: 'avertir', raison }` : la commande passe, la raison est un avertissement. Dans `decisionDuLecteur` (l. 2802), après la ligne de `pushIllisible` (l. 2836) : si `regime8` et `branchesPoussees(commande, courante)` n'est pas vide, lire `branchesARelire()` :
      - une branche poussée égale à la tête d'une PR rendue (`nomDeBranche` des deux côtés) rend `{ decision: 'refuser', raison: RAISON_PUSH_A_RELIRE(branche, numero) }` ;
      - `null`, ou un `null` dans les branches poussées, ne rend rien tout de suite : `decisionDuLecteur` garde `avertissement = { decision: 'avertir', raison: AVERTISSEMENT_A_RELIRE_ILLISIBLE }` et continue jusqu'aux dépendances. Un refus de dépendance (l. 2843) passe avant l'avertissement ; les deux `return null` (l. 2838 et l. 2842) rendent `avertissement ?? null`.
      - La relecture des textes que git lance (l. 2826) ne rend que sur un refus (`decision?.decision === 'refuser'`) ; un avertissement qu'elle rend est gardé de même.
      - `decisionCommande` (l. 2782) : un avertissement du lecteur n'arrête pas l'union. `LECTURE_7_9.decisionCommande` est jouée ; son refus passe avant, sinon l'avertissement est rendu.
      - Par défaut, `branchesARelire` rend `null`.
2. **`garde-commandes.mjs`.** La fonction `branchesARelire` (D4), après `brancheCourante` (l. 52-59), et son passage dans l'appel de la l. 110. Les l. 111-113 : `d?.decision === 'avertir'` écrit `d.raison` sur la sortie d'erreur et sort en 0 ; tout autre retour non nul refuse, sortie 2, comme aujourd'hui. Le chargement protégé de `regles.mjs` (l. 42) attend aussi `ETIQUETTE_A_RELIRE` (`string`). Le fichier s'écrit d'un seul coup (`chaine-de-production.md`, étape 4).
3. **`chaine-de-production.md` (gabarit), § 5.**
   - Étape 5 (l. 133), après « puis l'étiquette `à-relire`, par la liste entière des étiquettes (`issue_write`). » : « **Plus de push tant que la PR porte `à-relire`** : un push pendant un tour rend le verdict caduc, et le tour est perdu. Garder ses commits en local jusqu'au verdict. Refusé : corriger, pousser le tout en une fois, puis redemander la relecture (étape 6). Validé : ne pas pousser, la validation tomberait et un tour de plus serait nécessaire. Un push qui ne peut pas attendre : retirer d'abord `à-relire`, pousser, puis redemander la relecture au nouveau sommet. En régime 8, la garde (`garde-commandes`) refuse un `git push` vers la branche d'une PR qui porte `à-relire`. »
   - Étape 6 (l. 135), « Puis pousser, et redemander la relecture » devient « Puis pousser, en une fois, et redemander la relecture ».
4. **`CONTENU.md` (l. 13).** Après la phrase des destinations illisibles : en régime 8 (clé `relecture` de `.claude/chaine.json` dans l'arbre de travail), `garde-commandes` refuse un `git push` vers la tête d'une PR ouverte de `origin` qui porte `à-relire`, lue en un appel `gh api` REST plafonné à 10 s ; une lecture en échec laisse passer le push avec un avertissement sur la sortie d'erreur, écart assumé à l'échec fermé (A-7 : la garde protège le coût d'un tour, pas ce qu'un vert prouve). La phrase du délai (« 60 pour `garde-commandes` […] ») nomme cet appel dans la somme.
5. **`chaine.json` (gabarit), `$comment` (l. 2).** « dans l'arbre de travail par le hook d'édition et le gate `tickets` » devient « dans l'arbre de travail par le hook d'édition, la garde des commandes (push vers une PR `à-relire`) et le gate `tickets` ».
6. **Bancs.**
   - `regles.test.mjs`, un test neuf, rouge avant le changement (la commande passe), vert après. Contexte `{ regime8: true, brancheCourante: () => 'feat/spec-all-demo-1-01-travail', branchesARelire }`, avec `branchesARelire` qui compte ses appels :
     - refusés, la raison nomme la branche, le numéro et les trois cas : `git push`, `git push origin HEAD`, `git push -u origin feat/spec-all-demo-1-01-travail`, `git push origin HEAD:refs/heads/feat/spec-all-demo-1-01-travail`, `git push origin :feat/spec-all-demo-1-01-travail`, quand `branchesARelire` rend `[{ numero: 12, tete: 'feat/spec-all-demo-1-01-travail' }]` ;
     - passent : la même liste et `git push origin feat/autre` ; une liste vide et `git push` ;
     - `branchesARelire` rend `null` : `git push` rend `{ decision: 'avertir', raison: AVERTISSEMENT_A_RELIRE_ILLISIBLE }` ; la même lecture et `git push origin feat/x && npm install x` rend le refus de dépendance ; la même lecture et une commande que `LECTURE_7_9` refuse rend ce refus ;
     - `regime8: false` : `git push` passe, et `branchesARelire` n'est jamais appelée ;
     - jamais appelée non plus pour `git status`, `git commit -m x`, ni pour un push refusé avant elle (`git push -f origin feat/x` garde `RAISON_PUSH_FORCE`, `git push origin HEAD:sujet/demo` garde `RAISON_PUSH_SUJET`) ;
     - deux push dans la commande (`git push origin a && git push origin b`) : un seul appel ;
     - sans `regime8` dans le contexte, la copie posée seule de `regles.mjs` est en régime 7 : les tests existants ne changent pas.
   - `garde-commandes.test.mjs`, un test neuf sur le dépôt jouet (`depot`, `lancer`) : `outils/.claude/chaine.json` porte une clé `relecture` (`CHAINE` se lit à `../../.claude/chaine.json` de `scripts/agent/`, `regles.mjs` l. 24) ; `origin/HEAD` posé (`git remote set-head origin develop`), puis l'URL de `origin` récrite en `https://github.com/o/r` (le hook ne joint pas `origin` pour un push) ; un faux `gh` dans `bin`, comme `garde-github.test.mjs` (l. 20-28), qui écrit ses arguments dans un journal et rend des lignes JSON :
     - une PR de tête la branche courante avec `à-relire` : `git push` sort en 2, la raison sur la sortie d'erreur ; le journal porte `api --paginate repos/o/r/pulls?state=open&per_page=100` ;
     - la même tête depuis une fork (`depot: 'x/r'`), ou sans `à-relire` : sortie 0 ;
     - le faux `gh` qui sort en 1, ou absent de `bin` : sortie 0, et l'avertissement `AVERTISSEMENT_A_RELIRE_ILLISIBLE` sur la sortie d'erreur ;
     - sans clé `relecture` : sortie 0, et le journal n'existe pas.
   - Un banc de textes du plugin (dans `scripts/relecteur.test.mjs`, à côté de ses tests de `decision-relecteur.mjs`) : `ETIQUETTE_A_RELIRE` de `regles.mjs` égale le nom de la ligne de `labels.sh` qui commence par `à-relire|`, et figure dans `ETIQUETTES` de `decision-relecteur.mjs` ; le gabarit `chaine-de-production.md` porte la phrase « Plus de push tant que la PR porte `à-relire` ».
7. **Version.** Lire `.claude-plugin/plugin.json` sur `origin/main` juste avant de monter : la mineure suivante (9.16.0 si rien n'a été publié d'ici là), sa note en tête de `NOTES-DE-VERSION.md`.
   - « Ce qui change » : en régime 8, la garde des commandes refuse un `git push` vers la branche d'une PR qui porte `à-relire`, et le refus dit les trois cas ; la lecture des étiquettes, un appel `gh api` REST par push, plafonné à 10 s ; une lecture en échec laisse passer le push avec un avertissement (A-7) ; la consigne de l'auteur (§ 5, étape 5) le dit ; en régime 7, rien ne change.
   - « Ce qu'un projet fait pour en profiter » : reposer `garde-commandes.mjs` et `regles.mjs` ensemble, avec leurs bancs (tout `references/agent/*` → `scripts/agent/`, `socle-chaine-de-production`, étape 4), par une PR vers `develop` dont le ticket couvre `scripts/agent/**` par sa ligne `Sensibles:` (un chemin sensible du gabarit, `socle-chaine-de-production/SKILL.md` l. 23) ; puis jouer `node --test scripts/agent/*.test.mjs`, et vérifier depuis une session que `gh api 'repos/<owner>/<repo>/pulls?state=open&per_page=1'` répond. Facultatif : reposer l'étape 5 de `docs/agents/chaine-de-production.md`. Un projet qui ne repose pas garde la garde d'avant.

   Puis `graphify update .` si `graphify-out/` existe.

## Critères d'acceptation

| Critère | Preuve |
| --- | --- |
| En régime 8, un `git push` vers la tête d'une PR ouverte qui porte `à-relire` est refusé, sous toutes les formes de destination que la garde lit, et la raison dit les trois cas | `regles.mjs`, le test neuf de `regles.test.mjs` |
| Un push vers une autre branche, ou vers une PR sans `à-relire`, ou depuis une fork de même nom, passe | les deux tests neufs |
| Une lecture des étiquettes en échec laisse passer le push, sortie 0, avec l'avertissement sur la sortie d'erreur ; un refus de dépendance ou de `LECTURE_7_9` passe avant l'avertissement | les deux tests neufs (`null` ; faux `gh` en échec ou absent) |
| En régime 7, ou pour une commande sans push, la garde n'appelle jamais GitHub | les deux tests neufs (compteur ; journal absent) |
| Un push refusé sans réseau garde sa raison, et GitHub n'est pas appelé | le test neuf de `regles.test.mjs` (force, sujet) |
| Un seul appel `gh` par commande, plafonné à 10 s | le test neuf de `regles.test.mjs` (deux push) ; la lecture de `garde-commandes.mjs` |
| L'étiquette de la garde est celle de `labels.sh` et du Relecteur ; la consigne de l'auteur dit la règle | le banc de textes |
| Aucun autre refus ne change : les tests existants passent | `node --test skills/chaine/socle-chaine-de-production/references/agent/*.test.mjs` |
| `pnpm test` vert, aucun banc sauté ni assoupli | `pnpm test` |

## Vérification

`node --test skills/chaine/socle-chaine-de-production/references/agent/*.test.mjs`, puis `pnpm test`.

## Hors périmètre

- Arrêter un tour de relecture déjà lancé quand l'auteur retire `à-relire` (cas 3) : la session de relecture finit son tour sur l'ancien sommet.
- Un push entre la demande `À relire — sommet <sha> — …` et la pose de `à-relire` : l'étiquette n'est pas encore là, la garde ne le voit pas.
- Le régime exact de chaque PR (`regimeDeLaPr`) : la garde lit la clé `relecture` dans l'arbre de travail (D2).
- Les push faits par un script (`sujet.sh`, les scripts du capitaine), un client de l'API ou un outil GitHub par MCP (`push_files`, `create_or_update_file`) : la garde des commandes ne lit que la commande tapée. Étendre `garde-github` à ces outils est un autre ticket.
- Une PR dont la tête est sur une fork.

## Comments

- 2026-12-06 — Ticket ouvert sur la décision du produit du même jour (16 $ perdus sur une PR du troisième projet, un push pendant un tour). Décisions D1 à D4 et D6 à D8 établies par la lecture du code.
- 2026-12-06 — Décisions de l'architecte : A-7, une lecture des étiquettes en échec laisse passer le push avec un avertissement (D5) ; Q2, les outils GitHub par MCP restent hors de ce ticket (« Hors périmètre »). Le ticket passe « prêt pour agent ».
- 2026-12-06 — Point à vérifier par la session qui code : le dépôt n'a aucun hook `PreToolUse` qui sort en 0 avec un texte sur la sortie d'erreur. Le code ne dit donc pas si Claude Code montre ce texte à l'agent. La session le vérifie sur le hook posé et écrit le résultat dans sa PR. S'il ne le montre pas, elle le signale à l'architecte, sans changer la sortie 0 que fixe A-7.
