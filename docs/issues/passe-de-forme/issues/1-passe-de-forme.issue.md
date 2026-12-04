# La rubrique « Pour la passe de forme », sa forme contrôlée, le script de comptage et le seuil du contrat

Status: ready-for-agent
Type: task
Modèle: opus — un module pur à écrire et à tester, un script qui lit GitHub et rejoue deux calculs existants, une commande de contrôle à étendre, un renommage sur six fichiers sans en oublier.
Blocked by: —
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/relecture/references/verdict.md` (l. 44, 71, 117), `skills/chaine/relecture/SKILL.md` (l. 139), `skills/chaine/relecture/references/gestes.md` (l. 84), `skills/chaine/relecture/scripts/gestes.sh` (`controle`, l. 849-859), `skills/chaine/fusionner/scripts/verdict.mjs` et `verdict.test.mjs`, `skills/chaine/fusionner/scripts/corrections-de-forme.mjs` et `corrections-de-forme.test.mjs` (neufs), `skills/chaine/fusionner/SKILL.md` (l. 16), `skills/chaine/fusionner/references/CONTENU.md`, `skills/chaine/socle-chaine-de-production/references/chaine.json`, `skills/chaine/socle-chaine-de-production/references/adr/ADR_ALL_ARC-N-relecture-independante.md` (l. 23), `CONTEXT.md` (l. 50, 79-81), `scripts/relecture.test.mjs` (l. 622), `scripts/bascule.test.mjs` (l. 305), `scripts/points-d-entree.test.mjs`, `README.md` (l. 180), `NOTES-DE-VERSION.md`, `.claude-plugin/plugin.json`, `graphify-out/`

Spec : [`../passe-de-forme.spec.md`](../passe-de-forme.spec.md) (faits 1 à 6, décisions du produit 2, 3, 5, 7, A-1 à A-10, A-17). Suite : ticket [2](2-skill-passe-de-forme.issue.md). Part de `main` (9.7.1).

## Le besoin

La session de relecture écrit chaque correction de forme sous « Pour la passe de forme », avec le texte qu'elle remplace et le texte neuf, dans une forme que la machine contrôle. Un script compte les corrections en attente sur une base, les liste avec ce qui empêche d'en appliquer une, et applique celles qu'on lui nomme. Le seuil se règle dans `.claude/chaine.json`.

## Décisions (spec)

- **La puce (A-1).** `` - `<fichier>:<ligne>` : <critère>, <constat> — remplacer `<ancien>` par `<nouveau>` `` ou `` - `<fichier>:<ligne>` : <critère>, <constat> — ajouter après `<ancre>` la ligne `<nouvelle>` ``. Segments de code Markdown, un accent grave dans le texte : délimiteurs doubles. `<ancien>` et `<ancre>` non vides, recopiés de la ligne citée.
- **Le contrôle (A-2).** `lireCorrections(corps)` dans `verdict.mjs`, module pur : `{ annonce, corrections: [{ fichier, ligne, critere, forme, ancien, nouveau }], illisibles }`. `annonce` : le `<n>` de « Pour la passe de forme : <n>. » (`aucun` vaut 0). `gestes.sh controle` sort en 1 quand `illisibles > 0` ou `annonce` ≠ nombre de puces, si le `verdict.mjs` de la session exporte la fonction.
- **Les verdicts d'avant (A-3).** « Pour la passe qualité » n'est pas lue.
- **Le script (A-4, A-5, A-6, A-8, A-9, A-10).** `corrections-de-forme.mjs`, à côté de `verdict.mjs`, posé dans `scripts/chaine/` par l'étape 0 de `fusionner`. Il lit GitHub par `lire_github` de `github.sh` (comme `relecteur.mjs` l. 153-162), les contrats par `git show origin/<base>:.claude/chaine.json`, et rejoue `exigeRevue` et `cheminSensible` de `revue-exigee.mjs` et `double-relecture.mjs` (avec `--documentation-simple` quand `relecture.documentationSimple` vaut `true`), tous trois à côté de lui.
- **Le seuil (A-7).** `relecture.passeDeForme`, entier ≥ 1, défaut 10, lu sur `origin/<base>`.

## Ce qui est à faire

1. **La rubrique.** `verdict.md` : gabarit (l. 44), règle (l. 71) et exemple (l. 117) renommés « Pour la passe de forme », puces aux deux formes de A-1 ; la règle dit que la commande de contrôle refuse une puce hors forme. `relecture/SKILL.md` l. 139 : « Pour la passe de forme », le texte remplacé et le texte neuf mot pour mot ; « une autre passe » devient « la passe de forme (skill `passe-de-forme`) ».
2. **`lireCorrections`** dans `verdict.mjs`, et ses cas dans `verdict.test.mjs` : rubrique absente (aucune correction, rien d'illisible), `aucun`, les deux formes, un accent grave dans un texte, un texte vide, une puce à l'ancienne forme `— correctif :` (illisible), un `<n>` faux, la liste qui finit à la première ligne vide, une rubrique « Pour la passe qualité » ignorée.
3. **`controle`** (`gestes.sh`, `gestes.md` l. 84) : le refus de A-2, sa cause écrite (« une puce « Pour la passe de forme » hors de sa forme », ou « <n> annoncé, <m> puces »).
4. **`corrections-de-forme.mjs`**, ses trois sous-commandes, un en-tête qui dit chacune, ses entrées et ses sorties (modèle : l'en-tête de `relecteur.mjs`) :
   - `compter <base> [--seuil <s>]` : la ligne de A-8, sorties 0, 2, 5, 21, 69.
   - `lister <base>` : une ligne JSON par correction en attente (A-9). `id` stable : `<pr>-<identifiant du commentaire>-<rang dans la rubrique>`, le premier des sources après dédoublonnage.
   - `appliquer <base> <id>…` : depuis la racine d'un clone propre, placé sur `origin/<base>` ; écrit les seules corrections nommées, `applicable` chacune, dans l'ordre de `lister` ; refuse (sortie 4, rien d'écrit) un `id` inconnu ou non `applicable`, et un arbre pas propre ou pas sur `origin/<base>` ; écrit `forme.md` (chemin en argument `--corps <fichier>`) : `## Appliquées`, `## Non appliquées` (raison de chacune), `## Verdicts sources` (PR et lien de chaque verdict), et en tête la ligne `Passe de forme sur <base> : <a> appliquées, <b> non appliquées.`
   - Les PR lues : fusionnées dans `<base>`, ouvertes après `relecture.depuis` de `origin/<base>`, branche de tête hors `forme/`. Contrat sans clé `relecture` : `compter` dit 0, `passe non due`, sortie 0.
