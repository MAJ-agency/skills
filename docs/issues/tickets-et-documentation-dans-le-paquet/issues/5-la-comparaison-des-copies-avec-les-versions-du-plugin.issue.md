# La comparaison des copies avec les versions du plugin

Status: wontfix — A-41 (P-24), remplacé par [`tests-des-scripts-copies` 1](../../tests-des-scripts-copies/issues/1-la-comparaison-des-copies-avec-les-versions-du-plugin.issue.md)
Type: task
Label: contre-revue
Modèle: opus — un lecteur de lexèmes JavaScript et un relevé tiré de l'historique git : une erreur y déclare conforme une copie modifiée, sans qu'aucun contrôle le voie ensuite.
Blocked by: 2 (`paquet/maj-scripts.mjs`, `paquet/package.json`, `paquet/index.mjs` et leurs bancs sont des fichiers chauds du ticket 2, et le relevé couvre ses vingt-quatre copies : partir de `main` après sa fusion)
Dépendances: aucune nouvelle — le paquet n'a toujours aucune dépendance (`A-5`), les bancs n'emploient que `node:`, `git` et `prettier`, déjà à la racine
Fichiers chauds: `paquet/package.json`, `paquet/index.mjs`, `paquet/index.test.mjs`, `paquet/maj-scripts.mjs`, `paquet/maj-scripts.test.mjs`, `paquet/comparer-copies.mjs`, `paquet/comparer-copies.test.mjs`, `paquet/empreintes.json`, `scripts/empreintes-des-scripts.mjs`, `scripts/empreintes-des-scripts.test.mjs`, `scripts/bancs-lisent.json`, `docs/issues/tickets-et-documentation-dans-le-paquet/issues/5-la-comparaison-des-copies-avec-les-versions-du-plugin.issue.md`

Spec : [`../tickets-et-documentation-dans-le-paquet.spec.md`](../tickets-et-documentation-dans-le-paquet.spec.md), validée (`P-18`) : faits 1 et 9, `A-24` à `A-26`, `A-33`, ticket prévu 5. Programme : carte `docs/programmes/preuves-sans-anchorpost.programme.md`, chantier 5. Part de `main`, le ticket 2 fusionné.

## Le besoin

Un projet va supprimer ses copies des scripts, et certaines ont été modifiées (fait 9). Ce ticket ajoute au paquet `comparer-copies`, qui dit à l'architecte du projet lesquelles, avant qu'il les supprime. Le paquet passe à la version `0.3.0`. Les projets gardent leurs copies : rien ne change pour eux.

## Où

- `paquet/comparer-copies.mjs`, `paquet/empreintes.json`, `paquet/comparer-copies.test.mjs` — à créer.
- `scripts/empreintes-des-scripts.mjs`, `scripts/empreintes-des-scripts.test.mjs` — à créer : le relevé des versions du plugin et sa fraîcheur.
- `paquet/maj-scripts.mjs`, `paquet/index.mjs`, `paquet/package.json`, et les bancs `paquet/maj-scripts.test.mjs`, `paquet/index.test.mjs`, `scripts/bancs-lisent.json` — modifiés.

## Ce que la session porte

- **Une PR**, le code, les bancs et le `Status:` final. La livraison suit le prompt de lancement (`Label: contre-revue`).
- **Le plugin ne change pas.** Aucun fichier sous `skills/` n'est modifié, ni `.claude-plugin/plugin.json`, ni `NOTES-DE-VERSION.md`.
- **Elle ne publie rien.** L'architecte lance le workflow « Publier le paquet des skills » après la fusion.
- **Chemins sensibles.** Ce dépôt n'a pas de contrat `.claude/chaine.json` : pas de ligne `Sensibles:`.

## Les essais du 2026-12-30

Joués sur `main` (`fca1ddb`), sous Node 22.24, sur l'empreinte des lexèmes seule. La commande et le relevé de ce ticket n'ont pas été essayés, et la taille du relevé n'est pas mesurée.

