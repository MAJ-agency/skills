// Le banc du dépôt public (ticket 125 de gouverner-nos-boucles, A-273 (2)) : une PR qui ramène une
// forme que les PR 1 et 2 ont retirée de l'arbre rougit, fourches comprises, sans secret. Les règles sont des
// motifs génériques (`depot-public.mjs`), qui ne nomment rien de privé ; ce banc dit ce qu'il admet et pourquoi
// (`EXCEPTIONS`, par chemin **et** par valeur), et garde les noms de projets par les empreintes de la PR 1, sans en
// ajouter.
//
// Ce banc lit l'arbre extrait — chaque fichier que `git ls-files` liste, dans l'arbre de travail —, jamais
// `origin/main` (décision 4) : sur une PR, `actions/checkout` extrait `refs/pull/<n>/merge`, la PR déjà fusionnée
// dans `main` ; le dépôt d'une fourche, extrait à profondeur 1, n'a pas `origin/main` ; un banc qui lirait `main`
// rougirait une PR pour une faute qu'elle n'a pas faite et ne verrait pas celle qu'elle apporte.
//
// Il n'exclut aucun fichier, pas même le sien : ses jouets sont construits à l'exécution, et chaque valeur
// d'exception s'écrit ici en morceaux, si bien qu'il ne devient pas un fichier de plus qui la porte. Un refus nomme
// le fichier, la ligne et la règle, jamais la valeur trouvée. Il ne lit pas l'environnement.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";
import { environnementDeBanc } from "../skills/chaine/sujet/scripts/depot-jouet.mjs";
import {
  REGLES,
  adresseAdmise,
  adresses,
  fichiersSuivis,
  lireSuivi,
  reglesDeLigne,
  titulairesFautifs,
  trouvaillesCouche1,
  valeurResponsable,
} from "./depot-public.mjs";
import { empreinte, nomsDeProjets } from "./noms-de-projets.mjs";

const RACINE = join(dirname(fileURLToPath(import.meta.url)), "..");
const ORGANISATION = "MAJ-agency";

// --- Les exceptions déclarées -----------------------------------------------------------------------------------
// Chaque valeur en morceaux : le banc ne la porte pas en clair.
const FICTIF = "session_01" + "AbCdEfGhIjKlMnOpQrStUv";
const ADRESSE_JOUET = "t" + "@" + "e.org";
const CHAINE_A_AROBASE = "b+c" + "@" + "d.ts";
const EQUIPE = "l'équipe" + " produit";
const ANNEXES_74 = "docs/issues/gouverner-nos-boucles/issues/74-annexes/";
const TICKETS = "docs/issues/gouverner-nos-boucles/issues/";

const EXCEPTIONS = Object.freeze([
  {
    regle: REGLES.session,
    chemins: [
      "skills/chaine/relecture/references/verdict.md",
      "scripts/relecture.test.mjs",
      `${TICKETS}61-le-skill-relecture.issue.md`,
      `${TICKETS}111-le-depot-pret-a-etre-public.issue.md`,
      `${TICKETS}124-la-documentation-du-programme-entre-sur-main.issue.md`,
    ],
    admise: (v) => v === FICTIF,
    raison: "l'identifiant fictif du verdict de relecture, dans les cinq fichiers qui le portent ; ailleurs, refusé",
  },
  {
    regle: REGLES.responsable,
    chemins: ["skills/chaine/tickets/references/gabarits/carte.map.md", "skills/chaine/tickets/references/gabarits/programme.md"],
    admise: (v) => v.startsWith("{{") && v.endsWith("}}"),
    raison: "un gabarit : la valeur est un `{{…}}` à remplir",
  },
  {
    regle: REGLES.responsable,
    chemins: ["CONTEXT.md"],
    admise: (v) => v === "",
    raison: "le terme du glossaire, `**Responsable**:` sans valeur : sa définition suit, elle ne nomme personne",
  },
  {
    regle: REGLES.responsable,
    chemins: ["docs/issues/gouverner-nos-boucles/essai-regime-8/cadrage-2-documentation.patch"],
    admise: (v) => v === EQUIPE,
    raison: "une ligne ajoutée d'un correctif d'annexe, qui nomme une équipe ; une annexe est une preuve (A-277)",
  },
  {
    regle: REGLES.adresse,
    chemins: [
      `${ANNEXES_74}contre-relecture-fb0ecb0/essais/env-contre.sh`,
      `${ANNEXES_74}contre-relecture-fb0ecb0/essais/jouet-contre.sh`,
      `${ANNEXES_74}relecture-tour-1/essais/env.sh`,
      `${ANNEXES_74}relecture-tour-1/essais/jouet.sh`,
    ],
    admise: (v) => v === ADRESSE_JOUET,
    raison: "l'adresse jouet des scripts d'annexes du ticket 74 ; une annexe est une preuve (A-277)",
  },
  {
    regle: REGLES.adresse,
    chemins: ["skills/monorepo/socle-tests/references/scripts/verify/mutation-regles.test.mjs"],
    admise: (v) => v === CHAINE_A_AROBASE,
    raison: "un chemin de fichier à `@` (l'échappement d'un glob), pas une adresse",
  },
]);

