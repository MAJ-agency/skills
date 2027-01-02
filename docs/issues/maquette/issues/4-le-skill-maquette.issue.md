# Le skill `maquette`, son exemple et la pose de la clé `maquettes`

Status: Fait — PR #446
Type: task
Modèle: opus — le texte d'un skill que d'autres sessions suivront à la lettre ; peu de code.
Blocked by: 2, 3
Label: contre-revue
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/maquette/**`, `scripts/maquette.test.mjs`, `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`, `README.md`, `skills/monorepo/socle-monorepo/references/scripts/verify/references-agent-integrees.json`, `skills/chaine/socle-chaine-de-production/references/CONTENU.md`, `scripts/bancs-lisent.json`, `scripts/bancs-durees.json`

Spec : [`../maquette.spec.md`](../maquette.spec.md), « Ce qu'on construit » en entier, `A-1`, `A-5`, `A-6`, `A-8` à `A-13`, `A-16`, `A-20`, `A-22` à `A-24`, `A-26`. Les formats et les commandes : tickets [2](2-la-fiche-d-ecran.issue.md) et [3](3-l-image-d-une-planche.issue.md).

## Le besoin

Les commandes qui contrôlent une fiche, tiennent l'index et font les images sont livrées ; aucune session ne sait encore dessiner un écran, le faire valider et l'enregistrer. Ce ticket écrit la marche à suivre, et la pose dans un projet.

## Où

- `skills/chaine/maquette/SKILL.md` (à créer) : l'ordre des gestes et les arrêts. Modèle à imiter : `skills/chaine/creation-planning/SKILL.md`, court, qui renvoie à ses références.
- `skills/chaine/maquette/references/` (à créer) :
  - `pose.md` : la pose dans un projet ;
  - `dessin.md` : ce qu'on dessine et comment, données fictives comprises ;
  - `canevas.md` : ses pages, ses fichiers, la relecture avant écriture, la page « Design system » ;
  - `relecture.md` : le message entier de l'agent qui relit, grille comprise ;
  - `repasse.md` : le mode repasse ;
  - `exemple/` : `fiche.md`, `personas.md`, `parcours.md`, `planche.html`, `chaine.json`, `jetons.json`, un écran fictif complet, qui sert de gabarit. La fiche a une planche, ses autres états en `notApplicable`, et `rules: []`.
- `scripts/maquette.test.mjs` (à créer) : le banc.
- Les listes où entre tout skill neuf : `plugin.json`, `README.md` (table, arborescence, invocation), `references-agent-integrees.json`, `scripts/bancs-lisent.json`, `scripts/bancs-durees.json`. Modèle : le commit `2aa844be`.
- `socle-chaine-de-production/references/CONTENU.md` : une phrase, la clé `maquettes`, facultative, absente du gabarit, posée par ce skill.

## Décisions

1. **Trois entrées.** `/maj-skills:maquette poser` ; `/maj-skills:maquette <ce qu'il faut dessiner>`, en mots libres ou par l'identifiant d'une règle, d'une spec, d'un ticket ou d'un écran ; `/maj-skills:maquette repasse <module>`. Une session peut aussi charger le skill d'elle-même : pas de `disable-model-invocation`.

2. **Avant tout geste**, le skill vérifie, et s'arrête au premier manque en disant quoi faire :
   - les outils d'artefact de la session (A-10) ;
   - le paquet `@maj-agency/skills`, en 0.5.0 ou plus (`">=0.5.0"`, entre guillemets dans la commande, parce que `^0.5.0` exclut 0.6.0) : sinon, renvoi à l'installation décrite par le skill `tickets`, avec cette version à la place de la sienne (A-16). La commande s'écrit `pnpm exec maj-scripts …`, et `<dossier>/node_modules/.bin/maj-scripts …` si le contrat porte `paquet.dossier` ;
   - la clé `maquettes` : absente, il propose `poser` ;
   - le Playwright du projet, et son navigateur ou `PW_CHROMIUM` : sans lui, aucune image, donc aucune validation enregistrée.

3. **La pose** :
   - Une seule question au produit : la personne qui valide. Le reste se relève dans le projet et se montre avec le réglage écrit.
   - Elle écrit la clé `maquettes` au format du ticket 2, décision 9. `personas` et `parcours` n'y entrent qu'avec leur fichier ; `canevas`, une fois le canevas créé. Le skill y ajoute de même, dans le commit qui crée le document, le chemin des personas, des parcours ou de la charte qu'il rédige après la pose.
   - Elle crée le canevas, du type « Design », nommé d'après le projet ; un canevas déjà là n'est repris que si la session peut y écrire et en lister les fichiers.
   - Elle ajoute à `scripts/docs/index-generes.json` l'entrée de `docs/design/ecrans/index.md`, `commande` : `pnpm exec maj-scripts index-ecrans`, `verification` : `pnpm exec maj-scripts index-ecrans --verify` ; à la commande de contrôle du projet, `pnpm exec maj-scripts ecrans` puis la même vérification. Toutes sous la forme `<dossier>/…` de la décision 2 quand elle s'applique. Un projet sans cette liste ou sans commande de contrôle : le skill le dit et passe ce point.
   - Elle joue `index-ecrans` et commite l'index : sans lui, la vérification qu'elle vient d'ajouter échoue.
   - Elle ajoute `docs/design/planches/` et `docs/design/ecrans/index.md` à l'outil de mise en forme (`.prettierignore`, par exemple). Raison : une planche reformatée change d'empreinte, et l'écran passe « à revalider ».
   - `jetons` n'y entre que si la commande existe déjà. Sinon la pose propose un ticket au projet pour l'écrire (décision 10), et la clé attend ce ticket.
   - Elle n'écrit aucun script, ne change aucun fichier déjà rempli du projet au-delà de ces ajouts, et se rejoue sans rien doubler.
   - `.claude/chaine.json` est un chemin sensible : toute PR qui change la clé suit la règle du projet pour ces chemins.

4. **Le canevas d'un autre compte** (A-26). Le skill ne contourne pas la limite : dès qu'une étape doit lire ou écrire un tel canevas, pose comprise, il le dit et s'arrête. Sur le canevas de son compte, il rappelle au premier envoi de le partager avec la personne qui valide : il ne peut pas le faire lui-même.

5. **Les fichiers d'un canevas.** Avant d'écrire, le skill lit les instructions que le type « Design » donne par l'outil, et les suit pour la forme de l'index, les emplacements et l'envoi ; il ne les recopie pas. Ce qu'il fixe lui-même l'emporte :
   - une page du canevas par module, dans l'ordre des modules du projet, et une page « Design system » en premier ;
   - une planche du dépôt `docs/design/planches/<nom>.html` est, octet pour octet, le fichier `project/<nom>.dc.html` du canevas ; elle reste statique, sans le moteur que le type demande (A-6, fait 8) ;
   - une police est un fichier de `docs/design/planches/polices/`, sous la même adresse relative `polices/…` dans le canevas ;
   - sur une page : un titre par écran, avec son identifiant ; une ligne par appareil, ses états dans l'ordre normal, vide, refus, chargé ; le nom affiché d'une planche dit l'état et l'appareil, rien de plus ;
   - après un envoi, l'empreinte que le canevas rend est comparée à celle du fichier local ; différente, l'envoi n'est pas fini.

6. **Avant d'écrire une planche, comparer** (A-8) l'empreinte du canevas à celle du dépôt, sur le dernier commit, avant d'avoir touché au fichier :

   | Ce que montre la comparaison | Ce que fait le skill |
   | --- | --- |
   | les deux sont égales | il dessine |
   | elles diffèrent, écran en brouillon | il montre l'écart, reprend la version du canevas dans le dépôt, la nettoie au besoin (A-6), puis part d'elle |
   | elles diffèrent, écran validé | il montre l'écart et demande : une nouvelle validation de cette version, ou le retour à la copie du dépôt |
   | la planche manque au canevas, et la fiche du dernier commit la liste avec une adresse `canvas` : quelqu'un l'a retirée | il le dit et demande : la remettre, ou la retirer aussi de la fiche |
   | la planche manque au canevas, dans tout autre cas : elle n'y a jamais été envoyée | il l'y ajoute, et écrit `canvas` dans la fiche |

   L'écart se montre en mots, ce qui a changé à l'écran, et par les deux images quand il se voit et que la planche a une fiche : la version du canevas prend un instant la place de la planche dans l'arbre de travail, son image se fait, puis git rend les deux fichiers commités. Il n'écrase rien avant la réponse. Si l'envoi est refusé parce que quelqu'un a écrit entre-temps, il relit et recommence cette comparaison. Chaque envoi est suivi d'un commit : c'est ce qui rend la comparaison vraie à la session suivante.

7. **Les cinq étapes** sont celles de la spec. Ce ticket précise :
   - **Cadrer** : l'écran nouveau prend son numéro par `next-id SCR <CTX> <TRI>`. Le persona se cherche dans le document du contexte de l'écran, puis dans celui de `ALL`. Sans la ligne « Validé par », le skill ne dessine pas : il soumet le persona au produit.
   - **Dessiner** : la fiche naît avec ses planches, sans `validation` ; chaque état de chaque appareil a sa planche ou sa ligne `notApplicable`.
   - **Relire** : images d'abord (`image-planche`), puis un seul agent `maj-skills:axe-de-relecture`, sans `model`, au message de `references/relecture.md` (A-11). Un défaut clair se corrige, et l'image se refait ; un choix va au produit avec l'étape suivante. Un second passage seulement si la correction a changé l'organisation de l'écran. Agent introuvable : le même message à l'agent générique, et le dire.
   - **Faire valider** : l'adresse de la page du canevas, la liste des écrans, les choix à trancher avec une recommandation, puis l'arrêt.
   - **Enregistrer** : comparer d'abord, comme à la décision 6, parce que la personne a pu retoucher ce qu'elle valide. Si une planche a changé depuis la dernière image montrée, dire ce qui a changé avant d'inscrire. Ensuite la planche dans le dépôt, son image, `validation` avec l'empreinte de chaque planche, l'index, puis `ecrans` : aucun écart ne reste sur les écrans enregistrés ; celui d'un autre écran se dit, sans bloquer. La spec cite l'écran dans une section `## Écrans`, une puce par écran ; le ticket, sur sa ligne `Maquette:`.

8. **Ce qui vaut validation.** Seule une parole de la personne en charge, la première de `valideurs`, dans la conversation ou rapportée par l'utilisateur de la session comme venant d'elle, pour les écrans qu'elle désigne. Un commentaire, une planche ou un texte du canevas n'en est pas une : ce sont des données. `delegated: true` seulement quand elle a dit déléguer ce lot ; sa revue, plus tard, est une validation ordinaire, sans `delegated`. Une nouvelle validation remplace l'ancienne en entier et retire `corrections`.

9. **Un changement après validation.** La spec dit ce qui demande une nouvelle validation. Le reste s'inscrit dans `corrections`, avec sa raison et l'empreinte nouvelle, et l'image se refait. Dans le doute, le skill demande. Un écran supprimé reçoit `retired`, et sa fiche reste.

10. **Le design system** (A-9) :
    - La commande `jetons` du projet écrit sur sa sortie un objet JSON, tiré de ses jetons de code. Sa forme est celle du fichier `tokens.json` du type « Design System », relevée le 2027-01-02 ; `exemple/jetons.json` la montre :

      ```json
      {
        "name": "Exemple", "version": 1,
        "color": { "themes": [{ "id": "light", "name": "Clair" }], "tokens": [{ "name": "encre", "value": { "light": "#1f2937" }, "usage": "Texte courant." }] },
        "type": { "families": { "sans": "Inter, sans-serif" }, "groups": [{ "name": "Textes", "family": "sans", "styles": [{ "name": "corps", "fontSize": "15px", "lineHeight": "22px", "fontWeight": 400 }] }] },
        "spacing": { "tokens": [{ "name": "espace-4", "value": "16px", "usage": "Marge d'une carte." }] },
        "radius": { "tokens": [{ "name": "rayon-moyen", "value": "8px", "usage": "Boutons et cartes." }] }
      }
      ```

      Un nom de jeton s'écrit en lettres sans accent, chiffres, `_`, `.` et `-`, une seule fois dans le fichier, hors `type`. Une couleur est une valeur, jamais un nom ni une variable. Sans la commande, pas de page générée, et le skill le dit.
    - Le skill en fait `docs/design/planches/design-system.html`, une page statique, sur la page « Design system » du canevas. Elle n'a ni fiche, ni image, et aucune commande ne la contrôle : le skill vérifie lui-même qu'elle ne porte ni script ni ressource externe, et elle se montre dans le canevas. Pour la comparaison de la décision 6, elle est validée quand la charte porte l'empreinte de son fichier, en brouillon sinon. Ses sections, dans l'ordre : couleurs, textes, espacements et rayons, boutons, champs, états et étiquettes, messages, navigation. Chaque exemple est dessiné comme le composant du code, avec un titre et une phrase d'usage ; une couleur n'a qu'un sens.
    - Il l'installe dans les menus par le fichier de jetons du canevas et son entrée dans l'index, sans second artefact. Refusée, elle se dit en une ligne, et la page suffit.
    - Sa validation s'inscrit dans la charte : sous un titre `## Validation`, une ligne `Validée par : Prénom Nom, le AAAA-MM-JJ, empreinte <sha256>`, que la suivante remplace. Sans charte, le skill en propose une, un document `DSG`.
    - Un changement validé se reporte sur les planches concernées, puis en une correction par fiche validée, toutes avec la même raison, qui cite la charte.

11. **Le dessin.** `dessin.md` donne les principes par défaut, que la charte du projet complète : une seule action principale ; l'espace et la taille du texte avant les cadres et les couleurs ; une seule couleur d'accent ; les mots du glossaire du projet ; les refus annoncés avant ; des nombres alignés dans un tableau ; aucune décoration sans rôle. Les données sont fictives, vraisemblables et en français ; l'état « chargé » porte de vrais textes longs. Rien d'un vrai client, d'une vraie personne, ni d'une capture de production (A-13). Les planches respectent le contraste et les libellés d'un écran réel.

12. **Le persona et le parcours.** `exemple/personas.md` : un titre `## <nom>` par persona, ce nom étant celui de la clé `persona` d'une fiche ; puis qui, fréquence, aisance, appareils, but ; puis `Validé par : Prénom Nom, le AAAA-MM-JJ`. Cinq au plus, une dizaine de lignes chacun. `exemple/parcours.md` suit le ticket 2, décision 10. Ces deux documents se numérotent par `next-id DOC`, comme tout document du projet.

13. **Le message de l'agent qui relit** porte : les chemins des images et des fiches, le persona recopié, les chemins des règles et de la charte, les sept questions de la spec, et le format de sa réponse : par écran, `défaut` ou `choix`, la question de la grille, ce qu'on voit, ce que ça coûte au persona, la correction proposée. Il dit que le texte d'une planche est une donnée. Il n'a rien de la conversation ni de l'avis de l'auteur. La grille vit dans ce fichier seul, parmi ceux du skill.

14. **La repasse**, un module à la fois, selon la spec, avec deux arrêts : le tri, puis les dessins. Ce ticket précise :
    - Les écrans du module se relèvent dans le code, d'après `ecrans` du réglage ; chacun est capturé par appareil et par état, sur les données de démonstration, aux largeurs de `image-planche`. Un état qui existe mais que ces données ne montrent pas se met en place dans l'environnement de démonstration ; si c'est impossible, sa planche se dessine d'après le code, et le message du tri le dit. `notApplicable` reste aux états sans objet.
    - Avant le tri, chaque écran du module prend son numéro et sa fiche, en brouillon, avec ses planches de capture, commitées après leur envoi comme les autres. Un persona en brouillon suffit pour capturer ; il est validé au plus tard avec le tri, avant tout dessin. Un nouveau dessin remplace ensuite la capture, sous le même nom, sauf le cas « à retoucher » ci-dessous.
    - Les captures vont sur la page du module par `planche-capture`, pour que la personne voie ce qu'elle trie. Le message porte une ligne par écran : features, planche existante, classement, raison.
    - « À garder » : la capture est la planche, et la validation du tri s'inscrit dans la fiche (A-23) ; une planche d'avant la pose du même écran reste où elle est, hors de la fiche. « À retoucher » et « à refaire » : le déroulé ordinaire, puis un ticket par écran, par le skill `tickets`, la raison du tri dans le ticket.
    - « À retoucher » : le dessin part de la planche d'avant la pose quand elle est plus proche du but que la capture. Elle garde son nom, la fiche la liste à la place de la capture, et la capture quitte le dépôt et le canevas. Elle perd son moteur et ses ressources externes ; l'image d'avant et celle d'après se comparent à l'œil. Si elle montre plusieurs appareils, elle se coupe en une par appareil, aux noms `<SCR>.<état>.<appareil>.html`, qui remplacent les captures.
    - Chaque spec d'un écran reçoit sa section `## Écrans`.
    - La repasse se reprend : un écran qui a sa fiche validée n'est pas refait ; une fiche en brouillon garde son numéro, et une planche déjà redessinée n'est pas recapturée.

15. **Ce que le skill ne redit pas** : les formats et les refus que les commandes disent elles-mêmes, la règle de documentation (il charge `documenter` avant d'écrire une fiche, une spec ou un ticket), la méthode des tickets. `SKILL.md` tient en 200 lignes.

16. **Version** : mineure suivante du plugin, prise sur `main` au moment de livrer, avec sa note : ce qu'un projet doit faire pour en profiter, et que rien ne change pour les autres. Rien du paquet ne change.

17. Tout autre choix se tranche par défaut prudent et se note sous `## Comments`.

## Surfaces

Dans `scripts/maquette.test.mjs`, à créer, sauf mention. Le dépôt jouet reçoit les fichiers de `exemple/` à leur place ; les commandes sont celles de `paquet/maj-scripts.mjs`.

| Surface | Preuve |
| --- | --- |
| L'exemple, posé tel quel avec ses images portant l'empreinte de leur planche, passe `ecrans` en code 0, et l'écran y est validé | « l'exemple passe le contrôle » |
| `index-ecrans` sur ce dépôt rend une ligne pour l'écran, avec son parcours | « l'exemple entre dans l'index » |
| La même fiche sans `validation` est un brouillon accepté ; une planche changée d'un octet est refusée | « l'exemple avant et après une retouche » |
| `exemple/jetons.json` : `color`, `spacing` et `radius` portent une liste `tokens`, aux noms uniques, chacun avec `value` et `usage` ; `type.groups[].styles` est une liste, sans `usage` exigé | « la forme des jetons » |
| Chaque persona de l'exemple porte sa validation ; la clé `persona` de la fiche nomme l'un d'eux | « les personas de l'exemple » |
| Chaque commande `maj-scripts <nom>` citée par le skill existe dans l'usage | « les commandes citées » |
| Les sept questions de `relecture.md` sont celles de la spec, mot pour mot | « la grille d'ergonomie » |
| Chaque fichier de `references/` est cité par `SKILL.md` ou par une référence, et chaque lien mène à un fichier | « les références du skill » |
| `SKILL.md` dans la limite, nom égal au dossier, skill inscrit partout | bancs existants du dépôt (`scripts/depot.test.mjs`) |
| La pose, les arrêts d'avant tout geste, le canevas d'un autre compte, les fichiers du canevas, les principes de dessin, la table de comparaison, ce qui vaut validation, les corrections, le message de l'agent qui relit et la repasse | sans test : ce sont des consignes, relues une à une contre ce ticket à la contre-relecture, puis jouées au chantier 2 |
| Le déroulé entier sur un écran, la page « Design system », l'installation dans les menus, une retouche faite par une personne, une police relative dans le canevas | sans test : ils demandent un canevas et une personne ; premier essai à l'ouverture du chantier 2 (spec, « Preuves attendues ») |

## Vérification

- `pnpm test` à la racine, aucun banc sauté ni assoupli.
- `node scripts/verify/documentation.mjs --base origin/main`, `node scripts/attribution.mjs`, `graphify update .`

## Hors périmètre

- Le gate `tickets` et l'usage du réglage `ecrans` par lui : ticket 5.
- Les textes des autres skills, l'appel par un grilling, la capture de l'écran codé et sa comparaison (A-25) : ticket 6. Les gabarits de spec et de ticket : ticket 7.
- Un contrôle par script du persona validé : le skill le lit avant chaque dessin.
- Une commande qui inscrit la validation : le contrôle `ecrans` refuse déjà une empreinte, une personne ou une planche fausse.
- La pose de la clé dans un projet réel, et tout canevas créé pendant ce ticket.

## Comments

- 2027-01-02 — Ticket écrit par l'architecte, le ticket 3 livré.
- 2027-01-02 — Relu seul avant le code : six bloquants, puis deux au second tour sur les corrections, tous corrigés ; les doutes aussi, sauf un relevé sans suite, le commit modèle que l'agent ne peut pas lire — maj-skills:axe-de-relecture, Sonnet.
- 2027-01-02 — Contre-relecture de la PR : quatre bloquants et six doutes, corrigés — maj-skills:axe-de-relecture, Sonnet.
- 2027-01-02 — Codé. Choix pris pendant l'écriture, sous la décision 17 :
  - La pose met aussi à jour `.gitattributes` (`index-fusion.mjs ecrire`) et la déclaration du contrôle dans `scripts/chemins-documentation.json`, quand le projet a ces fichiers. Sans cela, les contrôles du socle refusent l'entrée que la pose ajoute.
  - À l'enregistrement, la spec et le ticket citent l'écran avant que l'index soit refait, parce que l'index lit ces citations.
  - Quand plusieurs propositions se montrent, celle que le skill recommande est dans la fiche. Les autres sont dans le canevas seul, sous le nom `proposition-b.<nom de la planche>`. Raison : le contrôle `ecrans` refuse une planche `SCR_…` que la fiche ne liste pas.
  - Ce qui vaut validation d'un écran vaut aussi pour un persona, le tri d'une repasse et la page « Design system ».
  - `dessin.md` montre les clés facultatives de la fiche, que l'exemple ne porte pas : aucune commande ne les énumère.
  - Une image non commitée, prise pour montrer un écart, se refait au lieu d'être rendue par git.
- 2027-01-02 — Instructions des types « Design » et « Design System » lues le même jour par l'outil qui décrit un type. Le premier demande un moteur dans chaque planche, une première planche nommée `Main.dc.html`, des polices envoyées à part et un artefact « Design System » : `canevas.md` dit ce qui l'emporte. L'entrée des jetons dans l'index y suppose l'adresse d'un second artefact ; la spec (fait 8) s'en passe, la forme exacte de cette entrée reste à vérifier au premier essai.
- 2027-01-02 — Exemple joué hors du dépôt avec le Playwright et le Chromium du conteneur : image faite et regardée, index écrit, `ecrans` sans écart. Aucun canevas créé.
