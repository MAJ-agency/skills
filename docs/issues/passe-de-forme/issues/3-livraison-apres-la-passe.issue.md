# `livrer-prets` attend la passe de forme

Status: ready-for-agent
Type: task
Modèle: opus — une garde dans la boucle du capitaine, en shell, sur un chemin sensible des projets, avec ses cas au banc du dépôt jouet et du faux `gh`.
Blocked by: 2
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/sujet/scripts/sujet.sh` (`livrer_prets`, l. 1709-1725 ; en-tête l. 53-54), `skills/chaine/sujet/scripts/sujet.test.mjs` (cas `livrer-prets`, l. 349-400), `skills/chaine/sujet/SKILL.md` (« Livrer », l. 94), `skills/chaine/fusionner/SKILL.md` (s'il décrit `livrer-prets`), `NOTES-DE-VERSION.md`, `.claude-plugin/plugin.json`, `graphify-out/`

Spec : [`../passe-de-forme.spec.md`](../passe-de-forme.spec.md) (fait 7, décision du produit 4, A-15, A-17). Précédents : tickets [1](1-passe-de-forme.issue.md) (le script) et [2](2-skill-passe-de-forme.issue.md) (le conducteur lance la passe après la dernière vague). Bloqué par 2 : sans le conducteur qui lance la passe, cette garde retiendrait les sujets sans fin. Part de `main` après le ticket 2.

## Le besoin

La dernière vague fusionnée, le capitaine livre le sujet à son tour suivant (`livrer-prets`), avant que le conducteur ait la main. Le produit veut la passe de forme toujours avant la livraison : le capitaine ne livre pas un sujet de chantier tant qu'une correction de forme y est en attente.

## Décisions (spec, A-15)

- Dans `livrer_prets`, pour chaque sujet « prêt à livrer » qui déclare ses tickets (sa ligne dans `carte`, `carte_sujets`), après le test `sujet-manuel` et avant la livraison : `node "$CHAINE/corrections-de-forme.mjs" compter "sujet/$nom" --seuil 1` (`$CHAINE` : le dossier de `sujet.sh`, où l'étape 0 de `fusionner` pose le script).
  - `passe non due` : la livraison continue, comme aujourd'hui.
  - `passe due` : `echo "sujet/$nom prêt, mais passe de forme due : livraison après sa fusion"`, et `continue`.
  - Sortie non nulle, ou script absent : `echo "sujet/$nom prêt, mais corrections de forme illisibles (<cause>) : livraison reprise au tour suivant"`, et `continue`. Jamais lu « 0 ». Un script absent se dit tel : « reposer l'étape 0 de `fusionner` ».
- Un sujet `sujet-auto` (né d'un regroupement, sans tickets déclarés) n'est pas gardé : aucun conducteur ne lancerait la passe (Q-5 de la spec).
- `livrer` à la main n'est pas gardé (Q-1 de la spec).
- `--dry-run` annonce le même refus, sans rien ouvrir.
- `etat` ne change pas : sa colonne reste « prêt à livrer ». Le refus se lit dans la sortie de `livrer-prets`, comme celui de `sujet-manuel`.

## Ce qui est à faire

1. `sujet.sh` : la garde ci-dessus ; l'en-tête de `livrer-prets` (l. 53-54) et le commentaire de `livrer_prets` (l. 1709-1712) la disent.
2. `sujet/SKILL.md` « Livrer » : une phrase, « un sujet de chantier avec des corrections de forme en attente n'est pas livré : le conducteur lance la passe de forme, et la livraison suit sa fusion ». `fusionner/SKILL.md`, s'il décrit les refus de `livrer-prets`, la même phrase.
3. Bancs dans `sujet.test.mjs` : le faux `gh` porte une sous-PR fusionnée avec un verdict (marque, `OWNER`, jamais modifié) dont la rubrique « Pour la passe de forme » a une correction ; le dépôt jouet porte `scripts/chaine/corrections-de-forme.mjs`, `verdict.mjs`, `revue-exigee.mjs`, `double-relecture.mjs`, `github.sh` (comme il porte déjà les voisins de `sujet.sh`), et un contrat avec la clé `relecture`.
4. **Version.** La mineure suivante de `main`, sa note : « Ce qui change » (la livraison automatique attend la passe de forme), « Ce qu'un projet fait pour en profiter » (reposer `sujet` et l'étape 0 de `fusionner`). Puis `graphify update .`.

## Critères d'acceptation

| Critère                                                                                                                         | Preuve                           |
| ------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| Un sujet de chantier prêt, une correction en attente : pas de PR de livraison, la ligne « passe de forme due »                  | `sujet.test.mjs`, cas neuf       |
| Le même sujet, la sous-PR marquée `Forme — passe #<p>` et `<p>` fusionnée : la PR de livraison s'ouvre, étiquetée `à-fusionner` | `sujet.test.mjs`, cas neuf       |
| Un compte illisible (GitHub en échec, ou script absent) : pas de livraison, la cause écrite                                     | `sujet.test.mjs`, deux cas neufs |
| Un sujet `sujet-auto` avec une correction en attente se livre                                                                   | `sujet.test.mjs`, cas neuf       |
| `--dry-run` annonce le refus et n'ouvre rien                                                                                    | `sujet.test.mjs`, cas neuf       |
| Les cas `livrer-prets` existants (l. 349-400) restent verts sans changement de leurs assertions                                 | `sujet.test.mjs`                 |
| `pnpm test` vert, aucun banc sauté ni assoupli                                                                                  | `pnpm test`                      |

## Vérification

`node --test skills/chaine/sujet/scripts/sujet.test.mjs`, puis `pnpm test`.

## Hors périmètre

- Garder `livrer` à la main (Q-1) ; garder un sujet `sujet-auto` (Q-5).
- Le script et le skill : tickets 1 et 2.

## Comments

- 2026-12-04 — Ticket ouvert au découpage de la spec `passe-de-forme`.
