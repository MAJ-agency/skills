# Le dépôt `skills` s'applique le skill `documenter` — spec

Programme : « définitions d'agents », suite décidée par le produit le 2026-12-15 : « Il faudrait déjà que MAJ SKILLS s'applique toutes ces règles et consignes à lui-même ». État : décisions de l'architecte prises (A-1 à A-11), relues une fois par un agent neuf ; la question au produit sur le gel tranchée (P-1).

## Le problème

Le skill `documenter` (PR #299, 9.49.0 ; PR #301, 9.50.0) pose dans chaque projet une fiche `.claude/rules/documentation.md`, le hook `garde-documentation` et le contrôle `scripts/verify/documentation.mjs`, puis fait consolider la documentation existante (`skills/chaine/documenter/references/consolidation.md`). Le dépôt `skills` lui-même n'a ni la fiche, ni le hook, ni le contrôle : sa documentation (specs, tickets, cartes, ADR, glossaire `CONTEXT.md`, `CLAUDE.md`, `README.md`, et le texte des skills) s'écrit sans ces règles. La spec `documenter` ne vise que les projets.

## Ce qui change, vu par le produit

- Toute session qui écrit de la documentation dans `skills` charge d'abord le skill `documenter`, comme dans un projet ; le hook refuse l'écriture sinon.
- Le dépôt a sa fiche, remplie pour sa structure, et le contrôle tourne dans sa CI.
- La documentation existante est mise en conformité une fois, zone par zone.

## Décisions de conception (architecte)

- **A-1 — Les chemins de la fiche** : `docs/**`, `CLAUDE.md`, `README.md`, `CONTEXT.md`, `NOTES-DE-VERSION.md`, `skills/**/SKILL.md`, `skills/**/references/**/*.md`. Raison : dans ce dépôt, le texte des skills est la documentation que lisent les sessions ; une information recopiée d'un skill à l'autre y fait le même tort qu'ailleurs.
- **A-2 — La table « quelle information va où »**, pour ce dépôt :
  - glossaire : `CONTEXT.md` (ligne « Glossaire : » de la fiche, A-9) ;
  - règle métier : sans objet, le plugin n'en porte aucune (`README.md`, l. 5) ; une règle de méthode vit dans le `SKILL.md` du skill qui la porte, et se cite ailleurs par le nom du skill et sa section ;
  - ADR : `docs/adr/` ;
  - spec : `docs/issues/<slug>/<slug>.spec.md` ; ticket : `docs/issues/<slug>/issues/<N>-<slug>.issue.md` (`docs/agents/issue-tracker.md`) ;
  - carte : `docs/programmes/<nom>.programme.md` pour un programme ; `docs/issues/<effort>/map.md` pour un effort suivi sans programme (`docs/agents/issue-tracker.md`) ;
  - décisions : `P-n` dans la carte du programme (`## Decisions-so-far`), `A-n` dans la spec du chantier (`## Décisions de conception`), comme aujourd'hui ;
  - questions ouvertes : la section `## Fog` de la carte du programme ou de l'effort ; une question au produit propre à une spec, `Q-n` dans cette spec. Pas de `docs/questions-ouvertes.md` : ce dépôt n'a pas de règle qu'une question bloquerait, et un registre de plus serait un second endroit ;
  - méthode et architecture : `docs/agents/` pour ce dépôt, le `SKILL.md` et les références de chaque skill pour la méthode qu'il pose ;
  - maquettes : sans objet ;
  - sources brutes : `docs/issues/*/sources/`.
- **A-3 — Fichiers de règle** : `docs/metier/regles/**/*.md`, qui n'existe pas (le contrôle exige un motif, `documentation.mjs` l. 68-69) ; la partie « redites » du contrôle n'a donc rien à comparer ici, et la relecture juge les redites. **Hors du contrôle des redites** : `skills/**/references/**`, des gabarits posés tels quels dans les projets.
- **A-4 — La nomenclature** est celle de `docs/agents/issue-tracker.md` (numéro par dossier, sans `<TYPE>_<CTX>_<TRI>`) ; les identifiants cités sont `A-n`, `P-n`, le chemin d'un ticket, et `MAJ-agency/skills#<n>` pour une PR.
- **A-5 — Les scripts** (hook et contrôle) sont copiés du skill sous `scripts/agent/` et `scripts/verify/` du dépôt, avec leurs tests ; un banc vérifie que chaque copie est égale, octet à octet, à son original du skill. Le hook se branche dans `.claude/settings.json`. Le contrôle entre dans la CI avec la consolidation, pas avant (`consolidation.md` § 5) : un job `documentation` (checkout `fetch-depth: 0`, `node scripts/verify/documentation.mjs --base "origin/$BASE"`), ajouté aux `needs` du job `bancs` et à sa condition. La pose ne change pas la version du plugin.
- **A-6 — La consolidation** suit `consolidation.md`, jouée par l'architecte, une PR, zone par zone : `CONTEXT.md`, `docs/adr/`, chaque dossier de `docs/issues/` avec sa carte de `docs/programmes/`, `docs/agents/`, les index générés (aucun dans ce dépôt), `CLAUDE.md` et `README.md`. Les sous-agents rédigent une zone ; l'architecte relit, commite et pousse.
- **A-7 — Le texte des skills** (`skills/**`) est dans les chemins du hook dès le ticket 1, mais hors de cette consolidation : il est vaste, et chaque ticket qui touche un skill le relit désormais sous la fiche. Un ticket à part le consolidera si le contrôle ou la relecture y trouvent des redites.

- **A-8 — Les dossiers des recherches** (marque « les dossiers de la documentation » de la fiche) : `docs CLAUDE.md README.md CONTEXT.md NOTES-DE-VERSION.md skills --include=*.md`. Les contrôles de la fiche : `pnpm test`, `node scripts/verify/documentation.mjs`, `node scripts/attribution.mjs`, `graphify update .`. Les exemples du gabarit (« Comment citer ») restent tels quels : seules les marques se remplissent (skill `documenter`, « Poser dans un dépôt »).
- **A-9 — Le contrôle lit le nom du glossaire dans la fiche** (ligne « Glossaire : »), `GLOSSARY.md` par défaut (ticket 1, version mineure du plugin). Raison : aujourd'hui il ne juge que `GLOSSARY.md` ; le glossaire de ce dépôt, `CONTEXT.md` (méthode de Matt Pocock, `docs/agents/domain.md`), ne serait jamais contrôlé, sans que rien ne le dise. Écarté : renommer `CONTEXT.md` (198 renvois, et la méthode qui le nomme) ; ne rien contrôler ici (le contrôle tournerait vert sans rien lire).
- **A-10 — Le skill se charge dans les sessions de ce dépôt** par le plugin que le script de l'environnement installe (constaté : chaque session lancée sur `skills` depuis le 2026-12-02 a dit sa version du plugin). Une session sans le plugin l'installe (`architecte/references/lancement.md`, ligne « Skills : »), sinon le hook la bloque, à raison.
- **A-11 — Les copies et `.prettierignore`** : ce dépôt n'a ni `.prettierignore` ni `scripts/docs/poses-du-plugin.mjs` ; le banc d'égalité de A-5 en tient lieu.
- **A-12 — Un ticket clos est un relevé** (2026-12-15). Dans `docs/issues/`, la consolidation corrige, selon les huit catégories, les cartes, `map.md`, les tickets ouverts et la spec d'un effort qui a encore un ticket ouvert. Un ticket `Fait`, `wontfix`, `resolved` ou `Repris` garde son corps : il dit ce qui a été demandé et fait à sa date. Seule sa ligne `Status:` se corrige si elle est fausse. Il en va de même de la spec d'un effort dont tous les tickets sont clos, et des relevés, rapports, mesures et passations. Dans une carte, la fiche et l'état des chantiers disent l'état d'aujourd'hui ; le journal reste tel qu'il a été écrit. À l'inverse, un ticket ouvert dont le travail est livré passe à `Fait`, avec sa PR. Raison : réécrire un ticket clos d'après l'état d'aujourd'hui changerait ce qu'il atteste, et les 60 000 lignes de `gouverner-nos-boucles` ne se relisent pas en une PR. Écarté : tout relire (une PR qu'aucune relecture ne peut juger) ; ne relire que les specs (les statuts faux resteraient).

