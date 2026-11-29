# Socles à jour — carte du programme

Les skills socles posent un projet neuf avec des outils à jour et une CI qui tourne. Cette carte est la mémoire durable de l'architecte : une session cloud repart d'un conteneur neuf, seul ce qui est commité survit. Une session de suite lit cette carte, puis la source, et reprend à la phase écrite sans reposer une question tranchée.

## Fiche

Phase: grilling — relevés des deux chantiers en cours (versions posées par les socles ; modèle CircleCI)
Responsable: Guillaume Jauffret
Architecte: session_012xRpgY28PcJUfmR4Lg2MKV (lancée le 2026-11-29 par l'architecte du programme Atalian, session_012xRpgb5F17FY3VXCRhGVRk, par qui passent les questions au produit ; mode « Auto » ; dépôts `skills`, `atalian-offer-generator` et `anchorpost` en lecture)
Objectif: les skills socles posent un projet neuf avec des outils à jour et une CI qui tourne.
Dépôts: `MAJ-agency/skills` (les sept skills socles, leurs gabarits, scripts et tests) ; lus comme modèles, sans écriture : `MAJ-agency/atalian-offer-generator` (develop), `MAJ-agency/anchorpost` (PR #434) ; `MAJ-agency/fedora` non attaché (l'ajout a été refusé à cette session le 2026-11-29).
Source: le prompt de lancement de cette session (2026-11-29), résumé dans `## Source` — entrée brute, ni spec ni décision.
Capitaines: `skills` : à lancer à la première PR prête (procédure d'un dépôt sans la chaîne), sauf si un capitaine en vie tient déjà la file
Relecteurs: `skills` : absent (dépôt sans la chaîne)

## Source

Prompt de lancement, 2026-11-29. Décidé par le produit le 2026-11-29 (option A, deux chantiers en parallèle) :

1. **Versions des socles** (Sonnet) : relever toutes les versions que posent `socle-monorepo`, `socle-nest-hexagonal`, `socle-web-next`, `socle-mobile-expo`, `socle-contrats`, `socle-tests` et `socle-chaine-de-production` ; les monter aux dernières majeures compatibles entre elles ; prouver sur un dépôt jouet (monorepo neuf posé par les skills, `pnpm check` vert) ; une version qui ne passe pas reste, avec sa raison écrite ; règle ajoutée aux socles : toute dépendance optionnelle (peer) qu'un outil exige est déclarée explicitement. Déclencheur : sur `atalian-offer-generator`, vitest 2 → 4 ne démarre pas (vite peer optionnel, seul vite 5.4.21 résolu, tiré par unplugin-swc) ; le produit y a accordé `vite ^7` en devDependency (ticket SPEC_ALL_SOC-1.15 d'atalian).
2. **CI CircleCI dans `socle-chaine-de-production`** (Opus) : GitHub Actions ne démarre plus aucun job dans l'organisation depuis le 2026-11-26 ; le socle doit poser la CI CircleCI éprouvée (modèles : `fedora` develop, `.circleci/config.yml`, `scripts/ci/`, ADR_ALL_ARC-89 ; `atalian-offer-generator` PR #8, ADR_ALL_ARC-15, `.circleci/config.yml`, `scripts/ci/perimetre.mjs`, `scripts/verify/circleci-durcie.mjs`, `scripts/verify/circleci-valider.mjs`, mode CHECK_DOC_SEULE de `scripts/check.mjs` ; PR `anchorpost#434`). Leçons : organisation CircleCI OAuth (aucun déclencheur à poser, « Only build pull requests » décoché, workflow `pr` sur toute branche hors develop/main, PR lue par l'API GitHub avec un jeton du contexte `<dépôt>-github-lecture`, `pret` faux arrête tout vert) ; un job exclu ne publie aucun statut ; job `commits` avec `pnpm install` puis `pnpm exec` ; durcissement par le gate `circleci-durcie` ; les scripts et gates du socle qui lisent `.github/workflows/` sont à adapter.

## Chantiers

Les deux en parallèle (P-1).

| n°  | Chantier | Dépôt | Spec | Carte | Conducteur | État |
| --- | -------- | ----- | ---- | ----- | ---------- | ---- |
| 1   | Versions des socles | `skills` | à écrire | sans carte de chantier (A-1) | l'architecte (A-1) | relevé en cours |
| 2   | CI CircleCI du socle de la chaîne | `skills` | à écrire | sans carte de chantier (A-1) | l'architecte (A-1) | relevé en cours |

## Decisions-so-far

Décisions du produit :

- P-1 — (2026-11-29, avant l'ouverture) Option A : deux chantiers en parallèle, « Versions des socles » sur Sonnet, « CI CircleCI » sur Opus. Une version qui ne passe pas reste, avec sa raison écrite. Toute dépendance optionnelle qu'un outil exige est déclarée explicitement.

Décisions de l'architecte :

- A-1 — Pas de conducteur ni de sujet : des tickets hors chantier lancés par l'architecte, comme dans les programmes précédents de `skills`. Raison : le dépôt `skills` n'a pas la chaîne (ni `develop`, ni `.claude/chaine.json`).
- A-2 — Les modèles des dépôts tiers sont relevés par l'architecte et recopiés dans la spec du chantier 2 (extraits et chemins). Raison : une session lancée par `create_session` ne reçoit que le dépôt `skills`.
- A-3 — La première PR livrée prend la version suivante de `main`, l'autre se remet à jour avec `main` et prend la suivante. Raison : les deux chantiers touchent les mêmes fichiers de version du plugin.

## Fog

- `fedora` n'est pas lisible par cette session : ce que son `.circleci/config.yml` et ADR_ALL_ARC-89 apportent de plus qu'atalian reste à confirmer.

## Coût

| Rôle | Ticket | Session | Modèle | Contexte max | Coût $ |
| ---- | ------ | ------- | ------ | ------------ | ------ |
| architecte | — | session_012xRpgY28PcJUfmR4Lg2MKV | opus | — | — |

## Passation

(Écrite quand le produit décide de changer d'architecte.)

## Journal

- 2026-11-29 — Programme ouvert par l'architecte du programme Atalian. Plugin installé 8.10.6, marketplace 8.10.6. `graphify` présent, plugin présent, outils de session chargés. Ajout de `fedora` refusé par le contrôle des permissions ; `atalian-offer-generator` (develop, `f26b4a2`) et `anchorpost` (`32091c3`) clonés en lecture. Deux relevés lancés en sous-agents.
