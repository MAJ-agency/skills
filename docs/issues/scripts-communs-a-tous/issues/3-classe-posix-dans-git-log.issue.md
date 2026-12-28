# `archiver-tickets.mjs` cherche avec une classe POSIX

Status: Fait — PR #397
Type: bug
Blocked by: 2
Dépendances: aucune nouvelle

Spec : [`../scripts-communs-a-tous.spec.md`](../scripts-communs-a-tous.spec.md), fait 3.

## Surfaces

| Surface | Preuve |
| --- | --- |
| Le motif donné à `git log -G` n'a aucune classe propre à GNU | `archiver-tickets.test.mjs` |

L'échec lui-même n'a pas été rejoué : aucun Mac n'était disponible.
