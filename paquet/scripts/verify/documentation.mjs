#!/usr/bin/env node
/**
 * Contrôle `documentation` : ce qui se vérifie mécaniquement de la fiche `.claude/rules/documentation.md` du dépôt.
 * Posé par le plugin maj-skills (skill `documenter`, gabarit `references/scripts/verify/`) ; il remplace le gate
 * `glossaire` de `socle-monorepo`, dont il reprend la dette.
 *
 * Pourquoi. Une information a un seul endroit. Deux écarts se voient sans lire le sens : une entrée du glossaire qui
 * porte une règle ou un renvoi, et un énoncé de règle recopié hors de son fichier.
 *
 * Règles (logique pure dans documentation-regles.mjs) :
 *   1. dans chaque fichier du glossaire (la ligne « Glossaire : » de la fiche ; sans elle, chaque `GLOSSARY.md`) suivi par git, aucune entrée ne porte un identifiant de la nomenclature, une décision
 *      `P-<n>` ou `A-<n>`, ni un mot interdit que la fiche liste (ligne « Interdit dans une entrée », lue ici) ;
 *   2. aucune suite d'au moins 12 mots du corps d'un fichier de règle (la ligne « Fichiers de règle : » de la fiche)
 *      n'apparaît dans un autre document `.md` suivi des `paths:` de la fiche, hors de ce que sa ligne « Hors du
 *      contrôle des redites : » écarte ; une suite faite uniquement d'identifiants entiers (`RULE_NORD_LIC-4`, un cas
 *      `#licence-expiree`, un ticket `SPEC_ALL_SOC-1.02`) est une citation et passe ;
 *   3. la fiche suit la structure du dépôt : un endroit qu'elle nomme (colonne « Son seul endroit » de la table, ligne
 *      « Fichiers de règle : ») absent de l'arbre, et que l'historique du clone montre déplacé (le commit qui en a retiré
 *      le dernier fichier en a renommé un ailleurs), est refusé ; un endroit jamais créé, ou vidé sans être déplacé,
 *      passe (un dossier naît avec son premier fichier) ; un déplacement plus ancien que la fenêtre d'un clone
 *      superficiel n'est pas vu ;
 *   4. chaque document `.md` suivi est couvert par les `paths:` de la fiche, ou écarté par sa ligne « Hors de la fiche : ».
 *
 * Dette : `glossaire-dette.json` (celle du gate `glossaire`, reprise telle quelle), à exceptions décroissantes. Clé
 * `entrees` (`<fichier>#<entrée>`) pour le glossaire ; clé `redites` (`<document>#<fichier de la règle>` → nombre) pour
 * les redites qu'une consolidation laisse, sur décision du produit. Chaque clé s'écrit une seule fois, par `--geler` ;
 * `--elaguer` retire les entrées éteintes et abaisse les nombres. `--base <réf>` (CI, sur une PR) : une entrée gelée,
 * ou une redite gelée sur une ligne, que le diff touche n'est plus couverte ; une redite au-delà du nombre gelé est refusée.
 *
 * Usage : node scripts/verify/documentation.mjs [--base <réf>] [--elaguer | --geler]
 * Sorties : 0 conforme · 1 écart(s), chacun nommé, ou fiche illisible · 2 argument ou base illisible, dette déjà gelée.
 * Racine : le dépôt qui contient scripts/ ; `PROJET_RACINE` la remplace (tests).
 */
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  cleDette,
  correspond,
  documentsHorsFiche,
  endroitsDisparus,
  endroitsNommes,
  decompte,
  ecartsDeRedites,
  ecartsDuGlossaire,
  entreesTouchees,
  fichiersGlossaire,
  regleRetiree,
  indexRegles,
  lireSousRacine,
  lignesTouchees,
  marqueNonRemplie,
  ligneNonRemplie,
  destination,
  message,
  motifsDeFiche,
  motifsHorsFiche,
  motifsHorsRedites,
  motifsRegles,
  motsInterdits,
  reditesRefusees,
} from './documentation-regles.mjs';

const ROOT = process.env.PROJET_RACINE ?? new URL('../..', import.meta.url).pathname;
const FICHE = '.claude/rules/documentation.md';
const DETTE = join(ROOT, 'scripts/verify/glossaire-dette.json');
const args = process.argv.slice(2);
const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
// Toute lecture passe par `lireSousRacine` : un chemin qui sort du dépôt, ou un lien symbolique, n'est jamais lu.
const lire = (f) => lireSousRacine(ROOT, f) ?? '';
const echouer = (texte) => {
  console.error(`documentation : ${texte}`);
  process.exit(1);
};

