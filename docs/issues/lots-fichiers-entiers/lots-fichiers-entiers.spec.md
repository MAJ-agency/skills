# Lots de la relecture : la taille des fichiers entiers compte aussi

État : défaut relevé en exploitation, correction validée par le produit (2026-12-08). Part de `main` (9.31.1).

## Le problème

La session de relecture découpe le diff relu en lots quand il dépasse 2 000 lignes (`lots()` de `skills/chaine/relecture/scripts/gestes.sh`). Chaque axe se lance une fois par lot. Le seul plafond est le nombre de lignes du diff.

Or un axe ne lit pas que le diff. Ses prompts lui demandent aussi les fichiers entiers que le diff touche (`prompt-ticket.md`, `prompt-tickets.md`, `prompt-regles.md`, `prompt-documentation-simple.md`, `prompt-regles-metier.md`). Un lot de quelques centaines de lignes de diff peut donc porter des fichiers entiers très longs.

Cas vécu sur un projet en régime 8 : un lot de l'axe Tickets portait de longs tickets en prose. Le dernier fichier du lot n'a jamais été lu par le sous-agent : il manquait à « Fichiers du diff lus : ». Le geste `lus` a sorti en 1, la relecture a été rendue incomplète, puis rejouée.

Le skill interdit, à juste titre, que la session fasse les lots à la main : c'est la machine qui doit les faire assez petits.

## Faits établis

1. `lots()` déclenche le découpage seulement quand le patch dépasse 2 000 lignes, puis remplit chaque lot jusqu'à 2 000 lignes de diff, zone par zone (`apps/<x>`, `packages/<x>`, sinon le premier dossier).
2. Les trois appels de `lots()` : le diff relu (`lots/lot-<i>/`), le delta d'un tour suivant (`lots/delta-<j>/`), la résolution d'une PR de mise à jour (`lots/resolution-<j>/`).
3. L'arbre à part (`<brouillons>/arbre`) est au sommet relu : la taille d'un fichier entier s'y lit par `git ls-tree -l`, sans rien extraire.

## Décisions

- **Un second plafond, sur les fichiers entiers.** La somme des tailles, au sommet, des fichiers d'un lot ne passe pas 200 000 octets. Un fichier supprimé, un binaire du tour (qu'aucun axe ne lit) ou un sous-module compte 0.
- **Des octets, pas des lignes.** Une ligne de prose (un ticket, une spec) fait souvent plusieurs centaines d'octets : compter des lignes sous-estimerait justement les fichiers qui ont causé le défaut.
- **La raison.** Un lot doit tenir dans une lecture complète par le sous-agent : le constat d'origine est un dernier fichier jamais lu.
- **La valeur.** 200 000 octets, acceptés par l'architecte au nom du produit le 2026-12-08, font de l'ordre de 60 000 jetons. Il reste au sous-agent la place du diff du lot (2 000 lignes au plus), de son prompt, de ses critères et des documents voisins qu'il lit (spec, carte du chantier, glossaire). La valeur est une constante nommée du script (`PLAFOND_OCTETS`), à côté de `PLAFOND_LIGNES`.
- **Le découpage.** Des lots se forment quand le diff passe 2 000 lignes ou que ses fichiers entiers passent 200 000 octets. Une zone tient entière dans un lot quand elle reste sous les deux plafonds ; sinon elle se découpe fichier par fichier. Un fichier qui passe seul l'un des deux plafonds est seul dans son lot.
- **Rien ne change pour les petits fichiers.** Sous 200 000 octets, le découpage est celui d'avant, ligne pour ligne.
- **Les vérifications restent.** L'union des lots est le diff relu, fichier pour fichier et ligne pour ligne ; aucun fichier n'est dans deux lots.

## Hors du périmètre

- La revue adversariale et la revue de ticket, qui découpent par zone avec leur propre règle (`diff-revue.sh`).
- Les prompts des axes : ils ne changent pas.