| Essai | Résultat |
| --- | --- |
| L'empreinte des lexèmes sur 140 versions des vingt-quatre scripts dans l'historique, chacune reformatée par Prettier sous huit réglages | 1 120 empreintes sur 1 120 égales à celle de la version d'origine |
| La même, après un changement d'opérateur, de nombre ou de texte dans une chaîne | 924 changements vus sur 924 |
| Le relevé de `main` par `git log --first-parent`, les empreintes des lexèmes seules | 118 empreintes, moins d'une seconde |

## Décisions

Chaque décision est tranchée ; la session ne les rouvre pas. Un doute qui reste est une question à l'architecte, posée avant le code.

1. **`maj-scripts`** lance un nom de plus, `comparer-copies`, à la racine du paquet. La liste associe chaque nom à son dossier, relatif à la commande (`scripts/docs`, `scripts/verify` ou `.`).
2. **`maj-scripts comparer-copies`** (`A-33`), sans argument. Elle lit dans le projet les vingt-quatre chemins de `paquet/empreintes.json` et n'écrit aucun fichier. Les tests copiés ne sont pas comparés (`A-24`).
   - **Absente** : rien à ce chemin. **Conforme** : le contenu de la copie, fins de ligne `\r\n` ramenées à `\n`, est à l'octet celui d'une version du plugin ; rien d'autre n'est conforme. **À vérifier** : le contenu diffère, mais la suite de ses lexèmes est celle d'une version du plugin. **Différente** : tout le reste, dont un dossier, un lien symbolique et un fichier que le lecteur de lexèmes de la décision 3 ne sait pas lire.
   - Sortie standard : une ligne par copie à vérifier ou différente, dans l'ordre du relevé. `à vérifier : <chemin dans le projet>, à comparer à la version <version> du plugin : la mise en forme diffère et le code peut différer (parenthèses, fin de ligne après return)`, ou `différente : <chemin dans le projet>, à comparer à <chemin absolu du script dans le paquet>`. La version d'une copie à vérifier est la plus haute, numéro par numéro, parmi les versions du relevé qui ont ses lexèmes. Puis toujours `comparer-copies : <n> conforme(s), <n> à vérifier, <n> différente(s), <n> absente(s) ; conforme : à l'octet, fins de ligne mises à part`.
   - Codes : 0 si tout est conforme ou absent ; 1 avec au moins une copie à vérifier ou différente ; 2 avec un argument, ou sans `PROJET_RACINE`, et `usage, depuis le projet : maj-scripts comparer-copies` sur la sortie d'erreur.

   Raison : une copie posée par le plugin est exclue de Prettier et d'ESLint dans le projet (bloc de `.prettierignore` écrit par `poses-du-plugin.mjs`, qui nomme les vingt-quatre scripts), l'égalité à l'octet est donc le cas ordinaire ; elle seule permet de supprimer sans relire.
3. **Les deux empreintes**, chacune un SHA-256 en hexadécimal. `paquet/comparer-copies.mjs` exporte `empreinteDuContenu(texte)` et `empreinteDesLexemes(texte)`. La comparaison ne se joue que si le fichier est lancé en commande, lien symbolique compris (modèle : `estPointEntree` de `skills/chaine/tickets/references/scripts/docs/paquet-des-skills.mjs`). Celle du contenu porte sur le texte entier, fins de ligne `\r\n` devenues `\n`. Celle des lexèmes porte sur la suite des lexèmes du module :
   - les fins de ligne `\r\n` deviennent `\n` ; la ligne `#!`, les blancs et les commentaires sont retirés, sauf dans une chaîne, un gabarit ou une expression régulière ;
   - une chaîne vaut son contenu, quels que soient ses guillemets ; `\'` et `\"` y valent le guillemet seul ;
   - un gabarit garde son texte exact, et le code de ses `${…}` est lu comme le reste ; une expression régulière garde son texte exact ;
   - les points-virgules, les parenthèses et une virgule placée juste avant `)`, `]` ou `}` sont retirés ;
   - chaque lexème porte son genre et un séparateur : la chaîne `'a'` et le nom `a` ne se confondent pas, ni `a b` et `ab` ;
   - une chaîne, un gabarit, un commentaire ou une expression régulière non refermés lèvent une erreur.

   Des lexèmes égaux ne prouvent pas un même calcul : `(a + b) * c` et `a + b * c` ont les mêmes, `return x` et un `return` suivi d'une fin de ligne puis de `x` aussi. C'est pourquoi ils ne donnent que « à vérifier ».
