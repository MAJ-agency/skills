# La ligne `Dépendances:` d'un ticket qui déclare son sujet se lit sur ce sujet seul

Status: Fait — plugin 9.12.3
Type: défaut
Modèle: sonnet — deux fonctions pures de plus dans `regles.mjs`, un lecteur de copies réécrit dans `garde-commandes.mjs`, des cas de banc écrits ici, une phrase de méthode. Les règles de lecture sont toutes tranchées ci-dessous. Qui veut changer une décision l'écrit à son lanceur, il ne tranche pas.
Blocked by: —
Dépendances: —
Fichiers chauds: `skills/chaine/socle-chaine-de-production/references/agent/garde-commandes.mjs` (l. 42, et `dependancesPrevues`, l. 61-96) ; `skills/chaine/socle-chaine-de-production/references/agent/regles.mjs` (deux exports neufs, à côté de `lireDependances`, l. 226-239) ; `skills/chaine/socle-chaine-de-production/references/agent/garde-commandes.test.mjs` (le test des l. 114-124, et des cas neufs) ; `skills/chaine/socle-chaine-de-production/references/agent/regles.test.mjs` (des cas neufs, après le test des l. 969-977) ; `skills/chaine/socle-chaine-de-production/references/docs-agents/chaine-de-production.md` (l. 76, une phrase) ; `.claude-plugin/plugin.json` et `NOTES-DE-VERSION.md` (chaque PR livrée les touche). `garde-fichiers.mjs` n'est pas touché.

## Le besoin

Le troisième projet a remonté ce défaut le 2026-12-05, et l'a contourné chez lui. Une dépendance accordée sur la ligne `Dépendances:` du ticket, sur le sujet que ce ticket déclare (`Sujet: sujet/<nom>`), est refusée par le hook d'agent. La cause : le ticket a une seconde copie sur un autre sujet, sans ligne `Dépendances:` ou avec une ligne plus ancienne. Le hook prend l'intersection de toutes les copies : la copie de l'autre sujet retire le paquet.

Le besoin : **le hook lit la ligne `Dépendances:` sur le sujet que le ticket déclare, et sur lui seul. Un ticket qui ne déclare aucun sujet garde la lecture d'aujourd'hui : l'intersection de toutes ses copies.**

## Le relevé, sur `origin/main` à `260545f` (plugin 9.12.1)

