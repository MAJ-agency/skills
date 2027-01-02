// Les planches d'écran (`docs/design/planches/`) : les ressources qu'une planche charge, l'empreinte qu'un PNG porte et la
// page qui contient une capture. Fonctions pures : elles ne lisent aucun fichier.
//
// La lecture d'une planche suit, caractère par caractère, le découpage qu'un navigateur fait du HTML puis du CSS. Elle
// n'est que la première barrière : le dessin bloque toute requête qu'elle n'aurait pas vue (`image-planche.mjs`).
import { posix } from 'node:path';

const POLICES = { '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.otf': 'font/otf' };

/** Le type MIME d'un fichier de police admis, ou `undefined`. */
export const typeDePolice = (chemin) => POLICES[posix.extname(chemin).toLowerCase()];

// ── Le HTML ────────────────────────────────────────────────────────────────────────────────────────────────────────

const BLANCS = new Set([' ', '\t', '\n', '\r', '\f']);
const estLettre = (c) => c !== undefined && /^[A-Za-z]$/.test(c);
const enMinuscules = (texte) => texte.replace(/[A-Z]/g, (c) => c.toLowerCase());

const ENTITES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", colon: ':', sol: '/', period: '.', num: '#', lpar: '(', rpar: ')', commat: '@', Tab: '\t', NewLine: '\n' };
const caractere = (code) => (code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '\uFFFD');
// Les seules entités qu'un navigateur lit aussi sans `;` et qui changent la lecture d'une adresse ou d'un CSS.
const SANS_POINT_VIRGULE = new Set(['amp', 'lt', 'gt', 'quot', 'AMP', 'LT', 'GT', 'QUOT']);

/** Le texte, ses références de caractères lues → `{ lu, inconnue }` : la première entité nommée hors de la table. */
function decoder(texte) {
  let inconnue = null;
  const lu = texte.replace(/&(?:#[xX]([0-9a-fA-F]+);?|#([0-9]+);?|([A-Za-z][A-Za-z0-9]*)(;?))/g, (tout, hexa, decimal, nom, fin, ou) => {
    if (hexa !== undefined) return caractere(Number.parseInt(hexa, 16));
    if (decimal !== undefined) return caractere(Number(decimal));
    if (!fin) return SANS_POINT_VIRGULE.has(nom) && texte[ou + tout.length] !== '=' ? ENTITES[nom.toLowerCase()] : tout;
    if (Object.hasOwn(ENTITES, nom)) return ENTITES[nom];
    inconnue ??= tout;
    return tout;
  });
  return { lu, inconnue };
}

/** Lit la balise qui commence en `i` (son nom) → `{ nom, attributs, seule, fin }`, `null` si le texte s'arrête avant. */
function lireBalise(texte, i) {
  const n = texte.length;
  const dans = (j) => j < n && !BLANCS.has(texte[j]) && texte[j] !== '/' && texte[j] !== '>';
  let j = i;
  while (dans(j)) j += 1;
  const nom = enMinuscules(texte.slice(i, j));
  const attributs = [];
  let seule = false;
  for (;;) {
    while (j < n && (BLANCS.has(texte[j]) || texte[j] === '/')) {
      seule = texte[j] === '/';
      j += 1;
    }
    if (j >= n) return null;
    if (texte[j] === '>') return { nom, attributs, seule, fin: j + 1 };
    seule = false;
    const debut = j;
    j += 1; // un `=` en tête fait partie du nom
    while (dans(j) && texte[j] !== '=') j += 1;
    const attribut = enMinuscules(texte.slice(debut, j));
    while (BLANCS.has(texte[j])) j += 1;
    let valeur = '';
    if (texte[j] === '=') {
      j += 1;
      while (BLANCS.has(texte[j])) j += 1;
      if (texte[j] === '"' || texte[j] === "'") {
        const ferme = texte.indexOf(texte[j], j + 1);
        if (ferme === -1) return null;
        valeur = texte.slice(j + 1, ferme);
        j = ferme + 1;
      } else {
        const depart = j;
        while (j < n && !BLANCS.has(texte[j]) && texte[j] !== '>') j += 1;
        valeur = texte.slice(depart, j);
      }
    }
    const { lu, inconnue } = decoder(valeur);
    attributs.push({ nom: attribut, valeur: lu, inconnue });
  }
}