5. **Pose.** `fusionner/SKILL.md` l. 16 nomme `scripts/corrections-de-forme.mjs` parmi ce qui va dans `scripts/chaine/` ; `fusionner/references/CONTENU.md` gagne sa section (ce qu'il lit, ce qu'il écrit, pourquoi). `README.md` l. 180 le nomme.
6. **Le contrat.** `chaine.json` : `"passeDeForme": 10` dans `relecture`, et le `$comment` qui le décrit (A-7 : entier ≥ 1, lu par `corrections-de-forme.mjs` seul, une autre valeur rend le compte illisible sans toucher à la relecture).
7. **Les textes.** ADR `relecture-independante` point 10 : « Pour la passe de forme », la puce de A-1. `CONTEXT.md` : l. 50 « renvoyé à la passe de forme » ; l'entrée « Passe qualité » devient « Passe de forme », définie par la décision 2 du produit et ses trois gardes, `_Avoid_: passe qualité, revue de style`.
8. **Bancs.** `corrections-de-forme.test.mjs` sur un dépôt jouet et le faux `gh` (`sujet/scripts/depot-jouet.mjs`, `faux-gh.mjs`), un cas par critère ci-dessous. `scripts/relecture.test.mjs` l. 622 suit le texte neuf ; un cas de plus joue `controle` sur un verdict à puce illisible (sortie 1). `scripts/bascule.test.mjs` l. 305 : le gabarit porte `passeDeForme: 10`. `scripts/points-d-entree.test.mjs` : une entrée `corrections-de-forme`, sans argument, sortie 2 et son usage. Aucun banc sauté ni assoupli ; `pnpm test` vert.
9. **Version.** La mineure suivante de `main` (9.8.0 si rien ne passe avant) dans `.claude-plugin/plugin.json`, sa note en tête de `NOTES-DE-VERSION.md` : « Ce qui change » (la rubrique renommée et sa forme, le script, la clé), « Ce qu'un projet fait pour en profiter » (reposer l'étape 0 de `fusionner` ; ajouter `"passeDeForme": 10` à sa clé `relecture`, facultatif). Puis `graphify update .`.

