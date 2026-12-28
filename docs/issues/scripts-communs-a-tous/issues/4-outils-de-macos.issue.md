# La boucle et les sujets avec les outils de macOS

Status: ready-for-agent
Type: bug
Blocked by: 1
Dépendances: aucune nouvelle

Spec : [`../scripts-communs-a-tous.spec.md`](../scripts-communs-a-tous.spec.md), fait 4, `A-3`.

## Surfaces

| Surface | Preuve |
| --- | --- |
| `attendre_ci` et `sujet.sh etat` avec un `awk` qui refuse une variable de plusieurs lignes | `github.test.mjs`, `sujet.test.mjs` |
| La boucle s'arrête quand `identifiants.mjs` manque sur develop, même si `tar` accepte une archive vide | `boucle-outils.test.mjs` |
| `boucle.sh --arreter` trouve la boucle par `lsof` quand `/proc` manque | `boucle-outils.test.mjs` |
