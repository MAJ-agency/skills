#!/usr/bin/env node
/**
 * Gate des tickets (skill `tickets`).
 *
 * Pourquoi. Des tickets portaient « À faire », « done », « À cadrer » : hors du vocabulaire que lisent
 * `ticket-libre.mjs`, `sujet.sh` et les skills. Et rien ne vérifiait qu'un ticket `ready-for-agent`
 * dise où coder et comment vérifier : les sessions filles le payaient en exploration.
 *
 * Règles, sur chaque `docs/**\/issues/*.issue.md` suivi par git (règles pures : tickets-regles.mjs) :
 *   1. `Status:` ∈ vocabulaire fermé (docs/agents/triage-labels.md) ;
 *   2. `Blocked by:` ne cite que des tickets qui existent ;
 *   3. `Sujet:` : une ou plusieurs valeurs `sujet/<kebab>` séparées par des virgules ;
 *   0. les fiches docs/agents/issue-tracker.md et triage-labels.md sont celles du skill `tickets`
 *      (sections « Réserver un ticket », « Un ticket prêt pour agent », « Archivage » ; valeurs
 *      `en cours — <branche>` et `Fait — PR #<n>`) : rejouer setup-matt-pocock-skills les écrase,
 *   4. la fiche d'une carte de chantier (`docs/**\/*.map.md` à ligne `Sujet:`) : `Phase:`, `Responsable:`
 *      (une personne, pas un identifiant `session_…`), `Conducteur:`, et dès `4-vague-1` la ligne `Coûts:`, qui nomme
 *      le fichier de coûts du chantier, `docs/couts/<nom>.md` (aucune section `## Rétro` n'est exigée, pas même à `fini`) ;
 *      chaque fichier de `docs/couts/` est bien formé (`scripts/docs/couts-regles.mjs`), et une session au-delà du plafond
 *      de son rôle (`plafonds` de `.claude/chaine.json`, l'égalité compte : `fille` 400 k tokens, `conducteur` 400 k tokens,
 *      le coût ne se juge pas ; l'`architecte` n'a pas de plafond, tout autre rôle, `relecture` compris, n'est pas jugé) y
 *      exige une ligne de `## Dépassements` de la carte sous le même libellé de session ; une carte qui porte encore des
 *      lignes dans une section `## Coût` est refusée, sauf en transition (`"couts": { "transition": true }` du contrat), où
 *      cette section vaut la ligne `Coûts:` (sans contrat, aucun plafond ; une carte gelée n'est pas
 *      jugée sur ses dépassements) ; `Architecte:` est facultative. Une carte d'avant ces deux lignes, gelée
 *      dans la clé `fiches` de la dette, écrite une seule fois (`--geler-fiches`), garde l'ancienne règle :
 *      `Architecte:` non vide ;
 *   5. un identifiant de spec n'est porté que par une spec ;
 *   6. un ticket `ready-for-agent` a `Modèle:` et les sections `## Où`, `## Décisions`, `## Surfaces`,
 *      `## Vérification` non vides (docs/agents/chaine-de-production.md § 3), sauf s'il est gelé dans
 *      `tickets-dette.json` (prêts d'avant l'installation du gate). La dette ne grandit pas : un ticket
 *      nouveau ne s'y ajoute jamais ; `--elaguer` retire les entrées éteintes ;
 *   7. un ticket `ready-for-agent` dont `Fichiers chauds:` touche un motif de `cheminsSensibles`
 *      (`.claude/chaine.json`) porte `Label: contre-revue` (l'ancienne valeur `architecte` reste acceptée) ;
 *   8. deux cartes ouvertes ne réservent pas le même horodatage de migration (ligne `Migrations:` de
 *      la fiche ; une carte `fini` ne réserve plus) ;
 *   9. `Type:` ∈ task, défaut, grilling, research ; absente, elle n'est tolérée que pour un ticket gelé
 *      dans la clé `types` de la dette, écrite une seule fois, à l'arrivée du gate (`--geler-types`) ;
 *  10. `Règles:`, chaque ligne de l'en-tête, vaut `—` (aucune règle, alors seule) ou cite au moins une règle, chacune `RULE_<CTX>_<TRI>-<n>` ayant son
 *      fichier `docs/metier/regles/<ctx>/RULE_….md`, du contexte du ticket ou de `ALL` ;
 *  11. un `Type: défaut` à `Fait — PR #n` nomme dans la colonne « Preuve » de `## Surfaces` des tests
 *      (`fichier.test.ts` « titre ») qui existent dans les fichiers de tests suivis et sont actifs ;
 *  12. `Sensibles:`, si la ligne est dans l'en-tête, vaut `—` ou des chemins (ou des motifs) séparés par des
 *      virgules puis ` — accord de <nom>, <AAAA-MM-JJ>` : la forme seule est jugée, la ligne n'est jamais exigée ;
 *  13. `Relecture:`, si la ligne est dans l'en-tête, vaut `double` ; elle n'est exigée qu'en régime 8 (règle 14) ;
 *  14. en régime 8 (la clé `relecture` de `.claude/chaine.json`, lue dans l'arbre de travail, A-97 ; lot 5c), la règle 7
 *      ne joue plus (`Label: contre-revue` n'est plus exigé, A-94), et un ticket ouvert qui cite sur `Règles:` ou sur `Prouve:`
 *      une règle de criticité haute porte `Relecture: double` (A-90), quand `relecture.double` du contrat vaut
 *      `criticite` (au défaut `sensibles`, rien n'est exigé : une règle haute ne demande plus qu'une relecture) ; la criticité se lit dans l'en-tête du fichier de la règle et dans l'index
 *      Anchorpost (`anchorpost/anchorpost.json`), la plus haute des deux, la règle en vigueur si l'un des deux le dit (comme
 *      le calcul, A-134), par les lecteurs du calcul « double relecture
 *      exigée » (`scripts/chaine/double-relecture.mjs`, skill fusionner, exigé en régime 8 : sortie 2 sans lui) ;
 *  15. `Prouve:`, chaque ligne de l'en-tête : les règles qu'un ticket prouve sans les réaliser, lues comme `Règles:` (règle
 *      10) ; jamais une règle que `Règles:` cite aussi ; `Prouve: —` est refusée (K3 de la preuve suffisante) ;
 *  16. la preuve suffisante (K3, spec de la preuve suffisante, § 8) : quand l'index commis `anchorpost/anchorpost.json` est au pivot 3
 *      (`"schema": "3"`), un ticket `ready-for-agent` (hors dette) dont `Règles:` ou `Prouve:` cite une règle sans
 *      criticité, sans cas attendu, ou absente de l'index, ou dont `## Surfaces` ne nomme pas chaque cas attendu de ces
 *      règles (`RULE_…#<cas>`), est refusé si l'index dit `project.sufficiency: enforce`, signalé sinon (`observe`, le
 *      défaut), sans changer la sortie ; sans index au pivot 3 (absent, ou d'un autre schéma) : rien. Un index présent qui
 *      n'est pas du JSON : sortie 1, la cause dite, quel que soit le pivot ou le régime, `--elaguer` et `--geler-*` compris ;
 *      sans index au pivot 3 mais au pivot 3 par la clé `regles.schema` de `.claude/chaine.json` (un projet qui a retiré
 *      l'outil Anchorpost) : la même règle, la criticité, les cas et leurs genres lus dans l'en-tête de chaque règle par
 *      `preuves-cas.mjs`, au mode `regles.preuves` du contrat (`observe` par défaut, `enforce` refuse ; une autre valeur :
 *      sortie 2), et chaque étiquette de test `[RULE_…#cas]` qui vise un cas non déclaré signalée ; un contrat ou un
 *      en-tête de règle illisibles : sortie 2 ; `scripts/chaine/double-relecture.mjs` absent ou d'avant la lecture des
 *      cas : sortie 2. Avec la grille `preuves-grille.json` posée à côté de `preuves-cas.mjs` (avec ou sans index), le niveau
 *      du fichier prévu de chaque cas se juge aussi : le premier chemin entre accents graves de la colonne « Preuve » de
 *      sa ligne ; un niveau que la grille refuse pour le genre du cas et la criticité de la règle, un fichier qu'aucun
 *      motif ne range, une ligne sans fichier prévu ni `sans test : prouvé par <ticket>` sont des écarts (une autre raison
 *      après `sans test :` ne dispense pas du fichier prévu). Une grille mal
 *      formée : sortie 2. Une pièce absente ou trop ancienne (`preuves-cas.mjs`, la grille, un lecteur d'en-tête qui ne
 *      rend pas les genres) : la part qu'elle porte n'est pas jugée, une ligne d'avertissement la nomme avec la commande
 *      de repose, la sortie ne change pas ;
 *  17. un ticket `ready-for-agent` (hors dette) dit le test qui prouve chaque comportement attendu : chaque ligne du tableau
 *      de `## Surfaces` nomme dans sa colonne « Preuve » un fichier de test entre accents graves ou le titre exact d'un test
 *      entre « » ou "", ou porte `sans test : <raison>`, l'exception écrite (vérifié à la main, ou prouvé par un autre
 *      ticket) ; le refus nomme le ticket, la ligne et le comportement. `needs-triage` et `needs-info` ne sont pas jugés.
 *  18. en régime 8, l'en-tête de chaque fichier de règle du registre se lit par `enTeteDeRegle` du calcul « double
 *      relecture exigée » ; un en-tête illisible est une erreur qui nomme le fichier et la ligne (au lieu d'une simple
 *      cause de double relecture). Sans `scripts/chaine/double-relecture.mjs`, le gate le dit et ne juge pas les en-têtes.
 *
 * Usage : node scripts/verify/tickets.mjs [--elaguer | --geler-types | --geler-fiches]   (pnpm check:tickets — CI)
 * Sortie 2 : `scripts/docs/identifiants.mjs` absent (posé par `socle-monorepo`).
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { pathToFileURL } from 'node:url';
// La grammaire est posée par socle-monorepo, pas par ce skill : sans elle, un refus qui la nomme
// plutôt qu'un module introuvable.
if (!existsSync(new URL('../docs/identifiants.mjs', import.meta.url))) {
  console.error('tickets : scripts/docs/identifiants.mjs introuvable (grammaire des identifiants, posée par /maj-skills:socle-monorepo)');
  process.exit(2);
}
const { FICHIERS_DE_COUTS } = await import('../docs/couts.mjs');
const { lireFichierDeCouts, lireTransition } = await import('../docs/couts-regles.mjs');
const { dossierDuContexte, identifiantDeLaRegle, lireIdentifiant } = await import('../docs/identifiants.mjs');
const {
  FICHIER_DE_TEST,
  controlerCarte,
  controlerTicket,
  ecartsCouts,
  ecartsFiches,
  ficheNommeResponsableEtConducteur,
  ecartsFormatPret,
  estArchive,
  etatDuTest,
  identifiant,
  identifiantsEnDouble,
  lireCheminsSensibles,
  lirePlafonds,
  reservationsEnDouble,
} = await import('./tickets-regles.mjs');

const ROOT = process.env.PROJET_RACINE ?? new URL('../..', import.meta.url).pathname;
const DETTE = join(ROOT, 'scripts/verify/tickets-dette.json');
// La liste de `docs/` dépasse 1 Mio, le tampon par défaut, dans un dépôt réel.
const ls = (...motifs) =>
  execFileSync('git', ['ls-files', '-z', '--', ...motifs], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28 }).split('\0').filter(Boolean);

const tous = ls('docs/**/issues/*.issue.md');
const chemins = tous.filter((c) => !estArchive(c));
const ids = new Set(tous.map((c) => identifiant(basename(c))).filter(Boolean));
const dette = JSON.parse(readFileSync(DETTE, 'utf8'));
const geles = new Set(dette.tickets ?? []);
const cartesGelees = new Set(dette.cartes ?? []);
const doublonsGeles = new Set(dette.identifiants ?? []);
const typesGeles = new Set(dette.types ?? []);
const fichesGelees = new Set(dette.fiches ?? []);

// Registre des règles : un fichier `RULE_<CTX>_<TRI>-<n>.md` dans le dossier de son contexte. Le nom suffit.
const regles = new Set(
  ls('docs/metier/regles/*/RULE_*.md')
    .map((c) => ({ c, id: identifiantDeLaRegle(basename(c)) }))
    .filter(({ c, id }) => id && c === `docs/metier/regles/${dossierDuContexte(lireIdentifiant(id).contexte)}/${id}.md`)
    .map(({ id }) => id),
);
const regleExiste = (id) => regles.has(id);
const fichiersDesRegles = new Map(
  ls('docs/metier/regles/*/RULE_*.md')
    .map((c) => [identifiantDeLaRegle(basename(c)), c])
    .filter(([id, c]) => id && c === `docs/metier/regles/${dossierDuContexte(lireIdentifiant(id).contexte)}/${id}.md`),
);

