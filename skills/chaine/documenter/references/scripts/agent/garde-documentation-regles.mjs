/**
 * Règles pures du hook `garde-documentation.mjs` : un fichier de documentation ne s'écrit que dans une session qui a
 * chargé le skill `documenter`. Aucune entrée-sortie ici : les lectures sont passées en paramètres, tout s'éprouve.
 *
 * Les chemins de documentation ne sont pas recopiés ici : ce sont les `paths:` de l'en-tête de la fiche
 * `.claude/rules/documentation.md`, lus à chaque appel. Sans fiche, ou sans `paths:` lisibles, rien n'est gardé : le
 * hook ne vaut que dans un dépôt qui a posé sa fiche.
 */
import { existsSync, lstatSync, readFileSync } from 'node:fs';
import { dirname, isAbsolute, join, normalize, relative, resolve, sep } from 'node:path';

/** La fiche dont les `paths:` disent ce qui est de la documentation. */
export const FICHE = '.claude/rules/documentation.md';
/** Les noms sous lesquels le skill compte comme chargé : celui du plugin, et le nom local d'un dépôt qui garde le sien. */
export const SKILLS = ['maj-skills:documenter', 'documenter'];
/** La consigne, en une ligne. */
export const CONSIGNE = 'charge le skill maj-skills:documenter (outil Skill), lis la fiche et suis-le, puis recommence';

/**
 * Un chemin que le hook accepte de lire : absolu, déjà normalisé (aucun `..`), et soit une transcription `.jsonl`, soit
 * la fiche `.claude/rules/documentation.md` d'un dépôt. Les transcriptions vivent hors du dépôt (sous le dossier de
 * Claude Code) : la borne est la forme du fichier, pas une racine.
 */
export function lectureAdmise(chemin) {
  if (typeof chemin !== 'string' || chemin === '' || chemin.includes('\0') || !isAbsolute(chemin)) return false;
  if (normalize(chemin) !== chemin || chemin.split(/[\\/]/).includes('..')) return false;
  return chemin.endsWith('.jsonl') || chemin.endsWith(`${sep}${FICHE.split('/').join(sep)}`);
}

/** Lit un chemin admis (`lectureAdmise`), fichier ordinaire seulement, jamais un lien symbolique suivi ; lève sinon. */
export function lireAdmis(chemin) {
  if (!lectureAdmise(chemin)) throw new Error(`lecture refusée : ${chemin}`);
  if (!existsSync(chemin) || !lstatSync(chemin).isFile()) throw new Error(`pas un fichier ordinaire : ${chemin}`);
  return readFileSync(chemin, 'utf8');
}

/** Les motifs `paths:` de l'en-tête d'une fiche, ou `null` s'ils ne se lisent pas. */
export function motifsDeFiche(texte) {
  const entete = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/.exec(String(texte))?.[1];
  if (!entete) return null;
  const lignes = entete.split(/\r?\n/);
  const debut = lignes.findIndex((l) => /^paths:\s*$/.test(l));
  if (debut === -1) return null;
  const motifs = [];
  for (const l of lignes.slice(debut + 1)) {
    const m = /^\s+-\s+["']?([^"']+?)["']?\s*$/.exec(l);
    if (!m) break;
    motifs.push(m[1]);
  }
  return motifs.length > 0 ? motifs : null;
}

/** Un motif glob (`**`, `*`, `?`) en expression régulière ancrée, sur un chemin à barres obliques. */
export function globEnRegex(motif) {
  let re = '';
  for (let i = 0; i < motif.length; i++) {
    const c = motif[i];
    if (c === '*' && motif[i + 1] === '*') {
      if (motif[i + 2] === '/') {
        re += '(?:.*/)?';
        i += 2;
      } else {
        re += '.*';
        i += 1;
      }
    } else if (c === '*') re += '[^/]*';
    else if (c === '?') re += '[^/]';
    else re += c.replace(/[.+^${}()|[\]\\]/g, '\\$&');
  }
  return new RegExp(`^${re}$`);
}

/** Le chemin relatif à la racine d'un dépôt relève-t-il de la documentation ? */
export function estDocumentation(cheminRelatif, motifs) {
  const c = cheminRelatif.split(sep).join('/');
  if (c.startsWith('../') || c === '..') return false;
  return motifs.some((m) => globEnRegex(m).test(c));
}

/**
 * La transcription JSONL porte-t-elle un appel de l'outil `Skill` au skill `documenter`, sous l'un des noms de `SKILLS` ?
 * Un appel est une ligne `{"type":"assistant","message":{"content":[{"type":"tool_use","name":"Skill","input":{"skill":"maj-skills:documenter"}}]}}`.
 * Une ligne qui ne se lit pas (la dernière, en cours d'écriture) est sautée ; un appel à un autre skill ne compte pas.
 */
