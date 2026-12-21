// =============================================================================
// Revue adversariale exigée au passage du capitaine (ADR « chaîne de production »).
//
// Une PR qui touche du code (apps/, packages/, scripts/, donc les seeds de scripts/db/, e2e/) ou ce que la
// chaîne exécute et lit pour juger (voir `exigeRevue`) n'est éligible que si sa description porte une section
// « Revue de ticket » ou « Revue adversariale » : un titre Markdown hors bloc de code. Règles pures, testées par revue-exigee.test.mjs ; la CLI sert
// passer.sh et sujet.sh.
//
// Une PR qui touche un chemin sensible de la base (`cheminsSensibles`, ou tout chemin si le contrat est illisible)
// porte de plus, dans cette section, la ligne « - `/security-review` : lancée » (ticket 18, `motifSansSecurite`).
//
// Garde-fou ajouté le 20/10 (#844, #939) : une PR dont le titre annonce du code (feat, fix…)
// mais dont le diff ne contient que de la documentation est refusée. Cas vécu : la session pose
// `à-fusionner` pendant que son pre-push, long, n'a pas encore poussé le code ; la boucle squashe
// alors la seule ligne Status du commit de réservation et le code reste sur la branche.
//
// Usage : printf '%s\n' "$fichiers" | node revue-exigee.mjs "$corps" ["$titre"] ["<base>"]
//         printf '%s\n' "$fichiers" | node revue-exigee.mjs "$corps" "$titre" "origin/<base>" --ouverte <date> --tete <sha> --branche <tête> --commentaires <fichier>
// En module : `motifsDuCapitaine` (tous les motifs, dans l'ordre de la CLI), `lireBase` et `regimeDeLaPr`, que le check
// `pr-titre` du socle de la chaîne appelle (ticket 16, lot 5a).
// `<base>` : la branche que la PR vise (`origin/develop`, `origin/sujet/<nom>`) ; ses `cheminsSensibles` et son
// fichier des critères s'ajoutent au plancher (`lireBase`). Sans elle, le plancher seul.
// Sortie 0 éligible · 1 non éligible, motif sur la sortie standard.
//
// Le régime d'une PR (A-97, lot 5a). Avec `--ouverte` (le `created_at` de la PR), la CLI lit d'abord le régime sur
// `<base>` (`regimeDeLaPr`) et l'écrit en première ligne de sa sortie standard : `régime 7`, `régime 8` (puis le motif,
// sortie 1), ou `régime 8 : tour <k> validé au sommet <sha>` (sortie 0). En régime 7, elle juge comme sans l'option.
// En régime 8 (A-91, A-105, A-107), la section de revue et la ligne `/security-review` du corps ne sont plus lues : le verdict les remplace. La
// PR veut un tour validé pour le contenu de `--tete`, au sens de la règle 2 du Relecteur (`tourValide` de
// `decision-relecteur.mjs`, la même fonction), sur les mêmes faits que lui : `--commentaires`, un fichier JSON, le
// tableau de TOUS les commentaires de la PR (toutes pages, jamais en argument : un argument trop long est refusé par le
// système) ; le chemin sensible, lu sur le diff reçu avec le contrat de la base (`cheminSensible`, `lireBase`) ; le nombre
// de verdicts exigés, lu dans la distribution du tour qui juge (` — exigés <n>`, que le Relecteur écrit : une seule
// source, 9.37.0), et pour un tour distribué sans lui, `double-relecture.mjs` de `origin/<base>`, jamais celui d'à côté,
// qui peut être celui de la branche de la PR ; « même contenu propre » de chaque sommet de tour avec `--tete`
// (`meme-contenu.sh`, à côté). Qui appelle a relu `origin/<base>`, `origin/develop` et les `origin/sujet/*` juste avant.
// Le titre de code sur de la documentation seule reste jugé (`motifTitreSansCode`).
// `--sans-verdict`, après les quatre options (le pré-contrôle de la session auteur, `pre-controle.sh`) : en régime 8, la
// CLI juge tout ce qui précède le verdict, puis sort en 0 sur `régime 8 : pré-contrôle, verdict non lu (la relecture le
// rendra)`, sans lire les commentaires. En régime 7, l'option ne change rien.
// Relecture suspendue (`relecture.mode` à `suspendue` sur la base, décisions du produit du 2026-12-09 et du 2026-12-10) :
// en régime 8, la CLI juge les motifs du régime 7 (la section « Revue de ticket » exigée pour une PR qui touche un chemin
// qui exige la revue, une PR de pure documentation en étant dispensée ; la ligne `/security-review` sur un chemin
// sensible, hors dispense `securityReview: livraison` d'une sous-PR ; le titre), puis sort en 0 sur `régime 8 :
// relecture suspendue, verdict non exigé (…)`, avec ou sans `--sans-verdict`, sans lire les commentaires.
// Sortie 21 : lecture illisible (clé `relecture` mal formée, date d'ouverture, commentaires, marque presque à la forme,
// « double relecture exigée » ou « même contenu propre » illisibles) ; la cause sur la sortie standard. Le capitaine
// saute alors la PR sans la renvoyer (A-113) : son auteur n'y peut rien. Sortie 2 : options mal formées. Sortie 3 : en
// régime 8, l'outil en panne (un calcul absent à côté, une exception, ou un calcul sorti en 69 : un outil de la chaîne
// manque au poste, git plus ancien que 2.41, `jq` absent, A-192 point 1) : jamais un refus, jamais une lecture illisible.
// =============================================================================

