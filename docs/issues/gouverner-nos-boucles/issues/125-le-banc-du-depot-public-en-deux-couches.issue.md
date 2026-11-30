# Le banc du dépôt public, en deux couches : des motifs génériques dans `pnpm test`, la liste privée dans un workflow à part

Status: Fait — PR #215 (19e61af, plugin 9.3.3)
Type: tâche
Modèle: opus
Label: contre-revue
Blocked by: —
Dépendances: —
Fichiers chauds: `docs/issues/gouverner-nos-boucles/map.md` (l'architecte y écrit sur sa branche de documentation ; la PR n'y touche que les lignes de la décision 7) ; `scripts/depot.test.mjs` et `scripts/points-d-entree.test.mjs` (bancs partagés) ; `NOTES-DE-VERSION.md` et `.claude-plugin/plugin.json` (chaque PR livrée les touche).

## Le besoin

Les PR 1 (#209, ticket 111, plugin 9.3.0) et 2 (#212, ticket 124, documentation seule, sans changer la version ; `main` est à 9.3.2, portée par #211) ont nettoyé l'arbre de `main` : plus d'identifiant de session réel, plus de nom de personne, de dépôt client, de sigle de client ni de mot du secteur. Rien ne garde cet état : la prochaine PR peut remettre une ligne `Architecte: session_0…`, une adresse, un sigle réel, et personne ne le voit avant qu'il soit public.

Le besoin : **une PR qui ramène une forme retirée rougit, et `main` est contrôlé contre la liste privée sans que ce dépôt public ni ses journaux de CI n'en écrivent un mot.** C'est la PR 3 d'`A-273`, écrite sur l'arbre que la PR 2 laisse (`A-274`).

### Le relevé

Fait le 2026-11-29 sur `origin/main` à `8e2d779` (plugin 9.3.2), sur tout l'arbre suivi (1 682 fichiers, environ 19 Mo). Comptes en lignes / fichiers, sans les valeurs.

| Ce qui est cherché | Trouvé | Où |
| --- | --- | --- |
| identifiant de session (`session_0` suivi de 20 caractères ou plus) | 7 / 5 | le seul identifiant fictif, dans `skills/chaine/relecture/references/verdict.md`, `scripts/relecture.test.mjs` et les tickets 61 (2), 111 (1) et 124 (2) de ce dossier |
| identifiant d'environnement (`env_01…`) | 0 | — |
| identifiant de tâche planifiée (`trig_01…`) | 4 / 1 (5 identifiants) | `docs/issues/gouverner-nos-boucles/map.md` l. 170, 172, 1073 et 1168 (décision 7) |
| ligne `Responsable:` (début de ligne, puce ou préfixe de correctif compris) | 6 / 6 | 3 × « le responsable du produit » ; les deux gabarits `carte.map.md` et `programme.md` (un `{{…}}`) ; `docs/issues/gouverner-nos-boucles/essai-regime-8/cadrage-2-documentation.patch` l. 116, une ligne ajoutée d'un correctif d'annexe, qui nomme une équipe, pas une personne |
| branche à initiales (`claude-<lettres>-<…>/`) | 0 | — |
| contextes d'identifiant (`RULE_`, `SPEC_`, `ADR_`, `DSG_`, `DOC_`, `REQ_`) | `ALL`, `NORD`, `SUD`, `EST`, `DEMO`, `X` | aucun autre |
| contextes en chemin (`docs/metier/regles/<ctx>` et `docs/demandes/<ctx>`, le contexte suivi d'une limite de mot : `/`, espace, guillemet, fin de ligne) | `all`, `nord`, `demo` (171 occurrences, dont 8 suivies d'une espace ou d'un guillemet, dans des scripts d'annexes et un test) | aucun autre ; les gabarits `<ctx>` ne sont pas pris |
| adresses électroniques hors domaines réservés et adresses de service | 10 occurrences sur 5 lignes de 5 fichiers | une adresse jouet du domaine `e.org`, dans quatre scripts d'annexes du ticket 74 (`74-annexes/…/essais/env.sh`, `jouet.sh`, `env-contre.sh`, `jouet-contre.sh`) ; une chaîne de `skills/monorepo/socle-tests/references/scripts/verify/mutation-regles.test.mjs` l. 233, un chemin de fichier en `.ts` qui contient un `@` (test d'échappement d'un glob), pas une adresse |
| auteur et titulaire | l'organisation | `.claude-plugin/plugin.json` (`author.name`), `marketplace.json` (`owner.name`), `LICENSE` (copyright) |
| les cinq empreintes de `scripts/noms-de-projets.mjs`, sur tout l'arbre | 0 | (environ 3 s) |
| la liste privée, mots entiers, casse et accents ignorés | 4 / 4 | l'adjectif du secteur : `skills/chaine/anchorpost/SKILL.md` l. 66, `skills/chaine/anchorpost/references/rules/anchorpost.md` l. 21, `skills/monorepo/socle-monorepo/references/methode/nomenclature.md` l. 190, `skills/monorepo/socle-monorepo/references/methode/pare-feu-ci.md` l. 83 (décision 6) |

Les quatre formes de la dernière ligne ont échappé à la PR 1 : sa recherche écrivait la voyelle accentuée par une classe `[ée]` sous `git grep -E`, qui ne prend pas les accents. Les autres catégories de la liste privée (personne et initiales, dépôts clients, sigles) rendent 0.

## Décisions

Les décisions du produit et de l'architecte qui fondent le ticket : `P-63` (2) (l'historique reste tel quel), `P-67` (les cinq réponses, dont (1) les coûts restent et (5) le mot du secteur part partout), `A-253` (la règle de remplacement), `A-272`, sa phrase finale (`P-67` (1) garde les coûts : le banc ne refuse pas un montant), `A-273` (trois PR ; le banc à deux couches ; les lignes citées lues sur `origin/main` au moment de l'exécution), `A-274` (ce ticket est la PR 3, écrit sur l'arbre réel), `A-275` (la règle et les recherches, les listes sont des exemples), `A-276` (la branche de documentation repart de `main` ; la copie de la spec de la preuve suffisante attend le ticket d'après), `A-277` (une annexe que CodeQL signale sort de `main`, elle ne se corrige pas). Les numéros ci-dessous sont provisoires, à reporter sur la carte par l'architecte.

**1. Deux couches, et seule la première touche une PR** (`A-273` (2)). La couche 1 est un banc ordinaire de `pnpm test` : elle tourne sur toute PR vers `main`, fourches comprises, sans secret, et ne contient aucun mot privé, ni en clair ni en empreinte neuve. La couche 2 est un script à part, hors de `pnpm test`, joué par un workflow à part, au push sur `main` et à la main (`workflow_dispatch`), qui lit la liste privée dans le secret `DEPOT_PUBLIC_MOTS`. Une PR n'est jamais rougie par la couche 2 : une PR de fourche n'a pas les secrets, et le workflow ne se déclenche pas sur une PR.

**2. Ce que la couche 1 refuse.** Chaque règle est un motif générique, qui ne nomme rien de privé ; chaque exception est déclarée par chemin **et** par valeur, avec sa raison, dans le banc :

| Règle | Motif (forme à préciser par la session) | Exceptions déclarées |
| --- | --- | --- |
| identifiant de session | `session_0[0-9A-Za-z]{20,}` | l'identifiant fictif de `verdict.md`, dans les cinq fichiers qui le portent aujourd'hui seulement (relevé) ; ailleurs, même lui est refusé |
| identifiant d'environnement | `\benv_01[0-9A-Za-z]{16,}` | aucune |
| identifiant de tâche planifiée | `\btrig_01[0-9A-Za-z]{16,}` | aucune (décision 7) |
| ligne `Responsable:` | une ligne qui commence, après d'éventuels espaces, `>`, `*`, `+` ou `-`, par `Responsable` puis `:` ; sa valeur doit être « le responsable du produit » | les deux gabarits (`skills/chaine/tickets/references/gabarits/carte.map.md`, `programme.md`), valeur `{{…}}` ; le correctif d'annexe `cadrage-2-documentation.patch`, sa valeur d'équipe (une annexe est une preuve, `A-277`) |
| branche à initiales | `\bclaude-[a-z]+-[A-Za-z0-9-]+/` | aucune ; les branches `claude/<mot>-<mot>-<hachage>` restent admises (ticket 111, « Le relevé ») |
| contexte d'identifiant | `\b(RULE|SPEC|ADR|DSG|DOC|REQ)_[A-Z][A-Z0-9]*_` dont le contexte n'est pas `ALL`, `NORD`, `SUD`, `EST`, `DEMO` ou `X` | aucune |
| contexte en chemin | `docs/(metier/regles|demandes)/[a-z]+` suivi d'une limite de mot (`/`, espace, guillemet, fin de ligne…), dont le contexte n'est pas `all`, `nord`, `sud`, `est`, `demo` ou `x` ; un gabarit `<…>` n'est pas pris (`<` n'est pas une lettre) | aucune |
| adresse électronique | une adresse dont le domaine n'est ni `example.org`, `example.com`, `example.net`, ni sous `.example`, `.invalid`, `.test` ou `.localhost`, et qui n'est pas `noreply@github.com`, `noreply@anthropic.com` ou `git@github.com` | l'adresse jouet du domaine `e.org` dans les quatre scripts d'annexes du ticket 74 (preuves, `A-277`) ; la chaîne à `@` de `mutation-regles.test.mjs` l. 233 (un chemin de fichier). Ce ticket les décrit sans les écrire, pour ne pas devenir un fichier de plus qui les porte |
| auteur et titulaire | `author.name` de `.claude-plugin/plugin.json`, `owner.name` de `marketplace.json` et la ligne `Copyright` de `LICENSE` valent l'organisation, `MAJ-agency` | aucune |
| noms de projets par empreinte | `nomsDeProjets()` de `scripts/noms-de-projets.mjs` sur le texte et le chemin de chaque fichier | aucune |

