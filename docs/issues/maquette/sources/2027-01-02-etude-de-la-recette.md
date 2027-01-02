# Étude de la recette et stratégie, reçues du produit, 2027-01-02 — entrée brute

Document remis à l'architecte du programme `maquettes` le 2027-01-02, reproduit en entier. Seuls changent les noms des projets, remplacés par une description à la demande du produit, y compris dans ses citations, un chemin de dossier qui nommait un client, et la phrase du § 3.1 qui réservait ses messages à la conversation. La carte `docs/programmes/maquettes.programme.md` et la spec `docs/issues/maquette/maquette.spec.md` l'emportent sur ce document.

---

Tu es déjà l'architecte du programme « maquettes », et tu continues : ne relance rien, ne refais pas la reprise. Ce document complète le prompt de passation, qui présentait le programme comme s'il ne portait que sur les maquettes. Il te donne ce qui manquait : le contexte, l'objectif réel, qui est d'améliorer la QA, et l'étude menée avec le produit, avec ses choix et sa stratégie. Là où il diffère de ton prompt de départ sur ces sujets, c'est lui qui vaut ; la carte et la spec l'emportent pour ce qu'elles portent déjà.

# Ce que ce document te demande

1. Le lire en entier, puis dire au produit en quelques lignes, en français simple, ce que tu as compris de l'objectif.
2. Continuer le travail en cours sans changement.
3. Dans ta prochaine PR de documentation : élargir à la QA la ligne `Objectif:` de la carte, et y garder la stratégie (partie 3.3), les outils retenus ou écartés avec leur raison (3.4) et les sujets sans étape (3.7), pour qu'ils ne dépendent plus d'une conversation. Skill `documenter` d'abord ; aucun nom de projet, de personne ni de secteur, le dépôt est public ; ce qui est seulement « proposé » s'écrit comme tel.
4. Avant la fin du chantier 1, poser au produit une seule question : la place des sujets qu'aucune étape ne porte (3.7).
5. Le coût final de l'ancien architecte est plus haut que celui de la carte : 67,53 $ et 296 000 jetons au dernier relevé, `get_session`, le 2027-01-02 au soir.

# 1. Contexte

- **Qui.** MAJ-agency développe plusieurs applications de gestion avec des agents : le projet pour l'aide aux personnes (intervenants, planning, contrats, paie, facturation ; web et mobile), le projet MAJ pour les fédérations de sport (gestion de fédérations sportives, un déploiement par fédération) et le projet de suivi qualité (le site où le client lit les règles métier, leurs preuves et les défauts). Les skills communs sont dans `MAJ-agency/skills`.
- **Le problème.** La recette actuelle vérifie ce que quelqu'un a pensé à écrire : règles, tests, cahiers de cas. Elle ne cherche pas ce que personne n'a prévu, ne juge pas si un écran est clair et adapté à son utilisateur, et ne contrôle pas vraiment la charte.
- **La demande.** Le 2027-01-01, le produit a demandé une recherche et un plan pour qu'un agent apporte « plus de garantie » en recette, sur trois axes : le fonctionnel, l'ergonomie, le design system. Ses mots sont au § 3.1.
- **Ce qui s'est passé ensuite.** Étude et plan (§ 3.2 à 3.4) ; retour du produit, qui veut des maquettes validées avant le code et reliées aux tickets ; trois tours de questions, tous validés (§ 3.5) ; spec du skill `maquette` validée ; tickets 1 et 2 livrés, ticket 3 codé, relu et en attente de fusion le 2027-01-02 au soir (PR #436).
- **Pourquoi commencer par les maquettes.** Un agent ne peut juger un écran que contre une référence : pour qui il est fait, dans quel parcours, et à quoi il devait ressembler. Le skill `maquette` produit cette référence. Le reste de la QA s'appuie dessus.
- **Le produit.** Lui écrire en français, en le vouvoyant : phrases claires, sans jargon, le résultat d'abord. Il ne reçoit que ce qui change ce que voit un utilisateur, un coût, un délai ou le sens d'une règle métier. Ses mots : « arrête de me demander des autorisations fais tout ce qu'il faut pour avancer » et « Les seules questions auxquelles je dois répondre sont des décisions techniques ou métier pas des autorisations que je ne fais qu'accepter de toute façon. »
- **Ce qui fait foi.** Pour ce qui est validé et écrit : la carte `docs/programmes/maquettes.programme.md` de `skills`, puis la spec `docs/issues/maquette/maquette.spec.md`. Pour la stratégie de QA dans son ensemble : la partie 3 de ce document.