// Fichiers de tests suivis, lus à la demande : seul un défaut `Fait` les fait ouvrir.
let fichiersDeTest = null;
const textes = new Map();
const testExiste = (fichier, titre) => {
  fichiersDeTest ??= [...new Set(['*.test.*', '*.spec.*', '*.e2e-spec.*', '*.e2e.*'].flatMap(ls))].filter((c) => FICHIER_DE_TEST.test(c));
  // Un chemin vise ce fichier ; un nom seul, tout fichier de ce nom. Un seul `actif` suffit.
  const nom = fichier.replace(/^\.\//, '');
  const candidats = fichiersDeTest.filter((c) => c === nom || c.endsWith(`/${nom}`));
  let etat = 'absent';
  for (const c of candidats) {
    if (!textes.has(c)) textes.set(c, readFileSync(join(ROOT, c), 'utf8'));
    const e = etatDuTest(textes.get(c), titre);
    if (e === 'actif') return e;
    if (e === 'désactivé') etat = e;
  }
  return etat;
};

const CHAINE = join(ROOT, '.claude/chaine.json');
let cheminsSensibles;
let plafonds;
let transition;
try {
  const contrat = existsSync(CHAINE) ? readFileSync(CHAINE, 'utf8') : null;
  cheminsSensibles = lireCheminsSensibles(contrat);
  plafonds = lirePlafonds(contrat);
  transition = lireTransition(contrat);
} catch (e) {
  console.error(`tickets : ${e.message}`);
  process.exit(1);
}

// Régime 8 (lot 5c) : la clé `relecture` dans le contrat de l'arbre de travail, quelle que soit sa forme (A-97).
let regime = 7;
let niveauDe = () => null;
// `relecture.double` (décision du produit du 2026-12-07) : au défaut `sensibles`, une règle haute ne demande plus
// qu'une relecture, et la ligne `Relecture: double` n'est plus exigée d'un ticket qui en cite une ; à `criticite`
// (l'ancien calcul), elle l'est encore.
let parCriticite = false;
try {
  const c = existsSync(CHAINE) ? JSON.parse(readFileSync(CHAINE, 'utf8')) : null;
  if (c !== null && typeof c === 'object' && Object.hasOwn(c, 'relecture')) regime = 8;
  parCriticite = regime === 8 && c.relecture?.double === 'criticite';
} catch {
  // déjà dit par lireCheminsSensibles
}
if (parCriticite) {
  const double = [join(ROOT, 'scripts/chaine/double-relecture.mjs'), new URL('../../../../fusionner/scripts/double-relecture.mjs', import.meta.url).pathname].find(existsSync);
  if (!double) {
    console.error('tickets : régime 8 et scripts/chaine/double-relecture.mjs introuvable (skill fusionner) : la criticité des règles citées ne se lit pas ; rejouer /maj-skills:fusionner poser');
    process.exit(2);
  }
  const { enTeteDeRegle, reglesDeLIndex } = await import(pathToFileURL(double).href);
  const comparable = (s) => s.normalize('NFC').toUpperCase().toLowerCase();
  const INDEX = join(ROOT, 'anchorpost/anchorpost.json');
  let index = null;
  let indexIllisible = null;
  if (existsSync(INDEX))
    try {
      index = reglesDeLIndex(readFileSync(INDEX, 'utf8'));
    } catch (e) {
      indexIllisible = `anchorpost/anchorpost.json : ${e.message}`;
    }
  const NIVEAUX = ['low', 'medium', 'high'];
  // Comme le calcul (`hautes` de double-relecture.mjs, A-113, A-134) : le plus haut des deux niveaux, et l'un des deux
  // suffit à dire la règle en vigueur ; rejetée ou obsolète dans l'index et dans son en-tête, elle ne compte pas.
  niveauDe = (id) => {
    if (indexIllisible) return { illisible: indexIllisible };
    const lus = [];
    const r = index?.get(comparable(id));
    if (r) lus.push(r);
    const f = fichiersDesRegles.get(id);
    if (f)
      try {
        lus.push(enTeteDeRegle(readFileSync(join(ROOT, f), 'utf8')));
      } catch (e) {
        return { illisible: `${f} : ${e.message}` };
      }
    if (!lus.some((l) => l.enVigueur)) return null;
    return lus.map((l) => l.niveau).filter(Boolean).sort((a, b) => NIVEAUX.indexOf(b) - NIVEAUX.indexOf(a))[0] ?? null;
  };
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

// Règle 18 (recommandation 7 de l'audit de la relecture) : en régime 8, un en-tête de règle que le calcul « double
// relecture exigée » ne lit pas fait échouer la CI. Avant, il passait : le calcul en faisait seulement une cause de
// double relecture (« en-tête illisible »), sur chaque PR qui touchait la règle, sans que personne ne le corrige.
const entetesIllisibles = [];
if (regime === 8) {
  const double = [join(ROOT, 'scripts/chaine/double-relecture.mjs'), new URL('../../../../fusionner/scripts/double-relecture.mjs', import.meta.url).pathname].find(existsSync);
  // Au réglage `criticite`, son absence est déjà une sortie 2 (règle 14) ; au défaut `sensibles`, le gate ne l'exige
  // pas (le Relecteur et le capitaine, eux, ne relisent ni ne fusionnent rien sans lui) : il le dit et ne juge pas.
  if (!double) console.log('tickets : scripts/chaine/double-relecture.mjs introuvable (skill fusionner) : les en-têtes des règles ne sont pas lus (règle 18) ; rejouer /maj-skills:fusionner poser');
  const { enTeteDeRegle } = double ? await import(pathToFileURL(double).href) : {};
  // Les fichiers de règle tels que l'index de git les porte (ce que le commit et la CI jugent), lus en un appel.
  const textesDesRegles = double ? contenusGit(ROOT, '', [...fichiersDesRegles.values()]) : new Map();
  if (double) for (const f of fichiersDesRegles.values())
    try {
      enTeteDeRegle(textesDesRegles.get(f) ?? '');
    } catch (e) {
      entetesIllisibles.push(`${f} : en-tête de règle illisible (${e.message}) : le calcul de la double relecture ne le lit pas ; le réécrire dans les formes admises, dites en tête de scripts/chaine/double-relecture.mjs (« Le lecteur n'admet que les formes ci-dessous »)`);
    }
}

// Preuve suffisante (règle 16) : l'index commis, lu dans l'arbre de travail ; seul son `schema` décide si elle se juge.
let suffisance = null;
const INDEX_ANCHORPOST = join(ROOT, 'anchorpost/anchorpost.json');
if (existsSync(INDEX_ANCHORPOST)) {
  let lu;
  try {
    lu = JSON.parse(readFileSync(INDEX_ANCHORPOST, 'utf8'));
  } catch (e) {
    console.error(`tickets : anchorpost/anchorpost.json illisible (${e.message.split('\n')[0]}) : la criticité et les cas des règles citées ne se lisent pas ; régénérer l'index`);
    process.exit(1);
  }
  if (lu !== null && typeof lu === 'object' && lu.schema === '3') {
    const parCle = new Map((Array.isArray(lu.rules) ? lu.rules : []).filter((r) => typeof r?.key === 'string').map((r) => [r.key, r]));
    suffisance = {
      mode: lu.project?.sufficiency === 'enforce' ? 'enforce' : 'observe',
      regle: (id) => {
        const r = parCle.get(id);
        if (!r) return null;
        return {
          criticite: ['low', 'medium', 'high'].includes(r.criticality?.level) ? r.criticality.level : null,
          cas: (Array.isArray(r.cases) ? r.cases : []).map((c) => c?.id).filter((c) => typeof c === 'string'),
          close: ['rejected', 'obsolete'].includes(r.validation?.status),
        };
      },
    };
  }
}

// Sans index au pivot 3, la clé `regles.schema` du contrat peut mettre le projet au pivot 3 (un projet qui a retiré
// l'outil Anchorpost) : la criticité, les cas et leurs genres se lisent alors dans l'en-tête de chaque règle, par
// `preuves-cas.mjs`, au mode `regles.preuves` du contrat (`observe` par défaut) ; les étiquettes de test qui visent un
// cas non déclaré sont signalées. Avec la grille posée (`preuves-grille.json`, à côté de `preuves-cas.mjs`), le niveau
// du fichier prévu de chaque cas se juge aussi, avec ou sans index. Une pièce absente ou trop ancienne (`preuves-cas.mjs`,
// la grille, un lecteur d'en-tête sans `genres`) n'arrête rien : une ligne la nomme, avec la commande de repose ; une
// pièce mal formée (grille, contrat, en-tête de règle) : sortie 2. Le lecteur d'en-tête lui-même absent, ou d'avant la
// lecture des cas : sortie 2, comme au ticket 2 (sans lui, ni la criticité ni les cas ne se lisent).
const etiquettesSansCas = [];
const piecesManquantes = [];
const PREUVES_CAS = new URL('./preuves-cas.mjs', import.meta.url);
const REPOSE_TICKETS = 'rejouer /maj-skills:tickets poser (étape 1 : scripts/verify/, puis --reposer-grille)';
const REPOSE_FUSIONNER = 'rejouer /maj-skills:fusionner poser (scripts/chaine/double-relecture.mjs)';
const preuvesCas = existsSync(PREUVES_CAS) ? await import(PREUVES_CAS.href) : null;
if (!preuvesCas) {
  let auContrat = false;
  try {
    const schema = JSON.parse(readFileSync(join(ROOT, '.claude/chaine.json'), 'utf8'))?.regles?.schema;
    auContrat = String(schema) === '3';
  } catch {
    // Sans contrat lisible, rien à dire ici : la règle 14 et les autres gates le jugent.
  }
  if (auContrat && !suffisance) piecesManquantes.push(`scripts/verify/preuves-cas.mjs absent : la preuve suffisante n'est pas jugée sans index ; ${REPOSE_TICKETS}`);
} else {
  let grille = null;
  try {
    grille = preuvesCas.lireGrille(preuvesCas.GRILLE, ROOT);
  } catch (e) {
    console.error(`tickets : ${e.message}`);
    process.exit(2);
  }
  if (!grille) piecesManquantes.push(`scripts/verify/preuves-grille.json absente : le niveau des fichiers prévus n'est pas jugé ; ${REPOSE_TICKETS}`);
  const niveaux = grille && {
    duChemin: (chemin) => preuvesCas.niveauDuChemin(chemin, grille),
    acceptes: (criticite, genre) => (preuvesCas.GENRES.includes(genre) ? preuvesCas.niveauxAcceptes(grille, criticite, genre) : preuvesCas.NIVEAUX),
    enMots: preuvesCas.niveauxEnMots,
  };
  if (suffisance) {
    // Avec un index au pivot 3 : le K3 de l'index, et le niveau prévu, les genres lus dans l'index.
    if (niveaux) {
      const lue = suffisance.regle;
      const parCle = new Map((JSON.parse(readFileSync(INDEX_ANCHORPOST, 'utf8')).rules ?? []).filter((r) => typeof r?.key === 'string').map((r) => [r.key, r]));
      suffisance = {
        ...suffisance,
        niveaux,
        regle: (id) => {
          const r = lue(id);
          if (!r) return r;
          const kinds = new Map((Array.isArray(parCle.get(id)?.cases) ? parCle.get(id).cases : []).map((c) => [c?.id, c?.kind]));
          return { ...r, genres: r.cas.map((c) => kinds.get(c) ?? null) };
        },
      };
    }
  } else {
    let source;
    let mode;
    try {
      source = preuvesCas.sourceDesCas(ROOT);
    } catch (e) {
      console.error(`tickets : ${e.message} : le pivot des règles ne se lit pas (skill criticite, étape 1)`);
      process.exit(2);
    }
    if (source === 'en-têtes') {
      try {
        mode = preuvesCas.modeDesPreuves(ROOT);
      } catch (e) {
        console.error(`tickets : ${e.message}`);
        process.exit(2);
      }
      let lecteur;
      try {
        lecteur = await preuvesCas.lecteurDEnTete(ROOT);
      } catch (e) {
        console.error(`tickets : ${e.message}`);
        process.exit(2);
      }
      const avecGenres = typeof preuvesCas.lecteurAvecGenres === 'function' && preuvesCas.lecteurAvecGenres(lecteur);
      if (!avecGenres && grille) piecesManquantes.push(`scripts/chaine/double-relecture.mjs ne rend pas le genre des cas : le niveau des fichiers prévus n'est pas jugé ; ${REPOSE_FUSIONNER}`);
      const lues = new Map();
      for (const [id, f] of fichiersDesRegles)
        try {
          const r = preuvesCas.regleSelonLEnTete(preuvesCas.lireSur(ROOT, f), lecteur);
          // Un cas sans genre, ou d'un genre hors des quatre : un en-tête mal formé (décisions 7 et 18), comme pour
          // preuves-cas.mjs ; le schéma de la CLI refuse aussi ces en-têtes.
          if (avecGenres)
            r.cas.forEach((c, i) => {
              if (!preuvesCas.GENRES.includes(r.genres[i])) throw new Error(`le cas ${c} ${r.genres[i] == null ? "n'a pas de genre (`kind`)" : `a un genre illisible (${JSON.stringify(r.genres[i])})`} : attendu nominal, edge, invalid ou refusal`);
            });
          lues.set(id, { fichier: f, ...r });
        } catch (e) {
          // Un en-tête mal formé est une pièce mal formée : sortie 2, le fichier et la cause nommés.
          console.error(`tickets : ${f} : en-tête illisible (${e.message}) : la criticité et les cas de la règle ne se lisent pas`);
          process.exit(2);
        }
      suffisance = { mode, lieu: "l'en-tête de la règle", regle: (id) => lues.get(id) ?? null, ...(avecGenres && niveaux ? { niveaux } : {}) };
      for (const chemin of preuvesCas.fichiersDeTest(ROOT, grille, ls('*')))
        for (const { titre, etiquettes, mort } of preuvesCas.titresEtiquetes(preuvesCas.lireSur(ROOT, chemin))) {
          if (mort) continue;
          for (const { regle, cas } of etiquettes) {
            if (cas === null) continue;
            const r = lues.get(regle);
            if (r && r.cas.includes(cas)) continue;
            etiquettesSansCas.push(`${chemin} : preuve suffisante (${mode}) : l'étiquette [${regle}#${cas}] de « ${titre} » vise un ${r ? "cas que l'en-tête de la règle ne déclare pas" : "cas d'une règle absente du registre"}`);
          }
        }
    }
  }
}

const erreurs = [...entetesIllisibles];
const avertissements = [...piecesManquantes, ...etiquettesSansCas];
// Les fiches que les skills lisent : celles du skill `tickets`, pas celles d'origine de Matt Pocock.
const fiche = (nom) => (existsSync(join(ROOT, 'docs/agents', nom)) ? readFileSync(join(ROOT, 'docs/agents', nom), 'utf8') : null);
erreurs.push(...ecartsFiches({ issueTracker: fiche('issue-tracker.md'), triageLabels: fiche('triage-labels.md') }));
const doublons = identifiantsEnDouble(ls('docs/**'));
for (const d of doublons.filter((x) => !doublonsGeles.has(x.id))) {
  const { type, contexte, trigramme } = lireIdentifiant(d.id);
  erreurs.push(
    `${d.id} : identifiant porté par plusieurs specs (${d.fichiers.join(', ')}). Prendre le suivant par \`node scripts/docs/next-id.mjs ${type} ${contexte} ${trigramme}\`, puis renommer la spec la plus récente et ses tickets.`,
  );
}
const detteActive = new Set();
const sansType = [];
for (const chemin of chemins) {
  const texte = readFileSync(join(ROOT, chemin), 'utf8');
  const r = controlerTicket({
    nom: basename(chemin),
    texte,
    existe: (id) => ids.has(id),
    gele: geles.has(chemin),
    typeGele: typesGeles.has(chemin),
    cheminsSensibles,
    regleExiste,
    testExiste,
    regime,
    niveauDe,
    suffisance,
  });
  for (const e of r.erreurs) erreurs.push(`${chemin}:${e.ligne} : ${e.message}`);
  for (const e of r.avertissements) avertissements.push(`${chemin}:${e.ligne} : ${e.message}`);
  if (geles.has(chemin) && r.pret && ecartsFormatPret(texte, cheminsSensibles, { regime }).length > 0) detteActive.add(chemin);
  if (r.type === null) sansType.push(chemin);
}
const typesEnDette = new Set(sansType.filter((c) => typesGeles.has(c)));

// La dette `types` s'écrit une fois, à l'arrivée du gate : la liste des tickets qui n'ont pas encore
// de `Type:`. La clé posée, elle ne reçoit plus rien.
if (process.argv.includes('--geler-types')) {
  if (Array.isArray(dette.types)) {
    console.error('tickets : la dette `types` est déjà gelée (clé présente dans tickets-dette.json) ; elle ne grandit jamais. Poser `Type:` sur le ticket.');
    process.exit(1);
  }
  dette.types = sansType;
  writeFileSync(DETTE, `${JSON.stringify(dette, null, 2)}\n`);
  console.log(`tickets : dette \`types\` gelée — ${sansType.length} ticket(s) sans \`Type:\``);
  process.exit(0);
}
// Les gabarits de docs/agents/gabarits/ portent des placeholders : ils ne sont pas des cartes.
const cartes = ls('docs/**/*.map.md').filter((c) => !c.startsWith('docs/agents/gabarits/'));
const textesDesCartes = new Map(cartes.map((c) => [c, readFileSync(join(ROOT, c), 'utf8')]));
// Cartes de chantier dont la fiche ne nomme pas encore `Responsable:` et `Conducteur:`.
const sansFicheNouvelle = cartes.filter(
  (c) => controlerCarte({ nom: basename(c), texte: textesDesCartes.get(c) }).carte && !ficheNommeResponsableEtConducteur(textesDesCartes.get(c)),
);

// La dette `fiches` s'écrit une fois, à la pose : les cartes d'avant `Responsable:` et `Conducteur:`.
// La clé posée, elle ne reçoit plus rien.
if (process.argv.includes('--geler-fiches')) {
  if (Array.isArray(dette.fiches)) {
    console.error(
      'tickets : la dette `fiches` est déjà gelée (clé présente dans tickets-dette.json) ; elle ne grandit jamais. Poser `Responsable:` et `Conducteur:` dans la fiche de la carte.',
    );
    process.exit(1);
  }
  dette.fiches = sansFicheNouvelle;
  writeFileSync(DETTE, `${JSON.stringify(dette, null, 2)}\n`);
  console.log(`tickets : dette \`fiches\` gelée — ${sansFicheNouvelle.length} carte(s) sans \`Responsable:\` et \`Conducteur:\``);
  process.exit(0);
}
const fichesEnDette = new Set(sansFicheNouvelle.filter((c) => fichesGelees.has(c)));
const fichiersDeCouts = ls(...FICHIERS_DE_COUTS).map((c) => lireFichierDeCouts(c, readFileSync(join(ROOT, c), 'utf8')));
const cartesEnDette = new Set();
for (const chemin of cartes) {
  const r = controlerCarte({ nom: basename(chemin), texte: textesDesCartes.get(chemin), ficheGelee: fichesEnDette.has(chemin), plafonds, transition, fichiersDeCouts });
  if (cartesGelees.has(chemin)) {
    if (r.erreurs.length > 0) cartesEnDette.add(chemin);
    continue;
  }
  for (const e of r.erreurs) erreurs.push(`${chemin}:${e.ligne} : ${e.message}`);
}
for (const e of ecartsCouts({
  fichiers: fichiersDeCouts,
  cartes: cartes.map((c) => ({ chemin: c, texte: textesDesCartes.get(c), gelee: fichesEnDette.has(c) })),
  programmes: ls('docs/**/*.programme.md').map((c) => ({ chemin: c, texte: readFileSync(join(ROOT, c), 'utf8') })),
  transition,
  plafonds,
}))
  erreurs.push(`${e.chemin}:${e.ligne} : ${e.message}`);
erreurs.push(
  ...reservationsEnDouble(
    cartes.filter((c) => !cartesGelees.has(c)).map((chemin) => ({ chemin, texte: textesDesCartes.get(chemin) })),
  ),
);
const eteintes = [
  ...(dette.tickets ?? []).filter((c) => !detteActive.has(c)),
  ...[...cartesGelees].filter((c) => !cartesEnDette.has(c)),
  ...[...doublonsGeles].filter((id) => !doublons.some((d) => d.id === id)),
  ...[...typesGeles].filter((c) => !typesEnDette.has(c)),
  ...[...fichesGelees].filter((c) => !fichesEnDette.has(c)),
];

if (process.argv.includes('--elaguer')) {
  const presents = new Set(chemins);
  dette.tickets = (dette.tickets ?? []).filter((c) => detteActive.has(c) || !presents.has(c));
  dette.cartes = (dette.cartes ?? []).filter((c) => cartesEnDette.has(c) || !cartes.includes(c));
  dette.identifiants = (dette.identifiants ?? []).filter((id) => doublons.some((d) => d.id === id));
  if (Array.isArray(dette.types)) dette.types = dette.types.filter((c) => typesEnDette.has(c));
  if (Array.isArray(dette.fiches)) dette.fiches = dette.fiches.filter((c) => fichesEnDette.has(c));
  writeFileSync(DETTE, `${JSON.stringify(dette, null, 2)}\n`);
  console.log(`tickets : dette élaguée — ${dette.tickets.length} ticket(s) prêt(s) hors format restent gelés`);
  process.exit(0);
}
if (avertissements.length > 0) {
  console.log(`tickets : ${avertissements.length} avertissement(s) de la preuve suffisante (observe : rien n'est refusé) :`);
  for (const a of avertissements) console.log(`  ${a}`);
}
if (erreurs.length > 0) {
  console.error(`tickets : ${erreurs.length} écart(s) :`);
  for (const e of erreurs) console.error(`  ${e}`);
  process.exit(1);
}
const elaguer = eteintes.length > 0 ? ` ; ${eteintes.length} entrée(s) éteinte(s), à retirer par --elaguer` : '';
console.log(
  `tickets : OK — ${chemins.length} tickets, dette gelée ${detteActive.size}, ${typesEnDette.size} sans Type: gelé(s), ${cartes.length} carte(s) dont ${cartesEnDette.size} gelée(s), ${fichesEnDette.size} fiche(s) d'avant Responsable:/Conducteur:${elaguer}`,
);
