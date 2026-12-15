# Le dépôt `skills` s'applique le skill `documenter` — spec

Programme : « définitions d'agents », suite décidée par le produit le 2026-12-15 : « Il faudrait déjà que MAJ SKILLS s'applique toutes ces règles et consignes à lui-même ». État : décisions de l'architecte prises (A-1 à A-7) ; une question au produit sur le gel (Q-1).

## Le problème

Le skill `documenter` (PR #299, 9.49.0 ; PR #301, 9.50.0) pose dans chaque projet une fiche `.claude/rules/documentation.md`, le hook `garde-documentation` et le contrôle `scripts/verify/documentation.mjs`, puis fait consolider la documentation existante (`skills/chaine/documenter/references/consolidation.md`). Le dépôt `skills` lui-même n'a ni la fiche, ni le hook, ni le contrôle : sa documentation (specs, tickets, cartes, ADR, glossaire `CONTEXT.md`, `CLAUDE.md`, `README.md`, et le texte des skills) s'écrit sans ces règles. La spec `documenter` ne vise que les projets.

## Ce qui change, vu par le produit

- Toute session qui écrit de la documentation dans `skills` charge d'abord le skill `documenter`, comme dans un projet ; le hook refuse l'écriture sinon.
- Le dépôt a sa fiche, remplie pour sa structure, et le contrôle tourne dans sa CI.
- La documentation existante est mise en conformité une fois, zone par zone.

## Décisions de conception (architecte)

- **A-1 — Les chemins de la fiche** : `docs/**`, `CLAUDE.md`, `README.md`, `CONTEXT.md`, `NOTES-DE-VERSION.md`, `skills/**/SKILL.md`, `skills/**/references/**/*.md`. Raison : dans ce dépôt, le texte des skills est la documentation que lisent les sessions ; une information recopiée d'un skill à l'autre y fait le même tort qu'ailleurs.
- **A-2 — La table « quelle information va où »**, pour ce dépôt :
  - glossaire : `CONTEXT.md` ;
  - règle métier : sans objet, le plugin n'en porte aucune (`README.md`, l. 5) ; une règle de méthode vit dans le `SKILL.md` du skill qui la porte, et se cite ailleurs par le nom du skill et sa section ;
  - ADR : `docs/adr/` ;
  - spec : `docs/issues/<slug>/<slug>.spec.md` ; ticket : `docs/issues/<slug>/issues/<N>-<slug>.issue.md` (`docs/agents/issue-tracker.md`) ;
  - carte : `docs/programmes/<nom>.programme.md` ;
  - décisions : `P-n` dans la carte du programme (`## Decisions-so-far`), `A-n` dans la spec du chantier (`## Décisions de conception`), comme aujourd'hui ;
  - questions ouvertes : `docs/questions-ouvertes.md`, créé par le ticket 1 depuis le gabarit de `socle-monorepo` (`references/racine/docs/questions-ouvertes.md`) ;
  - méthode et architecture : `docs/agents/` pour ce dépôt, le `SKILL.md` et les références de chaque skill pour la méthode qu'il pose ;
  - maquettes : sans objet ;
  - sources brutes : `docs/issues/*/sources/`.
- **A-3 — Fichiers de règle** : aucun. Si le contrôle exige un motif, `docs/metier/regles/**/*.md`, qui n'existe pas. **Hors du contrôle des redites** : `skills/**/references/**`, des gabarits posés tels quels dans les projets.
- **A-4 — La nomenclature** est celle de `docs/agents/issue-tracker.md` (numéro par dossier, sans `<TYPE>_<CTX>_<TRI>`) ; les identifiants cités sont `A-n`, `P-n`, le chemin d'un ticket, et `MAJ-agency/skills#<n>` pour une PR.
- **A-5 — Les scripts** (hook et contrôle) sont copiés du skill sous `scripts/agent/` et `scripts/verify/` du dépôt, copies conformes, avec leurs tests ; le hook se branche dans `.claude/settings.json` ; le contrôle entre dans la CI (`.github/workflows/ci.yml`, job `bancs`) **avec la consolidation**, pas avant (`consolidation.md` § 5). Aucune version du plugin : rien de ce que le plugin pose ne change.
- **A-6 — La consolidation** suit `consolidation.md`, jouée par l'architecte, une PR, zone par zone : `CONTEXT.md`, `docs/adr/`, chaque dossier de `docs/issues/` avec sa carte de `docs/programmes/`, `docs/agents/`, `CLAUDE.md` et `README.md`. Les sous-agents rédigent une zone ; l'architecte relit, commite et pousse.
- **A-7 — Le texte des skills** (`skills/**`) est dans les chemins du hook dès le ticket 1, mais hors de cette consolidation : il est vaste, et chaque ticket qui touche un skill le relit désormais sous la fiche. Un ticket à part le consolidera si le contrôle ou la relecture y trouvent des redites.

## Question au produit

- **Q-1 — Le gel.** La consolidation touche presque toute la documentation de `skills`. Pendant qu'elle tourne, une autre session qui écrit dans `docs/` se met en conflit avec elle. Recommandation : geler les écritures de documentation dans `skills` le temps de la consolidation, en prévenant les architectes en activité. Sans gel, chacun se met à jour après la fusion.

## Les tickets, dans l'ordre

| Ticket | Objet | Modèle |
| --- | --- | --- |
| [1](issues/1-fiche-hook-controle.issue.md) | La fiche, le hook, le contrôle (hors CI) et `docs/questions-ouvertes.md` | sonnet |
| [2](issues/2-consolidation.issue.md) | La consolidation, zone par zone, et l'entrée du contrôle dans la CI | l'architecte |

## Hors périmètre

- Le texte des skills (A-7).
- La documentation des projets : chacun la pose par son architecte (`architecte` § 8, « La repose de la documentation »).
