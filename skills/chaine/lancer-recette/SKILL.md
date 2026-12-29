---
name: lancer-recette
description: Joue en local, comme un vrai utilisateur, un cahier de recette déjà écrit — démarre l'application et une base locale avec les données de la recette, exécute chaque cas à l'écran dans un navigateur, remplit la page du cahier (artifact) cas par cas avec notes et captures, puis livre un prompt prêt à coller pour qu'un architecte ou une autre session corrige les anomalies. À utiliser quand on demande de « lancer la recette », de « jouer la recette » ou de « faire une première passe de recette » par un agent. Écrire, publier ou trier un cahier : `cahier-de-recette`.
argument-hint: '<slug du cahier> <adresse de l’artifact> [branche du cahier]'
---

# Lancer une recette en local

L'agent joue le cahier avant la recetteuse, sur une copie locale. Il trouve ce qui casse, et une personne rejoue ensuite sur l'environnement de recette : elle seule valide.

Il faut trois choses. Celle qui manque se demande en une question, après l'avoir cherchée :

- **le cahier**, `docs/recette/campagnes/<slug>/cahier.json`, sur la branche d'intégration ou sur une autre branche ;
- **la page du cahier**, un artifact qui existe. Aucune page : la phase « publier » de `cahier-de-recette` d'abord ;
- **la façon de démarrer en local avec les données de la recette** : la documentation du projet, puis `recette.mettreEnPlace` et `recette.verifierPrealables` de `.claude/chaine.json`. Aucune : le dire et s'arrêter.

**Les limites.** Tout se passe en local : aucune adresse de l'environnement de recette ni de la production, aucun de leurs accès. La session constate : elle ne corrige aucun code, n'ouvre aucune PR, n'écrit à personne.

## 1. Démarrer l'application en local

1. Partir d'un code à jour, la branche d'intégration, avec le cahier validé. Noter le commit joué.
2. Lire la documentation du projet sur la préparation d'une recette, puis la suivre : une base **à part et neuve**, le jeu de données **du jour**, un mot de passe local choisi pour l'occasion.
3. Démarrer l'application en arrière-plan. Vérifier que le site et l'API répondent, et que la base lue est bien celle de la recette.
4. Lancer `mettreEnPlace` puis `verifierPrealables` sur la campagne, avec les adresses locales : sans elles, ces commandes peuvent viser l'environnement de recette.

Fini quand chaque préalable tient, sauf ceux qui demandent un appareil absent (un téléphone, par exemple). Un autre préalable manque : chercher la cause dans l'installation ; introuvable, le dire et s'arrêter.

## 2. Repérer où écrire dans la page

Lire le script de la page : il nomme la collection des résultats. Sur une page de `cahier-de-recette`, c'est `resultats` ; une page qui réunit plusieurs recettes en a une par recette. Un document par cas, son identifiant pour nom.

Lire ensuite les résultats déjà saisis. **Un document sans `agent: true` vient d'une personne : il ne s'écrase jamais.** Le cas se joue quand même, et l'écart se dit dans la réponse finale.

Seuls des résultats et des captures s'écrivent. La page, ses fichiers et les préalables, qui décrivent l'environnement de recette, restent tels quels.

## 3. Jouer chaque cas

Dans l'ordre du cahier : un cas change souvent les données du suivant. Lire d'avance les consignes du guide sur l'ordre des comptes et les gestes à ne pas faire trop tôt.

- **Un vrai navigateur, les gestes d'une personne** : clics, saisies, défilement, à la largeur d'écran demandée. L'API et la base ne servent jamais à réussir un cas. Elles ne remplacent que le geste d'un appareil absent, par la commande que le projet prévoit, au moment que dit le cahier.
- **Une session de navigateur par compte**, gardée ouverte : l'application limite les connexions.
- **L'attendu, mot pour mot**, puis la capture, regardée : texte coupé, bouton recouvert, message peu clair.
- **Avant de noter une anomalie** : refaire le geste, et écarter une cause locale (donnée, date, installation).
- **Une anomalie n'arrête pas la recette** : passer au cas suivant.

## 4. Remplir la page après chaque cas

Écrire au fur et à mesure, jamais en bloc à la fin : une session coupée garde ainsi ses résultats.

```json
{ "statut": "ok", "gravite": "", "note": "", "captures": [], "par": null, "agent": true, "le": "<date ISO, UTC>", "v": <version du cahier> }
```

| Constat | `statut` | À joindre |
| --- | --- | --- |
| Conforme | `ok` | une note si quelque chose a gêné comme utilisateur |
| Anomalie | `ko` | `gravite` (`bloquante`, `majeure`, `mineure`), une note, au moins une capture |
| Impossible à jouer | `bloque` | la raison |
| Demande un appareil absent | `na` | l'appareil |

- **La note d'une anomalie** dit ce qui a été fait, ce qui était attendu et ce qui s'affiche, avec le texte exact et la largeur d'écran. Une personne qui n'a pas vu l'écran doit pouvoir refaire le geste.
- **Un doute n'est jamais `ok`.**
- **Une capture** se dépose dans l'artifact, puis s'ajoute au cas : `{ "id": "<identifiant reçu>", "nom": "<nom clair>", "le": "<date ISO>" }`. Elle ne montre que des données fictives.

Fini quand **chaque** cas du cahier, hors cas retirés, a son résultat : relire la collection et la comparer au cahier.

## 5. Livrer le prompt de correction

Relire dans la page toutes les anomalies et tous les cas bloqués. Pour chacun, chercher dans le code une piste (un fichier, une ligne), donnée comme « à vérifier ». Puis remplir [`references/prompt-de-correction.md`](references/prompt-de-correction.md) et le livrer dans la réponse, dans un seul bloc à copier. Aucune anomalie ni cas bloqué : le dire, sans prompt.

La réponse, en français simple :

1. le nombre de cas conformes, en anomalie, bloqués et non joués ;
2. chaque anomalie, de la plus grave à la moins grave ;
3. les remarques notées sur des cas conformes, et les erreurs du cahier lui-même ;
4. l'avis : une personne peut-elle jouer la recette, ou faut-il corriger avant ;
5. le prompt de correction.

Arrêter ensuite ce que la session a démarré : l'application et la base de la recette.