Ce que la couche 1 ne refuse pas : les coûts (`P-67` (1), `A-272`), le nom du produit de lecture et ses numéros (`P-67` (2)), les trigrammes de domaine (`FAC`, `PAY`, `STR`… : un domaine, pas un client, ticket 111), les identifiants abrégés des jouets (`session_017abc`, `session_01Abc`), trop courts pour le motif.

Elle lit **chaque fichier suivi** (`git ls-files -z`, joué par `execFileSync` sans shell), son texte et son chemin, depuis la racine du dépôt, dans l'arbre de travail ; un chemin que `git ls-files` liste mais qui manque sur le disque (supprimé sans `git rm`) est sauté (`existsSync`) ; un fichier binaire (un octet nul dans ses 8 000 premiers, comme `git`) n'est lu que par son chemin. Elle n'exclut aucun fichier en bloc, pas même le sien : les jouets de ses propres tests sont construits à l'exécution (`"session_0" + "a".repeat(20)`, `"env_01" + …`), et **toute valeur d'exception** (l'identifiant fictif, l'adresse jouet des annexes, la chaîne à `@` de `mutation-regles.test.mjs`, la valeur d'équipe du correctif) y est écrite en morceaux concaténés, si bien que le banc ne devient pas un fichier de plus qui la porte et ne se rougit pas lui-même. **Les exceptions vivent dans le banc**, jamais dans le module partagé ni dans le script de la couche 2 : le module ne porte que les règles, le banc dit ce qu'il admet et pourquoi. Un refus nomme le fichier, la ligne et la règle, jamais la valeur trouvée : un identifiant d'une PR est déjà public dans sa diff, le journal ne le recopie pas.

**3. Les empreintes de `scripts/noms-de-projets.mjs` : la couche 1 les garde telles quelles, les étend à tout l'arbre, et n'en ajoute aucune.** Le module de la PR 1 porte cinq empreintes SHA-256 de noms de projets et leurs longueurs ; son en-tête le dit : « Une empreinte d'un mot court se confirme par devinette : elle n'en cache pas le nom à qui le soupçonne, elle évite seulement de l'écrire » (aussi `README.md` l. 211). D'où :

