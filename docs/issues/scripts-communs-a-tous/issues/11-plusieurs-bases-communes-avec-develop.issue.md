# Une PR qui a plusieurs bases communes avec `develop` n'entre pas

Status: Fait — PR #422
Type: fix
Label: contre-revue
Modèle: opus — une erreur laisse entrer un changement que personne n'a jugé, ou renvoie une PR saine.
Blocked by: —
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/fusionner/scripts/github.sh`, `skills/chaine/fusionner/scripts/passer.sh`, `skills/chaine/fusionner/scripts/lot.sh`, `skills/chaine/fusionner/scripts/integration.sh`, `skills/chaine/fusionner/scripts/meme-contenu.sh`, `skills/chaine/fusionner/scripts/lots.test.mjs`, `skills/chaine/fusionner/scripts/integration.test.mjs`, `skills/chaine/fusionner/scripts/fusionner.test.mjs`, `skills/chaine/fusionner/scripts/meme-contenu.test.mjs`, `skills/chaine/fusionner/SKILL.md`, `skills/chaine/fusionner/references/CONTENU.md`, `skills/chaine/fusionner/references/integration.md`, `skills/chaine/tickets/scripts/empreintes.json`, `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`

Spec : [`../scripts-communs-a-tous.spec.md`](../scripts-communs-a-tous.spec.md). Complète la décision 5 du [ticket 9](9-la-reprise-d-un-lot-verifie-tout-son-contenu.issue.md).

## Le défaut

Les scripts du capitaine listent les fichiers d'une PR depuis une seule base commune avec `develop` (`git merge-base`). Git peut en trouver plusieurs, quand `develop` a reçu un commit de la PR et que la PR a reçu un commit de `develop`. Le diff part alors de l'une, et `git merge` les lit toutes : ce que la PR annule peut manquer dans la liste.

Rejoué sur le faux GitHub des bancs, avec git 2.43.0 :

1. Un premier commit de la PR change un fichier. `develop` le reçoit par un commit de merge.
2. La PR fusionne un commit de `develop` antérieur à cette fusion, puis annule son changement.
3. Il y a deux bases communes. Depuis celle que git retient, la liste ne montre que `docs/a.md`. L'ordre des dates des commits décide de la base retenue.
4. Le lot prend la PR, et il entre. Le fichier, ici un chemin sensible, a repris son ancien contenu dans `develop`, sans avoir été jugé.

**Une PR qui passe seule peut entrer de même** (lu dans le code, non rejoué) :

- `passer.sh` la met à jour avec `develop`, et il ne reste qu'une base. Son étape 5 ter voit alors le fichier, mais ne rejoue que `revue_du_capitaine`, pas `garde_des_sensibles`.
- `meme-contenu.sh` garde le verdict : son premier critère suit le chemin des commits, et une mise à jour avec `develop` y est admise.
- Le nombre de verdicts exigés se lit dans la distribution, calculée sur la liste incomplète.
- Il ne reste donc que la ligne `/security-review: lancée`, exigée sur un chemin sensible. Un fichier ordinaire n'est arrêté par rien.

**La PR d'intégration** (clé `integration`) est une troisième voie : `integration.sh` réunit chaque PR par `git merge`, sans passer par `passer.sh`.

## Décisions

1. **Une PR vers `develop`, ou empilée et à recibler sur `develop`, qui n'a pas exactement une base commune avec `origin/develop` est refusée.** Motifs : « plusieurs bases communes avec develop » et « aucune base commune avec develop ». Le remède est dans le motif : fusionner `develop` dans la branche, puis redemander la relecture. C'est une exception de plus à « ne jamais remettre la branche à jour », que le skill écrit.
2. **Une seule fonction, dans `github.sh`**, pour `passer.sh`, `lot.sh` et `integration.sh`, rend trois réponses : une base, pas exactement une, git en panne. `git merge-base --all` sort en 1 sans base commune : c'est un refus. Tout autre échec est une panne.
3. **`passer.sh`** l'appelle avant son premier `git merge-base`, une fois `livraison_sujet` connu et le clone superficiel complété. Refus : sortie 4. Panne : sortie 5. Le pré-contrôle et `--eligibilite` en héritent : l'auteur l'apprend avant la relecture.
4. **`passer.sh` la rejoue à l'étape 2 de chaque tour**, sur `$origine`, après la dernière lecture de `develop` et avant de le fusionner, dans les deux régimes. Raison : `develop` peut recevoir un commit de la PR pendant la CI, et la mise à jour effacerait la trace. ~~Après le dernier tour, l'étape 5 bis garantit que `develop` n'a pas bougé.~~ _(Remplacée par la décision 10 du [ticket 12](12-la-base-sur-la-ligne-principale.issue.md).)_ Mêmes sorties.
5. **`lot.sh`** l'appelle au choix des PR, avant la liste des fichiers : sans base commune, cette liste arrête aujourd'hui le script. Le clone superficiel est complété avant le choix. Refus : la première de la file rend `classique #<n>`, et `passer.sh` la renvoie ; une suivante est « hors du lot ». Panne : sortie 5, verrous terminés, aucune PR jugée.
6. **Un lot déjà ouvert** passe par `eligible`, donc par `passer.sh --eligibilite`, à la reprise et après la CI : rien à y ajouter. Refus : lot fermé, sortie 5. Panne : lot laissé ouvert, sortie 5.
7. **`integration.sh`** l'appelle au choix des PR, avant leur liste de migrations. Refus : la PR est écartée avec le motif, et `passer.sh` la renvoie quand elle passe seule. Panne : sortie 5.
8. **Un verdict rendu sur un tel sommet ne vaut pas pour un autre.** Pour la cible `develop`, `meme-contenu.sh` rend `différent` si V n'a pas exactement une base commune avec elle, et `illisible` si git est en panne. Le contrôle se place après « V est T » et après « V introuvable », avant l'examen du chemin, et ce refus ne passe pas par le second critère. Il se fait par `p`, dans le dépôt propre, sans sourcer `github.sh` (règle S1 du script). Sans cela, fusionner `develop` suffirait à faire entrer la PR sur l'ancien verdict. ~~Une cible `sujet/<nom>` garde sa réponse d'avant : hors périmètre.~~ _(Remplacée par la décision 9 du ticket 12.)_
9. **Une livraison de sujet n'est pas concernée** (`livraison_sujet` à 1, dans les décisions 3 et 4) : chaque sous-PR a été jugée, et `passer.sh` la dispense déjà du verdict.
10. **Écarté : réunir les fichiers de toutes les bases.** La liste contiendrait des fichiers que la PR n'a pas changés, et refuserait pour un mauvais motif.
11. **Le banc « commits communs … illisibles » de `lots.test.mjs`** fait échouer tout `git merge-base --all`. Il ne vise plus que l'appel de `sans_commit_du_lot` ; son résultat attendu ne change pas. C'est le seul banc existant à changer.
12. **La version** : la corrective suivante de `main`, avec sa note, qui demande de reposer les cinq scripts ensemble.

