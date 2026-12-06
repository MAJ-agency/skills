# Une déclaration de périmètre dont un chemin porte un commentaire ne bloque plus la PR

Status: needs-triage
Type: défaut
Modèle: à fixer au triage
Blocked by: —
Dépendances: — (aucune dépendance nouvelle)
Fichiers chauds: `skills/chaine/fusionner/scripts/decision-relecteur.mjs`

Relevé par l'architecte d'un programme le 2026-12-05 (plugin 9.12.3).

## Le besoin

**Le défaut.** Une PR de documentation a déclaré `Fichiers: …, anchorpost/anchorpost.json (index généré)`. `decision-relecteur.mjs` compare chaque élément au chemin exact (`cle()`, fonction `perimetre`). Le chemin suivi de « (index généré) » ne correspond à aucun fichier, et la règle 6 a refusé la PR pour « périmètre dépassé — anchorpost/anchorpost.json ». Seule la première déclaration compte, et un arbitrage ne lève pas ce refus. La session ne pouvait pas non plus retirer l'index du diff, car le pre-push exige un index à jour. La seule issue a été de fermer la PR et d'en ouvrir une autre.

**Quand le ticket est fait.** Deux changements, à confirmer au triage :

- un index généré du projet (`scripts/docs/index-generes.json`) n'entre jamais dans le contrôle de périmètre, comme il n'entre pas dans le diff relu (`diff-revue.sh`) ;
- un élément de `Fichiers:` qui n'est pas un chemin lisible rend la déclaration illisible, avec un message qui dit quoi corriger. Il ne compte plus comme un chemin. Une déclaration corrigée remplace alors l'illisible.

## Comments

- 2026-12-05 — Ouvert par l'architecte d'un programme.
