#!/usr/bin/env node
/**
 * Index des coûts de production, généré depuis `docs/couts/`.
 *
 * Pourquoi. Le coût d'une session ne se lit que par `get_session`. Le conducteur l'écrit dans le fichier de son
 * chantier, l'architecte dans celui du programme (`docs/agents/chaine-de-production.md` § 6), une ligne par session
 * nommée par son libellé, jamais par son identifiant. Ce script les rassemble dans `docs/couts/index.md` : le total,
 * une ligne par chantier ou programme, une ligne par session. C'est un index généré
 * (`scripts/docs/index-generes.json`) : le capitaine le régénère après chaque fusion, personne ne l'écrit à la main.
 *
 * Le script ne demande à git que `docs/couts/`, par un pathspec : la liste entière de `docs/` dépasse 1 Mio dans un
 * dépôt réel et arrêtait le script (ENOBUFS).
 *
 * Transition : avec `"couts": { "transition": true }` dans `.claude/chaine.json`, il lit aussi la section `## Coût` des
 * cartes `docs/**\/*.map.md`. Un dépôt retire la clé quand ses chantiers en cours sont clos (`migrer-couts.mjs`).
 *
 * Usage : node scripts/docs/couts.mjs [--verify]
 *   --verify : n'écrit rien, sort en 1 si l'index n'est pas à jour, si un fichier de coûts est mal formé
 *     (`couts-regles.mjs`), ou, en transition, si un coût d'une carte est illisible.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DOSSIER, INDEX, enEuros, lireCarte, lireFichierDeCouts, lireTransition, table } from './couts-regles.mjs';
import { lireTicket } from './identifiants.mjs';

const somme = (lignes) => lignes.reduce((s, l) => s + l.cout, 0);
const chiffrees = (source) => source.lignes.filter((l) => l.cout !== null);

/** Bilan d'une source : total, part des filles, tickets distincts et moyenne par ticket. */
export function bilan(source) {
  const lignes = chiffrees(source);
  const filles = lignes.filter((l) => l.role === 'fille');
  const tickets = new Set(filles.map((l) => l.ticket).filter((t) => lireTicket(t) !== null));
  const coutFilles = somme(filles);
  return { total: somme(lignes), filles: coutFilles, tickets: tickets.size, parTicket: tickets.size ? coutFilles / tickets.size : null };
}

/** Les messages de tout ce qui ne se lit pas : une ligne par écart de forme ou par coût illisible d'une carte. */
export function messagesIllisibles(sources) {
  return sources.flatMap((s) => [
    ...(s.erreurs ?? []).map((e) => `couts : ${s.chemin}:${e.ligne} : ${e.message}`),
    ...(s.illisibles ?? []).map((i) => `couts : ${s.chemin} — coût illisible « ${i.cout} », ligne ignorée : ${i.ligne}`),
  ]);
}

/** L'index complet, en Markdown (déterministe : sources triées par chemin). */
export function enMarkdown(sources) {
  const triees = sources.filter((s) => chiffrees(s).length).sort((a, b) => (a.chemin < b.chemin ? -1 : 1));
  const bilans = triees.map(bilan);
  const total = bilans.reduce((n, b) => n + b.total, 0);
  const sessions = triees.reduce((n, s) => n + chiffrees(s).length, 0);
  const tickets = bilans.reduce((n, b) => n + b.tickets, 0);
  const filles = bilans.reduce((n, b) => n + b.filles, 0);
  const out = [
    '# Index des coûts de production',
    '',
    '> Généré par `node scripts/docs/couts.mjs` depuis les fichiers de `docs/couts/`. Ne pas éditer à la main :',
    '> corriger le fichier du chantier ou du programme, le capitaine régénère cet index après chaque fusion.',
    '> Relevé des coûts : `docs/agents/chaine-de-production.md` § 6.',
    '',
    `**Total : ${enEuros(total)} $** sur ${sessions} session(s) et ${triees.length} chantier(s) ou programme(s).` +
      (tickets ? ` Filles : ${enEuros(filles)} $ pour ${tickets} ticket(s), soit ${enEuros(filles / tickets)} $ par ticket.` : ''),
    '',
    '## Par chantier et par programme',
    '',
    ...table(
      ['Nom', 'Sessions', 'Tickets', 'Filles $', 'Total $', 'Par ticket $', 'Fichier'],
      triees.map((s, i) => {
        const b = bilans[i];
        return [s.nom, String(chiffrees(s).length), String(b.tickets), enEuros(b.filles), enEuros(b.total), b.parTicket === null ? '—' : enEuros(b.parTicket), `\`${s.chemin}\``];
      }),
    ),
    '',
    '## Par session',
    '',
    ...table(
      ['Nom', 'Session', 'Rôle', 'Ticket', 'Tokens', 'Coût $'],
      triees.flatMap((s) => chiffrees(s).map((l) => [s.nom, l.session, l.role, l.ticket, l.tokens, enEuros(l.cout)])),
    ),
  ];
  return `${out.join('\n')}\n`;
}

