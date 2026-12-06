# Le format du cahier (`cahier.json`, format 1)

Annexe de `SKILL.md`. Le script `cahier.mjs valider` tient chaque règle de ce fichier ; un exemple complet, anonymisé, vit à côté : [`exemple/cahier.json`](exemple/cahier.json).

## Les clés

| Clé | Obligatoire | Ce qu'elle porte |
| --- | --- | --- |
| `format` | oui | `1` |
| `slug` | oui | minuscules, chiffres, tirets ; le nom du dossier de la campagne sous `campagnes/` |
| `version` | oui | entier, 1 ou plus ; avance à chaque changement publié (« écart du cahier ») |
| `titre` | oui | le nom de la campagne : titre de la page et de l'onglet |
| `chapeau` | oui | le paragraphe d'en-tête (environnement, nombre de parcours, ordre) |
| `libelles.origine` | non | le libellé de `origine` sur chaque parcours (`Origine` par défaut, `Retour` pour une livraison de retours) |
| `guide.introduction` | oui | le premier paragraphe de « Comment se passe la recette » |
| `guide.encarts` | non | les paragraphes de l'encart du guide (astuce, homonyme à ne pas confondre) |
| `connexion.motDePasse` | non | le mot de passe commun des comptes de démonstration ; sinon chaque compte porte le sien |
| `connexion.etapes` | oui | les étapes de « Se connecter, changer de compte » |
| `courriels` | non | `titre`, `introduction`, `etapes`, `note` : comment lire les courriels de démonstration ; sans elle, la section n'apparaît pas |
| `comptes` | oui | `[{ id, adresse, role, acces, motDePasse? }]` ; `id` en capitales (`ORG-DEMO`), `acces` dit où trouver le compte sur la page de connexion (« À taper ») |
| `preparation` | oui | le paragraphe du bloc « Déjà en place avant de commencer » |
| `prealables` | oui | `[{ id, texte }]`, `id` `M<n>` ; liste vide s'il n'y en a pas |
| `fichiers` | non | `{ introduction, liste: [{ nom, chemin }] }` ; `chemin` relatif au cahier (`fichiers/logo-a-fictif.png`), embarqué dans la page en base 64 |
| `raccourcis` | non | `{ NOM: "texte" }` : un chemin répété dans les étapes (§ « Raccourcis ») |
| `parcours` | oui | la liste des parcours, dans l'ordre où ils se jouent |

Un parcours : `code` (`R1`), `titre`, `but`, `origine?`, `regles` (identifiants du registre du projet, liste vide sinon), `prealables?` (les `M<n>` dont il part), `prerequis` (phrases affichées, liste vide sinon), `retire?`, `cas`.

Un cas : `id` (`R1.4`), `type`, `compte?` (absent pour un cas sans connexion), `titre`, `etapes` (une liste de phrases), `attendu`, `revise?`, `retire?`.

Les types : `nominal`, `erreur` (une faute faite exprès, l'attendu est le message), `variante`, `contre` (contre-essai : ce qui ne doit pas changer ailleurs), `mobile` (téléphone et tablette), `confirmer` (le produit tranchera sur ce que la recetteuse note).

## Les identifiants

- **Un cas porte son identifiant, écrit** : `<code du parcours>.<n>`. L'ordre d'affichage est celui de la liste, l'identifiant n'en dépend pas. Insérer un cas entre `R1.2` et `R1.3`, c'est écrire `R1.6` (le numéro suivant jamais distribué) à cette place. Défaut vécu : des résultats indexés par position ont glissé d'un cas quand un cas a été inséré.
- **Rien ne disparaît** : un cas, un parcours, un compte ou un préalable d'une version publiée reste dans le fichier. Un cas qui ne se joue plus porte `retire` (la raison) ; la page le cache, le script le compte à part. Un parcours entier se retire de même.
- **Un numéro n'est jamais réutilisé**, même celui d'un cas retiré.
- **Un cas dont le texte change** (type, compte, titre, étapes, attendu) porte `revise` à la version qui le change. Une saisie faite sur une version plus ancienne est marquée « à rejouer », dans la page et dans les résultats.
- `valider --precedent <cahier publié d'avant>` tient ces quatre règles.

## Ce que `valider` refuse

- une clé obligatoire absente, un type inconnu, un identifiant mal formé ou en double ;
- un cas sans identifiant explicite, ou dont l'identifiant ne commence pas par le code de son parcours ;
- un parcours non retiré sans cas, ou sans cas `mobile` non retiré ;
- un cas qui cite un compte absent de `comptes`, un compte sans mot de passe ;
- un parcours qui cite un préalable inconnu ; un texte (prérequis, étape, attendu) qui cite un cas inconnu, ou un cas retiré (sauf depuis un cas retiré) ;
- une règle absente du registre (`--registre`, sinon `recette.registre` de `.claude/chaine.json`, sinon `docs/metier/regles`) : une règle y est quand un fichier `.md` porte son identifiant en tête de nom ou dans une ligne `id:` ; `--sans-registre` ne vérifie pas, et le dit ;
- un fichier fictif introuvable, ou dont le chemin remonte (`..`) ;
- un raccourci inconnu, un argument manquant, un raccourci qui se cite en boucle ;
- sous `campagnes/`, un `slug` qui ne nomme pas le dossier ;
- avec `--precedent` : un identifiant disparu, une version qui recule ou n'avance pas alors que le cahier a changé, un cas changé sans `revise` à la version courante, un cas neuf sous un numéro au plus égal au plus grand déjà distribué dans son parcours.

Il signale sans refuser un compte qu'aucun cas n'utilise et un préalable qu'aucun parcours ne cite.

## Raccourcis

Un chemin qui revient dans vingt étapes s'écrit une fois : `"GERER": "Dans le menu de gauche, cliquez sur « Épreuves », puis … « Gérer → »."`, puis `"{{GERER}}"` dans une étape. Un argument : `"FICHE": "{{GERER}} … sur le nom « {1} »."`, cité `"{{FICHE|Alice Martin}}"`. Un raccourci peut en citer un autre. Le script les développe avant de valider et avant d'écrire la page : la page ne les voit jamais.

## Marques dans les textes

Dans les textes du guide, des étapes et des attendus : `**gras**`, `` `code` `` (une adresse, un nom de boîte), `[[mdp]]` (le mot de passe commun, dans sa pastille). Rien d'autre : la page n'interprète aucun HTML.

## Ce que la page écrit dans la base de l'artifact

- `resultats/<id du cas>` : `{ statut: "a_jouer" | "ok" | "ko" | "bloque" | "na", gravite: "" | "bloquante" | "majeure" | "mineure", note, captures: [{ id, nom, le }], par, le, v }` ; `v` est la version du cahier sur laquelle la saisie est faite.
- `prealables/<M<n>>` : `{ fait, par, le }`.

`par` est l'identifiant opaque de la personne : le script de lecture ne le recopie jamais.
