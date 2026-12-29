# Le prompt de correction

Le gabarit que `lancer-recette` remplit à la fin. Le lecteur est une session neuve : elle n'a rien vu de la recette, et le prompt est tout ce qu'elle reçoit. Chaque marque `<…>` se remplace ; une ligne sans objet se retire.

```text
Tu corriges les anomalies de la recette « <titre du cahier> », dans le dépôt <propriétaire/dépôt>.

1. LIRE LES RÉSULTATS
- La page : <adresse de l'artifact>. Identifiant : <identifiant>.
- Le cahier : <chemin du cahier, et sa branche s'il n'est pas sur la branche d'intégration>.
- Les résultats : collection <nom de la collection>, un document par cas. Relève les cas « ko » et « bloque », avec leur note, et regarde leurs captures.
- Lis la page sans rien y écrire.

2. LES ANOMALIES, relevées le <date> sur le commit <commit>
- <cas>, <gravité> : <écran>. <Ce qui est attendu, ce qui s'affiche, à quelle largeur d'écran>.
  Piste à vérifier : <fichier>.
- Cas bloqués : <cas> : <raison>.

3. TRIER, AVANT DE CORRIGER
- Un défaut : le logiciel ne fait pas ce qui a été décidé. Corrige-le.
- Une décision à prendre : l'attendu n'est pas tranché. Pose-moi la question, avec ta recommandation, avant de coder.
- Une erreur du cahier : dis-moi quel cas corriger. Le code ne change pas.
- Remarques notées sur des cas conformes : <cas et remarque>. Ne les corrige pas, je déciderai.

4. CORRIGER
- Lis d'abord CLAUDE.md et la méthode de travail du dépôt, et suis-la : ticket, branche, revue, PR.
- Vérifie qu'aucun ticket ni aucune PR ouverte ne traite déjà l'anomalie.
- Reproduis chaque anomalie en local, dans un navigateur, avec les données de la recette : <document du projet qui les prépare>.
- Trouve la cause. Écris un test qui échoue avant la correction et réussit après.
- Cherche le même défaut sur les autres écrans. Signale-le-moi sans élargir la correction.
- Ne fusionne rien toi-même.

5. VÉRIFIER
- Rejoue en local les étapes exactes de chaque cas corrigé, aux largeurs d'écran concernées. Regarde les captures.
- Ne change aucun résultat dans la page : la personne qui rejoue la recette le fera.

6. ME RÉPONDRE, en français simple
- Pour chaque anomalie : la cause, la correction, le lien de la PR et ce que tu as vérifié.
- Ce qui reste à corriger ou à décider.
- Les cas à rejouer une fois la correction sur l'environnement de recette.
```
