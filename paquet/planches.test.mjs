// Banc des planches d'écran (ticket maquette 3) : les ressources et les images au contrôle `ecrans`, `maj-scripts
// image-planche` et `maj-scripts planche-capture`, sur un dépôt jouet, données fictives. Le Playwright du dépôt jouet est
// un faux module qui note ce qu'on lui demande. node --test, sans dépendance.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";
import { crc32 } from "node:zlib";
import { environnementDeBanc } from "../skills/monorepo/socle-monorepo/references/scripts/docs/environnement-de-banc.mjs";

const COMMANDE = join(dirname(fileURLToPath(import.meta.url)), "maj-scripts.mjs");
const ENV = { ...environnementDeBanc(), GIT_CONFIG_GLOBAL: "/dev/null" };
for (const cle of ["PROJET_RACINE", "PW_CHROMIUM", "NODE_PATH"]) delete ENV[cle];

const temporaires = [];
after(() => temporaires.forEach((d) => rmSync(d, { recursive: true, force: true })));

const ECRANS = "docs/design/ecrans";
const PLANCHES = "docs/design/planches";
const REGLAGE = { ecrans: ["apps/web/src/app/"], valideurs: ["Prénom Nom"], contextes: {} };

// Un PNG d'un pixel, que le faux navigateur rend.
const PIXEL = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAAC0lEQVR4nGNgAAIAAAUAAXpeqz8AAAAASUVORK5CYII=";

/** Le faux Playwright : chaque appel est noté ; un commentaire `<!--requete:adresse-->` de la page est une requête. */
const FAUX = `const fs = require('node:fs');
const path = require('node:path');
const noter = (appel, valeur) => fs.appendFileSync(path.join(__dirname, 'journal.jsonl'), JSON.stringify([appel, valeur]) + '\\n');
noter('charge', __dirname.split(path.sep).slice(-2).join('/'));
exports.chromium = {
  async launch(options) {
    noter('launch', options);
    if (process.env.FAUX_SANS_NAVIGATEUR) throw new Error("Executable doesn't exist\\nsuite");
    return {
      async newContext(reglages) {
        noter('newContext', reglages);
        let intercepter;
        const demander = async (adresse) => {
          let reponse = ['sans réponse'];
          await intercepter({
            request: () => ({ url: () => adresse }),
            continue: async () => { reponse = ['continue']; },
            abort: async () => { reponse = ['bloquée']; },
            fulfill: async ({ status, contentType, body }) => { reponse = ['servie', status, contentType, Buffer.from(body).toString('utf8')]; },
          });
          noter('requete', [adresse, ...reponse]);
          return reponse;
        };
        return {
          async route(motif, gestionnaire) { noter('route', motif); intercepter = gestionnaire; },
          async newPage() {
            return {
              async goto(adresse, options) {
                noter('goto', [adresse, options]);
                const [, , , page] = await demander(adresse);
                for (const [, demandee] of page.matchAll(/<!--requete:(.*?)-->/g)) await demander(new URL(demandee, adresse).href);
              },
              async evaluate(code) { noter('evaluate', code); },
              async screenshot(options) { noter('screenshot', options); return Buffer.from('${PIXEL}', 'base64'); },
            };
          },
          async close() { noter('close contexte'); },
        };
      },
      async close() { noter('close'); },
    };
  },
};
`;

const ecrire = (racine, chemin, contenu) => {
  mkdirSync(dirname(join(racine, chemin)), { recursive: true });
  writeFileSync(join(racine, chemin), contenu);
};
const lire = (racine, chemin) => readFileSync(join(racine, chemin));
const empreinte = (contenu) => createHash("sha256").update(contenu).digest("hex");

const playwright = (racine, nom = "@playwright/test") => ecrire(racine, `node_modules/${nom}/index.js`, FAUX);

function depot(fichiers = {}, reglage = REGLAGE) {
  const racine = realpathSync(mkdtempSync(join(tmpdir(), "planches-")));
  temporaires.push(racine);
  execFileSync("git", ["init", "-q"], { cwd: racine, env: ENV });
  ecrire(racine, ".gitignore", "node_modules/\n");
  ecrire(racine, ".claude/chaine.json", JSON.stringify(reglage === false ? {} : { maquettes: reglage }));
  for (const [chemin, contenu] of Object.entries(fichiers)) ecrire(racine, chemin, contenu);
  playwright(racine);
  return racine;
}

function lancer(racine, args, { env = {}, cwd = racine } = {}) {
  const { status, stdout, stderr } = spawnSync(process.execPath, [COMMANDE, ...args], { cwd, env: { ...ENV, ...env }, encoding: "utf8" });
  return { status, stdout, stderr };
}
const dessin = (racine, ...noms) => lancer(racine, ["image-planche", ...noms]);

