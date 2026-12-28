#!/usr/bin/env node
// La commande `maj-preuves` : la ligne de commande de la bibliothèque `@maj-agency/skills/preuves` (`preuves.mjs`, qui
// dit les trois modes, leurs sorties et leurs codes de retour). La racine lue est le dossier courant.
import { controle, exigences, rapport } from './preuves.mjs';

const ID_REGLE = /^RULE_[A-Z0-9]+_[A-Z0-9]+-[0-9]+$/;
const args = process.argv.slice(2);
const usage = () => {
  console.error(
    [
      'usage, depuis la racine du projet :',
      '  maj-preuves [<RULE_<CTX>_<TRI>-<n>>]',
      '  maj-preuves --exigences <fichier du ticket>',
      '  maj-preuves --controle [--base <ref>]',
    ].join('\n'),
  );
  process.exit(2);
};
const racine = process.cwd();
try {
  if (args[0] === '--exigences') {
    if (args.length !== 2) usage();
    const { lignes, alertes } = await exigences(racine, args[1]);
    if (lignes.length > 0) process.stdout.write(`${lignes.join('\n')}\n`);
    for (const a of alertes) console.error(`preuves-cas : ${a}`);
    process.exit(alertes.length > 0 ? 1 : 0);
  } else if (args[0] === '--controle') {
    if (!(args.length === 1 || (args.length === 3 && args[1] === '--base' && args[2] !== ''))) usage();
    const { lignes, refus } = await controle(racine, { base: args[2] ?? null });
    for (const l of lignes) console.log(`preuves-cas : ${l}`);
    process.exit(refus ? 1 : 0);
  } else {
    if (args.length > 1 || (args.length === 1 && !ID_REGLE.test(args[0]))) usage();
    const compte = await rapport(racine, args[0] ?? null);
    for (const x of compte.illisibles ?? []) console.error(`preuves-cas : ${x.cause}`);
    process.stdout.write(`${JSON.stringify(compte, null, 2)}\n`);
  }
} catch (e) {
  for (const ligne of e.message.split('\n')) console.error(`preuves-cas : ${ligne}`);
  process.exit(2);
}
