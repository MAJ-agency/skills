# Un lot attend sa CI jusqu'à son verdict, et survit à l'arrêt du capitaine

Status: Fait — PR #413
Type: feature
Label: contre-revue
Modèle: opus — reprise d'un lot par une boucle neuve, verrous et signaux : une erreur ferme un lot sain ou fait passer une PR deux fois.
Blocked by: —
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/fusionner/scripts/lot.sh`, `skills/chaine/fusionner/scripts/github.sh`, `skills/chaine/fusionner/scripts/boucle.sh`, `skills/chaine/fusionner/scripts/veille.sh`, `skills/chaine/fusionner/scripts/lots.test.mjs`, `skills/chaine/fusionner/SKILL.md`, `skills/chaine/fusionner/references/CONTENU.md`, `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`

Spec : [`../scripts-communs-a-tous.spec.md`](../scripts-communs-a-tous.spec.md), faits 8 et 9, `A-6` à `A-9`. Décisions du produit : `P-21`, `P-22` de `docs/programmes/preuves-sans-anchorpost.programme.md`.

## Ce que la session porte

- **Une PR** : le code, les bancs, le skill, sa référence, la version du plugin et sa note, le `Status:` final.
- **Hors du ticket** : `passer.sh` et `sujet.sh`. Une PR seule garde l'attente réglée par `attenteCi` : à la borne elle est mise de côté sans être fermée, sa CI continue, et la boucle la reprend. La relance des contrôles rouges d'un lot est hors du ticket (`P-21`).
- Un doute qui reste est une question à l'architecte, posée avant le code.

## Décisions

1. **Aucune borne pour un lot** (`A-6`). Une fois un check exigé apparu, `lot.sh` attend le verdict : tout vert, ou un exigé rouge. `attenteCi` ne vaut plus pour un lot. La sortie 3 « toujours en attente » disparaît de `lot.sh`. Une « CI figée » ne ferme pas un lot non plus : un contrôle qui attend une machine n'est mis à jour par personne pendant plus d'une heure.
2. **La cadence.** Une lecture toutes les 30 secondes pendant la première heure, puis toutes les 5 minutes. L'heure se compte depuis la date du commit au sommet du lot, pas depuis le lancement du script : une reprise ne revient pas à 30 secondes. Une ligne au journal à chaque heure pleine d'attente : `[lot] LOT #<n> : CI en cours depuis <minutes> min, contrôles en attente : <noms>`, visible dans la sortie de `lot.sh`, pas avalée par la capture d'`attendre_ci`.
3. **`attendre_ci` reste la seule fonction d'attente.** `lot.sh` lui demande l'attente sans borne par une variable, comme `ATTENDRE_CI_FIGEE`. Sans la variable, rien ne change pour ses autres appelants. Les verrous des PR prises sont rafraîchis au moins toutes les 30 minutes pendant toute l'attente.
4. **L'arrêt du capitaine ne ferme plus le lot** (`A-7`). Dès que la PR du lot est ouverte, un TERM, un INT ou la fin de la veille laisse ouvertes la PR et sa branche, et laisse vivants les verrous de ses PR. Le worktree est remis propre comme aujourd'hui. Avant l'ouverture de la PR du lot, les verrous se terminent comme aujourd'hui, et la branche déjà poussée est supprimée, ce que `fermer_lot` ne fait pas aujourd'hui. Une PR créée dont le numéro n'a pas été lu se retrouve par sa branche.
5. **La fin de la veille.** `veille.sh` exporte l'instant où une attente doit rendre la main : sa limite moins 10 minutes. `lot.sh` le vérifie avant chaque pause d'`attendre_ci`, les attentes du début comprises, la pause étant raccourcie pour ne pas le dépasser. Atteint : ligne `[lot] LOT #<n> EN ATTENTE : reprise au prochain lancement`, sortie 9, et la boucle finit comme sur `ÉCHÉANCE`, sortie 0. Sans cet export (boucle lancée à la main), l'attente continue. Si develop a bougé et que le lot doit être mis à jour alors que cet instant est passé, le lot rend la main de même, avant la mise à jour.
6. **GitHub ou `origin` illisible, à tout moment après l'ouverture de la PR du lot** (attente, second contrôle, éligibilité en sortie 5, fusion, reprise) : le lot et ses verrous restent en place, sortie 5, la boucle fait sa pause habituelle puis reprend le lot. Tout départ qui laisse le lot ouvert (signal, instant de la veille, panne) laisse aussi ses verrous vivants.
7. **La reprise se lit sur GitHub** (`A-8`), jamais dans un fichier local. Le corps de la PR du lot porte `<!-- lot-capitaine <CAPITAINE_ID> -->`, et la liste des PR prises avec leur sommet, comme aujourd'hui, et le sommet poussé du lot, réécrit à chaque mise à jour. `lot.sh --reprendre` cherche les PR ouvertes de tête `lot/…`, du dépôt lui-même, vers develop, qui portent cette marque et sont écrites par un compte `OWNER`, `MEMBER` ou `COLLABORATOR`. Il en reprend une si la marque nomme son `CAPITAINE_ID`, ou si aucune de ses PR prises n'a de verrou vivant d'un autre capitaine (règle de `FILTRE_PASSAGE`). La plus ancienne d'abord. Rien à reprendre : sortie 7, sans ligne `classique`.
8. **Reprendre**, dans l'ordre : relire la PR du lot et sa liste ; prendre le verrou de chaque PR prise par `prendre_passage` ; contrôler la tête distante du lot ; contrôler que chaque sommet listé est le second parent d'une fusion de la ligne des premiers parents du lot au-dessus de develop, et que la PR a toujours ce sommet et ses étiquettes ; réécrire la marque avec son `CAPITAINE_ID` ; installer les dépendances comme à la construction ; replacer `capitaine/lot-<n>` sur la tête distante du lot ; poursuivre à l'étape 5 de l'en-tête, avec tous ses contrôles. La tête distante est le sommet écrit dans le corps, ou, après un arrêt entre le push et cette écriture, une fusion d'un commit de `develop` dans ce sommet dont l'arbre se recalcule à l'identique, index régénérés compris ; toute autre tête ferme le lot. Une PR changée, ou une liste lue mais mal formée : lot fermé, sortie 5. Un verrou vivant d'un autre capitaine : ses propres verrous lâchés, rien n'est fermé, sortie 7, même si la marque le nomme. Le compte des trois mouvements de develop repart à zéro.
9. **La boucle** appelle `lot.sh --reprendre` au démarrage, après la relecture des passages interrompus, puis à chaque tour avant de choisir une PR. Cette relecture ne termine pas le verrou d'une PR prise dans un lot ouvert. La reprise se fait même quand les lots sont suspendus ou la clé `lots` retirée : un lot ouvert finit toujours.
10. **Les suspectes.** À la reprise, un lot dont toutes les PR sont dans `lot-suspects` est un lot de dichotomie. Fichier absent (machine neuve) : lot ordinaire.
11. **Fermer un lot exprès** : `lot.sh --abandonner <numéro de la PR du lot> <motif>` refuse (sortie 64) si la boucle tourne, ou si un autre capitaine tient le lot par un verrou vivant ; sinon il ferme la PR du lot avec ce motif et termine les verrous de ses PR qui sont à ce capitaine. C'est le seul geste du capitaine qui ferme un lot en attente, et le skill le dit : la ligne horaire de la décision 2, ajoutée au filtre du `Monitor`, est ce qui montre une CI qui ne conclut jamais. `boucle.sh --arreter` seul ne ferme plus un lot.
12. **Ce qui ferme encore un lot** : un exigé rouge, une PR prise changée, un conflit avec develop, develop bougé trois fois dans un même lancement, une CI non déclenchée après 5 minutes, une règle de checks exigés vide, une fusion refusée durablement. Aucun de ces cas ne change ; s'y ajoutent une tête de lot étrangère (décision 8) et l'abandon (décision 11).
13. **Le skill** : « Lots » (cas d'échec et réglages), « Réveil de garde », le filtre du `Monitor`, l'en-tête de `lot.sh`, de `veille.sh` et de `attente_ci_reglee`. Un capitaine relevé laisse son lot ouvert ; son successeur le reprend par la décision 7.

## Surfaces

| Surface | Preuve, dans `lots.test.mjs` sauf mention |
| --- | --- |
| Un lot dont la CI finit après 5 heures entre dans develop, sans avoir été fermé | horloge et `sleep` simulés |
| 30 s la première heure, 5 min ensuite ; une reprise après une heure commence à 5 min | les durées passées au faux `sleep` |
| Un contrôle exigé en attente sans mise à jour depuis plus d'une heure ne ferme pas le lot | oui |
| Les verrous restent vivants pendant toute l'attente | les marques rafraîchies à moins de 90 min |
| TERM puis INT pendant l'attente : PR et branche ouvertes, verrous vivants, worktree propre | oui |
| TERM avant l'ouverture de la PR du lot : verrous terminés, aucune branche laissée | oui |
| L'instant de la veille atteint : sortie 9, lot ouvert, boucle en sortie 0 | et `veille.test.mjs` pour l'export |
| Reprise après un arrêt, sur un clone neuf sans fichier local : le même lot est fusionné, une seule PR de lot | oui |
| Reprise d'un lot vert pendant l'arrêt : fusionné ; rouge : sortie 8 et dichotomie | oui |
| PR changée pendant l'arrêt : lot fermé, sortie 5 | oui |
| Lot d'un autre capitaine vivant : ni repris ni fermé ; verrous morts : repris | oui |
| Marque écrite par un compte extérieur, ou tête d'une fourche : ignorée | oui |
| Deux capitaines tentent la même reprise : un seul la mène, le lot reste ouvert | oui |
| GitHub illisible pendant l'attente : lot ouvert, repris | oui |
| `--abandonner` : lot fermé, motif écrit, verrous terminés | oui |
| La ligne horaire, avec ses minutes et ses noms | la sortie de `lot.sh` |
| La pause ne dépasse pas l'instant de la veille ; develop bougé et instant passé : sortie 9, aucun push | les durées du faux `sleep`, la branche du lot inchangée |
| GitHub illisible au second contrôle, à la fusion ou à la reprise : lot ouvert, verrous vivants | un cas par moment |
| Un lot mis à jour avec develop, puis repris : fusionné | oui |
| Un commit étranger poussé sur `lot/…` pendant l'arrêt : lot fermé, rien n'entre | oui |
| Un capitaine relevé qui revient trouve le verrou du successeur : rien n'est fermé | oui |
| La boucle reprend au démarrage, même sans la clé `lots` ; elle garde le verrou d'une PR d'un lot ouvert qui a un témoin | par `boucle.sh` |
| Un lot de suspectes repris vert : `lot-suspects` divisé comme sans arrêt | oui |
| Une PR seule attend toujours selon `attenteCi` | bancs de `fusionner.test.mjs` inchangés |

Chaque banc qui prouve un comportement neuf échoue sur le code d'avant. Deux bancs changent avec la décision 1 : « CI du lot qui ne finit pas en 60 min » prouve que le lot reste ouvert puis entre une fois vert ; « CI du lot encore en cours après 60 min » prouve la même chose avec `attenteCi` réglée, sans effet sur le lot. Un banc qui prouvait la fermeture sur un signal ou sur une panne de GitHub prouve la décision 4 ou 6. Aucun autre banc n'est assoupli.

## Comments

- 2026-12-30 — Relu seul par un agent neuf : onze bloquants, corrigés dans les décisions 2, 4 à 8, 11, 12 et les surfaces.
- 2026-12-30 — Choix pris en codant :
  - **Décision 8, la première PR.** Quand elle part du sommet de `develop`, git la fait entrer dans le lot par avance rapide, sans commit de fusion : son sommet n'est le second parent de rien. La reprise accepte donc, pour cette première PR seulement, un sommet présent sur la ligne des premiers parents du lot au-dessus de `develop`.
  - **Décision 8, les dépendances.** Elles s'installent après la mise en place de `capitaine/lot-<n>`, sur l'arbre du lot. Un échec de l'installation laisse le lot ouvert, sortie 5.
  - **Décision 9.** La reprise se joue en tête de chaque tour, le premier compris, avant la relance des PR rouges.
  - **Décision 7.** Un verrou dont la date ne se lit pas compte comme tenu par un autre capitaine. Une liste mal formée ne ferme le lot qu'après la lecture des verrous des PR qu'elle nomme encore.
  - **Décision 6.** `develop` qui avance au moment même de la fusion laisse le lot ouvert, sortie 5. Une fusion dont la réponse s'est perdue se vérifie en relisant la PR du lot.
  - **`return` dans une trappe.** Jouée depuis la trappe d'un signal, `lire_github` rendait le code d'avant la trappe : bash le fait pour un `return` sans valeur. Une lecture réussie passait pour une panne, et la branche d'un lot arrêté avant sa PR restait. `github.sh` écrit maintenant la valeur.
- 2026-12-30 — Après la contre-revue, qui accepte l'écart à la décision 8 :
  - **Décision 6.** Un `git fetch` de `passer.sh` sans réponse d'`origin` pendant l'éligibilité sort en 128 : le lot reste ouvert, comme pour toute panne.
  - **Décision 8.** Une panne de la machine pendant le calcul de la mise à jour (git, dépendances, régénération des index) laisse le lot ouvert ; seule une tête réellement étrangère le ferme. La reprise ressert le verrou encore vivant de ce capitaine (`reprendre_verrou`), au lieu de poser un commentaire neuf à chaque tour. `prendre_passage` ne change pas pour ses autres appelants.
  - **`une-sous-pr-a-la-fois.test.mjs`.** La panne posée sur la lecture de la file était consommée par la lecture des lots ouverts, jouée avant elle. Elle vise maintenant la seule lecture de `file.sh` ; ce que le banc exige ne change pas.
