#!/usr/bin/env node
// Le bloc `socle:poses-du-plugin` de `.prettierignore` : les fichiers que les skills du plugin posent sous `scripts/`,
// un par ligne, les tests du plugin, qu'un projet garde pour un script adapté, et les données que ces scripts écrivent.
// Un script que le projet écrit dans les mêmes dossiers n'y est pas : Prettier et ESLint le lisent.
// Ces scripts sont du code vendu, que le projet ne modifie jamais (une repose les remplace). Prettier, lint-staged et
// ESLint (`eslint.config.mjs` du socle lit ce bloc) les laissent de côté. Sans le bloc, un `prettier --write` ou le hook
// lint-staged reformate les copies : elles ne sont plus identiques au plugin, et la relecture les relit en entier
// (défaut relevé en exploitation : environ 10 000 lignes de scripts entrées dans le diff relu d'une PR de mise à niveau
// de la chaîne).
//
// Chaque étape « poser » d'un skill qui pose des scripts sous `scripts/` le joue, après sa copie :
//   node scripts/docs/poses-du-plugin.mjs           écrit le bloc, ou le met à jour ; ne touche rien hors du bloc
//   node scripts/docs/poses-du-plugin.mjs --check   sort en 1 si le bloc manque ou diffère, ou si `eslint.config.mjs` le
//                                                   lit encore comme des dossiers, en le disant ; vérifie aussi que
//                                                   chaque script posé est celui du plugin, d'après le relevé
//                                                   `.claude/scripts-poses.json`
// Le relevé porte l'empreinte de chaque script posé. Seul le plugin l'écrit (skill `tickets`, « Le relevé des scripts
// posés ») : une commande du projet qui recalculerait les empreintes rendrait vert n'importe quel changement. Ce script
// ne sait donc que le vérifier, et aucun de ses messages ne propose de le réécrire. Un relevé absent est un écart.
// Les tests du plugin ne sont pas posés : il refuse aussi un test du plugin, ou une de ses aides, resté dans le projet, sauf
// nommé par la déclaration d'un script adapté.
// Sorties : 0 fait (ou conforme) ; 1 écart (--check) ; 2 bloc mal formé, ou argument inconnu.
// Le fichier garde ses fins de ligne (CRLF s'il en porte) ; un second passage ne change rien.
import { createHash } from 'node:crypto';
import { existsSync, lstatSync, readFileSync, realpathSync, statSync, writeFileSync } from 'node:fs';
import { isAbsolute, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

/** Les fichiers que les skills posent, par dossier de `scripts/`. Un banc du plugin tient cette liste exacte. */
export const FICHIERS_POSES = {
  'scripts/agent/': [
    'apres-edition.mjs', 'demarrage.mjs', 'entree.mjs', 'fin-de-tour.mjs', 'garde-commandes.mjs',
    'garde-documentation-regles.mjs', 'garde-documentation.mjs', 'garde-fichiers.mjs', 'garde-github.mjs',
    'regles.mjs',
  ],
  'scripts/chaine/': [
    'boucle.sh', 'chemins-sensibles.mjs', 'commits-a-relire.mjs', 'contexte-ticket.mjs', 'corrections-de-forme.mjs',
    'decision-relecteur.mjs', 'demande.mjs', 'diff-revue.sh', 'double-relecture.mjs', 'file.sh', 'github.sh',
    'identifiant.mjs', 'integration.mjs', 'integration.sh', 'lot.sh', 'meme-contenu.sh', 'migrations-ordre.mjs',
    'passer.sh', 'pre-controle.sh', 'proprietaire.sh', 'refus.sh', 'renvoyer.sh', 'revue-exigee.mjs', 'sujet.sh',
    'titre-court.mjs', 'veille.sh', 'verdict.mjs',
  ],
  'scripts/ci/': [
    'comparer-fusion.mjs', 'index-a-jour.sh', 'jobs.json', 'perimetre.mjs',
  ],
  'scripts/docs/': [
    'archiver-tickets.mjs', 'avancement-regles.mjs', 'avancement.mjs', 'couts-regles.mjs', 'couts.mjs',
    'identifiants.mjs', 'index-fusion.mjs', 'ligne-sujet.mjs', 'migrer-couts.mjs', 'migrer-tickets.mjs',
    'next-id-branches.mjs', 'next-id.mjs', 'paquet-des-skills.mjs', 'poses-du-plugin.mjs', 'pr-ouvertes.mjs',
    'renvois.mjs', 'ticket-libre.mjs', 'vagues.mjs',
  ],
  'scripts/github/': [
    'develop.sh', 'pr-titre.mjs',
  ],
  'scripts/verify/': [
    'actions-durcie.mjs', 'anchorpost.mjs', 'budget-contexte.mjs', 'cas-criticite.mjs', 'ci.mjs',
    'circleci-durcie.mjs', 'circleci-valider.mjs', 'coherence-doc.mjs', 'coverage-diff-regles.mjs',
    'coverage-diff.mjs', 'criteres-diff.mjs', 'documentation-regles.mjs', 'documentation-seule.mjs',
    'documentation.mjs', 'glossaire-dette.json', 'mutation-regles-synthese.mjs', 'mutation-regles.mjs', 'preuves.mjs',
    'references-agent-dette.json', 'references-agent-integrees.json', 'references-agent-regles.mjs',
    'references-agent.mjs', 'settings-json-regles.mjs', 'settings-json.mjs', 'tests-creux.mjs', 'tests-du-projet.mjs',
    'tickets-dette.json', 'tickets-regles.mjs', 'tickets.mjs',
  ],
};
export const DOSSIERS_POSES = Object.keys(FICHIERS_POSES);
const chemins = (parDossier) => Object.entries(parDossier).flatMap(([dossier, noms]) => noms.map((nom) => `${dossier}${nom}`));
const CHEMINS_POSES = chemins(FICHIERS_POSES);
/** Les fichiers que le relevé suit : les fichiers posés, sauf les JSON que le projet remplit. */
export const SCRIPTS_SUIVIS = CHEMINS_POSES.filter((c) => !c.endsWith('.json')).sort();
/** Les fichiers dont les tests du plugin ont besoin, et eux seuls. */
export const AIDES_DES_TESTS = [
  'scripts/chaine/depot-jouet.mjs', 'scripts/chaine/faux-gh.mjs', 'scripts/chaine/lots-jouet.mjs', 'scripts/docs/depot-jouet.mjs',
  'scripts/docs/environnement-de-banc.mjs',
];
/** Les tests du plugin et leurs aides, qui restent dans le plugin, par leur chemin de projet. Un banc tient cette liste exacte. */
export const TESTS_DU_PLUGIN = chemins({
  'scripts/agent/': [
    'apres-edition.test.mjs', 'fin-de-tour.test.mjs', 'garde-commandes.test.mjs', 'garde-documentation.test.mjs',
    'garde-fichiers.test.mjs', 'garde-github.test.mjs', 'garde-illisible.test.mjs', 'regles.test.mjs',
  ],
  'scripts/chaine/': [
    'boucle-outils.test.mjs', 'checks-exiges-vides.test.mjs', 'chemins-sensibles.test.mjs',
    'circuit-des-brouillons.test.mjs', 'commits-a-relire.test.mjs', 'contexte-ticket.test.mjs',
    'corrections-de-forme.test.mjs', 'decision-relecteur.test.mjs', 'demande.test.mjs', 'depot-jouet.mjs',
    'diff-revue.test.mjs', 'double-relecture.test.mjs', 'environnement-des-bancs.test.mjs', 'faux-gh.mjs',
    'faux-gh.test.mjs', 'fusionner.test.mjs', 'github.test.mjs', 'identifiant.test.mjs', 'integration-banc.test.mjs',
    'integration.test.mjs', 'livraisons-avant-sujets.test.mjs', 'lots-contenu.test.mjs', 'lots-jouet.mjs',
    'lots-reprise.test.mjs', 'lots.test.mjs', 'meme-contenu.test.mjs', 'messages-du-regime.test.mjs', 'migrations-ordre.test.mjs', 'pre-controle.test.mjs',
    'relecture-suspendue.test.mjs', 'revue-exigee.test.mjs', 'sensibles-du-capitaine.test.mjs',
    'suites-du-lot-5.test.mjs', 'sujet-carte.test.mjs', 'sujet-clore.test.mjs', 'sujet-fusionner.test.mjs',
    'sujet-refs.test.mjs', 'sujet.test.mjs', 'titre-court.test.mjs', 'une-sous-pr-a-la-fois.test.mjs',
    'veille.test.mjs', 'verdict-du-capitaine.test.mjs', 'verdict.test.mjs',
  ],
  'scripts/ci/': [
    'comparer-fusion.test.mjs', 'index-a-jour.test.mjs', 'perimetre.test.mjs',
  ],
  'scripts/docs/': [
    'archiver-tickets.test.mjs', 'avancement.test.mjs', 'couts.test.mjs', 'depot-jouet.mjs',
    'environnement-de-banc.mjs', 'environnement-de-banc.test.mjs', 'grande-liste.test.mjs', 'identifiants.test.mjs',
    'index-fusion.test.mjs', 'ligne-sujet.test.mjs', 'migrer-couts.test.mjs', 'migrer-tickets.test.mjs',
    'next-id.test.mjs', 'paquet-des-skills.test.mjs', 'poses-du-plugin.test.mjs', 'pr-ouvertes.test.mjs',
    'renvois.test.mjs', 'ticket-libre.test.mjs', 'vagues.test.mjs',
  ],
  'scripts/github/': [
    'pr-titre.test.mjs',
  ],
  'scripts/verify/': [
    'actions-durcie.test.mjs', 'budget-contexte.test.mjs', 'cas-criticite.test.mjs', 'ci.test.mjs',
    'circleci-durcie.test.mjs', 'circleci-valider.test.mjs', 'coherence-doc.test.mjs',
    'coverage-diff-regles.test.mjs', 'coverage-diff.test.mjs', 'criteres-diff.test.mjs',
    'documentation-seule.test.mjs', 'documentation.test.mjs', 'mutation-regles-synthese.test.mjs',
    'mutation-regles.test.mjs', 'preuves.test.mjs', 'references-agent.test.mjs', 'settings-json.test.mjs',
    'tests-creux.test.mjs', 'tests-du-projet.test.mjs', 'tickets-gate.test.mjs', 'tickets.test.mjs',
  ],
});
/** Ce qui jouait les tests du plugin dans un projet : rien ne le garde. */
export const JOUER_LES_BANCS = ['scripts/verify/jouer-les-bancs-temoin.cjs', 'scripts/verify/jouer-les-bancs.mjs', 'scripts/verify/jouer-les-bancs.test.mjs'];
/** Les scripts posés autrefois, que le plugin ne pose plus. */
export const ANCIENS_SCRIPTS = [
  'scripts/chaine/plafonds.mjs', 'scripts/github/codeowners.mjs', 'scripts/verify/glossaire-regles.mjs', 'scripts/verify/glossaire.mjs',
  'scripts/verify/preuves-cas.mjs', 'scripts/verify/skills-recopies-regles.mjs', 'scripts/verify/skills-recopies.mjs',
];
/** Les tests de scripts posés autrefois, partis avec eux. */
const ANCIENS_TESTS = [
  'scripts/chaine/plafonds.test.mjs', 'scripts/github/codeowners.test.mjs', 'scripts/github/develop.test.mjs', 'scripts/verify/glossaire.test.mjs',
  'scripts/verify/preuves-cas.test.mjs', 'scripts/verify/preuves-grille.test.mjs', 'scripts/verify/skills-recopies.test.mjs',
];
/** Tout ce que le plugin a posé et ne pose plus. Un banc du plugin tient cette liste égale à l'historique. */
export const FICHIERS_RETIRES = [...TESTS_DU_PLUGIN, ...JOUER_LES_BANCS, ...ANCIENS_SCRIPTS, ...ANCIENS_TESTS].sort();
/** Le relevé des scripts posés, dans le projet. */
export const RELEVE = '.claude/scripts-poses.json';
/** Les données que les scripts posés et le plugin écrivent (`JSON.stringify`) : Prettier en replierait les listes. */
export const DONNEES = ['scripts/docs/index-generes.json', 'scripts/verify/*-dette.json', 'scripts/verify/preuves-grille.json', RELEVE];
/** Les lignes du bloc. Les tests du plugin y restent : un projet garde ceux d'un script qu'il a adapté, et Prettier les reformaterait. */
export const LIGNES = [...[...CHEMINS_POSES, ...TESTS_DU_PLUGIN].sort(), ...DONNEES];
export const DEBUT = '# socle:poses-du-plugin';
export const FIN = '# /socle:poses-du-plugin';
const ENTETE = [
  '# Scripts posés par le plugin maj-skills : du code vendu, que le projet ne modifie jamais (une repose les remplace)',
  '# et que la CI du plugin tient. Ni Prettier (ni donc lint-staged) ni ESLint ne les touchent : reformatés ou lintés',
  '# ici, ils différeraient du plugin à chaque repose. `eslint.config.mjs` lit ce bloc : la liste n\'est écrite qu\'ici.',
];

export class BlocMalForme extends Error {}

/** Les lignes d'un texte, et sa fin de ligne (`\r\n` si le texte en porte une, `\n` sinon). */
function decouper(texte) {
  const fin = texte.includes('\r\n') ? '\r\n' : '\n';
  return { fin, lignes: texte.split(/\r?\n/) };
}

/** Où sont les deux marqueurs : `null` sans bloc ; lève `BlocMalForme` si un marqueur manque, se répète ou s'inverse. */
function bornes(lignes) {
  const debuts = lignes.flatMap((l, i) => (l.trim() === DEBUT ? [i] : []));
  const fins = lignes.flatMap((l, i) => (l.trim() === FIN ? [i] : []));
  if (debuts.length === 0 && fins.length === 0) return null;
  if (debuts.length !== 1 || fins.length !== 1 || fins[0] < debuts[0])
    throw new BlocMalForme(`.prettierignore : les marqueurs « ${DEBUT} » et « ${FIN} » vont par paire, une seule, dans cet ordre ; les corriger à la main, puis rejouer`);
  return { debut: debuts[0], fin: fins[0] };
}

/** Le texte de `.prettierignore` avec le bloc à jour ; `texte` vaut `null` si le fichier n'existe pas. */
export function ecrireBloc(texte) {
  if (texte === null || texte === '') return `${[...ENTETE, DEBUT, ...LIGNES, FIN].join('\n')}\n`;
  const { fin, lignes } = decouper(texte);
  const b = bornes(lignes);
  if (b === null) {
    // Ajouté en fin de fichier, après une ligne vide.
    const corps = lignes.at(-1) === '' ? lignes.slice(0, -1) : lignes;
    return [...corps, '', ...ENTETE, DEBUT, ...LIGNES, FIN, ''].join(fin);
  }
  return [...lignes.slice(0, b.debut + 1), ...LIGNES, ...lignes.slice(b.fin)].join(fin);
}

/** La liste lue dans le bloc, telle qu'écrite, `null` sans bloc ; lève `BlocMalForme`. */
export function lireBloc(texte) {
  if (texte === null) return null;
  const { lignes } = decouper(texte);
  const b = bornes(lignes);
  if (b === null) return null;
  return lignes
    .slice(b.debut + 1, b.fin)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#'));
}

/** Ce qui manque au bloc pour être celui du plugin : `[]` s'il l'est ; une phrase par écart sinon. */
export function ecarts(texte) {
  const liste = lireBloc(texte);
  if (liste === null) return [`.prettierignore : le bloc « ${DEBUT} » manque${texte === null ? ' (pas de fichier)' : ''}`];
  const dossiers = liste.filter((l) => l.endsWith('/'));
  if (dossiers.length > 0)
    return [`.prettierignore : le bloc « ${DEBUT} » liste des dossiers entiers (${dossiers.join(', ')}), donc aussi les scripts du projet : il liste les fichiers posés`];
  const manquants = LIGNES.filter((l) => !liste.includes(l));
  const enTrop = liste.filter((l) => !LIGNES.includes(l));
  return [...manquants.map((l) => `.prettierignore : ${l} manque au bloc « ${DEBUT} »`), ...enTrop.map((l) => `.prettierignore : ${l} est dans le bloc « ${DEBUT} » sans être posé par le plugin`)];
}

/**
 * Une `eslint.config.mjs` d'avant la liste de fichiers ajoute `/**` à chaque ligne du bloc : elle n'ignorerait plus aucun
 * fichier posé. Le fichier est au projet : l'outil le dit, il ne l'écrit pas.
 */
export function ecartsDEslint(texte) {
  if (texte === null || !/\$\{dossier\.replace\([^`]*\)\}\/\*\*`/.test(texte)) return [];
  return ['eslint.config.mjs : lit le bloc comme des dossiers, donc relirait les fichiers posés ; y remplacer « .map((dossier) => …) » par « .map((ligne) => (ligne.endsWith("/") ? `${ligne}**` : ligne)) »'];
}

/** L'empreinte d'un contenu : le SHA-256 de ses octets, `\r\n` devenu `\n` (une copie en CRLF reste conforme). */
export const empreinte = (octets) => createHash('sha256').update(Buffer.from(octets.toString('latin1').replaceAll('\r\n', '\n'), 'latin1')).digest('hex');

/** Ce qu'est un chemin, sans suivre de lien : `absent`, `fichier` (ordinaire) ou `autre` (dossier, lien). */
export function nature(chemin) {
  try {
    return lstatSync(chemin).isFile() ? 'fichier' : 'autre';
  } catch (e) {
    if (e.code === 'ENOENT' || e.code === 'ENOTDIR') return 'absent';
    throw e;
  }
}

/** Le relevé ne se lit pas, ou n'a pas sa forme. */
export class ReleveMalForme extends Error {}

const estObjet = (v) => typeof v === 'object' && v !== null && !Array.isArray(v);
const estListe = (v) => Array.isArray(v) && v.every((x) => typeof x === 'string');
const FORMES = {
  releve: { plugin: (v) => typeof v === 'string' && v !== '', scripts: estObjet, adaptes: estObjet },
  declaration: { raison: (v) => typeof v === 'string', tests: estListe, fichiers: estListe },
};

/** Lève `ReleveMalForme` si une clé de `objet` manque, est inconnue ou d'un mauvais type ; `ou` dit l'endroit. */
function exigerLaForme(objet, forme, facultatives, ou) {
  for (const cle of Object.keys(objet)) if (!Object.hasOwn(forme, cle)) throw new ReleveMalForme(`${RELEVE} : clé inconnue « ${cle} »${ou}`);
  for (const [cle, valide] of Object.entries(forme)) {
    if (!Object.hasOwn(objet, cle)) {
      if (facultatives.includes(cle)) continue;
      throw new ReleveMalForme(`${RELEVE} : la clé « ${cle} » manque${ou}`);
    }
    if (!valide(objet[cle])) throw new ReleveMalForme(`${RELEVE} : la valeur de « ${cle} » n'a pas la forme attendue${ou}`);
  }
}

/**
 * Le relevé du projet : `null` s'il est absent ; lève `ReleveMalForme` s'il ne se lit pas ou n'a pas sa forme. À la
 * première écriture (`premiere`), un relevé qui ne porte que `adaptes` est admis : `plugin` et `scripts` y manquent.
 */
export function lireReleve(racine, { premiere = false } = {}) {
  const chemin = join(racine, RELEVE);
  const etat = nature(chemin);
  if (etat === 'absent') return null;
  if (etat === 'autre') throw new ReleveMalForme(`${RELEVE} : illisible, ce n'est pas un fichier ordinaire`);
  let releve;
  try {
    releve = JSON.parse(readFileSync(chemin, 'utf8'));
  } catch (e) {
    throw new ReleveMalForme(`${RELEVE} : illisible, ${e.message}`);
  }
  if (!estObjet(releve)) throw new ReleveMalForme(`${RELEVE} : un objet JSON est attendu`);
  const seulementAdaptes = premiere && Object.keys(releve).join() === 'adaptes';
  exigerLaForme(releve, FORMES.releve, seulementAdaptes ? ['plugin', 'scripts'] : ['adaptes'], '');
  for (const [c, e] of Object.entries(releve.scripts ?? {}))
    if (typeof e !== 'string' || !/^[0-9a-f]{64}$/.test(e)) throw new ReleveMalForme(`${RELEVE} : l'empreinte de « ${c} » n'est pas un SHA-256 en hexadécimal`);
  for (const [c, d] of Object.entries(releve.adaptes ?? {})) {
    if (!estObjet(d)) throw new ReleveMalForme(`${RELEVE} : la déclaration de « ${c} » n'est pas un objet`);
    exigerLaForme(d, FORMES.declaration, ['fichiers'], `, dans la déclaration de « ${c} »`);
  }
  return releve;
}

/** Pourquoi un chemin d'une déclaration est faux (`null` s'il est juste) : relatif, dans le projet, liens suivis, et là. */
function ecartDuChemin(racine, chemin, { fichier }) {
  const dehors = (r) => r === '' || r === '..' || r.startsWith(`..${sep}`) || isAbsolute(r);
  if (isAbsolute(chemin) || dehors(relative(racine, join(racine, chemin)))) return "n'est pas un chemin du projet";
  let reel;
  try {
    reel = realpathSync(join(racine, chemin));
  } catch {
    return 'est absent';
  }
  if (dehors(relative(realpathSync(racine), reel))) return "n'est pas un chemin du projet";
  return fichier && !statSync(reel).isFile() ? "n'est pas un fichier" : null;
}

/** Vrai si `check:tests-du-projet` joue ce chemin sans qu'on le lui donne : un `*.test.mjs` placé directement dans un dossier posé. */
const estUnTestJoue = (chemin) => chemin.endsWith('.test.mjs') && DOSSIERS_POSES.includes(chemin.slice(0, chemin.lastIndexOf('/') + 1));

/**
 * Les déclarations fausses de `adaptes`, une phrase chacune. `originaux(chemin)` rend les empreintes dont l'égalité dit
 * que la copie n'est plus adaptée ; un script retiré n'en a pas.
 */
export function ecartsDesDeclarations(racine, adaptes, originaux) {
  return Object.entries(adaptes ?? {}).flatMap(([script, { raison, tests, fichiers = [] }]) => {
    const faute = (quoi) => `${script} : déclaré sous « adaptes », mais ${quoi}`;
    if (!SCRIPTS_SUIVIS.includes(script) && !ANCIENS_SCRIPTS.includes(script)) return [faute("le plugin ne pose ni n'a posé ce script : corriger le chemin, ou retirer la déclaration")];
    const fautes = [];
    if (raison.trim() === '') fautes.push(faute('sa raison est vide'));
    if (tests.length === 0) fautes.push(faute('elle ne nomme aucun test'));
    else if (!tests.some(estUnTestJoue)) fautes.push(faute("aucun de ses tests n'est un « *.test.mjs » d'un dossier de scripts posés, donc check:tests-du-projet n'en joue aucun"));
    for (const [cle, chemins] of Object.entries({ tests, fichiers }))
      for (const c of chemins) {
        const e = ecartDuChemin(racine, c, { fichier: cle === 'tests' });
        if (e !== null) fautes.push(faute(`« ${c} » (${cle}) ${e}`));
      }
    const etat = nature(join(racine, script));
    if (etat === 'absent') fautes.push(faute('le script est absent'));
    else if (etat === 'autre') fautes.push(faute("le script n'est pas un fichier ordinaire"));
    else if (SCRIPTS_SUIVIS.includes(script) && originaux(script).includes(empreinte(readFileSync(join(racine, script))))) fautes.push(faute('la copie est celle du plugin : retirer la déclaration'));
    return fautes;
  });
}

/**
 * Les scripts dont la déclaration garde dans le projet un fichier de `FICHIERS_RETIRES`, triés ; aucun : il doit partir. Un
 * ancien script se déclare lui-même. Un test ou une aide se nomme par son chemin exact : un dossier nommé ne garde rien.
 */
export function declarants(chemin, adaptes = {}) {
  if (JOUER_LES_BANCS.includes(chemin)) return [];
  if (ANCIENS_SCRIPTS.includes(chemin)) return Object.hasOwn(adaptes, chemin) ? [chemin] : [];
  return Object.keys(adaptes).filter((s) => [...adaptes[s].tests, ...(adaptes[s].fichiers ?? [])].includes(chemin)).sort();
}

/** Les fichiers que le plugin ne pose plus, encore là et que rien ne garde : une phrase chacun. */
export function ecartsDesRetires(racine, adaptes = {}) {
  const pourquoi = (c) => {
    if (JOUER_LES_BANCS.includes(c)) return 'le plugin ne pose plus ce fichier ; le supprimer, et remplacer check:bancs par check:tests-du-projet (skill « tickets » du plugin, « Reposer un projet déjà posé »)';
    if (ANCIENS_SCRIPTS.includes(c)) return `le plugin ne pose plus ce script ; le supprimer, ou le déclarer sous « adaptes » de ${RELEVE} s'il est au projet`;
    return `test ou aide du plugin, que les projets ne gardent plus ; le supprimer, ou le nommer sous « tests » ou « fichiers » de la déclaration d'un script adapté, dans ${RELEVE}`;
  };
  return FICHIERS_RETIRES.filter((c) => declarants(c, adaptes).length === 0 && nature(join(racine, c)) !== 'absent').map((c) => `${c} : ${pourquoi(c)}`);
}

/** Ce qui sépare les scripts du projet de son relevé : une phrase par écart. */
export function ecartsDuReleve(racine, { scripts, adaptes = {} }) {
  const inscrits = Object.entries(scripts).flatMap(([c, attendue]) => {
    if (!SCRIPTS_SUIVIS.includes(c)) return [`${c} : inscrit dans ${RELEVE}, mais le plugin ne pose pas ce script`];
    if (Object.hasOwn(adaptes, c)) return []; // jugé par sa déclaration
    const etat = nature(join(racine, c));
    if (etat === 'absent') return [`${c} : inscrit dans ${RELEVE}, mais absent ; remettre le fichier du plugin`];
    if (etat === 'autre') return [`${c} : n'est pas un fichier ordinaire ; remettre le fichier du plugin`];
    if (empreinte(readFileSync(join(racine, c))) === attendue) return [];
    return [`${c} : n'est plus le fichier du plugin ; le remettre, ou déclarer l'adaptation sous « adaptes » de ${RELEVE}`];
  });
  const horsDuReleve = SCRIPTS_SUIVIS.filter((c) => !Object.hasOwn(scripts, c) && nature(join(racine, c)) !== 'absent').map(
    (c) => `${c} : présent, mais hors de ${RELEVE} ; la repose est à moitié faite, la terminer (skill « tickets » du plugin)`,
  );
  const declarations = ecartsDesDeclarations(racine, adaptes, (c) => (Object.hasOwn(scripts, c) ? [scripts[c]] : []));
  return [...inscrits, ...horsDuReleve, ...ecartsDesRetires(racine, adaptes), ...declarations];
}

/** Le relevé jugé : `{ ecarts, conformes }`. Absent, c'est le seul écart : rien d'autre n'est vérifié. */
function jugerLeReleve(racine) {
  try {
    const releve = lireReleve(racine);
    if (releve === null) return { ecarts: [`${RELEVE} : absent ; la repose est à moitié faite, la terminer (skill « tickets » du plugin, « Reposer un projet déjà posé »)`], conformes: null };
    return { ecarts: ecartsDuReleve(racine, releve), conformes: Object.keys(releve.scripts).length };
  } catch (e) {
    if (e instanceof ReleveMalForme) return { ecarts: [`${e.message} ; remettre la version commitée`], conformes: null };
    throw e;
  }
}

function principal(argv, racine) {
  const [option, ...reste] = argv;
  if (reste.length > 0 || (option !== undefined && option !== '--check')) {
    console.error('usage : node scripts/docs/poses-du-plugin.mjs [--check]');
    return 2;
  }
  const chemin = join(racine, '.prettierignore');
  const lire = (f) => (existsSync(f) ? readFileSync(f, 'utf8') : null);
  const texte = lire(chemin);
  const eslint = ecartsDEslint(lire(join(racine, 'eslint.config.mjs')));
  try {
    if (option === '--check') {
      const bloc = ecarts(texte);
      const releve = jugerLeReleve(racine);
      const e = [...bloc, ...eslint, ...releve.ecarts];
      if (e.length === 0) {
        console.log('poses-du-plugin : bloc conforme');
        console.log(`poses-du-plugin : relevé conforme, ${releve.conformes} script(s)`);
        return 0;
      }
      for (const l of e) console.error(l);
      if (bloc.length > 0) console.error("remède : node scripts/docs/poses-du-plugin.mjs (sans --check), puis reposer les copies que Prettier a reformatées");
      return 1;
    }
    const neuf = ecrireBloc(texte);
    if (neuf === texte) console.log('poses-du-plugin : bloc déjà à jour');
    else {
      writeFileSync(chemin, neuf);
      console.log(`poses-du-plugin : bloc ${texte === null || lireBloc(texte) === null ? 'écrit' : 'mis à jour'} dans .prettierignore`);
    }
    for (const l of eslint) console.error(l);
    return 0;
  } catch (e) {
    if (e instanceof BlocMalForme) {
      console.error(e.message);
      return 2;
    }
    throw e;
  }
}

if (process.argv[1] && realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1])) process.exitCode = principal(process.argv.slice(2), process.cwd());
