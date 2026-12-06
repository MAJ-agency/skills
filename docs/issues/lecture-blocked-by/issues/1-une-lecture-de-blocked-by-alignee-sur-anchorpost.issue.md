# Une lecture de `Blocked by:` alignée sur Anchorpost

Status: ready-for-agent
Type: task
Modèle: opus — une lecture à recopier à l'identique depuis un autre dépôt, quatre lecteurs à remplacer dont un en bash, et un banc qui compare le module à une CLI externe ; les décisions sont prises ci-dessous.
Blocked by: aucun
Dépendances: @maj-agency/anchorpost 2.0.4 (dépendance de développement du seul dépôt skills, version exacte, sans `^` ; accord du produit le 2026-12-06, `Q-1`)
Fichiers chauds: `skills/chaine/tickets/references/scripts/docs/blocked-by.mjs`, `skills/chaine/tickets/references/scripts/docs/blocked-by.cas.json`, `skills/chaine/tickets/references/scripts/docs/blocked-by.test.mjs`, `skills/chaine/tickets/references/scripts/verify/tickets-regles.mjs`, `skills/chaine/tickets/references/scripts/verify/tickets.mjs`, `skills/chaine/tickets/references/scripts/verify/tickets.test.mjs`, `skills/chaine/tickets/references/scripts/verify/tickets-gate.test.mjs`, `skills/chaine/tickets/references/scripts/docs/avancement-regles.mjs`, `skills/chaine/tickets/references/scripts/docs/avancement.test.mjs`, `skills/chaine/tickets/references/scripts/docs/renvois.mjs`, `skills/chaine/tickets/references/scripts/docs/renvois.test.mjs`, `skills/chaine/tickets/references/scripts/docs/archiver-tickets.mjs`, `skills/chaine/tickets/references/agents/issue-tracker.md`, `skills/chaine/tickets/references/gabarits/ticket.issue.md`, `skills/chaine/tickets/references/CONTENU.md`, `skills/chaine/tickets/SKILL.md`, `skills/chaine/sujet/scripts/sujet.sh`, `skills/chaine/sujet/scripts/sujet.test.mjs`, `skills/chaine/sujet/scripts/depot-jouet.mjs`, `scripts/blocked-by-parite.test.mjs`, `package.json`, `pnpm-lock.yaml`, `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`

Programme : [`../../../programmes/lecture-blocked-by.programme.md`](../../../programmes/lecture-blocked-by.programme.md). Spec : [`../lecture-blocked-by.spec.md`](../lecture-blocked-by.spec.md) (A-3 à A-13). ADR : [`../../../adr/0001-lecture-commune-de-blocked-by.md`](../../../adr/0001-lecture-commune-de-blocked-by.md). Ticket hors chantier, lancé par l'architecte (A-2). Il part de `main`. Spec validée et `Q-1` tranchée par le produit le 2026-12-06.

## Le besoin

Le contrôle `tickets` laisse passer des lignes `Blocked by:` qu'`anchorpost check` refuse en CI. Le 2026-12-01, cet écart a fait échouer cinq pipelines de PR de documentation sur un projet. Le plugin porte en plus quatre lectures différentes de la ligne.

Ce ticket remplace les quatre par un module unique qui lit comme Anchorpost, et garde la parité par une table de cas et un banc contre la CLI publiée.

**Quand le ticket est fait :**

1. `blocked-by.mjs` lit la ligne et ses cibles comme `headerValue` et `parseBlockedBy` d'Anchorpost (A-3, A-10).
2. Le contrôle `tickets` refuse toute cible qui n'est pas un ticket existant au sens d'Anchorpost, et rien d'autre (A-5, A-9), avec le message de A-11.
3. `avancement.mjs`, `vagues.mjs`, `sujet.sh demarrer` et `renvois.mjs` lisent leurs bloquants par ce module (A-4, A-8).
4. `blocked-by.cas.json` porte chaque cas de « Surfaces » ; `blocked-by.test.mjs` les joue contre le module (A-12).
5. `scripts/blocked-by-parite.test.mjs` joue chaque cas contre la CLI épinglée et rend le même verdict (A-6, A-12).
6. Les phrases qui disent qu'un ticket archivé reste citable sont corrigées (A-9).
7. Le plugin monte la mineure suivante de `main`, avec sa note (A-13).

## Où

Les repères du plugin sont relus le 2026-12-06 sur `main` (plugin 9.23.0). Ceux d'Anchorpost sont lus le 2026-12-02 à `origin/develop` 42f8219, le code de la CLI 2.0.3 ; la version épinglée est la 2.0.4 : relire ces repères dans le paquet 2.0.4 installé (`node_modules/@maj-agency/anchorpost`). Relire chaque repère à la source avant d'écrire.

