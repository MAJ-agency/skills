#!/usr/bin/env node
// Le bloc `socle:poses-du-plugin` de `.prettierignore` : les fichiers que les skills du plugin posent sous `scripts/`,
// un par ligne, et les données que ces scripts écrivent. Un script que le projet écrit dans les mêmes dossiers n'y est
// pas : Prettier et ESLint le lisent.
// Ces scripts sont du code vendu, que le projet ne modifie jamais (une repose les remplace). Prettier, lint-staged et
// ESLint (`eslint.config.mjs` du socle lit ce bloc) les laissent de côté. Sans le bloc, un `prettier --write` ou le hook
// lint-staged reformate les copies : elles ne sont plus identiques au plugin, et la relecture les relit en entier
// (défaut relevé en exploitation : environ 10 000 lignes de scripts entrées dans le diff relu d'une PR de mise à niveau
// de la chaîne).
//
// Chaque étape « poser » d'un skill qui pose des scripts sous `scripts/` le joue, après sa copie :
//   node scripts/docs/poses-du-plugin.mjs           écrit le bloc, ou le met à jour ; ne touche rien hors du bloc
//   node scripts/docs/poses-du-plugin.mjs --check   sort en 1 si le bloc manque ou diffère, ou si `eslint.config.mjs` le
//                                                   lit encore comme des dossiers, en le disant
// Sorties : 0 fait (ou conforme) ; 1 écart (--check) ; 2 bloc mal formé, ou argument inconnu.
// Le fichier garde ses fins de ligne (CRLF s'il en porte) ; un second passage ne change rien.
import { existsSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** La seule liste : les fichiers que les skills posent, par dossier de `scripts/`. Un banc du plugin la tient exacte. */
export const FICHIERS_POSES = {
  'scripts/agent/': [
    'apres-edition.mjs', 'apres-edition.test.mjs', 'demarrage.mjs', 'entree.mjs', 'fin-de-tour.mjs',
    'fin-de-tour.test.mjs', 'garde-commandes.mjs', 'garde-commandes.test.mjs', 'garde-documentation-regles.mjs',
    'garde-documentation.mjs', 'garde-documentation.test.mjs', 'garde-fichiers.mjs', 'garde-fichiers.test.mjs',
    'garde-github.mjs', 'garde-github.test.mjs', 'garde-illisible.test.mjs', 'regles.mjs', 'regles.test.mjs',
  ],
  'scripts/chaine/': [
    'boucle-outils.test.mjs', 'boucle.sh', 'checks-exiges-vides.test.mjs', 'chemins-sensibles.mjs',
    'chemins-sensibles.test.mjs', 'circuit-des-brouillons.test.mjs', 'commits-a-relire.mjs',
    'commits-a-relire.test.mjs', 'contexte-ticket.mjs', 'contexte-ticket.test.mjs', 'corrections-de-forme.mjs',
    'corrections-de-forme.test.mjs', 'decision-relecteur.mjs', 'decision-relecteur.test.mjs', 'demande.mjs',
    'demande.test.mjs', 'depot-jouet.mjs', 'diff-revue.sh', 'diff-revue.test.mjs', 'double-relecture.mjs',
    'double-relecture.test.mjs', 'environnement-des-bancs.test.mjs', 'faux-gh.mjs', 'faux-gh.test.mjs', 'file.sh',
    'fusionner.test.mjs', 'github.sh', 'github.test.mjs', 'identifiant.mjs', 'identifiant.test.mjs',
    'integration-banc.test.mjs', 'integration.mjs', 'integration.sh', 'integration.test.mjs',
    'livraisons-avant-sujets.test.mjs', 'lot.sh', 'lots.test.mjs', 'meme-contenu.sh', 'meme-contenu.test.mjs',
    'messages-du-regime.test.mjs', 'migrations-ordre.mjs', 'migrations-ordre.test.mjs', 'passer.sh', 'pre-controle.sh',
    'pre-controle.test.mjs', 'proprietaire.sh', 'refus.sh', 'relecture-suspendue.test.mjs', 'renvoyer.sh',
    'revue-exigee.mjs', 'revue-exigee.test.mjs', 'sensibles-du-capitaine.test.mjs', 'suites-du-lot-5.test.mjs',
    'sujet-carte.test.mjs', 'sujet-clore.test.mjs', 'sujet-fusionner.test.mjs', 'sujet-refs.test.mjs', 'sujet.sh',
    'sujet.test.mjs', 'titre-court.mjs', 'titre-court.test.mjs', 'une-sous-pr-a-la-fois.test.mjs', 'veille.sh',
    'veille.test.mjs', 'verdict-du-capitaine.test.mjs', 'verdict.mjs', 'verdict.test.mjs',
  ],
  'scripts/ci/': [
    'comparer-fusion.mjs', 'comparer-fusion.test.mjs', 'index-a-jour.sh', 'index-a-jour.test.mjs', 'jobs.json',
    'perimetre.mjs', 'perimetre.test.mjs',
  ],
  'scripts/docs/': [
    'archiver-tickets.mjs', 'archiver-tickets.test.mjs', 'avancement-regles.mjs', 'avancement.mjs',
    'avancement.test.mjs', 'couts-regles.mjs', 'couts.mjs', 'couts.test.mjs', 'depot-jouet.mjs',
    'environnement-de-banc.mjs', 'environnement-de-banc.test.mjs', 'grande-liste.test.mjs', 'identifiants.mjs',
    'identifiants.test.mjs', 'index-fusion.mjs', 'index-fusion.test.mjs', 'ligne-sujet.mjs', 'ligne-sujet.test.mjs',
    'migrer-couts.mjs', 'migrer-couts.test.mjs', 'migrer-tickets.mjs', 'migrer-tickets.test.mjs',
    'next-id-branches.mjs', 'next-id.mjs', 'next-id.test.mjs', 'paquet-des-skills.mjs', 'paquet-des-skills.test.mjs',
    'poses-du-plugin.mjs', 'poses-du-plugin.test.mjs', 'pr-ouvertes.mjs', 'pr-ouvertes.test.mjs', 'renvois.mjs',
    'renvois.test.mjs', 'ticket-libre.mjs', 'ticket-libre.test.mjs', 'vagues.mjs', 'vagues.test.mjs',
  ],
  'scripts/github/': [
    'develop.sh', 'pr-titre.mjs', 'pr-titre.test.mjs',
  ],
  'scripts/verify/': [
    'actions-durcie.mjs', 'actions-durcie.test.mjs', 'anchorpost.mjs', 'budget-contexte.mjs',
    'budget-contexte.test.mjs', 'cas-criticite.mjs', 'cas-criticite.test.mjs', 'ci.mjs', 'ci.test.mjs',
    'circleci-durcie.mjs', 'circleci-durcie.test.mjs', 'circleci-valider.mjs', 'circleci-valider.test.mjs',
    'coherence-doc.mjs', 'coherence-doc.test.mjs', 'coverage-diff-regles.mjs', 'coverage-diff-regles.test.mjs',
    'coverage-diff.mjs', 'coverage-diff.test.mjs', 'criteres-diff.mjs', 'criteres-diff.test.mjs',
    'documentation-regles.mjs', 'documentation-seule.mjs', 'documentation-seule.test.mjs', 'documentation.mjs',
    'documentation.test.mjs', 'glossaire-dette.json', 'jouer-les-bancs-temoin.cjs', 'jouer-les-bancs.mjs',
    'jouer-les-bancs.test.mjs', 'mutation-regles-synthese.mjs',
    'mutation-regles-synthese.test.mjs', 'mutation-regles.mjs', 'mutation-regles.test.mjs', 'preuves.mjs',
    'preuves.test.mjs', 'references-agent-dette.json', 'references-agent-integrees.json', 'references-agent-regles.mjs',
    'references-agent.mjs', 'references-agent.test.mjs', 'settings-json-regles.mjs', 'settings-json.mjs',
    'settings-json.test.mjs', 'tests-creux.mjs', 'tests-creux.test.mjs', 'tickets-dette.json', 'tickets-gate.test.mjs',
    'tickets-regles.mjs', 'tickets.mjs', 'tickets.test.mjs',
  ],
};
export const DOSSIERS_POSES = Object.keys(FICHIERS_POSES);
/** Les données que les scripts posés écrivent dans ces dossiers (`JSON.stringify`) : Prettier en replierait les listes. */
export const DONNEES = ['scripts/docs/index-generes.json', 'scripts/verify/*-dette.json', 'scripts/verify/preuves-grille.json'];
/** Les lignes du bloc. */
export const LIGNES = [...DOSSIERS_POSES.flatMap((d) => FICHIERS_POSES[d].map((f) => `${d}${f}`)), ...DONNEES];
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
      const e = [...ecarts(texte), ...eslint];
      if (e.length === 0) {
        console.log('poses-du-plugin : bloc conforme');
        return 0;
      }
      for (const l of e) console.error(l);
      if (e.length > eslint.length) console.error("remède : node scripts/docs/poses-du-plugin.mjs (sans --check), puis reposer les copies que Prettier a reformatées");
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
