# PR 151 (tickets 80 à 82, la bascule en 8.0.0) : contre-relecture, premier tour

Sommet relu : `47a74897724cbb8c99e264de487748ac20c325cf` (tête `claude/lot-6-bascule-8`, base `main` à `97d17e3db902c3c06ba9d8f9229809bd8e7bfbed`, plugin 7.39.0). Effort extra (`P-64`). Clone neuf, Node 22.23.5, 2026-11-22.

**Verdict proposé : non conforme au sommet `47a74897724cbb8c99e264de487748ac20c325cf`**, sans bloquant : huit constats à corriger, huit mineurs. Le régime 7 sous 8.0.0 ne change que par décision (l'archivage, `P-62`, `A-195` point 4 ; la veille du capitaine, `A-187`, `A-194`), sauf un geste neuf par erreur (constat 5). Le régime 8 laisse trois chemins sans geste écrit (constats 1, 2, 4). Toutes les retouches sont dans `retouches-tour-1.patch` (code, textes et bancs) et `retouche-ticket-82.diff` (l'essai réel), sauf deux mineurs laissés à un ticket de suite.

## 1. L'arbre

`97d17e3` + `80-82-annexes/lot-6.patch` (sha256 `1ceca4a337704551b77ef241668c3549bc02a3819a161cd095cdf5f5ff850818`, lu sur `claude/hopeful-lovelace-ouk6tz`) par `git apply --index` : arbre `fde1362131d8543bbe7bba02b153172ef4fc9e89`, celui de `47a7489`, 32 fichiers, +646 −96.

## 2. Rouges avant, verts après, mutations de l'annexe

