// Banc des textes de la bascule (lot 6 de la relecture indépendante, plugin 8.0.0 ; A-93, A-94, A-96, A-98 à A-101,
// A-182 point 3, A-185 points 2 et 8, A-187 point 3, A-194). Les skills des rôles disent en tête comment lire le régime,
// décrivent le régime 8 et renvoient à `regime-7.md` ; les documents posés sont ceux du régime 8 ; le gabarit du contrat
// porte la clé `relecture` dans la forme que le capitaine et le Relecteur lisent ; la phrase des clés du socle les
// compte. Chaque phrase est exigée à sa place (la section, l'ordre) ; ce qui ne vaut qu'en régime 7 n'est plus dans le
// texte du régime 8.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

const RACINE = fileURLToPath(new URL("..", import.meta.url));
const lire = (chemin) => readFileSync(join(RACINE, chemin), "utf8");
const plat = (t) => t.replace(/\s+/g, " ");
const C = "skills/chaine";
const REGIME_7 = `${C}/chantier/references/regime-7.md`;
const CDP = `${C}/socle-chaine-de-production/references/docs-agents/chaine-de-production.md`;
const ROLES = {
  chantier: { premiere: "## 0. Reprendre ou démarrer", section: null },
  architecte: { premiere: "## 0. Lire avant tout", section: "« L'architecte »" },
  fusionner: { premiere: "## Étape 0 — poser", section: "« Le capitaine »" },
  sujet: { premiere: "## Étape 0 — poser", section: "« Les sujets »" },
};

// Le texte entre deux repères, chacun trouvé une fois et dans cet ordre.
const entre = (texte, debut, fin) => {
  const i = texte.indexOf(debut);
  assert.ok(i >= 0, `« ${debut} » attendu`);
  assert.equal(texte.indexOf(debut, i + 1), -1, `« ${debut} » une seule fois`);
  const j = texte.indexOf(fin, i + debut.length);
  assert.ok(j > i, `« ${fin} » attendu après « ${debut} »`);
  return texte.slice(i, j);
};
const exiger = (texte, phrases, ou) => {
  const manque = phrases.filter((p) => !plat(texte).includes(plat(p)));
  assert.deepEqual(manque, [], `${ou} : passages absents`);
};
const interdire = (texte, phrases, ou) => {
  const restent = phrases.filter((p) => plat(texte).includes(plat(p)));
  assert.deepEqual(restent, [], `${ou} : passages du régime 7 encore là`);
};

test("les quatre skills des rôles disent en tête comment lire le régime, avant leur première section, et renvoient à regime-7.md, qui existe", () => {
  for (const [nom, { premiere, section }] of Object.entries(ROLES)) {
    const chemin = `${C}/${nom}/SKILL.md`;
    const texte = lire(chemin);
    const tete = entre(texte, "**Deux régimes, jusqu'au nettoyage du plugin.**", premiere);
    assert.ok(texte.indexOf("**Deux régimes") < texte.indexOf("\n## "), `${chemin} : le régime se dit avant la première section`);
    exiger(tete, ["porte la clé `relecture` dans `.claude/chaine.json` **et** qu'elle a été ouverte après `relecture.depuis` ; sinon en **régime 7**", "décrit le régime 8 ; ce qui ne vaut qu'en régime 7"], chemin);
    const lien = /\]\(([^)]*regime-7\.md)\)/.exec(tete)?.[1];
    assert.ok(lien, `${chemin} : lien vers regime-7.md`);
    assert.equal(join(dirname(join(RACINE, chemin)), lien), join(RACINE, REGIME_7), `${chemin} : le lien mène à ${REGIME_7}`);
    if (section) assert.ok(tete.includes(section), `${chemin} : la section de regime-7.md citée`);
  }
  const sept = lire(REGIME_7);
  const titres = sept.replace(/```[\s\S]*?```/g, "").split("\n").filter((l) => l.startsWith("## "));
  assert.deepEqual(titres, ["## Le conducteur (skill `chantier`)", "## La session qui code (`docs/agents/chaine-de-production.md` § 5, tel que sa branche le porte)", "## L'architecte (skill `architecte` et `references/lancement.md`)", "## Le capitaine (skill `fusionner`)", "## Les sujets (skill `sujet`)"]);
  exiger(sept, ["la ligne `régime 8 : relecture indépendante ; …` dit le régime 8, son absence le régime 7", "un ticket commencé avant la repose finit en régime 7, sur les documents de sa branche"], REGIME_7);
});

test("regime-7.md garde ce qui ne vaut qu'en régime 7, et les skills ne le disent plus pour le régime 8", () => {
  exiger(lire(REGIME_7), [
    "Un ticket dont `Fichiers chauds:` touche `cheminsSensibles` de `.claude/chaine.json` porte la ligne `Label: contre-revue` en tête, obligatoire",
    "**La contre-revue du conducteur** sur toute PR qui touche un chemin sensible",
    "la fille livre **sans** `à-fusionner` ; le conducteur contre-relit, puis pose le label lui-même.",
    "| Session de travail   | label `à-fusionner` dès le push                        |",
    "| Propriétaire renvoyé | corrige, retire `fusion-bloquée`, remet `à-fusionner`  |",
    "Le renvoi dit « corriger, puis retirer `fusion-bloquée` et remettre `à-fusionner` » (`renvoyer.sh`).",
  ], REGIME_7);
  interdire(lire(`${C}/chantier/SKILL.md`), ["**Contre-revue du conducteur**", "ligne `Label: contre-revue` en tête, obligatoire", "le régime de livraison se lit sur `Label:`", "puis `archive_session`**", "que le conducteur pose après sa contre-revue", "Poser un socle est du cadrage, pas un ticket"], "chantier/SKILL.md");
  interdire(lire(`${C}/fusionner/SKILL.md`), ["| Session de travail   | label `à-fusionner` dès le push", "remet `à-fusionner`  |", "c'est leur conducteur qui les archive", "`boucle.sh --reprendre`), puisqu'une"], "fusionner/SKILL.md");
  interdire(lire(`${C}/sujet/SKILL.md`), ["étiquetée `à-fusionner`", "Label `à-fusionner` et PR jamais empilée", "le poser après la relecture qu'elle demande (contre-revue"], "sujet/SKILL.md");
});