export function skillCharge(transcription, noms = SKILLS) {
  for (const ligne of String(transcription).split('\n')) {
    if (!ligne.includes('"Skill"') || !ligne.includes('documenter')) continue;
    let evenement;
    try {
      evenement = JSON.parse(ligne);
    } catch {
      continue;
    }
    const contenu = evenement?.message?.content;
    if (!Array.isArray(contenu)) continue;
    if (contenu.some((b) => b?.type === 'tool_use' && b.name === 'Skill' && noms.includes(b.input?.skill))) return true;
  }
  return false;
}

/**
 * Les transcriptions à lire : `transcript_path`, `agent_transcript_path` s'il est présent et, dans un sous-agent
 * (`agent_id`) qui ne le donne pas, celle que Claude Code écrit pour lui à côté de la session :
 * `<dossier>/<session_id>/subagents/agent-<agent_id>.jsonl`.
 */
export function transcriptions(entree) {
  const t = [];
  const chaine = (v) => typeof v === 'string' && v !== '';
  // Un identifiant qui sert à bâtir un chemin n'a ni barre oblique ni `..` : sinon il n'en bâtit aucun.
  const identifiant = (v) => chaine(v) && /^[A-Za-z0-9_-]+$/.test(v);
  if (chaine(entree?.transcript_path)) t.push(entree.transcript_path);
  if (chaine(entree?.agent_transcript_path)) t.push(entree.agent_transcript_path);
  else if (identifiant(entree?.agent_id) && chaine(entree?.transcript_path)) {
    const session = chaine(entree.session_id) ? entree.session_id : entree.transcript_path.split(/[\\/]/).pop().replace(/\.jsonl$/, '');
    if (identifiant(session)) t.push(join(dirname(entree.transcript_path), session, 'subagents', `agent-${entree.agent_id}.jsonl`));
  }
  return [...new Set(t)];
}

/** Racine du dépôt qui contient le chemin : le plus proche ancêtre qui porte `.git`, ou `null`. */
export function racineDuDepot(cheminAbsolu, existe) {
  let d = dirname(cheminAbsolu);
  for (;;) {
    if (existe(join(d, '.git'))) return d;
    const parent = dirname(d);
    if (parent === d) return null;
    d = parent;
  }
}

/**
 * Décision du hook. `entree` : l'objet JSON lu sur stdin. `io` : `lire(chemin)` (lève si illisible), `existe(chemin)`,
 * `racineProjet` (la racine que Claude Code annonce). Rend `null` (permis) ou le message du refus, en une ligne.
 */
export function decisionDocumentation(entree, { lire, existe, racineProjet }) {
  const objet = (v) => typeof v === 'object' && v !== null && !Array.isArray(v);
  if (!objet(entree) || !objet(entree.tool_input)) return `entrée de hook illisible : refusé ; ${CONSIGNE}`;
  const vise = entree.tool_input.file_path ?? entree.tool_input.notebook_path;
  if (typeof vise !== 'string' || vise === '')
    return `entrée de hook illisible (tool_input.file_path ou notebook_path, un chemin, attendu) : refusé ; ${CONSIGNE}`;
  const base = typeof entree.cwd === 'string' && entree.cwd !== '' ? entree.cwd : racineProjet;
  const absolu = isAbsolute(vise) ? vise : resolve(base, vise);
  // Le dépôt du fichier, worktree compris : sa fiche y est lue. Hors de tout dépôt, la racine du projet si le fichier
  // y est ; sinon rien n'est gardé.
  const dansProjet = !relative(racineProjet, absolu).startsWith('..') && !isAbsolute(relative(racineProjet, absolu));
  const racine = racineDuDepot(absolu, existe) ?? (dansProjet ? racineProjet : null);
  if (!racine) return null;
  const fiche = join(racine, FICHE);
  if (!existe(fiche)) return null;
  let motifs;
  try {
    motifs = motifsDeFiche(lire(fiche));
  } catch {
    motifs = null;
  }
  if (!motifs) return null;
  if (!estDocumentation(relative(racine, absolu), motifs)) return null;
  const chemins = transcriptions(entree);
  let illisible = chemins.length === 0;
  for (const chemin of chemins) {
    let texte;
    try {
      texte = lire(chemin);
    } catch {
      illisible = true;
      continue;
    }
    if (skillCharge(texte)) return null;
  }
  return illisible
    ? `transcription de la session illisible, le chargement du skill ne se vérifie pas : refusé ; ${CONSIGNE}`
    : `${relative(racine, absolu).split(sep).join('/')} est de la documentation (paths: de ${FICHE}), écrite sans le skill documenter : ${CONSIGNE}`;
}
