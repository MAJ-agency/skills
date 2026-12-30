#!/usr/bin/env node
/**
 * Contrôles de cohérence de la documentation (skill `tickets`, décision du produit du 2026-12-08).
 *
 * Pourquoi. Sur une PR de documentation de quatre tours, 75 bloquants de relecture ont été classés : une cinquantaine
 * auraient été pris par une machine, avant la relecture. Ces contrôles les prennent avant le commit, avant le push et
 * dans la CI, sur les seuls fichiers que la branche change (jamais tout le dépôt : un projet n'a pas à réécrire sa
 * documentation d'avant pour que le gate passe).
 *
 * Contrôles, un par fonction exportée, chacun une erreur sauf le 3 :
 *   1. `ecartsTermes` : un terme en gras de l'énoncé d'une règle est absent du glossaire (`GLOSSARY.md`, sinon
 *      `CONTEXT.md`). Seuls les termes en gras comptent ; les noms en code sont des identifiants, que le glossaire
 *      rapproche par sa colonne « nom en code ».
 *   2. `ecartsBarres` : un passage barré (`~~…~~`) d'une règle est encore écrit, non barré, dans une spec, un ticket,
 *      le glossaire ou une autre règle : l'ancien énoncé y vit toujours.
 *   3. `avertissementsGlossaire` (avertissement) : une entrée du glossaire qui cite une règle modifiée par la branche
 *      n'a pas changé.
 *   4. `ecartsCas` : une ligne de `## Surfaces` cite un cas (`RULE_…#cas`) d'une règle que le ticket ne porte ni sur
 *      `Règles:` ni sur `Prouve:` ; ou elle laisse ce cas à un autre ticket (`sans test : prouvé par <ticket>`,
 *      `laissé à <ticket>`), qui ne le cite pas dans ses `## Surfaces`.
 *   5. `ecartsChaine` : un ticket cité dans le corps d'un ticket (identifiant complet, ou `.NN` de la même spec) n'est
 *      pas sur sa chaîne `Blocked by:` : ni un ticket dont il dépend, ni un ticket qui dépend de lui, de proche en proche.
 *   6. `ecartsTableSpec` : la colonne « Bloqué par » du tableau `## Tickets` d'une spec ne dit pas la même chose que la
 *      ligne `Blocked by:` du ticket.
 *   7. `ecartsRegistre` et `ecartsRenvoisRegistre` : une entrée du registre `docs/questions-ouvertes.md` dont le titre
 *      n'est pas une question, ou qui porte « Tranchée le » avec une date sans réponse ; un ticket qui renvoie au
 *      registre une question qui n'y a pas d'entrée.
 *   9. `ecartsDecisions` : un ticket cite une décision (`A-n`) que la carte de son sujet marque remplacée.
 * Le contrôle 8 (cas rendus par le classeur de criticité) vit dans `cas-criticite.mjs`.
 *
 * « Une PR, un ticket » (`ecartsUnePrUnTicket`, avec `--pr`) : chaque fichier du diff est couvert par le ticket de la
 * branche (ses lignes `Fichiers:` et `Fichiers chauds:`, les fichiers des règles de `Règles:` et `Prouve:`, le ticket
 * lui-même, sa spec, la carte et le fichier de coûts de son sujet ; les index générés sont exclus). Un fichier de documentation non couvert
 * est une erreur ; un fichier de code non couvert, un avertissement. Le gate `tickets` refuse en plus un ticket ouvert
 * dont `Règles:` couvre plus d'un groupe `<CTX>_<TRI>` (`tickets-regles.mjs`, `groupesDeRegles`).
 *
 * Usage :
 *   node scripts/verify/coherence-doc.mjs                 les fichiers changés depuis la base commune avec origin/develop
 *   node scripts/verify/coherence-doc.mjs --base <réf>    … avec une autre base (la CI : origin/<base de la PR>)
 *   node scripts/verify/coherence-doc.mjs --indexe        les fichiers indexés (le hook pre-commit)
 *   node scripts/verify/coherence-doc.mjs --base <réf> --pr [--branche <nom>]   en plus, « une PR, un ticket »
 * Sans base lisible (pas d'origin/develop, clone sans historique) : rien n'est jugé, et la sortie le dit (sortie 0).
 * Sorties : 0 sans erreur (les avertissements s'écrivent) ; 1 une erreur ou plus ; 2 usage ou grammaire absente.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, lstatSync, readFileSync } from 'node:fs';
import { basename, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

if (!existsSync(new URL('../docs/identifiants.mjs', import.meta.url))) {
  console.error('coherence-doc : scripts/docs/identifiants.mjs introuvable (grammaire des identifiants, posée par /maj-skills:socle-monorepo)');
  process.exit(2);
}
const { REGLE, TICKET, identifiantDuTicket, identifiantDeLaSpec, identifiantDeLaRegle, identifiantDeBranche, estArchive } = await import('../docs/identifiants.mjs');
const { reglesCitees, ticketsCites } = await import('./tickets-regles.mjs');

// ── Lecteurs ─────────────────────────────────────────────────────────────────────────────────────────────────────────

const lignesDe = (texte) => String(texte ?? '').split(/\r?\n/);
/** L'en-tête d'un ticket ou d'une spec : les lignes avant la première section `## `. */
const enTete = (lignes) => {
  const fin = lignes.findIndex((l) => /^## /.test(l));
  return fin === -1 ? lignes : lignes.slice(0, fin);
};
/** La valeur d'une ligne `Nom: valeur` de l'en-tête, ou `null`. */
function valeurEnTete(lignes, nom) {
  const motif = new RegExp(`^${nom}:\\s*(.*?)\\s*$`);
  for (const l of enTete(lignes)) {
    const m = motif.exec(l);
    if (m) return m[1];
  }
  return null;
}
/** Les lignes d'une section `## Titre`, avec leur numéro (depuis 1). */
function section(lignes, titre) {
  const debut = lignes.findIndex((l) => new RegExp(`^## ${titre}\\s*$`).test(l));
  if (debut === -1) return [];
  const sortie = [];
  for (let i = debut + 1; i < lignes.length && !/^## /.test(lignes[i]); i++) sortie.push({ texte: lignes[i], ligne: i + 1 });
  return sortie;
}
/** Le corps d'un ticket hors en-tête et hors `## Comments` (l'historique cite ce qu'il veut). */
function corpsCite(lignes) {
  const sortie = [];
  let dans = false;
  let commentaires = false;
  lignes.forEach((l, i) => {
    if (/^## /.test(l)) {
      dans = true;
      commentaires = /^## Comments\s*$/.test(l);
    }
    if (dans && !commentaires) sortie.push({ texte: l, ligne: i + 1 });
  });
  return sortie;
}
const cellules = (ligne) =>
  ligne
    .trim()
    .replace(/^\|/, '')
    .replace(/(?<!\\)\|$/, '')
    .split(/(?<!\\)\|/)
    .map((c) => c.trim());
/** Un texte à comparer : sans balises d'emphase, blancs réduits, minuscules. */
const aplatir = (t) =>
  String(t)
    .normalize('NFC')
    .replace(/[*_`]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
/** Un terme comparable : aplati, sans ponctuation finale, chaque mot sans marque du pluriel (`s`, `x`). */
const terme = (t) =>
  aplatir(t)
    .replace(/[.,;:!?…«»"'()]+$/g, '')
    .replace(/^[«»"'(]+/g, '')
    .split(' ')
    .map((m) => (m.length > 3 ? m.replace(/[sx]$/, '') : m))
    .join(' ');

/** L'énoncé d'une règle : le texte après l'en-tête YAML, sans commentaires HTML. */
export function enonceDeRegle(texte) {
  const t = String(texte ?? '');
  const m = /^---\r?\n[\s\S]*?\r?\n---\r?\n?/.exec(t);
  return (m ? t.slice(m[0].length) : t).replace(/<!--[\s\S]*?-->/g, (c) => c.replace(/[^\n]/g, ''));
}

/** Les termes en gras d'un texte, avec leur ligne : `**licence familiale**`. Un nom en code (`` `x` ``, `RULE_…`) n'en est pas. */
export function termesEnGras(texte) {
  const sortie = [];
  lignesDe(texte).forEach((l, i) => {
    for (const m of l.matchAll(/\*\*([^*]+?)\*\*/g)) {
      const brut = m[1].trim();
      if (brut === '' || /`/.test(brut) || /^[A-Z]+_[A-Z0-9_]+-\d+/.test(brut)) continue;
      sortie.push({ terme: brut, ligne: i + 1 });
    }
  });
  return sortie;
}

