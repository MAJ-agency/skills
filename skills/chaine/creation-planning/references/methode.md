# Planning : méthode

La seule référence de `creation-planning` et de `mise-a-jour-planning`.

## Les jalons

- Un module donne une ligne, avec un à huit jalons.
- Un jalon est un résultat que l'utilisateur voit ou vérifie : « Le commercial dépose ses fichiers ». « Écrire l'API » est une tâche technique, pas un jalon.
- La carte va du début du travail à la fin du développement. Sa longueur donne les dates, son remplissage donne l'avancement : les deux sont indépendants.

## Les statuts

Dans l'ordre d'avancement :

| Valeur | Affiché | Quand |
| --- | --- | --- |
| `faire` | À faire | rien n'est fait |
| `spec` | Spécifié | les specs sont prêtes, rien n'est développé |
| `dev` | En cours de dev | le développement a commencé |
| `pret` | Prêt | le code est sur la branche d'intégration, pas encore sur l'environnement de recette |
| `attente` | Recette en attente | sur l'environnement de recette, la recette n'a pas commencé |
| `recette` | Recette en cours | quelqu'un joue la recette |
| `recette_ok` | Recetté | la recette est jouée et validée par une personne |
| `livre` | Livré | en production |

À toute étape, `bloque` (« En attente ») quand quelque chose bloque la suite : une réponse, une donnée, un accès. Le texte dit quoi, et de qui.

Une recette jouée par un agent seul laisse le jalon en `recette` : une personne valide.

## Les dates

- Un jalon développé porte sa date réelle, lue dans l'historique.
- Une date future s'estime : le nombre de tickets restants, divisé par le rythme relevé. La page écrit « a priori » à côté.
- Une date qui dépend d'un tiers, ou que rien ne permet d'estimer, vaut `null` : le jalon va dans « Date à fixer ». Une date ne s'invente jamais.
- `JOURS_SANS_TRAVAIL` reste vide si l'équipe travaille tous les jours. Sinon, les jalons qui traversent ces jours se décalent d'autant.

## Les jauges

- `[% fait, % en cours]`, le reste est à faire. Fait : les tickets terminés du jalon, pondérés par leur taille. En cours : quelqu'un y travaille aujourd'hui.
- Arrondies à 5 %. Un jalon développé vaut `[100, 0]`. À 95 %, il n'est pas fini : le texte dit ce qui manque.
- Une jauge ne baisse pas en silence : si le périmètre grandit, le texte l'explique.

## Les données

Tout vit dans `planning.js`, modèle dans `page/planning.js`. Une mise à jour modifie ces données elles-mêmes ; aucune correction ne s'ajoute ailleurs dans la page.

| Champ | Sens |
| --- | --- |
| `RELEVE` | la date du relevé : elle place le trait rouge et le libellé « aujourd'hui » |
| `DEBUT`, `FIN` | le premier et le dernier jour de l'axe |
| `cle`, `nom` | le module |
| `statut`, `titre`, `texte` | le jalon ; le numéro affiché est son rang dans le module |
| `de` | le début du travail ; absent, la fin du jalon précédent, jamais avant aujourd'hui pour un jalon à venir |
| `fin` | la fin du développement, ou `null` |
| `jauge` | `[fait, en cours]` |
| `test` | `true` si le résultat se voit sur l'environnement de recette |

`scripts/planning.mjs controler` refuse ce que la page dessinerait faux sans le dire : une date prévue dépassée, un statut et une jauge qui se contredisent, une date hors de l'axe.

## Le ton

- Des phrases courtes, sans terme technique. D'abord ce que l'utilisateur peut faire, puis ce qui manque.
- Ce qui est attendu et de qui, sans reproche.
- Rien n'est annoncé comme fait sans avoir été vérifié.
- Un nom de personne n'apparaît que si le responsable l'emploie lui-même dans la page.
