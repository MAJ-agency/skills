#!/usr/bin/env node
// =============================================================================
// Gate `ci` (`pnpm check:ci`, skill socle-chaine-de-production, ADR « CI sur CircleCI ou GitHub Actions ») : la clé `ci`
// de .claude/chaine.json, le fichier de CI et le hook pre-push disent la même chose. Il refuse, en nommant le réglage :
//   1. une valeur hors de sa liste (`VALEURS_CI` de scripts/ci/perimetre.mjs), un réglage inconnu, et dans `brouillon` un
//      nom qui n'est pas un job que la CI du projet joue sur une PR ; `perimetre`, qui joue déjà sur un brouillon, aussi ;
//   2. un réglage différent de son défaut sans ADR dans `ecarts`, et un écart qui cite une ADR absente de docs/adr/ ;
//   3. un hook .husky/pre-push qui ne lit pas `prePush` ;
//   4. un job de `brouillon` qui ne passe pas par scripts/ci/perimetre.mjs ;
//   5. un push sur develop qui lance la CI avec `apresFusionDevelop` à `rien`, ou ne la lance pas avec `tout` ;
//   6. un job qui n'a pas le nombre de machines de `machines` (1 pour un job que la clé ne nomme pas) : `parallelism:` ou
//      `matrix:` sous CircleCI, `strategy.matrix` sous Actions. Un job de la clé absent de la CI n'est pas comparé.
// Sans la clé, ou sans l'un de ses réglages, le défaut vaut, et la CI lui est comparée.
//
// Le YAML se lit ligne à ligne, sans bibliothèque (aucune dépendance nouvelle) : une forme que ce script ne sait pas lire
// (matrice calculée, `when:` d'une autre forme) est refusée et nommée, jamais supposée conforme.
//
// Usage : node scripts/verify/ci.mjs
// Sorties : 0 conforme · 1 au moins un écart, chacun sur une ligne.
// =============================================================================
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { REGLAGES_CI, VALEURS_CI } from '../ci/perimetre.mjs';

const RACINE = fileURLToPath(new URL('../..', import.meta.url));
export const CIRCLECI = '.circleci/config.yml';
export const ACTIONS = '.github/workflows/ci.yml';
const ACTIONS_TITRE = '.github/workflows/pr-titre.yml';
const CONTRAT = '.claude/chaine.json';
const HOOK = '.husky/pre-push';

