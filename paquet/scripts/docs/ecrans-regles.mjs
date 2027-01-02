// Les fiches d'écran (`docs/design/ecrans/`) : la clé `maquettes` de `.claude/chaine.json`, la lecture d'une fiche, l'état
// d'un écran, ses citations, ses planches et leurs images, les écarts et l'index inverse. Fonctions pures, communes à
// `maj-scripts ecrans`, `index-ecrans` et `image-planche` : elles ne lisent un fichier que par le `depot` qu'on leur donne,
// `{ fichiers(...pathspecs), lire(chemin), octets(chemin), estUnFichier(chemin) }`.
import { createHash } from 'node:crypto';
import { posix } from 'node:path';
import { enTeteEnObjet, Illisible } from '../../en-tete-de-regle.mjs';
import { empreintePortee, ressourcesDeLaPlanche } from './planches-regles.mjs';
import { CONTEXTE, REGLE, TRIGRAMME, dossierDuContexte, identifiantDeLaRegle, identifiantDeLaSpec, identifiantDuTicket, lireIdentifiant } from './identifiants.mjs';

export const CONTRAT = '.claude/chaine.json';
export const DOSSIER = 'docs/design/ecrans';
export const PLANCHES = 'docs/design/planches';
export const INDEX = `${DOSSIER}/index.md`;

export const ETATS_DE_PLANCHE = ['normal', 'vide', 'refus', 'charge'];
export const APPAREILS = ['ordinateur', 'tablette', 'mobile'];
export const ETATS_D_ECRAN = ['brouillon', 'à revalider', 'validé par délégation', 'validé', 'retiré'];

export const SCR = `SCR_${CONTEXTE}_${TRIGRAMME}-\\d+`;
const SCR_SEUL = new RegExp(`^${SCR}$`);
const NOM_DE_FICHE = new RegExp(`^(${SCR})-[a-z0-9-]+\\.md$`);
const DEBUT_DE_PLANCHE = new RegExp(`^(${SCR})(?![A-Za-z0-9_])`);
const SCR_CITE = new RegExp(`(?<![A-Za-z0-9_])${SCR}(?![A-Za-z0-9_])`, 'g');
const REGLE_SEULE = new RegExp(`^${REGLE}$`);

/** Le même écran quels que soient les zéros de son numéro : `SCR_ALL_LIC-01` est `SCR_ALL_LIC-1` (`identifiants.mjs`). */
const canonique = (id) => {
  const { contexte, trigramme, n } = lireIdentifiant(id);
  return `SCR_${contexte}_${trigramme}-${n}`;
};

const comparer = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const estObjet = (v) => v !== null && typeof v === 'object' && !Array.isArray(v) && !('nu' in v);
const estTexte = (v) => typeof v === 'string' && v.trim() !== '';

// ── La clé `maquettes` ─────────────────────────────────────────────────────────────────────────────────────────────

/** Le contrat ou sa clé `maquettes` est illisible : les deux commandes s'arrêtent en code 2. */
export class ContratIllisible extends Error {}
const contratRefuse = (cle, raison) => {
  throw new ContratIllisible(`${CONTRAT} : ${cle ? `${cle} : ` : ''}${raison}`);
};

