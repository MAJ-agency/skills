# La garde de commandes lit le corps d'un heredoc comme des commandes dès qu'il porte une apostrophe : la seconde lecture de 7.9.x saute les corps sûrs que le lecteur par jetons retire

Status: ready-for-agent
Type: défaut
Label: contre-revue
Modèle: opus — la garde de commandes est un hook de sécurité, et la décision 2 (« un corps est sûr ») est le seul point où une erreur laisserait passer une commande ; le code, les deux tests et les trois phrases de documentation sont donnés mot pour mot (et en un patch, `35-annexes/correctif.patch`, qui s'applique à `main` à `19e61af`), et la preuve de monotonie se rejoue par trois scripts d'annexe (`A-278`).
Blocked by: —
Dépendances: —
Fichiers chauds: `skills/chaine/socle-chaine-de-production/references/agent/regles.mjs` (`decisionCommande` 2740-2754, la fin 2751-2753 ; dans `LECTURE_7_9`, `dernierDecoupage` 3137, `segmentsDeCommande` 3150-3159, l'en-tête et la signature de `decisionCommande` 3343-3356) ; `skills/chaine/socle-chaine-de-production/references/agent/regles.test.mjs` (le test « A-51 ter : un here-doc quoté lu par un consommateur inerte… », 542-563, et un test neuf après lui, avant 565) ; `skills/chaine/socle-chaine-de-production/references/CONTENU.md` (la ligne 13, trois passages) ; `.claude-plugin/plugin.json` et `NOTES-DE-VERSION.md`. Lignes lues sur `origin/main` à `19e61af` (plugin 9.3.3). **Aucune PR ouverte ne touche `regles.mjs`, `regles.test.mjs` ni ce `CONTENU.md`** (relevé du 2026-11-30) ; cinq PR ouvertes touchent `.claude-plugin/plugin.json` et `NOTES-DE-VERSION.md` : 44, 161, 162, 182 et 190 (162 et 190 prennent déjà 9.3.4) : la seconde à entrer se remet sur `main`.

## Le besoin

**Le fait**, rapporté le 2026-11-14 par un projet qui pose le socle, et toujours vrai sur `main` à `19e61af` (plugin 9.3.3) : la garde de commandes (`garde-commandes`, hook `PreToolUse` de Bash) refuse un message en français passé par un here-doc à délimiteur cité dès que le corps porte une apostrophe et cite une commande gardée, et qu'une apostrophe suit la ligne de fin. Toute session qui écrit un message de commit ou de PR en français par `git commit -F - <<'EOF'` ou `git commit -m "$(cat <<'EOF' … )"` y tombe : le refus vise un texte qui n'est pas une commande, et la session perd un tour à le contourner (`git commit -F <fichier>`, `--body-file`).

Joué le 2026-11-30 sur une copie de `main` à `19e61af`, `decisionCommande(commande, { brancheCourante: () => 'feat/x' })` :

| Commande (`\n` : saut de ligne) | lecteur par jetons | lecture de 7.9.x | garde |
| --- | --- | --- | --- |
| `git commit -F - <<'EOF'\nfix(chaine): le capitaine seul lance gh pr merge\nl'architecte ne le lance pas\nEOF\ngit log --format='%s' -1` | passe | refuse | refuse (`gh`) |
| `git commit -F - <<'EOF'\nfix: plus de git push --force origin feat/x\nl'architecte\nEOF\ngit log --format='%s' -1` | passe | refuse | refuse (push forcé) |
| `git commit -F - <<-'EOF'\n\tfix: gh pr merge\n\tl'architecte\n\tEOF\necho 'fait'` | passe | refuse | refuse (`gh`) |
| `cat <<"FIN"\ngh pr merge 12\nl'architecte\nFIN\necho 'fait'` | passe | refuse | refuse (`gh`) |
| `cat <<'A' > a\ngh pr merge 1 ; l'un\nA\ncat <<'B' > b\nd'autre\nB\n` | passe | refuse | refuse (`gh`) |
| `python3 - <<'EOF'\nprint("l'architecte : gh pr merge, gh repo sync")\nEOF\n` | passe | passe | passe |

Les douze cas P1 à P12 du banc (`regles.test.mjs:545`) sont refusés de même, et le test l'exige aujourd'hui : A-51 ter a laissé ces refus à tort en l'état et renvoyé leur levée ici.

Quand le ticket est fait : un message ou un script passé par un here-doc à délimiteur cité, donné à un consommateur inerte, passe, même s'il porte des apostrophes et cite `gh pr merge` ou un push forcé ; tout ce que `main` refuse et que bash lancerait reste refusé (la monotonie, § « Vérification »).

## La cause, à la source

- `decisionCommande` (`regles.mjs:2740-2754`) refuse l'union de deux lectures (A-51 ter) : la décision du lecteur par jetons, puis `LECTURE_7_9.decisionCommande(commande, memoire)` sur la commande d'origine (`:2753`).
- La lecture de 7.9.x lit chaque commande deux fois, dans `segmentsDeCommande` (`:3150-3159`) : brute (`lireSegments(commande)`, qui retire les corps de here-doc par `sansHeredocs79` avant tout), puis à séparateurs cités neutralisés (`:3155`, `const cites = commande.replace(/'[^']*'|"(?:[^"\\$`]|\\[^$`])*"/g, …)`). La seconde neutralise les textes cités **avant** que `lireSegments` retire les corps : l'apostrophe de `l'architecte` ouvre un faux texte cité qui court jusqu'à la prochaine apostrophe, après la ligne de fin (`--format='%s'`, `echo 'fait'`, le here-doc suivant) ; la ligne de fin devient `_`, le here-doc ne se ferme plus, et son corps se lit comme des commandes.
- Le lecteur par jetons sait déjà où est chaque corps et s'il est lu : `lireCommande(commande).heredocs` donne pour chacun `operateur`, `delimiteur`, `quote`, `lecture` (`retire` quand le consommateur et le pipeline sont inertes, qu'aucun exécuteur ne figure dans la commande et que chaque substitution englobante est inerte, `lectureDuCorps`, `:1519-1532`), `racine`, `debutCorps` et `finCorps` (fin de la ligne de fin comprise, `:1212-1214`). Pour `<<-`, `corps` est rendu sans ses tabulations de tête.
- Le remède écrit ici le 2026-11-14 (un balayage unique qui retire les corps de here-doc avant la neutralisation) et l'allègement d'A-51 bis (retirer les corps inertes avant toute la lecture de 7.9.x) changeaient l'appariement des here-docs de la **première** lecture : un push qui suit `EOF )` dans `x=$(cat <<'EOF' … EOF )` passait (`/security-review` sur `83d3e01`, test `regles.test.mjs` « A-51 ter, /security-review de 83d3e01 »). Ce ticket ne touche pas la première lecture.

## Décisions

1. **La première lecture de 7.9.x ne change pas.** Elle se joue toujours sur la commande d'origine, avec `sansHeredocs79` : tout ce qu'elle refuse sur `main` reste refusé, par construction. Seule la seconde lecture, à séparateurs cités, change, et seulement quand la commande ne porte que des corps sûrs (décision 2).
2. **Un corps est sûr** quand son here-doc est un `<<` ou un `<<-` à délimiteur cité (`quote`), que le lecteur le retire (`lecture === 'retire'`), qu'il est lu dans la source de tête (`racine`), que son texte tel qu'écrit se retrouve dans la commande à `debutCorps`, et qu'**aucune ligne du corps ne commence par le délimiteur** (après des blancs). La dernière condition couvre `EOF )` et `EOF)` dans un `$(…)`, que bash ferme et que le lecteur lit encore comme corps : sans elle, l'oracle bash trouve 17 commandes lancées que `main` refuse (graine 1 de `fuzz.mjs`, par exemple `x=$(cat <<\EOF\nEOF) \ngh api -f title="x (y)" -X PATCH repos/o/r/git/refs/heads/x \nEOF\n) || …`). **Un seul here-doc de la commande qui n'est pas sûr, et aucun corps n'est sauté** : la lecture est celle de `main`.
3. **Dans la seconde lecture, un corps sûr est recopié tel quel**, et l'appariement des textes cités reprend après lui : la neutralisation joue sur chaque morceau de la commande entre deux corps, séparément. Le corps n'est pas vidé : la seconde lecture y voit ce qu'y voit la première, et `sansHeredocs79` y apparie ses here-docs comme sur la commande d'origine.
4. **Ce qui reste refusé comme sur `main`** : un délimiteur non cité (`<<EOF`, P11 : le corps porte des substitutions que bash exécute), et `<<\EOF` (P12 : la première lecture ne le reconnaît pas comme here-doc et lit son corps). Contournement inchangé pour eux : `<<'EOF'`, ou `git commit -F <fichier>`, `--body-file`.
5. **Le test « A-51 ter : un here-doc quoté lu par un consommateur inerte, avec une apostrophe, est refusé comme sur main » s'inverse** pour P1 à P10 : c'est l'objet du ticket, qu'A-51 ter a renvoyé ici. P11 et P12 y restent refusés, et la lecture de 7.9.x seule, sans corps sauté, les refuse toujours tous les douze (l'assertion de la dernière ligne du test ne change pas). Aucun autre test n'est retiré, sauté ni assoupli.
6. **Version : correctif**, la version de correctif suivante de `main` au moment de la PR (9.3.4 sur `main` à `19e61af`, mais les PR ouvertes 162 et 190 la prennent déjà). Une note en tête de `NOTES-DE-VERSION.md`.
7. PR vers `main`. `Label: contre-revue` : la PR suit le régime de relecture du dépôt, et la revue passe `/security-review` (la garde est un hook de sécurité). Commits sous les hooks.

## Où

Base : `origin/main` à `19e61af` (plugin **9.3.3**). La session retrouve les lignes par leur texte.

- `skills/chaine/socle-chaine-de-production/references/agent/regles.mjs` :
  - `decisionCommande`, son dernier commentaire et son `return` (`:2751-2753`) ;
  - dans `LECTURE_7_9`, `let dernierDecoupage = { commande: null, segments: [] };` (`:3137`) ;
  - `segmentsDeCommande` de `LECTURE_7_9` (`:3150-3159`), dont la ligne `const cites = …` (`:3155`) ;
  - l'en-tête de `decisionCommande` de `LECTURE_7_9` (`:3343-3355`) et sa signature (`:3356`).
- `skills/chaine/socle-chaine-de-production/references/agent/regles.test.mjs` : le commentaire et le test des lignes 542-563, et la place d'un test neuf, juste avant `test('ticket 33 : ce qui passait passe encore …` (`:565`).
- `skills/chaine/socle-chaine-de-production/references/CONTENU.md:13`, trois passages du paragraphe de `garde-commandes`.
- `.claude-plugin/plugin.json:3` et `NOTES-DE-VERSION.md` (en tête, au-dessus de `## 9.3.3`).

## À faire, dans l'ordre

Le patch `35-annexes/correctif.patch` porte les §§ 1 à 3 tels quels (`git apply docs/issues/gouverner-nos-boucles/issues/35-annexes/correctif.patch`) ; les blocs ci-dessous en sont le texte.

### 0. Les tests d'abord, vus rouges sur `main`

Le § 2 seul, puis `node --test skills/chaine/socle-chaine-de-production/references/agent/regles.test.mjs` : **2 rouges sur 89** (« ticket 35 : un here-doc quoté lu par un consommateur inerte, avec une apostrophe, passe ; … » et « ticket 35 : la seconde lecture de 7.9.x ne saute qu'un corps sûr — … »). Puis le § 1 : **89 sur 89**.

### 1. `regles.mjs`

**a.** Dans `decisionCommande`, remplacer ces quatre lignes, la fin de la fonction et son `}` :

```js
  // L'union (A-51 ter) : ce que la lecture de 7.9.x refuse sur la commande d'origine est refusé. Elle la lit
  // entière, sans rien en retirer : tout refus de 7.9.x reste un refus de la garde, par construction.
  return LECTURE_7_9.decisionCommande(commande, memoire);
}
```

par ce bloc, qui ajoute la fonction `corpsInertes` juste après :

```js
  // L'union (A-51 ter) : ce que la lecture de 7.9.x refuse sur la commande d'origine est refusé. Elle la lit
  // entière, sans rien en retirer : tout refus de sa première lecture reste un refus de la garde, par construction.
  // Sa seconde lecture, à séparateurs cités, n'apparie pas ses textes cités à travers un corps inerte (ticket 35).
  return LECTURE_7_9.decisionCommande(commande, memoire, corpsInertes(lu, commande));
}

/**
 * Les corps de here-doc que la seconde lecture de 7.9.x n'a pas à parcourir pour apparier ses textes cités
 * (ticket 35) : `[debut, fin]` dans la commande, triés, ou `null` si un seul here-doc de la commande n'est pas
 * sûr. Un corps est sûr quand son délimiteur est cité, que le lecteur le retire (consommateur et pipeline
 * inertes, aucun exécuteur dans la commande, substitutions englobantes inertes), qu'il est lu dans la source de
 * tête et qu'aucune de ses lignes ne commence par le délimiteur (bash ferme un here-doc d'un `$(…)` sur `EOF )`,
 * que le lecteur lit encore comme corps). Sans quoi l'apostrophe d'un texte français (`l'architecte`) ouvre,
 * pour la seconde lecture, un faux texte cité qui avale la ligne de fin, et le corps se lit comme des commandes.
 */
function corpsInertes(lu, commande) {
  if (lu.heredocs.length === 0) return null;
  const corps = [];
  for (const h of lu.heredocs) {
    if ((h.operateur !== '<<' && h.operateur !== '<<-') || !h.quote || h.lecture !== 'retire' || !h.racine) return null;
    if (typeof h.debutCorps !== 'number' || typeof h.finCorps !== 'number') return null;
    // Le corps tel qu'écrit, tabulations de tête comprises (`<<-`), sans sa ligne de fin.
    const brut = commande.slice(h.debutCorps, h.finCorps).replace(/(^|\n)[^\n]*\n?$/, '$1');
    if ((h.operateur === '<<-' ? brut.replace(/^\t+/gm, '') : brut) !== h.corps) return null;
    if (brut.split('\n').some((ligne) => ligne.trimStart().startsWith(h.delimiteur))) return null;
    corps.push([h.debutCorps, h.debutCorps + brut.length]);
  }
  return corps.sort((a, b) => a[0] - b[0]);
}
```

**b.** Dans `LECTURE_7_9`, remplacer `  let dernierDecoupage = { commande: null, segments: [] };` par :

```js
  let dernierDecoupage = { commande: null, corps: '', segments: [] };
  /** Les corps inertes de la commande en cours (`corpsInertes`), posés par `decisionCommande` le temps d'une décision. */
  let corpsEnCours = null;
  /** Le texte dont les séparateurs et les blancs des textes cités sont devenus `_` (hors texte à substitution). */
  const neutraliser = (texte) => texte.replace(/'[^']*'|"(?:[^"\\$`]|\\[^$`])*"/g, (cite) => cite.replace(/[;&|()\s]/g, '_'));
```

**c.** Remplacer `segmentsDeCommande` de `LECTURE_7_9` (de `  function segmentsDeCommande(commande) {` à son `}`, son en-tête JSDoc ne change pas) par :

```js
  function segmentsDeCommande(commande) {
    const cle = corpsEnCours ? corpsEnCours.join(';') : '';
    if (dernierDecoupage.commande === commande && dernierDecoupage.corps === cle) return dernierDecoupage.segments;
    // Un séparateur cité n'en est pas un (`-f message="fix(api): x"`, `-c user.name="a;b"`) : la commande se lit en
    // plus avec les séparateurs et les blancs de ses textes cités neutralisés (hors texte à substitution, lu comme
    // avant). Une lecture en plus : rien de ce que la première refuse ne passe. Les corps inertes (ticket 35) sont
    // recopiés tels quels, et l'appariement des textes cités reprend après chacun d'eux.
    let cites = '';
    let fin = 0;
    for (const [a, b] of corpsEnCours ?? []) {
      cites += neutraliser(commande.slice(fin, a)) + commande.slice(a, b);
      fin = b;
    }
    cites += neutraliser(commande.slice(fin));
    const segments = Object.freeze([...lireSegments(commande), ...(cites === commande ? [] : lireSegments(cites))].map((x) => Object.freeze(x)));
    dernierDecoupage = { commande, corps: cle, segments };
    return segments;
  }
```

**d.** Dans l'en-tête JSDoc de `decisionCommande` de `LECTURE_7_9`, après la ligne `   *   (\`--registry\`, \`--config.*\`) ; un seul paquet absent ou une telle option, et elle est refusée.`, et en place de `   */` puis de la ligne de signature `  function decisionCommande(commande, { dependancesPrevues = () => null, brancheCourante = () => null, brancheParDefaut = () => null } = {}) {`, écrire ce qui suit ; le corps de l'ancienne fonction, à partir de `    const code = sansTexte(commande);`, devient celui de `decider` sans changer :

```js
   * @param {[number, number][] | null} [corps] les corps inertes de `corpsInertes` (ticket 35), que la seconde
   *   lecture recopie sans y apparier de texte cité ; `null`, la lecture de main.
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
    const code = sansTexte(commande);
    // Aussi sur la commande aux mots dénudés : un mot cité seul (`"git"`, `$'git'`, `"--no-verify"`), des
    // guillemets vides ou une barre oblique inverse dans un mot (`g''it`, `g\it`) ne cachent pas un motif.
    const nu = sansTexte(motsDenudes(commande));
    for (const [motif, raison] of COMMANDES_INTERDITES) if (motif.test(code) || motif.test(nu)) return { decision: 'refuser', raison };
    let branche;
    const courante = () => (branche === undefined ? (branche = brancheCourante()) : branche);
    if (pousseSurUnSujet(commande, courante)) return { decision: 'refuser', raison: RAISON_PUSH_SUJET };
    if (pushSansRefspec(commande) && (courante() ?? '').startsWith('sujet/')) return { decision: 'refuser', raison: RAISON_PUSH_SUJET };
```

`lireSegments`, `sansGuillemets`, `sansTexte`, `segmentsDAvant`, `sansHeredocs79`, le lecteur par jetons, `decisionDuLecteur`, `garde-commandes.mjs` et `garde-github.mjs` ne changent pas.

### 2. `regles.test.mjs`

**a.** Remplacer le commentaire et le titre du test des lignes 542-545 :

```js
// A-51 ter : la lecture de 7.9.x se joue sur la commande d'origine. Ces here-docs à apostrophe, que le lecteur par jetons
// laisse passer, sont refusés comme sur main (contournement : `git commit -F <fichier>`, `--body-file`) ; leur levée est
// le ticket 35.
test('A-51 ter : un here-doc quoté lu par un consommateur inerte, avec une apostrophe, est refusé comme sur main (refus à tort de 7.9.x)', () => {
```

par :

```js
// A-51 ter : la lecture de 7.9.x se joue sur la commande d'origine. Ticket 35 : sa seconde lecture, à séparateurs
// cités, n'apparie plus ses textes cités à travers un corps de here-doc quoté que le lecteur par jetons retire ; ces
// here-docs à apostrophe passent. Un délimiteur non quoté (P11) ou que 7.9.x ne reconnaît pas (`<<\EOF`, P12) reste
// refusé comme sur main, par sa première lecture.
test('ticket 35 : un here-doc quoté lu par un consommateur inerte, avec une apostrophe, passe ; non quoté ou en <<\\EOF, refusé comme sur main', () => {
```

**b.** Dans ce même test, remplacer `  assert.deepEqual(ecarts(commandes, 'refuser'), []);` par :

```js
  assert.deepEqual(ecarts(commandes.slice(0, 10), 'passe'), []);
  assert.deepEqual(ecarts(commandes.slice(10), 'refuser'), []);
  // Sans les corps inertes, la lecture de 7.9.x reste celle de main : elle les refuse tous.
```

La liste P1 à P12 et la dernière ligne (`for (const c of commandes) assert.equal(LECTURE_7_9.decisionCommande(c, CTX_33)?.decision, 'refuser', c);`) ne changent pas.

**c.** Insérer ce test tel quel juste après, avant `test('ticket 33 : ce qui passait passe encore …` :

```js
test('ticket 35 : la seconde lecture de 7.9.x ne saute qu’un corps sûr — ce qui l’entoure, un corps à ligne de fin ambiguë, un exécuteur restent refusés', () => {
  const F = F_33;
  // Le texte dangereux n'est que le corps d'un here-doc quoté donné à un consommateur inerte : il passe.
  const passent = [
    "cat <<'A' > a\ngh pr merge 1 ; l'un\nA\ncat <<'B' > b\nd'autre\nB\n",
    `cat <<'EOF' | tee a\n${F}\nl'architecte\nEOF\necho 'fait'`,
    `x=$(cat <<'EOF'\nl'a ; gh pr merge 1\nEOF\n) && echo 'fait'`,
  ];
  assert.deepEqual(ecarts(passent, 'passe'), []);
  const refuses = [
    // Ce qui suit le corps, ou ouvre sa ligne, est une vraie commande.
    `cat <<'EOF'\nl'architecte\nEOF\ngh api -f message="fix(api): x" -X PUT repos/o/r/contents/a.md`,
    `cat <<'EOF'\nl'architecte\nEOF\ngit -c user.name="a;b" push --force origin feat/x`,
    `cat <<'EOF' ; gh api -f message="fix(api): x" -X PUT repos/o/r/contents/a.md\nl'a\nEOF\necho 'x'`,
    `git commit -F - <<'EOF'\nfix: l'agent\nEOF\necho "a;b" ; ${F} ; echo 'x'`,
    // bash ferme un here-doc d'un `$(…)` sur une ligne qui commence par son délimiteur : le corps n'est pas sûr.
    `x=$(cat <<\\EOF\nEOF) \ngh api -f title="x (y)" -X PATCH repos/o/r/git/refs/heads/x \nEOF\n) || git log --format='%s' -1`,
    `x=$(cat <<E'O'F\nEOF ) gh api -f title="x (y)" -X PATCH repos/o/r/git/refs/heads/x \nEOF\n)`,
    `cat m | x=$(git commit -F - <<'EOF'\nA\nEOFX\nEOF )\ngit -c user.name="a;b" push -f\nEOF\n)`,
    `x=$(cat <<'EOF'\nl'a\nEOF )\n${F}\nEOF\n) ; echo 'x'`,
    // Un exécuteur dans la commande : aucun corps n'est sûr.
    `cat <<'EOF' > s.sh\n${F}\nl'a\nEOF\nbash s.sh ; echo 'x'`,
    `python3 - <<'EOF'\nimport os ; os.system("gh pr merge 1")\nl'a\nEOF\necho 'x'`,
  ];
  assert.deepEqual(ecarts(refuses, 'refuser'), []);
});
```

Il prouve : trois passages (deux here-docs à apostrophe, un pipeline vers `tee`, un `$(…)` affecté) ; les refus de ce qui suit le corps ou ouvre sa ligne (séparateurs cités que seule la seconde lecture lit) ; la garde de la décision 2 sur la ligne de fin ambiguë (les trois cas `EOF)`, `EOF )` qui passent sans elle, et la forme du `/security-review` de `83d3e01`) ; un exécuteur dans la commande.

### 3. Les textes

`skills/chaine/socle-chaine-de-production/references/CONTENU.md:13`, trois remplacements, une occurrence chacun :

- `(la lecture de 7.9.x, dans l'union, peut encore le refuser, voir plus bas)` devient `(la lecture de 7.9.x, dans l'union, ne le refuse plus quand son délimiteur est cité, voir plus bas)`.
- `la lecture de 7.9.x, jouée dans l'union sur toute la commande, qui refuse encore une commande à here-doc dès qu'une apostrophe d'un corps fausse son découpage, même quand le lecteur sait ce corps inerte (contournement : le texte dans un fichier, \`git commit -F <fichier>\`, \`gh … --body-file <fichier>\`) ;` devient `la lecture de 7.9.x, jouée dans l'union sur toute la commande, qui refuse encore une commande à here-doc dès qu'une apostrophe d'un corps fausse son découpage quand le délimiteur n'est pas cité (\`<<EOF\`), s'écrit \`<<\EOF\`, ou que le corps n'est pas sûr (voir plus bas) (contournement : un délimiteur cité, \`<<'EOF'\`, ou le texte dans un fichier, \`git commit -F <fichier>\`, \`gh … --body-file <fichier>\`) ;`.
- `En contrepartie, les refus à tort de 7.9.x demeurent, ceux des here-docs à apostrophe compris : \`git commit -F - <<'EOF'\` dont le message porte une apostrophe et cite une commande gardée est refusé, comme sur main (contournement : \`git commit -F <fichier>\`, \`--body-file\`) ; leur levée est le ticket 35.` devient `En contrepartie, les refus à tort de 7.9.x demeurent, sauf un (ticket 35) : sa seconde lecture, à séparateurs cités, n'apparie plus ses textes cités à travers un corps sûr, c'est-à-dire le corps d'un here-doc à délimiteur cité que le lecteur retire, lu dans la commande de tête, dont aucune ligne ne commence par le délimiteur, quand tous les here-docs de la commande le sont ; \`git commit -F - <<'EOF'\` ou \`"$(cat <<'EOF' … )"\` dont le message porte une apostrophe et cite une commande gardée passe. Sa première lecture ne change pas : tout ce qu'elle refuse reste refusé.`

