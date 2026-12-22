/**
 * Règles pures du suivi des coûts : lues par `couts.mjs` (l'index), par le gate `tickets`
 * (`verify/tickets.mjs`) et par `migrer-couts.mjs` (la reprise d'un dépôt). Aucune lecture de fichier ici.
 *
 * Un fichier par chantier et par programme, `docs/couts/<nom>.md`, au gabarit
 * `docs/agents/gabarits/couts.md` : une ligne d'en-tête, `Sujet:` (les sujets de la carte du chantier) ou
 * `Programme:`, puis un tableau d'une ligne par session. L'index `docs/couts/index.md` en est généré.
 */
import { nomsDeSujets } from './ligne-sujet.mjs';

export const DOSSIER = 'docs/couts';
export const INDEX = `${DOSSIER}/index.md`;
/** L'ancien registre, généré depuis les cartes avant `docs/couts/`. */
export const ANCIEN_REGISTRE = 'docs/agents/couts.md';
export const COLONNES = ['Session', 'Rôle', 'Ticket', 'Tokens', 'Coût $'];
/** Les colonnes de l'ancienne section `## Coût` d'une carte. */
export const COLONNES_DE_CARTE = ['Rôle', 'Ticket', 'Session', 'Modèle', 'Contexte max', 'Coût $'];

/** `68,92` ou `68.92` → 68.92 ; tout le reste → null. */
export function montant(texte) {
  const t = texte.trim().replace(/\s/g, '').replace(',', '.');
  return /^\d+(\.\d+)?$/.test(t) ? Number(t) : null;
}

/** 68.92 → `68,92`. */
export function enEuros(n) {
  return n.toFixed(2).replace('.', ',');
}

/** `174 k` → 174000, `121 835` → 121835, `726 k (compactée)` → 726000 ; autre forme → null. */
export function contexteEnTokens(texte) {
  const m = /^(\d[\d\s]*?)\s*(k)?\s*(?:\(.*\))?$/i.exec(texte.trim());
  if (!m) return null;
  return Number(m[1].replace(/\s/g, '')) * (m[2] ? 1000 : 1);
}

export const cellules = (ligne) =>
  ligne
    .trim()
    .replace(/^\||\|$/g, '')
    .split('|')
    .map((c) => c.trim());

/** Une cellule attendue sans chiffre : vide, `—`, `à relever`, ou un gabarit non rempli. */
export const NON_RELEVE = /^$|^—$|^à relever$|^\{\{.*\}\}$/i;
/** Ce qu'un fichier de coûts admet à la place d'un chiffre : `—` (non relevé) et `à relever`. */
const SANS_CHIFFRE = /^—$|^à relever$/i;
const NOM = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SEPARATEUR = /^:?-+:?$/;
/** Un identifiant ou une adresse de session : jamais dans un libellé. */
export const PORTE_UN_IDENTIFIANT = /session_|cse_|:\/\//i;

/** Une table Markdown alignée comme Prettier l'écrit. */
export function table(entetes, lignes) {
  const largeur = (t) => [...t].length;
  const l = entetes.map((e, i) => Math.max(3, largeur(e), ...lignes.map((r) => largeur(r[i]))));
  const ligne = (r) => `| ${r.map((c, i) => c + ' '.repeat(l[i] - largeur(c))).join(' | ')} |`;
  return [ligne(entetes), `| ${l.map((n) => '-'.repeat(n)).join(' | ')} |`, ...lignes.map(ligne)];
}

/**
 * La transition d'un dépôt : `"couts": { "transition": true }` du contrat `.claude/chaine.json`. Présente, les
 * sections `## Coût` des cartes se lisent encore. `texte` null (pas de contrat) ou clé absente : pas de transition.
 * Une clé mal formée lève : lue « faux », elle ferait sortir des coûts de l'index sans bruit.
 */
export function lireTransition(texte) {
  if (texte === null) return false;
  let contrat;
  try {
    contrat = JSON.parse(texte);
  } catch (e) {
    throw new Error(`.claude/chaine.json illisible : ${e.message}`);
  }
  const c = contrat?.couts;
  if (c === undefined) return false;
  const seule = c !== null && typeof c === 'object' && !Array.isArray(c) && Object.keys(c).every((k) => k === 'transition');
  if (!seule || typeof c.transition !== 'boolean')
    throw new Error('.claude/chaine.json : `couts` doit être `{ "transition": true }`, ou être retirée');
  return c.transition;
}

