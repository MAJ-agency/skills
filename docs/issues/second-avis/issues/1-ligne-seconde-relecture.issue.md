# La ligne « Seconde relecture » s'écrit pour toute session d'une PR qui exige deux relectures

Status: Fait — PR #266
Type: task
Modèle: sonnet — une phrase de `prompt-session.md` réécrite mot pour mot et un banc de texte ; aucun script ne change, la décision est entière dans la spec.
Blocked by: aucun
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/relecteur/references/prompt-session.md` (l. 5, l. 12), `scripts/relecteur.test.mjs` (le test du prompt l. 159-173, son assertion « Seconde relecture » l. 166), `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`

Spec : [`../second-avis.spec.md`](../second-avis.spec.md) (faits 9 et 10, décisions 4 et 5 du produit, A-1, A-2, A-20 à A-23, Q-7). Part de `main`. Peut partir en même temps que le ticket 1 de `controle-des-renvois` : aucun des deux ne touche les fichiers de l'autre.

## Le besoin

Aujourd'hui, le Relecteur n'écrit la ligne « Seconde relecture » dans le prompt d'une session que quand le geste demande deux sessions (`nombre` 2, ou `completer`). Le ticket 2 donne une seule session à chaque distribution d'une PR qui exige deux relectures. Sans ce ticket, la première session d'une PR double ne recevrait pas la ligne. Elle ne saurait pas qu'elle doit relire le diff entier (`relecture/SKILL.md` l. 101), et un tour suivant passerait en delta, contre la décision 5 du produit.

Ce ticket fait suivre la ligne à `faits.exiges`, plus à `nombre`. Livré d'abord, il garantit que le plugin écrit la ligne avant qu'un projet ne repose le script du ticket 2 (A-22).

## Décisions (spec)

- **La condition (A-1)** : la ligne s'écrit quand `faits.exiges` vaut 2 ou plus, pour toute session créée pour la PR : `distribuer`, `completer` et `remplacer`, quelle que soit la cause de `remplacer`, `double` comprise (A-14 du ticket 2).
- **Le seul changement visible aujourd'hui (A-1, A-20, A-22)** : avec un `decision-relecteur.mjs` d'avant, `faits.exiges` 2 et `nombre` 2 vont ensemble ; `distribuer` et `completer` écrivent la ligne comme aujourd'hui. Seule la remplaçante d'une PR double reçoit désormais la ligne. C'est voulu : elle prend l'avis d'une session qui la portait, et relit comme elle le diff entier.
- **Le texte (A-2, Q-7)** : la ligne du prompt reste mot pour mot. `relecture/SKILL.md` l. 101 et `scripts/relecture.test.mjs` l. 2974 la lisent.
- **L'indépendance (décision 4 du produit)** : la seconde session lit la même ligne et ne lit pas le verdict de la première.
- **La version (A-21)** : une mineure.

## Ce que le code établit

- `faits.exiges` est déjà dans chaque ligne de `passe` : `relecteur.mjs` l. 341 le calcule (`exiges`, l. 264-268 : la sortie 20 de `double-relecture.mjs` vaut `2`, l. 267) et l. 363 l'écrit dans `faits`. L'en-tête du script le dit (l. 49-51).
- La ligne n'est écrite par aucun script : le Relecteur remplit le prompt de `prompt-session.md` (`relecteur/SKILL.md` l. 70, « Créer »). Le changement est un changement de texte.

## Ce qui est à faire

1. **`skills/chaine/relecteur/references/prompt-session.md`, l. 5.** La phrase « La ligne « Seconde relecture » ne s'écrit que quand le geste demande deux sessions (`nombre` 2, ou `completer`). » devient, mot pour mot : « La ligne « Seconde relecture » s'écrit quand `faits.exiges` vaut 2 ou plus, pour toute session créée pour la PR : `distribuer`, `completer` et `remplacer`. » Rien d'autre ne change dans la l. 5.
2. **La l. 12 reste mot pour mot** : `Seconde relecture : une autre session relit la même PR. Tu ne lis pas son verdict et tu ne lui écris pas.`
3. **Banc** (`scripts/relecteur.test.mjs`), à côté du test du prompt (l. 159-173, son assertion l. 166). Un test neuf, rouge avant le changement, vert après. Il exige dans `prompt-session.md` :
   - la phrase neuve de l'étape 1, mot pour mot (`faits.exiges` vaut 2 ou plus ; `distribuer`, `completer` et `remplacer` nommés) ;
   - l'absence de « `nombre` 2, ou `completer` » ;
   - le cas `remplacer` d'une PR double : la remplaçante reçoit la ligne « Seconde relecture », quelle que soit la cause (la phrase neuve le porte : le test le vérifie sur elle) ;
   - la ligne de la l. 12, mot pour mot, dans le bloc du prompt.

   L'assertion existante de la l. 166 (A-90) ne change pas.
4. **Version.** Lire `.claude-plugin/plugin.json` sur `origin/main` juste avant de monter : la mineure suivante de `main`, sa note en tête de `NOTES-DE-VERSION.md`.
   - « Ce qui change » : le Relecteur écrit la ligne « Seconde relecture » dans le prompt de toute session d'une PR qui exige deux relectures (`faits.exiges` 2 ou plus) : `distribuer`, `completer` et `remplacer`. Aujourd'hui, seule la remplaçante d'une PR double la reçoit en plus. Le texte de la ligne ne change pas. Ce ticket prépare le second avis (spec `second-avis`, ticket 2).
   - « Ce qu'un projet fait pour en profiter » : rien à reposer. La ligne est écrite par le Relecteur, dans le plugin. Le Relecteur la prend à la mise à jour du plugin.

   Puis `graphify update .` si `graphify-out/` existe.

## Critères d'acceptation

| Critère | Preuve |
| --- | --- |
| `prompt-session.md` dit que la ligne s'écrit quand `faits.exiges` vaut 2 ou plus, pour `distribuer`, `completer` et `remplacer`, et ne dit plus « `nombre` 2, ou `completer` » | le test neuf de `scripts/relecteur.test.mjs`, rouge avant, vert après |
| La ligne « Seconde relecture » du prompt reste mot pour mot | le test neuf ; l'assertion l. 166 ; `scripts/relecture.test.mjs` l. 2974 |
| `pnpm test` vert, aucun banc sauté ni assoupli | `pnpm test` |

## Vérification

`node --test scripts/relecteur.test.mjs scripts/relecture.test.mjs`, puis `pnpm test`.

## Hors périmètre

- Une session par distribution, le second avis, la mention ` (double)`, le remplacement une fois par avis : ticket 2.
- Les textes de `relecteur/SKILL.md`, de `relecture/` et de la chaîne : ticket 2 (A-18, A-19).
- Changer le texte de la ligne « Seconde relecture » (A-2, Q-7).

## Comments

- 2026-12-06 — Ticket ouvert au découpage de la spec `second-avis`. Renvois de ligne revérifiés sur `main` 9.17.0 : aucun n'a bougé. Le ticket passe « prêt pour agent ».
- 2026-12-06 — Relu par un agent neuf (`maj-skills:axe-de-relecture`) : conforme, aucun bloquant. Ce ticket et le ticket 1 de `controle-des-renvois` touchent tous deux `.claude-plugin/plugin.json` et `NOTES-DE-VERSION.md` : relire la version sur `origin/main` juste avant de monter.
- 2026-12-06 — Fait en PR #266, version 9.20.0 (main était à 9.19.0). Aucune décision du ticket n'a changé : les renvois de ligne ont été cherchés par leur texte. Le test neuf est rouge sans le changement du prompt, vert avec.