test("le conducteur en régime 8 : il ne contre-relit pas, arbitre, reçoit les plafonds, et nomme à l'architecte ce qu'il ne peut pas archiver (A-94, A-88, A-89, A-185 point 8, P-62) ; décision du 2026-12-07 : deux relectures pour un chemin sensible, une migration ou `Relecture: double`, plus pour la seule règle haute", () => {
  const texte = lire(`${C}/chantier/SKILL.md`);
  const suivi = entre(texte, "## 6. Suivi (à chaque réveil ; à chaque tour, le gel puis son contexte)", "## Arrêter un chantier");
  const p5 = entre(suivi, "5. **La relecture est indépendante : le conducteur ne contre-relit rien et ne relaie aucun constat.**", "**Une sous-PR à la fois par sujet");
  exiger(p5, [
    "Sur la PR d'une fille, le conducteur ne pose ni ne retire jamais `à-fusionner`, `à-relire` ou `à-reprendre`, hors le cas sans étiquette ci-dessous ; ses propres PR (cadrage, documentation, nettoyage) demandent leur relecture comme celle d'une fille, par `node scripts/chaine/demande.mjs --session <la sienne> --conducteur —` : les lignes du Relecteur lui arrivent par `Session:`, et son identifiant aux deux champs le réveillerait deux fois (`A-235`).",
    // Le périmètre figé (ticket 2) : le renvoi à § 5 pour la déclaration de ses PR de documentation.
    "Une PR de documentation déclare d'abord son périmètre (`docs/agents/chaine-de-production.md` § 5).",
    "- **Arbitrer** une contestation de sa fille (`Contesté — <critère, fichier et ligne> — <raison>` sur la PR, et une ligne de la fille)",
    "`Arbitrage — <critère, fichier et ligne> — maintenu`, ou `— écarté — <raison>`",
    "- **Recevoir un plafond** (trois tours refusés : une ligne du Relecteur). Au premier plafond d'une PR, `Plafond — régime restreint — …` : rien à décider",
    "- **Une règle haute** (deux verdicts validés exigés) : le message d'information au produit part de lui",
    "- **À chaque réveil**, les PR ouvertes de son sujet qui ne portent aucune des quatre étiquettes",
    "restée muette après ce message, ou archivée, `completed` ou `failed`", "`A-241` (5)", "il pose lui-même la demande, la ligne que rend `node scripts/chaine/demande.mjs --branche <tête de la PR> --session — --conducteur <la sienne>`, copiée telle quelle, puis `à-relire`",
    "« session de relecture <id> remplacée au plafond de contexte, PR <n> » se note dans `## Dépassements` comme un plafond",
    // Contre-relecture de la PR 151, tour 1 : l'arbitrage et la décision de plafond sont dits à la fille ; la règle sans
    // étiquette ne prend ni un brouillon ni une PR en régime 7.
    "; il le lui écrit en une ligne (`send_message`), et la fille redemande la relecture (maintenu : le bloquant corrigé d'abord) : sans demande, la PR reste `à-reprendre`, hors de la file du Relecteur.",
    "la décision écrite, par lui ou par l'architecte, il l'écrit en une ligne à la fille, qui la suit et redemande la relecture.",
    // P-79 (2026-12-08) : une PR finie reste en brouillon jusqu'à sa validation ; le signal d'une fille arrêtée avant sa demande
    // n'est plus la sortie du brouillon, mais la ligne `Status: Fait` de son ticket.
    "dont le ticket porte, sur la branche de la PR, `Status: Fait — PR #<n>` (une fille qui code encore ne l'a pas posé ; la PR, elle, reste en brouillon jusqu'à sa validation, P-79) et en régime 8 (ouvertes après `relecture.depuis` de leur base",
  ], "chantier § 6, point 5");
  exiger(entre(suivi, "1. `node scripts/docs/avancement.mjs sujet/<nom>`", "1 bis. **Plafonds.**"), ["et, en régime 8, au Relecteur du dépôt (`list_sessions`, les lignes dont `tags` contient `role:relecteur`, au titre de ce dépôt ; une ligne d'une fille, « `à-relire` depuis plus de trois heures sans distribution », le fait relever aussitôt)"], "chantier § 6, point 1");
  const p6 = entre(suivi, "6. Vague entièrement fusionnée dans le sujet", "7. Le produit (ou l'architecte) demande l'avancement");
  exiger(p6, [
    "et de même pour chaque session de relecture de sa PR (rôle `relecture`), lues sur les distributions du Relecteur (`Relecture — tour <k> — sommet <sha> — sessions <…>`, remplacées comprises)",
    "**puis une ligne à l'architecte par session, `à archiver : <session>, <ticket>, <coût>`** (sans programme, au produit).",
    "Le conducteur n'archive rien lui-même : la garde du mode « Auto » lui refuse `archive_session`",
  ], "chantier § 6, point 6");
  assert.ok(p6.indexOf("`get_session`, sa ligne dans le fichier de coûts du chantier, `docs/couts/<nom>.md`") < p6.indexOf("à archiver : <session>"), "le coût se relève avant la ligne « à archiver »");
  const decoupage = entre(texte, "## 3. Phase 2", "## 4. Phase 3");
  exiger(decoupage, [
    "**Fichiers sensibles : l'accord avant le code.**",
    "`Sensibles: scripts/chaine/passer.sh — accord de <nom>, <AAAA-MM-JJ>`, ou `Sensibles: —`",
    "les lignes `Sensibles:` ne se remplissent qu'après l'accord, dans la PR de cadrage",
    "porte `Relecture: double`",
    "par **un ticket du chantier**, le premier quand d'autres en dépendent",
    "En régime 8, deux relectures (la seconde au même sommet quand la première valide) se demandent pour un ticket qui touche un chemin sensible ou une migration, d'office, ou par la ligne `Relecture: double`, que le conducteur pose sur un ticket qu'il juge risqué ; une règle de criticité haute n'en demande qu'une, sauf au réglage `relecture.double: criticite`",
    "En régime 8, un ticket qui crée un module d'authentification",
    "avec la section `## Fichiers sensibles` de la carte, dont l'accord se donne là, une fois",
    "sa relecture se demande comme celle d'une fille (`chaine-de-production.md` § 5, étape 5 : la ligne que rend `node scripts/chaine/demande.mjs --session <la sienne> --conducteur —`, puis `à-relire` par `gh api repos/<dépôt>/issues/<n>/labels -f \"labels[]=à-relire\"`), jamais `à-fusionner` ; en régime 7, label `à-fusionner` par la même route. L'outil GitHub MCP, s'il est chargé : `issue_write`",
  ], "chantier § 3");
  const terrain = entre(texte, "## 0. Reprendre ou démarrer", "## 1. Setup");
  assert.ok(/^5\. Vérifie qu'un capitaine tourne/m.test(terrain), "le point 5 du § 0 reste celui des capitaines (cité ailleurs)");
  exiger(terrain, ["**aucune autre fille ne part avant sa fusion**", "est en régime 7 : elle passe au capitaine comme une PR de cadrage de ce régime, `à-fusionner` posé par le conducteur", "En régime 8, un socle posé ensuite (`socle-tests`) touche des chemins sensibles : c'est un ticket du chantier"], "chantier § 0, point 4");
  assert.ok(/^6\. Vérifie que le \*\*Relecteur\*\* du dépôt tourne \(régime 8\), quand `\.claude\/chaine\.json` d'`origin\/develop` porte la clé `relecture`/m.test(terrain), "le point 6 vérifie le Relecteur, avec la clé seulement");
  exiger(entre(texte, "## 4. Phase 3", "## 5. Phase 4"), ["et redemande la relecture (`chaine-de-production.md` § 5, étape 6)."], "chantier § 4");
  const livraison = entre(texte, "## 7. Phase 5", "## Ne jamais");
  exiger(livraison, ["que le conducteur pose aussitôt en régime 8 (en régime 7 : `references/regime-7.md`)", "redevient une PR ordinaire : en régime 8, il pose alors `à-relire`", "les sessions de relecture de ses propres PR (rôle `relecture`, lues sur leurs distributions) et, sans programme, le Relecteur qu'il a lancé (rôle `relecteur`)", "avec celles de ses propres PR fusionnées"], "chantier § 7");
  exiger(entre(texte, "## Ne jamais", "\n- Lancer une fille"), ["Contre-relire une PR, relayer ou résumer un constat, poser `à-fusionner` sur une PR en régime 8", "ou appeler `archive_session` (`P-62`)", "Ouvrir une PR de code vers `develop` hors du socle : un code à écrire est un ticket, qu'une fille livre (`A-265`)."], "chantier, Ne jamais");
});

test("les skills fusionner et sujet nomment la commande de la demande, le README cite demande.mjs (ticket 120, A-241)", () => {
  const fus = lire(`${C}/fusionner/SKILL.md`);
  const suj = lire(`${C}/sujet/SKILL.md`);
  for (const [nom, t] of [["fusionner", fus], ["sujet", suj]]) {
    assert.ok(!t.includes("le commentaire `À relire`"), `${nom} : « le commentaire À relire »`);
    assert.ok(!t.includes("`À relire`, puis"), `${nom} : « À relire, puis »`);
  }
  exiger(entre(fus, "| Session de travail", "\n"), ["`node scripts/chaine/demande.mjs`", "puis `à-relire`"], "fusionner, Session de travail");
  exiger(entre(suj, "La relecture se demande après le dernier push", "\n"), ["`node scripts/chaine/demande.mjs --session <la sienne> --conducteur <celle du conducteur, ou —>`", "puis l'étiquette `à-relire`"], "sujet, la relecture");
  assert.match(lire("README.md"), /decision-relecteur\.mjs[^\n]*demande\.mjs/, "README : demande.mjs");
});

test("le capitaine en régime 8 : « Le verdict », la sous-PR sautée qui garde son sujet, la table des rôles, l'archivage (A-91, A-105, A-185 point 2, A-188)", () => {
  const texte = lire(`${C}/fusionner/SKILL.md`);
  const regle = entre(texte, "## La règle (`CLAUDE.md` § « Fusion vers develop »)", "## La règle d'ascendance");
  exiger(regle, [
    "| Session de travail   | demande la relecture (la ligne que rend `node scripts/chaine/demande.mjs`, puis `à-relire`) après son dernier push",
    "| Relecteur            | distribue les relectures ; `à-fusionner` sur un tour validé, `à-reprendre` sur un refus",
    "| Propriétaire renvoyé | corrige, redemande la relecture (`à-relire`, sans retirer `fusion-bloquée`)",
    "| remettre `à-fusionner` (une livraison de sujet exceptée), fusionner « puisque c'est corrigé » |",
  ], "fusionner, La règle");
  const verdict = entre(texte, "## Le verdict (régime 8)", "## La règle d'ascendance");
  exiger(verdict, [
    "qu'il contrôle **deux fois** : à l'éligibilité, avant toute mise à jour et toute CI ; puis juste avant l'appel de fusion, sur le sommet fusionné",
    "le renvoi dit « corriger, puis poser `à-relire` »",
    "Une mise à jour du capitaine (fusion de develop, index régénérés), une ou plusieurs fois, garde le verdict",
    "**Une sous-PR sautée ainsi garde son sujet** : `boucle.sh` lit la sortie 7 comme un sujet tenu, et les autres sous-PR de ce sujet attendent tant que la cause demeure",
    "Un calcul absent ou en panne : sortie 3, jamais un renvoi.",
    "n'est pas un renvoi : la PR est sautée (7), le Relecteur prévient l'architecte",
  ], "fusionner, Le verdict");
  // La sortie 7 garde le sujet : le skill dit ce que `boucle.sh` fait, pas une règle à part.
  assert.match(lire(`${C}/fusionner/scripts/boucle.sh`), /\b7\)/, "boucle.sh classe la sortie 7");
  const fin = entre(texte, "## Fin de passage", "## Ne jamais");
  exiger(fin, ["**Le capitaine n'archive aucune session**", "leur conducteur les relève et les nomme à l'architecte, qui archive (skill `chantier` § 6.6, `P-62`)", "supprime sa garde (`delete_trigger`, « Réveil de garde »), puis son lanceur l'archive"], "fusionner, Fin de passage");
  const miseEnPlace = entre(texte, "**`CAPITAINE_ID`**", "\n\n");
  assert.ok(!miseEnPlace.includes("`boucle.sh --reprendre`"), "le paragraphe CAPITAINE_ID ne cite plus `boucle.sh --reprendre` (mineur 9 de la PR 150)");
});

test("sujet en régime 8 : la session demande la relecture, la PR de réception aussi, la livraison sans relecture propre (A-92, A-98)", () => {
  const texte = lire(`${C}/sujet/SKILL.md`);
  exiger(entre(texte, "## Session de travail", "## Capitaine (automatique)"), ["jamais `à-fusionner`, que le Relecteur pose sur un verdict validé"], "sujet, Session de travail");
  const reception = entre(texte, "## Recevoir develop dans un sujet", "## Geler un chantier");
  exiger(reception, ["**La PR de réception n'est pas exemptée de relecture**", "rendu par `sujet.sh a-juger <sommet> <base>` : la résolution de la fusion, en entier, puis chaque retouche", "Et, en régime 8, un tour de relecture validé pour le sommet, contrôlé deux fois"], "sujet, Recevoir develop");
  assert.match(lire(`${C}/sujet/scripts/sujet.sh`), /a-juger\)/, "sujet.sh a la commande a-juger");
  exiger(entre(texte, "## Livrer", "## Clore un sujet livré"), ["le poser aussitôt, par `gh api repos/<dépôt>/issues/<n>/labels -f \"labels[]=à-fusionner\"` (`issue_write` si l'outil GitHub MCP est chargé) ; une livraison de sujet n'a pas de relecture propre", "Une livraison intermédiaire qui échoue à sa preuve redevient une PR ordinaire : `à-relire`", "; en régime 7, `regime-7.md`, « Les sujets » (la contre-revue d'abord, sur un chemin sensible)."], "sujet, Livrer");
});

