// Banc des lots du capitaine, contenu du lot (skill fusionner, « Lots ») : commits falsifiés, hooks git, index générés et
// bases communes avec develop.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import {
  LOT, CONTRAT, valide, dernier, fusions, sortie, surLEtat, monter, trois, pull, lancerEnGroupe, reprendre,
  verrousVivants, distante, lots, ouvert, propre, verte, enCours, pousserEtat,
} from "./lots-jouet.mjs";
const { brancheAuCommitRecu, brancheOrpheline, brancheQuiAnnule, script: scriptDe } = await import(
  existsSync(new URL("./depot-jouet.mjs", import.meta.url)) ? "./depot-jouet.mjs" : "../../sujet/scripts/depot-jouet.mjs"
);
const { ecrireDistribution } = await import(pathToFileURL(scriptDe("fusionner", "decision-relecteur.mjs")).href);
const { ecrireVerdict } = await import(pathToFileURL(scriptDe("fusionner", "verdict.mjs")).href);

// ── Un lot ne contient que ses PR : le corps de sa PR et sa branche se modifient avec l'écriture sur le dépôt ───────
const VRAI_GIT = execFileSync("sh", ["-c", "command -v git"], { encoding: "utf8" }).trim();
const VRAI_GREP = execFileSync("sh", ["-c", "command -v grep"], { encoding: "utf8" }).trim();
const lireOuVide = (f) => (existsSync(f) ? readFileSync(f, "utf8") : "");
const pnpmJoues = (d) => lireOuVide(join(d.racine, "faux-gh", "pnpm.log"));
// `git` note ses arguments, et sort en 128 sur ceux que `panne` contient (tant qu'elle est posée).
const surveillerGit = (d, panne = "") => {
  const f = join(d.racine, "git.log");
  writeFileSync(f, "");
  d.outil("git", `echo "$*" >> "${f}"\n${panne && `case "$*" in *"${panne}"*) exit 128 ;; esac\n`}exec ${VRAI_GIT} "$@"`);
  return () => lireOuVide(f).split("\n").filter(Boolean);
};
const gitNormal = (d) => rmSync(join(d.racine, "bin", "git"), { force: true });
const poserHook = (d, nom, corps) => {
  mkdirSync(join(d.travail, ".git", "hooks"), { recursive: true });
  writeFileSync(join(d.travail, ".git", "hooks", nom), `#!/bin/sh\n${corps}\n`, { mode: 0o755 });
};
// Comme `laisserOuvert`, sans bloquer : les formes d'un même banc se jouent ensemble. Le lot #<numéro> suit ses PR.
async function lotOuvert(prs = trois, { contrat = CONTRAT, prealable, avantLot = () => {} } = {}) {
  const j = monter(prs, contrat, {}, prealable);
  const { d } = j;
  avantLot(d, j.shas);
  d.github({ checks: enCours });
  const r = await lancerEnGroupe(d, [LOT, ...prs.map((p) => p.n)], { env: { BOUCLE_RENDRE_LA_MAIN: "1" } });
  assert.equal(r.status, 9, sortie(r));
  d.github({ checks: verte });
  return { ...j, numero: lots(d)[0].number };
}
const parForme = (formes, jouer) => Promise.all(Object.entries(formes).map(([forme, cas]) => jouer(forme, cas)));
// Un commit de plus sur develop, poussé. Un fichier à `null` est supprimé.
const avancerDevelop = (d, nom, fichiers) => {
  d.git("fetch", "-q", "origin");
  d.git("switch", "-q", "--detach", "origin/develop");
  for (const [f, texte] of Object.entries(fichiers)) texte === null ? d.git("rm", "-q", "--", f) : d.ecrire(f, texte);
  d.commit(`feat: ${nom}`);
  const sha = d.git("rev-parse", "HEAD");
  d.git("push", "-q", "origin", `${sha}:refs/heads/develop`);
  d.git("fetch", "-q", "origin");
  d.git("switch", "-q", "--detach", "origin/develop");
  return sha;
};
// Récrit la branche du lot par `ecrire()`, joué sur son sommet détaché, et le corps pour qu'il annonce ce nouveau sommet.
const falsifier = (d, ecrire, corps = (b) => b) => {
  const p = lots(d)[0];
  d.git("fetch", "-q", "origin");
  d.git("switch", "-q", "--detach", `origin/${p.head}`);
  const avant = d.git("rev-parse", "HEAD");
  ecrire();
  const apres = d.git("rev-parse", "HEAD");
  d.git("push", "-q", "--force", "origin", `HEAD:refs/heads/${p.head}`);
  d.git("switch", "-q", "--detach", "origin/develop");
  pousserEtat(d, p.number, { body: corps(p.body).replaceAll(avant, apres) });
};
// La mise à jour du lot avec develop poussée par le capitaine, arrêté avant d'en écrire le sommet dans le corps.
const mettreAJourSansLEcrire = (d) => {
  const { head } = lots(d)[0];
  avancerDevelop(d, "autre", { "docs/z.md": "z\n" });
  d.git("switch", "-q", "--detach", `origin/${head}`);
  d.git("merge", "-q", "--no-edit", "origin/develop");
  d.git("push", "-q", "origin", `HEAD:refs/heads/${head}`);
  d.git("switch", "-q", "--detach", "origin/develop");
};
// Le lot est fermé, rien n'est entré dans develop, et rien de lui n'a été placé ni exécuté ici.
async function fermeSansRienJouer(d, forme, motif) {
  d.git("fetch", "-q", "origin");
  const develop = d.git("rev-parse", "origin/develop");
  const avant = pnpmJoues(d);
  const journal = surveillerGit(d);
  const r = await reprendre(d);
  gitNormal(d);
  assert.equal(r.status, 5, `${forme} : ${sortie(r)}`);
  assert.match(dernier(r), motif, forme);
  assert.equal(lots(d)[0].state, "closed", forme);
  assert.deepEqual(fusions(d), [], forme);
  assert.equal(distante(d, "develop"), develop, forme);
  assert.equal(pnpmJoues(d), avant, `${forme} : aucune dépendance installée`);
  // Le seul déplacement est celui de la sortie, qui rend le worktree à develop.
  assert.deepEqual(journal().filter((l) => /^(switch|checkout) /.test(l) && l !== "switch -q --detach origin/develop"), [], `${forme} : aucun git switch`);
  propre(d);
}
async function reprisEtFusionne(d, forme, options) {
  const s = await reprendre(d, options);
  assert.equal(s.status, 0, `${forme} : ${sortie(s)}`);
  assert.equal(fusions(d).length, 1, forme);
  assert.equal(lots(d).length, 1, `${forme} : le même lot`);
  assert.notEqual(pull(d, lots(d)[0].number).merged_at, null, forme);
}
const intrus = (d) => (d.ecrire("scripts/intrus.sh", "echo intrus\n"), d.git("add", "-A"));
const adr = (n) => ({ [`docs/adr/ADR_${n}.md`]: `${n}\n`, "docs/adr/README.md": `- ADR_${n}.md\n` });
const PAS_ECRIT = /le lot porte un commit que le capitaine n'a pas écrit \([0-9a-f]{7}\) : lot dissous/;
// La branche `feat/b` (31) repart de la tête de 30 et l'annule : son diff contre develop ne montre que `docs/b.md`.
const annulerLaPremiere = (d, shas) => {
  d.git("switch", "-q", "--detach", shas[30]);
  d.git("revert", "--no-edit", shas[30]);
  d.ecrire("docs/b.md", "b\n");
  d.commit("docs: b");
  const b = d.git("rev-parse", "HEAD");
  d.git("push", "-q", "--force", "origin", "HEAD:refs/heads/feat/b");
  d.git("fetch", "-q", "origin");
  assert.equal(d.git("diff", "--name-only", "origin/develop", "HEAD"), "docs/b.md");
  d.git("switch", "-q", "--detach", "origin/develop");
  pousserEtat(d, 31, { commentaires: valide(b) });
  return b;
};
// Un index déclaré sans `commande`, à côté de celui du jouet.
const sansCommande = (d) => {
  const f = "scripts/docs/index-generes.json";
  const liste = JSON.parse(d.lire(f));
  d.ecrire(f, JSON.stringify({ index: [...liste.index, "docs/registre.md"] }));
  d.ecrire("docs/registre.md", "départ\n");
};

