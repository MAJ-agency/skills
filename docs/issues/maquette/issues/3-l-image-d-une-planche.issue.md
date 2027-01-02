# L'image d'une planche, la planche d'une capture et le refus d'une ressource externe

Status: ready-for-agent
Type: task
Modèle: sonnet — les formes, les refus et les sorties sont fixés ci-dessous.
Blocked by: 2
Label: contre-revue
Dépendances: aucune nouvelle
Fichiers chauds: `paquet/planches.test.mjs`, `paquet/ecrans.test.mjs`, `paquet/scripts/docs/planches-regles.mjs`, `paquet/scripts/docs/image-planche.mjs`, `paquet/scripts/docs/planche-capture.mjs`, `paquet/scripts/docs/ecrans-regles.mjs`, `paquet/scripts/verify/ecrans.mjs`, `paquet/maj-scripts.mjs`, `paquet/maj-scripts.test.mjs`, `paquet/package.json`, `paquet/index.mjs`, `paquet/index.test.mjs`, `scripts/copies-du-paquet.test.mjs`, `scripts/bancs-lisent.json`, `scripts/bancs-durees.json`

Spec : [`../maquette.spec.md`](../maquette.spec.md), fait 4, `A-6`, `A-7`, `A-13`, `A-15`, `A-17`, `A-20`, `A-23`, `A-24`.

## Le besoin

Une planche s'affiche partout sans réseau, et chacun peut en voir l'image sans ouvrir de navigateur. Un écran déjà codé, jugé bon, reçoit sa planche à partir d'une capture.

## Où

- `paquet/scripts/docs/planches-regles.mjs` (à créer) : les fonctions pures. Ressources d'une planche, empreinte portée par un PNG, page d'une capture.
- `paquet/scripts/docs/image-planche.mjs` (à créer) : la commande `maj-scripts image-planche [<planche>…]`.
- `paquet/scripts/docs/planche-capture.mjs` (à créer) : la commande `maj-scripts planche-capture <capture> <planche> [--remplacer]`.
- `paquet/scripts/docs/ecrans-regles.mjs` : le contrôle `ecrans` juge aussi les ressources et les images. `lireReglage`, `lireProjet` et la trame `commande` d'`ecrans.mjs` se réutilisent ; `commande` peut s'étendre pour des arguments libres, sans changer les deux commandes existantes.
- Les listes fermées du ticket 2, pour les deux commandes et les trois fichiers : `paquet/maj-scripts.mjs` et son banc, `scripts/copies-du-paquet.test.mjs`, `scripts/bancs-lisent.json`, `scripts/bancs-durees.json`.

## Décisions

1. **Une planche n'a ni script ni ressource externe** (A-6). Dans chaque planche que liste une fiche non `retiré`, le contrôle `ecrans` refuse, en nommant la balise ou l'adresse fautive :
   - une balise `script`, `iframe`, `object`, `embed`, `base`, ou `meta http-equiv="refresh"` ; un attribut d'événement (`onclick`…) ;
   - une balise `noscript` ou `foreignObject`, toute section `<![CDATA[`, toute règle `@import` ;
   - dans un `svg` ou un `math`, une balise de texte brut auto-fermée (`<title/>`, `<style/>`…), avec un message qui dit d'écrire `<title></title>` ;
   - une balise `link` qui charge ou prépare une ressource, donc toute balise `link` ;
   - toute ressource chargée par `src`, `srcset`, `poster`, `data`, `background`, `href` ou `xlink:href` d'une balise `image` ou `use`, ou `url(…)`, dont l'adresse n'est pas admise.

   Sont admis : une adresse `data:` ; un fragment de la page (`#…`) ; dans `url(…)` seulement, l'adresse relative d'un fichier de police (`.woff2`, `.woff`, `.ttf`, `.otf`) que git connaît, sans `//` ni `%`. Un lien `a href` ne charge rien : il est admis. Le contenu d'un commentaire HTML ou CSS ne compte pas. La casse et les trois formes d'un attribut (guillemets, apostrophes, nu) ne changent rien.