**La référence, dans `MAJ-agency/anchorpost` (lecture seule) :**

- `apps/cli/src/read/tracking/headers.ts`, `headerValue` : la ligne. Motif `^(?:[-*][ \t]+)?\**<clé>\**[ \t]*:\**[ \t]*` ; arrêt à la première ligne qui commence par `## ` ; une valeur qui porte `\r`, U+2028 ou U+2029 est passée (`continue`) ; la valeur rendue est privée de ses blancs de fin (`trimEndBlanks`).
- `apps/cli/src/read/tracking/tickets.ts`, `NO_BLOCKER`, `isTarget`, `bare`, `parseBlockedBy` : les cibles. Appelant réel : `loadTickets`, puis `readTickets` (export de la bibliothèque, `apps/cli/src/read/tracking/index.ts`).
- `apps/cli/src/read/tracking/locate.ts`, `locate` : un ticket est lu si son nom suit `SPEC_<CTX>_<TRI>-<n>-<slug>.<NN>.issue.md`, s'il est sous `…/<feature>/<ctx>/issues/`, si `<ctx>` est déclaré au manifeste (et le chemin sous `features` du contexte, s'il le déclare), et si le contexte de l'identifiant est celui du dossier. `issues/archive/` est lu à part (`archived-ticket`) et ne compte pas parmi les tickets.
- `apps/cli/src/check/targets.ts`, `missingTargets` : « `` `Blocked by:` `` cite `<cible>`, ticket absent(e). ». Appelant réel : `checkRoot`, puis `checkProject` (`apps/cli/src/check/index.ts`), et la commande `anchorpost check`.
- `apps/cli/src/read/tracking/tickets.spec.ts` : les tests repris dans la table (« Surfaces »).

**Le plugin :**

- `skills/chaine/tickets/references/scripts/docs/blocked-by.mjs` : **nouveau** (A-12). Appelants : `tickets-regles.mjs`, `avancement-regles.mjs`, `renvois.mjs`, `sujet.sh` (mode ligne de commande).
- `skills/chaine/tickets/references/scripts/verify/tickets-regles.mjs` :
  - `enTete`, `BLOCKED_BY` (l. 14, 17) : `BLOCKED_BY` est retiré ; `enTete` reste pour les autres en-têtes ;
  - `chercher` (l. 215) : n'est plus appelé pour `Blocked by` ;
  - `ticketsCites` (l. 237) : retiré, remplacé par le module ; son test l. 50 de `tickets.test.mjs` (« Blocked by : identifiants complets partout, numéros courts en tête seulement ») est réécrit sur les nouvelles cibles (décision 9) ;
  - `controlerTicket` (l. 604, bloc l. 668 à 673) : reçoit `existe(id)` et un nouveau `archive(id)`, et écrit les messages de A-11. Appelant réel : `tickets.mjs`, l. 236.
