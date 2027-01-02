# La fiche d'écran : son contrôle, l'index inverse et la clé `maquettes`

Status: Fait — PR #429
Type: task
Modèle: sonnet — le format, les refus et les sorties sont fixés ci-dessous ; deux commandes neuves, sans copie à tenir égale.
Blocked by: 1
Label: contre-revue
Dépendances: aucune nouvelle
Fichiers chauds: `paquet/ecrans.test.mjs`, `paquet/scripts/docs/ecrans-regles.mjs`, `paquet/scripts/docs/index-ecrans.mjs`, `paquet/scripts/verify/ecrans.mjs`, `paquet/en-tete-de-regle.mjs`, `paquet/maj-scripts.mjs`, `paquet/maj-scripts.test.mjs`, `paquet/package.json`, `paquet/index.mjs`, `paquet/index.test.mjs`, `scripts/copies-du-paquet.test.mjs`, `scripts/paquet-et-plugin.test.mjs`, `scripts/bancs-lisent.json`, `scripts/bancs-durees.json`

Spec : [`../maquette.spec.md`](../maquette.spec.md), « La fiche d'écran », `A-2`, `A-4`, `A-5`, `A-12`, `A-14`, `A-15`, `A-20`, `A-22`, `A-24`.

## Le besoin

Un projet sait, pour chaque écran, s'il est validé, par qui, et si son dessin a changé depuis. Il retrouve aussi les specs, les tickets et les parcours qui citent cet écran. Rien ne lit encore une fiche.

## Où

- `paquet/scripts/docs/ecrans-regles.mjs` (à créer) : les fonctions pures, communes aux deux commandes. Lecture de la clé `maquettes`, lecture d'une fiche, état d'un écran, écarts.
- `paquet/scripts/verify/ecrans.mjs` (à créer) : la commande `maj-scripts ecrans`, le contrôle.
- `paquet/scripts/docs/index-ecrans.mjs` (à créer) : la commande `maj-scripts index-ecrans [--verify]`. Modèle à imiter : `paquet/scripts/docs/couts.mjs`, sa façon de lister les fichiers par git et son `--verify`.
- `paquet/en-tete-de-regle.mjs` : une fonction exportée de plus, `enTeteEnObjet(contenu)`, qui rend l'en-tête entier en objets et listes ordinaires, par le lecteur déjà là. Les corps existants ne changent pas : `scripts/paquet-et-plugin.test.mjs` garde leur parité. Ce banc fixe aussi la liste des fonctions exportées : y ajouter `enTeteEnObjet`, et rien d'autre.
- `paquet/maj-scripts.mjs` et son banc, `scripts/copies-du-paquet.test.mjs` : les deux commandes et les trois fichiers sans original entrent dans ces listes fermées.
- `scripts/bancs-lisent.json`, `scripts/bancs-durees.json` : le banc neuf, `paquet/ecrans.test.mjs`.

## Décisions

1. **L'en-tête de la fiche a des clés anglaises**, comme celui d'une règle, et en reprend `id`, `title`, `validation.date` et `validation.by`. Raison : Anchorpost lira les deux (chantier 3). Les valeurs et le reste sont en français.

   ```yaml
   ---
   id: SCR_ALL_LIC-3
   title: Le contrat d'un adhérent
   module: licences
   persona: gestionnaire
   rules: [RULE_ALL_LIC-3]
   devices: [ordinateur, mobile]
   boards:
     - { file: SCR_ALL_LIC-3.normal.ordinateur.html, state: normal, device: ordinateur }
   notApplicable:
     - { state: vide, device: ordinateur, reason: un contrat existe toujours }
   canvas: "https://exemple.invalid/canevas#SCR_ALL_LIC-3"
   validation:
     by: Prénom Nom
     date: 2027-01-02
     delegated: true
     boards:
       - { file: SCR_ALL_LIC-3.normal.ordinateur.html, sha256: "…" }
   corrections:
     - date: 2027-01-05
       reason: une faute dans un libellé
       boards:
         - { file: SCR_ALL_LIC-3.normal.ordinateur.html, sha256: "…" }
   ---
   ```

   C'est un extrait : il manque les réponses que demande la décision 5.

