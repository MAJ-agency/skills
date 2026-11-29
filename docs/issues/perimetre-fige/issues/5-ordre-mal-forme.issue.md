# Un ordre de fusion mal formé est renvoyé avec sa vraie cause, hors du plafond (9.1.0 attendue, A-14)

Status: ready-for-agent
Type: task
Modèle: sonnet — des phrases à ajouter dans deux blocs d'un seul fichier de skill, sans script ; le modèle du capitaine que joue le banc (`lireFil`, `decider`) gagne un cas ; les décisions sont prises ci-dessous.
Blocked by: —
Dépendances: — (aucune dépendance nouvelle)
Fichiers chauds: `skills/chaine/architecte/references/lancement.md`, `scripts/depot.test.mjs`, `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`

Programme : [`../../../programmes/perimetre-fige.programme.md`](../../../programmes/perimetre-fige.programme.md) (`P-4`, `P-6`, `A-20`, journal du 2026-11-28 à 05 h 11). Spec : [`../perimetre-fige.spec.md`](../perimetre-fige.spec.md) (`A-14`). Ticket de suivi, après la fin du programme. Il part de `main` (plugin 9.0.1).

## Le besoin

Le dépôt `skills` n'a pas la chaîne. Son capitaine suit la « Procédure d'un dépôt sans la chaîne » de `lancement.md`, recopiée dans son prompt. Un ordre y est un commentaire dont le corps est exactement `à-fusionner au sommet <sha>`, seul ou suivi du pied de page automatique.

Sur la PR #175, la session du ticket 3 a écrit deux fois l'ordre suivi d'un paragraphe de compte rendu. Ce n'était pas un ordre. Le capitaine n'a trouvé « aucun ordre » et a renvoyé avec le motif « le sommet a bougé après le label ». Ce motif était trompeur. Chaque renvoi a compté dans le plafond de trois. La PR y est arrivée sans défaut de contenu (`P-4` : fermée, rouverte en #188).

Décision du produit, `P-6` (2026-11-29) : « Une erreur de forme de l'ordre de fusion ne fait plus avancer une PR vers le plafond, et le capitaine en dit la vraie cause ».

**Quand le ticket est fait :**

1. La procédure du capitaine sans la chaîne renvoie un ordre mal formé avec un motif propre, qui dit la cause et le geste attendu (décisions 1 et 3).
2. Ce renvoi ne compte pas dans le plafond de trois. Cinq renvois « ordre mal formé » ou plus sur la PR : elle est signalée au produit une fois, jamais fusionnée (décision 2).
3. « Aucun ordre » et « ordre bien formé, sha différent de la tête » gardent le motif « le sommet a bougé après le label » (décision 3).
4. Le prompt d'une session de ticket hors chantier dit que l'ordre ne porte que sa ligne et que le compte rendu va dans un commentaire séparé, écrit avant (décision 4).
5. `scripts/depot.test.mjs` exige ces textes et joue ces cas sur des fils de commentaires d'exemple, dont le cas de la #175. Aucune assertion n'est retirée ni assouplie.
6. Le plugin monte la mineure suivante de `main` à la livraison (`A-14`) : 9.1.0 si aucune autre PR n'est fusionnée avant. Avec sa note.

## Où

Tout est lu dans le dépôt le 2026-11-29, sur la branche `claude/clever-babbage-p00ozi`, partie de `main` (plugin 9.0.1). Les lignes de `lancement.md` dépassent souvent mille caractères : chaque citation donne le passage à chercher dans la ligne.

