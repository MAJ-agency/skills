# La ligne `Dépendances:` d'un ticket sans sujet se lit aussi sur `develop`

Status: ready-for-agent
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
  - `RAISON_DEPENDANCE` (l. 167), rendue par `decisionCommande` (l. 3097) et par la lecture `LECTURE_7_9` (l. 3784).
- `docs-agents/chaine-de-production.md` (l. 78) et `fragments/claude-md-fusion.md` (l. 12) : les phrases qui disent où la ligne se lit.

## Décisions

`A-1` à `A-4` de la spec. Ce qui suit les applique.

1. **Un seul `git ls-remote --heads origin`** donne le sommet de `develop` et ceux des sujets. Les commits absents de la copie locale se récupèrent en un seul `git fetch --no-tags --no-write-fetch-head origin <commit>…`, sans destination, avec un délai propre de 30 s, sous les 60 s du hook : dans une copie neuve d'un projet, récupérer onze sujets a pris 11 s, au-delà des 10 s des autres appels.
2. **La lecture se fait à ces sommets**, jamais par une branche locale. La copie de `develop` est passée à `dependancesDuTicket` à part des copies des sujets, pour que la fonction reste pure. Plusieurs copies du ticket sur `develop` : seuls comptent les paquets que toutes prévoient, comme pour les copies d'un sujet.
3. **Le contrôle de `.npmrc` et de `pnpm-workspace.yaml`** compare au même sommet de `develop`. Un sommet qui ne se lit pas vaut une ligne illisible. Il ne change pas autrement.
4. **`dependancesPrevues` rend `null`** quand la ligne ne se lit pas, et une liste, même vide, quand elle se lit. Les deux messages de `A-4` suivent cette différence. Une option qui change la source garde le message de la ligne illisible : un texte fixe, qui cite cette cause parmi les autres, sans recopier l'option passée. `LECTURE_7_9` choisit entre les deux mêmes messages ; rien d'autre n'y change.
5. **`develop` absente d'`origin`** : ligne illisible, donc refus, même si un sujet prévoit le paquet, car le contrôle de la décision 3 n'a rien à quoi comparer.
6. **Des sujets différents déclarés** par les copies des sujets et par celle de `develop` : ligne illisible, donc refus, comme pour deux copies de sujets qui se contredisent. La spec n'est lue que si aucune copie du ticket, `develop` comprise, ne déclare de sujet ; la même règle vaut entre ses copies.

## Surfaces

Bancs : `garde-commandes.test.mjs` (GC) sur le dépôt jouet, `regles.test.mjs` (R) pour les fonctions pures.

