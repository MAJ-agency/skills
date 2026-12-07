#!/usr/bin/env node
// =============================================================================
// Index générés sans conflit de fusion (skill socle-chaine-de-production, ADR « chaîne de production »).
//
// Deux branches qui ajoutent chacune une ADR, une règle ou un ticket réécrivent le même index généré : git y voit un
// conflit qu'aucune session ne doit résoudre à la main (le hook d'agent refuse d'éditer un index généré). Un pilote de
// fusion git, `index-genere`, déclaré pour chaque index « à commande » de `scripts/docs/index-generes.json` (une entrée
// objet, `chemin` littéral et `commande`), prend la version de l'autre côté sans conflit et note le chemin ; le hook qui
// suit la fusion (ou le commit qui la conclut) régénère l'index par sa commande. GitHub n'applique pas les pilotes : sur
// le distant, la règle d'ascendance du capitaine reste ce qui met une PR à jour.
//
//   --check            `.gitattributes` porte exactement une ligne `<chemin> merge=index-genere` par index à commande, et
//                      aucune autre ligne `merge=index-genere` : sortie 1 sinon, chaque écart dit (le gate)
//   ecrire             réécrit ces lignes dans `.gitattributes` (les autres lignes restent), à la pose et quand la liste change
//   installer          (script `prepare`) déclare le pilote dans la configuration git du dépôt ; hors d'un dépôt git (une
//                      construction), ne fait rien ; ne fait jamais échouer `pnpm install` (sortie 0, l'écart dit)
//   pilote %O %A %B %P (git, jamais à la main) hors capitaine : la version de l'autre côté (%B) écrite sur %A, sans conflit,
//                      et %P noté dans `$(git rev-parse --git-path index-generes-a-regenerer)` ; sortie 0. Chez le
//                      capitaine (`CAPITAINE_ID`, `PASSER_OUTILS` ou `BOUCLE_COPIE` posés, ou branche `capitaine/<n>`) :
//                      `git merge-file` ordinaire, conflit compris : les scripts de la chaîne gardent leur comportement
//   regenerer          (hook pre-commit, avant lint-staged) joue la commande de chaque index noté, `git add` ses chemins,
//                      retire la note ; une commande en échec : le commit passe, la note reste, la commande à relancer est
//                      dite (le gate de fraîcheur de l'index reste rouge)
//   apres-fusion <s>   (hook post-merge, `<s>` = 1 pour un squash) régénère ; si HEAD est une fusion et que l'index git ne
//                      s'en écarte que par des index générés, refait le commit de fusion par plomberie (mêmes parents, même
//                      message, même auteur et même date) : git refuse `commit --amend` dans post-merge, et
//                      `pre-merge-commit` arrive après l'écriture de l'arbre
//
// La commande déclarée au pilote ne dépend pas de ce fichier : sans lui dans l'arbre (une branche d'avant la pose), elle
// fait une fusion à trois voies ordinaire. Usage : node scripts/docs/index-fusion.mjs <commande> [arguments]
// =============================================================================
import { execFileSync, spawnSync } from 'node:child_process';
import { appendFileSync, copyFileSync, existsSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const PILOTE = 'index-genere';
const LISTE = 'scripts/docs/index-generes.json';
const NOTE = 'index-generes-a-regenerer';
/** La commande que git joue pour un fichier de ce pilote (`sh -c`, `$1`…`$4` = %O %A %B %P). */
export const COMMANDE_DU_PILOTE = `sh -c 'p=scripts/docs/index-fusion.mjs; if [ -f "$p" ]; then exec node "$p" pilote "$@"; fi; exec git merge-file -L ours -L base -L theirs "$2" "$1" "$3"' index-fusion %O %A %B %P`;

const git = (args, options = {}) => execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], ...options }).replace(/\n$/, '');

/** Les index à commande de la liste (texte JSON) : `[{ chemin, commande }]`, dans l'ordre. Une liste illisible lève. */
export function indexACommande(texte) {
  const liste = JSON.parse(texte);
  if (!Array.isArray(liste?.index)) throw new Error(`${LISTE} : pas de tableau « index »`);
  return liste.index.filter((e) => e !== null && typeof e === 'object' && typeof e.chemin === 'string' && typeof e.commande === 'string' && !e.chemin.includes('*'));
}

