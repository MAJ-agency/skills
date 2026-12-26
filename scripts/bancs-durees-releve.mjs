// Rapporteur de `node --test` pour `node scripts/bancs.mjs mesurer` : une ligne JSON par fichier de banc, avec sa durée
// en millisecondes et son résultat. Node 22 émet un `test:complete` de premier niveau pour chaque fichier, sous le
// chemin passé à la commande, qu'il porte des tests ou non.
import { resolve } from "node:path";

export default async function* releve(source) {
  for await (const { type, data } of source)
    if (type === "test:complete" && data.nesting === 0 && resolve(data.name) === data.file)
      yield `${JSON.stringify({ banc: data.name, ms: data.details.duration_ms, vert: data.details.passed })}\n`;
}