const admise = (t) => EXCEPTIONS.some((e) => e.regle === t.regle && e.chemins.includes(t.chemin) && e.admise(t.valeur));
const refus = (t) => `${t.chemin}:${t.ligne === 0 ? "chemin" : t.ligne} (${t.regle})`;

// --- Les règles, sur des jouets construits à l'exécution --------------------------------------------------------
const regles = (ligne) => reglesDeLigne(ligne).map((t) => t.regle);

test("identifiants de plateforme : session, environnement, tâche planifiée", () => {
  assert.deepEqual(regles("Architecte: " + "session_0" + "a".repeat(20)), [REGLES.session]);
  assert.deepEqual(regles("x " + "session_0" + "A1".repeat(11) + " y"), [REGLES.session]);
  assert.deepEqual(regles("session_0" + "a".repeat(19)), [], "19 caractères : trop court");
  assert.deepEqual(regles("session_017abc et session_01Abc"), [], "les identifiants abrégés des jouets");
  assert.deepEqual(regles("(`" + "env_01" + "B".repeat(16) + "`)"), [REGLES.environnement]);
  assert.deepEqual(regles("env_01" + "B".repeat(15)), []);
  assert.deepEqual(regles("xenv_01" + "B".repeat(16)), [], "pas en début de mot");
  assert.deepEqual(regles("réveil : " + "trig_01" + "c".repeat(16)), [REGLES.tache]);
  assert.deepEqual(regles("trig_01" + "c".repeat(15)), []);
  assert.deepEqual(regles("trig_02" + "c".repeat(16)), []);
});

test("ligne Responsable: : seule la valeur « le responsable du produit » est admise", () => {
  const jouet = "Camille" + " Martin";
  for (const l of [`Responsable: ${jouet}`, `  > * Responsable : ${jouet}`, `+Responsable: ${jouet}`, `- Responsable:${jouet}`])
    assert.deepEqual(regles(l), [REGLES.responsable], l);
  assert.deepEqual(regles("Responsable: le responsable du produit"), []);
  assert.deepEqual(regles("* Responsable: le responsable du produit  "), []);
  assert.deepEqual(regles(`Le Responsable: ${jouet}`), [], "pas en début de ligne");
  assert.deepEqual(regles(`Responsables: ${jouet}`), [], "variante voisine");
  assert.deepEqual(regles(`**Responsable** : ${jouet}`), [REGLES.responsable], "en gras");
  assert.deepEqual(regles(`- **Responsable**: ${jouet}`), [REGLES.responsable], "en gras, dans une puce");
  assert.deepEqual(regles("**Responsable** : le responsable du produit"), []);
  assert.equal(valeurResponsable("Responsable: x\r"), "x");
  const t = trouvaillesCouche1("a.md", `# T\r\nResponsable: ${jouet}\r\nResponsable: le responsable du produit`);
  assert.deepEqual(t.map((x) => [x.ligne, x.regle]), [[2, REGLES.responsable]], "CRLF, dernière ligne sans fin");
});

