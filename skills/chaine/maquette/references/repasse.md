# La repasse d'un module déjà codé

Un module à la fois. Deux arrêts : le tri, puis les dessins.

**Elle se reprend.** Un écran qui a sa fiche validée n'est pas refait. Une fiche en brouillon garde son numéro. Une planche déjà redessinée n'est pas recapturée.

Lire d'abord [`dessin.md`](dessin.md) et [`canevas.md`](canevas.md) en entier.

## 1. Relever et capturer

1. Relever les écrans du module dans le code, sous les chemins `ecrans` de la clé `maquettes`.
2. Retrouver, pour chacun, ses features, ses specs et sa planche d'avant la pose.
3. Trouver son persona. Il manque : en rédiger le brouillon. Un brouillon suffit pour capturer. Il se valide au plus tard avec le tri, avant tout dessin.
4. Démarrer l'application **sur les données de démonstration**, jamais sur la production.
5. Capturer chaque écran, par appareil et par état, page entière, avec le Playwright du projet. Les fenêtres sont celles d'`image-planche` :

   | Appareil | Fenêtre | Échelle |
   | --- | --- | --- |
   | ordinateur | 1280 × 800 | 1 |
   | tablette | 820 × 1180 | 1 |
   | mobile | 390 × 844 | 2 |

6. Un état existe, mais ces données ne le montrent pas : le mettre en place dans l'environnement de démonstration. C'est impossible : dessiner sa planche d'après le code, et le dire dans le message du tri. `notApplicable` reste aux états sans objet.

## 2. Donner à chaque écran sa fiche

1. Prendre un numéro par écran sans fiche : `pnpm exec maj-scripts next-id SCR <CTX> <TRI>`.
2. Faire la planche de chaque capture : `pnpm exec maj-scripts planche-capture <capture> <SCR>.<état>.<appareil>.html`.
3. Écrire la fiche, sans `validation`, avec ses planches.
4. Faire les images : `pnpm exec maj-scripts image-planche`.
5. Envoyer les planches sur la page du module, pour que la personne voie ce qu'elle trie. Écrire `canvas` dans la fiche.
6. Jouer `pnpm exec maj-scripts index-ecrans`, puis commiter.

## 3. Faire valider le tri

Classer chaque écran : **à garder**, **à retoucher** ou **à refaire**. Envoyer un seul message :

- l'adresse de la page du canevas ;
- une ligne par écran : features, planche existante, classement, raison ;
- les planches dessinées d'après le code, faute de capture ;
- les personas à valider.

**Arrêt** : rien ne se dessine avant la réponse.

## 4. Suivre le tri

- **À garder.** La capture est la planche. Inscrire la validation du tri dans la fiche, comme à l'étape « Enregistrer » du skill. Une planche d'avant la pose du même écran reste où elle est, hors de la fiche.
- **À refaire.** Suivre le déroulé ordinaire. Le dessin remplace la capture, sous le même nom.
- **À retoucher.** Suivre le déroulé ordinaire. Le dessin part de la capture, ou de la planche d'avant la pose quand elle est plus proche du but.

### Partir d'une planche d'avant la pose

1. En faire une image avant tout changement, avec le Playwright du projet, hors du dépôt.
2. Retirer son moteur et ses ressources externes. Comparer à l'œil l'image d'avant et celle d'après.
3. Elle montre un seul appareil : elle garde son nom. La fiche la liste à la place de la capture. La capture et son image quittent le dépôt, et la capture quitte le canevas.
4. Elle montre plusieurs appareils : la couper en une planche par appareil, aux noms `<SCR>.<état>.<appareil>.html`. Ces planches remplacent les captures.

## 5. Faire valider les dessins

**Second arrêt** : l'étape « Faire valider » du skill, puis « Enregistrer ».

## 6. Ouvrir la suite

1. Un ticket par écran à retoucher ou à refaire, par le skill `tickets`. Il porte la raison du tri, et l'écran sur sa ligne `Maquette:`.
2. Chaque spec d'un écran du module reçoit sa section `## Écrans`, une puce par écran.
3. Rejouer `pnpm exec maj-scripts index-ecrans`, puis `pnpm exec maj-scripts ecrans`. Commiter.
