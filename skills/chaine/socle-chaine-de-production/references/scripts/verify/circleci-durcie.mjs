#!/usr/bin/env node
// =============================================================================
// Gate `circleci-durcie` (skill socle-chaine-de-production, ADR « CI sur CircleCI ou GitHub Actions ») : la config CircleCI
// est durcie. Règles, sur .circleci/*.yml :
//   1. toute image (`image:`) est épinglée par son empreinte `@sha256:<64 hex>` ;
//   2. aucun orbe (`orbs:`) : un orbe exécute du code tiers que rien n'audite ici ;
//   3. aucune valeur que l'auteur d'une PR contrôle n'est interpolée par `<< … >>` (injection dans une
//      commande) : `pipeline.event.github.*`, `pipeline.git.branch`, `pipeline.git.tag`. Les expressions
//      (`when:`, `filters:`) ne passent pas par `<< >>` et restent permises ;
//   4. tout fichier téléchargé par curl (`-o`, options groupées en `…o`, `--output`) dans une commande est vérifié par `sha256sum -c` dans la même
//      commande, la somme et le fichier sur la ligne de la vérification.
// Lecture ligne à ligne, sans bibliothèque YAML.
//
// Usage : node scripts/verify/circleci-durcie.mjs [fichier…]  (défaut : .circleci/*.yml)
// Sorties : 0 durcie (ou aucun fichier) · 1 au moins un écart, chacun sur une ligne.
// =============================================================================
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = fileURLToPath(new URL('../..', import.meta.url));

const INTERPOLATIONS_INTERDITES = /<<\s*pipeline\.(event\.github\.|git\.branch|git\.tag)/;
const EMPREINTE = /@sha256:[0-9a-f]{64}\s*$/;

/** Écarts d'un texte de config : une chaîne par écart, `ligne N : …`. */
export function ecarts(texte) {
  const sortie = [];
  // CRLF et CR seul lus comme LF : une suite `\\` en fin de ligne et chaque règle tiennent quelle que soit la fin de ligne.
  const lignes = texte.replace(/\r\n?/g, '\n').split('\n');
  lignes.forEach((l, i) => {
    const n = i + 1;
    // Le commentaire de fin de ligne retiré (recherche linéaire, sans retour arrière).
    const diese = l.search(/(^|\s)#/);
    const code = diese >= 0 ? l.slice(0, diese) : l;
    const image = code.match(/^\s*(?:-\s*)?image:\s*(\S+)/);
    if (image && !EMPREINTE.test(code)) sortie.push(`ligne ${n} : image non épinglée par empreinte (${image[1]})`);
    if (/^orbs:/.test(code)) sortie.push(`ligne ${n} : orbe interdit (code tiers non audité)`);
    if (INTERPOLATIONS_INTERDITES.test(code))
      sortie.push(`ligne ${n} : valeur contrôlée par l'auteur d'une PR interpolée par << >> (passer par l'environnement ou l'API)`);
  });
  // Règle 4 : un bloc de commande (`command: |` et ses lignes plus indentées) qui télécharge avec curl un
  // fichier (`-o`) le vérifie par sha256sum -c. `-o /dev/null` (une sonde) ne garde rien.
  for (let i = 0; i < lignes.length; i++) {
    const m = lignes[i].match(/^(\s*)command:\s*\|/);
    if (!m) continue;
    const base = m[1].length;
    let j = i + 1;
    const bloc = [];
    while (j < lignes.length && (lignes[j].trim() === '' || lignes[j].match(/^\s*/)[0].length > base)) bloc.push(lignes[j++]);
    const texteBloc = bloc.join('\n').replace(/\\\n\s*/g, ' ');
    // Chaque commande curl (jusqu'à `|`, `;`, `&&` ou la fin de ligne), chacun de ses fichiers de sortie : `-o f`, `-of`,
    // options groupées finissant par o (`-fsSLo f`, `-fsSLof`), `--output f`, `--output=f` ; jamais `--output-dir`.
    const telechargements = [...texteBloc.matchAll(/\bcurl\b([^|;&\n]*)/g)]
      .flatMap((c) => [...c[1].matchAll(/(?:^|\s)(?:--output(?:=|\s+)|-[a-zA-Z]*o\s*)([^\s-]\S*)/g)].map((t) => t[1]))
      .filter((f) => f !== '/dev/null');
    for (const f of telechargements)
      if (!bloc.some((l) => l.includes(f) && /\b[0-9a-f]{64}\b/.test(l) && /sha256sum -c/.test(l)))
        sortie.push(`ligne ${i + 1} : ${f} téléchargé sans vérification sha256sum -c`);
  }
  return sortie;
}

function principal(argv) {
  const dossier = join(RACINE, '.circleci');
  const fichiers = argv.length
    ? argv
    : existsSync(dossier)
      ? readdirSync(dossier)
          .filter((f) => /\.ya?ml$/.test(f))
          .map((f) => join(dossier, f))
      : [];
  let total = 0;
  for (const f of fichiers)
    for (const e of ecarts(readFileSync(f, 'utf8'))) {
      process.stdout.write(`circleci-durcie: ${relative(RACINE, f)} ${e}\n`);
      total++;
    }
  if (total) {
    process.stdout.write(`circleci-durcie: ${total} écart(s) — règles en tête de scripts/verify/circleci-durcie.mjs\n`);
    process.exit(1);
  }
  process.stdout.write(`circleci-durcie: ${fichiers.length} fichier(s) durci(s)\n`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) principal(process.argv.slice(2));
