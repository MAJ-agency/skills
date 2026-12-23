/**
 * Règles pures du gate `tickets` : lues par `tickets.mjs`, testées par `tickets.test.mjs`.
 * Aucune lecture de fichier ici : on reçoit le texte d'un ticket.
 *
 * Vocabulaire de `Status:` : `docs/agents/triage-labels.md`. Format « prêt pour agent » :
 * `docs/agents/chaine-de-production.md` § 3. Tout changement passe d'abord par ces fichiers.
 */
import { nomsDeSujets } from '../docs/ligne-sujet.mjs';
import { DOSSIER as DOSSIER_COUTS, INDEX as INDEX_COUTS, NON_RELEVE, cellules as cellulesDe, contexteEnTokens, ligneCouts, porteDesCouts, sujetsDuTexte } from '../docs/couts-regles.mjs';
import { TICKET, identifiantDeLaSpec, identifiantDuTicket, estArchive, lireIdentifiant, litteral, dossierDuContexte, REGLE } from '../docs/identifiants.mjs';

export { identifiantDuTicket as identifiant, estArchive, contexteEnTokens };

/** Ligne d'en-tête, sous ses trois formes : `X:`, `**X:**`, `- X:`. */
const enTete = (nom) => new RegExp(`^(?:- )?\\**${nom}\\**\\s*:\\**\\s*(.*)$`, 'i');

const STATUS = enTete('Status');
const BLOCKED_BY = enTete('Blocked by');
const TYPE = enTete('Type');
const REGLES = enTete('Règles');

/** Vocabulaire fermé de `Type:` (docs/agents/issue-tracker.md). */
export const TYPES = ['task', 'défaut', 'grilling', 'research'];
// Un commentaire de gabarit (`Type: task # task | défaut | …`) peut suivre la valeur.
const TYPE_VALIDE = new RegExp(`^(${TYPES.join('|')})(?:\\s+#.*)?$`);
export const typeValide = (valeur) => TYPE_VALIDE.test(valeur);
export const typeDe = (valeur) => TYPE_VALIDE.exec(valeur)?.[1] ?? null;

/** Les lignes d'en-tête : celles d'avant la première section `## `. Le corps n'est pas lu comme en-tête. */
function tete(lignes) {
  const fin = lignes.findIndex((l) => /^## /.test(l));
  return fin === -1 ? lignes : lignes.slice(0, fin);
}

/**
 * Les identifiants d'une ligne `Règles:`, séparés par des virgules ou des espaces, entre accents
 * graves ou non ; rien d'autre sur la ligne. Rend `{ cites, malformes }` : `malformes` sont les
 * morceaux qui ne sont pas un identifiant de règle (`LIC-3`, `SPEC_ALL_SOC-1`, `voir`).
 */
const REGLE_SEULE = new RegExp(`^${REGLE}$`);

export function reglesCitees(valeur) {
  const cites = [];
  const malformes = [];
  for (const morceau of valeur.split(/[\s,]+/).filter(Boolean)) {
    const nu = /^`([^`]+)`$/.exec(morceau)?.[1] ?? morceau;
    if (REGLE_SEULE.test(nu)) cites.push(nu);
    else malformes.push(morceau);
  }
  return { cites: [...new Set(cites)], malformes };
}

/** Ligne de tableau markdown → cellules, `\|` compris dans une cellule. */
function cellules(ligne) {
  const t = ligne.trim().replace(/^\|/, '').replace(/(?<!\\)\|$/, '');
  return t.split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, '|'));
}

/** Fichier de test : `*.test.*`, `*.spec.*`, `*.e2e-spec.*`, `*.e2e.*` de code (une spec `*.spec.md` n'en est pas un). */
export const FICHIER_DE_TEST = /\.(?:test|spec|e2e-spec|e2e)\.[cm]?[jt]sx?$/;

/**
 * Ce qu'une cellule cite, dans l'ordre : un `fichier` entre accents graves, un titre entre « et » (rogné)
 * ou entre guillemets droits. Un « placé après le dernier » ne peut ouvrir aucun titre, mais `[^»]+` le
 * rescannerait jusqu'à la fin à chaque départ (quadratique sur une suite de «) : on les neutralise pour
 * la recherche, sans changer une position, et le texte rendu vient de la cellule d'origine.
 */
export function elementsCites(cellule) {
  const dernier = cellule.lastIndexOf('»');
  const cherche = cellule.slice(0, dernier + 1) + cellule.slice(dernier + 1).replaceAll('«', '‹');
  return [...cherche.matchAll(/`([^`]+)`|«([^»]+)»|"([^"]+)"/g)].map((m) => {
    const brut = cellule.slice(m.index + 1, m.index + m[0].length - 1);
    return { fichier: m[1] !== undefined, texte: m[2] === undefined ? brut : brut.trim() };
  });
}

/**
 * Tests nommés par la colonne « Preuve » de `## Surfaces` : un fichier de test entre accents graves,
 * suivi de ses titres entre « » ou "" : `a.test.ts` « refuse X », « refuse Y ». Un autre texte entre
 * accents graves (un chemin de code cité à côté) n'est pas un titre.
 * Rend `{ tests: [{ fichier, titre }], ecarts }` ; `ecarts` dit ce qui empêche de lire la preuve.
 */
export function testsNommes(lignes) {
  const corps = sections(lignes).get('Surfaces');
  if (!corps) return { tests: [], ecarts: ['section `## Surfaces` absente'] };
  const table = corps.filter((l) => l.trim().startsWith('|'));
  const colonne = table.length > 0 ? cellules(table[0]).findIndex((c) => /^preuves?$/i.test(c)) : -1;
  if (colonne === -1) return { tests: [], ecarts: ['`## Surfaces` sans tableau à colonne « Preuve »'] };
  const tests = [];
  const ecarts = [];
  for (const ligne of table.slice(1)) {
    const cellule = cellules(ligne)[colonne] ?? '';
    if (/^:?-+:?$/.test(cellule)) continue;
    let fichier = null;
    let titres = 0;
    for (const e of elementsCites(cellule)) {
      if (e.fichier && FICHIER_DE_TEST.test(e.texte)) {
        if (fichier && titres === 0) ecarts.push(`la preuve nomme \`${fichier}\` sans titre de test`);
        fichier = e.texte;
        titres = 0;
      } else if (fichier && !e.fichier) {
        tests.push({ fichier, titre: e.texte });
        titres++;
      }
    }
    if (fichier && titres === 0) ecarts.push(`la preuve nomme \`${fichier}\` sans titre de test`);
  }
  if (tests.length === 0 && ecarts.length === 0) ecarts.push('aucun test nommé dans la colonne « Preuve » de `## Surfaces` (`fichier.test.ts` « titre »)');
  return { tests, ecarts };
}