/** Les appels que le faux Playwright a reçus. */
function journal(racine, nom = "@playwright/test") {
  const chemin = join(racine, `node_modules/${nom}/journal.jsonl`);
  return existsSync(chemin) ? readFileSync(chemin, "utf8").trim().split("\n").map((l) => JSON.parse(l)) : [];
}
const appels = (racine, nom) => journal(racine).filter(([a]) => a === nom).map(([, v]) => v);

const L1 = "SCR_ALL_LIC-1";
const planche = (id, etat = "normal", appareil = "ordinateur") => `${id}.${etat}.${appareil}.html`;
const chemin = (file) => `${PLANCHES}/${file}`;
const image = (file) => chemin(file.replace(/\.html$/, ".png"));
const page = (corps = "<p>Écran</p>") => `<!DOCTYPE html>\n<html lang="fr">\n<body>\n${corps}\n</body>\n</html>\n`;

const ETATS = ["normal", "vide", "refus", "charge"];

/** La fiche d'un écran qui a ces planches (`{ file, state, device }`) ; `etat` : son état voulu. */
function fiche(id, planches, { etat = "brouillon", contenus = {} } = {}) {
  const devices = [...new Set(planches.map((p) => p.device))];
  const lignes = [`id: "${id}"`, 'title: "Écran"', 'module: "licences"', 'persona: "gestionnaire"', "rules: []", "devices:", ...devices.map((d) => `  - "${d}"`), "boards:"];
  for (const p of planches) lignes.push(`  - file: "${p.file}"`, `    state: "${p.state}"`, `    device: "${p.device}"`);
  const sans = devices.flatMap((d) => ETATS.filter((s) => !planches.some((p) => p.state === s && p.device === d)).map((s) => [s, d]));
  if (sans.length) lignes.push("notApplicable:", ...sans.flatMap(([s, d]) => [`  - state: "${s}"`, `    device: "${d}"`, '    reason: "sans objet"']));
  if (etat !== "brouillon") {
    lignes.push("validation:", '  by: "Prénom Nom"', '  date: "2027-01-02"', ...(etat === "validé par délégation" ? ["  delegated: true"] : []), "  boards:");
    // « à revalider » : l'empreinte validée n'est pas celle de la planche.
    for (const p of planches) lignes.push(`    - file: "${p.file}"`, `      sha256: "${etat === "à revalider" ? "0".repeat(64) : empreinte(contenus[p.file] ?? page())}"`);
  }
  if (etat === "retiré") lignes.push("retired:", '  date: "2027-01-03"', '  reason: "remplacé"');
  return [`${ECRANS}/all/${id}-ecran.md`, `---\n${lignes.join("\n")}\n---\n`];
}

/** Les fichiers d'un écran d'une planche par nom (`file`) ou par contenu (`[file, contenu]`). */
function ecran(id, planches = [planche(id)], options = {}) {
  const entrees = planches.map((p, i) => {
    const [file, contenu] = Array.isArray(p) ? p : [p, page()];
    const morceaux = /\.(normal|vide|refus|charge)\.(ordinateur|tablette|mobile)\.html$/.exec(file);
    return { file, contenu, state: morceaux?.[1] ?? ETATS[i], device: morceaux?.[2] ?? "ordinateur" };
  });
  const contenus = Object.fromEntries(entrees.map((e) => [e.file, e.contenu]));
  return Object.fromEntries([fiche(id, entrees, { ...options, contenus }), ...entrees.map((e) => [chemin(e.file), e.contenu])]);
}

const controle = (racine) => lancer(racine, ["ecrans"]);
const lignesDe = (stderr, fichier) => stderr.split("\n").filter((l) => l.startsWith(`${fichier} : `));

const POLICE = "docs/design/fonts/police.woff2";

