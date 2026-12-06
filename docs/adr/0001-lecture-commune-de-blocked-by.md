# 0001 — Une lecture commune de `Blocked by:`, celle d'Anchorpost

- Statut : proposée le 2026-12-02 ; acceptée le 2026-12-06, avec la spec [`lecture-blocked-by`](../issues/lecture-blocked-by/lecture-blocked-by.spec.md).
- Programme : [`lecture-blocked-by`](../programmes/lecture-blocked-by.programme.md), décisions A-3 à A-7 et A-12.

## Contexte

Un ticket dit ce qui le bloque par une ligne `Blocked by:` de son en-tête. Deux outils lisent cette ligne :

- le contrôle `tickets` du plugin, posé dans chaque projet, avant le push (`skills/chaine/tickets/references/scripts/verify/tickets-regles.mjs`, `ticketsCites`) ;
- `anchorpost check`, en CI des projets suivis par Anchorpost (`apps/cli/src/read/tracking/tickets.ts`, `parseBlockedBy`, et `apps/cli/src/check/targets.ts`, `missingTargets`, dans `MAJ-agency/anchorpost`).

Les deux lectures diffèrent. Le contrôle `tickets` ne lit que les identifiants de tickets et ignore le reste de la ligne. Anchorpost tient chaque mot avant « — » ou `(` pour une cible, et refuse toute cible qui n'est pas un ticket existant. Le 2026-12-01, sur un projet, cinq pipelines de PR de documentation ont échoué en CI sur deux lignes écrites en phrase, que le contrôle `tickets` avait laissées passer.

Le plugin porte en plus trois autres lectures de la même ligne : `bloquants` dans `avancement-regles.mjs` (avancement et vagues), `bloquants` dans `sujet.sh` (`demarrer`) et, depuis la version 9.19.0, `bloquants` dans `renvois.mjs` (contrôle des renvois).

## Décision

1. **La lecture d'Anchorpost est la référence** : `headerValue` pour trouver la ligne, `parseBlockedBy` pour en tirer les cibles, et l'ensemble des tickets que `loadTickets` rend (non archivés, d'un contexte déclaré au manifeste) pour juger qu'une cible existe. Le plugin la suit et ne la redéfinit pas.
2. **Le plugin en porte une copie unique** : `skills/chaine/tickets/references/scripts/docs/blocked-by.mjs`, posé en `scripts/docs/blocked-by.mjs` des projets. Le contrôle `tickets`, `avancement`, `vagues`, `sujet.sh demarrer` et `renvois.mjs` la lisent tous. Le contrôle refuse ce qu'Anchorpost refuse, et rien de plus.
3. **Une table de cas et un banc de parité les gardent d'accord.** La table `blocked-by.cas.json` reprend les cas des tests d'Anchorpost (`tickets.spec.ts`), l'exemple de l'incident et les écarts relevés. Un banc la joue contre le module dans chaque projet. Un second banc, propre au dépôt `skills` et jamais posé, la joue contre la CLI publiée `@maj-agency/anchorpost`, épinglée en dépendance de développement de ce dépôt.
4. **Le format d'écriture recommandé** :

   ```
   Blocked by: SPEC_ALL_SOC-1.02, 03 — le texte libre, s'il y en a
   Blocked by: aucun
   ```

   Des identifiants de tickets, complets ou en numéro court de la même spec, séparés par des virgules ; le texte libre après « — » ; `aucun` quand rien ne bloque.

## Conséquences

- Une ligne que la CI refuserait est refusée avant le push, avec la cause et le format attendu. Une ligne que la CI accepte n'est jamais refusée avant le push.
- Un identifiant cité entre parenthèses ou après « — » ne bloque plus, ni dans le contrôle, ni dans l'avancement, ni dans `sujet.sh demarrer`.
- Citer un ticket archivé est refusé. Les textes du skill `tickets` qui disaient le contraire sont corrigés.
- Une évolution de `parseBlockedBy` dans Anchorpost ne se voit pas tout de suite dans le plugin. Elle se reporte quand le dépôt `skills` monte la version épinglée de la CLI : le banc de parité devient rouge, et la PR qui monte la version porte la correction du module et de la table.
- Le dépôt `skills` a une dépendance de développement de plus. Aucun projet ne la reçoit.
- Un projet ne voit rien changer tant qu'il ne repose pas les scripts des skills `tickets` et `sujet`.
