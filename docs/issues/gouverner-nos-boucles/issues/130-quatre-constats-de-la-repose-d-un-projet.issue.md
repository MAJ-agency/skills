# Quatre constats de la repose d'un projet : deux bancs sans preuve sur leurs entrées piégées, une étape du gabarit muette sous GitHub Actions, une ADR gabarit qui dit encore « un ticket par fille »

Status: prêt pour agent
Type: task
Modèle: sonnet — deux bancs à compléter par des cas écrits ici mot pour mot, une phrase ajoutée au gabarit de la méthode, une ADR gabarit amendée par un texte écrit ici. Aucun script ne change. Qui veut changer une décision l'écrit à son lanceur, il ne tranche pas.
Blocked by: —
Dépendances: —
Fichiers chauds: `skills/chaine/fusionner/scripts/corrections-de-forme.test.mjs` (le test des l. 348-367) ; `skills/chaine/fusionner/scripts/double-relecture.test.mjs` (le test des l. 357-373) ; `skills/chaine/socle-chaine-de-production/references/docs-agents/chaine-de-production.md` (l. 133, étape 5) ; `skills/chaine/socle-chaine-de-production/references/adr/ADR_ALL_ARC-N-chaine-de-production.md` (titre, point 1, une section en fin de fichier) ; `.claude-plugin/plugin.json` et `NOTES-DE-VERSION.md` (chaque PR livrée les touche). Aucun script `.mjs` hors bancs ne change.

## Le besoin

Un projet a reposé le plugin (version 9.10.1). La relecture indépendante de sa PR de repose a levé quatre constats sur des fichiers du plugin ; l'architecte du projet les a écartés (« le plugin fait foi ») et les remonte ici. Chacun a été vérifié à la source sur `origin/main` (`3cdde5a`, plugin 9.12.0) :

1. **Tient.** Le banc de `appliquerA` et `retirerDe` saute en silence les entrées où `appliquerA` rend `null` : une régression qui ferait rendre `null` à une entrée applicable laisserait le banc vert.
2. **Tient.** La ligne `Prouve:` d'un ticket n'a au banc de `double-relecture.mjs` ni fichier en CRLF, ni dernière ligne sans fin de ligne, ni variante voisine (`Prouves:`).
3. **Tient en partie.** L'étape 5 de la session fille dit sous CircleCI pourquoi la PR sort du brouillon avant le dernier push, et ne dit rien de GitHub Actions. Elle n'est pas fausse : la phrase commence par « Sous CircleCI », et l'ADR « CI sur CircleCI ou GitHub Actions » est posée quelle que soit la CI. Le renvoi « `issue-tracker.md` § « Réserver un ticket », point 5 » **ne tient pas** contre le plugin : le gabarit du skill `tickets` porte ce point 5 depuis 9.6.0. Un projet qui ne l'a pas a reposé la méthode sans reposer `issue-tracker.md`.
4. **Tient en partie.** L'ADR gabarit « relecture indépendante », point 5, dit déjà que l'architecte décide au plafond d'une PR « dont il est l'auteur ». En revanche l'ADR gabarit « chaîne de production » dit encore une fille par ticket (titre, point 1), alors que la méthode regroupe plusieurs tickets dans une fille depuis 9.6.0.

Le besoin : **deux bancs qui prouvent chacune de leurs entrées piégées, une étape 5 juste sous les deux CI, une ADR gabarit d'accord avec la méthode qu'elle fonde.**

## Le relevé, sur `origin/main` à `3cdde5a` (plugin 9.12.0)

