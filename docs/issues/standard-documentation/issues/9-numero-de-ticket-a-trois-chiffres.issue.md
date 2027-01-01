# Un numéro de ticket peut avoir trois chiffres

Status: needs-triage
Type: défaut
Modèle: opus — une grammaire lue par une quinzaine de scripts ; un lecteur oublié perd un ticket sans le dire.
Blocked by: — (à ne pas mener en même temps que le ticket 3 de `tests-des-scripts-copies`, qui touche les mêmes fichiers)
Dépendances: aucune nouvelle
Fichiers chauds: `skills/monorepo/socle-monorepo/references/scripts/docs/` (`identifiants.mjs`, `next-id.mjs`), `skills/chaine/tickets/` (`SKILL.md`, `references/`), `skills/chaine/sujet/scripts/sujet.sh`, `skills/chaine/documenter/references/scripts/verify/documentation-regles.mjs`, `skills/chaine/socle-chaine-de-production/references/`, `scripts/verify/documentation-regles.mjs`, `paquet/`, `skills/chaine/tickets/scripts/empreintes.json`, `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`

Spec : [`../standard-documentation.spec.md`](../standard-documentation.spec.md). Suite du [ticket 8](8-une-seule-grammaire-pour-les-gates-du-socle.issue.md).

## Le défaut

La grammaire des tickets n'admet que deux chiffres (`identifiants.mjs`, l. 37, 44 et 114). Le centième ticket d'une spec n'est pas seulement refusé : plusieurs lecteurs le perdent sans rien dire. Essai joué sur les fonctions du plugin, avec `SPEC_ALL_SOC-1-socle.100.issue.md` :

| Lecture | Résultat |
| --- | --- |
| `lireTicket`, `identifiantDuTicket`, `identifiantDeBranche` | `null` |
| `ticketsCites` sur un titre de commit | aucun ticket |
| `identifiantsCites('SPEC_ALL_SOC-1.100')` | `SPEC_ALL_SOC-1` : le ticket est pris pour sa spec |
| `bloquants('03, 100')` | `.03` seul : un bloquant disparaît |
| `identifiantsEnDouble`, deux slugs pour un même numéro de spec | aucun doublon vu avec `.100`, un avec `.99` |

La limite vient de la décision 5 du [ticket 14 de `capitaine-a-jour-et-teste`](../../capitaine-a-jour-et-teste/issues/14-next-id-lit-develop-les-sujets-et-les-pr-ouvertes.issue.md) : au-delà de 99, `next-id` demande de découper la spec. Cette décision suivait la grammaire ; elle ne la fondait pas.

## Où

Tous les lecteurs trouvés. « `slice` » : la spec est déduite en retirant trois caractères, ce qui devient faux.

| Fichier | Lignes |
| --- | --- |
| `socle-monorepo/…/docs/identifiants.mjs` | 14, 37, 44, 87, 114, 175 ; `slice` : 64, 98 |
| `socle-monorepo/…/docs/next-id.mjs` | 115 à 122 |
| `tickets/references/scripts/verify/coherence-doc.mjs` | 250, 273, 276, 384 ; `slice` : 337, 397, 620 |
| `tickets/references/scripts/verify/tickets-regles.mjs` | 202, 205, 240, 242 |
| `tickets/references/scripts/docs/renvois.mjs` | 352, 414 |
| `tickets/references/scripts/docs/migrer-tickets.mjs` | 61, 92 à 97, 148, 152, 154 |
| `tickets/references/scripts/docs/avancement-regles.mjs` | 37, 39, 51 ; tri par texte : 80 |
| `tickets/references/scripts/docs/vagues.mjs` | tri par texte : 89 |
| `sujet/scripts/sujet.sh` | 259, 276, 1606, 1710, 1770, 1771, 1774 |
| `documenter/…/verify/documentation-regles.mjs`, et sa copie dans `scripts/verify/` | 357 |
| `socle-chaine-de-production/references/agent/garde-commandes.mjs` | `slice` : 140 |
| `paquet/scripts/docs/`, `paquet/scripts/verify/` | les copies des fichiers du skill `tickets` |
| Textes : `tickets/SKILL.md` ; les deux `references/agents/issue-tracker.md` ; `readme-commandes.md` | « deux chiffres » |

La recherche est à rejouer avant le code : ces lignes sont celles de la 10.16.0.

## Décisions

