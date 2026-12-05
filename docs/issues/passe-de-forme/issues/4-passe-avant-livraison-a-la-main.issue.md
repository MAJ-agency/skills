# Le conducteur lance la passe de forme due avant de proposer une livraison à la main

Status: ready-for-agent
Type: task
Modèle: sonnet — une consigne du conducteur à récrire à un point nommé, deux phrases voisines, des phrases exigées dans un banc existant ; aucun script.
Blocked by: —
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/chantier/SKILL.md` (§ 7 point 1, l. 141), `skills/chaine/chantier/references/CONTENU.md` (l. 11), `skills/chaine/sujet/SKILL.md` (« Livrer », l. 94), `scripts/passe-de-forme.test.mjs` (test du conducteur, l. 62-75), `NOTES-DE-VERSION.md`, `.claude-plugin/plugin.json`, `graphify-out/`

Spec : [`../passe-de-forme.spec.md`](../passe-de-forme.spec.md) (fait 7, décision du produit 4 et 8, A-14, A-15, A-17, A-21). Précédents : tickets [2](2-skill-passe-de-forme.issue.md) (le conducteur compte et lance la passe) et [3](3-livraison-apres-la-passe.issue.md) (`livrer-prets` attend la passe). Part de `main`. En parallèle possible des tickets 1 et 2 de la spec [`cout-relecture`](../../cout-relecture/cout-relecture.spec.md) (A-12) : le ticket 2 de cette spec-là touche aussi `chantier/SKILL.md` (l. 119 ; ici l. 141) ; la seconde PR fusionnée reprend `main` et prend la version suivante.

## Le besoin

Le capitaine ne livre pas seul un sujet de chantier avec des corrections de forme en attente (ticket 3). Mais le conducteur peut proposer au produit une livraison à la main, `sujet.sh livrer`, pour une échéance proche ou un sujet « VIEUX ». Aujourd'hui il dit seulement le nombre de corrections en attente. Le produit a choisi (P-8, réponse B à Q-1) : le conducteur lance d'abord la passe due ; le produit peut lui dire de la sauter, et la carte du chantier le note. C'est une consigne du conducteur, pas un verrou de `sujet.sh livrer` : la parole du produit suffit.

## Décisions (spec, A-21)

- **Avant de proposer `livrer` à la main**, le conducteur joue `node scripts/chaine/corrections-de-forme.mjs compter sujet/<nom> --seuil 1`.
  - `passe non due` : il propose la livraison, comme avant.
  - `passe due`, aucune sous-PR de vague ouverte : il lance la passe comme au § 6 point 6 (même `create_session`, une passe à la fois par base), puis propose la livraison après la fusion de sa PR, ou après la marque `Forme — passe sans PR` que la session de la passe pose sur les PR sources.
  - `passe due`, une sous-PR de vague ouverte : il ne lance pas la passe (pas de passe pendant une sous-PR de vague ouverte). Il dit au produit le nombre de corrections en attente et la cause, et le produit choisit : attendre la fin de la vague, ou livrer sans la passe.
  - Sortie non nulle : aucune passe ; il dit la cause au produit avec la proposition, jamais « 0 correction ». Le produit choisit de même.
- **Le produit dit de sauter la passe.** Dans cet ordre : le conducteur écrit au `## Journal` de la carte la ligne `- AAAA-MM-JJ — livraison à la main sans passe de forme, sur la parole du produit : <n> corrections en attente` (`<n>` : le nombre rendu par `compter`, ou « compte illisible »), la pousse par `bash scripts/chaine/sujet.sh carte <nom>`, puis seulement la livraison (`sujet.sh livrer`) part. Les corrections restent en attente sur le sujet, puis sur `develop` après la livraison : une passe sur `develop` les reprend, hors chantier (A-20).
- **Dans un programme**, le conducteur ne parle pas au produit : la proposition et la réponse passent par l'architecte.
- **Rien dans `sujet.sh`.** `livrer` à la main n'est pas gardé par le script ; `livrer-prets` ne change pas.
- **Un patch** (A-17, amendée) : une consigne du conducteur, sans skill ni gabarit ajouté.

## Ce qui est à faire