const LIGNE_PILOTE = new RegExp(`^(\\S+)\\s+(?:.*\\s)?merge=${PILOTE}(?:\\s|$)`);
/** Les écarts entre `.gitattributes` (texte, vide s'il manque) et les index : une ligne par écart, `[]` si aucun. */
export function ecartsAttributs(attributs, index) {
  const declares = attributs.split(/\r?\n/).map((l) => LIGNE_PILOTE.exec(l.trim())?.[1]).filter(Boolean);
  const attendus = index.map((e) => e.chemin);
  return [
    ...attendus.filter((c) => !declares.includes(c)).map((c) => `.gitattributes : « ${c} merge=${PILOTE} » manque (index à commande de ${LISTE})`),
    ...declares.filter((c) => !attendus.includes(c)).map((c) => `.gitattributes : « ${c} merge=${PILOTE} » en trop (pas un index à commande de ${LISTE})`),
    ...declares.filter((c, i) => declares.indexOf(c) !== i).map((c) => `.gitattributes : « ${c} merge=${PILOTE} » en double`),
  ];
}

/** `.gitattributes` réécrit : ses lignes du pilote retirées, puis une ligne par index, à la fin. */
export function attributsEcrits(attributs, index) {
  const gardees = attributs.split(/\r?\n/).filter((l) => !LIGNE_PILOTE.test(l.trim()));
  while (gardees.length && gardees.at(-1) === '') gardees.pop();
  const lignes = index.map((e) => `${e.chemin} merge=${PILOTE}`);
  return `${[...gardees, ...(gardees.length && lignes.length ? [''] : []), ...lignes].join('\n')}\n`;
}

/** Vrai dans un passage du capitaine : ses scripts gèrent eux-mêmes un index en conflit (régénéré après la fusion). */
export function chezLeCapitaine(env = process.env, branche = () => git(['symbolic-ref', '-q', '--short', 'HEAD'])) {
  if (env.CAPITAINE_ID || env.PASSER_OUTILS || env.BOUCLE_COPIE) return true;
  try {
    return /^capitaine\/\d+$/.test(branche());
  } catch {
    return false;
  }
}

const racine = () => git(['rev-parse', '--show-toplevel']);
const lireListe = (dossier) => indexACommande(readFileSync(join(dossier, LISTE), 'utf8'));
const cheminNote = () => git(['rev-parse', '--path-format=absolute', '--git-path', NOTE]);
const notes = () => {
  const f = cheminNote();
  return existsSync(f) ? [...new Set(readFileSync(f, 'utf8').split('\n').filter(Boolean))] : [];
};

/** Régénère les index notés. Rend `{ chemins, echecs }` ; la note n'est retirée que si tout a réussi. */
function regenerer() {
  const dossier = racine();
  const notes_ = notes();
  if (notes_.length === 0) return { chemins: [], echecs: [] };
  const index = lireListe(dossier);
  const commandes = [...new Set(notes_.map((c) => index.find((e) => e.chemin === c)?.commande).filter(Boolean))];
  const echecs = [];
  for (const commande of commandes) {
    const r = spawnSync('sh', ['-c', commande], { cwd: dossier, stdio: ['ignore', 'inherit', 'inherit'] });
    if (r.status !== 0) echecs.push(commande);
  }
  const chemins = notes_.filter((c) => index.some((e) => e.chemin === c));
  const presents = chemins.filter((c) => existsSync(join(dossier, c)));
  if (presents.length) git(['add', '-A', '--', ...presents], { cwd: dossier });
  if (echecs.length === 0) rmSync(cheminNote(), { force: true });
  else
    for (const c of echecs)
      process.stderr.write(`index-fusion : régénération en échec, à relancer : ${c} (puis git add de l'index ; la note reste, le gate de fraîcheur le dira)\n`);
  return { chemins, echecs };
}