2. **Les planches d'avant la pose ne sont pas exemptées** : une bonne part de celles du pilote charge un moteur ou une police (fait 4). Elles se nettoient quand une fiche les liste ; le contrôle ne lit pas les autres.
3. **L'image d'une planche** est `docs/design/planches/<nom de la planche sans .html>.png`, la page entière. Largeur et hauteur de la fenêtre, puis échelle : `ordinateur` 1280 × 800, 1 ; `tablette` 820 × 1180, 1 ; `mobile` 390 × 844, 2. Un fichier listé pour plusieurs appareils, par une même fiche ou par deux fiches non `retiré`, est refusé par le contrôle : une planche est le dessin d'un seul appareil. `image-planche` ne le dessine pas.
4. **L'image porte l'empreinte de sa planche**, le SHA-256 de ses octets, dans un bloc `tEXt` du PNG, sous la clé `maj-planche`. Raison : deux machines ne rendent pas les mêmes pixels ; l'empreinte dit si l'image est celle de la planche, sans la redessiner. Le bloc s'insère juste avant `IEND`, avec sa somme de contrôle, calculée dans `planches-regles.mjs` : `zlib.crc32` manque aux premières versions de Node 22, que le paquet admet.
5. **Le contrôle `ecrans` refuse**, pour chaque planche d'un écran `validé`, `validé par délégation` ou `à revalider`, une image absente, illisible, sans empreinte, ou d'une autre empreinte que celle de la planche. Le message donne la commande à jouer. Un `brouillon` n'a pas besoin d'image ; un écran `retiré` n'est pas jugé. L'image d'une planche sans fichier, ou que la décision 1 ou 3 refuse, n'est pas jugée : la commande ne pourrait pas la faire.
6. **`image-planche`** :
   - avec des noms de planches, sans dossier, les dessine, à jour ou non ;
   - sans argument, dessine celles des écrans non `retiré`, `brouillon` compris, dont l'image manque ou n'est plus à jour ;
   - dit chaque image écrite, puis leur nombre ; rien à faire se dit aussi, code 0 ;
   - ne dessine pas une planche que la décision 1 ou 3 refuse, une planche sans fichier, ni un nom qu'aucune fiche non `retiré` ne liste : une ligne par planche fautive, les autres se dessinent, code 1 ;
   - une fiche illisible ou mal formée l'arrête en code 1, rien d'écrit, comme `index-ecrans`.
7. **Le navigateur** est celui du Playwright du projet (A-17), cherché depuis la racine du projet : `@playwright/test`, puis `playwright`. Il n'est chargé que s'il y a une image à dessiner. Absent, ou navigateur introuvable : code 2, un message qui le dit, rien d'écrit ; ce code l'emporte sur le code 1 d'une planche fautive. La variable `PW_CHROMIUM` donne, si elle est posée, le chemin du navigateur : dans une session cloud, celui du projet n'est pas installé.
8. **Le dessin est le même à chaque fois** : scripts désactivés, thème clair, langue `fr-FR`, animations arrêtées, polices chargées avant l'image. La planche s'ouvre à une adresse fictive, `http://planche.invalid/` suivie de son chemin dans le dépôt ; elle et les polices admises par la décision 1 sont servies depuis le disque par l'interception des requêtes. Toute autre requête, hors `data:`, est bloquée, et fait échouer cette planche : c'est la seconde barrière, pour ce que la lecture du texte n'a pas vu. Une image n'est écrite qu'une fois complète ; un échec laisse l'ancienne en place. Une planche qui échoue pendant le dessin compte comme fautive : une ligne, les autres se dessinent, code 1.
9. **`planche-capture`** écrit une planche qui contient la capture (A-23) : une page HTML complète en français, sans marge, l'image en `data:` sur toute la largeur, le nom de la planche pour titre et texte de remplacement.
   - La capture est un fichier PNG, JPEG ou WebP, reconnu à ses premiers octets, où qu'il soit ; un chemin relatif se lit depuis le dossier courant ; tout autre fichier, ou un fichier absent, code 1.
   - La planche est un nom sans dossier, de la forme `<SCR>.<état>.<appareil>.html`, écrite sous `docs/design/planches/` ; un autre nom, code 1.
   - Une planche qui existe n'est remplacée qu'avec `--remplacer` ; sinon code 1, rien d'écrit.
   - Elle n'écrit ni la fiche ni l'image : elle dit la commande `image-planche` à jouer.
   - Elle dit, à chaque fois, qu'une capture ne montre que des données de démonstration (A-13).