// ── Lecture d'un YAML en bloc ────────────────────────────────────────────────
const lignesDe = (texte) => texte.replace(/\r\n?/g, '\n').split('\n');
const vide = (l) => /^\s*(#|$)/.test(l);
const retrait = (l) => l.match(/^ */)[0].length;
const sansGuillemets = (v) => v.trim().replace(/^(["'])(.*)\1$/, '$2');
const sansCommentaire = (v) => v.replace(/(^|\s)#.*$/, '').trim();

/** Les morceaux de premier niveau d'un bloc : chaque ligne au retrait de la première, avec ses lignes plus indentées. */
function morceaux(lignes) {
  const premiere = lignes.find((l) => !vide(l));
  if (premiere === undefined) return [];
  const base = retrait(premiere);
  const out = [];
  for (const l of lignes) {
    if (!vide(l) && retrait(l) <= base) out.push({ tete: l.slice(base), lignes: [] });
    else if (out.length) out.at(-1).lignes.push(l);
  }
  return out;
}

/** Les clés d'un bloc : `Map<clé, { valeur, lignes }>`, `valeur` sur la ligne de la clé, `lignes` en dessous. */
function cles(lignes) {
  const out = new Map();
  for (const m of morceaux(lignes)) {
    const lu = /^(["']?)([^\s"':]+)\1:(?:\s+(.*))?$/.exec(m.tete);
    if (lu) out.set(lu[2], { valeur: sansCommentaire(lu[3] ?? ''), lignes: m.lignes });
  }
  return out;
}

/** Les éléments d'une liste, en ligne (`[a, b]`) ou en bloc (`- a`) : `[{ texte, lignes }]` ; null si ce n'en est pas une. */
function elements({ valeur, lignes }) {
  const enLigne = /^\[(.*)\]$/.exec(valeur);
  if (enLigne) return enLigne[1].split(',').map(sansGuillemets).filter(Boolean).map((texte) => ({ texte, lignes: [] }));
  if (valeur) return null;
  const bloc = morceaux(lignes);
  if (!bloc.length || bloc.some((m) => !/^-(\s|$)/.test(m.tete))) return null;
  return bloc.map((m) => ({ texte: sansGuillemets(sansCommentaire(m.tete.slice(1))), lignes: m.lignes }));
}

/** Le nombre de combinaisons d'une matrice (`{ valeur, lignes }`) ; null si elle ne se compte pas. */
function taille(matrice) {
  let axes;
  const enLigne = /^\{(.*)\}$/.exec(matrice.valeur);
  if (enLigne) {
    const reste = enLigne[1].replace(/([\w-]+):\s*(\[[^\]]*\])/g, '').replace(/[\s,]/g, '');
    if (reste) return null;
    axes = new Map([...enLigne[1].matchAll(/([\w-]+):\s*(\[[^\]]*\])/g)].map((m) => [m[1], { valeur: m[2], lignes: [] }]));
  } else if (matrice.valeur) return null;
  else axes = cles(matrice.lignes);
  if (axes.size === 0 || (axes.size > 1 && (axes.has('include') || axes.has('exclude'))) || axes.has('exclude')) return null;
  let n = 1;
  for (const axe of axes.values()) {
    const liste = elements(axe);
    if (!liste?.length) return null;
    n *= liste.length;
  }
  return n;
}

// ── GitHub Actions ───────────────────────────────────────────────────────────
/** Un motif de branche de GitHub (`*` sans `/`, `**`) couvre-t-il `branche` ? */
function couvre(motif, branche) {
  const re = motif.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*+/g, (e) => (e.length > 1 ? '.*' : '[^/]*'));
  return new RegExp(`^${re}$`).test(branche);
}

/** Un événement `nom` (`push`, `pull_request`) sur la branche ou la base `branche` lance-t-il ce workflow Actions ? */
export function lanceActions(texte, nom, branche) {
  const on = cles(lignesDe(texte)).get('on');
  if (!on) return false;
  if (on.valeur) return (elements(on) ?? [{ texte: on.valeur }]).some((e) => e.texte === nom);
  const evenements = cles(on.lignes);
  if (!evenements.has(nom)) return (elements(on) ?? []).some((e) => e.texte === nom);
  const filtres = cles(evenements.get(nom).lignes);
  const motifs = (cle) => (elements(filtres.get(cle)) ?? []).map((e) => e.texte);
  if (filtres.has('branches')) {
    let lance = false;
    for (const m of motifs('branches')) if (couvre(m.replace(/^!/, ''), branche)) lance = !m.startsWith('!');
    return lance;
  }
  if (filtres.has('branches-ignore')) return !motifs('branches-ignore').some((m) => couvre(m, branche));
  return !(nom === 'push' && (filtres.has('tags') || filtres.has('tags-ignore')));
}

function jobsActions(texte) {
  const jobs = cles(lignesDe(texte)).get('jobs');
  const out = new Map();
  for (const [nom, { lignes }] of jobs ? cles(jobs.lignes) : []) {
    const strategie = cles(lignes).get('strategy');
    let machines = 1;
    if (strategie?.valeur) {
      const m = /\bmatrix:\s*(.*)$/.exec(strategie.valeur.replace(/^\{(.*)\}$/, '$1'));
      if (m) machines = taille({ valeur: m[1].trim(), lignes: [] });
    } else if (strategie) {
      const matrice = cles(strategie.lignes).get('matrix');
      if (matrice) machines = taille(matrice);
    }
    const perimetre = lignes.some((l) => !vide(l) && /\bnode\s+(\.\/)?scripts\/ci\/perimetre\.mjs(\s|$)/.test(l));
    out.set(nom, { machines: [machines], surPr: true, perimetre });
  }
  return out;
}

// ── CircleCI ─────────────────────────────────────────────────────────────────
/** Évalue une expression `when:` de CircleCI (`==`, `!=`, `starts-with`, `not`, `and`, `or`, parenthèses) ; lève si elle ne se lit pas. */
export function evaluer(expression, contexte) {
  const jetons = expression.match(/"[^"]*"|'[^']*'|==|!=|[()]|[\w.-]+|\S/g) ?? [];
  let i = 0;
  const prendre = () => {
    if (i >= jetons.length) throw new Error('expression incomplète');
    return jetons[i++];
  };
  const terme = () => {
    const j = prendre();
    if (/^["']/.test(j)) return j.slice(1, -1);
    if (j === 'true' || j === 'false') return j === 'true';
    if (!/^pipeline\.[\w.]+$/.test(j)) throw new Error(`« ${j} » inattendu`);
    return contexte[j] ?? '';
  };
  const facteur = () => {
    if (jetons[i] === 'not') return i++, !facteur();
    if (jetons[i] === '(') {
      i++;
      const v = ou();
      if (prendre() !== ')') throw new Error('parenthèse non fermée');
      return v;
    }
    const gauche = terme();
    if (jetons[i] === '==') return i++, gauche === terme();
    if (jetons[i] === '!=') return i++, gauche !== terme();
    if (jetons[i] === 'starts-with') return i++, String(gauche).startsWith(terme());
    return Boolean(gauche);
  };
  const et = () => {
    let v = facteur();
    while (jetons[i] === 'and') {
      i++;
      const d = facteur();
      v = v && d;
    }
    return v;
  };
  const ou = () => {
    let v = et();
    while (jetons[i] === 'or') {
      i++;
      const d = et();
      v = v || d;
    }
    return v;
  };
  const v = ou();
  if (i !== jetons.length) throw new Error(`« ${jetons[i]} » inattendu`);
  return v;
}

/** Ce que vaut un pipeline CircleCI : l'événement, sa branche, la base de sa PR, le paramètre `planifie`. */
export const contexteCircleci = ({ evenement, branche = '', base = '', planifie = '' }) => ({
  'pipeline.event.name': evenement,
  'pipeline.git.branch': branche,
  'pipeline.event.github.pull_request.base.ref': base,
  'pipeline.parameters.planifie': planifie,
});

function workflowsCircleci(texte) {
  const lu = cles(lignesDe(texte)).get('workflows');
  return [...(lu ? cles(lu.lignes) : [])].filter(([nom]) => nom !== 'version').map(([nom, { lignes }]) => {
    const c = cles(lignes);
    return { nom, quand: c.get('when') ?? c.get('unless'), inverse: !c.has('when') && c.has('unless'), jobs: c.has('jobs') ? (elements(c.get('jobs')) ?? []) : [] };
  });
}

/** Le `when:` en liste (`equal: [mutation, << … planifie >>]`, seul ou sous `or:`) des workflows planifiés de socle-tests. */
function planifieSeul(lignes, contexte) {
  const utiles = lignes.filter((l) => !vide(l)).map((l) => l.trim());
  const egaux = utiles.map((l) => /^(?:- )?equal: \[\s*["']?([\w-]+)["']?\s*,\s*<<\s*pipeline\.parameters\.planifie\s*>>\s*\]$/.exec(l));
  if (!egaux.some(Boolean) || utiles.some((l, i) => !egaux[i] && l !== 'or:')) throw new Error('forme non lue');
  return egaux.some((m) => m && m[1] === contexte['pipeline.parameters.planifie']);
}

/** Les workflows que lance un pipeline CircleCI ; lève, en nommant le workflow, sur un `when:` qui ne se lit pas. */
export function lancesCircleci(texte, contexte) {
  return workflowsCircleci(texte)
    .filter(({ nom, quand, inverse }) => {
      if (!quand) return true;
      try {
        const expression = /^[>|][+-]?$/.test(quand.valeur) ? quand.lignes.join(' ') : quand.valeur;
        const vrai = expression ? evaluer(expression, contexte) : planifieSeul(quand.lignes, contexte);
        return vrai !== inverse;
      } catch (e) {
        throw new Error(`le \`when:\` du workflow ${nom} ne se lit pas (${e.message}) : l'écrire en une expression (\`==\`, \`!=\`, \`starts-with\`, \`and\`, \`or\`)`);
      }
    })
    .map((w) => w.nom);
}

function jobsCircleci(texte, surPr) {
  const haut = cles(lignesDe(texte));
  const commande = cles(haut.get('commands')?.lignes ?? []).get('sauter-si');
  const litBrouillon = (commande?.lignes ?? []).some((l) => !vide(l) && /\.brouillon\b/.test(l));
  const out = new Map();
  for (const [nom, { lignes }] of cles(haut.get('jobs')?.lignes ?? [])) {
    const p = cles(lignes).get('parallelism')?.valeur;
    const parallele = p === undefined ? 1 : /^\d+$/.test(p) ? Number(p) : null;
    const saut = (elements(cles(lignes).get('steps') ?? { valeur: '', lignes: [] }) ?? []).find((e) => e.texte === 'sauter-si:');
    const pret = (saut?.lignes ?? []).some((l) => !vide(l) && /^\s*drapeaux:.*\bpret\b/.test(l));
    out.set(nom, { machines: [], parallele, surPr: false, perimetre: pret && litBrouillon });
  }
  for (const w of workflowsCircleci(texte))
    for (const e of w.jobs) {
      const job = out.get(e.texte.replace(/:$/, ''));
      if (!job) continue;
      const matrice = cles(e.lignes).get('matrix');
      const parametres = matrice && cles(matrice.lignes).get('parameters');
      const combinaisons = matrice ? (parametres ? taille(parametres) : null) : 1;
      job.machines.push(job.parallele === null || combinaisons === null ? null : job.parallele * combinaisons);
      if (surPr.includes(w.nom)) job.surPr = true;
    }
  for (const job of out.values()) if (!job.machines.length) job.machines.push(job.parallele);
  return out;
}

// ── Le contrôle ──────────────────────────────────────────────────────────────
const lire = (racine, f) => (existsSync(join(racine, f)) ? readFileSync(join(racine, f), 'utf8') : null);
const estObjet = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const dit = (v) => JSON.stringify(v);

/** Les CI posées dans le projet : `[{ fichier, jobs, lanceDevelop }]` ; une forme qui ne se lit pas va dans `fautes`. */
function lesCi(racine, fautes) {
  const out = [];
  const circleci = lire(racine, CIRCLECI);
  if (circleci !== null)
    try {
      const surPr = lancesCircleci(circleci, contexteCircleci({ evenement: 'push', branche: 'claude/travail' }));
      const lances = lancesCircleci(circleci, contexteCircleci({ evenement: 'push', branche: 'develop' }));
      out.push({ fichier: CIRCLECI, jobs: jobsCircleci(circleci, surPr), lanceDevelop: lances.length > 0 });
    } catch (e) {
      fautes.push(`ci.apresFusionDevelop : ${CIRCLECI}, ${e.message}.`);
    }
  const actions = lire(racine, ACTIONS);
  if (actions !== null) {
    const titre = lire(racine, ACTIONS_TITRE);
    out.push({ fichier: ACTIONS, jobs: new Map([...jobsActions(actions), ...(titre === null ? [] : jobsActions(titre))]), lanceDevelop: lanceActions(actions, 'push', 'develop') });
  }
  if (circleci === null && actions === null) fautes.push(`ci : aucune CI posée (ni ${CIRCLECI}, ni ${ACTIONS}), la clé ne se compare à rien.`);
  for (const { fichier, jobs } of out) if (jobs.size === 0) fautes.push(`ci : aucun job lu dans ${fichier}.`);
  return out;
}

/** Les écarts du projet `racine`, une phrase chacun, le réglage nommé en tête ; aucun : conforme. */
export function verifier(racine) {
  const fautes = [];
  let ci = {};
  const contrat = lire(racine, CONTRAT);
  if (contrat !== null) {
    let lu;
    try {
      lu = JSON.parse(contrat);
    } catch {
      return [`ci : ${CONTRAT} illisible (JSON).`];
    }
    if (lu?.ci !== undefined) ci = lu.ci;
    if (!estObjet(ci)) return [`ci : ${dit(ci)} n'est pas un objet (${CONTRAT}).`];
  }
  const connus = [...Object.keys(REGLAGES_CI), 'machines', 'ecarts'];
  for (const cle of Object.keys(ci)) if (!connus.includes(cle)) fautes.push(`ci.${cle} : réglage inconnu ; connus : ${connus.join(', ')}.`);
  const lesFichiers = lesCi(racine, fautes);

  // 1. Les valeurs, et 2. ce qui diffère du défaut.
  const differents = [];
  for (const [cle, valeurs] of Object.entries(VALEURS_CI)) {
    if (ci[cle] === undefined) continue;
    if (!valeurs.includes(ci[cle])) fautes.push(`ci.${cle} : ${dit(ci[cle])} refusé ; valeurs admises : ${valeurs.map(dit).join(', ')}.`);
    else if (ci[cle] !== REGLAGES_CI[cle]) differents.push(cle);
  }
  const brouillon = ci.brouillon ?? [];
  const listeLue = Array.isArray(brouillon) && brouillon.every((j) => typeof j === 'string');
  if (!listeLue) fautes.push(`ci.brouillon : ${dit(brouillon)} refusé ; une liste de noms de jobs est attendue.`);
  else if (brouillon.length) differents.push('brouillon');
  const machines = ci.machines ?? {};
  if (!estObjet(machines)) fautes.push(`ci.machines : ${dit(machines)} refusé ; un objet { "<job>": <nombre> } est attendu.`);
  const nombre = (job) => (estObjet(machines) && Object.hasOwn(machines, job) ? machines[job] : 1);
  const entier = (n) => Number.isInteger(n) && n >= 1;
  for (const [job, n] of estObjet(machines) ? Object.entries(machines) : []) {
    if (!entier(n)) fautes.push(`ci.machines.${job} : ${dit(n)} refusé ; un entier à partir de 1 est attendu.`);
    else if (n !== 1) differents.push(`machines.${job}`);
  }
  const ecarts = ci.ecarts ?? {};
  if (!estObjet(ecarts)) fautes.push(`ci.ecarts : ${dit(ecarts)} refusé ; un objet { "<réglage>": "<ADR>" } est attendu.`);
  else {
    for (const cle of differents)
      if (!Object.hasOwn(ecarts, cle)) fautes.push(`ci.${cle} : différent du défaut sans entrée dans \`ci.ecarts\` ; y nommer l'ADR qui le décide.`);
    const adr = existsSync(join(racine, 'docs/adr')) ? readdirSync(join(racine, 'docs/adr')) : [];
    for (const [cle, id] of Object.entries(ecarts))
      if (typeof id !== 'string' || !id || !adr.some((f) => f === `${id}.md` || (f.startsWith(`${id}-`) && f.endsWith('.md'))))
        fautes.push(`ci.ecarts : ${dit(cle)} cite ${dit(id)}, absente de docs/adr/.`);
  }

  // 3. Le hook pre-push.
  const hook = lire(racine, HOOK);
  const code = hook === null ? [] : lignesDe(hook).filter((l) => !vide(l));
  if (!code.some((l) => /\bprePush\b/.test(l)) || !code.some((l) => /\btest:db\b/.test(l)))
    fautes.push(`ci.prePush : ${HOOK} ne lit pas ce réglage ; reposer le hook du socle (\`socle-monorepo\`).`);

  // 4 à 6. La CI.
  for (const { fichier, jobs, lanceDevelop } of lesFichiers) {
    for (const j of listeLue ? brouillon : []) {
      if (j === 'perimetre') fautes.push('ci.brouillon : "perimetre" refusé, il joue déjà sur un brouillon.');
      else if (!jobs.get(j)?.surPr) fautes.push(`ci.brouillon : ${dit(j)} n'est pas un job que ${fichier} joue sur une PR ; jobs : ${[...jobs].filter(([n, v]) => v.surPr && n !== 'perimetre').map(([n]) => n).join(', ')}.`);
      else if (!jobs.get(j).perimetre)
        fautes.push(`ci.brouillon : le job ${j} de ${fichier} ne passe pas par scripts/ci/perimetre.mjs (${fichier === CIRCLECI ? 'étape `sauter-si` sur `pret`, dont la commande lit `.brouillon`' : 'première étape « Périmètre des changements »'}) ; il ne joue pas en brouillon.`);
    }
    const apres = ci.apresFusionDevelop ?? REGLAGES_CI.apresFusionDevelop;
    if (apres === 'rien' && lanceDevelop) fautes.push(`ci.apresFusionDevelop : "rien", mais un push sur develop lance ${fichier}.`);
    if (apres === 'tout' && !lanceDevelop) fautes.push(`ci.apresFusionDevelop : "tout", mais un push sur develop ne lance pas ${fichier}.`);
    for (const [job, { machines: lues }] of jobs) {
      if (!entier(nombre(job))) continue;
      const autre = lues.find((n) => n !== nombre(job));
      if (autre === null) fautes.push(`ci.machines.${job} : le nombre de machines de ${fichier} ne se lit pas ; l'écrire en clair (\`parallelism: <n>\`, ou une matrice de listes).`);
      else if (autre !== undefined) fautes.push(`ci.machines.${job} : ${nombre(job)} dans la clé, ${autre} dans ${fichier} ; écrire le découpage dans la CI, ou corriger la clé.`);
    }
  }
  return fautes;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const fautes = verifier(RACINE);
  for (const f of fautes) process.stderr.write(`✗ ${f}\n`);
  if (fautes.length) {
    process.stderr.write(`check:ci — ${fautes.length} écart(s) ; la clé \`ci\` est décrite dans le \`$comment\` de ${CONTRAT}.\n`);
    process.exit(1);
  }
  process.stdout.write('✔ check:ci — la clé `ci`, le fichier de CI et le hook pre-push disent la même chose.\n');
}
