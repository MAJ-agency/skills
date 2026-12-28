// Ticket 11 (A-30) : les textes des skills disent les gestes de la pose que `socle-pose-passe-son-gate.test.mjs` rejoue.
// Un banc à part, joué avec `rapides` : il lit des `SKILL.md`, qu'un banc de pose saute sur un diff de documentation
// seule (`.claude/rules/documentation-seule.md`).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { RACINE } from './pose-du-socle.mjs';

test('les textes des skills disent les gestes de la pose (ticket 11)', () => {
  const lire = (chemin) => readFileSync(join(RACINE, chemin), 'utf8');
  const etape = (texte, n) => texte.split(/^(?=## )/m).find((s) => s.startsWith(`## Étape ${n} `));
  const monorepo = lire('skills/monorepo/socle-monorepo/SKILL.md');
  const chaine = lire('skills/chaine/socle-chaine-de-production/SKILL.md');
  const attendus = [
    ['étape 7, les deux références', etape(monorepo, 7), /`docs\/couts\/index\.md` dans `\.claude\/rules\/documentation\.md`, et `\.claude\/chaine\.json` dans `\.claude\/rules\/tests\.md`/],
    ['étape 7, leur raison et la chaîne cochée', etape(monorepo, 7), /la chaîne n'étant pas encore posée[\s\S]*même quand \*\*chaîne\*\* est cochée/],
    ['étape 7, git add avant pnpm check', etape(monorepo, 7), /git add -A[^\n]*\npnpm check/],
    ['étape 5, les contrats', etape(monorepo, 5), /dès que `api`, `web` ou `mobile` est choisi \(les services \*\*tests\*\* et \*\*chaîne\*\*, seuls, ne les posent pas\)/],
    ['étape 4, la copie', etape(monorepo, 4), /\[`references\/agents\/\*`\][^\n]* vers `docs\/agents\/`/],
    ['la liste des repères', etape(monorepo, 1), /`\{\{ADR_REGISTRE\}\}` : l'identifiant complet que `next-id\.mjs` a donné à l'ADR du registre/],
    ['étape 3 de la chaîne', etape(chaine, 3), /git add -A[\s\S]*references-agent\.mjs --elaguer`, qui retire les deux entrées/],
    ['anchorpost, la lecture du numéro', lire('skills/chaine/anchorpost/SKILL.md'), /`\{\{ADR_REGISTRE\}\}` vaut l'identifiant du registre, lu dans le nom du fichier `docs\/adr\/ADR_ALL_ARC-<n>-registre-un-fichier-par-regle\.md`/],
    ['anchorpost, le fichier absent', lire('skills/chaine/anchorpost/SKILL.md'), /si le projet n'a pas ce fichier, retirer de l'ADR posée la citation du registre, du point-virgule à la fin de la ligne/],
    ['question 1 sans apps/api/', etape(chaine, 1), /sans `apps\/api\/`, aucun de plus que les gardes de la chaîne/],
    ['question 3 avec apps/api/', etape(chaine, 1), /Avec `apps\/api\/`, une seule valeur est recommandée : `apps\/api\/prisma\/migrations\/` si le projet a `apps\/api\/prisma\/`, sinon `apps\/api\/src\/db\/migrations\/`/],
    ['question 3 sans apps/api/', etape(chaine, 1), /Sans `apps\/api\/` : garder la valeur du gabarit `chaine\.json`, sans effet tant que le dossier n'existe pas/],
  ];
  for (const [nom, texte, motif] of attendus) assert.match(texte, motif, nom);
  assert.doesNotMatch(etape(monorepo, 4), /setup-matt-pocock-skills|GitHub à la place/, 'étape 4 : ni invocation, ni choix de GitHub');
  assert.doesNotMatch(lire('skills/monorepo/socle-monorepo/references/agents/issue-tracker.md'), /setup-matt-pocock-skills|basculer vers `gh`/);
});