10. **Sans la clé `maquettes`**, les deux commandes se comportent comme les deux premières ; un argument qu'elles n'attendent pas, ou qui manque à `planche-capture`, code 2, avec l'usage.
11. **Reporté du ticket 2, à faire ici** : au banc, le sens inverse du numéro à zéro de tête (fiche `SCR_ALL_LIC-1`, citée par une spec et un parcours, prise pour `commonScreen` et dessinée par une planche non listée, le tout en `SCR_ALL_LIC-01`) ; au banc, un parcours continué par une tabulation après une ligne vide ; `retraitDe` ne compte que les espaces et les tabulations.
12. **Version** : mineure suivante du paquet, prise sur `main` au moment de livrer. Rien du plugin ne change.
13. Tout autre choix se tranche par défaut prudent et se note sous `## Comments`.

## Surfaces

Dans `paquet/planches.test.mjs`, à créer, sur un dépôt jouet, par la commande `maj-scripts`, sauf mention. Le Playwright du dépôt jouet est un faux module, posé dans son `node_modules`, qui note ce qu'on lui demande et rend un petit PNG : ce dépôt n'a pas Playwright.

| Surface | Preuve |
| --- | --- |
| Chaque balise, attribut et adresse de la décision 1 est refusé, dans ses trois écritures ; chaque forme admise passe ; un commentaire ne compte pas | « les ressources d'une planche » |
| Une planche fautive non listée, ou d'un écran retiré, n'est pas jugée | « les planches que le contrôle lit » |
| Un fichier listé pour deux appareils, par une fiche puis par deux, est refusé et ne se dessine pas ; une des deux fiches retirée, il passe | « une planche, un appareil » |
| Une image absente, tronquée, sans empreinte, d'une autre planche : refusée, avec la commande, pour chacun des trois états de la décision 5 ; une planche sans fichier ou qui ne peut pas se dessiner ne reçoit que son propre refus ; un brouillon et un écran retiré passent sans image | « l'image d'une planche validée » |
| L'empreinte écrite se relit, et le PNG reste valide : blocs et sommes de contrôle relus un à un | « l'empreinte portée par l'image » |
| Sans argument : l'image absente et l'image périmée se dessinent, celle d'un brouillon aussi, pas celle qui est à jour ni celle d'un écran retiré ; une ligne par image écrite, puis leur nombre ; rien à faire se dit, code 0, sans charger Playwright | « les images à refaire » |
| Avec des noms : ceux-là seulement, même à jour | « les planches nommées » |
| Un nom inconnu ou non listé, une planche à ressource externe, une planche sans fichier : une ligne chacun, les autres s'écrivent, code 1 | « les planches qui ne se dessinent pas » |
| Fenêtre, échelle, page entière, scripts désactivés, langue, thème, animations arrêtées, attente des polices avant l'image : les valeurs et l'ordre des appels reçus par le faux Playwright, pour les trois appareils | « les réglages du dessin » |
| La planche et une police admise sont servies depuis le disque ; une requête non admise, locale ou distante, est bloquée et fait échouer sa planche, une ligne, code 1 ; les autres s'écrivent ; l'ancienne image reste | « une requête pendant le dessin » |
| Playwright absent, navigateur introuvable : code 2, rien d'écrit, même avec une planche fautive ; `PW_CHROMIUM` transmis ; `playwright` pris quand `@playwright/test` manque | « le navigateur du projet » |
| Une fiche mal formée arrête `image-planche`, rien d'écrit | « une fiche fautive arrête le dessin » |
| Une capture PNG, JPEG et WebP donne une planche que le contrôle admet ; un autre fichier, un fichier absent, un mauvais nom, une planche existante sans `--remplacer` : code 1, rien d'écrit ; avec, elle est remplacée | « la planche d'une capture » |
| La page écrite, comparée au texte attendu entier ; ni fiche ni image écrite ; la sortie dit la commande à jouer et les données de démonstration ; une capture à chemin relatif | « la page d'une capture » |
| Sans la clé `maquettes`, avec un argument de trop ou manquant | « sans la clé maquettes » |
| L'usage nomme les deux commandes, l'archive porte les trois fichiers | `paquet/maj-scripts.test.mjs`, tests existants étendus |
| Les trois points de la décision 11 | `paquet/ecrans.test.mjs`, tests existants étendus |
| Une vraie planche dessinée par un vrai navigateur : accents, police du dépôt, mobile | sans test : ce dépôt n'a pas Playwright ; la session le joue dans son conteneur, avec le Playwright et le Chromium qui y sont installés, regarde les images et note le résultat sous `## Comments` |

