#!/usr/bin/env node
// =============================================================================
// Critères de relecture qu'une machine vérifie sur le diff d'une PR (skill socle-chaine-de-production ; recommandation 4
// de l'audit de la relecture). La relecture garde chaque critère entier : ce gate n'en vérifie que la part qu'une
// machine juge sans se tromper, pour que l'écart soit refusé avant le premier tour de relecture.
//
// S19 (expressions régulières sur un fichier, docs/agents/criteres-revue.md) : un fichier de code de production du
// diff qui lit le contenu d'un fichier (`readFileSync`, `readFile`, `createReadStream`, `createInterface`) et dont une
// ligne ajoutée porte une expression régulière (littéral `/…/`, `RegExp(`) exige, dans le même diff, une ligne
// ajoutée d'un fichier de test qui porte une entrée en CRLF (`\r` écrit dans le test). La machine ne juge que le CRLF :
// la dernière ligne sans fin de ligne et la variante la plus proche restent à la relecture. Une ligne ajoutée du
// fichier qui porte `S19 : sans objet` (un commentaire, suivi de la raison) le dispense : l'expression ne lit pas le
// contenu du fichier ; la relecture juge la raison.
//
// Glossaire (D1 de la revue de ticket, S11 de la revue adversariale) : le glossaire du projet (`GLOSSARY.md`, sinon
// `CONTEXT.md`) n'a qu'une entrée par nom en code (`**nom** — terme`), à la casse et aux `_` près, jugé sur les entrées
// que le diff ajoute ; et chaque type
// exporté ajouté dans le domaine (`src/domain/` d'une app ou d'un paquet, hors `domain/shared/` et hors tests :
// `export class|interface|type|enum <Nom>`) contient le nom en code d'une entrée (`LicenceId`, `LicenceRepository`
// sont couverts par `licence`). Une ligne ajoutée `hors glossaire : <raison>`, juste au-dessus de la déclaration ou
// sur elle, le dispense (un type technique du domaine) ; la relecture juge la raison.
//
// Hors règle, comme S11 : les scripts posés par le plugin (scripts/docs, verify, chaine, agent, github, ci).
//
// Usage : node scripts/verify/criteres-diff.mjs [--base <réf>]   (défaut origin/develop ; CI : la base de la PR)
// Sorties : 0 conforme · 1 écart(s), chacun nommé · 2 base introuvable ou git en échec.
// =============================================================================
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** Scripts posés par le plugin maj-skills, copies verbatim : hors règle (S11, ADR de la langue des identifiants). */
export const POSES_DU_PLUGIN = /^scripts\/(docs|verify|chaine|agent|github|ci)\//;
export const CODE = /\.(?:[cm]?[jt]sx?)$/;
export const TEST = /(?:^|\/)(?:test|tests|__tests__|e2e)\/|\.(?:test|spec|e2e-spec|e2e)\.[cm]?[jt]sx?$/;
export const LIT_UN_FICHIER = /\b(?:readFileSync|readFile|createReadStream|createInterface)\b/;
// Un littéral `/…/drapeaux` après un opérateur, une parenthèse, une virgule ou `return` (jamais une division : elle
// suit un nom ou une valeur), ou un appel à `RegExp(`.
export const EXPRESSION = /(?:^|[=(,:;!&|?{}[]|\breturn)\s*\/(?![/*])(?:\\.|\[(?:\\.|[^\]\\\n])*\]|[^/\\\n[])+\/[dgimsuyv]*|\bRegExp\s*\(/;
export const CRLF_DANS_UN_TEST = /\\r|\r/;
export const DISPENSE_S19 = /S19 : sans objet/;
export const DOMAINE = /^(?:apps|packages)\/[^/]+\/src\/domain\//;
export const DOMAINE_PARTAGE = /\/domain\/shared\//;
export const DECLARATION = /^\s*export\s+(?:default\s+)?(?:declare\s+)?(?:abstract\s+)?(?:class|interface|type|enum|const\s+enum)\s+([A-Za-z_$][\w$]*)/;
export const DISPENSE_GLOSSAIRE = /hors glossaire :/;
export const ENTREE = /^\*\*([^*]+?)\*\*\s*[—–-]/;

/** Un nom en code comparable : minuscules, sans `_`, `-` ni blanc. */
export const comparable = (nom) => nom.normalize('NFC').toLowerCase().replace(/[\s_-]/g, '');

/**
 * Lignes ajoutées par fichier, lues dans `git diff --unified=0` : Map chemin → [{ ligne, texte }]. Un fichier
 * supprimé n'y est pas ; un fichier renommé y est sous son nouveau nom.
 */
export function ajoutsDuDiff(diff) {
  const ajouts = new Map();
  let courant = null;
  let ligne = 0;
  for (const l of diff.split('\n')) {
    if (l.startsWith('+++ ')) {
      courant = l === '+++ /dev/null' ? null : l.slice(4).replace(/^b\//, '');
      if (courant !== null && !ajouts.has(courant)) ajouts.set(courant, []);
      continue;
    }
    const h = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(l);
    if (h) {
      ligne = Number(h[1]);
      continue;
    }
    if (courant === null || l.startsWith('--- ')) continue;
    if (l.startsWith('+')) ajouts.get(courant).push({ ligne: ligne++, texte: l.slice(1) });
  }
  return ajouts;
}

/**
 * S19. `ajouts` : Map chemin → lignes ajoutées ; `contenu(chemin)` : le texte du fichier au sommet. Rend les écarts,
 * chacun `{ chemin, ligne, message }`.
 */
export function ecartsS19(ajouts, contenu) {
  const testAvecCrlf = [...ajouts].some(([c, lignes]) => TEST.test(c) && lignes.some((l) => CRLF_DANS_UN_TEST.test(l.texte)));
  const ecarts = [];
  for (const [chemin, lignes] of ajouts) {
    if (!CODE.test(chemin) || TEST.test(chemin) || POSES_DU_PLUGIN.test(chemin)) continue;
    const expression = lignes.find((l) => EXPRESSION.test(l.texte));
    if (!expression || lignes.some((l) => DISPENSE_S19.test(l.texte))) continue;
    if (!LIT_UN_FICHIER.test(contenu(chemin))) continue;
    if (testAvecCrlf) continue;
    ecarts.push({
      chemin,
      ligne: expression.ligne,
      message:
        "S19 : expression régulière ajoutée dans un fichier qui lit le contenu d'un fichier, et aucun test du diff ne lui donne une entrée en CRLF (`\\r\\n`). Ajouter ce test (avec la dernière ligne sans fin de ligne et la variante la plus proche qui ne doit pas correspondre), ou écrire sur une ligne ajoutée `// S19 : sans objet — <raison>` si l'expression ne lit pas le contenu du fichier",
    });
  }
  return ecarts;
}

/** Les entrées du glossaire : [{ nom, ligne }], une par ligne `**nom** — terme`. */
export function entreesDuGlossaire(texte) {
  const entrees = [];
  texte.split(/\r?\n/).forEach((l, i) => {
    const m = ENTREE.exec(l);
    if (m) entrees.push({ nom: m[1].trim(), ligne: i + 1 });
  });
  return entrees;
}

/**
 * Glossaire. `glossaire` : `{ chemin, texte }` ou `null` (aucun) ; `ajouts` : Map chemin → lignes ajoutées. Rend les
 * écarts, chacun `{ chemin, ligne, message }`.
 */
export function ecartsGlossaire(glossaire, ajouts) {
  const ecarts = [];
  const entrees = glossaire ? entreesDuGlossaire(glossaire.texte) : [];
  // Seule une entrée ajoutée par le diff se juge : un doublon d'avant ne bloque pas une PR qui n'y touche pas.
  const ajoutees = new Set((glossaire ? (ajouts.get(glossaire.chemin) ?? []) : []).map((l) => l.ligne));
  const vus = new Map();
  for (const e of entrees) {
    const cle = comparable(e.nom);
    if (vus.has(cle) && (ajoutees.has(e.ligne) || ajoutees.has(vus.get(cle))))
      ecarts.push({ chemin: glossaire.chemin, ligne: e.ligne, message: `glossaire : le nom en code « ${e.nom} » a déjà une entrée, ligne ${vus.get(cle)} ; une seule entrée par nom en code` });
    else if (!vus.has(cle)) vus.set(cle, e.ligne);
  }
  const noms = [...vus.keys()].filter((n) => n.length >= 3);
  for (const [chemin, lignes] of ajouts) {
    if (!DOMAINE.test(chemin) || DOMAINE_PARTAGE.test(chemin) || TEST.test(chemin) || !CODE.test(chemin)) continue;
    lignes.forEach((l, i) => {
      const m = DECLARATION.exec(l.texte);
      if (!m) return;
      const precedente = lignes[i - 1];
      if (DISPENSE_GLOSSAIRE.test(l.texte) || (precedente && precedente.ligne === l.ligne - 1 && DISPENSE_GLOSSAIRE.test(precedente.texte))) return;
      const nom = comparable(m[1]);
      if (noms.some((n) => nom.includes(n))) return;
      ecarts.push({
        chemin,
        ligne: l.ligne,
        message: glossaire
          ? `glossaire : le type du domaine « ${m[1]} » ne contient le nom en code d'aucune entrée de ${glossaire.chemin}. Ajouter l'entrée (\`**nom_en_code** — terme\`), ou écrire au-dessus \`// hors glossaire : <raison>\` pour un type technique`
          : `glossaire : le type du domaine « ${m[1]} » est ajouté et le projet n'a ni GLOSSARY.md ni CONTEXT.md. Créer le glossaire et son entrée`,
      });
    });
  }
  return ecarts;
}

/**
 * Le contenu de chaque objet `<réf>:<chemin>` demandé, lu en un appel de `git cat-file --batch` (les chemins passent
 * par l'entrée standard, jamais par un argument ni par le système de fichiers) : Map chemin → texte, sans les absents.
 */
function contenusGit(racine, ref, chemins) {
  const sortie = execFileSync('git', ['cat-file', '--batch'], { cwd: racine, input: chemins.map((c) => `${ref}:${c}\n`).join(''), maxBuffer: 512 * 1024 * 1024 });
  const textes = new Map();
  let i = 0;
  for (const c of chemins) {
    const fin = sortie.indexOf(0x0a, i);
    const entete = sortie.subarray(i, fin).toString('utf8');
    i = fin + 1;
    const m = / blob (\d+)$/.exec(entete);
    if (!m) continue;
    const taille = Number(m[1]);
    textes.set(c, sortie.subarray(i, i + taille).toString('utf8'));
    i += taille + 1;
  }
  return textes;
}

// ── Ligne de commande ─────────────────────────────────────────────────────────────────────────────────────────────
const principal = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (principal) {
  const ROOT = process.env.PROJET_RACINE ?? join(dirname(fileURLToPath(import.meta.url)), '..', '..');
  const args = process.argv.slice(2);
  const i = args.indexOf('--base');
  const base = i === -1 ? 'origin/develop' : args[i + 1];
  if (!base) {
    console.error('criteres-diff : --base sans valeur');
    process.exit(2);
  }
  const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
  let diff;
  try {
    const depart = git('merge-base', base, 'HEAD').trim();
    diff = git('diff', '--unified=0', '--no-color', '--no-ext-diff', '--find-renames', depart, 'HEAD');
  } catch (e) {
    console.error(`criteres-diff : base « ${base} » illisible (${String(e.message).split('\n')[0]}) : git fetch origin <base>, ou --base <réf>`);
    process.exit(2);
  }
  const ajouts = ajoutsDuDiff(diff);
  // Le contenu au sommet, lu dans les objets de git : les fichiers de code du diff et le glossaire.
  const textes = contenusGit(ROOT, 'HEAD', [...[...ajouts.keys()].filter((c) => CODE.test(c)), 'GLOSSARY.md', 'CONTEXT.md']);
  const lire = (c) => textes.get(c) ?? '';
  const chemin = ['GLOSSARY.md', 'CONTEXT.md'].find((c) => textes.has(c));
  const glossaire = chemin ? { chemin, texte: lire(chemin) } : null;
  const ecarts = [...ecartsS19(ajouts, lire), ...ecartsGlossaire(glossaire, ajouts)];
  if (ecarts.length > 0) {
    console.error(`criteres-diff : ${ecarts.length} écart(s) contre ${base} :`);
    for (const e of ecarts) console.error(`  ${e.chemin}:${e.ligne} : ${e.message}`);
    process.exit(1);
  }
  console.log(`criteres-diff : OK — ${ajouts.size} fichier(s) du diff contre ${base} (S19, glossaire)`);
}