test("l'architecte en régime 8 : le Relecteur lancé et relevé, l'arbitrage et le plafond, l'archivage, la repose en quatre gestes (A-83, A-89, A-99, P-62)", () => {
  const texte = lire(`${C}/architecte/SKILL.md`);
  exiger(entre(texte, "## 4. Lancer", "## 5. Le suivi"), ["Dans un dépôt dont `.claude/chaine.json` d'`origin/develop` porte la clé `relecture` (régime 8 ; avant la repose, aucun : § 8, point 2), **un Relecteur** se lance en même temps que le capitaine", "le Relecteur dans `Relecteurs:`"], "architecte § 4");
  exiger(entre(texte, "## 2. Tenir la carte", "## 3. Le grilling"), ["capitaines et Relecteurs lancés par l'architecte"], "architecte § 2");
  const suivi = entre(texte, "## 5. Le suivi", "## 6. Changer d'architecte");
  exiger(suivi, ["- **En régime 8, une PR livrée** ne se nomme ni au Relecteur ni à un capitaine", "**Il arbitre** une contestation sur une PR du conducteur", "**Il décide au plafond**", "capitaines (`role:capitaine`) et Relecteurs (`role:relecteur`) de ses dépôts, reconnus à leur titre", "**Archiver** (`P-62`).",
    "écrit sur la PR, puis dit au conducteur en une ligne : il redemande la relecture)",
    "et le produit en est informé en une ligne, le conducteur aussi, qui la dit à la fille (sur sa propre PR, il la suit) : l'auteur redemande la relecture, sans quoi la PR reste `à-reprendre`, hors de la file du Relecteur",
    "et supprimé d'abord ses réveils en attente (`list_triggers`, les entrées dont `persistent_session_id` est cette session, `delete_trigger`)",
    "celles de ses propres PR, l'architecte les archive lui-même, la PR fusionnée",
    "Au plafond d'une PR dont il est l'auteur, l'architecte écrit `Décision de plafond — …`",
    "avec son commentaire `Suite — <objet> — <ticket ou PR>`",
    "Un bloquant sur une règle de criticité haute reste décidé par le produit.",
    "l'architecte lit son niveau dans le fichier de la règle ; dans le doute, le produit décide",
    // Le périmètre figé (ticket 2) : le renvoi à § 5 pour la déclaration de ses PR de documentation.
    "documentation comprise (une PR de documentation déclare d'abord son périmètre, `docs/agents/chaine-de-production.md` § 5)",
  ], "architecte § 5");
  assert.ok(!suivi.includes("au plafond d'une PR de l'architecte, le produit décide"), "§ 5 ne renvoie plus au produit le plafond d'une PR de l'architecte");
  const adr = lire(`${C}/socle-chaine-de-production/references/adr/ADR_ALL_ARC-N-relecture-independante.md`);
  assert.ok(!adr.includes("le produit pour une PR de l'architecte"), "l'ADR ne renvoie plus au produit le plafond d'une PR de l'architecte");
  assert.ok(adr.includes("(le contenu de sa décision : skill `architecte`, § 5)"), "l'ADR renvoie à § 5");
  // Le périmètre figé (ticket 3, A-18) : au point 2, le Relecteur pose aussi `à-reprendre` sur un périmètre absent ou dépassé.
  const point2 = adr.split("\n").find((l) => l.startsWith("2. **Un Relecteur par dépôt**")) ?? "";
  assert.ok(point2.includes("Sur une PR de documentation sans déclaration de périmètre, ou qui touche un fichier hors de son périmètre, il pose aussi `à-reprendre`, sans lancer de session de relecture ni compter de tour (`Périmètre absent`, `Périmètre dépassé — <fichiers>`)."), "l'ADR, point 2 : le périmètre absent ou dépassé");
  assert.ok(suivi.indexOf("- **En régime 8, une PR livrée**") < suivi.indexOf("- **Une PR livrée, en régime 7 ou dans un dépôt sans la chaîne,**"), "le régime 8 d'abord, puis le régime 7 et le dépôt sans la chaîne");
  const repose = entre(texte, "## 8. La repose d'un dépôt au régime 8", "## Ne jamais");
  const points = repose.split("\n").filter((l) => /^\d\. /.test(l));
  assert.deepEqual(points.map((l) => l.slice(0, 3)), ["1. ", "2. ", "3. ", "4. "], repose);
  assert.ok(points[0].startsWith("1. **L'accord, une fois.**") && points[1].startsWith("2. **Le Relecteur**") && points[2].startsWith("3. **La PR de repose**") && points[3].startsWith("4. **Le capitaine relancé, les conducteurs relevés**"), "les quatre gestes d'A-99, dans l'ordre");
  exiger(points[2], ["la quatrième ADR du socle (`next-id.mjs ADR ALL ARC`, son identifiant à la place du placeholder `ADR_RELECTURE` de ces documents)", "ceux de `fusionner`, `sujet`, `relecture` et du socle, le gate `settings-json` compris", "le dernier de cette PR, écrit après son ouverture", "ouverte avant `depuis`, elle est relue et fusionnée en régime 7", "Elle retire `mcp__claude-code-remote__create_session` des `permissions.allow`"], "architecte § 8, point 3");
});

test("lancement.md : la phrase du régime coupée en deux, seule la moitié des dépôts à chaîne change (A-94, A-101) ; l'archivage d'un capitaine supprime sa garde d'abord (A-187 point 3)", () => {
  const lancement = lire(`${C}/architecte/references/lancement.md`);
  const ticket = lancement.split("## La session d'un ticket hors chantier")[1] ?? "";
  const prompt = ticket.match(/```text\n([\s\S]*?)```/)?.[1] ?? "";
  const huit = "Dans un dépôt qui a .claude/chaine.json, tu livres selon le régime que `sujet.sh demarrer` te donne : en régime 8 (sa ligne « régime 8 : relecture indépendante »), tu demandes la relecture comme elle le dit et comme § 5 le détaille, tu ne lances aucun relecteur et tu ne poses jamais `à-fusionner` ; une contestation d'un bloquant m'est écrite ; en régime 7, tu livres selon la ligne Label: du ticket.";
  const sansChaine = "Dans un dépôt sans .claude/chaine.json et sans `Label: contre-revue`, livrer, c'est écrire sur la PR, après ton dernier push, le commentaire `à-fusionner au sommet <sha>`";
  assert.ok(prompt.includes(huit), "la moitié des dépôts à chaîne, récrite");
  assert.ok(prompt.includes(sansChaine), "la moitié du dépôt sans la chaîne, telle quelle");
  assert.ok(prompt.indexOf(huit) < prompt.indexOf(sansChaine), "les deux moitiés dans l'ordre");
  assert.equal(prompt.split("tu livres selon la ligne Label: du ticket").length, 2, "« selon la ligne Label: » n'est plus dit qu'une fois, pour le régime 7");
  const ligne = ticket.split("\n").find((l) => l.startsWith("L'architecte y tient la place du conducteur.")) ?? "";
  assert.ok(ligne.includes("En régime 8, il ne contre-relit rien") && ligne.indexOf("En régime 8") < ligne.indexOf("contre-relit lui-même"), "la place du conducteur : le régime 8 d'abord");
  const apres = lancement.split("## Après le lancement")[1] ?? "";
  exiger(apres, ["- **Archiver un capitaine** du skill `fusionner`", "d'abord sa garde, `delete_trigger` sur le `trigger_id` que le capitaine a noté", "`list_triggers` et `delete_trigger` sur « Garde de la veille du capitaine » dont `persistent_session_id` est la session de ce capitaine, jamais sur le seul nom", "; puis `archive_session`."], "lancement.md, Après le lancement");
});