/** Les sujets que nomme la ligne `Sujet:` d'une carte ou d'un fichier de coûts ; [] si elle manque ou est mal formée. */
export function sujetsDuTexte(texte, options) {
  const m = /^Sujet:[ \t]*(.*)$/m.exec(texte);
  return (m && nomsDeSujets(m[1], options)) || [];
}

/**
 * Un fichier `docs/couts/<nom>.md` → `{ chemin, sujets, programme, nom, lignes, erreurs }`. `lignes` : une par session
 * (`{ ligne, session, role, ticket, tokens, texteCout, cout }`, `cout` null si elle n'a pas de montant) ;
 * `erreurs` : chaque écart de forme, `{ ligne, message }`. Du texte libre hors du tableau est admis.
 */
export function lireFichierDeCouts(chemin, texte) {
  const erreurs = [];
  const refuser = (ligne, message) => erreurs.push({ ligne, message });
  const toutes = texte.split('\n').map((l) => l.replace(/\r$/, ''));
  const base = chemin.replace(/^.*\//, '').replace(/\.md$/, '');
  if (!NOM.test(base)) refuser(1, `nom de fichier « ${base}.md » : attendu le nom du sujet ou du programme, en minuscules et tirets`);

  const numero = (motif) => toutes.findIndex((l) => motif.test(l)) + 1;
  const ligneSujet = numero(/^Sujet:/);
  const ligneProgramme = numero(/^Programme:/);
  let sujets = [];
  let programme = null;
  if (Boolean(ligneSujet) === Boolean(ligneProgramme)) refuser(ligneSujet || 1, 'attendu une ligne `Sujet:` (chantier) ou une ligne `Programme:` (programme), une seule des deux');
  else if (ligneSujet) {
    sujets = nomsDeSujets(toutes[ligneSujet - 1].slice('Sujet:'.length)) ?? [];
    if (sujets.length === 0) refuser(ligneSujet, 'ligne `Sujet:` : attendu `sujet/<nom>`, ou plusieurs séparés par des virgules, comme sur la carte');
    else if (!sujets.includes(base)) refuser(ligneSujet, `le fichier « ${base}.md » ne porte le nom d'aucun de ses sujets (${sujets.join(', ')})`);
  } else {
    programme = toutes[ligneProgramme - 1].slice('Programme:'.length).trim();
    if (!NOM.test(programme)) refuser(ligneProgramme, `ligne \`Programme:\` « ${programme} » : attendu le nom du programme, en minuscules et tirets`);
    else if (base !== programme && base !== `${programme}-programme`)
      refuser(ligneProgramme, `le fichier « ${base}.md » ne porte pas le nom de son programme : attendu ${programme}.md, ou ${programme}-programme.md si un sujet a déjà ce nom`);
  }

  const lignes = [];
  const debut = toutes.findIndex((l) => l.trim().startsWith('|'));
  if (debut === -1) refuser(1, `tableau absent : attendu les colonnes ${COLONNES.join(', ')}`);
  else {
    if (cellules(toutes[debut]).join('|') !== COLONNES.join('|')) refuser(debut + 1, `en-tête du tableau : attendu les colonnes ${COLONNES.join(', ')}, dans cet ordre`);
    const trait = cellules(toutes[debut + 1] ?? '');
    if (trait.length !== COLONNES.length || !trait.every((c) => SEPARATEUR.test(c))) refuser(debut + 2, "ligne de séparation du tableau absente sous l'en-tête");
    const vus = new Map();
    let fini = false;
    for (let i = debut + 2; i < toutes.length; i++) {
      if (!toutes[i].trim().startsWith('|')) {
        fini = true;
        continue;
      }
      const n = i + 1;
      if (fini) refuser(n, 'ligne de tableau hors du tableau : un seul tableau, sans ligne vide');
      const c = cellules(toutes[i]);
      if (c.length !== COLONNES.length) {
        refuser(n, `${c.length} cellule(s), attendu ${COLONNES.length} (${COLONNES.join(', ')})`);
        continue;
      }
      const [session, role, ticket, tokens, texteCout] = c;
      if (session === '' || session === '—' || session.includes('{{')) refuser(n, 'session sans libellé : attendu « <rôle> <ticket, chantier ou programme> du <date> »');
      else if (PORTE_UN_IDENTIFIANT.test(session)) refuser(n, `session « ${session} » : un identifiant ou une adresse de session ; attendu son libellé`);
      else if (vus.has(session)) refuser(n, `session « ${session} » déjà écrite ligne ${vus.get(session)} : une ligne par session, un rang « (2) » pour une autre session du même libellé`);
      else vus.set(session, n);
      if (role === '' || role === '—') refuser(n, `session « ${session} » : rôle absent`);
      if (ticket === '') refuser(n, `session « ${session} » : ticket absent (\`—\` si elle n'en a pas)`);
      if (!SANS_CHIFFRE.test(tokens) && contexteEnTokens(tokens) === null) refuser(n, `tokens « ${tokens} » illisibles : attendu un entier, \`174 k\`, \`à relever\` ou \`—\``);
      const cout = montant(texteCout);
      if (cout === null && !SANS_CHIFFRE.test(texteCout)) refuser(n, `coût illisible « ${texteCout} » : attendu un montant (\`4,08\`), \`à relever\` ou \`—\``);
      lignes.push({ ligne: n, session, role, ticket, tokens, texteCout, cout });
    }
  }
  return { chemin, sujets, programme, nom: programme ? `programme ${programme}` : sujets.join(', ') || base, lignes, erreurs };
}

/** Un fichier de coûts complet, au format de Prettier. `entete` : la ligne `Sujet:` ou `Programme:`. */
export function ecrireFichierDeCouts({ titre, entete, lignes, notes = [] }) {
  const corps = table(COLONNES, lignes.map((l) => [l.session, l.role, l.ticket, l.tokens, l.texteCout]));
  return `${[`# Coûts : ${titre}`, '', entete, '', ...corps, ...(notes.length ? ['', ...notes] : [])].join('\n')}\n`;
}

/**
 * Une carte d'avant `docs/couts/` → ses sujets, les lignes chiffrées de sa section `## Coût` et ses lignes illisibles.
 * Le nom est celui du sujet de la carte, ou tous ses sujets séparés par `, ` quand elle en couvre plusieurs ; une
 * ligne `Sujet:` mal formée donne le nom du fichier. Une ligne sans montant (gabarit, relevé à venir, cellule vide)
 * est ignorée sans bruit ; une ligne dont la cellule porte autre chose est rendue dans `illisibles`.
 */
export function lireCarte(chemin, texte) {
  const sujets = sujetsDuTexte(texte, { prefixeFacultatif: true });
  const lignes = [];
  const illisibles = [];
  for (const l of tableauDeLaSection(texte).slice(2)) {
    const [role = '', ticket = '', session = '', modele = '', tokens = '', cout = ''] = cellules(l);
    const valeur = montant(cout);
    if (valeur === null) {
      if (!NON_RELEVE.test(cout)) illisibles.push({ cout, ligne: l.trim() });
      continue;
    }
    lignes.push({ role, ticket, session, modele, tokens, cout: valeur });
  }
  return { chemin, sujets, nom: sujets.length ? sujets.join(', ') : chemin.replace(/^.*\//, '').replace(/\.map\.md$/, ''), lignes, illisibles };
}

const SECTION_COUT = /^## Coût[ \t]*\r?\n([\s\S]*?)(?=^## |(?![\s\S]))/m;
/** Le corps de la section `## Coût` d'une carte, ou null. */
export const sectionCout = (texte) => SECTION_COUT.exec(texte)?.[1] ?? null;
/** Les lignes de tableau de cette section, en-tête et séparateur compris. */
export const tableauDeLaSection = (texte) => (sectionCout(texte) ?? '').split('\n').filter((l) => l.trim().startsWith('|'));
/** La carte sans sa section `## Coût`. */
export const sansSectionCout = (texte) => texte.replace(SECTION_COUT, '');

/** La section `## Coût` d'une carte porte au moins une ligne de session remplie. */
export const porteDesCouts = (texte) =>
  tableauDeLaSection(texte)
    .slice(2)
    .some((l) => cellules(l).some((c) => !NON_RELEVE.test(c)));

/** Le fichier que nomme la ligne `Coûts:` de la fiche d'une carte : `{ valeur, ligne }`, ou null. */
export function ligneCouts(texte) {
  const toutes = texte.split('\n');
  const i = toutes.findIndex((l) => /^Coûts:/.test(l));
  return i === -1 ? null : { valeur: toutes[i].slice('Coûts:'.length).trim().replace(/^`(.*)`$/, '$1'), ligne: i + 1 };
}
