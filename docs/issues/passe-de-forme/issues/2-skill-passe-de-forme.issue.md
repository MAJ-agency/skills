# Le skill `passe-de-forme` et ses moments dans `chantier`

Status: ready-for-agent
Type: task
Modèle: sonnet — un skill court qui enchaîne les sous-commandes du ticket 1, un prompt de lancement sur le modèle de celui du Relecteur, trois points du conducteur ; tout est tranché par la spec.
Blocked by: 1
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/passe-de-forme/SKILL.md`, `skills/chaine/passe-de-forme/references/prompt.md`, `skills/chaine/passe-de-forme/references/CONTENU.md` (neufs), `skills/chaine/chantier/SKILL.md` (§ 6 point 6, l. 124 ; § 6 point 7, l. 125 ; § 7 point 1, l. 140 ; § 7 point 2, l. 141 ; « Ne jamais », l. 145-157), `skills/chaine/chantier/references/CONTENU.md`, `skills/chaine/socle-chaine-de-production/references/docs-agents/chaine-de-production.md` (§ 1, tableau des rôles, l. 15-24), `.claude-plugin/plugin.json` (`skills`, `version`), `README.md` (tableau `chaine/` l. 76-90, l. 92, arbre l. 150-195), `NOTES-DE-VERSION.md`, `graphify-out/`

Spec : [`../passe-de-forme.spec.md`](../passe-de-forme.spec.md) (décisions du produit 1 à 6, A-10 à A-14, A-17). Précédent : ticket [1](1-passe-de-forme.issue.md) (le script `scripts/chaine/corrections-de-forme.mjs`). Suite : ticket [3](3-livraison-apres-la-passe.issue.md). Part de `main` après le ticket 1.

## Le besoin

Le conducteur compte les corrections de forme en attente en fin de vague, après la dernière vague et à la demande avant une recette ; quand la passe est due, il lance une session Sonnet à effort faible. Cette session joue le skill `passe-de-forme` : elle liste les corrections, écarte celles qui changent le sens, fait appliquer les autres par le script, ouvre une PR de documentation, marque les PR sources et rend la main.

## Décisions (spec)

- **Le skill (décision 1, A-10, A-11).** Aucune définition d'agent. Frontmatter `name: passe-de-forme`, `description` qui dit quand il sert (lancé par le conducteur, jamais par l'outil Skill), `argument-hint: '<base>'`, `disable-model-invocation: true` (comme `relecture`). Les étapes, chacune une commande de `node scripts/chaine/corrections-de-forme.mjs` ou un geste GitHub :
  1. `git fetch` de la base par refspec explicite (comme `chantier` § 6 point 6), branche `forme/<nom>-<AAAAMMJJ>` sur `origin/<base>`.
  2. `lister <base>`. Sortie non nulle : la ligne au conducteur, la cause, et s'arrêter. Aucune ligne : la ligne « rien en attente », s'arrêter.
  3. Pour chaque `applicable`, une question : « le texte neuf dit-il autre chose que l'ancien ? » (un nombre, un nom, une négation, une règle, une décision, un sens de phrase qui change). Oui, ou dans le doute : écartée, raison `sens`. La session ne relit rien d'autre et ne cherche aucun défaut.
  4. `appliquer <base> <id>… --corps forme.md`, les `applicable` gardés. Ajouter à `forme.md`, sous `## Non appliquées`, les écartées pour le sens, raison `sens`.
  5. Rien d'appliqué : aucune PR ; `Forme — passe sans PR` sur chaque PR source ; la ligne au conducteur ; s'arrêter.
  6. Sinon : un commit `docs: passe de forme <nom>`, push, PR vers la base, titre identique, corps `forme.md`, hors brouillon (la règle « sortir du brouillon, puis pousser » de `chaine-de-production.md` § 5 vaut ici). Déclaration `Périmètre — passe de forme`, `Fichiers:` les fichiers changés, `Décisions: —`, `Sujets: —`. Puis la demande de relecture, comme une fille (§ 5, étape 5 : la ligne de `node scripts/chaine/demande.mjs`, puis `à-relire`). Puis `Forme — passe #<p>` sur chaque PR source.
  7. La ligne au conducteur (`send_message`) : `passe de forme <base> : PR #<p>, <a> appliquées, <b> signalées`.
  8. Renvoyée (`à-reprendre`) : A-12, sans texte neuf. Une contestation n'a pas lieu : la passe retire, elle ne défend pas.
