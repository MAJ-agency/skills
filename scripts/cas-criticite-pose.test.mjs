// Ce que le plugin dit et pose du contrôle des cas rendus par le classeur de criticité (`scripts/verify/cas-criticite.mjs`,
// skill tickets, 9.41.0) : un banc du plugin, jamais posé, puisqu'il lit les textes des skills.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const RACINE = fileURLToPath(new URL('..', import.meta.url));
const SCRIPT = join(RACINE, 'skills/chaine/tickets/references/scripts/verify/cas-criticite.mjs');

test('posé et joué : `tickets poser` le pose, les deux CI le jouent dans `qualite` sur une PR, documentation seule comprise ; le skill criticite et la fiche anchorpost renvoient à `extensions.casNonRetenus`', () => {
  const lire = (f) => readFileSync(join(RACINE, f), 'utf8');
  assert.ok(existsSync(SCRIPT));
  assert.match(lire('skills/chaine/tickets/SKILL.md'), /cas-criticite/);
  for (const ci of ['skills/chaine/socle-chaine-de-production/references/ci/ci.yml', 'skills/chaine/socle-chaine-de-production/references/circleci/config.yml']) {
    const t = lire(ci);
    assert.match(t, /name: Cas rendus par le classeur de criticité \(PR\)/, ci);
    assert.match(t, /node scripts\/verify\/cas-criticite\.mjs --perimetre \/tmp\/espace\/ci\/perimetre\.json/, ci);
  }
  for (const f of ['skills/chaine/criticite/SKILL.md', 'skills/chaine/anchorpost/references/rules/anchorpost.md']) assert.match(lire(f), /extensions\.casNonRetenus/, f);
});
