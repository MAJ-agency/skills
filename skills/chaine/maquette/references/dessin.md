# Dessiner un écran

## Ce qu'on dessine

- **Une seule proposition par écran,** argumentée. Deux ou trois seulement pour un vrai choix d'organisation : un tunnel ou une page unique, un tableau ou des cartes.
- **Quatre états, quand ils existent :** normal ; vide ; refus ou erreur ; chargé, c'est-à-dire beaucoup de lignes et des textes longs. Un état sans objet s'écrit dans `notApplicable`, avec sa raison en un mot ou une courte phrase.
- **Chaque appareil que le persona utilise.** Une planche est le dessin d'un seul état sur un seul appareil.
- **L'écran commun une fois.** Un contexte n'a sa variante que s'il change l'organisation de l'écran ou ses étapes. Un champ ajouté ou masqué se note sur l'écran commun, dans `variableFields`.
- **Aucun écran pour un persona non validé.**

**Plusieurs propositions.** La proposition recommandée est celle de la fiche, avec tous ses états. Les autres se montrent par leur état normal, dans le canevas seul, à côté d'elle, sous le nom `proposition-b.<nom de la planche>`, puis `proposition-c.…`. Une fois le choix fait, la proposition retenue prend le nom de la planche, ses autres états se dessinent, et l'écran se fait valider. Les autres quittent le canevas.

## Les principes

La charte du projet les complète.

- Une seule action principale par écran.
- L'espace et la taille du texte organisent l'écran, avant les cadres et les couleurs.
- Une seule couleur d'accent.
- Les mots du glossaire du projet.
- Une règle qui va refuser s'annonce avant le geste. Le message de refus dit quoi faire.
- Les nombres d'un tableau sont alignés.
- Aucune décoration sans rôle.
- Le contraste et les libellés sont ceux d'un écran réel : chaque champ a son libellé, chaque bouton son nom.

Les couleurs, les textes, les espacements et les rayons viennent des jetons du projet.

## Les données

- Elles sont fictives, vraisemblables et en français.
- L'état « chargé » porte de vrais textes longs.
- Rien ne vient d'un vrai client, d'une vraie personne, ni d'une capture de production.

## La planche

- Le fichier est `docs/design/planches/<SCR>.<état>.<appareil>.html`. L'état est `normal`, `vide`, `refus` ou `charge`. L'appareil est `ordinateur`, `tablette` ou `mobile`.
- C'est une page statique complète, en français : ni script, ni gabarit, ni ressource externe. Modèle : [`exemple/planche.html`](exemple/planche.html).
- Une image se met dans la page, en `data:`.
- Une police est un fichier de `docs/design/planches/polices/`, chargé par `url(polices/<fichier>)`.
- `pnpm exec maj-scripts ecrans` refuse le reste et nomme la faute.

## Les clés facultatives de la fiche

Le modèle est [`exemple/fiche.md`](exemple/fiche.md). Ces clés s'y ajoutent quand elles servent :

```yaml
variableFields: [le tarif, le moyen de paiement] # sur un écran commun
commonScreen: SCR_ALL_LIC-1 # sur une variante de contexte
validation:
  by: Prénom Nom
  date: 2027-01-02
  delegated: true # lot que la personne a délégué
  boards:
    - { file: SCR_ALL_LIC-1.normal.ordinateur.html, sha256: "…" }
corrections:
  - date: 2027-01-05
    reason: une faute dans un libellé
    boards:
      - { file: SCR_ALL_LIC-1.normal.ordinateur.html, sha256: "…" }
retired: { date: 2027-02-01, reason: remplacé par un autre écran }
```

La fiche ne liste ni specs, ni tickets, ni parcours. Ce sont eux qui citent l'écran, et l'index calcule le lien inverse.