import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// Ce qui exige la revue, lu sur le chemin décité, en NFC et en minuscules (`cheminLu`) :
//   - le code : apps/, packages/, scripts/, e2e/ ;
//   - un fichier de code exécutable à toute profondeur (`.js .mjs .cjs .ts .mts .cts .jsx .tsx .sh .bash .zsh
//     .py .rb .pl .ps1 .php`) et un nom de configuration à toute profondeur (`*.config.*`, `*rc`, `*rc.*`) :
//     lint-staged, Prettier ou ESLint prennent la configuration la plus proche du fichier, et l'exécutent au
//     `pre-commit` du capitaine (`docs/lint-staged.config.mjs`) ;
//   - un segment qui commence par un point, sauf un `.gitkeep` : `.github/` (la CI et ses actions, que la PR
//     elle-même fait tourner), `.husky/` (les hooks git, joués chez le capitaine), `.claude/` (hooks d'agent,
//     règles, contrat de la chaîne), `.npmrc`, `.pnpmfile.cjs` (lus par `pnpm install`), `.nvmrc`,
//     `.prettierrc`, `.gitattributes` (un `-diff` cache un fichier au diff relu) ;
//   - un fichier à la racine, hors Markdown : `package.json` (`prepare`, `postinstall`, les commandes des
//     gates), `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `turbo.json`, `tsconfig*.json`, `eslint.config.*`,
//     `vitest.config.*`, `commitlint.config.*`, `playwright.config.*` ;
//   - un `package.json`, `package.json5`, `package.yaml` ou `package.yml` à toute profondeur : ses scripts tournent au `pnpm install` dès que l'espace de travail
//     l'inclut.
//   - ce que l'agent lit pour travailler et pour relire : un `CLAUDE.md` ou `CLAUDE.local.md` à toute profondeur,
//     `docs/agents/`, le fichier des critères de la revue (`criteresRevue` du contrat de la base,
//     `docs/agents/criteres-revue.md` sans lui) ;
//   - un chemin sensible du projet (`cheminsSensibles` du contrat de la base).
// Un index généré en Markdown n'exige pas la revue, où qu'il vive (`scripts/`, `apps/`, `docs/agents/`) : le chemin
// exact (non cité par git, NFC, sans repli de casse) d'une entrée littérale à `commande` de la liste des index de la
// base, qui finit par `.md` ; le capitaine le régénère en mettant la PR à jour. Un index qui n'est pas du Markdown
// l'exige (du code peut le lire). La dispense ne passe jamais avant un contrat illisible, une citation mal formée, un
// segment à point, un `CLAUDE.md`, le fichier des critères ni un chemin sensible.
// Le contrat se lit dans la base, jamais dans l'arbre de la PR : sinon une PR retirerait elle-même son chemin. Une
// base de sujet ajoute le contrat d'origin/develop : un sujet en retard ne perd pas un chemin déclaré depuis.
// Les chemins sensibles gardent leur rôle : contre-revue et `/security-review` en plus. Ceux du gabarit sont
// aussi dans le plancher (scripts/depot.test.mjs du plugin).
const CODE = /^(apps|packages|scripts|e2e)\//;
const EXECUTABLE = /\.(js|mjs|cjs|ts|mts|cts|jsx|tsx|sh|bash|zsh|py|rb|pl|ps1|php)$/;
const CONFIGURATION = /(^|\/)[^/]*\.config\.[^/]+$/;
const RC = /(^|\/)\.?[^/]*rc(\.[^/]+)?$/;
const CLAUDE_MD = /(^|\/)claude(\.local)?\.md$/;
// Comparable : NFC (macOS écrit souvent en NFD), majuscules puis minuscules (`ſ` se lit `s`), pour les chemins comme pour les motifs.
const comparable = (s) => s.normalize('NFC').toUpperCase().toLowerCase();
const DOCS_AGENTS = /^docs\/agents\//;
const CRITERES_DEFAUT = 'docs/agents/criteres-revue.md';
/** Contexte d'une PR sans base lue : le plancher seul. */
export const SANS_BASE = Object.freeze({ sensibles: [], criteres: [CRITERES_DEFAUT], generes: [], illisible: null });
const SEGMENT_A_POINT = /(^|\/)\.(?!gitkeep$)/;
const RACINE_HORS_MARKDOWN = /^[^/]+$/;
const PACKAGE_JSON = /(^|\/)package\.(json|json5|ya?ml)$/;
const ECHAPPEMENTS = { a: 7, b: 8, t: 9, n: 10, v: 11, f: 12, r: 13, '"': 34, '\\': 92 };

/**
 * Chemin d'une ligne de `git diff --name-only`, comparable : guillemets de git retirés (`core.quotePath` ; git
 * cite encore, même à `false`, un chemin qui porte `"`, `\`, une tabulation ou un saut de ligne), en minuscules
 * (sur un système de fichiers insensible à la casse, macOS ou Windows, `Apps/` est `apps/`). Une ligne citée
 * mal formée rend `null` : jamais lue comme un chemin de documentation.
 */