## Question au produit

- **P-1 — 2026-12-15, le produit : « lance un capitaine et gèle la documentation ».** Q-1 tranchée : gel des écritures de documentation dans `skills`, annoncé aux architectes en activité le jour même, levé à la fusion de la PR du ticket 3. Les PR de documentation déjà ouvertes finissent ; une PR qui touche la documentation et n'est pas de ce chantier attend la levée. Écrit dans cette spec, tickets 2 et 3.
- _(tranchée, P-1)_ **Q-1 — Le gel.** La consolidation touche presque toute la documentation de `skills`, pendant une durée de l'ordre d'une journée de sessions. Pendant ce temps, une autre session qui écrit dans `docs/` se met en conflit avec elle. Recommandation : geler les écritures de documentation dans `skills` le temps de la consolidation, en prévenant les architectes en activité. Sans gel, chacun se met à jour après la fusion. Ce dépôt n'a pas de relecture indépendante à suspendre (pas de `.claude/chaine.json`).

## Les tickets, dans l'ordre

| Ticket | Objet | Modèle |
| --- | --- | --- |
| [1](issues/1-glossaire-lu-dans-la-fiche.issue.md) | Le contrôle lit le nom du glossaire dans la fiche (plugin, mineure) | sonnet |
| [2](issues/2-fiche-hook-controle.issue.md) | La fiche, le hook, le contrôle (hors CI) dans `skills` | sonnet |
| [3](issues/3-consolidation.issue.md) | La consolidation, zone par zone, et l'entrée du contrôle dans la CI | l'architecte |

## Hors périmètre

- Le texte des skills (A-7).
- La documentation des projets : chacun la pose par son architecte (`architecte` § 8, « La repose de la documentation »).