test("branche à initiales : refusée ; `claude/<mot>-<mot>-<hachage>` admise", () => {
  assert.deepEqual(regles("git push origin " + "claude-" + "zq-fix/x"), [REGLES.branche]);
  assert.deepEqual(regles("claude/brave-otter-4k2xq9/"), []);
  assert.deepEqual(regles("claude-code/"), [], "un seul mot après le tiret");
});

test("contexte d'identifiant : seuls ALL, NORD, SUD, EST, DEMO et X", () => {
  assert.deepEqual(regles("voir " + "RULE_" + "ZZQ" + "_PAY-1"), [REGLES.contexte]);
  assert.deepEqual(regles("SPEC_" + "NORDX" + "_SOC-1"), [REGLES.contexte], "variante voisine d'un contexte admis");
  assert.deepEqual(regles("SCR_" + "ZZQ" + "_LIC-1"), [REGLES.contexte], "un écran aussi");
  assert.deepEqual(regles("XSCR_" + "ZZQ" + "_LIC-1"), [], "variante voisine du type : SCR n'est pas lu au milieu d'un mot");
  const ecran = "SCR_" + "ZZQ" + "_LIC-1";
  assert.deepEqual(trouvaillesCouche1("a.md", `${ecran}\r\nx\r\n${ecran}`).map((t) => t.ligne), [1, 3], "CRLF et dernière ligne sans fin de ligne");
  for (const id of ["RULE_ALL_PAY-1", "SPEC_NORD_SOC-1", "ADR_SUD_X-1", "DSG_EST_A-1", "DOC_DEMO_B-1", "REQ_X_C-1", "SCR_NORD_LIC-1"]) assert.deepEqual(regles(id), [], id);
  assert.deepEqual(regles("XRULE_" + "ZZQ" + "_PAY-1"), [], "pas en début de mot");
});

test("contexte en chemin : seuls all, nord, sud, est, demo et x ; un gabarit n'est pas pris", () => {
  assert.deepEqual(regles("docs/demandes/" + "zzq" + "/a.md"), [REGLES.chemin]);
  assert.deepEqual(regles("`docs/metier/regles/" + "nordx" + "`"), [REGLES.chemin], "variante voisine");
  assert.deepEqual(regles('"docs/metier/regles/' + "zzq" + '"'), [REGLES.chemin], "suivi d'un guillemet");
  for (const l of ["docs/demandes/all/a.md", "docs/metier/regles/nord", "docs/metier/regles/demo x", 'docs/demandes/sud"', "docs/metier/regles/<ctx>/"])
    assert.deepEqual(regles(l), [], l);
});

test("adresse électronique : domaines réservés et adresses de service seuls", () => {
  const reelle = "a.b" + "@" + "acme.fr";
  assert.deepEqual(adresses(`contact : <${reelle}>.`), [reelle]);
  assert.deepEqual(regles(`contact : ${reelle}`), [REGLES.adresse]);
  assert.deepEqual(regles("x" + "@" + "example.org.fr"), [REGLES.adresse], "variante voisine d'un domaine réservé");
  for (const a of ["a@example.org", "a@example.com", "a@example.net", "a@x.example", "a@x.invalid", "a@x.test", "a@localhost.localhost", "noreply@github.com", "noreply@anthropic.com", "git@github.com"])
    assert.ok(adresseAdmise(a), a);
  assert.deepEqual(adresses("@scope/paquet, a@b, x@, @"), [], "ni paquet, ni domaine sans point");
  assert.deepEqual(adresses(`fin : ${reelle}.`), [reelle], "le point final n'est pas du domaine");
});

test("le chemin d'un fichier est lu comme une ligne, et un binaire par son chemin seul", () => {
  const chemin = "docs/demandes/" + "zzq" + "/a.md";
  assert.deepEqual(trouvaillesCouche1(chemin, null).map((t) => [t.ligne, t.regle]), [[0, REGLES.chemin]]);
  assert.deepEqual(trouvaillesCouche1("a.md", null), []);
});

