#!/usr/bin/env node
/**
 * Reprise d'un dépôt existant : déplace la section `## Coût` des cartes vers `docs/couts/` (spec `couts-dossier`).
 *
 * Pour chaque carte de chantier finie (`Phase: 6-nettoyage` ou `fini`) et chaque carte de programme : les lignes de la
 * section passent dans `docs/couts/<nom>.md`, la section quitte la carte, et la fiche reçoit la ligne `Coûts:`. Une carte
 * en cours vit sur la branche de son sujet : elle garde sa section, et le dépôt garde alors la clé de transition du
 * contrat (`"couts": { "transition": true }`), sauf `--en-cours`, qui les déplace aussi.
 *
 * Le total des coûts et le nombre de lignes chiffrées sont comparés avant et après, sur le texte à écrire puis sur les
 * fichiers écrits. Un coût illisible, un en-tête de tableau inattendu ou une ligne `Sujet:` mal formée arrête tout avant
 * la première écriture, et chaque ligne à corriger est nommée. Un libellé vide, en double, ou qui porte un identifiant de
 * session est remplacé par « <rôle> <ticket ou nom> (reprise) », et chaque remplacement est affiché.
 *
 * L'ancien registre `docs/agents/couts.md` est supprimé, son entrée de `scripts/docs/index-generes.json` nomme
 * `docs/couts/index.md`, et l'index est généré.
 *
 * Usage : node scripts/docs/migrer-couts.mjs [--en-cours] [--appliquer]   (sans --appliquer : dit ce qu'il ferait)
 * Sorties : 0 fait, ou rien à faire · 1 à corriger d'abord, rien n'est écrit · 2 usage.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import {
  ANCIEN_REGISTRE,
  COLONNES_DE_CARTE,
  DOSSIER,
  INDEX,
  NON_RELEVE,
  PORTE_UN_IDENTIFIANT,
  cellules,
  contexteEnTokens,
  ecrireFichierDeCouts,
  enEuros,
  ligneCouts,
  lireFichierDeCouts,
  lireTransition,
  montant,
  porteDesCouts,
  sansSectionCout,
  sectionCout,
  sujetsDuTexte,
  tableauDeLaSection,
} from './couts-regles.mjs';
import { CARTES, FICHIERS_DE_COUTS, enMarkdown, fichiers, lireSources } from './couts.mjs';

const options = process.argv.slice(2);
const inconnue = options.find((o) => o !== '--en-cours' && o !== '--appliquer');
if (inconnue) {
  console.error(`migrer-couts : option inconnue « ${inconnue} » — usage : node scripts/docs/migrer-couts.mjs [--en-cours] [--appliquer]`);
  process.exit(2);
}
const appliquer = options.includes('--appliquer');
const enCours = options.includes('--en-cours');
const racine = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
const lire = (f) => readFileSync(join(racine, f), 'utf8');
const LISTE = 'scripts/docs/index-generes.json';

const aCorriger = [];
const arreter = (messages) => {
  for (const m of messages) console.error(`migrer-couts : ${m}`);
  console.error(`migrer-couts : ${messages.length} point(s) à corriger ; rien n'est écrit`);
  process.exit(1);
};

/** Le texte sans ses commentaires HTML, chacun remplacé par une fin de ligne ; null si l'un n'est jamais fermé. */
function sansCommentaires(texte) {
  const morceaux = [];
  let i = 0;
  for (;;) {
    const debut = texte.indexOf('<!--', i);
    if (debut === -1) return [...morceaux, texte.slice(i)].join('\n');
    const fin = texte.indexOf('-->', debut + 4);
    if (fin === -1) return null;
    morceaux.push(texte.slice(i, debut));
    i = fin + 3;
  }
}

/** En millionièmes, pour comparer deux totaux sans l'erreur d'arrondi des additions. */
const enMillioniemes = (n) => Math.round(n * 1e6);
const mesure = (couts) => ({ total: couts.reduce((s, c) => s + enMillioniemes(c), 0), lignes: couts.length });
const enMots = (m) => `${enEuros(m.total / 1e6)} $ sur ${m.lignes} ligne(s) chiffrée(s)`;

