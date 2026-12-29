---
name: mise-a-jour-planning
description: Met à jour un planning de jalons déjà en ligne (la page créée par `creation-planning`, données dans `planning.js`) — relit l'état réel de chaque jalon, déplace aujourd'hui, corrige statuts, jauges, dates et textes, replanifie une date dépassée, puis résume ce qui a changé. À utiliser quand on demande de « mettre à jour le planning », et quand une livraison, une recette ou un blocage change l'état d'un module affiché.
argument-hint: '<adresse de l’artifact> [module]'
---

# Mettre à jour un planning

**Lire d'abord la méthode**, `../creation-planning/references/methode.md` : les statuts, les dates, les jauges, le format des données et le ton. Elle ne se redit pas ici.

Un module donné en argument limite le relevé des étapes 2 et 3 à ce module. `RELEVE` avance quand même : une date dépassée dans un autre module se traite aussi.

## 1. Lire le planning en ligne

Lire le `planning.js` de l'artifact et sa version, jamais une copie gardée d'une session précédente : une autre session a pu le changer. Garder ce fichier de côté, pour comparer à la fin. Pas de `planning.js` : les données sont dans la page elle-même, et la suite vaut pour elles.

## 2. Relever l'état réel, jalon par jalon

Relire à la source, comme à l'étape 1 de `creation-planning` : tickets, code fusionné, environnement de recette, production, résultats de recette, réponses attendues. Relever aussi le rythme des derniers jours.

Fini quand chaque jalon a été relu, y compris ceux qui semblent ne pas avoir bougé.

## 3. Corriger les données

1. `RELEVE` prend la date du jour. `FIN` recule si un jalon en sort.
2. Pour chaque jalon : statut, jauge, dates, texte. Un jalon qui vient d'être développé prend sa date réelle.
3. **Une date prévue dépassée** se replanifie, et le texte dit pourquoi.
4. Un blocage levé quitte « En attente » et reçoit une date. Un blocage nouveau perd la sienne, et le texte dit ce qui est attendu et de qui.
5. Un besoin nouveau s'ajoute comme un jalon, à la fin de son module, ou comme un module. Un jalon ne disparaît pas en silence : le résumé dit lequel et pourquoi.

Seul `planning.js` change.

## 4. Vérifier

1. `node ../creation-planning/scripts/planning.mjs controler <planning.js>`, chemin pris depuis le dossier de ce skill, jusqu'à « rien à corriger ».
2. Le reste de la page (un autre onglet, une légende, une phrase) dit la même chose que le planning.
3. Les captures d'écran de l'étape 3 de `creation-planning`, regardées.

## 5. Mettre en ligne, et résumer

Republier à la même adresse, sur la version lue à l'étape 1, avec le seul `planning.js`. Un refus pour version dépassée : relire, reporter ses changements sur la version neuve, republier.

Comparer avec le fichier gardé à l'étape 1, puis résumer au responsable, en quelques lignes :

- les jalons qui ont changé de statut ;
- les dates déplacées, de quand à quand, et pourquoi ;
- ce qui est attendu, et de qui.