4. **Le relevé**, `paquet/empreintes.json` : un objet, une clé par script (`scripts/verify/tickets.mjs`), les clés triées. Sa valeur est la liste de ses versions de contenu, une par contenu, chacune `{ "contenu": …, "lexemes": …, "plugin": … }`, triée par `contenu` ; deux espaces de retrait, un saut de ligne final.
    - `plugin` est la version de `.claude-plugin/plugin.json` au commit le plus ancien de `main`, en première chaîne de parents, où le script a ce contenu. Un contenu absent de `main` prend la version de l'arbre de travail. Raison : la version du commit le plus récent changerait à chaque montée de version du plugin, et le relevé serait périmé sans qu'aucun script ait changé. Ainsi, une PR qui monte la version sans changer un script laisse le relevé à jour ; une PR qui change un script le régénère après sa montée de version.
    - `node scripts/empreintes-des-scripts.mjs` l'écrit. Il prend les versions de `main` jusqu'à la base commune de `origin/main` et de `HEAD`, plus les originaux de l'arbre de travail.
    - Les versions se lisent par `git log --first-parent -m --raw --no-abbrev --no-renames` sur `skills/`, à tout chemin qui finit par `references/scripts/docs/<nom>.mjs` ou `references/scripts/verify/<nom>.mjs`. `git rev-list --objects` ne convient pas : il omet une version dont le contenu existe aussi à un autre chemin. Les commits internes d'une branche fusionnée ne comptent pas : ils n'ont jamais été publiés.
    - Sur un clone superficiel, ou sans `origin/main` : `empreintes-des-scripts : historique incomplet : git fetch --unshallow origin, puis git fetch origin main` sur la sortie d'erreur, sortie 2, rien d'écrit.
5. **La fraîcheur.** `scripts/empreintes-des-scripts.test.mjs` recalcule le relevé et exige l'égalité, octet à octet ; son message donne la commande de la décision 4. Un historique incomplet le fait échouer, jamais sauter. Le job `rapides` de la CI a tout l'historique (`fetch-depth: 0`).
6. **Les versions** (`A-26`). `paquet/package.json` et `paquet/index.mjs` passent à `0.3.0`. `files` gagne `"comparer-copies.mjs"` puis `"empreintes.json"`, à la fin. `bin` et `exports` ne changent pas. Un projet en `^0.2.0` ne reçoit pas `0.3.0` par une mise à jour ordinaire : le ticket 3 change la plage exigée.
7. **Les bancs.** `scripts/bancs-lisent.json` déclare les deux bancs neufs, `"lit": []`.

## Surfaces