/**
 * Les termes du glossaire, comparables : le nom en code et le terme de chaque entrée `**nom** — terme :`, et le terme
 * d'une entrée `**Terme**:` (la forme de `CONTEXT.md`).
 */
export function termesDuGlossaire(texte) {
  const termes = new Set();
  for (const l of lignesDe(texte)) {
    const entree = /^\*\*([^*]+?)\*\*\s*[—–-]\s*(.+)$/.exec(l);
    if (entree) {
      termes.add(terme(entree[1]));
      const libelle = entree[2].replace(/\s*:\s*$/, '').split(/\s*:\s/)[0];
      for (const t of libelle.split(/\s*[,/]\s*/)) if (t.trim()) termes.add(terme(t));
      continue;
    }
    const contexte = /^\*\*([^*]+?)\*\*\s*:/.exec(l);
    if (contexte) termes.add(terme(contexte[1]));
  }
  return termes;
}

// ── 1. Terme d'un énoncé absent du glossaire ─────────────────────────────────────────────────────────────────────────

/** `regle` : `{ chemin, texte }` ; `glossaire` : `{ chemin, texte }` ou `null`. */
export function ecartsTermes(regle, glossaire) {
  const enonce = enonceDeRegle(regle.texte);
  const decalage = lignesDe(regle.texte).length - lignesDe(enonce).length;
  const termes = glossaire ? termesDuGlossaire(glossaire.texte) : new Set();
  const vus = new Set();
  const ecarts = [];
  for (const { terme: t, ligne } of termesEnGras(enonce)) {
    const cle = terme(t);
    if (termes.has(cle) || vus.has(cle)) continue;
    vus.add(cle);
    ecarts.push({
      chemin: regle.chemin,
      ligne: ligne + decalage,
      message: glossaire
        ? `terme en gras « ${t} » absent du glossaire (${glossaire.chemin}) : ajouter son entrée, ou ne plus le mettre en gras s'il n'est pas un terme du métier`
        : `terme en gras « ${t} » : le projet n'a ni GLOSSARY.md ni CONTEXT.md`,
    });
  }
  return ecarts;
}

