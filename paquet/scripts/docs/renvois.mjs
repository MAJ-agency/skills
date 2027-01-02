#!/usr/bin/env node
/**
 * Renvois des tickets, des specs et des cartes d'une branche : les fichiers, les lignes, les noms cités
 * avec leurs lignes et les identifiants qu'ils citent existent-ils dans l'arbre du sommet ? La session
 * auteur le joue avant le dernier push de sa PR (`docs/agents/chaine-de-production.md` § 5, point 5) et
 * corrige chaque renvoi faux avant la demande de relecture. Il retire la part mécanique de `K4`
 * (« Référence morte ») sans la remplacer : l'axe Tickets de la relecture la garde.
 *
 * Usage : node scripts/docs/renvois.mjs --base <ref> [--sommet <ref>]
 *   --base    la base de la PR (`origin/<base de la PR>`), sans défaut ; la base commune avec le sommet
 *             borne les lignes lues ;
 *   --sommet  le commit dont l'arbre est lu, `HEAD` par défaut ; jamais le disque.
 *
 * Ce qui est lu : les tickets (`docs/**\/issues/*.issue.md`, archive exclue), les specs
 * (`docs/**\/*.spec.md`) et les cartes (`docs/**\/*.map.md`) que le diff ajoute ou modifie, hors
 * `docs/agents/gabarits/` ; dans ces textes, les seules lignes ajoutées ou modifiées, hors de la ligne
 * `Status:`, de la section `## Comments` et des blocs de code. Les renvois lus, liste fermée :
 *   - un chemin : un segment entre accents graves, sans espace ni `://`, qui finit par `/` ou porte l'une
 *     des quatorze extensions (`.md .mjs .cjs .js .ts .tsx .json .yml .yaml .sh .sql .css .txt .toml`),
 *     ou la cible d'un lien Markdown sans `http`, l'ancre retirée ; il se résout depuis la racine, puis
 *     depuis le dossier du texte, puis par la fin, sur une limite de dossier ;
 *   - une ligne : `chemin:N`, `chemin:N-M`, ou `l. N`, `l. N-M` rattaché au dernier chemin de la même
 *     ligne du texte ;
 *   - un nom cité avec ses lignes : `` `nom` l. N-M ``, cherché comme mot entier dans ces lignes ;
 *   - un identifiant de la grammaire (`scripts/docs/identifiants.mjs`), cherché comme le fait
 *     `contexte-ticket.mjs` (`chercherIdentifiant`, exportée) ;
 *   - un ticket `` `.NN` `` entre accents graves, de la spec que le nom du texte porte.
 * Un chemin absent n'est pas faux quand une annonce s'y rapporte : un segment de chemin suivi de
 * ` (à créer`, ` (nouveau`, ` (neuf`, ` (retiré` ou ` (hors du dépôt`, dans le texte entier, sa spec,
 * les tickets de sa spec, ou un ticket que sa ligne `Blocked by:` nomme. Une ligne qui porte un sha
 * (7 à 40 caractères hexadécimaux, au moins une lettre de a à f) n'est pas vérifiée ; un chemin qui, joint
 * au dossier de son texte, sort de la racine par un `..` non plus : l'un et l'autre comptent en non vérifiés.
 *
 * Sortie : une ligne par renvoi faux, `<texte>:<ligne> — <renvoi> — <cause>`, puis
 * `renvois : <t> textes, <r> renvois lus, <f> faux, <v> non vérifiés`.
 * Sorties : 0 aucun renvoi faux · 1 au moins un renvoi faux · 2 usage, `scripts/docs/identifiants.mjs`
 * absent, ou une commande git en échec, la cause écrite, sans ligne de compte.
 *
 * Faux positifs connus (le remède est dans le texte : la marque, le chemin entier, un bloc de code) :
 *   1. un fichier d'un autre dépôt cité sans `(hors du dépôt`, ou un fichier annoncé par un ticket de
 *      `Blocked by:` que le script n'a pas lu ;
 *   2. un fichier à créer cité sans marque, qu'aucun des textes lus pour les annonces n'annonce ;
 *   3. un `l. N` qui vise le premier de deux chemins d'une même ligne du texte : il est rattaché au
 *      dernier, et faux quand ce dernier est trop court ;
 *   4. un identifiant donné en exemple hors d'un bloc de code ;
 *   5. un mot entre accents graves, à la forme d'un identifiant de code, suivi de `l. N-M`, qui n'est
 *      pas du code : il est cherché comme un nom.
 * Faux négatifs connus : tout ce qui n'est pas dans la liste ci-dessus (un nom de fonction hors de la
 * forme `` `nom` l. N-M ``, le reste du contenu d'une ligne citée, les décisions `A-n` et `P-n`, les
 * numéros de PR, les commandes, les sections) ; un renvoi sur une ligne que le diff ne touche pas ; un
 * chemin ambigu dont une des cibles est assez longue, ou dont une cible porte le nom cité ; une ligne
 * qui porte un sha, comptée seulement en non vérifiés ; un `.NN` hors des accents graves, ou d'un texte
 * hors grammaire ; un ADR, un DSG, un SCR ou un DOC à plusieurs candidats, un ticket ou une spec à plusieurs
 * fichiers hors archive ; un identifiant contenu dans un chemin, qui ne se vérifie que par lui ; un
 * identifiant ou un chemin qu'une annonce couvre à tort, parce qu'il partage la fin du chemin annoncé ;
 * un fichier absent que seuls la spec du texte ou un autre ticket de cette spec annoncent, que `K4` ne
 * tient pas pour « dit tel » ; un identifiant ou un chemin écrit dans une commande ou une adresse, entre
 * accents graves. L'axe Tickets les garde sous `K4`.
 *
 * Importé (par un banc), il ne lit rien, n'écrit rien et ne sort pas : seule `chercherIdentifiant` sert.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// La grammaire est posée par socle-monorepo, pas par ce skill : vérifiée avant l'import, pour une sortie 2
// qui la nomme plutôt qu'un module introuvable. La sortie elle-même ne se joue que lancé en commande.
const GRAMMAIRE = new URL('./identifiants.mjs', import.meta.url);
const GATE = new URL('../verify/tickets-regles.mjs', import.meta.url);
const ABSENT = !existsSync(GRAMMAIRE)
  ? 'renvois : scripts/docs/identifiants.mjs introuvable (grammaire des identifiants, posée par /maj-skills:socle-monorepo)'
  : !existsSync(GATE)
    ? 'renvois : scripts/verify/tickets-regles.mjs introuvable (posé par /maj-skills:tickets)'
    : null;
const G = ABSENT ? null : await import(GRAMMAIRE.href);
const { ticketsCites } = ABSENT ? {} : await import(GATE.href);

const EXTENSIONS = new Set(['md', 'mjs', 'cjs', 'js', 'ts', 'tsx', 'json', 'yml', 'yaml', 'sh', 'sql', 'css', 'txt', 'toml']);
const MARQUE = /^ \((?:à créer|nouveau|neuf|retiré|hors du dépôt)/;
const MARQUE_SUR_LA_LIGNE = /\((?:à créer|nouveau|neuf|retiré|hors du dépôt)/;
const enTete = (nom) => new RegExp(`^(?:- )?\\**${nom}\\**\\s*:\\**\\s*(.*)$`, 'i');
const STATUS = enTete('Status');
const BLOCKED_BY = enTete('Blocked by');
const LIGNE_CITEE = /(?<![\p{L}\p{N}_])l\. ?(\d+)(?: ?[-–] ?(\d+))?/gu;

// ── La recherche d'un identifiant, égale à celle de `contexte-ticket.mjs` ───────────────────────────────

const nomDe = (chemin) => chemin.slice(chemin.lastIndexOf('/') + 1);
/** Les chemins sous `docs/` que `contexte-ticket.mjs` parcourt : ni dossier caché, ni `node_modules`. */
const DEJA_FILTRES = new WeakMap();
const sousDocs = (chemins) => {
  if (!DEJA_FILTRES.has(chemins))
    DEJA_FILTRES.set(chemins, chemins.filter((p) => p.startsWith('docs/') && !p.split('/').some((s) => s.startsWith('.') || s === 'node_modules')));
  return DEJA_FILTRES.get(chemins);
};