/** La fin d'un commentaire ouvert en `i` (`<!--`). */
function finDeCommentaire(texte, i) {
  let j = i + 4;
  if (texte[j] === '>') return j + 1;
  if (texte.startsWith('->', j)) return j + 2;
  for (; j < texte.length; j += 1) {
    if (texte.startsWith('-->', j)) return j + 3;
    if (texte.startsWith('--!>', j)) return j + 4;
  }
  return texte.length;
}

const TEXTE_BRUT = new Set(['script', 'style', 'textarea', 'title', 'xmp', 'iframe', 'noembed', 'noframes']);

/**
 * Les balises ouvrantes d'une page, le CSS de ses éléments `style` et les refus que seul le découpage voit.
 *
 * Dans `svg` et `math`, un navigateur lit des balises là où il lit ailleurs du texte brut (`style`, `title`…), et sort
 * de `svg` sur certaines balises. Plutôt que de le suivre, la lecture traite toujours ce contenu comme du texte brut, et
 * refuse un `<` dans ce contenu dès qu'un `svg` ou un `math` est ouvert : les deux lectures donnent alors le même résultat.
 */
function lireHtml(texte) {
  const balises = [];
  const styles = [];
  const fautes = [];
  const bas = enMinuscules(texte);
  const apres = (marque, i) => {
    const j = texte.indexOf(marque, i);
    return j === -1 ? texte.length : j + marque.length;
  };
  /** Où le contenu de l'élément `nom`, ouvert en `i`, finit. */
  const finDuContenu = (nom, i) => {
    for (let j = bas.indexOf(`</${nom}`, i); j !== -1; j = bas.indexOf(`</${nom}`, j + 1)) {
      const suite = texte[j + nom.length + 2];
      if (BLANCS.has(suite) || suite === '/' || suite === '>') return j;
    }
    return texte.length;
  };
  const etrangers = { svg: 0, math: 0 }; // les `svg` et les `math` ouverts
  let i = texte.indexOf('<');
  while (i !== -1) {
    const suivant = texte[i + 1];
    let fin = i + 1;
    if (texte.startsWith('<!--', i)) fin = finDeCommentaire(texte, i);
    else if (texte.startsWith('<![CDATA[', i)) {
      fautes.push('section `<![CDATA[`');
      fin = apres('>', i);
    } else if (suivant === '!' || suivant === '?') fin = apres('>', i);
    else if (suivant === '/') {
      if (estLettre(texte[i + 2])) {
        const balise = lireBalise(texte, i + 2);
        if (!balise) break;
        if (etrangers[balise.nom] > 0) etrangers[balise.nom] -= 1;
        fin = balise.fin;
      } else fin = apres('>', i);
    } else if (estLettre(suivant)) {
      const balise = lireBalise(texte, i + 1);
      if (!balise) break;
      balises.push(balise);
      fin = balise.fin;
      const { nom, seule } = balise;
      if ((nom === 'svg' || nom === 'math') && !seule) etrangers[nom] += 1;
      const etranger = etrangers.svg + etrangers.math > 0;
      if (nom === 'plaintext' && !etranger) break;
      // Auto-fermée, elle est vide dans `svg` et ouvre un texte brut hors de lui : la page est refusée, et la suite se
      // lit comme après une balise vide.
      if (TEXTE_BRUT.has(nom) && seule && etranger) fautes.push(`balise \`<${nom}/>\` dans un \`svg\` ou un \`math\` : écrire \`<${nom}></${nom}>\``);
      else if (TEXTE_BRUT.has(nom)) {
        const jusqua = finDuContenu(nom, fin);
        const contenu = texte.slice(fin, jusqua);
        if (etranger && contenu.includes('<')) fautes.push(`\`<\` dans une balise \`${nom}\` de \`svg\` ou de \`math\``);
        if (nom === 'style') {
          styles.push(contenu);
          // Dans `svg`, les références de caractères d'un `style` se lisent : les deux lectures sont jugées.
          if (etranger) {
            const { lu, inconnue } = decoder(contenu);
            styles.push(lu);
            if (inconnue) fautes.push(`entité \`${inconnue}\` dans une balise \`style\``);
          }
        }
        fin = jusqua;
      }
    }
    i = texte.indexOf('<', fin);
  }
  return { balises, styles, fautes };
}

// ── Le CSS ─────────────────────────────────────────────────────────────────────────────────────────────────────────

