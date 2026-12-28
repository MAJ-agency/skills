# La fiche de documentation suit la structure du dépôt

Status: ready-for-agent

## Le besoin

La fiche `.claude/rules/documentation.md` d'un dépôt dit à l'agent où chaque information s'écrit. Quand la structure du dépôt change, la fiche doit suivre, sinon l'agent documente au mauvais endroit :

- un dossier de documentation renommé ou supprimé (`docs/features/` devenu `docs/fonctionnalites/`) : la fiche nomme toujours l'ancien, et l'agent le recrée ;
- un dossier de documentation créé hors des `paths:` de la fiche (`docs/guides/`, `AGENTS.md`) : la fiche ne se charge pas quand l'agent y écrit, et le hook `garde-documentation` ne demande pas le skill `documenter`.

Le contrôle `documentation` (skill `documenter`) ne voyait ni l'un ni l'autre. Demandé par le produit le 2026-12-21.

## Décisions de conception

- A-1 — 2026-12-21. Un endroit que la fiche nomme (colonne « Son seul endroit » de la table, ligne « Fichiers de règle ») est refusé quand il est absent de l'arbre et que l'historique montre qu'il a été déplacé : le commit qui en a retiré le dernier fichier en a renommé un ailleurs. Le message nomme le commit et la destination. Un endroit qui n'a jamais existé passe, et un endroit vidé sans être déplacé aussi (archivage, questions toutes tranchées) : un dossier naît avec son premier fichier, et un dépôt de skills nomme des dossiers de projet qu'il n'a pas. Le contrôle ne lit que l'historique du clone : un déplacement plus ancien que la fenêtre d'un clone superficiel (une session cloud clone à une profondeur de 50) n'est pas vu ; la PR qui déplace, elle, est toujours dans la fenêtre. Écrit dans `skills/chaine/documenter/references/scripts/verify/`.
- A-2 — 2026-12-21. Chaque document `.md` suivi est couvert par les `paths:` de la fiche, ou écarté par une ligne nouvelle « Hors de la fiche : » (motifs entre accents graves, ou « aucun »). Ligne absente : aucun écart, chaque document relève des `paths:`. Écrit dans le gabarit `skills/chaine/documenter/references/documentation.md` et dans la fiche posée par `socle-monorepo`.
- A-3 — 2026-12-21. Les deux vérifications bloquent, dans le même contrôle (`pnpm check`, pre-push, CI) : la fiche se corrige dans la PR qui change la structure.

## Tickets

- `issues/1-fiche-et-structure.issue.md`
