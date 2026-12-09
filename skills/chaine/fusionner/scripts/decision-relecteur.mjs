// =============================================================================
// La décision du Relecteur (relecture indépendante, lot 3a) : une fonction pure.
//
// Pour l'état d'une PR (ses étiquettes, tous ses commentaires, sa tête, le nombre de verdicts exigés, le fait
// que son diff touche un chemin sensible, « même contenu propre » par sommet de tour, l'instant), `decider`
// rend un seul geste, ou « rien » : la première des six règles qui s'applique. `tourValide` est la règle 2,
// pour le capitaine, par les mêmes définitions.
//
// Un tour refusé n'annonce son refus (règle 4) ni ne pose le plafond (règle 1) qu'une fois tous les verdicts de sa
// dernière distribution sur la PR, son échéance passée ou une session attendue `morte` ou `plafond` : d'ici là, « rien »,
// raison `attente` (A-265 (1), A-269, A-270). Sans tous les verdicts, la ligne dit « (sans le verdict de <id>…) ». Un
// refus tardif sur une PR `à-fusionner` n'attend jamais. Le tour, lui, est refusé et compté dès son premier refus.
//
// Une PR qui exige deux relectures reçoit une session par distribution ; la seconde, au même sommet, par `completer`,
// quand la première a validé. Seul compte l'avis d'une session dont la première distribution du tour porte ` (double)`,
// ou d'une session d'un tour d'avant, dont une distribution sans ` (double)` porte ` (complète)` ou nomme deux sessions ;
// un autre `validé` est remplacé, cause `double`. Le remplacement se compte une fois par avis.
//
// Les marques lues dans les commentaires (le corps entier est la forme, à l'octet près, sauf mention) :
//   - le verdict d'une session de relecture (verdict.mjs) ;
//   - la distribution : `Relecture — tour <k> — sommet <sha> — sessions <s1>, <s2>`, suivie ou non de
//     ` (remplace <id>)`, ` (complète)`, ` (après arbitrage, non compté)`, ` (relance <id>)`, puis, sur une PR qui exige deux relectures, de ` (double)` ;
//   - la demande de l'auteur : `À relire — sommet <sha> — Session: <id ou —> — Conducteur: <id ou —>` ;
//   - `Plafond — décision attendue`, au second plafond, ou quand une décision le précède ; `Relecture en panne` ;
//   - la décision de plafond : première ligne `Décision de plafond — <texte>` ;
//   - la décision de plafond finale : première ligne `Décision de plafond finale — tour <k> — sommet <sha> — <auteur>`,
//     `<auteur>` l'identifiant de la session qui l'écrit ; elle vaut décision de plafond (le compte des tours repart de
//     zéro) et clôt le fond pour toute la suite de la PR (sommets suivants compris) : la session de relecture ne bloque
//     plus que sur un constat de sécurité, de l'axe Règles métier sur une règle haute ou du critère U4 de l'axe
//     Documentation simple (skill relecture, étape 7). Elle n'est lisible qu'après un plafond (`Plafond — décision attendue` plus ancien qu'elle) : sinon, lecture illisible ;
//   - le plafond d'office : `Plafond — régime restreint — tour <k> — sommet <sha>`, le corps entier, écrit par le Relecteur
//     au premier plafond d'une PR ; il vaut plafond, décision de plafond et décision de plafond finale ; un second plafond
//     reste `Plafond — décision attendue` ;
//   - l'arbitrage : chaque ligne non vide est `Arbitrage — <lieu> — maintenu[ — <raison>]` ou
//     `Arbitrage — <lieu> — écarté — <raison>` ;
//   - la trace d'illisible : première ligne `Lecture illisible — <cause>` ;
//   - la note de même contenu : `Même contenu — sommet <tête> — tour <k> <validé|refusé> au sommet <sha> — <raison>`,
//     sur une ligne, écrite quand « même contenu propre » garde le verdict ou le refus d'un tour au sommet d'avant (A-224) ;
//   - la trace d'une demande écartée : `Demande écartée — commentaire <id> modifié après sa création : redemander la
//     relecture d'un commentaire neuf, jamais modifié`, lue parmi les commentaires intacts d'un compte qui compte (A-228) ;
//   - le périmètre d'une PR de documentation (programme « périmètre figé ») : la déclaration de l'auteur, quatre lignes,
//     `Périmètre — <objet>`, `Fichiers: <chemins ou dossiers, séparés par « , »>`, `Décisions: <texte>`, `Sujets: <texte>`,
//     chaque valeur non vide, aucun motif à étoile, seule la dernière comptant (décision du produit du 2026-12-08 : une
//     déclaration fausse se corrige par une déclaration neuve, jamais en modifiant l'ancienne) ; les refus du Relecteur,
//     `Périmètre absent` et `Périmètre dépassé — <fichiers, séparés par « , »>` ; la suite, `Suite — <objet> — <ticket ou
//     PR>`, sur une ligne. Seuls les commentaires comptent, jamais le corps de la PR, qui se modifie sans trace (A-1 du
//     périmètre figé). Une déclaration modifiée après sa création, ou presque à la forme, d'un compte qui compte, est une
//     lecture illisible tant qu'aucune déclaration à la forme, intacte, n'est plus récente qu'elle : la dernière seule compte,
//     et une plus ancienne, juste, abîmée ou modifiée, ne compte plus.
// Hors de `dernier` vivent la trace d'illisible et deux traces à règles opposées, qui ne sont pas des marques qui
// décident : elles ne changent ni la ligne qui repart à la pose d'une étiquette, ni « déjà signalé ». La note de même
// contenu, dont la forme abîmée est une lecture illisible (un verdict gardé ne disparaît pas sans bruit) ; la trace
// `Demande écartée — `, dont la forme abîmée est ignorée (elle ne fait que taire un signal déjà donné).
// Un commentaire qui porte le préfixe d'une marque sans en avoir la forme n'est jamais ignoré : c'est une
// lecture illisible, sauf la trace `Demande écartée — `, ignorée (A-228). « Plus récent » veut dire « de rang supérieur dans le tableau reçu » ; les dates ne
// servent qu'aux délais, comparées à `maintenant`, la seule source de temps.
//
// Un commentaire modifié après sa création est écarté, à trois exceptions près (A-118), et la déclaration de
// périmètre modifiée, illisible (plus haut).
//   - Un verdict modifié ne peut qu'aggraver ou laisser, jamais adoucir. Quand le verdict le plus récent d'une
//     session pour un tour a été modifié, sa lecture pour ce tour dépend de son verdict intact le plus récent
//     pour ce tour : `refusé`, le refus tient ; `validé` ou `incomplet`, la lecture est `incomplet` ; aucun, le
//     verdict modifié reste écarté et la session est attendue.
//   - Un verdict d'un compte qui compte que rien ne rattache (`Tour:` ou `Session:` illisible), intact ou
//     modifié, plus récent que la dernière distribution du dernier tour, est une lecture illisible : un refus
//     abîmé ne disparaît pas sans bruit. Plus ancien que cette distribution, il reste écarté.
//   - Une demande `À relire` modifiée, d'un compte qui compte, reste écartée : elle ne fixe ni la décision ni les
//     destinataires des autres lignes ; ses lignes `Session:` et `Conducteur:` ne servent qu'à dire l'écart, par le geste
//     `signaler`, quand elle est plus récente que la dernière demande intacte et qu'aucune trace ne nomme encore son
//     commentaire (A-227, A-228). Un commentaire sans identifiant entier ne se signale pas : sa trace ne se relirait
//     pas, et le geste reviendrait à chaque passe.
// Les tables indexées par une clé venue de l'entrée (session, sommet) ne lisent jamais une clé héritée.
//
// Le contrôle du périmètre joue là où la règle 6 distribuerait, et là seulement, quand l'appelant donne la clé
// `perimetre` (sans elle, `decider` rend ce qu'il rendait) : il rend le geste `perimetre` (`Périmètre absent` ou
// `Périmètre dépassé — <fichiers>`, `à-reprendre`, aucun tour), ou laisse passer `distribuer`.
//
// Module pur : aucun point d'entrée, aucune horloge, aucun import hors verdict.mjs.
// =============================================================================

import { LectureIllisible, corpsLu, fichiersNommes, lireVerdict, retenir } from './verdict.mjs';

export const ETIQUETTES = ['à-relire', 'à-reprendre', 'à-fusionner', 'fusion-bloquée']; // « les quatre »
export const DELAI_MS = 2 * 60 * 60 * 1000; // `relecture.delai` par défaut : deux heures
export const PLAFOND = 3; // trois tours comptés, sans `plafond` reçu (une PR de code, `relecture.plafondTours.code`)
export const PLAFOND_DOCUMENTATION = 2; // `relecture.plafondTours.documentation` par défaut (décision du produit du 2026-12-07)
const ORDINAUX = ['premier', 'deuxième', 'troisième', 'quatrième', 'cinquième', 'sixième', 'septième', 'huitième', 'neuvième', 'dixième'];
/** Le rang d'un tour en toutes lettres : « deuxième tour », « troisième tour », ou « tour 12 » au-delà du dixième. */
const auTour = (n) => (n <= ORDINAUX.length ? `${ORDINAUX[n - 1]} tour` : `tour ${n}`);
export const TEXTE_PLAFOND = 'Plafond — décision attendue';
export const TEXTE_PANNE = 'Relecture en panne';
export const TEXTE_ILLISIBLE = 'Lecture illisible — ';
export const MENTION_ARBITRAGE = 'après arbitrage, non compté';
export const MENTION_FINALE = 'après décision finale, non compté';
export const PREFIXE_FINALE = 'Décision de plafond finale — ';
export const PREFIXE_RESTREINT = 'Plafond — régime restreint — ';
export const CAUSE_FINALE_SANS_PLAFOND = 'décision de plafond finale sans plafond atteint avant elle';
export const ILLISIBLE = 'illisible'; // la valeur d'un calcul qui n'a pas pu être lu
export const PREFIXE_NOTE = 'Même contenu — ';
export const TEXTE_PERIMETRE_ABSENT = 'Périmètre absent';
export const PREFIXE_PERIMETRE = 'Périmètre — ';
export const PREFIXE_DEPASSE = 'Périmètre dépassé — ';
// Le refus d'une PR de documentation trop grande (`relecture.tailleDocumentation`, décision de l'architecte du 2026-12-08,
// P-79) : `Taille dépassée — <k> fichiers, plafond <n>`, puis le découpage proposé.
export const PREFIXE_TAILLE = 'Taille dépassée — ';
export const CAUSE_PERIMETRE_MODIFIE = 'déclaration de périmètre modifiée après sa création';
export const VERDICT_ILLISIBLE = 'verdict illisible'; // le champ `perimetre` d'un `distribuer` que le contrôle n'a pas joué

