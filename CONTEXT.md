# Chaîne de production par agents

Le vocabulaire de la méthode que ce dépôt pose dans les projets : qui tient quel rôle quand plusieurs sessions d'agent construisent un logiciel en parallèle.

## Language

### Rôles

**Produit**:
La personne qui tranche ce qui change la vie des utilisateurs, le coût ou le délai, et qui répond du résultat.
_Avoid_: client, humain, PO

**Architecte**:
La session unique d'un programme qui mène l'amont — questions au produit, décisions, specs — et qui est seule à parler au produit.
_Avoid_: conducteur (ancien sens, cartes d'avant le 2026-11-13), architecte de chantier

**Conducteur de chantier**:
La session qui fait tourner un chantier à partir d'une spec validée : elle découpe les tickets, lance les sessions filles et les suit.
_Avoid_: architecte (ancien sens, cartes d'avant le 2026-11-13), chef de chantier

**Session fille**:
La session qui réalise un ticket, ou un groupe de tickets que le conducteur confie à une même PR (même module, mêmes fichiers chauds, ou l'un qui débloque l'autre dans la vague), puis s'arrête.
_Avoid_: worker, sous-agent (un sous-agent vit dans la session qui le lance)

**Capitaine de fusion**:
Une session qui fait entrer les PR prêtes dans la branche d'intégration, une par une ; plusieurs peuvent tenir la même file.
_Avoid_: merger, intégrateur

### Relecture indépendante

Le vocabulaire du régime 8, où l'auteur d'une PR ne la relit plus. Les textes du régime 7 (`revue-de-ticket`, `revue-adversariale`) gardent leurs mots jusqu'à leur retrait.

**Relecteur**:
La session qui aiguille les relectures d'un dépôt : elle lance une session de relecture par PR, et ne relit rien elle-même.
_Avoid_: « relecteur » pour autre chose (la session qui relit est une session de relecture, son sous-agent un axe)

**Session de relecture**:
La session que le Relecteur lance pour relire un tour d'une PR, et qui écrit le verdict ; une autre session que l'auteur de la PR.
_Avoid_: relecteur

**Axe**:
Un sous-agent en contexte vierge, lancé par la session de relecture avec une liste fermée de critères.
_Avoid_: relecteur, revue

**Agent défini**:
Une définition de sous-agent livrée par le plugin, lancée par un skill sous son nom `maj-skills:<nom>`, qui fixe ses outils, son modèle et son contexte.
_Avoid_: « agent personnalisé », « type d'agent » pour une définition

**Relecture simple**:
La relecture d'une PR de pure documentation quand le contrat le règle : une session au couple `ordinaire` et un seul axe, Documentation simple, sauf deux verdicts exigés.
_Avoid_: relecture légère

**Constat**:
Ce qu'un axe relève. Deux gravités : l'écart à un critère écrit, qui arrête la validation de la PR et se corrige ou se conteste ; et le doute, une question, qui ne l'arrête pas.
_Avoid_: défaut, « à corriger », mineur

**Verdict**:
Le commentaire de forme fixe que la session de relecture écrit sur la PR ; sa valeur est validé, incomplet (un axe ou un contrôle n'a pas pu être joué), ou celle qui rend la PR à son auteur (un constat arrête la validation).
_Avoid_: « à corriger »

**Tour**:
Une distribution d'une PR à une session de relecture, complétée au même sommet d'une seconde quand la PR exige deux relectures et que la première valide, numérotée, et les verdicts qui y répondent ; il finit validé, abandonné, ou sur un verdict qui rend la PR à son auteur.
_Avoid_: aller-retour

**Avis**:
Ce qu'une session rend pour un tour d'une PR qui exige deux relectures : le premier avis est celui de la session que nomme la première distribution du tour, le second celui de la session qu'ajoute la distribution `(complète)` ; une remplaçante prend l'avis de la session qu'elle remplace. Un avis est double quand la première distribution du tour qui nomme sa session porte ` (double)`. Dans un tour distribué avant le second avis, dont une distribution sans ` (double)` porte ` (complète)` ou nomme deux sessions, tous les avis sont doubles. Dans le code : `avis` et `doubles` d'un tour, `double` d'un geste (`decision-relecteur.mjs`).
_Avoid_: second verdict, double relecture (le nom de l'exigence)

**Double relecture exigée**:
L'exigence de deux avis pour un tour, que calcule `double-relecture.mjs` selon le réglage `relecture.double` du contrat. Au défaut `sensibles` : un chemin sensible ou une migration touchés, un ticket `Relecture: double`, et deux gardes du calcul (la descente d'une règle haute, un en-tête de règle illisible) ; une règle haute touchée, citée ou montée n'en demande plus qu'une relecture. À `criticite`, la criticité haute en plus. Le Relecteur seul le calcule, depuis la base, et l'écrit dans chaque distribution (` — exigés <n>`), et dans une ligne de validation quand il valide avec un autre nombre ; le capitaine lit la plus récente, sans la recalculer.
_Avoid_: relecture renforcée, relecture haute

**Constat de forme**:
Un constat d'une catégorie qui n'arrête la validation à aucun tour, quelle que soit sa justification : un identifiant en français dans le code de test, un commentaire de code jugé redondant ou inutile (`D7`), un renvoi de ligne, la mise en page d'un document. Il s'écrit sous « Pour la passe de forme », ou reste un doute. À ne pas confondre avec un identifiant en français dans le code de production (`S11`), qui n'est pas un constat de forme.
_Avoid_: constat mineur, coquille

**Delta d'un tour**:
Ce que relisent les axes d'un tour qui suit un tour rendu à l'auteur : les fichiers de la PR changés depuis le sommet de ce tour, et leur diff. Quand le sommet ne diffère du sommet relu que par des fusions de la base : la résolution de chaque fusion et les fichiers dont le diff propre a changé, sans ce que la base apporte.
_Avoid_: diff incrémental, relecture partielle

**Même contenu propre**:
Deux sommets d'une PR, celui du verdict et celui qu'on juge, que ne séparent que des fusions de la cible et des commits d'index générés, ou dont les changements propres, ce que la PR change par rapport à la cible, sont identiques au sens de `git range-diff`. Le verdict du premier vaut pour le second ; seule la CI repasse. En code : `meme-contenu.sh`.
_Avoid_: « aux index près » sans définition

**Contestation**:
La réponse de l'auteur, écrite sur la PR, à un constat qui arrête la validation et qu'il juge faux.

**Arbitrage**:
La décision d'un arbitre, autre que l'auteur, de maintenir ou d'écarter un constat contesté.

**Décision de plafond**:
Ce que décide l'architecte au second plafond d'une PR (le premier est un plafond d'office). Ce plafond compte des tours de relecture rendus à l'auteur (`relecture.plafondTours`), pas la mémoire de travail d'une session (« Plafond », plus bas).
_Avoid_: arbitrage

**Décision de plafond finale**:
La décision de plafond qui clôt le fond d'une PR pour toute sa suite. Marque : `Décision de plafond finale — tour <k> — sommet <sha> — <auteur>`.
_Avoid_: arbitrage, décision définitive

**Plafond d'office**:
Le premier plafond d'une PR, que le Relecteur pose seul, sans décision de personne ; il vaut décision de plafond finale. Marque : `Plafond — régime restreint — tour <k> — sommet <sha>`. À ne pas confondre avec le second plafond, qui est une décision de plafond.
_Avoid_: plafond automatique, arrêt automatique

**Passe de forme**:
Une passe, hors de la relecture, qui applique en une seule PR de documentation les corrections de forme que les relecteurs ont notées dans leurs verdicts, sous « Pour la passe de forme », chacune avec le texte remplacé et le texte neuf. Elle ne cherche rien. La relecture livre un minimum de qualité ; la qualité approfondie revient à cette passe. Son seuil est `relecture.passeDeForme` du contrat. En code : `corrections-de-forme.mjs` (`compter`, `lister`, `appliquer`, `retirer`), `lireCorrections` (`verdict.mjs`) ; le skill `passe-de-forme`, joué par une session Sonnet à effort faible que le conducteur lance (rôle `forme`, tag `role:forme`).
_Avoid_: revue de style, passe de style

**Marque de passe de forme**:
Le commentaire qui ferme le compte des corrections de forme d'une PR source : sa première ligne est exactement `Forme — passe #<p>` (la PR de la passe) ou `Forme — passe sans PR`. En code : `lireMarque` (`corrections-de-forme.mjs`).
_Avoid_: étiquette de passe

**Étiquette**:
Un label GitHub posé sur une PR : `à-relire`, `à-reprendre`, `à-fusionner`, `fusion-bloquée`. Ne pas confondre avec l'étiquette de cas.
_Avoid_: label, dans la prose du régime 8

**Étiquette de cas**:
La marque `[RULE_…#<cas>]` dans le titre d'un test, qui dit le cas attendu d'une règle que ce test prouve ; sans `#<cas>`, elle nomme la règle seule. En code : `ETIQUETTE` et `etiquettesSansCas` (`@maj-agency/skills/preuves`), les étiquettes qui visent un cas que l'en-tête de la règle ne déclare pas.
_Avoid_: tag, label

**Auteur**:
La session qui a écrit la PR.
_Avoid_: propriétaire

**PR de documentation**:
Une PR dont le diff ne contient aucun chemin qui exige la revue, au sens de `revue-exigee.mjs`.
_Avoid_: PR de doc, PR sans code

**Périmètre**:
Ce qu'une PR de documentation déclare contenir avant sa première demande de relecture : ses fichiers, ses décisions, ses sujets ; un commentaire `Périmètre — <objet>`.
_Avoid_: scope, portée

**Périmètre de CI**:
Ce que la CI d'un projet vérifie, calculé par `scripts/ci/perimetre.mjs` : sous CircleCI, par le job `perimetre`, lu par les autres jobs ; sous GitHub Actions, en première étape de chaque job, sans job `perimetre` : PR prête ou non, code ou documentation seule, commit poussé déjà vérifié ou non. Sans lien avec le **Périmètre** déclaré par une PR de documentation.
_Avoid_: périmètre (seul, pour la CI)

**Documentation seule**:
Un diff dont chaque fichier est de la documentation selon le classement de `scripts/chemins-documentation.json` : tout `docs/` et tout `.md`, hors des dossiers de code et de configuration. Une règle, une spec ou un ticket en font partie ; un `.md` sous `apps/` ou `packages/` non.
_Avoid_: doc seule, diff de doc

**Suite**:
Un commentaire `Suite — <objet> — <ticket ou PR>` où l'auteur d'une PR de documentation cite le ticket ou la PR qui reçoit ce qu'il retire ou ce qu'un constat révèle hors de son périmètre.
_Avoid_: report, reliquat

**Renvoi d'un texte**:
Ce qu'un ticket, une spec ou une carte cite comme présent dans l'arbre du sommet : un fichier, une ligne d'un fichier, un nom cité avec ses lignes (`` `nom` l. N-M ``), un identifiant de la grammaire ou un ticket `.NN`. En code : `renvoisDeLaLigne`, `chercherIdentifiant` (`renvois.mjs`, skill `tickets`).
_Avoid_: lien, référence (seuls) ; le renvoi d'une PR par le capitaine (`fusion-bloquée`) est autre chose

**Annonce d'un fichier**:
Un chemin cité suivi de ` (à créer`, ` (nouveau`, ` (neuf`, ` (retiré` ou ` (hors du dépôt` : le texte dit que le fichier n'est pas encore, ou plus, dans l'arbre, et son absence n'est pas un renvoi faux. Elle vaut dans le texte, sa spec, les tickets de sa spec et ceux de sa ligne `Blocked by:`. En code : `annoncesDe`, `seRapporte` (`renvois.mjs`).

### Travail

**Programme**:
Un ensemble de chantiers qui servent un même objectif et partagent un architecte.
_Avoid_: projet, épopée

**Chantier**:
Un lot de tickets issu d'une spec, mené par un conducteur de chantier et livré en une fois.

**Libellé de session**:
Le nom d'une session dans une carte, une passation ou un journal : `<rôle> <ticket, chantier ou programme> du <date>` (« fille 3 du 2026-11-29 »), unique dans le dépôt (une session qui en suit une autre du même libellé, le même jour, ajoute un rang : « … (2) ») ; c'est la clé du fichier de coûts et de `## Dépassements`.
_Avoid_: identifiant de session, `session_id` (dans une carte)

**Responsable**:
La personne nommée qui répond d'un chantier ou d'un programme.
_Avoid_: sprint, lot

**Branche gardée**:
Une branche qu'aucune session n'écrit elle-même : un sujet (`sujet/…`), `develop`, `main` ou la branche principale du dépôt sur GitHub, sous toutes leurs graphies ; le capitaine y entre par ses scripts, le conducteur un sujet par `sujet.sh`. Une seule définition (`brancheGardee`) sert les hooks pour `git push`, `gh` et les outils GitHub.
_Avoid_: branche protégée (réglage côté GitHub)

**Fusion sans effet**:
Une fusion jouée par le capitaine qui n'apporte à un fichier gardé par un hook du projet que des lignes sans effet (`fusionsSansEffet` du contrat, lu sur develop) ; son commit porte la mention que le hook attend. Un changement réel n'en porte aucune.
_Avoid_: dispense, exemption

**Plafond**:
La limite de mémoire de travail d'une session, au-delà de laquelle elle est signalée ; ce qui suit dépend de son rôle.
_Avoid_: budget, quota

**Règle d'ascendance**:
La vérification, juste avant chaque fusion, que la PR a été testée sur l'état de la branche où elle entre ; une PR en retard est mise à jour et retestée, sans autre exception que l'ascendance documentaire.
_Avoid_: « à jour » au sens du réglage de GitHub

**Ascendance documentaire**:
Le réglage d'un projet (`ascendanceDocumentaire` du contrat, lu sur develop) sous lequel une sous-PR verte, dont le sujet n'apporte depuis sa base que la documentation déclarée, entre sans mise à jour ni nouvelle CI ; l'arbre du squash est l'arbre testé plus ce seul delta, vérifié fichier par fichier.
_Avoid_: dispense de CI, exception documentaire

**Lot**:
Le réglage d'un projet (`lots` du contrat, lu sur develop) sous lequel le capitaine fusionne plusieurs PR prêtes vers develop dans une branche `lot/…`, attend une seule CI sur son sommet et le fait entrer par un commit de merge dont l'arbre est l'arbre testé.
_Avoid_: train, merge queue, batch

**Réglages de la CI**:
Les choix d'un projet sur ce que vérifient sa CI et son hook pre-push, et à quel moment. En code : la clé `ci` du contrat, `REGLAGES_CI` dans `perimetre.mjs`.
_Avoid_: configuration de la CI (le fichier de CI lui-même)

**Seuils de l'analyse de la CI**:
Les valeurs au-delà desquelles la lecture des indicateurs de la CI appelle une analyse complète, communes ou propres à un projet. En code : `SEUILS` dans `analyse-ci.mjs`, et la clé `analyseCi.seuils` du contrat.
_Avoid_: seuil d'alerte, réglage de la CI (la clé `ci`)

**Branche de promotion**:
La branche où entre le code déjà intégré dans develop, avant ou pour sa livraison : `main`, et `staging` dans un projet qui en a une. En code : `PROMOTION` dans `perimetre.mjs`.
_Avoid_: branche de livraison (`livraison/…`, celle du capitaine), environnement

**Niveau exigé**:
Les niveaux de preuve (`P0`, `P1`, `P2`) qui suffisent à prouver un cas attendu d'une règle. En code : `maj-preuves --exigences`, et la grille commune de `@maj-agency/skills/preuves`.
_Avoid_: niveau requis écrit dans la règle, nombre de tests

**Mode des preuves**:
Le réglage d'un projet qui dit la suite donnée à un écart dans les preuves des cas, sans index Anchorpost : un avertissement ou un arrêt. En code : `regles.preuves` du contrat (`observe`, `enforce`), lu par `modeDesPreuves` (`@maj-agency/skills/preuves`).
_Avoid_: mode strict, sufficiency (le réglage de l'index)

**Verrou du passage**:
Le commentaire marqué `<!-- capitaine:passage <id> <epoch> -->` qu'un capitaine pose sur une PR au début de son passage et termine à sa sortie ; tant qu'il vit, un autre capitaine saute la PR. Il évite le travail en double ; la sûreté est celle de la règle d'ascendance. En code : `prendre_passage`, `rafraichir_passage`, `finir_passage` (`github.sh`), signés par `CAPITAINE_ID`.
_Avoid_: verrou de la boucle (le `flock`, local à un clone)

### Maquettes

**Écran**:
Ce qu'une personne a devant elle pour faire une tâche dans l'application, reconnu sous la même identité d'un bout à l'autre de la vie du produit, qu'il soit dessiné ou codé.
_Avoid_: page (une adresse de l'application), maquette, vue

**Planche**:
Un dessin d'un écran, dans un état et pour un appareil donnés. Un écran a plusieurs planches. En code : une entrée de `boards` sur la fiche d'écran.
_Avoid_: maquette, artboard, écran

**Canevas**:
Le document en ligne où les planches d'un projet et son design system se dessinent et se discutent. En code : `canvas` sur la fiche d'écran, `canevas` dans la clé `maquettes` du contrat.
_Avoid_: artefact (plus large : un cahier de recette en est un aussi), proto

**Variante de contexte**:
L'écran propre à un contexte, rattaché à l'écran commun dont il change l'organisation ou les étapes. En code : une fiche d'écran qui porte `commonScreen`.
_Avoid_: copie, déclinaison

**Fiche d'écran**:
Le fichier du dépôt qui tient l'identité d'un écran, ses planches et sa validation. En code : un fichier de `docs/design/ecrans/`.
_Avoid_: spec d'écran, maquette

**Valideur**:
La personne d'un projet au nom de qui un écran est validé. En code : `valideurs` dans la clé `maquettes` du contrat, `validation.by` sur la fiche d'écran.
_Avoid_: relecteur (la session qui relit du code)

**Persona**:
Le portrait court d'une façon d'utiliser l'application : qui, à quelle fréquence, avec quelle aisance, sur quel appareil et pour quoi faire.
_Avoid_: rôle (un droit dans l'application ; deux personas partagent parfois un rôle), utilisateur type

**Parcours**:
La suite d'écrans par laquelle un persona atteint un but. Un cahier de recette reprend le mot pour un groupe de cas.
_Avoid_: feature, module, tunnel (une forme d'écran)

**Repasse**:
La reprise des écrans d'un projet déjà codé, module par module, pour leur donner une planche et désigner ceux qui sont à refaire.
_Avoid_: refonte (ce qui suit la repasse, pour une partie des écrans), audit

### Recette

**Campagne de recette**:
La recette d'une livraison par une recetteuse humaine, sur l'environnement d'essai, à partir d'un cahier de recette ; un dossier `docs/recette/campagnes/<slug>/` du projet et une page Claude Artifact.
_Avoid_: recette humaine (l'inventaire d'un module, côté code), session de test

**Cahier de recette**:
Le fichier `cahier.json` d'une campagne, versionné : parcours, cas aux identifiants explicites et stables (`R1.4`), comptes, préalables. Un cas ne se supprime ni ne se renumérote : il se marque retiré.
_Avoid_: plan de test, scénario (pour le fichier)

**Préalable**:
Un état de l'environnement d'essai dont part la campagne (`M<n>`), posé par les gestes de l'application, vérifié avant la publication et coché dans la page.
_Avoid_: jeu de données, fixture

**Rejeu agent**:
Le rejeu des cas d'une campagne par un agent dans le navigateur, sur demande, entre une photo de la base et une remise en état vérifiée ; à ne pas confondre avec les résultats de la recetteuse, que porte la page.
_Avoid_: recette automatique
