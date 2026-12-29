---
name: creation-planning
description: Crée le planning de jalons d'un produit, une page (artifact) avec une ligne par module, un axe en jours, une carte par jalon, son statut, sa date et sa jauge d'avancement, lisible par un client ou un responsable non technique. À utiliser quand on demande « un planning », « une feuille de route », « un diagramme de Gantt » ou « où en est chaque module et pour quand » et que la page n'existe pas encore. Un planning qui existe se tient à jour par `mise-a-jour-planning`.
argument-hint: '<produit ou dépôt> [adresse de l’artifact qui recevra le planning]'
---

# Créer un planning

La page répond en un coup d'œil : qu'est-ce qui est livré, qu'est-ce qui avance, qu'est-ce qui attend quelqu'un, et pour quand ?

**Lire d'abord [`references/methode.md`](references/methode.md) en entier** : les jalons, les neuf statuts, les dates, les jauges, le format des données et le ton. Ce fichier-ci ne donne que l'ordre des gestes.

## 1. Relever l'état réel

1. Lister **tous** les modules du produit, d'après sa documentation et la carte de son programme : le responsable veut une vue globale. Un module écarté se nomme dans la réponse, avec la raison.
2. Pour chaque module, lire à la source : les tickets et leur état, le code fusionné et sa date, ce qui est sur l'environnement de recette, ce qui est en production, ce qui attend une personne. Un résumé, une carte ou un souvenir n'est pas une source : l'état d'un ticket se lit sur la branche d'intégration et sur la branche où il se code.
3. Relever le rythme : le nombre de tickets terminés par jour et par module, sur les derniers jours.

Fini quand chaque module a ses jalons, et chaque jalon sa source.

## 2. Présenter le tableau, et s'arrêter

Présenter au responsable un tableau : module, jalon, statut, date, fait et en cours, source de la jauge. Dire sous le tableau ce que supposent les dates (une reprise, une réponse attendue).

Demander une seule chose : ses corrections. Le lecteur de la page et les jours travaillés ne se demandent pas : la page s'écrit pour un lecteur non technique, et l'équipe travaille tous les jours sauf indication contraire.

**Arrêt** : rien ne se dessine avant sa réponse.

## 3. Construire la page

1. Copier `references/page/index.html` et `references/page/planning.js` dans un dossier de travail. Remplacer toutes les données de `planning.js` : l'exemple est fictif. `index.html` dessine ; il ne change pas.
2. **Le planning va dans une page qui existe déjà** (un onglet, par exemple) : reprendre le style, le balisage et le script de `index.html` dans cette page, garder `planning.js` à part, et vérifier que le reste de la page marche toujours.
3. Contrôler les données, jusqu'à « rien à corriger » :

   ```bash
   node <dossier du skill>/scripts/planning.mjs controler <dossier de travail>/planning.js
   ```

4. Ouvrir la page dans un navigateur, à 1 500 et à 375 pixels de large, et **regarder** les captures : aucun titre illisible, aucune carte superposée, le trait rouge au bon jour, aucun débordement de la page. Ouvrir le détail d'un jalon, le fermer par Échap.

`<dossier du skill>` est le dossier de base donné au chargement ; à défaut, `~/.claude/plugins/marketplaces/maj/skills/chaine/creation-planning`.

## 4. Mettre en ligne

Créer un artifact avec les deux fichiers, `index.html` et `planning.js`, côte à côte. Si l'outil n'accepte qu'un fichier, écrire le contenu de `planning.js` dans la page, à la place de la balise `<script src="planning.js">`. La page est privée : son propriétaire la partage lui-même.

Répondre avec l'adresse, les jalons « En attente » et ce qui est attendu de qui, puis ce que supposent les dates.