const SHA = '[0-9a-f]{40}';
const ID = '[A-Za-z0-9][A-Za-z0-9_-]*';
const FORME_SHA = new RegExp(`^${SHA}$`);
const FORME_DISTRIBUTION = new RegExp(`^Relecture — tour ([1-9][0-9]*) — sommet (${SHA}) — sessions (${ID}(?:, ${ID})*)(?: \\((?:(remplace|relance) (${ID})|(complète|${MENTION_ARBITRAGE}|${MENTION_FINALE}))\\))?( \\(double\\))?(?: — exigés ([1-9]))?$`);
const FORME_DEMANDE = new RegExp(`^À relire — sommet (${SHA}) — Session: (${ID}|—) — Conducteur: (${ID}|—)$`);
const FORME_DECISION = /^Décision de plafond — \S/;
const FORME_FINALE = new RegExp(`^Décision de plafond finale — tour ([1-9][0-9]*) — sommet (${SHA}) — (${ID})$`);
const FORME_RESTREINT = new RegExp(`^Plafond — régime restreint — tour ([1-9][0-9]*) — sommet (${SHA})$`);
const FORME_ECART = /^Demande écartée — commentaire ([1-9][0-9]*) modifié après sa création : redemander la relecture d'un commentaire neuf, jamais modifié$/;
export const PREFIXE_ECART = 'Demande écartée — ';
// Un arbitrage abîmé (le préfixe sans la forme, ou un commentaire modifié qui ne se lit plus) rend la PR illisible, et le
// commentaire reste : sans remède, pour toujours (défaut relevé en exploitation). Le remède : réécrire l'arbitrage dans
// un commentaire neuf, puis écarter l'abîmé par cette marque (`relecteur.mjs ecarter <n> <id>`), qui ne vaut que pour
// un arbitrage.
export const PREFIXE_MARQUE_ECARTEE = 'Marque écartée — ';
const FORME_MARQUE_ECARTEE = /^Marque écartée — commentaire ([1-9][0-9]*) : arbitrage illisible, réécrit dans un commentaire neuf$/;
/** La marque qui écarte l'arbitrage abîmé `id`. */
export const ecrireMarqueEcartee = (id) => `${PREFIXE_MARQUE_ECARTEE}commentaire ${id} : arbitrage illisible, réécrit dans un commentaire neuf`;
// La ligne de validation (décision de l'architecte du 2026-12-08, P-79) : le Relecteur valide avec un nombre exigé autre
// que celui que le tour porte déjà ; il l'écrit, et c'est la plus récente qui compte.
export const PREFIXE_VALIDATION = 'Validation — ';
const FORME_VALIDATION = new RegExp(`^Validation — tour ([1-9][0-9]*) — sommet (${SHA}) — exigés ([1-9])$`);
const FORME_NOTE = new RegExp(`^Même contenu — sommet (${SHA}) — tour ([1-9][0-9]*) (validé|refusé) au sommet (${SHA}) — (\\S.*)$`);
const TIRET = ' — ';
const VALEUR = '(\\S(?:.*\\S)?)';
const FORME_PERIMETRE = new RegExp(`^Périmètre — ${VALEUR}\nFichiers: ${VALEUR}\nDécisions: ${VALEUR}\nSujets: ${VALEUR}$`);
const FORME_DEPASSE = new RegExp(`^Périmètre dépassé — ${VALEUR}$`);
const FORME_TAILLE = /^Taille dépassée — ([1-9][0-9]*) fichiers, plafond ([1-9][0-9]*)$/;
const FORME_SUITE = /^Suite — ([^\n]*\S[^\n]*) — ([^\n]*\S[^\n]*)$/;
// Une liste de chemins séparés par « , » : chacun non vide, aucun motif à étoile ; `null` sinon.
const chemins = (texte) => {
  const liste = texte.split(',').map((c) => c.trim());
  return liste.every((c) => c !== '' && !c.includes('*')) ? liste : null;
};
// Un chemin comparable : `cheminLu` de revue-exigee.mjs, recopié pour garder ce module pur (decision-relecteur.test.mjs
// tient la parité) — guillemets de git retirés et échappements décodés, NFC, majuscules puis minuscules — et `./` de
// tête retiré (une ligne `Fichiers:`). Une ligne citée mal formée se compare telle quelle : jamais couverte.
const ECHAPPEMENTS = { a: 7, b: 8, t: 9, n: 10, v: 11, f: 12, r: 13, '"': 34, '\\': 92 };
const comparable = (c) => c.normalize('NFC').toUpperCase().toLowerCase();
export function cheminLu(ligne) {
  const f = String(ligne).trim();
  if (!f.startsWith('"')) return comparable(f);
  if (f.length < 2 || !f.endsWith('"')) return null;
  const car = [...f.slice(1, -1)];
  const octets = [];
  for (let i = 0; i < car.length; i++) {
    if (car[i] === '"') return null;
    if (car[i] !== '\\') {
      octets.push(...Buffer.from(car[i]));
      continue;
    }
    const e = car[++i];
    const octal = car.slice(i, i + 3).join('');
    if (e in ECHAPPEMENTS) octets.push(ECHAPPEMENTS[e]);
    else if (/^[0-3][0-7]{2}$/.test(octal)) {
      octets.push(parseInt(octal, 8));
      i += 2;
    } else return null;
  }
  return comparable(Buffer.from(octets).toString('utf8'));
}
const cle = (chemin) => {
  const lu = cheminLu(chemin);
  return lu === null ? String(chemin) : lu.replace(/^\.\//, '');
};

/**
 * @typedef {object} Distribution
 * @property {number} tour
 * @property {string} sommet
 * @property {string[]} sessions                      sans doublon, dans l'ordre écrit
 * @property {null|'remplace'|'relance'|'complète'|'après arbitrage, non compté'|'après décision finale, non compté'} mention
 * @property {string|null} cible                      l'identifiant de `(remplace …)` ou de `(relance …)`, sinon `null`
 * @property {boolean} double                         la mention ` (double)` : la PR exige deux relectures
 * @property {number|null} exiges                     ` — exigés <n>`, en dernier : le nombre de verdicts validés de sessions
 *                                                    distinctes que le Relecteur exige pour ce sommet, quand il l'a calculé
 *                                                    (une seule source pour le capitaine, 9.37.0) ; `null` sur une
 *                                                    distribution écrite avant
 *
 * @param {string} corps  déjà passé par `corpsLu`
 * @returns {Distribution|null}  `null` pour toute forme voisine
 */
export function lireDistribution(corps) {
  const m = FORME_DISTRIBUTION.exec(String(corps));
  if (m === null || !Number.isSafeInteger(Number(m[1]))) return null;
  return { tour: Number(m[1]), sommet: m[2], sessions: [...new Set(m[3].split(', '))], mention: m[4] ?? m[6] ?? null, cible: m[5] ?? null, double: m[7] !== undefined, exiges: m[8] === undefined ? null : Number(m[8]) };
}

/**
 * @param {{ tour: number, sessions: string[], sommet: string, mention?: Distribution['mention'], cible?: string|null, double?: boolean, exiges?: number|null }} d
 *   `double` : écrire ` (double)` après toute autre mention ; `exiges` : écrire ` — exigés <n>` en dernier (un entier de 1 à 9)
 * @returns {string}  le corps du commentaire, sur une ligne
 * @throws {TypeError}  quand ce qu'il écrirait ne se relit pas par `lireDistribution`
 */
export function ecrireDistribution(d) {
  if (d === null || typeof d !== 'object' || !Array.isArray(d.sessions)) throw new TypeError('distribution : un objet et ses sessions sont attendus');
  const mention = d.mention ?? null;
  const cible = d.cible ?? null;
  const double = d.double === true;
  const exiges = d.exiges ?? null;
  if (exiges !== null && !(Number.isSafeInteger(exiges) && exiges >= 1 && exiges <= 9)) throw new TypeError(`distribution : exiges vaut ${exiges}, un entier de 1 à 9 est attendu`);
  const suite = `${mention === null ? '' : ` (${cible === null ? mention : `${mention} ${cible}`})`}${double ? ' (double)' : ''}${exiges === null ? '' : `${TIRET}exigés ${exiges}`}`;
  const texte = `Relecture${TIRET}tour ${d.tour}${TIRET}sommet ${d.sommet}${TIRET}sessions ${d.sessions.join(', ')}${suite}`;
  const relu = lireDistribution(texte);
  const meme = relu !== null && relu.tour === d.tour && relu.sommet === d.sommet && relu.mention === mention && relu.cible === cible && relu.double === double && relu.exiges === exiges && relu.sessions.length === d.sessions.length && relu.sessions.every((s, i) => s === d.sessions[i]);
  if (!meme) throw new TypeError(`distribution hors de la forme : ${texte}`);
  return texte;
}

/**
 * La ligne de validation (P-79) : `Validation — tour <k> — sommet <sha> — exigés <n>`, que le Relecteur écrit quand il
 * valide un tour avec un nombre exigé autre que le dernier que ce tour porte.
 * @param {{ tour: number, sommet: string, exiges: number }} v
 * @returns {string}  le corps du commentaire, sur une ligne
 * @throws {TypeError}  quand ce qu'il écrirait ne se relit pas par sa forme
 */
export function ecrireValidation(v) {
  if (v === null || typeof v !== 'object') throw new TypeError('validation : un objet est attendu');
  const texte = `${PREFIXE_VALIDATION}tour ${v.tour}${TIRET}sommet ${v.sommet}${TIRET}exigés ${v.exiges}`;
  const m = FORME_VALIDATION.exec(texte);
  if (m === null || Number(m[1]) !== v.tour || m[2] !== v.sommet || Number(m[3]) !== v.exiges) throw new TypeError(`validation hors de la forme : ${texte}`);
  return texte;
}

/**
 * La note de même contenu (A-224) : le tour gardé, son sommet, son verdict, la tête pour laquelle il vaut, et la
 * raison du calcul « même contenu propre ».
 * @param {{ tete: string, tour: number, verdict: 'validé'|'refusé', sommet: string, raison: string }} n
 * @returns {string}  le corps du commentaire, sur une ligne
 * @throws {TypeError}  quand ce qu'il écrirait ne se relit pas par sa forme (une raison vide, sur deux lignes ou à
 *   blancs de bord, un sommet mal formé)
 */
export function ecrireNote(n) {
  if (n === null || typeof n !== 'object') throw new TypeError('note : un objet est attendu');
  const texte = `${PREFIXE_NOTE}sommet ${n.tete}${TIRET}tour ${n.tour} ${n.verdict} au sommet ${n.sommet}${TIRET}${n.raison}`;
  const m = FORME_NOTE.exec(texte);
  const meme = m !== null && m[1] === n.tete && Number(m[2]) === n.tour && Number.isSafeInteger(n.tour) && m[3] === n.verdict && m[4] === n.sommet && m[5] === n.raison && n.raison === String(n.raison).trim();
  if (!meme) throw new TypeError(`note hors de la forme : ${texte}`);
  return texte;
}

/**
 * Le plafond d'office, écrit par le Relecteur au premier plafond d'une PR (geste `plafonner`, règle 1).
 * @param {{ tour: number, sommet: string }} p  le dernier tour compté et son sommet
 * @returns {string}  le corps du commentaire, sur une ligne
 * @throws {TypeError}  un tour qui n'est pas un entier de 1 ou plus, un sommet hors de 40 caractères hexadécimaux en minuscules
 */
export function ecrireRestreint(p) {
  if (p === null || typeof p !== 'object') throw new TypeError('plafond d\'office : un objet est attendu');
  if (!(Number.isSafeInteger(p.tour) && p.tour >= 1)) throw new TypeError('plafond d\'office : tour, un entier, 1 ou plus');
  if (typeof p.sommet !== 'string' || !FORME_SHA.test(p.sommet)) throw new TypeError('plafond d\'office : sommet, 40 caractères hexadécimaux, en minuscules');
  return `${PREFIXE_RESTREINT}tour ${p.tour}${TIRET}sommet ${p.sommet}`;
}

// Une ligne d'arbitrage, lue par ses segments : `'maintenu'`, `'écarté'`, ou `null` quand elle n'en a pas la
// forme. Le mot qui décide est le premier segment `maintenu` ou `écarté` après le lieu.
function lireArbitrage(ligne) {
  const segments = ligne.split(TIRET);
  if (segments[0] !== 'Arbitrage' || segments.length < 3 || segments[1].trim() === '') return null;
  const i = segments.findIndex((s, k) => k >= 2 && (s === 'maintenu' || s === 'écarté'));
  if (i === -1) return null;
  const raison = segments.slice(i + 1);
  if (raison.length === 0) return segments[i] === 'maintenu' ? 'maintenu' : null;
  return raison.join(TIRET).trim() === '' ? null : segments[i];
}
const lignesPleines = (corps) => corps.split('\n').filter((l) => l.trim() !== '');
const ecarte = (corps) => lignesPleines(corps).some((l) => lireArbitrage(l) === 'écarté');

// Les marques à préfixe, dans l'ordre où elles se cherchent. `lire` rend la liste où le commentaire entre et ce
// qu'il y ajoute, ou `null` : le préfixe sans la forme.
const MARQUES = [
  { prefixe: 'Relecture — ', lire: (corps) => { const d = lireDistribution(corps); return d && { distributions: d }; } },
  { prefixe: TEXTE_PANNE, lire: (corps) => (corps === TEXTE_PANNE ? { pannes: {} } : null) },
  {
    prefixe: 'À relire — ',
    lire: (corps) => {
      const m = FORME_DEMANDE.exec(corps);
      return m && { demandes: { sommet: m[1], auteur: m[2] === '—' ? null : m[2], conducteur: m[3] === '—' ? null : m[3] } };
    },
  },
  // Le plafond d'office vaut plafond, décision et décision finale, au même rang ; `auteur: null`, `office: true`.
  {
    prefixe: 'Plafond — ',
    lire: (corps) => {
      if (corps === TEXTE_PLAFOND) return { plafonds: {} };
      const r = FORME_RESTREINT.exec(corps);
      if (r === null || !Number.isSafeInteger(Number(r[1]))) return null;
      return { plafonds: {}, decisions: {}, finales: { tour: Number(r[1]), sommet: r[2], auteur: null, office: true } };
    },
  },
  // La décision finale avant la décision ordinaire : son préfixe est plus long. Elle entre aussi dans `decisions`.
  {
    prefixe: 'Décision de plafond finale',
    lire: (corps) => {
      const f = FORME_FINALE.exec(corps.split('\n')[0]);
      if (f === null || !Number.isSafeInteger(Number(f[1]))) return null;
      return { decisions: {}, finales: { tour: Number(f[1]), sommet: f[2], auteur: f[3] }, ...(ecarte(corps) ? { arbitragesEcartes: {} } : {}) };
    },
  },
  { prefixe: 'Décision de plafond', lire: (corps) => (FORME_DECISION.test(corps.split('\n')[0]) ? { decisions: {}, ...(ecarte(corps) ? { arbitragesEcartes: {} } : {}) } : null) },
  { prefixe: 'Arbitrage — ', lire: (corps) => (lignesPleines(corps).every((l) => lireArbitrage(l) !== null) ? { arbitrages: {}, ...(ecarte(corps) ? { arbitragesEcartes: {} } : {}) } : null) },
  {
    prefixe: PREFIXE_PERIMETRE,
    lire: (corps) => {
      const m = FORME_PERIMETRE.exec(corps);
      const fichiers = m && chemins(m[2]);
      return fichiers && { perimetres: { objet: m[1], fichiers } };
    },
  },
  { prefixe: TEXTE_PERIMETRE_ABSENT, lire: (corps) => (corps === TEXTE_PERIMETRE_ABSENT ? { perimetresAbsents: {} } : null) },
  {
    prefixe: 'Périmètre dépassé',
    lire: (corps) => {
      const m = FORME_DEPASSE.exec(corps);
      const fichiers = m && chemins(m[1]);
      return fichiers && { perimetresDepasses: { fichiers } };
    },
  },
  {
    prefixe: 'Taille dépassée',
    lire: (corps) => {
      const m = FORME_TAILLE.exec(corps.split('\n')[0]);
      return m && { tailles: { fichiers: Number(m[1]), plafond: Number(m[2]) } };
    },
  },
  {
    prefixe: 'Suite — ',
    lire: (corps) => {
      const m = FORME_SUITE.exec(corps);
      return m && { suites: { objet: m[1], cible: m[2] } };
    },
  },
];
const PREFIXE_TRACE = 'Lecture illisible';
// Les traces hors de `dernier` à forme abîmée illisible : le préfixe sans la forme entre dans `presque`.
const TRACES_ILLISIBLES = [PREFIXE_TRACE, PREFIXE_NOTE];

/**
 * Les commentaires à marque d'une PR, chacun avec `{ id, rang, date }` du commentaire, dans l'ordre reçu.
 * @param {import('./verdict.mjs').Commentaire[]} commentaires  TOUS les commentaires de la PR, dans l'ordre de création
 * @param {{ tolerant?: boolean }} [options]  `tolerant` : les marques presque à la forme sont rendues dans
 *   `presque` au lieu de lever
 * @returns {{ verdicts: object[], verdictsModifies: { id, rang, date, tour: number, session: string }[], distributions: object[],
 *             demandes: { id, rang, date, sommet: string, auteur: string|null, conducteur: string|null }[],
 *             plafonds: object[], decisions: object[], arbitragesEcartes: object[], pannes: object[],
 *             finales: { id, rang, date, tour: number, sommet: string, auteur: string|null, office?: true }[],
 *             illisibles: { id, rang, date, texte: string }[],
 *             notes: { id, rang, date, tete: string, tour: number, verdict: 'validé'|'refusé', sommet: string }[],
 *             demandesModifiees: { id, rang, date, auteur: string|null, conducteur: string|null, lisible: boolean }[],
 *             ecarts: { id, rang, date, commentaire: string }[],
 *             perimetres: { id, rang, date, objet: string, fichiers: string[] }[],
 *             perimetresAbsents: object[], perimetresDepasses: { id, rang, date, fichiers: string[] }[],
 *             suites: { id, rang, date, objet: string, cible: string }[],
 *             presque: { id, rang, date, prefixe: string, cause?: string }[],
 *             dernier: number }}
 *   `verdictsModifies` : les verdicts d'un compte qui compte, modifiés après leur création, dont `Tour:` et
 *   `Session:` se lisent encore : ils ne valent aucun verdict, mais empêchent un `validé` plus ancien de la même
 *   session de valoir à leur place (A-118) ; `presque` porte aussi, avec `verdict: true`, les verdicts que rien
 *   ne rattache, plus récents que la dernière distribution du dernier tour ; `finales` : les décisions de plafond
 *   finales, à la forme (chacune aussi dans `decisions`), et les plafonds d'office (`office: true`, `auteur: null`, aussi dans `plafonds`) ; `arbitragesEcartes` : un par commentaire qui écarte au moins un bloquant ; `illisibles` : les traces,
 *   `texte` leur première ligne ; `notes` : les notes de même contenu à la forme (A-224) ; `presque` : vide hors
 *   `tolerant` ; `demandesModifiees` : les demandes `À relire` d'un compte qui compte, modifiées après leur création,
 *   `lisible` vrai quand le corps a la forme de la demande (A-227) ; `ecarts` : les traces `Demande écartée — ` à la
 *   forme, intactes, d'un compte qui compte, `commentaire` l'identifiant qu'elles nomment (A-228) ; `dernier` : le rang
 *   du plus récent commentaire à marque ou presque à la forme, traces d'illisible, notes et traces d'écart exclues, -1
 *   s'il n'y en a pas.
 * @throws {LectureIllisible}  commentaires que `retenir` ne lit pas ; et, hors `tolerant`, toute marque
 *   presque à la forme
 */
export function lireMarques(commentaires, options = {}) {
  const m = { verdicts: [], verdictsModifies: [], distributions: [], demandes: [], plafonds: [], decisions: [], finales: [], arbitrages: [], arbitragesEcartes: [], pannes: [], illisibles: [], notes: [], validations: [], demandesModifiees: [], ecarts: [], marquesEcartees: [], perimetres: [], perimetresAbsents: [], perimetresDepasses: [], tailles: [], suites: [], presque: [], dernier: -1 };
  const { retenus, ecartes } = retenir(commentaires);
  const presque = [];
  // Les verdicts d'un compte qui compte que rien ne rattache : `Tour:` ou `Session:` ne se lit pas.
  const perdus = [];
  for (const { id, rang, motif, corps } of ecartes) {
    const date = commentaires[rang].created_at;
    // Une demande modifiée : écartée, ses lignes ne servent qu'à dire l'écart (A-227).
    if (motif === 'edite' && corps.startsWith('À relire — ')) {
      const d = FORME_DEMANDE.exec(corps);
      m.demandesModifiees.push({ id, rang, date, auteur: d && d[2] !== '—' ? d[2] : null, conducteur: d && d[3] !== '—' ? d[3] : null, lisible: d !== null });
      continue;
    }
    // Une déclaration de périmètre modifiée : illisible, jamais écartée en silence.
    if (motif === 'edite' && corps.startsWith(PREFIXE_PERIMETRE)) {
      presque.push({ id, rang, date, prefixe: PREFIXE_PERIMETRE.trimEnd(), cause: CAUSE_PERIMETRE_MODIFIE });
      m.dernier = Math.max(m.dernier, rang);
      continue;
    }
    const v = motif === 'edite' ? lireVerdict(corps) : null;
    if (v === null) continue;
    if (v.tour !== null && v.session !== null) m.verdictsModifies.push({ id, rang, date, tour: v.tour, session: v.session });
    else perdus.push({ id, rang, date, modifie: true });
  }
  for (const { id, rang, date, corps } of retenus) {
    const place = { id, rang, date };
    const v = lireVerdict(corps);
    if (v !== null) {
      // Un verdict que rien ne rattache (Tour ou Session illisible) est écarté, mais reste un commentaire à marque.
      if (v.tour !== null && v.session !== null) m.verdicts.push({ ...place, ...v });
      else perdus.push({ ...place, modifie: false });
      m.dernier = rang;
      continue;
    }
    if (corps.startsWith(PREFIXE_TRACE)) {
      const texte = corps.split('\n')[0];
      if (texte.startsWith(TEXTE_ILLISIBLE) && texte.length > TEXTE_ILLISIBLE.length) {
        m.illisibles.push({ ...place, texte });
        continue;
      }
    }
    // L'écart d'un arbitrage abîmé : à la forme, il retire cet arbitrage des marques presque à la forme ; sans la forme,
    // ignoré.
    if (corps.startsWith(PREFIXE_MARQUE_ECARTEE)) {
      const e = FORME_MARQUE_ECARTEE.exec(corps);
      if (e !== null) m.marquesEcartees.push({ ...place, commentaire: e[1] });
      continue;
    }
    // La trace d'un écart : à la forme, elle tait le signal ; sans la forme, elle est ignorée, jamais illisible (A-228).
    if (corps.startsWith(PREFIXE_ECART)) {
      const e = FORME_ECART.exec(corps);
      if (e !== null) m.ecarts.push({ ...place, commentaire: e[1] });
      continue;
    }
    // La validation : comme la note, hors du compte des marques (`dernier`) ; presque à la forme, illisible.
    if (corps.startsWith(PREFIXE_VALIDATION)) {
      const v = FORME_VALIDATION.exec(corps);
      if (v !== null && Number.isSafeInteger(Number(v[1]))) m.validations.push({ ...place, tour: Number(v[1]), sommet: v[2], exiges: Number(v[3]) });
      else presque.push({ ...place, prefixe: PREFIXE_VALIDATION.trimEnd() });
      continue;
    }
    const note = FORME_NOTE.exec(corps);
    if (note !== null && Number.isSafeInteger(Number(note[2]))) {
      m.notes.push({ ...place, tete: note[1], tour: Number(note[2]), verdict: note[3], sommet: note[4] });
      continue;
    }
    const trace = TRACES_ILLISIBLES.find((t) => corps.startsWith(t));
    const marque = trace !== undefined ? { prefixe: trace, lire: () => null } : MARQUES.find((q) => corps.startsWith(q.prefixe));
    if (marque === undefined) continue;
    m.dernier = rang;
    const lu = marque.lire(corps);
    if (lu) for (const [liste, valeur] of Object.entries(lu)) m[liste].push({ ...valeur, ...place });
    else presque.push({ ...place, prefixe: marque.prefixe.trimEnd() });
  }
  // Un verdict perdu plus récent que la dernière distribution du dernier tour : illisible, jamais écarté en silence.
  const distribuee = distributionsParTour(m).at(-1)?.[1].at(-1).rang ?? Infinity;
  for (const { id, rang, date, modifie } of perdus) {
    if (rang < distribuee) continue;
    presque.push({ id, rang, date, prefixe: 'verdict', verdict: true });
    if (modifie) m.dernier = Math.max(m.dernier, rang);
  }
  // Un arbitrage abîmé qu'une marque plus récente écarte n'est plus presque à la forme : il ne compte pas. Une déclaration
  // de périmètre abîmée ou modifiée qu'une déclaration à la forme, intacte et plus récente remplace non plus : seule la
  // dernière déclaration compte.
  const derniereDeclaration = m.perimetres.at(-1)?.rang ?? -1;
  const ecarte = (p) =>
    (p.prefixe === 'Arbitrage —' && m.marquesEcartees.some((e) => e.commentaire === String(p.id) && e.rang > p.rang)) ||
    (p.prefixe === PREFIXE_PERIMETRE.trimEnd() && p.rang < derniereDeclaration);
  presque.splice(0, presque.length, ...presque.filter((p) => !ecarte(p)));
  presque.sort((a, b) => a.rang - b.rang);
  if (presque.length > 0 && !options.tolerant) throw new LectureIllisible(causePresque(presque[0]));
  m.presque = presque;
  return m;
}

const causePresque = ({ id, rang, prefixe, verdict = false, cause }) =>
  `commentaire ${id ?? `de rang ${rang}`} : ${cause ?? (verdict ? 'verdict que rien ne rattache à un tour et à une session' : `préfixe « ${prefixe} » sans la forme de sa marque`)}${
    prefixe === 'Arbitrage —' && /^[1-9][0-9]*$/.test(String(id)) ? ` ; remède : réécrire l'arbitrage dans un commentaire neuf, puis relecteur.mjs ecarter <n> ${id} (skill relecteur)` : ''
  }`;
// La valeur d'une table reçue pour une clé venue de l'entrée, jamais une clé héritée.
const propre = (table, cle) => (Object.hasOwn(table, cle) ? table[cle] : undefined);
const CAUSE_DOUBLE = '« double relecture exigée » illisible';
const causeMeme = (sommet) => `« même contenu propre » illisible pour le sommet ${sommet}`;

// Les numéros de tour et, pour chacun, ses distributions : la première du numéro fixe le sommet, une
// distribution du même numéro sur un autre sommet n'entre pas dans le tour.
function distributionsParTour(marques) {
  const parTour = new Map();
  for (const d of marques.distributions) {
    if (!parTour.has(d.tour)) parTour.set(d.tour, []);
    if (parTour.get(d.tour).length === 0 || parTour.get(d.tour)[0].sommet === d.sommet) parTour.get(d.tour).push(d);
  }
  return [...parTour.entries()].sort(([a], [b]) => a - b);
}

/**
 * Les sommets des tours distribués, sans doublon : ceux dont l'appelant calcule « même contenu propre » avec
 * le sommet jugé. Lecture tolérante : une marque presque à la forme ne l'empêche pas, `decider` la dira.
 * @param {import('./verdict.mjs').Commentaire[]} commentaires
 * @returns {string[]}
 * @throws {LectureIllisible}  commentaires que `retenir` ne lit pas
 */
export function sommetsDesTours(commentaires) {
  return [...new Set(distributionsParTour(lireMarques(commentaires, { tolerant: true })).map(([, ds]) => ds[0].sommet))];
}

/**
 * @typedef {object} Tour
 * @property {number} numero
 * @property {string} sommet
 * @property {string[]} sessions                      celles de sa dernière distribution
 * @property {object[]} distributions                 celles du tour, dans l'ordre
 * @property {Record<string, object>} verdicts        par session nommée : son dernier verdict, `verdict` tel que le tour le compte
 * @property {object[]} refus                         les verdicts `refusé` qui comptent contre le tour, sessions remplacées comprises
 * @property {boolean} avant                          un tour d'avant le second avis : une distribution sans ` (double)` porte
 *                                                    ` (complète)` ou nomme deux sessions ou plus (spec second-avis, A-16)
 * @property {Record<string, 1|2>} avis               par session nommée, sessions remplacées comprises : l'avis qu'elle porte
 * @property {string[]} doubles                       les sessions nommées dont l'avis est double, dans l'ordre où le tour les nomme
 * @property {'refuse'|'valide'|'en-cours'|'abandonne'} etat
 * @property {boolean} surLaTete
 * @property {boolean} nonCompte
 * @property {boolean} compte
 *
 * @param {ReturnType<typeof lireMarques>} marques
 * @param {{ tete: string, exiges: number, sensible: boolean, memeContenu?: Record<string, boolean|'illisible'> }} contexte
 * @returns {Tour[]}  par numéro croissant
 */
export function tours(marques, contexte) {
  const { tete, exiges, sensible, memeContenu = {} } = contexte;
  const decision = marques.decisions.at(-1)?.rang ?? -1;
  return distributionsParTour(marques).map(([numero, distributions]) => {
    const sommet = distributions[0].sommet;
    const sessions = distributions.at(-1).sessions;
    // Le tour se clôt à la première distribution d'un tour de numéro supérieur : abandonné reste abandonné.
    const cloture = Math.min(...marques.distributions.filter((d) => d.tour > numero).map((d) => d.rang), Infinity);
    // Le verdict tel que le tour le compte. Un `refusé` lisible compte `refusé`, toujours : un refus ne compte
    // jamais moins qu'un refus. Un autre verdict se lit `incomplet` s'il est illisible, s'il a relu un autre
    // sommet, ou si la PR est sensible sans `/security-review: lancée`.
    const compter = (v) => ({ ...v, verdict: v.verdict !== 'refusé' && (v.illisible || v.sommet !== sommet || (sensible && v.securite !== 'lancée')) ? 'incomplet' : v.verdict });
    // Le dernier verdict d'une session pour ce tour, écrit après la distribution qui l'a nommée la première.
    const dernierVerdict = (session) => {
      const nommee = distributions.find((d) => d.sessions.includes(session)).rang;
      const duTour = (x) => x.tour === numero && x.session === session && x.rang > nommee && x.rang < cloture;
      const v = marques.verdicts.findLast(duTour);
      if (v === undefined) return null;
      const compte = compter(v);
      // Un verdict plus récent de la session, modifié après coup, ne peut qu'aggraver ou laisser (A-118) : le
      // refus d'avant tient ; un `validé` ou un `incomplet` d'avant se lit `incomplet`, sans rien de l'ancien.
      const modifie = marques.verdictsModifies.findLast((x) => duTour(x) && x.rang > v.rang);
      if (modifie === undefined || compte.verdict === 'refusé') return compte;
      return { ...modifie, verdict: 'incomplet', sommet: null, bloquants: null, securite: null, illisible: true, defauts: ['verdict plus récent de la session modifié après sa création'] };
    };
    // L'avis de chaque session nommée (spec second-avis, A-9, A-14, A-16) : 1, celui des sessions de la première
    // distribution du tour ; 2, celui des sessions qu'ajoute une distribution `(complète)` ; une remplaçante prend
    // l'avis de la session qu'elle remplace. L'avis est double quand la première distribution du tour qui nomme la
    // session porte ` (double)`, ou dans un tour d'avant, où tous les avis le sont.
    const avant = distributions.some((d) => !d.double && (d.mention === 'complète' || d.sessions.length >= 2));
    const avis = Object.create(null);
    const doubles = [];
    for (const d of distributions) {
      for (const s of d.sessions) {
        if (avis[s] !== undefined) continue;
        const remplacee = d.mention === 'remplace' && d.cible !== null ? avis[d.cible] : undefined;
        avis[s] = d === distributions[0] ? 1 : remplacee ?? (d.mention === 'complète' ? 2 : 1);
        if (avant || d.double) doubles.push(s);
      }
    }
    const verdicts = Object.create(null);
    for (const s of sessions) {
      const v = dernierVerdict(s);
      if (v !== null) verdicts[s] = v;
    }
    // Tout `refusé` d'une session distribuée pour ce tour compte contre lui, remplacée ou non.
    const refus = [...new Set(distributions.flatMap((d) => d.sessions))].map(dernierVerdict).filter((v) => v !== null && v.verdict === 'refusé');
    const surLaTete = sommet === tete || propre(memeContenu, sommet) === true;
    // Sur une PR qui exige deux relectures, seul compte le `validé` d'un avis double (A-14) ; sur une PR simple, tout `validé` (A-15).
    const valides = sessions.filter((s) => verdicts[s]?.verdict === 'validé' && (exiges < 2 || doubles.includes(s))).length;
    const etat = refus.length > 0 ? 'refuse' : valides >= exiges ? 'valide' : surLaTete ? 'en-cours' : 'abandonne';
    const nonCompte = distributions.some((d) => d.mention === MENTION_ARBITRAGE || d.mention === MENTION_FINALE);
    return { numero, sommet, sessions, distributions, verdicts, refus, avant, avis, doubles, etat, surLaTete, nonCompte, compte: etat === 'refuse' && !nonCompte && distributions[0].rang > decision };
  });
}

// Le tour qui juge la tête : le dernier qui porte sur son contenu. `null` quand aucun n'y porte, ou quand un
// tour plus récent n'a pas de réponse booléenne dans la table : une lecture manquante, personne ne juge.
function tourQuiJuge(lesTours, tete, memeContenu) {
  for (const t of [...lesTours].reverse()) {
    if (t.sommet === tete || propre(memeContenu, t.sommet) === true) return t;
    if (propre(memeContenu, t.sommet) !== false) return null;
  }
  return null;
}

const refuser = (nom, attendu) => {
  throw new TypeError(`${nom} : ${attendu}`);
};
const estObjet = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);

// La forme de ce que les deux calculs partagent : la tête, le nombre exigé, le chemin sensible, la table.
function verifierContexte(e) {
  if (!estObjet(e)) refuser('entrée', 'un objet est attendu');
  if (typeof e.tete !== 'string' || !FORME_SHA.test(e.tete)) refuser('tete', '40 caractères hexadécimaux, en minuscules');
  if (e.exiges !== ILLISIBLE && !(Number.isSafeInteger(e.exiges) && e.exiges >= 1)) refuser('exiges', `un entier, 1 ou plus, ou « ${ILLISIBLE} »`);
  if (typeof e.sensible !== 'boolean') refuser('sensible', 'un booléen');
  if (e.memeContenu !== undefined && !estObjet(e.memeContenu)) refuser('memeContenu', 'une table par sommet');
  if (e.plafond !== undefined && !(Number.isSafeInteger(e.plafond) && e.plafond >= 1)) refuser('plafond', 'un entier, 1 ou plus');
}

// La première cause d'illisible d'un calcul reçu, ou `null`. Une décision de plafond finale sans plafond plus ancien
// qu'elle en est une : elle lèverait des bloquants sans qu'aucun plafond ne l'ait ouverte.
function causeDesCalculs(marques, { tete, exiges, memeContenu = {} }) {
  // Le plafond d'office est à la fois plafond et décision finale, au même rang.
  const orpheline = marques.finales.find((f) => !marques.plafonds.some((p) => p.rang <= f.rang));
  if (orpheline !== undefined) return `commentaire ${orpheline.id ?? `de rang ${orpheline.rang}`} : ${CAUSE_FINALE_SANS_PLAFOND}`;
  if (exiges === ILLISIBLE) return CAUSE_DOUBLE;
  const sommet = distributionsParTour(marques).map(([, ds]) => ds[0].sommet).find((s) => s !== tete && propre(memeContenu, s) === ILLISIBLE);
  return sommet === undefined ? null : causeMeme(sommet);
}

/**
 * La règle 2, pour le Relecteur comme pour le capitaine : le dernier tour qui porte sur le contenu de `tete`,
 * s'il est `valide` ; sinon `null`. `null` aussi quand un tour plus récent n'a pas de réponse booléenne dans
 * `memeContenu`.
 * @param {{ commentaires: import('./verdict.mjs').Commentaire[], tete: string, exiges: number|'illisible', sensible: boolean,
 *           memeContenu?: Record<string, boolean|'illisible'> }} entree
 * @returns {Tour|null}
 * @throws {LectureIllisible}  commentaires illisibles, marque presque à la forme, `exiges` ou « même contenu
 *   propre » illisible : jamais « validé »
 * @throws {TypeError}  toute autre entrée hors de sa forme
 */
export function tourValide(entree) {
  verifierContexte(entree);
  const marques = lireMarques(entree.commentaires);
  const cause = causeDesCalculs(marques, entree);
  if (cause !== null) throw new LectureIllisible(cause);
  const juge = tourQuiJuge(tours(marques, entree), entree.tete, entree.memeContenu ?? {});
  return juge !== null && juge.etat === 'valide' ? juge : null;
}

/**
 * Le nombre de verdicts exigé que le Relecteur a écrit pour le tour qui juge `tete` (une seule source, 9.37.0) : la
 * valeur ` — exigés <n>` de la dernière distribution de ce tour qui la porte (une distribution `(complète)` la relève
 * quand l'exigence monte en cours de tour). Le capitaine la lit au lieu de recalculer « double relecture exigée » avec
 * les scripts qu'il a sous la main, qui peuvent être ceux de la branche de la PR.
 * @param {{ commentaires: import('./verdict.mjs').Commentaire[], tete: string, memeContenu?: Record<string, boolean|'illisible'> }} entree
 * @returns {{ tour: number, exiges: number|null }|null}  `null` quand aucun tour ne juge la tête ; `exiges` à `null`
 *   quand ses distributions sont d'avant la valeur
 * @throws {LectureIllisible}  commentaires illisibles, marque presque à la forme
 */
export function exigesEcrits(entree) {
  const marques = lireMarques(entree.commentaires);
  const memeContenu = entree.memeContenu ?? {};
  const juge = tourQuiJuge(tours(marques, { tete: entree.tete, exiges: 1, sensible: false, memeContenu }), entree.tete, memeContenu);
  if (juge === null) return null;
  return { tour: juge.numero, exiges: derniereExigence(marques, juge) };
}

// La dernière valeur que le Relecteur a écrite pour un tour (P-79) : la plus récente des distributions du tour qui la
// portent et des lignes de validation de ce tour et de son sommet ; `null` sans aucune.
function derniereExigence(marques, t) {
  const ecrites = [...t.distributions.filter((d) => d.exiges !== null), ...marques.validations.filter((v) => v.tour === t.numero && v.sommet === t.sommet)];
  return ecrites.length === 0 ? null : ecrites.reduce((a, b) => (b.rang > a.rang ? b : a)).exiges;
}

const ETATS_DE_SESSION = ['vivante', 'morte', 'plafond', 'couple'];

/**
 * @typedef {object} EtatPR
 * @property {number} numero                          le numéro de la PR
 * @property {string[]} etiquettes                    les noms de ses étiquettes, toutes ; comparés en NFC
 * @property {string} branche                         sa branche de tête
 * @property {import('./verdict.mjs').Commentaire[]} commentaires  TOUS, toutes pages lues, dans l'ordre de création
 * @property {string} tete                            son sommet (40 caractères hexadécimaux, en minuscules)
 * @property {number|'illisible'} exiges              « double relecture exigée » : 1, ou 2 (entier, 1 ou plus)
 * @property {boolean} sensible                       son verdict doit porter `/security-review: lancée` : son diff propre touche
 *                                                    un chemin sensible (`securityReviewExigee` de `revue-exigee.mjs`)
 * @property {Record<string, boolean|'illisible'>} [memeContenu]  une clé par sommet que `sommetsDesTours` rend, sans exception
 * @property {number} maintenant                      l'instant, en millisecondes depuis l'époque (un nombre fini)
 * @property {number} [delaiMs]                       `relecture.delai` en millisecondes ; `DELAI_MS` par défaut
 * @property {Record<string, 'vivante'|'morte'|'plafond'|'couple'>} [sessions]  l'état des sessions, quand il est connu ;
 *   `couple` : la session tourne à un autre modèle ou un autre effort que ceux que la PR demande (A-182) : hors
 *   service comme `morte` ou `plafond`, elle est remplacée, une fois par avis, cause `couple`
 * @property {number} [plafond]                       le nombre de tours comptés qui pose le plafond (règle 1) ; `PLAFOND` sans lui.
 *   Le Relecteur le lit dans `relecture.plafondTours` du contrat de la base, selon le type de la PR : `documentation`
 *   (2 par défaut) quand son diff propre n'exige pas la revue, `code` (3 par défaut) sinon
 * @property {{ documentation: boolean, fichiers: string[], delta?: string[]|'illisible', cause?: string }} [perimetre]
 *   les faits du périmètre, absents d'un appelant d'avant : `documentation`, le diff propre n'exige pas la revue
 *   (`exigeRevue` de revue-exigee.mjs, sur le contrat de la base) ; `fichiers`, le diff propre de la tête ; `delta`,
 *   quand la PR porte une distribution : les fichiers du diff propre de la tête ou de celui du sommet du dernier tour
 *   distribué dont le contenu diffère entre ces deux sommets, ou `'illisible'`, `cause` disant pourquoi
 *
 * @param {EtatPR} etat
 * @returns {object}  un seul geste : la première règle qui s'applique
 * @throws {LectureIllisible}  commentaires que `retenir` ne lit pas
 * @throws {TypeError}  toute autre entrée hors de sa forme
 */
export function decider(etat) {
  verifierContexte(etat);
  const { numero, branche, tete, exiges, maintenant, delaiMs = DELAI_MS, sessions: connues = {} } = etat;
  const memeContenu = etat.memeContenu ?? {};
  if (!(Number.isSafeInteger(numero) && numero >= 1)) refuser('numero', 'un entier, 1 ou plus');
  if (!Array.isArray(etat.etiquettes) || etat.etiquettes.some((e) => typeof e !== 'string')) refuser('etiquettes', 'un tableau de noms');
  if (typeof branche !== 'string' || branche === '') refuser('branche', 'un nom de branche');
  if (typeof maintenant !== 'number' || !Number.isFinite(maintenant)) refuser('maintenant', 'un nombre fini de millisecondes depuis l\'époque');
  if (typeof delaiMs !== 'number' || !Number.isFinite(delaiMs) || delaiMs <= 0) refuser('delaiMs', 'un nombre fini de millisecondes, plus de zéro');
  if (!estObjet(connues) || Object.values(connues).some((s) => !ETATS_DE_SESSION.includes(s))) refuser('sessions', `par session : ${ETATS_DE_SESSION.join(', ')}`);
  verifierPerimetre(etat.perimetre);

  // La file : hors d'elle, les commentaires ne sont pas lus.
  const etiquettes = etat.etiquettes.map((e) => e.normalize('NFC'));
  const porte = (nom) => etiquettes.includes(nom);
  const rien = (regle, raison, plus = {}) => ({ regle, geste: 'rien', raison, ...plus });
  if (!porte('à-relire')) {
    if (!porte('à-fusionner')) return rien(null, 'hors-file');
    if (/^(?:sujet|livraison)\//.test(branche)) return rien(null, 'livraison');
    if (porte('fusion-bloquée')) return rien(null, 'renvoi-du-capitaine');
  }

  const marques = lireMarques(etat.commentaires, { tolerant: true });

  // L'illisible, avant toute règle : ni distribution, ni validation, ni changement d'étiquette.
  const illisible = (cause) => {
    const commentaire = `${TEXTE_ILLISIBLE}${cause}`;
    const signale = marques.illisibles.some((t) => t.rang > marques.dernier && t.texte.startsWith(commentaire) && maintenant - Date.parse(t.date) <= delaiMs);
    if (signale) return rien(null, 'illisible-signale');
    return { regle: null, geste: 'illisible', commentaire, lignes: [{ a: 'architecte', session: null, texte: `PR ${numero} : lecture illisible : ${cause}` }] };
  };
  const cause = marques.presque.length > 0 ? causePresque(marques.presque[0]) : causeDesCalculs(marques, etat);
  if (cause !== null) return illisible(cause);

  // La demande modifiée, avant toute règle : la trace et une ligne à qui l'a écrite, une fois par commentaire (A-228).
  const modifiee = marques.demandesModifiees.at(-1);
  const intacte = marques.demandes.at(-1)?.rang ?? -1;
  if (modifiee !== undefined && modifiee.rang > intacte && /^[1-9][0-9]*$/.test(String(modifiee.id)) && !marques.ecarts.some((e) => e.commentaire === String(modifiee.id))) {
    const texte = `PR ${numero} : demande de relecture écartée (commentaire ${modifiee.id} modifié après sa création) : en écrire une neuve, jamais modifiée`;
    const vers = ['auteur', 'conducteur'].filter((a) => modifiee[a] !== null).map((a) => ({ a, session: modifiee[a], texte }));
    const commentaire = `${PREFIXE_ECART}commentaire ${modifiee.id} modifié après sa création : redemander la relecture d'un commentaire neuf, jamais modifié`;
    return { regle: null, geste: 'signaler', commentaire, lignes: vers.length > 0 ? vers : [{ a: 'architecte', session: null, texte }] };
  }

  const lesTours = tours(marques, etat);
  const dernier = lesTours.at(-1) ?? null;
  const demande = marques.demandes.at(-1) ?? { auteur: null, conducteur: null };
  const ligne = (a, texte) => ({ a, session: a === 'architecte' ? null : demande[a], texte });
  const auxDeux = (texte) => [ligne('auteur', texte), ligne('conducteur', texte)];
  const deux = exiges >= 2;
  const double = deux ? ', double' : '';
  // Chaque geste de session d'une PR qui exige deux relectures demande la mention ` (double)` (A-14).
  const marque = deux ? { double: true } : {};
  const retirer = (poser) => ETIQUETTES.filter((e) => e !== poser && porte(e));
  const etiqueter = (regle, poser, texte) => (porte(poser) && retirer(poser).length === 0 ? rien(regle, 'etiquette-en-place') : { regle, geste: 'etiqueter', poser, retirer: retirer(poser), lignes: auxDeux(texte) });
  // Une session neuve à chaque tour : la règle 6 ouvre un tour sur un sommet neuf, sans `preferees`, et nomme
  // dans `archiver` les sessions du tour clos ; la reprise de la règle 4 (après arbitrage ou décision finale) relit le
  // même sommet, et garde les sessions du tour (`preferees`), comme la relance d'un verdict incomplet ; sur une PR qui exige
  // deux relectures, une session, `preferees` celles dont le refus compte, dans l'ordre de leurs verdicts, et `archiver`
  // celles qui ont validé.
  const distribuer = (regle, mention) => {
    const avant = dernier?.sessions ?? [];
    if (regle === 6) return { regle, geste: 'distribuer', tour: (dernier?.numero ?? 0) + 1, sommet: tete, nombre: 1, preferees: [], archiver: avant, mention, ...marque };
    if (!deux) return { regle, geste: 'distribuer', tour: dernier.numero + 1, sommet: tete, nombre: 1, preferees: avant, archiver: [], mention };
    // La reprise d'une PR double (A-13) : jamais une session remplacée, cible d'une distribution `(remplace <id>)` du tour.
    const remplacees = dernier.distributions.filter((d) => d.mention === 'remplace').map((d) => d.cible);
    const preferees = [...new Set([...dernier.refus].sort((a, b) => a.rang - b.rang).map((v) => v.session))].filter((s) => !remplacees.includes(s));
    const archiver = avant.filter((s) => dernier.verdicts[s]?.verdict === 'validé' && !preferees.includes(s));
    return { regle, geste: 'distribuer', tour: dernier.numero + 1, sommet: tete, nombre: 1, preferees, archiver, mention, ...marque };
  };
  const REFUS = `verdict écrit sur la PR ${numero} : refusé${double}`;
  // La note de même contenu (A-224, A-239 (1)) : le tour qui juge porte sur un autre sommet que la tête, et aucune
  // note ne porte encore cette tête et ce tour. `null` sinon.
  const aNoter = (t, mot) => (t.sommet !== tete && !marques.notes.some((x) => x.tete === tete && x.tour === t.numero) ? { tour: t.numero, sommet: t.sommet, verdict: mot } : null);
  const avecNote = (geste, note) => (note === null || geste.geste !== 'etiqueter' ? geste : { ...geste, note });

  // « Depuis », pour une session d'un tour : sa relance, sinon la distribution qui l'a nommée la première dans ce
  // tour. L'échéance d'une attente (règles 1, 4 et 5) : le plus petit « depuis » des attendues, plus le délai.
  const relanceDans = (t, s) => t.distributions.findLast((d) => d.mention === 'relance' && d.cible === s) ?? null;
  const depuis = (t, s) => Date.parse((relanceDans(t, s) ?? t.distributions.find((d) => d.sessions.includes(s))).date);

  // Règle 1 — le plafond, et là seulement : une décision attendue, ou le plafond d'office sans redemande ; sinon
  // `plafond` tours comptés ou plus (trois sans lui ; deux pour une PR de documentation, que le Relecteur passe).
  const plafond = marques.plafonds.at(-1)?.rang ?? -1;
  if (plafond > (marques.decisions.at(-1)?.rang ?? -1)) return etiqueter(1, 'à-reprendre', `PR ${numero} : décision de plafond attendue`);
  // Le plafond d'office sans demande plus récente : l'auteur corrige et redemande la relecture (spec relecture-bornee, A-10).
  const office = marques.finales.at(-1);
  if (office?.office && office.rang === plafond && !marques.demandes.some((d) => d.rang > office.rang)) return etiqueter(1, 'à-reprendre', `PR ${numero} : régime restreint posé d'office, redemande de relecture attendue`);
  const plafondDeTours = etat.plafond ?? PLAFOND;
  const auPlafond = lesTours.filter((t) => t.compte).length >= plafondDeTours;

  // L'attente d'un tour refusé (A-265 (1), A-269, A-270), en règle 1 s'il est le dernier compté avant le plafond, en règle 4 sinon :
  // le dernier tour porte sur le contenu de la tête, il est refusé, une session de sa dernière distribution n'a pas
  // rendu de verdict, et la PR ne porte pas `à-fusionner` (un refus tardif s'y annonce toujours au passage où il
  // arrive). Le refus ne s'annonce, et le plafond ne tombe, qu'une fois tous ses verdicts rendus, l'échéance passée,
  // ou une attendue `morte` ou `plafond` (`couple` tourne : son verdict compte) ; sans tous les verdicts, la ligne
  // dit qui manque. Le compte des tours n'attend pas : un tour refusé compte dès son premier refus.
  let refus = REFUS;
  if (dernier !== null && dernier.surLaTete && dernier.etat === 'refuse' && !porte('à-fusionner')) {
    const attendues = dernier.sessions.filter((s) => dernier.verdicts[s] === undefined);
    if (attendues.length > 0) {
      const echeance = Math.min(...attendues.map((s) => depuis(dernier, s))) + delaiMs;
      const finie = maintenant > echeance || attendues.some((s) => ['morte', 'plafond'].includes(propre(connues, s)));
      if (!finie) return rien(auPlafond ? 1 : 4, 'attente', { attendues, echeance });
      refus = `${REFUS} (sans le verdict de ${attendues.join(', ')})`;
    }
  }

  if (auPlafond) {
    // Le premier plafond d'une PR : le plafond d'office, au dernier tour compté (spec relecture-bornee, A-8, A-9).
    if (marques.plafonds.length === 0 && marques.decisions.length === 0) {
      const { numero: tour, sommet } = lesTours.filter((t) => t.compte).at(-1);
      const t = `PR ${numero} : plafond au ${auTour(plafondDeTours)} refusé, régime restreint posé d'office`;
      const lignes = [ligne('auteur', `${refus} ; plafond au ${auTour(plafondDeTours)} refusé : régime restreint, seuls la sécurité et les règles hautes bloquent encore`), ligne('conducteur', t), ligne('architecte', t)];
      return { regle: 1, geste: 'plafonner', commentaire: ecrireRestreint({ tour, sommet }), poser: 'à-reprendre', retirer: retirer('à-reprendre'), lignes };
    }
    const texte = `PR ${numero} : plafond atteint au ${auTour(plafondDeTours)} refusé, décision attendue`;
    return { regle: 1, geste: 'plafonner', commentaire: TEXTE_PLAFOND, poser: 'à-reprendre', retirer: retirer('à-reprendre'), lignes: [ligne('auteur', refus), ligne('conducteur', texte), ligne('architecte', texte)] };
  }

  // Règle 2 — le dernier tour qui porte sur le contenu de la tête est validé.
  const juge = tourQuiJuge(lesTours, tete, memeContenu);
  if (juge?.etat === 'valide') {
    const note = aNoter(juge, 'validé');
    // La ligne de validation (P-79) : le Relecteur valide avec un nombre exigé autre que le dernier que le tour porte
    // (le contrat de la base a changé en cours de tour) ; il l'écrit, et le capitaine lit la plus récente. Un tour sans
    // aucune valeur écrite (d'avant 9.37.0) n'en reçoit pas : le capitaine le juge par le calcul de la base.
    const ecrite = derniereExigence(marques, juge);
    const validation = Number.isSafeInteger(exiges) && ecrite !== null && ecrite !== exiges ? { validation: { tour: juge.numero, sommet: juge.sommet, exiges } } : {};
    const geste = etiqueter(2, 'à-fusionner', `verdict écrit sur la PR ${numero} : validé${double}`);
    // L'étiquette déjà en place : la note ou la validation seules, aucune étiquette, aucune ligne (`noter`, règle 2 seulement).
    if ((note !== null || validation.validation) && geste.geste === 'rien') return { regle: 2, geste: 'noter', ...(note === null ? {} : { note }), ...validation, lignes: [] };
    return geste.geste === 'etiqueter' ? { ...avecNote(geste, note), ...validation } : avecNote(geste, note);
  }

  const surLaTete = dernier !== null && dernier.surLaTete;

  // Règle 3 — `à-fusionner` sans tour validé pour le contenu de la tête : par cause. Sur un tour refusé, elle
  // ne rend rien : la suite est celle de la règle 4.
  if (porte('à-fusionner')) {
    if (!surLaTete) return etiqueter(3, 'à-reprendre', `PR ${numero} : le contenu a changé depuis le verdict : redemander la relecture`);
    if (dernier.etat === 'en-cours') {
      // Sur une PR qui exige deux relectures, toutes les sessions nommées par le tour, sessions remplacées comprises (A-11).
      const lues = deux ? Object.keys(dernier.avis) : dernier.sessions;
      const jamaisValide = !marques.verdicts.some((v) => v.tour === dernier.numero && lues.includes(v.session) && v.verdict === 'validé' && v.sommet === dernier.sommet);
      const incomplet = Object.values(dernier.verdicts).some((v) => v.verdict === 'incomplet');
      // Un tour validé avant que la PR exige deux relectures n'a aucun avis double ; sinon, c'est le second avis qui manque.
      const passee = !deux || dernier.doubles.length === 0;
      const fait = jamaisValide ? 'étiquette `à-fusionner` posée sans relecture validée' : incomplet || !passee ? 'relecture incomplète' : 'une seconde relecture est exigée : règle passée à haute';
      return etiqueter(3, 'à-relire', `PR ${numero} : ${fait}`);
    }
  }

  // Règle 4 — le dernier tour porte sur le contenu de la tête et il est refusé : la reprise non comptée quand
  // chaque refus a un bloquant écarté plus récent que lui, ou quand une décision de plafond finale est plus récente
  // que chaque refus (même fraîcheur qu'un arbitrage), et que la PR ne porte plus `à-fusionner`. L'une et l'autre
  // après l'attente du tour (plus haut) : un arbitrage ou une décision écrits avant le dernier verdict ne lancent rien.
  if (surLaTete && dernier.etat === 'refuse') {
    const ecartes = dernier.refus.every((r) => marques.arbitragesEcartes.some((a) => a.rang > r.rang));
    const finale = dernier.refus.every((r) => marques.finales.some((f) => f.rang > r.rang));
    if (!porte('à-fusionner') && (ecartes || finale)) return distribuer(4, finale ? MENTION_FINALE : MENTION_ARBITRAGE);
    return avecNote(etiqueter(4, 'à-reprendre', refus), aNoter(dernier, 'refusé'));
  }

  // Règle 5 — le dernier tour porte sur le contenu de la tête et il est en cours. Sur une PR qui exige deux relectures : l'avis qui n'est pas double remplacé, puis le second avis (`completer`) quand chaque session a validé, puis la relance et le remplacement, une fois par avis.
  if (surLaTete && dernier.etat === 'en-cours') {
    const { numero: tour, sommet, sessions, distributions, verdicts, avis, doubles } = dernier;
    const geste = (nom, plus) => ({ regle: 5, geste: nom, tour, sommet, sessions, ...plus });
    // Le remplacement se compte une fois par avis (A-9) : l'avis d'une session est libre tant qu'aucune distribution
    // `(remplace <id>)` du tour ne vise une session de cet avis. Un arbitrage posé après une `Relecture en panne` de ce
    // tour rouvre la distribution (défaut relevé en exploitation : deux PR restées sans session de relecture après
    // l'arbitrage de leur panne) : seuls comptent les remplacements écrits après lui.
    const debutDuTour = distributions[0].rang;
    const panneDuTour = marques.pannes.filter((p) => p.rang > debutDuTour).at(-1);
    const reouverture = panneDuTour === undefined ? undefined : marques.arbitrages.filter((a) => a.rang > panneDuTour.rang).at(-1);
    const depuisReouverture = reouverture?.rang ?? -1;
    const remplaces = new Set(distributions.filter((d) => d.mention === 'remplace' && d.rang > depuisReouverture).map((d) => avis[d.cible]));
    const libre = (s) => !remplaces.has(avis[s]);
    const texte = `PR ${numero} : relecture en panne`;
    const enPanneDefinitive = () =>
      marques.pannes.some((p) => p.rang > Math.max(distributions.at(-1).rang, depuisReouverture))
        ? rien(5, 'panne-signalee')
        : geste('panne', { commentaire: TEXTE_PANNE, lignes: [ligne('architecte', texte), ligne('auteur', texte), ...(demande.conducteur === null ? [] : [ligne('conducteur', texte)])] });
    // Un `validé` ou un `incomplet` d'un avis qui n'est pas double ne compte pas : la session est remplacée (A-14).
    const sansDouble = deux ? sessions.filter((s) => !doubles.includes(s) && ['validé', 'incomplet'].includes(verdicts[s]?.verdict)) : [];
    if (sansDouble.length > 0) {
      const aRemplacer = sansDouble.find(libre);
      return aRemplacer === undefined ? enPanneDefinitive() : geste('remplacer', { session: aRemplacer, cause: 'double', ...marque });
    }
    // Le second avis (A-4) : quand chaque session de la dernière distribution a validé au sommet du tour, avec un avis double.
    if (sessions.length < exiges && sessions.every((s) => verdicts[s]?.verdict === 'validé' && doubles.includes(s))) return geste('completer', { manque: exiges - sessions.length, ...marque });
    // Un avis validé n'est jamais remplacé, même au mauvais couple : sa session n'est pas attendue.
    const attendues = sessions.filter((s) => verdicts[s]?.verdict !== 'validé');
    const relance = (s) => relanceDans(dernier, s);
    // Hors service : morte, au plafond de contexte, ou à un autre couple que celui de la PR (A-182, point 2).
    const horsService = (s) => ['morte', 'plafond', 'couple'].includes(propre(connues, s));
    const aRelancer = attendues.find((s) => verdicts[s] !== undefined && relance(s) === null && !horsService(s));
    if (aRelancer !== undefined) return geste('reecrire', { session: aRelancer, ...marque });
    const panne = (s) => {
      if (horsService(s)) return propre(connues, s);
      if (verdicts[s] !== undefined && verdicts[s].rang > relance(s).rang) return 'incomplet-deux-fois';
      return maintenant - depuis(dernier, s) > delaiMs ? 'muette' : null;
    };
    const enPanne = attendues.filter((s) => panne(s) !== null);
    if (enPanne.length === 0) return rien(5, 'attente', { attendues, echeance: Math.min(...attendues.map((s) => depuis(dernier, s))) + delaiMs });
    // La première attendue en panne dont l'avis n'a pas eu son remplacement ; la panne quand aucune n'en a plus.
    const aRemplacer = enPanne.find(libre);
    if (aRemplacer !== undefined) return geste('remplacer', { session: aRemplacer, cause: panne(aRemplacer), ...marque });
    return enPanneDefinitive();
  }

  // L'attente du tour précédent (décision de l'architecte du 2026-12-08, P-79) : la tête a changé pendant un tour qui
  // attend encore un verdict (une session de sa dernière distribution sans verdict, échéance non passée, aucune
  // attendue `morte` ou `plafond`). Aucun tour neuf ne part : le tour en cours s'achève, par son verdict ou son délai,
  // puis le tour neuf part sur la tête du moment. Cas vécu : un push pendant un tour en lançait un autre aussitôt, et
  // une PR de documentation a enchaîné plus de dix tours en une journée.
  // `tours` lit « abandonné » un tour qui ne porte plus sur la tête, ni refusé ni validé : c'est justement ce tour qu'on
  // attend. Un tour déjà refusé a son issue (le refus) : le tour neuf part sans attendre ses autres verdicts.
  if (dernier !== null && !dernier.surLaTete && dernier.etat === 'abandonne') {
    const attendues = dernier.sessions.filter((s) => dernier.verdicts[s] === undefined);
    if (attendues.length > 0) {
      const echeance = Math.min(...attendues.map((s) => depuis(dernier, s))) + delaiMs;
      const finie = maintenant > echeance || attendues.some((s) => ['morte', 'plafond'].includes(propre(connues, s)));
      if (!finie) return rien(6, 'attente-du-tour-precedent', { attendues, echeance });
    }
  }

  // Règle 6 — la tête n'a pas de tour : un tour neuf, sauf si le périmètre d'une PR de documentation le refuse.
  return perimetre({ etat, marques, lesTours, illisible, etiqueter, retirer, auxDeux, distribuer: () => distribuer(6, null) });
}

