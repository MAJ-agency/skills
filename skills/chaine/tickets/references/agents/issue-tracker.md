# Issue tracker : Markdown local dans `docs/features/`

Les specs et les tickets de ce dépôt vivent en Markdown, versionnés avec le code, sous `docs/features/`. Pas de tracker externe. Convention et scripts : skill `tickets` de `maj-skills`.

## Conventions

La grammaire des identifiants est celle de `docs/methode/nomenclature.md` (`ADR_ALL_ARC-1`) : `<TYPE>_<CTX>_<TRI>-<n>`, le type, le contexte (`ALL` toujours écrit), le trigramme du sujet, le numéro.

- Une feature par dossier, un sous-dossier par contexte : `docs/features/<feature>/<ctx>/`. Le dossier de contexte existe toujours, `all/` pour ce qui vaut partout, `nord/` pour un contexte (une organisation servie).
- La spec est un fichier `SPEC_<CTX>_<TRI>-<n>-<nom>.spec.md` de ce dossier. `n` est le prochain numéro libre, obtenu par `node scripts/docs/next-id.mjs SPEC <CTX> <TRI>` ; il est unique par type, contexte et trigramme dans tout `docs/`, jamais réutilisé. Un fichier = un sujet : une feature large donne plusieurs specs. Une spec née d'une demande porte `Origine: REQ_<CTX>_<TRI>-<n>`. Une spec déclare son module en tête, `EPIC: <id>` (un `epics[].id` du manifeste) : les règles qu'elle déclare réaliser, par un en-tête `Règles:` de la spec ou de ses tickets, rejoignent ce module dans Anchorpost ; une règle seulement citée dans le corps ne le rejoint pas, et un domaine ne donne pas de module.
- Les analyses et recherches vont dans le même dossier en `.analyse.md` ; une décision non tranchée en `.question.md` ; la carte d'un chantier en `.map.md`, sous le même identifiant que sa spec.
- Les tickets d'implémentation sont **un fichier par ticket** dans `issues/`, nommés d'après leur spec avec un index à deux chiffres : `issues/SPEC_<CTX>_<TRI>-<n>-<nom>.01.issue.md`, `.02.issue.md`… Jamais un fichier combiné. Un ticket se cite `SPEC_ALL_SOC-1.03`.
- Trois en-têtes en tête de chaque ticket, vérifiés par le gate `node scripts/verify/tickets.mjs` : `Status:` (valeurs dans `docs/agents/triage-labels.md`), `Type:` (obligatoire : `task`, `défaut`, `grilling`, `research`), `Règles:` (facultative : les règles que le ticket réalise ou corrige, par leur identifiant complet, chacune existant dans le registre de son contexte ou de `ALL`). Un ticket qui prouve une règle sans la réaliser (il en écrit les tests, une autre feature porte son code) la nomme sur une ligne `Prouve:`, jamais sur `Règles:`, qui dit ce que la feature réalise et seule lui donne sa criticité ; le gate lit `Prouve:` comme `Règles:`. Dans un projet suivi par Anchorpost dont l'index est au pivot 3, un ticket prêt ne cite que des règles classées (criticité et cas attendus), et son tableau `## Surfaces` nomme chaque cas attendu de ces règles, `RULE_<CTX>_<TRI>-<n>#<cas>`, avec la preuve qui le portera ou le ticket qui la portera : refus en `enforce`, avertissement en `observe`. Un ticket `Type: défaut` nomme dans la colonne « Preuve » de `## Surfaces` les tests qui prouvent la correction (`` `fichier.spec.ts` « titre exact » ``) ; `Fait`, ces tests existent et ne sont pas désactivés.
- **Sujet** : une spec découpée en plusieurs tickets qui se suivent porte en tête `Sujet: sujet/<nom>` (kebab-case), valable pour tous ses tickets. Un ticket peut la remplacer par sa propre ligne. Un ticket qui doit arriver seul en recette garde la spec, mais sa PR vise develop avec le label `hors-sujet`. Pas de ligne : la PR vise develop. Seule une carte de chantier (`*.map.md`) peut nommer plusieurs sujets (`Sujet: sujet/a, sujet/b`, virgules) ; une spec ou un ticket n'en nomme qu'un.
- Les commentaires et l'historique s'ajoutent en bas du fichier sous un titre `## Comments`, datés, les plus anciens en premier.
- Les décisions d'architecture ne vont pas dans le dossier feature : elles vont dans `docs/adr/` (`ADR_<CTX>_<TRI>-<n>-<slug>.md`, voir `docs/agents/domain.md`). Les règles métier qu'une spec découvre vont dans le registre, un fichier par règle (`docs/metier/regles/<ctx>/RULE_<CTX>_<TRI>-<n>.md`, gabarit `docs/agents/gabarits/regle.md`), jamais dans la spec : elle les cite.
- Une **demande** de la MOA, avant toute spec, est un fichier `docs/demandes/<ctx>/REQ_<CTX>_<TRI>-<n>-<slug>.md` (gabarit `docs/agents/gabarits/demande.md`) : `Status:` au même vocabulaire que les tickets (`Fait — <spec>` quand sa spec est faite), `Type: demande`, `Cible:`, `Demandeur:`, `Suite:` vers la spec née. Elle s'archive comme un ticket.