# 2. Objectif

**Améliorer grandement la QA** : avant une livraison, un agent doit pouvoir montrer, preuves à l'appui, que

1. **le logiciel respecte ses règles métier, et tient face à ce qu'un utilisateur peut vraiment faire**, y compris ce que personne n'a écrit ;
2. **chaque écran est clair, adapté à son persona, à son métier et à son parcours**, pour un novice comme pour un expert, dans un goût épuré « façon Stripe » ;
3. **les écrans suivent un design system clair, à jour, documenté et visible** dans le même artefact que les maquettes.

Le chemin validé par le produit, dans l'ordre (P-8), sans date :

1. Le skill `maquette` : dessiner, faire valider, relier chaque écran à ses features, tickets et règles. En cours.
2. La repasse du projet pour l'aide aux personnes, projet pilote, module par module.
3. L'affichage d'un écran en un clic dans le projet de suivi qualité.
4. La revue d'ergonomie par persona, `revue-ux`, avec le détecteur d'Impeccable et lui seul.

**Ce chemin ne couvre pas tout l'objectif.** La recette fonctionnelle hors script (axe 1) et les contrôles du design system (axe 3) ne sont dans aucune de ces quatre étapes : leur place est à faire décider au produit (§ 3.7).

# 3. L'étude et la stratégie de QA

