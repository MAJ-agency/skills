# Contrôle des renvois : une machine vérifie les fichiers, les lignes et les identifiants cités, avant la relecture

État : décision du produit du 2026-12-06 (P-17 de la carte `chaine-aikido`) ; décisions de conception tranchées par l'architecte le 2026-12-06 (`## Décisions de l'architecte`), aucune question ouverte. Part de `main` (9.15.0).

## Le problème

Au régime 8, une PR est relue par des sessions Opus indépendantes, de 8 à 28 $ par tour. Un refus coûte un tour entier. Les renvois faux sont une cause fréquente de refus, sous le critère `K4` (« Référence morte ») :

- un ticket cite `fichier.mjs l. 52-59`, alors que la fonction est ailleurs ;
- un ticket confie une preuve à un ticket `.23` qui n'existe pas ;
- un ticket cite un fichier absent.

Mesure chez un projet en régime 8 : sur 46 bloquants de preuves, un refus portait sur des preuves « confiées à un ticket .23 qui n'existe pas » ; d'autres constats `K4` portent sur des lignes et des fichiers cités faux.

Une machine trouve ces renvois en quelques secondes. Aujourd'hui, seul un sous-agent de relecture les trouve, au prix d'un tour.

## Faits établis

Relevé du 2026-12-06 sur `main` (9.15.0). Les chemins sont relatifs à `skills/chaine/` sauf mention.

1. **Le critère `K4`.** `relecture/references/criteres-tickets.md` l. 28-35 : « Tout identifiant (règle, spec, ticket, ADR, décision de la carte), tout chemin de fichier, toute commande et tout fichier:ligne que le ticket, la spec ou la carte citent existent dans l'arbre relu, à l'endroit dit ; un fichier à créer est dit tel, par ce ticket ou par un ticket que sa ligne `Blocked by:` nomme. » Un repère donné pour un commit nommé se vérifie à ce commit. Une référence hors du dépôt (un autre dépôt, une PR, une adresse) n'est jamais un écart, un doute au plus. `K1` (l. 8-15) exige le modèle à imiter « par fichier:ligne ». L'axe Tickets se joue quand le diff écrit un `*.issue.md`, un `*.spec.md` ou un `*.map.md`, sauf un ticket dont seules la ligne `Status:` et la section `## Comments` changent (l. 3 ; `relecture/SKILL.md` l. 88). `relecture/references/prompt-tickets.md` l. 18-21 nomme « une référence morte » dans sa mission. Aucun autre critère des six listes ne juge l'existence d'un renvoi.
2. **Ce que la machine vérifie déjà.** Le gate des tickets, `tickets/references/scripts/verify/tickets.mjs`, posé en `scripts/verify/tickets.mjs` : `Blocked by:` ne cite que des tickets qui existent (règle 2, l. 11) ; chaque règle de `Règles:` et de `Prouve:` a son fichier (règles 10 et 15, l. 35-36 et l. 48-49). Il ne lit ni le corps des tickets, ni les chemins, ni les lignes. Sans `scripts/docs/identifiants.mjs`, il sort en 2 (l. 58, l. 65-67).
3. **Le contexte du ticket.** `revue-de-ticket/scripts/contexte-ticket.mjs`, posé en `scripts/chaine/contexte-ticket.mjs`, marque chaque identifiant cité par le ticket et sa ligne de spec « trouvé » ou « introuvable », avec le chemin cherché (l. 16-28, l. 148-150, l. 191-247). Où chaque type se cherche (l. 20-26) : une règle sous `docs/metier/regles/<ctx>/<ID>.md` ; une spec en `docs/**/<ID>-<slug>.spec.md` ; un ticket en `docs/**/issues/<SPEC>-<slug>.<NN>.issue.md`, archive comprise ; ADR, DSG, DOC par le nom qui commence par `<ID>-` ; une demande sous `docs/demandes/<ctx>/`. Il ne lit ni les chemins, ni les lignes, ni les tickets écrits `.NN`. Il ne sert que l'axe Ticket, sur le ticket de la PR, pas l'axe Tickets.
4. **La grammaire.** `skills/monorepo/socle-monorepo/references/scripts/docs/identifiants.mjs`, posé en `scripts/docs/identifiants.mjs` par `socle-monorepo` : `<TYPE>_<CTX>_<TRI>-<n>`, six types, un ticket `<SPEC>.<NN>` (l. 1-22) ; `identifiantsCites` (l. 161-164), `specDuTicket` (l. 97), `fichierDuTicket` (l. 178-181), `estArchive` (l. 184). Le module n'importe rien : il ne lit aucun fichier. Tous les scripts de `scripts/docs/`, `scripts/verify/`, `scripts/agent/` et `scripts/chaine/` l'importent (l. 2-4).
5. **La forme des renvois dans les textes.** Les tickets et les specs de `docs/issues/` de ce dépôt écrivent un fichier et ses lignes de trois façons : `` `fichier` l. 52-59 ``, `` `fichier` (l. 21) ``, `` `fichier:186` ``. Un même fichier porte souvent plusieurs `l. N` à la suite : `` `relecture/SKILL.md` l. 51 (étape 1), l. 153 (étape 7) ``. Le chemin est souvent abrégé : relatif à un dossier dit en tête (« Les chemins sont relatifs à `skills/chaine/` »), ou réduit au nom du fichier (`` `lancement.md:80` ``, `` `SKILL.md` ``). Un texte cite aussi des fichiers d'un autre dépôt (`docs/issues/capitaine-a-jour-et-teste/remontees-d-un-projet.spec.md` l. 29 : `` `cov/coverage-diff.mjs:275` ``). Un fichier à créer s'écrit de plusieurs façons : `` `x.mjs` (nouveau ``, `` (neuf ``, « à créer ». Dans un projet, un ticket s'écrit en entier (`SPEC_ALL_SOC-1.03`) ou par son index dans sa spec (`` `.04`, `.05` et `.07` ``) ; ce dépôt-ci numérote ses tickets autrement (`issues/<N>-<slug>.issue.md`, `CLAUDE.md`).
6. **Le gabarit du ticket.** `tickets/references/gabarits/ticket.issue.md`, posé en `docs/agents/gabarits/ticket.issue.md` : la section « Où » écrit `` - `{{fichier à créer ou modifier}}` — {{ce qu'on y fait}} `` (l. 23) et `` - Modèle à imiter : `{{fichier:ligne}}` `` (l. 24). Rien n'y distingue un fichier à créer d'un fichier à modifier. Le gabarit porte lui-même l'extension `.issue.md`, comme le gabarit de spec porte `.spec.md`.
7. **Ce que le skill `tickets` pose.** `tickets/SKILL.md` l. 46 : `references/scripts/docs/*` va dans `scripts/docs/`, bancs compris, à côté de la grammaire. l. 52 : `check:tickets` joue `node scripts/verify/tickets.mjs` puis `node --test scripts/docs/*.test.mjs scripts/verify/*.test.mjs scripts/agent/*.test.mjs scripts/chaine/*.test.mjs`. l. 60-69 : les commandes « au quotidien ». Le dépôt jouet des bancs est `tickets/references/scripts/docs/depot-jouet.mjs`.
8. **La session auteur.** `socle-chaine-de-production/references/docs-agents/chaine-de-production.md` § 5, l. 133 (« Demander la relecture ») : la fille ne se relit pas ; elle sort la PR du brouillon, pousse `Status: Fait — PR #<n>`, puis écrit sur la PR la ligne que rend `node scripts/chaine/demande.mjs`. `fusionner/scripts/demande.mjs` (l. 1-24) fabrique cette ligne à partir de git ; il ne connaît pas la base de la PR, et le conducteur le joue aussi pour une autre branche (`--branche`). l. 130 (point 4) : `pnpm check` une fois avant.
9. **La session de relecture.** Elle travaille dans un arbre à part, extrait du sommet **sans les fichiers qu'une session charge comme consignes** : aucun `CLAUDE.md`, rien de `.claude/` (`relecture/SKILL.md` l. 61). Elle joue les scripts de la base depuis son dossier : `gestes.sh` `contexte` lance `contexte-ticket.mjs` de la base avec `PROJET_RACINE` sur l'arbre à part (`relecture/scripts/gestes.sh` l. 635-666 ; `relecture/references/gestes.md` l. 77). Quatre contrôles sans sous-agent, `C1` à `C4` (`relecture/SKILL.md` l. 109 ; `relecture/references/criteres-session.md` l. 3-37) ; leurs écarts vont au verdict sous l'axe « Session », bloquants. La ligne « Session » du gabarit les nomme un à un (`relecture/references/verdict.md` l. 28). Un contrôle qui n'a pas pu être joué s'écrit « non exécuté », et le verdict est `incomplet` (`criteres-session.md` l. 3).
10. **Ce que le plugin garde et ce que le projet pose.** `gestes.sh`, les critères, les prompts et le gabarit du verdict vivent dans le plugin et se lancent depuis le dossier du skill (`relecture/SKILL.md` l. 24). Les scripts de `scripts/docs/`, `scripts/verify/` et `scripts/chaine/` sont posés dans le projet ; la session de relecture joue ceux de la base de la PR.
11. **La CI.** Les gabarits du socle de la chaîne jouent `pnpm check` (`socle-chaine-de-production/references/ci/ci.yml` l. 69-74 ; `socle-chaine-de-production/references/circleci/config.yml` l. 189-194), qui joue `check:tickets` (fait 7). Aucune étape ne connaît la base de la PR sous CircleCI.
12. **Les bancs.** `node --test`, un fichier `<script>.test.mjs` à côté de son script, des titres de test en français qui disent le comportement (`revue-de-ticket/scripts/contexte-ticket.test.mjs` l. 141 : « une ADR, une spec, une demande et un identifiant absent : trouvés ou introuvables, avec le chemin cherché »). `package.json` (racine du dépôt) les joue par motifs. `scripts/references-posees.test.mjs` (l. 1-5) pose chaque banc rangé sous `references/` comme un projet le pose et le joue là : un banc qui lit l'arbre du plugin y tombe. `scripts/relecture.test.mjs` tient les listes de critères (l. 211, « C1 à C4 ») et la ligne « Session » du gabarit (l. 418).
13. **La version.** `.claude-plugin/plugin.json` l. 3 : 9.15.0. `README.md` l. 203 : « Patch pour une correction, mineure pour un skill ou un gabarit ajouté, majeure quand un skill existant change de contrat. » Une note en tête de `NOTES-DE-VERSION.md`.

## Ce que le produit a décidé (2026-12-06, P-17)

1. Un script vérifie que les fichiers, les lignes et les identifiants cités dans un ticket ou une spec existent sur la branche.
2. Il se joue avant la relecture.
3. Raison : les renvois faux sont une cause fréquente de refus (`K4`), et une machine les trouve en quelques secondes ; un tour refusé pour eux coûte un tour entier.

## Ce qui change, vu par le produit

- Avant de demander la relecture, la session auteur joue une commande. Elle reçoit la liste de ses renvois faux, une ligne par renvoi, avec la ligne de son texte qui cite. Elle les corrige avant la demande.
- La session de relecture joue la même commande, sans sous-agent. Un renvoi faux devient un bloquant `C5`, que l'auteur lit au verdict avec sa cause exacte.
- L'axe Tickets garde `K4` : il juge encore ce que la machine ne lit pas, dont une ligne qui existe mais ne porte plus ce que le texte dit.
- Un projet en profite en reposant le skill `tickets` (le script et son banc) ; le contrôle de la session de relecture vient avec la mise à jour du plugin et ne joue que sur un projet qui a reposé.

## Décisions de conception

Adoptées par l'architecte le 2026-12-06 ; ses choix sur les points qui n'étaient pas évidents, et leur raison, sont sous `## Décisions de l'architecte`.

### Ce que le script lit (ticket 1)

- **A-1 — Les textes lus.** Les tickets (`docs/**/issues/*.issue.md`, archive exclue), les specs (`docs/**/*.spec.md`) et les cartes (`docs/**/*.map.md`) que le diff entre la base et le sommet ajoute ou modifie, hors `docs/agents/gabarits/`. Raison : le même ensemble que l'axe Tickets (fait 1) ; les gabarits portent les mêmes extensions et des renvois fictifs (fait 6).
- **A-2 — Les lignes lues.** Dans ces textes, les seules lignes que le diff ajoute ou modifie (`git diff -U0 --no-renames <base commune> <sommet>`), hors de la ligne `Status:`, de la section `## Comments` et des blocs de code délimités par trois accents graves. Raison : un ticket `Fait` cite les lignes du code d'avant sa PR ; ces lignes bougent quand la PR code, et le texte reste juste pour son époque. L'axe Tickets ne se joue pas sur `Status:` et `## Comments` seuls (fait 1). Un bloc de code porte des exemples, des sorties et des patchs.
- **A-3 — Les renvois lus, liste fermée.**
  1. **Un chemin** : un segment entre accents graves, sans espace, dont le dernier élément a une extension qui commence par une lettre (`.mjs`, `.md`, `.json`, `.yml`), ou qui finit par `/` (un dossier). Un segment qui porte `<`, `{`, `*` ou `…` n'est pas lu : c'est un motif ou un gabarit. Une cible de lien Markdown `[texte](chemin)`, sans `http`, l'ancre retirée, est un chemin relatif au dossier du texte.
  2. **Une ligne attachée au chemin** : `` `chemin:N` `` ou `` `chemin:N-M` ``, dans le segment.
  3. **Une ligne attachée au dernier chemin nommé** : `l. N` ou `l. N-M` (tiret ou demi-cadratin), entre parenthèses ou non, rattaché au dernier chemin lu **sur la même ligne du texte**. Sans chemin avant lui sur cette ligne, il n'est pas lu.
  4. **Un identifiant de la grammaire** : ce que rend `identifiantsCites` de `scripts/docs/identifiants.mjs` (fait 4), tickets complets compris.
  5. **Un ticket par son index** : `` `.NN` `` entre accents graves, ou `.NN` juste après le mot « ticket » ou « tickets ». Il désigne un ticket de la spec du texte : la spec elle-même pour un `*.spec.md` ou un `*.map.md`, `specDuTicket` pour un ticket.

  Raison : ce sont les formes des textes réels (fait 5) et les cas que le produit cite ; une liste fermée garde le script prévisible et ses faux positifs nommables.
- **A-4 — Ce que le script ne lit pas.** Les noms de fonction ou de variable ; le contenu d'une ligne citée ; les décisions `A-n`, `P-n`, `Q-n` ; les numéros de PR (`#258`) et les adresses ; les commandes (un segment avec des espaces, chemins compris) ; les sections (`§ 5`, `« Où »`) et les ancres ; un fichier sans extension (`Dockerfile`) ; un `l. N` sans chemin avant lui sur sa ligne. Raison : `K4` dit qu'une PR ou une adresse ne se vérifie pas ici (fait 1) ; les autres demandent de comprendre le texte, et l'axe Tickets le fait. Le script ne remplace pas `K4`, il en retire la part mécanique.
- **A-5 — Une ligne citée doit exister, et un nom cité avec ses lignes doit y paraître.** Le script vérifie qu'une ligne existe (`1 ≤ N ≤ M ≤` nombre de lignes du fichier). Il vérifie aussi un nom, dans un seul cas : une ligne du texte écrit `` `nom` `` immédiatement suivi de `l. N-M`, de `, l. N-M` ou de `(l. N-M)`, et `nom` a la forme d'un identifiant de code (lettres, chiffres, `_`, `$`, `.`, sans espace). Le script cherche alors `nom` dans les lignes N à M du fichier rattaché (A-3) ; absent, la cause est `nom absent des lignes N-M` (A-12). Tout autre contenu d'une ligne citée reste hors de portée, à l'axe Tickets sous K4. Raison : c'est le cas que cite le produit (`fichier.mjs l. 52-59`, la fonction ailleurs) ; la forme exigée limite les faux positifs (A-19, point 5), et la session auteur les lève par une retouche du texte avant la relecture (A-15). Décision de l'architecte sur Q-1.

### Contre quoi il vérifie (ticket 1)

- **A-6 — L'arbre du sommet, jamais le disque.** Le script lit l'arbre d'un commit (`--sommet <ref>`, `HEAD` par défaut) par `git ls-tree -r --name-only` et `git cat-file`. Raison : l'arbre à part de la session de relecture n'a ni `CLAUDE.md` ni `.claude/` sur le disque (fait 9) ; un texte qui cite `apps/api/CLAUDE.md` serait faux là et juste ailleurs.
- **A-7 — La base est exigée.** `--base <ref>` n'a pas de défaut : la base commune avec le sommet borne les lignes lues (A-2). Raison : une sous-PR vers un sujet comparée à `develop` relirait les tickets déjà faits du sujet, dont les lignes ont bougé ; seule la session sait vers quelle branche va sa PR.
- **A-8 — Comment un chemin se résout.** Dans cet ordre : depuis la racine du dépôt ; depuis le dossier du texte ; par la fin, sur une limite de dossier (`relecture/references/verdict.md` trouve `skills/chaine/relecture/references/verdict.md`). Un chemin qui se résout en plusieurs fichiers existe ; sa ligne n'est fausse que si elle dépasse la fin de chacun. Raison : les textes abrègent leurs chemins (fait 5) ; une abréviation ambiguë ne doit jamais rendre un faux.
- **A-9 — Comment un identifiant se résout.** Comme `contexte-ticket.mjs` (fait 3), type par type, archive comprise. Le script porte sa propre recherche, et son banc vérifie qu'il rend les mêmes « trouvé » et « introuvable » que `contexte-ticket.mjs` sur le même dépôt jouet. Raison : `contexte-ticket.mjs` est un script à effets (il sort du processus), et le changer obligerait chaque projet à reposer `scripts/chaine/` ; le banc empêche les deux recherches de diverger. Voir Q-4.
- **A-10 — Un fichier que le texte annonce.** Un chemin absent du sommet n'est pas faux quand le segment est suivi, après une espace, d'une parenthèse qui commence par l'une de ces marques : `(à créer`, `(nouveau`, `(neuf`, `(retiré`, `(hors du dépôt`. Une seule annonce suffit pour tout le texte, et pour les autres textes du même dossier de spec (la spec et son dossier `issues/`). Le gabarit du ticket l'écrit dans « Où » : `` - `{{fichier}}` (à créer) — {{ce qu'on y fait}} ``. Raison : `K4` admet un fichier « dit tel » (fait 1) ; les textes réels écrivent déjà `(nouveau` et `(neuf` (fait 5) ; un fichier qu'une PR crée elle-même existe au sommet et n'a pas besoin de marque.
- **A-11 — Un repère donné pour un commit nommé.** Quand la ligne du texte porte entre accents graves un sha de 7 à 40 caractères hexadécimaux que `git cat-file -e <sha>^{commit}` trouve, ses chemins et ses lignes se vérifient à ce commit. Un sha introuvable dans le clone : les renvois de cette ligne ne sont pas vérifiés, et sont comptés. Raison : `K4` (fait 1).

### Sa sortie (ticket 1)

- **A-12 — Une ligne par renvoi faux.** `` <texte>:<ligne> — `<renvoi>` — <cause> ``, `<texte>` relatif à la racine, `<ligne>` la ligne du texte qui cite, `<renvoi>` tel que le texte l'écrit. Causes, mot pour mot :
  - `fichier absent du sommet` ;
  - `ligne <N> au-delà de la fin (<n> lignes)` ;
  - `intervalle à l'envers` ;
  - `identifiant introuvable : <chemin cherché>` ;
  - `ticket <SPEC>.<NN> introuvable : <chemin cherché>` ;
  - `nom absent des lignes <N>-<M>` (A-5).

  Puis une dernière ligne, toujours : `renvois : <t> textes, <r> renvois lus, <f> faux, <v> non vérifiés`. Raison : l'auteur va droit à la ligne à corriger ; la session de relecture recopie chaque ligne en bloquant sans la récrire (A-15).
- **A-13 — Les codes de sortie.** 0 : aucun renvoi faux, aucun texte compris. 1 : au moins un renvoi faux. 2 : usage, `scripts/docs/identifiants.mjs` absent, ou une commande git en échec, la cause écrite ; rien d'autre n'est écrit. Raison : les mêmes sens que `tickets.mjs` (fait 2) ; une liste vide après un échec n'est jamais « rien de faux ».
- **A-14 — Son nom et sa place.** `tickets/references/scripts/docs/renvois.mjs` et `renvois.test.mjs`, posés en `scripts/docs/renvois.mjs` et `scripts/docs/renvois.test.mjs` par `tickets poser`. Usage : `node scripts/docs/renvois.mjs --base <ref> [--sommet <ref>]`. Aucune dépendance. Raison : il importe la grammaire posée à côté de lui (fait 4) ; la session auteur le joue sans chercher le dossier du plugin ; `check:tickets` joue déjà son banc (fait 7) ; la session de relecture joue celui de la base, comme `contexte-ticket.mjs` (fait 9).

### Qui le joue, et ce qui suit un renvoi faux (tickets 1 et 2)

- **A-15 — La session auteur, avant la demande.** `chaine-de-production.md` § 5, point 5 : avant `demande.mjs`, la session joue `node scripts/docs/renvois.mjs --base origin/<base de la PR>` ; une sortie 1, elle corrige chaque renvoi, commite, pousse, rejoue. Le skill `tickets` le dit dans « au quotidien ». `demande.mjs` ne change pas. Raison : c'est là que le renvoi coûte le moins ; `demande.mjs` ne connaît pas la base (fait 8), et le conducteur le joue pour la branche d'un autre. Voir Q-2.
- **A-16 — La session de relecture : un contrôle `C5`, « Renvois ».** Un geste neuf, `bash gestes.sh renvois '<brouillons>'`, joué après `axes`, avant le premier axe. Il lance `scripts/docs/renvois.mjs` de la base, dans l'arbre à part, avec `--sommet <sommet>` et `--base origin/<base>`, et écrit `renvois.txt`. Ses sorties :
  - sortie 0 et `renvois : aucun faux` ; `C5` joué, sans écart ;
  - sortie 1 et les lignes du script ; `C5` joué, un écart par ligne ;
  - sortie 0 et `renvois : sans objet, <cause>` : `scripts/docs/renvois.mjs` absent de la base, PR de mise à jour (`maj/<nom>`), ou aucun texte lu (A-1, A-2) ; `C5` sans objet ;
  - sortie 12 : le script sorti en 2, ou une commande en échec, la cause écrite ; la session le rejoue une fois, puis `C5` est « non exécuté ».

  Chaque ligne fausse devient un bloquant : axe `Session`, critère `C5` (`K4`), cellule « Fichier et ligne » `` `<texte>:<ligne>` ``, constat `` `<renvoi>` : <cause> ``, dernière cellule `si le constat restait : un agent ouvrirait <renvoi>, qui n'existe pas au sommet, et chercherait ailleurs ; test : node scripts/docs/renvois.mjs --base origin/<base>`. Les axes se jouent comme avant. Un constat `K4` de l'axe Tickets sur la même ligne est un doublon au tri. Raison : P-17, « avant la relecture », vu par la session même si l'auteur a sauté A-15 ; un contrôle de session ne coûte aucun sous-agent ; la justification écrite d'avance passe la commande de contrôle (`gestes.sh controle`). Voir Q-3.
- **A-17 — `C5` passe le tri comme les autres contrôles.** La borne des tours suivants, le régime restreint et les arbitrages s'appliquent. `C5` lit toute la PR, comme `C1`, `C3` et `C4`, en mode delta compris. Raison : aucune règle de plus à écrire ; un renvoi faux n'est ni de sécurité ni une règle haute.
- **A-18 — Pas d'étape de CI.** Raison : sous CircleCI, aucune étape ne connaît la base de la PR (fait 11), et A-7 l'exige ; un `pnpm check` local sans base relirait tout le dépôt. Voir Q-5.

### Les faux positifs et les faux négatifs connus (ticket 1)

- **A-19 — Faux positifs connus**, écrits dans l'en-tête du script et dans le skill `tickets` :
  1. un fichier d'un autre dépôt cité sans `(hors du dépôt` ;
  2. un fichier à créer cité sans marque, dans un texte et un dossier de spec qui ne l'annoncent nulle part ;
  3. un `l. N` rattaché au mauvais fichier quand la ligne du texte en nomme deux, et que le premier est plus court ;
  4. un identifiant donné en exemple hors d'un bloc de code ;
  5. un mot entre accents graves, à la forme d'un identifiant de code, suivi de `l. N-M`, qui n'est pas du code (un libellé, une valeur, une clé) (A-5).

  Le remède est dans le texte : la marque, le chemin entier, un bloc de code. Raison : chacun se lève en une retouche, sans option du script.
- **A-20 — Faux négatifs connus** : tout ce qu'A-4 et A-5 ne lisent pas ; un renvoi sur une ligne que le diff ne touche pas ; un chemin ambigu dont une des cibles est assez longue. L'axe Tickets les garde sous `K4`.

### Commun

- **A-21 — Les textes du plugin.** Ticket 1 : `tickets/SKILL.md` (étape 1, la pose ; étape 2, « au quotidien »), `tickets/references/CONTENU.md`, le gabarit du ticket (A-10), `socle-chaine-de-production/references/docs-agents/chaine-de-production.md` § 5 point 5 (A-15). Ticket 2 : `relecture/SKILL.md` (étape 5, « Cinq contrôles »), `relecture/references/criteres-session.md` (`C5`), `relecture/references/gestes.md`, `relecture/references/verdict.md` (ligne « Session »), `relecture/references/cas-limites.md`, `relecture/references/CONTENU.md`, `relecture/scripts/gestes.sh`.
- **A-22 — Versions.** Une mineure par ticket, la suivante de `main` à l'ouverture de chaque PR, lue sur `origin/main` juste avant de monter (`.claude-plugin/plugin.json`, une note en tête de `NOTES-DE-VERSION.md`). Raison : un script et un contrôle ajoutés (fait 13) ; aucun lecteur d'avant ne casse : `verdict.mjs` ne lit pas la ligne « Session ».
- **A-23 — Deux tickets en série.** 1 : le script, son banc, sa pose, la session auteur. 2 : le contrôle `C5` de la session de relecture. Raison : `C5` joue le script de la base ; il faut qu'il existe et que sa sortie soit fixée.
- **A-24 — Ce qu'un projet fait.**
  - Ticket 1 : rejouer `tickets poser` (le script et son banc dans `scripts/docs/`, le gabarit du ticket), reposer `docs/agents/chaine-de-production.md` § 5. Puis la session auteur joue le script avant chaque demande.
  - Ticket 2 : rien de plus. `C5` joue dès que `scripts/docs/renvois.mjs` est sur la base de la PR ; avant, il est sans objet.

## Bancs

- **Ticket 1** — `tickets/references/scripts/docs/renvois.test.mjs`, sur le dépôt jouet de `depot-jouet.mjs`, sans lire l'arbre du plugin (fait 12). Un test par comportement, titres en français :
  - « un chemin absent du sommet est faux ; marqué « (à créer) », « (nouveau », « (neuf », « (retiré » ou « (hors du dépôt », il ne l'est pas, dans son texte et dans les tickets de sa spec » ;
  - « l. N et l. N-M se rattachent au dernier chemin de la même ligne du texte ; sans chemin avant eux, ils ne sont pas lus » ;
  - « une ligne au-delà de la fin est fausse, avec le nombre de lignes du fichier ; un intervalle à l'envers aussi ; chemin:N et chemin:N-M se lisent pareil » ;
  - « un chemin abrégé se résout par la fin ; ambigu, sa ligne n'est fausse que si elle dépasse la fin de chaque cible » ;
  - « un identifiant introuvable et un ticket `.NN` absent de sa spec sont faux, avec le chemin cherché ; un ticket archivé est trouvé » ;
  - « mêmes trouvés et introuvables que contexte-ticket.mjs pour chaque type, sur le même dépôt » ;
  - « seules les lignes ajoutées depuis la base commune sont lues ; ni Status:, ni ## Comments, ni un bloc de code, ni un gabarit » ;
  - « l'arbre lu est celui du sommet : un fichier présent au sommet et absent du disque existe ; un fichier présent sur le disque et absent du sommet est faux » ;
  - « un repère sur une ligne qui nomme un commit se vérifie à ce commit ; un commit introuvable compte en non vérifié » ;
  - « sortie 0 sans faux, 1 avec, 2 sans --base, sans identifiants.mjs, ou quand git échoue ; la dernière ligne compte textes, renvois, faux et non vérifiés ».
- **Ticket 2** — `scripts/relecture.test.mjs` :
  - le test de la l. 211 dit « C1 à C5 » ; celui de la l. 418 tient la ligne « Session » avec `C5` ;
  - un test neuf, « controle-des-renvois, ticket 2 : renvois, joué comme la session le joue, lance le renvois.mjs de la base dans l'arbre à part ; un faux par ligne, sans objet sans script ou sans texte, sortie 12 quand le script sort en 2 » ;
  - un test neuf sur les textes : `SKILL.md`, `criteres-session.md`, `gestes.md`, `verdict.md` et `cas-limites.md` nomment `C5`, et la dernière cellule d'un bloquant `C5` passe `gestes.sh controle`.

## Hors périmètre

- Juger le contenu d'une ligne citée (A-5), les décisions `A-n` et `P-n`, les commandes.
- Changer `contexte-ticket.mjs`, `demande.mjs`, `tickets.mjs` ou `verdict.mjs`.
- Le régime 7 (skill `revue-de-ticket`) : il ne paie pas la relecture au tour. Il pourra jouer le script ensuite.
- Les textes de ce dépôt-ci : ses tickets ne suivent pas la grammaire des identifiants (fait 5).
- Relire les tickets et les specs déjà fusionnés.

## Tickets

Les fichiers de tickets sont à créer au découpage, sous `issues/` de ce dossier.

| Ticket | Objet                                                                                                     | Modèle | Bloqué par |
| ------ | --------------------------------------------------------------------------------------------------------- | ------ | ---------- |
| 1      | Le script `renvois.mjs`, son banc, sa pose par `tickets`, la marque du gabarit, la session auteur le joue | opus   | —          |
| 2      | La session de relecture joue le script de la base : le contrôle `C5`                                      | opus   | 1          |

## Décisions de l'architecte

Le 2026-12-06, l'architecte adopte les décisions A-1 à A-24 telles qu'écrites, sauf A-5, réécrite selon Q-1, et tranche les six questions de la rédaction ainsi.

- **Q-1 — Le nom cité avec ses lignes est vérifié**, dans la seule forme de A-5. Raison : sans lui, le cas qui a motivé la décision du produit n'est presque jamais attrapé. A-12 compte une sixième cause, A-19 un cinquième faux positif connu, et le banc du ticket 1 un cas pour chacun.
- **Q-2 — Une ligne de procédure avant `demande.mjs`** (A-15). Raison : le contrat de `demande.mjs` ne change pas, et aucun projet n'a à reposer `scripts/chaine/`.
- **Q-3 — Des bloquants `C5`, et les axes joués quand même** (A-16). Raison : l'auteur corrige tous les bloquants du tour d'un coup ; un refus sans axes compterait un tour pour presque rien relu.
- **Q-4 — Deux recherches d'identifiants, tenues égales par un banc** (A-9). Raison : aucun projet n'a à reposer `contexte-ticket.mjs`.
- **Q-5 — Aucune étape de CI** (A-18). Raison : les deux CI du socle restent égales ; la session auteur et `C5` suffisent.
- **Q-6 — `C5` non exécuté suit la règle commune** (`incomplet`). Raison : une exception rendrait le tri plus difficile à lire, pour un cas rare.
- **Ordre avec la spec `second-avis`.** Le ticket 1 de cette spec ne touche pas `relecture/` et peut partir en même temps que le ticket 1 de `second-avis`. Le ticket 2 de cette spec part après la fusion du ticket 1 de `second-avis` : les deux touchent `relecture/SKILL.md`.