export function cheminLu(ligne) {
  const f = ligne.trim();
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

/**
 * Motif de chemin (`**` = tout, y compris zéro dossier avant `/` ; `*` = un segment) → expression régulière.
 * Copie de `regexDuMotif` du gate `tickets` (`tickets-regles.mjs`), comme `chemins-sensibles.mjs` ;
 * `revue-exigee.test.mjs` garde la parité.
 */
function regexDuMotif(motif) {
  const complet = motif.endsWith('/') ? `${motif}**` : motif;
  const re = complet.replace(/\*\*\/|\*\*|\*|[.+?^${}()|[\]\\]/g, (m) => {
    if (m === '**/') return '(?:.*/)?';
    if (m === '**') return '.*';
    if (m === '*') return '[^/]*';
    return `\\${m}`;
  });
  return new RegExp(`^${re}$`, 's');
}
/**
 * Contexte de la base : `cheminsSensibles` et `criteresRevue` de `.claude/chaine.json`, et les index générés
 * déclarés en littéral avec une `commande` (`scripts/docs/index-generes.json`), lus sur `<ref>` (`lire(ref,
 * chemin)` rend le contenu, `null` pour un fichier absent, lève si la base ne se lit pas). Sans contrat : le
 * plancher et le fichier des critères par défaut. Base introuvable, contrat illisible ou mal formé :
 * `illisible` (tout chemin exige alors la revue, jamais une garde ouverte). Liste des index illisible : aucun
 * index Markdown n'est dispensé (plus strict). Une base de sujet (`origin/sujet/<nom>`) ajoute le
 * contrat d'`origin/develop` : union des chemins sensibles et des fichiers des critères, et seuls les index des
 * deux listes restent retirés.
 */
export function lireBase(ref, lire = lireGit) {
  try {
    const base = lireUne(ref, lire);
    if (!/^(origin\/)?sujet\//.test(ref)) return base;
    const develop = lireUne('origin/develop', lire);
    return {
      sensibles: [...base.sensibles, ...develop.sensibles],
      criteres: [...new Set([...base.criteres, ...develop.criteres])],
      generes: base.generes.filter((g) => develop.generes.includes(g)),
      illisible: null,
    };
  } catch (e) {
    return { ...SANS_BASE, illisible: `contrat de ${e.ref ?? ref} illisible (${e.message})` };
  }
}

function lireUne(ref, lire) {
  try {
    const contrat = lire(ref, '.claude/chaine.json');
    let sensibles = [];
    let criteres = CRITERES_DEFAUT;
    if (contrat !== null) {
      const c = JSON.parse(contrat);
      const s = c?.cheminsSensibles ?? [];
      if (!Array.isArray(s) || s.some((m) => typeof m !== 'string')) throw new Error('`cheminsSensibles` doit être une liste de motifs');
      if (c?.criteresRevue !== undefined && (typeof c.criteresRevue !== 'string' || c.criteresRevue.trim() === ''))
        throw new Error('`criteresRevue` doit être un chemin');
      sensibles = s;
      criteres = c?.criteresRevue ?? CRITERES_DEFAUT;
    }
    let generes = [];
    try {
      const index = lire(ref, 'scripts/docs/index-generes.json');
      if (index !== null)
        generes = (JSON.parse(index).index ?? [])
          .filter((e) => typeof e?.chemin === 'string' && !e.chemin.includes('*') && typeof e.commande === 'string' && e.commande.trim() !== '')
          .map((e) => e.chemin);
    } catch {
      generes = [];
    }
    return { sensibles, criteres: [criteres], generes, illisible: null };
  } catch (e) {
    e.ref = ref;
    throw e;
  }
}

function lireGit(ref, chemin) {
  const git = (...a) => execFileSync('git', a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  git('rev-parse', '--verify', '-q', `${ref}^{commit}`);
  try {
    git('cat-file', '-e', `${ref}:${chemin}`);
  } catch {
    return null;
  }
  return git('show', `${ref}:${chemin}`);
}

/** Premier chemin du diff qui exige la revue, tel que git l'écrit, ou `null`. `base` : `lireBase`, ou `SANS_BASE`. */
export function cheminExige(fichiers, base = SANS_BASE) {
  const sensibles = base.sensibles.map((m) => regexDuMotif(comparable(m)));
  // Index généré en Markdown : le chemin exact de l'index (NFC, sans repli de casse), jamais un autre fichier qui se replie dessus.
  const generes = new Set(base.generes.map((g) => g.replace(/^\.\//, '').normalize('NFC')).filter((g) => g.endsWith('.md')));
  const criteres = new Set(base.criteres.map((c) => comparable(c.replace(/^\.\//, ''))));
  return (
    fichiers.find((f) => {
      if (f.trim() === '') return false;
      const c = cheminLu(f);
      if (base.illisible !== null || c === null || SEGMENT_A_POINT.test(c) || CLAUDE_MD.test(c) || criteres.has(c) || sensibles.some((re) => re.test(c)))
        return true;
      if (!f.trim().startsWith('"') && generes.has(f.trim().normalize('NFC'))) return false;
      return (
        CODE.test(c) ||
        (RACINE_HORS_MARKDOWN.test(c) && !c.endsWith('.md')) ||
        PACKAGE_JSON.test(c) ||
        EXECUTABLE.test(c) ||
        CONFIGURATION.test(c) ||
        RC.test(c) ||
        DOCS_AGENTS.test(c)
      );
    }) ?? null
  );
}

/** Le diff touche-t-il un chemin qui exige la revue ? */
export function exigeRevue(fichiers, base = SANS_BASE) {
  return cheminExige(fichiers, base) !== null;
}

/**
 * La relecture simple d'une PR de pure documentation (`relecture.documentationSimple` du contrat de la base) : vrai
 * quand le réglage vaut `true` et que le diff propre n'exige pas la revue (`exigeRevue`, la définition du périmètre
 * d'une PR de documentation). `double-relecture.mjs` reçoit alors `--documentation-simple` : un seul verdict, même si
 * le diff touche le fichier d'une règle haute ou un ticket qui en cite une, sauf la descente d'une règle haute. Une PR
 * qui touche du code garde le calcul entier. Le Relecteur et le capitaine l'appellent tous deux. Motif : la criticité
 * porte sur le code qui réalise la règle ou la prouve, et la double relecture se fait sur la PR de code ; l'énoncé
 * d'une règle est validé par le produit, qui reste la garde du sens.
 */
export function relectureSimple({ documentationSimple, fichiers, base = SANS_BASE }) {
  return documentationSimple === true && !exigeRevue(fichiers, base);
}

/**
 * Les valeurs du réglage `relecture.double` : `sensibles` (le défaut : deux relectures pour un chemin sensible, une
 * migration, un ticket `Relecture: double`, et les gardes du calcul) ou `criticite` (l'ancien calcul, la criticité haute
 * en plus). Le calcul vit dans `double-relecture.mjs`, qui lit le contrat lui-même ; ici, la forme seule.
 */
export const MODES_DOUBLE = Object.freeze(['sensibles', 'criticite']);
/** `relecture.plafondTours` par défaut : deux tours comptés pour une PR de documentation, trois pour une PR de code. */
export const PLAFOND_TOURS = Object.freeze({ documentation: 2, code: 3 });

/** Les valeurs du réglage `relecture.securityReview` : `pr` (le défaut) ou `livraison`. */
export const SECURITY_REVIEW = Object.freeze(['pr', 'livraison']);

/**
 * Les valeurs de l'interrupteur `relecture.mode` (décisions du produit du 2026-12-09 et du 2026-12-10) : `active` (le
 * défaut, sans la sous-clé) ou `suspendue`. Suspendue, la PR reste en régime 8 (ses gardes), mais aucun verdict n'est
 * exigé : sa section de revue se juge comme en régime 7 (`motifsDuCapitaine`), la session qui la livre joue sa revue de
 * ticket (PR de code), les tests que demande la criticité et `pnpm check`, puis pose `à-fusionner` ; le Relecteur ne
 * distribue rien, une session de relecture s'arrête. Une autre valeur rend la clé illisible.
 */
export const MODES_RELECTURE = Object.freeze(['active', 'suspendue']);

/**
 * La ligne `/security-review: lancée` est-elle exigée dans le verdict d'une PR qui touche un chemin sensible
 * (`sensible`) ? Avec `relecture.securityReview` à `pr` (le défaut), oui, sur chaque PR. À `livraison`, une sous-PR de
 * sujet (base `sujet/<nom>`) en est dispensée : `/security-review` se lance une fois, sur la livraison du sujet (skill
 * `chantier`, phase 5), et la fouille approfondie revient à un outil externe d'analyse ; une PR vers `develop`, hors
 * sujet, la garde. Les critères de sécurité des axes (injection, tenant, secrets, gardes d'authentification) restent
 * joués et bloquants sur chaque PR : seule la commande change de moment. Le Relecteur, le capitaine et la session de
 * relecture l'appellent tous trois.
 */
export function securityReviewExigee({ sensible, securityReview = 'pr', base }) {
  return sensible === true && !(securityReview === 'livraison' && /^(?:origin\/)?sujet\//.test(String(base ?? '')));
}

/** La description a-t-elle un titre « Revue de ticket » ou « Revue adversariale » hors bloc de code ? */
export function aSectionRevue(corps) {
  let dansBloc = false;
  for (const ligne of (corps ?? '').split(/\r?\n/)) {
    if (/^\s{0,3}(```|~~~)/.test(ligne)) {
      dansBloc = !dansBloc;
      continue;
    }
    if (!dansBloc && /^\s{0,3}#{1,6}\s+revue (adversariale|de ticket)\b/i.test(ligne)) return true;
  }
  return false;
}

/** Motif de non-éligibilité, ou null si la PR peut passer. */
export function motifSansRevue({ corps, fichiers, base = SANS_BASE }) {
  const chemin = cheminExige(fichiers, base);
  if (chemin === null || aSectionRevue(corps)) return null;
  if (base.illisible !== null)
    return `sans section « Revue de ticket » ni « Revue adversariale » dans la description, et le ${base.illisible} : la revue est exigée pour tout chemin ; lancer le skill revue-de-ticket (ou revue-adversariale pour une PR sans ticket)`;
  return `sans section « Revue de ticket » ni « Revue adversariale » dans la description alors que la PR touche du code ou ce que la chaîne exécute (${chemin.trim()}) : lancer le skill revue-de-ticket (ou revue-adversariale pour une PR sans ticket)`;
}

/**
 * Ticket 18 : premier chemin du diff qui touche un chemin sensible de la base (`base.sensibles`, avec le moteur de
 * `cheminExige` : sans casse ni forme NFD), tel que git l'écrit, ou `null`. Base illisible : chaque chemin est
 * sensible, comme `chemins-sensibles.mjs` le rend alors ; une citation mal formée aussi (prudence de `cheminExige`).
 * Sans contrat, aucun chemin sensible.
 */
export function cheminSensible(fichiers, base = SANS_BASE) {
  const sensibles = base.sensibles.map((m) => regexDuMotif(comparable(m)));
  return (
    fichiers.find((f) => {
      if (f.trim() === '') return false;
      if (base.illisible !== null) return true;
      if (sensibles.length === 0) return false;
      const c = cheminLu(f);
      return c === null || sensibles.some((re) => re.test(c));
    }) ?? null
  );
}

/** Un titre de section « Revue de ticket » ou « Revue adversariale » : son niveau (le nombre de `#`). */
const TITRE_REVUE = /^\s{0,3}(#{1,6})\s+revue (adversariale|de ticket)\b/i;
const TITRE = /^\s{0,3}(#{1,6})(\s|$)/;
const CLOTURE = /^\s{0,3}(```|~~~)/;
/**
 * La ligne des gabarits (`section-pr.md` de revue-de-ticket et revue-adversariale), telle qu'ils l'écrivent :
 * « - `/security-review` : lancée (chemins : …) ». Puce `-`, `*` ou `+` ; accents graves facultatifs ; blancs libres
 * (insécables compris) autour des deux-points ; « lancée » suivi d'un blanc, d'une parenthèse, d'une ponctuation
 * finale ou de la fin de ligne (`\b` ne vaut rien après `é` en JavaScript). Lue en NFC, sans casse.
 */
const LIGNE_SECURITE = /^\s*[-*+]\s+`?\/security-review`?\s*:\s*lancée(?=[\s(.,;:!?…]|$)/iu;
/**
 * Un gabarit recopié sans choisir : la branche « non requise » laissée (`| non requise`, `/ non requise`), ou la
 * parenthèse « (chemins : …) » vide ou laissée en `…` / `...`. Des points de suspension dans la prose comptent.
 */
const nonRemplie = (ligne) => {
  if (/[|/]\s*non requise/iu.test(ligne)) return true;
  const chemins = /\(\s*chemins\s*:([^)]*)\)/iu.exec(ligne);
  return chemins !== null && (chemins[1].trim() === '' || /…|\.\.\./u.test(chemins[1]));
};

/**
 * Le texte d'une ligne sans ses commentaires HTML, et `ouvert` si un `<!--` y reste sans sa fermeture (le texte
 * s'arrête alors avant lui). Coupé par `indexOf`, sans motif : chaque `<!--` … `-->` est retiré et le reste recollé,
 * puis on recommence tant qu'un `<!--` subsiste, recollage compris (`<!<!-- x -->--` se relit `<!--`).
 */
function sansCommentaires(ligne) {
  let texte = ligne;
  for (;;) {
    const ouvre = texte.indexOf('<!--');
    if (ouvre < 0) return { texte, ouvert: false };
    const ferme = texte.indexOf('-->', ouvre + 4);
    if (ferme < 0) return { texte: texte.slice(0, ouvre), ouvert: true };
    texte = texte.slice(0, ouvre) + texte.slice(ferme + 3);
  }
}

/**
 * Vrai si une ligne « - `/security-review` : lancée » se tient dans une section « Revue de ticket » ou « Revue
 * adversariale » : après son titre, avant le titre suivant de niveau égal ou supérieur, hors bloc de code et hors
 * commentaire HTML (`<!-- … -->`, sur une ou plusieurs lignes, non fermé compris), et remplie (ni « | non requise »
 * ni parenthèse « (chemins : …) » vide ou laissée en `…` ; des points de suspension dans la prose comptent).
 */
export function aLigneSecurite(corps) {
  let dansBloc = false;
  let dansCommentaire = false;
  let niveau = 0;
  for (const ligneLue of (corps ?? '').normalize('NFC').split(/\r?\n/)) {
    let brute = ligneLue;
    if (!dansBloc) {
      if (dansCommentaire) {
        const fin = brute.indexOf('-->');
        if (fin < 0) continue;
        brute = brute.slice(fin + 3);
        dansCommentaire = false;
      }
      ({ texte: brute, ouvert: dansCommentaire } = sansCommentaires(brute));
    }
    if (CLOTURE.test(brute)) {
      dansBloc = !dansBloc;
      continue;
    }
    if (dansBloc) continue;
    const revue = TITRE_REVUE.exec(brute);
    if (revue) {
      niveau = revue[1].length;
      continue;
    }
    const titre = TITRE.exec(brute);
    if (titre) {
      if (titre[1].length <= niveau) niveau = 0;
      continue;
    }
    if (niveau > 0 && LIGNE_SECURITE.test(brute) && !nonRemplie(brute)) return true;
  }
  return false;
}

/**
 * Ticket 18 (`A-31`) : une PR qui touche un chemin sensible porte, dans sa section de revue, la ligne
 * « `/security-review` : lancée ». Motif de non-éligibilité, ou `null`. La ligne est déclarative : elle se voit et
 * se renvoie, elle ne se prouve pas. Jouée après `motifSansRevue` : une PR sans section reçoit d'abord ce motif-là.
 */
export function motifSansSecurite({ corps, fichiers, base = SANS_BASE }) {
  const chemin = cheminSensible(fichiers, base);
  if (chemin === null || aLigneSecurite(corps)) return null;
  const ou = base.illisible !== null ? `${chemin.trim()} ; le ${base.illisible} : tout chemin est sensible` : chemin.trim();
  return `section de revue sans la ligne « /security-review : lancée » alors que la PR touche un chemin sensible (${ou}) : lancer la skill /security-review sur ce sommet, puis écrire la ligne dans la section`;
}

const TYPES_AVEC_CODE = /^(feat|fix|refactor|perf)(\([^)]*\))?!?:/;

/** Le titre annonce du code alors que le diff ne contient que de la documentation ? */
export function motifTitreSansCode({ titre, fichiers }) {
  const t = (titre ?? '').trim();
  const m = TYPES_AVEC_CODE.exec(t);
  if (!m || /^(docs?)$/i.test((m[2] ?? '').replace(/[()]/g, ''))) return null;
  const liste = fichiers.map((f) => f.trim()).filter(Boolean);
  if (liste.length === 0 || !liste.every((f) => f.startsWith('docs/'))) return null;
  return `titre « ${m[1]} » mais le diff ne contient que de la documentation (${liste.length} fichier(s) sous docs/) : le code est-il poussé ? Poser à-fusionner après le dernier push (le pre-push est long), ou retitrer en docs:`;
}

/**
 * Ticket 16 : les motifs de non-éligibilité du capitaine, tous, dans l'ordre où la CLI les juge (section de revue,
 * ligne `/security-review`, titre de code sur de la documentation seule) ; `[]` si la PR peut passer. La CLI rend
 * le premier ; le check `pr-titre` du socle les rend tous, sans recopier la règle.
 */
export function motifsDuCapitaine({ corps, titre, fichiers, base = SANS_BASE, regime = 7, suspendue = false, securityReview = 'pr', nomBase = '' }) {
  // Régime 8 (lot 5a) : la section de revue et sa ligne `/security-review` ne se lisent plus, le verdict les remplace.
  if (regime === 8 && !suspendue) return [motifTitreSansCode({ titre, fichiers })].filter((m) => m !== null);
  // Relecture suspendue (`relecture.mode`, décision du produit du 2026-12-10) : plus de verdict, donc la section de revue
  // se lit comme en régime 7 : exigée pour toute PR qui touche un chemin qui exige la revue (`exigeRevue`), une PR de pure
  // documentation en est dispensée ; sa ligne `/security-review` sur un chemin sensible, sauf la dispense de
  // `securityReview: livraison` pour une sous-PR de sujet (`securityReviewExigee`, `nomBase` : la base de la PR).
  const securite = regime === 8 && !securityReviewExigee({ sensible: true, securityReview, base: nomBase }) ? null : motifSansSecurite({ corps, fichiers, base });
  return [motifSansRevue({ corps, fichiers, base }), securite, motifTitreSansCode({ titre, fichiers })].filter((m) => m !== null);
}

// ── Le régime d'une PR, et son verdict (relecture indépendante, lot 5a) ──────────────────────────────────────────
const EFFORTS = ['low', 'medium', 'high', 'xhigh', 'max'];
const MODELES = ['opus', 'sonnet'];
const DEPUIS = /^\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d(?:\.\d{1,3})?)?Z$/;
/**
 * La clé `relecture` d'un contrat `.claude/chaine.json`, son texte (`null` : pas de fichier) : `null` sans fichier ou
 * sans clé (régime 7), `'illisible'` pour une clé mal formée ou un JSON illisible, sinon `{ depuis, documentationSimple,
 * securityReview }`, `depuis` en millisecondes, `documentationSimple` un booléen (`false` sans le réglage),
 * `securityReview` `pr` ou `livraison` (`pr` sans le réglage), et `suspendue: true` quand `mode` vaut `suspendue`, seulement
 * alors (`MODES_RELECTURE`, `active` sans le réglage).
 * La forme est celle que le Relecteur lit (`contrat` de `relecteur.mjs`, A-179) : `depuis` en UTC, `Z`, avec ou sans
 * millisecondes, un instant qui existe ; `delai`, des minutes, un entier, 1 ou plus ; `ordinaire` et `sensible`,
 * `{ modele: opus | sonnet, effort: low | medium | high | xhigh | max }` ; `documentationSimple`, facultatif, un
 * booléen (`relectureSimple`) ; `securityReview`, facultatif, `pr` ou `livraison` (`securityReviewExigee`) ; `double`,
 * facultatif, `sensibles` ou `criticite` (`MODES_DOUBLE`) ; `plafondTours`, facultatif, `{ documentation, code }`, chacun
 * un entier, 1 ou plus, aucune autre clé (`PLAFOND_TOURS` en donne les défauts) ; `tailleDocumentation`, facultatif,
 * `{ fichiers }`, un entier, 1 ou plus, aucune autre clé, sans défaut : leur forme seule, le capitaine ne
 * s'en sert pas (`double-relecture.mjs` lit `double`, le Relecteur `plafondTours`) ; `mode`, facultatif, `active` ou
 * `suspendue` (`MODES_RELECTURE`). Une clé que le Relecteur ne lit pas, le
 * capitaine ne la lit pas non plus : la PR n'est alors ni relue, ni fusionnée.
 */
export function lireCleRelecture(texte) {
  if (texte === null) return null;
  let c;
  try {
    c = JSON.parse(texte);
  } catch {
    // Un contrat qui ne se lit pas et ne nomme pas la clé : régime 7, jugé comme avant (`lireBase` le dit illisible).
    return /"relecture"/.test(texte) ? 'illisible' : null;
  }
  if (c === null || typeof c !== 'object' || !Object.hasOwn(c, 'relecture')) return null;
  const r = c.relecture;
  const couple = (x) => x === undefined || (x !== null && typeof x === 'object' && MODELES.includes(x.modele) && EFFORTS.includes(x.effort));
  if (r === null || typeof r !== 'object' || typeof r.depuis !== 'string' || !DEPUIS.test(r.depuis) || !Number.isFinite(Date.parse(r.depuis))) return 'illisible';
  if (r.delai !== undefined && !(Number.isSafeInteger(r.delai) && r.delai >= 1)) return 'illisible';
  if (!couple(r.ordinaire) || !couple(r.sensible)) return 'illisible';
  if (r.documentationSimple !== undefined && typeof r.documentationSimple !== 'boolean') return 'illisible';
  if (r.securityReview !== undefined && !SECURITY_REVIEW.includes(r.securityReview)) return 'illisible';
  if (r.double !== undefined && !MODES_DOUBLE.includes(r.double)) return 'illisible';
  if (r.mode !== undefined && !MODES_RELECTURE.includes(r.mode)) return 'illisible';
  const tours = r.plafondTours;
  const entier = (x) => x === undefined || (Number.isSafeInteger(x) && x >= 1);
  if (tours !== undefined && (tours === null || typeof tours !== 'object' || Array.isArray(tours) || Object.keys(tours).some((k) => !['documentation', 'code'].includes(k)) || !entier(tours.documentation) || !entier(tours.code))) return 'illisible';
  // `tailleDocumentation`, facultatif, `{ fichiers }`, un entier, 1 ou plus, aucune autre clé ; sans elle, pas de contrôle
  // de taille (décision de l'architecte du 2026-12-08, P-79 : aucune valeur par défaut).
  const taille = r.tailleDocumentation;
  if (taille !== undefined && (taille === null || typeof taille !== 'object' || Array.isArray(taille) || Object.keys(taille).some((k) => k !== 'fichiers') || !(Number.isSafeInteger(taille.fichiers) && taille.fichiers >= 1))) return 'illisible';
  return { depuis: Date.parse(r.depuis), documentationSimple: r.documentationSimple === true, securityReview: r.securityReview ?? 'pr', ...(r.mode === 'suspendue' ? { suspendue: true } : {}) };
}

/**
 * Le régime d'une PR (A-97) : 8 quand sa base, `develop` ou `sujet/<nom>` et celle-là seule, porte la clé `relecture`
 * et que la PR a été ouverte strictement après `depuis` ; 7 sinon, une base hors de la chaîne comprise (comme le
 * Relecteur, qui ne la regarde pas). `base` : un nom de branche, ou `origin/<branche>` ; `ouverte` : le `created_at` de
 * la PR. Rend `{ regime: 7 }`, `{ regime: 8, documentationSimple, securityReview }` (les réglages de la clé ; `suspendue:
 * true` en plus quand `relecture.mode` vaut `suspendue`, et seulement alors : rien ne change pour un contrat sans `mode`),
 * ou `{ illisible }`, sa cause : contrat qui ne se lit pas, clé mal formée, date d'ouverture illisible. `lire(ref, chemin)` : comme pour `lireBase`.
 */
export function regimeDeLaPr({ base, ouverte }, lire = lireGit) {
  const nom = String(base ?? '').replace(/^origin\//, '');
  if (nom !== 'develop' && !/^sujet\/[A-Za-z0-9._-]+$/.test(nom)) return { regime: 7 };
  let texte;
  try {
    texte = lire(`refs/remotes/origin/${nom}`, '.claude/chaine.json');
  } catch (e) {
    return { illisible: `contrat de origin/${nom} illisible (${String(e.message).split('\n')[0]})` };
  }
  const cle = lireCleRelecture(texte);
  if (cle === null) return { regime: 7 };
  if (cle === 'illisible') return { illisible: `clé relecture de origin/${nom}:.claude/chaine.json mal formée` };
  const t = Date.parse(ouverte ?? '');
  if (typeof ouverte !== 'string' || !Number.isFinite(t)) return { illisible: `date d'ouverture de la PR illisible (« ${ouverte ?? ''} »)` };
  if (!(t > cle.depuis)) return { regime: 7 };
  return { regime: 8, documentationSimple: cle.documentationSimple, securityReview: cle.securityReview, ...(cle.suspendue ? { suspendue: true } : {}) };
}

/**
 * Régime 8 (A-91, A-105) : la PR n'entre qu'avec un tour validé pour le contenu de `tete`, la règle 2 du Relecteur
 * jouée par la même fonction (`tourValide`, reçue). `{ tour }` le tour validé, ou `{ motif }`. `LectureIllisible` (des
 * commentaires que le lecteur refuse, une marque presque à la forme, `exiges` ou « même contenu propre » illisible)
 * passe à l'appelant : jamais « validé ». Un `refusé`, un tour en cours, un contenu changé depuis le verdict, un seul
 * verdict quand deux sont exigés, un verdict sans `/security-review: lancée` sur un chemin sensible : le motif.
 */
export function verdictDuCapitaine({ commentaires, tete, exiges, sensible, memeContenu, tourValide, source = null }) {
  const tour = tourValide({ commentaires, tete, exiges, sensible, memeContenu });
  if (tour !== null) return { tour };
  const exigences = [exiges >= 2 ? 'deux verdicts validés de deux sessions exigés' : null, sensible ? 'chemin sensible : `/security-review: lancée` exigée dans le verdict' : null].filter(Boolean);
  return { motif: `aucun tour de relecture validé pour le contenu de ce sommet (${tete.slice(0, 12)})${exigences.length ? ` (${exigences.join(' ; ')})` : ''} : le verdict manque, est refusé ou porte sur un autre contenu${source === null ? '' : ` (nombre de verdicts exigé : ${exiges}, ${source})`}` };
}

/** Vrai quand ce fichier est lancé en ligne de commande : lien symbolique, chemin à espace ou à accent, `--preserve-symlinks-main` compris. */
function estPointEntree() {
  try {
    return realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1]);
  } catch {
    return false;
  }
}

const ICI = dirname(fileURLToPath(import.meta.url));
/** Les options qui suivent les trois arguments : `{ ouverte, tete, branche, commentaires }`, toutes ou aucune ; sinon `null`. */
export function lireOptions(argv) {
  const options = {};
  for (let i = 0; i < argv.length; i += 2) {
    const cle = argv[i];
    if (!['--ouverte', '--tete', '--branche', '--commentaires'].includes(cle) || argv[i + 1] === undefined || cle.slice(2) in options) return null;
    options[cle.slice(2)] = argv[i + 1];
  }
  const n = Object.keys(options).length;
  if (n === 0) return {};
  return n === 4 && /^[0-9a-f]{40}$/.test(options.tete) && options.commentaires !== '' ? options : null;
}

/** Une lecture illisible de la CLI : sa cause, sortie 21. */
class Illisible extends Error {}
/**
 * Un calcul sorti en 69 dit qu'un outil de la chaîne manque au poste (git plus ancien que 2.41, `jq` absent, la grammaire
 * des identifiants introuvable) : il le dirait de chaque PR. Une panne du capitaine (sortie 3), jamais « illisible » (21),
 * qui ferait sauter chaque PR en silence à chaque passage (A-192, point 1). La cause : la première ligne qui n'est pas le
 * seul mot du verdict, sur la sortie d'erreur puis sur la sortie standard (`double-relecture.mjs` écrit la sienne en
 * `# illisible : …`).
 */
function sansOutil(calcul, r) {
  if (r.status !== 69) return;
  const cause = `${r.stderr ?? ''}\n${r.stdout ?? ''}`.split('\n').map((l) => l.replace(/^#\s*(?:illisible\s*:\s*)?/, '').trim()).find((l) => l !== '' && l !== 'illisible');
  throw new Error(`${calcul} : un outil de la chaîne manque au poste (sortie 69) : ${cause ?? 'sans cause écrite'}`);
}
/**
 * Le nombre de verdicts exigés, pour un tour dont aucune distribution ne porte ` — exigés <n>` (écrite avant 9.37.0) :
 * `double-relecture.mjs` **de la base**, lu dans `origin/<base>` et posé dans un dossier temporaire avec la grammaire des
 * identifiants de la base, jamais celui qui est à côté : le capitaine joue ses scripts dans le worktree où il a placé la
 * branche de la PR, et une PR qui modifierait ce calcul changerait sa propre exigence. 1, 2, ou `'illisible'` (le calcul
 * absent de la base compris). `simple` : la PR est de pure documentation en relecture simple (`relectureSimple`) :
 * `--documentation-simple`, seule la descente d'une règle haute (ou un en-tête illisible) en exige encore deux.
 */
function exigesSurLaBase(fichiers, { base, tete, titre, branche, simple = false }) {
  const montrer = (chemin) => spawnSync('git', ['show', `refs/remotes/origin/${base}:${chemin}`], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  const calcul = montrer('scripts/chaine/double-relecture.mjs');
  const grammaire = montrer('scripts/docs/identifiants.mjs');
  // Sans le calcul sur la base : illisible. Sans la grammaire, le calcul sort en 69 (un outil de la chaîne manque) : une panne.
  if (calcul.status !== 0) return 'illisible';
  const dossier = mkdtempSync(join(tmpdir(), 'exiges-de-la-base-'));
  try {
    mkdirSync(join(dossier, 'chaine'));
    mkdirSync(join(dossier, 'docs'));
    writeFileSync(join(dossier, 'chaine/double-relecture.mjs'), calcul.stdout);
    if (grammaire.status === 0) writeFileSync(join(dossier, 'docs/identifiants.mjs'), grammaire.stdout);
    return exigesDe(fichiers, { base, tete, titre, branche, simple, script: join(dossier, 'chaine/double-relecture.mjs') });
  } finally {
    rmSync(dossier, { recursive: true, force: true });
  }
}
/** Le nombre de verdicts exigés par le calcul `script` : 1, 2, ou `'illisible'`. */
function exigesDe(fichiers, { base, tete, titre, branche, simple = false, script }) {
  const r = spawnSync(process.execPath, [script, '--base', base, '--tete', tete, '--titre', titre, '--branche', branche, ...(simple ? ['--documentation-simple'] : [])], {
    input: fichiers.length ? `${fichiers.join('\n')}\n` : '',
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
  sansOutil('double-relecture.mjs', r);
  return r.status === 0 ? 1 : r.status === 20 ? 2 : 'illisible';
}
/** « Même contenu propre » de V et T vers `base` (`meme-contenu.sh`, à côté) : vrai, faux, ou `'illisible'`. */
function memeContenuDe(v, t, base) {
  const r = spawnSync('bash', [join(ICI, 'meme-contenu.sh'), v, t, base], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  sansOutil('meme-contenu.sh', r);
  return r.status === 0 ? true : r.status === 20 ? false : 'illisible';
}

/** Le verdict d'une PR en régime 8, sur les faits que le Relecteur lit : `{ tour }` ou `{ motif }` ; `Illisible` sinon. */
async function verdictEnLigne({ fichiers, base, tete, titre, branche, commentaires: fichier, documentationSimple = false, securityReview = 'pr' }) {
  // Un calcul absent à côté est une panne de l'outil (sortie 3), jamais une lecture illisible (21) : `spawnSync` d'un
  // script absent rend un code que les lecteurs disent « illisible », et la PR serait sautée à chaque passage sans que
  // personne ne le sache (décision 4 du ticket 71).
  for (const calcul of ['decision-relecteur.mjs', 'verdict.mjs', 'meme-contenu.sh'])
    if (!existsSync(join(ICI, calcul))) throw new Error(`${calcul} absent à côté de revue-exigee.mjs`);
  const { readFileSync } = await import('node:fs');
  const { exigesEcrits, sommetsDesTours, tourValide } = await import(pathToFileURL(join(ICI, 'decision-relecteur.mjs')).href);
  const { LectureIllisible } = await import(pathToFileURL(join(ICI, 'verdict.mjs')).href);
  let commentaires;
  try {
    commentaires = JSON.parse(readFileSync(fichier, 'utf8'));
  } catch (e) {
    throw new Illisible(`commentaires de la PR illisibles (${fichier} : ${e.message})`);
  }
  try {
    const contexte = lireBase(`origin/${base}`);
    // `sensible`, pour le calcul : la ligne `/security-review: lancée` exigée (`securityReviewExigee`).
    const sensible = securityReviewExigee({ sensible: fichiers.length > 0 && cheminSensible(fichiers, contexte) !== null, securityReview, base });
    const memeContenu = {};
    for (const s of sommetsDesTours(commentaires)) if (s !== tete) memeContenu[s] = memeContenuDe(s, tete, base);
    // Le nombre de verdicts exigé : celui que le Relecteur a écrit dans la distribution du tour qui juge (une seule
    // source, 9.37.0), jamais recalculé ici. Aucun tour ne juge : le motif le dira, le nombre n'y joue pas. Un tour
    // distribué avant la valeur (une PR en vol à la mise à niveau) : le calcul de la base, jamais celui de la branche ;
    // une PR de pure documentation, le réglage `documentationSimple` posé : un verdict suffit, sauf descente.
    const ecrit = typeof exigesEcrits === 'function' ? exigesEcrits({ commentaires, tete, memeContenu }) : null;
    const exiges =
      ecrit === null ? 1 : ecrit.exiges ?? exigesSurLaBase(fichiers, { base, tete, titre, branche, simple: relectureSimple({ documentationSimple, fichiers, base: contexte }) });
    return verdictDuCapitaine({ commentaires, tete, exiges, sensible, memeContenu, tourValide, source: ecrit === null ? null : ecrit.exiges === null ? `calcul de origin/${base}, tour ${ecrit.tour} distribué sans la valeur` : `distribution du tour ${ecrit.tour}` });
  } catch (e) {
    if (e instanceof LectureIllisible) throw new Illisible(e.message);
    throw e;
  }
}

if (estPointEntree()) {
  const { readFileSync } = await import('node:fs');
  const fichiers = readFileSync(0, 'utf8').split('\n').filter(Boolean);
  // `--sans-verdict`, en dernier (le pré-contrôle de la session auteur, `pre-controle.sh`) : en régime 8, tout est jugé
  // sauf le verdict, que la relecture n'a pas encore rendu.
  const brut = process.argv.slice(5);
  const sansVerdict = brut.at(-1) === '--sans-verdict';
  const options = lireOptions(sansVerdict ? brut.slice(0, -1) : brut);
  if (options === null || (sansVerdict && options.ouverte === undefined)) {
    process.stdout.write('options : --ouverte <date> --tete <sha de 40 caractères> --branche <tête> --commentaires <fichier>, toutes ou aucune, après les trois arguments, puis --sans-verdict (avec elles seulement)\n');
    process.exit(2);
  }
  const base = process.argv[4] ? lireBase(process.argv[4]) : SANS_BASE;
  let regime = 7;
  let documentationSimple = false;
  let securityReview = 'pr';
  let suspendue = false;
  if (options.ouverte !== undefined) {
    const lu = regimeDeLaPr({ base: process.argv[4] ?? '', ouverte: options.ouverte });
    if (lu.illisible) {
      process.stdout.write(`lecture illisible : ${lu.illisible}\n`);
      process.exit(21);
    }
    regime = lu.regime;
    documentationSimple = lu.documentationSimple === true;
    securityReview = lu.securityReview ?? 'pr';
    suspendue = lu.suspendue === true;
  }
  // Avec `--ouverte`, la première ligne dit le régime, sur une PR éligible comme sur un refus (le motif suit, en dernière ligne).
  const enTete = options.ouverte === undefined ? '' : `régime ${regime}\n`;
  const [motif] = motifsDuCapitaine({ corps: process.argv[2] ?? '', titre: process.argv[3] ?? '', fichiers, base, regime, suspendue, securityReview, nomBase: process.argv[4] ?? '' });
  if (motif) {
    process.stdout.write(`${enTete}${motif}\n`);
    process.exit(1);
  }
  if (regime === 8 && suspendue) {
    // Relecture suspendue (`relecture.mode`) : aucun verdict exigé, ni au pré-contrôle ni au passage ; les commentaires ne
    // se lisent pas. Les motifs ci-dessus, ceux du régime 7 (section de revue de ticket pour une PR de code, ligne
    // `/security-review`, titre), sont déjà jugés.
    process.stdout.write('régime 8 : relecture suspendue, verdict non exigé (section de revue jugée comme en régime 7)\n');
  } else if (regime === 8 && sansVerdict) {
    process.stdout.write('régime 8 : pré-contrôle, verdict non lu (la relecture le rendra)\n');
  } else if (regime === 8) {
    let lu;
    try {
      lu = await verdictEnLigne({ fichiers, base: process.argv[4].replace(/^origin\//, ''), tete: options.tete, titre: process.argv[3] ?? '', branche: options.branche, commentaires: options.commentaires, documentationSimple, securityReview });
    } catch (e) {
      // Une panne de l'outil (un module absent, une exception) n'est jamais un refus : sortie 3, « côté capitaine »
      // (`passer.sh` : 3 ; `sujet.sh` : 11), jamais 1, que le capitaine lirait « renvoi ».
      if (!(e instanceof Illisible)) {
        process.stdout.write(`revue du capitaine en échec : ${String(e?.message ?? e).split('\n')[0]}\n`);
        process.exit(3);
      }
      process.stdout.write(`lecture illisible : ${e.message}\n`);
      process.exit(21);
    }
    if (lu.motif) {
      process.stdout.write(`${enTete}${lu.motif}\n`);
      process.exit(1);
    }
    process.stdout.write(`régime 8 : tour ${lu.tour.numero} validé au sommet ${lu.tour.sommet}\n`);
  } else if (options.ouverte !== undefined) process.stdout.write('régime 7\n');
}