- § 1 du ticket 80 rejoué : **18 rouges** (`bascule` 9 sur 9, `depot` 4 sur 69, `veille-du-capitaine` 2 sur 4, `avancement` 1 sur 9, `settings-json` 2 sur 24), `git apply -3` en sortie 0, cinq fichiers posés ; au sommet, **115 sur 115** (`bancs.txt`).
- **Échantillon de 15 mutations** de `mutations.mjs`, graine **151047** (`mutations/choisir.mjs`, mulberry32 et Fisher-Yates sur les 68 noms dans l'ordre du fichier) : S3 S5 R5 R13 B22 B24 R2 B28 B13 A1 B4 B2 B27 B20 R11, **15 rouges sur 15** (`mutations/echantillon-annexe-15.txt`).

## 3. Le régime 7 sous 8.0.0 : la liste des gestes, prouvée entière

Méthode (`essais/e3-phrases-regime-7.mjs`, sortie `e3-phrases-regime-7.txt`) : chaque skill joué est coupé en phrases ; (a) chaque phrase de 7.39.0 absente du texte de 8.0.0 **et** de `regime-7.md` est sortie, puis classée à la main ; (b) chaque phrase neuve de 8.0.0 qui ne dit ni « régime 7 » ni « régime 8 » est sortie, puis classée selon qu'une session en régime 7 la suivrait. Une phrase reformulée dont le geste est dans `regime-7.md` est « même geste ». (a) rend 39 phrases, (b) 81 ; aucune autre phrase de plus de 25 caractères n'a bougé.

**Le conducteur** (`chantier` et `regime-7.md`, « Le conducteur »), (a) 19 phrases :

| Phrase de 7.39.0 | En 8.0.0, régime 7 | Changement |
| --- | --- | --- |
| a1, a2 : le socle posé est du cadrage, `à-fusionner` par le conducteur, aucune fille avant | § 0.4 et `regime-7.md` (« poser un socle (…) est du cadrage ») | même geste (« aucune autre fille » : sans effet en 7) |
| a3, a4 : la fin du § 0, la fiche | le point 6 (Relecteur) inséré ; la fiche gagne `Relecteur:` | ligne « absent » du gabarit (lot 4, `A-83`) : décision |
| a5 : `Label: contre-revue` obligatoire, il donne le régime de livraison | `regime-7.md` | même geste |
| a6 : un module sensible ajouté « dans la même PR de cadrage » | `regime-7.md` ; mais le skill dit l'inverse sans « en régime 8 » | même geste, phrase contraire non qualifiée (constat 8) |
| a7, a8, a9 : validation, `à-fusionner` sur la PR de cadrage, squash | « en régime 7, label `à-fusionner` » ; « en régime 8 » ajouté ailleurs | même geste |
| a10 : le régime de livraison lu sur `Label:` | `regime-7.md`, « Le prompt d'une fille » | même geste |
| a11 : « dès sa PR livrée » | « dès sa relecture demandée » | décrit la fille, qui suit sa branche : aucun geste du conducteur |
| a12, a13 : la contre-revue, l'étiquette des sous-PR prêtes | `regime-7.md`, mot pour mot | même geste |
| a14 à a16, a18, a19 : `archive_session` des filles | une ligne `à archiver` à l'architecte | **décision** (`P-62`, `A-185` point 8) |
| a17 : la livraison, `à-fusionner` après contre-revue si sensible | `regime-7.md` ; le § 7.1 dit « aussitôt » sans « en régime 8 » | même geste, phrase contraire non qualifiée (constat 8) |

(b) côté conducteur : `Relecture: double` « exigée par le gate » (faux en 7, geste neuf inoffensif : constat 8) ; la vérification du Relecteur au § 0.6, « (régime 8) » sans dire où le lire (constat 5) ; la règle « PR sans étiquette » (constat 3) ; la livraison intermédiaire « il pose alors `à-relire` » (constat 8) ; le reste est dans un paragraphe qui dit « régime 8 » en tête, ou porte l'archivage (`P-62`).

**La fille** : elle suit `chaine-de-production.md` de sa branche (7.x), inchangé. Les skills qu'elle lit dans le marketplace disent le régime 7 : `sujet` (« Session de travail : label `à-fusionner` dès le push », `regime-7.md`), `criticite` (« en régime 7, la revue de ticket »), `recette-humaine` (« en régime 7, revue adversariale et `à-fusionner` »), le prompt hors chantier de `lancement.md` (« en régime 7, tu livres selon la ligne Label: »). Aucun geste ne change.

**Les sujets** (`sujet`), (a) 5 phrases : a1, la coupe de la tête insérée ; a2, `à-fusionner` posé par la session, a3 et a4, le corps type de réception étiqueté `à-fusionner` avec sa « Revue de ticket », a5, la livraison posée après sa relecture : tous dans `regime-7.md`, « Les sujets » (même geste) ; (b) : « Livrer » dit « le poser aussitôt » sans « en régime 8 » (constat 8).

**Le capitaine** (`fusionner`), (a) 9 phrases : a1, la coupe de la tête « Deux régimes » insérée (texte inchangé) ; a2, la table « La règle », dans `regime-7.md` (même geste) ; a3, `boucle.sh --reprendre` hors de la liste de `CAPITAINE_ID` (mineur 9, `A-194` point 4 : la reprise passe déjà par la veille) ; a4, sortie 9 dite une fois avec le pid du `REFUS` et sortie 10 levée par qui l'a posée (mineurs 12 et 13, journal du 2026-11-22 à 05 h 58) ; a5, la ligne `CAPITAINE_ID requis` (mineur 8) ; a6, l'heure de son `--arreter` notée (mineur 11) ; a7 à a9, le capitaine n'archive plus (`A-195` point 4). (b) : le `trigger_id` de la garde noté et supprimé (`A-187` point 3) ; « Le verdict » ne vaut qu'en 8. Tous **par décision** ; les scripts, eux, ne changent pas dans cette PR.

**L'architecte** (`architecte`, `lancement.md`), (a) 6 phrases : la PR livrée et la PR de documentation en régime 7 gardent leur geste (« § 5 » sans numéro d'étape trouve encore l'étape 6 des documents 7.x) ; le prompt hors chantier garde « selon la ligne Label: » et la contre-relecture. (b) : **un Relecteur lancé « dans un dépôt à chaîne »** avec chaque capitaine, donc avant la repose, contre `A-99` point 2 : geste neuf **par erreur** (constat 5) ; « Archiver » sur les lignes `à archiver` et le capitaine archivé garde supprimée d'abord : **décision** (`P-62`, `A-188`, `A-187` point 3) ; § 8 ne joue qu'à la repose.

Conclusion : hors le constat 5, la liste des gestes du régime 7 est celle de 7.39.0, aux décisions près ; la note 8.0.0 (« tout se passe comme dans la version précédente, aux textes près ») le devient avec la retouche du constat 5. Les phrases non qualifiées du constat 8 ne changent un geste que si le lecteur ignore la règle de tête.

## 4. Le régime 8, chemin par chemin

| Chemin | Suivi à la lettre | Où il casse |
| --- | --- | --- |
| PR de fille : demande, distribution, `refusé`, retouche, `validé`, fusion | `demarrer` écrit la forme ; § 5 étapes 5 à 7 ; le Relecteur écrit une ligne à chaque changement d'étiquette ; le capitaine contrôle deux fois | le délai du réveil de secours n'est écrit nulle part (constat 2) |
| PR du conducteur (`A-196` point 1) | `Conducteur: —`, sa relecture comme une fille ; contestation à l'architecte | l'arbitrage n'est dit à personne (constat 1) ; coût et archivage de ses sessions de relecture (constat 11) |
| PR sensible | `Sensibles:`, hook, `xhigh`, `/security-review: lancée`, double contrôle | — |
| Double relecture | `Relecture: double` ou règle haute, deux sessions, deux `validé` | — |
| Plafond | `Plafond — décision attendue`, `à-reprendre`, lignes au conducteur et à l'architecte ; `Décision de plafond — …` | personne n'écrit la décision à l'auteur ; la PR reste `à-reprendre`, hors de la file (constat 1, essai E1) |
| Contestation | `Contesté — …`, ligne au conducteur, `Arbitrage — …` | ni l'attente de l'arbitrage, ni le même sommet, ni la ligne à la fille ; une demande faite avant l'arbitrage repart en `à-reprendre` (constat 1, essai E1) |
| Réveil de secours | cinq cas dans l'ordre (`A-86`, `A-196` point 2) | sans délai ; le cas « trois heures » sans geste chez le conducteur ; le conducteur ne relève pas le Relecteur (constats 2, 4) |
| PR sans étiquette | le conducteur pose `À relire — … — Session: —` | prend un brouillon et une PR en régime 7 (constat 3) |
| Archivage (`A-195` point 4, `P-62`) | conducteur : `à archiver` ; architecte archive ; capitaine : rien, garde supprimée puis archivé par son lanceur | sessions de relecture des PR du conducteur et de l'architecte, et le Relecteur, sans relevé (constat 11) ; un réveil de secours encore armé réveille la fille archivée (constat 12) |
| Garde de la veille | `trigger_id` noté, `delete_trigger`, repli `list_triggers` « sous ce nom » | le nom est commun à tous les capitaines du compte (constat 7) |

Contradictions entre skills : la table des rôles de `chaine-de-production.md` (« ne fait jamais : poser `à-fusionner` ») et celle de `fusionner` (« ne fait jamais : remettre `à-fusionner` ») omettent l'exception de la livraison que `chantier` § 7.1, `sujet` « Livrer » et le § 2.6 donnent (constat 9) ; aucune autre. **Lignes** : `chantier` 136, `architecte` 131, `fusionner` 139, `sujet` 108, inchangées par les retouches (`A-98`).

Le tableau d'avancement range une PR renvoyée qui redemande sa relecture (`fusion-bloquée` et `à-relire`, l'état qu'`A-196` point 2 rend normal) à la fois « À reprendre » et « En relecture » (constat 6, essai E2).

## 5. Le socle (6c)

- **La clé du gabarit** : quatre champs, `{{DEPUIS}}` lu illisible tant qu'il n'est pas substitué, défauts égaux à ceux du Relecteur, la phrase des clés recomptée : vérifiés par le banc et à la lecture.
- **`relecture poser`** : l'étape 0 lue dans son fichier (le skill porte `disable-model-invocation`), après `fusionner` et `sujet` ; cohérent.
- **Le gate `settings-json`** : refus seulement avec la clé, trois formes (l'outil exact de tout serveur, `mcp__claude-code-remote`, son joker), la ligne de l'écart, `relecture: null` et un contrat illisible qui la nomme comptés présents ; lit l'arbre de travail comme le gate `tickets` (`A-97`). Je n'ai pas trouvé de forme qui passe.
- **L'ADR** : sept points, le plafond selon `A-89`, les trois gardes ; remplace l'ADR « CODEOWNERS », amende l'ADR de la chaîne.
- **Une pose neuve** (le jouet de l'essai) donne un état cohérent : la PR de pose a une base sans la clé, donc en régime 7 ; les PR suivantes, en 8. **Une repose** suit `architecte` § 8, dont le point 3 ne nomme pas toutes les pièces que la note 8.0.0 nomme (la quatrième ADR et son identifiant dans les documents reposés, les scripts de `relecture` et du socle) : constat 13. `tickets poser` pose seul `issue-tracker.md` du régime 8 ; seule la note dit de ne pas le faire (`A-196` point 4) : constat 15.

## 6. L'essai réel (ticket 82, 24 cas)

Jouable par l'architecte, mais il lui manque quatre choses : l'accord du produit sur les fichiers sensibles que l'essai touche (la repose de la copie, `architecte` § 8 point 1 ; les tickets des cas 7, 17 et 20, dont la ligne `Sensibles:` porte un accord) n'est pas dans « Ce que le produit fait d'abord », et l'essai s'arrêterait là pour le demander ; la spec et les tickets de l'essai (qui les écrit, où) ne sont pas décrits ; le cas 12 n'attend ni « aucun Relecteur lancé » ni « `à archiver` sans archiver » (les deux gestes du régime 7 que 8.0.0 change) ; les cas 18, 21 et 22 n'attendent pas les gestes des constats 1 et 3. Le cas 12 « le jour de la fusion » suppose les réglages du produit faits ce jour-là. Retouche : `retouche-ticket-82.diff` (sur `claude/hopeful-lovelace-ouk6tz` à `a7913ba`).

## 7. Constats

| # | Gravité | Le fait | La preuve | La retouche |
| --- | --- | --- | --- | --- |
| 1 | à corriger | Un arbitrage (`Arbitrage — …`) ou une décision de plafond (`Décision de plafond — …`) ne sont dits à personne : ni la fille (le réveil de secours n'est armé qu'à une demande), ni, pour une PR de fille au plafond, le conducteur. La PR garde `à-reprendre` seule, hors de la file du Relecteur, jusqu'à ce que quelqu'un improvise. Et `chaine-de-production.md` § 5 étape 6 dit « pousser, et redemander la relecture au nouveau sommet » sans dire qu'un bloquant contesté attend son arbitrage : une demande faite avant repart en `à-reprendre`, avec la ligne « refusé » à la fille et au conducteur. | Essai E1 (`decider`, l'arbre de la PR) : E1a demande avant l'arbitrage → règle 4, `à-reprendre` ; E1b arbitrage « écarté », `à-reprendre` seule → `hors-file` ; E1c avec `à-relire` → tour 2 « après arbitrage, non compté » ; E2a décision de plafond, `à-reprendre` seule → `hors-file` ; E2b avec `à-relire` → tour 4. Textes : `chantier` § 6.5, `architecte` § 5, CDP § 5 étape 6. K1, K2, K3 survivent au sommet ; K12 y est introuvable (la phrase manque). | CDP étape 6 : le conducteur « le lui écrit » ; « Un bloquant contesté attend son arbitrage » (une fois l'arbitrage écrit, au même sommet si rien n'est poussé, jamais avant) ; au plafond, la décision lui est écrite, puis il redemande. `chantier` « Arbitrer » et « Recevoir un plafond » : la ligne à la fille. `architecte` § 5 : la ligne au conducteur. |
| 2 | à corriger (question 1) | Le délai du réveil de secours n'est écrit nulle part : le `send_later` à 90 minutes de 7.39.0 est retiré sans valeur neuve. Avec « le réarmer une fois », le cas « `à-relire` depuis plus de trois heures » ne se voit que si le délai dépasse 90 minutes ; à 90, le second réveil tombe à trois heures juste. | CDP § 5 étape 7 ; `A-86` ne fixe aucun délai ; ticket 80 décision 4. K4 survit au sommet. | « un `send_later` à 120 minutes (le second réveil, à quatre heures, voit le cas des trois heures), à chaque demande de relecture et à chaque contestation ». |
| 3 | à corriger | La règle « PR ouvertes de son sujet sans aucune des quatre étiquettes » prend les brouillons (une fille qui code ; une fille arrêtée avant sa demande, « send_message absent » ou skill absent) et les PR en régime 7 d'un chantier qui change de régime ticket par ticket (un ticket `Label: contre-revue` livré sans étiquette). Fille finie ou muette, le conducteur y pose `À relire — … — Session: —` : le Relecteur relit un brouillon inachevé (il lit les PR `state=open` sans regarder `draft`), ou rien ne bouge sur une PR en 7 que le capitaine attend `à-fusionner`. | `chantier` § 6.5 ; `relecteur.mjs`, `pulls?state=open` sans filtre de brouillon ; `A-99` (« un chantier ouvert change de régime ticket par ticket »). | « hors brouillon (une fille qui code, ou arrêtée avant sa demande) et en régime 8 (ouvertes après `relecture.depuis` de leur base ; une PR en régime 7 sans étiquette attend sa contre-revue) ». K7. |
| 4 | à corriger | Sans programme, personne ne relève la vie du Relecteur : le contrôle de vie du conducteur (§ 6.1) ne couvre que les capitaines, et le § 0.6 ne vérifie le Relecteur qu'au démarrage. La ligne d'une fille « `à-relire` depuis plus de trois heures sans distribution » (CDP étape 7) n'a aucun geste chez lui. | `chantier` § 0.6, § 6.1, § 6.5 ; `architecte` § 5 relève `Relecteurs:` (dans un programme seulement). | § 6.1 : « et, en régime 8, au Relecteur du dépôt (la ligne `Relecteur:` de la fiche ; la ligne d'une fille le fait relever aussitôt) ». K8. |
| 5 | à corriger | **Régime 7 changé par erreur** : `architecte` § 4 lance un Relecteur « dans un dépôt à chaîne » avec chaque capitaine, donc dans Anchorpost, le deuxième projet et le premier projet avant leur repose (un capitaine se relance avant chaque série d'ordres, `A-188`), contre `A-99` point 2 (le Relecteur se lance à la repose) : une session qui ne relit rien, à relever et à payer. `chantier` § 0.6 dit « (régime 8) » sans dire où le conducteur le lit. | Lecture ; E3 (b), `architecte` b2. K6 survit au sommet. | `architecte` § 4 : « Dans un dépôt dont `.claude/chaine.json` d'`origin/develop` porte la clé `relecture` (régime 8 ; avant la repose, aucun : § 8, point 2) » ; `chantier` § 0.6 : la clé sur `origin/develop`, sinon `Relecteur:` « absent ». K11. |
| 6 | à corriger | `avancement.mjs` range une PR renvoyée dont la relecture est redemandée (`fusion-bloquée` avec `à-relire`, l'état normal depuis `A-196` point 2) à la fois « À reprendre » et « En relecture » ; le conducteur relancerait une fille qui n'a rien à faire. | Essai E2 : les deux lignes nomment `SPEC_ALL_SOC-1.01` ; après la retouche, « En relecture » seule. K5 survit au sommet. | `aReprendre` : `à-reprendre`, ou `fusion-bloquée` **sans** `à-relire` (le réveil de secours fait de même) ; le commentaire d'en-tête ; un cas de banc (PR 6, `à-relire` décomposé). |
| 7 | à corriger | La garde perdue se retrouve « par `list_triggers`, sous ce nom » (`fusionner`) et l'architecte la supprime « sur « Garde de la veille du capitaine » » (`lancement.md`) : le nom est le même pour tous les capitaines du compte (plusieurs dépôts, plusieurs capitaines par file), et `list_triggers` les liste tous ; supprimer par le seul nom ôte la garde d'un capitaine vivant, dont la veille peut alors mourir sans que personne le voie. | Textes ; `list_triggers` liste les tâches du compte, chacune avec `persistent_session_id` (description de l'outil). Non joué : que ce champ porte la session d'un `send_later` ; vide, la retouche ne supprime rien, du côté sûr (une garde réveille une session archivée, jamais la garde d'un capitaine vivant n'est ôtée), et l'essai le voit à l'archivage de ses capitaines. | Le nom **et** la session (`persistent_session_id`), dans les deux textes. K9. |
| 8 | mineur | Des phrases du régime 8 sans « en régime 8 », que `regime-7.md` contredit : `chantier` § 3.2 (`Relecture: double` « exigée par le gate », faux en 7 ; le module sensible « par un ticket »), § 7.1 (la livraison posée « aussitôt » ; la livraison intermédiaire « il pose alors `à-relire` »), `sujet` « Livrer ». La règle de tête tranche, mais `A-196` a déjà fait dire « régime 8 » aux § 3 et § 6.5. | E3 (b), `chantier` b7, b8, b28, b29 ; `sujet` b6 à b8. | « En régime 8 » devant chacune ; `sujet` renvoie à `regime-7.md`, « Les sujets ». |
| 9 | mineur | La table des rôles de CDP (« ne fait jamais : poser `à-fusionner` ») et celle de `fusionner` (« ne fait jamais : remettre `à-fusionner` ») omettent la livraison de sujet, que le conducteur étiquette (`P-60`, `A-92`). | CDP § 1 et § 2.6 ; `chantier` § 7.1 ; `sujet` « Livrer ». | « (une livraison de sujet exceptée) » dans les deux. |
| 10 | mineur | `chantier` § 4 renvoie à « § 5, étape 6 » : le § 5 du skill (les vagues) n'a pas d'étapes ; c'est `chaine-de-production.md` § 5, étape 6. | Lecture. | Le nom du document. |
| 11 | mineur | Le coût et l'archivage des sessions de relecture des PR du conducteur (cadrage, documentation, `Phase: fini`) et de l'architecte, et le coût du Relecteur, ne sont relevés par personne : `chantier` § 6.6 ne parle que des PR des filles, `architecte` « Archiver » lie l'archivage à celui de l'auteur (que personne n'archive pour l'architecte), `architecte` § 2 ne nomme pas le Relecteur. | Lecture ; `A-87` (« l'auteur lui-même pour une PR du conducteur ou de l'architecte »), devenu caduc avec `P-62`. | `chantier` § 7.2 et § 7.3, `architecte` § 2 et « Archiver ». |
| 12 | mineur | Un réveil de secours encore armé réveille une fille que l'architecte vient d'archiver (comme la garde d'un capitaine, `A-187` point 3) ; « Archiver » ne dit pas de le supprimer. | `A-187` point 3 ; `fusionner` (« Une garde qui sonne une session archivée la réveille »). | `architecte` « Archiver » : supprimer d'abord ses réveils en attente (`list_triggers`, `persistent_session_id`, `delete_trigger`). K10. |
| 13 | mineur | `architecte` § 8 point 3 ne nomme pas toutes les pièces que la note 8.0.0 nomme : la quatrième ADR et son identifiant dans les documents reposés (ils portent le placeholder `ADR_RELECTURE`), les scripts de `relecture` et du socle. | Note 8.0.0, « Ce qu'un projet fait pour en profiter » ; `socle` étape 2.8. | Les pièces nommées au point 3. |
| 14 | mineur (ticket de suite) | Le mineur 11 de la PR 150 se retouche par « un arrêt « posé le » à l'heure notée est le sien » : l'heure notée avant `--arreter` (`date +%FT%T`) et celle que `boucle.sh` écrit peuvent différer d'une seconde ou plus (deux appels de l'outil Bash) ; une comparaison exacte laisse le trou d'origine. | `boucle.sh`, `arreter_boucle` : `date +%FT%T > "$ARRET"` ; le banc fige la phrase exacte. | Ticket de suite : noter l'heure dans la même commande, et lire « à la seconde qui suit » ; ou lire l'heure du fichier après `--arreter`. |
| 15 | mineur (ticket de suite) | `tickets poser` pose `issue-tracker.md` (régime 8) sans regarder la clé ; seule la note 8.0.0 dit qu'il ne se repose qu'avec elle (`A-196` point 4), et une session ne lit pas la note. | `tickets/SKILL.md`, la table des fichiers posés. | Ticket de suite : une phrase dans `tickets` (et le refus mécanique du lot 7). |
| 16 | à corriger | L'essai réel : l'accord du produit sur les fichiers sensibles absent de « Ce que le produit fait d'abord » ; ni spec ni tickets d'essai ; les cas 12, 18, 21 et 22 n'attendent pas les gestes des constats 1, 3 et 5. | § 6 ci-dessus. | `retouche-ticket-82.diff`. |

## 8. Questions

1. **Le délai du réveil de secours** (constat 2). `A-86` ne le fixe pas, et 7.39.0 disait 90 minutes. Recommandation : **120 minutes**, la valeur de `relecture.delai` : le second réveil, à quatre heures, voit le cas des trois heures, et deux réveils par demande coûtent peu. Le patch porte cette valeur.
2. **Le régime d'une PR pour le conducteur** (constats 3, 5). Le ticket 81 (décision 3) ne donne pas de commande ; les retouches écrivent la règle (la clé de la base, `created_at` contre `depuis`), qui se lit à la main. Recommandation : ainsi pour 8.0.0 ; un ticket de suite exposera `regime_de_la_pr` (`github.sh`) en commande si un conducteur s'y trompe à l'essai (cas 12, 13).

## 9. Les retouches et leurs preuves

- **`retouches-tour-1.patch`** sur `47a7489` : sha256 `748dbdd7a03bd951b6ae10516074c2703599b64f20d4422d8fc507fe5362a731`, 12 fichiers, +60 −37, arbre `87b2157626c4f108919fcf4f4c463c61b5121304` ; version inchangée (8.0.0), une ligne de note sous la 8.0.0. Fichiers : `chaine-de-production.md`, `chantier`, `architecte`, `lancement.md`, `fusionner`, `sujet`, `avancement-regles.mjs`, `avancement.mjs`, `NOTES-DE-VERSION.md`, et trois bancs (`bascule`, `veille-du-capitaine`, `avancement`).
- **Bancs** (`bancs.txt`) : les bancs du patch posés seuls sur `47a7489`, **8 rouges** (`bascule` 6 sur 9, `veille-du-capitaine` 1 sur 4, `avancement` 1 sur 9) ; après : `bascule` 9/9, `depot` 69/69, `veille-du-capitaine` 4/4, `avancement` 9/9, `settings-json` 24/24 (115 sur 115, aucun test ajouté).
- **Mes mutations** (`mutations/mutations-contre.mjs`) : K1 à K6, au sommet, **six vertes** (elles survivent) ; K7 à K12, au sommet, introuvables (le texte qu'elles retirent manque : c'est le trou) ; après les retouches, **12 rouges sur 12**.
- **Les 68 de l'annexe**, après les retouches : 66 rouges sur 66 jouées ; V5 et A3 introuvables (leur repère est retouché), récrites en V5r et A3r (`mutations/mutations-annexe-recrites.mjs`), **2 rouges sur 2**.
- **La suite entière** sur `47a7489` + le patch (arbre `87b21576…`) : **1 396 sur 1 396**, aucun sauté, 935 s, lancée à 09 h 16 UTC sous une charge de 1,77, après douze minutes d'attente (`suite.txt`). Le total est celui du sommet : les retouches ajoutent des assertions et un cas de banc, aucun test.
- **`retouche-ticket-82.diff`** (sur `a7913ba`) : sha256 `1080b3b113000f97dbcec7516c493221e948baa7ddde49c03fb6c66b6086b39d`, 7 lignes changées.

Pour le second tour : le delta est `retouches-tour-1.patch` ; les mutations K1 à K12, V5r et A3r se rejouent sur le sommet suivant.

## 10. Temps

De 08 h 33 à 09 h 35 UTC, environ une heure : arbre et rouges, 10 min ; lecture des tickets, de la spec et des cinq skills joués, 30 min ; retouches, bancs et mutations, 10 min ; la suite entière, 16 min après 12 min d'attente de la charge.

## Second tour (sommet `45d72a635f5953dc37f2e1c16941a758e6937e52`)

Delta relu : `47a7489..45d72a6`, un commit, parent direct `47a7489`. Son arbre, `87b2157626c4f108919fcf4f4c463c61b5121304`, est celui de `retouches-tour-1.patch` ; le diff du commit est, octet pour octet, ce patch. Décisions prises entre les tours : `A-198` (le réveil de secours à 120 minutes ; le régime lu à la main par le conducteur ; les mineurs 14 et 15 aux tickets de suite ; l'accord de l'essai demandé au moment de ses cas).

**Proposition : non conforme au sommet `45d72a635f5953dc37f2e1c16941a758e6937e52`**, pour un seul constat, N0 : un contrôle exigé est rouge. Il ne vient pas du delta : il est là depuis `47a7489`, et le premier tour ne l'a pas vu, faute d'avoir lu les contrôles. Les constats 1 à 13 sont fermés. Les retouches n'ouvrent que trois mineurs (N1 à N3), qui vont aux tickets de suite.

### Les constats 1 à 13 au sommet

Fermés tous les treize, chacun par le texte que le premier tour proposait, et que tient un banc : K1 à K12 rougissent. Les huit bancs rouges avant les retouches (`bancs.txt`) sont verts.

### Les retouches et le régime 7

`second-tour/e4-phrases-delta.txt` (essai E4) liste les phrases du delta : 27 retirées, 29 neuves. Les phrases neuves qui ne disent pas le régime sont de trois sortes :
- elles sont dans un paragraphe qui dit « régime 8 » en tête : l'arbitrage, le plafond, la règle sans étiquette (§ 6.5 de `chantier`, § 5 de `architecte`) ;
- elles ne trouvent rien à faire en régime 7 : le coût des sessions de relecture et du Relecteur ;
- elles changent un geste dans les deux régimes, par décision (`A-198`, constats 7 et 12) : une garde se retrouve par son nom et sa session, et l'architecte supprime les réveils en attente d'une session avant de l'archiver.

Le régime 7 sous 8.0.0 tient donc, phrase par phrase : il reste celui de 7.39.0, aux décisions près, désormais sans geste neuf par erreur.

### La garde retrouvée autrement que par son nom

`list_triggers`, lu sur le compte (lecture seule), montre que les rappels vivants de `send_later` portent `persistent_session_id`, la session qu'ils réveillent. Les rappels éteints parce que leur session a disparu ne le portent plus. Le filtre du constat 7 trouve donc la garde d'un capitaine vivant, et elle seule. Aucun texte ne supprime plus une garde sur son seul nom : `fusionner` « Réveil de garde », `lancement.md` « Archiver un capitaine », `architecte` « Archiver ».

### Les mutations

- **Au sommet** : K1 à K12, 12 rouges sur 12 ; V5r et A3r, 2 rouges sur 2.
- **K13 à K16**, quatre mutations neuves sur le seul delta (`second-tour/mutations-second-tour.mjs`) : K13, K14 et K15 sont rouges. K16 est une sonde, verte : elle récrit la raison entre parenthèses de l'étape 6, que rien ne fige (N2).
- Détail : `second-tour/mutations-45d72a6.txt`.

### Les contrôles GitHub au sommet (lecture seule, 2026-11-22 à 09 h 55 UTC)

`CodeQL` est **en échec**, et c'est un contrôle exigé sur `main` (règle « required_status_checks » : `CodeQL`, `bancs`). `bancs` était en cours, `Analyze (actions)` et `Analyze (javascript-typescript)` réussis. Le même échec se lit au sommet `47a7489`. La PR est `blocked`.

### Constats du second tour

| # | Gravité | Le fait | La preuve | La retouche |
| --- | --- | --- | --- | --- |
| N0 | bloquant (contrôle exigé rouge) | CodeQL relève une alerte haute, « Incomplete string escaping or encoding », dans `settings-json.test.mjs`, ligne 174 : `entree.replace(/[*]/g, '\\*')` n'échappe pas l'antislash. La ligne vient du lot 6 (`47a7489`), pas du delta. Tant que l'alerte reste, la PR ne peut pas entrer. | Annotation du contrôle `CodeQL` au sommet `45d72a6` ; même échec au sommet `47a7489` ; aucun échec sur `main` (`97d17e3`) ; la règle de `main` exige `CodeQL`. | `second-tour/retouches-tour-2.patch`, 1 fichier, +3 −1. Le motif est échappé par l'échappement complet que le code du gate emploie déjà (`settings-json-regles.mjs`), où CodeQL ne relève rien sur `main`. |
| N1 | mineur (ticket de suite) | Le delta fait dire à `architecte` § 4 et à `chantier` § 0.6 qu'un Relecteur ne se lance qu'avec la clé. Deux textes hors du delta disent encore « l'architecte le lance en même temps que le capitaine », sans condition : `lancement.md` (« Le Relecteur d'un dépôt ») et `relecteur/SKILL.md` (ligne 20). | Lecture. | Ticket de suite : la même condition (la clé sur `origin/develop`, ou la repose, `architecte` § 8, point 2) dans les deux textes. |
| N2 | mineur (ticket de suite) | Étape 6 : « jamais avant (le Relecteur remettrait `à-reprendre`) ». La raison ne vaut qu'au même sommet. À un sommet neuf, une demande faite avant l'arbitrage reçoit un tour compté, qui peut relever de nouveau le constat contesté. La règle tient ; la raison peut faire croire qu'un push suffit. | K16 vert ; essai E1 (règle 6 sur un sommet neuf). | Ticket de suite : « (au même sommet, le Relecteur remettrait `à-reprendre` ; à un sommet neuf, un tour compté relèverait le constat contesté) », et un banc. |
| N3 | mineur (ticket de suite) | `list_triggers` rend 20 entrées par défaut, avec une suite paginée, et les tâches éteintes en font partie. Aucun des trois textes qui y cherchent une garde ou un réveil ne dit de lire `enabled: true` et toutes les pages. | La lecture de `list_triggers` (`has_more`, `next_cursor`). | Ticket de suite : « `list_triggers` (`enabled: true`, toutes les pages) » dans les trois textes. |

Hors de la PR, pour l'architecte : le ticket 82, sur la branche de documentation, garde « son accord, une fois, sur la liste des fichiers sensibles que l'essai touche » dans « Ce que le produit fait d'abord ». Or `A-198` point 4 fait demander cet accord au moment des cas, une question à la fois. Le ticket est à remettre d'accord avec la décision.

### Preuves de `retouches-tour-2.patch`

- Sur `45d72a6` : sha256 `8bb07de553e4259a3221f7ad1f60ece30e879ab676faddb4ac79e77fa9236486`, arbre `0875c036e77408658ff370101d67aa3a88468646`, version inchangée (8.0.0).
- `settings-json.test.mjs` : 24 sur 24.
- Les mutations du gate (S1 à S6, R8, R9) : 8 rouges sur 8 (`second-tour/preuves-tour-2.txt`).
- Le patch ne change qu'un banc : la suite n'est pas rejouée, comme le tour le demande. CodeQL ne se joue pas ici : l'échappement retenu est celui que CodeQL accepte déjà dans le code du gate.

Temps du second tour : de 09 h 50 à 09 h 58 UTC environ.

## Troisième tour (sommet `3dcb46732557c87d3e163bb830867afeb83391c1`)

Delta relu : `45d72a6..3dcb467`, un commit (`test(socle): l'antislash échappé dans le banc de settings-json (plugin 8.0.0)`), parent direct `45d72a6`. Son arbre, `0875c036e77408658ff370101d67aa3a88468646`, est celui de `second-tour/retouches-tour-2.patch`, et son diff est ce patch, octet pour octet. Le delta tient en une ligne de banc : le motif de l'entrée est échappé en entier, antislash compris, avant d'entrer dans la `RegExp`, par l'échappement que le gate emploie déjà. Aucun texte, aucun code de la chaîne ne change.

**Proposition : conforme au sommet `3dcb46732557c87d3e163bb830867afeb83391c1`.** N0 est fermé. Il n'y a aucun constat neuf.

- **Bancs et mutations au sommet** (`troisieme-tour/mutations-3dcb467.txt`) : `settings-json.test.mjs` 24 sur 24. S1 à S6, R8 et R9 sont rouges, 8 sur 8. K16, la sonde du mineur N2, reste verte, comme attendu : sa retouche va à la suite.
- **Contrôles GitHub** (`troisieme-tour/controles-3dcb467.txt`, lecture seule, de 10 h 12 à 10 h 26 UTC) : `CodeQL` success, « No new alerts in code changed by this pull request », aucune annotation ; `bancs` success (10 h 11 → 10 h 25) ; `Analyze (actions)` success ; `Analyze (javascript-typescript)` success. Le premier relevé, à 10 h 12, lisait `CodeQL` neutre, avant la fin de l'analyse JavaScript ; il est passé à success dès qu'elle a fini. La PR est `clean`, hors brouillon, sans étiquette.

### Les mineurs laissés à la suite, sur les trois tours

| Tour | # | Le mineur | Fichier |
| --- | --- | --- | --- |
| 1 | 14 | L'arrêt « posé le » comparé à l'heure notée à la seconde exacte, alors que l'heure notée et l'heure écrite peuvent différer d'une seconde (`A-198` point 3) | `skills/chaine/fusionner/SKILL.md` (« Réveil de garde », point 3), `scripts/veille-du-capitaine.test.mjs` |
| 1 | 15 | `tickets poser` pose seul `issue-tracker.md` du régime 8, sans regarder la clé (`A-198` point 3) | `skills/chaine/tickets/SKILL.md` |
| 2 | N1 | Le Relecteur lancé « en même temps que le capitaine », sans la condition de la clé | `skills/chaine/architecte/references/lancement.md` (« Le Relecteur d'un dépôt »), `skills/chaine/relecteur/SKILL.md` (ligne 20) |
| 2 | N2 | La raison de « jamais avant » ne vaut qu'au même sommet, et rien ne la fige (K16) | `skills/chaine/socle-chaine-de-production/references/docs-agents/chaine-de-production.md` (§ 5, étape 6), `scripts/bascule.test.mjs` |
| 2 | N3 | `list_triggers` lu sans `enabled: true` ni toutes ses pages, là où l'on cherche une garde ou un réveil | `skills/chaine/fusionner/SKILL.md`, `skills/chaine/architecte/references/lancement.md`, `skills/chaine/architecte/SKILL.md` (« Archiver ») |

Hors de la PR (documentation) : le ticket 82 est à remettre d'accord avec `A-198` point 4, qui fait demander l'accord sur les fichiers sensibles au moment des cas de l'essai.

Temps du troisième tour : de 10 h 12 à 10 h 27 UTC, dont 13 minutes d'attente des contrôles.

- 2026-11-29 — Les fichiers `retouches-tour-1.patch`, `../lot-6.patch` ont été récrits par le ticket 124 (noms, identifiants de session et valeurs privées retirés) : l'empreinte citée ici est celle d'avant la réécriture ; un correctif récrit n'est plus applicable tel quel, il reste une preuve à lire.