test("les documents posés sont ceux du régime 8 : la méthode, le fragment, le tracker, la conception, la criticité, la recette (A-93, A-87, P-62) ; décision du 2026-12-07 : `Relecture: double` exigée par le gate tickets au seul réglage `criticite`", () => {
  const cdp = lire(CDP);
  const roles = entre(cdp, "## 1. Les rôles", "## 2. Le cycle");
  // Motifs sans largeur de colonne : un reformatage par Prettier réaligne la table (ticket 126, décision 8).
  for (const r of [/^\| Relecteur +\| un par dépôt /m, /^\| Session de relecture +\| une par PR et par tour /m, /poser `à-fusionner` \(une livraison de sujet exceptée\) ;/]) assert.match(roles, r, `rôles : ${r}`);
  assert.ok(!roles.includes("Relecteur adversaire"), "le relecteur adversaire de la session qui code n'est plus un rôle");
  assert.ok(entre(cdp, "## 2. Le cycle", "## 3. Un ticket").includes("4 bis. **Relecture.** Toute PR, documentation comprise, est relue par une session de relecture que lance le Relecteur du dépôt ; la session qui l'a écrite ne se relit pas."), "le cycle porte la relecture");
  const s3 = entre(cdp, "## 3. Un ticket prêt pour agent", "## 4. Branches");
  exiger(s3, ["Sensibles: scripts/chaine/passer.sh, apps/api/src/auth/** — accord de <nom>, <AAAA-MM-JJ>", "Relecture: double # deux relectures, la seconde au même sommet quand la première valide ; exigée par le gate tickets d'un ticket ouvert qui cite une règle de criticité haute quand `relecture.double` vaut `criticite`, jamais au défaut `sensibles`", "**Fichiers sensibles : l'accord avant le code.**", "et jamais par la PR de cadrage"], "§ 3");
  assert.ok(!s3.includes("Label: contre-revue # obligatoire"), "§ 3 : `Label: contre-revue` n'est plus montré comme obligatoire");
  const s5 = entre(cdp, "## 5. Session fille", "## 6. Économie");
  const etapes = s5.split("\n").filter((l) => /^\d\. \*\*/.test(l));
  assert.deepEqual(etapes.map((l) => l.slice(0, l.indexOf("**", 5) + 2)), ["1. **Environnement.**", "2. **Réserver**", "3. **Lire**", "4. **Coder**", "5. **Demander la relecture.**", "6. **Sur `à-reprendre`**", "7. **Rendre la main**"]);
  exiger(etapes[4], ["La fille ne se relit pas et ne lance aucun relecteur", "la ligne que rend `node scripts/chaine/demande.mjs --session <la sienne> --conducteur <celle du conducteur>`, copiée telle quelle, seule dans son commentaire", "`À relire — sommet <sha> — Session: <id ou —> — Conducteur: <id ou —>`", "`node ~/.claude/plugins/marketplaces/maj/skills/chaine/fusionner/scripts/demande.mjs`", "**Jamais `à-fusionner`**", "le sha entier du dernier push"], "§ 5, étape 5");
  exiger(etapes[5], ["corriger chaque bloquant avec le test qui l'aurait attrapé, ou le contester sur la PR, `Contesté — <critère, fichier et ligne> — <raison>`", "`à-relire` posée avant de retirer `à-reprendre`", "qui arbitre (`Arbitrage — … — maintenu` ou `écarté`) et le lui écrit.", "**Un bloquant contesté attend son arbitrage** : la relecture se redemande une fois l'arbitrage écrit (maintenu : le bloquant corrigé d'abord), au même sommet si rien n'a été poussé, jamais avant", "la fille attend la décision, qu'on lui écrit, la suit, puis redemande la relecture : sans demande, la PR reste `à-reprendre`, hors de la file du Relecteur.", "une demande neuve, par le script (étape 5), au nouveau sommet"], "§ 5, étape 6");
  exiger(entre(cdp, "Renvoyée par le capitaine (`fusion-bloquée`)", "\n", ), ["une demande neuve par le script (étape 5) au nouveau sommet"], "§ 5, le renvoi");
  // Le périmètre figé (ticket 2, A-13) : les règles 1 à 3 et la partie auteur de la règle 4, mot pour mot, avec leur numéro.
  exiger(etapes[4], ["Périmètre, règle 1 : **Déclaration.** Avant sa première demande de relecture, l'auteur écrit un commentaire dont la première ligne est `Périmètre — <objet en une ligne>`, suivie de trois lignes : `Fichiers:` (chemins ou dossiers), `Décisions:` (identifiants des décisions et des ADR que la PR écrit, ou « aucune ») et `Sujets:`. Seul le dernier commentaire de cette forme compte, et aucun n'est jamais modifié : une déclaration fausse se corrige par une déclaration neuve, puis une nouvelle demande de relecture. Au tour 1, tout fichier du diff est couvert par la ligne `Fichiers:`.", "le Relecteur écrit `Périmètre absent`"], "§ 5, étape 5, périmètre");
  exiger(etapes[5], [
    "Périmètre, règle 2 : **Corrections.** Entre deux tours, les fichiers que l'auteur modifie sont ceux de la ligne `Fichiers:` et ceux que nomme un bloquant du dernier verdict refusé. Dans ces fichiers, il ne corrige que les constats de ce verdict. Il peut aussi clarifier un passage que le verdict nomme sous « Écartés au tri » avec le motif « faux », sans en changer le sens : par exemple citer la règle qui justifie une définition, ou écrire le résultat attendu d'une commande de preuve.",
    "Périmètre, règle 3 : une décision, un fait ou une ADR que la déclaration ne nomme pas est un bloquant. Sa correction est le retrait, jamais l'ajout de ce qui manque autour.",
    "Périmètre, règle 4 : **Suite.** Ce qui est retiré, ou ce qu'un constat révèle hors du périmètre, s'écrit dans un ticket ou dans une autre PR. L'auteur le cite sur la PR courante par un commentaire `Suite — <objet> — <ticket ou PR>`.",
    "`Périmètre dépassé — <fichiers>`",
  ], "§ 5, étape 6, périmètre");
  // Le réveil de secours (A-86) : ses cinq cas, dans l'ordre.
  const secours = entre(etapes[6], "**le réveil de secours**", "Puis s'arrêter");
  const cas = ["si la PR porte `à-reprendre`", "`fusion-bloquée` sans `à-relire`, lire le renvoi du capitaine", "aucune des quatre étiquettes", "`à-relire` depuis plus de trois heures sans distribution", "sinon rien, et le réarmer une fois"];
  const rangs = cas.map((c) => secours.indexOf(c));
  assert.ok(rangs.every((r) => r >= 0) && rangs.every((r, i) => i === 0 || r > rangs[i - 1]), `réveil de secours : ${cas.join(" / ")}, dans l'ordre`);
  exiger(secours, ["l'écrire au conducteur (un Relecteur arrêté)", "un `send_later` à 120 minutes (le second réveil, à quatre heures, voit le cas des trois heures), à chaque demande de relecture et à chaque contestation"], "réveil de secours");
  assert.ok(!s5.includes("Revue de ticket** (skill"), "§ 5 : la fille ne joue plus la revue de ticket");
  exiger(cdp, ["**Le conducteur nomme ensuite ses filles et leurs sessions de relecture à l'architecte**", "`à archiver : <session>, <ticket>, <coût>`"], "Relevé des coûts");
  const fragment = lire(`${C}/socle-chaine-de-production/references/fragments/claude-md-fusion.md`);
  exiger(fragment, ["- **Relecture indépendante.**", "**la session qui code ne se relit pas** et ne pose jamais `à-fusionner`", "`node scripts/chaine/demande.mjs --session <id> --conducteur <id ou —>`", "déclare d'abord son périmètre"], "fragment fusion");
  assert.ok(!fragment.includes("remettre `à-fusionner`") && !fragment.includes("Avant le label, toute PR qui réalise un ticket passe la **revue de ticket**"), "fragment : plus de revue par l'auteur ni de label remis par lui");
  exiger(lire(`${C}/tickets/references/agents/issue-tracker.md`), ["3. **Livrer, c'est demander la relecture**", "puis poser `à-relire` (sous-PR de sujet comprise) ; jamais `à-fusionner`"], "issue-tracker.md");
  exiger(lire("skills/monorepo/socle-monorepo/references/methode/conception.md"), ["la revue d'une PR est celle d'une **session de relecture** que son auteur ne contrôle pas", "Sans cette chaîne : avant le commit qui clôt une feature"], "conception.md");
  exiger(lire(`${C}/criticite/SKILL.md`), ["la relecture de la PR le relève (axe « Règles métier », critère `D8`)"], "criticite");
  exiger(lire(`${C}/recette-humaine/SKILL.md`), ["relecture demandée par `à-relire`", "correctif, relecture demandée (`à-relire`"], "recette-humaine");
  // La forme de la demande ne vit que dans `demande.mjs` : `github.sh`, dont les messages `renvoyer.sh` et `sujet.sh demarrer` font écrire la demande, nomme la commande.
  const github = lire(`${C}/fusionner/scripts/github.sh`);
  assert.ok(github.includes("node scripts/chaine/demande.mjs --session"), "github.sh : la commande, jamais la forme");
  assert.ok(!github.includes("À relire — sommet <sha>"), "github.sh : la commande, jamais la forme");
});

