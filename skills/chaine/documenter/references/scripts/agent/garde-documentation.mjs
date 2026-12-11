#!/usr/bin/env node
/**
 * Hook PreToolUse (Write, Edit, MultiEdit, NotebookEdit) : un fichier de documentation (les `paths:` de
 * `.claude/rules/documentation.md`) ne s'écrit que si la transcription de la session porte un appel de l'outil `Skill`
 * au skill `documenter` (`maj-skills:documenter`, ou `documenter` pour un skill local). Logique pure dans
 * `garde-documentation-regles.mjs`.
 *
 * Posé par le plugin maj-skills (skill `documenter`, gabarit `references/scripts/agent/`), branché dans
 * `.claude/settings.json` :
 *   { "matcher": "Edit|Write|MultiEdit|NotebookEdit", "hooks": [{ "type": "command",
 *     "command": "node \"$CLAUDE_PROJECT_DIR\"/scripts/agent/garde-documentation.mjs", "timeout": 30, "onFailure": "block" }] }
 *
 * Dans un dépôt qui a sa fiche, la garde ne s'ouvre jamais sur une erreur : un module qui ne se charge pas, une entrée
 * ou une transcription illisible, toute erreur inattendue refusent l'outil (sortie 2), en une ligne qui dit quoi faire.
 */
import { existsSync, readFileSync } from 'node:fs';

const CONSIGNE_DE_SECOURS = 'charge le skill maj-skills:documenter (outil Skill), puis recommence';
const refuser = (texte) => {
  process.stderr.write(`garde-documentation : ${texte}\n`);
  process.exit(2);
};
const cause = (e) => String(e?.message ?? e).split('\n')[0];
process.on('uncaughtException', (e) => refuser(`erreur inattendue (${cause(e)}) : refusé ; ${CONSIGNE_DE_SECOURS}`));
process.on('unhandledRejection', (e) => refuser(`erreur inattendue (${cause(e)}) : refusé ; ${CONSIGNE_DE_SECOURS}`));
// Toute sortie autre que 0 (permis) ou 2 (refusé) devient un refus.
process.on('exit', (code) => {
  if (code === 0 || code === 2) return;
  process.stderr.write(`garde-documentation : sortie ${code} inattendue : refusé ; ${CONSIGNE_DE_SECOURS}\n`);
  process.exitCode = 2;
});

let regles;
try {
  regles = await import('./garde-documentation-regles.mjs');
  if (typeof regles.decisionDocumentation !== 'function' || typeof regles.lireAdmis !== 'function') throw new Error('export decisionDocumentation ou lireAdmis absent');
} catch (e) {
  refuser(`scripts/agent/garde-documentation-regles.mjs ne se charge pas (${cause(e)}) : refusé, la garde ne s'ouvre jamais sur un fichier cassé ; le reposer depuis le plugin (skill documenter)`);
}

let entree;
try {
  entree = JSON.parse(readFileSync(0, 'utf8'));
} catch {
  entree = null;
}
const racineProjet = process.env.CLAUDE_PROJECT_DIR ?? new URL('../..', import.meta.url).pathname;
// Toute lecture passe par `lireAdmis` : une transcription `.jsonl` ou la fiche, en chemin absolu normalisé, fichier
// ordinaire seulement ; un autre chemin lève, et la décision le compte comme illisible.
const refus = regles.decisionDocumentation(entree, { lire: regles.lireAdmis, existe: existsSync, racineProjet });
if (refus) refuser(refus);
process.exit(0);
