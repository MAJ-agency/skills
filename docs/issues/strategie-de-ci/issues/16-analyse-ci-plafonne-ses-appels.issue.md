# `analyse-ci` plafonne ses appels à GitHub

Status: Fait — PR MAJ-agency/skills#408
Type: bug
Modèle: sonnet — un seul script et son banc, qui a déjà un faux `gh`.
Blocked by: —
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/analyse-ci/` (`SKILL.md`, `scripts/analyse-ci.mjs` et son banc), `skills/chaine/architecte/SKILL.md` (§ 1), `scripts/analyse-ci-textes.test.mjs`, `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`

Spec : [`../strategie-de-ci.spec.md`](../strategie-de-ci.spec.md) (A-17, A-34). Suite du ticket [6](6-skill-analyse-ci.issue.md).

## Le défaut

1. **Aucun plafond d'appels.** Le 2026-12-30, une lecture sur un projet de plus de mille PR fusionnées en 14 jours a contribué à épuiser la limite horaire d'appels du compte, que toutes les sessions partagent. La part exacte de cette lecture n'est pas mesurée. Le script n'annonce rien, ne lit pas la limite et rejoue une fois tout appel refusé, même par la limite.

   Appels comptés dans le code de la 10.10.0, au minimum et sans échec :

   | Lecture | GitHub Actions | CircleCI |
   | --- | --- | --- |
   | Toutes les PR du dépôt, depuis l'origine | 1 pour 100 PR | 1 pour 100 PR |
   | `lecture`, par PR fusionnée | 2 (événements, runs) | 2 (événements, commits), et 1 par sommet |
   | `lecture`, par run | 1 par run complet (ses jobs) | — |
   | `complete`, par PR fusionnée | 4 (commits et fichiers en plus) | 4 (fichiers et statuts du commit de fusion en plus), et 1 par sommet |
   | `complete`, par run | 1 par run, quel que soit son état, et 1 si un push forcé a retiré son sommet | — |

   Par ce calcul, mille PR à deux runs complets chacune coûtent environ 4 000 appels en `lecture` sous GitHub Actions.
2. **La limite restante, telle que GitHub la rend, peut tromper.** Le 2026-12-30, de 08 h 25 à 08 h 31 UTC, dans une session cloud, `gh api rate_limit` rendait pour `core` une limite de 15 000 et un reste de 14 273, puis de 14 020. Au même moment, GitHub refusait la plupart des appels REST par un 403 « API rate limit exceeded for user ID … ». Le chiffre lu n'était donc pas celui de la limite du compte. La cause n'est pas établie.
3. **Le workflow sans run se découvre à la fin.** Quand un autre workflow appelle le `ci.yml` lu, ce fichier n'a aucun run à son nom. Le script lit pourtant toutes les PR avant de rendre « inconnu ».

## Ce qui est à faire

1. **Voir d'abord si le workflow a des runs**, sous GitHub Actions. Après la liste des PR et avant de lire la première : un appel aux runs `pull_request` du workflow, créés depuis l'ouverture de la plus ancienne PR à lire, avec `per_page=1`. Si `total_count` vaut 0, le script rend tout de suite la sortie actuelle de ce cas, avec son message : `--workflow`, et les workflows lancés par `pull_request`. Elle ne parle pas d'échantillon : ce n'est pas le cas « aucune PR lue » du point 5. En `complete` aussi, le script s'arrête avant de lire une PR : chaque indicateur qui en dépend est « inconnu », la part des PR de documentation seule comprise. Sans PR fusionnée dans la période, cet appel ne part pas, et la sortie ne change pas. Si cet appel échoue, la lecture continue, sauf au cas du point 6.

   La liste des workflows lancés par `pull_request` n'est lue que dans ce cas, un `total_count` à 0. La lecture de cette liste après la boucle des PR disparaît. Si aucune PR lue n'a de run hors de ce cas, les indicateurs restent « inconnu », et le message le dit sans citer les autres workflows.
2. **Le plafond fixe** : 1 000 appels, quelle que soit la limite lue. `--appels <n>`, un entier à partir de 1, remplace 1 000. Chaque appel compte, une relance comprise, `rate_limit` exclu.
3. **La limite restante ne peut que baisser le plafond.** Le script la lit avant toute autre lecture, par `gh api --method GET rate_limit`, qui ne compte pas dans la limite : `resources.core.remaining` et `reset`.
   - La moitié du reste est sous le plafond fixe : elle le remplace. Elle s'arrondit à l'entier inférieur, et vaut 1 au moins.
   - Le reste est à zéro : le script s'arrête en erreur, sortie 2, sans rapport. La sortie d'erreur le dit et donne l'heure UTC de la remise à zéro.
   - Le reste est plus haut, ou illisible : le plafond fixe ne bouge pas. Un `rate_limit` lui-même refusé, limite atteinte comprise, est « illisible » : la lecture continue.
4. **Annoncer**, sur la sortie d'erreur et avant de lire les PR : le nombre de PR fusionnées, les appels prévus pour les lire et le plafond. Le reste lu n'est écrit que s'il a baissé le plafond, avec la mention « lu, non garanti ». La sortie ne dit jamais que la limite suffit. Sous GitHub Actions, la prévision est le nombre de PR multiplié par le coût du tableau, plus le `total_count` du point 1. Si l'appel du point 1 a échoué, elle s'écrit « au moins <PR × coût> ». Sous CircleCI, le nombre de sommets n'est pas connu d'avance : elle s'écrit « au moins », avec un sommet par PR, soit 3 appels par PR en `lecture` et 5 en `complete`.
5. **L'échantillon.**
   - Les PR se lisent dans l'ordre d'une empreinte SHA-256 de `<dépôt>#<numéro>` : le même ordre à chaque lecture, sans lien avec leur date. La taille de l'échantillon peut varier un peu d'une lecture à l'autre, parce que plusieurs PR se lisent en parallèle.
   - Au plafond, le script ne commence plus aucune PR et finit celles qui sont en cours, qui peuvent le dépasser de peu.
   - Lire une PR comprend toutes ses lectures, celles que le code joue aujourd'hui après la boucle comprises : les sommets retirés par un push forcé et, sous CircleCI, les statuts du commit de fusion.
   - Les lectures qui ne portent pas sur une PR se font avant et comptent dans le plafond, relances comprises. Elles se font en entier, même au-delà du plafond : aucune PR n'est alors lue.
   - Les indicateurs, les parts et les comptes ne portent que sur les PR lues. La sortie l'écrit en tête et sur chaque indicateur : « échantillon : <n> PR sur <N> ». Aucun total n'est extrapolé.
   - Aucune PR lue : chaque indicateur est « inconnu », et aucun compte ne s'écrit à zéro.
   - Les seuils se comparent comme sur une lecture entière, et la ligne « analyse complète à lancer » porte la taille de l'échantillon.
   - Toutes les PR lues : le mot « échantillon » n'apparaît pas.