## Réserver un ticket (sessions parallèles)

Plusieurs sessions travaillent en même temps sur le dépôt : chaque ticket est **réservé avant la première ligne de code**. La ligne `Status:` ne suffit pas à réserver : elle n'arrive sur develop qu'à la fusion de la PR. La réservation visible tout de suite, c'est **la branche poussée et la PR brouillon**.

1. **Vérifier qu'il est libre** : `node scripts/docs/ticket-libre.mjs SPEC_ALL_SOC-1.03`. Le script croise la ligne `Status:` sur origin/develop et sur les branches `sujet/*`, les branches distantes qui portent l'identifiant (sauf celle dont la seule PR est fermée) et les PR ouvertes, par leur titre, leur branche ou les fichiers qu'elles ajoutent ou modifient. Sortie 0 : libre. Sortie 1 : pris, avec le nom de la branche ou le numéro de la PR → ne pas commencer. **Sortie 3** : sans `gh` authentifié (session cloud), les PR ne sont pas vérifiées ; le script donne les recherches à faire par l'outil GitHub MCP (`search_pull_requests`, puis `get_files` de chaque PR ouverte), et le ticket n'est libre que si elles ne le trouvent pas.
2. **Réserver tout de suite**, avant de coder :
   - Branche `<type>/<identifiant en minuscules, tirets bas et points en tirets>-<nom>`, par exemple `feat/spec-all-soc-1-03-couche-base`. L'identifiant dans le nom de branche est ce que le script détecte : il est obligatoire.
   - Premier commit : la ligne `Status: en cours — <branche>` dans le fichier du ticket. Le pousser.
   - Ouvrir aussitôt une **PR brouillon** dont le titre se termine par l'identifiant, par exemple `feat(api): couche base de données (SPEC_ALL_SOC-1.03)`. En session cloud, par l'outil GitHub MCP `create_pull_request` avec `draft: true` ; sinon `gh api -X POST 'repos/{owner}/{repo}/pulls' -f title='…' -f head=<branche> -f base=develop -F draft=true`. Sous CircleCI, chaque push d’une PR brouillon ne lance que `perimetre`, rouge (ADR « CI sur CircleCI ou GitHub Actions ») : c’est voulu, rien n’est vérifié avant la sortie du brouillon.
   - Une sous-PR de branche de sujet vise `sujet/<nom>` au lieu de develop (skill `sujet`). Avant le premier commit de code, `sujet.sh demarrer <identifiant>` place la branche sur le sujet ; il refuse un ticket dont la spec n'est pas encore sur sa base, ou dont un `Blocked by:` n'y est pas fait : attendre la fusion, ne jamais partir d'une branche de specs ni fusionner localement une dépendance.
