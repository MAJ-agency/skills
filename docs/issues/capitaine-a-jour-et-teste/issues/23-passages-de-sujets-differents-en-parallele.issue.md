# Une sous-PR verte et à jour n'attend pas la CI d'une sous-PR d'un autre sujet

Status: needs-triage
Type: défaut
Modèle: à fixer au triage
Blocked by: —
Dépendances: — (aucune dépendance nouvelle)
Fichiers chauds: `skills/chaine/fusionner/scripts/boucle.sh`, `skills/chaine/fusionner/SKILL.md`

Relevé par l'architecte d'un programme le 2026-12-05 (plugin 9.12.3).

## Le besoin

**Le défaut.** La boucle du capitaine attend la fin du passage en cours avant d'en ouvrir un autre, même sur un autre sujet. Le 2026-12-05 à 22 h 10, elle a pris une sous-PR d'un sujet, dont la CI complète a duré plus de 30 minutes. Une sous-PR d'un deuxième sujet, verte et à jour depuis 22 h 24, a attendu la fin de ce passage alors que sa fusion ne demandait aucune CI.

**Quand le ticket est fait.** Pendant qu'un passage attend une CI, la boucle fusionne toute sous-PR d'un autre sujet qui est déjà verte et à jour, ou qui entre sans mise à jour. La règle « une sous-PR à la fois par sujet » ne change pas.

## Comments

- 2026-12-05 — Ouvert par l'architecte d'un programme.
