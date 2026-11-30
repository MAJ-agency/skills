// Banc de `noms-de-projets.mjs` sur une empreinte fictive : aucun vrai nom n'y est écrit (ticket 111).
import assert from "node:assert/strict";
import { test } from "node:test";
import { EMPREINTES, LONGUEURS, empreinte, nomsDeProjets } from "./noms-de-projets.mjs";

const FICTIF = "zorglub";
const options = { empreintes: [empreinte(FICTIF)], longueurs: [FICTIF.length] };

test("noms-de-projets : un nom fictif se trouve, quelles que soient la casse, les fins de ligne et les lettres collées", () => {
  for (const texte of [
    "un zorglub ici",
    "ligne 1\r\nZorglub\r\n",
    "dernière ligne sans fin : ZORGLUB",
    "`zorglub-monorepo`",
    "xzorglub2 et zorglubapp",
    "a/zorglub/b.json",
  ])
    assert.deepEqual(nomsDeProjets(texte, options), [empreinte(FICTIF)], texte);
});

test("noms-de-projets : la variante voisine, coupée ou à une lettre près, ne compte pas", () => {
  for (const texte of ["zorglu", "zorg lub", "zorgulb", "zorglüb", "", "\r\n"]) assert.deepEqual(nomsDeProjets(texte, options), [], texte);
});

test("noms-de-projets : la liste du plugin porte cinq empreintes SHA-256, et ses longueurs", () => {
  assert.equal(EMPREINTES.length, 5);
  for (const e of EMPREINTES) assert.match(e, /^[0-9a-f]{64}$/);
  assert.deepEqual([...LONGUEURS], [5, 6, 7, 9]);
  assert.deepEqual(nomsDeProjets("anchorpost skills MAJ-agency carnet-de-route"), []);
});