const objetDuContrat = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/** Le réglage `maquettes` du contrat, ou `null` sans la clé (ou sans contrat). */
export function lireReglage(depot) {
  if (!depot.estUnFichier(CONTRAT)) return null;
  let contrat;
  try {
    contrat = JSON.parse(depot.lire(CONTRAT).replace(/^\uFEFF/, ''));
  } catch {
    contratRefuse('', "ce n'est pas du JSON");
  }
  if (!objetDuContrat(contrat)) contratRefuse('', "ce n'est pas un objet JSON");
  if (!Object.hasOwn(contrat, 'maquettes')) return null;
  const m = contrat.maquettes;
  if (!objetDuContrat(m)) contratRefuse('maquettes', 'attendu un objet');

  const sousCles = (objet, admises, ou) => {
    for (const cle of Object.keys(objet)) if (!admises.includes(cle)) contratRefuse(`${ou}.${cle}`, 'clé inconnue');
  };
  const texte = (v, ou) => {
    if (!estTexte(v)) contratRefuse(ou, 'attendu un texte non vide');
  };
  const fichier = (v, ou) => {
    texte(v, ou);
    if (posix.isAbsolute(v) || v.split('/').includes('..')) contratRefuse(ou, 'attendu un chemin relatif à la racine du projet');
    // « Exister », pour un fichier que les commandes lisent : être de ceux que git connaît.
    if (!depot.fichiers(`:(literal)${v}`).includes(posix.normalize(v))) contratRefuse(ou, `le fichier « ${v} » n'existe pas, ou git l'ignore`);
  };

  sousCles(m, ['ecrans', 'valideurs', 'canevas', 'jetons', 'charte', 'contextes'], 'maquettes');
  for (const cle of ['ecrans', 'valideurs']) {
    if (!Array.isArray(m[cle]) || m[cle].length === 0 || !m[cle].every(estTexte)) contratRefuse(`maquettes.${cle}`, 'attendu une liste non vide de textes');
  }
  if (Object.hasOwn(m, 'canevas') && !(typeof m.canevas === 'string' && /^https:\/\/\S+$/.test(m.canevas))) contratRefuse('maquettes.canevas', 'attendu une adresse `https://`');
  if (Object.hasOwn(m, 'jetons')) texte(m.jetons, 'maquettes.jetons');
  if (Object.hasOwn(m, 'charte')) fichier(m.charte, 'maquettes.charte');
  if (!objetDuContrat(m.contextes)) contratRefuse('maquettes.contextes', 'attendu un objet, un contexte par clé');
  for (const [contexte, valeur] of Object.entries(m.contextes)) {
    const ou = `maquettes.contextes.${contexte}`;
    if (!new RegExp(`^${CONTEXTE}$`).test(contexte)) contratRefuse(ou, 'le nom d\'un contexte s\'écrit comme `ALL` ou `NORD`');
    if (!objetDuContrat(valeur)) contratRefuse(ou, 'attendu un objet');
    sousCles(valeur, ['personas', 'parcours'], ou);
    for (const cle of Object.keys(valeur)) fichier(valeur[cle], `${ou}.${cle}`);
  }
  return m;
}

// ── Une fiche ──────────────────────────────────────────────────────────────────────────────────────────────────────

const CLES = {
  obligatoires: ['id', 'title', 'module', 'persona', 'rules', 'devices', 'boards'],
  facultatives: ['notApplicable', 'canvas', 'validation', 'corrections', 'commonScreen', 'variableFields', 'retired'],
};