Les dépôts jouets de `paquet/ecrans.test.mjs` dont un écran est validé reçoivent une image à jour ; aucune assertion existante n'est retirée ni assouplie.

## Vérification

- `pnpm test` à la racine, aucun banc sauté ni assoupli.
- `node scripts/verify/documentation.mjs --base origin/main`, `node scripts/attribution.mjs`, `graphify update .`

## Hors périmètre

- La capture de l'écran codé et sa comparaison à la planche : tickets 4 et 6.
- Le nettoyage des planches existantes d'un projet : le mode repasse du skill, ticket 4.
- Une comparaison au pixel près.

## Comments

- 2027-01-02 — Ticket écrit par l'architecte pendant la fin du ticket 2 ; il part une fois celui-ci fusionné.
- 2027-01-02 — Relu seul avant le code : cinq bloquants et quatre doutes, tous corrigés — maj-skills:axe-de-relecture, Sonnet.
- 2027-01-02 — Essayé par l'architecte dans un conteneur, Playwright et Chromium installés : scripts désactivés, page servie à une adresse fictive par l'interception, police du dépôt chargée, feuille de style locale bloquée, attente de `document.fonts.ready` possible.
- 2027-01-02 — Codé. Choix pris pendant le code, sous la décision 13 :
  - La lecture d'une planche refuse aussi : l'adresse d'un `href` de `feImage` ; `url(…)` dans les attributs SVG de style (`fill`, `mask`, `filter`…) ; une chaîne de `image-set(…)` ; une page en UTF-16, qu'elle ne saurait pas lire.
  - Les références de caractères (`&quot;`, `&#104;`) et les échappements CSS sont lus avant de juger une adresse. Une police admise peut porter `?…` ou `#…` après son nom.
  - Sans argument, `image-planche` dit chaque planche fautive, même quand son image est à jour.
  - Une image que git ignore compte pour absente. Un argument qui commence par `--` est inconnu (code 2).
  - Le « nom de la planche » de la décision 9 est le nom du fichier, `.html` compris.
- 2027-01-02 — Essai de la dernière ligne des surfaces, avec le Playwright et le Chromium du conteneur (`PW_CHROMIUM`) : image mobile de 780 pixels de large, page entière, accents justes, police du dépôt chargée (une police à chasse fixe, reconnaissable), thème clair malgré une règle de thème sombre, titre animé visible. Une capture JPEG a donné une planche, puis son image. Images regardées. Le blocage d'une requête n'a pas été rejoué avec ce navigateur (essai de l'architecte ci-dessus).
- 2027-01-02 — Contre-relecture de l'architecte au sommet `538fdb76` : non conforme (verdict en commentaire de `MAJ-agency/skills#436`). Décision 1 amendée par lui, trois bloquants et huit points corrigés. La correction ajoute deux refus : un `<` dans une balise de texte brut (`style`, `title`, `textarea`…) quand un `svg` ou un `math` est ouvert ; une entité nommée que la lecture ne connaît pas, dans un attribut jugé ou un `style` de `svg`.
- 2027-01-02 — Points écartés par l'architecte : le refus d'un commentaire HTML dans un `style` de `svg` et celui de `@namespace` restent, refus prudents sans usage dans une planche ; `image-set(var(…))` et `<set>` ne sont pas jugés, le blocage pendant le dessin reste la seconde barrière ; une police qui est un lien symbolique n'est lue que sur le poste.
- 2027-01-02 — Second tour au sommet `c10a4763` : décision 1 complétée par l'architecte (balise de texte brut auto-fermée), les deux refus ajoutés par la session acceptés.
