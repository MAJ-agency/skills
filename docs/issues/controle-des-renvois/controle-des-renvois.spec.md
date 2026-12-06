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

1. **Le critère `K4`.** `relecture/references/criteres-tickets.md` l. 28-35 : « Tout identifiant (règle, spec, ticket, ADR, décision de la carte), tout chemin de fichier, toute commande et tout fichier:ligne que le ticket, la spec ou la carte citent existent dans l'arbre relu, à l'endroit dit ; un fichier à créer est dit tel, par ce ticket ou par un ticket que sa ligne `Blocked by:` nomme. » Un repère donné pour un commit nommé se vérifie à ce commit. Une référence hors du dépôt (un autre dépôt, une PR, une adresse) n'est jamais un écart, un doute au plus. `K1` (l. 8-15) exige le modèle à imiter « par fichier:ligne ». L'axe Tickets se joue quand le diff écrit un `*.issue.md`, un `*.spec.md` ou un `*.map.md`, sauf un ticket dont seules la ligne `Status:` et la section `## Comments` changent (l. 3 ; `relecture/SKILL.md` l. 88 pour la table des axes, l. 93 pour l'exception). `relecture/references/prompt-tickets.md` l. 18-21 nomme « une référence morte » dans sa mission. Aucun autre critère des six listes ne juge l'existence d'un renvoi.
2. **Ce que la machine vérifie déjà.** Le gate des tickets, `tickets/references/scripts/verify/tickets.mjs`, posé en `scripts/verify/tickets.mjs` : `Blocked by:` ne cite que des tickets qui existent (règle 2, l. 11) ; chaque règle de `Règles:` et de `Prouve:` a son fichier (règles 10 et 15, l. 35-36 et l. 48-49). Il ne lit ni le corps des tickets, ni les chemins, ni les lignes. Sans `scripts/docs/identifiants.mjs`, il sort en 2 (l. 58, l. 66-68).
3. **Le contexte du ticket.** `revue-de-ticket/scripts/contexte-ticket.mjs`, posé en `scripts/chaine/contexte-ticket.mjs`, marque chaque identifiant cité par le ticket et sa ligne de spec « trouvé » ou « introuvable », avec le chemin cherché (l. 16-28, l. 148-150, l. 191-247). Où chaque type se cherche (l. 20-26) : une règle sous `docs/metier/regles/<ctx>/<ID>.md` ; une spec en `docs/**/<ID>-<slug>.spec.md` ; un ticket en `docs/**/issues/<SPEC>-<slug>.<NN>.issue.md`, archive comprise ; ADR, DSG, DOC par le nom qui commence par `<ID>-` ; une demande sous `docs/demandes/<ctx>/`. Il ne lit ni les chemins, ni les lignes, ni les tickets écrits `.NN`. Il ne sert que l'axe Ticket, sur le ticket de la PR, pas l'axe Tickets.
4. **La grammaire.** `skills/monorepo/socle-monorepo/references/scripts/docs/identifiants.mjs`, posé en `scripts/docs/identifiants.mjs` par `socle-monorepo` : `<TYPE>_<CTX>_<TRI>-<n>`, six types, un ticket `<SPEC>.<NN>` (l. 1-22) ; `identifiantsCites` (l. 161-164), `identifiantDuFichier` (l. 81-83), `identifiantDeLaSpec` (l. 92-94), `specDuTicket` (l. 97), `fichierDuTicket` (l. 178-181), `estArchive` (l. 184). Le module n'importe rien : il ne lit aucun fichier. Tous les scripts de `scripts/docs/`, `scripts/verify/`, `scripts/agent/` et `scripts/chaine/` l'importent (l. 2-4).
5. **La forme des renvois dans les textes.** Les tickets et les specs de `docs/issues/` de ce dépôt écrivent un fichier et ses lignes de trois façons : `` `fichier` l. 52-59 ``, `` `fichier` (l. 21) ``, `` `fichier:186` ``. Un même fichier porte souvent plusieurs `l. N` à la suite : `` `relecture/SKILL.md` l. 51 (étape 1), l. 153 (étape 7) ``. Le chemin est souvent abrégé : relatif à un dossier dit en tête (« Les chemins sont relatifs à `skills/chaine/` »), ou réduit au nom du fichier (`` `lancement.md:80` ``, `` `SKILL.md` ``). Un texte cite aussi des fichiers d'un autre dépôt (`docs/issues/capitaine-a-jour-et-teste/remontees-d-un-projet.spec.md` l. 29 : `` `cov/coverage-diff.mjs:275` ``). Un fichier à créer s'écrit de plusieurs façons : `` `x.mjs` (nouveau ``, `` (neuf ``, « à créer ». Dans un projet, un ticket s'écrit en entier (`SPEC_ALL_SOC-1.03`) ou par son index dans sa spec (`` `.04`, `.05` et `.07` ``) ; ce dépôt-ci numérote ses tickets autrement (`issues/<N>-<slug>.issue.md`, `CLAUDE.md`).
6. **Le gabarit du ticket.** `tickets/references/gabarits/ticket.issue.md`, posé en `docs/agents/gabarits/ticket.issue.md` : la section « Où » écrit `` - `{{fichier à créer ou modifier}}` — {{ce qu'on y fait}} `` (l. 23) et `` - Modèle à imiter : `{{fichier:ligne}}` `` (l. 24). Rien n'y distingue un fichier à créer d'un fichier à modifier. Le gabarit porte lui-même l'extension `.issue.md`, comme le gabarit de spec porte `.spec.md`.
7. **Ce que le skill `tickets` pose.** `tickets/SKILL.md` l. 46 : `references/scripts/docs/*` va dans `scripts/docs/`, bancs compris, à côté de la grammaire. l. 52 : `check:tickets` joue `node scripts/verify/tickets.mjs` puis `node --test scripts/docs/*.test.mjs scripts/verify/*.test.mjs scripts/agent/*.test.mjs scripts/chaine/*.test.mjs`. l. 60-69 : les commandes « au quotidien ». Le dépôt jouet des bancs est `tickets/references/scripts/docs/depot-jouet.mjs`.
8. **La session auteur.** `socle-chaine-de-production/references/docs-agents/chaine-de-production.md` § 5, l. 133 (« Demander la relecture ») : la fille ne se relit pas ; elle sort la PR du brouillon, pousse `Status: Fait — PR #<n>`, puis écrit sur la PR la ligne que rend `node scripts/chaine/demande.mjs`. `fusionner/scripts/demande.mjs` (l. 1-24) fabrique cette ligne à partir de git ; il ne connaît pas la base de la PR, et le conducteur le joue aussi pour une autre branche (`--branche`). l. 130 (point 4) : `pnpm check` une fois avant.
9. **La session de relecture.** Elle travaille dans un arbre à part, extrait du sommet **sans les fichiers qu'une session charge comme consignes** : aucun `CLAUDE.md`, rien de `.claude/` (`relecture/SKILL.md` l. 61). Elle joue les scripts de la base depuis son dossier : `gestes.sh` `contexte` lance `contexte-ticket.mjs` de la base avec `PROJET_RACINE` sur l'arbre à part (`relecture/scripts/gestes.sh` l. 635-666 ; `relecture/references/gestes.md` l. 77). Quatre contrôles sans sous-agent, `C1` à `C4` (`relecture/SKILL.md` l. 109 ; `relecture/references/criteres-session.md` l. 3-38) ; leurs écarts vont au verdict sous l'axe « Session », bloquants. La ligne « Session » du gabarit les nomme un à un (`relecture/references/verdict.md` l. 28). Un contrôle qui n'a pas pu être joué s'écrit « non exécuté », et le verdict est `incomplet` (`criteres-session.md` l. 3).
10. **Ce que le plugin garde et ce que le projet pose.** `gestes.sh`, les critères, les prompts et le gabarit du verdict vivent dans le plugin et se lancent depuis le dossier du skill (`relecture/SKILL.md` l. 24). Les scripts de `scripts/docs/`, `scripts/verify/` et `scripts/chaine/` sont posés dans le projet ; la session de relecture joue ceux de la base de la PR.
11. **La CI.** Les gabarits du socle de la chaîne jouent `pnpm check` (`socle-chaine-de-production/references/ci/ci.yml` l. 69-74 ; `socle-chaine-de-production/references/circleci/config.yml` l. 189-194), qui joue `check:tickets` (fait 7). Sous CircleCI, le job `perimetre` (`socle-chaine-de-production/references/circleci/config.yml` l. 140-154, qui joue `scripts/ci/perimetre.mjs`) écrit `ci/perimetre.json`, dont le job `qualite` lit le champ `de`, le premier commit à relire, avant `pnpm check` (même fichier, l. 185-188) ; la CI connaît donc le point de départ de la PR. Cette spec n'ajoute pourtant aucune étape à la CI (A-18).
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
  1. **Un chemin** : un segment entre accents graves, sans espace et sans `://`, qui, soit finit par `/` (un dossier), soit a pour dernière extension l'une de celles-ci, liste fermée : `.md`, `.mjs`, `.cjs`, `.js`, `.ts`, `.tsx`, `.json`, `.yml`, `.yaml`, `.sh`, `.sql`, `.css`, `.txt`, `.toml`. Tout autre segment n'est pas un chemin : `relecture.passeDeForme`, `import.meta.url`, `process.exit`, une adresse. Un segment qui porte `<`, `{`, `*` ou `…` n'est pas lu : c'est un motif ou un gabarit. Une cible de lien Markdown `[texte](chemin)`, sans `http`, l'ancre retirée, est un chemin relatif au dossier du texte.
  2. **Une ligne attachée au chemin** : `` `chemin:N` `` ou `` `chemin:N-M` ``, dans le segment.
  3. **Une ligne attachée au dernier chemin nommé** : `l. N` ou `l. N-M` (tiret ou demi-cadratin), entre parenthèses ou non, rattaché au dernier chemin lu **sur la même ligne du texte**. Sans chemin avant lui sur cette ligne, il n'est pas lu.
  4. **Un identifiant de la grammaire** : ce que rend `identifiantsCites` de `scripts/docs/identifiants.mjs` (fait 4), tickets complets compris.
  5. **Un ticket par son index** : `` `.NN` `` entre accents graves, et lui seul ; un `.NN` hors des accents graves n'est pas lu, même après le mot « ticket ». Il désigne un ticket de la spec du texte, que la grammaire tire du nom du fichier : `identifiantDeLaSpec` pour un `*.spec.md`, `identifiantDuFichier` pour un `*.map.md`, `specDuTicket` pour un ticket (fait 4). Un texte dont le nom ne suit pas la grammaire n'a pas de spec : ses `.NN` sont « non vérifiés », comptés (A-12), jamais faux.

  Raison : ce sont les formes des textes réels (fait 5) et les cas que le produit cite ; une liste fermée garde le script prévisible et ses faux positifs nommables.
- **A-4 — Ce que le script ne lit pas.** Un nom de fonction ou de variable, sauf dans la seule forme de A-5 ; tout autre contenu d'une ligne citée ; un segment qui n'est pas un chemin au sens de A-3.1, dont `relecture.passeDeForme`, `import.meta.url` et `process.exit` (aucune extension de la liste) ; les décisions `A-n`, `P-n`, `Q-n` ; les numéros de PR (`#258`) et les adresses (un segment avec `://`) ; les commandes (un segment avec des espaces, chemins compris) ; les sections (`§ 5`, `« Où »`) et les ancres ; un fichier sans extension (`Dockerfile`) ou d'une extension hors de la liste ; un `l. N` sans chemin avant lui sur sa ligne, ni le nom qui le précède. Raison : `K4` dit qu'une PR ou une adresse ne se vérifie pas ici (fait 1) ; les autres demandent de comprendre le texte, et l'axe Tickets le fait. Le script ne remplace pas `K4`, il en retire la part mécanique.
- **A-5 — Une ligne citée doit exister, et un nom cité avec ses lignes doit y paraître.** Le script vérifie qu'une ligne existe (`1 ≤ N ≤ M ≤` nombre de lignes du fichier). Il vérifie aussi un nom, dans un seul cas : une ligne du texte écrit `` `nom` `` suivi de `l. N`, de `l. N-M`, de `, l. N-M` ou de `(l. N-M)`, avec zéro ou une espace entre le nom et `l.` ou `(` (ainsi `` `nom` (l. N-M) `` et `` `nom`(l. N-M) `` se lisent pareil ; `l. N` vaut `l. N-N`) ; `nom` a la forme d'un identifiant de code (lettres, chiffres, `_`, `$`, `.`, sans espace) ; et `nom` n'est pas un chemin au sens de A-3.1 (un segment lu comme chemin n'est jamais un nom). Le script cherche alors `nom` dans les lignes N à M du fichier rattaché (A-3.3, le dernier chemin lu sur la même ligne, avant le nom) ; absent, la cause est `nom absent des lignes N-M` (A-12). Sans chemin avant lui sur la ligne, le nom n'est pas lu. Pour un chemin ambigu (A-8), le renvoi n'est faux que si le nom manque dans chaque cible dont l'intervalle existe ; une cible trop courte ne compte pas. Tout autre contenu d'une ligne citée reste hors de portée, à l'axe Tickets sous K4. Raison : c'est le cas que cite le produit (`fichier.mjs l. 52-59`, la fonction ailleurs) ; la forme exigée limite les faux positifs (A-19, point 5), et la session auteur les lève par une retouche du texte avant la relecture (A-15). Décision de l'architecte sur Q-1.

### Contre quoi il vérifie (ticket 1)

- **A-6 — L'arbre du sommet, jamais le disque.** Le script lit l'arbre d'un commit (`--sommet <ref>`, `HEAD` par défaut) par `git ls-tree -r --name-only` et `git cat-file`. Un dossier (un chemin en `/`) existe quand un fichier de cet arbre est dessous : git ne garde pas de dossier vide. Raison : l'arbre à part de la session de relecture n'a ni `CLAUDE.md` ni `.claude/` sur le disque (fait 9) ; un texte qui cite `apps/api/CLAUDE.md` serait faux là et juste ailleurs.
- **A-7 — La base est exigée.** `--base <ref>` n'a pas de défaut : la base commune avec le sommet borne les lignes lues (A-2). Raison : une sous-PR vers un sujet comparée à `develop` relirait les tickets déjà faits du sujet, dont les lignes ont bougé ; seule la session sait vers quelle branche va sa PR.
- **A-8 — Comment un chemin se résout.** Dans cet ordre : depuis la racine du dépôt ; depuis le dossier du texte ; par la fin, sur une limite de dossier (`relecture/references/verdict.md` trouve `skills/chaine/relecture/references/verdict.md`). Un chemin qui se résout en plusieurs fichiers existe ; sa ligne n'est fausse que si elle dépasse la fin de chacun. Raison : les textes abrègent leurs chemins (fait 5) ; une abréviation ambiguë ne doit jamais rendre un faux.
- **A-9 — Comment un identifiant se résout.** Comme `contexte-ticket.mjs` (fait 3), type par type, archive comprise. Un ADR, un DSG ou un DOC dont le nom se résout en plusieurs fichiers est « non vérifié », compté (A-12), jamais faux. Le script porte sa propre recherche. Un banc vérifie qu'il rend les mêmes « trouvé » et « introuvable » que `contexte-ticket.mjs` sur le même dépôt jouet ; il vit dans le dépôt du plugin, sous `scripts/`, à côté de `scripts/relecture.test.mjs`, parce qu'il lit deux skills à la fois ; aucun projet ne le pose. Raison : `contexte-ticket.mjs` est un script à effets (il sort du processus), et le changer obligerait chaque projet à reposer `scripts/chaine/` ; le banc empêche les deux recherches de diverger. Voir Q-4.
- **A-10 — Un fichier que le texte annonce.** Un chemin absent du sommet n'est pas faux quand le segment est suivi, après une espace, d'une parenthèse qui commence par l'une de ces marques : `(à créer`, `(nouveau`, `(neuf`, `(retiré`, `(hors du dépôt`. Une seule annonce suffit. Les annonces se lisent, au sommet, dans le texte entier (ses lignes inchangées comprises, hors des blocs de code), dans la spec du texte, dans chaque ticket de cette spec, et dans chaque ticket que la ligne `Blocked by:` du texte nomme. La spec d'un texte, les tickets d'une spec et les tickets de `Blocked by:` se trouvent par leur identifiant (A-3.5, puis `fichiersDeLaSpec` et `fichierDuTicket` de la grammaire, fait 4, l. 175 et l. 178-181, archive comprise), jamais par le dossier où le texte est rangé ; un texte sans spec (A-3.5) ne lit que les siennes et celles de ses tickets `Blocked by:`. Un ticket de `Blocked by:` absent du sommet n'est pas lu (le gate des tickets juge son existence, fait 2). Le gabarit du ticket l'écrit dans « Où » : `` - `{{fichier}}` (à créer) — {{ce qu'on y fait}} ``. Raison : `K4` admet un fichier « dit tel », par ce ticket ou par un ticket que sa ligne `Blocked by:` nomme (`relecture/references/criteres-tickets.md` l. 30-31) ; une spec annonce pour ses tickets ; les textes réels écrivent déjà `(nouveau` et `(neuf` (fait 5) ; un fichier qu'une PR crée elle-même existe au sommet et n'a pas besoin de marque.
- **A-11 — Un repère donné pour un commit nommé.** Un sha est un segment entre accents graves de 7 à 40 caractères hexadécimaux (`0-9`, `a-f`) qui contient au moins une lettre de `a` à `f` : `1234567` n'en est pas un. Quand la ligne du texte porte un sha que `git cat-file -e <sha>^{commit}` trouve, ses chemins et ses lignes se vérifient à ce commit. Un sha introuvable dans le clone : les renvois de cette ligne ne sont pas vérifiés, et sont comptés en non vérifiés (A-12). Raison : `K4` (fait 1) ; la lettre exigée écarte un nombre pris pour un sha.

### Sa sortie (ticket 1)

- **A-12 — Une ligne par renvoi faux.** `<texte>:<ligne> — <renvoi> — <cause>`, `<texte>` relatif à la racine, `<ligne>` la ligne du texte qui cite. `<renvoi>` a une forme canonique, sans accents graves, pour se recopier tel quel dans une cellule de tableau : le chemin tel que le texte l'écrit, suivi de ` l. N` ou de ` l. N-M` quand une ligne est citée (`chemin:N` s'écrit `chemin l. N`) ; ou l'identifiant, un ticket `.NN` écrit en entier (`<SPEC>.<NN>`) ; ou, pour un nom (A-5), le nom suivi de ` l. N-M`. Causes, mot pour mot :
  - `fichier absent du sommet` ;
  - `ligne <N> au-delà de la fin (<n> lignes)` ;
  - `intervalle à l'envers` ;
  - `identifiant introuvable : <chemin cherché>` ;
  - `ticket <SPEC>.<NN> introuvable : <chemin cherché>` ;
  - `nom absent des lignes <N>-<M>` (A-5).

  Un ticket écrit en entier (`SPEC_…-n.NN`) et introuvable prend la cause `ticket <SPEC>.<NN> introuvable : <chemin cherché>`, comme un `.NN` ; `identifiant introuvable : <chemin cherché>` reste aux autres types.

  Puis une dernière ligne, en sortie 0 et en sortie 1 : `renvois : <t> textes, <r> renvois lus, <f> faux, <v> non vérifiés`. `<t>` compte les textes qui ont au moins une ligne lue (A-2) ; `<f>` le nombre de lignes de renvoi au-dessus ; `<v>` les renvois non vérifiés : sous un sha introuvable (A-11), un ADR, un DSG ou un DOC à plusieurs candidats (A-9), un `.NN` d'un texte dont le nom ne suit pas la grammaire (A-3.5). En sortie 2, aucune ligne de compte (A-13). Raison : l'auteur va droit à la ligne à corriger ; la session de relecture recopie chaque ligne en bloquant sans la récrire (A-16).
- **A-13 — Les codes de sortie.** 0 : aucun renvoi faux, aucun texte compris. 1 : au moins un renvoi faux. 2 : usage, `scripts/docs/identifiants.mjs` absent, ou une commande git en échec, la cause écrite ; rien d'autre n'est écrit, ni renvoi ni ligne de compte (A-12). Le geste `renvois` vérifie cette forme avant de lire une sortie 1 (A-16). Raison : les mêmes sens que `tickets.mjs` (fait 2) ; une liste vide après un échec n'est jamais « rien de faux ».
- **A-14 — Son nom et sa place.** `tickets/references/scripts/docs/renvois.mjs` et `renvois.test.mjs`, posés en `scripts/docs/renvois.mjs` et `scripts/docs/renvois.test.mjs` par `tickets poser`. Usage : `node scripts/docs/renvois.mjs --base <ref> [--sommet <ref>]`. Aucune dépendance. Raison : il importe la grammaire posée à côté de lui (fait 4) ; la session auteur le joue sans chercher le dossier du plugin ; `check:tickets` joue déjà son banc (fait 7) ; la session de relecture joue celui de la base, comme `contexte-ticket.mjs` (fait 9).

### Qui le joue, et ce qui suit un renvoi faux (tickets 1 et 2)

- **A-15 — La session auteur, avant la demande.** `chaine-de-production.md` § 5, point 5 : avant `demande.mjs`, la session joue `node scripts/docs/renvois.mjs --base origin/<base de la PR>` ; une sortie 1, elle corrige chaque renvoi, commite, pousse, rejoue. Le skill `tickets` le dit dans « au quotidien ». `demande.mjs` ne change pas. Raison : c'est là que le renvoi coûte le moins ; `demande.mjs` ne connaît pas la base (fait 8), et le conducteur le joue pour la branche d'un autre. Voir Q-2.
- **A-16 — La session de relecture : un contrôle `C5`, « Renvois ».** Un geste neuf, `bash gestes.sh renvois '<brouillons>'`. Il se joue à l'étape 6 de `relecture/SKILL.md`, après `contexte` et avant le premier axe. L'ordre réel des gestes est : `axes` (étape 4, l. 79), `c1` puis `accord` (étape 5, l. 111 et l. 113), puis, à l'étape 6, `garde` puis `contexte` (l. 127), puis le lancement des axes (l. 129). L'aiguillage de `relecture/scripts/gestes.sh` (l. 989-1006) ne fixe pas l'ordre : il nomme `contexte` l. 996, et `renvois` y prend sa ligne. `renvois` s'insère entre `contexte` et le lancement des axes ; `C5` est nommé à l'étape 5 avec les autres contrôles. Le geste lance `scripts/docs/renvois.mjs` de la base, dans l'arbre à part, avec `--sommet <sommet>` et `--base origin/<base>`, et écrit `renvois.txt`. Ses sorties :
  - sortie 0 et `renvois : aucun faux` ; `C5` joué, sans écart ;
  - sortie 1 et les lignes du script ; `C5` joué, un écart par ligne. Le geste ne lit une sortie 1 du script comme des renvois faux que si chaque ligne, sauf la dernière, a la forme de A-12, et si la dernière a la forme `renvois : <t> textes, <r> renvois lus, <f> faux, <v> non vérifiés` avec `<f>` égal au nombre de lignes de renvoi. Sinon, sortie 12, comme ci-dessous, la cause « sortie de renvois.mjs mal formée » ;
  - sortie 0 et `renvois : sans objet, <cause>` : `scripts/docs/renvois.mjs` absent de la base, PR de mise à jour (`maj/<nom>`), ou aucun texte lu (A-1, A-2) ; `C5` sans objet ;
  - sortie 12 : le script sorti en 2, ou une commande en échec, la cause écrite ; la session le rejoue une fois, puis `C5` est « non exécuté ».

  Chaque ligne fausse devient un bloquant : axe `Session`, critère `C5` (`K4`), cellule « Fichier et ligne » `` `<texte>:<ligne>` ``, constat `<renvoi> : <cause>`, recopiés de la ligne sans la récrire. La dernière cellule est fixée d'avance, une par cause, suivie de `; test : node scripts/docs/renvois.mjs --base origin/<base>` :
  - `fichier absent du sommet` : `si le constat restait : un agent ouvrirait <renvoi>, qui n'existe pas au sommet, et chercherait le fichier ailleurs` ;
  - `ligne <N> au-delà de la fin` : `si le constat restait : un agent lirait <renvoi> au-delà de la fin du fichier, et chercherait le passage ailleurs` ;
  - `intervalle à l'envers` : `si le constat restait : un agent lirait à <renvoi> un intervalle vide, et devinerait les lignes visées` ;
  - `identifiant introuvable` : `si le constat restait : un agent chercherait <renvoi>, qui n'existe pas au sommet, et travaillerait sans le document cité` ;
  - `ticket … introuvable` : `si le constat restait : un agent confierait une preuve ou une suite à <renvoi>, qui n'existe pas, et personne ne la ferait` ;
  - `nom absent des lignes` : `si le constat restait : un agent lirait <renvoi> sans y trouver le nom cité, et chercherait ailleurs ce que le texte décrit`.

  Les axes se jouent comme avant. Un constat `K4` de l'axe Tickets est un doublon d'une ligne `C5` au tri seulement s'il porte sur la même ligne du texte et sur le même renvoi ; sinon il reste un constat à part.

  Le texte de `C5`, mot pour mot, à ajouter à `relecture/references/criteres-session.md` après `C4`, dans le bloc des contrôles (l. 5-38), dont la phrase d'en-tête (l. 3) passe de « Quatre contrôles » à « Cinq contrôles » :

  ```text
  C5  Renvois — scripts/docs/renvois.mjs de la base (critère K4 de l'axe Tickets). Sur le
      sommet relu, chaque chemin, ligne, nom et identifiant que les lignes ajoutées ou
      modifiées des tickets, des specs et des cartes du diff citent existe :
      `gestes.sh renvois`, joué dans l'arbre à part, ne rend aucune ligne de renvoi. Chaque
      ligne de renvoi que le script écrit est un écart, recopiée sans la récrire : son auteur
      corrige le renvoi, ou annonce le fichier par une marque (« (à créer », « (hors du
      dépôt »…). Une ligne ne s'écarte au tri que dans les deux cas où K4 ne voit jamais d'écart : un
      fichier d'un autre dépôt, ou un fichier annoncé par un ticket de `Blocked by:` que le
      script n'a pas lu ; le cas est nommé sous « Écartés au tri ». Ce que le script ne lit pas
      reste à l'axe Tickets, sous K4. Sans le script sur la base, sur une PR de mise à jour
      (`maj/<nom>`), ou sans ligne de texte lue : sans objet.
  ```

  Raison : P-17, « avant la relecture », vu par la session même si l'auteur a sauté A-15 ; un contrôle de session ne coûte aucun sous-agent ; la justification écrite d'avance passe la commande de contrôle (`gestes.sh controle`). Voir Q-3.
- **A-17 — `C5` passe le tri comme les autres contrôles.** La borne des tours suivants, le régime restreint et les arbitrages s'appliquent. `C5` lit toute la PR, comme `C1`, `C3` et `C4`, en mode delta compris. La session recopie chaque ligne `C5` sans la récrire. Elle ne peut en écarter une, sous « Écartés au tri », que dans les deux cas que `K4` dit n'être jamais un écart (`relecture/references/criteres-tickets.md` l. 30-34) : un fichier d'un autre dépôt ; un fichier annoncé par un ticket que la ligne `Blocked by:` nomme, et que le script n'a pas lu (A-10). Elle nomme alors le cas. Raison : aucune règle de plus à écrire ; un renvoi faux n'est ni de sécurité ni une règle haute ; `C5` ne doit jamais bloquer ce que `K4` laisse passer.
- **A-18 — Pas d'étape de CI.** Le job `perimetre` de CircleCI connaît le premier commit de la PR (`de`, fait 11), mais aucune étape n'est ajoutée, ni sous CircleCI ni sous GitHub Actions. Raison : la session auteur (A-15) et `C5` (A-16) jouent le script avant la relecture, ce que P-17 demande ; une étape de plus serait à écrire et à tenir égale dans les deux CI du socle ; `pnpm check`, joué aussi en local sans base, relirait tout le dépôt (A-7). Voir Q-5.

### Les faux positifs et les faux négatifs connus (ticket 1)

- **A-19 — Faux positifs connus**, écrits dans l'en-tête du script et dans le skill `tickets` :
  1. un fichier d'un autre dépôt cité sans `(hors du dépôt` ; ou un fichier annoncé par un ticket de `Blocked by:` que le script n'a pas lu (A-10). `K4` ne voit d'écart dans aucun des deux : la session de relecture peut écarter ces lignes `C5` au tri, en nommant le cas (A-17), et ne peut écarter qu'elles ;
  2. un fichier à créer cité sans marque, qu'aucun des textes lus pour les annonces (A-10) n'annonce ;
  3. un `l. N` rattaché au mauvais fichier quand la ligne du texte en nomme deux, et que le premier est plus court ;
  4. un identifiant donné en exemple hors d'un bloc de code ;
  5. un mot entre accents graves, à la forme d'un identifiant de code, suivi de `l. N-M`, qui n'est pas du code (un libellé, une valeur, une clé) (A-5).

  Le remède est dans le texte : la marque, le chemin entier, un bloc de code. Raison : chacun se lève en une retouche, sans option du script.
- **A-20 — Faux négatifs connus** : tout ce qu'A-4 et A-5 ne lisent pas ; un renvoi sur une ligne que le diff ne touche pas ; un chemin ambigu dont une des cibles est assez longue, ou dont une cible porte le nom cité (A-5) ; un sha introuvable dans le clone, qui retire toute sa ligne de la vérification (A-11), comptée seulement en non vérifiés ; un `.NN` hors des accents graves, ou d'un texte hors grammaire (A-3.5) ; un ADR, un DSG ou un DOC à plusieurs candidats (A-9). L'axe Tickets les garde sous `K4`.

### Commun

- **A-21 — Les textes du plugin.** Ticket 1 : `tickets/SKILL.md` (étape 1, la pose ; étape 2, « au quotidien »), `tickets/references/CONTENU.md`, le gabarit du ticket (A-10), `socle-chaine-de-production/references/docs-agents/chaine-de-production.md` § 5 point 5 (A-15), et le banc du dépôt du plugin sous `scripts/` (A-9). Ticket 2 : `relecture/SKILL.md` (étape 5, « Cinq contrôles »), `relecture/references/criteres-session.md` (`C5`), `relecture/references/gestes.md`, `relecture/references/verdict.md` (ligne « Session »), `relecture/references/cas-limites.md`, `relecture/references/CONTENU.md`, `relecture/scripts/gestes.sh`.
- **A-22 — Versions.** Une mineure par ticket, la suivante de `main` à l'ouverture de chaque PR, lue sur `origin/main` juste avant de monter (`.claude-plugin/plugin.json`, une note en tête de `NOTES-DE-VERSION.md`). Raison : un script et un contrôle ajoutés (fait 13) ; aucun lecteur d'avant ne casse : `verdict.mjs` ne lit pas la ligne « Session ».
- **A-23 — Deux tickets en série.** 1 : le script, son banc, sa pose, la session auteur. 2 : le contrôle `C5` de la session de relecture. Raison : `C5` joue le script de la base ; il faut qu'il existe et que sa sortie soit fixée.
- **A-24 — Ce qu'un projet fait.**
  - Ticket 1 : rejouer `tickets poser` (le script et son banc dans `scripts/docs/`, le gabarit du ticket), reposer `docs/agents/chaine-de-production.md` § 5. Puis la session auteur joue le script avant chaque demande.
  - Ticket 2 : rien de plus. `C5` joue dès que `scripts/docs/renvois.mjs` est sur la base de la PR ; avant, il est sans objet.

## Bancs

- **Ticket 1** — `tickets/references/scripts/docs/renvois.test.mjs`, sur le dépôt jouet de `depot-jouet.mjs`, sans lire l'arbre du plugin (fait 12). Un test par comportement, titres en français :
  - « un chemin absent du sommet est faux ; marqué « (à créer) », « (nouveau », « (neuf », « (retiré » ou « (hors du dépôt », il ne l'est pas » ;
  - « une annonce se lit dans le texte entier, lignes inchangées comprises, dans sa spec, dans un ticket de sa spec et dans un ticket que sa ligne Blocked by: nomme ; spec et tickets se trouvent par leur identifiant, même rangés dans un autre dossier ; un texte d'un même dossier sans lien d'identifiant n'annonce rien » ;
  - « un segment est un chemin s'il finit par / ou porte une extension de la liste ; relecture.passeDeForme, import.meta.url, process.exit, une adresse avec :// et un fichier sans extension ne sont pas lus » ;
  - « un dossier cité en / existe s'il a un fichier au sommet ; absent, il est faux » ;
  - « un segment qui porte <, {, * ou … n'est pas lu » ;
  - « une cible de lien Markdown, sans http, l'ancre retirée, se résout depuis le dossier du texte » ;
  - « ni A-n, ni P-n, ni #258, ni une commande avec des espaces, ni § 5 ne sont lus » ;
  - « l. N et l. N-M se rattachent au dernier chemin de la même ligne du texte ; sans chemin avant eux, ils ne sont pas lus » ;
  - « une ligne au-delà de la fin est fausse, avec le nombre de lignes du fichier ; un intervalle à l'envers aussi ; chemin:N et chemin:N-M se lisent pareil » ;
  - « un chemin se résout d'abord depuis la racine, puis depuis le dossier du texte, puis par la fin : trouvé à la racine, la fin n'est pas cherchée » ;
  - « un chemin abrégé se résout par la fin ; ambigu, sa ligne n'est fausse que si elle dépasse la fin de chaque cible » ;
  - « un nom suivi de l. N-M, avec ou sans espace avant l. ou (, absent de ces lignes, est faux : nom absent des lignes N-M ; présent, il ne l'est pas ; un chemin n'est jamais lu comme un nom ; ambigu, faux seulement s'il manque dans chaque cible dont l'intervalle existe » ;
  - « un identifiant introuvable et un ticket `.NN` absent de sa spec sont faux, avec le chemin cherché ; un ticket écrit en entier et introuvable prend la cause du ticket ; un ticket archivé est trouvé ; un .NN hors des accents graves n'est pas lu ; un .NN d'un texte hors grammaire est non vérifié » ;
  - « un ADR à deux candidats est non vérifié, jamais faux » ;
  - « seules les lignes ajoutées depuis la base commune sont lues ; ni Status:, ni ## Comments, ni un bloc de code, ni un gabarit, ni un ticket archivé » ;
  - « l'arbre lu est celui du sommet : un fichier présent au sommet et absent du disque existe ; un fichier présent sur le disque et absent du sommet est faux » ;
  - « un sha est de 7 à 40 caractères hexadécimaux avec au moins une lettre de a à f : 1234567 n'en est pas un ; un repère sur une ligne qui nomme un commit se vérifie à ce commit ; un commit introuvable compte sa ligne en non vérifiée » ;
  - « faux positifs connus, tels que l'en-tête les nomme : un fichier d'un autre dépôt sans marque est faux ; un fichier à créer qu'aucun texte n'annonce est faux ; un l. N après deux chemins se rattache au second ; un identifiant donné en exemple hors d'un bloc de code est lu ; un libellé suivi de l. N-M est cherché comme un nom » ;
  - « sortie 0 sans faux, 1 avec, 2 sans --base, sans identifiants.mjs, ou quand git échoue, sans ligne de compte ; la dernière ligne compte les textes à au moins une ligne lue, les renvois, les faux et les non vérifiés ; un renvoi s'écrit sans accents graves, chemin:N en chemin l. N ».
- **Ticket 1, dans le dépôt du plugin** — sous `scripts/`, non posé chez un projet (A-9) : « mêmes trouvés et introuvables que contexte-ticket.mjs pour chaque type, sur le même dépôt ».
- **Ticket 2** — `scripts/relecture.test.mjs` :
  - le test de la l. 211 dit « C1 à C5 » ; celui de la l. 418 tient la ligne « Session » avec `C5` ;
  - un test neuf, « controle-des-renvois, ticket 2 : renvois, joué comme la session le joue, lance le renvois.mjs de la base dans l'arbre à part ; un faux par ligne, sans objet sans script ou sans texte, sortie 12 quand le script sort en 2 » ;
  - un test neuf, « controle-des-renvois, ticket 2 : une sortie 1 mal formée (une ligne qui n'a pas la forme d'un renvoi, une dernière ligne absente ou dont le nombre de faux ne compte pas les lignes) rend la sortie 12, jamais des renvois faux » ;
  - un test neuf sur les textes : `criteres-session.md` et `SKILL.md` disent qu'une ligne `C5` ne s'écarte au tri que pour un fichier d'un autre dépôt ou un fichier annoncé par un ticket de `Blocked by:` que le script n'a pas lu, le cas nommé, qu'un doublon `K4` porte sur la même ligne et le même renvoi, et que chaque cause a sa dernière cellule fixée ;
  - un test neuf sur les textes : `SKILL.md`, `criteres-session.md`, `gestes.md`, `verdict.md` et `cas-limites.md` nomment `C5`, et la dernière cellule d'un bloquant `C5` passe `gestes.sh controle`.

## Hors périmètre

- Juger le contenu d'une ligne citée, sauf le nom que A-5 lit dans sa seule forme (A-4) ; les décisions `A-n` et `P-n` ; les commandes.
- Changer `contexte-ticket.mjs`, `demande.mjs`, `tickets.mjs` ou `verdict.mjs`.
- Ajouter une étape à la CI, sous CircleCI comme sous GitHub Actions (A-18).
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
- **Après la relecture du 2026-12-06.** Une relecture par un agent neuf a rendu la spec non conforme ; l'architecte tranche ainsi :
  - A-3.1, A-4 : un chemin est un segment sans espace ni `://`, qui finit par `/` ou porte une extension d'une liste fermée de quatorze ; `relecture.passeDeForme`, `import.meta.url`, `process.exit` et une adresse ne sont pas lus.
  - A-5 : un chemin n'est jamais un nom ; le nom se lit avant `l. N` ou `l. N-M`, avec ou sans virgule ou parenthèse, zéro ou une espace ; ambigu, faux seulement s'il manque dans chaque cible dont l'intervalle existe.
  - A-4, Hors périmètre : le nom se lit dans la seule forme de A-5, tout autre contenu d'une ligne citée reste hors de portée.
  - A-10 : les annonces se lisent dans le texte entier, sa spec, les tickets de sa spec et ceux de `Blocked by:`, trouvés par identifiant, jamais par dossier.
  - A-13, A-16 : une sortie 1 mal formée rend la sortie 12, « non exécuté ».
  - A-16, A-17, A-19.1 : une ligne `C5` ne s'écarte au tri que dans les deux cas où `K4` ne voit pas d'écart, le cas nommé ; sinon elle est recopiée.
  - Bancs : un cas par comportement neuf ou jusqu'ici sans banc, au ticket 1 ; la sortie mal formée et l'écart au tri, au ticket 2.
  - A-3.5 : seul un `.NN` entre accents graves est lu ; la spec vient de `identifiantDeLaSpec`, `identifiantDuFichier` ou `specDuTicket` ; un texte hors grammaire rend ses `.NN` non vérifiés.
  - A-9 : un ADR, un DSG ou un DOC à plusieurs candidats est non vérifié ; le banc qui compare à `contexte-ticket.mjs` vit sous `scripts/` du plugin, non posé.
  - A-12 : un renvoi s'écrit sans accents graves, chemin puis ` l. N` ou ` l. N-M`, ou l'identifiant ; un ticket entier introuvable prend la cause du ticket.
  - A-16 : une dernière cellule fixée par cause ; un doublon `K4` porte sur la même ligne et le même renvoi ; le texte de `C5` est donné mot pour mot.
  - A-12, A-13 : pas de ligne de compte en sortie 2 ; `<t>` compte les textes à au moins une ligne lue ; `<v>` les sha introuvables, les candidats multiples et les `.NN` hors grammaire.
  - A-11, A-20 : un sha porte au moins une lettre de `a` à `f` ; un sha introuvable retire sa ligne de la vérification, faux négatif connu.
  - A-16 : `renvois` se joue à l'étape 6, après `garde` et `contexte`, avant le lancement des axes.
  - Faits 1, 2, 4, 9 : l'exception `Status:` / `## Comments` est l. 93 de `relecture/SKILL.md` ; `tickets.mjs` sort en 2 l. 66-68 ; la grammaire nomme `identifiantDuFichier` et `identifiantDeLaSpec` ; le bloc des contrôles finit l. 38.
  - Fait 11, A-18 : le job `perimetre` de CircleCI connaît `de` ; aucune étape n'est ajoutée à la CI, pour une autre raison.
