// Les noms des projets qu'aucun texte du plugin ne doit porter, connus par leur empreinte seule : le dépôt est
// public et ne les écrit pas en clair (ticket 111 de gouverner-nos-boucles, P-67). Une empreinte d'un mot court se
// confirme par devinette : elle n'en cache pas le nom à qui le soupçonne, elle évite seulement de l'écrire.
// `nomsDeProjets(texte)` rend les empreintes trouvées : celles de toute suite de lettres ou de chiffres du texte
// (casse ignorée, NFC), et de toute sous-chaîne de la longueur d'un nom (un nom collé à d'autres lettres, `xnom2`,
// compte comme avant, quand les bancs cherchaient le nom par une expression). Un banc attend une liste vide.
import { createHash } from "node:crypto";

export const EMPREINTES = Object.freeze([
  "44f86611d4de6dafdf136a2abd32af17ae769a9ec9eb3a25a4567f842c11c9c0",
  "8ec6e4f3544615c2e913087c627083f27c246b9d378e132cdeaf541d3cf11392",
  "1cc8c65186bed4e7a7287d241f7611c8c184e189163fec04e0a173eb13459220",
  "8f3897f16638e7d6060d67cfbac0c9a3c5e1ccdb360e2d6d65beb037bd94dc85",
  "d567ef4fb9b071a1cf91eab19c87b79447f8b15016c7dd7863e7fefe7685710c",
]);
// Les longueurs des noms, seules lues pour les sous-chaînes.
export const LONGUEURS = Object.freeze([5, 6, 7, 9]);

export const empreinte = (mot) => createHash("sha256").update(mot).digest("hex");

export function nomsDeProjets(texte, { empreintes = EMPREINTES, longueurs = LONGUEURS } = {}) {
  const cherchees = new Set(empreintes);
  const trouvees = new Set();
  const mots = String(texte).normalize("NFC").toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  for (const mot of new Set(mots)) {
    const lettres = [...mot];
    for (const n of longueurs)
      for (let i = 0; i + n <= lettres.length; i += 1) {
        const e = empreinte(lettres.slice(i, i + n).join(""));
        if (cherchees.has(e)) trouvees.add(e);
      }
  }
  return [...trouvees];
}