1. **Un index a deux chiffres, puis trois à partir de `100`** : `(?:\d{2}|[1-9]\d{2})`. `1`, `010` et `1000` restent refusés : ce ne sont pas des numéros de ticket. Dans un texte, `identifiantsCites` continue de rendre la spec seule pour ces formes, comme aujourd'hui. Raison : un seul nom par ticket, et aucun fichier existant à renommer.
2. **Écarté : garder la limite et corriger seulement le message.** Découper une spec pour son seul nombre de tickets sépare des décisions qui vont ensemble.
3. **Le motif s'écrit une fois**, exporté par `identifiants.mjs`, et les autres scripts Node l'importent. Un script qui ne peut pas l'importer (`sujet.sh`, `garde-commandes.mjs`, `documentation-regles.mjs`) le recopie, et un banc compare les copies.
4. **Une fonction rend la spec d'un ticket**, et remplace chaque `slice`. Raison : retirer trois caractères à `SPEC_ALL_SOC-1.100` donne `SPEC_ALL_SOC-1.`, une spec qui n'existe pas.
5. **Tout tri de numéros de ticket compare des nombres** : ceux d'`avancement-regles.mjs` et de `vagues.mjs`, et les listes `Blocked by` de `migrer-tickets.mjs` (l. 159) et de `coherence-doc.mjs` (l. 397), et les tickets restants d'`etat` dans `sujet.sh` (l. 1776). Sinon `.100` passe avant `.11`. Seul l'index se compare en nombre : l'ordre des specs entre elles ne change pas.
6. **`next-id` rend `100` après `99`**, et garde son refus en sortie 2 au-delà de `999`. Cette décision remplace, sur ce seul point, la décision 5 du ticket 14 cité plus haut. Ce ticket est fini : il ne se récrit pas, la note de version le dit.
7. **`migrer-tickets.mjs` accepte jusqu'à 999**, comme `next-id` : dans le nom d'un fichier, sous ses deux formes (`100-<slug>.issue.md` et `<TRI>-<n>-<slug>.100.issue.md`), et dans une ligne `Blocked by`. Un fichier au-delà de 999, sous l'une ou l'autre forme, fait sortir en 2 avec son nom ; un nombre au-delà de 999 dans une ligne `Blocked by` n'est pas un numéro et reste dans la phrase.
8. **Les versions** : la mineure suivante du plugin, et celle du paquet, dont les copies doivent rester égales (`scripts/copies-du-paquet.test.mjs`).

## Surfaces

| Surface | Preuve |
| --- | --- |
| `.01`, `.99`, `.100` et `.999` se lisent ; `.1`, `.010` et `.1000` ne sont pas des tickets | `identifiants.test.mjs`, un test neuf par fonction exportée |
| `next-id` : `99` donne `100`, `999` sort en 2 avec le message de découpage | `next-id.test.mjs` : le test « tickets : au-delà de 99, sortie 2 et le message de découpage » devient ces deux cas |
| `Blocked by: 03, 100` rend deux bloquants | `avancement-regles` et `tickets-regles`, leurs bancs |
| Deux slugs pour un numéro de spec, l'un porté par un ticket `.100` : doublon vu | banc de `tickets-regles.mjs` |
| `.11`, `.99`, `.100` sortent dans cet ordre | `avancement.test.mjs`, `vagues.test.mjs`, et pour les listes `Blocked by`, `migrer-tickets.test.mjs` et `coherence-doc.test.mjs` |
| `SPEC_…-10` et `SPEC_…-2` gardent leur ordre d'aujourd'hui | `avancement.test.mjs` |
| `migrer-tickets` convertit un fichier `100` de chaque forme et un `Blocked by` qui cite `100` ; un fichier `1000` de chaque forme sort en 2 ; `1000` dans `Blocked by` reste dans la phrase | `migrer-tickets.test.mjs`, un cas par forme |
| `sujet.sh series`, `regrouper-series` et `etat` avec un ticket `.100` : regroupé avec sa spec, et `.11`, `.99`, `.100` dans cet ordre dans les tickets restants | un cas neuf par commande dans le banc `sujet*.test.mjs` qui la joue déjà |
| `identifiantsCites` sur `SPEC_ALL_SOC-1.1000` rend la spec seule | `identifiants.test.mjs` |
| `coherence-doc`, `renvois`, `documentation` lisent un ticket `.100` | un cas neuf dans le banc de chacun |
| `sujet.sh demarrer`, `carte` et `livrer` avec un ticket `.100`, bloquant compris | `sujet.test.mjs` pour `livrer`, et un cas neuf par commande dans le banc `sujet*.test.mjs` qui la joue déjà |
| La garde des dépendances lit le ticket d'une branche `…-1-100-…` | banc de `garde-commandes.mjs` |
| Aucun lecteur ne garde l'ancien motif, et les copies sont égales | deux tests neufs dans `scripts/grammaire-des-tickets.test.mjs`. « les copies du motif d'un index sont celle d'identifiants.mjs » : la même série de numéros (`1`, `01`, `99`, `100`, `010`, `1000`) jugée par chaque copie. « aucun script posé ne lit un index de ticket à deux chiffres » : `\d{2}`, `\d{1,2}`, `[0-9]{2}`, `[0-9][0-9]`, `slice(0, -3)` et `slice(-2)` refusés dans les scripts de la table « Où », hors d'une liste d'exceptions qui donne la raison de chacune |
| Un dépôt à deux chiffres ne change pas | les tests actuels, inchangés hors celui de `next-id` |

## Vérification

Chaque test neuf échoue sur le code d'avant. Puis `pnpm test`, et `node scripts/empreintes-des-scripts.mjs` après la montée de version.

## Hors périmètre

- Les numéros des tickets de ce dépôt, sans zéro en tête : autre convention.
- Anchorpost. Sa lecture courante des noms de tickets admet déjà `\d+` (`apps/cli/src/read/tracking/locate.ts`) ; seules ses commandes de migration restent à deux chiffres (`apps/cli/src/migrate/identifiers/`).

## Comments

- 2027-01-01 — Relu seul avant le code, deux passages par deux agents neufs : sept bloquants, puis cinq, tous corrigés dans le ticket. Il reste `needs-triage` jusqu'à une relecture sans bloquant — maj-skills:axe-de-relecture, Sonnet
