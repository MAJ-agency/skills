# La veille du capitaine voit un brouillon validé, et un ordre garde sa valeur avec une ligne vide de plus

Status: Fait — PR #379
Type: défaut
Modèle: opus — la veille du capitaine, où une relance en rond ou une relance oubliée arrête la file de tous les projets.
Blocked by: 3
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/fusionner/scripts/veille.sh`, `skills/chaine/fusionner/scripts/veille.test.mjs`, `skills/chaine/fusionner/SKILL.md` (« Veille »), `skills/chaine/architecte/references/lancement.md` (« Procédure d'un dépôt sans la chaîne »), `scripts/depot.test.mjs`, `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`, `graphify-out/`

Spec : [`../strategie-de-ci.spec.md`](../strategie-de-ci.spec.md) (règles 1 et 2 ; A-22). Suit le ticket [3](3-regles-du-brouillon-et-des-prompts.issue.md).

## Le besoin

**Dans les projets.** `boucle.sh` s'arrête quand la file est vide, puis `veille.sh` lit la file toutes les deux minutes et relance la boucle sur un changement. Sa fonction `etat_file` ne rend aucune ligne pour l'état « brouillon validé », ni pour « sujet/<nom> : brouillon validé ». Une PR en brouillon qui reçoit `à-fusionner` ne relance donc rien. Elle attend un autre changement de la file, ou la veille suivante. Avec la règle 1, toute PR arrive dans la file en brouillon : ce cas devient le cas ordinaire.

Deux cas voisins ont le même effet :

- la boucle écrit `BROUILLON NON MIS À JOUR … reprise au tour suivant`, puis s'arrête : aucun tour ne suit ;
- la boucle écrit `[#n] brouillon validé, attend son tour : #m …` : `veille.sh` ne lit que les lignes `[#n] attend son tour : #m …`, donc le départ de #m ne relance rien.

**Dans `skills`.** Le 2026-12-26, le capitaine a renvoyé MAJ-agency/skills#367 pour un ordre mal formé. Le commentaire portait la bonne ligne et le bon pied de page, séparés par deux lignes vides au lieu d'une. Cette forme vient d'un retour à la ligne en fin de corps, auquel GitHub ajoute le pied de page de la session cloud.

## Ce qui est à faire

1. **Un brouillon validé relance la boucle.** `etat_file` rend une ligne pour chaque PR à l'état « brouillon validé », vers `develop` ou vers un sujet. Une ligne nouvelle relance la boucle une fois, comme pour « prête ». Une PR en brouillon que la boucle vient de voir, et dont l'état n'a pas changé, ne la relance pas, hors les points 2 et 3. L'état « brouillon » (fourche, PR empilée) ne relance toujours rien.
2. **Un brouillon non mis à jour a un second essai, et un seul.** Une PR que la boucle a dite `BROUILLON NON MIS À JOUR` relance la boucle une fois, à la sonde suivante. Un seul essai de plus par PR, quel que soit le motif écrit sur la ligne. La retenue tombe quand la PR quitte l'état « brouillon validé » ou la file, sans relancer la boucle par elle-même : la boucle repart si le nouvel état est de ceux qui la relancent déjà, ou si la PR revient ensuite à « brouillon validé ». La retenue vit en mémoire, le temps d'une veille : une veille neuve redonne un essai. Un hook rouge en permanence ne fait donc pas tourner la boucle en rond.
3. **Un brouillon qui attend son tour suit celle qu'il attend.** `veille.sh` lit aussi `[#n] brouillon validé, attend son tour : #m …`, avec les mêmes effets que pour une sous-PR prête qui attend, relance à la première sonde comprise (le second regard, en-tête de `veille.sh`). C'est la seule exception au point 1. Une ligne où #m n'est pas connu (`#?`) ne donne aucune attente.
4. **L'ordre tolère les lignes vides.** Dans la procédure d'un dépôt sans la chaîne, une ou plusieurs lignes vides séparent la ligne d'ordre du pied de page. Le commentaire de mise à jour du capitaine suit la même règle. Rien d'autre ne change : un texte ajouté, un sha abrégé ou un pied de page modifié reste un ordre mal formé. La procédure dit au capitaine d'écrire un ordre ou une mise à jour avec une seule ligne vide, comme aujourd'hui.
5. **Les textes** : l'en-tête de `veille.sh` et la section « Veille » de `fusionner/SKILL.md` disent les points 1 à 3. La décision du ticket `gouverner-nos-boucles` 47 dit qu'elle est amendée par A-22.
6. **La version** : le correctif suivant de `main`, avec sa note. La note dit à un projet de reposer `fusionner`, et à l'architecte de `skills` de relancer le capitaine avec la procédure à jour.

## Tests attendus

- `veille.test.mjs` :
  - file vide, puis un brouillon validé vers `develop` : une relance ; le même brouillon à la sonde suivante : aucune autre ;
  - de même pour « sujet/<nom> : brouillon validé » ;
  - un « brouillon » de fourche ou empilé : aucune relance ;
  - un brouillon validé présent au premier lancement, que la boucle n'a pas sorti : aucune relance en rond ;
  - `BROUILLON NON MIS À JOUR` une fois : une relance ; répété, avec le même motif puis avec un autre : aucune autre ;
  - la même PR passe ensuite à « prête » : une relance ;
  - la même PR passe à « bloquée » : aucune relance ; puis revient à « brouillon validé » sans avoir quitté la file : une relance, et un nouvel essai si elle n'est toujours pas mise à jour ;
  - la même PR quitte la file, puis revient à « brouillon validé » : de même ;
  - `brouillon validé, attend son tour : #m` : une relance à la première sonde, aucune à la suivante, puis une quand #m change d'état ou quitte la file ; avec `#?`, aucune ;
  - les lignes que la veille lit sont celles que `boucle.sh` écrit (test existant, étendu aux deux lignes nouvelles).
- `scripts/depot.test.mjs`, sur la procédure : un ordre et un commentaire de mise à jour valent avec une, deux et trois lignes vides avant `---` ; ils ne valent pas avec un texte entre la ligne d'ordre et `---`, ni sans ligne vide, ni avec un pied de page modifié. Un test lit aussi, dans la procédure, la phrase qui fixe la forme que le capitaine écrit : une seule ligne vide.

## Hors périmètre

- La fréquence de lecture de la file et la durée d'une veille.
- La repose dans les projets existants.

## Comments

2026-12-26 — Relu seul avant le code, deux passages par deux agents neufs : chaque bloquant est corrigé dans le ticket, chaque doute y a sa réponse. Les corrections du second passage n'ont pas été relues — maj-skills:axe-de-relecture, Opus

2026-12-26 — Choix de la session :

- **Un brouillon renvoyé par la boucle** (`RENVOI`) perd aussi sa retenue : il a quitté la file, même si la veille ne l'a pas vu. Étiqueté de nouveau avant la sonde suivante, il retrouve un essai.
- **La section « Veille »** de `fusionner/SKILL.md` est la fin de la section « Boucle ».
- **Le test « pied altéré » de `scripts/depot.test.mjs`** comptait deux lignes vides comme un ordre mal formé : ce cas passe dans le test neuf, où il vaut (point 4).
- **Fichiers touchés en plus de la liste** : `fusionner/references/CONTENU.md` (ce que fait la veille), `chaine-de-production.md` du socle (deux résumés de la veille, remplacés par un renvoi), la spec (A-22, fichiers changés) et le ticket 3 (sa limite relevée renvoie ici).

2026-12-26 — L'architecte étend le ticket : une PR à l'état « vers sujet/<nom> » (elle vise `develop`, son ticket déclare un sujet), en brouillon ou non, relance la boucle une fois, comme au point 1. L'état « prête (à recibler sur sujet/<nom>) » relançait déjà la boucle : `veille.sh` lit tout état « prête ». Un test le montre. Un fichier de plus : `fusionner/scripts/suites-du-lot-5.test.mjs`, où un test lit cet état sur le vrai `file.sh`, pour un brouillon.