| Comportement | Preuve |
| --- | --- |
| ligne sur `develop`, aucun sujet sur `origin` : `pnpm add leaflet` passe, `zod` est refusé | GC, nouveau, rouge sur `main` |
| ligne sur `develop`, branches de sujet absentes de la copie locale : passe | GC, nouveau, rouge sur `main` |
| aucun sujet déclaré, une copie de sujet est lue et ne prévoit pas le paquet, celle de `develop` le prévoit : passe | GC et R, nouveaux |
| sujet déclaré, sa branche absente de la copie locale : passe | GC, nouveau, rouge sur `main` |
| sujet déclaré, sa branche en retard sur `origin` : la ligne du sommet d'`origin` fait foi | GC, nouveau, rouge sur `main` |
| la récupération d'un commit ne crée ni ne déplace aucune branche locale | GC, nouveau : `git for-each-ref` identique avant et après |
| sujet déclaré, paquet présent sur la seule copie de `develop` : refusé | GC et R, nouveaux |
| sujet déclaré par la seule copie de `develop` : ce sujet fait foi | GC et R, nouveaux |
| sujet déclaré par la seule spec sur `develop` : ce sujet fait foi | GC et R, nouveaux |
| les copies des sujets et celle de `develop` déclarent deux sujets différents : refusé, avec le message de la ligne illisible | GC et R, nouveaux |
| aucune copie du ticket ne déclare de sujet, et les copies de la spec en déclarent deux différents : refusé | R, nouveau |
| le ticket a deux copies sur `develop` : un paquet présent sur une seule est refusé, un paquet présent sur les deux passe | GC et R, nouveaux |
| `develop` absente de la copie locale, puis en retard sur `origin` : la ligne du sommet d'`origin` fait foi | GC, nouveau, un cas pour chacune |
| `.npmrc` ou `pnpm-workspace.yaml` différent du sommet de `develop` sur `origin`, mais égal à la copie locale en retard : refusé, avec le message de la ligne illisible | GC, nouveau, un cas par fichier |
| `develop` absente d'`origin`, paquet prévu sur un sujet : refusé, avec le message de la ligne illisible | GC, nouveau |
| sans sujet déclaré, paquet absent de `develop` mais présent sur toutes les copies des sujets : passe | GC, « ticket du sujet avec Dépendances: `leaflet` → pnpm add leaflet passe, zod est refusé », inchangé |
| ligne écrite par la session dans son arbre ou sur sa branche : refusé | GC, « ticket modifié dans l’arbre de travail ou sur la branche, pas sur le sujet → refusé », inchangé |
| `refs/remotes/origin/develop` déplacée à la main vers un commit qui porte la ligne : refusé | GC, nouveau |
| une branche dont le nom finit par `refs/heads/develop` ou `refs/heads/sujet/<nom>`, que `git ls-remote` rend aussi : elle ne compte pas | GC, nouveau |
| la ligne `Sujet:` du ticket est sous une section, hors de l'en-tête : `develop` n'accorde rien | R, nouveau |
| `origin` injoignable : refusé, avec le message de la ligne illisible | GC, nouveau |
| `git ls-remote` répond, puis la récupération d'un commit échoue : refusé, avec le message de la ligne illisible | GC, nouveau |
| une option qui change la source (`--registry`) : refusé, avec le message de la ligne illisible | GC, nouveau |
| `LECTURE_7_9` : le message du paquet absent pour une liste, celui de la ligne illisible pour `null` | R, nouveau |
| paquet absent d'une ligne lue : refusé, avec le message du paquet absent | GC, nouveau |
| les phrases de la méthode et du fragment | sans test : texte de documentation, qu'aucun test ne juge ; relu par l'axe Documentation de la revue de ticket |

## Vérification

`node --test skills/chaine/socle-chaine-de-production/references/agent/garde-commandes.test.mjs skills/chaine/socle-chaine-de-production/references/agent/regles.test.mjs`, puis `pnpm test`. Une note de version dit aux projets de reposer `scripts/agent/`. Un projet dont la copie du hook a divergé (il récupère déjà un sujet en retard) garde ce comportement par `A-3`.

## Comments

- 2026-12-26 — Écrit par l'architecte d'un projet, à la demande du responsable du produit.
- 2026-12-29 — Le responsable du produit valide `A-1` à `A-4`. Relu dans le code de `main` à `1cc4408` (plugin 10.9.0) : la lecture n'a pas changé, les numéros de ligne sont à jour.
- 2026-12-29 — Relu seul avant le code, deux passages (maj-skills:axe-de-relecture, Sonnet) : douze bloquants, tous corrigés dans le ticket (huit lignes de `## Surfaces` manquantes ou incomplètes, quatre lectures ambiguës tranchées par les décisions 2, 4, 5 et 6). Les corrections du second passage n'ont pas eu de troisième passage.
- 2026-12-30 — Codé. Trois ajouts au ticket : le délai de la récupération (décision 1), et deux lignes de `## Surfaces` (les noms de branche que `git ls-remote` rend en trop, la ligne `Sujet:` hors de l'en-tête). Limite d'`A-1` : quand la relecture d'un projet est suspendue, une session peut faire fusionner sur `develop` la ligne qui l'autorise, comme elle le peut déjà sur un sujet par une sous-PR ; à trancher par le responsable du produit.