## Surfaces

Tests neufs. Dans les scénarios, les dates des commits sont fixées pour que la liste taise le fichier.

| Surface | Preuve |
| --- | --- |
| PR seule, fichier sensible caché, puis fichier ordinaire caché | `fusionner.test.mjs` : sortie 4, le motif, `develop` inchangé, aucune CI lancée |
| Le pré-contrôle et `--eligibilite` sur cette PR | `fusionner.test.mjs` : sortie 4, le motif, rien d'écrit |
| PR seule sans base commune | `fusionner.test.mjs` : sortie 4, le motif |
| Panne du contrôle, avant le verrou, puis à un second tour | `fusionner.test.mjs` : sortie 5, aucun renvoi |
| `develop` reçoit un commit de la PR pendant la CI, la PR ayant déjà fusionné un commit de `develop` | `fusionner.test.mjs` : sortie 4 au tour suivant, rien n'entre |
| L'auteur fusionne `develop` après le refus, sans relecture neuve | `fusionner.test.mjs` : sortie 4, le verdict manque ; avec une relecture neuve, la PR entre |
| V à deux bases, V sans base, cible `develop` | `meme-contenu.test.mjs` : `différent` ; panne : `illisible` |
| V à deux bases, cible `sujet/<nom>` | `meme-contenu.test.mjs` : réponse inchangée |
| Lot, PR première de la file, puis suivante ; de même sans base commune | `lots.test.mjs` : `classique #<n>` et sortie 7 ; « hors du lot », les autres entrent |
| Lot, panne au choix | `lots.test.mjs` : sortie 5, verrous terminés, aucune PR jugée |
| Lot ouvert ; une PR prise a déjà fusionné un commit de `develop`, puis `develop` reçoit son premier commit ; à la reprise, puis après la CI | `lots.test.mjs` : lot fermé, sortie 5, rien n'entre |
| Lot ouvert, panne du seul contrôle neuf, à la reprise, puis après la CI | `lots.test.mjs` : sortie 5, lot ouvert, puis repris et fusionné |
| Clone superficiel à la construction du lot | `lots.test.mjs` : complété ; la PR à deux bases refusée, une PR saine prise |
| PR saine qui a déjà fusionné `develop` | `fusionner.test.mjs` et `lots.test.mjs` : elle entre |
| PR empilée à deux bases, sa parente fusionnée | `fusionner.test.mjs` : sortie 4, le motif |
| PR d'intégration : une candidate à deux bases, puis une panne | `integration.test.mjs` : écartée avec le motif, les autres réunies ; sortie 5, aucune branche poussée |
| Livraison de sujet à deux bases | `fusionner.test.mjs` : elle n'est pas refusée pour ce motif |