const estUnJour = (v) => {
  const m = typeof v === 'string' && /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
  if (!m) return false;
  const d = new Date(0);
  d.setUTCFullYear(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return d.toISOString().startsWith(v);
};

/**
 * Ce qu'un en-tête de fiche a hors du format → `{ forme, empreintes }` : `forme` empêche de lire l'écran (et
 * d'écrire l'index) ; `empreintes`, les empreintes mal écrites, ne sont refusées que par le contrôle.
 */
export function ecartsDeForme(e) {
  const forme = [];
  const empreintes = [];
  const refuser = (raison) => forme.push(raison);

  /** Les clés d'un objet : toutes les obligatoires, aucune inconnue. Rend faux quand ce n'est pas un objet. */
  const cles = (v, ou, obligatoires, facultatives = []) => {
    if (!estObjet(v)) {
      refuser(`\`${ou}\` : attendu des clés et leurs valeurs`);
      return false;
    }
    const prefixe = ou ? `${ou}.` : '';
    for (const cle of Object.keys(v)) if (!obligatoires.includes(cle) && !facultatives.includes(cle)) refuser(`clé inconnue \`${prefixe}${cle}\``);
    for (const cle of obligatoires) if (!Object.hasOwn(v, cle)) refuser(`clé \`${prefixe}${cle}\` absente`);
    return true;
  };
  // Chaque vérification d'une valeur se tait quand la clé est absente : son absence est déjà dite.
  const si = (v, cle, controle) => {
    if (Object.hasOwn(v, cle)) controle(v[cle]);
  };
  const texte = (ou) => (v) => {
    if (!estTexte(v)) refuser(`\`${ou}\` : attendu un texte non vide`);
  };
  const parmi = (ou, valeurs) => (v) => {
    if (!valeurs.includes(v)) refuser(`\`${ou}\` : attendu ${valeurs.join(', ')}`);
  };
  const jour = (ou) => (v) => {
    if (!estUnJour(v)) refuser(`\`${ou}\` : attendu un jour réel au format AAAA-MM-JJ`);
  };
  const liste = (ou, v, chacun) => {
    if (!Array.isArray(v)) return refuser(`\`${ou}\` : attendu une liste`);
    v.forEach((x, i) => chacun(x, `${ou}[${i}]`));
  };
  const planchesValidees = (ou) => (v) => {
    if (Array.isArray(v) && v.length === 0) refuser(`\`${ou}\` : liste vide`);
    liste(ou, v, (b, o) => {
      if (!cles(b, o, ['file', 'sha256'])) return;
      si(b, 'file', texte(`${o}.file`));
      si(b, 'sha256', (s) => {
        if (typeof s !== 'string' || !/^[0-9a-f]{64}$/.test(s)) empreintes.push(`\`${o}.sha256\` : attendu 64 chiffres hexadécimaux minuscules, entre guillemets`);
      });
    });
  };

  if (!cles(e, '', CLES.obligatoires, CLES.facultatives)) return { forme, empreintes };
  si(e, 'id', (v) => {
    if (typeof v !== 'string' || !SCR_SEUL.test(v)) refuser('`id` : attendu un identifiant d\'écran (`SCR_<CTX>_<TRI>-<n>`)');
  });
  for (const cle of ['title', 'module', 'persona']) si(e, cle, texte(cle));
  si(e, 'rules', (v) =>
    liste('rules', v, (r, o) => {
      if (typeof r !== 'string' || !REGLE_SEULE.test(r)) refuser(`\`${o}\` : attendu un identifiant de règle (\`RULE_<CTX>_<TRI>-<n>\`)`);
    }),
  );
  const appareils = Array.isArray(e.devices) ? e.devices.filter((a) => APPAREILS.includes(a)) : [];
  si(e, 'devices', (v) => {
    liste('devices', v, (a, o) => parmi(o, APPAREILS)(a));
    if (Array.isArray(v) && v.length === 0) refuser('`devices` : au moins un appareil');
    if (Array.isArray(v) && new Set(appareils).size !== appareils.length) refuser('`devices` : un appareil écrit deux fois');
  });

  const reponses = new Map(); // « état appareil » → le nombre de planches et de lignes `notApplicable`
  const repondre = (x, ou) => {
    if (!ETATS_DE_PLANCHE.includes(x.state) || !APPAREILS.includes(x.device)) return;
    if (!appareils.includes(x.device)) return refuser(`\`${ou}\` nomme l'appareil ${x.device}, absent de \`devices\``);
    const cle = `${x.state} ${x.device}`;
    reponses.set(cle, (reponses.get(cle) ?? 0) + 1);
  };
  const etatEtAppareil = (x, o) => {
    si(x, 'state', parmi(`${o}.state`, ETATS_DE_PLANCHE));
    si(x, 'device', parmi(`${o}.device`, APPAREILS));
    repondre(x, o);
  };
  si(e, 'boards', (v) =>
    liste('boards', v, (b, o) => {
      if (!cles(b, o, ['file', 'state', 'device'])) return;
      etatEtAppareil(b, o);
      si(b, 'file', (f) => {
        if (typeof f !== 'string' || /[/\\]/.test(f) || !f.endsWith('.html')) return refuser(`\`${o}.file\` : attendu un nom de fichier \`.html\`, sans dossier`);
        const attendu = `${e.id}.${b.state}.${b.device}.html`;
        if (f.startsWith('SCR_') && f !== attendu) refuser(`\`${o}.file\` : « ${f} » commence par SCR_ : attendu ${attendu}`);
      });
    }),
  );
  si(e, 'notApplicable', (v) =>
    liste('notApplicable', v, (x, o) => {
      if (!cles(x, o, ['state', 'device', 'reason'])) return;
      etatEtAppareil(x, o);
      si(x, 'reason', texte(`${o}.reason`));
    }),
  );
  if (Array.isArray(e.boards)) {
    for (const appareil of new Set(appareils)) {
      for (const etat of ETATS_DE_PLANCHE) {
        const n = reponses.get(`${etat} ${appareil}`) ?? 0;
        if (n === 0) refuser(`état ${etat} sur ${appareil} sans réponse : une planche, ou une ligne \`notApplicable\``);
        if (n > 1) refuser(`état ${etat} sur ${appareil} avec ${n} réponses : une seule planche ou ligne \`notApplicable\``);
      }
    }
  }

  si(e, 'canvas', (v) => {
    if (typeof v !== 'string' || !/^https:\/\/\S+$/.test(v)) refuser('`canvas` : attendu une adresse `https://`');
  });
  si(e, 'validation', (v) => {
    if (!cles(v, 'validation', ['by', 'date', 'boards'], ['delegated'])) return;
    si(v, 'by', texte('validation.by'));
    si(v, 'date', jour('validation.date'));
    si(v, 'delegated', (d) => {
      if (d !== true) refuser('`validation.delegated` : le mot `true`, sans guillemets, ou pas de clé');
    });
    si(v, 'boards', planchesValidees('validation.boards'));
  });
  si(e, 'corrections', (v) =>
    liste('corrections', v, (c, o) => {
      if (!cles(c, o, ['date', 'reason', 'boards'])) return;
      si(c, 'date', jour(`${o}.date`));
      si(c, 'reason', texte(`${o}.reason`));
      si(c, 'boards', planchesValidees(`${o}.boards`));
    }),
  );
  si(e, 'commonScreen', (v) => {
    if (typeof v !== 'string' || !SCR_SEUL.test(v)) refuser('`commonScreen` : attendu un identifiant d\'écran');
  });
  si(e, 'variableFields', (v) => {
    liste('variableFields', v, (x, o) => texte(o)(x));
    if (Object.hasOwn(e, 'commonScreen')) refuser('`variableFields` se note sur l\'écran commun, pas sur une variante');
  });
  si(e, 'retired', (v) => {
    if (!cles(v, 'retired', ['date', 'reason'])) return;
    si(v, 'date', jour('retired.date'));
    si(v, 'reason', texte('retired.reason'));
  });
  return { forme, empreintes };
}

/** L'état d'un écran bien formé ; `empreinteDe(file)` : le SHA-256 de la planche, ou `null` sans fichier. */
export function etatDeLEcran(e, empreinteDe) {
  if (e.retired) return 'retiré';
  if (!e.validation) return 'brouillon';
  const connues = [...e.validation.boards, ...(e.corrections ?? []).flatMap((c) => c.boards)];
  const change = e.boards.some(({ file }) => {
    const empreinte = empreinteDe(file);
    return empreinte === null || !connues.some((b) => b.file === file && b.sha256 === empreinte);
  });
  if (change) return 'à revalider';
  return e.validation.delegated ? 'validé par délégation' : 'validé';
}

// ── Les citations ──────────────────────────────────────────────────────────────────────────────────────────────────

/** La colonne où mène ce début de ligne : une tabulation va au multiple de 4 suivant. */
const colonnes = (debut) => [...debut].reduce((n, c) => (c === '\t' ? n + 4 - (n % 4) : n + 1), 0);
const retraitDe = (ligne) => colonnes(/^[ \t]*/.exec(ligne)[0]);

/** Les lignes d'un document, celles d'un bloc de code (délimité, ou en retrait hors d'une liste) vidées. */
export function lignesHorsCode(texte) {
  let cloture = null; // la marque qui a ouvert le bloc délimité
  let retraitDuBloc = 0; // ouvert sur la ligne d'une puce : le retrait du texte de l'élément, où le bloc finit aussi
  let enRetrait = false;
  let dansUneListe = false;
  let apresVide = true;
  return texte.split(/\r?\n/).map((ligne) => {
    // `puce` : ce qui précède la marque quand le bloc s'ouvre sur la ligne d'un élément de liste.
    const marque = /^\s*((?:(?:[-*+]|\d+[.)])[ \t]+)?)(`{3,}|~{3,})(.*)$/.exec(ligne);
    const [, puce, signes, suite] = marque ?? [];
    if (cloture) {
      // Un bloc ouvert dans un élément de liste, et jamais fermé, finit avec l'élément.
      const sorti = ligne.trim() !== '' && retraitDe(ligne) < retraitDuBloc;
      if (!sorti) {
        if (marque && !puce && signes[0] === cloture[0] && signes.length >= cloture.length && suite.trim() === '') cloture = null;
        return '';
      }
      cloture = null;
    }
    if (ligne.trim() === '') {
      apresVide = true;
      return ligne;
    }
    const retrait = retraitDe(ligne) >= 4;
    if (retrait && !dansUneListe && (enRetrait || apresVide)) {
      enRetrait = true;
      apresVide = false;
      return '';
    }
    enRetrait = false;
    apresVide = false;
    if (marque && !(signes[0] === '`' && suite.includes('`'))) {
      cloture = signes;
      retraitDuBloc = puce ? colonnes(ligne.slice(0, ligne.indexOf(signes))) : 0;
      if (puce) dansUneListe = true;
      // La puce reste : l'élément commence là.
      return ligne.slice(0, ligne.indexOf(signes));
    }
    if (/^ {0,3}(?:[-*+]|\d+[.)])\s/.test(ligne)) dansUneListe = true;
    else if (!/^\s/.test(ligne)) dansUneListe = false;
    return ligne;
  });
}

// Les identifiants tels qu'écrits : le message les reprend, la comparaison passe par `canonique`.
const ecransDe = (texte) => [...new Set(texte.match(SCR_CITE) ?? [])];

/** Les écrans qu'une spec cite dans sa section `## Écrans`. */
export function citationsDeSpec(texte) {
  let dedans = false;
  const section = lignesHorsCode(texte).filter((ligne) => {
    if (/^#{1,2}\s/.test(ligne)) dedans = /^##\s+Écrans\s*$/.test(ligne.normalize('NFC'));
    return dedans;
  });
  return ecransDe(section.join('\n'));
}

/** Les écrans de la ligne `Maquette:` d'un ticket, lue dans son en-tête, avant le premier `## `. */
export function citationsDeTicket(texte) {
  const lignes = lignesHorsCode(texte);
  const fin = lignes.findIndex((l) => /^## /.test(l));
  const tete = fin === -1 ? lignes : lignes.slice(0, fin);
  return ecransDe(tete.filter((l) => /^(?:- )?\**Maquette\**\s*:/i.test(l)).join('\n'));
}

/** Les éléments de liste de premier niveau d'un document de parcours qui citent un écran → `{ nom, ecrans }`. */
export function parcoursDe(texte) {
  const elements = [];
  let courant = null; // `{ lignes, retrait }` : le retrait du texte de l'élément
  let apresVide = false;
  for (const ligne of lignesHorsCode(texte)) {
    if (ligne.trim() === '') {
      apresVide = true;
      continue;
    }
    const retrait = retraitDe(ligne);
    const puce = /^( {0,3})(?:[-*+]|\d+[.)])\s+/.exec(ligne);
    if (puce && (!courant || retrait < courant.retrait)) {
      courant = { lignes: [ligne.slice(puce[0].length)], retrait: colonnes(puce[0]) };
      elements.push(courant);
    } else if (courant && (retrait >= courant.retrait || (!apresVide && !/^ {0,3}(?:#|\||>)/.test(ligne)))) {
      courant.lignes.push(ligne.trim());
    } else courant = null;
    apresVide = false;
  }
  return elements
    .map(({ lignes }) => {
      const tout = lignes.join(' ');
      const gras = /\*\*(?!\s)(.+?)(?<!\s)\*\*|__(?!\s)(.+?)(?<!\s)__(?![A-Za-z0-9])/.exec(tout);
      return { nom: gras ? (gras[1] ?? gras[2]) : null, ecrans: ecransDe(tout) };
    })
    .filter((p) => p.ecrans.length > 0);
}

// ── Le projet ──────────────────────────────────────────────────────────────────────────────────────────────────────

const HORS_GABARITS = ':(exclude,glob)**/gabarits/**';

/** Les fiches du dépôt, et ce qui n'en est pas une sous `docs/design/ecrans/`. */
function lireFiches(depot) {
  const fiches = [];
  const etrangers = [];
  for (const chemin of depot.fichiers(`:(glob)${DOSSIER}/**`)) {
    if (chemin === INDEX) continue;
    const morceaux = chemin.slice(DOSSIER.length + 1).split('/');
    const nom = NOM_DE_FICHE.exec(morceaux.at(-1));
    if (morceaux.length !== 2 || !nom) {
      etrangers.push(chemin);
      continue;
    }
    const fiche = { chemin, dossier: morceaux[0], idDuNom: nom[1], entete: null, forme: [], empreintes: [] };
    try {
      const entete = enTeteEnObjet(depot.lire(chemin));
      Object.assign(fiche, ecartsDeForme(entete));
      if (fiche.forme.length === 0) fiche.entete = entete;
    } catch (e) {
      if (!(e instanceof Illisible)) throw e;
      fiche.forme = [e.message];
    }
    fiches.push(fiche);
  }
  return { fiches, etrangers };
}

/** Les fichiers d'une fiche au moins : ce qui exige la clé `maquettes`. */
export const fichesSansReglage = (depot) =>
  depot.fichiers(`:(glob)${DOSSIER}/**`).filter((c) => c !== INDEX && /^SCR_.*\.md$/.test(posix.basename(c)));

/** Tout ce que les deux commandes jugent : fiches et leur état, planches, règles et citations. */
export function lireProjet(depot, reglage) {
  const { fiches, etrangers } = lireFiches(depot);
  const planches = depot.fichiers(`:(glob)${PLANCHES}/**`);
  const presentes = new Set(planches);
  const empreintesLues = new Map();
  const empreinteDe = (file) => {
    const chemin = `${PLANCHES}/${file}`;
    if (!presentes.has(chemin)) return null;
    if (!empreintesLues.has(chemin)) empreintesLues.set(chemin, createHash('sha256').update(depot.octets(chemin)).digest('hex'));
    return empreintesLues.get(chemin);
  };
  for (const f of fiches) if (f.entete) f.etat = etatDeLEcran(f.entete, empreinteDe);

  const regles = new Map(
    depot
      .fichiers(':(glob)docs/metier/regles/*/RULE_*.md')
      .map((c) => [identifiantDeLaRegle(posix.basename(c)), c])
      .filter(([id, c]) => id && c === `docs/metier/regles/${dossierDuContexte(lireIdentifiant(id).contexte)}/${id}.md`),
  );

  const specs = depot
    .fichiers(':(glob)docs/**/*.spec.md', HORS_GABARITS)
    .map((chemin) => {
      const nom = posix.basename(chemin);
      return { chemin, nom: identifiantDeLaSpec(nom) ?? nom.slice(0, -'.spec.md'.length), ecrans: citationsDeSpec(depot.lire(chemin)) };
    });
  const tickets = depot
    .fichiers(':(glob)docs/**/*.issue.md', HORS_GABARITS)
    .map((chemin) => {
      const nom = posix.basename(chemin);
      return { chemin, nom: identifiantDuTicket(nom) ?? nom.slice(0, -'.issue.md'.length), ecrans: citationsDeTicket(depot.lire(chemin)) };
    });
  const documents = [...new Set(Object.entries(reglage.contextes).sort(([a], [b]) => comparer(a, b)).map(([, c]) => c.parcours).filter(Boolean))];
  const parcours = documents.flatMap((chemin) => parcoursDe(depot.lire(chemin)).map((p) => ({ ...p, chemin: posix.normalize(chemin) })));

  return { depot, fiches, etrangers, planches, presentes, empreinteDe, regles, specs, tickets, parcours };
}

// ── Les planches listées et leurs images ───────────────────────────────────────────────────────────────────────────

/** Les planches que liste une fiche non `retiré` → `file` : ses appareils et les états d'écran qui la portent. */
export function planchesListees(projet) {
  const listees = new Map();
  for (const f of projet.fiches) {
    if (!f.entete || f.etat === 'retiré') continue;
    for (const { file, device } of f.entete.boards) {
      const p = listees.get(file) ?? { appareils: new Set(), etats: new Set() };
      p.appareils.add(device);
      p.etats.add(f.etat);
      listees.set(file, p);
    }
  }
  return listees;
}

const UTF_16 = [Buffer.from([0xff, 0xfe]), Buffer.from([0xfe, 0xff])];

/**
 * Une planche listée qui a un fichier → `{ octets, polices, ressources, appareils }` : `ressources` nomme ce que la
 * planche charge et qui est refusé, `appareils` dit le refus d'une planche listée pour plusieurs. `null` sans fichier.
 */
export function jugerPlanche({ depot, presentes }, file, { appareils }) {
  const chemin = `${PLANCHES}/${file}`;
  if (!presentes.has(chemin)) return null;
  const octets = depot.octets(chemin);
  const connue = (c) => depot.fichiers(`:(literal)${c}`).includes(c);
  const { fautes, polices } = ressourcesDeLaPlanche(octets.toString('utf8'), posix.dirname(chemin), connue);
  if (UTF_16.some((marque) => octets.subarray(0, 2).equals(marque))) fautes.push('page en UTF-16 : une planche s\'écrit en UTF-8');
  return {
    octets,
    polices,
    ressources: fautes.length ? `${fautes.join(' ; ')} : une planche n'a ni script ni ressource externe` : null,
    appareils: appareils.size > 1 ? `listée pour plusieurs appareils (${APPAREILS.filter((a) => appareils.has(a)).join(', ')}) : une planche est le dessin d'un seul appareil` : null,
  };
}

export const cheminDeLImage = (file) => `${PLANCHES}/${file.slice(0, -'.html'.length)}.png`;

/** Pourquoi l'image d'une planche n'est pas à jour, ou `null` quand elle l'est. */
export function defautDeLImage({ depot, presentes, empreinteDe }, file) {
  const chemin = cheminDeLImage(file);
  if (!presentes.has(chemin)) return 'image absente, ou ignorée par git';
  const portee = empreintePortee(depot.octets(chemin));
  if (!portee) return 'image illisible';
  if (portee.empreinte === null) return 'image sans empreinte';
  return portee.empreinte === empreinteDe(file) ? null : `image d'une autre empreinte que celle de ${file}`;
}

/** La commande qui dessine cette planche, son nom cité pour un shell au besoin. */
export const commandeDImage = (file) => `maj-scripts image-planche ${/^[A-Za-z0-9_][A-Za-z0-9_.-]*$/.test(file) ? file : `'${file.replaceAll("'", `'\\''`)}'`}`;

const ETATS_A_IMAGE = ['validé', 'validé par délégation', 'à revalider'];

// ── Les écarts ─────────────────────────────────────────────────────────────────────────────────────────────────────

const ligne = (chemin, raison) => `${chemin} : ${raison}`;

/** Les fiches illisibles, ou hors du format hors empreintes : ce qui empêche d'écrire l'index. */
export const ecartsBloquants = (projet) => projet.fiches.flatMap((f) => f.forme.map((r) => ligne(f.chemin, r)));

/** Tous les écarts du contrôle, une ligne `<fichier> : <raison>` chacun. */
export function ecartsDuProjet(projet, reglage) {
  const { fiches, etrangers, planches, presentes, regles, specs, tickets, parcours } = projet;
  const ecarts = [...ecartsBloquants(projet)];
  const dire = (chemin, raison) => ecarts.push(ligne(chemin, raison));

  for (const chemin of etrangers) dire(chemin, `ni une fiche bien nommée (${DOSSIER}/<ctx>/SCR_<CTX>_<TRI>-<n>-<slug>.md), ni index.md`);

  // Les fiches d'un identifiant : celui de l'en-tête, ou celui du nom quand l'en-tête ne se lit pas.
  const parId = new Map();
  for (const f of fiches) {
    const id = canonique(f.entete?.id ?? f.idDuNom);
    parId.set(id, [...(parId.get(id) ?? []), f]);
  }
  for (const [id, memes] of parId) {
    for (const f of memes.slice(1)) dire(f.chemin, `identifiant ${id} déjà porté par ${memes[0].chemin}`);
  }

  for (const f of fiches) {
    for (const r of f.empreintes) dire(f.chemin, r);
    const e = f.entete;
    if (!e) continue;
    const { contexte } = lireIdentifiant(e.id);
    if (canonique(e.id) !== canonique(f.idDuNom)) dire(f.chemin, `identifiant ${e.id} différent de celui du nom du fichier (${f.idDuNom})`);
    if (f.dossier !== dossierDuContexte(contexte)) dire(f.chemin, `${e.id} se range dans ${DOSSIER}/${dossierDuContexte(contexte)}/`);

    for (const regle of e.rules) {
      const ctx = lireIdentifiant(regle).contexte;
      if (ctx !== 'ALL' && ctx !== contexte) dire(f.chemin, `rules cite ${regle}, du contexte ${ctx} : un écran du contexte ${contexte} ne cite que des règles de ${contexte === 'ALL' ? 'ALL' : `${contexte} ou de ALL`}`);
      else if (!regles.has(regle)) dire(f.chemin, `rules cite ${regle}, absente du registre (docs/metier/regles/${dossierDuContexte(ctx)}/${regle}.md)`);
    }

    if (e.commonScreen) {
      const communs = parId.get(canonique(e.commonScreen));
      if (contexte === 'ALL') dire(f.chemin, 'un écran de ALL ne porte pas de `commonScreen`');
      if (lireIdentifiant(e.commonScreen).contexte !== 'ALL') dire(f.chemin, `commonScreen ${e.commonScreen} : l'écran commun est du contexte ALL`);
      if (!communs) dire(f.chemin, `commonScreen ${e.commonScreen} : aucune fiche`);
      else if (communs.some((c) => c.entete?.commonScreen)) dire(f.chemin, `commonScreen ${e.commonScreen} est lui-même une variante`);
    }

    if (e.validation && !reglage.valideurs.includes(e.validation.by)) dire(f.chemin, `validation.by « ${e.validation.by} » absent de maquettes.valideurs`);
    if (e.corrections && !e.validation) dire(f.chemin, '`corrections` sans `validation`');
    const listees = new Set(e.boards.map((b) => b.file));
    const nommees = [
      ...(e.validation?.boards ?? []).map((b) => ['validation.boards', b.file]),
      ...(e.corrections ?? []).flatMap((c) => c.boards.map((b) => ['corrections', b.file])),
    ];
    for (const [ou, file] of nommees) if (!listees.has(file)) dire(f.chemin, `${ou} nomme la planche ${file}, absente de \`boards\``);

    if (f.etat === 'retiré') continue;
    for (const file of listees) if (!presentes.has(`${PLANCHES}/${file}`)) dire(f.chemin, `planche ${file} sans fichier dans ${PLANCHES}/`);
    if (f.etat === 'à revalider') dire(f.chemin, `${e.id} à revalider : une planche n'a pas l'empreinte validée ou corrigée`);
  }

  for (const chemin of planches) {
    const nom = posix.basename(chemin);
    if (!nom.startsWith('SCR_') || !nom.endsWith('.html')) continue;
    const id = DEBUT_DE_PLANCHE.exec(nom)?.[1];
    const siennes = id && parId.get(canonique(id));
    if (!siennes) dire(chemin, 'planche sans fiche d\'écran');
    else if (siennes.some((f) => !f.entete || f.etat === 'retiré')) continue;
    else if (!siennes.some((f) => f.entete.boards.some((b) => chemin === `${PLANCHES}/${b.file}`))) dire(chemin, `planche que la fiche ${siennes[0].chemin} ne liste pas`);
  }

  const sansFiche = (chemin, ecrans) => {
    for (const id of ecrans) if (!parId.has(canonique(id))) dire(chemin, `cite ${id}, sans fiche d'écran`);
  };
  for (const d of [...specs, ...tickets, ...parcours]) sansFiche(d.chemin, d.ecrans);
  for (const p of parcours) if (p.nom === null) dire(p.chemin, `un élément de liste cite ${p.ecrans.join(', ')} sans nom de parcours en gras`);

  for (const [file, listee] of planchesListees(projet)) {
    const jugee = jugerPlanche(projet, file, listee);
    if (!jugee) continue;
    const refus = [jugee.ressources, jugee.appareils].filter(Boolean);
    for (const r of refus) dire(`${PLANCHES}/${file}`, r);
    // Une planche qui ne se dessine pas n'a pas de refus sur son image : la commande ne pourrait pas la faire.
    if (refus.length || !ETATS_A_IMAGE.some((etat) => listee.etats.has(etat))) continue;
    const defaut = defautDeLImage(projet, file);
    if (defaut) dire(cheminDeLImage(file), `${defaut} — ${commandeDImage(file)}`);
  }

  return [...new Set(ecarts)].sort();
}

// ── L'index ────────────────────────────────────────────────────────────────────────────────────────────────────────

const echapper = (texte) => texte.replaceAll('\\', '\\\\').replaceAll('|', '\\|');
const adresse = (chemin) => posix.relative(DOSSIER, chemin).replace(/[ ()#?%|]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
const lien = (nom, chemin) => `[${nom.replace(/[\\|[\]]/g, '\\$&')}](${adresse(chemin)})`;
const cellule = (entrees) => [...new Set(entrees)].join(', ') || '—';
// L'ordre des noms, leurs nombres lus comme des nombres : `SPEC_ALL_LIC-9` avant `SPEC_ALL_LIC-10`.
const parNom = (a, b) => a.nom.localeCompare(b.nom, 'en', { numeric: true }) || comparer(a.chemin, b.chemin);

/** L'index inverse, en Markdown, d'un projet sans écart bloquant. */
export function indexEnMarkdown({ fiches, regles, specs, tickets, parcours }) {
  const ecrans = fiches
    .map((f) => ({ ...f, lu: lireIdentifiant(f.entete.id) }))
    .sort(
      (a, b) =>
        comparer(a.entete.module, b.entete.module) ||
        comparer(a.lu.contexte, b.lu.contexte) ||
        comparer(a.lu.trigramme, b.lu.trigramme) ||
        a.lu.n - b.lu.n ||
        comparer(a.chemin, b.chemin),
    );
  const aRevoir = ecrans.filter((f) => f.etat === 'validé par délégation' || f.etat === 'à revalider');
  const citant = (documents, id) => documents.filter((d) => d.ecrans.some((x) => canonique(x) === id));
  const out = [
    '# Index des écrans',
    '',
    `> Généré par \`maj-scripts index-ecrans\` depuis les fiches de \`${DOSSIER}/\`. Ne pas éditer à la main :`,
    '> corriger la fiche ou le document qui cite l\'écran, puis régénérer cet index.',
    '',
    '## Écrans par état',
    '',
    ...ETATS_D_ECRAN.map((etat) => `- ${etat} : ${ecrans.filter((f) => f.etat === etat).length}`),
    '',
    '## À revoir',
    '',
    ...(aRevoir.length ? aRevoir.map((f) => `- ${lien(f.entete.id, f.chemin)} — ${f.etat}`) : ['—']),
  ];
  let module = null;
  for (const f of ecrans) {
    const e = f.entete;
    if (e.module !== module) {
      module = e.module;
      out.push('', `## ${module}`, '', '| Écran | Titre | État | Règles | Specs | Tickets | Parcours |', '| --- | --- | --- | --- | --- | --- | --- |');
    }
    const liens = (documents) => cellule(citant(documents, canonique(e.id)).sort(parNom).map((d) => lien(d.nom, d.chemin)));
    out.push(
      `| ${[
        lien(e.id, f.chemin),
        echapper(e.title),
        f.etat,
        cellule(e.rules.map((r) => (regles.has(r) ? lien(r, regles.get(r)) : r))),
        liens(specs),
        liens(tickets),
        // L'ordre des parcours : celui des contextes, puis de leur document.
        cellule(citant(parcours, canonique(e.id)).filter((p) => p.nom !== null).map((p) => lien(p.nom, p.chemin))),
      ].join(' | ')} |`,
    );
  }
  return `${out.join('\n')}\n`;
}