## Critères d'acceptation

| Critère                                                                                                                                                                                                                  | Preuve                                                                        |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------- |
| Plus aucune « passe qualité » hors de `NOTES-DE-VERSION.md` et de `docs/issues/`                                                                                                                                         | `grep -rn "passe qualité" skills/ scripts/ CONTEXT.md README.md` ne rend rien |
| `lireCorrections` lit les deux formes et compte les illisibles                                                                                                                                                           | `verdict.test.mjs`, les cas du point 2                                        |
| `controle` refuse une puce hors forme et un compte faux, accepte l'exemple de `verdict.md`                                                                                                                               | `scripts/relecture.test.mjs`                                                  |
| `compter` : seuil du contrat, `--seuil`, défaut 10, valeur illisible (sortie 21), contrat sans `relecture` (0)                                                                                                           | `corrections-de-forme.test.mjs`                                               |
| Une PR traitée (`Forme — passe #<p>`, `<p>` ouverte ou fusionnée ; `Forme — passe sans PR`) ne compte plus ; `<p>` fermée sans fusion, si ; une marque modifiée ou d'un compte hors des trois associations ne compte pas | `corrections-de-forme.test.mjs`                                               |
| Une PR de branche `forme/…` ne compte pas ; deux verdicts qui portent la même correction n'en font qu'une                                                                                                                | `corrections-de-forme.test.mjs`                                               |
| `lister` rend chaque `etat` : `applicable`, `hors-documentation`, `relecture-lourde`, `texte-introuvable` (absent, ou présent deux fois), `fichier-absent`                                                               | `corrections-de-forme.test.mjs`                                               |
| `appliquer` n'écrit que les `id` nommés, refuse un `id` non `applicable` sans rien écrire, rend `texte-introuvable` une correction que la précédente a effacée, écrit `forme.md`                                         | `corrections-de-forme.test.mjs`                                               |
| Une lecture GitHub en échec sort en 5, jamais « 0 correction »                                                                                                                                                           | `corrections-de-forme.test.mjs`                                               |
| Le point d'entrée agit par chaque chemin de lancement                                                                                                                                                                    | `scripts/points-d-entree.test.mjs`                                            |

## Vérification

`node --test skills/chaine/fusionner/scripts/verdict.test.mjs skills/chaine/fusionner/scripts/corrections-de-forme.test.mjs scripts/relecture.test.mjs scripts/bascule.test.mjs scripts/points-d-entree.test.mjs`, puis `pnpm test`.

## Hors périmètre

- Le skill `passe-de-forme` et le conducteur : ticket 2.
- La garde de `livrer-prets` : ticket 3.
- `relecteur.mjs`, `double-relecture.mjs`, `lireCleRelecture` : inchangés (A-7, A-12).

## Comments

- 2026-12-04 — Ticket ouvert au découpage de la spec `passe-de-forme`.