- **les garder** : elles sont publiques depuis 9.3.0, et l'historique les garde (`P-63` (2)) ; les retirer ne cache rien de plus ; les quatre bancs qui les importent (`depot`, `mobile-en-ci`, `tests-et-heure`, `demarrer-local-socle`) ne changent pas ;
- **les appliquer à tout l'arbre** dans la couche 1 : elles ne révèlent rien de neuf, coûtent environ 3 s, rendent 0 au relevé, et donnent aux PR de fourche, qui n'ont pas le secret, la seule garde possible sur les noms de projets ;
- **n'en ajouter aucune** : une empreinte neuve d'un sigle de quatre lettres, d'initiales ou d'un mot du dictionnaire se retrouve en quelques secondes ; ces mots restent dans la couche 2, et la couche 1 ne contient « aucun mot privé » (`A-273` (2)) que si elle n'en grave aucun de plus.

**4. La couche 1 lit l'arbre de la PR, jamais `origin/main`.** `A-273` (3) dit que « les lignes citées se lisent sur `origin/main` au moment de l'exécution, pas sur la branche de documentation » : il parle des lignes que **ce ticket** cite, que la session relit sur `origin/main` en commençant, pas de ce que le banc lit. Le banc lit l'arbre extrait, pour trois raisons : (a) sur une PR, `actions/checkout` extrait `refs/pull/<n>/merge`, la PR fusionnée dans `main` : l'arbre jugé contient déjà `main` ; (b) le dépôt d'une fourche, extrait à profondeur 1, n'a pas `origin/main` ; (c) un banc qui lirait `main` rougirait toute PR pour une faute qu'elle n'a pas faite, et ne verrait pas celle qu'elle apporte. En local, `pnpm test` juge l'arbre de travail, fichier par fichier de ce que `git ls-files` liste.

**5. La couche 2 : le secret, son format, la recherche, la sortie.**

- **Le format du secret** `DEPOT_PUBLIC_MOTS` : UTF-8, une entrée par ligne, `<catégorie> <forme>` séparés par la première espace ; catégories fermées : `personne`, `depot`, `sigle`, `secteur` ; une ligne vide ou qui commence par `#` est ignorée ; une forme peut avoir plusieurs mots (elle se cherche alors comme une suite de mots consécutifs) ; chaque forme fléchie s'écrit sur sa ligne (singulier, pluriel, masculin, féminin), puisque la recherche est sur des mots entiers ; jamais un préfixe (ticket 124, décision 4) ; chaque mot d'une forme a au moins trois lettres ou chiffres, sinon la ligne est refusée. Une ligne mal formée, une catégorie inconnue ou une liste vide fait sortir le script en 2, avec le **numéro** de la ligne du secret, jamais son contenu.
- **La recherche** : sur le texte et le chemin de chaque fichier suivi (comme la couche 1). Texte et formes passent par la même normalisation : `normalize("NFD")`, retrait des marques (`\p{M}`), `toLowerCase()` ; puis le découpage en mots par `/[^\p{L}\p{N}]+/u` ; une forme correspond quand ses mots sont une suite de mots consécutifs de la ligne, comparés par égalité de chaînes. Ainsi une forme écrite sans accent trouve sa variante accentuée, en majuscules ou décomposée (le cas que la PR 1 a manqué), et `RULE_<sigle>_PAY` ou `<depot>-monorepo` sont trouvés, le soulignement et le tiret coupant les mots. Deux limites, dites dans le script : un nom collé à d'autres lettres (`<depot>Config`) n'est pas un mot entier, et les noms de projets collés restent gardés par la couche 1 (décision 3) ; la recherche se fait ligne par ligne, si bien qu'une forme de plusieurs mots coupée par un retour à la ligne n'est pas trouvée.
- **Aucune RegExp construite à partir des données** (CodeQL, décision 10) : les deux expressions du script sont des littéraux ; la comparaison est une égalité de tableaux de mots.
- **La sortie** : une ligne par trouvaille, `<fichier>:<ligne> : entrée n° <k> (<catégorie>)`, où `k` est le rang de l'entrée parmi les lignes utiles du secret ; puis le bilan (`<n> entrées, <m> fichiers lus, <t> trouvailles`). **Jamais le mot, jamais le texte de la ligne.** **Un chemin qui contient une forme de la liste ne s'écrit jamais**, quelle que soit la trouvaille (dans le chemin, dans le texte, ou les deux) et quel que soit le message, une erreur de lecture comprise : le script écrit à sa place `fichier n° <i> de git ls-files`, que l'architecte retrouve chez lui par `git ls-files | sed -n '<i>p'` ; le script cherche donc les formes dans le chemin **avant** d'écrire quoi que ce soit sur ce fichier. Aucun message d'erreur ne recopie une entrée ni le texte d'une exception levée par la lecture (le message de Node nomme le chemin) ; le masquage des secrets par GitHub n'est pas la garde (il masque mal une valeur à plusieurs lignes) : le script n'écrit rien qui en vienne, hors des nombres et des catégories.
- **Un texte hors de l'arbre** : `--fichier <chemin>` cherche les formes dans ce seul fichier (le corps et les commentaires d'une PR, les messages de commit, enregistrés hors du dépôt), même sortie, le chemin remplacé par « le fichier donné ».
- **Les sorties** : 0 sans trouvaille, 1 avec, 2 si le secret manque, est vide ou mal formé (message : « le secret DEPOT_PUBLIC_MOTS manque ou est vide : un administrateur le crée, voir le ticket 125 »). Le job rougit en 1 et en 2 : un secret absent se voit, sur `main` seulement.
- **Le point d'entrée** : le script se reconnaît lancé comme les scripts du plugin (`scripts/points-d-entree.test.mjs`, ticket 43, `A-50`), et y entre : lancé sans secret, il sort en 2 avec son message. Ce banc lance chaque script avec `environnementDeBanc()`, qui recopie `process.env` : sur une machine ou un job où `DEPOT_PUBLIC_MOTS` est posé, le cas « sans secret » lirait le vrai secret. D'où le geste : l'entrée de la couche 2 dans `SCRIPTS` porte un champ `env: { DEPOT_PUBLIC_MOTS: "" }`, et la boucle fusionne `...script.env` après `SANS_GIT` et avant l'`env` propre à chaque accès (`{ ...SANS_GIT, CLAUDE_PROJECT_DIR: depot, CLAUDE_ENV_FILE: "", ...(script.env ?? {}), ...env }`). Un test le prouve : `points-d-entree.test.mjs` rejoué dans un `node --test` enfant dont l'environnement pose `DEPOT_PUBLIC_MOTS` à une valeur jouet (`sigle ZZQX`, et un fichier jouet qui la porte dans le dépôt de l'essai) rend toujours la sortie 2 pour la couche 2.
- **Tout appel du script dans un banc** passe un `env` explicite où `DEPOT_PUBLIC_MOTS` est vidé ou posé à une valeur jouet, par une seule fonction du banc de la couche 2 (par exemple `jouerCouche2(valeur)`, qui construit `{ ...environnementDeBanc(), DEPOT_PUBLIC_MOTS: valeur }`) et par le champ `env` de `SCRIPTS` ; aucun autre appel.