test("les textes nomment la commande de la demande, la forme une fois à l'étape 5 ; l'état d'une fille se lit avant de lui écrire (ticket 104, A-235, A-236, A-241)", () => {
  const cdp = lire(`${C}/socle-chaine-de-production/references/docs-agents/chaine-de-production.md`);
  const FORME = "À relire — sommet <sha>";
  const fichiers = {
    fragment: lire(`${C}/socle-chaine-de-production/references/fragments/claude-md-fusion.md`),
    tracker: lire(`${C}/tickets/references/agents/issue-tracker.md`),
    sujet: lire(`${C}/sujet/SKILL.md`),
    chantier: lire(`${C}/chantier/SKILL.md`),
    architecte: lire(`${C}/architecte/SKILL.md`),
  };
  for (const [nom, t] of Object.entries(fichiers)) assert.ok(!t.includes(FORME), `${nom} : la commande, jamais la forme`);
  assert.equal(cdp.split(FORME).length - 1, 1, "chaine-de-production.md : la forme une fois");
  const s5 = entre(cdp, "## 5. Session fille", "## 6. Économie");
  assert.ok(s5.includes(FORME) && s5.split("\n").find((l) => l.includes(FORME)).startsWith("5. **Demander la relecture.**"), "la forme est à l'étape 5");
  const D = "node scripts/chaine/demande.mjs";
  exiger(fichiers.fragment, [`${D} --session <id> --conducteur <id ou —>`], "fragment");
  exiger(fichiers.tracker, [`${D} --session <la sienne> --conducteur <celle du conducteur, ou —>`], "issue-tracker");
  exiger(entre(fichiers.sujet, "**La PR de réception n'est pas exemptée de relecture**", "La session de relecture lit"), [`${D} --session <la sienne> --conducteur <celle du conducteur, ou —>`], "sujet, réception");
  exiger(entre(fichiers.chantier, "5. « Lancer »", "`Phase: 3-specs-en-fusion`"), [`${D} --session <la sienne> --conducteur —`], "chantier, cadrage");
  const suivi = entre(fichiers.chantier, "## 6. Suivi (à chaque réveil ; à chaque tour, le gel puis son contexte)", "## Arrêter un chantier");
  const p3 = entre(suivi, "3. Une PR renvoyée", "4. Une question de fille");
  exiger(p3, ["`get_session`", "relancer une fille sur la branche de la PR"], "chantier § 6, point 3");
  assert.ok(p3.indexOf("get_session") < p3.indexOf("send_message"), "point 3 : get_session avant send_message");
  const reveil = entre(suivi, "- **À chaque réveil**, les PR ouvertes", "Une ligne `Relecture en panne`");
  exiger(reveil, ["`get_session`", D], "chantier § 6, point 5, à chaque réveil");
  assert.ok(reveil.indexOf("get_session") < reveil.indexOf("send_message"), "à chaque réveil : get_session avant send_message");
  assert.ok(reveil.indexOf(D) < reveil.indexOf("puis `à-relire`"), "la demande par le script avant à-relire");
  const arch = fichiers.architecte;
  exiger(entre(arch, "- **En régime 8, une PR livrée**", "- **Une PR livrée, en régime 7"), [`${D} --session <la sienne> --conducteur —`, `${D} --branche <tête de la PR> --session — --conducteur —`], "architecte, PR livrée");
  exiger(entre(arch, "**S'ouvre sans question**", "En régime 7, l'architecte"), [`${D} --session <la sienne> --conducteur —`], "architecte, PR de documentation");
  exiger(entre(arch, "- **En régime 8**, une PR étrangère", "\n"), [`${D} --branche <tête de la PR> --session — --conducteur —`, "à-relire"], "architecte, PR étrangère");
  const etrangere = entre(arch, "- **En régime 8**, une PR étrangère", "\n");
  exiger(etrangere, ["**Une PR de fourche**, dans les deux régimes", "`head.repo.full_name` différent de `base.repo.full_name`, ou `head.repo` nul", "ne reçoit ni demande, ni `à-relire`, ni `à-fusionner`", "`git fetch origin pull/<n>/head:<branche>`, puis `git push origin <branche>`", "ouvre depuis elle une PR neuve qui cite la première", "elle est relue comme toute PR écrite par une personne", `${D} --branche <branche> --session — --conducteur —`], "architecte, PR de fourche");
  assert.ok(etrangere.indexOf("puis pose `à-relire`, jamais `à-fusionner`") < etrangere.indexOf("**Une PR de fourche**"), "la phrase de la fourche vient après celle d'aujourd'hui");
});

test("le gabarit du contrat porte la clé relecture, lue par le capitaine telle quelle ; la phrase des clés du socle les compte (A-100, A-108, A-128) ; décision du 2026-12-07 : `double` et `plafondTours` à leurs défauts", async () => {
  const gabarit = JSON.parse(lire(`${C}/socle-chaine-de-production/references/chaine.json`));
  assert.deepEqual(gabarit.relecture, { depuis: "{{DEPUIS}}", mode: "suspendue", delai: 120, ordinaire: { modele: "opus", effort: "medium" }, sensible: { modele: "opus", effort: "high" }, documentationSimple: true, securityReview: "pr", passeDeForme: 10, double: "sensibles", plafondTours: { documentation: 2, code: 3 } });
  assert.match(gabarit.$comment, /`relecture` : la relecture indépendante/);
  const { lireCleRelecture } = await import(pathToFileURL(join(RACINE, `${C}/fusionner/scripts/revue-exigee.mjs`)).href);
  const pose = JSON.stringify({ ...gabarit, relecture: { ...gabarit.relecture, depuis: "2026-11-22T08:00:00Z" } });
  assert.deepEqual(lireCleRelecture(pose), { depuis: Date.parse("2026-11-22T08:00:00Z"), documentationSimple: true, securityReview: "pr", suspendue: true }, "le gabarit, `depuis` substitué, se lit (relecture suspendue)");
  assert.equal(lireCleRelecture(JSON.stringify(gabarit)), "illisible", "un `{{DEPUIS}}` oublié se lit illisible : aucune PR n'entre, du côté sûr");
  // Les valeurs par défaut du Relecteur sont celles du gabarit d'avant `documentationSimple: true` et l'effort élevé (P-64) : un contrat sans la sous-clé garde son comportement (spec `cout-relecture`, A-2).
  assert.ok(lire(`${C}/relecteur/scripts/relecteur.mjs`).includes("const DEFAUTS = { delai: 120, ordinaire: { modele: 'opus', effort: 'medium' }, sensible: { modele: 'opus', effort: 'xhigh' }, documentationSimple: false, securityReview: 'pr', double: 'sensibles', plafondTours: { documentation: 2, code: 3 } };"));
  const A4 = "à passer à `livraison` une fois un outil d'analyse externe (Aikido, par exemple) branché sur le dépôt et lancé sur chaque PR ; d'ici là, `pr`";
  const S4 = `${C}/socle-chaine-de-production`;
  for (const f of [`${S4}/references/chaine.json`, `${S4}/references/CONTENU.md`, `${S4}/references/docs-agents/chaine-de-production.md`, `${S4}/references/adr/ADR_ALL_ARC-N-relecture-independante.md`]) assert.ok(lire(f).includes(A4), `${f} : la phrase de A-4`);
  const adr = lire(`${S4}/references/adr/ADR_ALL_ARC-N-relecture-independante.md`);
  const point9 = adr.slice(adr.indexOf("9. **La relecture simple"), adr.indexOf("10. "));
  assert.ok(point9.includes("posée par le gabarit du contrat") && !point9.includes("sur option"), "ADR, point 9 : posée par le gabarit, plus « sur option »");
  const skillSocle = lire(`${S4}/SKILL.md`);
  assert.ok(skillSocle.includes("effort élevé dans le gabarit") && !skillSocle.includes("effort extra"), "SKILL.md : l'effort élevé du gabarit");
  const NOMBRES = ["Une", "Deux", "Trois", "Quatre", "Cinq", "Six", "Sept", "Huit", "Neuf", "Dix"];
  const ORDINAUX = ["", "", "", "", "", "", "", "huitième", "neuvième", "dixième", "onzième"];
  const cles = Object.keys(gabarit).filter((k) => k !== "$comment");
  const contenu = lire(`${C}/socle-chaine-de-production/references/CONTENU.md`);
  assert.ok(contenu.includes(`${NOMBRES[cles.length - 1]} clés, et rien d'autre, que les skills d'exploitation lisent`), `CONTENU.md : « ${NOMBRES[cles.length - 1]} clés » (${cles.join(", ")})`);
  assert.ok(contenu.includes(`Une ${ORDINAUX[cles.length]}, facultative et absente du gabarit : \`preparerCapitaine\``), "CONTENU.md : la clé facultative vient après");
  assert.ok(contenu.includes("et la **relecture indépendante** (`relecture` :"), "CONTENU.md : la clé relecture décrite dans la phrase");
  const socle = lire(`${C}/socle-chaine-de-production/SKILL.md`);
  // Chaque placeholder des gabarits du socle est déclaré dans la liste du skill (ou à l'étape des ADR).
  const declares = new Set([...(/substituer les placeholders ([^\n]*)\./.exec(socle)?.[1].matchAll(/\{\{([A-Z_]+)\}\}/g) ?? [])].map((m) => m[1]).concat("N"));
  const { execFileSync } = await import("node:child_process");
  const fichiers = execFileSync("git", ["ls-files", "-co", "--exclude-standard", `${C}/socle-chaine-de-production/references`], { cwd: RACINE, encoding: "utf8" }).split("\n").filter(Boolean).filter((f) => existsSync(join(RACINE, f)));
  const employes = new Set(fichiers.flatMap((f) => [...lire(f).matchAll(/\{\{([A-Z_]+)\}\}/g)].map((m) => m[1])));
  assert.deepEqual([...employes].filter((p) => !declares.has(p)).sort(), [], "placeholders employés et non déclarés dans SKILL.md");
  exiger(socle, ["`{{DEPUIS}}` vaut l'instant de la pose, en UTC : `date -u +%Y-%m-%dT%H:%M:%SZ`", "puis l'« Étape 0 — poser » du skill `relecture`, lue et suivie de même dans son fichier, `~/.claude/plugins/marketplaces/maj/skills/chaine/relecture/SKILL.md`", "une entrée qui pré-approuve `create_session` quand `.claude/chaine.json` porte la clé `relecture`"], "socle SKILL.md");
  assert.ok(lire(`${C}/relecture/SKILL.md`).includes("## Étape 0 — poser"), "le skill relecture a son étape 0");
});

test("relecteur : la sortie 6 nomme `gh` absent, dans le skill (« Les sorties ») et dans l'en-tête du script (ticket 122, A-203)", () => {
  const ligne6 = lire(`${C}/relecteur/SKILL.md`).split("\n").find((l) => l.startsWith("| 6 |"));
  assert.match(ligne6 ?? "", /`gh` ou `flock` manque[^|]*l'architecte, et s'arrêter/);
  assert.ok(plat(lire(`${C}/relecteur/scripts/relecteur.mjs`).split("\n").slice(90, 108).join(" ").replace(/\/\/ ?/g, "")).includes("`gh` absent"), "en-tête : `gh` absent");
});