## Vérification

Les bancs des PR cachées échouent sur le code d'avant : le fichier change dans `develop`. Si celui de la PR seule n'échoue pas, l'écrire sous `## Comments` avec ce qui l'arrête. Puis `node scripts/empreintes-des-scripts.mjs` après la montée de version, et `pnpm test` en entier.

## Hors périmètre

- **`sujet.sh`** : il ne change pas ici.
- **Une PR sans verdict** (régime 7, ou relecture suspendue) : le refus l'arrête, mais rien ne vérifie que son auteur a rejoué sa revue après avoir fusionné `develop`.
- **`relecteur.mjs`** : il garde sa liste. Une telle PR n'atteint plus la fusion, et sa relecture suivante part d'une seule base.

## Comments

- 2027-01-01 : relu deux fois avant le code par un agent neuf (`maj-skills:axe-de-relecture`). Premier passage, trois bloquants : la PR qui passe seule, un banc existant, la panne sur un lot ouvert. Second passage, deux bloquants : la PR d'intégration, la tête à rejouer. Tous corrigés ci-dessus.
- 2027-01-01 — Rejoué sur le code d'avant : une PR qui passe seule entre bien. Un fichier ordinaire entre avec un verdict validé ; un chemin sensible entre aussi, si le verdict porte `/security-review: lancée`, et il est arrêté sans cette ligne.
- 2027-01-01 — Choix pris en codant :
  - **Décision 2, aucune base commune.** Le remède ajoute `git merge --allow-unrelated-histories` : sans cette option, git refuse la fusion.
  - **Décision 3, PR empilée.** Le contrôle vient après l'état de la parente : tant qu'elle n'est pas fusionnée, la PR reste sautée, jamais renvoyée.
  - **Décision 7, clone superficiel.** `integration.sh` complète lui aussi l'histoire avant le choix : tronquée, elle donnerait de fausses bases.
  - **Décision 7, cible.** Le contrôle ne porte que sur une candidate vers `develop` : les autres sont déjà écartées par l'étude.
  - **Surfaces, PR d'intégration.** Le banc est dans `integration-banc.test.mjs`, qui joue `integration.sh` ; `integration.test.mjs` ne joue que `integration.mjs`.
  - **Surfaces, bancs déjà là.** « V à deux bases, cible `sujet/<nom>` » est tenu par le banc « deux bases de fusion » de `meme-contenu.test.mjs`, et « PR saine » dans un lot par celui des lots sains de `lots.test.mjs` : ils passent sans changement.
  - **Fichier de plus.** Les branches des scénarios se construisent dans `depot-jouet.mjs`, partagé par les quatre bancs.