// Appel de test ou de bloc : `it(`, `test.skip(`, `xit(`, `describe.each(t)(`, `it.skip.each([…])(`.
const APPEL = /\b(x?it|x?test|x?describe|fit|fdescribe|suite)((?:\.\w+)*)(?:\([^()]*\))?\s*\(/;
const desactive = (ligne) => {
  const m = APPEL.exec(ligne);
  if (!m) return false;
  // node:test : `test('x', { skip: true }, …)`, `{ todo: … }`.
  return m[1].startsWith('x') || /\.(skip|todo)\b/.test(m[2]) || optionDesactivee(ligne.slice(m.index));
};
/**
 * `{ skip: … }` ou `{ todo: … }` : un `skip` ou `todo` suivi de `:`, juste après un `{` ou une `,` d'un
 * objet encore ouvert (aucun `}` depuis son `{`). Un seul passage sur la ligne : l'expression
 * régulière qui disait la même chose (`\{\s*(?:[^}]*,\s*)?(?:skip|todo)\s*:`) est quadratique.
 */
export function optionDesactivee(texte) {
  let ouvert = false;
  let precedent = '';
  for (const [jeton] of texte.matchAll(/(?:skip|todo)\s*:|\S/g)) {
    if (jeton.length > 1) {
      if (ouvert && (precedent === '{' || precedent === ',')) return true;
      precedent = ':';
      continue;
    }
    if (jeton === '{') ouvert = true;
    else if (jeton === '}') ouvert = false;
    precedent = jeton;
  }
  return false;
}
const indentation = (l) => /^\s*/.exec(l)[0].replace(/\t/g, '  ').length;

/**
 * État d'un test dans le texte d'un fichier : `'actif'`, `'désactivé'` ou `'absent'`. Le titre est
 * cherché littéralement comme chaîne entière (`'titre'`, `"titre"`, `` `titre` ``) en premier argument
 * d'un appel `it`/`test`/`describe` ; il est désactivé si cet appel ou un bloc qui l'englobe porte
 * `.skip`, `.todo`, un `x` (`xit`, `xdescribe`) ou l'option `{ skip }` / `{ todo }` de node:test.
 *
 * Limite assumée : analyse ligne à ligne, sans parseur. L'appel et son titre tiennent sur une ligne ;
 * les blocs englobants se lisent par l'indentation (en remontant, chaque ligne moins indentée que la
 * précédente retenue ouvre un bloc qui englobe le test) : un fichier formaté (Prettier) suffit, un
 * fichier à indentation fantaisiste peut tromper la détection. Une ligne commentée n'est pas un test.
 * Plusieurs occurrences du titre : un seul `'actif'` suffit.
 */
export function etatDuTest(texte, titre) {
  const lignes = texte.split('\n');
  const t = litteral(titre);
  const motif = new RegExp(`${APPEL.source}\\s*(?:'${t}'|"${t}"|\`${t}\`)`);
  let etat = 'absent';
  for (let i = 0; i < lignes.length; i++) {
    if (/^\s*(?:\/\/|\/?\*)/.test(lignes[i]) || !motif.test(lignes[i])) continue;
    let coupe = desactive(lignes[i]);
    let niveau = indentation(lignes[i]);
    for (let j = i - 1; j >= 0 && niveau > 0 && !coupe; j--) {
      if (lignes[j].trim() === '' || indentation(lignes[j]) >= niveau) continue;
      niveau = indentation(lignes[j]);
      coupe = desactive(lignes[j]);
    }
    if (!coupe) return 'actif';
    etat = 'désactivé';
  }
  return etat;
}
const SUJET = /^Sujet\s*:\s*(.*)$/;
const MODELE = /^Modèle\s*:\s*(.*)$/;
const CHAUDS = /^Fichiers chauds\s*:\s*(.*)$/;
const LABEL = /^Label\s*:\s*(.*)$/;
// `Sensibles:` et `Relecture:` se lisent sous toutes les formes que lit le calcul « double relecture exigée » du
// skill `fusionner` (`A-113`) : `X:`, `**X:**`, `- X:`, `* X:`, sans égard à la casse. Une ligne qu'il lit, le gate la juge.
const ligneDEnTete = (nom) => new RegExp(`^(?:[-*][ \\t]+)?\\**${nom}\\**\\s*:\\**\\s*(.*)$`, 'i');
const SENSIBLES = ligneDEnTete('Sensibles');
const RELECTURE = ligneDEnTete('Relecture');
// `Règles:` dans l'en-tête, lue comme `Sensibles:` (puce étoile comprise, A-165), comme le calcul « double relecture exigée ».
const REGLES_EN_TETE = ligneDEnTete('Règles');
// `Prouve:` (K3 de la preuve suffisante) : les règles qu'un ticket prouve sans les réaliser, lue comme `Règles:`.
const PROUVE_EN_TETE = ligneDEnTete('Prouve');

export const VOCABULAIRE = ['needs-triage', 'needs-info', 'ready-for-agent', 'ready-for-human', 'wontfix', 'en cours — <branche>', 'Fait — PR #<n>'];

export const SECTIONS_PRET = ['Où', 'Décisions', 'Surfaces', 'Vérification'];

/**
 * Identifiants de spec portés par plus d'une spec `*.spec.md`, ou par des tickets `*.NN.issue.md`
 * de noms différents. Reçoit des chemins `docs/**` suivis par git ; les cartes `*.map.md` et
 * analyses `*.analyse.md` peuvent porter un autre nom que leur spec. Rend `[{ id, fichiers }]`.
 */
export function identifiantsEnDouble(chemins) {
  const parId = new Map();
  for (const chemin of chemins) {
    const nom = chemin.split('/').pop();
    const spec = identifiantDeLaSpec(nom);
    const ticket = identifiantDuTicket(nom);
    const id = spec ?? ticket?.replace(/\.\d{2}$/, '');
    if (!id) continue;
    // Un ticket se range sous son nom de spec : plusieurs tickets d'une même spec sont normaux.
    const cle = spec ? nom : nom.replace(/\.\d{2}\.issue\.md$/, '.spec.md');
    const noms = parId.get(id) ?? new Map();
    noms.set(cle, [...(noms.get(cle) ?? []), chemin]);
    parId.set(id, noms);
  }
  return [...parId]
    .filter(([, noms]) => noms.size > 1)
    .map(([id, noms]) => ({ id, fichiers: [...noms.values()].flat().sort() }))
    .sort((a, b) => a.id.localeCompare(b.id));
}

function chercher(lignes, motif) {
  for (let i = 0; i < lignes.length; i++) {
    // Une fin de ligne CRLF laisse un `\r` que `.` ne prend pas : sans ce retrait, la ligne serait absente.
    const m = motif.exec(lignes[i].replace(/\r$/, ''));
    if (m) return { valeur: m[1].trim(), ligne: i + 1 };
  }
  return null;
}

export function statusValide(valeur) {
  return (
    /^(needs-triage|needs-info|ready-for-agent|ready-for-human|wontfix)(\s+—\s+\S.*)?$/.test(valeur) ||
    /^en cours — \S+/.test(valeur) ||
    /^Fait — PR #\d+/.test(valeur)
  );
}

/**
 * Tickets cités par une ligne `Blocked by:`. Un identifiant complet (`SPEC_ALL_SOC-1.01`) partout dans la
 * ligne ; un numéro court (`01`, `.03`) seulement en liste de tête (`01, 03 (raison)`), relatif à la
 * spec du ticket. Le texte libre qui suit n'est pas lu.
 */
export function ticketsCites(valeur, idDuTicket) {
  const cites = new Set(valeur.match(new RegExp(`\\b${TICKET}\\b`, 'g')) ?? []);
  const tete = /^\.?\d{2}(?:\s*,\s*\.?\d{2})*(?![\w.])/.exec(valeur);
  if (tete && idDuTicket) {
    const spec = idDuTicket.replace(/\.\d{2}$/, '');
    for (const n of tete[0].split(',')) cites.add(`${spec}.${n.trim().replace(/^\./, '')}`);
  }
  return [...cites];
}

/** Corps de chaque section `## Titre` (jusqu'à la suivante), sans les lignes vides. */
function sections(lignes) {
  const corps = new Map();
  let courante = null;
  for (const l of lignes) {
    const m = /^## (.+?)\s*$/.exec(l);
    if (m) {
      courante = m[1];
      corps.set(courante, []);
    } else if (courante && l.trim() !== '') corps.get(courante).push(l);
  }
  return corps;
}

// Ce moteur a une copie dans `revue-adversariale/scripts/chemins-sensibles.mjs`, gardée d'accord par son banc de parité.
/**
 * Motif de chemin (`**` = tout, y compris zéro dossier avant `/` ; `*` = un segment) → expression
 * régulière. `scripts/agent/regles.mjs` n'expose qu'un moteur à `*` seul : il ne lit pas les `**` de
 * `cheminsSensibles`, d'où ce moteur-ci.
 */
function regexDuMotif(motif) {
  // Un motif qui finit par `/` désigne un dossier : tout ce qu'il contient (`src/auth/` = `src/auth/**`).
  const complet = motif.endsWith('/') ? `${motif}**` : motif;
  // Un seul passage : `**/` → dossiers facultatifs, `**` → tout, `*` → un segment.
  const re = complet.replace(/\*\*\/|\*\*|\*|[.+?^${}()|[\]\\]/g, (m) => {
    if (m === '**/') return '(?:.*/)?';
    if (m === '**') return '.*';
    if (m === '*') return '[^/]*';
    return `\\${m}`;
  });
  return new RegExp(`^${re}$`, 's');
}

/**
 * `cheminsSensibles` du contrat `.claude/chaine.json`. `texte` null : pas de contrat (projet sans
 * chaîne), aucun chemin sensible. Un contrat présent mais illisible ou mal formé lève : un gate de
 * sécurité échoue fermé, il ne cesse pas d'exiger.
 */
export function lireCheminsSensibles(texte) {
  if (texte === null) return [];
  let contrat;
  try {
    contrat = JSON.parse(texte);
  } catch (e) {
    throw new Error(`.claude/chaine.json illisible : ${e.message}`);
  }
  const liste = contrat?.cheminsSensibles ?? [];
  if (!Array.isArray(liste) || liste.some((m) => typeof m !== 'string'))
    throw new Error('.claude/chaine.json : `cheminsSensibles` doit être une liste de motifs');
  return liste;
}

/** Valeurs par défaut des plafonds (A-9 ; P-3, amendée le 2026-11-14) : les mêmes que dit `chantier/SKILL.md` § 6. */
const PLAFONDS_PAR_DEFAUT = { contexteFille: 400000, contextePilote: 400000, renvoisParPR: 3 };

/** Clés d'avant, qu'un contrat déjà posé peut encore porter : acceptées telles quelles, et ignorées. */
const PLAFONDS_ABANDONNES = new Set(['coutFille']);

/**
 * `plafonds` du contrat `.claude/chaine.json`. `texte` null : pas de contrat, aucun plafond contrôlé
 * (`null`). Contrat sans la clé : les valeurs par défaut. Clé mal formée, comme un contrat illisible :
 * lève (le gate échoue fermé). `coutFille`, le seuil de coût d'une fille abandonné le 2026-11-14, est
 * ignoré quelle que soit sa valeur : seul le contexte se juge.
 */
export function lirePlafonds(texte) {
  if (texte === null) return null;
  let contrat;
  try {
    contrat = JSON.parse(texte);
  } catch (e) {
    throw new Error(`.claude/chaine.json illisible : ${e.message}`);
  }
  const p = contrat?.plafonds;
  if (p === undefined) return { ...PLAFONDS_PAR_DEFAUT };
  if (typeof p !== 'object' || p === null || Array.isArray(p))
    throw new Error('.claude/chaine.json : `plafonds` doit être un objet');
  const lus = {};
  for (const [cle, v] of Object.entries(p)) {
    if (PLAFONDS_ABANDONNES.has(cle)) continue;
    if (!(cle in PLAFONDS_PAR_DEFAUT)) throw new Error(`.claude/chaine.json : plafonds.${cle} inconnu`);
    if (typeof v !== 'number' || !Number.isFinite(v) || v <= 0)
      throw new Error(`.claude/chaine.json : plafonds.${cle} doit être un nombre strictement positif`);
    lus[cle] = v;
  }
  return { ...PLAFONDS_PAR_DEFAUT, ...lus };
}

/** Lignes de données d'un tableau de section (entête et séparateur ôtés) : { ligne, cellules }. */
function lignesDeTableau(lignes, corps) {
  const lus = (corps ?? []).filter((l) => l.trim().startsWith('|')).slice(2);
  return lus.map((l) => ({ ligne: lignes.indexOf(l) + 1, cellules: cellulesDe(l) }));
}

/** Les libellés de session que la section `## Dépassements` d'une carte couvre. */
const sessionsCouvertes = (lignes, corps) =>
  lignesDeTableau(lignes, corps.get('Dépassements'))
    .map((r) => r.cellules[0] ?? '')
    .filter((s) => !NON_RELEVE.test(s));

/**
 * Plafonds : une session dont le rôle est jugé (`fille`, `conducteur` ; pas `architecte`, P-25) et qui atteint son
 * plafond de contexte (l'égalité compte) exige une ligne dans `## Dépassements` de la carte de son chantier : la clé est
 * le libellé de la colonne « Session » (« fille 3 du 2026-11-29 »), une égalité de cellules, jamais un identifiant de
 * session. Le coût ne se juge pas. Tout autre rôle n'est pas jugé (`capitaine`, `relecture` : une session de relecture
 * d'une PR) ; un contexte vide, `—`, `à relever` ou au gabarit non plus ; toute autre forme illisible sur un rôle jugé
 * est une erreur. `sessions` : `[{ ligne, role, ticket, session, tokens }]` ; `ou` : le début du message ; `colonne` :
 * le nom de la colonne du contexte.
 */
function ecartsPlafonds({ sessions, couvertes, plafonds, ou, colonne }) {
  const erreurs = [];
  for (const { ligne, role, ticket, session, tokens: texte } of sessions) {
    const r = role.toLowerCase();
    if ((r !== 'fille' && r !== 'conducteur') || NON_RELEVE.test(texte)) continue; // l'architecte n'a pas de plafond (P-25)
    const tokens = contexteEnTokens(texte);
    if (tokens === null) {
      erreurs.push({ ligne, message: `${ou}, ligne ${role}/${ticket} : « ${colonne} » « ${texte} » illisible (attendu un entier, avec ou sans espaces, ou suivi de \`k\` : \`174 k\`)` });
      continue;
    }
    const plafond = r === 'fille' ? plafonds.contexteFille : plafonds.contextePilote;
    if (tokens < plafond || (session && couvertes.has(session))) continue;
    erreurs.push({
      ligne,
      message: `${ou}, session « ${session || '(sans libellé)'} » (${role}) : contexte ${tokens} tokens ≥ plafond ${plafond}, sans ligne dans \`## Dépassements\` sous ce libellé (le plafond se signale au produit, sa décision s'y écrit)`,
    });
  }
  return erreurs;
}

/** Les plafonds des sessions qu'une carte porte encore dans sa section `## Coût` (dépôt en transition). */
function plafondsDeLaCarte({ nom, lignes, corps, plafonds }) {
  const sessions = lignesDeTableau(lignes, corps.get('Coût')).map(({ ligne, cellules }) => {
    const [role = '', ticket = '', session = '', , tokens = ''] = cellules;
    return { ligne, role, ticket, session, tokens };
  });
  return ecartsPlafonds({ sessions, couvertes: new Set(sessionsCouvertes(lignes, corps)), plafonds, ou: `carte ${nom} : \`## Coût\``, colonne: 'Contexte max' });
}

/**
 * Les fichiers de coûts `docs/couts/*.md` contre les cartes (spec `couts-dossier`). `fichiers` : ce que rend
 * `lireFichierDeCouts` ; `cartes` : `[{ chemin, texte, gelee }]`, toutes les cartes de chantier ; `programmes` :
 * `[{ chemin, texte }]`. Rend `[{ chemin, ligne, message }]` :
 *   - chaque écart de forme d'un fichier ;
 *   - un fichier de chantier dont aucune carte ne nomme le sujet : ses plafonds ne seraient jugés par personne ;
 *   - un plafond atteint sans sa ligne de `## Dépassements` dans une carte de ce sujet (`plafonds` null, ou carte gelée
 *     d'avant les rôles : rien n'est jugé) ;
 *   - hors transition, une carte qui porte encore des lignes de coût, que l'index ne lit plus ; en transition, une
 *     session écrite à la fois dans la carte et dans le fichier, que l'index compterait deux fois.
 */
export function ecartsCouts({ fichiers, cartes, programmes = [], transition = false, plafonds = null }) {
  const erreurs = [];
  const lues = cartes.map((c) => {
    const lignes = c.texte.split('\n');
    return { ...c, lignes, corps: sections(lignes), sujets: sujetsDuTexte(c.texte) };
  });
  for (const f of fichiers) {
    for (const e of f.erreurs) erreurs.push({ chemin: f.chemin, ...e });
    if (f.sujets.length === 0) continue;
    const siennes = lues.filter((c) => c.sujets.some((s) => f.sujets.includes(s)));
    if (siennes.length === 0) {
      erreurs.push({ chemin: f.chemin, ligne: 1, message: `aucune carte de chantier ne nomme ${f.sujets.map((s) => `sujet/${s}`).join(', ')} : la ligne \`Sujet:\` est celle de la carte` });
      continue;
    }
    if (plafonds && !siennes.some((c) => c.gelee)) {
      const couvertes = new Set(siennes.flatMap((c) => sessionsCouvertes(c.lignes, c.corps)));
      // Un contexte illisible est déjà un écart de forme du fichier.
      const sessions = f.lignes.filter((l) => contexteEnTokens(l.tokens) !== null);
      for (const e of ecartsPlafonds({ sessions, couvertes, plafonds, ou: `carte ${siennes.map((c) => c.chemin).join(', ')}`, colonne: 'Tokens' })) erreurs.push({ chemin: f.chemin, ...e });
    }
    const dansLeFichier = new Set(f.lignes.map((l) => l.session));
    for (const c of siennes)
      for (const { ligne, cellules } of lignesDeTableau(c.lignes, c.corps.get('Coût')))
        if (transition && dansLeFichier.has(cellules[2])) erreurs.push({ chemin: c.chemin, ligne, message: `session « ${cellules[2]} » écrite ici et dans ${f.chemin} : l'index la compterait deux fois ; la retirer de la carte` });
  }
  if (!transition)
    for (const c of [...lues, ...programmes])
      if (porteDesCouts(c.texte))
        erreurs.push({
          chemin: c.chemin,
          ligne: c.texte.split('\n').findIndex((l) => /^## Coût\s*$/.test(l)) + 1,
          message: `la section \`## Coût\` porte encore des lignes, que l'index ne lit plus : les déplacer dans ${DOSSIER_COUTS}/ par \`node scripts/docs/migrer-couts.mjs\` (un dépôt qui a des chantiers en cours garde d'ici là \`"couts": { "transition": true }\` dans .claude/chaine.json)`,
        });
  return erreurs;
}

/** Chemins de la ligne `Fichiers chauds:` : ceux entre accents graves, sinon la liste séparée par des virgules. */
export function cheminsChauds(valeur) {
  const entre = [...valeur.matchAll(/`([^`]+)`/g)].map((m) => m[1].trim());
  if (entre.length > 0) return entre;
  return valeur
    .split(',')
    .map((c) => c.replace(/\s+—.*$/, '').trim())
    .filter((c) => c && c !== '—');
}

/**
 * Motif sensible touché par un chemin chaud, ou `null`. Un chemin chaud peut lui-même être un motif
 * (`src/db/migrations/*`) : il est comparé tel quel, ses `*` compris dans `.*` du motif sensible.
 */
export function motifSensibleTouche(chemin, cheminsSensibles) {
  const c = chemin.replace(/^\.\//, '');
  return cheminsSensibles.find((motif) => regexDuMotif(motif).test(c)) ?? null;
}

/**
 * Écarts de format « prêt pour agent » ; vide si le ticket est conforme.
 * `cheminsSensibles` : le contrat de `.claude/chaine.json` ; un chemin chaud qui en touche un exige
 * la ligne `Label: contre-revue` (chaine-de-production.md § 3). L'ancienne valeur `architecte` a le même
 * effet et reste acceptée sur tout ticket ; les messages ne nomment que `contre-revue`.
 */
export function ecartsFormatPret(texte, cheminsSensibles = [], { regime = 7 } = {}) {
  const lignes = texte.split('\n');
  const ecarts = [];
  const modele = chercher(lignes, MODELE);
  if (!modele || !/^(sonnet|opus|haiku)\b/.test(modele.valeur)) ecarts.push('ligne `Modèle: sonnet|opus` (avec la raison pour opus) absente');
  const chauds = chercher(lignes, CHAUDS);
  const label = chercher(lignes, LABEL);
  // Régime 8 (A-94, lot 5c) : la contre-revue du conducteur tombe, `Label: contre-revue` n'est plus exigé ; la valeur
  // reste lisible sur les tickets existants.
  if (regime !== 8 && chauds && !/^(contre-revue|architecte)(\s|$)/.test(label?.valeur ?? '')) {
    for (const chemin of cheminsChauds(chauds.valeur)) {
      const motif = motifSensibleTouche(chemin, cheminsSensibles);
      if (motif) {
        ecarts.push(
          `ligne \`Label: contre-revue\` absente : \`Fichiers chauds\` touche \`${chemin}\`, chemin sensible (\`${motif}\`, cheminsSensibles de .claude/chaine.json)`,
        );
        break;
      }
    }
  }
  const corps = sections(lignes);
  for (const s of SECTIONS_PRET) {
    if (!corps.has(s)) ecarts.push(`section \`## ${s}\` absente`);
    else if (corps.get(s).length === 0) ecarts.push(`section \`## ${s}\` vide`);
  }
  return ecarts;
}

/** La valeur sans son commentaire de gabarit (` # …`), comme sur `Type:`. Recherche d'un motif de deux caractères : linéaire. */
const sansCommentaire = (valeur) => {
  const i = valeur.search(/\s#/);
  return (i === -1 ? valeur : valeur.slice(0, i)).trim();
};

/** `AAAA-MM-JJ` d'un jour qui existe (`2026-02-30` n'en est pas un). */
const dateValide = (date) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const jour = new Date(`${date}T00:00:00Z`);
  return !Number.isNaN(jour.getTime()) && jour.toISOString().slice(0, 10) === date;
};

const ACCORD = ' — accord de ';

/**
 * Écarts de la ligne `Sensibles:` d'un ticket : les chemins sensibles qu'il modifie et l'accord donné avant.
 * Deux formes : `—` seul (aucun chemin sensible), ou des chemins ou des motifs séparés par des virgules, entre
 * accents graves ou nus, puis ` — accord de <nom>, <AAAA-MM-JJ>`. Seule la forme est jugée : ni que le chemin est
 * déjà dans `cheminsSensibles` (un ticket peut nommer le dossier qu'un ticket précédent rendra sensible), ni que
 * l'accord a été donné. La ligne n'est jamais exigée. Lecture par découpes de chaîne : linéaire.
 */
export function ecartsSensibles(valeur) {
  const v = sansCommentaire(valeur);
  if (v === '—') return [];
  const forme = 'attendu `—`, ou des chemins séparés par des virgules puis ` — accord de <nom>, <AAAA-MM-JJ>`';
  const i = v.indexOf(ACCORD);
  const accord = i === -1 ? '' : v.slice(i + ACCORD.length);
  const j = accord.lastIndexOf(',');
  if (i <= 0 || j <= 0) return [`Sensibles « ${v} » : ${forme}`];
  const ecarts = [];
  for (const brut of v.slice(0, i).split(',')) {
    const c = brut.trim().replace(/^`([^`]*)`$/, '$1').trim();
    // Retouche A-156 (C4) : ni `\` (un chemin Windows, ou `..` caché derrière), ni `~` initial (le dossier personnel).
    if (c === '' || /[\s`{}\\]/.test(c) || c === '—' || c.startsWith('/') || c.startsWith('~') || c.split('/').includes('..'))
      ecarts.push(`Sensibles : « ${brut.trim()} » n'est pas un chemin ni un motif relatif à la racine du dépôt (sans blanc, sans \`/\` ni \`~\` initial, sans \`\\\`, sans \`..\`) ; ${forme}`);
  }
  const nom = accord.slice(0, j).trim();
  const date = accord.slice(j + 1).trim();
  // Retouche A-156 (C4) : ni un tiret seul ni deux accords (`—` dans le nom), ni un identifiant de session à toute
  // casse, nu ou au bout d'une URL.
  // A-161 (5) : ni un nom fait de seuls tirets, blancs ou ponctuation, ni `session_` où qu'il soit, ni une URL ; A-165 :
  // ni caractère invisible (`\p{Cf}`), ni espace Unicode autre que l'espace ordinaire.
  // A-170 : ce refus-là dit sa cause ; U+200C et U+200D en sont (un nom s'écrit sans eux).
  // A-175 : un caractère de contrôle (`\p{Cc}` : tabulation, `\v`, `\f`, U+0085, NUL, DEL) en est aussi ; `trim()` ne retire
  // que ceux des bouts.
  if (/\p{Cf}|\p{Cc}|(?! )\p{Z}/u.test(nom))
    ecarts.push(`Sensibles : accord de « ${nom} » : nom d'accord avec un caractère invisible ou une espace autre que l'espace ordinaire`);
  else if (nom === '' || nom.includes('—') || /^[\p{P}\p{S}\s]+$/u.test(nom) || /session_/i.test(nom) || nom.includes('://') || /[<>{}]/.test(nom))
    ecarts.push(`Sensibles : accord de « ${nom} » : attendu la personne qui a accordé, pas un identifiant de session ni un gabarit`);
  // Retouche A-156 (C4) : un jour qui existe, et de l'ère de la chaîne (an 2000 à 2999) : ni `0000-01-01` ni `9999-12-31`.
  const an = Number(date.slice(0, 4));
  if (!dateValide(date) || an < 2000 || an > 2999) ecarts.push(`Sensibles : date « ${date} » : attendu le jour de l'accord, AAAA-MM-JJ`);
  return ecarts;
}

/**
 * Régime 8 (A-90, lot 5c) : un ticket ouvert (ni `Fait`, ni `wontfix`) qui cite sur une ligne `Règles:` ou `Prouve:` de son
 * en-tête une règle de criticité haute porte la ligne `Relecture: double`, pour que le conducteur le sache au découpage.
 * `niveauDe(id)` : `high`, `medium`, `low`, `null` (à classer, ou règle inconnue) ou `{ illisible }` (en-tête de règle ou
 * index qui ne se lisent pas : lu comme haute, du côté sûr, et la cause dite). Le calcul « double relecture exigée »
 * reste celui qui décide ; ce contrôle ne fait que prévenir.
 */
export function ecartsRelectureDouble({ status, valeursRegles, valeursProuve = [], relecture, niveauDe }) {
  if (relecture || /^(Fait|wontfix)\b/.test(status ?? '')) return [];
  const ecarts = [];
  for (const v of [...valeursRegles, ...valeursProuve]) {
    if (v === '—') continue;
    for (const id of reglesCitees(v).cites) {
      const n = niveauDe(id);
      if (n === 'high') ecarts.push(`régime 8 : ligne \`Relecture: double\` absente alors que le ticket cite ${id}, règle de criticité haute (deux relectures indépendantes, A-90)`);
      else if (n?.illisible) ecarts.push(`régime 8 : ligne \`Relecture: double\` absente, et la criticité de ${id} ne se lit pas (${n.illisible}) : lue comme haute`);
    }
  }
  return ecarts;
}

/** Écarts de la ligne `Relecture:` d'un ticket : seule valeur `double` (deux relectures indépendantes). Jamais exigée. */
export function ecartsRelecture(valeur) {
  return sansCommentaire(valeur) === 'double' ? [] : [`Relecture « ${valeur} » : seule valeur \`double\` ; sinon retirer la ligne`];
}

/**
 * Écarts de la ligne `Règles:` d'un ticket. Absente : rien à vérifier. `Règles: —`, seul : le ticket dit lui-même
 * qu'il ne réalise aucune règle (`A-117`), rien à vérifier. Sinon elle cite au moins une
 * règle, chacune bien formée, existante (`regleExiste(id)`) et du contexte du ticket ou de `ALL`.
 * `contexte` : celui de l'identifiant du ticket, `null` s'il est illisible (seul `ALL` est alors sûr).
 */
export function ecartsRegles(valeur, { contexte, regleExiste, nom = 'Règles' }) {
  if (valeur === '—') return [];
  const { cites, malformes } = reglesCitees(valeur);
  const ecarts = malformes.map(
    (m) => `${nom} cite « ${m} », qui n'est pas un identifiant de règle complet (\`RULE_<CTX>_<TRI>-<n>\`, \`RULE_ALL_LIC-3\`) ; rien d'autre sur la ligne`,
  );
  if (cites.length === 0 && malformes.length === 0) ecarts.push(`ligne \`${nom}:\` vide : citer au moins une règle, ou retirer la ligne`);
  for (const id of cites) {
    const ctx = lireIdentifiant(id).contexte;
    if (ctx !== 'ALL' && ctx !== contexte)
      ecarts.push(
        contexte
          ? `${nom} cite ${id}, du contexte ${ctx} : un ticket du contexte ${contexte} ne cite que des règles de ${contexte === 'ALL' ? 'ALL' : `${contexte} ou de ALL`}`
          : `${nom} cite ${id}, du contexte ${ctx} : le nom du ticket ne porte pas d'identifiant lisible, seules les règles de ALL sont acceptées`,
      );
    else if (!regleExiste(id)) ecarts.push(`${nom} cite ${id}, absente du registre (docs/metier/regles/${dossierDuContexte(ctx)}/${id}.md)`);
  }
  return ecarts;
}

/**
 * La preuve suffisante d'un ticket prêt (K3, spec de la preuve suffisante, § 8) : chaque règle que ses lignes `Règles:` et `Prouve:`
 * citent a une criticité et des cas attendus dans l'index commis, et `## Surfaces` nomme chacun de ces cas
 * (`RULE_…#<cas>`), avec la preuve qui le portera.
 * `suffisance` : `null` quand l'index n'est pas au pivot 3 (absent, ou d'un autre `schema`) : rien n'est jugé ; sinon
 * `{ mode, regle(id) }`, `mode` valant `observe` ou `enforce` (`project.sufficiency` de l'index), `regle(id)` rendant
 * `{ criticite, cas, close }` lus dans l'index (`criticite` : le niveau, ou `null` pour « à classer » ; `cas` : leurs
 * identifiants ; `close` : rejetée ou obsolète), ou `null` pour une règle absente de l'index. `lieu` (facultatif, « l'index »
 * par défaut) dit où ils se lisent : « l'en-tête de la règle » quand le projet est au pivot 3 par son contrat, sans index.
 * `niveaux` (facultatif, posé quand le paquet `@maj-agency/skills`, qui porte la grille commune, est installé) :
 * `{ duChemin(chemin), acceptes(criticite, genre), enMots(niveaux) }` ; `regle(id)` rend alors aussi `genres`, dans
 * l'ordre de `cas`. Le premier chemin entre accents graves de la colonne « Preuve » de la ligne d'un cas est le fichier
 * prévu : un niveau refusé, un fichier qu'aucun motif ne range, ou une ligne sans chemin ni `sans test : prouvé par …`
 * sont des écarts ; une ligne `sans test : prouvé par <ticket>` n'est pas jugée sur le niveau, toute autre raison l'est.
 * Rend les messages, sans dire s'ils refusent : c'est `controlerTicket` qui les range selon le mode.
 */
export function ecartsSuffisance({ ids, surfaces, suffisance }) {
  if (!suffisance) return [];
  const lieu = suffisance.lieu ?? "l'index";
  const ecarts = [];
  const nommes = new Set((surfaces ?? []).join('\n').match(new RegExp(`${REGLE}#[a-z0-9]+(?:-[a-z0-9]+)*`, 'g')) ?? []);
  for (const id of ids) {
    const r = suffisance.regle(id);
    if (r === null) {
      ecarts.push(`${id} est absente de l'index anchorpost/anchorpost.json : régénérer l'index (la commande que nomme scripts/docs/index-generes.json), puis classer la règle par le skill criticite`);
      continue;
    }
    if (r.close) continue;
    if (!r.criticite) ecarts.push(`${id} n'a pas de criticité dans ${lieu} (« à classer ») : la classer par le skill criticite (/maj-skills:criticite) avant de lancer le ticket`);
    if (r.cas.length === 0) ecarts.push(`${id} ne déclare aucun cas attendu dans ${lieu} : les écrire par le skill criticite (/maj-skills:criticite) avant de lancer le ticket`);
    r.cas.forEach((c, i) => {
      if (!nommes.has(`${id}#${c}`)) {
        ecarts.push(`\`## Surfaces\` ne nomme pas le cas ${id}#${c} : une ligne par cas attendu des règles citées, avec la preuve qui le portera, ou le ticket qui la portera`);
        return;
      }
      const genre = r.genres?.[i];
      if (!suffisance.niveaux || !genre) return;
      const preuve = preuveDuCas(surfaces, `${id}#${c}`);
      if (preuve === null || /^sans test\s*:\s*prouvé par\b/i.test(preuve)) return;
      const exiges = suffisance.niveaux.acceptes(r.criticite, genre);
      const chemin = /`([^`]+)`/.exec(preuve)?.[1];
      if (!chemin) {
        ecarts.push(`la ligne de ${id}#${c} ne nomme aucun fichier de test prévu (un chemin entre accents graves, ou \`sans test : prouvé par <ticket>\`) ; ${id}#${c} exige ${suffisance.niveaux.enMots(exiges)} (pnpm exec maj-preuves --exigences <ticket>)`);
        return;
      }
      const niveau = suffisance.niveaux.duChemin(chemin);
      if (niveau === null) ecarts.push(`le fichier prévu ${chemin} n'est rangé par aucun motif de la grille (\`@maj-agency/skills\`, et \`cheminsDuProjet\` de scripts/verify/preuves-grille.json) : il ne prouve rien ; ${id}#${c} exige ${suffisance.niveaux.enMots(exiges)}`);
      else if (!exiges.includes(niveau)) ecarts.push(`le fichier prévu ${chemin} est ${niveau} ; ${id}#${c} exige ${suffisance.niveaux.enMots(exiges)}`);
    });
  }
  return ecarts;
}

