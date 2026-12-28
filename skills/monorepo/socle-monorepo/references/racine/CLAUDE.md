# CLAUDE.md

{{TITRE}} — {{DESCRIPTION}}

**Les identifiants de code sont en anglais, généralistes ; la prose est en {{LANGUE}}** — commentaires, commits (conventional commits), documentation, textes d'interface, noms de tests. `GLOSSARY.md` fait le pont : chaque terme métier y a son nom en code. Décision et raisons : [`docs/adr/ADR_ALL_ARC-4-langue-des-identifiants-de-code.md`](docs/adr/ADR_ALL_ARC-4-langue-des-identifiants-de-code.md).

> **État du dépôt — squelette technique, aucun métier.** Les services démarrent et les gardes de qualité mordent, mais **aucun domaine n'est modélisé** : `GLOSSARY.md` attend le grilling et `docs/metier/` n'existe pas. Ce qui reste à faire et ce qui reste à trancher est **déposé en tickets** dans `docs/features/socle/all/issues/`. Ne rien supposer d'existant qui ne soit pas listé ici.

## Les règles vivent ici — carte d'orientation

<!-- prettier-ignore-start -->
| Document                                                       | Fait autorité sur                                                                           |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| [`README.md`](README.md)                                       | démarrage, outils, comment se repérer dans le dépôt (pour un humain)                        |
| [`docs/adr/`](docs/adr/)                                       | les décisions structurantes et leur _pourquoi_                                              |
| [`docs/methode/grilling.md`](docs/methode/grilling.md)         | **comment on interroge un plan** avant de l'écrire                                          |
| [`docs/methode/decisions.md`](docs/methode/decisions.md)       | ADR, `GLOSSARY.md`, registre de règles, documentation vivante                               |
| [`docs/methode/nomenclature.md`](docs/methode/nomenclature.md) | **nommer et citer** : `<TYPE>_<CTX>_<TRI>-<n>`, les six types, les contextes, le **registre des trigrammes**           |
| [`docs/methode/conception.md`](docs/methode/conception.md)     | modules profonds, TDD, revue, relecture indépendante                                        |
| [`docs/methode/pare-feu-ci.md`](docs/methode/pare-feu-ci.md)   | les invariants vérifiés par la machine                                                      |
| [`GLOSSARY.md`](GLOSSARY.md)                                   | le langage ubiquitaire (glossaire, et rien d'autre)                                         |
| [`.claude/rules/`](.claude/rules/)                             | fiches transverses chargées par chemin — `tests.md` pour tout test ou configuration de test, `dependances.md` pour tout `package.json`, `documentation.md` pour toute documentation |
<!-- socle:routing -->
<!-- prettier-ignore-end -->

<!-- socle:avant-code -->

Toute divergence par rapport à ces règles fait l'objet d'une **ADR**, justifiée — jamais d'un écart silencieux.

## Méthode de travail

1. **Grilling** — faire tomber les non-dits avant d'écrire quoi que ce soit. Protocole : [`docs/methode/grilling.md`](docs/methode/grilling.md). Le projet est neuf : il est **architectural**, donc questions → approches → design → **spec écrite**.
   **On grille toujours avec les skills de Matt Pocock, jamais à la main** : `/mattpocock-skills:grill-with-docs`, c'est-à-dire `grilling` + `domain-modeling`. Seul un humain peut taper `grill-with-docs` ; quand l'agent doit griller sans qu'on l'ait tapé, il charge lui-même `mattpocock-skills:grilling` puis `mattpocock-skills:domain-modeling`. Si l'humain tape `grill-me`, l'agent charge aussi `domain-modeling` : ici, un grilling, c'est toujours `grill-with-docs`. Ils lisent et complètent `GLOSSARY.md` à la racine.
2. **Documentation** — glossaire, règles métier, ADR, spec technique. Format : [`docs/methode/decisions.md`](docs/methode/decisions.md). **Avant d'écrire la moindre ligne de documentation, charger le skill `maj-skills:documenter`** : il applique [`.claude/rules/documentation.md`](.claude/rules/documentation.md), une information à un seul endroit, partout ailleurs citée par son identifiant.
3. **Code** — **par balles traçantes** : construire d'abord une tranche minuscule de bout en bout, la faire tourner, demander un retour, puis étendre à partir de là — une tranche par fenêtre de contexte. À l'intérieur d'une tranche, TDD et les règles impératives du service concerné (`apps/<service>/CLAUDE.md`). Méthode : [`docs/methode/conception.md`](docs/methode/conception.md).

Les documents fournis en cours de projet atterrissent dans [`docs/sources/`](docs/sources/) — ce sont des **entrées brutes**, pas de la spécification.

**Après toute modification de code ou de documentation, lancer `graphify update .`** pour que le graphe de connaissance reste vrai.

## Agent skills

Les skills de Matt Pocock (`mattpocock-skills`) sont déclarés dans [`.claude/settings.json`](.claude/settings.json) : le marketplace `mattpocock/skills` et le plugin activé. En local, Claude Code propose de les installer à l'ouverture du dépôt ; dans le cloud, c'est le script de configuration de l'environnement qui les installe (`claude plugin marketplace add mattpocock/skills`, puis `claude plugin install mattpocock-skills@mattpocock`) **et les met à jour à chaque démarrage** (`claude plugin marketplace update mattpocock`, puis `claude plugin update mattpocock-skills@mattpocock`) : l'image de l'environnement garde la version de son dernier build, et `install` ne touche pas à un plugin déjà présent ; les commandes gardent le préfixe `/mattpocock-skills:` (par exemple `grill-with-docs`, `code-review`).

Les skills de Maj-agency (`maj-skills`, dépôt [`MAJ-agency/skills`](https://github.com/MAJ-agency/skills)) sont déclarés de la même façon : le marketplace `maj` et le plugin `maj-skills@maj` dans `.claude/settings.json` ; le dépôt est **public** : en local, Claude Code propose de l'installer à l'ouverture du dépôt ; dans le cloud, le script de configuration de l'environnement l'installe depuis GitHub (`claude plugin marketplace add MAJ-agency/skills`, puis `claude plugin install maj-skills@maj`) **et le met à jour à chaque démarrage** (`claude plugin marketplace update maj`, puis `claude plugin update maj-skills@maj`), dans toute session, celles lancées par une autre comprises. Ces skills vivent hors du dépôt : un projet ne les modifie jamais, il garde les siens sous .claude/skills. Préfixe `/maj-skills:` — les socles `socle-monorepo`, `socle-tests`, `socle-contrats`, `socle-nest-hexagonal`, `socle-web-next`, `socle-mobile-expo`, et la chaîne de production `socle-chaine-de-production`, `tickets`, `revue-adversariale`, `revue-de-ticket`, `sujet`, `fusionner`, `architecte`, `chantier`, `recette-humaine`, `criticite`, `documenter` pour toute écriture de documentation, et `documentation-seule` pour tout contrôle ajouté à `pnpm check`, au pre-push ou à la CI (plugin ≥ 3.2 ; `architecte` ≥ 5.0 ; `criticite` ≥ 7.14 ; `documenter` ≥ 9.49 ; `documentation-seule` ≥ 9.55). Ils portent le socle technique et la méthode, aucune règle métier. La version du plugin est figée au démarrage d'une session : un skill absent de la liste installée attend la session suivante ; s'il manque à une session lancée par une autre, elle l'écrit à qui l'a lancée et s'arrête.

### Issue tracker

Les issues et les specs vivent en markdown sous `docs/features/<feature>/<ctx>/` — pas de tracker externe, et **aucun dossier de travail hors de `docs/`**. Voir [`docs/agents/issue-tracker.md`](docs/agents/issue-tracker.md).

### Triage labels

Les cinq rôles canoniques, sans renommage, portés par une ligne `Status:` en tête de chaque ticket. Voir [`docs/agents/triage-labels.md`](docs/agents/triage-labels.md).

### Domain docs

Contexte unique : `GLOSSARY.md` + `docs/adr/` à la racine. Voir [`docs/agents/domain.md`](docs/agents/domain.md).