// ── Lire : les cartes à déplacer, celles qui restent, les fichiers de coûts déjà là ──────────────────────────────
const cartes = fichiers(racine, ...CARTES).map((chemin) => ({ chemin, texte: lire(chemin) }));
const programmes = fichiers(racine, ':(top,glob)docs/**/*.programme.md', ':(top,exclude,glob)docs/**/gabarits/**').map((chemin) => ({
  chemin,
  texte: lire(chemin),
  programme: chemin.replace(/^.*\//, '').replace(/\.programme\.md$/, ''),
}));
const finie = (texte) => /^Phase:[ \t]*(6-nettoyage|fini)(\s|$)/m.test(texte);
const avecSection = [...cartes, ...programmes].filter((c) => sectionCout(c.texte) !== null);
const restent = avecSection.filter((c) => !c.programme && !enCours && !finie(c.texte));
const aDeplacer = avecSection.filter((c) => !restent.includes(c));

const deja = new Map(fichiers(racine, ...FICHIERS_DE_COUTS).map((f) => [f, lireFichierDeCouts(f, lire(f))]));
for (const f of deja.values()) for (const e of f.erreurs) aCorriger.push(`${f.chemin}:${e.ligne} : ${e.message}`);

// ── Ranger chaque carte dans son fichier ─────────────────────────────────────────────────────────────────────────
const cibles = new Map();
const cible = (chemin, neuf) => {
  if (!cibles.has(chemin)) {
    const d = deja.get(chemin);
    cibles.set(chemin, { chemin, sujets: d ? [...d.sujets] : [], programme: d?.programme ?? null, lignes: d ? [...d.lignes] : [], notes: [], texteDeja: d ? lire(chemin) : null, ...(d ? {} : neuf) });
  }
  return cibles.get(chemin);
};
const nomsDeSujetsPris = new Set([...cartes.flatMap((c) => sujetsDuTexte(c.texte)), ...[...deja.values()].flatMap((f) => f.sujets)]);
const avant = [...deja.values()].flatMap((f) => f.lignes.map((l) => l.cout).filter((c) => c !== null));
const remplaces = [];

// Les chantiers d'abord : un programme du même nom prend alors le nom qui reste.
for (const carte of [...aDeplacer].sort((a, b) => Number(Boolean(a.programme)) - Number(Boolean(b.programme)))) {
  const sujets = carte.programme ? [] : sujetsDuTexte(carte.texte);
  if (!carte.programme && sujets.length === 0) {
    aCorriger.push(`${carte.chemin} : ligne \`Sujet:\` absente ou mal formée (attendu \`Sujet: sujet/<nom>\`) : le nom du fichier de coûts en vient`);
    continue;
  }
  const chemin = carte.programme ? `${DOSSIER}/${carte.programme}${nomsDeSujetsPris.has(carte.programme) ? '-programme' : ''}.md` : `${DOSSIER}/${sujets[0]}.md`;
  const c = cible(chemin, { programme: carte.programme ?? null });
  for (const s of sujets) if (!c.sujets.includes(s)) c.sujets.push(s);
  carte.cible = c;

  const tableau = tableauDeLaSection(carte.texte);
  if (tableau.length && porteDesCouts(carte.texte) && cellules(tableau[0]).join('|') !== COLONNES_DE_CARTE.join('|')) {
    aCorriger.push(`${carte.chemin} : en-tête du tableau de \`## Coût\` « ${tableau[0].trim()} » : attendu les colonnes ${COLONNES_DE_CARTE.join(', ')}`);
    continue;
  }
  carte.libelles = new Map();
  for (const brute of tableau.slice(2)) {
    const cs = cellules(brute);
    if (cs.every((x) => NON_RELEVE.test(x))) continue; // une ligne de gabarit ou vide
    if (cs.length !== COLONNES_DE_CARTE.length) {
      aCorriger.push(`${carte.chemin} : ${cs.length} cellule(s), attendu ${COLONNES_DE_CARTE.length} : ${brute.trim()}`);
      continue;
    }
    const [role, ticket, session, , tokens, texteCout] = cs.map((x) => (/^$|^\{\{.*\}\}$/.test(x) ? '—' : x));
    const cout = montant(texteCout);
    if (cout === null && !NON_RELEVE.test(texteCout)) aCorriger.push(`${carte.chemin} : coût illisible « ${texteCout} » (attendu un montant, \`à relever\` ou \`—\`) : ${brute.trim()}`);
    if (!NON_RELEVE.test(tokens) && contexteEnTokens(tokens) === null) aCorriger.push(`${carte.chemin} : « Contexte max » « ${tokens} » illisible (attendu un entier, \`174 k\`, \`à relever\` ou \`—\`) : ${brute.trim()}`);
    if (role === '—') aCorriger.push(`${carte.chemin} : rôle absent : ${brute.trim()}`);
    if (cout !== null) avant.push(cout);
    const pris = new Set(c.lignes.map((l) => l.session));
    let libelle = session;
    if (session === '—' || PORTE_UN_IDENTIFIANT.test(session) || pris.has(session)) {
      const base = session === '—' || PORTE_UN_IDENTIFIANT.test(session) ? `${role} ${ticket === '—' ? (carte.programme ?? sujets[0]) : ticket} (reprise)` : session;
      libelle = base;
      for (let rang = 2; pris.has(libelle); rang++) libelle = `${base} (${rang})`;
      remplaces.push(`${carte.chemin} : session « ${session} » → « ${libelle} »`);
      if (PORTE_UN_IDENTIFIANT.test(session)) carte.libelles.set(session, libelle);
    }
    c.lignes.push({ session: libelle, role, ticket, tokens, texteCout, cout });
  }
  // Le texte libre de la section suit ses coûts ; les commentaires du gabarit, non.
  const sansCommentaire = sansCommentaires(sectionCout(carte.texte));
  if (sansCommentaire === null) {
    aCorriger.push(`${carte.chemin} : commentaire \`<!--\` jamais fermé dans la section \`## Coût\``);
    continue;
  }
  const prose = sansCommentaire
    .split('\n')
    .filter((l) => l.trim() && !l.trim().startsWith('|'));
  if (prose.length) c.notes.push(...(c.notes.length ? [''] : []), ...prose);
}
if (aCorriger.length) arreter(aCorriger);

// ── Le texte à écrire, relu par le lecteur de l'index, et la mesure d'avant et d'après ───────────────────────────
for (const c of cibles.values()) {
  const nom = c.programme ? `programme ${c.programme}` : c.sujets.join(', ');
  // Le texte libre d'un fichier déjà là est gardé : ce qui suit son tableau.
  const dejaEcrit = c.texteDeja ? c.texteDeja.split('\n').filter((l) => l.trim() && !/^(\||# |Sujet:|Programme:)/.test(l.trim())) : [];
  c.texte = ecrireFichierDeCouts({ titre: nom, entete: c.programme ? `Programme: ${c.programme}` : `Sujet: ${c.sujets.map((s) => `sujet/${s}`).join(', ')}`, lignes: c.lignes, notes: [...dejaEcrit, ...c.notes] });
}
for (const carte of aDeplacer) {
  let texte = sansSectionCout(carte.texte);
  // Un identifiant remplacé l'est aussi dans `## Dépassements`, dont le libellé est la clé.
  for (const [ancien, neuf] of carte.libelles) texte = texte.split('\n').map((l) => (l.trim().startsWith('|') && cellules(l)[0] === ancien ? l.replace(ancien, () => neuf) : l)).join('\n');
  if (!ligneCouts(texte)) {
    const lignes = texte.split('\n');
    const apres = [/^Conducteur:/, /^Architecte:/, /^Phase:/, /^Sujet:/].map((m) => lignes.findIndex((l) => m.test(l))).find((i) => i !== -1);
    if (apres === undefined) arreter([`${carte.chemin} : ni ligne \`Phase:\` ni ligne \`Sujet:\` où écrire la ligne \`Coûts:\``]);
    lignes.splice(apres + 1, 0, `Coûts: ${carte.cible.chemin}`);
    texte = lignes.join('\n');
  }
  carte.neuf = `${texte.replace(/\n+$/, '')}\n`;
}
const mesurer = (textes) => mesure(textes.flatMap(([chemin, texte]) => {
  const f = lireFichierDeCouts(chemin, texte);
  if (f.erreurs.length) arreter(f.erreurs.map((e) => `${chemin}:${e.ligne} : ${e.message}`));
  return f.lignes.map((l) => l.cout).filter((c) => c !== null);
}));
const intacts = [...deja.keys()].filter((f) => !cibles.has(f));
const mAvant = mesure(avant);
const mApres = mesurer([...intacts.map((f) => [f, lire(f)]), ...[...cibles.values()].map((c) => [c.chemin, c.texte])]);
const egaux = (a, b) => a.total === b.total && a.lignes === b.lignes;
if (!egaux(mAvant, mApres)) arreter([`total différent : ${enMots(mAvant)} avant, ${enMots(mApres)} après`]);

// Une carte qui garde ses coûts sort de l'index sans la clé de transition.
const contrat = join(racine, '.claude/chaine.json');
let transition;
try {
  transition = lireTransition(existsSync(contrat) ? readFileSync(contrat, 'utf8') : null);
} catch (e) {
  arreter([e.message]);
}
const gardent = restent.filter((c) => porteDesCouts(c.texte));
if (gardent.length && !transition)
  arreter([`${gardent.length} carte(s) en cours gardent leurs coûts (${gardent.map((c) => c.chemin).join(', ')}) : ajouter d'abord \`"couts": { "transition": true }\` à .claude/chaine.json, ou les déplacer aussi (--en-cours)`]);

// ── Dire, puis écrire ────────────────────────────────────────────────────────────────────────────────────────────
for (const c of aDeplacer) console.log(`${c.chemin} → ${c.cible.chemin}`);
for (const c of restent) console.log(`${c.chemin} : en cours, garde sa section \`## Coût\``);
for (const r of remplaces) console.log(`libellé remplacé — ${r}`);
console.log(`total avant : ${enMots(mAvant)} ; après : ${enMots(mApres)}`);
if (!appliquer) {
  console.log("rien n'est écrit : rejouer avec --appliquer");
  process.exit(0);
}
mkdirSync(join(racine, DOSSIER), { recursive: true });
for (const c of cibles.values()) writeFileSync(join(racine, c.chemin), c.texte);
for (const c of aDeplacer) writeFileSync(join(racine, c.chemin), c.neuf);
// Relu sur le disque : ce que l'index et le gate liront.
const relu = mesurer(fichiers(racine, ...FICHIERS_DE_COUTS).map((f) => [f, lire(f)]));
if (!egaux(mAvant, relu)) {
  console.error(`migrer-couts : total relu sur le disque différent : ${enMots(mAvant)} avant, ${enMots(relu)} après ; annuler par \`git checkout -- docs\` et le dire`);
  process.exit(1);
}
rmSync(join(racine, ANCIEN_REGISTRE), { force: true });
if (existsSync(join(racine, LISTE))) {
  const texte = lire(LISTE);
  if (texte.includes(`"${ANCIEN_REGISTRE}"`)) writeFileSync(join(racine, LISTE), texte.replace(`"${ANCIEN_REGISTRE}"`, `"${INDEX}"`));
  else if (!texte.includes(`"${INDEX}"`)) console.log(`${LISTE} ne déclare pas ${INDEX} : y ajouter { "chemin": "${INDEX}", "commande": "node scripts/docs/couts.mjs" }`);
}
mkdirSync(dirname(join(racine, INDEX)), { recursive: true });
writeFileSync(join(racine, INDEX), enMarkdown(lireSources(racine)));
console.log(`écrit : ${cibles.size} fichier(s) de coûts, ${aDeplacer.length} carte(s), ${INDEX}`);
if (transition && !gardent.length) console.log('plus aucune carte ne porte de coûts : retirer la clé `couts` de .claude/chaine.json');
