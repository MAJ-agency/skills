#!/usr/bin/env node
// =============================================================================
// `pnpm check:circleci` (skill socle-chaine-de-production, ADR « CI sur CircleCI ou GitHub Actions ») : la config CircleCI.
//   1. le gate circleci-durcie (images épinglées, aucun orbe, aucune valeur de la PR interpolée, fichiers
//      téléchargés vérifiés) ;
//   2. `circleci config validate`, par la CLI CircleCI du PATH. Sous CircleCI (`CIRCLECI=true`), où le job
//      `qualite` l'installe, son absence est un échec ; hors CI, sans elle, le saut est annoncé et la
//      sortie est 0 (l'installer : https://circleci.com/docs/local-cli/).
// Sorties : 0 conforme (ou validation sautée hors CI) · sinon celle du gate ou de la CLI, 1 à défaut.
// =============================================================================
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const DURCIE = fileURLToPath(new URL('./circleci-durcie.mjs', import.meta.url));
const RACINE = fileURLToPath(new URL('../..', import.meta.url));

const durcie = spawnSync(process.execPath, [DURCIE], { stdio: 'inherit', cwd: RACINE });
if (durcie.status !== 0) process.exit(durcie.status ?? 1);

const cli = spawnSync('circleci', ['config', 'validate', '.circleci/config.yml'], { stdio: 'inherit', cwd: RACINE });
if (cli.error?.code === 'ENOENT') {
  if (process.env.CIRCLECI === 'true') {
    console.error('circleci-valider: CLI circleci absente sous CircleCI (CIRCLECI=true) : config non validée, rouge.');
    process.exit(1);
  }
  console.log('circleci-valider: CLI circleci absente hors CI : `circleci config validate` sauté (le job qualite la joue).');
  process.exit(0);
}
if (cli.status !== 0) {
  console.error('circleci-valider: `circleci config validate` refuse .circleci/config.yml.');
  process.exit(cli.status ?? 1);
}