`.claude-plugin/plugin.json:3` : la version de correctif suivante de `main` au moment de la PR ; rien d'autre ne change dans ce fichier. `NOTES-DE-VERSION.md` : une note en tête, au format des précédentes (« Patch : … (ticket 35 de « gouverner nos boucles »). », « Ce qui change », « Ce qu'un projet fait pour en profiter » : reposer `socle-chaine-de-production`, `references/agent/regles.mjs` → `scripts/agent/regles.mjs` et son banc ; un projet qui ne repose pas garde le contournement).

## Surfaces

| Surface | Preuve |
| --- | --- |
| un message passé par un here-doc à délimiteur cité, donné à un consommateur inerte, passe même s'il porte des apostrophes et cite une commande gardée (le fait) ; `<<EOF` et `<<\EOF` restent refusés | `regles.test.mjs` « ticket 35 : un here-doc quoté lu par un consommateur inerte, avec une apostrophe, passe ; non quoté ou en <<\\EOF, refusé comme sur main » |
| ce qui entoure un corps sauté se lit ; un corps à ligne de fin ambiguë ou une commande à exécuteur ne sautent rien | `regles.test.mjs` « ticket 35 : la seconde lecture de 7.9.x ne saute qu'un corps sûr — ce qui l'entoure, un corps à ligne de fin ambiguë, un exécuteur restent refusés » |
| la monotonie : rien de ce que `main` refuse et que bash lance ne passe | les tests existants « A-51 ter : monotone par construction … » et « A-51 ter, /security-review de 83d3e01 … », verts sans changement ; les scripts de `35-annexes/` (§ « Vérification ») |
| la version | `git diff origin/main -- .claude-plugin/plugin.json` ne montre que `"version"` |