2. **Les clés.** Obligatoires : `id`, `title`, `module`, `persona`, `rules` (peut être `[]`), `devices`, `boards`. Facultatives : `notApplicable`, `canvas` (une adresse `https://`), `validation`, `corrections`, `commonScreen` (une variante : l'écran commun dont elle part), `variableFields` (sur un écran commun : une liste de textes), `retired` (`{ date, reason }`). Une clé inconnue est refusée, à tous les niveaux. Dans `validation`, `corrections`, `boards`, `notApplicable` et `retired`, chaque sous-clé de l'exemple est obligatoire, sauf `delegated` ; une liste `boards` n'y est jamais vide, celle de la fiche peut l'être. Une date est un jour réel au format `AAAA-MM-JJ`. Un texte libre n'est jamais vide.
   **Les types.** `enTeteEnObjet` rend un texte pour une valeur entre guillemets ou un texte nu, `true` et `false` pour ces deux mots nus, `null` pour une clé sans valeur, et un objet `{ nu: "12" }` pour toute autre valeur nue que YAML ne lit pas comme un texte (nombre, `null`). Là où la fiche attend un texte, tout ce qui n'en est pas un est refusé : `title: true`, `persona: 12`. `delegated` est le mot nu `true` ; `delegated: "true"` est refusé.
3. **Les valeurs fermées.** `state` : `normal`, `vide`, `refus`, `charge`. `device` : `ordinateur`, `tablette`, `mobile`.
4. **Les planches.** `file` est un nom de fichier, sans dossier, de `docs/design/planches/`, en `.html`. Un même fichier peut servir plusieurs états : des planches d'avant la pose en portent plusieurs, et gardent leur nom. Un nom qui commence par un `SCR_…` est exactement `<id de la fiche>.<state>.<device>.html`.
5. **Chaque état de chaque appareil a une réponse** : une planche, ou une ligne `notApplicable`, jamais les deux ni aucune. Une planche ou une ligne `notApplicable` ne nomme qu'un appareil de `devices`.
6. **L'empreinte** est le SHA-256 des octets du fichier, en 64 chiffres hexadécimaux minuscules. Le skill l'écrit entre guillemets, parce que YAML lit une suite de chiffres comme un nombre ; sans guillemets, elle passe si elle se lit comme un texte.
7. **L'état d'un écran est calculé, jamais écrit** :

   | État | Quand |
   | --- | --- |
   | `retiré` | la clé `retired` est là, quoi que porte le reste |
   | `brouillon` | pas de `validation` |
   | `à revalider` | une planche de `boards` sans fichier, ou dont l'empreinte du fichier n'est, pour ce fichier, ni dans `validation.boards` ni dans une entrée de `corrections` |
   | `validé par délégation` | sinon, avec `delegated: true` |
   | `validé` | sinon |

   Une nouvelle validation remplace l'ancienne et vide `corrections` : c'est le skill qui l'écrit (ticket 4).
8. **Ce que le contrôle refuse**, une ligne par écart, `<fichier> : <raison>` :
   - une fiche illisible, ou hors des décisions 2 à 6 ; un fichier de `docs/design/ecrans/` qui n'est ni une fiche bien nommée (`<ctx>/SCR_<CTX>_<TRI>-<n>-<slug>.md`), ni `index.md` ;
   - un identifiant différent de celui du nom du fichier, un dossier d'un autre contexte, un identifiant porté par deux fiches ;
   - une règle sans fichier au registre, ou d'un contexte qui n'est ni celui de l'écran ni `ALL` ; la fonction `ecartsRegles` de `tickets-regles.mjs` dit déjà ces deux cas pour un ticket : réutiliser ce qui s'y prête, sans la modifier ;
   - un `commonScreen` absent, d'un autre contexte que `ALL`, lui-même variante, ou porté par un écran de `ALL` ;
   - une planche de `boards` sans fichier ; un fichier de `docs/design/planches/` en `.html` dont le nom commence par un `SCR_…` sans fiche, ou que la fiche de cet écran ne liste pas, sauf si l'écran est `retiré` ;
   - `validation.by` absent de la liste `valideurs` ; `validation.boards` ou `corrections` qui nomme une planche absente de `boards` ; `corrections` sans `validation` ;
   - un écran `à revalider` ;
   - un `SCR_…` sans fiche, cité par une spec, un ticket ou un parcours, aux endroits de la décision 10.

   Un `brouillon` et un `validé par délégation` ne sont pas des écarts. Un écran `retiré` est jugé sur son en-tête seul : ni ses planches ni leurs empreintes.
9. **La clé `maquettes` de `.claude/chaine.json`** :

   ```json
   "maquettes": {
     "ecrans": ["apps/web/src/app/", "apps/web/src/features/**/components/**"],
     "valideurs": ["Prénom Nom"],
     "canevas": "https://exemple.invalid/canevas",
     "jetons": "pnpm jetons",
     "charte": "docs/design/DSG_ALL_DES-1-charte.md",
     "contextes": { "ALL": { "personas": "docs/produit/DOC_ALL_PRD-1-personas.md", "parcours": "docs/produit/DOC_ALL_PRD-2-parcours.md" } }
   }
   ```

   `ecrans` (motifs de chemins), `valideurs` et `contextes` sont obligatoires, les deux premiers non vides ; les autres, facultatives, comme `personas` et `parcours` dans un contexte. `valideurs` est une liste : la personne en charge en premier, celles d'avant ensuite, pour que leurs validations restent lisibles. Une clé mal formée, une sous-clé inconnue, ou un fichier nommé par `charte`, `personas` ou `parcours` qui n'existe pas arrête les deux commandes en code 2, avec un message qui dit laquelle ; un contrat qui n'est pas du JSON aussi.
   **Sans la clé** : aucune fiche, une ligne « pas de clé `maquettes` : rien à contrôler », code 0, et `index-ecrans` n'écrit rien ; une fiche au moins, code 1, avec la clé à poser.
10. **Qui cite un écran**, hors d'un bloc de code et hors des dossiers `gabarits/` :
    - une spec (`docs/**/*.spec.md`), dans sa section `## Écrans` ;
    - un ticket (`docs/**/*.issue.md`, archives comprises), sur sa ligne `Maquette:`, lue dans l'en-tête, avant le premier titre `## ` ;
    - un parcours, dans le document `parcours` d'un contexte : un élément de liste de premier niveau, avec ses lignes de suite, dont le nom est le premier texte en gras, `- **Renouveler une licence** — gestionnaire : SCR_ALL_LIC-1, SCR_ALL_LIC-3`. Un élément qui cite un écran sans nom en gras est un écart du contrôle.
11. **L'index, `docs/design/ecrans/index.md`**, porte l'avertissement « généré » des autres index, puis : le nombre d'écrans par état ; « À revoir », les écrans `validé par délégation` et `à revalider` ; un tableau par module, une ligne par écran de la forme ci-dessous. Une règle, une spec et un ticket y sont liés à leur fichier et nommés par leur identifiant, ou par le nom du fichier sans extension quand il n'en porte pas ; un parcours, par son nom, lié à son document ; plusieurs entrées d'une cellule sont séparées par `, ` ; une cellule sans rien porte `—`. Les liens sont relatifs à l'index. L'ordre est stable : module, puis contexte, trigramme et numéro lu comme un nombre. Un `|` d'un titre est échappé. `--verify` n'écrit rien et sort en 1 si l'index n'est pas à jour.
    Une fiche illisible, ou hors des décisions 2 à 5, arrête la commande en 1, sans rien écrire, avec les mêmes messages que le contrôle. Les autres écarts n'empêchent pas d'écrire l'index : c'est le contrôle qui les refuse.

    ```markdown
    | Écran | Titre | État | Règles | Specs | Tickets | Parcours |
    | --- | --- | --- | --- | --- | --- | --- |
    | [SCR_ALL_LIC-3](all/SCR_ALL_LIC-3-contrat.md) | Le contrat d'un adhérent | validé | [RULE_ALL_LIC-3](../../metier/regles/all/RULE_ALL_LIC-3.md) | [SPEC_ALL_LIC-1](../../features/licences/all/SPEC_ALL_LIC-1-contrat.spec.md) | — | [Renouveler une licence](../../produit/DOC_ALL_PRD-2-parcours.md) |
    ```

12. **Les fichiers lus** sont ceux que git connaît, suivis ou nouveaux et non ignorés ; la racine est celle de `PROJET_RACINE`, que la commande `maj-scripts` donne. Une fiche en CRLF se lit comme une autre.
13. **Version** : mineure suivante du paquet, prise sur `main` au moment de livrer. Ni `plugin.json`, ni `NOTES-DE-VERSION.md`, ni `empreintes.json` : rien du plugin ne change.
14. Tout autre choix se tranche par défaut prudent et se note sous `## Comments`.

## Surfaces

Toutes dans `paquet/ecrans.test.mjs`, à créer, sur un dépôt jouet, par la commande `maj-scripts`, sauf mention.

| Surface | Preuve |
| --- | --- |
| Un projet sans la clé ni fiche : code 0 pour les deux commandes, rien d'écrit ; avec une fiche : code 1 | « sans la clé maquettes » |
| Chaque clé du réglage absente, mal formée ou inconnue, un fichier nommé qui n'existe pas, un contrat hors JSON : code 2 pour les deux commandes et le nom de la clé | « une clé maquettes mal formée » |
| Une fiche complète, une variante de contexte et un écran retiré passent, en LF et en CRLF | « des fiches conformes passent » |
| Chaque clé de la fiche absente, inconnue ou d'une valeur hors liste est refusée, avec le nom du fichier | « une fiche mal formée » |
| Nom, dossier, identifiant en double, règle inconnue ou d'un autre contexte, écran commun fautif | « une fiche mal rangée ou mal reliée » |
| Un état sans réponse, ou avec deux ; un appareil non déclaré | « chaque état de chaque appareil a une réponse » |
| Une planche absente ; une planche `SCR_…` sans fiche, non listée, ou d'un écran retiré ; un ancien nom accepté ; un fichier pour deux états | « les planches d'une fiche » |
| Les cinq états de la décision 7, une planche sans fichier comprise, et leur priorité quand plusieurs valent | « l'état d'un écran » |
| Une planche changée d'un octet après la validation est refusée ; la même, inscrite dans `corrections`, passe | « une planche changée après la validation » |
| Un validateur inconnu, une validation qui nomme une planche non listée, une correction sans validation | « une validation mal formée » |
| L'index d'un dépôt jouet à deux modules et deux contextes, comparé au texte attendu entier ; `LIC-10` après `LIC-9` | « l'index inverse » |
| `SCR_ALL_LIC-1` n'est pas cité par `SCR_ALL_LIC-10` ; une citation dans un bloc de code, un gabarit ou une autre section n'est pas comptée, ni une ligne `Maquette:` après le premier `## ` ; un ticket archivé l'est | « qui cite un écran » |
| `index-ecrans` devant une fiche illisible ou sans `module` : code 1, l'index en place inchangé ; devant une fiche `à revalider` : l'index écrit | « l'index devant une fiche fautive » |
| Une fiche nouvelle, pas encore suivie par git, est lue ; une fiche ignorée par git ne l'est pas | « les fichiers que git connaît » |
| Un écran cité sans fiche, à chacun des trois endroits ; un parcours sans nom | « une citation sans fiche » |
| `--verify` : à jour, en retard, absent | « l'index à jour » |
| L'archive du paquet porte les trois fichiers, l'usage nomme les deux commandes | `paquet/maj-scripts.test.mjs`, tests existants étendus |
| `enTeteEnObjet` rend chaque type de la décision 2, et refuse ce que le lecteur refuse | « l'en-tête entier en objets » |

## Vérification

- `pnpm test` à la racine, aucun banc sauté ni assoupli.
- `node scripts/verify/documentation.mjs --base origin/main`, `node scripts/attribution.mjs`, `graphify update .`

## Hors périmètre

- L'image d'une planche, et le refus d'une planche qui charge une ressource externe : ticket 3.
- Le gabarit de la fiche, des personas et des parcours, la pose de la clé, l'index dans la liste des index générés d'un projet, la vérification du persona validé : ticket 4.
- La ligne `Maquette:` jugée par le gate `tickets`, et l'usage d'`ecrans` : ticket 5.
- Une entrée de bibliothèque du paquet pour Anchorpost : chantier 3.

## Comments

- 2027-01-02 — Ticket écrit par l'architecte, le ticket 1 livré.
- 2027-01-02 — Relu seul avant le code : cinq bloquants et cinq doutes, tous corrigés dans le ticket — maj-skills:axe-de-relecture, Sonnet.
- 2027-01-02 — Choix pris par défaut pendant le code (décision 14) :
  - `canevas` du réglage suit le format de `canvas` d'une fiche ; `charte`, `personas` et `parcours` sont des chemins relatifs à la racine, sans `..` ; `contextes` peut être vide.
  - Sans la clé, « une fiche » est un fichier `SCR_….md` sous `docs/design/ecrans/`. Avec la clé, tout autre fichier y est refusé, caché compris.
  - Refusés comme forme de la fiche : une règle de `rules` qui n'est pas un identifiant de règle, `devices` vide ou à doublon, `variableFields` sur une variante.
  - L'index écrit sans lien une règle absente du registre ; une spec ou un ticket sans identifiant y porte son nom sans `.spec.md` ou `.issue.md`.
  - Une planche `SCR_…` d'une fiche illisible n'est pas jugée : la fiche est déjà refusée.
  - Les deux commandes refusent en code 2 un argument qu'elles ne connaissent pas.
  - Un fichier nommé par `charte`, `personas` ou `parcours` et ignoré par git compte comme absent (décision 12).
  - `ecartsRegles` n'est pas appelée : ses messages parlent d'un ticket et d'une ligne `Règles:`. Les deux cas qu'elle dit sont réécrits pour une fiche.
- 2027-01-02 — Tranché par l'architecte à la contre-relecture :
  - `SCR_ALL_LIC-1` et `SCR_ALL_LIC-01` sont le même écran, comme le lit `identifiants.mjs` : deux fiches sont un doublon.
  - Un bloc de code ouvert sur la ligne d'une puce se ferme comme un autre, et au plus tard avec l'élément : les citations qui suivent se lisent.