/**
 * Un identifiant de la grammaire (ticket complet compris) cherché dans les chemins d'un arbre, relatifs à
 * la racine, comme `contexte-ticket.mjs` le cherche sous `docs/` : `{ etat: 'trouve', chemin }`,
 * `{ etat: 'introuvable', cherche }` (le chemin cherché) ou `{ etat: 'candidats', chemins }` (croissants).
 * Un ticket ou une spec à plusieurs fichiers dont un seul hors de `issues/archive/` : trouvé, celui-là.
 * Aucun fichier n'est lu.
 */
export function chercherIdentifiant(identifiant, chemins) {
  const id = String(identifiant);
  const lu = G.lireIdentifiant(id);
  if (!lu) return { etat: 'introuvable', cherche: id };
  const docs = sousDocs(chemins);
  let cherche;
  let fichiers;
  const ticket = G.lireTicket(id);
  if (ticket) {
    cherche = `docs/**/issues/${ticket.spec}-<slug>.${ticket.index}.issue.md`;
    const motif = G.fichierDuTicket(id);
    fichiers = docs.filter((p) => motif.test(p));
  } else if (lu.type === 'RULE') {
    cherche = `docs/metier/regles/${G.dossierDuContexte(lu.contexte)}/${id}.md`;
    fichiers = docs.filter((p) => p === cherche && G.identifiantDeLaRegle(nomDe(p)) === id);
  } else if (lu.type === 'SPEC') {
    cherche = `docs/**/${id}-<slug>.spec.md`;
    fichiers = docs.filter((p) => G.identifiantDeLaSpec(nomDe(p)) === id);
  } else if (lu.type === 'REQ') {
    const dossier = `docs/demandes/${G.dossierDuContexte(lu.contexte)}/`;
    cherche = `${dossier}${id}-<slug>.md`;
    fichiers = docs.filter((p) => p === dossier + nomDe(p) && G.identifiantDeLaDemande(nomDe(p)) === id);
  } else {
    cherche = `docs/**/${id}-*`;
    fichiers = docs.filter((p) => nomDe(p).startsWith(`${id}-`));
  }
  fichiers = [...new Set(fichiers)].sort();
  if (fichiers.length === 0) return { etat: 'introuvable', cherche };
  if (fichiers.length === 1) return { etat: 'trouve', chemin: fichiers[0] };
  if (ticket || lu.type === 'SPEC') {
    const vivants = fichiers.filter((p) => !G.estArchive(p));
    if (vivants.length === 1) return { etat: 'trouve', chemin: vivants[0] };
  }
  return { etat: 'candidats', chemins: fichiers };
}

