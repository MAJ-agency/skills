import assert from "node:assert/strict";
import { test } from "node:test";
import {
  bancsLourds,
  fichiersDuGroupe,
  GROUPES,
  LOURDS,
  motifs,
  tousLesBancs,
} from "./bancs.mjs";

test("les groupes de la CI sont une partition exacte des bancs de pnpm test", () => {
  const tous = tousLesBancs();
  assert.ok(tous.length > 50, `trop peu de bancs lus : ${tous.length}`);
  const vus = GROUPES.flatMap((g) => fichiersDuGroupe(g, tous));
  assert.deepEqual(
    [...vus].sort(),
    tous,
    "chaque banc dans un seul groupe, aucun oublié",
  );
  for (const f of Object.values(LOURDS).flat())
    assert.ok(
      tous.includes(f),
      `${f} : banc lourd absent des motifs de pnpm test`,
    );
});

test("motifs : lus entre apostrophes dans le script test", () => {
  assert.deepEqual(motifs("node --test 'a/*.test.mjs' 'b/*/c.test.mjs'"), [
    "a/*.test.mjs",
    "b/*/c.test.mjs",
  ]);
  assert.deepEqual(motifs("node --test"), []);
});

test("groupe inconnu refusé", () => {
  assert.throws(() => fichiersDuGroupe("tout", []), /groupe inconnu/);
});

test("les bancs de pose ne sautent que sur la documentation seule", () => {
  assert.equal(bancsLourds([]), true, "diff vide : tout joue");
  assert.equal(
    bancsLourds([
      "skills/chaine/sujet/SKILL.md",
      "NOTES-DE-VERSION.md",
      "docs/issues/x/1-y.issue.md",
    ]),
    false,
  );
  assert.equal(bancsLourds(["README.md", "CLAUDE.md"]), false);
  // Tout ce qui est posé, ou qui pose, fait jouer les bancs de pose.
  assert.equal(
    bancsLourds([
      "skills/chaine/sujet/SKILL.md",
      "skills/chaine/sujet/references/x.md",
    ]),
    true,
  );
  assert.equal(
    bancsLourds(["skills/chaine/fusionner/scripts/passer.sh"]),
    true,
  );
  assert.equal(bancsLourds(["scripts/pose-du-socle.mjs"]), true);
  assert.equal(bancsLourds(["package.json"]), true);
  assert.equal(bancsLourds([".github/workflows/ci.yml"]), true);
  // Voisins piégés : un SKILL.md hors de skills/<famille>/<skill>/, un .md de références.
  assert.equal(bancsLourds(["skills/SKILL.md"]), true);
  assert.equal(bancsLourds(["skills/a/b/c/SKILL.md"]), true);
  assert.equal(bancsLourds(["docsx/a.md"]), true);
});
