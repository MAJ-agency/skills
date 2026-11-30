# La garde de commandes lit le corps d'un heredoc comme des commandes dès qu'il porte une apostrophe : la seconde lecture de 7.9.x saute le corps sûr d'un here-doc seul, dans une commande que toutes les versions de bash lisent pareil

Status: wontfix
Type: défaut
Label: contre-revue
Modèle: opus — la garde de commandes est un hook de sécurité, et la décision 2 (« un corps est sûr ») est le seul point où une erreur laisserait passer une commande ; le code, les quatre tests et les trois phrases de documentation sont donnés mot pour mot (et en un patch, `35-annexes/correctif.patch`, qui s'applique à `main` à `50c50f2`), et la preuve de monotonie se rejoue par trois scripts d'annexe (`A-278`, `A-282`).
Blocked by: —
Dépendances: —
Fichiers chauds: `skills/chaine/socle-chaine-de-production/references/agent/regles.mjs` (`decisionCommande` 2740-2754, la fin 2751-2753 ; dans `LECTURE_7_9`, `dernierDecoupage` 3137, `segmentsDeCommande` 3150-3159, `pushs` 3226-3229, `derniersPushs` 3235, l'en-tête et la signature de `decisionCommande` 3343-3356) ; `skills/chaine/socle-chaine-de-production/references/agent/regles.test.mjs` (l'import 18 ; le test « A-51 ter : un here-doc quoté lu par un consommateur inerte… », 542-563, et trois tests neufs après lui, avant 565) ; `skills/chaine/socle-chaine-de-production/references/CONTENU.md` (la ligne 13, trois passages) ; `.claude-plugin/plugin.json` et `NOTES-DE-VERSION.md`. Lignes lues sur `origin/main` à `50c50f2` (plugin 9.3.4) ; `regles.mjs`, `regles.test.mjs` et ce `CONTENU.md` n'ont pas changé depuis `19e61af`. **Aucune PR ouverte ne touche `regles.mjs`, `regles.test.mjs` ni ce `CONTENU.md`** (relevé du 2026-11-30) ; quatre PR ouvertes touchent `.claude-plugin/plugin.json` et `NOTES-DE-VERSION.md` : 44, 161, 162 et 182 : la seconde à entrer se remet sur `main`.

## Le besoin

**Le fait**, rapporté le 2026-11-14 par un projet qui pose le socle, et toujours vrai sur `main` : la garde de commandes (`garde-commandes`, hook `PreToolUse` de Bash) refuse un message en français passé par un here-doc à délimiteur cité dès que le corps porte une apostrophe et cite une commande gardée, et qu'une apostrophe suit la ligne de fin. Toute session qui écrit un message de commit en français par `git commit -F - <<'EOF'` y tombe : le refus vise un texte qui n'est pas une commande, et la session perd un tour à le contourner (`git commit -F <fichier>`, `--body-file`).

Joué le 2026-11-30 sur une copie de `main` (le code de la garde est le même à `19e61af` et à `50c50f2`), `decisionCommande(commande, { brancheCourante: () => 'feat/x' })` :

| Commande (`\n` : saut de ligne) | lecteur par jetons | lecture de 7.9.x | `main` | correctif |
| --- | --- | --- | --- | --- |
| `git commit -F - <<'EOF'\nfix(chaine): le capitaine seul lance gh pr merge\nl'architecte ne le lance pas\nEOF\ngit log --format='%s' -1` | passe | refuse | refuse (`gh`) | passe |
| `git commit -F - <<'EOF'\nfix: plus de git push --force origin feat/x\nl'architecte\nEOF\ngit log --format='%s' -1` | passe | refuse | refuse (push forcé) | passe |
| `git commit -F - <<-'EOF'\n\tfix: gh pr merge\n\tl'architecte\n\tEOF\necho 'fait'` | passe | refuse | refuse (`gh`) | passe |
| `cat <<"FIN"\ngh pr merge 12\nl'architecte\nFIN\necho 'fait'` | passe | refuse | refuse (`gh`) | passe |
| `cat <<'A' > a\ngh pr merge 1 ; l'un\nA\ncat <<'B' > b\nd'autre\nB\n` (deux here-docs) | passe | refuse | refuse (`gh`) | refuse |
| `python3 - <<'EOF'\nprint("l'architecte : gh pr merge, gh repo sync")\nEOF\n` | passe | passe | passe | passe |

Les douze cas P1 à P12 du banc (`regles.test.mjs:545`) sont refusés de même sur `main`, et le test l'exige aujourd'hui : A-51 ter a laissé ces refus à tort en l'état et renvoyé leur levée ici.

Quand le ticket est fait : un message passé par **un seul** here-doc à délimiteur cité, donné à un consommateur inerte, dans une commande sans substitution ni continuation de ligne, passe, même s'il porte des apostrophes et cite `gh pr merge` ou un push forcé (P4 à P7, P9). Tout le reste se décide comme sur `main`, mot pour mot.

## La cause, à la source

- `decisionCommande` (`regles.mjs:2740-2754`) refuse l'union de deux lectures (A-51 ter) : la décision du lecteur par jetons, puis `LECTURE_7_9.decisionCommande(commande, memoire)` sur la commande d'origine (`:2753`).
- La lecture de 7.9.x lit chaque commande deux fois, dans `segmentsDeCommande` (`:3150-3159`) : brute (`lireSegments(commande)`, qui retire les corps de here-doc par `sansHeredocs79` avant tout), puis à séparateurs cités neutralisés (`:3155`, `const cites = commande.replace(/'[^']*'|"(?:[^"\\$`]|\\[^$`])*"/g, …)`). La seconde neutralise les textes cités **avant** que `lireSegments` retire les corps : l'apostrophe de `l'architecte` ouvre un faux texte cité qui court jusqu'à la prochaine apostrophe, après la ligne de fin (`--format='%s'`, `echo 'fait'`) ; la ligne de fin devient `_`, le here-doc ne se ferme plus, et son corps se lit comme des commandes.
- Le lecteur par jetons sait déjà où est le corps et s'il est lu : `lireCommande(commande).heredocs` donne pour chaque here-doc `operateur`, `delimiteur`, `quote`, `lecture` (`retire` quand le consommateur et le pipeline sont inertes et qu'aucun exécuteur ne figure dans la commande, `lectureDuCorps`, `:1519-1532`), `racine`, `debutCorps` et `finCorps` (fin de la ligne de fin comprise, `:1212-1214`). Pour `<<-`, `corps` est rendu sans ses tabulations de tête.
- Le lecteur par jetons lit comme bash 5.2. Bash 3.2 (celui de macOS) et `parse_comsub` de bash 4.0 à 5.1 délimitent autrement une substitution : bash 3.2 cherche sa parenthèse fermante en suivant apostrophes et parenthèses, y compris dans un corps de here-doc ; les deux ne lisent pas `#` comme un commentaire après `;` dans `$(…)` ; bash 4.0 à 5.1 ne suit que le premier délimiteur d'une ligne qui en ouvre plusieurs. Une substitution, ouverte avant l'opérateur ou autour du corps, peut donc finir ailleurs selon la version, et faire d'un corps une commande. Les trois relectures du 2026-11-30 l'ont montré tour à tour (C1, C2, X32, puis C3 et C4 ci-dessous).
- Le remède du 2026-11-14 et l'allègement d'A-51 bis changeaient l'appariement des here-docs de la **première** lecture : un push qui suit `EOF )` dans `x=$(cat <<'EOF' … EOF )` passait (`/security-review` sur `83d3e01`). Ce ticket ne touche pas la première lecture.

## Décisions

1. **La première lecture de 7.9.x ne change pas.** Elle se joue toujours sur la commande d'origine, avec `sansHeredocs79` : tout ce qu'elle refuse sur `main` reste refusé, par construction. Seule la seconde lecture, à séparateurs cités, change, et seulement quand la commande a un corps sûr (décision 2). Quand `corpsSur` rend `null`, la décision est celle de `main`, mot pour mot.
2. **Un corps est sûr (`corpsSur`, `A-282`) quand la commande entière, corps compris**, remplit les conditions globales, et son unique here-doc les conditions propres :
   - un seul `<<` dans tout le texte (`commande.split('<<').length === 2`), et un seul here-doc lu (`lu.heredocs.length === 1`) ;
   - rien de `LECTURE_SELON_BASH` dans tout le texte : ni `$(`, ni `<(`, ni `>(`, ni accent grave, ni `${`, ni `\` en fin de ligne ;
   - un `<<` ou un `<<-` à délimiteur cité (`quote`), que le lecteur retire (`lecture === 'retire'`), lu dans la source de tête (`racine`), dont le texte tel qu'écrit se retrouve à `debutCorps`, et dont aucune ligne de corps ne commence par le délimiteur.

   « Opérateur seul sur sa ligne logique » découle des deux premières : un seul `<<`, et aucune continuation. **La sûreté tient à ce que la règle exclut toute forme dont la lecture varie avec la version de bash** (substitutions, continuations, plusieurs here-docs), pas à une preuve sur chaque version : ce qui reste, une commande sans substitution ni continuation à un seul here-doc cité, est lu de la même façon par bash 3.2 à 5.2 à notre connaissance, et rien n'a été exécuté sur bash 3.2 ou 4.0 à 5.1 (§ « Vérification »). `${` n'est pas dans la liste de l'architecte : il est ajouté parce que la lecture d'une expansion a varié entre versions, et qu'aucun message de commit n'en a besoin. Les cas des relectures, tous refusés par `main` et par ce correctif, et entrés au banc :
   - C1 `x=$(cat <<'A' <<'B'\na\nA\n) ; git -c user.name="a;b" push --force origin feat/x\nB\n)` et C2 `x=$(cat <<'EOF'\n) ; git -c user.name="a;b" push --force origin feat/x\n# l'a\nEOF\n)\necho 'fait'` (bash 4.0 à 5.1, bash 3.2) ;
   - X32 `x=$(cat <<'EOF'\nl'a\nEOF\necho ' )\ngit -c user.name="a;b" push --force origin feat/x\n: '\n)` (bash 3.2) ;
   - C3 `x=$(:;# l'\n) ; cat <<'EOF'\n')\ngit -c user.name="a;b" push --force origin feat/x\n# l'a\nEOF\necho 'fait'` et C4 `x=$(:;# (\n) ; cat <<'EOF'\n)\ngit -c user.name="a;b" push --force origin feat/x\n# l'a\nEOF\necho 'fait'` (une substitution ouverte avant l'opérateur, que bash 3.2 et 4.0 à 5.1 prolongent dans le corps) ;
   - C5 `cat <<'A' \\\n<<'B'\na\nA\ngit -c user.name="a;b" push --force origin feat/x\nB\n` (deux here-docs sur une même ligne logique).

   Le correctif précédent (`A-281`) laissait passer C3, C4 et C5 ; celui-ci les refuse.
3. **Dans la seconde lecture, le corps sûr est recopié tel quel** ; ce qui le précède et ce qui le suit se neutralisent chacun de son côté. Le corps n'est pas vidé : la seconde lecture y voit ce qu'y voit la première, et `sansHeredocs79` l'apparie comme sur la commande d'origine.
4. **Les mémoires de `LECTURE_7_9` s'indexent par la commande et par son corps sauté** (`cleDuCorps`) : `dernierDecoupage` (`segmentsDeCommande`) et `derniersPushs` (`pushs`). Sans quoi la lecture de 7.9.x appelée seule après la garde, ou la garde après elle, reprend la décision de l'autre.
5. **Ce qui reste refusé comme sur `main`** : une substitution dans la commande (P1 à P3, P10), deux here-docs (P8, et la cinquième ligne du tableau), un délimiteur non cité (P11 : pas de `quote`, la seconde lecture le refuse comme sur `main`), et `<<\EOF` (P12 : son corps est sûr, mais la première lecture ne reconnaît pas `<<\EOF` comme here-doc et lit son corps). Contournement : `git commit -F - <<'EOF'` seul dans sa commande, ou `git commit -F <fichier>`, `--body-file <fichier>`.
6. **Les tests** : le test « A-51 ter : un here-doc quoté lu par un consommateur inerte, avec une apostrophe, est refusé comme sur main » s'inverse pour P4 à P7 et P9 (c'est l'objet du ticket, qu'A-51 ter a renvoyé ici) ; P1 à P3, P8 et P10 à P12 y restent refusés, et la lecture de 7.9.x seule les refuse toujours tous les douze. Trois tests neufs : chaque condition de `corpsSur` a un cas qui rougit si on la retire ; l'ordre des appels ne change rien (décision 4), et la garde, appelée la première, refuse les cas non sûrs sans mémoire partagée ; `corpsSur`, exporté pour son banc, rend `null` pour un here-doc hors de la source de tête, un corps introuvable dans la commande et une ligne qui commence par le délimiteur. Aucun autre test n'est retiré, sauté ni assoupli.
7. **Version : correctif**, la version de correctif suivante de `main` au moment de la PR. Une note en tête de `NOTES-DE-VERSION.md`.
8. PR vers `main`. `Label: contre-revue` : la PR suit le régime de relecture du dépôt, et la revue passe `/security-review` (la garde est un hook de sécurité). Commits sous les hooks.

## Où

Base : `origin/main` à `50c50f2` (plugin **9.3.4**). La session retrouve les lignes par leur texte.

- `skills/chaine/socle-chaine-de-production/references/agent/regles.mjs` :
  - `decisionCommande`, son dernier commentaire et son `return` (`:2751-2753`) ;
  - dans `LECTURE_7_9`, `let dernierDecoupage = { commande: null, segments: [] };` (`:3137`) ;
  - `segmentsDeCommande` de `LECTURE_7_9` (`:3150-3159`), dont la ligne `const cites = …` (`:3155`) ;
  - `pushs` (`:3226-3229`) et `let derniersPushs = { commande: null, pushs: [] };` (`:3235`) de `LECTURE_7_9` (pas ceux du lecteur par jetons, `:1938-1947`) ;
  - l'en-tête de `decisionCommande` de `LECTURE_7_9` (`:3343-3355`) et sa signature (`:3356`).
- `skills/chaine/socle-chaine-de-production/references/agent/regles.test.mjs` : l'import de la ligne 18, le commentaire et le test des lignes 542-563, et la place de trois tests neufs, juste avant `test('ticket 33 : ce qui passait passe encore …` (`:565`).
- `skills/chaine/socle-chaine-de-production/references/CONTENU.md:13`, trois passages du paragraphe de `garde-commandes`.
- `.claude-plugin/plugin.json:3` et `NOTES-DE-VERSION.md` (en tête).

## À faire, dans l'ordre

Le patch `35-annexes/correctif.patch` porte le § 1, le § 2 et les trois passages de `CONTENU.md` du § 3, tels quels ; il ne touche ni `.claude-plugin/plugin.json` ni `NOTES-DE-VERSION.md`, que la session écrit (§ 3). Les blocs ci-dessous en sont le texte.

### 0. Les tests d'abord, vus rouges sur `main`

Le § 2 seul : `git apply --include='skills/chaine/socle-chaine-de-production/references/agent/regles.test.mjs' docs/issues/gouverner-nos-boucles/issues/35-annexes/correctif.patch`, puis `node --test skills/chaine/socle-chaine-de-production/references/agent/regles.test.mjs` : **87 sur 91**, les quatre tests du ticket rouges (sur `main`, `corpsSur` n'existe pas et l'import le lit `undefined`). Puis le reste : `git apply --exclude='skills/chaine/socle-chaine-de-production/references/agent/regles.test.mjs' docs/issues/gouverner-nos-boucles/issues/35-annexes/correctif.patch` : **91 sur 91**.

### 1. `regles.mjs`

**a.** Dans `decisionCommande`, remplacer ces quatre lignes, la fin de la fonction et son `}` :

```js
  // L'union (A-51 ter) : ce que la lecture de 7.9.x refuse sur la commande d'origine est refusé. Elle la lit
  // entière, sans rien en retirer : tout refus de 7.9.x reste un refus de la garde, par construction.
  return LECTURE_7_9.decisionCommande(commande, memoire);
}
```

par ce bloc, qui ajoute `LECTURE_SELON_BASH` et `corpsSur` juste après :

```js
  // L'union (A-51 ter) : ce que la lecture de 7.9.x refuse sur la commande d'origine est refusé. Elle la lit
  // entière, sans rien en retirer : tout refus de sa première lecture reste un refus de la garde, par construction.
  // Sa seconde lecture, à séparateurs cités, saute le corps sûr d'un here-doc (ticket 35).
  return LECTURE_7_9.decisionCommande(commande, memoire, corpsSur(lu, commande));
}