- `skills/chaine/tickets/references/scripts/verify/tickets.mjs` : `tous`, `chemins`, `ids` (l. 92 à 94) ; `ids` vaut aujourd'hui tous les tickets suivis, archives comprises. Il lit déjà `anchorpost/anchorpost.json` (`INDEX`, l. 163 ; refus d'un index illisible, l. 200) ; il lit aussi `anchorpost/manifest.json` (décision 4). Appelant réel : `pnpm check:tickets` des projets, et `sujet.sh` (l. 982-983, et l. 1949 sous le commentaire l. 1920).
- `skills/chaine/tickets/references/scripts/docs/avancement-regles.mjs` : `lire` (l. 10) et `bloquants` (l. 34) ; `lireTicket` (l. 46) les appelle. Appelants réels : `avancement.mjs` (l. 110) et `vagues.mjs` (l. 16, `lireTickets`, l. 71-73).
- `skills/chaine/sujet/scripts/sujet.sh` : `bloquants` (l. 260), appelée par `verifier_ticket` (l. 282), appelée par `demarrer` (l. 491 ; l. 504, 522, 532). Le banc `sujet.test.mjs` : « demarrer lit les identifiants complets et ignore les parenthèses » (l. 87), « demarrer signale une ligne Blocked by: qui ne cite aucun ticket, sans refuser » (l. 96), « demarrer refuse un ticket dont le Blocked by: n’est pas fait sur le sujet » (l. 38). `depot-jouet.mjs` du skill `sujet` écrit `scripts/docs/identifiants.mjs` dans le dépôt jouet (l. 215) ; il y écrit aussi `scripts/docs/blocked-by.mjs`.
- `skills/chaine/tickets/references/scripts/docs/renvois.mjs` (9.19.0, la quatrième lecture) : `GATE` et `ABSENT` (l. 69-74) et l'import de `ticketsCites` du gate (l. 76), `BLOCKED_BY` (l. 83), `bloquants(contenu, soi)` (JSDoc l. 373, fonction l. 378-384), qui cherche la ligne hors des blocs de code, retire le `\r` final et lit ses tickets par `ticketsCites` du gate. Appelant réel : `textesAnnonceurs` (l. 359, appel l. 369). Son banc : `renvois.test.mjs`, dont le test l. 92-98 (numéros courts) et le test CRLF l. 568-604.
- `skills/chaine/tickets/references/scripts/docs/archiver-tickets.mjs`, en-tête l. 8 : « un `Blocked by:` peut toujours le citer ».
- `skills/chaine/tickets/references/agents/issue-tracker.md`, l. 41 (§ « Archivage ») : « Il reste citable par un `Blocked by:` ».
- `skills/chaine/tickets/references/gabarits/ticket.issue.md`, ligne `Blocked by: {{NN, NN — ou retirer la ligne}}`.
- `skills/chaine/tickets/SKILL.md`, l. 72, puce « **Gate** » : « `Blocked by:` ».
- `skills/chaine/tickets/references/CONTENU.md` : une section pour `blocked-by.mjs` ; la section du gate dit « `Blocked by:` au format ».
- `scripts/blocked-by-parite.test.mjs` : **nouveau** (A-12). Joué par `pnpm test` (motif `scripts/*.test.mjs` de `package.json`) et par `.github/workflows/ci.yml`, qui joue `scripts/bancs.mjs` par groupes (`bancs.test.mjs` garantit qu'ils couvrent les mêmes fichiers) après `pnpm install --frozen-lockfile`.
- Modèle d'un banc de parité : `skills/chaine/revue-adversariale/scripts/chemins-sensibles.test.mjs`, test « parité : même verdict que motifSensibleTouche du gate » (l. 66).
- `package.json` (`devDependencies`), `pnpm-lock.yaml`, `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md` (la version de `main` au moment du push).

## Décisions

Les décisions de l'architecte sont dans la spec, A-3 à A-13 ; elles ne se recopient pas ici. Ce qui suit les applique.

1. **Le module, `blocked-by.mjs`** (A-12). Il n'importe aucun fichier du dépôt ni aucun paquet, seulement des modules intégrés de Node (`node:fs`, `node:url`, pour le mode ligne de commande) : il se charge seul, depuis `sujet.sh` comme depuis un test. Il exporte :
   - `ligneBlockedBy(texte)` : `{ ligne, valeur } | null`, la ligne au sens de `headerValue` (A-10), `ligne` comptée à partir de 1 ;
   - `ciblesBlockedBy(valeur, idDuTicket)` : la liste des cibles au sens de `parseBlockedBy`, sans doublon, dans l'ordre ; un nombre nu devient `<spec>.<n sur deux chiffres au moins>`, la spec étant `idDuTicket` sans son `.NN` ;
   - `lireBlockedBy(texte, idDuTicket)` : `{ ligne, valeur, cibles } | null`.
   **Sans identifiant** (`idDuTicket` nul ou absent : `renvois` hors grammaire, `lireTicket` d'un nom illisible), un nombre nu n'est pas une cible : le module l'écarte. Anchorpost a toujours un identifiant : ce cas est hors de la parité. Un identifiant de spec (sans `.NN`) est admis comme `idDuTicket` : la spec est l'identifiant lui-même.
   `NO_BLOCKER`, `isTarget` et `bare` sont recopiés d'Anchorpost tels quels, chacun avec un commentaire qui cite son fichier et sa fonction d'origine. `isTarget` garde l'expression d'Anchorpost (`SPEC_[A-Z0-9]+_[A-Z][A-Z0-9]*-\d+\.\d+`), pas la grammaire du socle : elle décide où la valeur s'arrête, et la parité l'exige. Aucune expression à retour arrière : la lecture reste linéaire, comme celle d'Anchorpost.
2. **Le mode ligne de commande.** `node scripts/docs/blocked-by.mjs <identifiant du ticket>` lit le ticket sur l'entrée standard et écrit une cible par ligne (rien si la ligne est absente ou sans cible). Sortie 0 ; sortie 2 sans identifiant, avec l'usage.
3. **Le contrôle** (A-5, A-11). `controlerTicket` appelle `lireBlockedBy`. Pour chaque cible que `existe` ne connaît pas, une erreur sur la ligne lue : `Blocked by cite « <cible> », qui n'est pas un ticket existant : <raison>`. La raison se choisit dans cet ordre :
   - la cible a la forme `TICKET` de `identifiants.mjs` et `archive(cible)` est vrai : « ticket archivé » ;
   - elle a la forme `TICKET` : « ticket introuvable » ;
   - elle a la forme d'un identifiant de spec (`SPEC` de `identifiants.mjs`, sans `.NN`) : « un identifiant de spec n'est pas un ticket » ;
   - sinon : « le texte libre va après « — » ».
   Le message de la dernière cible absente d'une ligne se termine, une seule fois pour la ligne, par `. Format attendu : Blocked by: <identifiants de tickets, séparés par des virgules> — <texte libre>, ou Blocked by: aucun`. Le nombre d'erreurs reste celui des cibles absentes : le test « un ticket prêt conforme passe ; sans section ou sans modèle, il est refusé » de `tickets.test.mjs` garde son attente `['Status', 'Blocked', 'Sujet']`. La classification lit la grammaire du socle (`identifiants.mjs`), pas le module : le module lit comme Anchorpost, le contrôle parle comme le socle.
4. **L'existence** (A-9). Dans `tickets.mjs`, `existe(id)` est vrai pour un ticket de `chemins` (non archivé). Si `anchorpost/manifest.json` existe, ce ticket doit aussi être rangé comme `locate` d'Anchorpost le lit : sous `…/<ctx>/issues/`, `<ctx>` déclaré dans `contexts[].id`, sous `contexts[].features` s'il est déclaré, contexte de l'identifiant égal à celui du dossier. `archive(id)` est vrai pour un ticket sous `issues/archive/`. Un manifeste présent qui n'est pas du JSON : sortie 1, la cause dite, comme pour l'index (l. 200). Sans manifeste, tout contexte compte. La forme de `contexts[].features` et la comparaison de `contexts[].id` (en minuscules dans le gabarit du skill `anchorpost`) avec le contexte de l'identifiant (en majuscules) se lisent dans `locate` de la CLI épinglée et se reproduisent telles quelles. Le dépôt de référence (décision 8) le couvre : son contexte `all` déclare `features`, et un ticket `SPEC_ALL_SOC-5.01` rangé hors de ce chemin est un cas de la table (« ticket introuvable »).
5. **L'avancement et les vagues** (A-4, A-8). `lireTicket` lit `blockedBy` par `lireBlockedBy(texte, id)?.cibles ?? []`. `bloquants` et la lecture de `Blocked by` par `lire` sont retirés ; `lire` reste pour `Status` et `Modèle`. Un mot qui n'est pas un ticket devient une cible : `vagues` le montre dans `attend`, ce qui est juste, puisque le contrôle refuse la ligne.
6. **`sujet.sh`** (A-4, A-8). `bloquants` passe le ticket lu par `git show "$ref:$fichier"` au module, trouvé ainsi : `scripts/docs/blocked-by.mjs` sous la racine du dépôt (`git rev-parse --show-toplevel`), sinon la copie du plugin, `$(dirname "$0")/../../tickets/references/scripts/docs/blocked-by.mjs` (comme `identifiant.mjs` cherche sa grammaire avec un repli sur le plugin). Ni l'un ni l'autre, ou `node` en échec : `demarrer` sort sur un code non nul autre que 4 (le premier libre de l'en-tête de `sujet.sh`, qui le documente), avec un message qui nomme le module et dit de reposer le skill `tickets` ; jamais un `demarrer` qui passe sans avoir lu les bloquants. `bloquants` n'est donc plus lue par `< <(…)` sans contrôle de son code. Dans les bancs, `depot-jouet.mjs` écrit `scripts/docs/blocked-by.mjs` dans tout dépôt jouet où il écrit la grammaire, et aussi dans celui des tests de `demarrer` (`sujetAvecTickets`, `sujet.test.mjs` l. 24-36) ; un test neuf de `sujet.test.mjs` prouve le refus sans module (ni dans le dépôt, ni dans le plugin : copie du script hors du plugin). Pour chaque cible :
   - de la forme d'un ticket (lue par `identifiant tickets`, la grammaire du socle) : comme aujourd'hui, `fichier_sur` puis `fait_sur` ; absente ou pas faite, elle est dans `manquants` et `demarrer` sort en 4 ;
   - sinon : `verifier_ticket` écrit `! Blocked by cite « <cible> », qui n'a pas la forme d'un ticket : le vérifier à la main.` et ne refuse pas. Le refus de la ligne est l'affaire du contrôle `tickets`.
   `néant` n'est plus un mot sans bloquant : c'est une cible, signalée. Les tests l. 87 et l. 96 de `sujet.test.mjs` gardent leur sortie (0 ou 4) ; l'expression attendue au test l. 96 devient `/qui n'a pas la forme d'un ticket/`, et il vérifie une ligne par mot de « tous les tickets du sujet ».
6 bis. **`renvois.mjs`** (A-4). `bloquants(contenu, soi)` remplace chaque `\r\n` par `\n` (comme il retire aujourd'hui le `\r` final : `renvois` continue de lire un texte en CRLF), puis lit la ligne par `lireBlockedBy(contenu, soi)` du module, à côté de lui dans `scripts/docs/`, et ne garde que les cibles de la forme `TICKET` de `identifiants.mjs` : le script n'en lit que les annonces. `soi` peut être nul, ou l'identifiant d'une spec (décision 1). La ligne se lit comme Anchorpost (avant la première section `## `), et non plus hors des blocs de code dans tout le texte. L'import de `ticketsCites` du gate et `BLOCKED_BY` sont retirés ; `GATE` devient le chemin de `blocked-by.mjs`, et `ABSENT` dit `renvois : scripts/docs/blocked-by.mjs introuvable (posé par /maj-skills:tickets)` ; l'en-tête (l. 36-37) nomme ce cas dans la sortie 2. Les attentes de `renvois.test.mjs` qui changent :
   - le test l. 92-98 : `bloquants('# T\n\nBlocked by: 01, .02 (raison) puis SPEC_ALL_ZZZ-2.01 et 04\n', 'SPEC_ALL_SOC-1.03')` rend `['SPEC_ALL_SOC-1.01']` (la valeur s'arrête à la parenthèse ; `.02` n'est pas un nombre nu, donc pas un ticket) ; `bloquants('Blocked by: 01, SPEC_ALL_ZZZ-2.01\n', null)` rend toujours `['SPEC_ALL_ZZZ-2.01']` ; le titre du test dit la nouvelle lecture (« lu comme Anchorpost : la valeur s'arrête à la parenthèse, un numéro court sans point se rapporte à la spec du texte ») ;
   - le test CRLF l. 568-604 garde ses deux faux, grâce au remplacement des `\r\n`.
   Tout autre changement d'attente s'écrit sous `## Hors périmètre

- `skills/chaine/tickets/references/scripts/docs/migrer-tickets.mjs` (l. 143 et 167) : il lit `Blocked by` et `Bloqué par` dans d'anciens formats, une fois, pour les réécrire en `Blocked by: NN` ; ce n'est pas une lecture des tickets à la norme.

## Comments`.
7. **La table de cas, `blocked-by.cas.json`** (A-12). `{ "cas": [ … ] }`. Chaque cas porte `nom`, `ticket` (son identifiant), `source`, `cibles` (attendues, dans l'ordre) et soit `valeur` (écrite `Blocked by: <valeur>` dans un en-tête ordinaire), soit `texte` (le ticket entier, pour les cas d'en-tête). Un cas porte aussi `absentes` : `[{ "cible", "raison" }]` dans le dépôt de référence (décision 8), vide si toutes ses cibles existent. `source` vaut le titre exact du test de `tickets.spec.ts` qu'il reprend, « incident 2026-12-01 » ou « plugin ».
8. **Le dépôt de référence des deux bancs.** Un manifeste qui déclare le seul contexte `all` ; la spec `SPEC_ALL_SOC-1` ; ses tickets `.01` à `.06` sous `docs/features/socle/all/issues/` ; `.07` sous `issues/archive/` ; un ticket `SPEC_NORD_SOC-2.01` sous `docs/features/nord-demo/nord/issues/`, contexte non déclaré ; un ticket `SPEC_ALL_SOC-5.01` hors du chemin `features` du contexte `all` (décision 4). Chaque ticket porte un `Status:` et un `Type:` valides : `readTickets` lève une erreur sinon. Le cas lu est toujours le ticket `SPEC_ALL_SOC-1.06`.
9. **`blocked-by.test.mjs`** joue chaque cas de la table contre le module (`cibles`), puis contre `controlerTicket` (`absentes`, raison comprise), et la ligne de commande sur deux cas. Il ajoute deux tests de linéarité repris des deux tests de `tickets.spec.ts` qui la vérifient (longue suite de `;` et de blancs, longue glose, `\r` répétés). Il se joue par `module()` et `script()` de `depot-jouet.mjs`, comme les autres bancs du skill. Les trois valeurs du test l. 50 de `tickets.test.mjs` (`05`, `01, .03 (raison)`, `SPEC_NORD_STR-6.01 puis 10 adhérents`) entrent dans la table, source « plugin » ; leurs cibles et leurs absentes sont celles que rend la CLI épinglée sur le dépôt de référence (décision 14), écrites après un premier passage du banc de parité. Le test l. 50 est réécrit pour lire ces trois cas dans la table.
10. **Le banc de parité, `scripts/blocked-by-parite.test.mjs`** (A-6, A-12). Pour chaque cas : il écrit le dépôt de référence dans un dossier temporaire, le ticket `.06` avec la ligne du cas, puis compare :
    - `readTickets(racine)`, ticket `.06`, `blockedBy`, aux cibles du module ;
    - les erreurs de `checkProject(racine)` dont le message commence par `` `Blocked by:` cite `` sur le chemin du ticket `.06`, aux cibles absentes du contrôle.
    Un écart échoue avec le nom du cas, sa source, et les deux listes. Il importe la CLI par `createRequire` si l'import nommé du module CommonJS ne passe pas. Il retire ses dossiers à la sortie (`GARDER_JOUETS=1` les garde), comme les autres bancs.
11. **La dépendance** (`Q-1`). `@maj-agency/anchorpost` en `devDependencies` du `package.json` racine, à la version exacte 2.0.4 (accord du produit du 2026-12-06), sans `^` ; `pnpm-lock.yaml` régénéré par `pnpm install`. Rien n'est posé dans un projet : ni la dépendance, ni le banc de parité. Une montée de cette version se fait par une PR du dépôt `skills`, qui change l'épingle et joue le banc de parité.
12. **Les textes.**
    - `issue-tracker.md` du skill `tickets`, § « Archivage » : « Il reste citable par un `Blocked by:` » devient « Un `Blocked by:` ne peut plus le citer : Anchorpost et le gate `tickets` refusent cette citation ».
    - `issue-tracker.md` du skill `socle-monorepo` (`skills/monorepo/socle-monorepo/references/agents/issue-tracker.md`, l. 35) : `Blocked by: NN, NN` devient `Blocked by: NN, NN — texte libre, ou aucun`.
    - `CONTENU.md` du skill `tickets` : une section pour `blocked-by.mjs` (ce qu'il lit, comme Anchorpost ; ses appelants ; le mode ligne de commande ; la table de cas) ; dans la section du gate (l. 33), « `Blocked by:` qui existent » devient « `Blocked by:` lu comme Anchorpost, chaque cible un ticket existant non archivé ».
    - `archiver-tickets.mjs`, en-tête : « et un `Blocked by:` peut toujours le citer » devient « mais un `Blocked by:` ne peut plus le citer (Anchorpost et le gate `tickets` le refusent) ».
    - Gabarit `ticket.issue.md` : `Blocked by: {{NN, NN — texte libre, ou aucun}}`.
    - `SKILL.md` du skill `tickets`, puce « **Gate** » : « `Blocked by:` » devient « `Blocked by:` au format (`<identifiants> — <texte libre>`, ou `aucun`), lu comme Anchorpost, chaque cible un ticket existant non archivé ».
13. **Version et note** (A-13). La session lit la version de `.claude-plugin/plugin.json` sur `origin/main` juste avant de livrer. Le plugin prend la mineure suivante de cette version. La note :
    - « Ce qui change » : le gate `tickets`, `avancement`, `vagues`, `renvois` et `sujet.sh demarrer` lisent `Blocked by:` comme `anchorpost check` ; une cible qui n'est pas un ticket existant, ou un ticket archivé, est refusée, avec la cause et le format attendu ; un identifiant entre parenthèses ou après « — » ne bloque plus ; le banc de parité du dépôt `skills`.
    - « Ce qu'un projet fait pour en profiter » : mettre à jour le plugin, `/maj-skills:tickets poser`, puis le `poser` du skill `sujet` (`scripts/chaine/sujet.sh`), puis `pnpm check:tickets`. La mesure du 2026-12-02 ne prévoit aucun rouge.
14. **Par défaut prudent.** Un écart entre le module et la CLI que la table ne couvre pas : la CLI a raison, le cas s'ajoute à la table, et il se note sous `## Comments`.

## Surfaces

Ticket lu : `SPEC_ALL_SOC-1.06`, dans le dépôt de référence (décision 8). « Table » : un cas de `blocked-by.cas.json`, joué par `blocked-by.test.mjs` et par `scripts/blocked-by-parite.test.mjs`. Les sources en anglais sont les titres des tests de `tickets.spec.ts`.

| Surface | Ligne ou texte | Cibles | Absentes (raison) | Source |
| --- | --- | --- | --- | --- |
| glose après « — » | `02 — les tables user et session` | `.02` | — | « should cut a Blocked by at the first dash surrounded by spaces, the gloss is not a target » |
| deux « — » | `01, SPEC_ALL_SOC-1.05 — la glose — encore` | `.01`, `.05` | — | même test |
| `;` puis texte | `02, 03 ; la base doit exister` | `.02`, `.03` | — | « should stop a Blocked by at a semicolon followed by prose, and keep a target after a semicolon » |
| `;` puis cible | `02 ; 03` | `.02`, `.03` | — | même test |
| `;` en chaîne | `02 ; SPEC_ALL_SOC-1.05 ; puis la prose ; 04` | `.02`, `.05` | — | même test |
| `;` collé | `02;03` | `.02`, `.03` | — | même test |
| parenthèse après un identifiant | `SPEC_ALL_SOC-1.05 (garde-fou « licence dans la structure… »)` | `.05` | — | « should stop a Blocked by at the first parenthesis, the prose in brackets is not a target » |
| parenthèse puis `;` | `01, 03 (la base) ; 04` | `.01`, `.03` | — | même test |
| parenthèse seule | `(rien)` | aucune | — | même test |
| parenthèse collée | `02(glose collée) — autre glose` | `.02` | — | même test |
| puce `- ` et nombres d'un chiffre | texte : `- Blocked by: 2, 3` | `.02`, `.03` | — | « should tolerate bold and bullet variants of a header » |
| gras | texte : `**Blocked by:** 02` | `.02` | — | même test |
| puce `* ` | texte : `* Blocked by: 02` | `.02` | — | plugin |
| casse | texte : `blocked by: 02` | aucune (ligne non lue) | — | plugin |
| ligne dans le corps | texte : `Blocked by: 02` après `## Le besoin` | aucune (ligne non lue) | — | « should not read a header that appears after the first section » |
| `\r` | texte : `Blocked by: 01` suivi de ` \r` répétés | aucune (ligne passée) | — | « should stay linear on a long gloss, and on a Blocked by with carriage returns » |
| `\r` puis une seconde ligne | texte : `Blocked by: 01\r`, puis `Blocked by: 02` | `.02` | — | plugin |
| deux lignes | texte : `Blocked by: 01`, puis `Blocked by: 02` | `.01` | — | plugin |
| l'incident | `service de remboursement du chantier ticket SPEC_ALL_SOC-3` | `service`, `de`, `remboursement`, `du`, `chantier`, `ticket`, `SPEC_ALL_SOC-3` | les six mots (texte libre), `SPEC_ALL_SOC-3` (identifiant de spec) | incident 2026-12-01 |
| point devant le numéro | `.03` | `.03` | `.03` (texte libre) | plugin |
| un chiffre | `5` | `.05` | — | plugin |
| identifiant de spec | `SPEC_ALL_SOC-1` | `SPEC_ALL_SOC-1` | `SPEC_ALL_SOC-1` (identifiant de spec) | plugin |
| ticket archivé | `SPEC_ALL_SOC-1.07` | `.07` | `.07` (ticket archivé) | plugin |
| contexte non déclaré | `SPEC_NORD_SOC-2.01` | `SPEC_NORD_SOC-2.01` | `SPEC_NORD_SOC-2.01` (ticket introuvable) | plugin |
| hors du chemin `features` du contexte | `SPEC_ALL_SOC-5.01` | `SPEC_ALL_SOC-5.01` | `SPEC_ALL_SOC-5.01` (ticket introuvable) | plugin |
| ticket qui n'existe pas | `09` | `.09` | `.09` (ticket introuvable) | plugin |
| numéros courts après un identifiant | `SPEC_ALL_SOC-1.03, 01, 02` | `.03`, `.01`, `.02` | — | plugin |
| identifiant entre parenthèses (A-8) | `02 (après SPEC_ALL_SOC-1.04)` | `.02` | — | plugin |
| identifiant après « — » (A-8) | `02 — livré par SPEC_ALL_SOC-1.04` | `.02` | — | plugin |
| accents graves | `` `02`, `03` `` | `.02`, `.03` | — | plugin |
| `aucun` | `aucun` | aucune | — | plugin |
| `Aucune`, `none`, `-` | une ligne par mot | aucune | — | plugin |
| `—` | `—` | aucune | — | plugin |
| `—` suivi de texte | `— aucune dépendance` | `dépendance` | `dépendance` (texte libre) | plugin |
| `néant` | `néant` | `néant` | `néant` (texte libre) | plugin |
| ligne absente | texte sans `Blocked by:` | aucune (`null`) | — | plugin |

Hors de la table :

| Surface | Preuve |
| --- | --- |
| lecture linéaire | `blocked-by.test.mjs`, deux tests repris de « should read a Blocked by made of a long run of semicolons and blanks in linear time » et de « should stay linear on a long gloss, and on a Blocked by with carriage returns » |
| le message et le format attendu, une fois par ligne (A-11) | `tickets.test.mjs` : le cas de l'incident rend sept erreurs `Blocked by cite « … », qui n'est pas un ticket existant : …`, et seule la septième porte `Format attendu : …` ; le cas `.07` rend « ticket archivé » |
| existence : archives exclues, contexte non déclaré exclu avec un manifeste, admis sans (A-9) | `tickets-gate.test.mjs` : un test sur un dépôt jouet, avec puis sans `anchorpost/manifest.json` ; un manifeste illisible fait sortir le gate en 1 |
| la ligne de commande | `blocked-by.test.mjs` : une cible par ligne, sortie 0 ; sans identifiant, sortie 2 |
| `renvois` (A-4) | `renvois.test.mjs` : un ticket `SPEC_ALL_SOC-1.02` dont la ligne est `Blocked by: 01 (après SPEC_ALL_ZZZ-2.01)` : un fichier annoncé seulement par `SPEC_ALL_ZZZ-2.01` est faux (la parenthèse n'est plus lue), un fichier annoncé par `.01` ne l'est pas ; les tests l. 92-98 et l. 568-604, avec les attentes de la décision 6 bis |
| `avancement` et `vagues` (A-8) | `avancement.test.mjs` : `02 (après SPEC_ALL_SOC-1.04)` ne bloque plus par `.04` ; le test « un ticket lu : identifiant, objet, bloquants relatifs à la spec » reste vert |
| `sujet.sh demarrer` (A-8) | `sujet.test.mjs` : « demarrer lit les identifiants complets et ignore les parenthèses » et « demarrer refuse un ticket dont le Blocked by: n’est pas fait sur le sujet » gardent leur sortie ; « demarrer signale une ligne Blocked by: qui ne cite aucun ticket, sans refuser » garde la sortie 0 avec le nouveau message ; un test neuf : sans module, ni dans le dépôt ni dans le plugin, `demarrer` refuse (décision 6) ; un test neuf : un ticket `.03` à `Fait` sur le sujet, `.02` bloqué par `03 — après SPEC_ALL_DEM-1.01`, `.01` pas fait : sortie 0 (aujourd'hui 4, `.01` lu après « — ») |
| parité avec la CLI | `scripts/blocked-by-parite.test.mjs` vert sur chaque cas de la table |
| textes corrigés (A-9) | `grep -rn "reste citable\|peut toujours le citer" skills` ne rend plus rien |
| version et note (A-13) | `scripts/depot.test.mjs`, test « la règle d'ascendance du plugin 7.16.0 : version, note de version en tête, renvoi du README » vert sur la nouvelle version |

## Vérification

1. `node --test skills/chaine/tickets/references/scripts/docs/blocked-by.test.mjs` d'abord, rouge avant le module, vert après ; la sortie rouge dans la PR.
2. `node --test skills/chaine/tickets/references/scripts/verify/*.test.mjs skills/chaine/tickets/references/scripts/docs/*.test.mjs skills/chaine/sujet/scripts/*.test.mjs`.
3. `node --test scripts/blocked-by-parite.test.mjs`, après `pnpm install`.
4. `node --test scripts/depot-public.test.mjs`, puis `pnpm test` vert ; le bilan dans la PR.
5. La repose dans un dépôt jouet : un dépôt neuf posé par `socle-monorepo`, puis `tickets poser` et `sujet poser` depuis la branche ; un ticket `Blocked by: service de remboursement du chantier ticket SPEC_ALL_SOC-3` ; `pnpm check:tickets` rouge avec les messages de A-11 ; la ligne réécrite `Blocked by: aucun — service de remboursement du chantier, ticket SPEC_ALL_SOC-3` ; `pnpm check:tickets` vert. Les deux sorties dans la PR.
6. `graphify update .` après les modifications (`CLAUDE.md` du dépôt).
7. Revue de ticket de la branche (`/maj-skills:revue-de-ticket`), puis la PR.

**Consignes de livraison.** Jamais `--no-verify`, jamais de push forcé, jamais `git commit --amend` : une correction est un commit de plus. Le dépôt `skills` n'a pas la chaîne : la PR vise `main`. La session écrit d'abord son compte rendu dans un commentaire, puis, seul dans un autre commentaire, `à-fusionner au sommet <sha>` (le sha complet du sommet livré, rien d'autre), puis pose le label `à-fusionner` ; elle ne fusionne pas.

## Comments

- 2026-12-06 — Repris par l'architecte de la chaîne sur `main` 9.23.0. Le travail du 2026-12-02 était resté sur une branche sans PR. Mis à jour : les numéros de ligne du plugin, la version, la quatrième lecture (`renvois.mjs`, 9.19.0, décision 6 bis), la CLI épinglée en 2.0.4, la dernière publiée, que le skill `anchorpost` installe dans les projets (`^2.0.3`). Le produit a validé la spec et accepté la dépendance le 2026-12-06.
- 2026-12-06 — Relu par un agent neuf ; corrigé : `renvois.mjs` (CRLF gardé, attentes du banc dites, `ABSENT`), le module sans identifiant, le chemin du module pour `sujet.sh` et son refus quand il manque, les trois cas du test l. 50 entrés dans la table, `contexts[].features` couvert, `CONTENU.md` et `issue-tracker.md` de `socle-monorepo`, repères. Noté : la mesure du 2026-12-02 repose sur la CLI 2.0.3 ; un écart de la 2.0.4 se traite par la décision 14.
