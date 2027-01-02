# Le type `SCR` dans la nomenclature

Status: Fait — PR #427
Type: task
Modèle: sonnet — une liste à compléter partout où elle est écrite ; les endroits sont relevés ci-dessous et des bancs d'égalité gardent les copies.
Blocked by: —
Dépendances: aucune nouvelle
Fichiers chauds: `skills/monorepo/socle-monorepo/references/` (`scripts/docs/identifiants.mjs`, `scripts/docs/identifiants.test.mjs`, `scripts/docs/next-id.test.mjs`, `methode/nomenclature.md`, `adr/ADR_ALL_ARC-1-identifiants-types-et-contextes.md`, `CONTENU.md`, `racine/CLAUDE.md`), `skills/chaine/documenter/references/scripts/verify/` (`documentation-regles.mjs`, `documentation.test.mjs`), `skills/chaine/tickets/references/scripts/docs/` (`renvois.mjs`, `renvois.test.mjs`), `skills/chaine/revue-de-ticket/scripts/contexte-ticket.mjs`, `skills/chaine/revue-de-ticket/scripts/contexte-ticket.test.mjs`, `scripts/verify/` (`documentation-regles.mjs`, `documentation.test.mjs`), `scripts/depot-public.mjs`, `scripts/depot-public.test.mjs`, `paquet/`, `skills/chaine/tickets/scripts/empreintes.json`, `README.md`, `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`

Spec : [`../maquette.spec.md`](../maquette.spec.md), fait 7, `A-14`, `A-20`. Décision du produit : `P-14`.

## Le besoin

Un écran se cite par son identifiant, comme une règle ou une spec. Aucun script ne lit encore `SCR_ALL_LIC-3` : il n'est ni numéroté, ni retrouvé, ni jugé par les contrôles.

## Où

| Fichier | Ce qui change |
| --- | --- |
| `socle-monorepo/references/scripts/docs/identifiants.mjs` | `TYPES`, et les commentaires qui comptent ou nomment les types |
| `paquet/scripts/docs/identifiants.mjs` | la même chose : copie gardée égale par `scripts/copies-du-paquet.test.mjs` |
| `documenter/references/scripts/verify/documentation-regles.mjs`, et ses copies `scripts/verify/` et `paquet/scripts/verify/` | `TYPES` ; leur banc `documentation.test.mjs` a la même copie sous `scripts/verify/` |
| `tickets/references/scripts/docs/renvois.mjs`, et sa copie du paquet | le seul commentaire qui nomme « un ADR, un DSG ou un DOC » ; aucun code |
| `scripts/depot-public.mjs`, règle du contexte | le motif en dur |
| `revue-de-ticket/scripts/contexte-ticket.mjs` | la table des libellés de type, et les commentaires qui nomment `ADR, DSG, DOC` |
| `socle-monorepo/references/methode/nomenclature.md` | le tableau des types, l'arborescence, le tableau des noms de fichiers |
| `socle-monorepo/references/` : l'ADR `ADR_ALL_ARC-1`, `CONTENU.md`, `racine/CLAUDE.md` ; `README.md` | la liste ou le nombre des types |

`next-id.mjs`, `renvois.mjs`, `coherence-doc.mjs` et `identifiant.mjs` (skill `fusionner`) lisent la grammaire d'`identifiants.mjs` : aucun changement de code attendu. Un endroit de plus, trouvé en codant, se corrige dans cette PR et se note sous `## Comments`.

## Décisions

1. **`SCR` se place après `DSG`** dans chaque liste : `RULE`, `SPEC`, `ADR`, `DSG`, `SCR`, `DOC`, `REQ`.
2. **Un écran n'a pas d'index.** `SCR_ALL_LIC-3.02` n'est pas un identifiant : seule une spec en porte un.
3. **La recherche d'un écran est celle d'une ADR** : le fichier de `docs/**` dont le nom commence par `<ID>-`. Une planche, dont le nom commence par `<ID>.`, n'est donc pas prise pour la fiche.
4. **Le libellé du type**, dans `contexte-ticket.mjs`, est « écran ».
5. **La nomenclature** dit ce que désigne le type (un écran, sa fiche) et où il vit (`docs/design/ecrans/<ctx>/`). Elle ne décrit ni la fiche ni les planches. La ligne `DSG` y perd le mot « planche » et garde la charte et les jetons.
6. **Versions** : mineure suivante du plugin et du paquet, prises sur `main` au moment de livrer. Un projet qui ne repose rien ne change pas ; la note dit de reposer ensemble `identifiants.mjs`, `documentation-regles.mjs`, `renvois.mjs` et `contexte-ticket.mjs`, avec leurs tests dans un projet qui les a encore. Raison : l'ancien test d'`identifiants.mjs` fige la liste, et l'ancien `contexte-ticket.mjs` n'a pas de libellé pour un écran.

