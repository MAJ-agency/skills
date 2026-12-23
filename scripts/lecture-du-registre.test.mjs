// Bancs de la lecture du registre privé (ticket 3 de paquet-des-skills, décisions 1, 2 et 5) : la recette vit dans la case
// « Lire les paquets privés de l'organisation » d'`admin.md`, seule ; aucun jeton n'entre dans le dépôt d'un projet.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

const RACINE = new URL("..", import.meta.url).pathname;
const ADMIN = "skills/chaine/socle-chaine-de-production/references/admin.md";
const CONFIG_CIRCLECI = "skills/chaine/socle-chaine-de-production/references/circleci/config.yml";
const TITRE = "Lire les paquets privés de l'organisation";
const lire = (f) => readFileSync(join(RACINE, f), "utf8");
const plat = (t) => t.replace(/\s+/g, " ");
const fichiers = (dossier) =>
  readdirSync(join(RACINE, dossier), { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? (e.name === "node_modules" ? [] : fichiers(join(dossier, e.name))) : [join(dossier, e.name)],
  );
/** La case de la recette : de son titre à la case suivante. */
const recette = () => {
  const morceaux = lire(ADMIN).split(`- [ ] **${TITRE}**`);
  assert.equal(morceaux.length, 2, `${ADMIN} : la case, une seule fois`);
  return plat(morceaux[1].split(/^- \[ \] /m)[0]);
};

test("la recette du registre : chaque lieu d'installation dans admin.md, ce qui n'a jamais été vérifié dit tel quel", () => {
  const r = recette();
  // Dans l'ordre de la décision 2 : l'accès, la CI (deux variantes), la session cloud, le poste, le déploiement, l'échec sans jeton.
  const attendus = [
    "`@maj-agency:registry=https://npm.pkg.github.com`",
    "Package settings → « Manage Actions access » : ajouter ce dépôt avec le rôle Read",
    "**GitHub Actions** : aucun secret à créer.",
    "Jamais vérifié : `pnpm install` d'un de ces paquets par la CI GitHub Actions d'un projet.",
    "**`<dépôt>-paquets-lecture`**",
    "**`NODE_AUTH_TOKEN`** (un jeton GitHub classique au seul droit `read:packages`)",
    "Le créer **avant** de reposer `.circleci/config.yml`",
    "Jamais vérifié : toute installation d'un de ces paquets par CircleCI.",
    "**La session cloud**, celle du capitaine comprise : un jeton GitHub classique au seul droit `read:packages`, enregistré dans l'environnement pour l'hôte `npm.pkg.github.com`",
    "**Le poste** : un jeton du même genre, dans le `~/.npmrc` de la personne",
    "**Une plateforme de déploiement** qui joue `pnpm install` : le même genre de jeton, dans sa configuration d'utilisateur. Jamais vérifié.",
    "Sans jeton, `pnpm install` échoue partout, dans le hook de démarrage et chez le capitaine compris (`passer.sh` sort en 3).",
    "Un jeton classique expire à la date choisie à sa création",
  ];
  let position = -1;
  for (const a of attendus) {
    const i = r.indexOf(a, position + 1);
    assert.ok(i > position, `absent, ou hors de l'ordre : ${a}`);
    position = i;
  }
});

test("la recette du registre fait retirer du .npmrc du projet toute ligne _authToken, et dit que pnpm 12 l'ignore", () => {
  assert.ok(recette().includes("Si le `.npmrc` du dépôt porte une ligne `_authToken`, la retirer : pnpm 12 l'ignore, même écrite avec une variable."));
});

// Un skill qui installe un paquet du scope renvoie à la case, sans redire comment le jeton se crée ou se donne.
const renvoieSansRedire = (skill) => {
  const textes = fichiers(`skills/chaine/${skill}`).filter((f) => f.endsWith(".md"));
  assert.ok(lire(`skills/chaine/${skill}/SKILL.md`).includes(`« ${TITRE} »`), `${skill} : le renvoi à la case`);
  for (const f of textes) assert.doesNotMatch(lire(f), /Manage Actions access|read:packages|NODE_AUTH_TOKEN|_authToken/, `${f} : la recette ne se redit pas`);
};
test("anchorpost renvoie à la case de admin.md et ne redit ni le jeton ni Manage Actions access", () => renvoieSansRedire("anchorpost"));

test("tickets renvoie à la case de admin.md et ne redit ni le jeton ni Manage Actions access", () => renvoieSansRedire("tickets"));

test("aucun skill ne fait écrire _authToken dans le .npmrc du projet, ni une valeur de jeton", () => {
  const permises = new Map([
    // Le poste (`~/.npmrc` de la personne) et le retrait de la ligne d'un projet : les deux seules mentions de la recette.
    [ADMIN, 2],
    // `pnpm config set` écrit dans la configuration d'utilisateur de la machine de CI, la variable non développée.
    [CONFIG_CIRCLECI, 1],
  ]);
  const vus = new Map();
  for (const f of [...fichiers("skills"), "README.md"].filter((x) => /\.(md|json|mjs|sh|ya?ml|npmrc)$|npmrc$/.test(x) && !x.endsWith(".test.mjs"))) {
    const texte = lire(f);
    assert.doesNotMatch(texte, /\b(?:ghp|gho|ghs|npm)_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}/, `${f} : une valeur de jeton`);
    const n = texte.split("_authToken").length - 1;
    if (n) vus.set(f, n);
  }
  assert.deepEqual(vus, permises);
  assert.ok(recette().includes("dans le `~/.npmrc` de la personne, ligne `//npm.pkg.github.com/:_authToken=<jeton>`. Jamais dans le dépôt."));
});

test("chaque pnpm add d'un paquet du scope s'écrit -D -w avec sa version minimale", () => {
  const MINIMALES = { skills: "^0.1.0", anchorpost: "^2.0.4" };
  const textes = [
    ...fichiers("skills").filter((f) => f.endsWith(".md")),
    "README.md",
    "skills/chaine/tickets/references/scripts/verify/tickets.mjs",
    "skills/chaine/revue-de-ticket/scripts/contexte-ticket.mjs",
  ];
  let vus = 0;
  for (const f of textes)
    for (const m of lire(f).matchAll(/pnpm add ([^`\n]*?)@maj-agency\/(skills|anchorpost)(?:@([^\s`'"()]+))?/g)) {
      vus++;
      assert.equal(m[1], "-D -w ", `${f} : ${m[0]}`);
      assert.equal(m[3], MINIMALES[m[2]], `${f} : ${m[0]}`);
    }
  assert.ok(vus > 0, "au moins une installation lue");
});