/** Après une fusion qui a pris l'autre côté d'un index : régénère, puis refait le commit de fusion avec l'index juste. */
function apresFusion(squash) {
  const { chemins } = regenerer();
  if (squash === '1' || chemins.length === 0) return;
  try {
    git(['rev-parse', '-q', '--verify', 'HEAD^2']);
  } catch {
    return; // une avance rapide ou un commit simple : le prochain commit porte l'index
  }
  const changes = git(['diff', '--cached', '--name-only', 'HEAD']).split('\n').filter(Boolean);
  if (changes.length === 0) return;
  if (changes.some((c) => !chemins.includes(c))) {
    process.stderr.write(`index-fusion : l'index git porte autre chose que les index régénérés (${changes.join(', ')}) : commit de fusion laissé tel quel, index régénérés indexés pour le prochain commit\n`);
    return;
  }
  const ancien = git(['rev-parse', 'HEAD']);
  const arbre = git(['write-tree']);
  const [nom, courriel, date] = git(['log', '-1', '--format=%an%x00%ae%x00%ad', '--date=raw', ancien]).split('\0');
  const message = git(['log', '-1', '--format=%B', ancien]);
  const nouveau = git(['commit-tree', arbre, '-p', 'HEAD^1', '-p', 'HEAD^2', '-F', '-'], {
    input: `${message}\n`,
    stdio: ['pipe', 'pipe', 'pipe'],
    env: { ...process.env, GIT_AUTHOR_NAME: nom, GIT_AUTHOR_EMAIL: courriel, GIT_AUTHOR_DATE: date },
  });
  git(['update-ref', '-m', 'index-fusion : index régénérés dans le commit de fusion', 'HEAD', nouveau, ancien]);
  process.stdout.write(`index-fusion : index régénérés dans le commit de fusion (${chemins.join(', ')})\n`);
}

function pilote([base, actuel, autre, chemin]) {
  if (chezLeCapitaine()) {
    const r = spawnSync('git', ['merge-file', '-L', 'ours', '-L', 'base', '-L', 'theirs', actuel, base, autre], { stdio: 'inherit' });
    return r.status ?? 1;
  }
  copyFileSync(autre, actuel);
  appendFileSync(cheminNote(), `${chemin}\n`);
  return 0;
}

function principal(argv) {
  const [commande, ...args] = argv;
  switch (commande) {
    case '--check': {
      const dossier = racine();
      const f = join(dossier, '.gitattributes');
      const ecarts = ecartsAttributs(existsSync(f) ? readFileSync(f, 'utf8') : '', lireListe(dossier));
      for (const e of ecarts) process.stderr.write(`${e}\n`);
      // Défaut relevé en exploitation : une PR ajoutait un index à la liste sans sa ligne ; le refus dit la règle entière.
      if (ecarts.length)
        process.stderr.write(
          `Corriger : node scripts/docs/index-fusion.mjs ecrire, puis committer .gitattributes dans la même PR : une PR qui ajoute, renomme ou retire un index à commande de ${LISTE} change sa ligne \`merge=${PILOTE}\` avec lui\n`,
        );
      return ecarts.length ? 1 : 0;
    }
    case 'ecrire': {
      const dossier = racine();
      const f = join(dossier, '.gitattributes');
      writeFileSync(f, attributsEcrits(existsSync(f) ? readFileSync(f, 'utf8') : '', lireListe(dossier)));
      return 0;
    }
    case 'installer':
      try {
        git(['rev-parse', '--git-dir']);
      } catch {
        return 0; // hors d'un dépôt git : une construction, rien à déclarer
      }
      try {
        git(['config', `merge.${PILOTE}.name`, 'index généré : l’autre côté, puis régénéré (scripts/docs/index-fusion.mjs)']);
        git(['config', `merge.${PILOTE}.driver`, COMMANDE_DU_PILOTE]);
      } catch (e) {
        process.stderr.write(`index-fusion : pilote non déclaré (${String(e.message).split('\n')[0]}) : les index générés se fusionnent comme avant\n`);
      }
      return 0;
    case 'pilote':
      if (args.length !== 4) {
        process.stderr.write('usage : index-fusion.mjs pilote %O %A %B %P (joué par git)\n');
        return 2;
      }
      return pilote(args);
    case 'regenerer':
      regenerer();
      return 0;
    case 'apres-fusion':
      apresFusion(args[0] ?? '0');
      return 0;
    default:
      process.stderr.write('usage : node scripts/docs/index-fusion.mjs --check | ecrire | installer | pilote %O %A %B %P | regenerer | apres-fusion <squash>\n');
      return 2;
  }
}

/** Vrai quand ce fichier est lancé en ligne de commande (lien symbolique, chemin à espace ou à accent compris). */
function estPointEntree() {
  try {
    return realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1]);
  } catch {
    return false;
  }
}
if (estPointEntree()) process.exitCode = principal(process.argv.slice(2));