test("auteur et titulaire : un jouet refusé, sa variante voisine admise", () => {
  const admis = { plugin: { author: { name: "Orga" } }, marketplace: { owner: { name: "Orga" } }, licence: "MIT\r\n\r\nCopyright (c) 2026 Orga" };
  assert.deepEqual(titulairesFautifs(admis, "Orga"), [], "CRLF, dernière ligne sans fin");
  assert.deepEqual(titulairesFautifs({ ...admis, plugin: { author: { name: "Autre" } } }, "Orga"), [".claude-plugin/plugin.json : author.name"]);
  assert.deepEqual(titulairesFautifs({ ...admis, marketplace: { owner: { name: "Orga2" } } }, "Orga"), [".claude-plugin/marketplace.json : owner.name"]);
  assert.deepEqual(titulairesFautifs({ ...admis, licence: "Copyright (c) 2026 Orga et Autre" }, "Orga"), ["LICENSE : Copyright"]);
  assert.deepEqual(titulairesFautifs({ ...admis, licence: "Copyright (c) 2026 Orga\nCopyright (c) 2026 Autre" }, "Orga"), ["LICENSE : Copyright"]);
  assert.deepEqual(titulairesFautifs({ ...admis, licence: "Copyright (c) 2026 Orga \n" }, "Orga"), [], "espace finale");
});

test("auteur et titulaire du dépôt : l'organisation", () => {
  const lire = (f) => readFileSync(join(RACINE, f), "utf8");
  const fautes = titulairesFautifs(
    { plugin: JSON.parse(lire(".claude-plugin/plugin.json")), marketplace: JSON.parse(lire(".claude-plugin/marketplace.json")), licence: lire("LICENSE") },
    ORGANISATION,
  );
  assert.deepEqual(fautes, [], `auteur ou titulaire autre que l'organisation : ${fautes.join(" ; ")}`);
});

test("les exceptions : la valeur exceptée ailleurs est refusée, une autre valeur sur le chemin excepté aussi", () => {
  const verdict = "skills/chaine/relecture/references/verdict.md";
  assert.equal(admise({ regle: REGLES.session, chemin: verdict, valeur: FICTIF }), true);
  assert.equal(admise({ regle: REGLES.session, chemin: "docs/autre.md", valeur: FICTIF }), false, "la valeur ailleurs");
  assert.equal(admise({ regle: REGLES.session, chemin: verdict, valeur: "session_0" + "b".repeat(20) }), false, "une autre valeur");
  assert.equal(admise({ regle: REGLES.adresse, chemin: verdict, valeur: FICTIF }), false, "une autre règle");
  const gabarit = "skills/chaine/tickets/references/gabarits/programme.md";
  assert.equal(admise({ regle: REGLES.responsable, chemin: gabarit, valeur: "{{x}}" }), true);
  assert.equal(admise({ regle: REGLES.responsable, chemin: gabarit, valeur: "Camille" }), false);
  assert.equal(admise({ regle: REGLES.responsable, chemin: "docs/programmes/x.programme.md", valeur: "{{x}}" }), false);
});

// --- Les lecteurs de l'arbre, sur un dépôt jouet ----------------------------------------------------------------
const tmp = mkdtempSync(join(tmpdir(), "depot-public-"));
after(() => rmSync(tmp, { recursive: true, force: true }));