test("fusionner/SKILL.md : « Renvoyer une PR » lit l'état de la session avec `get_session` avant `send_message`, et nomme le conducteur si elle est archivée (ticket 106, A-236)", () => {
  const section = entre(lire(`${C}/fusionner/SKILL.md`), "## Renvoyer une PR", "## Fin de passage");
  const huit = section.slice(section.indexOf("**Régime 8**"));
  assert.ok(huit.includes("get_session") && huit.indexOf("get_session") < huit.indexOf("send_message"), section);
  assert.match(huit, /Archivée ou introuvable[^.]*conducteur/);
});

test("fusionner/SKILL.md : la boucle relancée relit les passages interrompus, une action manuelle pendant son démarrage serait lue comme un passage mort, la boucle du même capitaine termine un verrou tué (ticket 107, A-245)", () => {
  const texte = lire(`${C}/fusionner/SKILL.md`);
  exiger(entre(texte, "**Réveil de garde.**", "Suivre le journal avec un `Monitor`"), ["La boucle relancée relit au démarrage les passages interrompus", "`FUSIONNÉE (passage interrompu, relue sur GitHub au démarrage de la boucle)`", "termine leur commentaire de passage s'ils sont de son `CAPITAINE_ID`", "une PR illisible (GitHub en panne) garde le témoin et son commentaire", "un témoin d'un autre `CAPITAINE_ID` est retiré sans terminer son commentaire"], "Réveil de garde, point 3");
  exiger(entre(texte, "- **Arrêter la veille (`TaskStop`)", "- **Rouge réelle ou instable"), ["Une action manuelle jouée pendant le démarrage de la boucle serait lue comme un passage mort"], "Arrêter la veille avant toute action manuelle");
  exiger(entre(texte, "- **Plusieurs capitaines**", "Commentaires illisibles à la relecture"), ["**sauf si la boucle du même capitaine redémarre avant : elle le termine**"], "Plusieurs capitaines");
  exiger(lire(`${C}/fusionner/references/CONTENU.md`), ["Un passage interrompu se relit sur GitHub (A-245, ticket 107", "La fusion vit sur GitHub, la ligne meurt avec le processus"], "CONTENU.md");
});

test("relecteur/SKILL.md et fusionner/references/CONTENU.md : un tour refusé n'annonce son refus qu'avec tous ses verdicts, à l'échéance, ou une attendue morte ou au plafond (ticket 118, A-265 (1), A-269, A-270)", () => {
  const texte = lire(`${C}/relecteur/SKILL.md`);
  assert.ok(texte.split("\n").length <= 200, "relecteur/SKILL.md sous 200 lignes");
  exiger(entre(texte, "## À chaque réveil", "## L'état des sessions"), ["`rien` avec la raison `attente` (règles 1, 4 et 5) : « L'état des sessions »"], "la table des gestes");
  interdire(texte, ["`rien` avec la raison `attente` (règle 5)"], "relecteur/SKILL.md");
  exiger(entre(texte, "## L'état des sessions", "## Les lignes"), ["Il se lit par `get_session`, pour les règles 1, 4, 5 et 6 seulement : les `preferees` d'un geste `distribuer`, et, pour chaque PR que la passe range en règle 5 (`reecrire`, ou `rien` avec la raison `attente`) ou en règle 1 ou 4 (`rien` avec la raison `attente` : un tour refusé qui attend ses verdicts), chaque session attendue,", "En règle 1 ou 4, une attendue `morte` ou `plafond` finit l'attente : `jouer <n> --sessions <fichier>` annonce le refus ; `couple` ne la finit pas."], "L'état des sessions");
  exiger(entre(texte, "## Les lignes", "## Les messages des sessions de relecture"), ["Un tour refusé ne s'annonce qu'avec tous ses verdicts sur la PR", "ou à l'échéance de l'attente, ", "(sans le verdict de <id>[, <id>…])", "Un verdict écrit après l'annonce, avant la distribution suivante, compte contre le tour, mais aucune ligne ne part de plus"], "Les lignes");
  exiger(entre(lire(`${C}/fusionner/references/CONTENU.md`), "## `scripts/verdict.mjs`, `scripts/decision-relecteur.mjs`", "\n## "), ["Un tour refusé n'annonce son refus qu'avec tous ses verdicts (`A-265` (1), `A-269`, `A-270`)"], "CONTENU.md");
});

test("le plafond du conducteur se lit à chaque tour, par lui et par l'architecte ; sa relève, d'office au premier moment calme, suit des gestes écrits (ticket 102, A-237, A-241 (1), (2), P-63 (3))", () => {
  const texte = lire(`${C}/chantier/SKILL.md`);
  const arch = lire(`${C}/architecte/SKILL.md`);
  assert.ok(texte.split("\n").length <= 200 && arch.split("\n").length <= 200, "chaque skill sous 200 lignes");
  const suivi = entre(texte, "## 6. Suivi (à chaque réveil ; à chaque tour, le gel puis son contexte)", "## Arrêter un chantier");
  const p0 = entre(suivi, "0. **Ordre d'un tour", "0 bis. **Réarmer.**");
  exiger(p0, ["à chaque tour, quel qu'en soit le motif** (réveil, ligne, message)", "`get_session` sans argument, `context_usage.used_tokens` comparé à `contextePilote`", "`used_tokens: 0` ; le contrôle vaut à partir du deuxième tour, et le premier tour se tient court"], "chantier § 6, point 0");
  assert.ok(p0.includes("le gel d'abord") && p0.indexOf("le gel d'abord") < p0.indexOf("son propre contexte") && p0.indexOf("son propre contexte") < p0.indexOf("Puis le motif du tour"), "le gel, puis le contexte, puis le motif");
  exiger(entre(suivi, "0 bis. **Réarmer.**", "\n1. "), ["Première action du réveil libre, son contexte lu"], "chantier § 6, point 0 bis");
  const p1b = entre(suivi, "1 bis. **Plafonds.**", "\n2. **Une fille `blocked`**");
  exiger(p1b, ["Le sien se relève à chaque tour (point 0), celui des filles à chaque réveil.", "le conducteur continue jusqu'au premier moment calme, puis passe la main.", "Le contexte du conducteur se relève à chaque tour (point 0) ; celui des filles à chaque réveil, soit toutes les 45 minutes : une fille peut dépasser un peu avant d'être vue."], "chantier § 6, point 1 bis, cadences");
  const releve = entre(p1b, "   - Le conducteur au plafond", "   - Une session déjà inscrite");
  const g = (n, fin) => entre(releve, `     ${n}. **`, fin);
  exiger(releve, ["la décision `relève d'office`", "Au premier moment calme (aucune de ses propres PR en relecture, aucune vague en cours de lancement), la relève, en gestes, le produit informé en une ligne :"], "la relève, d'office");
  assert.ok(releve.indexOf("Au premier moment calme") < releve.indexOf("     1. **"), "le moment calme avant le geste 1");
  exiger(g(1, "     2. **"), ["`## Passation`", "**ses propres PR ouvertes**", "**sa ligne de coût**", "aussi écrite dans le fichier de coûts du chantier", "le prompt de son successeur", "`sujet.sh carte <nom>`", "supprime ses propres réveils (`list_triggers`, `delete_trigger`)", "écrit « relève prête » à l'architecte", "finit son tour sans autre geste"], "relève, geste 1");
  exiger(g(2, "     3. **"), ["Dans un programme, l'architecte lance le conducteur de suite", "« conducteur de suite de <ancien> »", "Sans programme, le produit l'ouvre depuis l'application", "en mode « Auto »"], "relève, geste 2");
  exiger(g(3, "     4. **"), ["la ligne `Conducteur:` de la fiche à son libellé (`sujet.sh carte` ; relevé le jour même, il ajoute un rang, « conducteur <chantier> du <date> (2) » : jamais le libellé de l'ancien", "son identifiant écrit à chaque fille en vie (`send_message`, après `get_session` sur elle)", "les PR ouvertes de l'ancien passent à lui", "l'ancien est nommé « à archiver »", "après la reprise"], "relève, geste 3");
  const g4 = g(4, "     5. **");
  exiger(g4, ["« Relecteur <id> à archiver : relève du conducteur »", "attend que `get_session` le dise archivé, puis en lance un neuf"], "relève, geste 4");
  assert.ok(g4.indexOf("attend que `get_session` le dise archivé") < g4.indexOf("en lance un neuf"), "archivé avant le neuf");
  exiger(g(5, "     6. **"), ["les demandes déjà écrites qui le nomment ne se récrivent pas", "« send_message en échec vers <session> »", "l'architecte en relaie le texte, tel quel, au conducteur de suite"], "relève, geste 5");
  exiger(releve.slice(releve.indexOf("     6. **")), ["Tu es le conducteur de suite du chantier <nom>, sans programme : tu succèdes au conducteur <libellé de l'ancien>, relevé au plafond de son contexte", "tes filles en ont besoin", "« écris-le-moi (send_message) » remplacé par « dis-le dans ta réponse »", "« écris-moi (send_message) » remplacé par « dis dans ta première réponse »", "Nomme-le-moi à archiver avec ton prédécesseur, attends que get_session le dise archivé, puis lance un Relecteur neuf"], "relève, geste 6 et son prompt");
  exiger(entre(texte, "2. **Carte trouvée**", "\n3. **Rien trouvé**"), ["Conducteur de suite", "geste 3"], "chantier § 0, point 2");
  exiger(entre(texte, "## Ne jamais", "\n- Mener un grilling"), ["une fille se signale et le produit décide ; le conducteur passe la main au premier moment calme, sans s'interrompre."], "chantier, Ne jamais");
  // « premier moment calme » : aux points 1 bis (cadence, relève) et à « Ne jamais » seulement.
  assert.deepEqual(suivi.split("\n").filter((l) => l.includes("premier moment calme")).map((l) => l.slice(0, 18)), ["1 bis. **Plafonds.", "   - Le conducteur"], "« premier moment calme » : seulement dans le point 1 bis");
  assert.ok(!releve.includes("à trancher"), "pour le conducteur, la décision n'est pas « à trancher »");
  // L'architecte.
  const plafond = entre(arch, "- **Un plafond signalé par un conducteur**", "\n- **En régime 8, une PR livrée**");
  exiger(plafond, ["celui d'un conducteur, une ligne d'information au produit : la relève se fait d'office", "Sur « relève prête », il lance le conducteur de suite", "« conducteur de suite de <ancien> »", "relaie, tel quel, au conducteur de suite le texte d'une ligne en échec vers l'ancien"], "architecte, plafond d'un conducteur");
  const vie = entre(arch, "- **Contrôle de vie.**", "**Archiver** (`P-62`)");
  exiger(vie, ["**le contexte de chaque conducteur**", "comparé à `contextePilote` de `.claude/chaine.json` d'`origin/develop` de son dépôt (sans la clé, 400 000)", "absent de `## Dépassements` de la carte du chantier sous le libellé de ce conducteur, il se traite comme un plafond signalé par le conducteur", "L'architecte, lui, n'a toujours pas de plafond (`P-25`)"], "architecte, contrôle de vie");
  assert.ok(vie.indexOf("`session_status` qui finit par `RUNNING`") < vie.indexOf("le contexte de chaque conducteur"), "le contexte vient après les quatre signes");
  exiger(entre(arch, "**Archiver** (`P-62`)", "\n**Un skill absent**"), ["après avoir lu par `get_session` qu'elle a fini (`completed`, aucune PR ouverte qui l'attende), et supprimé d'abord ses réveils en attente (`list_triggers`, les entrées dont `persistent_session_id` est cette session, `delete_trigger`) : un réveil de secours qui sonne réveille une session archivée ; jamais une session qui attend une réponse. **Un conducteur relevé** s'archive sur sa ligne « à archiver », ses PR ouvertes passées au conducteur de suite : elles ne l'attendent plus, et son coût est déjà dans `## Passation` et dans le fichier de coûts du chantier. Le Relecteur"], "architecte, Archiver");
  exiger(entre(arch, "## Ne jamais", "\n- Proposer de passer la main"), ["Interrompre une session pour un plafond : une fille se signale et le produit décide ; le conducteur passe la main d'office au premier moment calme, sans s'interrompre."], "architecte, Ne jamais");
  exiger(entre(lire(`${C}/tickets/references/gabarits/carte.map.md`), "## Dépassements", "## Journal"), ["le plafond d'une fille se signale, le produit décide, et sa décision s'écrit ici ; pour le conducteur, la décision est « relève d'office » dès la ligne écrite."], "carte.map.md, Dépassements");
});

