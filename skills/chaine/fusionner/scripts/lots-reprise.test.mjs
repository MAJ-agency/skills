// Banc des lots du capitaine, arrêt et reprise (skill fusionner, « Lots ») : attente, reprise, verrous et abandon.
// L'attente sans borne d'un lot et sa reprise après un arrêt : l'horloge est simulée (`poserHorloge`), chaque faux `sleep`
// l'avance ; `laisserOuvert` donne un lot en attente, que la reprise relit sur le faux GitHub.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { existsSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  LOT, CONTRAT, dernier, fusions, sortie, surLEtat, monter, trois, lot, pull, suspectes, lancerEnGroupe, reprendre,
  verrousVivants, distante, lots, ouvert, propre, verte, enCours, pousserEtat,
} from "./lots-jouet.mjs";
const { script: scriptDe } = await import(
  existsSync(new URL("./depot-jouet.mjs", import.meta.url)) ? "./depot-jouet.mjs" : "../../sujet/scripts/depot-jouet.mjs"
);

// ── Un lot survit à l'arrêt du capitaine ────────────────────────────────────────────────────────────────────────
// Les deux signaux arrivent pendant la même pause : bash sert l'un ou l'autre en premier (143 ou 130).
const SIGNAUX = "trap '' TERM INT; kill -TERM 0; kill -INT 0";
// Un lot #32 (PR 30 et 31) laissé ouvert : l'instant de la veille est déjà atteint, sa CI est en cours.
function laisserOuvert(prs = trois.slice(0, 2), contrat = CONTRAT, ci = verte) {
  const j = monter(prs, contrat);
  const { d } = j;
  d.github({ checks: enCours });
  d.env.BOUCLE_RENDRE_LA_MAIN = "1";
  const r = lot(d, ...prs.map((p) => p.n));
  assert.equal(r.status, 9, sortie(r));
  delete d.env.BOUCLE_RENDRE_LA_MAIN;
  d.github({ checks: ci });
  return j;
}
const cloneNeuf = (d) => {
  const neuf = join(d.racine, "neuf");
  execFileSync("git", ["clone", "-q", d.origine, neuf], { env: d.env });
  return neuf;
};
// Deux heures après l'arrêt : les verrous du capitaine arrêté sont morts.
const PLUS_TARD = { PASSAGE_HORLOGE_BANC: String(Date.UTC(2026, 10, 17, 14, 0, 0) / 1000) };
const deuxHeuresApres = (d) => d.github({ maintenant: "2026-11-17T14:00:00Z" });