Menée le 2027-01-01. Statuts employés : **validé** (le produit l'a dit), **proposé** (présenté au produit, ni contredit ni validé point par point), **sans étape** (aucune des quatre étapes ne le porte). Les comptages datent de ce jour, par lecture des dépôts : aucune application ni aucun outil de test n'a été lancé pendant l'étude.

## 3.1 Les demandes du produit, mot pour mot

Reproduites ici avec l'accord du produit, donné le 2027-01-02.

**Demande de départ**

> Je cherche un moyen d'améliorer notre QA, à savoir la recette de l'application. On a des agents de review, on a un skill de cahier de recette et un autre de recette humaine mais j'aimerais quelque chose qu'un agent m'apporte plus de garantie lorsqu'il fait sa recette. J'aimerais qu'agent soit capable avec un skill de déterminer en fonction des persona utilisateurs, du métier du logiciel, des worflows majeurs : 1. Que tout fonctionne parfaitement par rapport aux règles métiers implémentées (cas usuels et cas de bord) même si c'est déjà en grande partie couvert par notre usine digitale avec nos skills MAJ, notre stratégie de documentation, criticite, tests associés et le projet de suivi qualité et avec sa CLI. Qu'on a prévu tous les cas par rapport au comportement possible de l'utilisateur sur l'outil en ligne.
>
> 2. En lien avec cette dernière demande : que l'agent puisse avoir un regard UX/UI très pointu grâce a des skills dédiés et à sa connaissance des parcours et des fonctionnalités: faut-il proposer un tunnel dédié pour telle fonctionnalités? Est-ce que l'écran affiche les bonnes infos, pas trop, ce dont on a besoin à l'instant T et au besoin de l'utilisateur dans le cadre de la fonctionnalité et rend facilement et clairement accessible le reste des infos, si je suis un utilisateur lambda sans grande connaissance de l'utilisation d'un outil web ou au contraire si je suis un utilisateur assez expert : est-ce que je m'y retrouve tout de suite, du premier coup d'œil. Est-ce qu'on affiche pas trop de texte verbeux inutile quand l'action est déjà suffisamment bien guidée ou au contraire est-ce qu'on informe bien l'utilisateur au bon moment grâce a des tooltip ou des encarts informationnels mis en valeur. 
>
> Par exemple, dans l'artefact "Maquettes validées - Générateur d'offre" on a rendu l'accès aux documents dans un projet  accessible partout car les documents ne dépendent pas en soit spécifiquement d'une des 9 étapes du projet (et on les a mis dans le tunnel de création du projet car ils sont en revanche assez indispensables pour lancer un projet). On a rappatrié les bonnes infos dans les paramètres , on a créé des encart repliables pour ne pas afficher trop d'info en même temps. Bref se sont des exemples, pas des consignes à répliquer à chaque fois. Tout dépend du contexte, du besoin, du persona, du métier, de l'usage au quotidien.
>
> Tu as un autre exemple avec l'artefact "Projet pour l'aide aux personnes - Design Proto" même si des choses peuvent encore être amélioré. On a opté pour un design assez épuré en mode Stripe car on gère beaucoup de data RH, paie, facturation, planning, etc...
>
> Après de façon générale on aime les design épuré en UX mais je te laisse regarder les meilleures pratiques.
>
> 3. Est-ce qu'on a un design système clair et à jour, documenté dans le projet mais aussi accessible visuellement avec un artefact Claude Design pour avoir une design parfait à l'écran. 
>
> Fais des recherches pour proposer un plan qui nous permettrait d'améliorer grandement notre QA. On peut reprendre ou s'inspirer de repo ou projet Open Source spécialisé (comme on a fait avec les Matt Pocock Skill) mais on peut aussi créer notre propre outil avec notre propre méthode.

**Retour sur le plan**

> Mon premier retour est de dire que oui il faut lier des écrans de la maquette dans Claude Design avec nos fonctionnalités / tickets et leur nomenclature ce qui permettrait de tout de suite retrouver les parcours et design de chacun. De plus, je pense qu'il faut créer ces maquettes dès qu'on fait du grillons ou qu'on fixe de nouvelles règles fonctionnelles ou qu'on modifie une spec ou un ticket. Comme ça on lie tout de suite les deux et on valide le design et l'UX tout de suite pour un développement plus qualitatif.
>
> Ensuite il faut pouvoir appliquer cette nouvelle méthodologie en cours de projet ou pouvoir faire une repasse globale pour refaire ou faire un design système, créer les maquettes et refacto les interfaces d'un projet existant en cours de dev.
>
> Il faut que le design système et les maquettes soient dans le même artefact.
>
> Question: est-ce l'artefact design peut aussi être codé en HTML dans le repo pour pouvoir le redéployer potentiellement en dehors d'un artefact Claude ?
>
> Oui je valide le projet pour l'aide aux personnes comme pilote du projet. 
>
> Ok pour le détecteur seul de Impeccable. Il fait quoi exactement ce détecteur ? 
>
> elle fait quoi exactement la commande /design ? Et revue-UX et recette exploratoire? Quand et comment les utiliser exactement ?

**Contextes et projet de suivi qualité**

> Pour le projet MAJ pour les fédérations de sport il faudrait pouvoir gérer des maquettes par fédération dans le même projet (l'équivalent d'un contexte dans le projet de suivi qualité) car les cas d'usage peuvent très différents d'une fédération à une autre. 
>
> Et pourquoi je veux un lien spec et/ou ticket <-> maquette: c'est pour pouvoir afficher un écran en un clic via le projet de suivi qualité

> Notamment t mais pas que
>
> C'est  aussi pour une QA de meilleure qualité

## 3.2 L'état des lieux

**Ce qui existe déjà et qu'on garde.** La chaîne MAJ relie règles, criticité, tests et preuves (`criticite`, `revue-de-ticket`, le projet de suivi qualité et sa CLI). Trois skills font la recette :

| Skill | Ce qu'il fait | Ce qu'il ne fait pas |
| --- | --- | --- |
| `recette-humaine` | inventorie un module depuis le code : rôles, objets, table état × geste, invariants, neuf familles de défauts ; puis tests rouges et tickets | ne joue pas l'écran ; ne mesure pas les cases sans test |
| `cahier-de-recette` | cas rédigés, cochés par une recetteuse sur une page | ne cherche rien hors des cas écrits |
| `lancer-recette` | un agent joue ce cahier dans un navigateur avant la recetteuse | idem |

**Les trois manques** : pas d'exploration hors script ; pas de regard d'ergonomie outillé ; un design system non vérifié.

| Relevé | Projet MAJ pour les fédérations de sport | Projet pour l'aide aux personnes | Projet de suivi qualité |
| --- | --- | --- | --- |
| Charte | 3 608 lignes et un résumé | 479 lignes, mêlée à un journal | 217 lignes, la mieux structurée |
| Galerie de composants vivante | non | oui, page `/design`, partielle | non |
| Contrôle de la charte | palette brute, accessibilité, formulaires | parité des couleurs web et mobile seulement | anciens noms de jetons seulement |
| Régression visuelle | non | non | non |
| Accessibilité (axe) | 64 specs | environ 70 sur 85 | non |
| Personas | 5 dans le PRD, 2 dans `design.md` | aucun, rôles seuls | aucun |
| Parcours | environ 18 (`parcours-federation`) | dans les cahiers seulement : 56 | aucun |
| Inventaires de recette | 8 | 0 | 0 |
| Campagnes, cas | 2, 141 | 7, 392 | 0 |
| Specs Playwright | 355 | 85 | 0 |

Aucun composant d'infobulle dans les trois dépôts. Le projet de suivi qualité n'a aucune recette, alors que son `ADR_ALL_ARC-10` en impose une par module. Le projet MAJ pour les fédérations de sport a déjà une courte grille d'interface dans une de ses recettes : une amorce à reprendre.

**Sur les maquettes.** Le projet pour l'aide aux personnes a 157 planches, copiées à la main depuis le canevas ; 211 tickets sur 824 en citent une, sans contrôle ; 48 des 96 tickets qui touchent un client n'en ont pas ; trois planches validées ont divergé de leur écran. Dans le projet MAJ pour les fédérations de sport, un même écran d'inscription change de champs, d'étapes et de moyens de paiement selon la fédération.

**Dans « Générateur d'offres »**, le bouton principal vaut `#e26b0a` sur la planche du design system et `#c25705` sur un écran : contraste avec le blanc d'environ 3,3:1 contre 4,5:1. Aucun des deux canevas donnés en exemple n'a de design system installé : les valeurs sont recopiées à la main.

## 3.3 La stratégie retenue

1. **Ne pas promettre « tout fonctionne parfaitement ».** Un agent peut garantir que chaque case d'un univers énuméré a un verdict et une preuve, et que ce qui n'a pas été examiné est listé.
2. **Un agent évaluateur, pas un faux utilisateur.** NN/g montre que les utilisateurs simulés donnent des avis superficiels et trop favorables. On emploie des méthodes d'inspection d'expert.
3. **Valider l'écran avant de le coder.** Design et ergonomie se jugent sur la maquette, là où changer coûte peu (demande du produit).
4. **L'écran est un objet de la nomenclature**, relié aux features, tickets et règles, comme une règle l'est à ses preuves.
5. **Le jugement hors CI, le mesurable en CI.** Un avis d'agent varie et appelle des décisions humaines. En CI : détecteur, axe, régression visuelle, planche validée et inchangée, et les tests que chaque revue laisse derrière elle.
6. **Un constat est confirmé par un agent neuf**, puis devient un ticket et un test rouge par la chaîne existante.
7. **Défaut ou proposition.** Un écart à une règle ou à la charte est un défaut ; une idée de refonte est une question au produit, avec une maquette.
8. **Le goût du produit est gardé comme des cas**, avec leur contexte et leur raison, jamais comme des règles à répliquer.
9. **Personas et parcours d'abord**, dans le dépôt, validés par le produit, jamais inventés par un skill.
10. **Construire ce qui nous est propre, adopter le reste.** Aucun outil trouvé ne connaît les personas, les règles ni le projet de suivi qualité.

**Qui fait quoi, une fois tout en place :**

| Outil | La question | Quand |
| --- | --- | --- |
| `maquette` | à quoi l'écran doit-il ressembler ? | avant le code |
| `revue-ux` | est-ce facile à faire pour cette personne ? | sur la maquette, puis sur l'écran codé |
| tests e2e | le logiciel fait-il ce qui a été décidé ? | en CI |
| `recette-exploratoire` | qu'est-ce que personne n'a prévu ? | module livré, avant la recetteuse |
| `cahier-de-recette` | une personne confirme-t-elle ? | avant la livraison |

Un test e2e connaît déjà la réponse : il clique sur le bon bouton par son nom et reste vert sur un écran confus. C'est la raison d'être de `revue-ux`.

## 3.4 Les outils étudiés

| Outil | Ce que c'est | Décision |
| --- | --- | --- |
| [Impeccable](https://github.com/pbakaus/impeccable) (Apache 2.0) | 24 commandes de design et un détecteur sans IA, `npx impeccable detect` | **validé : le détecteur seul**. Pas le plugin, qui installe des hooks |
| [Bombadil](https://github.com/antithesishq/bombadil) (MIT, v0.9) | parcourt une interface seul et vérifie des propriétés : exceptions, erreurs 4xx et 5xx ; `--headless`, `--time-limit`, connexion par cookie ou en-tête | proposé, la nuit, jamais sur une PR |
| [fast-check model-based](https://fast-check.dev/docs/advanced/model-based-testing/) | suites de gestes aléatoires sur une machine à états ; fast-check est déjà dans `socle-tests` | proposé |
| axe, captures Playwright (`toHaveScreenshot`) | accessibilité, régression visuelle | proposé |
| [explore-qa](https://alexop.dev/posts/exploratory-qa-ai-agents-site-agnostic-harness/) | un agent explore un site d'après une charte d'une mission | s'en inspirer ; licence non confirmée |
| [Playwright Test Agents](https://playwright.dev/docs/test-agents) | agents qui planifient, écrivent et réparent des tests | s'inspirer du « planner » |
| [Vercel Web Interface Guidelines](https://github.com/vercel-labs/web-interface-guidelines) | règles d'interface | s'en inspirer |
| [PURE](https://www.nngroup.com/articles/pure-method/) (NN/g) | des experts notent l'effort de 1 à 3 à chaque étape d'un parcours | méthode proposée pour `revue-ux` |
| [Utilisateurs simulés](https://nngroup.com/articles/synthetic-users/) (NN/g), [UXAgent](https://arxiv.org/abs/2504.09407) | agents qui jouent des utilisateurs | écarté comme preuve |
| [Storybook et son serveur d'agents](https://storybook.js.org/docs/ai/mcp/overview) | catalogue de composants | écarté : dépendance de plus, serveur en préversion ; la page `/design` suffit |
| Autres lus : [WebTestPilot](https://arxiv.org/html/2602.11724v1), [aria snapshots](https://playwright.dev/docs/aria-snapshots), [DESIGN.md](https://blog.google/innovation-and-ai/models-and-research/google-labs/stitch-design-md/) | | `DESIGN.md` est le fichier que lit le détecteur |

**Leçons d'explore-qa** : une charte trop chargée devient une liste à cocher ; une capture par clic épuise le contexte ; un désaccord entre deux agents est le meilleur signal d'une fausse alerte.

**Le détecteur d'Impeccable** : 62 règles confirmées sur 63 annoncées. Quatre comparent police, couleur, rayon et taille à `DESIGN.md` ; d'autres voient débordements, textes coupés, contraste, titres sautés. Une bonne moitié vise les pages marketing et ne servira pas. Sorties JSON et SARIF ; code 2 en cas de constat. Sa lecture des classes Tailwind n'est pas documentée : à essayer sur le projet pour l'aide aux personnes.

## 3.5 Les choix du produit et leurs raisons

**En réponse au plan** : le projet pour l'aide aux personnes est le pilote ; le détecteur seul ; écrans liés aux features et tickets ; maquettes dès le grilling et à chaque règle, spec ou ticket qui change ; méthode utilisable en cours de projet et en repasse globale ; design system et maquettes dans le même artefact ; maquettes par fédération dans le projet MAJ pour les fédérations de sport ; écran affiché en un clic dans le projet de suivi qualité.

**Aux trois tours de questions** (« Oui à tout » à chaque fois ; la spec donne le texte exact et l'emporte) :

| Sujet | Choix | Raison |
| --- | --- | --- |
| Ordre (P-8) | maquettes, le projet pour l'aide aux personnes, le projet de suivi qualité, revue d'ergonomie ; courte grille dès le début | ne pas faire valider un dessin brut |
| Qui fait foi (P-9) | le canevas jusqu'à la validation, puis la copie du dépôt | c'est elle qu'on code et qu'on teste |
| Qui valide (P-10) | une personne nommée par projet ; délégation affichée et à revoir | dans le projet pour l'aide aux personnes, trois valideurs et quatre endroits |
| Quand revalider (P-11) | quand change ce que l'utilisateur voit, comprend ou peut faire | tout valider noierait, ne rien valider fait diverger |
| Ce qu'on relie (P-12) | l'écran, pas chacun de ses dessins | un écran a plusieurs états et appareils |
| Fédérations (P-13) | écran commun, variante seulement si l'organisation ou les étapes changent | éviter de multiplier les planches |
| Identifiant (P-14) | type `SCR`, planches existantes jamais renommées | ne casser aucun lien |
| Blocage (P-15) | un ticket à écran sans planche validée n'est pas prêt ; exception motivée | 48 tickets étaient passés au travers |
| Moment (P-16) | règles tranchées, avant d'écrire la spec ; les deux validées ensemble | ni redessiner sans cesse, ni valider sans voir |
| Propositions (P-17) | une seule, deux ou trois pour un vrai choix d'organisation | le temps de comparer |
| Charte qui change (P-18) | validée une fois, les planches suivent | ni l'information ni les gestes ne changent |
| Repasse (P-19) | commencer par les contrats du projet pour l'aide aux personnes ; tri validé avant tout dessin | module le plus avancé, et ne pas refaire ce qui marche |
| Personas (P-20) | obligatoires avant de dessiner, dix lignes, cinq au plus | dire ce qui doit être visible sans clic |
| Parcours (P-21) | une liste dans le dépôt, hors du projet de suivi qualité | la notion y a été retirée en novembre |
| Grille (P-22, P-23) | sept questions, passées par un second agent | celui qui dessine voit mal ses défauts |
| États (P-24) | normal, vide, refus, chargé ; mobile si utilisé | les oublis viennent du vide et du refus |
| Contrôle final (P-25) | capture de l'écran réel comparée à la planche | le pixel près sonnerait pour rien |

**Questions du produit et réponses données** : une planche est du HTML ordinaire, qui s'ouvre hors de Claude (157 sur 157 testées, réseau coupé) ; `/design` est une page de l'application du projet pour l'aide aux personnes, pas une commande ; `revue-ux` ne se joue pas en CI ; personas et parcours vivent dans le dépôt, demandés une fois par projet puis à chaque grilling.

## 3.6 Les étapes 2 à 4 en détail

### Étape 2 : la repasse du projet pour l'aide aux personnes

Ordre proposé, à faire module par module en commençant par les contrats (P-19) : extraire le design system du code ; rédiger les brouillons de personas et de parcours et les faire valider ; capturer les écrans réels par rôle ; rattacher les planches existantes ; classer « à garder », « à retoucher », « à refaire » et faire valider ce tri avant tout dessin ; dessiner ; ouvrir les tickets de refonte, traités par la chaîne ordinaire.

Matière déjà repérée dans le projet pour l'aide aux personnes :

- Personas : aucun document. Un portrait du responsable de secteur est dans un audit du planning. Les rôles sont dans `packages/contracts/src/roles.ts`, les comptes rendus dans `docs/metier/reunions/`. Ne demander au produit que ce qui n'a pas de source : aisance numérique, fréquence, contexte d'usage.
- Parcours : sept campagnes de recette en décrivent 56.
- Planches : 157 dans `docs/design/planches/`, nommées librement ; 211 tickets sur 824 portaient une ligne `Maquette:` le 1er janvier. Ne pas les renommer (P-14).
- Galerie : la page `/design` de l'application web montre les vrais composants, en neuf sections. Elle est partielle et antérieure à la dernière révision de la charte.

### Étape 3 : l'écran dans le projet de suivi qualité

Proposé : une entrée « écrans » dans le schéma pivot (identifiant, contexte, titre, fichier, lien vers le canevas, features, tickets, règles, date de validation, écran dont il est la variante) ; la CLI la remplit ; un bouton « Écrans » sur une feature, un ticket, une règle. Le projet de suivi qualité montre la copie du dépôt, d'abord l'image, parce qu'une MOA cliente n'a pas forcément accès au canevas. C'est une évolution du schéma, donc une spec dans le dépôt du projet de suivi qualité. Le parcours n'y entre pas (P-21, `RULE_ALL_ANC-25` rejetée).

### Étape 4 : `revue-ux`

- **Quand.** Sur la maquette avant le code, puis sur l'écran codé avant livraison. Jamais en CI pour la partie jugement : verdict instable, décisions humaines, coût. La CI vérifie seulement que la revue a eu lieu.
- **Trois passes, en contextes vierges.** 1) Parcours par persona, chaque étape notée de 1 à 3 (méthode PURE de NN/g), d'où un score comparable d'une version à l'autre ; le novice : sait-il quoi faire, voit-il l'action, comprend-il le retour ; l'expert : nombre d'étapes, densité, actions en masse. 2) Information par écran : tunnel ou non, utile à cet instant, le reste accessible mais replié, texte superflu ou aide manquante. 3) Contrôles mesurables : `impeccable detect`, axe, débordements et troncatures.
- **Décisions d'ergonomie passées**, gardées comme des cas avec leur contexte et leur raison, jamais comme des règles (documents accessibles partout, encarts repliables).
- **Défaut ou proposition.** Un écart à la charte devient un ticket ; une idée de refonte devient une question au produit, avec une maquette.
- **Un constat mesurable confirmé devient un test e2e permanent.**
- **Traçabilité proposée** : une section `## Revue UX` dans la PR qui touche un écran, peut-être un quatrième axe de `revue-de-ticket`.
- **Évaluation** : lui donner des écrans d'avant refonte et vérifier qu'il retrouve ce que le produit avait corrigé.
- **Détecteur d'Impeccable** : § 3.4. Une dépendance nouvelle attend l'accord d'une personne.
- Idée annexe : deux questions de ressenti par parcours dans le cahier de recette, pour comparer l'avis de la recetteuse au score de l'agent.

## 3.7 Ce qu'aucune étape ne porte encore

Proposé au produit, jamais refusé, mais absent des quatre étapes validées. À lui présenter avant la fin du chantier 1, en une question. Recommandation : la recette hors script juste après la repasse du premier module du projet pour l'aide aux personnes, car elle a besoin des personas et des parcours écrits à ce moment-là ; les contrôles du design system pendant cette même repasse. Puis l'inscrire dans la carte, et y élargir la ligne `Objectif:` à la QA, sans nom de projet.

### Axe 1 : la recette fonctionnelle hors script

C'est la réponse à la première demande du produit (§ 3.1) et rien ne la porte encore.

- **Couverture mesurée.** La table état × geste de `recette-humaine` devient un fichier lisible par un script, qui liste les cases sans test.
- **Séquences générées.** Tests fast-check « model-based », déjà dans `socle-tests`, sur la machine à états de l'objet central.
- **Exploration machine.** Bombadil (MIT) parcourt l'interface et vérifie qu'il n'y a ni exception, ni erreur 4xx ou 5xx, ni invariant cassé ; la nuit, jamais sur une PR. Jamais essayé ici.
- **Skill `recette-exploratoire`.** Après la livraison d'un module, avant la recetteuse, jamais en CI. L'agent reçoit une charte (un persona, un parcours, une famille de défauts) et joue hors script : retour arrière, double clic, deux onglets, abandon, lien profond, mobile. Le produit arrête la liste des chartes avant le jeu. Chaque constat est rejoué par un agent neuf, puis devient un ticket et un test rouge. Il constate, il ne corrige pas. Chartes et comptes rendus sous `docs/recette/<module>/`.

### Axe 3 et lien avec la recette

- **Design system.** Les jetons du code comme source unique, d'où sortent les tableaux de la charte et la page « Design system » du canevas. Galerie `/design` dans les trois applications, avec un gate qui refuse un composant absent ; régression visuelle Playwright sur cette galerie seule ; couleurs en dur refusées partout ; axe sur le projet de suivi qualité. Recommandé sans Storybook. Chartes à resserrer : le projet pour l'aide aux personnes (référence et journal mêlés), le projet MAJ pour les fédérations de sport (3 608 lignes). Les contrôles actuels sont étroits : le projet de suivi qualité ne refuse que les anciens jetons, le projet pour l'aide aux personnes ne compare que les couleurs du web et du mobile.
- **Recette.** L'écran attendu à côté de chaque cas du cahier ; un défaut cite sa planche. Un script liste les features sans écran, les écrans validés jamais codés, les planches changées après le code, les règles qui refusent une saisie sans état d'erreur dessiné.
- **Site de maquettes hors de Claude.** Le produit l'a demandé comme possibilité : un site statique généré depuis `docs/design/`. Possible, les planches étant autonomes (A-6) ; non planifié.
- **Le projet MAJ pour les fédérations de sport.** Cinq personas dans le PRD mais deux dans `design.md` : à réconcilier. Le skill `parcours-federation` donne déjà des parcours. Un canevas au plus 512 fichiers et 40 pages : le couper par fédération au besoin (A-1).

## 3.8 L'ordre du premier plan

Pour mémoire, avant le retour du produit : 1) contexte et design system sur un pilote ; 2) `revue-ux` sur un module ; 3) `recette-exploratoire` et couverture mesurée ; 4) les autres projets. Le produit a mis les maquettes en tête ; les points 1 et 2 ont été replacés, le point 3 ne l'a pas été. Après le projet pour l'aide aux personnes vient le projet MAJ pour les fédérations de sport, avec ses fédérations.