test("le conducteur apprend ce qu'une PR attend de lui par une ligne, agit au tour qu'elle ouvre, et ne s'abonne à aucune PR (ticket 100, A-233, A-241 (1))", () => {
  const texte = lire(`${C}/chantier/SKILL.md`);
  assert.ok(texte.split("\n").length <= 200, "chantier sous 200 lignes");
  exiger(entre(texte, "Puis : la vague dans la carte", "\n\n**Dernière vague**"), ["**Pas d'attente active**", "point 0 ter"], "chantier § 5, attente");
  const suivi = entre(texte, "## 6. Suivi (à chaque réveil ; à chaque tour, le gel puis son contexte)", "## Arrêter un chantier");
  const p = entre(suivi, "0 ter. **Ce qui réveille le conducteur.**", "\n1. ");
  exiger(p, [
    "Son réveil de 45 minutes (point 0 bis), et les lignes des sessions",
    "une session au repos se réveille",
    "le Relecteur", "une fille (`Contesté — …`)", "l'architecte", "le capitaine, **en réponse seulement**",
    "Ne réveillent pas : une distribution (`Relecture — tour …`)", "n'envoie aucune ligne et n'attend aucun geste",
    "sur ses propres PR (`Conducteur: —`)", "un renvoi du capitaine (`fusion-bloquée`)",
    "le réveil de 45 minutes reste armé tel quel",
  ], "chantier § 6, point 0 ter, ce qui réveille");
  exiger(p, ["**Une ligne reçue se traite dans le tour qu'elle ouvre**"], "chantier § 6, point 0 ter, le tour de la ligne");
  const reveille = p.slice(0, p.indexOf("Ne réveillent pas"));
  const pas = p.slice(p.indexOf("Ne réveillent pas"), p.indexOf("**Une ligne reçue"));
  assert.ok(!reveille.includes("au réveil suivant") && pas.includes("au réveil suivant"), "« au réveil suivant » ne vaut que pour ce qui ne réveille pas");
  exiger(reveille, ["sur ses propres PR par la ligne `Session:` de la demande, sur celles d'une fille par `Conducteur:`", "une demande `À relire` modifiée et écartée, la ligne de `signaler` à `Session:` et `Conducteur:` de la demande"], "chantier § 6, point 0 ter, les lignes du Relecteur");
  exiger(pas, ["la note « Même contenu » (`noter`, aucune ligne : l'étiquette est déjà en place)"], "chantier § 6, point 0 ter, la note « Même contenu »");
  const tour = p.slice(p.indexOf("**Une ligne reçue"));
  const [gel, ctx, ligne] = ["le gel d'abord", "son propre contexte", "la ligne, lue à la source"].map((s) => tour.indexOf(s));
  assert.ok(gel >= 0 && gel < ctx && ctx < ligne, "le gel, puis le contexte, puis la ligne lue à la source");
  exiger(tour, ["les commentaires de la PR, jamais le texte de la ligne seul"], "chantier § 6, point 0 ter, à la source");
  exiger(p, ["**Il ne s'abonne à aucune PR** (`subscribe_pr_activity`)", "chaque événement, CI comprise, serait un tour, donc du contexte contre son plafond (point 1 bis)", "une PR ne livre ses événements qu'à une session à la fois"], "chantier § 6, point 0 ter, aucun abonnement");
  exiger(entre(texte, "## Ne jamais", "\n- Mener un grilling"), ["S'abonner aux événements d'une PR (`subscribe_pr_activity`) : les lignes des sessions le réveillent."], "chantier, Ne jamais");
  assert.equal(texte.split("\n").filter((l) => l.includes("subscribe_pr_activity")).length, 2, "subscribe_pr_activity : le point 0 ter et « Ne jamais » seulement");
});

test("un message dont l'ordre compte part avec priority next, jamais now, et son auteur vérifie à la source (ticket 103, A-238)", () => {
  const arch = lire(`${C}/architecte/SKILL.md`);
  const texte = lire(`${C}/chantier/SKILL.md`);
  assert.ok(arch.split("\n").length <= 200 && texte.split("\n").length <= 200, "chaque skill sous 200 lignes");
  const puce = entre(arch, "- **Un message dont l'ordre compte.**", "\n- **En régime 8, une PR livrée**");
  exiger(puce, [
    "part avec `priority: \"next\"`", "attendre une fusion avant d'ouvrir une PR", "changer la base d'une branche", "retirer un ticket d'une vague", "ne pas pousser",
    "Tout autre message part sans `priority`.",
    "**Jamais `priority: \"now\"`** pour empêcher un geste", "arrêter une session passe par `interrupt_session`", "hors Relecteur, qui ne s'arrête que par l'archivage (`A-229`)",
    "n'est pas une règle neuve : il nomme le travail",
    "**Après l'envoi**", "le geste se lit à la source (la PR, `git ls-remote`), jamais sur la réponse seule", "se fait défaire par la même voie (un message)", "se note au journal de la carte",
  ], "architecte § 5, un message dont l'ordre compte");
  assert.equal(puce.split("\n").length, 1, "une seule puce");
  const suivi = entre(texte, "## 6. Suivi", "## Arrêter un chantier");
  const p4 = entre(suivi, "4 bis. **Un message dont l'ordre compte**", "\n5. ");
  exiger(p4, ["`priority: \"next\"`, jamais `now`", "vérifie ensuite à la source", "`architecte/SKILL.md` § 5"], "chantier § 6, point 4 bis");
  assert.ok(!p4.includes("interrupt_session"), "le point 4 bis ne nomme pas interrupt_session");
  assert.ok(suivi.indexOf("\n4. Une question de fille") < suivi.indexOf("4 bis.") && suivi.indexOf("4 bis.") < suivi.indexOf("\n5. "), "4 bis entre 4 et 5");
});