const estDIdent = (c) => c !== undefined && (/^[A-Za-z0-9_-]$/.test(c) || c.charCodeAt(0) > 127);

/**
 * Ce qu'un CSS charge → `{ adresses, importe }` : `adresses`, des `{ adresse, par }` (`par` : `url(…)` ou
 * `image-set(…)`) ; `importe` : il porte une règle `@import`, refusée quelle que soit son adresse.
 */
function lireCss(brut) {
  // Comme un navigateur : une seule fin de ligne, sans quoi une chaîne continuée sur CRLF avale la suite.
  const css = brut.replace(/\r\n?|\f/g, '\n');
  const adresses = [];
  let importe = false;
  const n = css.length;
  let i = 0;

  /** L'échappement en `i` (`\`) : le caractère qu'il écrit. */
  const echappement = () => {
    i += 1;
    const hexa = /^[0-9a-fA-F]{1,6}/.exec(css.slice(i, i + 6))?.[0];
    if (hexa) {
      i += hexa.length;
      if (BLANCS.has(css[i])) i += 1;
      return caractere(Number.parseInt(hexa, 16));
    }
    const c = css[i] ?? '';
    i += 1;
    return c === '\n' ? '' : c;
  };
  const chaine = () => {
    const guillemet = css[i];
    let lu = '';
    i += 1;
    while (i < n && css[i] !== guillemet && css[i] !== '\n') {
      if (css[i] === '\\') lu += echappement();
      else {
        lu += css[i];
        i += 1;
      }
    }
    i += 1;
    return lu;
  };
  const ident = () => {
    let lu = '';
    while (i < n && (estDIdent(css[i]) || (css[i] === '\\' && css[i + 1] !== '\n'))) {
      if (css[i] === '\\') lu += echappement();
      else {
        lu += css[i];
        i += 1;
      }
    }
    return enMinuscules(lu);
  };
  const commentaire = () => {
    const fin = css.indexOf('*/', i + 2);
    i = fin === -1 ? n : fin + 2;
  };
  const jeux = []; // les profondeurs de parenthèses où un `image-set(` est ouvert
  let profondeur = 0;
  while (i < n) {
    const c = css[i];
    if (css.startsWith('/*', i)) commentaire();
    else if (c === '"' || c === "'") {
      const lu = chaine();
      if (jeux.at(-1) === profondeur) adresses.push({ adresse: lu, par: 'image-set(…)' });
    } else if (c === '@') {
      i += 1;
      if (ident() === 'import') importe = true;
    } else if (estDIdent(c) || (c === '\\' && css[i + 1] !== '\n')) {
      const mot = ident();
      if (css[i] !== '(') continue;
      i += 1;
      if (mot === 'url') {
        while (BLANCS.has(css[i])) i += 1;
        let lu = '';
        if (css[i] === '"' || css[i] === "'") lu = chaine();
        else {
          while (i < n && css[i] !== ')') {
            if (css[i] === '\\') lu += echappement();
            else {
              lu += css[i];
              i += 1;
            }
          }
        }
        adresses.push({ adresse: lu, par: 'url(…)' });
        profondeur += 1;
      } else {
        profondeur += 1;
        if (mot === 'image-set' || mot === '-webkit-image-set') jeux.push(profondeur);
      }
    } else {
      if (c === '(') profondeur += 1;
      if (c === ')') {
        if (jeux.at(-1) === profondeur) jeux.pop();
        profondeur -= 1;
      }
      i += 1;
    }
  }
  return { adresses, importe };
}

// ── Les ressources d'une planche ───────────────────────────────────────────────────────────────────────────────────

/** Les adresses d'un attribut `srcset`, où une adresse `data:` porte elle-même des virgules. */
function adressesDuSrcset(valeur) {
  const adresses = [];
  const n = valeur.length;
  let i = 0;
  while (i < n) {
    while (i < n && (BLANCS.has(valeur[i]) || valeur[i] === ',')) i += 1;
    if (i >= n) break;
    const debut = i;
    while (i < n && !BLANCS.has(valeur[i])) i += 1;
    let fin = i;
    while (fin > debut && valeur[fin - 1] === ',') fin -= 1;
    adresses.push(valeur.slice(debut, fin));
    if (fin !== i) continue;
    for (let parentheses = 0; i < n && !(valeur[i] === ',' && parentheses === 0); i += 1) {
      if (valeur[i] === '(') parentheses += 1;
      if (valeur[i] === ')') parentheses -= 1;
    }
  }
  return adresses;
}

