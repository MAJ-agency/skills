// Les noms des projets qu'aucun texte du plugin ne doit porter, connus par leur empreinte seule : le dépôt est
// public et ne les nomme pas (ticket 111 de gouverner-nos-boucles, P-67). `nomsDeProjets(texte)` rend les mots
// du texte (suites de lettres et de chiffres, casse ignorée) dont l'empreinte SHA-256 est dans la liste ; un
// banc qui exige qu'un gabarit ne nomme aucun projet attend une liste vide.
import { createHash } from "node:crypto";

const EMPREINTES = new Set([
  "44f86611d4de6dafdf136a2abd32af17ae769a9ec9eb3a25a4567f842c11c9c0",
  "8ec6e4f3544615c2e913087c627083f27c246b9d378e132cdeaf541d3cf11392",
  "1cc8c65186bed4e7a7287d241f7611c8c184e189163fec04e0a173eb13459220",
  "8f3897f16638e7d6060d67cfbac0c9a3c5e1ccdb360e2d6d65beb037bd94dc85",
  "d567ef4fb9b071a1cf91eab19c87b79447f8b15016c7dd7863e7fefe7685710c",
]);

const empreinte = (mot) => createHash("sha256").update(mot).digest("hex");

export function nomsDeProjets(texte) {
  const mots = String(texte).toLowerCase().normalize("NFC").split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  return [...new Set(mots.filter((m) => EMPREINTES.has(empreinte(m))))];
}