**6. Le workflow : `permissions` minimales, aucun `pull_request_target`, le secret dans un seul `env:`.** Un fichier neuf sous `.github/workflows/` (par exemple `depot-public.yml`) :

- `on:` `push` sur `branches: ['main']` et `workflow_dispatch`, rien d'autre : ni `pull_request`, ni `pull_request_target` (qui donnerait les secrets au code d'une fourche), ni `schedule` ;
- `permissions: contents: read` au niveau du workflow, rien d'autre ; `concurrency` sur le nom du workflow et la branche, avec `cancel-in-progress: false` (à l'inverse de `ci.yml`) : chaque commit de `main` est contrôlé, un push ne coupe pas le contrôle du précédent ; `timeout-minutes` court ;
- `actions/checkout` et `actions/setup-node` épinglés par empreinte, avec la même empreinte et le même commentaire de version que `ci.yml`, `persist-credentials: false` ; `setup-node` sans `cache: pnpm` (il n'y a pas de pnpm ici) ; aucun `pnpm install` : le script n'utilise que les modules de Node ;
- le secret passe par `env: DEPOT_PUBLIC_MOTS: ${{ secrets.DEPOT_PUBLIC_MOTS }}` sur la seule étape qui lance le script, jamais dans un `run:` (le banc « aucun workflow n'écrit d'expression dans un `run:` » le refuse déjà).

Les règles des workflows de ce dépôt sont dans `scripts/depot.test.mjs` : « aucun workflow n'écrit d'expression dans un `run:` » et « aucun workflow n'utilise que des actions épinglées par empreinte » (l. 132-145 à `8e2d779`) lisent **tout** fichier de `.github/workflows/`, donc le neuf ; « le workflow de contrôle se lance sur toute PR vers main et joue pnpm test » (l. 147-154) ne lit que `ci.yml`. Le dépôt ne joue pas zizmor (`depot.test.mjs` l. 1381 le dit pour le socle, et rien ne le joue ici). La PR ajoute un test à `scripts/depot.test.mjs` pour le workflow neuf : ses deux déclencheurs et eux seuls, ni `pull_request` ni `pull_request_target`, `permissions` égal à `contents: read`, `cancel-in-progress: false`, aucun `cache:`, `persist-credentials: false`, le secret nommé dans un seul `env:`, celui de l'étape qui lance le script ; ses lecteurs éprouvés sur des entrées piégées, comme ceux d'au-dessus (CRLF, dernière ligne sans fin, variante voisine).

**7. Rendre l'arbre propre avant de le garder.** La PR corrige ce que les deux couches trouvent au moment de la PR, ou l'écarte avec sa raison :

- **les quatre formes de l'adjectif du secteur** (relevé, dernière ligne). Dans les trois premières (`anchorpost/SKILL.md` l. 66, `rules/anchorpost.md` l. 21, `nomenclature.md` l. 190), l'exemple d'une règle de l'organisation cliente sans rapport avec le logiciel devient « une règle d'un organisme extérieur sur l'équipement » ou une formule neutre de même sens ; le tableau de `nomenclature.md` garde ses colonnes alignées. Dans `pare-feu-ci.md` l. 83, la phrase dit pourquoi le RGAA est une obligation légale : elle devient « pour un service public » ou une formule neutre de même sens. Aucun banc n'exige ces phrases au relevé (`git grep` sous « Où », recherche 4) ;
- **les cinq identifiants de tâche planifiée de `map.md`** (l. 170, 172, 1073, 1168 à `8e2d779`) : chacun devient « le réveil de suivi » (ou « son réveil »), sans identifiant. C'est le même genre de valeur qu'un identifiant de session ou d'environnement : un objet du compte sur la plateforme, inutile au lecteur de la carte. `map.md` est la carte de l'architecte : il ne touche pas ces quatre lignes d'ici la fusion, et, après, il fusionne `main` dans sa branche de documentation (jamais un rebase, `A-276`) ;
- **toute autre trouvaille** des deux couches sur l'arbre de la PR : corrigée dans la PR si c'est un texte, écartée avec sa raison dans le banc (exception par chemin et valeur) si c'est une annexe, qui est une preuve.

**8. L'historique n'est pas lu, et les commits de la PR ne portent pas d'identifiant de session.**

- `P-63` (2) garde l'historique tel quel. Les messages de commit de `main` portent des lignes d'attribution `Claude-Session:` à identifiant réel (au relevé : `91b3505`, #209, en porte 11 ; `6d8e1a2`, `8d982b1` et d'autres aussi). **Les deux couches lisent l'arbre, pas l'historique** : elles ne lisent ni les messages de commit, ni les branches, ni les PR et leurs commentaires. La note de version et la PR le disent.
- **Les commits de la session et le corps de sa PR ne portent pas la ligne `Claude-Session:`**, ni aucun identifiant de session réel, comme ceux du ticket 124 (`8e2d779`, #212 : aucune) ; la ligne `Co-Authored-By:` reste. Raison : le capitaine fusionne par squash, et le message de `main` concatène ceux de la branche : c'est ainsi que `91b3505` en porte 11, celles de la session du ticket 111. L'historique gardé n'oblige pas à y ajouter des identifiants neufs. La règle vaut pour cette PR ; l'étendre à toutes les PR du dépôt est une question au produit, hors du ticket (« Ce qui reste ouvert »).

**9. La version : correctif, au troisième chiffre.** Le motif est celui du ticket 124, décision 8 : une PR qui change un banc de `scripts/` ou de `skills/` n'est plus de documentation seule, et sa version est la suivante de `main` au troisième chiffre, avec sa note. Cette PR ajoute des bancs sous `scripts/` et change quatre phrases de `skills/`. Sources : `README.md`, « Ajouter un skill », point 4 : « Patch pour une correction, mineure pour un skill ou un gabarit ajouté, majeure quand un skill existant change de contrat », et « Cette règle vaut pour **tout** changement de contenu » ; le README ne borne pas lui-même le contenu du plugin : c'est une déduction tirée de `.claude-plugin/plugin.json`, qui ne déclare que `skills` et `agents`, et elle dit que les quatre phrases de `skills/` sont un changement de contenu, une correction, sans skill ni gabarit neuf ni contrat changé. Le banc « la règle d'ascendance du plugin 7.16.0 » (`scripts/depot.test.mjs` l. 1260-1269) exige que la première note de `NOTES-DE-VERSION.md` commence par la version de `plugin.json` et porte ses deux sections ; c'est le commentaire d'un autre test, celui du ticket 57 (l. 1271-1274), qui dit en passant que « la version est la suivante de `main` au moment de livrer ». Donc : la version suivante de `main` au troisième chiffre (9.3.3 si rien n'entre avant), avec sa note. Précédent : 9.3.1, un correctif qui change des phrases de skills et leurs bancs.

La note dit, sous « Ce qui change » : les deux couches, ce que chacune refuse, par catégorie et sans valeur ; que les deux lisent l'arbre et pas l'historique (`P-63` (2)) ; les quatre phrases neutres. Sous « Ce qu'un projet fait pour en profiter » : **rien** ; le banc et le workflow sont propres au dépôt `skills` et ne sont posés par aucun skill ; un projet qui veut la phrase neutre repose `.claude/rules/anchorpost.md` (skill `anchorpost`) et `docs/methode/nomenclature.md`, `docs/methode/pare-feu-ci.md` (skill `socle-monorepo`), sans que rien ne change de règle. La note ne dit pas qu'un admin doit créer le secret sans le renvoyer à ce ticket.

**10. CodeQL : aucune alerte neuve.** CodeQL tourne en configuration par défaut sur tout l'arbre (`A-277`). Le script, le banc et le workflow neufs n'en lèvent aucune. Les causes connues à éviter : une `RegExp` construite à partir de données (le secret, un texte lu) ; une expression à retour arrière polynomial sur le texte des fichiers (l'adresse électronique se trouve par `indexOf("@")` puis par une lecture des caractères autour, pas par `[…]+@[…]+\.[…]+`) ; un appel de commande à travers un shell (`execFileSync("git", ["ls-files", "-z"])`, jamais `execSync` d'une chaîne) ; une journalisation de ce qui vient du secret (rien que des nombres et des catégories, et aucun nom de variable qui ressemble à un mot de passe porté jusqu'à un `console.log`). Une alerte dans `scripts/` ou `.github/` se corrige dans la PR ; une alerte dans `docs/` suit `A-277`.

## La procédure du secret, pour le produit

Ce que fait l'administrateur du dépôt, une fois, et de préférence **avant la fusion de la PR** : la fusion pousse sur `main` et joue le workflow ; sans secret, ce premier passage est rouge (visible, sans effet sur les PR).

1. **La liste.** L'architecte la prend dans son relevé privé, sur sa machine, hors du dépôt (la section des valeurs sensibles connues). Il en tire les lignes du format ci-dessous et les remet à l'administrateur par un canal privé. **La liste ne passe jamais par le dépôt, une PR, un commit, un commentaire, une issue ni un journal de CI.** L'architecte peut la donner à la session qui code ce ticket par `send_message`, canal privé entre sessions, comme pour les tickets 111 et 124 ; la session la garde hors du dépôt (un fichier temporaire hors de l'arbre, supprimé à la fin).
2. **Le format**, exactement : UTF-8, une entrée par ligne, `<catégorie> <forme>`, la catégorie parmi `personne`, `depot`, `sigle`, `secteur`, puis une espace, puis la forme ; chaque forme fléchie sur sa ligne ; les formes de plusieurs mots s'écrivent avec leurs espaces ; ni préfixe, ni forme de moins de trois lettres ; les lignes vides et celles qui commencent par `#` sont ignorées. Exemple, avec des mots fictifs :

   ```text
   # mots fictifs : la vraie liste ne s'écrit jamais ici
   personne zorglub
   depot carnet-du-pilote
   sigle ZZQX
   secteur elephantine
   secteur elephantines
   ```

   Trois catégories de mots **n'y entrent pas**, parce que le dépôt les garde et qu'en mots entiers elles rougiraient tout l'arbre : les trigrammes de domaine du premier projet (ils trouveraient les trigrammes génériques que le ticket 111 garde) ; le nom du produit de lecture (il reste, `P-67` (2) : il nomme un skill et un paquet publié) ; le nom de l'organisation (elle est l'auteur et la titulaire, `P-67` (4)). Les accents et la casse n'ont pas à être écrits sous toutes leurs formes : la recherche les ignore.
3. **La création.** Sur GitHub, dans le dépôt : **Settings**, **Secrets and variables**, **Actions**, **New repository secret** ; **Name** : `DEPOT_PUBLIC_MOTS` ; **Secret** : les lignes, collées telles quelles ; **Add secret**. Un administrateur qui préfère la ligne de commande joue, sur sa machine, `gh secret set DEPOT_PUBLIC_MOTS --repo MAJ-agency/skills < <fichier hors du dépôt>`.
4. **La vérification.** **Actions**, le workflow du banc (son `name:`), **Run workflow** sur `main` (c'est le `workflow_dispatch`) : le job est vert, et son journal ne montre que le bilan, `<n> entrées, <m> fichiers lus, 0 trouvaille`, où `<n>` est le nombre de lignes utiles collées. Aucun mot de la liste n'apparaît dans le journal : l'administrateur le lit en entier pour s'en assurer. Un `<n>` différent du nombre de lignes collées dit une ligne mal comptée ; une sortie 2 dit le numéro de la ligne fautive.
5. **La mise à jour.** Une forme neuve : **Settings**, **Secrets and variables**, **Actions**, le secret, **Update secret** (la valeur entière se recolle), puis **Run workflow** à nouveau. Une trouvaille, en 1 : le journal donne fichier, ligne, rang et catégorie ; l'architecte retrouve le mot chez lui par le rang, et la correction passe par une PR ordinaire, qui ne nomme pas le mot.

## Quand le ticket est fait

Chaque point se vérifie sur l'arbre de la PR seule (« Vérification »).

1. `pnpm test` joue la couche 1 sur tout l'arbre suivi et passe ; chaque règle de la décision 2 a son test, avec un jouet refusé et sa variante voisine admise, et chaque exception est déclarée par chemin et par valeur, avec sa raison.
2. La couche 1 ne contient aucun mot privé, ni en clair ni en empreinte neuve ; `scripts/noms-de-projets.mjs` est inchangé et s'applique à tout l'arbre (décision 3).
3. La couche 1 lit l'arbre extrait (`git ls-files`), jamais `origin/main`, et le banc le dit en commentaire avec la raison de la décision 4.
4. Le script de la couche 2 tient les cas de la décision 5, chacun prouvé par un test de `pnpm test` sur des mots fictifs : casse, accents (forme sans accent contre texte accentué, en majuscules et décomposé), mot entier (le pluriel non listé ne compte pas), forme de plusieurs mots, CRLF, dernière ligne sans fin, chemin qui porte la forme (rendu par son numéro), chemin qui porte la forme alors que la trouvaille est dans le texte, et erreur de lecture d'un tel fichier (le chemin n'apparaît dans aucun message, seul son numéro), `--fichier`, secret absent, vide, mal formé, catégorie inconnue (sortie 2, numéro de ligne seul) ; dans chaque cas, la sortie standard et l'erreur standard réunies ne contiennent pas la forme fictive, casse et accents ignorés.
5. Le script n'est joué par aucun banc avec un vrai secret : chaque appel passe un `env` explicite où `DEPOT_PUBLIC_MOTS` est vidé ou posé à une valeur jouet (décision 5) ; la couche 1 et le module partagé ne lisent jamais `process.env` ; `pnpm test` joué avec `DEPOT_PUBLIC_MOTS` posé à une valeur jouet rend le même résultat que sans.
6. Le workflow neuf tient la décision 6, prouvé par le test neuf de `scripts/depot.test.mjs` et par les deux tests existants qui lisent tous les workflows.
7. Les quatre formes de l'adjectif du secteur et les cinq identifiants de tâche planifiée sont remplacés (décision 7) ; la couche 2, jouée par la session avec la liste que l'architecte lui donne, rend 0 sur l'arbre de la PR.
8. Aucun commit, corps de PR ni commentaire de la PR ne porte une valeur privée, une ligne `Claude-Session:` ni un identifiant de session réel (décision 8).
9. La version est la suivante de `main` au troisième chiffre, avec sa note (décision 9) ; la note dit que l'historique n'est pas lu.
10. CodeQL est nommé dans la PR comme contrôle attendu, à côté de `bancs`, et ne lève aucune alerte neuve (décision 10).
11. `README.md` (§ « Ajouter un skill », à la règle d'écriture, l. 211 à `8e2d779`) et `docs/agents/issue-tracker.md` (« Public repository ») disent en une phrase chacun que la règle d'écriture est gardée par les deux couches, et renvoient à ce ticket pour le secret.
12. La PR dit : les comptes par catégorie avant et après, sans valeur ; chaque ligne que les recherches rendent encore, avec son sort ; les exceptions déclarées du banc.

## Où

Lignes et comptes lus sur `origin/main` à `8e2d779` (plugin 9.3.2). À relire sur `origin/main` au moment de l'exécution (`A-273` (3)) ; les tableaux sont des exemples, les recherches font foi (`A-275` (1)).

**Les recherches**, jouées par la session depuis la racine, sur `origin/main` en commençant, puis sur l'arbre de sa PR ; chaque ligne rendue est traitée ou écartée, avec sa raison dans la PR. `<liste>` est le fichier de la liste privée que l'architecte donne par message, hors du dépôt.

```bash
git fetch origin main && git switch --detach origin/main
# 1. identifiants de plateforme : session (le fictif seul, cinq fichiers), environnement, tâche planifiée
git grep -c -I -E "session_0[0-9A-Za-z]{20,}"
git grep -n -I -E "\b(env|trig)_01[0-9A-Za-z]{16,}" | cut -d: -f1,2
# 2. Responsable:, en début de ligne, après une puce ou un préfixe de correctif
git grep -n -I -E "^[[:space:]>*+-]*Responsable *:" | cut -c1-160
# 3. branche à initiales ; contextes d'identifiant ; contextes en chemin
git grep -c -I -E "\bclaude-[a-z]+-[A-Za-z0-9-]+/"
git grep -h -o -I -E "\b(RULE|SPEC|ADR|DSG|DOC|REQ)_[A-Z][A-Z0-9]*_" | sort | uniq -c
git grep -h -o -I -E "docs/(metier/regles|demandes)/[a-z]+/" | sort | uniq -c
# 4. adresses hors domaines réservés et adresses de service
git grep -n -o -I -E "[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}" | grep -v -E "@(example\.(org|com|net)|[A-Za-z0-9.-]+\.(invalid|test|example|localhost))$" | grep -v -E ":(noreply@github\.com|noreply@anthropic\.com|git@github\.com)$"
# 5. auteur et titulaire
git grep -n -E '"name"|Copyright' -- .claude-plugin LICENSE
# 6. les empreintes de la PR 1 sur tout l'arbre (attendu : rien)
git ls-files -z | xargs -0 node -e 'import("./scripts/noms-de-projets.mjs").then(({nomsDeProjets})=>{const fs=require("fs");for(const f of process.argv.slice(1)){let t="";try{t=fs.readFileSync(f,"utf8")}catch{}if(nomsDeProjets(f+"\n"+t).length)console.log(f)}})'
# 7. la liste privée, mots entiers, casse et accents ignorés : la couche 2 elle-même, une fois écrite
DEPOT_PUBLIC_MOTS="$(cat <liste>)" node scripts/<script de la couche 2>.mjs
# 8. aucun banc n'exige les quatre phrases de la décision 7 (attendu : les quatre fichiers eux-mêmes ; le gabarit regle.md l. 37, sans la forme ; et socle-monorepo/references/tickets/3-client-et-forme-de-l-authentification.issue.md l. 21, « obligation légale selon le contexte », sans la forme : ces deux-là restent tels quels)
git grep -n -E "sans rapport avec le logiciel|obligation légale" -- scripts skills | cut -c1-160
# 9. les lignes d'attribution de l'historique (comptées pour la note, jamais corrigées)
git log origin/main --format=%B | grep -c -E "^Claude-Session: .*session_0"
```

La recherche 7 se joue aussi **avant** d'écrire le script, par une boucle Node sur `git ls-files` qui normalise comme la décision 5 : c'est ainsi qu'a été fait le relevé. Jamais `git grep -i -f <liste>` seul : il ne prend pas les accents.

**Les fichiers** (exemples)

| Fichier | Ce qui change |
| --- | --- |
| `scripts/<couche 1>.test.mjs` (neuf, par exemple `scripts/depot-public.test.mjs`) | la couche 1 et les tests de ses règles ; il importe les lecteurs purs du module partagé |
| `scripts/<module>.mjs` (neuf, par exemple `scripts/depot-public.mjs`) | les lecteurs purs, partagés par les deux couches : liste des fichiers suivis, normalisation, découpage en mots, règles génériques, lecture du secret, recherche des formes |
| `scripts/<couche 2>.mjs` (neuf, par exemple `scripts/depot-public-mots.mjs`) | le point d'entrée de la couche 2 : lit `DEPOT_PUBLIC_MOTS`, sort en 0, 1 ou 2 |
| `.github/workflows/<workflow>.yml` (neuf) | décision 6 |
| `scripts/depot.test.mjs` | le test du workflow neuf (décision 6) |
| `scripts/points-d-entree.test.mjs` | la couche 2 dans `SCRIPTS` (décision 5, « Le point d'entrée ») |
| `skills/chaine/anchorpost/SKILL.md` l. 66, `skills/chaine/anchorpost/references/rules/anchorpost.md` l. 21, `skills/monorepo/socle-monorepo/references/methode/nomenclature.md` l. 190, `skills/monorepo/socle-monorepo/references/methode/pare-feu-ci.md` l. 83 | décision 7 |
| `docs/issues/gouverner-nos-boucles/map.md` l. 170, 172, 1073, 1168 | décision 7 |
| `README.md`, `docs/agents/issue-tracker.md` | une phrase chacun (critère 11) |
| `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md` | décision 9 |

## Surfaces

| Surface | Preuve |
| --- | --- |
| une PR qui ramène un identifiant de session, d'environnement ou de tâche planifiée, une ligne `Responsable:` nominative, une branche à initiales, un contexte réel, une adresse réelle, un autre auteur ou un nom de projet connu par empreinte rougit, fourche comprise | `pnpm test` (couche 1) ; « Vérification », mutations 1 à 6 |
| la couche 1 ne grave aucun mot privé, et garde les empreintes de la PR 1 sans en ajouter | « Vérification », 2 et 3 |
| la couche 2 trouve une forme quelles que soient la casse et les accents, en mot entier, et n'écrit jamais le mot | les tests de la couche 2 sur des mots fictifs ; « Vérification », 4 et mutation 7 |
| un secret absent fait échouer le workflow sur `main`, jamais une PR | le test du workflow (déclencheurs) ; le test du point d'entrée (sortie 2) |
| le workflow a ses `permissions` minimales, aucun `pull_request_target`, le secret dans un seul `env:` | le test neuf de `scripts/depot.test.mjs`, et les deux tests existants sur tous les workflows |
| l'arbre est propre au moment de la PR | « Vérification », 1 et 4 |
| la version est un correctif, avec sa note | « Vérification », 6 |

## Vérification

Sur l'arbre de la PR seule, à sa racine ; chaque commande rend ce que dit son commentaire.

```bash
# 1. la suite, couche 1 comprise : verte
env -u NODE_PATH timeout 1800 pnpm test
# 2. aucun banc ne joue le script avec le secret de son environnement
#  a. les appels du script dans les bancs : seulement la fonction de lancement du banc de la couche 2 et l'entrée de SCRIPTS, chacune avec son env explicite (lues à la main)
git grep -n -E "<script de la couche 2>|DEPOT_PUBLIC_MOTS" -- 'scripts/*.test.mjs'
#  b. la couche 1 et le module partagé ne lisent pas l'environnement : vide
git grep -n "process.env" -- scripts/<module>.mjs scripts/<couche 1>.test.mjs
#  c. une valeur jouet dans l'environnement ne change rien : vert, comme sans
DEPOT_PUBLIC_MOTS="sigle ZZQX" env -u NODE_PATH node --test scripts/<couche 1>.test.mjs scripts/points-d-entree.test.mjs
#  d. aucune empreinte neuve : vide
git diff origin/main...HEAD -- scripts/noms-de-projets.mjs
git diff origin/main...HEAD -- scripts | grep -E "^\+.*\b[0-9a-f]{64}\b"
# 3. la valeur fictive n'a pas gagné de fichier : les cinq du relevé
git grep -l -I -E "session_0[0-9A-Za-z]{20,}"
# 4. la couche 2 sur l'arbre de la PR, avec la liste de l'architecte : sortie 0, et sa sortie ne contient aucune forme
DEPOT_PUBLIC_MOTS="$(cat <liste>)" node scripts/<script de la couche 2>.mjs > sortie.txt 2>&1; echo "sortie $?"
node -e 'const n=s=>s.normalize("NFD").replace(/\p{M}/gu,"").toLowerCase();const fs=require("fs");const o=n(fs.readFileSync("sortie.txt","utf8"));for(const l of fs.readFileSync(process.argv[1],"utf8").split("\n")){const f=n(l.replace(/^\S+ /,"")).trim();if(f&&!l.startsWith("#")&&o.includes(f))console.log("forme dans la sortie")}' <liste>; rm sortie.txt
# 5. le workflow : deux déclencheurs, lecture seule, pas de pull_request_target
grep -n -E "^on:|push:|workflow_dispatch|pull_request|permissions|contents:|persist-credentials|DEPOT_PUBLIC_MOTS" .github/workflows/<workflow>.yml
# 6. version : la suivante au troisième chiffre, et sa note en tête
git diff origin/main...HEAD -- .claude-plugin/plugin.json; head -8 NOTES-DE-VERSION.md
# 7. les messages de commit : ni valeur privée, ni ligne Claude-Session:, ni identifiant de session (vide)
git log origin/main..HEAD --format=%B | grep -E "^Claude-Session:|session_0[0-9A-Za-z]{20,}"
T=$(mktemp -d)   # hors du dépôt
git log origin/main..HEAD --format=%B > $T/pr.txt
gh pr view <n> --json body,comments --jq '.body, .comments[].body' >> $T/pr.txt   # sans gh : le corps et les commentaires lus par l'outil GitHub, écrits dans $T/pr.txt
DEPOT_PUBLIC_MOTS="$(cat <liste>)" node scripts/<script de la couche 2>.mjs --fichier $T/pr.txt; echo "sortie $?"   # sortie 0
rm -r $T
# 8. CodeQL : ses analyses lues sur la PR, aucune alerte neuve
```

Mutations, chacune seule, le fichier remis après ; chacune rougit `pnpm test`, sauf la 7, qui fait sortir la couche 2 en 1 :

1. un identifiant de session fabriqué (`session_0` suivi de 22 lettres) dans une ligne de `docs/` ;
2. l'identifiant fictif de `verdict.md` copié dans un sixième fichier ;
3. une ligne `Responsable:` qui nomme un jouet (« Camille Martin ») dans une carte de `docs/programmes/` ;
4. un contexte inventé (`RULE_`, un sigle hors de la liste, `_PAY-1`) dans un ticket ;
5. une adresse d'un domaine non réservé dans un `SKILL.md` ;
6. `author.name` de `plugin.json` changé ;
7. une des quatre formes de la décision 7 remise, avec ses accents d'origine, la couche 2 jouée avec la liste : sortie 1, la ligne donne fichier, ligne, rang et `secteur`, et la seconde commande de la « Vérification » 4 ne trouve pas la forme dans la sortie.

## Limite

Toute PR qui touche le module partagé, le script de la couche 2 ou le workflow neuf touche du code qui tourne **avec le secret**, sur `main`, après sa fusion : un tel changement pourrait écrire la liste dans le journal public. Le banc n'en voit qu'une partie (les tests sur mots fictifs, le test du workflow). Une telle PR passe donc par la contre-relecture de l'architecte, qui lit ces fichiers et le note dans son verdict. Sans `CODEOWNERS` ni règle de protection qui l'exige (admin, hors du programme), rien d'autre ne tient cette limite : la PR de ce ticket la dit, et la note de version aussi.

## Ce que le ticket ne fait pas

- **La ligne `docs/issues/perimetre-fige/issues/2-declaration-et-controle-du-perimetre.issue.md` l. 169** (un libellé faux, l'architecte nommé deux fois et le mauvais programme) : la PR #214 de l'architecte de « périmètre figé » la corrige. Si #214 est fusionnée quand la session commence, il n'y a rien à faire ; sinon la session le vérifie sur `main` et ne touche pas cette ligne tant que #214 est ouverte. #214 touche aussi `docs/programmes/perimetre-fige.programme.md` : si elle entre dans `main` avant la PR 3, la session fusionne `main` dans sa branche (jamais un rebase) et rejoue la couche 1. Aucun motif générique ne tient ce libellé : il ne nomme rien de privé.
- **La réécriture de l'historique**, des messages de commit, des branches, des PR et de leurs commentaires (`P-63` (2)) : les deux couches lisent l'arbre seul.
- **Une règle sur les coûts**, le nom du produit de lecture ou les trigrammes de domaine : ils restent (`P-67` (1) et (2), ticket 111).
- **Les dépôts des projets** : le banc et le workflow sont propres au dépôt `skills` ; aucun skill ne les pose.
- **La configuration de CodeQL** et la protection de `main` (admin, hors du programme, `A-277`) : le workflow neuf n'est pas un contrôle exigé ; seul `bancs` l'est.
- **L'alignement de la copie de `docs/issues/standard-documentation/preuve-suffisante.spec.md`** (`A-276` (3)) : c'est le ticket qui suit celui-ci.
- **Les annexes** sous `docs/` : une trouvaille dans une annexe s'écarte par une exception déclarée, jamais par une retouche de la preuve (`A-277`).

## Ce qui reste ouvert, hors du ticket

- **Question au produit** : la ligne `Claude-Session:` des commits. Ce ticket et le ticket 124 l'omettent dans leurs propres commits (décision 8) ; les autres PR du dépôt la portent encore, et chaque squash la recopie sur `main`, dans l'historique public. L'omettre pour toutes les PR de ce dépôt, ou la garder, est une décision du produit ; elle ne bloque pas ce ticket.

## Comments

- 2026-11-29 — Écrit par un agent rédacteur, sur l'arbre que laisse la PR 2 (`origin/main` à `8e2d779`, plugin 9.3.2). Relevé par catégorie, sans valeur ; la liste privée reste hors du dépôt. Trouvailles du relevé : les quatre formes de l'adjectif du secteur, les cinq identifiants de tâche planifiée de `map.md`. La ligne de `perimetre-fige` l. 169 sortie du ticket : corrigée par #214. `ready-for-agent`, sous réserve de la contre-relecture et de l'ordre de l'architecte.
- 2026-11-29 — Premier tour de relecture, 22 écarts.
