# Le capitaine ne fusionne pas sur un pipeline CircleCI qui n'a pas vu la PR : il en déclenche un

Status: ready-for-agent
Type: task
Modèle: opus
Blocked by: —
Dépendances: aucune nouvelle (`curl`, déjà présent sur les machines du capitaine)
Fichiers chauds: `skills/chaine/fusionner/scripts/github.sh`, `skills/chaine/fusionner/scripts/passer.sh`, `skills/chaine/sujet/scripts/sujet.sh`, `skills/chaine/fusionner/SKILL.md`, `skills/chaine/fusionner/references/CONTENU.md`, `skills/chaine/socle-chaine-de-production/references/admin.md`, `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`

Ticket hors chantier (programme « circleci », architecte). Spec : [`../socles-ci-circleci.spec.md`](../socles-ci-circleci.spec.md) (fait 3, défaut D1, règle 3, A-14, A-21). Part de `main`.

## Le besoin

Trois projets (`anchorpost`, `fedora`, `atalian-offer-generator`) font tourner leur CI de PR sur CircleCI, dans une organisation de type OAuth : seul un push crée un pipeline ; ni l'ouverture d'une PR ni son passage « Ready for review » n'en créent. Leur job `perimetre` lit la PR de la branche ; sans PR ouverte, il arrête tous les jobs **en vert** (« Aucune PR ouverte pour la branche … : rien à vérifier »). Une branche poussée avant l'ouverture de sa PR, et plus poussée ensuite (cas vécu le 2026-11-29 sur `anchorpost#435`), garde des statuts `ci/circleci: <job>` verts qui n'ont rien vérifié ; le capitaine la fusionne s'il n'a pas à la mettre à jour avec develop. Le `perimetre` du socle 9.0.0 (rouge sans PR, A-21) ne protège que les projets qui l'ont reposé ; le capitaine doit tenir la règle « un vert prouve une vérification » lui-même, quel que soit le `perimetre` du projet.

**Quand le ticket est fait :**