// `noscript` et `foreignObject` se lisent autrement avec ou sans scripts, ou dans `svg`, : une planche n'en a pas besoin.
const BALISES_REFUSEES = new Map([...['script', 'iframe', 'object', 'embed', 'base', 'link', 'noscript'].map((nom) => [nom, nom]), ['foreignobject', 'foreignObject']]);
// Les attributs qui chargent, sur toute balise ; `href` et `xlink:href` sur les seules balises `image`, `feimage` et `use`.
const CHARGENT = new Set(['src', 'srcset', 'poster', 'data', 'background']);
const PAR_HREF = new Set(['image', 'feimage', 'use']);
// Les attributs dont la valeur est du CSS.
const DE_STYLE = new Set(['style', 'fill', 'stroke', 'filter', 'mask', 'clip-path', 'marker', 'marker-start', 'marker-mid', 'marker-end', 'cursor']);

// Comme un navigateur : sans blancs aux bouts, ni tabulation ni saut de ligne dedans.
const nettoyer = (adresse) => adresse.replace(/[\t\n\r]/g, '').replace(/^[\u0000- ]+|(?<![\u0000- ])[\u0000- ]+$/g, '');
const admise = (adresse) => adresse.startsWith('#') || /^data:/i.test(adresse);

/** Le chemin, dans le dépôt, de la police qu'une adresse relative désigne depuis `dossier`, ou `null`. */
function cheminDePolice(adresse, dossier) {
  // Ni `//` ni `%` : le navigateur demanderait alors un autre chemin que celui que git connaît.
  if (/^[A-Za-z][A-Za-z0-9+.-]*:/.test(adresse) || adresse.startsWith('/') || /\\|\/\/|%/.test(adresse)) return null;
  const chemin = posix.join(dossier, adresse.split(/[?#]/)[0]);
  return chemin.startsWith('../') || !typeDePolice(chemin) ? null : chemin;
}

const montrer = (adresse) => (adresse.length > 100 ? `${adresse.slice(0, 100)}…` : adresse).replace(/[\u0000-\u001f]/g, ' ');

/**
 * Ce qu'une planche rangée sous `dossier` charge → `{ fautes, polices }` : `fautes` nomme chaque balise, attribut ou
 * adresse refusé ; `polices`, les chemins des polices admises. `connue(chemin)` : git connaît ce fichier.
 */
export function ressourcesDeLaPlanche(texte, dossier, connue) {
  const fautes = [];
  const polices = new Set();
  const refuser = (raison) => fautes.push(raison);
  const juger = (brute, ou) => {
    const adresse = nettoyer(brute);
    if (!admise(adresse)) refuser(`adresse « ${montrer(adresse)} » (${ou})`);
  };
  const jugerCss = (css, ou) => {
    const { adresses, importe } = lireCss(css);
    if (importe) refuser(`règle \`@import\` (${ou})`);
    for (const { adresse: brute, par } of adresses) {
      const adresse = nettoyer(brute);
      if (admise(adresse)) continue;
      const police = par === 'url(…)' ? cheminDePolice(adresse, dossier) : null;
      if (police && connue(police)) polices.add(police);
      else refuser(`adresse « ${montrer(adresse)} » (${par}, ${ou})`);
    }
  };

  const { balises, styles, fautes: duDecoupage } = lireHtml(texte.replace(/\r\n?/g, '\n'));
  fautes.push(...duDecoupage);
  for (const { nom, attributs } of balises) {
    if (BALISES_REFUSEES.has(nom)) refuser(`balise \`${BALISES_REFUSEES.get(nom)}\``);
    if (nom === 'meta' && attributs.some((a) => a.nom === 'http-equiv' && enMinuscules(a.valeur.trim()) === 'refresh')) refuser('balise `meta http-equiv="refresh"`');
    for (const a of attributs) {
      const ou = `attribut \`${a.nom}\` de \`${nom}\``;
      if (/^on[a-z]+$/.test(a.nom)) refuser(`attribut d'événement \`${a.nom}\` de \`${nom}\``);
      const charge = CHARGENT.has(a.nom) || (PAR_HREF.has(nom) && (a.nom === 'href' || a.nom === 'xlink:href'));
      if (a.inconnue && (charge || DE_STYLE.has(a.nom))) refuser(`entité \`${a.inconnue}\` (${ou}), qui peut cacher une adresse`);
      if (a.nom === 'srcset') for (const adresse of adressesDuSrcset(a.valeur)) juger(adresse, ou);
      else if (charge) juger(a.valeur, ou);
      if (DE_STYLE.has(a.nom)) jugerCss(a.valeur, ou);
    }
  }
  for (const css of styles) jugerCss(css, 'balise `style`');
  return { fautes: [...new Set(fautes)], polices };
}

// ── L'empreinte portée par un PNG ──────────────────────────────────────────────────────────────────────────────────

const SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const CLE = Buffer.from('maj-planche\0', 'latin1');

// La somme de contrôle des blocs d'un PNG. `zlib.crc32` manque aux premières versions de Node 22.
const TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
export const crc32 = (octets) => {
  let c = 0xffffffff;
  for (const octet of octets) c = TABLE[(c ^ octet) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};

/** Les blocs d'un PNG entier (`IHDR` en tête, `IEND` en fin, sommes justes) → `{ type, donnees, debut }`, ou `null`. */
export function blocsDuPng(octets) {
  if (!octets.subarray(0, 8).equals(SIGNATURE)) return null;
  const blocs = [];
  let i = 8;
  while (i + 12 <= octets.length) {
    const longueur = octets.readUInt32BE(i);
    const fin = i + 12 + longueur;
    if (fin > octets.length) return null;
    const corps = octets.subarray(i + 4, i + 8 + longueur);
    if (crc32(corps) !== octets.readUInt32BE(fin - 4)) return null;
    blocs.push({ type: corps.toString('latin1', 0, 4), donnees: corps.subarray(4), debut: i });
    i = fin;
    if (blocs.at(-1).type === 'IEND') break;
  }
  return i === octets.length && blocs[0]?.type === 'IHDR' && blocs.at(-1).type === 'IEND' ? blocs : null;
}

const porteLaCle = (bloc) => bloc.type === 'tEXt' && bloc.donnees.subarray(0, CLE.length).equals(CLE);

/** L'empreinte qu'un PNG porte → `{ empreinte }` (`null` sans le bloc), ou `null` quand le PNG ne se lit pas. */
export function empreintePortee(octets) {
  const blocs = blocsDuPng(octets);
  if (!blocs) return null;
  const bloc = blocs.find(porteLaCle);
  return { empreinte: bloc ? bloc.donnees.toString('latin1', CLE.length) : null };
}

/** Le même PNG portant cette empreinte, dans un bloc `tEXt` juste avant `IEND`. */
export function avecEmpreinte(octets, empreinte) {
  const blocs = blocsDuPng(octets);
  if (!blocs) throw new Error("l'image rendue n'est pas un PNG lisible");
  const donnees = Buffer.concat([CLE, Buffer.from(empreinte, 'latin1')]);
  const bloc = Buffer.alloc(12 + donnees.length);
  bloc.writeUInt32BE(donnees.length, 0);
  bloc.write('tEXt', 4, 'latin1');
  donnees.copy(bloc, 8);
  bloc.writeUInt32BE(crc32(bloc.subarray(4, 8 + donnees.length)), 8 + donnees.length);
  const gardes = blocs.filter((b) => b.type !== 'IEND' && !porteLaCle(b)).map((b) => octets.subarray(b.debut, b.debut + 12 + b.donnees.length));
  return Buffer.concat([SIGNATURE, ...gardes, bloc, octets.subarray(blocs.at(-1).debut)]);
}

// ── La page d'une capture ──────────────────────────────────────────────────────────────────────────────────────────

/** Le type MIME d'une capture, reconnu à ses premiers octets, ou `null`. */
export function typeDeCapture(octets) {
  if (octets.subarray(0, 8).equals(SIGNATURE)) return 'image/png';
  if (octets.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return 'image/jpeg';
  if (octets.toString('latin1', 0, 4) === 'RIFF' && octets.toString('latin1', 8, 12) === 'WEBP') return 'image/webp';
  return null;
}

/** La planche qui contient une capture. `nom` est un nom de planche, sans caractère à échapper. */
export const pageDeLaCapture = (nom, type, octets) => `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${nom}</title>
<style>
body { margin: 0; }
img { display: block; width: 100%; }
</style>
</head>
<body>
<img alt="${nom}" src="data:${type};base64,${octets.toString('base64')}">
</body>
</html>
`;