/**
 * Le commentaire `Taille dépassée — <k> fichiers, plafond <n>`, puis le découpage proposé : une PR par groupe, un groupe
 * par fichier de règle (avec les specs et les tickets dont la ligne `Règles:` la cite), le reste en un groupe à part.
 * @param {{ groupe: string, fichiers: string[] }[]} decoupage
 */
export function ecrireTaille(fichiers, plafond, decoupage) {
  const lignes = decoupage.map((g) => `- ${g.groupe} : ${g.fichiers.join(', ')}`);
  return [`${PREFIXE_TAILLE}${fichiers} fichiers, plafond ${plafond}`, ...(lignes.length > 0 ? ['', 'Découpage proposé, une PR par groupe :', ...lignes] : [])].join('\n');
}

// La forme de la clé `perimetre`, quand l'appelant la donne.
function verifierPerimetre(p) {
  if (p === undefined) return;
  if (p.taille !== undefined && p.taille !== null && !(Number.isSafeInteger(p.taille) && p.taille >= 1)) refuser('perimetre.taille', 'un entier, 1 ou plus, ou null');
  if (p.decoupage !== undefined && (!Array.isArray(p.decoupage) || p.decoupage.some((g) => typeof g?.groupe !== 'string' || !Array.isArray(g.fichiers)))) refuser('perimetre.decoupage', '[{ groupe, fichiers }]');
  const liste = (x) => Array.isArray(x) && x.every((f) => typeof f === 'string');
  if (!estObjet(p) || typeof p.documentation !== 'boolean' || !liste(p.fichiers)) refuser('perimetre', '{ documentation: booléen, fichiers: chemins, delta?: chemins ou « illisible », cause? }');
  if (p.delta !== undefined && p.delta !== ILLISIBLE && !liste(p.delta)) refuser('perimetre.delta', `des chemins, ou « ${ILLISIBLE} »`);
  if (p.delta === ILLISIBLE && typeof p.cause !== 'string') refuser('perimetre.cause', 'la cause d\'un delta illisible');
}