## Surfaces

| Surface | Preuve |
| --- | --- |
| `SCR_ALL_LIC-3` et `SCR_NORD_LIC-05` se lisent ; `SCR_ALL_LIC-3.02` et `SCR_LIC-3` rendent `null` | `identifiants.test.mjs` « chacun des sept types se lit » |
| Un fichier `SCR_ALL_LIC-3-contrat.md` rend son identifiant ; `identifiantsCites` trouve `SCR_ALL_LIC-3` dans une phrase | `identifiants.test.mjs`, tests existants étendus |
| `next-id.mjs SCR ALL LIC` rend 1 sans écran, puis 4 après `SCR_ALL_LIC-3-contrat.md` | `next-id.test.mjs`, test neuf |
| Un renvoi vers un écran : trouvé, introuvable, à côté d'une planche `SCR_ALL_LIC-3.normal.html` | `renvois.test.mjs`, test existant étendu |
| Un ticket qui cite un écran reçoit sa fiche sous le libellé « écran » | `contexte-ticket.test.mjs`, test existant étendu |
| Un `SCR_…` dans une entrée du glossaire est refusé comme un renvoi | `documentation.test.mjs` (skill `documenter` et sa copie), test « renvois : les types de la nomenclature » étendu |
| Un `SCR_` à contexte non admis est refusé dans ce dépôt ; `SCR_NORD_LIC-1` passe | `scripts/depot-public.test.mjs`, test existant étendu |
| Les copies du plugin, du dépôt et du paquet sont égales | `scripts/copies-documenter.test.mjs` pour le dépôt, `scripts/copies-du-paquet.test.mjs` pour le paquet, inchangés |
| La CLI Anchorpost indexe un dépôt qui contient un `SCR_…` cité et une fiche d'écran, sans erreur nouvelle | essai joué hors du dépôt, commande et sortie sous `## Comments` ; sans test : la CLI vit dans un autre dépôt |

## Vérification

- `pnpm test` à la racine, aucun banc sauté ni assoupli.
- `git grep -nE "DSG" -- skills scripts paquet README.md` : chaque liste de types trouvée porte `SCR`.
- `node scripts/verify/documentation.mjs --base origin/main`, `node scripts/attribution.mjs`, `graphify update .`

## Hors périmètre

- La fiche d'écran, son contrôle et l'index inverse : ticket 2. L'image d'une planche : ticket 3.
- La ligne `Maquette:` et le gate `tickets`.
- `SKILL.md` de `tickets`, `socle-chaine-de-production` et `socle-monorepo`.

## Comments

- 2027-01-01 — Relu seul avant le code : trois bloquants et un doute, tous corrigés dans le ticket — maj-skills:axe-de-relecture, Sonnet.
- 2027-01-02 — Endroits trouvés en codant, au-delà de `## Où` : la portée de l'ADR `ADR_ALL_ARC-1` posée par le socle nomme aussi les écrans ; `paquet/index.mjs` et `paquet/index.test.mjs` portent la version du paquet ; la décision 3 de `docs/issues/standard-documentation/standard-documentation.spec.md` comptait six types, elle renvoie au septième.
- 2027-01-02 — Essai Anchorpost, CLI `@maj-agency/anchorpost` 2.0.5, sur un dépôt jouet hors de ce dépôt (données fictives). `anchorpost index .` puis `anchorpost check .`, sans puis avec `SCR_ALL_LIC-1` : une fiche sous `docs/design/ecrans/all/`, une planche `docs/design/planches/SCR_ALL_LIC-1.normal.html`, une citation dans la spec (section `## Écrans`) et une dans l'énoncé de la règle. Les deux fois : `index` sort en 0, `check` rend « Sources et index conformes. Fiabilité : 0 erreur(s), 1 avertissement(s). » et sort en 0 ; l'avertissement, le même, porte sur le registre des trigrammes absent du jouet. Seul écart entre les deux index : la phrase ajoutée à l'énoncé. La CLI n'indexe pas la fiche d'écran (chantier 3) et ne la refuse pas.
- 2027-01-02 — Revue de ticket sans contrat de chaîne : critères du socle pour l'axe Règles, contexte assemblé à la main. Trois écarts à corriger, corrigés ; section dans la PR.
- 2027-01-02 — Autre endroit trouvé en codant : `skills/chaine/revue-de-ticket/references/CONTENU.md`, la liste des identifiants cités. Contre-relecture : les écrans ajoutés à `scripts/renvois-et-contexte.test.mjs` et à deux tests de `renvois.test.mjs`.
