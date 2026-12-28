# Une liste de `docs/` de plus de 1 Mio n'arrête aucun script

Status: ready-for-agent
Type: bug
Blocked by: —
Dépendances: aucune nouvelle

Spec : [`../scripts-communs-a-tous.spec.md`](../scripts-communs-a-tous.spec.md), fait 2, `A-2`.

## Surfaces

| Surface | Preuve |
| --- | --- |
| `ticket-libre.mjs`, `vagues.mjs`, `archiver-tickets.mjs`, `avancement.mjs` et `migrer-tickets.mjs` sur une liste de plus de 1 Mio | `grande-liste.test.mjs` (skill `tickets`), un test par script |
| `next-id-branches.mjs` lit le numéro d'une branche dont la liste dépasse 1 Mio | `next-id.test.mjs` (skill `socle-monorepo`) |
| Les hooks `garde-fichiers.mjs` et `garde-commandes.mjs` lisent un ticket dans une telle liste | bancs des hooks |