/**
 * La cellule « Preuve » de la première ligne du tableau de `## Surfaces` qui nomme `cas` (`RULE_…#<cas>`), ou `null`.
 * La colonne se lit dans l'en-tête du tableau (« Preuve ») ; sans elle, la dernière cellule.
 */
function preuveDuCas(surfaces, cas) {
  let colonne = null;
  const motif = new RegExp(`${litteral(cas)}(?![a-z0-9-])`);
  for (const l of surfaces ?? []) {
    if (!l.trim().startsWith('|')) continue;
    const cases = cellules(l);
    if (colonne === null) {
      colonne = cases.findIndex((x) => /^preuve$/i.test(x));
      continue;
    }
    if (cases.every((x) => /^:?-+:?$/.test(x))) continue;
    if (!motif.test(l)) continue;
    return cases[colonne >= 0 && colonne < cases.length ? colonne : cases.length - 1];
  }
  return null;
}

/**
 * Chaque comportement attendu d'un ticket prêt dit le test qui le prouve. Les comportements sont les lignes du
 * tableau de `## Surfaces` ; la colonne « Preuve » de chacune nomme un fichier de test entre accents graves
 * (`apps/api/src/licence.spec.ts`), ou le titre exact d'un test entre « » ou "" ; le test peut ne pas exister encore,
 * il s'écrit avec le code. Seule exception, écrite dans le ticket et jamais par défaut : une cellule qui commence par
 * `sans test :` suivie de sa raison (un comportement vérifié à la main, ou prouvé par un autre ticket, nommé).
 * Rend `[{ ligne, message }]`, `ligne` comptée depuis 1 dans le ticket ; vide si chaque comportement a sa preuve.
 */