test("l'arbre lu : chaque fichier suivi ; un supprimé sans git rm est sauté ; un binaire n'a pas de texte", () => {
  const env = environnementDeBanc();
  const depot = join(tmp, "arbre");
  mkdirSync(join(depot, "d"), { recursive: true });
  execFileSync("git", ["init", "-q", depot], { env });
  writeFileSync(join(depot, "a.md"), "texte\n");
  writeFileSync(join(depot, "d", "b.bin"), Buffer.from([0x41, 0x00, 0x42]));
  writeFileSync(join(depot, "parti.md"), "x");
  writeFileSync(join(depot, "non-suivi.md"), "x");
  writeFileSync(join(depot, "l1.md"), Buffer.from([0x63, 0x61, 0x66, 0xe9, 0x0a]));
  symlinkSync("d", join(depot, "lien-dossier"));
  symlinkSync("absent", join(depot, "lien-mort"));
  execFileSync("git", ["add", "a.md", "d/b.bin", "l1.md", "lien-dossier", "lien-mort", "parti.md"], { cwd: depot, env });
  rmSync(join(depot, "parti.md"));
  assert.deepEqual(fichiersSuivis(depot, env), ["a.md", "d/b.bin", "l1.md", "lien-dossier", "lien-mort", "parti.md"]);
  assert.deepEqual(lireSuivi(depot, "a.md"), { texte: "texte\n" });
  assert.deepEqual(lireSuivi(depot, "d/b.bin"), { texte: null });
  assert.deepEqual(lireSuivi(depot, "l1.md"), { texte: "caf\uFFFD\n", latin1: "café\n" }, "latin1 quand l'UTF-8 échoue");
  assert.deepEqual(lireSuivi(depot, "lien-dossier"), { texte: "d" }, "un lien vers un dossier : sa cible, jamais suivie");
  assert.deepEqual(lireSuivi(depot, "lien-mort"), { texte: "absent" }, "un lien mort : sa cible");
  assert.equal(lireSuivi(depot, "parti.md"), null);
});

test("les empreintes de la PR 1 trouvent un nom, seul ou collé, et pas un voisin", () => {
  const jouet = { empreintes: [empreinte("zorgl")], longueurs: [5] };
  assert.equal(nomsDeProjets("le ZORGL ici", jouet).length, 1);
  assert.equal(nomsDeProjets("xzorgl2", jouet).length, 1);
  assert.equal(nomsDeProjets("zorg", jouet).length, 0);
});

// --- L'arbre du dépôt -------------------------------------------------------------------------------------------
const ARBRE = fichiersSuivis(RACINE, environnementDeBanc())
  .map((chemin) => ({ chemin, contenu: lireSuivi(RACINE, chemin) }))
  .filter((f) => f.contenu !== null);

test("le dépôt public : aucun fichier suivi ne porte une forme refusée hors des exceptions déclarées", () => {
  assert.ok(ARBRE.length > 100, "l'arbre est lu");
  const fautes = ARBRE.flatMap(({ chemin, contenu }) => trouvaillesCouche1(chemin, contenu.texte))
    .filter((t) => !admise(t))
    .map(refus);
  assert.deepEqual(fautes, [], `formes refusées (règle d'écriture du dépôt public, ticket 125) : ${fautes.join(" ; ")}`);
});

test("le dépôt public : aucun fichier suivi ne porte un nom de projet connu par son empreinte", () => {
  const fautes = [];
  for (const { chemin, contenu } of ARBRE) {
    if (nomsDeProjets(chemin + "\n" + (contenu.texte ?? "")).length === 0) continue;
    if (nomsDeProjets(chemin).length) fautes.push(`${chemin}:chemin`);
    (contenu.texte ?? "").split(/\r?\n/).forEach((l, i) => {
      if (nomsDeProjets(l).length) fautes.push(`${chemin}:${i + 1}`);
    });
  }
  assert.deepEqual(fautes, [], `noms de projets (noms-de-projets.mjs) : ${fautes.join(" ; ")}`);
});

test("chaque exception déclarée a sa raison, et chacun de ses chemins porte encore sa valeur (pas d'exception morte)", () => {
  const trouvees = ARBRE.flatMap(({ chemin, contenu }) => trouvaillesCouche1(chemin, contenu.texte));
  const mortes = [];
  for (const e of EXCEPTIONS) {
    assert.ok(Object.values(REGLES).includes(e.regle), e.regle);
    assert.ok(e.raison.length > 10 && e.chemins.length > 0, e.regle);
    for (const c of e.chemins)
      if (!trouvees.some((t) => t.chemin === c && t.regle === e.regle && e.admise(t.valeur))) mortes.push(`${c} (${e.regle})`);
  }
  assert.deepEqual(mortes, [], `exceptions mortes, à retirer du banc : ${mortes.join(" ; ")}`);
});
