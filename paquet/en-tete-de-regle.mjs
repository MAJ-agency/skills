// La lecture de l'en-tête d'une règle, sans bibliothèque YAML : `enTeteDeRegle` et `casDeRegle`.
// Copie de celles de `double-relecture.mjs` (skill fusionner du plugin), avec tout ce qu'elles appellent, corps
// inchangés. Les deux copies se corrigent ensemble : `scripts/paquet-et-plugin.test.mjs` garde la parité, tant que la
// famille du capitaine n'est pas entrée dans le paquet (spec paquet-des-skills, A-7).
const NIVEAUX = ['low', 'medium', 'high'];
const HORS_VIGUEUR = ['rejected', 'obsolete'];

/** Une lecture en échec : elle ne vaut jamais « non exigée ». */
export class Illisible extends Error {}
const illisible = (message) => {
  throw new Illisible(message);
};

// ── L'en-tête YAML d'une règle : une liste fermée de formes de ligne, sans bibliothèque (A-143) ───────────────────
// Le lecteur n'admet que les formes ci-dessous ; toute autre ligne rend l'en-tête « illisible », et le message dit
// le numéro de la ligne dans le fichier et la raison. Tout l'en-tête est lu, pas trois clés seulement : une ligne
// hors liste sous `sources:` ou `extensions:` est « illisible » comme une autre. Chaque ligne admise n'a qu'un sens
// pour une bibliothèque YAML ; l'arbre entier est construit, puis `criticality`, `code` et `validation.status` y
// sont pris.
//
//   ligne vide, ou d'espaces                         (sautée)
//   <retrait># commentaire                           (sautée)
//   <retrait>clé: <valeur>                           une paire ; aucune ligne plus profonde ne la suit
//   <retrait>clé:                                    un bloc plus profond la suit (mappage ou liste), ou une liste au
//                                                    même retrait (`clé:` puis `- …`), ou rien (`null`, que `code`
//                                                    refuse : « attendu une liste de chemins »)
//   <retrait>- <valeur>                              un élément de liste
//   <retrait>- clé: <valeur>   |   <retrait>- clé:   un élément qui ouvre un mappage, au retrait de sa clé
//
//   <valeur>   un scalaire nu | "…" | '…' | { clé: scalaire, … } | [ scalaire, … ], le tout sur la ligne ;
//              ` # commentaire` peut suivre.
//   retrait    des espaces seules ; les lignes d'un bloc ont toutes le même ; un bloc est plus profond que sa clé.
//   clé        [A-Za-z_][A-Za-z0-9_-]*, nue, 100 caractères au plus, `:` collé, puis une espace ou la fin ; jamais
//              `true`, `false`, `null` ni un nombre (YAML n'y lit pas un texte : `true:` et `True:` seraient la même
//              clé) ; deux fois dans un mappage : illisible.
//   nu         commence par une lettre, un chiffre, `.` ou `_` ; ne porte ni `: `, ni `:` final ; ` #` ouvre le
//              commentaire. Dans { } et [ ] : lettres, chiffres, espace et _ . / ( ) ' ’ « » ; - seulement.
//   "…"        fermée sur la ligne ; seuls échappements `\"` et `\\`.      '…'   fermée sur la ligne ; `''` pour l'apostrophe.
//   { } [ ]    ouverts et fermés sur la ligne, sans imbrication, sans virgule finale ; `{}` et `[]`.
//
// Et les trois formes qu'un formateur (Prettier 3) donne à un mappage ou à une liste en ligne trop longs, à ses
// retraits exacts, R étant le retrait de la clé ou du tiret :
//
//   <R>clé:                          le flux entier, `{ … }` ou `[ … ]` comme ci-dessus, seul sur la ligne qui suit
//   <R+2>{ clé: scalaire, … }        sa clé, au retrait R+2 ; `clé:` sans rien après, pas même un commentaire ; ni
//                                    ligne vide ni commentaire entre les deux (`A-151`).
//
//   <R>clé:            <R>clé: {           <R>- {              l'ouvrant, `{` ou `[`, seul : sur sa ligne au retrait
//   <R+2>{             <R+4>clé: scalaire, <R+4>clé: scalaire,  R+2, ou en fin de la ligne de la clé ou du tiret ;
//   <R+4>clé: scalaire,<R+2>}              <R+2>}              une entrée par ligne, au retrait R+4, virgule finale
//   <R+2>}                                                     collée, la dernière comprise ; le fermant au retrait
//                                                              R+2, ` # commentaire` pouvant le suivre.
//   Entre l'ouvrant et le fermant : ni ligne vide, ni commentaire, ni entrée sur deux lignes, ni imbrication.
//   Hors liste, donc : ce que Prettier écrit sous `proseWrap: always` (une chaîne pliée), sous `trailingComma: none`
//   (la dernière entrée sans virgule) ou à un retrait autre que 2 ; le réglage du socle n'en écrit aucune.
//
// Tabulation, `\r` isolé, caractère de commande, marque d'ordre des octets, espace insécable et autres blancs
// d'Unicode : illisible, où qu'ils soient. Scalaire en bloc (`|`, `>`), texte plié sur plusieurs lignes, étiquette,
// ancre, alias, clé entre guillemets, clé explicite (`? `) : hors liste, donc illisible.
const EN_TETE = /^---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/;
const INTERDITS = /[\u0000-\u001f\u007f-\u00a0\u00ad\u1680\u180e\u2000-\u200f\u2028-\u202f\u205f-\u206f\u3000\ufeff\ufffd-\uffff]/;
const CLE = /^([A-Za-z_][A-Za-z0-9_-]*):(?: +(.*))?$/;
const CLE_D_ELEMENT = /^[A-Za-z_][A-Za-z0-9_-]*:(?: |$)/;
// Motifs « collants » : ils se jouent à une position de la ligne, qui n'est jamais recopiée (lecture en temps linéaire).
const CITE = /"((?:[^"\\]|\\["\\])*)"|'((?:[^']|'')*)'/y;
const NU_EN_FLUX = /[\p{L}\p{N}._][\p{L}\p{N} _.\/()'’«»;-]*/uy;
const CLE_EN_FLUX = /([A-Za-z_][A-Za-z0-9_-]*): +/y;
const DEBUT_DE_NU = /^[\p{L}\p{N}._]/u;
// Ce que YAML ne lit pas comme un texte : nul, booléen, nombre. Ni une clé ni un chemin de `code` nu ne peuvent en être un.
const PAS_UN_TEXTE = /^(?:null|Null|NULL|true|True|TRUE|false|False|FALSE|[-+]?[0-9]+|0o[0-7]+|0x[0-9a-fA-F]+|[-+]?(?:\.[0-9]+|[0-9]+(?:\.[0-9]*)?)(?:[eE][-+]?[0-9]+)?|[-+]?\.(?:inf|Inf|INF)|\.(?:nan|NaN|NAN))$/;
const LONGUEUR_DE_CLE = 100; // YAML refuse une clé de plus de 1 024 caractères

/** Une ligne de l'en-tête est refusée : le numéro est celui de la ligne dans le fichier, la première étant `---`. */
const ligneRefusee = (n, raison, texte = '') => illisible(`ligne ${n} : ${raison}${texte === '' ? '' : ` : ${texte.slice(0, 60)}`}`);

/** Une clé admise : assez courte, et un texte pour YAML. */
const cleAdmise = (cle) => cle.length <= LONGUEUR_DE_CLE && !PAS_UN_TEXTE.test(cle);

/** Un scalaire lu : son texte, et s'il était nu. */
const unTexte = (texte, nu) => ({ texte, nu });
const estScalaire = (v) => v !== null && typeof v === 'object' && typeof v.texte === 'string';

/** `s` sans ses espaces finales, sans motif à retour arrière. */
function sansEspacesFinales(s) {
  let fin = s.length;
  while (fin > 0 && s[fin - 1] === ' ') fin--;
  return fin === s.length ? s : s.slice(0, fin);
}

/** Un motif collant joué à la position `p` de `s` → `[correspondance, position suivante]`, sinon `null`. */
function colle(motif, s, p) {
  motif.lastIndex = p;
  const m = motif.exec(s);
  return m ? [m, motif.lastIndex] : null;
}

/** Une chaîne entre guillemets à la position `p` de `s` → `[scalaire, position suivante]`, sinon `null`. */
function chaine(s, p) {
  const lu = colle(CITE, s, p);
  if (!lu) return null;
  const [m, suite] = lu;
  return [unTexte(m[1] !== undefined ? m[1].replace(/\\(["\\])/g, '$1') : m[2].replaceAll("''", "'"), false), suite];
}

/** Ce qui peut suivre une valeur sur sa ligne, à partir de `p` : rien, ou une espace au moins et un commentaire. */
function finDeLigne(s, p, n) {
  let q = p;
  while (s[q] === ' ') q++;
  if (q === s.length || (q > p && s[q] === '#')) return;
  ligneRefusee(n, 'après une valeur, ni la fin de la ligne ni un commentaire', s.slice(p));
}

/**
 * Une entrée d'un mappage ou d'une liste en ligne, à la position `p` de `s` : `clé: scalaire` (dans une `Map`) ou
 * `scalaire` (dans une liste), rangée dans `lu` → la position qui suit le scalaire, espaces finales d'un nu comprises.
 */
function entreeDeFlux(s, p, lu, n) {
  let cle;
  let q = p;
  if (lu instanceof Map) {
    const k = colle(CLE_EN_FLUX, s, q);
    if (!k || !cleAdmise(k[0][1])) ligneRefusee(n, 'dans un mappage en ligne, attendu `clé: scalaire`', s.slice(q));
    if (lu.has(k[0][1])) ligneRefusee(n, `clé \`${k[0][1]}\` écrite deux fois`);
    [cle, q] = [k[0][1], k[1]];
  }
  let valeur;
  const cite = chaine(s, q);
  if (cite) [valeur, q] = cite;
  else {
    const nu = colle(NU_EN_FLUX, s, q) ?? ligneRefusee(n, 'dans un mappage ou une liste en ligne, attendu un scalaire entre guillemets, ou nu et sans autre signe que _ . / ( ) \' ’ « » ; -', s.slice(q));
    valeur = unTexte(sansEspacesFinales(nu[0][0]), true);
    q = nu[1];
  }
  if (lu instanceof Map) lu.set(cle, valeur);
  else lu.push(valeur);
  return q;
}

/** `{ clé: scalaire, … }` ou `[ scalaire, … ]` en tête de `s`, sur une ligne, sans imbrication → `[Map | liste, position suivante]`. */
function fluxEnLigne(s, n) {
  const fermant = s[0] === '{' ? '}' : ']';
  const lu = s[0] === '{' ? new Map() : [];
  let p = 1;
  while (s[p] === ' ') p++;
  if (s[p] === fermant) return [lu, p + 1];
  for (;;) {
    p = entreeDeFlux(s, p, lu, n);
    while (s[p] === ' ') p++;
    if (s[p] === fermant) return [lu, p + 1];
    if (s[p] !== ',') ligneRefusee(n, `dans un mappage ou une liste en ligne, attendu \`,\` ou \`${fermant}\` sur la même ligne`, s.slice(p));
    p++;
    while (s[p] === ' ') p++;
  }
}

/** La valeur écrite sur une ligne, après `clé: ` ou `- ` : un scalaire, un mappage ou une liste en ligne. */
function valeurDeLigne(s, n) {
  if (s[0] === '"' || s[0] === "'") {
    const cite = chaine(s, 0) ?? ligneRefusee(n, 'chaîne entre guillemets non refermée sur sa ligne, ou échappement autre que `\\"`, `\\\\` et `\'\'`', s);
    finDeLigne(s, cite[1], n);
    return cite[0];
  }
  if (s[0] === '{' || s[0] === '[') {
    const [lu, suite] = fluxEnLigne(s, n);
    finDeLigne(s, suite, n);
    return lu;
  }
  if (!DEBUT_DE_NU.test(s)) ligneRefusee(n, 'une valeur nue commence par une lettre, un chiffre, `.` ou `_`', s);
  const i = s.indexOf(' #');
  const nu = sansEspacesFinales(i === -1 ? s : s.slice(0, i));
  if (nu.includes(': ') || nu.endsWith(':')) ligneRefusee(n, 'des deux-points dans un texte nu, à mettre entre guillemets', nu);
  return unTexte(nu, true);
}

/** L'en-tête entier → `[arbre, lignes des clés du premier niveau]` ; l'arbre : `Map` (mappage), liste, scalaire `{ texte, nu }` ou `null` (clé sans valeur). */
function arbreDeLEnTete(lignes) {
  const utiles = []; // les lignes qui portent autre chose qu'un commentaire : `{ n, retrait, texte }`
  lignes.forEach((brute, k) => {
    const n = k + 2;
    if (INTERDITS.test(brute)) ligneRefusee(n, "une tabulation, un caractère de commande, une marque invisible ou un blanc autre que l'espace");
    const ligne = sansEspacesFinales(brute);
    let retrait = 0;
    while (ligne[retrait] === ' ') retrait++;
    if (retrait === ligne.length || ligne[retrait] === '#') return;
    utiles.push({ n, retrait, texte: ligne.slice(retrait) });
  });
  const lignesDesCles = new Map(); // les clés du premier niveau → leur ligne
  let i = 0;
  const refuser = (u, raison) => ligneRefusee(u.n, raison, u.texte);

  // Le mappage ou la liste pliés par un formateur. `R` : le retrait de la clé ou du tiret ; `n` : la ligne de l'ouvrant.
  const fluxPlie = (R, ouvrant, n) => {
    const fermant = ouvrant === '{' ? '}' : ']';
    const lu = ouvrant === '{' ? new Map() : [];
    for (let attendue = n + 1; ; attendue++) {
      const u = utiles[i];
      if (!u || u.n !== attendue) ligneRefusee(attendue, `dans un mappage ou une liste pliés, attendu une entrée ou \`${fermant}\`, sans ligne vide ni commentaire`);
      if (u.retrait === R + 2 && u.texte[0] === fermant) {
        if ((lu instanceof Map ? lu.size : lu.length) === 0) refuser(u, 'un mappage ou une liste pliés sans entrée');
        finDeLigne(u.texte, 1, u.n);
        i++;
        break;
      }
      if (u.retrait !== R + 4) refuser(u, `dans un mappage ou une liste pliés, une entrée est au retrait ${R + 4} et \`${fermant}\` au retrait ${R + 2}`);
      const p = entreeDeFlux(u.texte, 0, lu, u.n);
      if (u.texte[p] !== ',' || p + 1 !== u.texte.length || u.texte[p - 1] === ' ') refuser(u, 'dans un mappage ou une liste pliés, une entrée par ligne, suivie de sa virgule');
      i++;
    }
    return lu;
  };

  // Ce qu'une clé du retrait `R` ouvre, `reste` étant ce qui suit `clé: ` sur sa ligne.
  const valeurDeCle = (u, reste, R) => {
    if (reste === '{' || reste === '[') return fluxPlie(R, reste, u.n);
    if (reste !== '' && reste[0] !== '#') return valeurDeLigne(reste, u.n);
    const suivante = utiles[i];
    if (suivante && suivante.retrait > R) {
      if (suivante.texte === '{' || suivante.texte === '[') {
        if (reste !== '' || suivante.retrait !== R + 2 || suivante.n !== u.n + 1) refuser(suivante, `l'ouvrant d'un mappage ou d'une liste pliés suit sa clé, seul sur sa ligne, au retrait ${R + 2}`);
        i++;
        return fluxPlie(R, suivante.texte, suivante.n);
      }
      // La troisième forme du formateur : le mappage ou la liste en ligne entiers, seuls sur la ligne qui suit leur
      // clé (`clé:` sans rien après, pas même un commentaire), au retrait R+2 exactement.
      if (suivante.texte[0] === '{' || suivante.texte[0] === '[') {
        if (reste !== '' || suivante.retrait !== R + 2 || suivante.n !== u.n + 1) refuser(suivante, `un mappage ou une liste en ligne sous sa clé la suit immédiatement, sans commentaire après la clé, au retrait ${R + 2}`);
        i++;
        const [lu, suite] = fluxEnLigne(suivante.texte, suivante.n);
        finDeLigne(suivante.texte, suite, suivante.n);
        return lu;
      }
      return suivante.texte.startsWith('- ') ? liste(suivante.retrait) : mappage(suivante.retrait);
    }
    return suivante && suivante.retrait === R && suivante.texte.startsWith('- ') ? liste(R) : null;
  };

  const mappage = (R) => {
    const lu = new Map();
    while (i < utiles.length && utiles[i].retrait === R) {
      const u = utiles[i];
      const cle = CLE.exec(u.texte);
      if (!cle || !cleAdmise(cle[1])) refuser(u, 'ni `clé: valeur`, ni `clé:`, ni `- valeur`');
      if (lu.has(cle[1])) refuser(u, `clé \`${cle[1]}\` écrite deux fois`);
      if (R === 0) lignesDesCles.set(cle[1], u.n);
      i++;
      lu.set(cle[1], valeurDeCle(u, cle[2] ?? '', R));
    }
    return lu;
  };

  const liste = (R) => {
    const lu = [];
    while (i < utiles.length && utiles[i].retrait === R && utiles[i].texte.startsWith('- ')) {
      const u = utiles[i];
      const reste = u.texte.slice(2);
      if (reste === '{' || reste === '[') {
        i++;
        lu.push(fluxPlie(R, reste, u.n));
      } else if (CLE_D_ELEMENT.test(reste)) {
        // L'élément ouvre un mappage, au retrait de sa clé.
        utiles[i] = { n: u.n, retrait: R + 2, texte: reste };
        lu.push(mappage(R + 2));
      } else {
        i++;
        lu.push(valeurDeLigne(reste, u.n));
      }
    }
    return lu;
  };

  if (utiles.length === 0) return [new Map(), lignesDesCles];
  if (utiles[0].retrait !== 0) refuser(utiles[0], "l'en-tête ne commence pas en première colonne");
  const racine = mappage(0);
  // Un mappage et une liste s'arrêtent à la première ligne qui n'est pas à leur retrait ; une ligne que personne n'a
  // prise est plus profonde que ce qui la précède sans en être le bloc, ou à un retrait entre deux niveaux.
  if (i < utiles.length) refuser(utiles[i], 'ligne mal alignée : ni au retrait de son bloc, ni le bloc de la clé qui la précède');
  return [racine, lignesDesCles];
}

/**
 * Ce que l'en-tête d'un fichier de règle dit de sa criticité : `{ niveau, code, enVigueur }`.
 * `niveau` : `low`, `medium`, `high`, ou `null` sans clé `criticality` (« à classer ») ; les deux formes sont lues,
 * la nue (`criticality: high`) et `{ level, by, reason }`, en bloc, en ligne ou pliée par un formateur. `code` : la
 * liste, de même, vide sans la clé. `enVigueur` : faux pour `validation.status` `rejected` ou `obsolete` seulement.
 * Sans en-tête, ou une ligne hors de la liste fermée des formes, où qu'elle soit : `Illisible`, dont le message
 * commence par `ligne <n> : `, le numéro de la ligne dans le fichier.
 */
export function enTeteDeRegle(contenu) {
  const m = EN_TETE.exec(contenu);
  if (!m) illisible("ligne 1 : pas d'en-tête YAML (`---` en première ligne, sans rien devant, refermé par une ligne `---`)");
  const [racine, lignes] = arbreDeLEnTete(m[1].split(/\r?\n/));
  const refuser = (cle, raison) => ligneRefusee(lignes.get(cle), raison);

  let niveau = null;
  if (racine.has('criticality')) {
    const criticite = racine.get('criticality');
    const lu = criticite instanceof Map ? criticite.get('level') : criticite;
    if (!estScalaire(lu)) refuser('criticality', criticite instanceof Map ? '`criticality` sans `level`' : '`criticality` : attendu low, medium ou high, ou un mappage qui porte `level`');
    niveau = lu.texte;
    if (!NIVEAUX.includes(niveau)) refuser('criticality', `criticité « ${niveau.slice(0, 40)} » : attendu low, medium ou high`);
  }

  let code = [];
  if (racine.has('code')) {
    const c = racine.get('code');
    if (!Array.isArray(c) || !c.every(estScalaire)) refuser('code', '`code` : attendu une liste de chemins');
    if (c.some((p) => p.texte === '' || (p.nu && PAS_UN_TEXTE.test(p.texte)))) refuser('code', '`code` porte un chemin vide, ou une valeur nue que YAML ne lit pas comme un texte');
    code = c.map((p) => p.texte);
  }

  // Un statut que ce lecteur ne trouve pas (pas de `validation`, pas de `status`, autre chose qu'un scalaire) : la règle compte.
  const validation = racine.get('validation');
  const statut = validation instanceof Map && estScalaire(validation.get('status')) ? validation.get('status').texte : '';
  return { niveau, code, enVigueur: !HORS_VIGUEUR.includes(statut) };
}

/**
 * Les cas d'un fichier de règle (`cases[].id`) et ses cas rendus non retenus (`extensions.casNonRetenus[] = { id,
 * reason }`, décision de l'architecte du 2026-12-08, P-79), pour le contrôle `cas-criticite.mjs` du skill tickets : `{
 * cas, casNonRetenus }`. Même lecteur que `enTeteDeRegle`, mêmes refus de forme (`Illisible`) ; une entrée sans `id` ou
 * sans `reason` lisible vaut `null` à sa place, que le contrôle refuse. `casNonRetenus` vaut `null` quand la clé
 * existe sans être une liste. `genres` : le `kind` de chaque cas, dans l'ordre de `cas` (`null` sans `kind` lisible),
 * pour le niveau exigé que compte `preuves-cas.mjs` du skill tickets.
 */
export function casDeRegle(contenu) {
  const m = EN_TETE.exec(contenu);
  if (!m) illisible("ligne 1 : pas d'en-tête YAML (`---` en première ligne, sans rien devant, refermé par une ligne `---`)");
  const [racine] = arbreDeLEnTete(m[1].split(/\r?\n/));
  const texteDe = (x) => (estScalaire(x) ? x.texte : null);
  const casLus = racine.get('cases');
  const cas = Array.isArray(casLus) ? casLus.map((e) => (e instanceof Map ? texteDe(e.get('id')) : null)) : [];
  // Le genre de chaque cas (`kind`), dans l'ordre de `cas` ; `null` quand l'entrée n'en porte pas de lisible (le compte
  // des preuves, skill tickets, le refuse).
  const genres = Array.isArray(casLus) ? casLus.map((e) => (e instanceof Map ? texteDe(e.get('kind')) : null)) : [];
  const extensions = racine.get('extensions');
  const lus = extensions instanceof Map ? extensions.get('casNonRetenus') : undefined;
  const casNonRetenus = lus === undefined ? [] : Array.isArray(lus) ? lus.map((e) => (e instanceof Map ? { id: texteDe(e.get('id')), reason: texteDe(e.get('reason')) } : { id: null, reason: null })) : null;
  return { cas, genres, casNonRetenus };
}
