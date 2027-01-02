# Poser le skill dans un projet

Une seule question va au produit : **qui valide les écrans ?** Le reste se relève dans le projet et se montre à la fin, avec le réglage écrit.

La pose n'écrit aucun script. Hors des ajouts ci-dessous, elle ne change aucun fichier déjà rempli du projet. Elle se rejoue sans rien doubler : avant chaque ajout, vérifier qu'il n'est pas déjà là.

## 1. Relever

- Les chemins des écrans dans le code : pages et composants des clients web et mobile.
- Les contextes du projet, dans `docs/methode/nomenclature.md`.
- La charte, un document `DSG_…` ; les documents des personas et des parcours, s'ils existent.
- La commande qui rend les jetons, si elle existe ([`canevas.md`](canevas.md), « La page Design system »).
- L'outil de mise en forme, la commande de contrôle, `scripts/docs/index-generes.json`.
- Un canevas déjà là : la clé `canevas` d'une pose précédente, ou un canevas au nom du projet parmi les artefacts de la session.

## 2. Le canevas

1. Un canevas existe : lister ses fichiers. Il se reprend seulement si la session peut les lister et y écrire. Sinon, c'est le canevas d'un autre compte : le dire et s'arrêter.
2. Aucun canevas : en créer un, du type « Design », nommé d'après le projet.
3. Rappeler à l'utilisateur que ce canevas appartient au compte de la session. Toutes les sessions qui dessineront devront s'ouvrir sous ce compte.

## 3. La clé `maquettes`

L'écrire dans `.claude/chaine.json`, d'après [`exemple/chaine.json`](exemple/chaine.json) :

- `ecrans` : les chemins relevés ;
- `valideurs` : la personne qui valide, prénom et nom. Quand elle change, la nouvelle se met en tête et l'ancienne reste, pour que ses validations restent lisibles ;
- `contextes` : une entrée par contexte. `personas` et `parcours` n'y entrent qu'avec leur fichier ; sans eux, `{}` ;
- `canevas` : son adresse, une fois le canevas créé ;
- `charte` : son chemin, si elle existe ;
- `jetons` : la commande, si elle existe déjà. Sinon, proposer au projet un ticket pour l'écrire. La clé attend ce ticket.

Un document rédigé après la pose, personas, parcours ou charte, entre dans la clé dans le commit qui le crée.

`.claude/chaine.json` est un chemin sensible. Toute PR qui change la clé suit la règle du projet pour ces chemins.

## 4. L'index et les contrôles

Si le contrat porte `paquet.dossier`, toutes les commandes de cette section s'écrivent `<dossier>/node_modules/.bin/maj-scripts …`.

1. Ajouter à la liste `index` de `scripts/docs/index-generes.json` :

   ```json
   { "chemin": "docs/design/ecrans/index.md", "commande": "pnpm exec maj-scripts index-ecrans", "verification": "pnpm exec maj-scripts index-ecrans --verify" }
   ```

2. Si `scripts/docs/index-fusion.mjs` existe, jouer `node scripts/docs/index-fusion.mjs ecrire` : `.gitattributes` nomme chaque index de cette liste.
3. Ajouter à la commande de contrôle du projet `pnpm exec maj-scripts ecrans`, puis `pnpm exec maj-scripts index-ecrans --verify`.
4. Si `scripts/chemins-documentation.json` existe, y déclarer ce contrôle par le skill `documentation-seule`. Il lit `docs/`.

Le projet n'a pas `index-generes.json`, ou pas de commande de contrôle : le dire, et passer ce point.

## 5. La mise en forme

Ajouter à `.prettierignore`, ou à la liste équivalente de l'outil du projet :

```text
docs/design/planches/
docs/design/ecrans/index.md
```

Une planche reformatée change d'empreinte, et l'écran passe « à revalider ».

## 6. Finir

1. Jouer `pnpm exec maj-scripts index-ecrans`.
2. Jouer `pnpm exec maj-scripts ecrans`, puis la commande de contrôle du projet.
3. Commiter le tout, index compris. Sans l'index, la vérification ajoutée au point 4 échoue.
4. Montrer au produit le réglage écrit, l'adresse du canevas, et ce qui a été passé avec sa raison.