test("les ressources d'une planche", () => {
  const nom = planche(L1);
  const racine = depot({ ...ecran(L1), [POLICE]: "police", "docs/design/fonts/image.png": "x", ".gitignore": "node_modules/\nignoree.woff2\n", "docs/design/fonts/ignoree.woff2": "x" });
  const juge = (corps) => {
    ecrire(racine, chemin(nom), page(corps));
    return lignesDe(controle(racine).stderr, chemin(nom)).join("\n");
  };
  // Les trois écritures d'un attribut.
  const formes = (balise, attribut, valeur) => [`<${balise} ${attribut}="${valeur}">`, `<${balise} ${attribut}='${valeur}'>`, `<${balise} ${attribut}=${valeur}>`, `<${balise.toUpperCase()} ${attribut.toUpperCase()}="${valeur}">`];
  const X = "https://exemple.invalid/x";

  for (const balise of ["script", "iframe", "object", "embed", "base", "link"]) {
    for (const corps of [`<${balise}>`, `<${balise.toUpperCase()} id="a">`, `<${balise}/>`]) assert.match(juge(corps), new RegExp(`balise \`${balise}\``), corps);
  }
  for (const corps of formes("meta", "http-equiv", "refresh")) assert.match(juge(corps), /meta http-equiv="refresh"/, corps);
  assert.match(juge('<meta http-equiv="Refresh" content="0">'), /refresh/);
  for (const corps of formes("div", "onclick", "a()")) assert.match(juge(corps), /attribut d'événement `onclick` de `div`/, corps);
  assert.match(juge('<div/onload=a>'), /onload/);

  const refusees = [
    ...["src", "poster", "data", "background"].flatMap((a) => formes("img", a, X)),
    ...formes("img", "srcset", X),
    ...["image", "use"].flatMap((b) => [...formes(b, "href", X), ...formes(b, "xlink:href", X)]),
    `<img srcset="data:image/png;base64,AA== 1x, ${X} 2x">`,
    `<img src="relative.png">`,
    `<img src="/docs/design/fonts/police.woff2">`,
    `<img src="">`,
    `<img src="&#104;ttps://exemple.invalid/x">`,
    `<video><source src="${X}"></video>`,
    `<div style="background: url(${X})">`,
    `<div style='background: url("${X}")'>`,
    `<div style=background:url(${X})>`,
    `<div style="background: url(&quot;${X}&quot;)">`,
    `<style>a { background: url( '${X}' ) }</style>`,
    `<style>a { background: URL(${X}) }</style>`,
    `<style>a { background: \\75 rl(${X}) }</style>`,
    `<style>a { background: image-set("${X}" 1x) }</style>`,
    `<style><!-- a { background: url(${X}) } --></style>`,
    `<svg><style><![CDATA[ a { fill: url(${X}) } ]]></style></svg>`,
    `<svg><rect fill="url(${X})"/></svg>`,
    `<style>a::after { content: "/*" } b { background: url(${X}) }</style>`,
    `<!--> <img src="${X}">`,
    // Hors de `url(…)`, un fichier de police n'est pas admis ; dans `url(…)`, il doit être une police connue de git.
    `<img src="../fonts/police.woff2">`,
    `<style>a { src: url(../fonts/absente.woff2) }</style>`,
    `<style>a { src: url(../fonts/ignoree.woff2) }</style>`,
    `<style>a { src: url(../fonts/image.png) }</style>`,
    `<style>a { src: url(/docs/design/fonts/police.woff2) }</style>`,
    `<style>a { src: url(//exemple.invalid/police.woff2) }</style>`,
  ];
  for (const corps of refusees) assert.match(juge(corps), /adresse « [^»]*» \(.*\) : une planche n'a ni script ni ressource externe/s, corps);
  assert.match(juge(`<img src="${X}">`), /adresse « https:\/\/exemple\.invalid\/x » \(attribut `src` de `img`\)/);

  const admises = [
    '<img src="data:image/png;base64,AA==">',
    "<img src='DATA:image/png;base64,AA=='>",
    '<img srcset="data:image/png;base64,AA== 1x, data:image/png;base64,BB== 2x">',
    '<svg><use href="#a"/><use xlink:href=#a /><image href="data:image/png;base64,AA=="/></svg>',
    '<div style="background: url(#a)"><svg><rect fill="url(#g)"/></svg>',
    '<style>a { background: url("data:image/svg+xml,<svg onload=a></svg>") }</style>',
    '<style>@font-face { font-family: p; src: url(../fonts/police.woff2) format("woff2"), url("../fonts/police.woff2?v=1#a") }</style>',
    `<a href="${X}">lien</a><area href="${X}"><div data-src="${X}" title="url(${X}) onclick=a">`,
    `<p>url(${X}) et @import "${X}"</p><textarea><script></textarea><title><img src=${X}></title>`,
    `<!-- <script src="${X}"></script> <img src="${X}" onerror=a> -->`,
    `<style>/* a { background: url(${X}) } @import "${X}"; */ a::after { content: "url(${X})" }</style>`,
  ];
  for (const corps of admises) assert.equal(juge(corps), "", corps);

  // Toute règle `@import`, quelle que soit son adresse.
  for (const corps of [
    `<style>@import "${X}";</style>`,
    `<style>@IMPORT url(${X});</style>`,
    `<style>@import/* c */'${X}';</style>`,
    '<style>@import "data:text/css,a{}";</style>',
    '<style>@\\69mport "../fonts/police.woff2";</style>',
    '<div style=\'@import "data:text/css,a{}"\'>',
  ]) assert.match(juge(corps), /règle `@import`/, corps);

  // Ce qu'un navigateur lit autrement avec ou sans scripts, ou dans `svg` : refusé d'office.
  const IMG = `<img src="${X}">`;
  const office = [
    [`<noscript><!--</noscript>${IMG}<!-- --></noscript>`, /balise `noscript`/],
    ["<svg><foreignObject></foreignObject></svg>", /balise `foreignObject`/],
    [`<svg><foreignObject><style><!--</style><style>a { background: url(${X}) }</style></foreignObject></svg>`, /balise `foreignObject`.*exemple\.invalid/],
    ["<svg><![CDATA[x]]></svg>", /section `<!\[CDATA\[`/],
    ["<![CDATA[x]]>", /section `<!\[CDATA\[`/],
    [`<svg><p><style><!--</style>${IMG}`, /`<` dans une balise `style`.*exemple\.invalid/],
    [`<svg><p><textarea><!--</textarea>${IMG}`, /`<` dans une balise `textarea`.*exemple\.invalid/],
    // `</math>` ne ferme pas un `svg`.
    [`<svg></math><style>${IMG}</style></svg>`, /`<` dans une balise `style`/],
  ];
  for (const [corps, motif] of office) assert.match(juge(corps), motif, corps);
  assert.equal(juge("<svg></svg><style>a::after { content: '<' }</style><math></math><title><b></title>"), "");

  // Une balise de texte brut auto-fermée dans `svg` : un seul refus, qui dit quoi écrire.
  for (const [corps, nom] of [
    ['<svg viewBox="0 0 24 24"><title/><path d="M0 0h24v24H0z"/></svg>', "title"],
    ["<svg><defs><style/></defs><path d='M0 0'/></svg>", "style"],
    ["<math><title /><mi>x</mi></math>", "title"],
  ]) {
    assert.equal(juge(corps), `${chemin(planche(L1))} : balise \`<${nom}/>\` dans un \`svg\` ou un \`math\` : écrire \`<${nom}></${nom}>\` : une planche n'a ni script ni ressource externe`, corps);
  }
  assert.equal(juge("<svg><title>Icône</title><defs><style>path { fill: teal }</style></defs><path d='M0 0'/></svg>"), "");

  // Une chaîne CSS continuée sur une fin de ligne : CRLF, CR et FF comptent pour une seule.
  for (const fin of ["\r\n", "\r", "\f", "&#13;&#10;"]) {
    const css = `a::after { content: "x\\${fin}" } b { background: url(${X}) }`;
    assert.match(juge(fin.startsWith("&") ? `<div style='${css}'>` : `<style>${css}</style>`), /exemple\.invalid/, JSON.stringify(fin));
  }

  // Une entité nommée que la lecture ne connaît pas, là où une adresse se juge ; une entité sans `;`.
  for (const corps of [
    '<div style="background: url&lpar;x&rpar; &bsol;">',
    '<img src="data:,&nbsp;">',
    '<img srcset="data:,&foo; 1x">',
    '<svg><use href="#&eacute;"/></svg>',
    "<svg><style>a { fill: &bsol;75rl(x) }</style></svg>",
  ]) assert.match(juge(corps), /entité `&[a-z]+;`/, corps);
  assert.match(juge(`<div style="background: url(&quot)${X}&quot))">`), /adresse/);
  assert.equal(juge('<a href="a?x=1&nbsp;" title="&eacute;"><img src="data:,a?x=1&y=2" alt="&nbsp;">'), "");

  // Une police : ni `//` ni `%` dans son adresse.
  for (const adresse of ["../fonts//police.woff2", "../fonts/polic%65.woff2", "../fonts/police.woff2?a=%20"]) {
    assert.match(juge(`<style>a { src: url(${adresse}) }</style>`), /adresse «/, adresse);
  }

  // Des `style` non fermés dans `svg` : le temps reste proportionnel à la page.
  const debut = Date.now();
  juge(`<svg>${"<style>".repeat(100000)}`);
  assert.ok(Date.now() - debut < 20000, `${Date.now() - debut} ms`);
});

test("les planches que le contrôle lit", () => {
  const fautive = page("<script></script>");
  const retire = ecran("SCR_ALL_LIC-2", [[planche("SCR_ALL_LIC-2"), fautive]], { etat: "retiré" });
  const racine = depot({ ...ecran(L1), ...retire, [chemin("libre.html")]: fautive, [chemin(planche(L1, "vide"))]: fautive });
  const r = controle(racine);
  assert.doesNotMatch(r.stderr, /balise/);
  assert.match(r.stderr, /vide\.ordinateur\.html : planche que la fiche .* ne liste pas/);
});

test("une planche, un appareil", () => {
  const file = "liste.html";
  const deux = (id, devices) => Object.fromEntries([fiche(id, devices.map((device) => ({ file, state: "normal", device })))]);
  const refus = (racine) => {
    const r = controle(racine);
    assert.equal(r.status, 1);
    assert.deepEqual(lignesDe(r.stderr, chemin(file)), [`${chemin(file)} : listée pour plusieurs appareils (ordinateur, mobile) : une planche est le dessin d'un seul appareil`]);
    const d = dessin(racine, file);
    assert.equal(d.status, 1);
    assert.match(d.stderr, /listée pour plusieurs appareils/);
    assert.equal(existsSync(join(racine, image(file))), false);
  };
  refus(depot({ ...deux(L1, ["mobile", "ordinateur"]), [chemin(file)]: page() }));

  const racine = depot({ ...deux(L1, ["ordinateur"]), ...deux("SCR_ALL_LIC-2", ["mobile"]), [chemin(file)]: page() });
  refus(racine);
  const [fichier, texte] = fiche("SCR_ALL_LIC-2", [{ file, state: "normal", device: "mobile" }]);
  ecrire(racine, fichier, texte.replace(/\n---\n$/, '\nretired:\n  date: "2027-01-03"\n  reason: "x"\n---\n'));
  assert.equal(controle(racine).status, 0);
  assert.equal(dessin(racine, file).status, 0);
  assert.deepEqual(appels(racine, "newContext")[0].viewport, { width: 1280, height: 800 });
});

/** Les blocs d'un PNG, chacun avec sa somme de contrôle vérifiée par `zlib`. */
function blocs(octets) {
  assert.equal(octets.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
  const lus = [];
  let i = 8;
  while (i < octets.length) {
    const longueur = octets.readUInt32BE(i);
    const corps = octets.subarray(i + 4, i + 8 + longueur);
    assert.equal(octets.readUInt32BE(i + 8 + longueur), crc32(corps), "somme de contrôle");
    lus.push([corps.toString("latin1", 0, 4), corps.subarray(4).toString("latin1")]);
    i += 12 + longueur;
  }
  assert.equal(i, octets.length);
  return lus;
}

test("l'image d'une planche validée", () => {
  const nom = planche(L1);
  for (const etat of ["validé", "validé par délégation", "à revalider"]) {
    const racine = depot(ecran(L1, [nom], { etat }));
    const refus = (motif) => {
      const lignes = lignesDe(controle(racine).stderr, image(nom));
      assert.equal(lignes.length, 1, `${etat} : ${motif}`);
      assert.match(lignes[0], motif);
      assert.ok(lignes[0].endsWith(` — maj-scripts image-planche ${nom}`), lignes[0]);
    };
    refus(/image absente/);
    assert.equal(dessin(racine).status, 0);
    const juste = lire(racine, image(nom));
    assert.deepEqual(lignesDe(controle(racine).stderr, image(nom)), []);
    ecrire(racine, image(nom), juste.subarray(0, juste.length - 5));
    refus(/image illisible/);
    const abimee = Buffer.from(juste);
    abimee[20] ^= 1;
    ecrire(racine, image(nom), abimee);
    refus(/image illisible/);
    ecrire(racine, image(nom), Buffer.from(PIXEL, "base64"));
    refus(/image sans empreinte/);
    // L'image d'une autre planche, la planche restée telle quelle : l'écran garde son état.
    const autre = planche("SCR_ALL_LIC-9");
    ecrire(racine, `${PLANCHES}/autre.html`, page("<p>Une autre</p>"));
    const [fichier, texte] = fiche("SCR_ALL_LIC-9", [{ file: autre, state: "normal", device: "ordinateur" }]);
    ecrire(racine, fichier, texte);
    ecrire(racine, chemin(autre), page("<p>Une autre</p>"));
    assert.equal(dessin(racine, autre).status, 0);
    ecrire(racine, image(nom), lire(racine, image(autre)));
    refus(/image d'une autre empreinte/);
    assert.equal(/à revalider/.test(controle(racine).stderr), etat === "à revalider", etat);
    // La planche changée après son image.
    ecrire(racine, image(nom), juste);
    ecrire(racine, chemin(nom), page("<p>Retouchée</p>"));
    refus(/image d'une autre empreinte/);
  }

  // Un écran validé dont la planche est listée pour deux appareils : son refus seul, rien sur l'image.
  const partagee = "liste.html";
  const deux = controle(depot(ecran(L1, [partagee], { etat: "validé" })));
  assert.match(deux.stderr, /liste\.png : image absente/);
  const [fichier, texte] = fiche(L1, ["ordinateur", "mobile"].map((device) => ({ file: partagee, state: "normal", device })), { etat: "validé" });
  const surDeux = controle(depot({ [fichier]: texte, [chemin(partagee)]: page() }));
  assert.match(surDeux.stderr, /listée pour plusieurs appareils/);
  assert.deepEqual(lignesDe(surDeux.stderr, image(partagee)), []);

  for (const [contenu, motif] of [[null, /sans fichier/], [page("<script></script>"), /balise `script`/]]) {
    const fichiers = ecran(L1, [nom], { etat: "validé" });
    if (contenu === null) delete fichiers[chemin(nom)];
    else fichiers[chemin(nom)] = contenu;
    const r = controle(depot(fichiers));
    assert.equal(r.status, 1);
    assert.match(r.stderr, motif);
    assert.deepEqual(lignesDe(r.stderr, image(nom)), []);
  }
  for (const etat of ["brouillon", "retiré"]) assert.equal(controle(depot(ecran(L1, [nom], { etat }))).status, 0, etat);

  const espace = "liste d'un club.html";
  const r = controle(depot(ecran(L1, [espace], { etat: "validé" })));
  assert.ok(r.stderr.includes(`maj-scripts image-planche 'liste d'\\''un club.html'`), r.stderr);
});

test("l'empreinte portée par l'image", () => {
  const nom = planche(L1);
  const racine = depot(ecran(L1));
  assert.equal(dessin(racine).status, 0);
  const lus = blocs(lire(racine, image(nom)));
  assert.deepEqual(lus.map(([type]) => type), ["IHDR", "IDAT", "tEXt", "IEND"]);
  assert.equal(lus[2][1], `maj-planche\0${empreinte(page())}`);
});

test("les images à refaire", () => {
  const [a, b, c, d] = [planche(L1), planche(L1, "vide"), planche("SCR_ALL_LIC-2"), planche("SCR_ALL_LIC-3")];
  const racine = depot({ ...ecran(L1, [a, b], { etat: "validé" }), ...ecran("SCR_ALL_LIC-2"), ...ecran("SCR_ALL_LIC-3", [d], { etat: "retiré" }) });
  assert.equal(dessin(racine, b).status, 0);
  rmSync(join(racine, "node_modules/@playwright/test/journal.jsonl"));
  const juste = lire(racine, image(b));

  assert.deepEqual(dessin(racine), { status: 0, stdout: `image-planche : ${image(a)} écrite\nimage-planche : ${image(c)} écrite\nimage-planche : 2 image(s) écrite(s)\n`, stderr: "" });
  assert.equal(existsSync(join(racine, image(d))), false);
  assert.deepEqual(lire(racine, image(b)), juste);

  ecrire(racine, chemin(c), page("<p>Retouchée</p>"));
  assert.match(dessin(racine).stdout, new RegExp(`^image-planche : ${image(c)} écrite\nimage-planche : 1 image`));

  rmSync(join(racine, "node_modules/@playwright/test/journal.jsonl"));
  assert.deepEqual(dessin(racine), { status: 0, stdout: "image-planche : aucune image à refaire\n", stderr: "" });
  assert.deepEqual(journal(racine), []);
});

test("les planches nommées", () => {
  const [a, b] = [planche(L1), planche(L1, "vide")];
  const racine = depot(ecran(L1, [a, b]));
  assert.equal(dessin(racine, b).stdout, `image-planche : ${image(b)} écrite\nimage-planche : 1 image(s) écrite(s)\n`);
  assert.equal(existsSync(join(racine, image(a))), false);
  assert.equal(dessin(racine, b).stdout, `image-planche : ${image(b)} écrite\nimage-planche : 1 image(s) écrite(s)\n`);
});

test("les planches qui ne se dessinent pas", () => {
  const [saine, fautive, absente] = [planche(L1), planche(L1, "vide"), planche(L1, "refus")];
  const fichiers = ecran(L1, [saine, [fautive, page('<img src="https://exemple.invalid/x">')], absente]);
  delete fichiers[chemin(absente)];
  const racine = depot({ ...fichiers, [chemin("libre.html")]: page() });
  for (const noms of [["inconnue.html", "libre.html", fautive, absente, saine], []]) {
    const r = dessin(racine, ...noms);
    assert.equal(r.status, 1, r.stderr);
    assert.equal(r.stdout, `image-planche : ${image(saine)} écrite\nimage-planche : 1 image(s) écrite(s)\n`);
    const lignes = r.stderr.trim().split("\n");
    assert.equal(lignes.length, noms.length ? 4 : 2, r.stderr);
    for (const [file, motif] of [[fautive, /adresse « https/], [absente, /planche sans fichier/]]) assert.match(lignesDe(r.stderr, chemin(file))[0], motif);
    if (noms.length) for (const file of ["inconnue.html", "libre.html"]) assert.match(lignesDe(r.stderr, chemin(file))[0], /aucune fiche/);
    rmSync(join(racine, image(saine)));
  }
});

test("les réglages du dessin", () => {
  const planches = ["ordinateur", "tablette", "mobile"].map((a) => planche(L1, "normal", a));
  const racine = depot(ecran(L1, planches));
  assert.equal(dessin(racine).status, 0);
  const commun = { javaScriptEnabled: false, colorScheme: "light", locale: "fr-FR", reducedMotion: "reduce", serviceWorkers: "block" };
  const attendus = { ordinateur: [1280, 800, 1], tablette: [820, 1180, 1], mobile: [390, 844, 2] };
  const recus = journal(racine).filter(([a]) => a !== "charge" && a !== "requete");
  const suite = [...planches].sort().flatMap((file) => {
    const [width, height, deviceScaleFactor] = attendus[file.split(".")[2]];
    return [
      ["newContext", { viewport: { width, height }, deviceScaleFactor, ...commun }],
      ["route", "**/*"],
      ["goto", [`http://planche.invalid/${chemin(file)}`, { waitUntil: "load" }]],
      ["evaluate", "document.fonts.ready.then(() => true)"],
      ["screenshot", { type: "png", fullPage: true, animations: "disabled" }],
      ["close contexte", null],
    ];
  });
  assert.deepEqual(recus, [["launch", {}], ...suite, ["close", null]]);
});

test("une requête pendant le dessin", () => {
  const [a, b] = [planche(L1), planche(L1, "vide")];
  const police = "<style>@font-face { font-family: p; src: url(../fonts/police.woff2) }</style>";
  const bonne = page(`${police}<!--requete:../fonts/police.woff2--><!--requete:data:,x-->`);
  const racine = depot({ ...ecran(L1, [[a, bonne], [b, bonne]]), [POLICE]: "la police", "docs/design/fonts/autre.woff2": "x" });
  assert.equal(dessin(racine).status, 0);
  assert.deepEqual(appels(racine, "requete").slice(0, 3), [
    [`http://planche.invalid/${chemin(a)}`, "servie", 200, "text/html; charset=utf-8", bonne],
    [`http://planche.invalid/${POLICE}`, "servie", 200, "font/woff2", "la police"],
    ["data:,x", "continue"],
  ]);

  const ancienne = lire(racine, image(a));
  for (const demande of ["../fonts/autre.woff2", "style.css", "/favicon.ico", `/${chemin(b)}`, "https://exemple.invalid/x", `http://ailleurs.invalid/${POLICE}`]) {
    ecrire(racine, chemin(a), page(`<!--requete:${demande}-->`));
    const r = dessin(racine);
    assert.equal(r.status, 1, demande);
    assert.equal(appels(racine, "requete").at(-1)[1], "bloquée", demande);
    assert.equal(r.stderr.trim().split("\n").length, 1, r.stderr);
    assert.match(r.stderr, new RegExp(`^${chemin(a)} : requête bloquée pendant le dessin : `));
    assert.deepEqual(lire(racine, image(a)), ancienne);
    assert.deepEqual(journal(racine).slice(-2), [["close contexte", null], ["close", null]], "le navigateur se ferme après un échec");
  }
  // Les autres s'écrivent.
  const r = dessin(racine, a, b);
  assert.equal(r.status, 1);
  assert.equal(r.stdout, `image-planche : ${image(b)} écrite\nimage-planche : 1 image(s) écrite(s)\n`);
});

test("le navigateur du projet", () => {
  const nom = planche(L1);
  const fautive = planche(L1, "vide");
  const fichiers = ecran(L1, [nom, [fautive, page("<script></script>")]]);

  const sans = depot(fichiers);
  rmSync(join(sans, "node_modules"), { recursive: true });
  const refuse = (r, motif) => {
    assert.equal(r.status, 2, r.stderr);
    assert.match(r.stderr, motif);
    assert.match(r.stderr, /vide\.ordinateur\.html : balise `script`/);
    assert.equal(r.stdout, "");
    assert.equal(existsSync(join(sans, image(nom))), false);
  };
  refuse(dessin(sans), /navigateur du projet absent ou introuvable, rien d'écrit .*ni `@playwright\/test` ni `playwright`/);
  playwright(sans);
  refuse(lancer(sans, ["image-planche"], { env: { FAUX_SANS_NAVIGATEUR: "1" } }), /introuvable, rien d'écrit .*Executable doesn't exist\n/);

  const racine = depot(ecran(L1));
  assert.equal(lancer(racine, ["image-planche"], { env: { PW_CHROMIUM: "/opt/navigateur" } }).status, 0);
  assert.deepEqual(appels(racine, "launch"), [{ executablePath: "/opt/navigateur" }]);
  assert.deepEqual(appels(racine, "charge"), ["@playwright/test"]);

  const autre = depot(ecran(L1));
  rmSync(join(autre, "node_modules"), { recursive: true });
  playwright(autre, "playwright");
  assert.equal(dessin(autre).status, 0);
  assert.equal(journal(autre, "playwright")[0][0], "charge");
});

test("une fiche fautive arrête le dessin", () => {
  for (const texte of ["# Sans en-tête\n", '---\nid: "SCR_ALL_LIC-2"\n---\n']) {
    const racine = depot({ ...ecran(L1), [`${ECRANS}/all/SCR_ALL_LIC-2-autre.md`]: texte });
    const r = dessin(racine);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /SCR_ALL_LIC-2-autre\.md : .*\n(.*\n)*image-planche : \d+ écart\(s\), aucune image écrite/);
    assert.equal(existsSync(join(racine, image(planche(L1)))), false);
    assert.deepEqual(journal(racine), []);
  }
});

const CAPTURES = {
  png: ["image/png", Buffer.from(PIXEL, "base64")],
  jpg: ["image/jpeg", Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2])],
  webp: ["image/webp", Buffer.from("RIFF\x04\x00\x00\x00WEBPVP8 ", "latin1")],
};
const capture = (racine, ...args) => lancer(racine, ["planche-capture", ...args]);

test("la planche d'une capture", () => {
  const nom = planche(L1);
  for (const [extension, [type, octets]] of Object.entries(CAPTURES)) {
    const [fichier, texte] = fiche(L1, [{ file: nom, state: "normal", device: "ordinateur" }]);
    const racine = depot({ [fichier]: texte, [`capture.${extension}`]: octets });
    const r = capture(racine, `capture.${extension}`, nom);
    assert.equal(r.status, 0, r.stderr);
    assert.ok(lire(racine, chemin(nom)).includes(`src="data:${type};base64,${octets.toString("base64")}"`));
    assert.equal(controle(racine).status, 0);
  }

  const racine = depot({ "a.png": CAPTURES.png[1], "a.gif": "GIF89a", "riff.wav": "RIFF0000WAVE" });
  const refus = (args, motif) => {
    const r = capture(racine, ...args);
    assert.equal(r.status, 1, args.join(" "));
    assert.match(r.stderr, motif);
    assert.equal(r.stdout, "");
  };
  refus(["a.gif", nom], /ni PNG, ni JPEG, ni WebP/);
  refus(["riff.wav", nom], /ni PNG/);
  refus(["absente.png", nom], /illisible ou absente/);
  refus(["docs", nom], /illisible ou absente|pas un fichier/);
  for (const mauvais of [`sous/${nom}`, "ecran.html", "SCR_ALL_LIC-1.normal.montre.html", "SCR_ALL_LIC-1.plein.mobile.html", nom.replace(".html", ".png"), `../${nom}`]) {
    refus(["a.png", mauvais], /nom de planche/);
  }
  assert.equal(existsSync(join(racine, PLANCHES)), false);

  ecrire(racine, chemin(nom), "déjà là\n");
  refus(["a.png", nom], /existe déjà : --remplacer/);
  assert.equal(lire(racine, chemin(nom)).toString(), "déjà là\n");
  assert.equal(capture(racine, "a.png", nom, "--remplacer").status, 0);
  assert.match(lire(racine, chemin(nom)).toString(), /data:image\/png/);
});

test("la page d'une capture", () => {
  const nom = planche(L1, "normal", "mobile");
  const [type, octets] = CAPTURES.jpg;
  const racine = depot({ "captures/a.jpg": octets, "sous/x": "x" });
  const r = lancer(racine, ["planche-capture", "../captures/a.jpg", nom], { cwd: join(racine, "sous") });
  assert.deepEqual(r, {
    status: 0,
    stdout: `planche-capture : ${chemin(nom)} écrite\nSon image : maj-scripts image-planche ${nom}\nUne capture ne montre que des données de démonstration.\n`,
    stderr: "",
  });
  assert.equal(
    lire(racine, chemin(nom)).toString(),
    `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${nom}</title>
<style>
body { margin: 0; }
img { display: block; width: 100%; }
</style>
</head>
<body>
<img alt="${nom}" src="data:${type};base64,${octets.toString("base64")}">
</body>
</html>
`,
  );
  assert.equal(existsSync(join(racine, image(nom))), false);
  assert.equal(existsSync(join(racine, ECRANS)), false);
});

test("sans la clé maquettes", () => {
  const vide = depot({ "a.png": CAPTURES.png[1] }, false);
  for (const args of [["image-planche"], ["image-planche", "a.html"], ["planche-capture", "a.png", planche(L1)]]) {
    const r = lancer(vide, args);
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /pas de clé `maquettes` : rien à contrôler/);
  }
  assert.equal(existsSync(join(vide, PLANCHES)), false);
  const avec = depot({ ...ecran(L1), "a.png": CAPTURES.png[1] }, false);
  for (const args of [["image-planche"], ["planche-capture", "a.png", planche(L1, "vide")]]) {
    const r = lancer(avec, args);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /pas de clé `maquettes` dans \.claude\/chaine\.json/);
  }
  assert.equal(existsSync(join(avec, chemin(planche(L1, "vide")))), false);

  for (const args of [["image-planche", "--verify"], ["planche-capture"], ["planche-capture", "a.png"], ["planche-capture", "a.png", "--remplacer"], ["planche-capture", "a.png", "b.html", "c"], ["planche-capture", "a.png", "b.html", "--force"]]) {
    const r = lancer(vide, args);
    assert.equal(r.status, 2, args.join(" "));
    assert.match(r.stderr, new RegExp(`usage : maj-scripts ${args[0]} `));
  }
});
