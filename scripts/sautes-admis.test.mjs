// `sautesAttendus` (ticket 117, A-266) : les sauts admis d'un banc posé, lus par `poses.test.mjs` et `references-posees.test.mjs`.
import assert from "node:assert/strict";
import { test } from "node:test";
import { SAUTES, sautesAttendus } from "./sautes-admis.mjs";

test("`sautesAttendus` rend les entrées des seuls bancs donnés, triées par banc puis nom ; `SAUTES` est gelé, et vide : aucun banc posé ne saute", () => {
  assert.ok(Object.isFrozen(SAUTES));
  assert.deepEqual(SAUTES, [], "aucun saut admis : un banc posé se juge entier");
  for (const s of SAUTES) assert.deepEqual(Object.keys(s).sort(), ["banc", "nom", "raison"]);
  assert.deepEqual(sautesAttendus(["scripts/github/pr-titre.test.mjs"]), [], "le test du workflow pr-titre.yml n'est plus sauté");
  assert.deepEqual(sautesAttendus(["scripts/chaine/autre.test.mjs"]), []);
  assert.deepEqual(sautesAttendus([]), []);
});