3. **Livrer, c'est demander la relecture** (relecture indépendante, `docs/agents/chaine-de-production.md` § 5, étape 5) : la session ne se relit pas. Sortir la PR du brouillon, **puis** poser `Status: Fait — PR #<n>` et le pousser : ce dernier push crée le pipeline qui compte (sous CircleCI, un brouillon est rouge et sa sortie du brouillon ne lance rien ; jamais de commit vide pour relancer la CI) ; copier dans un commentaire la ligne que rend `node scripts/chaine/demande.mjs --session <la sienne> --conducteur <celle du conducteur, ou —>`, puis poser `à-relire` (sous-PR de sujet comprise) ; jamais `à-fusionner`, que le Relecteur du dépôt pose sur un verdict validé. En session cloud : `update_pull_request` (`draft: false`), `add_issue_comment`, `issue_write` (`labels`, la liste complète). Si GitHub refuse la sortie du brouillon (A-38) : `update_pull_request` (`state: closed`) sur l'ancienne, `create_pull_request` (`draft: false`, même branche, même base, même titre, même corps) pour la neuve, `issue_write` (les mêmes étiquettes), `add_issue_comment` (le nouveau numéro sur l'ancienne), d'une traite ; la branche est gardée, ce n'est pas un abandon (`chaine-de-production.md` § 5, étape 5).
4. **Abandonner** : fermer la PR brouillon, supprimer la branche. La ligne `Status:` de develop n'a pas bougé, le ticket redevient libre.

Une branche ou une PR d'une autre session ne se reprend pas sans l'accord de l'humain, même si elle paraît inactive.

## Un ticket prêt pour agent

`Status: ready-for-agent` veut dire qu'une session neuve peut le coder sans exploration large ni question : en tête `Modèle:`, `Fichiers chauds:` et, s'il y a lieu, `Blocked by:` et `Sujet:` ; dans le corps les sections `## Où`, `## Décisions`, `## Surfaces`, `## Vérification`. Format et raisons : la méthode de la chaîne, `chaine-de-production.md` § 3 (posée dans `docs/agents/` par `socle-chaine-de-production`). Gabarit : `docs/agents/gabarits/ticket.issue.md`. Le gate `tickets` refuse un ticket prêt qui ne le respecte pas.

## Archivage

Un ticket `Fait — PR #n` depuis plus de 180 jours quitte `issues/` pour `issues/archive/`, même nom, par `git mv` ; les liens relatifs qui le visent sont réécrits. Il reste citable par un `Blocked by:`, mais sort du gate, de la réservation et du tableau d'avancement. Le capitaine lance `node scripts/docs/archiver-tickets.mjs` (dry-run par défaut, `--appliquer` pour déplacer) une fois par mois, à la main, jamais en CI.

## Quand un skill dit « publier vers le tracker »

Créer un nouveau fichier sous `docs/features/<feature>/` (créer les dossiers si besoin).

- Une spec → `<ctx>/SPEC_<CTX>_<TRI>-<n>-<nom>.spec.md` avec `n` donné par `next-id.mjs SPEC <CTX> <TRI>`.
- Un ticket → `<ctx>/issues/SPEC_<CTX>_<TRI>-<n>-<nom-de-la-spec>.<NN>.issue.md`, `NN` = prochain index libre pour cette spec, `Type:` posé.
- Une règle → `docs/metier/regles/<ctx>/RULE_<CTX>_<TRI>-<n>.md`, `candidate`, écrite par la session qui écrit la spec qui la porte, à l'étape de la spec, après le grilling (l'architecte d'un programme, le conducteur au cadrage d'un chantier, ou la session qui la publie). Toute session qui crée un fichier de règle ou change son énoncé, celle qui code comprise, lance le skill `criticite` sur cette règle, avant tout code : si l'index du projet est au pivot 3, elle la classe et porte la commande jouée et chaque sortie brute dans la section `## Criticité` de sa PR ; sinon le skill s'arrête.
- Une demande → `docs/demandes/<ctx>/REQ_<CTX>_<TRI>-<n>-<slug>.md`, `needs-triage`.

## Quand un skill dit « récupérer le ticket »

Lire le fichier au chemin indiqué. L'utilisateur passe normalement le chemin, ou l'identifiant `SPEC_ALL_SOC-1.03`.