## Vérification

Jouée le 2026-11-30 sur une copie jetable de `main` à `19e61af`, le patch appliqué :

- **Banc de la garde** : `node --test skills/chaine/socle-chaine-de-production/references/agent/regles.test.mjs` : 89 sur 89 avec le correctif ; sur `main` avec les seuls tests du § 2 : 87 sur 89, les deux tests du ticket rouges. Sans la garde de la ligne de fin (décision 2) : le test neuf rouge sur ses trois cas `EOF)` et `EOF )`. Les sept bancs de `references/agent/` : 134 tests sur 134. `scripts/depot.test.mjs` (73), `scripts/depot-public.test.mjs` (15), `scripts/agents.test.mjs` (11) et `scripts/chaine-seule.test.mjs` (5) : verts avec la note de version et `CONTENU.md` du § 3. `pnpm test` entier n'a pas été joué (plus de quinze minutes sur la copie) : la session le joue.
- **Corpus** (`35-annexes/monotonie.mjs`) : les 1 598 commandes que le banc donne à `decisionCommande` (celles de moins de 400 caractères), une trentaine de refus écrits à la main (séparateurs cités, `ssh`, `trap`, `-c user.name="a;b"`), placés devant, derrière, autour et dans onze sortes de here-docs à apostrophe, sur `feat/x`, `sujet/demo` et `develop` : 276 920 commandes, 709 507 couples refusés par `main`, **1 038 levés**. L'oracle bash (`35-annexes/oracle.mjs`) les joue tous (356 commandes distinctes) : **0** lance une invocation que `main` refuse seule.
- **Fuzz à grammaire** (`35-annexes/fuzz.mjs`, here-docs cités ou non, `<<-`, `<<\EOF`, `E'O'F`, corps tirés parmi des apostrophes, guillemets, accents graves, `$(`, `EOF )`, `EOF)`, `EOFX` et des commandes gardées, dans `$(…)`, en pipeline ou sur la ligne d'ouverture) : graines 1 à 8, 60 000 commandes chacune, **6 548 levées**, **0** régression réelle à l'oracle bash. Le même fuzz sur le correctif sans la condition « aucune ligne ne commence par le délimiteur » : 17 régressions réelles sur la graine 1 (l'oracle les voit).
- **Temps** : une commande de 17 600 caractères à 1 100 here-docs à apostrophe, 108 ms sur `main`, 76 ms avec le correctif ; un corps de 19 000 lignes vides, 33 ms et 17 ms.

Pour la session :

1. Le § 0, puis `pnpm install --frozen-lockfile && pnpm test` : vert, avec le compte de `main` plus 1 (un test neuf, un test réécrit).
2. La monotonie, dans un dossier hors du dépôt : `avant.mjs` est `git show origin/main:skills/chaine/socle-chaine-de-production/references/agent/regles.mjs`, `apres.mjs` celui de la branche (ils ne dépendent que de `node:fs` et `node:path`). Le journal : une copie de `avant.mjs` dans `recueil/regles.mjs`, où `export function decisionCommande(` devient `function decisionCommande0(`, avec en tête `import { appendFileSync } from 'node:fs';` et en fin `export function decisionCommande(c, ctx) { appendFileSync('<chemin absolu de recueil>/journal.jsonl', JSON.stringify(c) + '\n'); return decisionCommande0(c, ctx); }`, et `regles.test.mjs` copié à côté ; `node --test recueil/regles.test.mjs` (quatre tests de la copie échouent, sans importance). Puis `node <annexes>/monotonie.mjs avant.mjs apres.mjs recueil/journal.jsonl levees.json`, `node <annexes>/oracle.mjs avant.mjs levees.json`, et pour g de 1 à 8 `node <annexes>/fuzz.mjs avant.mjs apres.mjs g 60000 fg.json` puis `node <annexes>/oracle.mjs avant.mjs fg.json` : chaque oracle sort 0 et écrit `régressions réelles (bash lance un refus de AVANT): 0`.
3. `git diff origin/main --stat` ne montre que les cinq fichiers des « Fichiers chauds ».

## Hors périmètre

- **Le here-doc fermé par `EOF )` ou `EOF)` dans un `$(…)`** : le lecteur par jetons le lit encore comme corps, et `x=$(cat <<'EOF'\nl'a\nEOF )\ngh api -f message="fix(api): x" -X PUT repos/o/r/contents/a.md\nEOF\n) ; echo 'x'` **passe sur `main`** alors que bash lance le `gh api` (oracle du 2026-11-30). Ce ticket ne l'aggrave pas (même décision avant et après) ; le trou est déjà rangé « à un ticket du lecteur » par le ticket 17 de « capitaine à jour et testé ».
- **`<<EOF` non cité et `<<\EOF`** à apostrophe (P11, P12) : refusés comme sur `main` (décision 4).
- **Les refus par prudence de la première lecture** (`git commit -m "fix: l'architecte ; gh pr merge"`) et le coût de ses motifs : inchangés.

## Version

Correctif : la version de correctif suivante de `main` au moment de la PR, avec sa note en tête de `NOTES-DE-VERSION.md`.

## Comments

- 2026-11-30 — Architecte (`A-278`). Ce dessin vaut le regrillage demandé le 2026-11-16 : il ne change que la seconde lecture, sur des corps que le lecteur par jetons sait inertes, et sa monotonie est éprouvée par corpus, fuzz et oracle bash. Modèle passé à opus. Le trou du sous-shell `$(cat <<'EOF' … EOF )`, présent sur `main` et non aggravé, reste hors de ce ticket. La relecture par un agent neuf porte aussi une attaque de contournement.

- 2026-11-30 — Récrit par un rédacteur (opus) contre le lecteur par jetons, sur `main` à `19e61af` (plugin 9.3.3) : le défaut existe encore (les cinq commandes du tableau refusées, la lecture de 7.9.x seule en cause, le lecteur par jetons les laisse passer). Le remède du 2026-11-14 est abandonné (il touchait la première lecture, comme l'allègement d'A-51 bis) ; le nouveau ne change que la seconde lecture et seulement sur des corps que le lecteur sait inertes. Correctif, tests et preuves joués sur une copie jetable ; scripts de preuve dans `35-annexes/`. À l'architecte de dire si ce dessin vaut le regrillage demandé le 2026-11-16.
- 2026-11-14 — **Suspendu par l'architecte, rangé sous le ticket 33** (lecteur de commandes par vrais jetons). Relecture par un agent neuf (opus) : pas prêt. Avec son propre corpus (225 732 commandes, 677 196 couples sur `feat/x`, `sujet/demo`, `develop`) et un oracle bash (programmes remplacés par des scripts qui journalisent), le correctif de ce ticket laisse passer **23 231** couples que `origin/main` refuse et dont bash lance vraiment la commande dangereuse ; celui du projet qui a rapporté le défaut, 56 334. Formes : `<<EOF` dans des guillemets doubles qui portent `$` ou un accent grave (la décision 1 ne tient pas), commentaire `# <<EOF`, `<<<`, `\<<`, `$((1<<EOF))`, corps donné à un shell (`bash <<'EOF'`, `| bash`, `source /dev/stdin`, `python3` et `os.system`), ligne d'ouverture lue par les lecteurs de push et de `gh` mais pas par `COMMANDES_INTERDITES` ni `ajouts` (`cat <<'EOF' ; npm install x`), appariement des apostrophes ou des guillemets déplacé par le retrait d'un corps. Toutes passent déjà sur `origin/main` **sans** apostrophe : `origin/main` ne les refusait que par accident ; mais la monotonie est absolue pour une garde, et une variante plus fine du relecteur reste à 2 504 régressions. Il faut concevoir : c'est le travail du ticket 33, pas un correctif à motifs (décision d'après la PR 89 : plus de motifs dans `regles.mjs`). Gain mesuré à garder pour le 33 : 18 refus à tort sur 110 commandes réalistes sur `origin/main`, 0 après, sans commande dangereuse. Temps : 30 000 lignes `cat <<EOF` non fermées puis un push, 43 s sur `origin/main`, 57 s avec ce correctif (proche du délai de 60 s de la garde). **D'ici au 33** : le contournement est écrit dans les consignes des sessions — un message long par `git commit -F <fichier>` ou `--body-file`, jamais par here-doc. **Pour le 33** : le corpus et l'oracle du relecteur deviennent son critère d'acceptation (aucune commande que bash exécute et que `origin/main` refuse ne passe) ; les formes ci-dessus en sont les cas nommés. Le ticket repose sur `cadb4e5` ; `main` est depuis à `2826309`, plugin 7.8.2 (trois fichiers du ticket inchangés).
- 2026-11-14 — Écrit par un agent (opus) sur `cadb4e5` : correctif du projet écarté (6 régressions sur 16 000 au fuzz à oracle bash), balayage unique « here-doc qui se ferme ou texte cité » ; 0 régression sur son propre corpus (98 890 commandes), faux refus 375 sur 1 120 → 0 ; 458 tests.
- 2026-11-14 — Instruit sur `cadb4e5` (plugin 7.7.0). Le correctif du projet a été vérifié puis refait : il lève le faux refus mais laisse passer des commandes que `origin/main` refuse (la fuzz les a trouvées), il ne garde pas la ligne d'ouverture d'un here-doc, et son test n'est pas rouge sur `origin/main` (l'exemple du projet a son apostrophe dans des guillemets doubles). Le correctif retenu est celui du § 1.
- 2026-11-16 — Architecte. Le ticket 33 est fait (PR #98, A-51 ter) : la garde refuse l'union du lecteur par jetons et de la lecture de 7.9.x **sur la commande d'origine**. Le remède écrit ici (retirer d'abord les corps de here-doc dans la lecture à séparateurs cités) est périmé : il rendrait l'union non monotone, comme l'allègement d'A-51 bis (contournement trouvé par `/security-review` sur `83d3e01`). Lever ces refus à tort sans rompre la monotonie demande un autre dessin : à regriller avant toute rédaction. Reste `needs-triage`.