test("chantier § 7 : un ticket d'après la livraison part de develop, la carte avance par PR de documentation vers develop, les branches restantes s'écrivent dans la carte (ticket 108, A-246, A-247, A-256 (6))", () => {
  const texte = lire(`${C}/chantier/SKILL.md`);
  assert.ok(texte.split("\n").length <= 200, "le skill sous 200 lignes");
  const s7 = entre(texte, "## 7. Phase 5 — livraison", "## Ne jamais");
  const p1 = entre(s7, "\n1. ", "\n2. ");
  exiger(p1, [
    "**Après la livraison**", "ne reçoit plus de PR, quelle que soit la phase de sa carte",
    "un ticket ajouté au chantier ensuite part de `develop`", "sa PR vise `develop` (`hors-sujet`)",
    "la carte vit sur `develop` et avance par des PR de documentation vers `develop`",
    "sans passer en `6-nettoyage` avant la fin (point 4)", "Rouvrir le sujet est un geste écrit (`sujet.sh ouvrir <nom>`), jamais un automatisme.",
  ], "chantier § 7, point 1");
  const p4 = s7.slice(s7.indexOf("\n4. "));
  exiger(p4, [
    "« refusée par le proxy de la session (HTTP 403) »",
    "Les branches qu'il n'a pas pu supprimer (sortie 3 de `clore`, proxy) s'écrivent dans la carte, dans cette même PR, à la ligne `Branches à supprimer d'un poste local :`",
    "se nomment dans sa ligne de fin à l'architecte (sans programme, au produit)",
  ], "chantier § 7, point 4");
  assert.ok(p4.indexOf("`Phase: fini` dans la carte, par une PR docs vers develop") < p4.indexOf("`Branches à supprimer d'un poste local :`"), "la ligne vient avec la PR de `Phase: fini`");
});

test("une carte ne nomme une session que par son libellé, et la retrouve par list_sessions et ses étiquettes, jamais par un identifiant écrit dans la carte (ticket 111, P-67 (1), A-275)", () => {
  const carte = lire(`${C}/tickets/references/gabarits/carte.map.md`);
  const programme = lire(`${C}/tickets/references/gabarits/programme.md`);
  // A-275 (4) : aucun `session_id` dans les deux gabarits, ligne `Responsable:` comprise.
  for (const [nom, g] of [["carte.map.md", carte], ["programme.md", programme]]) assert.ok(!g.includes("session_id"), `aucun session_id dans ${nom}`);
  exiger(entre(carte, "## Fiche", "## Decisions-so-far"), [
    "Responsable: {{la personne qui répond du chantier — un nom de personne, jamais l'identifiant d'une session}}",
    "Architecte: {{« architecte <programme> du <date> » — ou retirer la ligne si le chantier n'a pas de programme ; jamais un identifiant de session}}",
    "Conducteur: {{« conducteur <chantier> du <date> », jamais un identifiant de session}}",
    "Capitaine: {{« capitaine <dépôt> du <date> », ou « absent »}}",
    "Relecteur: {{« Relecteur <dépôt> du <date> » (régime 8), ou « absent »}}",
  ], "carte.map.md, fiche");
  const couts = lire(`${C}/tickets/references/gabarits/couts.md`);
  exiger(couts, ["« Session » : son libellé, unique dans le dépôt, « <rôle> <ticket, chantier ou programme> du <date> »", "jamais son identifiant ; une autre session du même libellé ajoute un rang", "C'est aussi la clé de `## Dépassements` dans la carte.", "jamais une estimation"], "couts.md");
  assert.ok(!couts.includes("session_id"), "aucun session_id dans couts.md");
  exiger(entre(programme, "## Fiche", "## Chantiers"), [
    "Responsable: {{la personne qui répond du programme — un nom de personne, jamais l'identifiant d'une session}}",
    "Architecte: {{« architecte <programme> du <date> » : la session en cours, par son libellé}}",
    "Capitaines: {{par dépôt : « capitaine <dépôt> du <date> », ou « absent »}}",
    "Relecteurs: {{par dépôt : « Relecteur <dépôt> du <date> » (régime 8), ou « absent »}}",
  ], "programme.md, fiche");
  exiger(entre(programme, "## Passation", "## Journal"), ["les sessions en vie (conducteurs, capitaines), nommées par leur rôle et retrouvées par `list_sessions` et leurs étiquettes, à prévenir"], "programme.md, Passation");

  const arch = lire(`${C}/architecte/SKILL.md`);
  exiger(entre(arch, "## 0. Lire avant tout", "## 1."), ["ligne `Architecte:` remplie par son libellé (« architecte <programme> du <date du jour> »)"], "architecte § 0, point 4");
  exiger(entre(arch, "## 2.", "## 3."), ["`Architecte:` (la session en cours, par son libellé)", "Le conducteur y est nommé par son libellé", "on le retrouve par `list_sessions`, étiquettes `role:conducteur` et `programme:<nom>`", "la PR qui clôt le programme retire sa carte et ses passations"], "architecte § 2");
  exiger(entre(arch, "## 4.", "## 5."), ["en gardant les lignes dont le champ `tags` contient `role:capitaine`, le dépôt reconnu à son titre)", "et pas un second tant que `list_sessions` rend une session vivante dont `tags` contient `role:relecteur`, au titre de ce dépôt", "le Relecteur dans `Relecteurs:`, chacun par son libellé"], "architecte § 4");
  exiger(entre(arch, "- **Contrôle de vie.**", "**Archiver** (`P-62`)"), ["(`list_sessions` sans `tags`, les lignes dont `tags` contient `programme:<nom>`), capitaines (`role:capitaine`) et Relecteurs (`role:relecteur`) de ses dépôts, reconnus à leur titre", "jamais par un identifiant lu dans la carte", "Une ligne au journal de la carte (date, libellé de la session, rôle, signe)"], "architecte § 5, contrôle de vie");
  exiger(entre(arch, "## 6.", "## 7."), ["met à jour `Architecte:` de la fiche à son libellé", "trouve **chaque conducteur en vie** par `list_sessions` (`role:conducteur`, `programme:<nom>`) et lui écrit son identifiant par `send_message` (un message, pas la carte)"], "architecte § 6, point 3");

  const ch = lire(`${C}/chantier/SKILL.md`);
  exiger(ch, ["la fiche de la carte porte une ligne `Architecte:` remplie (le libellé de l'architecte du programme)"], "chantier, en tête");
  exiger(entre(ch, "6. Vérifie que le **Relecteur**", "\n## 1."), ["la session vivante dont `tags` contient `role:relecteur`, au titre de ce dépôt (`list_sessions` sans `tags`", "inscrit le Relecteur sur la ligne `Relecteur:`, par son libellé"], "chantier § 0, point 6");
  exiger(ch, ["`Architecte:` le libellé de l'architecte du programme, ligne retirée sans programme ; `Conducteur:` le libellé de cette session (« conducteur <chantier> du <date> »)", "colonne « Session » au libellé « fille <ticket> du <date> » ; la fille se retrouve par `list_sessions`, étiquette `chantier:<nom>`"], "chantier § 1 et § 5");
  exiger(entre(ch, "1. `node scripts/docs/avancement.mjs sujet/<nom>`", "1 bis. **Plafonds.**"), ["capitaines du dépôt (mêmes lignes, `tags` contenant `role:capitaine`) et, en régime 8, au Relecteur du dépôt (`list_sessions`"], "chantier § 6, point 1");
  exiger(ch, ["tu succèdes au conducteur <libellé de l'ancien>, relevé au plafond de son contexte ; retrouve-le par list_sessions", "Relecteur : l'ancien, <libellé>, retrouvé par list_sessions (role:relecteur, au titre de ce dépôt)"], "chantier, prompt du successeur");

  const lanc = lire(`${C}/architecte/references/lancement.md`);
  exiger(lanc, [
    "reçoit du conducteur sa ligne `Conducteur:`, par son libellé",
    "l'inscrit sur la ligne `Relecteurs:` de la carte, par son libellé, et n'en lance pas un second tant que `list_sessions` rend une session vivante dont `tags` contient `role:relecteur`, au titre de ce dépôt",
    "et sa carte le nomme sur sa ligne `Relecteur:`, par son libellé",
    "- La session dans la carte du programme, par son libellé (ligne du chantier, `Capitaines:` ou `Relecteurs:`)",
    "tant que `list_sessions` la rend en vie sous ses étiquettes",
  ], "lancement.md");

  // Les anciennes phrases, qui retrouvaient une session par l'identifiant écrit dans la carte, ne sont plus nulle part.
  for (const [nom, t] of [["architecte", arch], ["chantier", ch], ["lancement.md", lanc], ["relecteur", lire(`${C}/relecteur/SKILL.md`)], ["chaine-de-production.md", lire(CDP)]])
    interdire(t, ["les identifiants de la carte", "l'identifiant de la ligne `Capitaines:`", "la session que nomme la ligne `Relecteurs:`", "l'identifiant de la ligne `Relecteur:`", "nommé par son `session_id`", "la session que cette ligne nomme", "l'identifiant qu'elle nomme", "<session_id de l'ancien>"], nom);
});

test("les coûts vivent dans docs/couts/ : les gabarits de carte y renvoient, et aucun skill n'envoie plus un coût dans une carte (spec couts-dossier)", () => {
  assert.match(lire(`${C}/tickets/references/gabarits/carte.map.md`), /^Coûts: docs\/couts\/\{\{nom\}\}\.md$/m);
  assert.match(lire(`${C}/tickets/references/gabarits/programme.md`), /^Coûts: docs\/couts\/\{\{nom-en-kebab\}\}\.md$/m);
  const textes = ["architecte/SKILL.md", "architecte/references/lancement.md", "chantier/SKILL.md", "chantier/references/CONTENU.md", "passation-architecte/SKILL.md", "socle-chaine-de-production/SKILL.md", "socle-chaine-de-production/references/CONTENU.md", "socle-chaine-de-production/references/docs-agents/chaine-de-production.md", "tickets/references/gabarits/carte.map.md", "tickets/references/gabarits/programme.md"];
  for (const f of textes) assert.doesNotMatch(lire(`${C}/${f}`), /## Coût\b|docs\/agents\/couts/, f);
  exiger(lire(`${C}/socle-chaine-de-production/references/docs-agents/chaine-de-production.md`), ["dans le fichier de coûts de son chantier (`docs/couts/<nom>.md`), quand il fait archiver la session", "L'architecte écrit dans le fichier du programme les sessions qu'aucun chantier ne compte"], "chaine-de-production.md, § 6");
});