// ── Les segments d'une ligne ────────────────────────────────────────────────────────────────────────

/** Les segments entre accents graves d'une ligne, comme Markdown les lit : `{ debut, fin, contenu }`. */
export function segments(ligne) {
  const out = [];
  let i = 0;
  while (i < ligne.length) {
    if (ligne[i] !== '`') {
      i++;
      continue;
    }
    let n = 0;
    while (ligne[i + n] === '`') n++;
    const ouverture = '`'.repeat(n);
    let j = i + n;
    let fermeture = -1;
    while (j < ligne.length) {
      const k = ligne.indexOf(ouverture, j);
      if (k < 0) break;
      let m = 0;
      while (ligne[k + m] === '`') m++;
      if (m === n) {
        fermeture = k;
        break;
      }
      j = k + m;
    }
    if (fermeture < 0) {
      i += n;
      continue;
    }
    let contenu = ligne.slice(i + n, fermeture);
    if (n > 1 && contenu.startsWith(' ') && contenu.endsWith(' ') && contenu.trim()) contenu = contenu.slice(1, -1);
    out.push({ debut: i, fin: fermeture + n, contenu });
    i = fermeture + n;
  }
  return out;
}

const OPAQUE = /\s|:\/\/|[<{*…]/;
const SHA = /^[0-9a-f]{7,40}$/;
const NOM = /^[\p{L}_$][\p{L}\p{N}_$.]*$/u;

/** Un segment lu comme chemin : `{ chemin, lignes }` (`lignes` : `[N, M]` de `chemin:N[-M]`), sinon `null`. */
export function cheminDuSegment(texte) {
  if (!texte || OPAQUE.test(texte)) return null;
  const m = /^(.*?):(\d+)(?:[-–](\d+))?$/.exec(texte);
  const chemin = m ? m[1] : texte;
  const lignes = m ? [Number(m[2]), Number(m[3] ?? m[2])] : null;
  if (!/[^./]/.test(chemin)) return null;
  if (chemin.startsWith('.') && !chemin.includes('/')) return null;
  if (!chemin.endsWith('/')) {
    const ext = /\.([A-Za-z0-9]+)$/.exec(nomDe(chemin));
    if (!ext || !EXTENSIONS.has(ext[1])) return null;
  }
  return { chemin, lignes };
}

/**
 * Un chemin normalisé : segments `.` et vides retirés, chaque `..` retiré avec le segment qui le précède.
 * Un `..` sans segment avant lui sort de la racine : `null`.
 */
export function normaliser(chemin) {
  const pile = [];
  for (const s of chemin.split('/')) {
    if (s === '' || s === '.') continue;
    if (s === '..') {
      if (!pile.length) return null;
      pile.pop();
    } else pile.push(s);
  }
  return pile.join('/');
}
const dossierDe = (chemin) => chemin.slice(0, chemin.lastIndexOf('/') + 1);
const finitPar = (a, b) => a === b || (b !== '' && a.endsWith(`/${b}`));
/** Les deux formes d'un chemin cité dans un texte : depuis la racine, et depuis le dossier du texte. */
const formes = (chemin, texte) => [normaliser(chemin), normaliser(dossierDe(texte) + chemin)].filter((f) => f !== null);
/** La fin d'un chemin, cherchée sur une limite de dossier : sans ses `./` et `../` de tête. */
const finDe = (chemin) => normaliser(chemin.replace(/^(?:\.\.?\/)+/, '')) ?? '';
/** Une annonce se rapporte-t-elle à un chemin cité ? Formes égales, ou à défaut l'une finit par l'autre. */
export function seRapporte(annonce, cite) {
  const a = formes(annonce.chemin, annonce.texte);
  const c = formes(cite.chemin, cite.texte);
  if (a.some((x) => c.includes(x))) return true;
  return a.some((x) => c.some((y) => finitPar(x, y) || finitPar(y, x)));
}

/**
 * Les fichiers d'un arbre que vise un chemin cité dans un texte : racine, dossier du texte, puis fin.
 * `null` quand, joint au dossier du texte, il sort de la racine par un `..` : le renvoi n'est pas vérifié.
 */
function resoudre(chemin, texte, arbre) {
  if (normaliser(dossierDe(texte) + chemin) === null) return null;
  const dossier = chemin.endsWith('/');
  const existe = (p) => (dossier ? arbre.dossiers.has(p) : arbre.fichiers.has(p));
  for (const p of formes(chemin, texte)) if (p && existe(p)) return [p];
  const fin = finDe(chemin);
  if (!fin) return [];
  const pool = dossier ? arbre.dossiers : arbre.fichiers;
  return [...pool].filter((p) => finitPar(p, fin)).sort();
}

/** Nombre de lignes, comme `wc -l` pour un fichier qui finit par un saut de ligne, une de plus sinon. */
export const nombreDeLignes = (contenu) => (contenu === '' ? 0 : contenu.split('\n').length - (contenu.endsWith('\n') ? 1 : 0));

const echapper = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const motEntier = (nom) => new RegExp(`(?<![\\p{L}\\p{N}_$])${echapper(nom)}(?![\\p{L}\\p{N}_$])`, 'u');

// ── Les blocs de code et les sections d'un texte ────────────────────────────────────────────────────

/** Pour chaque ligne (index 0), est-elle dans un bloc de code (clôtures comprises) ? dans `## Comments` ? */
function zones(lignes) {
  let code = false;
  let comments = false;
  return lignes.map((l) => {
    if (/^\s*```/.test(l)) {
      code = !code;
      return { code: true, comments };
    }
    if (code) return { code: true, comments };
    if (/^#{1,2} /.test(l)) comments = /^## Comments\s*$/.test(l);
    return { code: false, comments };
  });
}

// ── Le dépôt : git, l'arbre du sommet ───────────────────────────────────────────────────────────────

class EchecGit extends Error {}
function git(...args) {
  try {
    return execFileSync('git', ['-c', 'core.quotePath=false', ...args], { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] });
  } catch (e) {
    const cause = String(e.stderr ?? e.message ?? '').trim().split('\n')[0];
    throw new EchecGit(`renvois : git ${args.join(' ')} en échec${cause ? ` : ${cause}` : ''}`);
  }
}

function lireArbre(sommet) {
  const fichiers = new Set(git('ls-tree', '-r', '--full-tree', '--name-only', '-z', sommet).split('\0').filter(Boolean));
  const dossiers = new Set();
  for (const f of fichiers) {
    const s = f.split('/');
    for (let i = 1; i < s.length; i++) dossiers.add(`${s.slice(0, i).join('/')}/`);
  }
  // Un dossier cité en `/` se cherche par ses formes normalisées, sans `/` final ; la fin aussi.
  const sansBarre = new Set([...dossiers].map((d) => d.slice(0, -1)));
  const contenus = new Map();
  return {
    fichiers,
    dossiers: sansBarre,
    liste: [...fichiers].sort(),
    lire(p) {
      if (!contenus.has(p)) contenus.set(p, git('cat-file', 'blob', `${sommet}:${p}`));
      return contenus.get(p);
    },
  };
}

/** Les lignes (numéros, à partir de 1) qu'un diff `-U0` ajoute ou modifie dans un fichier. */
function lignesAjoutees(base, sommet, chemin) {
  const ajoutees = new Set();
  for (const m of git('--literal-pathspecs', 'diff', '--no-ext-diff', '--no-textconv', '-U0', '--no-renames', '--no-color', base, sommet, '--', chemin).matchAll(/^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/gm)) {
    const debut = Number(m[1]);
    const n = m[2] === undefined ? 1 : Number(m[2]);
    for (let i = 0; i < n; i++) ajoutees.add(debut + i);
  }
  return ajoutees;
}

const estTexte = (p) =>
  p.startsWith('docs/') &&
  !p.startsWith('docs/agents/gabarits/') &&
  !G.estArchive(p) &&
  (/(^|\/)issues\/[^/]+\.issue\.md$/.test(p) || p.endsWith('.spec.md') || p.endsWith('.map.md'));

/** La spec d'un texte, tirée de son nom ; `null` hors grammaire. Et l'identifiant que lit `Blocked by:`. */
function specDuTexte(p) {
  const nom = nomDe(p);
  if (nom.endsWith('.issue.md')) return { spec: G.specDuTicket(nom), soi: G.identifiantDuTicket(nom) };
  if (nom.endsWith('.spec.md')) {
    const s = G.identifiantDeLaSpec(nom);
    return { spec: s, soi: s };
  }
  const s = G.identifiantDuFichier(nom);
  return { spec: s && G.estSpec(s) ? s : null, soi: s && G.estSpec(s) ? s : null };
}

/** Les fichiers d'un identifiant, départagés comme en A-9 ; plusieurs hors archive : tous, pour les annonces. */
function fichiersPour(id, arbre) {
  const r = chercherIdentifiant(id, arbre.liste);
  return r.etat === 'trouve' ? [r.chemin] : r.etat === 'candidats' ? r.chemins : [];
}

// ── Les annonces ────────────────────────────────────────────────────────────────────────────────────

/** Les chemins annoncés et les identifiants annoncés que lit un texte, d'après ses lignes hors code. */
function annoncesDe(p, contenu, spec) {
  const chemins = [];
  const ids = new Set();
  const lignes = contenu.split('\n');
  const z = zones(lignes);
  lignes.forEach((ligne, i) => {
    if (z[i].code) return;
    for (const s of segments(ligne)) {
      const c = cheminDuSegment(s.contenu);
      if (c && MARQUE.test(ligne.slice(s.fin))) {
        chemins.push({ chemin: c.chemin, texte: p });
        for (const id of G.identifiantsCites(c.chemin)) ids.add(id);
      }
    }
    if (MARQUE_SUR_LA_LIGNE.test(ligne)) {
      for (const id of G.identifiantsCites(ligne)) ids.add(id);
      if (spec) for (const s of segments(ligne)) if (/^\.\d{2}$/.test(s.contenu)) ids.add(`${spec}${s.contenu}`);
    }
  });
  return { chemins, ids };
}

/** Les textes dont les annonces valent pour `p` : lui-même, sa spec, les tickets de sa spec, ceux de `Blocked by:`. */
function textesAnnonceurs(p, contenu, arbre) {
  const { spec, soi } = specDuTexte(p);
  const lus = new Set([p]);
  if (spec) {
    for (const f of fichiersPour(spec, arbre)) lus.add(f);
    // Chaque ticket de la spec, départagé comme en A-9 : la copie archivée d'un ticket vivant n'est pas lue.
    const motif = G.fichiersDeLaSpec(spec);
    const tickets = new Set(arbre.liste.filter((f) => motif.test(`/${f}`)).map((f) => G.identifiantDuTicket(nomDe(f))));
    for (const t of tickets) if (t) for (const f of fichiersPour(t, arbre)) lus.add(f);
  }
  for (const t of bloquants(contenu, soi)) for (const f of fichiersPour(t, arbre)) lus.add(f);
  return [...lus].filter((f) => arbre.fichiers.has(f));
}

/**
 * Les tickets que la ligne `Blocked by:` d'un texte nomme, lus comme le gate les lit (`ticketsCites` de
 * `scripts/verify/tickets-regles.mjs`) : `soi`, l'identifiant du ticket, ou celui de la spec d'une spec ou
 * d'une carte, donne leur spec aux numéros courts ; sans lui, seuls les identifiants complets.
 */
export function bloquants(contenu, soi) {
  const lignes = contenu.split('\n');
  const z = zones(lignes);
  const i = lignes.findIndex((l, k) => !z[k].code && BLOCKED_BY.test(l.replace(/\r$/, '')));
  if (i < 0) return [];
  return ticketsCites(BLOCKED_BY.exec(lignes[i].replace(/\r$/, ''))[1].trim(), soi ?? undefined);
}

// ── Les renvois d'une ligne ─────────────────────────────────────────────────────────────────────────

/**
 * Les renvois d'une ligne du texte, dans l'ordre des colonnes : `{ col, sorte, … }` où `sorte` vaut
 * `chemin` (`chemin`, `refs` : intervalles `[N, M]` rattachés), `nom` (`chemin`, `nom`, `lignes`),
 * `identifiant` (`id`) ou `index` (`nn`) ; et `sha`, vrai quand la ligne porte un sha.
 */
export function renvoisDeLaLigne(ligne) {
  const segs = segments(ligne);
  const masque = ligne.split('');
  const cacher = (a, b) => {
    for (let k = a; k < b; k++) masque[k] = ' ';
  };
  const chemins = [];
  const noms = [];
  const index = [];
  let sha = false;
  for (const s of segs) {
    const brut = s.contenu.replace(/^`+|`+$/g, '');
    if (SHA.test(brut) && /[a-f]/.test(brut)) {
      sha = true;
      cacher(s.debut, s.fin);
      continue;
    }
    if (OPAQUE.test(s.contenu)) {
      cacher(s.debut, s.fin);
      continue;
    }
    if (/^\.\d{2}$/.test(brut)) {
      index.push({ col: s.debut, sorte: 'index', nn: brut.slice(1) });
      cacher(s.debut, s.fin);
      continue;
    }
    const c = cheminDuSegment(s.contenu);
    if (c) {
      chemins.push({ col: s.debut, fin: s.fin, sorte: 'chemin', chemin: c.chemin, refs: c.lignes ? [c.lignes] : [] });
      cacher(s.debut, s.fin);
      continue;
    }
    if (NOM.test(s.contenu)) {
      const suite = /^(?: ?\(|, ?| ?)l\. ?(\d+)(?: ?[-–] ?(\d+))?/.exec(ligne.slice(s.fin));
      if (suite) {
        const debutRef = s.fin + suite[0].lastIndexOf('l.');
        noms.push({ col: s.debut, fin: s.fin, sorte: 'nom', nom: s.contenu, lignes: [Number(suite[1]), Number(suite[2] ?? suite[1])], debutRef });
      }
    }
  }
  // Les liens Markdown : leur cible passe le même filtre qu'un segment, l'ancre retirée.
  const horsCode = masque.join('');
  for (const m of horsCode.matchAll(/\]\(([^()\s]+)(?:\s+"[^"]*")?\)/g)) {
    const cible = m[1].replace(/#.*$/, '');
    if (/^[a-z][a-z0-9+.-]*:/i.test(cible) || !cible) continue;
    const c = cheminDuSegment(cible);
    const debut = m.index + 2;
    if (c) {
      chemins.push({ col: debut, fin: debut + m[1].length, sorte: 'chemin', chemin: c.chemin, refs: [] });
      cacher(debut, debut + m[1].length);
    }
  }
  chemins.sort((a, b) => a.col - b.col);
  const dernierCheminAvant = (col) => [...chemins].reverse().find((c) => c.fin <= col) ?? null;
  // Les noms cités avec leurs lignes, rattachés au dernier chemin avant eux ; sans chemin, ni le nom ni sa ligne.
  const prises = new Set();
  const lus = [];
  for (const n of noms) {
    prises.add(n.debutRef);
    const c = dernierCheminAvant(n.col);
    if (c) lus.push({ ...n, chemin: c.chemin });
  }
  // `l. N` et `l. N-M`, hors des segments, rattachés au dernier chemin lu avant eux sur la ligne.
  const texteLibre = masque.join('');
  for (const m of texteLibre.matchAll(LIGNE_CITEE)) {
    if (prises.has(m.index)) continue;
    const c = dernierCheminAvant(m.index);
    if (c) c.refs.push([Number(m[1]), Number(m[2] ?? m[1])]);
  }
  // Les identifiants hors des chemins, des segments opaques et des sha.
  const motif = new RegExp(`\\b(?:${G.TICKET}|${G.IDENTIFIANT})\\b`, 'g');
  const vus = new Set();
  const ids = [];
  for (const m of texteLibre.matchAll(motif)) {
    if (vus.has(m[0])) continue;
    vus.add(m[0]);
    ids.push({ col: m.index, sorte: 'identifiant', id: m[0] });
  }
  const tous = [...chemins, ...lus, ...ids, ...index].sort((a, b) => a.col - b.col);
  return { renvois: tous, sha };
}

// ── La vérification ─────────────────────────────────────────────────────────────────────────────────

const ecrireLignes = ([n, m]) => (n === m ? `l. ${n}` : `l. ${n}-${m}`);

/** La cause d'un intervalle contre des cibles : `null` s'il existe dans l'une. */
function causeDeLIntervalle([n, m], tailles) {
  if (n < 1 || m < n) return "intervalle à l'envers";
  if (tailles.some((t) => m <= t)) return null;
  const plusLongue = Math.max(...tailles);
  return `ligne ${n > plusLongue ? n : plusLongue + 1} au-delà de la fin (${plusLongue} lignes)`;
}

function verifierTexte(p, base, sommet, arbre, annonces) {
  const contenu = arbre.lire(p);
  const lignes = contenu.split('\n');
  const z = zones(lignes);
  const ajoutees = lignesAjoutees(base, sommet, p);
  const { spec } = specDuTexte(p);
  const faux = [];
  let lus = 0;
  let nonVerifies = 0;
  let lignesLues = 0;
  const annonce = (chemin) => annonces.chemins.some((a) => seRapporte(a, { chemin, texte: p }));
  for (let i = 0; i < lignes.length; i++) {
    const ligne = lignes[i].replace(/\r$/, '');
    if (!ajoutees.has(i + 1) || z[i].code || z[i].comments || STATUS.test(ligne)) continue;
    lignesLues++;
    const { renvois, sha } = renvoisDeLaLigne(ligne);
    const compte = (r) => (r.sorte === 'chemin' ? Math.max(1, r.refs.length) : 1);
    if (sha) {
      for (const r of renvois) {
        lus += compte(r);
        nonVerifies += compte(r);
      }
      continue;
    }
    const absentsSignales = new Set();
    // Ce qu'un fichier absent rend : son seul renvoi tel quel (avec sa ligne), ou le chemin seul s'il en a plusieurs.
    const formesParChemin = new Map();
    for (const r of renvois) {
      if (r.sorte === 'chemin') for (const ref of r.refs.length ? r.refs : [null]) formesParChemin.set(r.chemin, [...(formesParChemin.get(r.chemin) ?? []), ref ? `${r.chemin} ${ecrireLignes(ref)}` : r.chemin]);
      if (r.sorte === 'nom') formesParChemin.set(r.chemin, [...(formesParChemin.get(r.chemin) ?? []), `${r.chemin} ${ecrireLignes(r.lignes)} : ${r.nom}`]);
    }
    for (const r of renvois) {
      lus += compte(r);
      const dire = (renvoi, cause) => faux.push({ texte: p, ligne: i + 1, col: r.col, sortie: `${p}:${i + 1} — ${renvoi} — ${cause}` });
      if (r.sorte === 'chemin' || r.sorte === 'nom') {
        const cibles = resoudre(r.chemin, p, arbre);
        if (cibles === null) {
          nonVerifies += compte(r);
          continue;
        }
        if (cibles.length === 0) {
          if (annonce(r.chemin) || absentsSignales.has(r.chemin)) continue;
          absentsSignales.add(r.chemin);
          const formes = formesParChemin.get(r.chemin) ?? [r.chemin];
          dire(formes.length === 1 ? formes[0] : r.chemin, 'fichier absent du sommet');
          continue;
        }
        if (r.chemin.endsWith('/')) continue;
        const tailles = cibles.map((c) => nombreDeLignes(arbre.lire(c)));
        if (r.sorte === 'chemin') {
          for (const ref of r.refs) {
            const cause = causeDeLIntervalle(ref, tailles);
            if (cause) dire(`${r.chemin} ${ecrireLignes(ref)}`, cause);
          }
          continue;
        }
        const renvoi = `${r.chemin} ${ecrireLignes(r.lignes)} : ${r.nom}`;
        const cause = causeDeLIntervalle(r.lignes, tailles);
        if (cause) {
          dire(renvoi, cause);
          continue;
        }
        const [n, m] = r.lignes;
        const mot = motEntier(r.nom);
        const present = cibles.some((c, k) => m <= tailles[k] && mot.test(arbre.lire(c).split('\n').slice(n - 1, m).join('\n')));
        if (!present) dire(renvoi, `nom absent des lignes ${n}-${m}`);
        continue;
      }
      const id = r.sorte === 'index' ? (spec ? `${spec}.${r.nn}` : null) : r.id;
      if (!id) {
        nonVerifies++;
        continue;
      }
      const trouve = chercherIdentifiant(id, arbre.liste);
      if (trouve.etat === 'candidats') nonVerifies++;
      if (trouve.etat !== 'introuvable' || annonces.ids.has(id)) continue;
      dire(id, G.lireTicket(id) ? `ticket ${id} introuvable : ${trouve.cherche}` : `identifiant introuvable : ${trouve.cherche}`);
    }
  }
  return { faux, lus, nonVerifies, lu: lignesLues > 0 };
}

function lireArguments(argv) {
  const o = { sommet: 'HEAD' };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if ((a === '--base' || a === '--sommet') && argv[i + 1] && !argv[i + 1].startsWith('-')) o[a.slice(2)] = argv[++i];
    else return null;
  }
  return o.base ? o : null;
}

function principal() {
  if (ABSENT) {
    console.error(ABSENT);
    process.exit(2);
  }
  const args = lireArguments(process.argv.slice(2));
  if (!args) {
    console.error('Usage : node scripts/docs/renvois.mjs --base <ref> [--sommet <ref>]   (--base : origin/<base de la PR>)');
    process.exit(2);
  }
  let sortie;
  try {
    const sommet = git('rev-parse', '--verify', '--quiet', `${args.sommet}^{commit}`).trim();
    const base = git('merge-base', args.base, sommet).trim();
    const arbre = lireArbre(sommet);
    const textes = git('diff', '--no-ext-diff', '--no-textconv', '--name-only', '--no-renames', '--diff-filter=AM', '-z', base, sommet)
      .split('\0')
      .filter((p) => p && estTexte(p))
      .sort();
    const faux = [];
    let t = 0;
    let r = 0;
    let v = 0;
    for (const p of textes) {
      const annonces = { chemins: [], ids: new Set() };
      const { spec } = specDuTexte(p);
      for (const f of textesAnnonceurs(p, arbre.lire(p), arbre)) {
        const a = annoncesDe(f, arbre.lire(f), f === p ? spec : specDuTexte(f).spec);
        annonces.chemins.push(...a.chemins);
        for (const id of a.ids) annonces.ids.add(id);
      }
      const res = verifierTexte(p, base, sommet, arbre, annonces);
      if (res.lu) t++;
      r += res.lus;
      v += res.nonVerifies;
      faux.push(...res.faux.sort((a, b) => a.ligne - b.ligne || a.col - b.col));
    }
    sortie = { lignes: faux.map((f) => f.sortie), compte: `renvois : ${t} textes, ${r} renvois lus, ${faux.length} faux, ${v} non vérifiés` };
  } catch (e) {
    if (!(e instanceof EchecGit)) throw e;
    console.error(e.message);
    process.exit(2);
  }
  for (const l of sortie.lignes) console.log(l);
  console.log(sortie.compte);
  process.exit(sortie.lignes.length ? 1 : 0);
}

/** Vrai quand ce fichier est lancé en ligne de commande : lien symbolique, chemin à espace ou à accent, `--preserve-symlinks-main` compris. */
function estPointEntree() {
  try {
    return realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1]);
  } catch {
    return false;
  }
}

if (estPointEntree()) principal();