1. **`chantier/SKILL.md` § 7 point 1** (l. 141). La phrase finale « **La livraison attend la passe due** (point 6) ; en proposant `livrer` à la main au produit, il dit combien de corrections de forme restent en attente (`compter sujet/<nom> --seuil 1`). » devient :

   « **La livraison attend la passe due** (point 6). **Avant de proposer `livrer` à la main** (au produit ; dans un programme, à l'architecte), il joue `compter sujet/<nom> --seuil 1`. Passe due : il la lance comme au point 6, et propose la livraison après la fusion de sa PR, ou après la marque `Forme — passe sans PR` que la session de la passe pose sur les PR sources. Une sous-PR de vague ouverte, ou un compte illisible : il le dit avec le nombre ou la cause, et le produit choisit. **Le produit peut dire de sauter la passe** : d'abord la ligne `- AAAA-MM-JJ — livraison à la main sans passe de forme, sur la parole du produit : <n> corrections en attente` (`<n>` : le compte, ou « compte illisible ») au `## Journal` de la carte, poussée par `sujet.sh carte <nom>` ; puis `sujet.sh livrer`. C'est une consigne du conducteur : `sujet.sh livrer` n'est pas gardé. »

2. **`chantier/references/CONTENU.md` l. 11**, qui dit la passe de forme du conducteur : la phrase « Avant une livraison à la main, la passe due part d'abord ; le produit peut la faire sauter, et la ligne du `## Journal` de la carte le note avant la livraison. »
3. **`sujet/SKILL.md` l. 94.** La parenthèse « (… un sujet sans carte de chantier n'est pas gardé, `livrer` à la main non plus) » devient « (… un sujet sans carte de chantier n'est pas gardé ; `livrer` à la main non plus : le conducteur lance la passe due avant de le proposer, sauf si le produit dit de la sauter, skill `chantier`) ».
4. **Banc.** `scripts/passe-de-forme.test.mjs`, test « le conducteur … » (l. 62-75) :
   - phrases exigées de plus dans `chantier/SKILL.md` : « **Avant de proposer `livrer` à la main** », « ou après la marque `Forme — passe sans PR` que la session de la passe pose sur les PR sources », « **Le produit peut dire de sauter la passe** », « `- AAAA-MM-JJ — livraison à la main sans passe de forme, sur la parole du produit : <n> corrections en attente` », « poussée par `sujet.sh carte <nom>` ; puis `sujet.sh livrer` », « `sujet.sh livrer` n'est pas gardé » ;
   - un `assert` : `chantier/SKILL.md` ne porte plus « il dit combien de corrections de forme restent en attente » (`compter … --seuil 1` y est déjà, à l. 141 et au point 6 : il ne distingue pas le nouveau texte de l'ancien) ;
   - phrases exigées dans `chantier/references/CONTENU.md` (« la passe due part d'abord ; le produit peut la faire sauter ») et dans `sujet/SKILL.md` (« le conducteur lance la passe due avant de le proposer, sauf si le produit dit de la sauter ») ;
   - les phrases déjà exigées restent.
5. **Version.** Un patch : le patch suivant de la version de `main` à l'ouverture de la PR, sa note.
   - « Ce qui change » : avant de proposer une livraison à la main, le conducteur lance la passe de forme due ; le produit peut la faire sauter, la carte le note avant la livraison ; `sujet.sh` ne change pas.
   - « Ce qu'un projet fait pour en profiter » : rien à reposer ; le skill `chantier` se lit dans le plugin.

   Puis `graphify update .`.

## Critères d'acceptation

| Critère                                                                                                                                                                                          | Preuve                                                                                   |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------- |
| `chantier/SKILL.md` § 7 point 1 dit le compte avant la proposition, la passe lancée, le cas `Forme — passe sans PR`, le saut sur la parole du produit et l'ordre (journal poussé, puis `livrer`) | `scripts/passe-de-forme.test.mjs`, phrases exigées                                       |
| L'ancienne consigne (dire le nombre seulement) n'y est plus                                                                                                                                      | `scripts/passe-de-forme.test.mjs`, l'`assert` neuf                                       |
| `chantier/references/CONTENU.md` l. 11 et `sujet/SKILL.md` l. 94 disent la consigne                                                                                                              | `scripts/passe-de-forme.test.mjs`, phrases exigées                                       |
| Les points 6, « 6 bis. » et 7 restent tels que les bancs les lisent                                                                                                                              | `scripts/passe-de-forme.test.mjs` (l. 74), `scripts/bascule.test.mjs` (l. 98), inchangés |
| `sujet.sh` n'est pas touché                                                                                                                                                                      | `git diff --stat origin/main` ne nomme aucun fichier sous `skills/chaine/sujet/scripts/` |
| `pnpm test` vert, aucun banc sauté ni assoupli                                                                                                                                                   | `pnpm test`                                                                              |

## Vérification

`node --test scripts/passe-de-forme.test.mjs scripts/bascule.test.mjs`, puis `pnpm test`.

## Hors périmètre

- Un verrou dans `sujet.sh livrer` (P-8 : la parole du produit suffit).
- La garde de `livrer-prets` (ticket 3) ; la passe hors chantier (A-20).

## Comments

- 2026-12-05 — Ticket ouvert après la réponse du produit à Q-1 (P-8, réponse B).
- 2026-12-05 — Repris après une relecture par un agent neuf : le cas « passe sans PR », la forme et l'ordre de la ligne du journal dans le texte de remplacement, des preuves qui distinguent le texte neuf, et pour `CONTENU.md` et `sujet/SKILL.md` ; « Ne jamais » retiré des fichiers chauds (aucune tâche n'y touche).