test("TERM puis INT pendant l'attente : la PR du lot et sa branche restent ouvertes, les verrous vivants, le worktree propre ; repris sur un clone neuf, le même lot est fusionné, une seule PR de lot", async () => {
  const { d } = monter(trois.slice(0, 2));
  d.github({ checks: enCours });
  d.aLaPause(3, SIGNAUX);
  const r = await lancerEnGroupe(d, [LOT, 30, 31]);
  assert.ok([130, 143].includes(r.status), sortie(r));
  assert.match(r.stdout, /signal reçu : LOT #32 laissé ouvert/);
  ouvert(d);
  for (const n of [30, 31]) assert.equal(verrousVivants(d, n).length, 1, `verrou de #${n}`);
  propre(d);
  d.aLaPause(0);
  d.github({ checks: verte });
  const s = await reprendre(d, { cwd: cloneNeuf(d) });
  assert.equal(s.status, 0, sortie(s));
  assert.match(s.stdout, /LOT #32 repris : lot\/\d{8}-\d{4}-30, PR 30 31/);
  assert.deepEqual(fusions(d).map((e) => e.route), ["pulls/32/merge"]);
  assert.equal(lots(d).length, 1);
  for (const n of [30, 31]) {
    assert.ok(pull(d, n).merged_at);
    assert.deepEqual(verrousVivants(d, n), [], `verrous de #${n} terminés, ceux d'avant l'arrêt compris`);
  }
});

test("TERM avant l'ouverture de la PR du lot : verrous terminés, aucune branche laissée ; PR créée dont le numéro n'a pas été lu : retrouvée par sa branche, laissée ouverte", async () => {
  const moments = {
    "pendant la construction": (d) => d.outil("pnpm", `cat > /dev/null\n${SIGNAUX}`),
    "la branche poussée, avant la PR": (d) => d.outil("gh", `case "$*" in *"-X POST"*"/pulls "*) ${SIGNAUX}; exit 1 ;; esac\nexec node ${JSON.stringify(scriptDe("sujet", "faux-gh.mjs"))} "$@"`),
  };
  for (const [moment, poser] of Object.entries(moments)) {
    const { d } = monter(trois.slice(0, 2));
    poser(d);
    const r = await lancerEnGroupe(d, [LOT, 30, 31]);
    assert.ok([130, 143].includes(r.status), `${moment} : ${sortie(r)}`);
    assert.deepEqual(lots(d), [], moment);
    assert.equal(distante(d, "lot/"), "", `${moment} : aucune branche de lot`);
    for (const n of [30, 31]) assert.deepEqual(verrousVivants(d, n), [], `${moment} : verrou de #${n}`);
    propre(d);
  }
  const { d } = monter(trois.slice(0, 2));
  const vrai = `node ${JSON.stringify(scriptDe("sujet", "faux-gh.mjs"))} "$@"`;
  d.outil("gh", `case "$*" in *"-X POST"*"/pulls "*) trap '' TERM INT; ${vrai} >/dev/null; kill -TERM 0; exit 1 ;; esac\nexec ${vrai}`);
  const r = await lancerEnGroupe(d, [LOT, 30, 31]);
  assert.ok([130, 143].includes(r.status), sortie(r));
  ouvert(d);
  for (const n of [30, 31]) assert.equal(verrousVivants(d, n).length, 1);
});

test("TERM juste après la fusion du lot : le journal dit le lot fusionné, jamais laissé ouvert ; les verrous sont terminés", async () => {
  const { d } = monter(trois.slice(0, 2));
  d.outil("gh", `case "$*" in *"-X DELETE"*"/issues/30/labels/"*) ${SIGNAUX}; exit 1 ;; esac\nexec node ${JSON.stringify(scriptDe("sujet", "faux-gh.mjs"))} "$@"`);
  const r = await lancerEnGroupe(d, [LOT, 30, 31]);
  assert.ok([130, 143].includes(r.status), sortie(r));
  assert.match(r.stdout, /signal reçu : LOT #32 déjà fusionné/);
  assert.doesNotMatch(r.stdout, /laissé ouvert/);
  assert.equal(fusions(d).length, 1);
  for (const n of [30, 31]) assert.deepEqual(verrousVivants(d, n), []);
});

test("l'instant de la veille atteint : la pause ne le dépasse pas, sortie 9, lot ouvert ; une reprise après une heure lit toutes les 5 min", async () => {
  const { d } = monter(trois.slice(0, 2));
  d.github({ checks: enCours });
  d.env.BOUCLE_RENDRE_LA_MAIN = String(d.heure() + 100000);
  // À la première pause, il reste quelques secondes : l'instant se rapproche par l'horloge.
  d.aLaPause(1, `echo $(( ${d.env.BOUCLE_RENDRE_LA_MAIN} - $(/bin/date +%s) - 12 )) > "${join(d.racine, "decalage")}"`);
  const r = lot(d, 30, 31);
  assert.equal(r.status, 9, sortie(r));
  assert.match(dernier(r), /^\[lot\] LOT #32 EN ATTENTE : reprise au prochain lancement$/);
  assert.equal(d.pauses().length, 2);
  assert.ok(d.pauses()[1] > 0 && d.pauses()[1] <= 12, `pause raccourcie : ${d.pauses()}`);
  ouvert(d);
  for (const n of [30, 31]) assert.equal(verrousVivants(d, n).length, 1);
  propre(d);
  // Plus d'une heure après le commit du lot : la reprise ne revient pas à 30 secondes.
  delete d.env.BOUCLE_RENDRE_LA_MAIN;
  d.aLaPause(0);
  d.oublierLesPauses();
  const branche = distante(d, pull(d, 32).head);
  d.github({ checks: { "*": { qualite: ["IN_PROGRESS", "IN_PROGRESS", "SUCCESS"] } }, lectures: { [branche]: 0 } });
  const s = await reprendre(d);
  assert.equal(s.status, 0, sortie(s));
  assert.deepEqual(d.pauses(), [300]);
});

test("les attentes du début rendent aussi la main : aucun contrôle encore apparu à l'instant de la veille, sortie 9", () => {
  const { d } = monter(trois.slice(0, 2));
  d.github({ checks: {} });
  d.env.BOUCLE_RENDRE_LA_MAIN = String(d.heure() + 40);
  const r = lot(d, 30, 31);
  assert.equal(r.status, 9, sortie(r));
  ouvert(d);
});

test("develop a bougé et l'instant de la veille est passé : sortie 9 avant la mise à jour, aucun push ; repris, le lot est mis à jour et fusionné", async () => {
  const { d } = monter(trois.slice(0, 2));
  const autre = d.branche("autre", "origin/develop", { "docs/z.md": "z\n" });
  d.git("switch", "-q", "--detach", "origin/develop");
  d.github({ checks: { "*": { qualite: ["IN_PROGRESS", "IN_PROGRESS", "SUCCESS"] } }, pendantCi: [{ lectures: 2, branche: "develop", vers: autre }] });
  d.env.BOUCLE_RENDRE_LA_MAIN = String(d.heure() + 100000);
  d.aLaPause(1, `echo $(( ${d.env.BOUCLE_RENDRE_LA_MAIN} - $(/bin/date +%s) + 1 )) > "${join(d.racine, "decalage")}"`);
  const r = lot(d, 30, 31);
  assert.equal(r.status, 9, sortie(r));
  assert.match(r.stdout, /verdicts relus juste avant la fusion/, "la CI était verte");
  assert.doesNotMatch(r.stdout, /mise à jour du lot/);
  ouvert(d);
  assert.match(pull(d, 32).body, new RegExp(`Sommet du lot : \`${distante(d, pull(d, 32).head)}\``), "la branche du lot n'a pas bougé");
  delete d.env.BOUCLE_RENDRE_LA_MAIN;
  d.aLaPause(0);
  const s = await reprendre(d);
  assert.equal(s.status, 0, sortie(s));
  assert.equal(d.developDistant("docs/z.md"), "z");
  assert.equal(fusions(d).length, 1);
});

test("reprise d'un lot rouge pendant l'arrêt : sortie 8 et dichotomie ; aucun lot à reprendre : sortie 7, sans ligne `classique`", async () => {
  const { d } = laisserOuvert(trois, CONTRAT, { "*": { qualite: "FAILURE" } });
  const r = await reprendre(d);
  assert.equal(r.status, 8, sortie(r));
  assert.match(r.stdout, /LOT ROUGE #33 \(30 31 32\)/);
  assert.equal(pull(d, 33).state, "closed");
  assert.equal(suspectes(d), "taille 1\n30 31 32\n");
  for (const n of [30, 31, 32]) assert.deepEqual(verrousVivants(d, n), []);
  const s = await reprendre(d);
  assert.equal(s.status, 7, sortie(s));
  assert.doesNotMatch(sortie(s), /classique/);
});

test("un lot de suspectes repris vert : `lot-suspects` divisé comme sans arrêt ; sur une machine neuve, un lot ordinaire", async () => {
  const quatre = [...trois, { n: 33, tete: "feat/e", fichiers: { "docs/e.md": "e\n" } }];
  for (const machineNeuve of [false, true]) {
    const { d } = monter(quatre, { ...CONTRAT, lots: { taille: 4 } });
    writeFileSync(join(d.travail, ".git", "lot-suspects"), "taille 2\n30 31 32 33\n");
    d.github({ checks: enCours });
    d.env.BOUCLE_RENDRE_LA_MAIN = "1";
    assert.equal(lot(d, 30, 31, 32, 33).status, 9);
    delete d.env.BOUCLE_RENDRE_LA_MAIN;
    d.github({ checks: verte });
    if (machineNeuve) rmSync(join(d.travail, ".git", "lot-suspects"));
    const r = await reprendre(d);
    assert.equal(r.status, 0, sortie(r));
    assert.match(r.stdout, /PR 30 31$/m);
    if (machineNeuve) assert.ok(!existsSync(join(d.travail, ".git", "lot-suspects")), "aucune suspecte notée");
    else assert.equal(suspectes(d), "taille 1\n32 33\n");
  }
});

test("une PR changée pendant l'arrêt : lot fermé, sortie 5, rien n'entre, verrous terminés", async () => {
  const changements = {
    "label fusion-bloquée": (d) => pousserEtat(d, 31, { labels: ["à-fusionner", "fusion-bloquée"] }),
    "sommet changé": (d) => {
      d.branche("feat/b", "origin/feat/b", { "docs/b.md": "b2\n" });
      d.git("switch", "-q", "--detach", "origin/develop");
    },
  };
  for (const [raison, changer] of Object.entries(changements)) {
    const { d } = laisserOuvert();
    changer(d);
    const r = await reprendre(d);
    assert.equal(r.status, 5, sortie(r));
    assert.ok(dernier(r).includes(`#31 a changé pendant l'arrêt du capitaine (${raison})`), dernier(r));
    assert.equal(pull(d, 32).state, "closed");
    assert.deepEqual(fusions(d), []);
    for (const n of [30, 31]) assert.deepEqual(verrousVivants(d, n), []);
  }
});
test("lot d'un autre capitaine : vivant, ni repris ni fermé ; ses verrous morts, repris ; relevé, il revient et trouve le verrou du successeur : rien n'est fermé", async () => {
  const { d } = laisserOuvert();
  const autre = { CAPITAINE_ID: "successeur" };
  const avant = d.journal().length;
  const r = await reprendre(d, { env: autre });
  assert.equal(r.status, 7, sortie(r));
  assert.match(r.stdout, /LOT #32 tenu par un autre capitaine \(#30, capitaine capitaine-banc\) : ni repris ni fermé/);
  assert.equal(d.journal().length, avant, "rien d'écrit sur GitHub");
  ouvert(d);
  // Deux heures plus tard, le successeur le reprend, puis s'arrête à son tour.
  deuxHeuresApres(d);
  d.github({ checks: enCours });
  const s = await reprendre(d, { cwd: cloneNeuf(d), env: { ...autre, ...PLUS_TARD, BOUCLE_RENDRE_LA_MAIN: "1" } });
  assert.equal(s.status, 9, sortie(s));
  assert.match(pull(d, 32).body, /^<!-- lot-capitaine successeur -->\n/);
  // Le capitaine relevé revient, même si la marque le nomme encore (corps d'avant la reprise).
  d.github({ checks: verte });
  for (const body of [pull(d, 32).body, pull(d, 32).body.replace("successeur", "capitaine-banc")]) {
    pousserEtat(d, 32, { body });
    const t = await reprendre(d, { env: PLUS_TARD });
    assert.equal(t.status, 7, sortie(t));
    ouvert(d);
    for (const n of [30, 31]) assert.ok(verrousVivants(d, n).length > 0 && verrousVivants(d, n).every((c) => c.includes("capitaine:passage successeur")), `seul le successeur tient #${n}`);
  }
  pousserEtat(d, 32, { body: pull(d, 32).body.replace("lot-capitaine capitaine-banc", "lot-capitaine successeur") });
  const u = await reprendre(d, { env: { ...autre, ...PLUS_TARD } });
  assert.equal(u.status, 0, sortie(u));
  assert.equal(lots(d).length, 1);
});

test("deux capitaines tentent la même reprise à la même seconde : un seul la mène, le lot reste ouvert", async () => {
  const { d } = laisserOuvert();
  deuxHeuresApres(d);
  const epoch = PLUS_TARD.PASSAGE_HORLOGE_BANC;
  d.github({ concurrent: { body: `Passage.\n<!-- capitaine:passage rival ${epoch} -->`, created_at: "2026-11-17T14:00:00Z" } });
  const r = await reprendre(d, { cwd: cloneNeuf(d), env: { ...PLUS_TARD, CAPITAINE_ID: "successeur" } });
  assert.equal(r.status, 7, sortie(r));
  ouvert(d);
  for (const n of [30, 31]) assert.ok(!verrousVivants(d, n).some((c) => c.includes("passage successeur")), "ses verrous sont lâchés");
  const s = await reprendre(d, { env: { ...PLUS_TARD, CAPITAINE_ID: "rival" } });
  assert.equal(s.status, 0, sortie(s));
  assert.equal(fusions(d).length, 1);
});

test("marque écrite par un compte extérieur, tête d'une fourche, ou PR `lot/…` sans marque : ignorées", async () => {
  const { d } = laisserOuvert();
  const { body } = pull(d, 32);
  for (const plus of [{ association: "CONTRIBUTOR" }, { fourche: "ailleurs/jouet" }, { body: "sans marque" }, { body: `x\n${body}` }]) {
    pousserEtat(d, 32, { association: undefined, fourche: undefined, body, ...plus });
    const r = await reprendre(d);
    assert.equal(r.status, 7, `${JSON.stringify(plus).slice(0, 60)} ${sortie(r)}`);
    ouvert(d);
  }
});

test("une liste de lot mal formée : lot fermé, sortie 5, verrous terminés", async () => {
  const { d } = laisserOuvert();
  pousserEtat(d, 32, { body: pull(d, 32).body.replace(/^(- .*\(#31\) — `[0-9a-f]{39}).`$/m, "$1") });
  const r = await reprendre(d);
  assert.equal(r.status, 5, sortie(r));
  assert.match(dernier(r), /la liste des PR du lot #32 est mal formée/);
  assert.equal(pull(d, 32).state, "closed");
  for (const n of [30, 31]) assert.deepEqual(verrousVivants(d, n), []);
});

// `origin` ne répond plus aux commandes git qui commencent par `<debut>`, tant que le fichier `coupure` existe : rend la
// commande (sh) qui le pose.
function coupureDOrigin(d, debut) {
  const git = execFileSync("which", ["git"], { encoding: "utf8" }).trim();
  const f = join(d.racine, "coupure");
  d.outil("git", `case "$*" in "${debut}"*) [ ! -f "${f}" ] || exit 128 ;; esac\nexec ${git} "$@"`);
  return `: > "${f}"`;
}
test("GitHub ou origin illisible après l'ouverture de la PR du lot, moment par moment : sortie 5, lot ouvert, verrous vivants, puis repris et fusionné", async () => {
  const panne = (route) => (d) => surLEtat(d, `e.pannes=[{route:'${route}'}]`);
  const moments = {
    "pendant l'attente": [panne("check-runs"), /GitHub illisible pendant l'attente de la CI du lot #32/],
    "au sommet du lot relu": [panne("^pulls/32$"), /GitHub illisible à la relecture du sommet du lot #32/],
    "au second contrôle": [panne("^pulls/31$"), /GitHub illisible à la relecture de #31/],
    "à l'éligibilité": [panne("^issues/30/comments"), /GitHub ou origin illisible à l'éligibilité de #30/],
    "à la fusion": [(d) => surLEtat(d, "e.pulls.find((p)=>p.number===32).refusFusion='gh: Bad Gateway (HTTP 502)'"), /GitHub en panne à la fusion du lot #32/],
    "origin avant la fusion": [
      (d) => {
        const git = execFileSync("which", ["git"], { encoding: "utf8" }).trim();
        // Les `fetch` que joue l'éligibilité passent : elle a son propre moment, juste après.
        d.outil("git", `case "$*" in "fetch -q origin +refs/heads/develop:refs/remotes/origin/develop") if [ -f "${join(d.racine, "coupure")}" ] && ! ps -o args= -p "$PPID" | grep -q eligibilite; then exit 128; fi ;; esac\nexec ${git} "$@"`);
        return `: > "${join(d.racine, "coupure")}"`;
      },
      /origin illisible avant la fusion du lot #32/,
    ],
    "origin à l'éligibilité": [(d) => coupureDOrigin(d, "fetch -q origin develop feat/"), /GitHub ou origin illisible à l'éligibilité de #30/],
  };
  await Promise.all(Object.entries(moments).map(async ([moment, [poser, motif]]) => {
    const { d } = monter(trois.slice(0, 2));
    d.github({ checks: { "*": { qualite: ["IN_PROGRESS", "IN_PROGRESS", "SUCCESS"] } } });
    d.aLaPause(1, poser(d));
    const r = await lancerEnGroupe(d, [LOT, 30, 31]);
    assert.equal(r.status, 5, `${moment} : ${sortie(r)}`);
    assert.match(dernier(r), motif, moment);
    ouvert(d);
    for (const n of [30, 31]) assert.equal(verrousVivants(d, n).length, 1, `${moment} : verrou de #${n}`);
    propre(d);
    rmSync(join(d.racine, "coupure"), { force: true });
    d.aLaPause(0);
    pousserEtat(d, 32, { refusFusion: undefined });
    const s = await reprendre(d);
    assert.equal(s.status, 0, `${moment} : ${sortie(s)}`);
    assert.equal(lots(d).length, 1, moment);
  }));
});

test("GitHub illisible pendant la reprise, moment par moment : lot ouvert, verrous vivants, puis fusionné ; une fusion faite dont la réponse s'est perdue n'est pas refaite", async () => {
  const moments = { "liste des lots": "^pulls\\?state=open&base", "verrou du passage": "^issues/31/comments", "PR du lot relue": "^pulls/32$", "une PR prise": "^pulls/31$" };
  const { d } = laisserOuvert();
  for (const [moment, route] of Object.entries(moments)) {
    d.github({ pannes: [{ route }] });
    const r = await reprendre(d);
    assert.equal(r.status, 5, `${moment} : ${sortie(r)}`);
    ouvert(d);
    for (const n of [30, 31]) assert.ok(verrousVivants(d, n).length > 0, `${moment} : verrou de #${n}`);
    propre(d);
  }
  for (const debut of ["fetch -q origin +refs/heads/develop:", "ls-remote origin refs/heads/lot/", "fetch -q origin +refs/heads/lot/"]) {
    execFileSync("sh", ["-c", coupureDOrigin(d, debut)]);
    const r = await reprendre(d);
    rmSync(join(d.racine, "coupure"));
    rmSync(join(d.racine, "bin", "git"));
    assert.equal(r.status, 5, `${debut} : ${sortie(r)}`);
    assert.match(dernier(r), /origin illisible/, debut);
    ouvert(d);
    for (const n of [30, 31]) assert.equal(verrousVivants(d, n).length, 1, `${debut} : un seul verrou sur #${n}, celui d'avant l'arrêt`);
  }
  const vrai = `node ${JSON.stringify(scriptDe("sujet", "faux-gh.mjs"))} "$@"`;
  d.outil("gh", `case "$*" in *"/merge "*) ${vrai} >/dev/null; echo "gh: Bad Gateway (HTTP 502)" >&2; exit 1 ;; esac\nexec ${vrai}`);
  const r = await reprendre(d);
  assert.equal(r.status, 0, sortie(r));
  assert.match(r.stdout, /LOT FUSIONNÉ #32/);
  assert.equal(fusions(d).length, 1);
});

test("un lot mis à jour avec develop, puis repris : fusionné ; arrêté entre le push et l'écriture du sommet, la mise à jour est recalculée à l'identique, index régénérés exceptés", async () => {
  const deux = [{ n: 30, tete: "feat/a", fichiers: { "docs/adr/ADR_1.md": "a\n" } }, trois[1]];
  for (const coupe of [false, true]) {
    const { d } = laisserOuvert(deux);
    // Deux formes de mise à jour : le conflit d'index résolu dans la fusion, ou l'index régénéré par un commit de plus.
    const index = coupe ? {} : { "docs/adr/README.md": "- ADR_9.md\n" };
    const autre = d.branche("autre", "origin/develop", { "docs/adr/ADR_9.md": "z\n", ...index });
    d.git("push", "-q", "origin", `${autre}:refs/heads/develop`);
    d.git("switch", "-q", "--detach", "origin/develop");
    const vrai = `node ${JSON.stringify(scriptDe("sujet", "faux-gh.mjs"))} "$@"`;
    // Le corps n'est réécrit qu'à la reprise (premier PATCH) ; celui de la mise à jour échoue.
    if (coupe) d.outil("gh", `case "$*" in *"-X PATCH"*"/pulls/32 -f body"*) echo x >> "${join(d.racine, "corps")}"; [ "$(grep -c . "${join(d.racine, "corps")}")" != 2 ] || { echo "gh: HTTP 502" >&2; exit 1; } ;; esac\nexec ${vrai}`);
    const avant = distante(d, pull(d, 32).head);
    let r;
    if (coupe) {
      r = await reprendre(d);
      assert.equal(r.status, 5, sortie(r));
      assert.match(dernier(r), /GitHub refuse la réécriture du corps du lot #32/);
      assert.match(pull(d, 32).body, new RegExp(`Sommet du lot : \`${avant}\``), "le corps porte l'ancien sommet");
    } else {
      // Vert, develop a bougé : mise à jour poussée ; puis sa CI est en cours à l'instant de la veille.
      d.github({ checks: { [avant]: { qualite: "SUCCESS" }, "*": { qualite: "IN_PROGRESS" } } });
      d.env.BOUCLE_RENDRE_LA_MAIN = String(d.heure() + 3000);
      d.aLaPause(1, `echo 100000 > "${join(d.racine, "decalage")}"`);
      r = await reprendre(d);
      assert.equal(r.status, 9, sortie(r));
      delete d.env.BOUCLE_RENDRE_LA_MAIN;
      d.aLaPause(0);
      d.github({ checks: verte });
    }
    assert.match(r.stdout, /mise à jour du lot \(1 sur 2\)/);
    assert.notEqual(distante(d, pull(d, 32).head), avant, "mise à jour poussée");
    ouvert(d);
    if (coupe) {
      // Une panne de cette machine pendant le calcul n'est pas une tête étrangère.
      execFileSync("sh", ["-c", coupureDOrigin(d, 'rev-list --parents')]);
      const panne = await reprendre(d);
      rmSync(join(d.racine, "bin", "git"));
      assert.equal(panne.status, 5, sortie(panne));
      assert.match(dernier(panne), /non recalculée sur cette machine/);
      ouvert(d);
    }
    const s = await reprendre(d);
    assert.equal(s.status, 0, sortie(s));
    assert[coupe ? "match" : "doesNotMatch"](s.stdout, /recalculée à l'identique/);
    assert.equal(d.developDistant("docs/adr/README.md"), "- ADR_1.md\n- ADR_9.md");
    assert.equal(lots(d).length, 1);
  }
});

test("une tête étrangère sur `lot/…` pendant l'arrêt (un commit de plus, ou une fusion de develop dont l'arbre est changé) : lot fermé, rien n'entre", async () => {
  for (const forme of ["commit", "fusion"]) {
    const { d } = laisserOuvert();
    const { head } = pull(d, 32);
    if (forme === "fusion") {
      const autre = d.branche("autre", "origin/develop", { "docs/z.md": "z\n" });
      d.git("push", "-q", "origin", `${autre}:refs/heads/develop`);
    }
    d.git("fetch", "-q", "origin");
    d.git("switch", "-q", "--detach", `origin/${head}`);
    if (forme === "fusion") d.git("merge", "-q", "--no-commit", "--no-ff", "origin/develop");
    d.ecrire("docs/intrus.md", "x\n");
    d.commit("feat: intrus");
    d.git("push", "-q", "origin", `HEAD:refs/heads/${head}`);
    d.git("switch", "-q", "--detach", "origin/develop");
    const r = await reprendre(d);
    assert.equal(r.status, 5, `${forme} : ${sortie(r)}`);
    assert.match(dernier(r), /n'est pas celle que le capitaine a poussée/);
    assert.equal(pull(d, 32).state, "closed");
    assert.deepEqual(fusions(d), []);
    propre(d);
  }
});

test("--abandonner : lot fermé, motif écrit, verrous terminés ; refusé si la boucle tourne, si un autre capitaine tient le lot, ou si la PR n'est pas un lot", async () => {
  const { d } = laisserOuvert();
  const abandonner = (n, motif, env = {}) => lancerEnGroupe(d, [LOT, "--abandonner", n, ...(motif === undefined ? [] : [motif])], { env });
  assert.equal((await abandonner(32)).status, 64, "sans motif");
  assert.equal((await abandonner(30, "x")).status, 64, "pas un lot");
  const verrou = spawn("flock", [join(d.travail, ".git", "boucle.verrou"), "/bin/sh", "-c", "echo pris; exec /bin/sleep 30"], { stdio: ["ignore", "pipe", "ignore"], detached: true });
  await new Promise((pris) => verrou.stdout.once("data", pris));
  const occupee = await abandonner(32, "x");
  process.kill(-verrou.pid, "SIGKILL");
  await new Promise((fini) => verrou.once("close", fini));
  assert.equal(occupee.status, 64, sortie(occupee));
  assert.match(dernier(occupee), /la boucle tourne/);
  const tenu = await abandonner(32, "x", { CAPITAINE_ID: "successeur" });
  assert.equal(tenu.status, 64, sortie(tenu));
  assert.match(dernier(tenu), /tenu par un autre capitaine/);
  ouvert(d);
  const branche = pull(d, 32).head;
  const r = await abandonner(32, "la CI ne conclut pas");
  assert.equal(r.status, 0, sortie(r));
  assert.match(dernier(r), /LOT #32 ABANDONNÉ : la CI ne conclut pas/);
  assert.equal(pull(d, 32).state, "closed");
  assert.equal(distante(d, branche), "");
  assert.match(pull(d, 32).commentaires.at(-1), /abandonné par le capitaine, la CI ne conclut pas/);
  for (const n of [30, 31]) {
    assert.deepEqual(verrousVivants(d, n), []);
    assert.ok(pull(d, n).labels.includes("à-fusionner"));
  }
});

test("boucle.sh : au démarrage, elle garde le verrou d'une PR d'un lot ouvert qui a un témoin, et reprend le lot même sans la clé `lots`", async () => {
  const { d } = laisserOuvert();
  assert.ok(existsSync(join(d.travail, ".git", "capitaine-passages", "30")), "le témoin de l'arrêt");
  d.git("switch", "-q", "--detach", "origin/develop");
  d.ecrire(".claude/chaine.json", JSON.stringify({ ...CONTRAT, lots: undefined }));
  d.commit("chore: sans lots");
  d.git("push", "-q", "origin", "HEAD:develop");
  const avant = d.journal().length;
  const r = await lancerEnGroupe(d, [scriptDe("fusionner", "boucle.sh")]);
  assert.match(r.stdout, /FILE VIDE/, sortie(r));
  assert.match(r.stdout, /\[#30\] passage interrompu : prise dans le lot #32, encore ouvert ; verrou gardé/);
  assert.match(r.stdout, /LOT FUSIONNÉ #32/);
  assert.deepEqual(fusions(d).map((e) => e.route), ["pulls/32/merge"]);
  // La première écriture après le démarrage rafraîchit le verrou d'avant l'arrêt : ni terminé, ni doublé.
  const premiere = d.journal().slice(avant).find((e) => /capitaine:passage/.test(e.champs?.body ?? ""));
  assert.equal(premiere.methode, "PATCH");
  assert.doesNotMatch(premiere.champs.body, /capitaine:fin/);
  assert.ok(!d.journal().slice(avant).some((e) => e.methode === "POST" && /capitaine:passage/.test(e.champs?.body ?? "")), "aucun verrou neuf");
});

test("boucle.sh : l'instant de la veille atteint pendant un lot, la boucle finit en sortie 0 comme à l'échéance, le lot reste ouvert ; une panne met en pause, puis le lot est repris", async () => {
  const { d } = monter(trois.slice(0, 2));
  // Rien que sur le lot : une PR « CI en cours » ne se propose pas.
  d.github({ checks: { "*": { qualite: "SUCCESS" }, "#32": { qualite: "IN_PROGRESS" } } });
  const r = await lancerEnGroupe(d, [scriptDe("fusionner", "boucle.sh")], { env: { BOUCLE_RENDRE_LA_MAIN: "1" } });
  assert.equal(r.status, 0, sortie(r));
  assert.match(r.stdout, /\[lot\] sortie=9/);
  assert.match(r.stdout, /ÉCHÉANCE/);
  assert.doesNotMatch(r.stdout, /FILE VIDE/);
  ouvert(d);
  d.github({ checks: { "*": { qualite: "SUCCESS" }, "#32": { qualite: ["IN_PROGRESS", "IN_PROGRESS", "SUCCESS"] } }, lectures: {} });
  d.oublierLesPauses();
  d.aLaPause(1, surLEtat(d, "e.pannes=[{route:'check-runs'}]"));
  const s = await lancerEnGroupe(d, [scriptDe("fusionner", "boucle.sh")]);
  assert.equal(s.status, 0, sortie(s));
  assert.match(s.stdout, /\[lot\] PAUSE .*lot laissé ouvert, reprise/);
  assert.match(s.stdout, /LOT FUSIONNÉ #32/);
  assert.match(s.stdout, /FILE VIDE/);
  assert.equal(lots(d).length, 1);
});
