# Une PR vers `develop` prioritaire, à jour et verte passe avant les sous-PR

Status: needs-triage
Type: défaut
Modèle: à fixer au triage
Blocked by: —
Dépendances: — (aucune dépendance nouvelle)
Fichiers chauds: `skills/chaine/fusionner/scripts/file.sh`, `skills/chaine/fusionner/scripts/boucle.sh`

Relevé par l'architecte d'un programme le 2026-12-06 (plugin 9.14.0).

## Le besoin

**Le défaut.** `file.sh` place toutes les sous-PR de sujet avant les PR vers `develop`, `prio:haute` comprise (en-tête de `boucle.sh`). Une PR vers `develop` étiquetée `prio:haute` était validée, à jour avec `develop` et verte : sa fusion ne demandait aucune nouvelle CI. Elle portait justement le réglage qui retire les remises à jour des sous-PR. La boucle l'a pourtant rangée derrière une dizaine de sous-PR, chacune avec sa remise à jour et environ 40 minutes de CI. Le skill interdit à juste titre de changer une étiquette pour modifier l'ordre. La seule issue a été un ordre explicite de l'architecte : arrêter la boucle, passer la PR à la main, relancer la boucle.

**Quand le ticket est fait.** À confirmer au triage :

- une PR vers `develop` étiquetée `prio:haute`, dont la relecture est validée, qui n'a aucun commit de retard et dont les contrôles exigés sont verts au sommet relu, passe avant les sous-PR : sa fusion ne coûte aucune CI ;
- une telle PR en retard garde sa place actuelle ;
- le banc de `file.sh` couvre les deux cas.

## Comments

- 2026-12-06 — Ouvert par l'architecte d'un programme.