1. Quand la CI exigée de develop est CircleCI (un check exigé nommé `ci/circleci: …`), le capitaine, au moment où il attend les checks exigés (`attendre_ci` de `github.sh`, donc `passer.sh` vers develop et `sujet.sh fusionner` vers un sujet), vérifie que le dernier pipeline CircleCI du sommet a été créé après le moment où la PR est devenue ouverte, prête et dirigée vers sa base (A-1) ; sinon il déclenche lui-même un pipeline sur la branche (`POST https://circleci.com/api/v2/project/gh/<owner>/<repo>/pipeline`, corps `{"branch": "<branche>"}`), attend que ses workflows finissent, juge par leur verdict, puis lit les statuts comme avant. Aucun geste humain, jamais un commit vide.
2. Le jeton CircleCI n'est jamais lu par le script : c'est un network secret de l'environnement du projet (hôte `circleci.com`, en-tête `Circle-Token`), injecté par le proxy. Une réponse 401, 403 ou 404 de CircleCI, ou le proxy qui refuse l'hôte (A-7), renvoie la PR à sa session avec la consigne de pousser (« pousser un commit réel ; jamais de commit vide »), sans arrêter la boucle.
3. Un dépôt dont la CI exigée n'est pas CircleCI garde le comportement actuel : aucun appel à CircleCI.
4. Une panne de CircleCI (réponse vide, non JSON, 5xx, `curl` en échec) est une panne, sortie 5 (`PAUSE`/`REPRISE`), jamais un état ni un renvoi.
5. La documentation du skill `fusionner` dit la règle, et celle du socle (`admin.md`, la recette CircleCI de l'admin) dit que l'environnement cloud du projet, celui du capitaine, doit porter ce jeton.
6. Bancs à l'appui : pipeline postérieur (aucun déclenchement), pipeline antérieur à la sortie du brouillon (déclenchement, puis fusion), aucun pipeline du sommet, pipeline déclenché rouge (renvoi avec le job nommé), 401/403/404 (renvoi « pousser »), panne (sortie 5), CI non CircleCI (aucun appel), vers develop et vers un sujet.
7. Plugin : mineure suivante de `main`, avec sa note.

## Décisions

- A-1 — **La marque : la date du pipeline, pas `pret`.** Lire `pret` demanderait la sortie du job `perimetre` : le `config.yml` ne l'expose pas en artefact, la sortie d'un pas (API v1.1) se lit sur un autre hôte (S3) que le proxy ne connaît pas, et chaque projet a son propre `perimetre.mjs` et ses propres messages. La date suffit et vaut pour tout `perimetre` : un pipeline créé après le moment `R` où la PR est devenue ouverte, prête et dirigée vers sa base lit forcément cette PR (son job `perimetre` démarre après la création du pipeline), donc la vérifie. `R` = le plus tard de `created_at` de la PR et des événements `ready_for_review`, `reopened` et `base_ref_changed` (`GET issues/<n>/events`). Le pipeline retenu est le plus récent (plus grand `number`) de la branche dont `vcs.revision` est le sommet (`GET project/gh/<owner>/<repo>/pipeline?branch=<branche>`, première page). Marge : un pipeline créé moins de 60 s après `R` ne compte pas (deux horloges, et l'API de GitHub qui peut rendre l'état d'avant quelques secondes) : dans le doute, une CI de plus.
- A-2 — **Le pipeline retenu, ou déclenché, est attendu sur CircleCI** (ses workflows tous finis, `GET pipeline/<id>/workflow`), et un workflow qui n'est pas `success` rend la PR rouge avec ses jobs en échec nommés (`ci/circleci: <job> : FAILURE`). Les statuts de GitHub se lisent ensuite comme avant. Raison : sur un sommet qui a deux pipelines, les statuts verts de l'ancien restent visibles tant que le nouveau n'a rien publié ; le verdict de CircleCI ne dépend pas de ce délai.
- A-3 — **Aucun pipeline du sommet** : la liste est relue 2 minutes (un push du capitaine qui vient de partir, un webhook en route), puis le capitaine déclenche. Raison : ne pas payer deux CI pour une mise à jour qu'il vient de pousser ; et un push perdu (« CI en cours » sans job) se répare de lui-même au lieu d'attendre une session.
- A-4 — **Le pipeline déclenché porte un autre sommet** (la session a poussé entre-temps) : sortie 5, « la PR a reçu un push », comme un push pendant la CI ; jamais les statuts de l'ancien sommet.
- A-5 — **Coût d'attente** : le capitaine attend le pipeline déclenché dans son passage, comme il attend la CI d'une mise à jour qu'il pousse (même borne de 60 min, même code 3 au-delà). Une PR de livraison de sujet (`sujet/<nom>` ou `livraison/<nom>-<date>`) dont le dernier pipeline a précédé l'ouverture de la PR repasse aussi une CI : son `perimetre`, dans un projet qui n'a pas reposé le socle 9.0.0, a pu s'arrêter vert. Une CI de plus par livraison dans ce cas, choisie par prudence.
- A-6 — **Les sous-PR vers un sujet sont tenues de même** (`sujet.sh fusionner`, par `attendre_ci`) : le besoin dit « avant de fusionner une PR », et une sous-PR jamais vérifiée entrerait dans le sujet. 401/403/404 : `sujet.sh` sort en 3 avec la consigne, que la boucle renvoie comme ses autres refus.
- A-7 — **Le proxy qui refuse `circleci.com`** (curl en 56, `CONNECT tunnel failed, response 403`) se lit comme un 401 : sortie 7, renvoi avec la consigne de pousser. Raison : sans network secret pour cet hôte, l'environnement ne le permet pas du tout ; lu comme une panne, la PR mettrait la boucle en pause à chaque tour, sans fin. Vu dans la session de ce ticket, dont l'environnement n'a pas l'hôte.

## Comments