test("un lot repris dont la branche ou le corps ont été récrits : lot fermé, rien n'entre, rien du lot n'est exécuté", async () => {
  const formes = {
    "un commit de plus": (d) => falsifier(d, () => (intrus(d), d.git("commit", "-q", "-m", "docs: régénère les index du lot"))),
    "la fusion d'une PR à l'arbre altéré": (d, shas) => falsifier(d, () => {
      d.git("reset", "-q", "--hard", d.git("log", "--first-parent", "--format=%H", "--merges", "-n", "1") + "^1");
      d.git("merge", "-q", "--no-commit", "--no-ff", shas[32]);
      intrus(d);
      d.git("commit", "-q", "--no-edit");
    }),
    "la fusion d'une branche étrangère": (d) => {
      const etrangere = d.branche("etrangere", "origin/develop", { "scripts/intrus.sh": "echo intrus\n" });
      falsifier(d, () => d.git("merge", "-q", "--no-edit", etrangere));
    },
    "une fusion de develop à l'arbre altéré": (d) => {
      const autre = avancerDevelop(d, "autre", { "docs/z.md": "z\n" });
      falsifier(d, () => (d.git("merge", "-q", "--no-commit", "--no-ff", autre), intrus(d), d.git("commit", "-q", "--no-edit")));
    },
    // 32 change un fichier que develop a changé depuis : le commit porte l'arbre en conflit tel quel, marques comprises.
    "un conflit hors index laissé dans une fusion": (d) => {
      const autre = avancerDevelop(d, "autre", { "docs/c.md": "autre\n" });
      falsifier(d, () => {
        const p1 = d.git("rev-parse", "HEAD");
        let arbre;
        try { d.git("merge-tree", "--write-tree", "--no-messages", p1, autre); } catch (e) { arbre = String(e.stdout).split("\n")[0]; }
        d.git("reset", "-q", "--hard", d.git("commit-tree", arbre, "-p", p1, "-p", autre, "-m", "Merge develop"));
      });
    },
    "une PR qui en annule une autre, partie de sa tête": (d, shas) => {
      const b = annulerLaPremiere(d, shas);
      falsifier(d, () => {
        d.git("switch", "-q", "--detach", "origin/develop");
        for (const sha of [shas[30], b, shas[32]]) d.git("merge", "-q", "--no-ff", "--no-edit", sha);
      }, (corps) => corps.replaceAll(shas[31], b));
    },
    "la dernière PR retirée de la liste": (d) => falsifier(d, () => {}, (b) => b.replace(/^- .*\(#32\).*\n/m, "")),
    "la première PR retirée de la liste": (d) => falsifier(d, () => {}, (b) => b.replace(/^- .*\(#30\).*\n/m, "")),
    "un index sans commande touché par un commit de plus": (d) =>
      falsifier(d, () => (d.ecrire("docs/registre.md", "autre\n"), d.commit("docs: régénère les index du lot"))),
  };
  await parForme(formes, async (forme, attaque) => {
    const { d, shas } = await lotOuvert(trois, { prealable: sansCommande });
    attaque(d, shas);
    await fermeSansRienJouer(d, forme, PAS_ECRIT);
  });
});

test("un lot repris dont la liste nomme une PR que le capitaine n'aurait pas prise : lot fermé, rien du lot n'est placé ni exécuté", async () => {
  const sansVerdict = (d) => pousserEtat(d, 32, { commentaires: [] });
  const formes = {
    "sans verdict": [sansVerdict, /#32 n'est pas éligible à la reprise du lot \(sortie 4/],
    "sans verdict, une mise à jour poussée dont le sommet n'est pas écrit": [(d) => (mettreAJourSansLEcrire(d), sansVerdict(d)), /#32 n'est pas éligible à la reprise du lot \(sortie 4/],
    "reciblée hors develop": [(d) => pousserEtat(d, 32, { base: "sujet/x" }), /#32 a changé .*\(base hors develop\)/],
    "de fourche": [(d) => pousserEtat(d, 32, { fourche: "ailleurs/jouet" }), /#32 a changé .*\(PR de fourche\)/],
    "une livraison de sujet": [
      (d, shas) => (d.git("push", "-q", "origin", `${shas[32]}:refs/heads/sujet/x`), pousserEtat(d, 32, { head: "sujet/x" })),
      /#32 a changé .*\(livraison de sujet\)/,
    ],
  };
  await parForme(formes, async (forme, [change, motif]) => {
    const { d, shas } = await lotOuvert();
    change(d, shas);
    await fermeSansRienJouer(d, forme, motif);
  });
});

test("une panne pendant les contrôles d'une reprise ne juge rien : sortie 5, lot ouvert, puis repris et fusionné", async () => {
  const git = (panne) => (d) => surveillerGit(d, panne);
  const formes = {
    "fusions recalculées": [git("merge-tree"), /commits du lot #33 non recalculés sur cette machine \(git en échec\)/],
    "ligne des premiers parents": [git("log --first-parent --format=%H %P"), /non recalculés sur cette machine/],
    "bases communes": [git("merge-base --all"), /non recalculés sur cette machine/],
    "comparaison des arbres": [git("diff-tree"), /non recalculés sur cette machine/],
    "liste des index": [git("ls-tree origin/develop"), /liste des index générés d'origin\/develop illisible/],
    "parents de la mise à jour": [(d) => (mettreAJourSansLEcrire(d), git("rev-list --parents")(d)), /mise à jour du lot #33 non recalculée sur cette machine/],
    "origin à l'éligibilité": [git("fetch -q origin develop feat/"), /GitHub ou origin illisible à l'éligibilité de #30/],
    "passer.sh en sortie 3": [
      (d) => d.outil("node", `case "$*" in *"revue-exigee.mjs"*"--ouverte"*) exit 9 ;; esac\nexec "${process.execPath}" "$@"`),
      /contrôle en panne \(sortie 3 : revue du capitaine en échec.*lot #33 laissé ouvert/,
    ],
  };
  await parForme(formes, async (forme, [poser, motif]) => {
    const { d } = await lotOuvert();
    poser(d);
    const r = await reprendre(d);
    gitNormal(d);
    rmSync(join(d.racine, "bin", "node"), { force: true });
    assert.equal(r.status, 5, `${forme} : ${sortie(r)}`);
    assert.match(dernier(r), motif, forme);
    ouvert(d, 33);
    propre(d);
    await reprisEtFusionne(d, forme);
  });
});

// Le contenu d'un index à `commande` n'est jugé nulle part : celui d'une mise à jour poussée peut venir d'un générateur que
// develop a changé, ou d'un hook qui le reformate.
test("une mise à jour poussée, non écrite dans le corps, dont l'index n'est pas celui que la commande rend ici : reconnue, reprise et fusionnée", async () => {
  const index = [{ ...trois[0], fichiers: adr(1) }, trois[1], trois[2]];
  const formes = {
    "générateur changé par develop": [{ "docs/adr/ADR_9.md": "9\n", "scripts/docs/adr-index.mjs": "import { writeFileSync } from 'node:fs';\nwriteFileSync('docs/adr/README.md', 'neuf\\n');\n" }, "- ADR_1.md\n- ADR_9.md\n"],
    "index reformaté par un hook": [{ "docs/adr/ADR_9.md": "9\n" }, "- ADR_1.md\n- ADR_9.md\nreformaté\n"],
    "index en conflit, résolu dans la fusion": [adr(9), "- ADR_1.md\n- ADR_9.md\nreformaté\n"],
  };
  await parForme(formes, async (forme, [surDevelop, pousse]) => {
    const { d } = await lotOuvert(index);
    const { head } = lots(d)[0];
    avancerDevelop(d, "autre", surDevelop);
    d.git("switch", "-q", "--detach", `origin/${head}`);
    let conflit = false;
    try { d.git("merge", "-q", "--no-edit", "origin/develop"); } catch { conflit = true; }
    assert.equal(conflit, "docs/adr/README.md" in surDevelop, forme);
    d.ecrire("docs/adr/README.md", pousse);
    d.git("add", "-A");
    d.git("commit", "-q", ...(conflit ? ["--no-edit"] : ["-m", "docs: régénère les index du lot"]));
    d.git("push", "-q", "origin", `HEAD:refs/heads/${head}`);
    d.git("switch", "-q", "--detach", "origin/develop");
    await reprisEtFusionne(d, forme);
  });
});

// Le générateur que develop change lit un fichier que seul `pnpm install` pose, comme une dépendance.
test("develop change un générateur d'index et sa dépendance : la mise à jour du lot installe avant de régénérer ; installation en échec, lot ouvert puis repris", async () => {
  const generateur = "import { readFileSync, writeFileSync } from 'node:fs';\nwriteFileSync('docs/adr/README.md', readFileSync('.git/dependance', 'utf8'));\n";
  const formes = {
    "sans conflit": { "docs/adr/ADR_9.md": "9\n" },
    "index en conflit": adr(9),
  };
  await parForme(formes, async (forme, fichiers) => {
    const { d } = await lotOuvert([{ ...trois[0], fichiers: adr(1) }, trois[1], trois[2]]);
    const coupure = join(d.racine, "coupure");
    writeFileSync(coupure, "");
    d.outil("pnpm", `cat > /dev/null\n[ -f scripts/docs/dependance ] || exit 0\n[ ! -f "${coupure}" ] || exit 1\ncp scripts/docs/dependance .git/dependance`);
    avancerDevelop(d, "autre", { ...fichiers, "scripts/docs/dependance": "neuf\n", "scripts/docs/adr-index.mjs": generateur });
    const r = await reprendre(d);
    assert.equal(r.status, 5, `${forme} : ${sortie(r)}`);
    assert.match(dernier(r), /pnpm install en échec à la mise à jour du lot #33 avec develop : lot laissé ouvert/, forme);
    ouvert(d, 33);
    propre(d);
    rmSync(coupure);
    await reprisEtFusionne(d, forme);
    assert.equal(d.developDistant("docs/adr/README.md"), "neuf", forme);
  });
});

test("après la CI du lot : une PR reciblée le ferme ; un contrôle en panne (ascendance, conflits de la mise à jour, éligibilité en sortie 3) le laisse ouvert, puis il est repris", async () => {
  const { d: r0 } = await lotOuvert();
  r0.github({ checks: { "*": { qualite: ["IN_PROGRESS", "IN_PROGRESS", "SUCCESS"] } }, lectures: {} });
  r0.oublierLesPauses();
  r0.aLaPause(1, surLEtat(r0, "e.pulls.find((p)=>p.number===32).base='sujet/x'"));
  const r = await reprendre(r0);
  assert.equal(r.status, 5, sortie(r));
  assert.match(dernier(r), /#32 a changé .*\(base hors develop\)/);
  assert.equal(pull(r0, 33).state, "closed");
  assert.deepEqual(fusions(r0), []);
  propre(r0);

  const index = [{ ...trois[0], fichiers: adr(1) }, trois[1], trois[2]];
  const enPanne = {
    "ascendance": [trois, () => {}, (d) => surveillerGit(d, "merge-base --is-ancestor origin/develop"), /contrôle d'ascendance du lot #33 illisible/],
    // `grep` n'échoue que sur les conflits de la fusion en cours, dans l'arbre.
    "conflits de la mise à jour": [
      index, (d) => avancerDevelop(d, "autre", adr(9)),
      (d) => d.outil("grep", `if [ -f "${join(d.travail, ".git", "MERGE_HEAD")}" ]; then exit 2; fi\nexec ${VRAI_GREP} "$@"`),
      /conflits du lot #33 avec develop illisibles sur cette machine/,
    ],
    "éligibilité en sortie 3": [
      trois, () => {},
      (d) => {
        d.outil("node", `case "$*" in *"revue-exigee.mjs"*"--ouverte"*) [ ! -f "${join(d.racine, "coupure")}" ] || exit 9 ;; esac\nexec "${process.execPath}" "$@"`);
        d.github({ checks: { "*": { qualite: ["IN_PROGRESS", "IN_PROGRESS", "SUCCESS"] } }, lectures: {} });
        d.oublierLesPauses();
        d.aLaPause(1, `: > "${join(d.racine, "coupure")}"`);
      },
      /contrôle en panne \(sortie 3 : revue du capitaine en échec.*lot #33 laissé ouvert/,
    ],
  };
  await parForme(enPanne, async (forme, [prs, avant, poser, motif]) => {
    const { d } = await lotOuvert(prs);
    avant(d);
    poser(d);
    const s = await reprendre(d);
    for (const nom of ["git", "grep", "node"]) rmSync(join(d.racine, "bin", nom), { force: true });
    d.aLaPause(0);
    assert.equal(s.status, 5, `${forme} : ${sortie(s)}`);
    assert.match(dernier(s), motif, forme);
    ouvert(d, 33);
    propre(d);
    await reprisEtFusionne(d, forme);
  });
});

test("régime d'une PR illisible à la reprise : un second essai le relit et le lot est fusionné ; encore illisible, le lot est fermé", async () => {
  for (const [forme, pannes] of [["une fois", 1], ["toujours", 99]]) {
    const { d } = await lotOuvert();
    const f = join(d.racine, "regimes");
    writeFileSync(f, "");
    d.outil("node", `case "$*" in *regimeDeLaPr*) echo x >> "${f}"; [ "$(wc -l < "${f}")" -gt ${pannes} ] || exit 1 ;; esac\nexec "${process.execPath}" "$@"`);
    if (pannes === 1) await reprisEtFusionne(d, forme);
    else {
      const r = await reprendre(d);
      assert.equal(r.status, 5, sortie(r));
      assert.match(dernier(r), /#30 n'est pas éligible à la reprise du lot \(sortie 0 : .*régime illisible/);
      assert.equal(readFileSync(f, "utf8"), "x\nx\n", "deux essais, pas plus");
      assert.equal(pull(d, 33).state, "closed");
      assert.deepEqual(fusions(d), []);
      propre(d);
    }
  }
});

test("les réglages de fusion de la machine ne changent pas le lot : construit sur un clone réglé, repris sur un clone qui ne l'est pas ; une entrée GIT_CONFIG_* déjà posée reste lue", async () => {
  const long = "1\n2\n3\n4\n5\n6\n7\n8\n";
  const prs = [
    { ...trois[0], fichiers: { "docs/long.md": null, "docs/renomme.md": long } },
    { ...trois[1], fichiers: { "docs/avant/neuf.md": "neuf\n" } },
    trois[2],
  ];
  const { d } = await lotOuvert(prs, {
    prealable: (d) => (d.ecrire("docs/long.md", long), d.ecrire("docs/avant/un.md", `un\n${long}`), d.ecrire("docs/avant/deux.md", `deux\n${long}`)),
    avantLot: (d) => {
      avancerDevelop(d, "autre", {
        "docs/long.md": long.replace("1", "un"),
        "docs/avant/un.md": null, "docs/avant/deux.md": null, "docs/apres/un.md": `un\n${long}`, "docs/apres/deux.md": `deux\n${long}`,
      });
      for (const [cle, valeur] of [["merge.directoryRenames", "false"], ["merge.renames", "false"], ["diff.algorithm", "patience"]]) d.git("config", cle, valeur);
    },
  });
  // La PR en conflit aux réglages fixés attend dès la construction ; celle qui renomme un fichier est prise.
  assert.deepEqual([...lots(d)[0].body.matchAll(/^- .*\(#(\d+)\)/gm)].map((m) => m[1]), ["30", "32"]);
  const cwd = join(d.racine, "neuf");
  execFileSync("git", ["clone", "-q", `file://${d.origine}`, cwd], { env: d.env });
  await reprisEtFusionne(d, "clone sans réglage", { cwd });

  // L'adresse du distant ne se résout que par l'entrée posée avant le lancement.
  const { d: e } = monter(trois.slice(0, 2));
  const adresse = e.git("remote", "get-url", "origin");
  e.git("remote", "set-url", "origin", "reecrit:depot");
  const r = await lancerEnGroupe(e, [LOT, 30, 31], { env: { GIT_CONFIG_COUNT: "1", GIT_CONFIG_KEY_0: `url.${adresse}.insteadOf`, GIT_CONFIG_VALUE_0: "reecrit:depot" } });
  assert.equal(r.status, 0, sortie(r));
  assert.equal(fusions(e).length, 1);
});

test("à la construction : une PR partie d'une autre PR du lot attend le lot suivant ; git en panne à ce contrôle, sortie 5, verrous terminés, aucune PR jugée", async () => {
  const { d, shas } = monter(trois);
  annulerLaPremiere(d, shas);
  const r = await lancerEnGroupe(d, [LOT, 30, 31, 32]);
  assert.equal(r.status, 0, sortie(r));
  assert.match(r.stdout, /#31 hors du lot : partage avec une PR du lot des commits absents de develop : lot suivant/);
  assert.match(r.stdout, /LOT #33 ouvert : .*PR 30 32,/);
  assert.equal(d.developDistant("docs/a.md"), "a", "la PR 30 est entrée entière");
  assert.deepEqual(verrousVivants(d, 31), []);

  const { d: e, shas: f } = monter(trois);
  // Le seul appel de `sans_commit_du_lot` : la PR et le sommet du lot, encore celui de develop.
  surveillerGit(e, `merge-base --all ${f[30]} ${e.git("rev-parse", "origin/develop")}`);
  const s = await lancerEnGroupe(e, [LOT, 30, 31, 32]);
  gitNormal(e);
  assert.equal(s.status, 5, sortie(s));
  assert.match(dernier(s), /commits communs de #30 et du lot illisibles sur cette machine/);
  assert.doesNotMatch(sortie(s), /hors du lot|classique/);
  for (const n of [30, 31, 32]) assert.deepEqual(verrousVivants(e, n), []);
  assert.deepEqual(lots(e), []);
  propre(e);
});

test("un hook git qui change le contenu d'une PR à sa fusion dans le lot : première de la file, elle passe seule ; suivante, elle attend le lot suivant", async () => {
  const reformate = "[ -f .git/MERGE_HEAD ] && [ -f docs/b.md ] || exit 0\necho reformaté >> docs/b.md\ngit add docs/b.md";
  const b = { ...trois[1], fichiers: { ...trois[1].fichiers, ...adr(2) } };
  const { d } = monter([{ ...trois[0], fichiers: adr(1) }, b, trois[2]]);
  poserHook(d, "pre-commit", reformate);
  const r = await lancerEnGroupe(d, [LOT, 30, 31, 32]);
  assert.equal(r.status, 0, sortie(r));
  assert.match(r.stdout, /#31 hors du lot : un hook git a changé son contenu à la fusion/);
  assert.match(r.stdout, /LOT #33 ouvert : .*PR 30 32,/);

  const { d: e } = monter([b, trois[2]]);
  avancerDevelop(e, "autre", adr(9));
  poserHook(e, "pre-commit", reformate);
  const s = await lancerEnGroupe(e, [LOT, 31, 32]);
  assert.equal(s.status, 7, sortie(s));
  assert.match(dernier(s), /#31 n'entre pas dans un lot \(un hook git a changé son contenu à la fusion\) : classique #31/);
  assert.equal(e.git("status", "--porcelain"), "");
});

test("un hook git qui change le contenu du commit d'index ou de la mise à jour avec develop : aucun push, la raison écrite, sortie 3", async () => {
  const { d } = monter([{ ...trois[0], fichiers: { "docs/a.md": "a\n", "docs/adr/ADR_1.md": "1\n" } }, trois[1]]);
  poserHook(d, "pre-commit", "[ ! -f .git/MERGE_HEAD ] || exit 0\necho reformaté >> docs/a.md\ngit add docs/a.md");
  const pousses = surveillerGit(d);
  const r = await lancerEnGroupe(d, [LOT, 30, 31]);
  gitNormal(d);
  assert.equal(r.status, 3, sortie(r));
  assert.match(dernier(r), /un hook git, ou la commande d'un index .*, a changé le contenu d'un commit du lot \([0-9a-f]{7}\) : rien n'est poussé/);
  assert.deepEqual(pousses().filter((l) => /^push /.test(l)), []);
  assert.deepEqual(lots(d), []);
  for (const n of [30, 31]) assert.deepEqual(verrousVivants(d, n), []);
  propre(d);

  const { d: e } = await lotOuvert();
  avancerDevelop(e, "autre", { "docs/z.md": "z\n" });
  poserHook(e, "pre-merge-commit", "echo reformaté >> docs/z.md\ngit add docs/z.md");
  const poussesDuLot = surveillerGit(e);
  const s = await reprendre(e);
  gitNormal(e);
  assert.equal(s.status, 3, sortie(s));
  assert.match(dernier(s), /un hook git, ou la commande d'un index .*, a changé le contenu d'un commit du lot \([0-9a-f]{7}\) à la mise à jour avec develop : rien n'est poussé/);
  assert.deepEqual(poussesDuLot().filter((l) => /^push /.test(l)), []);
  assert.equal(pull(e, 33).state, "closed");
  assert.match(pull(e, 33).commentaires.at(-1), /un hook git, ou la commande d'un index .*, a changé le contenu/);
  assert.deepEqual(fusions(e), []);
});

test("la commande d'un index qui écrit aussi un index sans `commande` : aucun push, la raison le nomme, sortie 3", async () => {
  const { d } = monter([{ ...trois[0], fichiers: adr(1) }, trois[1]], CONTRAT, {}, (d) => {
    sansCommande(d);
    d.ecrire("scripts/docs/adr-index.mjs", `${d.lire("scripts/docs/adr-index.mjs")}\nawait import("node:fs").then((fs) => fs.writeFileSync("docs/registre.md", "récrit\\n"));\n`);
  });
  const r = await lancerEnGroupe(d, [LOT, 30, 31]);
  assert.equal(r.status, 3, sortie(r));
  assert.match(dernier(r), /ou la commande d'un index qui écrit aussi un index déclaré sans « commande », a changé le contenu d'un commit du lot/);
  assert.deepEqual(lots(d), []);
  propre(d);
});

test("un index sans `commande` en conflit : à la construction, la PR attend le lot suivant ; à la mise à jour avec develop, le lot est dissous comme sur un conflit", async () => {
  const registre = (p, texte) => ({ ...p, fichiers: { ...p.fichiers, "docs/registre.md": texte } });
  const { d } = monter([registre(trois[0], "a\n"), registre(trois[1], "b\n"), trois[2]], CONTRAT, {}, sansCommande);
  const r = await lancerEnGroupe(d, [LOT, 30, 31, 32]);
  assert.equal(r.status, 0, sortie(r));
  assert.match(r.stdout, /#31 hors du lot : conflit avec une PR du lot \(docs\/registre\.md ?\) : lot suivant/);
  assert.match(r.stdout, /LOT #33 ouvert : .*PR 30 32,/);
  assert.equal(d.developDistant("docs/registre.md"), "a");

  const { d: e } = await lotOuvert([registre(trois[0], "a\n"), trois[1]], { prealable: sansCommande });
  avancerDevelop(e, "autre", { "docs/registre.md": "autre\n" });
  const s = await reprendre(e);
  assert.equal(s.status, 5, sortie(s));
  assert.match(dernier(s), /le lot est en conflit avec develop/);
  assert.equal(pull(e, 32).state, "closed");
  assert.deepEqual(fusions(e), []);
  assert.equal(e.developDistant("docs/registre.md"), "autre");
});

test("un lot sain n'est jamais fermé par le contrôle de ses commits, forme par forme : repris et fusionné", async () => {
  const clone = (d, nom, ...options) => {
    const cwd = join(d.racine, nom);
    execFileSync("git", ["clone", "-q", ...options, `file://${d.origine}`, cwd], { env: d.env });
    return { cwd };
  };
  const develop = (k, fichiers) => (d) => avancerDevelop(d, `autre${k}`, fichiers);
  // Une reprise qui met le lot à jour avec develop, puis s'arrête à l'instant de la veille, la CI du nouveau sommet en cours.
  const uneMiseAJour = async (d, k, fichiers) => {
    avancerDevelop(d, `autre${k}`, fichiers);
    d.github({ checks: { [distante(d, lots(d)[0].head)]: { qualite: "SUCCESS" }, "*": { qualite: "IN_PROGRESS" } } });
    d.oublierLesPauses();
    d.aLaPause(1, `echo ${k * 100000} > "${join(d.racine, "decalage")}"`);
    const u = await reprendre(d, { env: { BOUCLE_RENDRE_LA_MAIN: String(d.heure() + 3000) } });
    assert.equal(u.status, 9, `mise à jour ${k} : ${sortie(u)}`);
    assert.match(u.stdout, /mise à jour du lot poussée/);
    d.aLaPause(0);
    d.github({ checks: verte });
  };
  const index = [{ ...trois[0], fichiers: adr(1) }, { ...trois[1], fichiers: adr(2) }, { ...trois[2], fichiers: adr(3) }];
  const rien = () => {};
  const formes = {
    "première PR en avance rapide": [trois, {}, rien],
    // Seul le commit d'index passe par `pre-commit` : les fusions sans conflit jouent `pre-merge-commit`.
    "index reformaté par un hook": [
      index.map((p, k) => (k ? { ...p, fichiers: { [`docs/adr/ADR_${k + 1}.md`]: "x\n" } } : p)),
      { avantLot: (d) => poserHook(d, "pre-commit", "echo reformaté >> docs/adr/README.md\ngit add docs/adr/README.md") },
      (d) => {
        d.git("fetch", "-q", "origin");
        assert.match(d.git("show", `origin/${lots(d)[0].head}:docs/adr/README.md`), /reformaté$/, "le hook a reformaté l'index du lot");
      },
    ],
    "première PR par fusion": [trois, { avantLot: develop(1, { "docs/y.md": "y\n" }) }, rien],
    "conflit d'index": [index, { avantLot: develop(1, adr(9)) }, rien],
    "une mise à jour avec develop": [trois, {}, (d) => uneMiseAJour(d, 1, { "docs/y.md": "y\n" })],
    "deux mises à jour avec develop, index compris": [index, {}, async (d) => {
      await uneMiseAJour(d, 1, adr(8));
      await uneMiseAJour(d, 2, { "docs/adr/ADR_9.md": "9\n" });
    }],
    "develop avancé pendant l'arrêt": [trois, {}, develop(1, { "docs/y.md": "y\n" })],
    "mise à jour poussée dont le sommet n'est pas écrit": [trois, {}, mettreAJourSansLEcrire],
    "PR qui a déjà fusionné develop": [trois, {
      avantLot: (d) => {
        develop(1, { "docs/y.md": "y\n" })(d);
        for (const [n, tete] of [[30, "feat/a"], [31, "feat/b"]]) {
          d.git("switch", "-q", "--detach", `origin/${tete}`);
          d.git("merge", "-q", "--no-edit", "origin/develop");
          d.git("push", "-q", "origin", `HEAD:refs/heads/${tete}`);
          pousserEtat(d, n, { commentaires: valide(d.git("rev-parse", "HEAD")) });
        }
        d.git("switch", "-q", "--detach", "origin/develop");
      },
    }, rien],
    "fichier renommé par une PR et changé par develop": [
      [{ ...trois[0], fichiers: { "docs/long.md": null, "docs/renomme.md": "1\n2\n3\n4\n5\n6\n7\n8\n" } }, trois[1]],
      { prealable: (d) => d.ecrire("docs/long.md", "1\n2\n3\n4\n5\n6\n7\n8\n"), avantLot: develop(1, { "docs/long.md": "un\n2\n3\n4\n5\n6\n7\n8\n" }) },
      rien,
    ],
    "clone superficiel": [index, { avantLot: (d) => (develop(1, adr(8))(d), develop(2, adr(9))(d)) }, (d) => clone(d, "court", "--depth", "1", "--no-single-branch")],
    "clone --single-branch": [trois, {}, (d) => clone(d, "seul", "--single-branch", "--branch", "develop")],
    "clone superficiel et --single-branch": [trois, { avantLot: develop(1, { "docs/y.md": "y\n" }) }, (d) => clone(d, "seul", "--depth", "1", "--branch", "develop")],
    "PR empilée ouverte pendant l'attente": [trois, {}, (d) => {
      d.branche("feat/pile", "origin/feat/a", { "docs/pile.md": "p\n" });
      d.git("switch", "-q", "--detach", "origin/develop");
      d.github({ pulls: [...d.etat().pulls, { number: 40, title: "docs(pile): p", head: "feat/pile", base: "feat/a", labels: [], commentaires: [] }] });
    }],
  };
  await parForme(formes, async (forme, [prs, options, pendant]) => {
    const { d } = await lotOuvert(prs, options);
    await reprisEtFusionne(d, forme, await pendant(d));
  });
});

// ── Pas exactement une base commune avec develop : la liste des fichiers de la PR pourrait en taire ───────────────
const PLUSIEURS = "plusieurs bases communes avec develop : fusionner develop dans la branche, puis redemander la relecture";
const relue = (sha) => [
  ecrireDistribution({ tour: 1, sommet: sha, sessions: ["session_rel1"], exiges: 1 }),
  `${ecrireVerdict({ sommet: sha, tour: 1, verdict: "validé", bloquants: 0, session: "session_rel1", securite: "lancée" })}\n\n- constats`,
];
const HORS_LIGNE = "la base commune avec develop n'est pas sur sa ligne principale : fusionner develop dans la branche, puis redemander la relecture";
// La PR 30 annule son changement de `scripts/agent/x.mjs` ; `recevoir()` donne à develop son premier commit. Avec
// `brancheAuCommitRecu`, elle n'a jamais fusionné develop : une seule base commune, hors de sa ligne principale.
const annulerUnSensible = (d, branche = brancheQuiAnnule) => {
  const j = branche(d, "feat/a", "scripts/agent/x.mjs");
  pousserEtat(d, 30, { commentaires: relue(j.sha) });
  return j;
};

test("à la construction : une PR sans une seule base commune avec develop, sur sa ligne principale, passe seule si elle est première, attend sinon, et les autres entrent", async () => {
  const formes = {
    "deux bases": [(d) => annulerUnSensible(d).recevoir(), PLUSIEURS],
    "base hors de la ligne principale": [(d) => annulerUnSensible(d, brancheAuCommitRecu).recevoir(), HORS_LIGNE],
    "aucune base": [(d) => pousserEtat(d, 30, { commentaires: relue(brancheOrpheline(d, "feat/a")) }), "aucune base commune avec develop"],
  };
  await parForme(formes, async (forme, [poser, motif]) => {
    for (const ordre of [[30, 31, 32], [31, 30, 32]]) {
      const { d } = monter(trois);
      poser(d);
      const r = await lancerEnGroupe(d, [LOT, ...ordre]);
      if (ordre[0] === 30) {
        assert.equal(r.status, 7, `${forme} : ${sortie(r)}`);
        assert.ok(dernier(r).includes(`#30 n'entre pas dans un lot (${motif}`), dernier(r));
        assert.match(dernier(r), /: classique #30$/);
        assert.deepEqual(lots(d), []);
      } else {
        assert.equal(r.status, 0, `${forme} : ${sortie(r)}`);
        assert.ok(r.stdout.includes(`#30 hors du lot : ${motif}`), r.stdout);
        assert.match(r.stdout, /LOT #33 ouvert : .*PR 31 32,/);
        if (forme !== "aucune base") assert.equal(d.developDistant("scripts/agent/x.mjs"), "neuf", "le fichier sensible n'a pas changé");
      }
      assert.ok(!pull(d, 30).merged_at);
      assert.deepEqual(verrousVivants(d, 30), []);
      propre(d);
    }
  });
});

test("à la construction : git en panne au contrôle des bases communes d'une suivante : sortie 5, verrous terminés, aucune PR jugée", async () => {
  const { d, shas } = monter(trois);
  surveillerGit(d, `merge-base --all ${shas[31]} origin/develop`);
  const r = await lancerEnGroupe(d, [LOT, 30, 31, 32]);
  gitNormal(d);
  assert.equal(r.status, 5, sortie(r));
  assert.match(dernier(r), /bases communes de #31 avec develop illisibles sur cette machine \(git en échec\)/);
  assert.doesNotMatch(sortie(r), /hors du lot|classique/);
  for (const n of [30, 31, 32]) assert.deepEqual(verrousVivants(d, n), []);
  assert.deepEqual(lots(d), []);
  propre(d);
});

// Un lot ouvert qui attend sa CI à la reprise : `corps` (sh) se joue à sa première pause.
const pendantSaCi = (d, corps) => {
  d.github({ checks: { "*": { qualite: ["IN_PROGRESS", "IN_PROGRESS", "SUCCESS"] } }, lectures: {} });
  d.oublierLesPauses();
  d.aLaPause(1, corps);
};

test("un lot ouvert, puis develop reçoit le premier commit d'une de ses PR, qui a déjà fusionné develop ou non : lot fermé à la reprise comme après la CI, sortie 5, rien n'entre", async () => {
  const moments = {
    "à la reprise": [(d, j) => j.recevoir(), (motif) => `#30 n'est pas éligible à la reprise du lot (sortie 4 : ${motif}`],
    "après la CI": [
      (d, j) => pendantSaCi(d, `${VRAI_GIT} --git-dir "${d.origine}" update-ref refs/heads/develop ${j.recevoir("ailleurs")}`),
      (motif) => `#30 n'est plus éligible juste avant la fusion du lot (sortie 4 : ${motif}`,
    ],
  };
  const formes = {};
  for (const [moment, [recevoir, ligne]] of Object.entries(moments)) {
    formes[`deux bases, ${moment}`] = [brancheQuiAnnule, recevoir, ligne(PLUSIEURS)];
    formes[`base hors de la ligne principale, ${moment}`] = [brancheAuCommitRecu, recevoir, ligne(HORS_LIGNE)];
  }
  await parForme(formes, async (forme, [branche, recevoir, motif]) => {
    let j;
    const { d } = await lotOuvert(trois, { avantLot: (d) => (j = annulerUnSensible(d, branche)) });
    assert.match(lots(d)[0].body, /\(#30\)/, "la PR est dans le lot");
    recevoir(d, j);
    const r = await reprendre(d);
    assert.equal(r.status, 5, `${forme} : ${sortie(r)}`);
    assert.ok(dernier(r).includes(motif), `${forme} : ${dernier(r)}`);
    assert.equal(pull(d, 33).state, "closed", forme);
    assert.deepEqual(fusions(d), [], forme);
    d.git("fetch", "-q", "origin");
    assert.equal(d.developDistant("scripts/agent/x.mjs"), "neuf", forme);
    propre(d);
  });
});

test("un lot ouvert, git en panne au seul contrôle des bases communes, à la reprise comme après la CI : sortie 5, lot ouvert, puis repris et fusionné", async () => {
  const formes = {
    "à la reprise": [(d, panne) => writeFileSync(panne, ""), /contrôle en panne \(sortie 5 : bases communes avec develop illisibles.*lot #33 laissé ouvert/],
    "après la CI": [(d, panne) => pendantSaCi(d, `: > "${panne}"`), /à l'éligibilité de #30.*\(sortie 5 : bases communes avec develop illisibles.*lot #33 laissé ouvert/],
  };
  await parForme(formes, async (forme, [poser, motif]) => {
    const { d, shas } = await lotOuvert();
    const panne = join(d.racine, "panne");
    d.outil("git", `case "$*" in "merge-base --all ${shas[30]} origin/develop") [ ! -f "${panne}" ] || exit 128 ;; esac\nexec ${VRAI_GIT} "$@"`);
    poser(d, panne);
    const r = await reprendre(d);
    gitNormal(d);
    d.aLaPause(0);
    assert.equal(r.status, 5, `${forme} : ${sortie(r)}`);
    assert.match(dernier(r), motif, forme);
    ouvert(d, 33);
    propre(d);
    await reprisEtFusionne(d, forme);
  });
});

test("à la construction sur un clone superficiel : l'histoire est complétée avant le choix, la PR à deux bases communes refusée, une PR saine prise", async () => {
  const { d } = monter(trois);
  annulerUnSensible(d).recevoir();
  const cwd = join(d.racine, "court");
  execFileSync("git", ["clone", "-q", "--depth", "1", "--no-single-branch", `file://${d.origine}`, cwd], { env: d.env });
  const r = await lancerEnGroupe(d, [LOT, 31, 30, 32], { cwd });
  assert.equal(r.status, 0, sortie(r));
  assert.ok(r.stdout.includes(`#30 hors du lot : ${PLUSIEURS}`), r.stdout);
  assert.match(r.stdout, /LOT #33 ouvert : .*PR 31 32,/);
  assert.equal(execFileSync("git", ["rev-parse", "--is-shallow-repository"], { cwd, env: d.env, encoding: "utf8" }).trim(), "false");
});

test("à la construction : aucun commit commun entre une PR et le lot ; un objet manquant, que git rend de même selon sa version, est une panne (sortie 5) ; sinon la PR attend le lot suivant", async () => {
  const formes = { "objet manquant": "exit 128", "objets présents": ":" };
  await parForme(formes, async (forme, suite) => {
    const { d, shas } = monter(trois);
    // Le seul appel de `sans_commit_du_lot` pour la PR 30 : elle et le sommet du lot, encore celui de develop.
    const paire = `${shas[30]} ${d.git("rev-parse", "origin/develop")}`;
    d.outil("git", `case "$*" in "merge-base --all ${paire}") exit 1 ;; "rev-list --count ${paire}") ${suite} ;; esac\nexec ${VRAI_GIT} "$@"`);
    const r = await lancerEnGroupe(d, [LOT, 30, 31, 32]);
    gitNormal(d);
    if (suite !== ":") {
      assert.equal(r.status, 5, `${forme} : ${sortie(r)}`);
      assert.match(dernier(r), /commits communs de #30 et du lot illisibles sur cette machine \(git en échec\)/);
      assert.deepEqual(lots(d), []);
    } else {
      assert.equal(r.status, 7, `${forme} : ${sortie(r)}`);
      assert.match(sortie(r), /#30 .*partage avec une PR du lot des commits absents de develop/);
    }
    for (const n of [30, 31, 32]) assert.deepEqual(verrousVivants(d, n), []);
    propre(d);
  });
});
