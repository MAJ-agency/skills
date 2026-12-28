# Ce que contient le skill anchorpost, et pourquoi

## `manifest.json`

Le squelette du manifeste, écrit à la main par un humain et jamais généré après `init`. Il porte ce que les sources ne disent pas : le nom et le pitch du projet, ses publics, ses contextes (identifiant, nom, chemin des sources quand il sort de la convention, plancher), ses regroupements EPIC facultatifs (un domaine qu'aucun ne liste va dans « Technique », avec un avertissement ; `@maj-agency/anchorpost` ≥ 1.1.0), les documents à rendre tels quels, la table nom → rôle. Clés en anglais, comme le schéma pivot d'Anchorpost (la spec du schéma pivot du produit, version 3, CLI ≥ 2.0.0) : un seul vocabulaire des fichiers du projet jusqu'à l'écran. Le plancher compte les règles prouvées et les partielles (`floor { date, proven, partial }`), et `sufficiency` vaut `observe` jusqu'à la décision du produit.

## `rules/anchorpost.md`

La fiche chargée dès qu'un agent touche `docs/**` ou `anchorpost/**`. Elle dit comment écrire pour être lu : une règle est un fichier à en-tête YAML ; la validation est humaine, la réalisation se lit dans les tests ; la criticité et les cas attendus (pivot 3), l'étiquette `[RULE_<CTX>_<TRI>-<n>]` et l'étiquette de cas `[RULE_<CTX>_<TRI>-<n>#<cas>]` ; ce que dit `anchorpost compare` ; les en-têtes `Type:`, `Règles:` et `Prouve:` ; les demandes ; l'index qu'on régénère et qu'on n'édite jamais. Elle tient en moins de deux cents lignes (`budget-contexte`).

## `scripts/verify/anchorpost.mjs`

Un relais d'une ligne vers `pnpm anchorpost:check`, pour que `.claude/chaine.json` et le hook de fin de tour trouvent le gate comme les autres, sous `scripts/verify/`. La vérification elle-même est dans le paquet, versionnée : un changement de la liste rouge est une version du paquet, pas un patch dans chaque dépôt.

## `adr/ADR_ALL_ARC-N-index-anchorpost.md`

La décision pour le projet : son index est commis dans son dépôt, généré et vérifié par un paquet privé de l'organisation, lu par Anchorpost sans calcul ; la CLI reste hors ligne. Les alternatives écartées (calcul côté serveur, scripts copiés) sont celles du grilling d'Anchorpost (`ARC-11`, `ARC-13` de ce dépôt-là, sous sa forme d'avant le standard tant qu'il n'a pas migré), reprises ici pour que le projet n'ait pas à les rejouer ; le paquet public est écarté par `ADR_ALL_ARC-24` d'Anchorpost.

## `fragments/`

- `admin.md` — ce qu'un administrateur fait à la main : le renvoi à la case de l'accès au paquet, la création de l'espace, le passage à `enforce` décidé par le produit. Jamais une valeur.
- `claude-md-routing.md` — la ligne de la carte d'orientation de `CLAUDE.md` qui renvoie à la fiche et au manifeste.
- `readme-ou-vit-quoi.md` — les deux lignes de l'arbre du `README.md` pour `anchorpost/`.