- **Les gardes, écrites en tête du skill (décision 3).** N'appliquer que par `appliquer` ; ne jamais éditer un fichier à la main ; ne jamais ajouter, reformuler ou « améliorer » un texte ; un `etat` autre qu'`applicable` ne s'applique pas ; dans le doute sur le sens, ne pas appliquer.
- **Le prompt (A-13).** `references/prompt.md` : le prompt que le conducteur remplit, sur le modèle de `relecteur/references/prompt-session.md` (première ligne une phrase, jamais « / » ; « Outils : » charge `send_message` ; « Skills : » dit de lire le fichier du skill dans le marketplace, `~/.claude/plugins/marketplaces/maj/skills/chaine/passe-de-forme/SKILL.md` ; intangibles ; champs `<base>`, `<nom>`, `<dépôt>`, `<id du conducteur>`).
- **Le conducteur (A-13, A-14).** `chantier/SKILL.md` :
  - § 6 point 6, après les lignes « à archiver » et avant « Puis vague suivante » : `node scripts/chaine/corrections-de-forme.mjs compter sujet/<nom>` (après la dernière vague : `--seuil 1`). `passe due` : lancer la session de la passe (`create_session` : `title` « `<Projet> <chantier> — Passe de forme <AAAA-MM-JJ>` », `tags` `["chantier:<nom>", "role:forme"]`, `source_url` le dépôt, `source_revision` la base, `model` `sonnet`, `effort` `low`, `permission_mode` `"auto"`, le prompt rempli) ; la vague suivante, ou la livraison, attend la fusion de sa PR (ou la ligne « passe sans PR »). `non due` : vague suivante. Sortie non nulle : aucune passe, la vague suivante part, la cause dite à l'architecte (sans programme, au produit) ; jamais lue « 0 ».
  - Une passe à la fois par base : `list_sessions`, tag `role:forme` vivant au titre du chantier, avant d'en lancer une.
  - § 6 point 7 (ou un point neuf à côté) : à la demande avant une recette, `compter <base> --seuil 1`, la base étant `sujet/<nom>` si le sujet n'est pas livré, `develop` sinon ; la passe due part de même.
  - § 7 point 1 : la livraison attend la passe due ; en proposant `livrer` à la main au produit, le conducteur dit combien de corrections restent en attente (Q-1 de la spec, non tranchée).
  - § 7 point 2 et § 6 point 6 : la session de la passe a sa ligne dans `## Coût` (libellé « passe de forme du <date> », rôle `forme`) et est nommée « à archiver », comme une fille.
  - Le conducteur ne lit aucun verdict pour compter, et ne lance jamais une passe pendant qu'une sous-PR de vague est ouverte.

## Ce qui est à faire

1. `skills/chaine/passe-de-forme/SKILL.md` : les gardes, puis les étapes ci-dessus, chaque commande avec ses sorties et ce que la session fait de chacune ; une section « Ne jamais ».
2. `references/prompt.md`, `references/CONTENU.md` (ce que le skill contient et pourquoi, sur le modèle des autres `CONTENU.md`).
3. `chantier/SKILL.md` et `chantier/references/CONTENU.md` : les points du conducteur ci-dessus.
4. `chaine-de-production.md` § 1 : une ligne « Passe de forme | une par base, à la fois | applique en une PR de documentation les corrections de forme des verdicts, jamais en cours de vague (skill `passe-de-forme`) ».
5. `.claude-plugin/plugin.json` : `"./skills/chaine/passe-de-forme"` dans `skills`, après `relecteur`. `README.md` : une ligne au tableau `chaine/` (après `relecteur`), la phrase « Invocation » (l. 92 : lu dans son fichier du marketplace par la session que le conducteur lance), l'arbre.
6. **Version.** La mineure suivante de `main`, sa note : « Ce qui change » (le skill, les trois moments du conducteur), « Ce qu'un projet fait pour en profiter » (rien à reposer au-delà du ticket 1 : le skill se lit dans le marketplace). Puis `graphify update .`.

## Critères d'acceptation

| Critère                                                                                                                                                                                                                   | Preuve                                                                                                                                                  |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `plugin.json` déclare le skill, son `SKILL.md` existe, son frontmatter a `name` et `description`                                                                                                                          | `scripts/depot.test.mjs` (l. 27-37), inchangé                                                                                                           |
| Le skill nomme les trois gardes, n'édite aucun fichier hors `appliquer`, et chaque sous-commande qu'il cite existe dans l'usage de `corrections-de-forme.mjs`                                                             | un banc neuf `scripts/passe-de-forme.test.mjs` : il lit le `SKILL.md` et l'usage du script (`node … ` sans argument), et exige chaque phrase des gardes |
| Le prompt commence par une phrase, jamais par « / », et nomme le fichier du skill dans le marketplace                                                                                                                     | `scripts/passe-de-forme.test.mjs`                                                                                                                       |
| `chantier/SKILL.md` nomme `compter sujet/<nom>`, `--seuil 1` après la dernière vague et avant une recette, `sonnet` et `low`, le tag `role:forme`, et l'attente de la fusion de la PR de la passe avant la vague suivante | `scripts/passe-de-forme.test.mjs` (phrases exigées, comme `scripts/bascule.test.mjs` le fait pour `chantier`)                                           |
| README : la ligne du tableau et l'arbre nomment `passe-de-forme`                                                                                                                                                          | `scripts/passe-de-forme.test.mjs`                                                                                                                       |
| `pnpm test` vert, aucun banc sauté ni assoupli                                                                                                                                                                            | `pnpm test`                                                                                                                                             |

## Vérification

`node --test scripts/passe-de-forme.test.mjs scripts/depot.test.mjs scripts/bascule.test.mjs`, puis `pnpm test`.

## Hors périmètre

- Le script et la rubrique : ticket 1.
- La garde du capitaine sur `livrer-prets` : ticket 3.
- Les questions ouvertes Q-1 à Q-5 de la spec.

## Comments

- 2026-12-04 — Ticket ouvert au découpage de la spec `passe-de-forme`.