- `skills/chaine/socle-chaine-de-production/references/agent/garde-commandes.mjs`, fonction `dependancesPrevues` (JSDoc l. 61-67, corps l. 68-96) :
  - l. 70 : le ticket se lit dans le nom de la branche (`identifiantDeBranche`) ;
  - l. 78-83 : les sommets des sujets d'`origin` (`git ls-remote --heads origin 'refs/heads/sujet/*'`) ;
  - l. 84-90 : pour chaque `refs/remotes/origin/sujet/*` confirmé par `ls-remote`, chaque fichier non archivé sous `docs/` dont le nom porte le ticket donne une copie, lue par `lireDependances` ;
  - l. 91 : aucune copie → `null`, donc un refus ;
  - **l. 92 : `return copies.reduce((communs, prevus) => communs.filter((p) => prevus.includes(p)));`**. C'est l'intersection de toutes les copies, sur tous les sujets. Le JSDoc le dit (l. 64-65) : « Ticket présent sur plusieurs sujets : seuls les paquets que toutes ses copies prévoient. »
- La ligne `Sujet:` du ticket n'est lue nulle part dans les gardes d'agent. Seul `skills/chaine/sujet/scripts/sujet.sh` la lit : `LIGNE_SUJET` (l. 192), et `sujet_du_ticket` (l. 235-240) prend celle du ticket, sinon celle de sa spec.
- **Une copie héritée compte.** `dependancesPrevues` ne distingue pas une copie que le sujet a écrite d'une copie héritée de `develop`. Or un sujet ouvert ou rafraîchi depuis `develop` porte tous les tickets de `develop`. Dès qu'un ticket est sur `develop`, chaque autre sujet en a donc une copie, le plus souvent sans la ligne accordée : l'intersection est vide, et toute dépendance est refusée. C'est le cas le plus probable du défaut remonté. `garde-fichiers.mjs`, `accordes()` (l. 88-160), écarte ces copies héritées pour la ligne `Sensibles:` (`herite`, l. 121-137) ; `dependancesPrevues` ne le fait pas.
- `regles.mjs` :
  - `lireDependances` (l. 231-239) lit la ligne dans l'en-tête seul, avant la première section `## ` ;
  - `decisionCommande` (l. 2740-2754) passe `dependancesPrevues` à `decisionDuLecteur`, qui l'appelle l. 2808 et laisse passer si chaque paquet ajouté y figure (l. 2810). La lecture figée de 7.9.x (l. 3374) reçoit la même fonction : elle ne change pas.
- `garde-commandes.test.mjs` :
  - le dépôt jouet `depot()` (l. 21-41) met le ticket sur `develop` sans ligne (`Modèle: sonnet`), puis pousse `sujet/demo` avec la ligne donnée ;
  - le test « ticket sur deux sujets : seuls les paquets que toutes ses copies prévoient passent » (l. 114-124) fige l'intersection entre deux sujets : `sujet/demo` prévoit `leaflet` et `zod`, `sujet/autre` prévoit `leaflet`, et `zod` est refusé ;
  - le test des l. 81-87 fige l'intersection entre deux copies d'un **même** sujet, sous deux chemins.
- `skills/chaine/socle-chaine-de-production/references/docs-agents/chaine-de-production.md` l. 76 : « un ticket présent sur plusieurs sujets ne laisse passer que les paquets que toutes ses copies prévoient. »
- `garde-fichiers.mjs` ne lit pas la ligne `Dépendances:`. Il lit `Sensibles:` (`accordes()`), avec la même règle d'accord de toutes les copies (`refusSensible`, `regles.mjs` l. 94-119, l. 118). Ce ticket ne le change pas (voir « Limite »).

## Décisions

1. **Quel sujet fait foi.** Deux formes ont été pesées pour un ticket qui ne déclare aucun sujet.
   - « Union toujours » : un paquet passe s'il figure sur la copie d'au moins un sujet. Une copie périmée, ou écrite par un autre conducteur sur un sujet sans rapport, accorderait alors un paquet retiré ailleurs. Le laissez-passer ne se lirait plus en un seul endroit.
   - « Sujet déclaré, sinon intersection » : le sujet que déclare la ligne `Sujet:` fait seul foi. C'est le sujet où `sujet.sh demarrer` fait partir la branche, et où le conducteur complète la ligne. Un ticket qui ne déclare aucun sujet garde la lecture d'aujourd'hui.

   **On retient « sujet déclaré, sinon intersection de toutes les copies, comme aujourd'hui »** (décision de l'architecte, 2026-12-05). Raison : la ligne d'un ticket sans `Sujet:` s'écrit sur `develop`, et ses copies sur les sujets en héritent. L'union laisserait une copie périmée ou sans rapport accorder un paquet retiré. Le ticket ne change que le cas d'un sujet déclaré, le seul remonté.

2. **Deux exports neufs dans `regles.mjs`**, juste après `lireDependances`, purs (sans git) :
   - `lireSujet(texte)` → `string[]` : les sujets que nomment les lignes `Sujet:` de l'en-tête (avant la première section `## `).
     - L'en-tête se découpe en lignes par `/\r?\n/` : les fins de ligne CRLF sont lues, et une valeur ne déborde jamais sur la ligne suivante.
     - Chaque ligne se lit par l'expression de `LIGNE_SUJET` de `sujet.sh` (l. 192), `^(- )?\**Sujet ?:\** *sujet/[a-z0-9][a-z0-9-]*`, prolongée par `([\s,]+sujet/[a-z0-9][a-z0-9-]*)*` pour les valeurs suivantes. Seul ce qui correspond compte : ce qui suit (un commentaire) est ignoré. Les valeurs se tirent de la partie qui correspond par `match(/sujet\/[a-z0-9][a-z0-9-]*/g)`. L'expression n'a pas de drapeau `i`, comme dans `sujet.sh`.
     - Chaque valeur est rendue sous la forme `sujet/<nom>`. Deux lignes `Sujet:` dans l'en-tête rendent l'union de leurs valeurs, sans doublon ; si elles diffèrent, `dependancesDuTicket` refuse (plus d'un sujet).
     - Sans ligne lisible → `[]`. Une ligne hors de l'en-tête ne compte pas, comme pour `lireDependances`.
   - `dependancesDuTicket(copies, specs)` → `string[] | null`.
     - `copies` vaut `{ sujet, texte }[]` (les copies du ticket, `sujet` en `sujet/<nom>`) et `specs` vaut `{ sujet, texte }[]` (les copies de sa spec).
     - **Sujets déclarés** : l'union des `lireSujet` des copies du ticket. Si elle est vide, l'union des `lireSujet` des copies de la spec.
     - **Plus d'un sujet déclaré** → `null`. C'est le cas d'une ligne qui en nomme plusieurs (`sujet.sh demarrer` la refuse aussi), ou de copies en désaccord.
     - **Un sujet déclaré** → les copies du ticket sur ce sujet. S'il n'y en a aucune → `null`. Sinon, l'intersection de leurs `lireDependances` (plusieurs copies sur un même sujet se croisent : le test des l. 81-87 reste vrai).
     - Le sujet déclaré se lit sur l'union des copies, pas sur la copie de ce sujet seule. Si la copie de `sujet/demo` n'a pas de `Sujet:` et qu'une autre copie déclare `sujet/autre`, c'est `sujet/autre` qui fait foi, comme pour `sujet.sh`.
     - **Aucun sujet déclaré** → l'intersection des `lireDependances` de toutes les copies, comme aujourd'hui. Sans copie → `null`.
3. **`garde-commandes.mjs` récolte, `regles.mjs` décide.**
   - `dependancesPrevues` garde son début : l. 69-83, garde de `.npmrc` et de `pnpm-workspace.yaml` comprise. Elle garde aussi sa source, les seuls `origin/sujet/*` confirmés par `ls-remote`. Elle ne lit toujours pas `develop` : un ticket hors sujet reste refusé.
   - Dans la boucle des l. 85-90, elle pousse `{ sujet, texte }` pour chaque copie du ticket. `sujet` est la ref sans `refs/remotes/origin/`, et `texte` le contenu par `git show`. Pour chaque copie de la spec, elle pousse dans `specs` : ce sont les fichiers non archivés dont `identifiants.identifiantDeLaSpec(chemin.split('/').pop() ?? '')` vaut `id.slice(0, -3)`, lu comme `identifiantDuTicket` à la l. 89. La déstructuration de la l. 77 gagne `identifiantDeLaSpec`.
   - Elle rend ensuite `dependancesDuTicket(copies, specs)`. Les l. 91-92 partent.
   - Le JSDoc (l. 61-67) est récrit. Il dit la règle de la décision 2 et renvoie à `dependancesDuTicket`.
   - La l. 42 devient `const { decisionCommande, dependancesDuTicket } = await charger('regles.mjs', { decisionCommande: 'function', dependancesDuTicket: 'function' });`. Le hook n'appelle plus `lireDependances`, qui reste exportée de `regles.mjs`.
   - Les copies héritées de `develop` ne sont pas écartées. Avec un sujet déclaré, seules comptent les copies de ce sujet, héritées ou non ; celles des autres sujets ne comptent plus. Sans sujet déclaré, toutes comptent, comme aujourd'hui.
4. **`RAISON_DEPENDANCE` (`regles.mjs` l. 168) ne change pas.** Elle dit déjà « lue sur le sujet » et « ticket hors sujet ». Un sujet déclaré sans copie du ticket, un `Sujet:` à plusieurs valeurs, ou des copies en désaccord, y entrent comme « cette ligne ne se lit pas ».
5. **La méthode suit.** Dans `chaine-de-production.md` l. 76, la phrase « un ticket présent sur plusieurs sujets ne laisse passer que les paquets que toutes ses copies prévoient » devient : « la copie qui fait foi est celle du sujet que déclare la ligne `Sujet:` du ticket (sinon de sa spec) ; un ticket qui n'en déclare aucun ne laisse passer que les paquets que toutes ses copies prévoient ; une ligne `Sujet:` qui nomme plusieurs sujets, ou des copies en désaccord, font refuser. » Le reste de la ligne ne change pas.
6. **Les bancs.**
   - **`regles.test.mjs`**, deux tests neufs après celui des l. 969-977. L'import de la l. 17 gagne `lireSujet` et `dependancesDuTicket`.
     - `lireSujet` :
       - `Sujet: sujet/demo` → `['sujet/demo']` ;
       - `- **Sujet :** sujet/demo` → `['sujet/demo']` ;
       - `Sujet: sujet/a, sujet/b` → `['sujet/a', 'sujet/b']` ;
       - un ticket entièrement en CRLF → `['sujet/demo']` ;
       - `Sujet: —` → `[]` ;
       - `Sujet: demo`, sans préfixe → `[]` ;
       - `Sujet: sujet/demo # commentaire` → `['sujet/demo']` ;
       - deux lignes `Sujet: sujet/demo` dans l'en-tête → `['sujet/demo']` ; deux lignes `Sujet: sujet/a` et `Sujet: sujet/b` → `['sujet/a', 'sujet/b']` ;
       - la ligne sous `## Comments` → `[]` ;
       - pas de ligne → `[]`.
     - `dependancesDuTicket` :
       - sujet déclaré `sujet/demo` qui prévoit `leaflet`, copie sans ligne sur `sujet/autre` → `['leaflet']` ;
       - sujet déclaré `sujet/demo` qui prévoit `leaflet`, `sujet/autre` qui prévoit `zod` → `['leaflet']` ;
       - sujet déclaré `sujet/absent`, copies sur `sujet/demo` seulement → `null` ;
       - copies en désaccord (`Sujet: sujet/demo` sur l'une, `Sujet: sujet/autre` sur l'autre) → `null` ;
       - `Sujet: sujet/demo, sujet/autre` → `null` ;
       - deux lignes `Sujet:` qui diffèrent dans l'en-tête d'une copie → `null` ;
       - ticket sans `Sujet:` ; copie de `sujet/demo` qui prévoit `leaflet`, copie de `sujet/autre` qui prévoit `zod` ; spec sur `sujet/demo` avec `Sujet: sujet/demo` → `['leaflet']` ;
       - ticket sans `Sujet:` ni spec qui en déclare : `sujet/demo` prévoit `leaflet` et `zod`, `sujet/autre` prévoit `leaflet` → `['leaflet']` (l'intersection, comme aujourd'hui) ;
       - `Sujet: sujet/demo` ; deux copies sur `sujet/demo`, l'une qui prévoit `leaflet` et `zod`, l'autre `leaflet` → `['leaflet']` ;
       - `dependancesDuTicket([], [])` → `null`.
   - **`garde-commandes.test.mjs`**, sur le dépôt jouet. La ligne passée à `depot()` peut porter deux lignes d'en-tête : `'Sujet: sujet/demo\nDépendances: `leaflet`'`. Un second sujet qui ne porte que la copie de `develop` se pousse par `d.git('push', '-q', 'origin', 'refs/remotes/origin/develop:refs/heads/sujet/autre')`, puis `d.git('fetch', '-q', 'origin')`.
     - **Le cas du défaut**. `sujet/demo` déclare `sujet/demo` et prévoit `leaflet`. `sujet/autre` porte la copie de `develop`, sans ligne. → `pnpm add leaflet` passe. Ce cas est rouge sur `main` : il prouve le défaut.
     - **Le sujet déclaré fait seul foi**. `depot('Sujet: sujet/demo\nDépendances: `leaflet`')`. Puis `sujet/autre` se construit comme dans le test des l. 114-124 : `d.git('checkout', '-q', 'origin/develop')` ; `writeFileSync(join(d.travail, TICKET), ticket('Sujet: sujet/demo\nDépendances: `leaflet`, `zod`'))` ; `d.git('commit', '-qam', 'autre sujet')` ; `d.git('push', '-q', 'origin', 'HEAD:refs/heads/sujet/autre')` ; `d.git('fetch', '-q', 'origin')` ; `d.git('checkout', '-q', 'feat/spec-all-demo-1-01-carte')`. → `pnpm add leaflet` passe, `pnpm add zod` est refusé.
     - **Sans `Sujet:`, l'intersection**. Le test des l. 114-124 reste tel quel, nom et attendus compris. Il gagne une assertion : `pnpm add dayjs`, absent des deux copies, est refusé.
     - **Sujet déclaré absent**. La copie de `sujet/demo` déclare `sujet/absent` et prévoit `leaflet`. → `pnpm add leaflet` est refusé.
     - **Spec qui déclare**. Le ticket, sans `Sujet:`, prévoit `leaflet` sur `sujet/demo`. Sa spec est posée sur le même sujet par `depot('Dépendances: `leaflet`', { copies: { 'docs/features/demo/all/SPEC_ALL_DEMO-1-demo.spec.md': 'Sujet: sujet/demo' } })`. `sujet/autre` se construit par les mêmes gestes que le cas précédent, avec `ticket('Dépendances: `zod`')`. → `pnpm add leaflet` passe, `pnpm add zod` est refusé.
   - Aucun test existant ne change d'attendu, et aucun n'est assoupli. Les tests des l. 81-87 et des l. 114-124 restent tels quels ; le second gagne l'assertion sur `dayjs`.
7. **La version** : le correctif suivant de `main` au moment de la PR, au troisième chiffre. La session lit `main` juste avant de pousser, car d'autres PR livrent en même temps. La version va dans `.claude-plugin/plugin.json` et dans `NOTES-DE-VERSION.md`. La note dit :
   - en tête : « Patch : la ligne `Dépendances:` d'un ticket qui déclare son sujet se lit sur ce sujet seul (ticket 131). » ;
   - sous « Ce qui change » : la ligne `Dépendances:` se lit sur le sujet que déclare la ligne `Sujet:` du ticket, sinon de sa spec. Une copie du ticket sur un autre sujet ne fait plus refuser une dépendance accordée. Sans sujet déclaré, toutes les copies doivent prévoir le paquet, comme avant. Une ligne `Sujet:` à plusieurs valeurs, ou des copies en désaccord, font refuser ;
   - sous « Ce qu'un projet fait pour en profiter » :
     - reposer `garde-commandes.mjs` et `regles.mjs` ensemble (tout `references/agent/*` → `scripts/agent/`, `socle-chaine-de-production`, étape 4), puis jouer le banc, `node --test scripts/agent/*.test.mjs` ;
     - un ticket dont la ligne `Dépendances:` s'écrit sur son sujet déclare ce sujet par `Sujet:`, ou sa spec le déclare. Sinon, le comportement d'avant s'applique ;
     - après un changement de sujet, des copies en désaccord font refuser jusqu'à ce que toutes les copies du ticket nomment le même sujet (`develop` corrigé, puis les sujets rafraîchis) ;
     - un projet qui avait contourné le refus chez lui retire son contournement ;
     - facultatif : reposer la l. 76 de `docs/agents/chaine-de-production.md`.
8. **Les commits et le corps de la PR ne portent pas la ligne `Claude-Session:`** (`CLAUDE.md`, `P-69`). `node scripts/attribution.mjs` passe avant chaque push. Ni la PR, ni les commits, ni la note ne nomment le projet qui a remonté le défaut, ni personne : « un projet ».

## Vérification

1. Le banc prouve le défaut. Avant de toucher `garde-commandes.mjs`, le cas « le cas du défaut » (décision 6) est rouge sur `node --test skills/chaine/socle-chaine-de-production/references/agent/garde-commandes.test.mjs`. Après, il est vert.
2. Le banc rougit sur une régression. Dans `dependancesDuTicket`, remplacer la lecture du sujet déclaré par l'intersection de toutes les copies : le cas du défaut rougit, dans `regles.test.mjs` (le premier cas de `dependancesDuTicket`) et dans `garde-commandes.test.mjs`. Puis `git checkout --` le fichier, sans rien commiter.
3. `node --test skills/chaine/socle-chaine-de-production/references/agent/*.test.mjs` est vert.
4. `git grep -n "un ticket présent sur plusieurs sujets ne laisse passer" -- skills` ne rend rien.
5. `pnpm test` est vert en local. En conteneur, quatre échecs sont connus : `@eslint/js` est absent des projets posés. Ils ne viennent pas de ce ticket. La CI de la PR fait foi.
6. La PR est verte, et « Attribution » passe.

## Limite

- `sujet.sh` lit `Sujet:` dans tout le fichier, et sur `develop` comme sur les sujets. `lireSujet` ne lit que l'en-tête des copies des sujets. La divergence est rare, et elle tombe du côté du refus.
- `garde-fichiers.mjs` et la ligne `Sensibles:` restent hors périmètre, par décision de l'architecte : l'intersection stricte de toutes les copies reste voulue pour les fichiers sensibles (`refusSensible`, `regles.mjs` l. 94-119, l. 118).

## Comments

- 2026-12-05 — Écrit sur le défaut remonté par le troisième projet, vérifié sur `origin/main` à `260545f` (plugin 9.12.1). Le code fait ce qui est remonté : l'intersection de toutes les copies, l. 92 de `garde-commandes.mjs`. Deux précisions du relevé. Les copies héritées de `develop` comptent, ce qui rend le défaut courant. La lecture de `Dépendances:` est dans `garde-commandes.mjs` seul : `garde-fichiers.mjs` lit `Sensibles:`. Le graphe graphify n'existe pas dans ce worktree (`graphify-out/` absent) : le relevé s'est fait par `grep`.
- 2026-12-05 — Relu par un agent neuf (`maj-skills:axe-de-relecture`) : trois bloquants repris (la lecture sans sujet déclaré, la phrase de la méthode, l'expression et les cas de `lireSujet`), remarques intégrées. La lecture sans sujet déclaré reste stricte, l'intersection de toutes les copies, par décision de l'architecte. Seconde relecture : quatre retouches reprises.
- 2026-12-05 — Fait en 9.12.3 (main était en 9.12.2 à la lecture). Le cas du défaut était rouge sur main avant le correctif ; remplacer la lecture du sujet déclaré par l'intersection de toutes les copies fait rougir quatre tests. Revue de ticket jouée par trois agents neufs : un constat sur le statut du ticket (corrigé), un constat sur les entrées piégées de `lireSujet` (deux cas ajoutés : dernière ligne sans fin de ligne, `Sujet: sujet/Demo`). Choix laissé tel que le ticket le décide : l'expression de `lireSujet` n'a pas de borne de fin, comme `LIGNE_SUJET` de `sujet.sh` ; `Sujet: sujet/demo_x` se lit donc `sujet/demo`, comme dans `sujet.sh`. Je ne l'ai pas figé par un test ; à trancher par l'architecte si la lecture doit refuser.
- 2026-12-26 — Décision 3 (« un ticket hors sujet reste refusé ») amendée par `A-1` de `docs/issues/dependances-hors-sujet/dependances-hors-sujet.spec.md`, pas encore codée.
