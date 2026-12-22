---
name: passation-architecte
description: Passation d'un architecte de programme à son successeur, quand le produit le décide — même compte (les sessions continuent) ou autre compte (toutes les sessions du programme s'arrêtent). Côté sortant, dans l'ordre : relever à la source les sessions, les PR, les sujets, les réveils, les décisions et notes qui ne sont pas dans le dépôt ; arrêter chaque session par un message direct, fille comprise, et supprimer ses réveils ; recueillir les réponses sans conclure avant la fin des push ; relever le coût de chaque session par get_session ; archiver les sessions finies ; inscrire la passation et les décisions dans la carte, les coûts dans docs/couts/ ; écrire le prompt de la session de suite d'après un gabarit fixe, mis à jour à chaque réponse et remis au produit. Côté entrant : vérifier l'environnement, relancer les capitaines d'abord, vérifier chaque ligne « en cours » à la source, inscrire ce qui manque, relancer les conducteurs. Pose aussi le relevé du coût de chaque session sur sa PR. À lancer à la main par le produit dans la session de l'architecte sortant, avec le programme et le cas en argument.
argument-hint: '<programme> <même compte | autre compte>'
disable-model-invocation: true
---

# Passation d'un architecte

Ce skill complète le skill `architecte` (§ 6, « Changer d'architecte ») : **seul le produit décide** de changer d'architecte (`P-25`), et ce skill dit comment, geste par geste. Il ne redit pas `architecte/SKILL.md` : il le cite. Vocabulaire : programme, chantier, architecte, conducteur, fille, capitaine, Relecteur, carte, au sens de `docs/agents/chaine-de-production.md` § 1.

**Les deux cas**, dits par l'argument ; sans argument, une question au produit, une seule, avant tout geste :

| Cas | Les sessions du programme | Le successeur peut |
| --- | --- | --- |
| **même compte** | continuent ; seule la session de l'architecte change | écrire aux sessions (`send_message`), lire leur état, archiver |
| **autre compte** | s'arrêtent toutes, après avoir poussé leur travail | lire GitHub et le dépôt ; ni écrire aux sessions de l'ancien compte, ni les lire, ni les archiver, ni modifier ses artefacts |

**Ce qui n'est pas commité et poussé est perdu.** Une décision prise dans la conversation, une note du dossier de travail, un chiffre relevé : tout part dans la carte, ou, si le produit exige l'arrêt immédiat, dans le prompt de suite (§ 6), jamais nulle part ailleurs.

## Côté sortant

### 1. Relever, à la source, avant d'écrire quoi que ce soit

Chaque relevé se lit à sa source, jamais dans la mémoire de la session ni dans la carte : la carte peut avoir du retard.

1. **Les sessions.** `list_sessions` avec `limit: 100`, page après page (`after_id` = `last_id`) **jusqu'à `has_more: false`** : une première page ne montre pas tout (cas vécu le 2026-12-17 : la première page s'arrêtait au milieu des sessions de la veille). Garder les sessions non archivées du programme : `tags` qui contient `programme:<nom>` ou `chantier:<chantier du programme>`, ou `role:capitaine` / `role:relecteur` avec un dépôt du programme dans le titre, ou `parent_session_id` égal à l'architecte ou à l'un de ses conducteurs. Pour chacune, `get_session` : `status_bucket`, `task_summary`, `external_metadata.unpushed_work`, `context_usage.used_tokens`, `external_metadata.usage.cost_usd`, `last_served_model`.
2. **Les PR.** Pour chaque dépôt : `gh api 'repos/<dépôt>/pulls?state=open&per_page=100'` (page par page, `--paginate` peut s'arrêter seul), et pour chacune : base, tête, sommet (`head.sha`), brouillon, étiquettes, titre.
3. **Les sujets.** `git fetch origin` puis, pour chaque `sujet/<nom>` : `git rev-list --count origin/sujet/<nom>..origin/develop` (retard) et `git rev-list --count origin/develop..origin/sujet/<nom>` (avance).
4. **Les réveils.** `list_triggers` avec `enabled: true` et `limit: 100` : garder ceux dont `persistent_session_id` est une session du point 1, ou l'architecte lui-même. Ne jamais toucher un réveil d'un autre programme ou d'un autre dépôt.
5. **Ce qui n'est pas dans le dépôt.** Les décisions `A-n` et `P-n` prises mais pas encore inscrites ; les fichiers de notes du dossier de travail de la session ; les coûts relevés mais pas écrits ; les questions posées au produit sans réponse ; les validations données en conversation (une planche, un découpage). Chacun devient une ligne à inscrire (§ 5).
6. **Les artefacts** que le compte de l'architecte possède (`list_artifacts`) et qui servent au programme. Dans le cas « autre compte », le successeur ne peut ni les lire ni les modifier : le produit les lui partage, ou le successeur les republie depuis son compte.

### 2. Arrêter les sessions (cas « autre compte », ou sur demande du produit)

Dans le cas « même compte », rien ne s'arrête : passer au § 3.

1. **Un message direct à chaque session**, fille et session de ticket comprises, et pas seulement à son conducteur : une fille qui reçoit l'arrêt de son conducteur demande confirmation à l'architecte (cas vécu le 2026-12-17). Les messages partent ensemble, sans `priority` : jamais `now`, jamais une interruption de la session, qui couperaient un push en cours. Les gabarits sont dans [`references/messages.md`](references/messages.md), un par rôle ; ils se copient tels quels, le nom des tickets et des PR rempli.
2. **Le Relecteur** ne reçoit pas de message : il s'archive (`architecte/references/lancement.md`, « Archiver un Relecteur »).
3. **Les réveils**, juste après les messages : `delete_trigger` sur chaque réveil du § 1, point 4, sauf le relevé de secours de l'architecte (point 4 ci-dessous). Une réponse « trigger not found » veut dire que la session l'a supprimé elle-même : rien de plus.
4. **Attendre les réponses sans attente active.** Elles arrivent par les notifications. Un push d'une session finit après ses tests d'avant push, qui peuvent durer plus de trente minutes (cas vécu le 2026-12-17 : 17 minutes et plus de 30 minutes). L'architecte arme **un** relevé de secours (`send_later`, 25 minutes) et ne conclut rien avant lui. Au relevé : `get_session` sur chaque session muette (`unpushed_work`, `task_summary`), puis la source (`head.sha` de sa PR, `git ls-remote origin <branche>`). Une session muette après deux relevés s'écrit « arrêt non confirmé » dans la passation, avec ce que la source montre.
5. **Une réponse se vérifie à la source** avant d'entrer dans la passation : le sommet annoncé est le `head.sha` de la PR ou la tête de la branche ; une passation de conducteur qui cite un sommet périmé se corrige dans le prompt (cas vécu le 2026-12-17).
6. **Une PR fusionnée pendant l'arrêt** change de ligne : elle passe de « En cours » à « Fait », avec son commit de fusion lu à la source.

### 3. Les coûts

1. **La seule source est `get_session`** : `external_metadata.usage.cost_usd`, `context_usage.used_tokens`, `last_served_model` ; pour une session qu'on archive, la réponse d'`archive_session`, qui porte les mêmes champs. Un coût annoncé par une session est un relevé d'étape : trois sessions ont annoncé de 6 à 17 % de moins que leur coût réel (cas vécu le 2026-12-17).
2. **Le commentaire `Coût — …` d'une PR** (`chaine-de-production.md` § 5, étape 7) sert quand la session n'est plus lisible : il s'écrit « relevé d'étape » à côté du chiffre.
3. **Une ligne par session** qu'aucun chantier ne compte (architecte § 2, « Coûts ») : libellé, rôle, ticket ou PR, tokens, coût. Les filles et le conducteur d'un chantier se comptent dans le fichier de coûts du chantier : dans le cas « autre compte », l'architecte relève quand même le coût de chaque session arrêtée et le met dans le prompt, pour le conducteur de suite.
4. **Aucun chiffre estimé** : une session qu'on n'a pas pu lire s'écrit `—` dans le fichier de coûts, « non relevé » dans le prompt.
5. **Le coût de l'architecte sortant se relève en dernier**, par `get_session` sans identifiant, juste avant son dernier message au produit.

### 4. Archiver

Une session finie (PR fusionnée, rien qui l'attende, `status_bucket` en `COMPLETED` ou au repos) s'archive, son coût relevé et ses réveils supprimés d'abord (architecte § 5, « Archiver »). Une session arrêtée au milieu d'un ticket ne s'archive pas : son état reste lisible par le produit, et dans le cas « même compte », son conducteur de suite la relance ou la reprend.

### 5. Inscrire dans le dépôt

Une PR de documentation (skill `documenter` chargé), branche neuve depuis `develop`, `hors-sujet` :

1. **`## Decisions-so-far`** : chaque décision du § 1, point 5, une ligne qui dit ce qu'elle tranche et où c'est écrit (`.claude/rules/documentation.md`).
2. **Le fichier de coûts du programme**, `docs/couts/<nom>.md`, que nomme la ligne `Coûts:` de la carte : les lignes du § 3.
3. **`## Passation`** : rien que ce que le gabarit de carte demande (`docs/agents/gabarits/programme.md`) ; jamais un identifiant de session (`P-67`). Les sessions se nomment par leur libellé ; le successeur les retrouve par `list_sessions` et leurs étiquettes.
4. **`## Journal`** : une ligne datée, « passation à un nouvel architecte, <cas> ».

Si le produit exige l'arrêt sans attendre cette PR, les lignes des points 1 et 2 vont **telles quelles** dans le prompt de suite (§ 6, « Décisions à inscrire » et « Coûts à inscrire ») : le successeur les inscrit dans sa première PR.

### 6. Le prompt de la session de suite

1. **D'après le gabarit** [`references/prompt-de-suite.md`](references/prompt-de-suite.md), sections dans l'ordre, aucune omise : une section vide dit « rien ».
2. **Dans un fichier que le produit peut ouvrir** (le dossier de travail ou le dossier de notes de la session), jamais dans le dépôt, remis par l'outil d'envoi de fichier, puis **remis à nouveau à chaque réponse** d'une session ou à chaque fusion, tant que le produit ne l'a pas transmis.
3. **Chaque état se relit à la source** juste avant d'être écrit (§ 1) ; un état non vérifié s'écrit « non vérifié ».
4. **Les informations de conversation seulement** (noms de ressources d'un client, adresses de ses dépôts, identifiants produits par sa DSI, adresses d'alerte) se marquent « conversation seulement, jamais dans le dépôt ».
5. **Les identifiants de session** ne s'écrivent que dans le cas « même compte » : dans l'autre, ils ne servent à rien et ne s'écrivent pas.

### 7. Finir

Le dernier message au produit dit : les sessions arrêtées et confirmées, celles qui ne le sont pas, la PR de passation, le chemin du prompt, et le coût de l'architecte sortant. Puis l'architecte supprime son propre réveil de secours et ne fait plus rien.

## Côté entrant

Le produit ouvre la session de suite depuis l'application, en mode « Auto », sur les dépôts du programme (architecte § 1), avec le prompt de suite. Elle lit et suit le skill `architecte` dans son fichier, `~/.claude/plugins/marketplaces/maj/skills/chaine/architecte/SKILL.md`, pour le programme nommé, puis lit ce fichier, `~/.claude/plugins/marketplaces/maj/skills/chaine/passation-architecte/SKILL.md`, et le suit :

1. **Lire** le prompt de suite, puis la carte (architecte § 0), `## Passation` d'abord.
2. **Vérifier l'environnement** (architecte § 1) ; dans le cas « autre compte » : l'accès en écriture aux dépôts, le plugin installé et à jour dans l'environnement du nouveau compte, les outils de session, les artefacts partagés ou republiés.
3. **Relancer les capitaines d'abord** (`architecte/references/lancement.md`), dans le cas « autre compte » : sans eux, aucune PR `à-fusionner` n'entre, et un capitaine arrêté ne reprend pas seul.
4. **Vérifier chaque ligne « En cours » à la source** (PR, sommet, étiquettes, sessions) ; un écart avec le prompt va au journal de la carte.
5. **Inscrire** dans la première PR de documentation : la ligne `Architecte:` de la fiche, le journal, les « Décisions à inscrire » et les « Coûts à inscrire » du prompt.
6. **Relancer les conducteurs** (`lancement.md`, « Le conducteur d'un chantier »), avec la ligne de situation « reprise après la passation du <date> : lire `## Passation` de la carte du chantier ». Une fille arrêtée au milieu d'un ticket se relance par son conducteur, sur sa branche, depuis son sommet, en lisant `## Comments` de son ticket.
7. **Cas « même compte »** : écrire à chaque conducteur et à chaque capitaine en vie l'identifiant de la nouvelle session (architecte § 6, point 3).

## Ne jamais

- Commencer une passation que le produit n'a pas décidée, ou proposer d'en faire une (`P-25`).
- Conclure qu'une session est arrêtée, ou qu'il n'y a plus rien en cours, sur une page de `list_sessions` qui porte `has_more: true`, ou sur une réponse non vérifiée à la source.
- Arrêter une session en l'interrompant, ou par un message `priority: "now"`.
- Supprimer un réveil, archiver une session ou arrêter une session d'un autre programme.
- Écrire un coût estimé, ou un coût annoncé par une session comme s'il était relevé.
- Mettre le prompt de suite, un identifiant de session ou une information de conversation seulement dans le dépôt.
- Laisser une décision, une validation ou un chiffre dans la conversation seulement.