- `skills/chaine/fusionner/scripts/corrections-de-forme.test.mjs`, test « appliquerA et retirerDe sur les entrées piégées… » (l. 348-367). La boucle des l. 351-357 croise cinq textes et deux corrections (`ajout`, `remplacement`), soit dix couples. Elle fait `if (applique === null) continue;` (l. 354), puis n'asserte que l'aller-retour. Sur `main`, joué couple par couple :

  | texte                             | `ajout` (ancre `## Termes`)                                        | `remplacement` (ancre `les règle`)                |
  | --------------------------------- | ------------------------------------------------------------------ | ------------------------------------------------- |
  | `'titre\r\n## Termes\r\nfin\r\n'` | appliqué, aller-retour exact                                       | `null` (ancre absente)                            |
  | `'titre\n## Termes'`              | appliqué, aller-retour exact                                       | `null` (ancre absente)                            |
  | `'titre\r\n## Termes'`            | appliqué (`'titre\r\n## Termes\n- **Avoir**'`), aller-retour exact | `null` (ancre absente)                            |
  | `'les règle\r\n'`                 | `null` (ancre absente)                                             | appliqué (`'les règles\r\n'`), aller-retour exact |
  | `'les règle'`                     | `null` (ancre absente)                                             | appliqué (`'les règles'`), aller-retour exact     |

  Les cinq `null` sont légitimes (`appliquerA`, `corrections-de-forme.mjs` l. 299-300 : l'ancre n'est pas exactement une fois dans le texte), mais **aucun n'est asserté**. Sur les cinq couples appliqués, deux seulement ont une valeur assertée hors de la boucle (l. 358-359 : CRLF au milieu, LF en dernière ligne). Les trois autres (`'titre\r\n## Termes'` × `ajout`, `'les règle\r\n'` × `remplacement`, `'les règle'` × `remplacement`) ne sont prouvés par rien si `appliquerA` venait à rendre `null` : le test resterait vert.

