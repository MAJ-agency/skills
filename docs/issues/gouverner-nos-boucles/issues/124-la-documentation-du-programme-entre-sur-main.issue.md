# La documentation du programme en cours entre sur `main`, sans session ni nom, et les cartes vivantes passent au libellé

Status: ready-for-agent
Type: tâche
Modèle: opus
Label: contre-revue
Blocked by: —
Dépendances: —
Fichiers chauds: `docs/issues/gouverner-nos-boucles/` en entier (gelé pendant la PR : l'architecte n'y écrit plus, décision 7) ; `docs/programmes/perimetre-fige.programme.md` et `docs/programmes/socles-a-jour.programme.md` (leurs architectes y écrivent sur leurs propres branches, décision 6) ; `scripts/` et `skills/` en lecture seule, sauf banc qui rougit (décision 9).

## Le besoin

La PR 1 du dépôt public (#209, ticket 111, plugin 9.3.0) a nettoyé ce que `main` portait. Deux choses en restent hors, par construction (`A-273`, `A-274`) :

1. **La documentation du programme en cours.** `docs/issues/gouverner-nos-boucles/` n'est à jour que sur la branche de documentation `claude/jolly-mayer-5c9pr2` : `main` en a 49 fichiers, la branche 1 146. Ce que la branche ajoute porte encore, en clair, des identifiants de session, le nom de la personne et ses initiales, les noms des dépôts clients, des sigles de clients et le mot du secteur.
2. **Les deux cartes vivantes de `docs/programmes/`.** `perimetre-fige.programme.md` (rouvert pendant la PR 1) et `socles-a-jour.programme.md` (en suivi) sont restées telles quelles (`NOTES-DE-VERSION.md`, note 9.3.0, « Cartes retirées ») : elles portent des identifiants de session, la ligne `Responsable:` au nom de la personne et le nom du dépôt client 3.

Le besoin : **la documentation du programme en cours est sur `main`, écrite par la règle d'`A-253` ; seules la dernière passation et ce qu'elle cite encore restent sous `passation/` ; les deux cartes vivantes nomment leurs sessions par leur libellé** (`P-67` (1), `A-275` (2)). Ce ticket est la PR 2 d'`A-273`. Le banc qui refusera le retour de ces valeurs est le ticket 125, écrit sur l'arbre que cette PR laisse.

### Le relevé

Fait le 2026-11-29 sur `origin/main` à `91b3505` (plugin 9.3.0) et sur la branche de documentation à `47f94c4`. Comptes en lignes / fichiers, par `git grep -i -c` sur la liste privée (décision 4), sans les valeurs.

| Catégorie | Dossier du programme, branche | Dossier du programme, `main` | `docs/programmes/` (`main`) |
| --- | --- | --- | --- |
| Identifiants de session réels | 480 / 20 (dont `map.md` 403, `preuve-suffisante.architecte.md` 35, `passation/` 31) | 0 | 30 / 2 |
| Nom, prénom ou initiales de la personne | 26 / 21 | 0 | 2 / 2 (`Responsable:`) |
| Noms des dépôts clients (1, 2 et 3) | 301 / 43 | 0 | 22 / 2 (dépôt client 3, sous sa forme longue et courte, et le programme qui porte son nom) |
| Mot du secteur | 13 / 6 | 0 | 0 |
| Sigles de clients (contexte d'identifiant ou chemin) | 16 / 6 | 0 | 0 |
| Trigrammes et numéros réels du premier projet (`SPEC_ALL_<TRI>-n`, `RULE_ALL_<TRI>-n`, trigrammes de la liste privée) | 172 / 23 | — | — |
| Coûts en dollars (**restent**) | 199 / 16 | 43 / 1 (`map.md`) | 3 / 1 |

Aucun nom de fichier du dossier ne porte une valeur privée ; aucun fichier n'est binaire. Les annexes comptent : des correctifs (`*.patch`) et des journaux de contre-relecture recopient d'anciens textes du plugin, avec leurs noms de projets. Les autres contextes d'identifiant que la branche porte, `DEMO` et `X`, sont fictifs.

## Décisions

Les décisions du produit et de l'architecte qui fondent le ticket : `P-63` (2) (l'historique reste tel quel), `P-67` (1) (une carte garde rôles, tickets, PR et coûts, aucun identifiant de session ; on retrouve les sessions par `list_sessions` et leurs étiquettes), `P-67` (5) (le mot du secteur retiré partout), `A-253` (la règle de remplacement), `A-272` (3) (les passations déjà lues sont retirées, la dernière et les annexes encore citées restent), `A-273` (trois PR, les lignes citées lues sur `origin/main` au moment de l'exécution), `A-274` (ce ticket est la PR 2), `A-275` (le libellé unique, la règle et les recherches plutôt qu'une liste), `A-276` (les trois questions de ce ticket : l'architecte B en vie, les passations citées gardées à part, la copie de la spec de la preuve suffisante hors du ticket ; et la branche neuve de l'architecte après la fusion). Les numéros ci-dessous sont provisoires, à reporter sur la carte par l'architecte.

**1. Ce que la session prend de `main` et de la branche, fichier par fichier.** Le point de départ est une branche neuve partie de `origin/main`. L'état de la branche de documentation est pris **au sommet du gel** (décision 7), noté `<gel>` dans ce ticket, et l'ancêtre commun est `<base>` (`git merge-base origin/main <gel>`, `5bf4f39` au relevé). Pour chaque fichier de `docs/issues/gouverner-nos-boucles/` :

| Cas | Nombre au relevé | Ce que la session prend |
| --- | --- | --- |
| Identique sur `main` et au gel | 18 | rien à faire |
| Changé sur `main` seul (nettoyé par la PR 1), inchangé sur la branche depuis `<base>` | 14 (dont les tickets 16 à 18, 22, 33, 39 à 45, `plafonds-gel-et-roles.spec.md` et la source datée du 2026-11-12) | la version de `main`, telle quelle |
| Changé sur la branche seule | 9 (tickets 1 à 5, 7 à 9 et 62) | la version du gel, puis la règle d'`A-253` |
| Changé des deux côtés | 8 (`map.md`, tickets 6, 10 à 14 et 34) | la fusion à trois `git merge-file <main> <base> <gel>` (le nettoyage de la PR 1 garde sa place), conflits résolus par le texte du gel, puis la règle d'`A-253` ; au relevé, 5 conflits dans `map.md`, aucun ailleurs |
| Ajouté par la branche | 1 097 | la version du gel, puis la règle d'`A-253` |

Aucun fichier de `main` n'est absent de la branche. La session rejoue ce tableau au gel (recherche 1 sous « Où ») ; les nombres changent, la règle non.

**2. La règle de remplacement est celle d'`A-253`, et la correspondance est celle de la PR 1.** Chaque occurrence se lit, le remplaçant dépend du rôle de la phrase, jamais un rechercher-remplacer aveugle. Une même valeur a le même remplaçant dans tout le dépôt : les dépôts clients deviennent « le premier projet », « le deuxième projet », « le troisième projet » et les sigles `NORD`, `SUD`, `EST`, **dans l'appariement que la PR 1 a déjà appliqué** (visible dans l'état de `main` de `map.md`, des tickets du dossier et de `docs/issues/perimetre-fige/`), que l'architecte redonne par message avec la liste privée. Le nom de la personne devient « le responsable du produit », « décision du produit » à la place de « décision de … ». Un titre de session qui nomme un dépôt client prend le remplaçant du dépôt, et une étiquette de lancement aussi. Une branche à initiales est décrite, jamais nommée (« la branche de documentation du 2026-11-27 »). Les trigrammes et numéros réels du premier projet deviennent « la spec du projet » (`<spec du projet>.<NN>` quand le numéro prouve un constat). Le nom du produit de lecture, ses numéros de spec et de règle et ses PR restent (`P-67` (2), `A-272` (2)). Les noms fictifs des jouets de test restent, de même que les contextes fictifs `DEMO` et `X` (la PR les liste, pour le relevé du ticket 125). Les coûts restent, à côté du rôle et du ticket.

**3. Un identifiant de session devient un libellé, toujours le même pour la même session.** Le libellé : `<rôle> <ticket, chantier ou programme> du <date>` (« fille 3 du 2026-11-29 », « architecte gouverner-nos-boucles du 2026-11-27 »), et `(2)`, `(3)`… pour une session qui en suit une autre du même libellé le même jour (`CONTEXT.md`, « Libellé de session »). Il vaut dans les cartes (`map.md`, `preuve-suffisante.architecte.md`), leurs fiches, `## Coût`, le journal, `## Passation`, et dans les passations, prompts de reprise compris (`A-275` (3)). Dans un constat d'un ticket ou d'une annexe (« Session `…` » sous `## Comments`, un rapport de contre-relecture), c'est le rôle, ou le libellé s'il éclaire le constat ; `<session>` dans une commande d'exemple ; jamais un identifiant abrégé. La date est celle que la carte donne au lancement de la session (son entrée de journal, sa ligne de fiche) ; une session sans date lisible prend celle de la première entrée de journal qui la nomme, et la PR liste ces cas. La session construit d'abord une table identifier → libellé pour tout le dossier, puis l'applique partout, afin qu'une ligne de `## Coût` et celles du journal gardent la même clé (`A-272` (1)). Cette table reste hors du dépôt. Les lignes que la PR 1 a déjà mises au libellé dans l'état de `main` (« session du ticket 1 du 2026-11-13 », « capitaine skills du 2026-11-13 (3) »…) gardent leur libellé, la décision 1 les ramène, et une ligne neuve de la même session prend le même.

**4. La liste privée.** La session la reçoit de l'architecte par message, jamais par un commit, une PR, un commentaire ou un fichier du dépôt. Elle porte, par catégorie : le nom de la personne, son prénom et ses initiales de branche ; le dépôt client 1, le dépôt client 2 et le **dépôt client 3**, chacun sous ses formes longue et courte, et le nom du programme qui porte le nom du troisième ; le mot du secteur, au singulier et au pluriel, accentué ou non, avec son adjectif et l'adjectif qui qualifie ces clients ; les sigles des clients ; les trigrammes réels du premier projet. Le dépôt client 3 a été trouvé par la PR 1 (#209) et réintroduit par #207 : il est dans la liste sous ses formes entières, **jamais sous un préfixe** (un préfixe de quatre lettres rend aussi des mots ordinaires du dépôt). Aucun texte, commit, PR ni commentaire de ce ticket ne recopie une valeur de la liste : la PR donne les comptes par catégorie, avant et après.

**5. `passation/` : la dernière passation et ce qu'elle cite encore restent, le reste part** (`A-272` (3), `A-276` (1) et (2)). Une passation reste si elle est la dernière d'un architecte du programme en vie (les deux le sont le 2026-11-29 : l'architecte A, le plugin ; l'architecte B, la partie Anchorpost), ou si une passation gardée envoie à la lire comme encore vraie ; une passation ainsi citée reste un fichier à part, jamais fondue dans la dernière (`A-276` (2) : moins de texte récrit, moins de risque de réintroduire un mot à retirer) ; une annexe reste si une passation gardée ou une carte la cite. Au relevé (`<gel>` = `47f94c4`) :

| Fichier | Sort | Raison |
| --- | --- | --- |
| `2026-11-27-reprise-architecte-plugin.md` | **gardé** | la dernière de l'architecte A ; `map.md` (fiche et `## Passation`) y renvoie |
| `2026-11-21-reprise-architecte-plugin.md` | **gardé** | la dernière y renvoie : « Restent vraies et à lire ensuite », sections « La méthode qui a payé » et « Règles de travail » |
| `2026-11-23-reprise-architecte-plugin.md` | **gardé** | la dernière y renvoie : sections « Ce qu'on a appris » et « Règles de travail (rappel) » |
| `2026-11-21-architecte-anchorpost.md` | **gardé** | la dernière de l'architecte B ; l'architecte B est en vie (`A-276` (1)) ; sa carte, `preuve-suffisante.architecte.md`, reste, et y renvoie |
| `2026-11-19-architecte-anchorpost.md`, `2026-11-19-consignes-conducteur.md` | **gardés** | la dernière de l'architecte B y renvoie : « dont les décisions et les intangibles valent toujours » |
| `2026-11-18-passation-architecte.md` | retiré | remplacée ; seul `map.md` la nomme, en texte (journal du 2026-11-18) |
| `2026-11-19-architecte-plugin.md` | retiré | remplacée par la reprise du 2026-11-19, elle-même remplacée |
| `2026-11-19-reprise-architecte-plugin.md` | retiré | remplacée par celle du 2026-11-21 |
| `annexe-chantier3-grilling.md`, `annexe-description-brouillon.md` | retirés | seule la passation du 2026-11-18, retirée, les cite |

Un retrait est un `git rm` : l'historique garde le fichier (`P-63` (2)). Chaque lien vers un fichier retiré devient du texte, sur le modèle de `D4` du ticket 111 (« passation du <date>, retirée de `main` le <date> ; dans l'historique »), jamais un lien mort. Au relevé, ces liens sont : `map.md` l. 11 (fiche, `Architecte:`, « Avant, pour la partie A »), l. 487 et 489 (`## Passation`), l. 946 (journal du 2026-11-18, le dossier et ses deux annexes), l. 1002 et 1014 (journal du 2026-11-19) ; `passation/2026-11-21-reprise-architecte-plugin.md` l. 3. La recherche 5 sous « Où » les retrouve au gel. Le `## Passation` de `map.md` envoie d'abord à la dernière passation, `2026-11-27-reprise-architecte-plugin.md`, et non plus à celle du 2026-11-23. La dernière passation nomme la branche de documentation à initiales : elle la décrit sans son nom (décision 2).

**6. Les cartes vivantes de `docs/programmes/` passent à la forme de `P-67` (1).** `perimetre-fige.programme.md` et `socles-a-jour.programme.md`, dans leur état sur `main` au moment de l'exécution : fiche (`Responsable:` → « le responsable du produit » ; `Architecte:`, `Capitaines:`, `Relecteurs:` au libellé), colonne « Session » de `## Coût`, journal et `## Passation` au libellé ; le dépôt client 3 et le programme qui porte son nom par leurs remplaçants de la PR 1 (« le troisième projet », « le programme du troisième projet », « l'architecte du troisième projet ») ; coûts, rôles, tickets et PR gardés. Ces deux programmes ont des lignes de journal non fusionnées sur leurs propres branches (au relevé : `claude/clever-babbage-p00ozi`, 34 commits d'avance, pour `perimetre-fige` ; `docs/socles-a-jour-suivi-2` et `docs/socles-a-jour-suivi-3`, pour `socles-a-jour`). Alors :

- **avant le lancement**, l'architecte du programme en cours trouve leurs architectes par `list_sessions` (étiquette `programme:<nom>`, ou leur titre) et leur écrit par `send_message` : leur carte se récrit dans la PR 2 ; d'ici sa fusion, ils n'envoient aucune PR qui touche leur carte à la fusion ; ils écrivent dès maintenant leurs lignes neuves au libellé (règle de 9.3.0) ;
- **la session de ce ticket** liste dans sa PR les branches qui touchent ces deux cartes au moment de son lancement (recherche 6), sans les fusionner ; si une PR de l'une d'elles entre dans `main` avant la PR 2, la session fusionne `main` dans sa branche et récrit les lignes neuves ;
- **après la fusion**, l'architecte leur écrit à nouveau : ils remettent leurs branches sur `main` **par une fusion de `main` dans leur branche**, jamais un rebase (un rebase d'une branche poussée demande un push forcé, que les hooks d'agent refusent), prennent la carte de `main` et y recopient leurs lignes neuves au libellé.

**7. Le gel, et après : la branche de documentation repart de `main`, sur une branche neuve** (`A-276`). **Ce geste revient à l'architecte, pas à la session** : la session ne crée, ne pousse ni ne touche aucune branche de documentation. Du lancement de la session à la fusion de sa PR, l'architecte n'écrit plus rien sous `docs/issues/gouverner-nos-boucles/` sur la branche de documentation ; la session note `<gel>` (le sommet de la branche à son lancement) dans sa PR, et l'architecte, juste avant la fusion, vérifie que `git diff <gel> origin/claude/jolly-mayer-5c9pr2 -- docs/issues/gouverner-nos-boucles` est vide. Ce qu'il aurait écrit pendant le gel attend la fusion. Après la fusion, l'architecte **part d'une branche neuve tirée de `main`** et y pousse la carte ; il ne fusionne pas `main` dans l'ancienne branche. Raisons : (a) l'ancienne branche a divergé de `main` à `5bf4f39` (#145) : 1 241 commits d'avance, 62 de retard ; fusionner `main` donnerait, dans ce seul dossier, 1 097 conflits d'ajout des deux côtés et 31 de modification, et chacun rouvre la porte à la version non nettoyée, celle que le banc du ticket 125 refusera ; (b) on ne peut pas remettre l'ancienne branche sur `main` sans push forcé, que les hooks d'agent refusent ; (c) l'ancienne branche reste lisible, comme tout l'historique (`P-63` (2)) : elle n'est ni supprimée ni récrite, et la carte cesse seulement de la nommer comme sa branche. Après la fusion, l'architecte fait le premier commit sur la branche neuve : la fiche de `map.md` (branche, libellé de l'architecte) et la passation ; le nom de la branche neuve est celui que lui donne son environnement.

**8. La version ne monte pas, tant que la PR ne touche que `docs/`.** Sources : `README.md`, « Ajouter un skill », point 4 : le bump de `version` dans `.claude-plugin/plugin.json` sert à `claude plugin update maj-skills@maj`, qui compare ce champ pour voir qu'un **contenu du plugin** a changé, et « Cette règle vaut pour tout changement de contenu » ; `docs/` n'en est pas : `plugin.json` ne déclare que `skills/` et `agents/`. Le banc `la règle d'ascendance du plugin 7.16.0` (`scripts/depot.test.mjs` l. 1260-1269) exige seulement que la première note de `NOTES-DE-VERSION.md` commence par la version de `plugin.json` et porte ses deux sections : sans bump ni note, il reste vert. Le commentaire de `scripts/depot.test.mjs` l. 1271-1274 dit que la version est « la suivante de `main` au moment de livrer ». Les précédents : les dix PR de documentation seule de `main` depuis #137 (#137, #163, #165, #167, #187, #196, #197, #202, #205, #207) ne touchent ni `plugin.json` ni `NOTES-DE-VERSION.md`. La PR ne change donc ni l'un ni l'autre. Si un banc de `scripts/` ou de `skills/` doit changer (décision 9), la PR n'est plus de documentation seule : version suivante de `main` au troisième chiffre, avec sa note.

**9. Les bancs : aucun ne lit ces fichiers au relevé, et aucun ne s'assouplit.** Au relevé, aucun banc de `pnpm test` (`package.json`, seul job de `.github/workflows/ci.yml` sur une PR vers `main`) ne lit `docs/issues/gouverner-nos-boucles/`, `passation/` ni les cartes de `docs/programmes/` : les mentions de `scripts/` et `skills/` sont des commentaires (« ticket 57 de gouverner-nos-boucles »), et les bancs de carte lisent les gabarits (`scripts/depot.test.mjs` l. 156-200) ou des cartes jouets. Le seul banc qui lise une copie sous `docs/issues/` est `scripts/preuve-suffisante-standard.test.mjs` l. 21-34 (`docs/issues/standard-documentation/preuve-suffisante.spec.md`), hors du périmètre (« Ce que le ticket ne fait pas »). La session rejoue la recherche 7 au gel et sur l'arbre de sa PR. Un banc qui rougirait passe au nouvel état, sans assertion retirée, sans motif élargi, sans test sauté, et la PR le nomme avec sa raison ; il rend la PR non documentaire (décision 8). Le banc à deux couches est le ticket 125, pas celui-ci.

**10. Les empreintes suivent leurs fichiers.** Un correctif ou un journal récrit par la décision 2 ou 3 qui figure dans un `SHA256SUMS` du dossier (au relevé : `essai-regime-8/` et une dizaine de dossiers `retouches/` d'annexes) voit sa ligne recalculée, et la PR liste ces fichiers. Un correctif récrit n'est plus applicable tel quel : il reste une preuve à lire, pas un patch à rejouer, et sa ligne dans la PR le dit. Un rapport qui cite l'empreinte d'un fichier changé dit, en une ligne datée, que le fichier a été récrit par ce ticket.

**11. Une PR trop grande pour une page de l'API se décrit en entier dans la PR.** La PR ajoute environ mille fichiers d'un coup. Quand sa diff dépasse ce que l'API GitHub rend en une page (300 fichiers par `get_files`), un relecteur qui lit la PR par l'API n'en voit qu'une partie : la session donne donc dans la PR la **liste complète des chemins et leur somme**, par `git diff --stat origin/main...HEAD` (en commentaires de la PR, un par tranche, si le corps passerait 65 536 caractères), et, **par catégorie** d'`A-253` (identifiants de session, personne, dépôts clients, mot du secteur, sigles, trigrammes et numéros réels, branche à initiales), **le compte des remplacements faits**, à côté des comptes avant et après de la décision 4. Ces comptes sont des nombres, jamais des valeurs.

## Quand le ticket est fait

Chaque point se vérifie sur l'arbre de la PR seule (« Vérification »).

1. `docs/issues/gouverner-nos-boucles/` est sur `main` dans son état au gel, fichier par fichier comme le dit la décision 1, à cette seule différence près : la règle d'`A-253` et les retraits de la décision 5 ; `git diff <gel> HEAD -- docs/issues/gouverner-nos-boucles` ne montre que ces changements.
2. Aucun identifiant de session réel dans tout l'arbre : seul le fictif `session_01AbCdEfGhIjKlMnOpQrStUv` reste, dans ses deux fichiers.
3. Aucune valeur de la liste privée dans tout l'arbre, sous aucune forme (casse ignorée).
4. Les seuls contextes d'identifiant de l'arbre sont `ALL`, `NORD`, `SUD`, `EST`, et les contextes fictifs `DEMO` et `X`, que la PR liste.
5. Chaque ligne `Responsable:` de `docs/` vaut « le responsable du produit ».
6. Les cartes (`map.md`, `preuve-suffisante.architecte.md`, les deux cartes de `docs/programmes/`), leurs fiches, `## Coût`, journaux et `## Passation`, et les passations gardées nomment chaque session par son libellé ; une même session a le même libellé partout ; les coûts, rôles, tickets et PR restent (comptes de coûts égaux avant et après, par fichier).
7. `passation/` ne garde que les fichiers de la décision 5 (ou ceux que la recherche 5, rejouée au gel, désigne par la même règle) ; aucun lien relatif de `docs/` ne mène à un fichier absent, hors les liens déjà morts au gel, que la PR compte (63 dans le dossier et 7 dans `docs/` de `main` au relevé) ; le `## Passation` de `map.md` envoie d'abord à la dernière passation.
8. Aucune branche à initiales n'est nommée.
9. `plugin.json` et `NOTES-DE-VERSION.md` sont inchangés, ou, si un banc a changé, la version est la suivante au troisième chiffre avec sa note (décision 8).
10. `pnpm test` passe ; tout banc changé est nommé dans la PR, sans aucun assouplissement.
11. La PR dit : `<gel>`, le tableau de la décision 1 rejoué, les comptes par catégorie avant et après, les fichiers retirés de `passation/` et les liens récrits en texte, les branches des autres programmes qui touchent leurs cartes, les libellés à date déduite (décision 3), les `SHA256SUMS` recalculés, et les lignes que les recherches rendent encore avec leur raison ; et, si la diff passe 300 fichiers, la liste complète des chemins avec leur somme (`git diff --stat origin/main...HEAD`) et le compte des remplacements par catégorie (décision 11).
12. Aucun commit poussé, aucun texte, corps de PR ni commentaire de ce ticket ne porte une valeur privée ni un identifiant de session réel.

## Où

Lignes et comptes lus sur `origin/main` à `91b3505` et sur la branche à `47f94c4`. À relire au gel (`A-273` (3)).

**Les recherches** (`A-275` (1)) : les tableaux du ticket sont des exemples, pas une borne. La session joue ces recherches depuis la racine, lit chaque ligne rendue, et traite ou écarte chacune, avec sa raison dans la PR. `<liste>` est le fichier de la liste privée, hors du dépôt.

```bash
B=origin/claude/jolly-mayer-5c9pr2; D=docs/issues/gouverner-nos-boucles
git fetch origin main claude/jolly-mayer-5c9pr2 && GEL=$(git rev-parse $B) && BASE=$(git merge-base origin/main $GEL)
# 1. le tableau de la décision 1 : pour chaque fichier, changé sur main (M), sur la branche (B), ou ajouté (A)
git diff --name-status origin/main $GEL -- $D | cut -f1 | sort | uniq -c
for f in $(git diff --name-only --diff-filter=M origin/main $GEL -- $D); do
  m=$(git diff --quiet $BASE origin/main -- $f && echo = || echo M); b=$(git diff --quiet $BASE $GEL -- $f && echo = || echo B); echo "$m$b $f"
done | sort
# 2. identifiants de session réels : dossier au gel, puis tout main
git grep -c -E "session_0[0-9A-Za-z]{20,}" $GEL -- $D
git grep -c -E "session_0[0-9A-Za-z]{20,}" origin/main
# 3. la liste privée : dossier au gel, cartes de main, tout main
git grep -c -i -f <liste> $GEL -- $D
git grep -c -i -f <liste> origin/main
# 4. contextes d'identifiant, et ligne Responsable:
git grep -h -o -E "\b(RULE|SPEC|ADR|DSG|DOC|REQ)_[A-Z][A-Z0-9]*_" $GEL -- $D | sort | uniq -c
git grep -h -E "^Responsable:" $GEL -- $D docs/programmes | sort | uniq -c
# 5. qui cite chaque passation et chaque annexe (hors d'elle-même)
for p in $(git ls-tree --name-only $GEL $D/passation/); do n=$(basename $p .md); echo "== $n"; git grep -n -F "$n" $GEL -- $D ":!$p" | cut -d: -f2,3; done
# 6. les branches qui touchent les cartes vivantes de docs/programmes/ sans être fusionnées
for h in $(git ls-remote --heads origin | sed 's#.*refs/heads/##'); do git fetch -q origin "$h"; git diff --quiet origin/main...FETCH_HEAD -- docs/programmes || echo "$h"; done
# 7. les bancs qui liraient ces fichiers (attendu : des commentaires seulement)
git grep -n -E "gouverner-nos-boucles|docs/programmes|passation/|preuve-suffisante\.architecte|perimetre-fige\.programme|socles-a-jour\.programme" origin/main -- scripts skills .github package.json
# 8. les empreintes
git ls-tree -r --name-only $GEL $D | grep SHA256SUMS
```

**Les fichiers à forte densité** (exemples) :

| Fichier (au gel) | Ce qui change |
| --- | --- |
| `map.md` (1 659 lignes ; 403 identifiants) | fusion à trois (décision 1) ; fiche l. 8-22 (`Architecte:`, capitaines et architectes d'autres dépôts, `Responsable:`, `Dépôts:`, branche de la carte) ; `## Coût` l. 190 et suivantes, au libellé ; `## Passation` l. 483 et suivantes, la dernière passation en tête ; journal l. 581 et suivantes ; les sections dont le titre nomme un dépôt client (l. 371, 400, 406) prennent le remplaçant de la PR 1, qui les a déjà dans l'état de `main` |
| `preuve-suffisante.architecte.md` (carte de l'architecte B ; 35 identifiants) | fiche l. 5-13, `## Coût` l. 72, `## Passation` l. 86, journal l. 90 et suivantes, au libellé |
| `passation/` (décision 5) | les six fichiers gardés, au libellé et par la règle d'`A-253`, prompts de reprise compris ; la dernière décrit la branche de documentation sans la nommer |
| tickets 54, 56, 58 à 62 (`## Comments`), 111 | « Session `…` » → le rôle ou le libellé (décision 3) |
| annexes `*-annexes/`, `essai-regime-8/`, `mesures/` | correctifs et journaux recopiant d'anciens textes : règle d'`A-253`, puis décision 10 |
| `docs/programmes/perimetre-fige.programme.md` (fiche l. 7-14, `## Coût` l. 50, `## Passation` l. 61, journal l. 71) et `socles-a-jour.programme.md` (fiche l. 7-14, `## Coût` l. 64, `## Passation` l. 75, journal l. 79), sur `main` | décision 6 |

## Surfaces

| Surface | Preuve |
| --- | --- |
| le dossier du programme est sur `main`, chaque fichier pris où la décision 1 le dit | recherche 1 rejouée sur l'arbre de la PR ; `git diff <gel> HEAD -- docs/issues/gouverner-nos-boucles` lu en entier par l'architecte (seuls des remplacements et des retraits) |
| aucun identifiant de session réel, aucune valeur privée, aucun contexte réel, aucune personne sur `Responsable:` | « Vérification », 1 à 4 |
| une même session a le même libellé partout, et les coûts restent | « Vérification », 5 et 6 |
| `passation/` réduite par la règle de la décision 5, sans lien mort neuf | « Vérification », 7 et 8 |
| les deux cartes vivantes au libellé, et leurs architectes prévenus avant et après | « Vérification », 2 à 6 sur `docs/programmes/` ; les deux messages notés au journal de `map.md` par l'architecte, sur la branche neuve |
| la version ne monte pas, ou monte avec sa note si un banc a changé | « Vérification », 9 |
| la PR se lit en entier même au-delà d'une page de l'API | la liste des chemins et la somme de `git diff --stat origin/main...HEAD` dans la PR, égales à celles de l'arbre ; le compte des remplacements par catégorie (décision 11) |
| la suite passe, aucun banc assoupli | `pnpm test` ; le diff de `scripts/` et `skills/` vide, ou chaque fichier nommé dans la PR |

## Vérification

Sur l'arbre de la PR seule, à sa racine ; chaque commande rend ce que dit son commentaire.

```bash
# 1. identifiants de session réels : le fictif seul, dans verdict.md et relecture.test.mjs
git grep -c -E "session_0[0-9A-Za-z]{20,}"
# 2. la liste privée : vide (comptes seuls dans la PR)
git grep -c -i -f <liste>
# 3. contextes d'identifiant : ALL, NORD, SUD, EST, et les fictifs DEMO et X
git grep -h -o -E "\b(RULE|SPEC|ADR|DSG|DOC|REQ)_[A-Z][A-Z0-9]*_" | sort -u
# 4. Responsable: dans docs : « le responsable du produit » seul
git grep -h -E "^Responsable:" -- docs | sort -u
# 5. un libellé par session : pour chaque libellé de ## Coût, il ne nomme qu'une ligne de coût par ticket (lecture, liste dans la PR)
# 6. les coûts : mêmes comptes par fichier qu'au gel et que sur main
git grep -c -E "[0-9]+,[0-9]{2} \\$" -- docs/issues/gouverner-nos-boucles docs/programmes
# 7. passation/ : les fichiers gardés seulement
git ls-files docs/issues/gouverner-nos-boucles/passation
# 8. liens relatifs de docs/ vers un fichier absent : les seuls déjà morts au gel (comptés dans la PR)
node -e 'const fs=require("fs"),p=require("path");const w=d=>fs.readdirSync(d).flatMap(n=>{const f=p.join(d,n);return fs.statSync(f).isDirectory()?w(f):f.endsWith(".md")?[f]:[]});for(const f of w("docs"))fs.readFileSync(f,"utf8").split("\n").forEach((l,i)=>{for(const m of l.matchAll(/\]\(([^)\s#]+)(#[^)]*)?\)/g))if(!/^[a-z]+:/.test(m[1])&&!fs.existsSync(p.join(p.dirname(f),m[1])))console.log(`${f}:${i+1} -> ${m[1]}`)})'
# 9. version : rien, ou la version suivante et sa note
git diff --stat origin/main -- .claude-plugin NOTES-DE-VERSION.md scripts skills
# 10. les empreintes : chaque SHA256SUMS du dossier se vérifie
for s in $(git ls-files docs/issues/gouverner-nos-boucles | grep 'SHA256SUMS$'); do (cd "$(dirname "$s")" && sha256sum --quiet -c SHA256SUMS 2>/dev/null) || echo "$s"; done
# 11. la suite
env -u NODE_PATH timeout 1800 pnpm test
```

Mutations, chacune seule, le fichier remis après : un identifiant de session réel remis dans une ligne de `## Coût` de `map.md` (1 rougit) ; un nom de dépôt client remis dans une passation gardée (2 rougit) ; un lien vers une passation retirée remis dans `map.md` (8 rend une ligne neuve) ; une ligne d'un correctif récrit sans son `SHA256SUMS` recalculé (10 rend le fichier).

## Ce que le ticket ne fait pas

- Le banc à deux couches et le relevé de ce que l'arbre propre contient encore : ticket 125 (`A-273` (2), `A-274`).
- La réécriture de l'historique, des branches distantes (l'ancienne branche de documentation et celles des autres programmes comprises), des PR et de leurs commentaires (`P-63` (2)).
- Les branches des autres programmes : la session ne les fusionne ni ne les récrit ; leurs architectes les remettent sur `main` après la fusion (décision 6).
- L'alignement du 2026-11-23 de `docs/issues/standard-documentation/preuve-suffisante.spec.md`, que la branche de documentation porte sur une copie plus ancienne que celle de `main` : il n'entre pas dans ce ticket (`A-276` (3)). `main` garde sa copie, tenue par `scripts/preuve-suffisante-standard.test.mjs`, et la question va au ticket qui suivra la PR 3.
- La branche neuve de documentation après la fusion : c'est le geste de l'architecte (décision 7, `A-276`).
- Les textes de `skills/` et des gabarits : la PR 1 les a déjà mis au libellé.
- Les messages entre sessions et les commentaires de PR à identifiant : ils ne sont pas dans l'arbre (`D1` du ticket 111).

## Comments

- 2026-11-29 — Écrit par un agent rédacteur, sur l'arbre que laisse la PR 1 (`origin/main` à `91b3505`, plugin 9.3.0) et sur la branche de documentation à `47f94c4`. Relevé par catégorie, sans valeur ; la liste privée reste hors du dépôt. `needs-triage` : trois questions à l'architecte, puis contre-relecture et ordre de l'architecte.
- 2026-11-29 — Questions tranchées par `A-276` ; section des questions retirée, décisions 5 et 7 et « Ce que le ticket ne fait pas » à jour ; règle de taille ajoutée (décision 11). `ready-for-agent`.