/** Les fichiers que git connaît (suivis, ou nouveaux et non ignorés) sous un pathspec, et qui existent. */
export function fichiers(racine, ...pathspecs) {
  const sortie = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard', '--', ...pathspecs], {
    cwd: racine,
    encoding: 'utf8',
    maxBuffer: 1 << 28,
    // `--others` avertit quand docs/couts/ n'existe pas encore ; un échec de git lève, sa sortie d'erreur comprise.
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  return [...new Set(sortie.split('\0'))].filter((f) => f && existsSync(join(racine, f))).sort();
}

export const FICHIERS_DE_COUTS = [`:(top,glob)${DOSSIER}/*.md`, `:(top,exclude,glob)${INDEX}`];
export const CARTES = [':(top,glob)docs/**/*.map.md', ':(top,exclude,glob)docs/**/gabarits/**'];

/** Toutes les sources de l'index : `docs/couts/`, et les cartes en transition. */
export function lireSources(racine) {
  const lire = (f) => readFileSync(join(racine, f), 'utf8');
  const contrat = join(racine, '.claude/chaine.json');
  const transition = lireTransition(existsSync(contrat) ? readFileSync(contrat, 'utf8') : null);
  return [
    ...fichiers(racine, ...FICHIERS_DE_COUTS).map((f) => lireFichierDeCouts(f, lire(f))),
    ...(transition ? fichiers(racine, ...CARTES).map((f) => lireCarte(f, lire(f))) : []),
  ];
}

/** Vrai quand ce fichier est lancé en ligne de commande : lien symbolique, chemin à espace ou à accent, `--preserve-symlinks-main` compris. */
function estPointEntree() {
  try {
    return realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1]);
  } catch {
    return false;
  }
}

if (estPointEntree()) {
  const racine = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
  let sources;
  try {
    sources = lireSources(racine);
  } catch (e) {
    console.error(`couts : ${e.message}`);
    process.exit(1);
  }
  const illisibles = messagesIllisibles(sources);
  for (const m of illisibles) console.error(m);
  const attendu = enMarkdown(sources);
  const cible = join(racine, INDEX);
  if (process.argv.includes('--verify')) {
    if (illisibles.length) {
      console.error(`couts : ${illisibles.length} écart(s) — corriger le fichier nommé (un coût est un montant, \`à relever\` ou \`—\`)`);
      process.exit(1);
    }
    if ((existsSync(cible) ? readFileSync(cible, 'utf8') : '') !== attendu) {
      console.error(`couts : ${INDEX} n'est pas à jour — node scripts/docs/couts.mjs`);
      process.exit(1);
    }
    console.log(`couts : ${INDEX} à jour`);
  } else {
    mkdirSync(dirname(cible), { recursive: true });
    writeFileSync(cible, attendu);
    console.log(`couts : ${INDEX} écrit (${sources.length} fichier(s) lu(s))`);
  }
}