// La fiche : tout ce que le contrôle juge s'y lit.
if (lireSousRacine(ROOT, FICHE) === null) echouer(`${FICHE} absente ; la poser depuis le gabarit du skill documenter (skills/chaine/documenter/references/documentation.md du plugin), remplie pour le dépôt.`);
const fiche = lire(FICHE);
const interdits = motsInterdits(fiche);
if (!interdits) echouer(`${FICHE} : la ligne « Interdit dans une entrée : « … », … » de la section « ## Le glossaire » ne se lit pas ; le contrôle y lit les mots interdits.`);
const chemins = motifsDeFiche(fiche);
if (!chemins) echouer(`${FICHE} : les paths: de l'en-tête ne se lisent pas ; le contrôle y lit les documents à juger.`);
const regles = motifsRegles(fiche);
if (!regles || regles.length === 0) echouer(`${FICHE} : la ligne « Fichiers de règle : \`<motif>\` » ne se lit pas ; le contrôle y lit où vivent les règles.`);
const horsRedites = motifsHorsRedites(fiche);
const horsFiche = motifsHorsFiche(fiche);
const nommes = fichiersGlossaire(fiche);
if (nommes && nommes.length === 0) echouer(`${FICHE} : la ligne « Glossaire : \`<fichier>\` » de la section « ## Le glossaire » ne porte aucun chemin lisible ; le contrôle y lit le ou les fichiers du glossaire.`);
if (ligneNonRemplie(fiche) || marqueNonRemplie([...chemins, ...regles, ...horsRedites, ...horsFiche, ...(nommes ?? [])])) echouer(`${FICHE} : une marque {{…}} n'est pas remplie (paths:, « Fichiers de règle : », « Hors du contrôle des redites : », « Hors de la fiche : » ou « Glossaire : ») ; la remplir pour le dépôt.`);

const suivis = git('ls-files', '-z').split('\0').filter(Boolean);

// 1. Le glossaire.
const absents = (nommes ?? []).filter((f) => !suivis.includes(f));
if (absents.length > 0) echouer(`${FICHE} : le glossaire « ${absents.join(' », « ')} », nommé par la ligne « Glossaire : », n'existe pas (ou n'est pas suivi par git) ; corriger le chemin dans la fiche.`);
const glossaires = nommes ? suivis.filter((f) => nommes.includes(f)) : suivis.filter((f) => f === 'GLOSSARY.md' || f.endsWith('/GLOSSARY.md'));
const textes = new Map(glossaires.map((f) => [f, lire(f)]));
const ecarts = glossaires.flatMap((f) => ecartsDuGlossaire(textes.get(f), interdits).map((e) => ({ fichier: f, ...e, cle: cleDette(f, e.entree) })));
const texteDette = lireSousRacine(ROOT, 'scripts/verify/glossaire-dette.json');
const dette = texteDette ? JSON.parse(texteDette) : {};
const actives = new Set(ecarts.map((e) => e.cle));

// 2. Les redites d'un énoncé de règle.
const fichiersRegles = suivis.filter((f) => correspond(f, regles));
const textesRegles = fichiersRegles.map((chemin) => ({ chemin, texte: lire(chemin) }));
const index = indexRegles(textesRegles);
const reglesRetirees = textesRegles.filter(({ texte }) => regleRetiree(texte)).length;
const estRegle = new Set(fichiersRegles);
const documents = suivis.filter((f) => f.endsWith('.md') && !estRegle.has(f) && correspond(f, chemins) && !correspond(f, horsRedites) && lireSousRacine(ROOT, f) !== null);
const ecartsRedites = documents.flatMap((f) => ecartsDeRedites(f, lire(f), index).map((e) => ({ fichier: f, ...e })));
const actuelles = decompte(ecartsRedites);
const gelees = dette.redites && typeof dette.redites === 'object' ? dette.redites : null;

const ecrireDette = () => writeFileSync(DETTE, `${JSON.stringify(dette, null, 2)}\n`);
if (args.includes('--geler')) {
  // Chaque part se gèle une seule fois : le glossaire (`entrees`) et les redites (`redites`).
  if (Array.isArray(dette.entrees) && gelees) {
    console.error("documentation : la dette est déjà gelée (clés `entrees` et `redites` présentes dans glossaire-dette.json) ; elle ne grandit jamais. Déplacer l'énoncé dans le fichier de la règle, ou citer la règle par son identifiant.");
    process.exit(2);
  }
  const gele = [];
  if (!Array.isArray(dette.entrees)) {
    dette.entrees = [...actives].sort();
    gele.push(`${dette.entrees.length} entrée(s) du glossaire`);
  }
  if (!gelees) {
    dette.redites = actuelles;
    gele.push(`${ecartsRedites.length} redite(s) dans ${Object.keys(actuelles).length} couple(s) document-règle`);
  }
  ecrireDette();
  console.log(`documentation : dette gelée — ${gele.join(' ; ')}`);
  process.exit(0);
}
const geles = new Set(dette.entrees ?? []);
const eteintes = [...geles].filter((c) => !actives.has(c));
const reditesEteintes = gelees ? Object.entries(gelees).reduce((n, [c, k]) => n + Math.max(0, k - (actuelles[c] ?? 0)), 0) : 0;
if (args.includes('--elaguer')) {
  if (Array.isArray(dette.entrees)) dette.entrees = dette.entrees.filter((c) => actives.has(c));
  if (gelees) dette.redites = Object.fromEntries(Object.entries(gelees).map(([c, k]) => [c, Math.min(k, actuelles[c] ?? 0)]).filter(([, k]) => k > 0));
  ecrireDette();
  const restes = dette.redites ? Object.values(dette.redites).reduce((n, k) => n + k, 0) : 0;
  console.log(`documentation : dette élaguée — ${(dette.entrees ?? []).length} entrée(s) et ${restes} redite(s) restent gelées`);
  process.exit(0);
}