// ── 2. Texte barré encore écrit ailleurs ─────────────────────────────────────────────────────────────────────────────

/** Les passages barrés d'un texte, assez longs pour être cherchés (trois mots ou plus). */
export function passagesBarres(texte) {
  const sortie = [];
  lignesDe(texte).forEach((l, i) => {
    for (const m of l.matchAll(/~~(.+?)~~/g)) {
      const p = aplatir(m[1]);
      if (p.split(' ').length >= 3) sortie.push({ passage: p, brut: m[1], ligne: i + 1 });
    }
  });
  return sortie;
}

/** `regle` : `{ chemin, texte }` ; `autres` : `[{ chemin, texte }]`, les specs, tickets, glossaire et autres règles. */
export function ecartsBarres(regle, autres) {
  const ecarts = [];
  const textes = autres
    .filter((a) => a.chemin !== regle.chemin)
    .map((a) => ({ chemin: a.chemin, plat: aplatir(String(a.texte).replace(/~~.+?~~/g, ' ')) }));
  for (const { passage, brut, ligne } of passagesBarres(regle.texte)) {
    const ou = textes.filter((t) => t.plat.includes(passage)).map((t) => t.chemin);
    if (ou.length)
      ecarts.push({
        chemin: regle.chemin,
        ligne,
        message: `passage barré « ${brut.trim()} » encore écrit, non barré, dans ${ou.join(', ')} : l'ancien énoncé y vit toujours ; le reprendre là aussi`,
      });
  }
  return ecarts;
}

// ── 3. Entrée du glossaire liée à une règle modifiée et laissée telle quelle (avertissement) ─────────────────────────

/**
 * `glossaire` : `{ chemin, texte }` ; `reglesModifiees` : identifiants ; `lignesChangees` : numéros de lignes du
 * glossaire que la branche ajoute ou modifie. Une entrée va de sa ligne `**…**` à la suivante (ou à un titre).
 */
