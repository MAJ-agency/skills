#!/usr/bin/env node
// =============================================================================
// Gate `actions-durcie` (skill socle-chaine-de-production, ADR « CI sur CircleCI ou GitHub Actions ») : les workflows
// GitHub Actions posés par le socle sont durcis. Règles, sur .github/workflows/*.yml :
//   1. aucune expression `${{ … }}` dans un `run:`, en ligne, en bloc ou sur ses lignes de suite : une valeur de l'événement passe par `env:`
//      (injection dans une commande) ; les expressions de `if:`, `with:`, `env:` et `concurrency:` restent permises ;
//   2. des permissions déclarées au niveau du workflow (`permissions:` en colonne 0), et aucune en écriture
//      (`: write`, `write-all`) ;
//   3. toute action (`uses:`) épinglée par une empreinte de 40 caractères hexadécimaux ; une action locale (`./…`)
//      est permise ;
//   4. tout `actions/checkout` avec `persist-credentials: false` : le jeton n'est pas gardé dans le clone ;
//   5. aucun déclencheur `pull_request_target` : il donne à une PR de fourche le jeton et les secrets de la base ;
//   6. aucune étape en style flux (`- { run: … }`), que la lecture ligne à ligne des règles 1, 3 et 4 ne verrait pas.
// Lecture ligne à ligne, sans bibliothèque YAML (zizmor ne revient pas : aucune dépendance nouvelle).
//
// Usage : node scripts/verify/actions-durcie.mjs [fichier…]  (défaut : .github/workflows/*.yml)
// Sorties : 0 durcis (ou aucun fichier) · 1 au moins un écart, chacun sur une ligne.
// =============================================================================
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = fileURLToPath(new URL('../..', import.meta.url));

const EXPRESSION = /\$\{\{/;
const EMPREINTE = /@[0-9a-f]{40}$/;

/** Le code d'une ligne, sans son commentaire de fin de ligne (un `#` en début de ligne ou après un blanc). */
function sansCommentaire(l) {
  const diese = l.search(/(^|\s)#/);
  return diese >= 0 ? l.slice(0, diese) : l;
}
const retrait = (l) => l.match(/^\s*/)[0].length;

/** Écarts d'un texte de workflow : une chaîne par écart, `ligne N : …`. */
export function ecarts(texte) {
  const sortie = [];
  const lignes = texte.replace(/\r\n?/g, '\n').split('\n');
  let permissions = false;
  lignes.forEach((brute, i) => {
    const n = i + 1;
    const code = sansCommentaire(brute);
    if (/^permissions:/.test(code)) permissions = true;
    if (/^\s*(?:permissions:\s*['"]?write-all|[a-z-]+:\s*['"]?write)['"]?\s*$/.test(code) || /^\s*permissions:\s*\{[^}]*:\s*write\b/.test(code))
      sortie.push(`ligne ${n} : permission en écriture (lecture seule attendue)`);
    if (/\bpull_request_target\b/.test(code)) sortie.push(`ligne ${n} : déclencheur pull_request_target interdit`);
    // Une étape en style flux (`- { run: …, uses: … }`) échappe à la lecture ligne à ligne des règles 1, 3 et 4 : refusée.
    if (/^\s*-\s*\{.*\b(?:run|uses)\s*:/.test(code)) sortie.push(`ligne ${n} : étape en style flux { … } (l'écrire en bloc)`);
    const uses = code.match(/^\s*(?:-\s*)?uses:\s*['"]?([^\s'"]+)/);
    if (uses && !uses[1].startsWith('./') && !EMPREINTE.test(uses[1]))
      sortie.push(`ligne ${n} : action non épinglée par empreinte de 40 caractères (${uses[1]})`);
  });
  if (!permissions) sortie.push('ligne 1 : permissions non déclarées au niveau du workflow (`permissions:` attendu)');

  // Règle 1 : `run:` en ligne, ou `run: |` / `run: >` et ses lignes plus indentées.
  for (let i = 0; i < lignes.length; i++) {
    const m = lignes[i].match(/^(\s*(?:-\s*)?)run:\s*(.*)$/);
    if (!m) continue;
    // Le retrait de la clé `run` (après le tiret d'une étape) : le bloc est fait des lignes plus indentées qu'elle.
    const base = m[1].length;
    // Bloc (`|`, `>`) ou scalaire simple ou entre guillemets sur plusieurs lignes : les lignes de suite sont plus indentées.
    const bloc = [m[2]];
    let j = i + 1;
    while (j < lignes.length && (lignes[j].trim() === '' || retrait(lignes[j]) > base)) bloc.push(lignes[j++]);
    if (bloc.some((l) => EXPRESSION.test(l))) sortie.push(`ligne ${i + 1} : expression \${{ … }} dans un run: (passer par env:)`);
  }

  // Règle 4 : chaque étape `uses: actions/checkout@…` porte `persist-credentials: false` dans son bloc.
  for (let i = 0; i < lignes.length; i++) {
    const code = sansCommentaire(lignes[i]);
    if (!/^\s*(?:-\s*)?uses:\s*['"]?actions\/checkout@/.test(code)) continue;
    // Le bloc de l'étape : de son tiret (cette ligne ou une au-dessus) jusqu'à la prochaine ligne de même retrait ou moins.
    let debut = i;
    while (debut > 0 && !/^\s*-\s/.test(lignes[debut])) debut--;
    const base = retrait(lignes[debut]);
    let fin = debut + 1;
    while (fin < lignes.length && (lignes[fin].trim() === '' || retrait(lignes[fin]) > base)) fin++;
    const etape = lignes.slice(debut, fin).map(sansCommentaire).join('\n');
    if (!/persist-credentials:\s*false\b/.test(etape)) sortie.push(`ligne ${i + 1} : actions/checkout sans persist-credentials: false`);
  }
  return sortie;
}

function principal(argv) {
  const dossier = join(RACINE, '.github', 'workflows');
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
      process.stdout.write(`actions-durcie: ${relative(RACINE, f)} ${e}\n`);
      total++;
    }
  if (total) {
    process.stdout.write(`actions-durcie: ${total} écart(s) — règles en tête de scripts/verify/actions-durcie.mjs\n`);
    process.exit(1);
  }
  process.stdout.write(`actions-durcie: ${fichiers.length} fichier(s) durci(s)\n`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) principal(process.argv.slice(2));
