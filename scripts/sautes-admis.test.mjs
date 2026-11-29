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
  // Le filtre et le tri, sur une liste donnée : ce que les deux gardes liraient si un saut était admis.
  const s = (banc, nom) => ({ banc, nom, raison: "r" });
  const liste = [s("b.test.mjs", "z"), s("a.test.mjs", "y"), s("b.test.mjs", "x"), s("c.test.mjs", "w")];
  assert.deepEqual(sautesAttendus(["b.test.mjs", "a.test.mjs"], liste), [s("a.test.mjs", "y"), s("b.test.mjs", "x"), s("b.test.mjs", "z")]);
  assert.deepEqual(sautesAttendus(["d.test.mjs"], liste), []);
  assert.deepEqual(sautesAttendus([], liste), []);
});