// Le contrôle du périmètre (spec « périmètre figé », règles 1 et 2, A-2, A-9, A-10) : là où la règle 6 distribuerait.
// Il ne joue que sur une PR de documentation au diff propre non vide, quand la PR ne porte aucune distribution ou
// qu'une déclaration est plus ancienne que la première (une PR déjà distribuée sans déclaration finit sans). La
// déclaration retenue est la dernière (décision du produit du 2026-12-08) : une déclaration neuve remplace les
// précédentes, et la session de relecture relit alors le diff entier (« périmètre déclaré depuis le tour précédent »).
function perimetre({ etat, marques, lesTours, illisible, etiqueter, retirer, auxDeux, distribuer }) {
  const p = etat.perimetre;
  if (p === undefined || !p.documentation || p.fichiers.length === 0) return distribuer();
  // La taille d'abord (`relecture.tailleDocumentation`, P-79) : au-delà du plafond, aucun tour, et le découpage proposé.
  // Rejoué : la marque plus récente que la dernière demande, le geste ne fait que tenir l'étiquette.
  if (p.taille !== undefined && p.taille !== null && p.fichiers.length > p.taille) {
    const texte = `PR ${etat.numero} : taille dépassée : ${p.fichiers.length} fichiers, plafond ${p.taille} : découper la PR, puis redemander la relecture`;
    const derniere = marques.tailles.at(-1);
    if (derniere !== undefined && derniere.rang > (marques.demandes.at(-1)?.rang ?? -1)) return etiqueter(6, 'à-reprendre', texte);
    return { regle: 6, geste: 'perimetre', commentaire: ecrireTaille(p.fichiers.length, p.taille, p.decoupage ?? []), poser: 'à-reprendre', retirer: retirer('à-reprendre'), lignes: auxDeux(texte) };
  }
  const declaration = marques.perimetres.at(-1);
  const premiere = marques.distributions[0];
  if (premiere !== undefined && !marques.perimetres.some((x) => x.rang < premiere.rang)) return distribuer();
  const n = etat.numero;
  const texteAbsent = `PR ${n} : périmètre absent : écrire le commentaire \`Périmètre — …\`, puis redemander la relecture`;
  const texteDepasse = (fichiers) => `PR ${n} : périmètre dépassé : ${fichiers.join(', ')}`;
  // Rejoué : la marque de refus plus récente que la dernière demande, le geste ne fait que tenir l'étiquette.
  const refus = [...marques.perimetresAbsents, ...marques.perimetresDepasses].sort((a, b) => a.rang - b.rang).at(-1);
  if (refus !== undefined && refus.rang > (marques.demandes.at(-1)?.rang ?? -1)) return etiqueter(6, 'à-reprendre', refus.fichiers === undefined ? texteAbsent : texteDepasse(refus.fichiers));
  const refuser = (commentaire, texte) => ({ regle: 6, geste: 'perimetre', commentaire, poser: 'à-reprendre', retirer: retirer('à-reprendre'), lignes: auxDeux(texte) });
  if (declaration === undefined) return refuser(TEXTE_PERIMETRE_ABSENT, texteAbsent);
  const declares = declaration.fichiers.map(cle);
  const couvert = (f) => declares.some((d) => (d.endsWith('/') ? cle(f).startsWith(d) : cle(f) === d));
  let aControler = p.fichiers;
  let admis = couvert;
  if (premiere !== undefined) {
    if (p.delta === undefined || p.delta === ILLISIBLE) return illisible(`delta du périmètre : ${p.delta === undefined ? 'non calculé' : p.cause}`);
    // Les fichiers que nomment les bloquants et les écartés « faux » des refus du dernier tour refusé.
    const lus = (lesTours.filter((t) => t.etat === 'refuse').at(-1)?.refus ?? []).map((v) => fichiersNommes(corpsLu(etat.commentaires[v.rang].body)));
    // Un verdict dont la machine ne lit pas une ligne : la chaîne ne refuse jamais sur ce qu'elle ne lit pas.
    if (lus.some((x) => x.illisibles > 0)) return { ...distribuer(), perimetre: VERDICT_ILLISIBLE };
    const nommes = new Set(lus.flatMap((x) => [...x.bloquants, ...x.faux]).map(cle));
    admis = (f) => couvert(f) || nommes.has(cle(f));
    aControler = p.delta;
  }
  const hors = [...new Set(aControler.filter((f) => !admis(f)))].sort();
  return hors.length === 0 ? distribuer() : refuser(`${PREFIXE_DEPASSE}${hors.join(', ')}`, texteDepasse(hors));
}
