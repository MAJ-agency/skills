# `analyse-ci` plafonne ses appels à GitHub

Status: needs-triage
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
2. **Le workflow sans run se découvre à la fin.** Quand un autre workflow appelle le `ci.yml` lu, ce fichier n'a aucun run à son nom. Le script lit pourtant toutes les PR avant de rendre « inconnu ».

## Ce qui est à faire

1. **Voir d'abord si le workflow a des runs**, sous GitHub Actions. Après la liste des PR et avant de lire la première : un appel aux runs `pull_request` du workflow, créés depuis l'ouverture de la plus ancienne PR à lire, avec `per_page=1`. Si `total_count` vaut 0, le script rend tout de suite les indicateurs « inconnu », avec le message actuel : `--workflow`, et les workflows lancés par `pull_request`. Sans PR fusionnée dans la période, rien ne change. Si cet appel échoue, la lecture continue.
2. **Lire la limite** par `gh api --method GET rate_limit`, qui ne compte pas dans la limite : `resources.core.remaining` et `reset`. Illisible : le script le dit et garde le plafond du point 3. À zéro : il s'arrête avant toute autre lecture, et donne l'heure UTC de la remise à zéro.
3. **Le plafond** : 1 000 appels, ou la moitié de ce qui reste si c'est moins. `--appels <n>`, un entier à partir de 1, remplace 1 000 ; la moitié de ce qui reste borne toujours. Chaque appel compte, une relance comprise, `rate_limit` exclu.
4. **Annoncer**, sur la sortie d'erreur et avant de lire les PR : le nombre de PR fusionnées, les appels prévus pour les lire, le plafond et ce qui reste de la limite. Sous GitHub Actions, la prévision est le nombre de PR multiplié par le coût du tableau, plus le `total_count` du point 1. Sous CircleCI, le nombre de sommets n'est pas connu d'avance : la prévision s'écrit « au moins ».
5. **L'échantillon.**
   - Les PR se lisent dans l'ordre d'une empreinte SHA-256 de `<dépôt>#<numéro>` : le même ordre à chaque lecture, sans lien avec leur date.
   - Au plafond, le script ne commence plus aucune PR et finit celles qui sont en cours, qui peuvent le dépasser de peu.
   - Lire une PR comprend toutes ses lectures, celles que le code joue aujourd'hui après la boucle comprises : les sommets retirés par un push forcé et, sous CircleCI, les statuts du commit de fusion.
   - Les lectures qui ne portent pas sur une PR se font avant et comptent dans le plafond.
   - Les indicateurs, les parts et les comptes ne portent que sur les PR lues. La sortie l'écrit en tête et sur chaque indicateur : « échantillon : <n> PR sur <N> ». Aucun total n'est extrapolé.
   - Aucune PR lue : chaque indicateur est « inconnu ».
   - Les seuils se comparent comme sur une lecture entière, et la ligne « analyse complète à lancer » porte la taille de l'échantillon.
   - Toutes les PR lues : le mot « échantillon » n'apparaît pas.
6. **S'arrêter à la limite.** Une réponse 403 ou 429 qui parle de limite d'appels (`rate limit`) n'est pas rejouée, et aucun nouvel appel ne part. Chaque indicateur qui en dépend est « inconnu », et la sortie donne l'heure de la remise à zéro. Un 403 d'une autre cause se traite comme aujourd'hui.
7. **Les textes.** Le `SKILL.md` dit le plafond, `--appels`, la limite partagée par les sessions et la façon de lire un échantillon ; `argument-hint` porte l'option. `architecte/SKILL.md`, § 1, demande d'écrire la taille de l'échantillon avec les indicateurs.
8. **La version** : la mineure suivante de `main`, avec sa note.

## Tests attendus

Sauf mention contraire, dans `skills/chaine/analyse-ci/scripts/analyse-ci.test.mjs`, sur son faux `gh`, qui apprend `rate_limit` et le `total_count` des runs.

| Comportement | Preuve |
| --- | --- |
| Des PR fusionnées et un workflow sans run : « inconnu », le message cite `--workflow` et les workflows de `pull_request`, et aucun appel ne porte sur une PR | le test actuel « aucun run lu alors que des PR le sont », étendu au relevé des appels |
| Un run créé avant la période, d'une PR fusionnée pendant : la lecture a lieu | test neuf |
| L'appel du point 1 en échec : la lecture continue | test neuf |
| Le plafond vaut 1 000, la moitié du reste ou `--appels` ; `--appels` à zéro, négatif ou mal écrit est refusé | test neuf |
| `rate_limit` illisible : dit, et 1 000 appels au plus ; limite à zéro : aucune autre lecture, et l'heure de remise à zéro | test neuf |
| L'annonce donne les PR, les appels prévus, le plafond et le reste, avant le premier appel sur une PR ; « au moins » sous CircleCI | test neuf |
| Le nombre d'appels annoncé égale celui du relevé, pour les appels sur les PR, sur un dépôt dont tous les runs sont complets et tiennent en une page | test neuf, en `lecture` et en `complete` |
| Au plafond : chaque PR commencée est lue en entier, aucune autre ne l'est, et les indicateurs sont ceux de ces seules PR | test neuf, sous les deux CI |
| Le même dépôt lu deux fois donne le même échantillon ; ses PR ne sont pas les plus récentes seules | test neuf |
| La taille de l'échantillon est écrite en tête, sur chaque indicateur et sur le signal ; elle est absente d'une lecture entière | test neuf |
| Un refus pour limite atteinte, en 403 et en 429 : un seul essai, plus aucun appel, « inconnu » et l'heure ; un 502 et un 403 d'une autre cause : rejoués une fois | test neuf |
| Le script n'appelle `gh` que par `api --method GET` | le test actuel sur la ligne de commande |
| Les textes du point 7 | `scripts/analyse-ci-textes.test.mjs`, test neuf |
| La version et sa note | `scripts/depot.test.mjs`, ses tests actuels |
| La limite réelle de GitHub, telle que `gh` la rend | sans test : lue sur une lecture de `skills`, que la PR donne avec les appels annoncés et la limite lue avant et après |

## Hors périmètre

- Les seuils eux-mêmes (A-27).
- Un cache des lectures entre deux sessions.
- Les appels des autres scripts de la chaîne.

## Comments