- `skills/chaine/fusionner/scripts/double-relecture.mjs` : `ligneDEnTete` (l. 777), `PROUVE_CITEES` (l. 780), `valeursDEnTete` (l. 782-786, découpe par `/\r?\n/`, en-tête jusqu'à la première `## `), lu par `enTeteDuTicket` (l. 822). Joué à la main sur `main` : un ticket entièrement en CRLF et un ticket sans section `## ` dont la dernière ligne, sans fin de ligne, est `Prouve: RULE_ALL_FAC-16` rendent tous deux la règle ; `Prouves: RULE_ALL_FAC-16` ne rend rien (le gate `tickets`, `tickets-regles.mjs` l. 178 et 184, a la même expression et ne la lit pas non plus).
- `skills/chaine/fusionner/scripts/double-relecture.test.mjs`, test « un ticket qui cite une règle haute en `Prouve:`… » (l. 357-373) : quatre formes lues (l. 364-365), une mal formée, le corps, la spec seule. Aucun cas CRLF, aucune dernière ligne sans fin de ligne, aucune variante voisine. Pour `Règles:`, le test des l. 480-489 a une ligne CRLF (l. 483) et des voisines non lues (l. 488) ; `Prouve:` n'a pas leur équivalent. L'aide `ticket(lignes, corps)` (l. 90-91) termine toujours par `Blocked by: —` et une section `## Le besoin` : une dernière ligne sans fin de ligne ne s'écrit pas avec elle.
- `skills/chaine/socle-chaine-de-production/references/docs-agents/chaine-de-production.md` l. 133 (§ 5, étape 5) : « Sous CircleCI, seul un push crée un pipeline : ni l'ouverture de la PR ni sa sortie du brouillon n'en lancent, et une PR en brouillon, ou une branche sans PR, est **rouge** (`perimetre`, ADR « CI sur CircleCI ou GitHub Actions ») ; un sommet sorti du brouillon sans push garderait ce rouge. » Rien n'y dit ce qui vaut sous GitHub Actions. Ailleurs, le plugin écrit les deux cas l'un après l'autre : l'ADR gabarit `ADR_ALL_ARC-N-ci-sur-circleci.md`, point 5 (« Sous GitHub Actions, cette règle est sans effet : elle reste écrite, la même méthode vaut pour les deux CI »), et `socle-chaine-de-production/SKILL.md` l. 45. Sous Actions, `references/ci/ci.yml` l. 12 et 27 : les brouillons sont vérifiés, et `ready_for_review` relance un run sur le même sommet ; aucun job `perimetre` (ADR, point 3).
- Le même gabarit, l. 99 (§ 4) : le renvoi « `docs/agents/issue-tracker.md` § « Réserver un ticket », point 5 ». Le gabarit que pose le skill `tickets`, `skills/chaine/tickets/references/agents/issue-tracker.md`, a sous ce § cinq points numérotés ; le 5e est « **Plusieurs tickets dans une PR** ». Il est entré avec la l. 99, dans la même PR (#228, plugin 9.6.0). La note de 9.6.0, sous « Ce qu'un projet fait pour en profiter », dit « Le reste se lit dans le plugin » : elle ne dit pas que `issue-tracker.md` se repose avec la méthode. Le gabarit `skills/monorepo/socle-monorepo/references/agents/issue-tracker.md` n'a pas ce § : c'est `tickets poser` qui l'écrit.
- `skills/chaine/socle-chaine-de-production/references/adr/ADR_ALL_ARC-N-relecture-independante.md` l. 18 (point 5) : « l'architecte pour une PR d'une fille ou du conducteur, ou dont il est l'auteur ». Le gabarit de la méthode, l. 18 : « décide au plafond d'une PR d'une fille, du conducteur ou de la sienne ». Accord : rien à changer.
- `skills/chaine/socle-chaine-de-production/references/adr/ADR_ALL_ARC-N-chaine-de-production.md` :
  - l. 1, le titre : « … un rôle par session, un ticket prêt par fille, … » ;
  - l. 17, point 1 : « session fille (un ticket) » ;
  - l. 19, point 3 : « Deux tickets d'une même vague ne touchent pas le même fichier chaud » ;
  - l. 45-50, la dernière section : « Amendements de la relecture indépendante ».

  Aucune ligne ne dit le regroupement de la méthode (l. 99), qui confie « à une même fille et une même PR » des tickets de « mêmes fichiers chauds ». `scripts/depot.test.mjs` l. 632-633 cite le titre et le point 1 dans leurs formes d'avant 7.28.0, comme lignes rouges du test des capitaines : ces chaînes sont figées dans le banc, pas lues dans le fichier, et ne changent pas.

## Décisions

1. **Le banc de `appliquerA` et `retirerDe` asserte chaque couple.** Dans `corrections-de-forme.test.mjs`, test des l. 348-367, la double boucle des l. 351-357 est remplacée par une table de dix lignes `[texte, correction, attendu]` jouée sans `continue` :
   - `attendu` vaut `null` pour les cinq couples à ancre absente : `assert.equal(appliquerA(texte, c), null, …)`, message `` `${JSON.stringify(texte)}, ${c.forme} : ancre absente` ``.
   - Pour les cinq autres, `attendu` vaut le texte appliqué : `assert.equal(appliquerA(texte, c), attendu, `${JSON.stringify(texte)}, ${c.forme} : appliqué`)`, puis `assert.equal(retirerDe(attendu, c), texte, `${JSON.stringify(texte)}, ${c.forme} : l'aller et le retour rendent le texte d'avant`)`.
   - Les valeurs attendues sont celles du tableau du relevé. Pour `'titre\r\n## Termes'` × `ajout`, la valeur est `'titre\r\n## Termes\n- **Avoir**'` : un LF ajouté après une dernière ligne sans fin de ligne, même dans un texte en CRLF. Le banc fige le comportement d'aujourd'hui ; ce ticket ne le change pas (voir `## Comments`).
   - Les assertions des l. 358-366 restent telles quelles. Aucune n'est retirée ni assouplie.
2. **Le banc de `Prouve:` gagne trois cas**, dans le test des l. 357-373 de `double-relecture.test.mjs`, avec le `regles` de ce test. Les deux premiers ne passent pas par `avec`, qui enveloppe sa ligne dans `ticket()` : ils jouent `juger([CODE], { ...regles, [TICKET]: <texte> }, undefined, 'SPEC_ALL_FAC-1.03')`.
   - **CRLF** : `<texte>` est un ticket entièrement en CRLF, `ticket('Prouve: RULE_ALL_FAC-16\n').replace(/\n/g, '\r\n')`. Il rend `EXIGEE` et la cause `` `RULE_ALL_FAC-16 · Prouve: · ${TICKET} · origin/develop` ``.
   - **Dernière ligne sans fin de ligne** : un ticket sans section `## `, écrit à la main, `'# Total d\'une facture\n\nStatus: ready-for-agent\nType: task\nBlocked by: —\nProuve: RULE_ALL_FAC-16'` (sans `\n` final), rend `EXIGEE` et la même cause.
   - **Variante voisine**, par `avec` : `Prouves: RULE_ALL_FAC-16\n` rend `NON_EXIGEE`, avec le message `` `${ligne} : le gate ne la lit pas non plus` `` comme à la l. 488. Même chose pour `Prouvé: RULE_ALL_FAC-16\n`.
   - Si l'un de ces cas est rouge sur `main`, la session ne touche pas `double-relecture.mjs` : elle s'arrête et l'écrit à son lanceur. Au relevé, les trois rendent ce qui est écrit ici.
3. **L'étape 5 du gabarit dit aussi GitHub Actions.** Dans `chaine-de-production.md` l. 133, juste après « un sommet sorti du brouillon sans push garderait ce rouge. », ajouter la phrase : « Sous GitHub Actions, une PR en brouillon est vérifiée, et sa sortie du brouillon (`ready_for_review`) relance un run sur le même sommet : la règle est sans effet, et la même méthode vaut pour les deux CI (même ADR, point 5). » Le reste de l'étape ne change pas, la référence à l'ADR « CI sur CircleCI ou GitHub Actions » comprise : cette ADR est posée sous les deux CI (`socle-chaine-de-production/SKILL.md`, étape 2, point 8).
4. **Le renvoi « point 5 » de la l. 99 ne change pas** : il est juste contre le gabarit du skill `tickets`. La note de version dit au projet de reposer les deux ensemble (décision 6).
5. **L'ADR gabarit « chaîne de production » dit le regroupement.** Dans `ADR_ALL_ARC-N-chaine-de-production.md` :
   - Titre, l. 1 : remplacer « un ticket prêt par fille » par « des tickets prêts avant chaque fille ». Le reste du titre ne change pas.
   - Point 1, l. 17 : remplacer « session fille (un ticket) » par « session fille (un ticket, ou plusieurs que le conducteur regroupe dans une même PR) ».
   - En fin de fichier, après la section « Amendements de la relecture indépendante », une section neuve :

     ```
     ## Amendements des tickets groupés (plugin 9.6.0)

     - Point 1 : une session fille porte un ticket, ou plusieurs tickets d'une même vague que le conducteur regroupe dans une même PR : même module, mêmes fichiers chauds, ou l'un qui débloque l'autre ; une PR lisible, de l'ordre de 800 lignes de diff hors fichiers générés et lockfiles. Raison : moins de PR, c'est moins de CI et moins d'attentes de fusion. Mode d'emploi : `docs/agents/chaine-de-production.md` § 4, et `docs/agents/issue-tracker.md` § « Réserver un ticket », point 5.
     - Point 3 : deux tickets regroupés dans une même PR peuvent partager un fichier chaud ; deux PR d'une même vague, non.
     ```

   - L'ADR gabarit « relecture indépendante » ne change pas : son point 5 dit déjà « ou dont il est l'auteur ».
   - Les chaînes figées de `scripts/depot.test.mjs` l. 632-633 ne changent pas.
6. **La version** : le correctif suivant de `main` au moment de la PR, au troisième chiffre. La session lit `main` juste avant de pousser, car d'autres PR livrent en même temps. La version va dans `.claude-plugin/plugin.json` et dans `NOTES-DE-VERSION.md`. La note dit :
   - sous « Ce qui change » :
     - les bancs de `corrections-de-forme` et de `double-relecture` prouvent chacune de leurs entrées piégées (décisions 1 et 2) ;
     - l'étape 5 de la méthode dit ce qui vaut sous GitHub Actions ;
     - l'ADR gabarit « chaîne de production » dit le regroupement de tickets dans une fille, entré dans la méthode en 9.6.0 ;
     - aucun script ne change ;
   - sous « Ce qu'un projet fait pour en profiter » :
     - facultatif : reposer `docs/agents/chaine-de-production.md` et amender son ADR « chaîne de production » de la section neuve ;
     - un projet qui repose `chaine-de-production.md` repose aussi le § « Réserver un ticket » de `docs/agents/issue-tracker.md` depuis le gabarit du skill `tickets` : le § 4 de la méthode renvoie à son point 5, présent depuis 9.6.0 ;
     - les bancs suivent les scripts de `fusionner` à sa prochaine repose (étape 0) ; rien n'y est dû.
7. **Les commits et le corps de la PR ne portent pas la ligne `Claude-Session:`** (`CLAUDE.md`, `P-69`). `node scripts/attribution.mjs` passe avant chaque push. Ni la PR, ni les commits, ni la note ne nomment le projet d'où viennent les constats ni personne : « un projet ».

## Vérification

1. `grep -n "continue" skills/chaine/fusionner/scripts/corrections-de-forme.test.mjs` ne rend aucune ligne dans le test « appliquerA et retirerDe sur les entrées piégées… ».
2. Les bancs sont rouges s'il le faut, par deux mutations jouées en place puis défaites, sans rien commiter :
   - dans `corrections-de-forme.mjs`, faire rendre `null` à `appliquerA` pour tout `remplacer` : `node --test skills/chaine/fusionner/scripts/corrections-de-forme.test.mjs` est rouge sur ce test, et le message nomme le texte `les règle` et la forme `remplacer` (d'autres tests du fichier, qui jouent le script, rougissent aussi : c'est attendu) ; puis `git checkout -- skills/chaine/fusionner/scripts/corrections-de-forme.mjs` ;
   - dans `double-relecture.mjs`, `valeursDEnTete` (vers la l. 783), remplacer la découpe `/\r?\n/` par `'\n'` : le cas CRLF de la décision 2 rougit (et celui de la l. 483) ; puis `git checkout -- skills/chaine/fusionner/scripts/double-relecture.mjs`.
3. `node --test skills/chaine/fusionner/scripts/corrections-de-forme.test.mjs skills/chaine/fusionner/scripts/double-relecture.test.mjs` est vert.
4. `git grep -n "un ticket prêt par fille" -- skills` ne rend rien ; `git grep -n "Amendements des tickets groupés" -- skills` rend la ligne de l'ADR gabarit.
5. `git grep -n "Sous GitHub Actions, une PR en brouillon est vérifiée" -- skills/chaine/socle-chaine-de-production/references/docs-agents/chaine-de-production.md` rend la l. 133.
6. `pnpm test` est vert en local (`scripts/depot.test.mjs` et `scripts/bascule.test.mjs` lisent ces gabarits). Si ce n'est pas faisable, au moins `node scripts/bancs.mjs jouer rapides` et `node scripts/bancs.mjs jouer references` ; la CI de la PR fait foi.
7. La PR est verte, et « Attribution » passe.

## Comments

- 2026-12-05 — Relu par un agent neuf (`maj-skills:axe-de-relecture`) : un bloquant corrigé (les messages des assertions de la décision 1, que la vérification 2 exige), la vérification 2 jouée en place et étendue à une mutation de `double-relecture.mjs`, renvoi `SKILL.md` précisé. Hors périmètre, relevé par la relecture : l'étape 7 de la méthode (« une session fille ne prend pas de second ticket ») n'est pas fausse, les tickets groupés étant confiés d'emblée ; laissée telle quelle.
- 2026-12-05 — Décision de l'architecte : le LF ajouté après une dernière ligne sans fin de ligne d'un texte en CRLF reste tel quel, figé au banc. L'aller-retour est exact, Prettier normalise les fins de ligne des fichiers du projet, et changer `appliquerA` sortirait du périmètre de ce ticket.

- 2026-12-05 — Écrit sur les constats d'une relecture de repose dans un projet (plugin 9.10.1), vérifiés sur `origin/main` à `3cdde5a`. Hors constat, relevé en jouant le banc : `appliquerA('titre\r\n## Termes', ajout)` ajoute la ligne neuve après un LF, pas un CRLF. Le fichier est en CRLF, et l'ancre est sur sa dernière ligne, sans fin de ligne. L'aller-retour reste exact. Le banc le fige (décision 1) ; changer ce comportement est une décision de l'architecte, pas de ce ticket.