export const SANS_TEST = /^sans test\s*:\s*(.*)$/i;

export function ecartsPreuvesDesSurfaces(lignes) {
  const debut = lignes.findIndex((l) => /^## Surfaces\s*$/.test(l));
  if (debut === -1) return [];
  const ecarts = [];
  let colonne = null;
  let comportements = 0;
  for (let i = debut + 1; i < lignes.length && !/^## /.test(lignes[i]); i++) {
    if (!lignes[i].trim().startsWith('|')) continue;
    const cases = cellules(lignes[i]);
    if (colonne === null) {
      colonne = cases.findIndex((c) => /^preuves?$/i.test(c));
      if (colonne === -1) break;
      continue;
    }
    if (cases.every((c) => /^:?-*:?$/.test(c))) continue;
    comportements++;
    const comportement = cases.find((c, k) => k !== colonne && c !== '') ?? `ligne ${i + 1}`;
    const preuve = cases[colonne] ?? '';
    const exception = SANS_TEST.exec(preuve);
    if (exception) {
      if (exception[1].replace(/[\s.…—-]/g, '') === '')
        ecarts.push({ ligne: i + 1, message: `le comportement « ${comportement} » porte \`sans test :\` sans raison : écrire pourquoi aucun test automatique ne le prouve (vérifié à la main, par qui ; ou le ticket qui porte son test)` });
      continue;
    }
    const cites = elementsCites(preuve);
    if (cites.some((e) => (e.fichier ? FICHIER_DE_TEST.test(e.texte) : e.texte !== ''))) continue;
    ecarts.push({
      ligne: i + 1,
      message: `le comportement « ${comportement} » n'indique pas le test qui le prouve : nommer dans la colonne « Preuve » de \`## Surfaces\` son fichier de test (\`chemin/du/fichier.test.ts\`) ou son titre exact (« titre du test »), ou, si aucun test automatique ne peut le prouver, \`sans test : <raison>\``,
    });
  }
  if (colonne === null || colonne === -1)
    ecarts.push({ ligne: debut + 1, message: '`## Surfaces` sans tableau à colonne « Preuve » : une ligne par comportement attendu, avec le test qui le prouve' });
  else if (comportements === 0) ecarts.push({ ligne: debut + 1, message: '`## Surfaces` ne liste aucun comportement : une ligne par comportement attendu, avec le test qui le prouve' });
  return ecarts;
}

/**
 * Écarts d'un défaut `Fait` : chaque test nommé par la colonne « Preuve » de `## Surfaces` existe et
 * est actif (`testExiste(fichier, titre) → 'actif' | 'désactivé' | 'absent'`). La promesse du standard, pour un défaut :
 * un défaut est résolu par des tests nommés, un test désactivé ne prouve rien (refus, pas alerte).
 */
export function ecartsDefautFait(lignes, testExiste) {
  const { tests, ecarts } = testsNommes(lignes);
  const vus = new Set();
  for (const { fichier, titre } of tests) {
    const cle = `${fichier}\0${titre}`;
    if (vus.has(cle)) continue;
    vus.add(cle);
    const etat = testExiste(fichier, titre);
    if (etat === 'absent') ecarts.push(`le test « ${titre} » est introuvable dans \`${fichier}\``);
    else if (etat === 'désactivé') ecarts.push(`le test « ${titre} » de \`${fichier}\` est désactivé (skip, todo, x) : il ne prouve pas la correction`);
  }
  return ecarts;
}

/**
 * Contrôle d'un ticket. `existe(id)` dit si un ticket du dépôt porte cet identifiant ;
 * `gele` : ticket prêt d'avant l'allumage, dispensé du format (dette) ; `typeGele` : ticket d'avant le
 * gate de `Type:`, dispensé de la ligne absente (dette `types`) ; `regleExiste(id)` : la règle a son
 * fichier dans le registre de son contexte ; `testExiste(fichier, titre)` : état d'un test du dépôt.
 */
export function controlerTicket({
  nom,
  texte,
  existe,
  gele = false,
  typeGele = false,
  cheminsSensibles = [],
  regleExiste = () => false,
  testExiste = () => 'absent',
  regime = 7,
  niveauDe = () => null,
  suffisance = null,
}) {
  const lignes = texte.split('\n');
  const id = identifiantDuTicket(nom);
  const erreurs = [];
  const status = chercher(lignes, STATUS);
  if (!status) erreurs.push({ ligne: 1, message: `ligne \`Status:\` absente (attendu : ${VOCABULAIRE.join(', ')})` });
  else if (!statusValide(status.valeur))
    erreurs.push({ ligne: status.ligne, message: `Status « ${status.valeur} » hors vocabulaire (attendu : ${VOCABULAIRE.join(', ')})` });
  const type = chercher(tete(lignes), TYPE);
  if (!type) {
    if (!typeGele) erreurs.push({ ligne: 1, message: `ligne \`Type:\` absente (attendu : ${TYPES.join(', ')})` });
  } else if (!typeValide(type.valeur))
    erreurs.push({ ligne: type.ligne, message: `Type « ${type.valeur} » hors vocabulaire (attendu : ${TYPES.join(', ')})` });
  // Chaque ligne `Règles:` de l'en-tête, comme le calcul « double relecture exigée » les lit toutes (A-161) ; `—`
  // avec une autre ligne `Règles:` se contredit.
  const regles = [];
  tete(lignes).forEach((brute, i) => {
    const m = REGLES_EN_TETE.exec(brute.replace(/\r$/, ''));
    if (m) regles.push({ valeur: m[1].trim(), ligne: i + 1 });
  });
  if (regles.length) {
    const contexte = id ? lireIdentifiant(id).contexte : null;
    for (const r of regles) {
      for (const e of ecartsRegles(r.valeur, { contexte, regleExiste })) erreurs.push({ ligne: r.ligne, message: e });
      if (regles.length > 1 && r.valeur === '—')
        erreurs.push({ ligne: r.ligne, message: 'Règles: — dit que le ticket ne réalise aucune règle : pas avec une autre ligne `Règles:` (une seule ligne)' });
    }
  }
  // Une PR, un ticket (décision du produit du 2026-12-08) : un ticket ouvert ne réalise que les règles d'un seul groupe,
  // un même couple `<CTX>_<TRI>` (`ALL_CHF`). Le contexte seul ne découpe rien dans un projet à contexte unique.
  if (!/^(?:Fait\b|wontfix)/.test(status?.valeur ?? '')) {
    const groupes = groupesDeRegles(regles.flatMap((r) => (r.valeur === '—' ? [] : reglesCitees(r.valeur).cites)));
    if (groupes.length > 1)
      erreurs.push({
        ligne: regles[0].ligne,
        message: `Règles: couvre ${groupes.length} groupes de règles (${groupes.join(', ')}) : un ticket ne réalise que les règles d'un même couple <CTX>_<TRI> ; découper en un ticket par groupe`,
      });
  }
  // `Prouve:` (K3) : les règles que le ticket prouve sans les réaliser ; jamais une règle de `Règles:`, qui garde le sens
  // de ce que la feature réalise (`P-34`) et seule fait descendre la criticité d'une feature.
  const prouve = [];
  tete(lignes).forEach((brute, i) => {
    const m = PROUVE_EN_TETE.exec(brute.replace(/\r$/, ''));
    if (m) prouve.push({ valeur: m[1].trim(), ligne: i + 1 });
  });
  const realisees = new Set(regles.flatMap((r) => (r.valeur === '—' ? [] : reglesCitees(r.valeur).cites)));
  const contexteProuve = id ? lireIdentifiant(id).contexte : null;
  for (const p of prouve) {
    if (p.valeur === '—') {
      erreurs.push({ ligne: p.ligne, message: 'Prouve: — ne dit rien : citer les règles que le ticket prouve sans les réaliser, ou retirer la ligne' });
      continue;
    }
    for (const e of ecartsRegles(p.valeur, { contexte: contexteProuve, regleExiste, nom: 'Prouve' })) erreurs.push({ ligne: p.ligne, message: e });
    for (const r of reglesCitees(p.valeur).cites.filter((x) => realisees.has(x)))
      erreurs.push({
        ligne: p.ligne,
        message: `${r} est sur \`Règles:\` et sur \`Prouve:\` : une règle que le ticket réalise va sur \`Règles:\` seule ; \`Prouve:\` nomme celles qu'il prouve sans les réaliser`,
      });
  }
  if (typeDe(type?.valeur ?? '') === 'défaut' && /^Fait — PR #\d+/.test(status?.valeur ?? '')) {
    for (const e of ecartsDefautFait(lignes, testExiste)) erreurs.push({ ligne: type.ligne, message: `défaut Fait : ${e}` });
  }
  const bloque = chercher(lignes, BLOCKED_BY);
  if (bloque) {
    for (const cite of ticketsCites(bloque.valeur, id)) {
      if (!existe(cite)) erreurs.push({ ligne: bloque.ligne, message: `Blocked by cite ${cite}, qui n'existe pas` });
    }
  }
  const sujet = chercher(lignes, SUJET);
  if (sujet && !/^sujet\/[a-z0-9]+(?:-[a-z0-9]+)*(?:\s|$)/.test(sujet.valeur))
    erreurs.push({ ligne: sujet.ligne, message: `Sujet « ${sujet.valeur} » : attendu \`sujet/<nom-en-kebab>\`` });
  // Lues dans l'en-tête seul, chaque ligne : un exemple cité dans le corps du ticket n'est pas la ligne.
  let relectureLue = false;
  tete(lignes).forEach((brute, i) => {
    const l = brute.replace(/\r$/, '');
    const sensibles = SENSIBLES.exec(l);
    if (sensibles) for (const e of ecartsSensibles(sensibles[1].trim())) erreurs.push({ ligne: i + 1, message: e });
    const relecture = RELECTURE.exec(l);
    if (relecture) {
      relectureLue = true;
      for (const e of ecartsRelecture(relecture[1].trim())) erreurs.push({ ligne: i + 1, message: e });
    }
  });
  if (regime === 8)
    for (const e of ecartsRelectureDouble({ status: status?.valeur, valeursRegles: regles.map((r) => r.valeur), valeursProuve: prouve.map((p) => p.valeur), relecture: relectureLue, niveauDe }))
      erreurs.push({ ligne: regles[0]?.ligne ?? prouve[0]?.ligne ?? 1, message: e });
  const pret = status?.valeur === 'ready-for-agent';
  const avertissements = [];
  if (pret && !gele) {
    for (const e of ecartsFormatPret(texte, cheminsSensibles, { regime }))
      erreurs.push({ ligne: status.ligne, message: `ready-for-agent : ${e} (docs/agents/chaine-de-production.md § 3)` });
    // K3 : en `enforce` un refus, en `observe` un avertissement, sans index au pivot 3 rien (spec de la preuve suffisante, § 8, A-22).
    const ids = [...new Set([...regles, ...prouve].flatMap((r) => (r.valeur === '—' ? [] : reglesCitees(r.valeur).cites)))].filter(regleExiste);
    for (const e of ecartsSuffisance({ ids, surfaces: sections(lignes).get('Surfaces'), suffisance })) {
      const message = `ready-for-agent : preuve suffisante (${suffisance.mode}) : ${e}`;
      (suffisance.mode === 'enforce' ? erreurs : avertissements).push({ ligne: status.ligne, message });
    }
    for (const e of ecartsPreuvesDesSurfaces(lignes)) erreurs.push({ ligne: e.ligne, message: `ready-for-agent : ${e.message}` });
  }
  return { status: status?.valeur ?? null, type: type?.valeur ?? null, pret, erreurs, avertissements };
}

/**
 * Les groupes de règles d'une liste d'identifiants : `RULE_ALL_CHF-3` → `ALL_CHF`, triés, sans doublon. Une règle de
 * socle (`ALL`) rejoint le groupe du même trigramme dans un autre contexte : `RULE_NORD_LIC-5`, qui l'instancie
 * (`instanceOf`), et `RULE_ALL_LIC-3` forment un seul groupe, `NORD_LIC`.
 */
export function groupesDeRegles(ids) {
  const groupes = new Set(ids.map((id) => lireIdentifiant(id)).filter(Boolean).map((l) => `${l.contexte}_${l.trigramme}`));
  for (const g of [...groupes]) {
    const [ctx, tri] = g.split('_');
    if (ctx === 'ALL' && [...groupes].some((h) => h !== g && h.endsWith(`_${tri}`))) groupes.delete(g);
  }
  return [...groupes].sort();
}

export const PHASES = ['1-grilling', '2-decoupage', '3-specs-en-fusion', '4-vague-<k>', '5-livraison', '6-nettoyage', 'fini'];

const PHASE = /^Phase\s*:\s*(.*)$/;
const ARCHITECTE = /^Architecte\s*:\s*(.*)$/;
const RESPONSABLE = /^Responsable\s*:\s*(.*)$/;
const CONDUCTEUR = /^Conducteur\s*:\s*(.*)$/;
const MIGRATIONS = /^Migrations\s*:\s*(.*)$/;
const phaseValide = (v) => /^(1-grilling|2-decoupage|3-specs-en-fusion|4-vague-[1-9]\d*|5-livraison|6-nettoyage|fini)(\s|$)/.test(v);

/**
 * Contrôle de la fiche d'une carte de chantier (`*.map.md` portant une ligne `Sujet:`). Une carte
 * sans ligne `Sujet:` n'est pas une carte de chantier : ignorée (`carte: false`). Une carte peut couvrir
 * plusieurs sujets (`Sujet: sujet/a, sujet/b`) ; un ticket n'en nomme qu'un.
 * La fiche nomme `Responsable:` (une personne, jamais un identifiant de session) et `Conducteur:` (le
 * rôle qui mène le chantier, par son libellé) ; `Architecte:` (l'architecte du programme, par son libellé) est facultative.
 * `ficheGelee` : carte d'avant ces deux lignes, gelée dans la clé `fiches` de la dette ; pour elle
 * l'ancienne règle vaut seule, `Architecte:` non vide, et ses dépassements ne sont pas jugés.
 * `plafonds` : ceux du contrat (`lirePlafonds`) ; null, aucun plafond contrôlé.
 * Dès `4-vague-1`, la fiche nomme par `Coûts:` le fichier de coûts du chantier, un de `fichiersDeCouts` (ce que rend
 * `lireFichierDeCouts`) qui porte un de ses sujets. `transition` : une carte sans cette ligne peut garder à la place sa
 * section `## Coût`, dont les plafonds se jugent alors ici.
 */
export function controlerCarte({ nom, texte, ficheGelee = false, plafonds = null, transition = false, fichiersDeCouts = [] }) {
  const lignes = texte.split('\n');
  const sujet = chercher(lignes, SUJET);
  if (!sujet) return { carte: false, erreurs: [] };
  const erreurs = [];
  const corps = sections(lignes);
  if (!nomsDeSujets(sujet.valeur))
    erreurs.push({
      ligne: sujet.ligne,
      message: `carte ${nom} : Sujet « ${sujet.valeur} » : attendu \`sujet/<nom-en-kebab>\`, ou plusieurs séparés par des virgules (\`sujet/a, sujet/b\`)`,
    });
  if (!corps.has('Fiche')) erreurs.push({ ligne: 1, message: `carte ${nom} : section \`## Fiche\` absente` });
  const phase = chercher(lignes, PHASE);
  if (!phase || !phaseValide(phase.valeur))
    erreurs.push({
      ligne: phase?.ligne ?? 1,
      message: `carte ${nom} : \`Phase:\` ${phase ? `« ${phase.valeur} » hors vocabulaire` : 'absente'} (attendu : ${PHASES.join(', ')})`,
    });
  if (ficheGelee) {
    const architecte = chercher(lignes, ARCHITECTE);
    if (!architecte || architecte.valeur === '')
      erreurs.push({ ligne: architecte?.ligne ?? 1, message: `carte ${nom} : \`Architecte:\` absent ou vide (carte gelée dans la dette \`fiches\`)` });
  } else {
    const responsable = chercher(lignes, RESPONSABLE);
    if (!responsable || responsable.valeur === '')
      erreurs.push({ ligne: responsable?.ligne ?? 1, message: `carte ${nom} : \`Responsable:\` absent ou vide (la personne qui répond du chantier)` });
    else if (/^session_/.test(responsable.valeur))
      erreurs.push({ ligne: responsable.ligne, message: `carte ${nom} : \`Responsable:\` « ${responsable.valeur} » : un identifiant de session ; attendu une personne` });
    const conducteur = chercher(lignes, CONDUCTEUR);
    if (!conducteur || conducteur.valeur === '')
      erreurs.push({ ligne: conducteur?.ligne ?? 1, message: `carte ${nom} : \`Conducteur:\` absent ou vide (le rôle qui mène le chantier, par son libellé)` });
  }
  const m = phase && /^(?:4-vague-([1-9]\d*)|5-livraison|6-nettoyage|fini)/.exec(phase.valeur);
  const couts = ligneCouts(texte);
  if (couts) {
    const fichier = fichiersDeCouts.find((f) => f.chemin === couts.valeur);
    if (!new RegExp(`^${DOSSIER_COUTS}/[^/]+\\.md$`).test(couts.valeur) || couts.valeur === INDEX_COUTS)
      erreurs.push({ ligne: couts.ligne, message: `carte ${nom} : \`Coûts:\` « ${couts.valeur} » : attendu ${DOSSIER_COUTS}/<nom du sujet>.md` });
    else if (!fichier) erreurs.push({ ligne: couts.ligne, message: `carte ${nom} : \`Coûts:\` nomme ${couts.valeur}, absent des fichiers suivis : le créer au gabarit docs/agents/gabarits/couts.md` });
    else if (!fichier.sujets.some((s) => (nomsDeSujets(sujet.valeur) ?? []).includes(s)))
      erreurs.push({ ligne: couts.ligne, message: `carte ${nom} : \`Coûts:\` nomme ${couts.valeur}, qui est celui d'un autre chantier (sa ligne \`Sujet:\` ne nomme aucun sujet de la carte)` });
  } else if (m && !(transition && corps.has('Coût')))
    erreurs.push({ ligne: phase.ligne, message: `carte ${nom} : ligne \`Coûts:\` absente de la fiche (obligatoire dès 4-vague-1 : ${DOSSIER_COUTS}/<nom du sujet>.md)` });
  // Plafonds : pas de contrat (`plafonds` null) ou carte gelée d'avant les rôles, rien n'est jugé.
  if (transition && plafonds && !ficheGelee && corps.has('Coût')) erreurs.push(...plafondsDeLaCarte({ nom, lignes, corps, plafonds }));
  const migrations = chercher(lignes, MIGRATIONS);
  if (migrations && !formeMigrations(migrations.valeur))
    erreurs.push({
      ligne: migrations.ligne,
      message: `carte ${nom} : \`Migrations:\` « ${migrations.valeur} » : attendu des horodatages de 12 chiffres (AAAAMMJJHHMM) ou de 14 (AAAAMMJJHHMMSS, Prisma) séparés par des virgules, ou « — »`,
    });
  return { carte: true, erreurs };
}

/** La fiche porte les deux lignes nouvelles, non vides : une carte gelée dans la dette `fiches` en sort. */
export function ficheNommeResponsableEtConducteur(texte) {
  const lignes = texte.split('\n');
  return [RESPONSABLE, CONDUCTEUR].every((motif) => (chercher(lignes, motif)?.valeur ?? '') !== '');
}

const formeMigrations = (v) => v === '—' || v === '' || v.split(',').every((h) => /^\d{12}(\d{2})?$/.test(h.trim()));

/** Horodatages de migration réservés par une carte (ligne `Migrations:`) ; aucun si « — » ou ligne absente. */
export function migrationsReservees(texte) {
  const m = chercher(texte.split('\n'), MIGRATIONS);
  if (!m || !formeMigrations(m.valeur)) return [];
  return m.valeur === '—' || m.valeur === '' ? [] : m.valeur.split(',').map((h) => h.trim());
}

/**
 * Deux cartes ouvertes (phase autre que `fini`) ne réservent jamais le même horodatage de migration :
 * le migrateur refuse une migration plus ancienne que la dernière jouée, et deux chantiers sur le même
 * horodatage se découvrent à la livraison du second.
 */
export function reservationsEnDouble(cartes) {
  const par = new Map();
  for (const { chemin, texte } of cartes) {
    const phase = chercher(texte.split('\n'), PHASE);
    if (phase && /^fini(\s|$)/.test(phase.valeur)) continue;
    for (const h of new Set(migrationsReservees(texte))) par.set(h, [...(par.get(h) ?? []), chemin]);
  }
  return [...par]
    .filter(([, c]) => c.length > 1)
    .map(
      ([h, c]) =>
        `horodatage de migration ${h} réservé par plusieurs cartes ouvertes (${c.join(', ')}) : une carte prend le suivant libre, après la dernière migration de develop et les réservations des autres cartes`,
    );
}

/** Ce que les fiches de `docs/agents/` doivent porter pour que les skills de la chaîne lisent le dépôt. */
export const SECTIONS_TRACKER = ['Réserver un ticket', 'Un ticket prêt pour agent', 'Archivage'];
export const VALEURS_TRIAGE = ['en cours — <branche>', 'Fait — PR #<n>'];

/**
 * Contrôle des fiches `docs/agents/issue-tracker.md` et `triage-labels.md` : celles du skill
 * `tickets`, pas celles d'origine de `setup-matt-pocock-skills`. Rejouer ce dernier les réécrit
 * sans la réservation, l'archivage ni le ticket prêt pour agent, et rien d'autre ne le verrait :
 * les skills `chantier`, `sujet` et `fusionner` renvoient à ces sections par leur titre.
 * `issueTracker` et `triageLabels` : le texte de chaque fiche, ou null si elle manque.
 */
export function ecartsFiches({ issueTracker, triageLabels }) {
  const erreurs = [];
  const remede = 'rejouer `/maj-skills:tickets poser` (la fiche a été réécrite, sans doute par setup-matt-pocock-skills)';
  if (issueTracker === null) erreurs.push('docs/agents/issue-tracker.md absente : `/maj-skills:tickets poser`');
  else
    for (const titre of SECTIONS_TRACKER)
      if (!new RegExp(`^## ${titre}`, 'm').test(issueTracker)) erreurs.push(`docs/agents/issue-tracker.md : section « ${titre} » absente — ${remede}`);
  if (triageLabels === null) erreurs.push('docs/agents/triage-labels.md absente : `/maj-skills:tickets poser`');
  else
    for (const valeur of VALEURS_TRIAGE)
      if (!triageLabels.includes(valeur)) erreurs.push(`docs/agents/triage-labels.md : valeur « ${valeur} » absente — ${remede}`);
  return erreurs;
}