// `--base` : les entrées et les lignes que le diff touche sortent de la dette.
const touchees = new Set();
let lignesDuDiff = new Map();
const i = args.indexOf('--base');
if (i !== -1) {
  const base = args[i + 1];
  if (!base || base.startsWith('--')) {
    console.error('documentation : --base sans valeur');
    process.exit(2);
  }
  let diff;
  try {
    const depart = git('merge-base', base, 'HEAD').trim();
    diff = git('diff', '--unified=0', '--no-color', '--no-ext-diff', '--no-renames', depart, 'HEAD');
  } catch (e) {
    console.error(`documentation : base « ${base} » illisible (${String(e.message).split('\n')[0]}) : git fetch origin <base>, ou --base <réf>`);
    process.exit(2);
  }
  lignesDuDiff = lignesTouchees(diff);
  for (const [f, lignes] of lignesDuDiff) {
    if (!textes.has(f)) continue;
    for (const entree of entreesTouchees(textes.get(f), lignes)) touchees.add(cleDette(f, entree));
  }
}
const refuses = ecarts.filter((e) => !geles.has(e.cle) || touchees.has(e.cle));
const erreurs = refuses.map((e) => message(e.fichier, e) + (geles.has(e.cle) ? ' (entrée gelée, touchée par la PR : la dette ne la couvre plus)' : ''));
erreurs.push(...reditesRefusees(ecartsRedites, gelees, (e) => lignesDuDiff.get(e.fichier)?.has(e.ligne) ?? false));

// 3. La fiche suit la structure du dépôt : un endroit qu'elle nomme et que l'historique du clone montre déplacé.
const deplacement = (endroit) => {
  try {
    const commit = git('log', '-1', '--format=%h', '--no-renames', '--diff-filter=D', '--', endroit).trim();
    if (!commit) return null;
    const renommages = git('show', '-M', '--format=', '--name-status', commit)
      .split('\n')
      .map((l) => l.split('\t'))
      .filter((c) => /^R\d*$/.test(c[0]) && c.length === 3)
      .map((c) => [c[1], c[2]]);
    const vers = destination(endroit, renommages);
    return vers ? { commit, vers } : null;
  } catch {
    return null;
  }
};
for (const { endroit, commit, vers } of endroitsDisparus(endroitsNommes(fiche), suivis, deplacement))
  erreurs.push(`${FICHE} : nomme \`${endroit}\` comme endroit de la documentation, déplacé vers \`${vers}\` au commit ${commit} ; mettre la fiche à jour dans la même PR.`);

// 4. Chaque document `.md` suivi relève de la fiche.
for (const f of documentsHorsFiche(suivis, chemins, horsFiche))
  erreurs.push(`${f} : document hors de la fiche, aucun motif des paths: de ${FICHE} ne le couvre ; l'ajouter aux paths: (et à la table « Quelle information va où »), ou à la ligne « Hors de la fiche : » s'il n'est pas de la documentation.`);

if (erreurs.length > 0) {
  console.error(`documentation : ${erreurs.length} écart(s) — une information, un seul endroit (${FICHE}) :`);
  for (const e of erreurs) console.error(`  ${e}`);
  process.exit(1);
}
const elaguer = eteintes.length > 0 ? ` ; ${eteintes.length} entrée(s) éteinte(s), à retirer par --elaguer` : '';
const couvertes = ecartsRedites.length;
const horsDette = couvertes > 0 ? ` hors ${couvertes} redite(s) gelée(s)` : '';
const reditesAElaguer = reditesEteintes > 0 ? ` ; ${reditesEteintes} redite(s) éteinte(s), à retirer par --elaguer` : '';
console.log(
  `documentation : OK — ${glossaires.length} glossaire(s), ${[...geles].filter((c) => actives.has(c)).length} entrée(s) gelée(s)${elaguer} ; ${fichiersRegles.length} règle(s)${reglesRetirees ? `, dont ${reglesRetirees} obsolète(s) ou rejetée(s) non lue(s)` : ''}, ${documents.length} document(s) sans redite${horsDette}${reditesAElaguer}`,
);
