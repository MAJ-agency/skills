import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LIMITE, titreCourt } from './titre-court.mjs';

test('titreCourt : un titre qui tient est rendu tel quel ; trop long, préfixe gardé, coupé à un mot, « … », tient en 120', () => {
  assert.equal(titreCourt('feat(demo): court', 40), 'feat(demo): court');
  const long = `feat(socle)!: ${'livraison '.repeat(20).trim()}`;
  const court = titreCourt(long, 1234);
  assert.match(court, /^feat\(socle\)!: (livraison )+livraison…$/);
  assert.ok([...`${court} (#1234)`].length <= LIMITE, court);
  // Un mot unique trop long est coupé sans blanc ; un titre sans préfixe garde tout son texte jusqu'à la coupe.
  const mot = titreCourt(`chore: ${'x'.repeat(200)}`, 7);
  assert.equal([...`${mot} (#7)`].length, LIMITE);
  assert.match(titreCourt('é'.repeat(130), 7), /^é+…$/);
});
