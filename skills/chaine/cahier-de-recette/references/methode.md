# Cahier de recette — méthode

Annexe de `SKILL.md`. Le skill fixe le déroulé ; ce fichier dit comment écrire un cahier qui se joue sans aide, et ce que les campagnes passées ont appris. Les familles de défauts (A à I) et le ticket de défaut sont ceux de `recette-humaine` (`references/methode.md`) : une anomalie triée en défaut porte sa famille.

## Rédiger

**Pour qui.** La recetteuse ne connaît ni le code ni le vocabulaire de l'équipe. Elle lit l'écran et le compare à une phrase. Chaque cas se joue sans demander quoi que ce soit à personne.

**Un parcours** couvre un sujet livré (un retour du client, une spec, un correctif) : son `but` dit en une phrase ce que l'utilisateur obtient, `origine` d'où il vient, `regles` les règles du registre qu'il touche, `prerequis` l'état dont il part (un préalable `M<n>`, ou un cas d'un parcours précédent : « R1.2 joué : … »). Les parcours se jouent dans l'ordre ; un parcours qui dépend d'un autre le dit.

**Un cas** = un compte, des étapes, un attendu.

- **Le compte** est toujours dit : la recetteuse se connecte avant la première étape.
- **Les étapes** nomment ce qui est à l'écran, entre guillemets français, tel qu'affiché : « Dans le menu de gauche, cliquez sur « Épreuves » ». Une action par étape. Les chemins qui reviennent deviennent des raccourcis (`format.md`).
- **L'attendu** dit ce que la recetteuse doit voir, avec le texte exact quand il est fixé (« La phrase dit « … » »), et ce qui ne doit pas apparaître. Quand le texte n'est pas fixé : « Notez le texte exact du message ».
- **Un cas qui laisse un état** pour la suite le dit : « Laissez cet ordre : R2 le relit ». Un cas qui remet en état ce qu'un autre a changé existe (« Remettre la date limite »), en fin de parcours.
- **Les types** se répartissent : des nominaux, au moins un cas d'erreur quand le geste a un refus, un contre-essai quand un changement ne doit pas déborder (une autre association, un autre rôle), des « à confirmer » pour ce que le produit n'a pas tranché, plutôt qu'un attendu inventé.
- **Un cas « téléphone » par parcours** (`mobile`) : refaire en 375 px puis 768 px les cas qui ont le plus d'interface, et dire ce qui doit tenir (toucher au doigt, rien ne dépasse sur le côté, texte qui passe à la ligne).

**Les préalables** (`M<n>`) disent l'état que la recetteuse trouvera : quelle épreuve, ouverte jusqu'à quand, quels dossiers, quels comptes. Ils sont vérifiables : chacun a sa vérification dans `verifierPrealables`.

**Les comptes** : un repère court et parlant (`ORG-DEMO`, `PAR-ALI`), l'adresse, qui c'est, et où le trouver sur la page de connexion. Un compte créé pour la campagne porte un nom qui le dit (« Recette-Admin »). Un homonyme entre une donnée fictive et la recetteuse se signale dans un encart du guide.

**Les fichiers fictifs** (logos, PDF) sont faits pour la campagne et le disent dans leur contenu (« document fictif ») ; jamais un document réel.

## Les leçons des campagnes passées

**Des identifiants explicites.** Des résultats indexés par la position du cas ont glissé quand un cas a été inséré au milieu d'un parcours : les saisies de la recetteuse se sont retrouvées sous le mauvais cas. D'où l'identifiant écrit, jamais réutilisé, et le retrait au lieu de la suppression (`format.md`).

**Le limiteur de connexions.** L'application limite les connexions par compte : une mise en place qui se reconnecte à chaque geste, ou un rejeu qui change de compte à chaque cas, se fait refuser au bout de quelques minutes. Regrouper les gestes par compte, garder la session (cookies) entre deux appels, et dans le cahier, quand l'ordre le permet, enchaîner les cas d'un même compte.

**Des données de démonstration qui se prêtent au geste.** Une épreuve de démonstration déjà courue, une catégorie fermée, des inscriptions closes : le cas se bloque pour une raison qui n'a rien à voir avec la livraison. Avant d'écrire un cas, vérifier que les données qu'il touche permettent le geste ; sinon, un préalable qui les prépare (dates à venir, fenêtre ouverte, catégorie ouverte).

**Des préalables posés par l'application, jamais par SQL.** Une donnée écrite en base saute les règles que la recette vérifie et produit un état que l'application n'aurait pas pu produire : un défaut constaté dessus n'en est pas un, et un défaut réel peut se cacher. La mise en place joue l'API comme le navigateur.

**Une photo de la base avant tout rejeu agent.** Un rejeu crée des dossiers, envoie des courriels, change des réglages. Sans photo prise avant, rien ne ramène l'environnement d'essai à l'état que la recetteuse attend, et la campagne suivante part d'un état inconnu. La remise en état se vérifie par une comparaison à la photo, table par table, et ne se croit pas sur parole.

**Le panneau du navigateur intégré peut être masqué.** Un panneau caché rend des captures vides ou à une largeur qui n'est pas celle demandée, et ses mesures de temps sont faussées. Vérifier qu'il est affiché (`tabs_context`), lire la page par son texte, et juger une mise en page par des mesures JavaScript : `document.documentElement.scrollWidth > clientWidth` pour un débordement, `getBoundingClientRect()` pour une taille de cible au doigt.

**Une anomalie note le texte exact affiché.** « Le message est faux » ne se corrige pas ; « La phrase dit « Renseignez d'abord le compte. » » se corrige, se cherche dans le code et se compare à l'attendu. La note dit aussi l'appareil, la largeur et l'heure. La page le rappelle dans la note vide ; le rejeu agent s'y tient.

**Trier avant de corriger.** Une campagne a rendu trois sortes de constats : des défauts, des décisions que le produit n'avait pas prises, et des erreurs du cahier lui-même. Les mêler fait corriger du code qui avait raison, ou écrire un ticket pour une question. Le tri vient avant tout ticket.

## Le rejeu agent

Un rejeu agent ne remplace pas la recetteuse : il confirme ses anomalies, précise un texte, ou rejoue après correctif. Il se fait sur demande, après la photo, et finit par la remise en état vérifiée.

- Un cas rejoué donne : statut, texte exact affiché, largeur, heure, et la différence avec l'attendu.
- Une anomalie de la recetteuse que le rejeu ne reproduit pas n'est pas écartée : elle se note « non reproduite », avec les conditions du rejeu, et reste à trier.
- Le rejeu ne touche pas la base de l'artifact : ses résultats vivent dans `rejeu-<date>.md`.

## Ce que la recette ne fait pas

- Elle ne remplace ni les tests ni la relecture : elle les suit.
- Elle ne tranche pas une règle : un attendu sans source devient un « à confirmer » ou une question au produit.
- Elle ne corrige rien : un défaut devient un ticket, qui passe par la chaîne ordinaire.
