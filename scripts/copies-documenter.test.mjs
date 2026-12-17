// Banc d'égalité (spec documenter-sur-skills, A-5 et A-11) : chaque copie du hook et du contrôle de la documentation,
// sous `scripts/agent/` et `scripts/verify/`, est égale, octet à octet, à son original du skill `documenter`.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const RACINE = fileURLToPath(new URL("..", import.meta.url));
const ORIGINAUX = "skills/chaine/documenter/references/scripts";

for (const dossier of ["agent", "verify"]) {
  const fichiers = readdirSync(join(RACINE, ORIGINAUX, dossier)).sort();
  test(`scripts/${dossier}/ : ${fichiers.length} copies égales à leur original`, () => {
    assert.ok(fichiers.length > 0, `${ORIGINAUX}/${dossier} est vide`);
    for (const f of fichiers) {
      const original = readFileSync(join(RACINE, ORIGINAUX, dossier, f));
      const copie = readFileSync(join(RACINE, "scripts", dossier, f));
      assert.ok(
        original.equals(copie),
        `scripts/${dossier}/${f} diffère de ${ORIGINAUX}/${dossier}/${f} : recopier l'original`,
      );
    }
  });
}
