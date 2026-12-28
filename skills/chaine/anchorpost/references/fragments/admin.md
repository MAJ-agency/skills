## Anchorpost

La CLI `@maj-agency/anchorpost` est un paquet privé de l'organisation. Son accès se règle par la case « Lire les paquets privés de l'organisation » de ce fichier, avant la première installation. **Jamais une valeur de clé dans le dépôt.**

- [ ] **Créer l'espace dans Anchorpost** : une fois `anchorpost/anchorpost.json` poussé sur la branche suivie, un admin d'Anchorpost crée l'espace en reliant ce dépôt, la branche et le contexte ; les membres sont invités par courriel.
- [ ] **Le passage à `enforce`** de la preuve suffisante est une décision du produit : la personne écrit `"sufficiency": "enforce"` dans le manifeste, par une PR.

Vérification : `pnpm anchorpost:check` vert sur un poste, et le job de qualité vert en CI.