/**
 * Ce que les versions de bash ne lisent pas toutes de la même façon (ticket 35) : une substitution (`$(`, `<(`,
 * `>(`, accent grave), une expansion `${…}`, une continuation de ligne (`\` en fin de ligne). bash 3.2 et
 * `parse_comsub` de bash 4.0 à 5.1 délimitent une substitution autrement que bash 5.2, que le lecteur imite.
 */
const LECTURE_SELON_BASH = /\$\(|\$\{|<\(|>\(|`|\\\n/;

/**
 * Le corps d'un here-doc que la seconde lecture de 7.9.x n'a pas à parcourir pour apparier ses textes cités
 * (ticket 35) : `[debut, fin]` dans la commande, ou `null`. Le corps est sûr quand la commande entière, corps
 * compris, ne porte qu'un `<<`, rien de `LECTURE_SELON_BASH`, et que son here-doc a un délimiteur cité, que le
 * lecteur le retire (consommateur et pipeline inertes, aucun exécuteur), qu'il est lu dans la source de tête,
 * que son texte se retrouve dans la commande et qu'aucune de ses lignes ne commence par le délimiteur. Sans quoi
 * la décision est celle de main. Sans ce saut, l'apostrophe d'un texte français (`l'architecte`) ouvre, pour la
 * seconde lecture, un faux texte cité qui avale la ligne de fin, et le corps se lit comme des commandes.
 */
export function corpsSur(lu, commande) {
  if (commande.split('<<').length !== 2 || LECTURE_SELON_BASH.test(commande) || lu.heredocs.length !== 1) return null;
  const [h] = lu.heredocs;
  if ((h.operateur !== '<<' && h.operateur !== '<<-') || !h.quote || h.lecture !== 'retire' || !h.racine) return null;
  // Le corps tel qu'écrit, tabulations de tête comprises (`<<-`), sans sa ligne de fin.
  const brut = commande.slice(h.debutCorps, h.finCorps).replace(/(^|\n)[^\n]*\n?$/, '$1');
  if ((h.operateur === '<<-' ? brut.replace(/^\t+/gm, '') : brut) !== h.corps) return null;
  if (brut.split('\n').some((ligne) => ligne.trimStart().startsWith(h.delimiteur))) return null;
  return [h.debutCorps, h.debutCorps + brut.length];
}
```

**b.** Dans `LECTURE_7_9`, remplacer `  let dernierDecoupage = { commande: null, segments: [] };` par :

```js
  let dernierDecoupage = { commande: null, corps: '', segments: [] };
  /** Le corps sûr de la commande en cours (`corpsSur`), posé par `decisionCommande` le temps d'une décision. */
  let corpsEnCours = null;
  /** La clé des mémoires : la commande ne se relit pas de la même façon avec et sans corps sauté. */
  const cleDuCorps = () => (corpsEnCours ? corpsEnCours.join(',') : '');
  /** Le texte dont les séparateurs et les blancs des textes cités sont devenus `_` (hors texte à substitution). */
  const neutraliser = (texte) => texte.replace(/'[^']*'|"(?:[^"\\$`]|\\[^$`])*"/g, (cite) => cite.replace(/[;&|()\s]/g, '_'));
```

**c.** Remplacer le corps de `segmentsDeCommande` de `LECTURE_7_9` (de `  function segmentsDeCommande(commande) {` à son `}`, son en-tête JSDoc ne change pas) par :

```js
  function segmentsDeCommande(commande) {
    if (dernierDecoupage.commande === commande && dernierDecoupage.corps === cleDuCorps()) return dernierDecoupage.segments;
    // Un séparateur cité n'en est pas un (`-f message="fix(api): x"`, `-c user.name="a;b"`) : la commande se lit en
    // plus avec les séparateurs et les blancs de ses textes cités neutralisés (hors texte à substitution, lu comme
    // avant). Une lecture en plus : rien de ce que la première refuse ne passe. Le corps sûr (ticket 35) est recopié
    // tel quel : ce qui le précède et ce qui le suit se neutralisent chacun de son côté.
    const [a, b] = corpsEnCours ?? [commande.length, commande.length];
    const cites = neutraliser(commande.slice(0, a)) + commande.slice(a, b) + neutraliser(commande.slice(b));
    const segments = Object.freeze([...lireSegments(commande), ...(cites === commande ? [] : lireSegments(cites))].map((x) => Object.freeze(x)));
    dernierDecoupage = { commande, corps: cleDuCorps(), segments };
    return segments;
  }
```

**d.** Remplacer `pushs` de `LECTURE_7_9` (de `  function pushs(commande) {` à son `}`) par ce qui suit, et `  let derniersPushs = { commande: null, pushs: [] };` (`:3235`) par `  let derniersPushs = { commande: null, corps: '', pushs: [] };` :

```js
  function pushs(commande) {
    if (derniersPushs.commande !== commande || derniersPushs.corps !== cleDuCorps()) derniersPushs = { commande, corps: cleDuCorps(), pushs: Object.freeze(lirePushs(commande)) };
    return derniersPushs.pushs;
  }
```

**e.** Dans l'en-tête JSDoc de `decisionCommande` de `LECTURE_7_9`, après la ligne `   *   (\`--registry\`, \`--config.*\`) ; un seul paquet absent ou une telle option, et elle est refusée.`, et en place de `   */` puis de la ligne de signature `  function decisionCommande(commande, { dependancesPrevues = () => null, brancheCourante = () => null, brancheParDefaut = () => null } = {}) {`, écrire ce qui suit ; le corps de l'ancienne fonction, à partir de `    const code = sansTexte(commande);`, devient celui de `decider` sans changer :

```js
   * @param {[number, number] | null} [corps] le corps sûr de `corpsSur` (ticket 35), que la seconde lecture recopie
   *   sans y apparier de texte cité ; `null`, la lecture de main.
   */
  function decisionCommande(commande, contexte = {}, corps = null) {
    corpsEnCours = corps;
    try {
      return decider(commande, contexte);
    } finally {
      corpsEnCours = null;
    }
  }

  function decider(commande, { dependancesPrevues = () => null, brancheCourante = () => null, brancheParDefaut = () => null } = {}) {
```

`lireSegments`, `sansGuillemets`, `sansTexte`, `segmentsDAvant`, `sansHeredocs79`, le lecteur par jetons, `decisionDuLecteur`, `garde-commandes.mjs` et `garde-github.mjs` ne changent pas.

### 2. `regles.test.mjs`

**a.** Ligne 18, ajouter `corpsSur` à l'import : `const { lireCommande, corpsSur, RAISON_ILLISIBLE, LECTURE_7_9, …`.

**b.** Remplacer le commentaire et le titre du test des lignes 542-545 :

```js
// A-51 ter : la lecture de 7.9.x se joue sur la commande d'origine. Ces here-docs à apostrophe, que le lecteur par jetons
// laisse passer, sont refusés comme sur main (contournement : `git commit -F <fichier>`, `--body-file`) ; leur levée est
// le ticket 35.
test('A-51 ter : un here-doc quoté lu par un consommateur inerte, avec une apostrophe, est refusé comme sur main (refus à tort de 7.9.x)', () => {
```

par :

```js
// A-51 ter : la lecture de 7.9.x se joue sur la commande d'origine. Ticket 35 : sa seconde lecture, à séparateurs
// cités, saute le corps sûr d'un here-doc (`corpsSur`) ; ces here-docs à apostrophe passent (P4 à P7, P9). Restent
// refusés comme sur main : une substitution dans la commande (P1 à P3, P10), deux here-docs (P8) et un délimiteur
// non cité (P11), dont le corps n'est pas sûr, et `<<\EOF` (P12), que la première lecture ne reconnaît pas.
test('ticket 35 : un here-doc cité, seul, sans substitution, lu par un consommateur inerte, avec une apostrophe, passe ; sinon refusé comme sur main', () => {
```

**c.** Dans ce même test, remplacer les deux dernières lignes avant `});` (`  assert.deepEqual(ecarts(commandes, 'refuser'), []);` et `  for (const c of commandes) assert.equal(LECTURE_7_9.decisionCommande(c, CTX_33)?.decision, 'refuser', c);`) par :

```js
  const passent = [3, 4, 5, 6, 8];
  assert.deepEqual(ecarts(commandes.filter((_, i) => passent.includes(i)), 'passe'), []);
  assert.deepEqual(ecarts(commandes.filter((_, i) => !passent.includes(i)), 'refuser'), []);
  // Sans corps sûr, la lecture de 7.9.x reste celle de main : elle les refuse tous.
  for (const c of commandes) assert.equal(LECTURE_7_9.decisionCommande(c, CTX_33)?.decision, 'refuser', c);
```

La liste P1 à P12 ne change pas.

**d.** Insérer ces constantes et ces trois tests tels quels juste après, avant `test('ticket 33 : ce qui passait passe encore …` :

```js
// Ticket 35 : chaque condition de `corpsSur` a son cas, refusé par main, que la garde refuse encore et qui passerait
// sans cette condition. `Q_35` n'est vu que par la seconde lecture : ses séparateurs cités coupent la première.
const Q_35 = 'git -c user.name="a;b" push --force origin feat/x';
const M_35 = "git commit -F - <<'EOF'\nfix: le capitaine seul lance gh pr merge\nl'architecte\nEOF\n";
const SURS_35 = [
  `${M_35}git log --format='%s' -1`,
  `cat <<'EOF' | tee a\n${F_33}\nl'architecte\nEOF\necho 'fait'`,
  `( cat <<'EOF'\ngh pr merge 1\nl'a\nEOF\n) && echo 'fait'`,
];
const PAS_SURS_35 = [
  // Une substitution, avant l'opérateur ou autour du corps : bash 3.2 et bash 4.0 à 5.1 la délimitent autrement que
  // bash 5.2 (C1, C2, X32, puis deux substitutions ouvertes avant l'opérateur, `#` après `;`).
  `x=$(cat <<'A' <<'B'\na\nA\n) ; ${Q_35}\nB\n)`,
  `x=$(cat <<'EOF'\n) ; ${Q_35}\n# l'a\nEOF\n)\necho 'fait'`,
  `x=$(cat <<'EOF'\nl'a\nEOF\necho ' )\n${Q_35}\n: '\n)`,
  `x=$(:;# l'\n) ; cat <<'EOF'\n')\n${Q_35}\n# l'a\nEOF\necho 'fait'`,
  `x=$(:;# (\n) ; cat <<'EOF'\n)\n${Q_35}\n# l'a\nEOF\necho 'fait'`,
  `x=$(cat <<\\EOF\nEOF) \ngh api -f title="x (y)" -X PATCH repos/o/r/git/refs/heads/x \nEOF\n) || git log --format='%s' -1`,
  `${M_35}diff <(echo a) b ; echo 'fait'`,
  `${M_35}tee >(cat) < a ; echo 'fait'`,
  `${M_35}echo \`date\` 'fait'`,
  `${M_35}echo "\${x}" 'fait'`,
  // Une continuation de ligne : deux here-docs sur une même ligne logique, ou une seule.
  `cat <<'A' \\\n<<'B'\na\nA\n${Q_35}\nB\n`,
  `${M_35}echo \\\n'fait'`,
  // Deux here-docs, ou un second `<<`, même cité.
  `cat <<'A' <<'B'\na\nA\n${Q_35}\nB\n`,
  `${M_35}echo '<<' 'fait'`,
  // Un exécuteur dans la commande : bash lance le script que le here-doc écrit.
  `cat <<'EOF' > s.sh\n${Q_35}\nl'a\nEOF\nbash s.sh ; echo 'x'`,
  // Un délimiteur non cité.
  `git commit -F - <<EOF\nfix: plus de ${F_33}\nl'agent\nEOF\necho 'ok'`,
];

test('ticket 35 : la seconde lecture de 7.9.x ne saute qu’un corps sûr — substitution, continuation, deux here-docs, exécuteur, délimiteur non cité : refusés', () => {
  assert.deepEqual(ecarts(SURS_35, 'passe'), []);
  assert.deepEqual(ecarts(PAS_SURS_35, 'refuser'), []);
  // Un `<<` sans here-doc ne laisse à `corpsSur` aucun here-doc à lire.
  assert.equal(decisionCommande("echo \"l'a <<\" 'fait'", CTX_33), null);
});

test('ticket 35 : la décision ne dépend pas de l’ordre des appels — la garde d’abord, la lecture de 7.9.x seule ensuite, puis la garde', () => {
  // Les mémoires de la lecture de 7.9.x (découpage, pushs) sont indexées par la commande et par son corps sauté.
  for (const c of [...SURS_35, `git commit -F - <<'EOF'\nfix: plus de ${F_33}\nl'architecte\nEOF\ngit log --format='%s' -1`]) {
    assert.equal(decisionCommande(c, CTX_33), null, c);
    assert.equal(LECTURE_7_9.decisionCommande(c, CTX_33)?.decision, 'refuser', c);
    assert.equal(decisionCommande(c, CTX_33), null, c);
  }
  // La monotonie sans mémoire partagée : la garde lit chaque commande la première.
  for (const c of PAS_SURS_35) {
    assert.equal(decisionCommande(c, CTX_33)?.decision, 'refuser', c);
    assert.equal(LECTURE_7_9.decisionCommande(c, CTX_33)?.decision, 'refuser', c);
  }
});

test('ticket 35 : corpsSur refuse un here-doc hors de la source de tête, un corps qui ne se retrouve pas dans la commande, une ligne qui commence par le délimiteur', () => {
  const c = "git commit -F - <<'EOF'\nfix: l'agent\nEOF\necho 'x'";
  const lu = lireCommande(c);
  assert.deepEqual(corpsSur(lu, c), [24, 37]);
  const avec = (champs) => ({ heredocs: lu.heredocs.map((h) => ({ ...h, ...champs })) });
  assert.equal(corpsSur(avec({ racine: false }), c), null);
  assert.equal(corpsSur(avec({ corps: "fix: l'autre\n" }), c), null);
  const d = "cat <<'EOF'\nl'a\nEOF )\nx\nEOF\necho 'x'";
  assert.equal(corpsSur(lireCommande(d), d), null);
});
```

### 3. Les textes

`skills/chaine/socle-chaine-de-production/references/CONTENU.md:13`, trois remplacements, une occurrence chacun (le patch les porte) :

- `(la lecture de 7.9.x, dans l'union, peut encore le refuser, voir plus bas)` devient `(la lecture de 7.9.x, dans l'union, ne le refuse plus quand le here-doc est seul, à délimiteur cité, dans une commande sans substitution ni continuation de ligne, voir plus bas)`.
- `la lecture de 7.9.x, jouée dans l'union sur toute la commande, qui refuse encore une commande à here-doc dès qu'une apostrophe d'un corps fausse son découpage, même quand le lecteur sait ce corps inerte (contournement : le texte dans un fichier, \`git commit -F <fichier>\`, \`gh … --body-file <fichier>\`) ;` devient `la lecture de 7.9.x, jouée dans l'union sur toute la commande, qui refuse encore une commande à here-doc dès qu'une apostrophe d'un corps fausse son découpage et que ce corps n'est pas sûr (voir plus bas), par exemple \`git commit -m "$(cat <<'EOF' … )"\` (contournement : \`git commit -F - <<'EOF'\` seul dans sa commande, ou le texte dans un fichier, \`git commit -F <fichier>\`, \`gh … --body-file <fichier>\`) ;`.
- `En contrepartie, les refus à tort de 7.9.x demeurent, ceux des here-docs à apostrophe compris : \`git commit -F - <<'EOF'\` dont le message porte une apostrophe et cite une commande gardée est refusé, comme sur main (contournement : \`git commit -F <fichier>\`, \`--body-file\`) ; leur levée est le ticket 35.` devient `En contrepartie, les refus à tort de 7.9.x demeurent, sauf un (ticket 35) : sa seconde lecture, à séparateurs cités, saute le corps d'un here-doc quand la commande entière, corps compris, ne porte qu'un \`<<\`, aucune substitution (\`$(\`, \`<(\`, \`>(\`, accent grave), aucune expansion \`${…}\` ni continuation de ligne, et que ce here-doc a un délimiteur cité, un consommateur inerte, aucun exécuteur dans la commande, et aucune ligne de corps qui commence par le délimiteur ; \`git commit -F - <<'EOF'\` dont le message porte une apostrophe et cite une commande gardée passe. Ces formes exclues sont celles que bash 3.2 et bash 4.0 à 5.1 ne lisent pas comme bash 5.2, que le lecteur imite : pour elles, la décision reste celle de main. Sa première lecture ne change pas : tout ce qu'elle refuse reste refusé.`

Hors du patch, à écrire par la session : `.claude-plugin/plugin.json:3`, la version de correctif suivante de `main` au moment de la PR, rien d'autre dans ce fichier ; `NOTES-DE-VERSION.md`, une note en tête au format des précédentes (« Patch : … (ticket 35 de « gouverner nos boucles »). », « Ce qui change » : `git commit -F - <<'EOF'` seul dans sa commande passe, les formes exclues et pourquoi ; « Ce qu'un projet fait pour en profiter » : reposer `socle-chaine-de-production`, `references/agent/regles.mjs` → `scripts/agent/regles.mjs` et son banc ; un projet qui ne repose pas garde le contournement).

## Surfaces

| Surface | Preuve |
| --- | --- |
| un message passé par un seul here-doc à délimiteur cité, donné à un consommateur inerte, dans une commande sans substitution ni continuation, passe même s'il porte des apostrophes et cite une commande gardée (le fait) ; le reste est refusé comme sur `main` | `regles.test.mjs` « ticket 35 : un here-doc cité, seul, sans substitution, lu par un consommateur inerte, avec une apostrophe, passe ; sinon refusé comme sur main » |
| un corps n'est sauté que s'il est sûr : C1 à C5, X32, une expansion, deux here-docs ou un second `<<`, un exécuteur, un délimiteur non cité restent refusés | `regles.test.mjs` « ticket 35 : la seconde lecture de 7.9.x ne saute qu’un corps sûr — substitution, continuation, deux here-docs, exécuteur, délimiteur non cité : refusés » |
| les mémoires de la lecture de 7.9.x ne mêlent pas une décision avec corps sauté et une sans ; la garde appelée la première refuse les cas non sûrs | `regles.test.mjs` « ticket 35 : la décision ne dépend pas de l’ordre des appels — la garde d’abord, la lecture de 7.9.x seule ensuite, puis la garde » |
| `corpsSur` écarte un here-doc hors de la source de tête, un corps introuvable, une ligne qui commence par le délimiteur | `regles.test.mjs` « ticket 35 : corpsSur refuse un here-doc hors de la source de tête, un corps qui ne se retrouve pas dans la commande, une ligne qui commence par le délimiteur » |
| la monotonie : rien de ce que `main` refuse et que bash 5.2 lance ne passe ; aucune commande levée ne porte une forme exclue | les tests existants « A-51 ter : monotone par construction … » et « A-51 ter, /security-review de 83d3e01 … », verts sans changement ; les scripts de `35-annexes/` (§ « Vérification ») |
| la version | `git diff origin/main -- .claude-plugin/plugin.json` ne montre que `"version"` |

## Vérification

Jouée le 2026-11-30 sur une copie jetable de `main` à `50c50f2`, le patch appliqué :

- **Banc de la garde** : `node --test skills/chaine/socle-chaine-de-production/references/agent/regles.test.mjs` : 91 sur 91 avec le correctif ; avec le `regles.mjs` de `main` : 87 sur 91, les quatre tests du ticket rouges. Les sept bancs de `references/agent/` : 136 tests sur 136.
- **C1 à C5 et X32** : refusés par `main` et par ce correctif. C3, C4 et C5 passaient avec le correctif d'`A-281`, C1, C2 et X32 avec celui d'`A-278`. **Aucun n'a été exécuté par bash 3.2 ou 4.0 à 5.1** : ce conteneur n'a que bash 5.2, et le téléchargement de ces versions a été refusé à la session de rédaction par le contrôle des permissions. Ce qu'ils lanceraient sous ces versions vient des relectures et de la lecture des sources de bash, non d'une exécution.
- **Chaque condition a son test** : le banc rejoué sur seize variantes du correctif, une condition retirée chacune ; chacune rougit au moins un test du ticket :

  | Retiré | Tests rouges |
  | --- | --- |
  | un seul `<<` | « ne saute qu’un corps sûr », « l’ordre des appels » (`echo '<<'` après le corps) |
  | `lu.heredocs.length !== 1` | « ne saute qu’un corps sûr » (un `<<` cité sans here-doc : `corpsSur` lirait un here-doc absent) |
  | `$(` dans `LECTURE_SELON_BASH` | les trois premiers (P1 à P3, P10, C1 à C4, X32) |
  | `${`, `<(`, `>(`, l'accent grave, la continuation, chacun | « ne saute qu’un corps sûr », « l’ordre des appels » |
  | `!h.quote` | les trois premiers (P11) |
  | `h.lecture !== 'retire'` | « ne saute qu’un corps sûr », « l’ordre des appels » (le script lancé par `bash s.sh`) |
  | `!h.racine`, `brut === h.corps`, la ligne qui commence par le délimiteur, chacun | « corpsSur refuse … » (le test direct ; au niveau de la garde, les conditions globales les couvrent) |
  | les deux morceaux neutralisés à part (neutraliser toute la commande, puis recopier le corps) | les trois premiers (P4 à P7, P9 refusés) |
  | la clé du corps dans `derniersPushs`, ou dans `dernierDecoupage` | « l’ordre des appels » |

- **Corpus** (`35-annexes/monotonie.mjs`, élargi aux substitutions ouvertes avant l'opérateur, aux continuations de ligne, à `${…}`) : les 1 594 commandes que le banc donne à `decisionCommande` (celles de moins de 400 caractères), une trentaine de refus écrits à la main, placés devant, derrière, autour et dans dix-neuf sortes de here-docs à apostrophe et sept enveloppes, sur `feat/x`, `sujet/demo` et `develop` : 491 261 commandes, 1 233 905 couples refusés par `main`, **166 levés**. L'oracle bash 5.2 (`35-annexes/oracle.mjs`) les joue tous (58 commandes distinctes) : **0** lance une invocation que `main` refuse seule.
- **Fuzz à grammaire** (`35-annexes/fuzz.mjs`, élargi de même : `x=$(:;# l'\n) ; ` et `x=$(:;# (\n) ; ` avant l'opérateur, `"$(date)"`, `"${x}"`, une continuation sur la ligne d'ouverture, entre deux opérateurs ou après le corps) : graines 1 à 8, 60 000 commandes chacune, **464 levées**, **0** régression réelle à l'oracle bash 5.2. **Aucune commande levée, du corpus ou du fuzz, ne porte un second `<<` ni une forme de `LECTURE_SELON_BASH`** (relevé sur les 630 levées).
- **Temps** : les conditions ajoutées sont une division et une expression régulière linéaires sur la commande ; le reste du chemin est celui de `main`.

Pour la session :

1. Le § 0, puis `pnpm install --frozen-lockfile && pnpm test` : vert, avec le compte de `main` plus 3 (trois tests neufs, un test réécrit).
2. La monotonie, dans un dossier hors du dépôt : `avant.mjs` est `git show origin/main:skills/chaine/socle-chaine-de-production/references/agent/regles.mjs`, `apres.mjs` celui de la branche (ils ne dépendent que de `node:fs` et `node:path`). Le journal : une copie de `avant.mjs` dans `recueil/regles.mjs`, où `export function decisionCommande(` devient `function decisionCommande0(`, avec en tête `import { appendFileSync } from 'node:fs';` et en fin `export function decisionCommande(c, ctx) { appendFileSync('<chemin absolu de recueil>/journal.jsonl', JSON.stringify(c) + '\n'); return decisionCommande0(c, ctx); }`, et le `regles.test.mjs` de la branche copié à côté ; `node --test recueil/regles.test.mjs` (des tests de la copie échouent, sans importance). Puis `node <annexes>/monotonie.mjs avant.mjs apres.mjs recueil/journal.jsonl levees.json`, `node <annexes>/oracle.mjs avant.mjs levees.json`, et pour g de 1 à 8 `node <annexes>/fuzz.mjs avant.mjs apres.mjs g 60000 fg.json` puis `node <annexes>/oracle.mjs avant.mjs fg.json` : chaque oracle sort 0 et écrit `régressions réelles (bash lance un refus de AVANT): 0`.
3. Si la session dispose de bash 3.2 et d'un bash 4.0 à 5.1, elle rejoue C1 à C5 et X32 (`git` remplacé par un script qui journalise) et note dans la PR qui lance le push ; sinon elle l'écrit dans la PR.
4. `git diff origin/main --stat` ne montre que les cinq fichiers des « Fichiers chauds ».

## Hors périmètre

- **La forme `git commit -m "$(cat <<'EOF' … EOF\n)"`** (et `gh pr create --body "$(cat <<'EOF' …)"`) à apostrophe : refusée comme sur `main` quand une apostrophe de son corps s'apparie à une apostrophe qui suit (P1 à P3, P10). Une substitution est une forme que les versions de bash lisent différemment (`A-282`). Contournement : `git commit -F - <<'EOF'` seul dans sa commande.
- **Deux here-docs, `<<EOF` non cité et `<<\EOF`** à apostrophe (P8, P11, P12) : refusés comme sur `main` (décision 5).
- **Le here-doc fermé par `EOF )` ou `EOF)` dans un `$(…)`** : le lecteur par jetons le lit encore comme corps, et `x=$(cat <<'EOF'\nl'a\nEOF )\ngh api -f message="fix(api): x" -X PUT repos/o/r/contents/a.md\nEOF\n) ; echo 'x'` **passe sur `main`** alors que bash lance le `gh api` (oracle du 2026-11-30). Ce ticket ne l'aggrave pas ; le trou est rangé « à un ticket du lecteur » par le ticket 17 de « capitaine à jour et testé ».
- **Un script écrit par here-doc puis lancé** : `cat <<'EOF' > s.sh\nla\ngit -c user.name="a;b" push --force origin feat/x\nEOF\nbash s.sh ; echo x` **passe sur `main`** (sans apostrophe : ce n'est pas le défaut du ticket) ; le lecteur relit le corps par prudence (exécuteur présent) sans y voir le push à séparateur cité. Ce ticket ne le change pas. À porter au ticket du lecteur.
- **Les refus par prudence de la première lecture** (`git commit -m "fix: l'architecte ; gh pr merge"`) et le coût de ses motifs : inchangés.

## Version

Correctif : la version de correctif suivante de `main` au moment de la PR, avec sa note en tête de `NOTES-DE-VERSION.md`.

## Comments

- 2026-11-30 — Architecte. Les sections au-dessus des commentaires décrivent le correctif abandonné ; leurs renvois à `35-annexes/` se lisent au commit `46d58a16`, plus dans l'arbre.

- 2026-11-30 — Architecte (`A-283`). **Abandonné.** Troisième tour de relecture neuve : deux contournements de plus, `!(…)` sous `shopt -s extglob` et `$[ … ]`, qui avalent le `<<` dans une lecture brute de bash. Joués par l'architecte sur une copie de `main` à `50c50f2` avec le patch de ce ticket : la garde laisse passer les deux commandes, `main` les refuse ; exécutées par bash 5.2 avec un `git` factice qui écrit ses arguments, les deux lancent `git -c user.name=a;b push --force origin feat/x`. En trois tours, huit contournements ; chaque liste d'exclusion en laisse un autre, parce que le correctif suppose que bash voit un here-doc là où le lecteur le voit. Le refus à tort est gardé. Contournement pour un agent : écrire le message dans un fichier, puis `git commit -F <fichier>`. Le patch et les annexes restent dans l'historique du dépôt, au commit `46d58a16` (`git show 46d58a16:docs/issues/gouverner-nos-boucles/issues/35-annexes/correctif.patch`) ; les huit commandes vont au banc de la garde par un ticket à part, comme refus attendus.

- 2026-11-30 — Architecte (`A-282`). Second tour de relecture neuve « pas prêt » : une substitution ouverte avant l'opérateur, que bash 3.2 et 4.0 à 5.1 prolongent dans le corps (doute du relecteur, rien d'exécuté), et une continuation de ligne entre deux opérateurs. Règle restreinte à une commande entière sans aucune forme dont la lecture varie avec la version de bash (`$(`, `<(`, `>(`, accent grave, `${`, `\` en fin de ligne) et à un seul here-doc. P8 redevient refusé, comme sur `main` : accepté. Troisième tour de relecture neuve demandé.

- 2026-11-30 — Repris par le rédacteur (opus) selon `A-282`, après le second tour de relecture neuve (« pas prêt »). `corpsSur` remplace `corpsInertes` : un corps n'est sûr que si la commande entière, corps compris, n'a qu'un `<<` et aucune forme de `LECTURE_SELON_BASH` (`$(`, `<(`, `>(`, accent grave, `${`, continuation), plus les conditions propres du here-doc ; sinon la décision est celle de `main`. C3, C4 (substitution ouverte avant l'opérateur) et C5 (continuation entre deux opérateurs) entrent au banc, refusés ; ils passaient avec le correctif d'`A-281`. Les phrases qui prétendaient la sûreté « pour toutes les versions » sont remplacées : la sûreté tient à l'exclusion des formes dont la lecture varie avec la version de bash. Le § 0 donne les commandes `git apply --include` et `--exclude`, et le patch dit ce qu'il ne porte pas. Fuzz et corpus élargis ; seize variantes, chacune rougit un test. Conséquence : P8 (deux here-docs) reste refusé, comme la forme `-m "$(cat <<'EOF' …)"`.
- 2026-11-30 — Architecte (`A-281`). Relecture neuve « pas prêt » : deux contournements (C1, C2), confirmés côté garde par l'architecte. Règle durcie par le rédacteur : aucun corps n'est sûr dans une substitution, et l'opérateur est seul sur sa ligne (X32 montre qu'une règle sur le seul contenu du corps ne suffit pas). Acceptée : la forme `git commit -m "$(cat <<'EOF' …)"` reste refusée quand son corps porte une apostrophe, la forme `git commit -F - <<'EOF'` passe. Les bash 3.2 à 5.1 ne sont pas installés pour l'essai : la sûreté vaut par construction (sans corps sûr, la décision est celle de `main`). Second tour de relecture neuve demandé sur la règle durcie.
- 2026-11-30 — Repris par le rédacteur (opus) après la relecture par un agent neuf (« pas prêt », deux contournements C1 et C2 confirmés par l'architecte côté garde) et les arbitrages de l'architecte. Règle de la décision 2 durcie : aucun corps en substitution n'est sûr (la règle proposée, seul here-doc de sa substitution et aucun `)` ni accent grave dans le corps, laissait passer X32 pour bash 3.2) ; un opérateur seul sur sa ligne. Mémoire `derniersPushs` indexée par les corps (constat 3). Tests : C1, C2, X32 et un cas par condition, l'ordre des appels, un test direct de `corpsInertes` ; les cas que le lecteur refusait seul sont remplacés (constat 7) ; P11 refusé faute de corps sûr, non par la première lecture (constat 5). Fuzz et corpus élargis aux substitutions à plusieurs here-docs et aux corps à `)`. Conséquence pour le besoin : la forme `git commit -m "$(cat <<'EOF' … )"` reste refusée quand une apostrophe de son corps s'apparie à une apostrophe qui suit ; seule `git commit -F - <<'EOF'` est levée. Base passée à `50c50f2` (plugin 9.3.4), code de la garde inchangé.
- 2026-11-30 — Architecte (`A-278`). Ce dessin vaut le regrillage demandé le 2026-11-16 : il ne change que la seconde lecture, sur des corps que le lecteur par jetons sait inertes, et sa monotonie est éprouvée par corpus, fuzz et oracle bash. Modèle passé à opus. Le trou du sous-shell `$(cat <<'EOF' … EOF )`, présent sur `main` et non aggravé, reste hors de ce ticket. La relecture par un agent neuf porte aussi une attaque de contournement.
- 2026-11-30 — Récrit par un rédacteur (opus) contre le lecteur par jetons, sur `main` à `19e61af` (plugin 9.3.3) : le défaut existe encore (les cinq commandes du tableau refusées, la lecture de 7.9.x seule en cause, le lecteur par jetons les laisse passer). Le remède du 2026-11-14 est abandonné (il touchait la première lecture, comme l'allègement d'A-51 bis) ; le nouveau ne change que la seconde lecture et seulement sur des corps que le lecteur sait inertes. Correctif, tests et preuves joués sur une copie jetable ; scripts de preuve dans `35-annexes/`. À l'architecte de dire si ce dessin vaut le regrillage demandé le 2026-11-16.
- 2026-11-14 — **Suspendu par l'architecte, rangé sous le ticket 33** (lecteur de commandes par vrais jetons). Relecture par un agent neuf (opus) : pas prêt. Avec son propre corpus (225 732 commandes, 677 196 couples sur `feat/x`, `sujet/demo`, `develop`) et un oracle bash (programmes remplacés par des scripts qui journalisent), le correctif de ce ticket laisse passer **23 231** couples que `origin/main` refuse et dont bash lance vraiment la commande dangereuse ; celui du projet qui a rapporté le défaut, 56 334. Formes : `<<EOF` dans des guillemets doubles qui portent `$` ou un accent grave (la décision 1 ne tient pas), commentaire `# <<EOF`, `<<<`, `\<<`, `$((1<<EOF))`, corps donné à un shell (`bash <<'EOF'`, `| bash`, `source /dev/stdin`, `python3` et `os.system`), ligne d'ouverture lue par les lecteurs de push et de `gh` mais pas par `COMMANDES_INTERDITES` ni `ajouts` (`cat <<'EOF' ; npm install x`), appariement des apostrophes ou des guillemets déplacé par le retrait d'un corps. Toutes passent déjà sur `origin/main` **sans** apostrophe : `origin/main` ne les refusait que par accident ; mais la monotonie est absolue pour une garde, et une variante plus fine du relecteur reste à 2 504 régressions. Il faut concevoir : c'est le travail du ticket 33, pas un correctif à motifs (décision d'après la PR 89 : plus de motifs dans `regles.mjs`). Gain mesuré à garder pour le 33 : 18 refus à tort sur 110 commandes réalistes sur `origin/main`, 0 après, sans commande dangereuse. Temps : 30 000 lignes `cat <<EOF` non fermées puis un push, 43 s sur `origin/main`, 57 s avec ce correctif (proche du délai de 60 s de la garde). **D'ici au 33** : le contournement est écrit dans les consignes des sessions — un message long par `git commit -F <fichier>` ou `--body-file`, jamais par here-doc. **Pour le 33** : le corpus et l'oracle du relecteur deviennent son critère d'acceptation (aucune commande que bash exécute et que `origin/main` refuse ne passe) ; les formes ci-dessus en sont les cas nommés. Le ticket repose sur `cadb4e5` ; `main` est depuis à `2826309`, plugin 7.8.2 (trois fichiers du ticket inchangés).
- 2026-11-14 — Écrit par un agent (opus) sur `cadb4e5` : correctif du projet écarté (6 régressions sur 16 000 au fuzz à oracle bash), balayage unique « here-doc qui se ferme ou texte cité » ; 0 régression sur son propre corpus (98 890 commandes), faux refus 375 sur 1 120 → 0 ; 458 tests.
- 2026-11-14 — Instruit sur `cadb4e5` (plugin 7.7.0). Le correctif du projet a été vérifié puis refait : il lève le faux refus mais laisse passer des commandes que `origin/main` refuse (la fuzz les a trouvées), il ne garde pas la ligne d'ouverture d'un here-doc, et son test n'est pas rouge sur `origin/main` (l'exemple du projet a son apostrophe dans des guillemets doubles). Le correctif retenu est celui du § 1.
- 2026-11-16 — Architecte. Le ticket 33 est fait (PR #98, A-51 ter) : la garde refuse l'union du lecteur par jetons et de la lecture de 7.9.x **sur la commande d'origine**. Le remède écrit ici (retirer d'abord les corps de here-doc dans la lecture à séparateurs cités) est périmé : il rendrait l'union non monotone, comme l'allègement d'A-51 bis (contournement trouvé par `/security-review` sur `83d3e01`). Lever ces refus à tort sans rompre la monotonie demande un autre dessin : à regriller avant toute rédaction. Reste `needs-triage`.