- **`skills/chaine/architecte/references/lancement.md`**, § « Le capitaine d'un dépôt » (l. 41) :
  - l. 56, « **Procédure d'un dépôt sans la chaîne** (celui de `skills`), à copier entière à la place du bloc entre chevrons » : **inchangé** ;
  - l. 59, le bloc `text` qui commence par « Procédure : fusionne les PR ouvertes vers la branche par défaut qui portent `à-fusionner`, et celles-là seules ». Trois passages :
    - « Le label se lie à un sommet par un commentaire de la PR dont le corps, blancs de bord retirés, est exactement `à-fusionner au sommet <sha>` » … « un commentaire qui y ajoute ou y change quoi que ce soit, ou qui abrège le sha, n'en est pas un. » : la définition de l'ordre, **inchangée** ;
    - « Trois de tes renvois ou plus sur la PR : elle est au plafond, tu ne la fusionnes pas, tu la signales au produit une seule fois dans ton compte rendu et tu n'y touches plus. » : **inchangé** ; une phrase s'ajoute juste après (décision 2) ;
    - « L'ordre est le dernier commentaire `à-fusionner au sommet <sha>` qui suit ton dernier renvoi ; P est son sha. Sans ordre, tu renvoies avec le commentaire `à-fusionner retiré par le capitaine : le sommet a bougé après le label : relire le delta, puis reposer le label et le commentaire`. Si P n'est pas le `head.sha` que tu viens de lire, tu renvoies avec ce même commentaire « le sommet a bougé », sans exception. » : ces trois phrases restent ; une phrase s'insère entre la première et la deuxième (décision 1) ;
  - l. 62, « **Limite** (dépôt sans la chaîne) » : **inchangé** ;
  - l. 125, « **Archiver un capitaine** » : **inchangé** ; la note de version y renvoie (décision 5) ;
  - § « La session d'un ticket hors chantier » (l. 82), bloc `text`, l. 95 : « Dans un dépôt sans .claude/chaine.json et sans `Label: contre-revue`, livrer, c'est écrire sur la PR, après ton dernier push, le commentaire `à-fusionner au sommet <sha>` (le sha complet de ce push, `git rev-parse HEAD`, égal au `head.sha` de la PR), puis poser `à-fusionner` ; avec `Label: contre-revue`, ni l'un ni l'autre. » : une phrase s'ajoute juste après (décision 4).
- **`.claude-plugin/plugin.json`**, l. 3 : `"version": "9.0.1"`.
- **`NOTES-DE-VERSION.md`**, l. 5 : la note la plus récente est `## 9.0.1 — 2026-11-29`.

**Qui recopie ces passages.** `grep -rn "le sommet a bougé après le label" scripts skills` rend deux lignes : `lancement.md` l. 59 et `scripts/depot.test.mjs` l. 640. Le bloc « Procédure : » n'est recopié dans aucun autre fichier de `skills/` ni de `scripts/`. Il l'est dans le ticket 46 de « gouverner nos boucles » (`docs/issues/gouverner-nos-boucles/issues/46-le-capitaine-sans-chaine-lie-le-label-au-sommet-par-un-commentaire.issue.md`, l. 127 et 321) : c'est un ticket fait, une trace, **inchangé**. `architecte/SKILL.md` l. 12, 78, 108 et 110 et `architecte/references/CONTENU.md` l. 5 nomment le commentaire `à-fusionner au sommet <sha>` ou le régime d'un dépôt sans la chaîne sans recopier la procédure : **inchangés** (décision 6).

**Le banc : `scripts/depot.test.mjs`.** Il lit le bloc « Procédure : » par `PROCEDURE_SANS_CHAINE()` (l. 653), en tire les formes par `formesDuCapitaine` (l. 656) et `formesLues` (l. 664), et joue un modèle du capitaine : `lireFil` (l. 679) lit le fil, `decider` (l. 700) rend `fusion`, `sommet-bouge`, `plafond` ou `renvoi-edite`. Six tests touchent ce que le ticket change :

- « les textes de fusion disent qu'un message à un capitaine n'est jamais un ordre, et le prompt du capitaine d'un dépôt sans la chaîne relit sa file » (l. 602) : liste de phrases exigées dans la procédure (l. 615 à 641), dont « Trois de tes renvois ou plus sur la PR : elle est au plafond, tu ne la fusionnes pas », « L'ordre est le dernier commentaire `à-fusionner au sommet <sha>` qui suit ton dernier renvoi », « Si P n'est pas le `head.sha` que tu viens de lire » et le motif « le sommet a bougé » entier. Elles restent toutes vraies.
- « le commentaire au sommet : le dernier de la forme fait foi, sha complet, d'un compte de confiance, jamais édité » (l. 718) : la boucle des formes voisines (l. 733 à 746) exige `sommet-bouge` pour onze voisins. Huit contiennent `à-fusionner au sommet ` : sha abrégé, sha en majuscules, `… merci`, `> …` (l. 737), la ligne entre accents graves (l. 738), le sha entre accents graves, `…\nsuite`, sha de 41 caractères. Trois ne la contiennent pas : double espace, `À-…`, `a-…`.
- « le plafond : les renvois du capitaine se comptent dans le fil, un renvoi délie l'ordre qui le précède » (l. 749).
- « le capitaine d'un dépôt sans la chaîne n'a ni `gh` ni timeline, et le commentaire au sommet n'est le geste que du dépôt sans la chaîne » (l. 769) : il lit le prompt de la session d'un ticket (l. 782 à 786) et exige « puis poser `à-fusionner` ; avec `Label: contre-revue`, ni l'un ni l'autre. » d'un seul tenant. Aux l. 774 à 779, il refuse `à-fusionner au sommet <sha>` entre accents graves sur une ligne qui ne commence pas par « Procédure : » et ne dit ni « sans la chaîne » ni « sans .claude/chaine.json » : la l. 95 dit « sans .claude/chaine.json », elle reste admise.
- « le pied de page des sessions cloud : l'ordre qui le porte vaut, un pied altéré ne vaut pas, le renvoi n'est pas touché » (l. 804) : la boucle des pieds altérés (l. 812 à 833) exige `sommet-bouge` pour dix-neuf entrées. Dix-sept contiennent `à-fusionner au sommet `, dont `> …` (l. 826) et `relu, puis :\n…` (l. 828). Deux non : le sha abrégé seul suivi du pied, et le pied seul.
- « la procédure du capitaine sans la chaîne renvoie une PR en retard, sans update_pull_request_branch ni garde get_commit » (l. 1384) : exige `/ce renvoi compte dans le plafond de trois/` et `/Trois de tes renvois/`. Ils restent.