export function avertissementsGlossaire(glossaire, reglesModifiees, lignesChangees) {
  if (!glossaire || reglesModifiees.length === 0) return [];
  const lignes = lignesDe(glossaire.texte);
  const debuts = [];
  lignes.forEach((l, i) => {
    if (/^\*\*[^*]+\*\*\s*(?:[—–-]|:)/.test(l)) debuts.push(i);
  });
  const sortie = [];
  debuts.forEach((d, k) => {
    let f = k + 1 < debuts.length ? debuts[k + 1] : lignes.length;
    for (let j = d + 1; j < f; j++) if (/^#{1,6} /.test(lignes[j])) f = j;
    const bloc = lignes.slice(d, f).join('\n');
    const citees = reglesModifiees.filter((id) => new RegExp(`(?<![\\w-])${id}(?![\\w-]|\\.\\d)`).test(bloc));
    if (citees.length === 0) return;
    const touchee = [...lignesChangees].some((n) => n >= d + 1 && n <= f);
    if (!touchee)
      sortie.push({
        chemin: glossaire.chemin,
        ligne: d + 1,
        message: `entrée liée à ${citees.join(', ')}, que la branche modifie, et laissée telle quelle : vérifier qu'elle dit encore la règle`,
      });
  });
  return sortie;
}

// ── 4. Cas d'une règle que le ticket ne porte pas, ou laissé à un ticket qui ne le cite pas ─────────────────────────

const CAS = new RegExp(`(${REGLE})#([A-Za-z0-9][A-Za-z0-9_-]*)`, 'g');
const REF_TICKET = new RegExp(`(${TICKET})|(?<![\\w.])\\.(\\d{2})(?![\\w.])`, 'g');

/** Les cas cités par les lignes de `## Surfaces` d'un ticket : `[{ cas, ligne, preuve }]`. */
export function casDesSurfaces(lignes) {
  const sortie = [];
  let colonne = null;
  for (const { texte, ligne } of section(lignes, 'Surfaces')) {
    if (!texte.trim().startsWith('|')) continue;
    const cases = cellules(texte);
    if (colonne === null) {
      colonne = cases.findIndex((c) => /^preuves?$/i.test(c));
      continue;
    }
    if (cases.every((c) => /^:?-*:?$/.test(c))) continue;
    const preuve = colonne >= 0 ? (cases[colonne] ?? '') : '';
    const autres = cases.filter((_, k) => k !== colonne).join(' ');
    for (const m of autres.matchAll(CAS)) sortie.push({ cas: `${m[1]}#${m[2]}`, regle: m[1], ligne, preuve });
  }
  return sortie;
}

/** Le ticket vers lequel une preuve renvoie un cas : `sans test : prouvé par <ticket>` ou `laissé à <ticket>`. */
export function renvoiDeCas(preuve, idDuTicket) {
  const m = new RegExp(`(?:prouvée?\\s+par|laissée?\\s+à)\\s+\`?(?:(${TICKET})|\\.?(\\d{2}))(?![\\w.]\\d)`, 'i').exec(preuve);
  if (!m) return null;
  if (m[1]) return m[1];
  return idDuTicket ? `${idDuTicket.slice(0, -3)}.${m[2]}` : null;
}

/**
 * `ticket` : `{ chemin, texte }` ; `tickets` : Map identifiant → `{ chemin, texte }`.
 */
export function ecartsCas(ticket, tickets) {
  const lignes = lignesDe(ticket.texte);
  const id = identifiantDuTicket(basename(ticket.chemin));
  const portees = new Set(
    ['Règles', 'Prouve'].flatMap((nom) => {
      const v = valeurEnTete(lignes, nom);
      return v && v !== '—' ? reglesCitees(v).cites : [];
    }),
  );
  const ecarts = [];
  for (const { cas, regle, ligne, preuve } of casDesSurfaces(lignes)) {
    const renvoi = renvoiDeCas(preuve, id);
    if (renvoi) {
      const cible = tickets.get(renvoi);
      if (!cible) ecarts.push({ chemin: ticket.chemin, ligne, message: `le cas ${cas} est laissé à ${renvoi}, qui n'existe pas` });
      else if (!casDesSurfaces(lignesDe(cible.texte)).some((c) => c.cas === cas))
        ecarts.push({ chemin: ticket.chemin, ligne, message: `le cas ${cas} est laissé à ${renvoi}, qui ne le cite pas dans ses \`## Surfaces\` : l'ajouter là-bas, ou le prouver ici` });
      continue;
    }
    if (!portees.has(regle))
      ecarts.push({
        chemin: ticket.chemin,
        ligne,
        message: `le cas ${cas} est cité, mais ${regle} n'est ni sur \`Règles:\` ni sur \`Prouve:\` : l'ajouter sur \`Prouve:\` si le ticket le prouve sans réaliser la règle`,
      });
  }
  return ecarts;
}

// ── 5. Ticket cité hors de la chaîne `Blocked by:` ───────────────────────────────────────────────────────────────────

/** Le graphe `Blocked by:` : Map identifiant → Set des tickets dont il dépend directement. */
export function grapheBloquants(tickets) {
  const graphe = new Map();
  for (const [id, t] of tickets) {
    const v = valeurEnTete(lignesDe(t.texte), 'Blocked by');
    graphe.set(id, new Set(v && v !== '—' ? ticketsCites(v, id) : []));
  }
  return graphe;
}

function ancetres(graphe, id) {
  const vus = new Set();
  const pile = [...(graphe.get(id) ?? [])];
  while (pile.length) {
    const x = pile.pop();
    if (vus.has(x)) continue;
    vus.add(x);
    for (const y of graphe.get(x) ?? []) pile.push(y);
  }
  return vus;
}

/** Les tickets cités dans le corps d'un ticket (hors en-tête et `## Comments`) : `[{ id, ligne }]`. */
export function ticketsDuCorps(lignes, idDuTicket) {
  const spec = idDuTicket?.slice(0, -3);
  const sortie = [];
  for (const { texte, ligne } of corpsCite(lignes)) {
    for (const m of texte.matchAll(REF_TICKET)) {
      const cite = m[1] ?? (spec ? `${spec}.${m[2]}` : null);
      if (cite && cite !== idDuTicket) sortie.push({ id: cite, ligne });
    }
  }
  return sortie;
}

/** `ticket` : `{ chemin, texte }` ; `graphe` : `grapheBloquants` de tous les tickets. */
export function ecartsChaine(ticket, graphe) {
  const id = identifiantDuTicket(basename(ticket.chemin));
  if (!id) return [];
  const amont = ancetres(graphe, id);
  const ecarts = [];
  const vus = new Set();
  for (const { id: cite, ligne } of ticketsDuCorps(lignesDe(ticket.texte), id)) {
    if (vus.has(cite) || !graphe.has(cite)) continue;
    vus.add(cite);
    if (amont.has(cite) || ancetres(graphe, cite).has(id)) continue;
    ecarts.push({
      chemin: ticket.chemin,
      ligne,
      message: `${cite} est cité, mais n'est pas sur la chaîne \`Blocked by:\` de ${id} (ni en amont, ni en aval) : l'ajouter à \`Blocked by:\`, ou ne plus en dépendre`,
    });
  }
  return ecarts;
}

// ── 6. Tableau « Bloqué par » de la spec comparé aux tickets ─────────────────────────────────────────────────────────

/** Le tableau `## Tickets` d'une spec : Map identifiant → `{ bloques: Set, ligne }`. */
export function tableDeLaSpec(texte, idDeLaSpec) {
  const lignes = lignesDe(texte);
  const table = new Map();
  let entetes = null;
  for (const { texte: l, ligne } of section(lignes, 'Tickets')) {
    if (!l.trim().startsWith('|')) continue;
    const cases = cellules(l);
    if (entetes === null) {
      entetes = { ticket: cases.findIndex((c) => /^ticket$/i.test(c)), bloque: cases.findIndex((c) => /^bloqu[ée] par$/i.test(c)) };
      continue;
    }
    if (cases.every((c) => /^:?-*:?$/.test(c)) || entetes.ticket < 0 || entetes.bloque < 0) continue;
    const cellule = cases[entetes.ticket] ?? '';
    const complet = new RegExp(TICKET).exec(cellule)?.[0] ?? (/^\.?(\d{2})$/.exec(cellule.replace(/`/g, '')) ? `${idDeLaSpec}.${cellule.replace(/[`.]/g, '')}` : null);
    if (!complet) continue;
    const valeur = (cases[entetes.bloque] ?? '').replace(/`/g, '').trim();
    table.set(complet, { bloques: new Set(valeur === '' || valeur === '—' || valeur === '-' ? [] : ticketsCites(valeur, complet)), ligne });
  }
  return table;
}

/** `spec` : `{ chemin, texte }` ; `tickets` : Map identifiant → `{ chemin, texte }` (ceux de la spec suffisent). */
export function ecartsTableSpec(spec, tickets) {
  const idSpec = identifiantDeLaSpec(basename(spec.chemin));
  if (!idSpec) return [];
  const ecarts = [];
  const court = (s) => [...s].map((x) => (x.startsWith(`${idSpec}.`) ? x.slice(-2) : x)).sort().join(', ') || '—';
  for (const [id, { bloques, ligne }] of tableDeLaSpec(spec.texte, idSpec)) {
    const t = tickets.get(id);
    if (!t) continue;
    const v = valeurEnTete(lignesDe(t.texte), 'Blocked by');
    const reel = new Set(v && v !== '—' ? ticketsCites(v, id) : []);
    if (court(reel) !== court(bloques))
      ecarts.push({
        chemin: spec.chemin,
        ligne,
        message: `${id} : la colonne « Bloqué par » dit ${court(bloques)}, sa ligne \`Blocked by:\` dit ${court(reel)} (${t.chemin}) : les accorder`,
      });
  }
  return ecarts;
}

// ── 7. Registre des questions ────────────────────────────────────────────────────────────────────────────────────────

export const REGISTRE = 'docs/questions-ouvertes.md';
/** GitHub : l'ancre d'un titre. */
export const ancre = (titre) =>
  titre
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s_-]/gu, '')
    .replace(/\s/g, '-');

/** Les entrées du registre : `[{ titre, ligne, tranchee: { valeur, ligne } | null }]`, après `## Questions`. */
export function entreesDuRegistre(texte) {
  const lignes = lignesDe(texte);
  const debut = lignes.findIndex((l) => /^## Questions\s*$/.test(l));
  const entrees = [];
  for (let i = debut + 1; debut !== -1 && i < lignes.length; i++) {
    const titre = /^### (.+?)\s*$/.exec(lignes[i]);
    if (titre) {
      entrees.push({ titre: titre[1], ligne: i + 1, fin: i + 1, tranchee: null });
      continue;
    }
    const e = entrees.at(-1);
    if (!e) continue;
    if (/^##? /.test(lignes[i])) break;
    e.fin = i + 1;
    const t = /^\s*-\s*Tranchée le\s*:\s*(.*?)\s*$/.exec(lignes[i]);
    if (t) e.tranchee = { valeur: t[1], ligne: i + 1 };
  }
  return entrees;
}

/** `registre` : `{ chemin, texte }` ; `lignesChangees` : Set des lignes à juger, ou `null` pour toutes. */
export function ecartsRegistre(registre, lignesChangees = null) {
  const ecarts = [];
  for (const e of entreesDuRegistre(registre.texte)) {
    if (lignesChangees && ![...lignesChangees].some((n) => n >= e.ligne && n <= e.fin)) continue;
    if (!/\?\s*[»"]?\s*$/.test(e.titre))
      ecarts.push({ chemin: registre.chemin, ligne: e.ligne, message: `l'entrée « ${e.titre} » n'est pas une question (une question finit par « ? ») : la reformuler, ou la déplacer là où vit une décision` });
    if (e.tranchee) {
      const v = e.tranchee.valeur.replace(/[—–-]+\s*$/, '').trim();
      if (v !== '' && /\d{4}-\d{2}-\d{2}/.test(v) && v.replace(/\d{4}-\d{2}-\d{2}/, '').replace(/[\s,;:—–-]/g, '') === '')
        ecarts.push({ chemin: registre.chemin, ligne: e.tranchee.ligne, message: `« Tranchée le » porte une date sans réponse : ajouter le lien vers l'ADR, la règle ou le terme qui tranche` });
    }
  }
  return ecarts;
}

/** `ticket` : `{ chemin, texte }` ; `registre` : `{ chemin, texte }` ou `null`. */
export function ecartsRenvoisRegistre(ticket, registre) {
  const entrees = registre ? entreesDuRegistre(registre.texte) : [];
  const ancres = new Set(entrees.map((e) => ancre(e.titre)));
  const titres = new Set(entrees.map((e) => terme(e.titre)));
  const ecarts = [];
  for (const { texte, ligne } of corpsCite(lignesDe(ticket.texte))) {
    if (!/questions-ouvertes/.test(texte)) continue;
    for (const m of texte.matchAll(/questions-ouvertes\.md#([^)\s`]+)/g))
      if (!ancres.has(decodeURIComponent(m[1]).toLowerCase()))
        ecarts.push({ chemin: ticket.chemin, ligne, message: `renvoi au registre (#${m[1]}) sans entrée correspondante dans ${REGISTRE} : écrire l'entrée` });
    for (const m of texte.matchAll(/«\s*([^»]+?\?)\s*»/g))
      if (!titres.has(terme(m[1])))
        ecarts.push({ chemin: ticket.chemin, ligne, message: `question « ${m[1]} » renvoyée au registre sans entrée dans ${REGISTRE} : écrire l'entrée (\`### ${m[1]}\`)` });
  }
  return ecarts;
}

// ── 9. Décision remplacée encore citée ───────────────────────────────────────────────────────────────────────────────

/**
 * Les décisions remplacées d'une carte (`## Decisions-so-far`) : une entrée barrée (`- ~~A-3 …~~`), une entrée qui se
 * dit remplacée (`- A-3 — … (remplacée par A-7)`), ou celle qu'une autre remplace (`- A-7 — remplace A-3 : …`).
 */
export function decisionsRemplacees(texte) {
  const remplacees = new Set();
  for (const { texte: l } of section(lignesDe(texte), 'Decisions-so-far')) {
    const barree = /^\s*-\s*~~\s*(A-\d+)\b/.exec(l);
    if (barree) remplacees.add(barree[1]);
    const propre = /^\s*-\s*(A-\d+)\b.*\bremplacée?\s+par\b/i.exec(l);
    if (propre) remplacees.add(propre[1]);
    for (const m of l.matchAll(/\bremplace\s+(A-\d+)\b/gi)) remplacees.add(m[1]);
  }
  return remplacees;
}

/** `ticket` : `{ chemin, texte }` ; `cartes` : `[{ chemin, texte }]` de son sujet. */
export function ecartsDecisions(ticket, cartes) {
  const remplacees = new Map();
  for (const c of cartes) for (const a of decisionsRemplacees(c.texte)) remplacees.set(a, c.chemin);
  if (remplacees.size === 0) return [];
  const ecarts = [];
  const vus = new Set();
  for (const { texte, ligne } of corpsCite(lignesDe(ticket.texte)))
    for (const m of texte.matchAll(/(?<![\w-])(A-\d+)(?![\w-])/g))
      if (remplacees.has(m[1]) && !vus.has(m[1])) {
        vus.add(m[1]);
        ecarts.push({ chemin: ticket.chemin, ligne, message: `${m[1]} est cité, mais ${remplacees.get(m[1])} la marque remplacée : citer la décision qui la remplace` });
      }
  return ecarts;
}

// ── Une PR, un ticket ────────────────────────────────────────────────────────────────────────────────────────────────

const DOCUMENTATION = /\.md$/i;
const couvre = (motif, chemin) => {
  const m = motif.replace(/^`|`$/g, '').trim();
  if (m === '' || m === '—') return false;
  if (m.endsWith('/')) return chemin.startsWith(m);
  if (!/[*?]/.test(m)) return chemin === m || chemin.startsWith(`${m}/`);
  const re = m.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*\*\/?/g, '\u0000').replace(/\*/g, '[^/]*').replace(/\?/g, '[^/]').replace(/\u0000/g, '.*');
  return new RegExp(`^${re}$`).test(chemin);
};

/**
 * `fichiers` : les fichiers du diff ; `ticket` : `{ chemin, texte }` ; `annexes` : chemins couverts d'office (la spec,
 * la carte et le fichier de coûts du sujet, les fichiers des règles portées) ; `generes` : index générés exclus. Rend `{ erreurs, avertissements }`.
 */
export function ecartsUnePrUnTicket({ fichiers, ticket, annexes = [], generes = [] }) {
  const lignes = lignesDe(ticket.texte);
  const motifs = ['Fichiers', 'Fichiers chauds'].flatMap((nom) => (valeurEnTete(lignes, nom) ?? '').split(/,\s*|\s+—\s+/).map((x) => x.trim()));
  const erreurs = [];
  const avertissements = [];
  for (const f of fichiers) {
    if (f === ticket.chemin || annexes.includes(f) || generes.includes(f) || motifs.some((m) => couvre(m, f))) continue;
    const e = { chemin: f, ligne: 1, message: `fichier du diff que le ticket ${ticket.chemin} ne couvre pas (\`Fichiers:\`, \`Fichiers chauds:\`, \`Règles:\`) : une PR réalise un ticket ; l'ajouter au ticket, ou le sortir de la PR` };
    (DOCUMENTATION.test(f) ? erreurs : avertissements).push(e);
  }
  return { erreurs, avertissements };
}

/**
 * Le texte du fichier `relatif` sous `racine`, ou `''`. Le chemin résolu doit rester sous la racine : un chemin qui en sort
 * (`../x`, un chemin absolu) n'est jamais lu. Seul un fichier ordinaire se lit, jamais un lien symbolique suivi.
 */
export function lireSousRacine(racine, relatif) {
  const base = resolve(racine);
  const chemin = resolve(base, relatif);
  if (!chemin.startsWith(base + sep)) return '';
  return existsSync(chemin) && lstatSync(chemin).isFile() ? readFileSync(chemin, 'utf8') : '';
}

// ── Ligne de commande ────────────────────────────────────────────────────────────────────────────────────────────────

const principal = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (principal) {
  const ROOT = process.env.PROJET_RACINE ?? join(fileURLToPath(new URL('../..', import.meta.url)));
  const args = process.argv.slice(2);
  const option = (nom) => {
    const i = args.indexOf(nom);
    return i === -1 ? null : (args[i + 1] ?? '');
  };
  const indexe = args.includes('--indexe');
  const pr = args.includes('--pr');
  const base = option('--base') ?? 'origin/develop';
  const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] });
  const liste = (sortie) => sortie.split('\n').filter(Boolean);
  let depart = null;
  let changes;
  try {
    if (indexe) changes = liste(git('-c', 'core.quotePath=false', 'diff', '--cached', '--name-only', '--no-renames', '--diff-filter=d'));
    else {
      depart = git('merge-base', base, 'HEAD').trim();
      changes = liste(git('-c', 'core.quotePath=false', 'diff', '--name-only', '--no-renames', '--diff-filter=d', depart));
    }
  } catch {
    console.log(`coherence-doc : base « ${base} » illisible (git fetch origin, ou --base <réf>) : rien n'est jugé`);
    process.exit(0);
  }
  // Les chemins viennent de `git ls-files` : des fichiers suivis du dépôt. Seul un fichier ordinaire se lit, jamais un lien
  // symbolique suivi, qui ferait lire un fichier hors du dépôt.
  const lire = (c) => lireSousRacine(ROOT, c);
  const suivis = liste(git('-c', 'core.quotePath=false', 'ls-files'));
  const doc = (motif) => suivis.filter((c) => motif.test(c));
  const regles = doc(/^docs\/metier\/regles\/[^/]+\/RULE_[^/]+\.md$/).filter((c) => identifiantDeLaRegle(basename(c)));
  const ticketsChemins = doc(/^docs\/.*\/issues\/[^/]+\.issue\.md$/).filter((c) => !estArchive(c));
  const specs = doc(/^docs\/.*\.spec\.md$/);
  const cartes = doc(/^docs\/.*\.map\.md$/);
  const glossaireChemin = ['GLOSSARY.md', 'CONTEXT.md'].find((c) => suivis.includes(c)) ?? null;
  const glossaire = glossaireChemin ? { chemin: glossaireChemin, texte: lire(glossaireChemin) } : null;
  const tickets = new Map(ticketsChemins.map((c) => [identifiantDuTicket(basename(c)), { chemin: c, texte: lire(c) }]).filter(([id]) => id));
  const dansLaBranche = new Set(changes);
  const erreurs = [];
  const avertissements = [];
  /** Les lignes d'un fichier que la branche ajoute ou modifie (`git diff -U0`). */
  const lignesChangees = (chemin) => {
    try {
      const d = indexe ? git('diff', '--cached', '-U0', '--no-color', '--', chemin) : git('diff', '-U0', '--no-color', depart, '--', chemin);
      const n = new Set();
      for (const m of d.matchAll(/^@@ -\S+ \+(\d+)(?:,(\d+))? @@/gm)) for (let k = 0; k < Number(m[2] ?? 1); k++) n.add(Number(m[1]) + k);
      return n;
    } catch {
      return new Set();
    }
  };

  const autres = [...specs, ...ticketsChemins, ...regles, ...(glossaireChemin ? [glossaireChemin] : [])].map((c) => ({ chemin: c, texte: lire(c) }));
  for (const c of regles.filter((r) => dansLaBranche.has(r))) {
    const regle = { chemin: c, texte: lire(c) };
    erreurs.push(...ecartsTermes(regle, glossaire), ...ecartsBarres(regle, autres));
  }
  if (!indexe && glossaire) {
    const modifiees = regles.filter((r) => dansLaBranche.has(r)).map((r) => identifiantDeLaRegle(basename(r)));
    avertissements.push(...avertissementsGlossaire(glossaire, modifiees, dansLaBranche.has(glossaire.chemin) ? lignesChangees(glossaire.chemin) : new Set()));
  }
  const graphe = grapheBloquants(tickets);
  const registre = suivis.includes(REGISTRE) ? { chemin: REGISTRE, texte: lire(REGISTRE) } : null;
  const sujetsDe = (texte) => (valeurEnTete(lignesDe(texte), 'Sujet') ?? '').split(',').map((s) => s.trim().split(/\s/)[0]).filter(Boolean);
  const cartesLues = cartes.map((c) => ({ chemin: c, texte: lire(c) }));
  const specDe = (id) => specs.find((s) => identifiantDeLaSpec(basename(s)) === id?.slice(0, -3)) ?? null;
  for (const [id, t] of tickets) {
    if (!dansLaBranche.has(t.chemin)) continue;
    erreurs.push(...ecartsCas(t, tickets), ...ecartsChaine(t, graphe), ...ecartsRenvoisRegistre(t, registre));
    const spec = specDe(id);
    const sujets = new Set([...sujetsDe(t.texte), ...(spec ? sujetsDe(lire(spec)) : [])]);
    erreurs.push(...ecartsDecisions(t, cartesLues.filter((c) => sujetsDe(c.texte).some((s) => sujets.has(s)))));
  }
  const specsJugees = new Set(specs.filter((s) => dansLaBranche.has(s)));
  for (const [id, t] of tickets) if (dansLaBranche.has(t.chemin) && specDe(id)) specsJugees.add(specDe(id));
  for (const s of specsJugees) erreurs.push(...ecartsTableSpec({ chemin: s, texte: lire(s) }, tickets));
  if (registre && dansLaBranche.has(REGISTRE)) erreurs.push(...ecartsRegistre(registre, lignesChangees(REGISTRE)));

  if (pr) {
    const branche = option('--branche') ?? process.env.GITHUB_HEAD_REF ?? process.env.CIRCLE_BRANCH ?? git('rev-parse', '--abbrev-ref', 'HEAD').trim();
    const id = identifiantDeBranche(branche);
    const ticket = id ? tickets.get(id) : null;
    if (!ticket) console.log(`coherence-doc : « une PR, un ticket » : la branche « ${branche} » ne porte pas de ticket du dépôt, contrôle sauté`);
    else {
      let generes = [];
      try {
        generes = (JSON.parse(lire('scripts/docs/index-generes.json') || '{}').index ?? []).map((e) => (typeof e === 'string' ? e : e?.chemin)).filter(Boolean);
      } catch {
        generes = [];
      }
      const lignes = lignesDe(ticket.texte);
      const portees = ['Règles', 'Prouve'].flatMap((nom) => {
        const v = valeurEnTete(lignes, nom);
        return v && v !== '—' ? reglesCitees(v).cites : [];
      });
      const annexes = [
        ...regles.filter((r) => portees.includes(identifiantDeLaRegle(basename(r)))),
        ...(specDe(id) ? [specDe(id)] : []),
        ...[...cartesLues, ...doc(/^docs\/couts\/[^/]+\.md$/).map((c) => ({ chemin: c, texte: lire(c) }))]
          .filter((c) => sujetsDe(c.texte).some((s) => sujetsDe(ticket.texte).includes(s)))
          .map((c) => c.chemin),
      ];
      const r = ecartsUnePrUnTicket({ fichiers: changes, ticket, annexes, generes });
      erreurs.push(...r.erreurs);
      avertissements.push(...r.avertissements);
    }
  }

  for (const a of avertissements) console.log(`coherence-doc : avertissement : ${a.chemin}:${a.ligne} : ${a.message}`);
  if (erreurs.length) {
    console.error(`coherence-doc : ${erreurs.length} erreur(s) sur ${changes.length} fichier(s) de la branche :`);
    for (const e of erreurs) console.error(`  ${e.chemin}:${e.ligne} : ${e.message}`);
    process.exit(1);
  }
  console.log(`coherence-doc : OK — ${changes.length} fichier(s) ${indexe ? 'indexés' : `depuis ${base}`}${avertissements.length ? `, ${avertissements.length} avertissement(s)` : ''}`);
}
