#!/usr/bin/env node
// Le bloc `socle:poses-du-plugin` de `.prettierignore` : les dossiers de `scripts/` que les skills du plugin posent.
// Ces scripts sont du code vendu, que le projet ne modifie jamais (une repose les remplace). Prettier, lint-staged et
// ESLint (`eslint.config.mjs` du socle lit ce bloc) les laissent de côté. Sans le bloc, un `prettier --write` ou le hook
// lint-staged reformate les copies : elles ne sont plus identiques au plugin, et la relecture les relit en entier
// (défaut relevé en exploitation : environ 10 000 lignes de scripts entrées dans le diff relu d'une PR de mise à niveau
// de la chaîne).
//
// Chaque étape « poser » d'un skill qui pose des scripts sous `scripts/` le joue, après sa copie :
//   node scripts/docs/poses-du-plugin.mjs           écrit le bloc, ou le met à jour ; ne touche rien hors du bloc
//   node scripts/docs/poses-du-plugin.mjs --check   sort en 1 si le bloc manque ou diffère, en le disant
// Sorties : 0 fait (ou conforme) ; 1 bloc absent ou différent (--check) ; 2 bloc mal formé, ou argument inconnu.
// Le fichier garde ses fins de ligne (CRLF s'il en porte) ; un second passage ne change rien.
import { existsSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** La seule liste : les dossiers de `scripts/` que les skills posent comme du code vendu. */
export const DOSSIERS_POSES = ['scripts/agent/', 'scripts/chaine/', 'scripts/ci/', 'scripts/docs/', 'scripts/github/', 'scripts/verify/'];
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
  if (texte === null || texte === '') return `${[...ENTETE, DEBUT, ...DOSSIERS_POSES, FIN].join('\n')}\n`;
  const { fin, lignes } = decouper(texte);
  const b = bornes(lignes);
  if (b === null) {
    // Ajouté en fin de fichier, après une ligne vide.
    const corps = lignes.at(-1) === '' ? lignes.slice(0, -1) : lignes;
    return [...corps, '', ...ENTETE, DEBUT, ...DOSSIERS_POSES, FIN, ''].join(fin);
  }
  return [...lignes.slice(0, b.debut + 1), ...DOSSIERS_POSES, ...lignes.slice(b.fin)].join(fin);
}

/** La liste lue dans le bloc (`['scripts/agent', …]`, sans barre finale), `null` sans bloc ; lève `BlocMalForme`. */
export function lireBloc(texte) {
  if (texte === null) return null;
  const { lignes } = decouper(texte);
  const b = bornes(lignes);
  if (b === null) return null;
  return lignes
    .slice(b.debut + 1, b.fin)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#'))
    .map((l) => l.replace(/\/$/, ''));
}

/** Ce qui manque au bloc pour être celui du plugin : `[]` s'il l'est ; une phrase par écart sinon. */
export function ecarts(texte) {
  const liste = lireBloc(texte);
  if (liste === null) return [`.prettierignore : le bloc « ${DEBUT} » manque${texte === null ? ' (pas de fichier)' : ''}`];
  const attendue = DOSSIERS_POSES.map((d) => d.replace(/\/$/, ''));
  const manquants = attendue.filter((d) => !liste.includes(d));
  const enTrop = liste.filter((d) => !attendue.includes(d));
  return [...manquants.map((d) => `.prettierignore : ${d}/ manque au bloc « ${DEBUT} »`), ...enTrop.map((d) => `.prettierignore : ${d}/ est dans le bloc « ${DEBUT} » sans être posé par le plugin`)];
}

function principal(argv, racine) {
  const [option, ...reste] = argv;
  if (reste.length > 0 || (option !== undefined && option !== '--check')) {
    console.error('usage : node scripts/docs/poses-du-plugin.mjs [--check]');
    return 2;
  }
  const chemin = join(racine, '.prettierignore');
  const texte = existsSync(chemin) ? readFileSync(chemin, 'utf8') : null;
  try {
    if (option === '--check') {
      const e = ecarts(texte);
      if (e.length === 0) {
        console.log('poses-du-plugin : bloc conforme');
        return 0;
      }
      for (const l of e) console.error(l);
      console.error("remède : node scripts/docs/poses-du-plugin.mjs (sans --check), puis reposer les copies que Prettier a reformatées");
      return 1;
    }
    const neuf = ecrireBloc(texte);
    if (neuf === texte) console.log('poses-du-plugin : bloc déjà à jour');
    else {
      writeFileSync(chemin, neuf);
      console.log(`poses-du-plugin : bloc ${texte === null || lireBloc(texte) === null ? 'écrit' : 'mis à jour'} dans .prettierignore`);
    }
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