Le test « verdict de contre-relecture : les deux lignes, le renvoi du capitaine, le cas de l'incident » (l. 1614) passe par `decider21` (l. 1604), qui appelle `decider` et rend `renvoyée` pour `sommet-bouge`. Aucun commentaire de ses fils ne contient `à-fusionner au sommet ` sans être un ordre exact : il reste vert.

## Décisions

1. **Le renvoi « ordre mal formé ».** Dans le bloc « Procédure : », entre « L'ordre est le dernier commentaire `à-fusionner au sommet <sha>` qui suit ton dernier renvoi ; P est son sha. » et « Sans ordre, tu renvoies », s'insère cette phrase : « Si, parmi les commentaires qui suivent ton dernier renvoi, dont `author_association` est `OWNER`, `MEMBER` ou `COLLABORATOR`, non édités et qui ne sont pas un de tes renvois, le dernier dont le corps contient `à-fusionner au sommet ` n'a pas la forme exacte d'un ordre, l'ordre est mal formé : tu renvoies avec le commentaire `à-fusionner retiré par le capitaine : ordre mal formé : le commentaire d'ordre doit être la seule ligne « à-fusionner au sommet <sha> », sha complet (pied de page automatique toléré), sans autre texte ; écrire tout compte rendu dans un commentaire séparé, puis reposer l'ordre et le label`, label retiré dans le même geste ; ce renvoi ne compte pas dans le plafond de trois. » Raison : la cause réelle se lit, et la session sait quoi faire. La ligne d'ordre est entre guillemets « » dans le motif, sans accents graves : le motif est déjà un passage entre accents graves, et un second passage dedans le couperait.
2. **Hors du plafond, avec un garde-fou.** Juste après « Trois de tes renvois ou plus sur la PR : elle est au plafond, tu ne la fusionnes pas, tu la signales au produit une seule fois dans ton compte rendu et tu n'y touches plus. », s'ajoute : « Un renvoi « ordre mal formé » (son corps commence exactement par `à-fusionner retiré par le capitaine : ordre mal formé : `) ne compte pas parmi ces trois ; cinq de ces renvois ou plus sur la PR : tu ne la fusionnes pas, tu la signales au produit une seule fois dans ton compte rendu et tu n'y touches plus. » Le plafond compte les autres renvois seulement. Un renvoi « ordre mal formé » délie l'ordre qui le précède, comme tout renvoi. Raison : le plafond protège contre une PR qui ne converge pas, pas contre une faute de frappe ; deux renvois « ordre mal formé » de suite sur le même sommet ne bouclent pas, puisque la session corrige un commentaire, pas le code. Le garde-fou de cinq évite une boucle infinie.
3. **Ce qui est un ordre mal formé, et ce qui ne l'est pas (`A-20`).** Est un ordre mal formé un commentaire d'un compte `OWNER`, `MEMBER` ou `COLLABORATOR`, non édité, qui n'est pas un renvoi du capitaine, dont le corps **contient** la chaîne `à-fusionner au sommet ` sans être un ordre de la forme exacte. Cela couvre l'ordre entre accents graves, un texte avant la ligne, une citation `> …` et un paragraphe après la ligne. Raison (`A-20`) : `P-6` veut qu'aucune erreur de forme n'avance une PR vers le plafond ; une fausse alerte (un commentaire qui cite l'ordre) ne coûte qu'un renvoi qui ne compte pas. Les deux autres cas ne changent pas. Aucun commentaire qui contient `à-fusionner au sommet ` : le motif « le sommet a bougé après le label ». Ordre bien formé dont le sha n'est pas la tête : le même motif. Les phrases « Sans ordre, tu renvoies … » et « Si P n'est pas le `head.sha` … » restent mot pour mot. Une chaîne voisine qui ne contient pas `à-fusionner au sommet ` (double espace, `À-…`, `a-…`) n'est pas un ordre mal formé : c'est « aucun ordre ».
4. **Le prompt d'une session de ticket hors chantier.** Après « puis poser `à-fusionner` ; avec `Label: contre-revue`, ni l'un ni l'autre. » (l. 95), s'ajoute : « Le commentaire d'ordre ne porte que la ligne d'ordre (le pied de page automatique d'une session cloud est toléré) ; tout compte rendu va dans un commentaire séparé, écrit avant l'ordre. » Raison : la #175 vient d'une session qui a enrichi l'ordre ; le prompt le dit avant que le capitaine ait à le renvoyer.
5. **Version : la mineure suivante de `main` (`A-14`), 9.1.0 attendue.** Le ticket change une règle du capitaine sans rien casser chez un projet : mineure, comme `A-19`. La session lit la version de `.claude-plugin/plugin.json` sur `origin/main` juste avant de livrer. Une autre valeur que 9.1.0 se note sous `## Comments`. La note de version :
   - « Ce qui change » : le capitaine d'un dépôt sans la chaîne renvoie un ordre mal formé avec le motif « ordre mal formé », hors du plafond de trois, et signale la PR au produit au cinquième ; « aucun ordre » et « sha différent de la tête » gardent « le sommet a bougé » ; le prompt d'une session de ticket hors chantier dit la forme seule de l'ordre ; les tests de `scripts/depot.test.mjs` qui le tiennent.
   - « Ce qu'un projet fait pour en profiter » : rien dans un dépôt à la chaîne. Dans un dépôt sans la chaîne, un capitaine déjà lancé garde la procédure de son prompt. Pour en profiter, l'architecte supprime ses réveils (`list_triggers`, puis `delete_trigger` sur ceux dont `persistent_session_id` est la session de ce capitaine), puis `archive_session`, puis lance un capitaine neuf par le prompt de `lancement.md`, procédure nouvelle entière.
6. **Pas d'autre fichier de skill.** Seul `lancement.md` change dans `skills/`. Si la session trouve un autre texte de `skills/` ou de `scripts/` qui recopie la phrase « L'ordre est le dernier commentaire … » ou le motif « le sommet a bougé » (`grep -rn "le sommet a bougé après le label" scripts skills`), elle le met à jour de même et le note sous `## Comments`.
7. **Le banc.** Dans `scripts/depot.test.mjs` :
   - `formesDuCapitaine` lit aussi dans la procédure le début du renvoi « ordre mal formé » (`à-fusionner retiré par le capitaine : ordre mal formé : `) ; `formesLues` échoue s'il manque.
   - `lireFil` compte à part les renvois « ordre mal formé » (hors des `renvois`) et retient si le dernier commentaire qui contient `à-fusionner au sommet ` depuis le dernier renvoi, hors renvois, est un ordre exact ou non. `decider` rend, dans cet ordre : `renvoi-edite` ; `plafond` (trois renvois hors « ordre mal formé ») ; `mal-forme-au-produit` (cinq « ordre mal formé ») ; `ordre-mal-forme` ; puis `sommet-bouge` ou `fusion` comme aujourd'hui.
   - Dans le test de la l. 749 et ceux qui s'en servent, `malForme` se définit par le renvoi du capitaine : `const malForme = renvoi("ordre mal formé : le commentaire d'ordre doit être la seule ligne")`, `renvoi` étant celui du test (`dit(\`${formes.renvoi}${motif}\`)`). Un ordre mal formé écrit par une session se note `dit(\`à-fusionner au sommet ${A}\nsuite\`)`.
   - Test de la l. 602 : la liste gagne la phrase de la décision 1 (jusqu'à « ce renvoi ne compte pas dans le plafond de trois ») et celle de la décision 2.
   - Test de la l. 718 : la boucle des voisins se scinde. Les huit qui contiennent `à-fusionner au sommet ` exigent `ordre-mal-forme` ; les trois autres gardent `sommet-bouge`. Deux assertions de plus (décision 8) : un ordre exact puis un ordre mal formé (`[ordre(A), dit(\`à-fusionner au sommet ${A}\nsuite\`)]`, tête A) rend `ordre-mal-forme` ; un ordre mal formé puis un ordre exact rend `fusion`.
   - Test de la l. 749 : quatre assertions de plus. `[renvoi("a"), renvoi("b"), malForme, malForme, ordre(A)]`, tête A : `fusion` (deux renvois comptés seulement). Cinq `malForme` puis `ordre(A)` : `mal-forme-au-produit`. `[ordre(A), malForme]` : `sommet-bouge` (un renvoi « ordre mal formé » délie l'ordre qui le précède). La suite de la #175 rejouée, `[renvoi("conflit"), dit(\`à-fusionner au sommet ${A}\n\nrelu : …\`), malForme, dit(\`à-fusionner au sommet ${A}\n\nrelu : …\`), malForme, ordre(A)]`, tête A : `fusion`, et non `plafond`.
   - Un test neuf, titré « le cas de la #175 : un ordre suivi d'un paragraphe est un ordre mal formé, renvoyé hors du plafond » : un commentaire fait de la ligne d'ordre, d'une ligne vide, d'un paragraphe, puis du pied de page (`dit(\`à-fusionner au sommet ${A}\n\nCompte rendu : …${PIED}\`)`), tête A, rend `ordre-mal-forme`.
   - Test de la l. 769 : le prompt de la session d'un ticket porte la phrase de la décision 4.
   - Test de la l. 804 : la boucle des pieds altérés se scinde comme celle de la l. 718. Les dix-sept entrées qui contiennent `à-fusionner au sommet ` exigent `ordre-mal-forme` ; les deux autres gardent `sommet-bouge`.
   - Les assertions ajoutées se voient rouges avant le texte qu'elles tiennent, vertes après. Aucune n'est retirée ni assouplie : scinder une boucle rend chaque cas plus précis, `ordre-mal-forme` n'est pas `fusion`.
8. **Le dernier commentaire qui contient la chaîne fait foi.** La procédure dit déjà, l. 59 : « L'ordre est le dernier commentaire `à-fusionner au sommet <sha>` qui suit ton dernier renvoi ». Le ticket étend cette lecture : parmi les commentaires qui suivent le dernier renvoi, le dernier qui contient `à-fusionner au sommet ` décide, ordre exact ou ordre mal formé. Un commentaire ordinaire écrit après ne le cache pas. Raison : c'est la règle de lecture que le capitaine applique déjà à l'ordre ; et un ordre exact suivi d'un ordre mal formé est renvoyé, jamais fusionné, ce qui est le côté prudent.

## Surfaces

| Surface | Preuve |
| --- | --- |
| `lancement.md`, bloc « Procédure : », renvoi « ordre mal formé » (décisions 1 et 3) | `scripts/depot.test.mjs`, test « les textes de fusion disent qu'un message à un capitaine n'est jamais un ordre, et le prompt du capitaine d'un dépôt sans la chaîne relit sa file » : la phrase de la décision 1 exigée ; « L'ordre est le dernier commentaire `à-fusionner au sommet <sha>` qui suit ton dernier renvoi » et le motif « le sommet a bougé » toujours exigés |
| ce qui est un ordre mal formé (décision 3, `A-20`) | test « le commentaire au sommet : le dernier de la forme fait foi, sha complet, d'un compte de confiance, jamais édité » : les huit voisins qui contiennent la chaîne (dont `> …` et la ligne entre accents graves) rendent `ordre-mal-forme`, les trois autres `sommet-bouge` ; test « le pied de page des sessions cloud : … » : dix-sept `ordre-mal-forme` (dont `> …` et `relu, puis :…`), deux `sommet-bouge` |
| le cas de la #175 | test neuf « le cas de la #175 : un ordre suivi d'un paragraphe est un ordre mal formé, renvoyé hors du plafond » : ligne d'ordre, ligne vide, paragraphe, pied de page, tête A : `ordre-mal-forme` ; test « le plafond : … » : la suite rejouée (conflit, deux ordres mal formés et leurs deux renvois, puis `ordre(A)`) rend `fusion`, et non `plafond` |
| même bloc, hors du plafond et garde-fou de cinq (décision 2) | test « les textes de fusion … » : la phrase de la décision 2 exigée, « Trois de tes renvois ou plus sur la PR : elle est au plafond, tu ne la fusionnes pas » toujours exigée ; test « le plafond : les renvois du capitaine se comptent dans le fil, un renvoi délie l'ordre qui le précède » : deux renvois et deux `malForme` rendent `fusion`, cinq `malForme` rendent `mal-forme-au-produit` ; test de la l. 1384 vert (`ce renvoi compte dans le plafond de trois` toujours présent pour « en retard ») |
| un renvoi « ordre mal formé » délie l'ordre qui le précède (décision 2) | test « le plafond : … » : `[ordre(A), malForme]`, tête A, rend `sommet-bouge` |
| le dernier commentaire qui contient la chaîne fait foi (décision 8) | test « le commentaire au sommet : … » : `[ordre(A), dit(\`à-fusionner au sommet ${A}\nsuite\`)]`, tête A, rend `ordre-mal-forme` ; l'ordre inverse rend `fusion` |
| « aucun ordre » et « sha différent » (décision 3) | test « le commentaire au sommet : … » : `[]` (tête A) et `[ordre(A)]` contre la tête B rendent toujours `sommet-bouge` |
| `lancement.md`, prompt de la session d'un ticket hors chantier (décision 4) | test « le capitaine d'un dépôt sans la chaîne n'a ni `gh` ni timeline, et le commentaire au sommet n'est le geste que du dépôt sans la chaîne » : la phrase de la décision 4 exigée dans le bloc `text` de « La session d'un ticket hors chantier » ; « puis poser `à-fusionner` ; avec `Label: contre-revue`, ni l'un ni l'autre. » toujours d'un seul tenant |
| aucun autre texte ne recopie la procédure (décision 6) | `grep -rn "le sommet a bougé après le label" scripts skills` ne rend que `lancement.md` et `scripts/depot.test.mjs` ; `git diff --stat origin/main -- skills` ne rend que `lancement.md` |
| version et note (décision 5) | `scripts/depot.test.mjs`, test « la règle d'ascendance du plugin 7.16.0 : version, note de version en tête, renvoi du README » (l. 1222 ; l. 1227 à 1230 : la première note commence par la version de `plugin.json` et porte « ### Ce qui change » et « ### Ce qu'un projet fait pour en profiter ») vert sur 9.1.0 |

## Vérification

1. `node --test scripts/depot.test.mjs` d'abord, puis `pnpm test` vert ; le bilan dans la PR, et les titres des tests nommés dans « Où » et du test neuf.
2. Les assertions ajoutées vues rouges avant le texte de `lancement.md`, vertes après : la sortie rouge dans la PR.
3. `grep -rn "le sommet a bougé après le label" scripts skills` recopié dans la PR.
4. `graphify update .` après les modifications (`CLAUDE.md` du dépôt).
5. Revue de ticket de la branche (`/maj-skills:revue-de-ticket`), puis la PR.

**Consignes de livraison.** Jamais `--no-verify`, jamais de push forcé, jamais `git commit --amend` : une correction est un commit de plus. Le dépôt `skills` n'a pas la chaîne : la PR vise `main`. La session écrit d'abord son compte rendu dans un commentaire, puis, seul dans un autre commentaire, `à-fusionner au sommet <sha>` (le sha complet du sommet livré, rien d'autre), puis pose le label `à-fusionner` ; elle ne fusionne pas.

## Ce que le ticket ne fait pas

- Il ne change pas la définition de l'ordre : la ligne seule, ou la ligne et le pied de page, rien d'autre.
- Il ne change rien au capitaine d'un dépôt à la chaîne (skill `fusionner`, ses scripts) : ce capitaine ne lit pas d'ordre au sommet.
- Il ne touche ni `architecte/SKILL.md` (l. 12, 78, 108, 110) ni `architecte/references/CONTENU.md` (l. 5) : ils ne recopient pas la procédure.
- Il ne relance pas le capitaine de `skills` en vie : c'est un geste de l'architecte après la fusion (décision 5).
- Il ne récrit pas le ticket 46 de « gouverner nos boucles », trace d'un ticket fait.
- Il ne change pas les autres renvois (conflit, contrôle rouge, en retard, verdict) : ils comptent toujours dans le plafond de trois.

## Comments

- 2026-11-29 — Écrit par l'architecte du programme « périmètre figé » (par un sous-agent), d'après la décision du produit `P-6`. Le garde-fou de cinq reprend la forme du plafond (« tu n'y touches plus »), par défaut prudent. À relire par un agent neuf avant son lancement.
- 2026-11-29 — Relu par un agent neuf ; corrigé (A-20) ; un écart restant se tranche par défaut prudent, se note ici et m'est écrit (A-15).