6. **S'arrêter au premier refus pour limite atteinte**, à n'importe quel moment et quel que soit le reste lu au point 3. Une réponse 403 ou 429 dont le message parle de limite d'appels (`rate limit`) n'est pas rejouée, et aucun nouvel appel ne part, ceux en attente compris. Le script s'arrête en erreur, sortie 2, sans rapport ni compte partiel. La sortie d'erreur cite le refus. L'heure de la remise à zéro ne s'écrit pas : le reste lu n'est pas fiable. Un 403 d'une autre cause se traite comme aujourd'hui.
7. **Les textes.** Le `SKILL.md` dit le plafond, `--appels`, la limite partagée par les sessions, le reste lu qui ne garantit rien, l'arrêt en erreur au premier refus, et la façon de lire un échantillon ; `argument-hint` porte l'option. `architecte/SKILL.md`, § 1, demande d'écrire la taille de l'échantillon avec les indicateurs.
8. **La version** : la mineure suivante de `main`, avec sa note.

## Tests attendus

Sauf mention contraire, dans `skills/chaine/analyse-ci/scripts/analyse-ci.test.mjs`, sur son faux `gh`, qui apprend `rate_limit` et le `total_count` des runs.

| Comportement | Preuve |
| --- | --- |
| Des PR fusionnées et un workflow sans run : la sortie actuelle, « inconnu », avec `--workflow` et les workflows de `pull_request`, sans le mot « échantillon » ; aucun appel ne porte sur une PR ; en `complete`, la part des PR de documentation seule est « inconnu » aussi | le test actuel « aucun run lu alors que des PR le sont », étendu au relevé des appels et à `complete` |
| Un `total_count` au-dessus de 0, ou illisible, et aucun run sur les PR lues : « inconnu », le message ne cite aucun autre workflow, et leur liste n'est pas lue | test neuf |
| Aucune PR fusionnée : la sortie actuelle, et aucun appel aux runs | le test actuel « aucune PR fusionnée : les indicateurs sont inconnus, jamais zéro », étendu au relevé des appels |
| Un run créé avant la période, d'une PR fusionnée pendant : la lecture a lieu | test neuf |
| L'appel du point 1 en échec : la lecture continue, et la prévision s'écrit « au moins <PR × coût> » | test neuf |
| Le plafond vaut 1 000 ou `--appels`, même avec un reste de 14 000 ; la moitié du reste quand elle est plus basse : 7 pour un reste de 15, 1 pour un reste de 1 ; `--appels` à zéro, négatif ou mal écrit est refusé | test neuf |
| `rate_limit` illisible, ou refusé par un 403 « API rate limit exceeded » : 1 000 appels au plus, et la lecture continue ; reste à zéro : aucune autre lecture, aucun rapport, le message et l'heure de remise à zéro sur la sortie d'erreur, sortie 2 | test neuf |
| L'annonce donne les PR, les appels prévus et le plafond, avant le premier appel sur une PR ; « au moins » sous CircleCI, avec 3 appels par PR en `lecture` et 5 en `complete` ; le reste n'y est que s'il a baissé le plafond, avec « lu, non garanti » | test neuf |
| Le nombre d'appels annoncé égale celui du relevé, pour les appels sur les PR, sur un dépôt dont tous les runs sont complets et tiennent en une page | test neuf, en `lecture` et en `complete` |
| Les relances et les lectures hors PR comptent dans le plafond, et ces lectures précèdent toutes la première PR ; elles se font en entier même au-delà du plafond | test neuf, sur le relevé des appels, en `lecture` et en `complete` |
| `--appels 1` : aucune PR lue, chaque indicateur est « inconnu », aucun compte à zéro | test neuf |
| Au plafond : chaque PR commencée est lue en entier, aucune autre ne l'est, et les indicateurs sont ceux de ces seules PR | test neuf, sous les deux CI |
| Le même dépôt lu deux fois commence ses PR dans le même ordre, celui des empreintes calculé par le test ; le jeu de PR est choisi pour que cet ordre diffère de l'ordre d'ouverture et de son inverse | test neuf |
| La taille de l'échantillon est écrite en tête, sur chaque indicateur et sur le signal ; elle est absente d'une lecture entière | test neuf |
| Reste lu de 14 000, et appels refusés par un 403 « API rate limit exceeded » : un seul essai, plus aucun appel ne part, sortie 2, le refus cité sur la sortie d'erreur sans heure de remise à zéro, rien sur la sortie standard. Le même résultat dès le premier appel et au milieu des PR | test neuf, en ligne de commande |
| Un 429 pour la même cause : de même ; un 502 et un 403 d'une autre cause : rejoués une fois | test neuf |
| Le script n'appelle `gh` que par `api --method GET` | le test actuel sur la ligne de commande |
| Les textes du point 7 | `scripts/analyse-ci-textes.test.mjs`, test neuf |
| La première note est celle de la version de `plugin.json` | `scripts/depot.test.mjs`, ses tests actuels |
| La version monte | sans test : aucun contrôle du dépôt ne la compare à celle de `main` ; lue sur le diff de la PR |
| La limite réelle de GitHub, telle que `gh` la rend | sans test : lue sur une lecture de `skills`, que la PR donne avec les appels annoncés et les appels faits |

## Hors périmètre

- Les seuils eux-mêmes (A-27).
- La cause de l'écart entre le reste lu et la limite réelle.
- Un cache des lectures entre deux sessions.
- Les appels des autres scripts de la chaîne.

## Comments

2026-12-30 — Relu seul trois fois avant le code : 9, 4, puis 3 bloquants, tous corrigés. Les dernières corrections ont été relues par l'architecte, sans nouveau passage — maj-skills:axe-de-relecture, Sonnet

2026-12-30 — Choix pris en codant, hors de ce que le ticket écrit :

- La ligne « Refusés sans démarrer » ne porte pas la taille de l'échantillon : elle n'est pas un des indicateurs, et la tête de la sortie la donne.
- `rate_limit` n'est pas rejoué : un échec le rend « illisible ».
- La recherche du fichier de la CI se fait en deux appels l'un après l'autre, pour qu'aucun second appel ne soit parti au premier refus.
- Sous GitHub Actions, un commit de fusion porté par deux PR lues ne compte ses runs d'après fusion qu'une fois.