| Surface | Preuve |
| --- | --- |
| La commande, décision 1 | `paquet/maj-scripts.test.mjs` : l'usage exact, seize noms ; `maj-scripts comparer-copies` joue la comparaison |
| `package.json` et la version, décision 6 | `paquet/index.test.mjs` : chaque clé à sa valeur exacte ; `version` vaut `0.3.0` aux deux endroits |
| L'archive, décision 6 | `paquet/maj-scripts.test.mjs`, « l'archive » : `comparer-copies.mjs` et `empreintes.json`, aucun `*.test.mjs` |
| `comparer-copies` sur un projet conforme, décision 2 | `paquet/comparer-copies.test.mjs` : les vingt-quatre copies actuelles ; les mêmes en `\r\n` ; puis un texte plus ancien, dont les empreintes sont dans le relevé d'une copie du paquet ; sortie exacte, code 0 |
| Les mêmes lexèmes, un autre code, décisions 2 et 3 | même banc : le relevé d'une copie du paquet porte un script qui calcule `(a + b) * c` et un autre qui écrit `return x` ; les copies du projet calculent `a + b * c` et coupent la ligne après `return` : deux lignes « à vérifier » exactes, jamais conforme, code 1 |
| Un commentaire ou la mise en forme seuls, décision 2 | même banc : un commentaire changé, puis une indentation changée : à vérifier, code 1 |
| La version donnée par la ligne, décision 2 | même banc : deux contenus aux mêmes lexèmes, aux versions `10.9.0` et `10.12.0` : la ligne donne `10.12.0` |
| Copies reformatées, décisions 2 et 3 | même banc : les vingt-quatre copies passées à Prettier sous au moins trois réglages (guillemets, largeur, points-virgules) : aucune différente, et conforme seulement celle que Prettier laisse à l'octet ; code 1 dès qu'une est à vérifier |
| Copie modifiée, absente, illisible, lien ou dossier, décision 2 | même banc : un nombre changé dans `budget-contexte.mjs` ; un fichier retiré ; une chaîne non refermée ; un lien ; un dossier ; lignes et code exacts |
| Aucune copie, un argument, sans `PROJET_RACINE`, décision 2 | même banc : vingt-quatre absentes, code 0 ; usage et code 2 dans les deux autres cas |
| La comparaison n'écrit rien, décision 2 | même banc : les noms et les contenus des fichiers du projet et du paquet sont les mêmes avant et après |
| Les deux empreintes, décision 3 | même banc : un cas par point de la décision ; un changement de code vu par les deux pour chaque genre de lexème ; des parenthèses, des points-virgules ou des commentaires seuls, vus par celle du contenu et non par celle des lexèmes |
| Le relevé, son ordre et sa fraîcheur, décisions 4 et 5 | `scripts/empreintes-des-scripts.test.mjs` : égalité avec `paquet/empreintes.json` ; les clés sont les vingt-quatre copies ; clés et listes triées, les trois champs |
| Ce que le relevé lit, décision 4 | même banc, dépôt jouet : une version ancienne, un skill déplacé et un original changé sans commit sont lus ; une version née puis remplacée dans une branche fusionnée ne l'est pas ; clone superficiel, puis `origin/main` absente : message exact, code 2, relevé inchangé |
| La version du plugin dans le relevé, décision 4 | même banc, dépôt jouet : chaque contenu a la version du commit qui l'a introduit, un retour à un contenu ancien compris ; une montée de version sans script changé laisse le relevé à l'octet ; un original changé sans commit prend la version de l'arbre de travail |
| Les bancs déclarés, décision 7 | `scripts/bancs.test.mjs`, inchangé |
| Le plugin inchangé | sans test : le diff ne touche aucun fichier sous `skills/` ; la contre-revue le lit |
| Le paquet `0.3.0` publié et installé par un gestionnaire de paquets | sans test : l'architecte lance le workflow après la fusion, et son job `installer` installe la version publiée |

## Vérification

- `node --test paquet/*.test.mjs scripts/copies-du-paquet.test.mjs scripts/empreintes-des-scripts.test.mjs scripts/bancs.test.mjs scripts/publier-paquet.test.mjs`, puis `pnpm test` à la racine (tous les bancs, aucun sauté ni assoupli).
- `pnpm install --frozen-lockfile`, `pnpm-lock.yaml` inchangé.
- `node scripts/empreintes-des-scripts.mjs`, puis `git diff --exit-code paquet/empreintes.json`, le relevé commité.
- `node scripts/verify/documentation.mjs --base origin/main` et `node scripts/attribution.mjs`.
- `graphify update .`

## Hors périmètre

- La suppression des copies et la plage de version exigée : ticket 3.
- Le choix fait pour chaque copie à vérifier ou différente : il revient à l'architecte du projet (`A-25`).
- `poses-du-plugin.mjs` et l'original de `paquet-des-skills.mjs`, qui restent copiés dans les projets.

## Comments

- 2026-12-30 — Tiré du ticket 2 à sa coupe, avec ses essais. Il se lance sans attendre le compte rendu du premier projet (`P-23`), après le ticket 2.
- 2026-12-31 — Clos sans être codé : le produit a validé la spec `tests-des-scripts-copies` (`P-24`), dont la décision `A-41` met la comparaison dans le plugin et l'étend à tous les fichiers copiés.
