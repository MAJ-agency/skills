# Maquettes — carte du programme

Le programme améliore la recette des applications. Sa première étape : chaque écran d'un projet est dessiné et validé avant d'être codé, puis retrouvé d'un clic depuis sa feature, son ticket ou sa règle. Cette carte est la mémoire durable de l'architecte : une session cloud repart d'un conteneur neuf, seul ce qui est commité survit. Une session de suite lit cette carte, puis la source, et reprend à la phase écrite sans reposer une question tranchée.

## Fiche

Phase: suivi — chantier 1 : spec validée (P-26, P-28), tickets 1 à 3 livrés, ticket 4 prêt
Responsable: le responsable du produit
Architecte: architecte maquettes du 2027-01-02 ; avant, architecte maquettes du 2027-01-01
Objectif: améliorer nettement la recette des applications. Avant une livraison, un agent montre, preuves à l'appui, que le logiciel respecte ses règles et tient face à ce qu'un utilisateur peut vraiment faire ; que chaque écran est clair et adapté à son persona, à son métier et à son parcours ; que les écrans suivent un design system clair, à jour et visible. Première étape : le skill `maquette`, qui donne la référence contre laquelle un écran se juge, sur un projet neuf comme en cours de projet.
Dépôts: `MAJ-agency/skills` (le skill et ce qu'il pose) ; `MAJ-agency/anchorpost` (l'affichage d'un écran) ; le projet pilote et un projet à plusieurs contextes, lus pour l'instant sans écriture
Source: la conversation du produit avec cette session (2027-01-01), résumée dans `## Source`, et le complément du 2027-01-02, `docs/issues/maquette/sources/2027-01-02-etude-de-la-recette.md` — entrées brutes, ni spec ni décision
Capitaines: `skills` : capitaine skills du 2027-01-02, lancé par l'architecte de `preuves-sans-anchorpost`, pour tous les programmes ; `anchorpost` : aucun suivi par ce programme avant le chantier 3
Relecteurs: `skills` : absent (dépôt sans la chaîne)

## Source

Demande du produit, 2027-01-01 : améliorer nettement la recette des applications. Un agent doit vérifier les règles et les comportements possibles de l'utilisateur, porter un regard exigeant sur l'ergonomie selon le persona et le métier, et s'appuyer sur un design system clair, à jour et visible. Le plan proposé en réponse comptait quatre morceaux : le socle de contexte (personas, parcours), la recette fonctionnelle, la revue d'ergonomie et le design system. Le produit a ensuite demandé de griller le skill qui dessine les maquettes.

## Stratégie

Issue de l'étude du 2027-01-01, menée avec le produit. Un point sans décision citée est **proposé** : présenté au produit, ni contredit ni validé point par point.

1. **Ne pas promettre que tout fonctionne** (proposé). Un agent garantit que chaque case d'un ensemble énuméré a un verdict et une preuve, et que ce qui n'a pas été examiné est listé.
2. **Un agent évaluateur, pas un faux utilisateur** (proposé). Les utilisateurs simulés rendent des avis superficiels et trop favorables ; on emploie des méthodes d'inspection d'expert.
3. **Valider l'écran avant de le coder** : P-4.
4. **L'écran est un objet de la nomenclature, relié au reste** : P-3, P-12, P-14.
5. **Le jugement hors de la CI, le mesurable dans la CI** (proposé). Un avis d'agent varie et appelle une décision humaine. La CI joue le détecteur, axe, la régression visuelle, le contrôle qu'une planche validée n'a pas changé (A-5 de la spec), et les tests que chaque revue laisse derrière elle. Le blocage d'un ticket à écran sans planche validée est, lui, décidé : P-15.
6. **Un constat est confirmé par un agent neuf**, puis devient un ticket et un test rouge, par la chaîne existante (proposé).
7. **Défaut ou proposition** (proposé). Un écart à une règle ou à la charte est un défaut ; une idée de refonte est une question au produit, avec une maquette.
8. **Le goût du produit se garde comme des cas**, avec leur contexte et leur raison, jamais comme des règles à répliquer (proposé).
9. **Personas et parcours d'abord** : P-20, P-21 et la spec, « Le déroulé ordinaire ».
10. **Construire ce qui nous est propre, adopter le reste** (proposé). Aucun outil étudié ne connaît les personas, les règles ni Anchorpost.

Qui répond à quelle question, une fois tout en place (proposé, sauf la ligne `maquette` : P-4) :

| Outil | Question | Moment |
| --- | --- | --- |
| `maquette` | À quoi l'écran doit-il ressembler ? | avant le code |
| `revue-ux` (chantier 4) | Est-ce facile à faire pour cette personne ? | sur la maquette, puis sur l'écran codé |
| tests e2e | Le logiciel fait-il ce qui a été décidé ? | en CI |
| `recette-exploratoire` (sans chantier, `## Fog`) | Qu'est-ce que personne n'a prévu ? | module livré, avant la personne qui recette |
| `cahier-de-recette` | Une personne confirme-t-elle ? | avant la livraison |

Un test e2e connaît déjà la réponse : il clique sur le bon bouton par son nom et reste vert sur un écran confus. C'est la raison d'être de `revue-ux`.

## Outils étudiés

Étude par lecture, le 2027-01-01 : aucun de ces outils n'a été lancé. Seule une ligne qui cite une décision est validée ; les autres sont proposées.

| Outil | Nature | Décision et raison |
| --- | --- | --- |
| [Impeccable](https://github.com/pbakaus/impeccable) (Apache 2.0) | 24 commandes de design et un détecteur sans IA, `npx impeccable detect` | le détecteur seul (P-2), pas le plugin d'Impeccable, qui installe des hooks ; détail sous le tableau |
| [Bombadil](https://github.com/antithesishq/bombadil) (MIT, v0.9) | parcourt une interface seul et vérifie des propriétés : exceptions, erreurs 4xx et 5xx ; options `--headless` et `--time-limit`, connexion par cookie ou en-tête | la nuit, jamais sur une PR |
| [fast-check, tests par modèle](https://fast-check.dev/docs/advanced/model-based-testing/) | suites de gestes aléatoires sur une machine à états | à employer : fast-check est déjà dans `socle-tests` |
| axe, captures Playwright (`toHaveScreenshot`) | accessibilité, régression visuelle | à employer |
| [Méthode PURE](https://www.nngroup.com/articles/pure-method/) | des experts notent l'effort à chaque étape d'un parcours | méthode de `revue-ux` : une note de 1 à 3 par étape |
| [explore-qa](https://alexop.dev/posts/exploratory-qa-ai-agents-site-agnostic-harness/) | un agent explore un site d'après une mission | s'en inspirer ; licence non confirmée. À retenir : une mission trop chargée devient une liste à cocher ; une capture par clic épuise le contexte ; un désaccord entre deux agents est le meilleur indice d'une fausse alerte |
| [Playwright Test Agents](https://playwright.dev/docs/test-agents) | agents qui planifient, écrivent et réparent des tests | s'inspirer de celui qui planifie |
| [Web Interface Guidelines](https://github.com/vercel-labs/web-interface-guidelines) | règles d'interface | s'en inspirer |
| [Utilisateurs simulés](https://www.nngroup.com/articles/synthetic-users/), [UXAgent](https://arxiv.org/abs/2504.09407) | agents qui jouent des utilisateurs | écartés comme preuve : point 2 de la stratégie |
| [Storybook et son serveur d'agents](https://storybook.js.org/docs/ai/mcp/overview) | catalogue de composants | écarté : une dépendance de plus, serveur en préversion ; une page de galerie dans l'application suffit |
| [WebTestPilot](https://arxiv.org/html/2602.11724v1), [aria snapshots](https://playwright.dev/docs/aria-snapshots) | tests par agent, captures de la structure d'une page | lus, sans suite |
| [DESIGN.md](https://blog.google/innovation-and-ai/models-and-research/google-labs/stitch-design-md/) | la charte d'un projet dans un fichier | c'est le fichier que lit le détecteur d'Impeccable |

Le détecteur d'Impeccable annonce 63 règles ; 62 ont été retrouvées. Quatre comparent police, couleur, rayon et taille à `DESIGN.md`. D'autres voient les débordements, les textes coupés, le contraste et les titres sautés. Une bonne moitié vise les pages marketing et ne servira pas. Il sort du JSON ou du SARIF, et le code 2 en cas de constat. Sa lecture des classes Tailwind n'est pas documentée : à essayer sur le projet pilote.

## Chantiers

L'ordre est celui de P-8.

| n°  | Chantier | Dépôt | Spec | Carte | Conducteur | État |
| --- | -------- | ----- | ---- | ----- | ---------- | ---- |
| 1   | Le skill `maquette` : dessiner, faire valider, relier | `skills` | [`maquette.spec.md`](../issues/maquette/maquette.spec.md) | — | l'architecte (A-21 de la spec) | spec validée (P-26, P-28), tickets 1 à 3 livrés, ticket 4 prêt |
| 2   | La repasse du projet pilote, module par module | projet pilote | — | — | — | après le 1 |
| 3   | L'affichage d'un écran dans Anchorpost | `anchorpost` | — | — | — | après le 2 |
| 4   | La revue d'ergonomie par persona | `skills` | — | — | — | après le 3 |

## Decisions-so-far

Toutes du 2027-01-01. Sauf mention, « spec » est `docs/issues/maquette/maquette.spec.md`.

Avant le premier tour :

- P-1 — Le projet pilote est le projet web et mobile qui a déjà ses planches dans son dépôt. Écrit dans cette ligne seule.
- P-2 — D'Impeccable, seul le détecteur est repris. Écrit dans la spec, « Hors périmètre » : il revient au chantier 4.
- P-3 — Un écran est lié à sa feature, à ses tickets et à leur nomenclature, pour l'afficher en un clic dans Anchorpost et pour une recette de meilleure qualité. Écrit dans la spec, « La fiche d'écran ».
- P-4 — Design et ergonomie se valident avant le développement, dès le grilling et à chaque règle, spec ou ticket qui change. Écrit dans la spec, « Le déroulé ordinaire ».
- P-5 — La méthode s'applique aussi en cours de projet, et permet une repasse globale. Écrit dans la spec, « La repasse d'un projet en cours ».
- P-6 — Le design system et les maquettes sont dans le même artefact. Écrit dans la spec, A-1.
- P-7 — Dans un projet à plusieurs contextes, les maquettes se tiennent par contexte. Écrit dans la spec, « Ce qu'on dessine ».

Tour 1 (« Oui à tout ») :

- P-8 — L'ordre des quatre chantiers, et une courte grille d'ergonomie dès le premier. Écrit dans `## Chantiers` et dans la spec, « La grille d'ergonomie ». Raison : ne pas faire valider un dessin brut.
- P-9 — Qui fait foi, du canevas ou du dépôt. Écrit dans la spec, « Qui valide, et quand ». Raison : c'est la copie du dépôt qu'on code et qu'on teste.
- P-10 — Qui valide un écran, et ce que vaut une délégation. Écrit dans la spec, « Qui valide, et quand ». Raison : dans le projet pilote, les validations venaient de plusieurs personnes et étaient notées à plusieurs endroits.
- P-11 — Ce qui demande une nouvelle validation. Écrit dans la spec, « Qui valide, et quand ». Raison : tout valider noierait, ne rien valider fait diverger.
- P-12 — Le lien se fait avec l'écran, pas avec ses dessins `[terme]`. Écrit dans `CONTEXT.md` et dans la spec, « La fiche d'écran ». Raison : un écran a plusieurs états et plusieurs appareils.
- P-13 — Quand un contexte a sa variante `[terme]`. Écrit dans `CONTEXT.md` et dans la spec, « Ce qu'on dessine ». Raison : éviter de multiplier les planches.

Tour 2 (« Oui à tout ») :

- P-14 — Un écran a son propre type dans la nomenclature, `SCR` ; les planches déjà nommées gardent leur nom. Écrit dans `docs/issues/maquette/issues/1-le-type-scr.issue.md` et dans la spec, A-24. Raison : ne casser aucun lien.
- P-15 — Un contrôle arrête un ticket à écran sans planche validée, écrit après la pose ; une exception porte sa raison. Écrit dans la spec, A-3 et A-4. Raison : des tickets à écran étaient passés sans planche (fait 1 de la spec).
- P-16 — Le moment du grilling où l'on dessine, et la validation de la spec avec ses écrans. Écrit dans la spec, « Le déroulé ordinaire ». Raison : ni redessiner sans cesse, ni valider une spec sans voir ses écrans.
- P-17 — Le nombre de propositions par écran. Écrit dans la spec, « Ce qu'on dessine ». Raison : comparer plusieurs propositions prend du temps.
- P-18 — La validation d'un changement du design system. Écrit dans la spec, « Qui valide, et quand », et A-5. Raison : ni l'information ni les gestes ne changent.
- P-19 — La repasse du projet pilote commence par son module métier le plus avancé, et le tri se valide avant tout dessin. Écrit dans cette ligne pour le module, dans la spec pour le tri, « La repasse d'un projet en cours ». Raison du tri : ne pas refaire ce qui marche.

Tour 3 (« Oui à tout ») :

- P-20 — Pas de dessin sans persona validé, et un nombre borné de personas `[terme]`. Écrit dans `CONTEXT.md` et dans la spec, « Ce qu'on dessine », et A-12. Raison : le persona dit ce qui doit être visible sans clic.
- P-21 — Les parcours reviennent comme une liste dans le dépôt, hors d'Anchorpost `[terme]` ; la décision du 2026-11-14 qui les en retire tient. Écrit dans `CONTEXT.md` et dans la spec, A-12.
- P-22 — Une grille de sept questions, la même pour tous les projets. Écrit dans la spec, « La grille d'ergonomie ».
- P-23 — Un second agent passe la grille avant le produit. Écrit dans la spec, « Le déroulé ordinaire », et A-11. Raison : celui qui dessine voit mal ses défauts.
- P-24 — Les états et les appareils dessinés. Écrit dans la spec, « Ce qu'on dessine ». Raison : les oublis viennent du vide et du refus.
- P-25 — Chaque livraison joint une capture de l'écran réel, comparée à la planche. Écrit dans la spec, « Ce que les autres skills en font », et A-25. Raison : une comparaison au pixel près sonnerait pour rien.

Après le grilling :

- P-26 — La spec du chantier 1 est validée ; sa mise en œuvre se décide avec l'architecte qui crée le paquet des skills (`docs/programmes/preuves-sans-anchorpost.programme.md`). Écrit dans la spec, A-15 à A-20, et dans `## Chantiers`.
- P-27 — Le programme ouvre ses PR dans `MAJ-agency/skills`, d'abord celle de la spec et de la carte, puis une par ticket, et l'architecte en donne l'ordre de fusion une fois chacune relue. Écrit dans cette ligne seule.
- P-28 — Le 2027-01-02, le découpage en sept tickets, les trois ajouts à la spec et le lancement du ticket 1 dans une session neuve sont validés. Écrit dans la spec, « Ordre de la mise en œuvre », « Qui valide, et quand », A-23 et A-25.
- P-29 — Le 2027-01-02, l'objectif du programme est la recette dans son ensemble ; les maquettes en sont la première étape, parce qu'un écran ne se juge que contre une référence. Écrit dans `## Fiche`, `## Stratégie`, `## Outils étudiés` et `## Fog`.

## Fog

- **Les sujets de la recette qu'aucun chantier ne porte.** À poser au produit en une seule question, avant la fin du chantier 1. Tous sont proposés, aucun n'est validé. Recommandation : la recette hors script juste après la repasse du premier module du projet pilote, parce qu'elle a besoin des personas et des parcours écrits à ce moment-là ; les contrôles du design system pendant cette repasse.
  - **Recette hors script, couverture mesurée** : la table état × geste de `recette-humaine` devient lisible par un script, qui liste les cases sans test.
  - **Recette hors script, séquences générées** : tests par modèle sur la machine à états de l'objet central, puis exploration de l'interface par une machine (Bombadil, `## Outils étudiés`), qui vérifie aussi les invariants du projet.
  - **Skill `recette-exploratoire`** : après la livraison d'un module, jamais en CI, un agent reçoit un persona, un parcours et une famille de défauts, et joue hors script (retour arrière, double clic, deux onglets, abandon, lien profond, mobile). Le produit arrête la liste des missions avant le jeu. L'agent constate, il ne corrige pas. Missions et comptes rendus sont rangés sous `docs/recette/<module>/`.
  - **Design system** : les jetons du code comme source unique de la charte (A-9 de la spec pour la page du canevas), une galerie des composants dans chaque application avec un contrôle des absents, la régression visuelle sur cette galerie seule, les couleurs en dur refusées, axe là où il manque. Des chartes sont à resserrer, l'une trop longue, l'autre mêlée à un journal. Les contrôles actuels sont étroits : anciens jetons seulement, ou couleurs du web et du mobile seulement.
  - **Lien avec le cahier de recette** : l'écran attendu à côté de chaque cas ; un défaut cite sa planche ; un script liste les features sans écran, les écrans validés jamais codés, les planches changées après le code, les règles de refus sans état d'erreur dessiné.
  - **Site de maquettes hors de Claude** : un site statique généré depuis les planches du dépôt, demandé par le produit comme une possibilité.
  - **Projet à plusieurs contextes** : ses personas sont décrits dans deux documents qui ne concordent pas, à réconcilier avant d'y dessiner.
- **La CI du projet pilote.** L'analyse complète est faite (`## Journal`) ; la répartition des parcours e2e sur plusieurs machines est proposée au produit, sa réponse est attendue.
- **Le canevas du projet pilote** : le compte qui le crée et y dessine (A-26 de la spec), et la personne qui valide ses écrans. À demander au produit à l'ouverture du chantier 2, avant la pose.
- _(tranché le 2027-01-02, P-28)_ Les ajouts à la spec postérieurs à sa validation.
- Le chantier 2 attend que le paquet des skills soit installé dans le projet pilote (A-16 de la spec) ; aucun projet n'a encore rendu compte de cette installation.
- _(tranché le 2027-01-01, A-15 à A-20 de la spec)_ La mise en œuvre du chantier 1 à côté du paquet des skills : où naissent les scripts, quand changent le type `SCR` et le gate `tickets`, dans quelle version. Demandé à l'architecte du paquet le 2027-01-01.
- _(tranché le 2027-01-01, P-8)_ Ce que couvre le premier chantier, et l'ordre des suivants.
- _(tranché le 2027-01-01, P-10 et P-11)_ Qui valide une maquette, et ce qui rend une validation caduque.
- _(tranché le 2027-01-01, P-9)_ Qui fait foi entre le canevas et le dépôt quand ils diffèrent.
- _(tranché le 2027-01-01, P-11)_ À partir de quand une modification d'écran demande une maquette.
- _(tranché le 2027-01-01, P-13)_ Comment une variante de contexte se rattache à l'écran commun.
- _(tranché le 2027-01-01, P-19)_ Jusqu'où va la repasse globale sur un projet en cours, et par où elle commence.
- _(tranché le 2027-01-01, P-14)_ L'identifiant d'un écran dans la nomenclature.
- _(tranché le 2027-01-01, P-15)_ Ce qui arrête un ticket à écran sans planche validée, et ce qu'il advient des tickets déjà écrits.
- _(tranché le 2027-01-01, P-16 et P-17)_ Le moment du grilling où l'on dessine, et le nombre de propositions.
- _(tranché le 2027-01-01, P-18)_ Ce que devient une planche validée quand le design system change.
- _(tranché le 2027-01-01, P-20 et P-21)_ Les personas et les parcours : ce qu'il en faut avant de dessiner, et où ils vivent.
- _(tranché le 2027-01-01, P-22 et P-23)_ La grille d'ergonomie du premier chantier, et qui la passe avant le produit.
- _(tranché le 2027-01-01, P-24)_ Les états qu'un écran a toujours en planche.
- _(tranché le 2027-01-01, P-25)_ La comparaison de l'écran codé à sa planche.

## Coût

| Rôle       | Ticket | Session                              | Modèle | Contexte max | Coût $    |
| ---------- | ------ | ------------------------------------ | ------ | ------------ | --------- |
| architecte | —      | architecte maquettes du 2027-01-01   | —      | 296 000      | 67,53     |
| architecte | —      | architecte maquettes du 2027-01-02   | —      | à relever    | à relever |
| ticket | 1 | skills maquette 1 du 2027-01-02 | Sonnet | 270 000 | 4,39 |
| ticket | 2 | skills maquette 2 du 2027-01-02 | Sonnet | 319 000 | 5,41 |
| ticket | 3 | skills maquette 3 du 2027-01-02 | Sonnet | 274 000 | 2,64 |

## Passation

Reprise faite le 2027-01-02 (`## Journal`). Ce qui reste dû :

- **Accords.** Les annonces dues à l'architecte de `preuves-sans-anchorpost` avant les tickets 5 et 6 : spec, « Ordre de la mise en œuvre ».
- **Deux cas de banc**, à ajouter par le prochain ticket qui touche `paquet/planches.test.mjs` : une balise `style` auto-fermée après un `p` dans un `svg`, suivie d'un commentaire ; une balise `title` ou `style` auto-fermée hors de `svg`. Le code les traite bien, aucun test ne le garde.

## Journal

- 2027-01-01 — Carte créée. Plugin chargé en 10.16.0, marketplace en 11.0.1 : le fichier du marketplace est suivi ; aucune différence sur le rôle de l'architecte, hors une précision sur un banc.
- 2027-01-01 — CI (`analyse-ci`, lecture) : `skills`, 83 PR, attente 591 s, 1,63 CI complète par PR, échecs au plus 0,7 % ; `anchorpost`, 61 PR, attente 2 548 s (seuil de 15 min dépassé, déjà analysée le 2026-12-30 par l'architecte de `strategie-de-ci`), 1,26 CI complète par PR, échecs au plus 3,8 % (`qualite`). Projet pilote, échantillon : 283 PR sur 357 : attente 1 939 s et échecs de `e2e` à 10,8 %, deux seuils dépassés, 1,51 CI complète par PR. Projet à plusieurs contextes, échantillon : 126 PR sur 1 264 : les trois indicateurs inconnus (commits de trois PR non lus), 33 runs refusés sans démarrer.
- 2027-01-01 — Relevé des écrans, par un sous-agent, avant le tour 1 : faits 1 à 3 et 5 de la spec. Le gabarit de spec n'a aucune place pour un écran ou un parcours.
- 2027-01-01 — Tour 1 validé.
- 2027-01-01 — Tour 2 validé. `pnpm test` : 25 échecs dans ce conteneur, dus aux dépendances absentes et à l'historique git tronqué ; les deux complétés, les bancs en échec sont rejoués un à un.
- 2027-01-01 — Relevé pour le tour 3 : fait 6 de la spec. Dans le projet à plusieurs contextes, deux documents décrivent déjà des personas. Dans Anchorpost, la notion de parcours a été retirée « pour le moment » par le produit le 2026-11-14.
- 2027-01-01 — Tour 3 validé, grilling fini. Affichage des planches hors du canevas vérifié (fait 4 de la spec). Spec du chantier 1 écrite, soumise au produit.
- 2027-01-01 — Spec du chantier 1 validée par le produit. Question envoyée à l'architecte du paquet des skills ; aucun conducteur lancé.
- 2027-01-01 — Réponse de l'architecte du paquet : ordre, versions et fichiers à éviter inscrits dans la spec (A-15 à A-20). Essai sur un canevas jetable joué par l'architecte, concluant pour les couleurs et pour la protection des retouches (fait 8). Le nombre de sessions du compte est au plafond ce soir.
- 2027-01-01 — Accord du produit pour les PR du programme (P-27). PR de la spec et de la carte ouverte en brouillon, relue par un agent neuf avant l'ordre de fusion.
- 2027-01-01 — Relecture de la PR par un agent neuf : aucun bloquant, huit corrections et neuf doutes, tous traités. Le contenu de P-9 à P-25 est écrit dans la spec, A-21 à A-25 ajoutées, découpage en sept tickets, ticket 1 écrit.
- 2027-01-02 — MAJ-agency/skills#426 (spec, carte, ticket 1) fusionnée à 7 h 40 UTC, contenu égal au sommet relu. Incident : CI verte la veille au soir, mais le réveil du capitaine de 19 h 20 UTC perdu, la limite de machines de l'organisation étant atteinte ; veille relancée par un message le lendemain, douze heures perdues. Suite : lire l'état du capitaine dès qu'une PR verte ne bouge plus.
- 2027-01-02 — Session du ticket 1 lancée. L'architecte du paquet n'a aucune PR sur ces fichiers et attend que celle-ci soit entrée ; la place de session est donnée par l'architecte d'un autre programme. Le compte est en alerte d'usage hebdomadaire jusqu'au 8 janvier, 2 h UTC : une session à la fois.
- 2027-01-02 — Ticket 1 livré : MAJ-agency/skills#427, fusionnée, `581719af` ; plugin 11.1.0, paquet 0.3.0. Contre-relecture : trois corrections demandées et faites ; la suite complète a ensuite trouvé un tableau mal aligné, corrigé avant l'ordre. Ticket 2 écrit, relu seul avant le code : cinq bloquants et cinq doutes corrigés.
- 2027-01-02 — MAJ-agency/skills#428 (ticket 2, carte) fusionnée, `3419ae2f`. Session du ticket 2 lancée à 9 h 41 UTC ; l'architecte du paquet garde deux de ses tickets après cette PR, à prévenir quand elle est entrée.
- 2027-01-02 — Ticket 2 livré : MAJ-agency/skills#429 ; paquet 0.4.0. Quatre tours de contre-relecture, suite complète verte. Un premier ordre de fusion retiré : l'analyse de sécurité de GitHub était rouge sur le sommet et n'avait pas été lue ; un ordre ne se donne plus sans avoir lu tous les contrôles du sommet, brouillon compris. Deux cas de banc et une précision de retrait passent au ticket 3, écrit, relu seul avant le code : cinq bloquants et quatre doutes corrigés.
- 2027-01-02 — MAJ-agency/skills#430 (ticket 3, carte) fusionnée, `a3cd7818`. Session du ticket 3 créée à 12 h 53 UTC, jamais démarrée : limite de sessions du compte, encore atteinte après la libération de trois places. Archivée pour qu'elle ne parte pas en double.
- 2027-01-02 — Passation à un nouvel architecte, autre compte, décidée par le produit.
- 2027-01-02 — Reprise par un nouvel architecte, autre compte. Plugin 11.1.0, à jour. Écart avec la passation : le capitaine de l'ancien compte s'est arrêté ; l'architecte de `preuves-sans-anchorpost`, repris lui aussi, en a relancé un pour tous les programmes, et aucun second n'est lancé. Le coût de l'architecte sortant est son dernier relevé avant l'arrêt.
- 2027-01-02 — Session du ticket 3 lancée à 15 h 57 UTC, aucun fichier commun avec le ticket en cours de l'autre programme. Son architecte est prévenu.
- 2027-01-02 — Ticket 3 livré : MAJ-agency/skills#436, fusionnée à 17 h 57 UTC, `7571c0a5`, contenu égal au sommet relu ; paquet 0.5.0. Trois tours de contre-relecture : trois contournements du refus d'une ressource externe, puis un faux refus, tous corrigés. L'architecte de `preuves-sans-anchorpost` est prévenu, ses trois tickets en attente sont libres.
- 2027-01-02 — Analyse complète de la CI du projet pilote, en lecture seule. Les parcours e2e fixent l'attente : ils s'exécutent un par un, dans un seul job. Propositions et constats remis au produit.
- 2027-01-02 — Complément reçu du produit : l'objectif du programme est la recette dans son ensemble, les maquettes en sont la première étape. Objectif élargi (P-29), raisons des décisions P-8 à P-25 ajoutées quand elles manquaient. Coût final de l'architecte sortant corrigé.
- 2027-01-02 — MAJ-agency/skills#441 (objectif élargi, ticket 3 clos) fusionnée à 18 h 56 UTC, `aae0f9cb`. Ticket 4 écrit d'après les instructions du type « Design », relu seul avant le code en deux tours : huit bloquants corrigés. Décision ajoutée à la spec : A-26.
