#!/usr/bin/env node
/**
 * Gate `glossaire`.
 *
 * Pourquoi. Dans un projet, le glossaire s'était mis à porter des règles : ce qui bloque, un seuil, une valeur par
 * défaut, un renvoi à une décision. Une décision renversée laissait l'ancienne règle vivante dans le glossaire, et une
 * session la lisait comme un fait. Le glossaire ne définit que des mots ; une règle s'écrit une seule fois, dans son
 * fichier de règle (docs/methode/decisions.md § « GLOSSARY.md — le langage ubiquitaire »).
 *
 * Fichiers lus : chaque `GLOSSARY.md` suivi par git (la racine, et ceux des contextes d'un projet à plusieurs
 * contextes). Règles pures, frontière et liste fermée des marqueurs : glossaire-regles.mjs.
 *
 * Dette : `glossaire-dette.json`, à exceptions décroissantes, pour qu'un projet existant adopte le gate par étapes.
 * Sa clé `entrees` (`<fichier>#<entrée>`) s'écrit une seule fois, par `--geler`, et n'existe pas avant ; elle ne
 * reçoit jamais d'entrée nouvelle. `--elaguer` retire les entrées éteintes (corrigées ou disparues).
 *
 * `--base <réf>` (CI, sur une PR) : une entrée gelée que le diff touche n'est plus couverte par la dette. Une PR qui
 * touche une entrée du glossaire en retire les énoncés de règle et les renvois.
 *
 * Usage : node scripts/verify/glossaire.mjs [--base <réf>] [--elaguer | --geler]   (pnpm check, étape check:contexte)
 * Sorties : 0 conforme · 1 écart(s), chacun nommé · 2 argument ou base illisible, dette déjà gelée.
 * Racine : le dépôt qui contient scripts/ ; `PROJET_RACINE` la remplace (tests).
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { cleDette, ecartsDuGlossaire, entreesTouchees, lignesTouchees, message } from './glossaire-regles.mjs';

const ROOT = process.env.PROJET_RACINE ?? new URL('../..', import.meta.url).pathname;
const DETTE = join(ROOT, 'scripts/verify/glossaire-dette.json');
const args = process.argv.slice(2);
const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });

const glossaires = git('ls-files', '-z')
  .split('\0')
  .filter((f) => f === 'GLOSSARY.md' || f.endsWith('/GLOSSARY.md'));
const textes = new Map(glossaires.map((f) => [f, readFileSync(join(ROOT, f), 'utf8')]));
const ecarts = glossaires.flatMap((f) => ecartsDuGlossaire(textes.get(f)).map((e) => ({ fichier: f, ...e, cle: cleDette(f, e.entree) })));

const dette = existsSync(DETTE) ? JSON.parse(readFileSync(DETTE, 'utf8')) : {};
const actives = new Set(ecarts.map((e) => e.cle));

if (args.includes('--geler')) {
  if (Array.isArray(dette.entrees)) {
    console.error('glossaire : la dette est déjà gelée (clé `entrees` présente dans glossaire-dette.json) ; elle ne grandit jamais. Déplacer l\'énoncé dans le fichier de la règle.');
    process.exit(2);
  }
  dette.entrees = [...actives].sort();
  writeFileSync(DETTE, `${JSON.stringify(dette, null, 2)}\n`);
  console.log(`glossaire : dette gelée — ${dette.entrees.length} entrée(s)`);
  process.exit(0);
}

const geles = new Set(dette.entrees ?? []);
const eteintes = [...geles].filter((c) => !actives.has(c));
if (args.includes('--elaguer')) {
  if (Array.isArray(dette.entrees)) dette.entrees = dette.entrees.filter((c) => actives.has(c));
  writeFileSync(DETTE, `${JSON.stringify(dette, null, 2)}\n`);
  console.log(`glossaire : dette élaguée — ${(dette.entrees ?? []).length} entrée(s) restent gelées`);
  process.exit(0);
}

// `--base` : les entrées que le diff touche sortent de la dette.
const touchees = new Set();
const i = args.indexOf('--base');
if (i !== -1) {
  const base = args[i + 1];
  if (!base || base.startsWith('--')) {
    console.error('glossaire : --base sans valeur');
    process.exit(2);
  }
  let diff;
  try {
    const depart = git('merge-base', base, 'HEAD').trim();
    diff = glossaires.length > 0 ? git('diff', '--unified=0', '--no-color', '--no-ext-diff', depart, 'HEAD', '--', ...glossaires) : '';
  } catch (e) {
    console.error(`glossaire : base « ${base} » illisible (${String(e.message).split('\n')[0]}) : git fetch origin <base>, ou --base <réf>`);
    process.exit(2);
  }
  for (const [f, lignes] of lignesTouchees(diff)) {
    if (!textes.has(f)) continue;
    for (const entree of entreesTouchees(textes.get(f), lignes)) touchees.add(cleDette(f, entree));
  }
}

const refuses = ecarts.filter((e) => !geles.has(e.cle) || touchees.has(e.cle));
if (refuses.length > 0) {
  console.error(`glossaire : ${refuses.length} écart(s) — le glossaire ne définit que des mots :`);
  for (const e of refuses) {
    const touche = geles.has(e.cle) ? ' (entrée gelée, touchée par la PR : la dette ne la couvre plus)' : '';
    console.error(`  ${message(e.fichier, e)}${touche}`);
  }
  process.exit(1);
}
const elaguer = eteintes.length > 0 ? ` ; ${eteintes.length} entrée(s) éteinte(s), à retirer par --elaguer` : '';
console.log(`glossaire : OK — ${glossaires.length} glossaire(s), ${[...geles].filter((c) => actives.has(c)).length} entrée(s) gelée(s)${elaguer}`);
