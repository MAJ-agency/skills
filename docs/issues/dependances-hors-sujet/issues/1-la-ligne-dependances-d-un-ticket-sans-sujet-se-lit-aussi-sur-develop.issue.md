# La ligne `Dépendances:` d'un ticket sans sujet se lit aussi sur `develop`

Status: needs-triage
Type: défaut
Modèle: opus — une garde de sécurité : une lecture trop large laisserait une session s'accorder elle-même un paquet.
Blocked by: aucun
Dépendances: —
Fichiers chauds: `skills/chaine/socle-chaine-de-production/references/agent/garde-commandes.mjs`, `skills/chaine/socle-chaine-de-production/references/agent/regles.mjs`, leurs bancs `garde-commandes.test.mjs` et `regles.test.mjs`, `skills/chaine/socle-chaine-de-production/references/docs-agents/chaine-de-production.md`, `skills/chaine/socle-chaine-de-production/references/fragments/claude-md-fusion.md`, `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`

Spec : [`../dependances-hors-sujet.spec.md`](../dependances-hors-sujet.spec.md).

## Le besoin

Un paquet accordé sur la ligne `Dépendances:` d'un ticket, fusionnée sur `develop`, doit s'installer sans blocage, même si le ticket n'a pas de sujet et même si la copie locale du dépôt n'a que la branche de la session.

## Le relevé

Rejoué le 2026-12-26 sur un dépôt jouet, avec le hook de `main` à `cf53d35` (plugin 10.2.0) et la commande `pnpm add leaflet` :

| Où est la ligne `Dépendances: leaflet` | Copie locale | Résultat |
| --- | --- | --- |
| `develop`, et un sujet créé depuis `develop` | avec la branche du sujet | passe |
| `develop`, et un sujet créé depuis `develop` | sans la branche du sujet | refusé |
| `develop`, aucun sujet sur `origin` | à jour | refusé |
| le sujet que le ticket déclare | sans la branche du sujet | refusé |

Les trois refus sont le défaut. Dans le projet qui l'a remonté, le hook posé accepte la commande dès que les branches de sujet sont récupérées. La copie de la session bloquée n'a pas pu être examinée : qu'il lui manquait ces branches est la cause probable, non prouvée.

## Où

- `garde-commandes.mjs`, `dependancesPrevues` (l. 114) : elle parcourt `refs/remotes/origin/sujet/` dans la copie locale et saute toute branche absente ou en retard sur `origin`. Appelant réel : `decisionCommande`, appelée en fin de fichier par le hook `PreToolUse` sur `Bash`.
- `regles.mjs` :
  - `dependancesDuTicket` (l. 263), qui choisit la copie qui fait foi ;
  - `RAISON_DEPENDANCE` (l. 167), rendue par `decisionCommande` (l. 3095) et par la lecture `LECTURE_7_9` (l. 3673).
- `docs-agents/chaine-de-production.md` (l. 78) et `fragments/claude-md-fusion.md` (l. 12) : les phrases qui disent où la ligne se lit.

## Décisions

`A-1` à `A-4` de la spec. Ce qui suit les applique.

1. **Un seul `git ls-remote --heads origin`** donne le sommet de `develop` et ceux des sujets. Les commits absents de la copie locale se récupèrent en un seul `git fetch --no-tags --no-write-fetch-head origin <commit>…`, sans destination.
2. **La lecture se fait à ces sommets**, jamais par une branche locale. La copie de `develop` est passée à `dependancesDuTicket` à part des copies des sujets, pour que la fonction reste pure.
3. **Le contrôle de `.npmrc` et de `pnpm-workspace.yaml`** compare au même sommet de `develop`. Il ne change pas autrement.
4. **`dependancesPrevues` rend `null`** quand la ligne ne se lit pas, et une liste, même vide, quand elle se lit. Les deux messages de `A-4` suivent cette différence. Une option qui change la source garde le message de la ligne illisible, qui la nomme.
5. **`develop` absente d'`origin`** : la lecture sur les sujets seule, comme aujourd'hui.

## Surfaces

Bancs : `garde-commandes.test.mjs` (GC) sur le dépôt jouet, `regles.test.mjs` (R) pour les fonctions pures.

| Comportement | Preuve |
| --- | --- |
| ligne sur `develop`, aucun sujet sur `origin` : `pnpm add leaflet` passe, `zod` est refusé | GC, nouveau, rouge sur `main` |
| ligne sur `develop`, branches de sujet absentes de la copie locale : passe | GC, nouveau, rouge sur `main` |
| sujet déclaré, sa branche absente de la copie locale : passe | GC, nouveau, rouge sur `main` |
| sujet déclaré, sa branche en retard sur `origin` : la ligne du sommet d'`origin` fait foi | GC, nouveau, rouge sur `main` |
| la récupération d'un commit ne crée ni ne déplace aucune branche locale | GC, nouveau : `git for-each-ref` identique avant et après |
| sujet déclaré, paquet présent sur la seule copie de `develop` : refusé | GC et R, nouveaux |
| sujet déclaré par la seule copie de `develop`, ou par la spec sur `develop` : ce sujet fait foi | R, nouveau |
| sans sujet déclaré, paquet absent de `develop` mais présent sur toutes les copies des sujets : passe | GC, « ticket du sujet avec Dépendances: `leaflet` → pnpm add leaflet passe, zod est refusé », inchangé |
| ligne écrite par la session dans son arbre ou sur sa branche : refusé | GC, « ticket modifié dans l’arbre de travail ou sur la branche, pas sur le sujet → refusé », inchangé |
| `refs/remotes/origin/develop` déplacée à la main vers un commit qui porte la ligne : refusé | GC, nouveau |
| `origin` injoignable : refusé, avec le message de la ligne illisible | GC, nouveau |
| paquet absent d'une ligne lue : refusé, avec le message du paquet absent | GC, nouveau |
| les phrases de la méthode et du fragment | sans test : texte de documentation, qu'aucun test ne juge ; relu par l'axe Documentation de la revue de ticket |

## Vérification

`node --test skills/chaine/socle-chaine-de-production/references/agent/garde-commandes.test.mjs skills/chaine/socle-chaine-de-production/references/agent/regles.test.mjs`, puis `pnpm test`. Une note de version dit aux projets de reposer `scripts/agent/`. Un projet dont la copie du hook a divergé (il récupère déjà un sujet en retard) garde ce comportement par `A-3`.

## Comments

- 2026-12-26 — Écrit par l'architecte d'un projet, à la demande du responsable du produit. Reste avant `ready-for-agent` : l'accord de l'architecte du plugin sur `A-1` à `A-4`, puis la relecture du ticket seul (`revue-de-ticket avant`).
