---
paths:
  - "scripts/ci/**"
  - "apps/*/package.json"
  - "packages/*/package.json"
  - ".circleci/config.yml"
  - ".github/workflows/ci.yml"
---

# Périmètre de la CI — tenir scripts/ci/jobs.json

`scripts/ci/perimetre.mjs` est le même dans tous les projets ; ce qui est propre au projet est dans `scripts/ci/jobs.json`. Ce fichier dit quels **jobs lourds** une sous-PR de sujet lance, d'après les chemins qu'elle touche. Aujourd'hui, un seul job lourd : `test-db`, sous le drapeau `api`.

- **`drapeaux`** : un nom de drapeau (minuscules, chiffres, `_`) et ses chemins. Le drapeau est vrai si le diff touche un de ces chemins. Le job le lit par `sauter-si: drapeaux: pret <nom>` sous CircleCI, et par `steps.perimetre.outputs.<nom>` sous Actions.
- **`sansJobLourd`** : les chemins qu'aucun job lourd ne vérifie (un client web ou mobile qui n'appelle la base que par l'API).

Ce qui reste vrai, quel que soit le fichier :

1. Une PR vers `develop` ou `main` (la livraison d'un sujet, ou une PR hors sujet), et un push sur `develop` ou `main`, lancent **tous** les jobs lourds : la réduction ne vaut que pour les sous-PR d'un sujet.
2. Un fichier qui n'est ni de la documentation (le classement de `scripts/chemins-documentation.json`, lu par `scripts/verify/documentation-seule.mjs`, le même que pour le pre-push et `pnpm check` ; un `.md` sous `apps/` ou `packages/` n'en est pas), ni sous un drapeau, ni sous `sansJobLourd` lance tous les jobs lourds. Un dossier nouveau ne fait donc jamais sauter un test : au pire, il les fait tous tourner.
3. `pnpm check:perimetre` refuse un dossier de `apps/` ou de `packages/` qu'aucun chemin ne classe : à la création d'une app ou d'un paquet, l'ajouter dans la même PR.

Comment classer :

- Un dossier dont le code atteint la base, ou qu'importe l'API (contrats, utilitaires partagés), va sous `api`. **Dans le doute, sous `api`.** Le classer à tort sous `sansJobLourd` fait sauter `test-db` sur une sous-PR qui en a besoin. Le classer à tort sous `api` ne coûte qu'un job de trop.
- Un chemin plus fin qu'un dossier est permis (`packages/ui/` sous `sansJobLourd`, `packages/` sous `api`) : le préfixe le plus long ne gagne pas ; un fichier sous un chemin d'un drapeau le rend vrai.
- Un nouveau job lourd prend un nouveau drapeau ici, et la même condition dans les deux CI.
- La couverture du diff (socle-tests) tourne dans `test-db` : sur une sous-PR qui saute `test-db`, elle n'est jouée que par le hook pre-push, et la PR de livraison la rejoue sur tout le sujet.

Ce fichier est sous `scripts/ci/**`, un chemin sensible de `.claude/chaine.json` : le modifier demande la relecture sensible.
