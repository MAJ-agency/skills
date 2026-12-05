# Le banc du dépôt public perd sa liste privée : la couche 2 et le secret `DEPOT_PUBLIC_MOTS` sont retirés, la couche 1 reste

Status: Fait — plugin 9.12.2
Type: task
Modèle: sonnet — un retrait borné : trois fichiers supprimés, des blocs de bancs et de lecteurs retirés, deux phrases de documentation récrites. Aucune règle neuve. Qui veut changer une décision l'écrit à son lanceur, il ne tranche pas.
Blocked by: —
Dépendances: —
Fichiers chauds: `.github/workflows/depot-public.yml`, `scripts/depot-public-mots.mjs` et `scripts/depot-public-mots.test.mjs` (supprimés) ; `scripts/depot-public.mjs` (en-tête, `fichiersSuivis` et couche 2) ; `scripts/depot-public.test.mjs` (son commentaire de tête seul) ; `scripts/depot.test.mjs` (le bloc du workflow) ; `scripts/points-d-entree.test.mjs` (une entrée et un commentaire) ; `README.md` (la phrase des deux couches) ; `docs/agents/issue-tracker.md` (sa dernière phrase du § « public ») ; `.claude-plugin/plugin.json` et `NOTES-DE-VERSION.md` (chaque PR livrée les touche : la PR du ticket 1 de `cout-relecture` et celle du ticket 4 de `passe-de-forme` livrent en même temps). `skills/` n'est pas touché.

## Le besoin

Le ticket 125 (PR #215, plugin 9.3.3) a gardé la règle d'écriture du dépôt public par deux couches : des motifs génériques dans `pnpm test` (couche 1), et une liste privée de mots, lue dans le secret `DEPOT_PUBLIC_MOTS` par le workflow « Dépôt public » au push sur `main` (couche 2). Le secret n'a jamais été créé : depuis le 2026-12-02, chaque push sur `main` rend ce workflow rouge (« le secret DEPOT_PUBLIC_MOTS manque ou est vide »).

Le produit a tranché (`P-9` de la carte `docs/programmes/chaine-aikido.programme.md`, 2026-12-05) : **on ne maintient pas de liste de mots. La règle est simplement qu'on ne parle ni de projet client ni de personne dans ce dépôt.** Elle reste écrite (`docs/agents/issue-tracker.md`, `README.md`) et la couche 1 reste ; la couche 2 part.

Le besoin : **plus aucun workflow rouge faute de secret, plus aucun code ni banc qui suppose une liste privée, et une documentation qui dit la règle et la seule couche qui la garde.**

## Le relevé, sur `origin/main` à `19f7baf` (plugin 9.10.1)

- `.github/workflows/depot-public.yml` : le seul job `liste-privee`, qui lance `node scripts/depot-public-mots.mjs` avec le secret. Son en-tête (l. 5-6) met toute PR qui touche ce fichier, `scripts/depot-public.mjs` ou `scripts/depot-public-mots.mjs` sous la contre-relecture de l'architecte.
- `scripts/depot-public-mots.mjs` (149 lignes) et `scripts/depot-public-mots.test.mjs` (209 lignes) : le script de la couche 2 et son banc. Ce sont les seuls à importer `cheminPorteForme`, `entreesTrouvees`, `lireListe`, `motsDe`, `normaliser` de `scripts/depot-public.mjs`.
- `scripts/depot-public.mjs` :
  - l'en-tête (l. 1-12) décrit les deux couches. La l. 6-7 nomme la couche 2. Les l. 11-12 disent que deux formes échappent à la couche 1 et que « seule la couche 2 les garde » ;
  - `sansLaListe` (l. 19-20) retire `DEPOT_PUBLIC_MOTS` de l'environnement d'un processus, et `fichiersSuivis` l'appelle (l. 30) ; le JSDoc de `fichiersSuivis` (l. 22-26) nomme aussi le secret ;
  - la section « Couche 2 : la liste privée » (l. 184 à la fin) définit `CATEGORIES`, `normaliser`, `motsDe`, `lireListe`, `cheminPorteForme`, `contientForme` et `entreesTrouvees`. Ces exports et `sansLaListe` ne sont importés que par les deux fichiers supprimés. Des homonymes existent ailleurs, sans rapport (`normaliser` dans un script de `socle-tests`, `lireListe` dans `regles.mjs`) : ils ne changent pas.
- `scripts/depot-public.test.mjs` l. 5 : son commentaire de tête dit « La liste privée est la couche 2 (`depot-public-mots.mjs`), hors de `pnpm test`. »
- `scripts/depot.test.mjs` : de la l. 162 (le commentaire « Le workflow de la couche 2… ») à la fin du test « le workflow du dépôt public : au push sur main et à la main seulement… » (vers la l. 267) se trouvent :
  - les constantes `DEPOT_PUBLIC`, `SCRIPT_COUCHE_2` et `LIGNE_DU_SECRET` ;
  - les lecteurs `indentation` (l. 167) et `sousCle` (l. 169-182), puis `etapes` (l. 184-198) et `etapesDuSecret` (l. 201-207) ;
  - le jouet `WORKFLOW_JOUET` (l. 210-226), dont les l. 224-225 portent l'étape du secret ;
  - deux tests : « lecteurs du workflow du dépôt public : entrées piégées » (l. 228-243) et « le workflow du dépôt public : … » (l. 245-267).

  **`sousCle` sert encore ailleurs** : un test de `ci.yml` l'appelle aux l. 1579-1580. Ses seules épreuves sur entrées piégées sont les l. 229-236. Le `etapes` de la l. 1565 est une variable locale sans lien.
- `scripts/points-d-entree.test.mjs` : l'entrée `depot-public-mots` et son commentaire (l. 33-35). Le commentaire du dépôt jouet (l. 42-43) parle aussi de la couche 2 et du mot fictif `ZZQX`.
- `README.md` l. 215 et `docs/agents/issue-tracker.md` l. 15 : la phrase des deux couches nomme le workflow, le secret et le ticket 125.
- Aucun autre workflow, ni `package.json`, ni `scripts/bancs*.mjs` ne nomme ces fichiers (`grep`, au relevé).

## Décisions

1. **Supprimer** `.github/workflows/depot-public.yml`, `scripts/depot-public-mots.mjs` et `scripts/depot-public-mots.test.mjs`.
2. **`scripts/depot-public.mjs` ne garde que la couche 1.**
   - Retirer la section « Couche 2 » entière.
   - Retirer `sansLaListe`. `fichiersSuivis` passe `env` tel quel à `git` : sans secret, il n'y a plus rien à retirer. Son JSDoc (l. 22-26) ne nomme plus le secret.
   - Récrire l'en-tête : un seul banc, `depot-public.test.mjs`, dont ce module porte les lecteurs. La phrase des limites devient : ces deux formes ne sont pas prises, et la règle d'écriture les interdit quand même.
   - Au relevé, aucun export de la couche 2 n'est importé ailleurs. Si `git grep` en trouve un au moment du travail, il reste, et la session le note sous `## Comments`.
3. **Les bancs suivent.**
   - Dans `scripts/depot.test.mjs` :
     - restent `indentation` et `sousCle`, et leurs assertions des l. 229-236, dans un test renommé « lecteur sousCle : entrées piégées », sur un `WORKFLOW_JOUET` réduit aux l. 210-221 (sans l'étape du secret). Le commentaire de la l. 162 est récrit : il présente `sousCle`, lecteur des clés d'un workflow, sans parler de la couche 2 ;
     - partent `DEPOT_PUBLIC`, `SCRIPT_COUCHE_2`, `etapes`, `LIGNE_DU_SECRET`, `etapesDuSecret`, les assertions des l. 237-242 et le test des l. 245-267.
   - Dans `scripts/depot-public.test.mjs`, le commentaire de tête (l. 1-5) ne dit plus qu'il y a une couche 2 : la dernière phrase part, et « La couche 1 du banc » devient « Le banc ». Aucune assertion de ce fichier ne change.
   - Dans `scripts/points-d-entree.test.mjs`, retirer l'entrée `depot-public-mots` et son commentaire. Le commentaire du dépôt jouet ne parle plus de la couche 2. Le mot fictif peut rester, s'il ne sert plus que de contenu.
   - Aucun autre test ne change, et aucun n'est assoupli. Le `...(script.env ?? {})` de `points-d-entree.test.mjs` reste, même si plus aucune entrée ne porte `env`.
4. **La documentation dit la règle et une seule couche.**
   - Dans `README.md` l. 215, la phrase « La règle d'écriture est gardée par deux couches : … » devient : la règle d'écriture est gardée par `scripts/depot-public.test.mjs`, dans `pnpm test`, qui refuse sur toute PR des formes génériques (même énumération qu'aujourd'hui). Un nom de client ou de personne qu'aucune forme générique ne prend ne s'écrit pas : la règle le dit et la relecture le voit (`P-9`).
   - La suite de la ligne (`Claude-Session:`, `attribution.yml`, ticket 128) ne change pas.
   - Dans `docs/agents/issue-tracker.md` l. 15, la dernière phrase devient, en anglais comme le reste du fichier : « The rule is guarded by `scripts/depot-public.test.mjs` in `pnpm test`, which refuses generic forms on every PR; no private word list is kept (`P-9` of `chaine-aikido`): a client or a person that no generic form catches is simply not written. »
   - Le reste de la ligne ne change pas.
5. **Le ticket 125 reste tel quel** : c'est l'historique. Aucun autre ticket ni carte n'est touché, sinon ce ticket-ci (`Status:` et `## Comments`).
6. **Aucun geste d'administrateur** : le secret n'existe pas, il n'y a rien à supprimer. Les exécutions rouges passées du workflow restent dans l'onglet Actions.
7. **La version** : le correctif suivant de `main` au moment de la PR, au troisième chiffre. La session lit `main` juste avant de pousser, car deux autres PR livrent en même temps. La version va dans `.claude-plugin/plugin.json` et dans `NOTES-DE-VERSION.md`. La note dit :
   - sous « Ce qui change » : le workflow « Dépôt public » et sa liste privée sont retirés (`P-9`), la couche 1 reste dans `pnpm test`, et la règle d'écriture ne change pas ;
   - sous « Ce qu'un projet fait pour en profiter » : rien, cela ne concerne que ce dépôt.
8. **Les commits et le corps de la PR ne portent pas la ligne `Claude-Session:`** (`CLAUDE.md`, `P-69`). `node scripts/attribution.mjs` passe avant chaque push.

## Vérification

1. `git grep -n -E "DEPOT_PUBLIC_MOTS|depot-public-mots|liste privée|liste-privee|SCRIPT_COUCHE_2" -- . ':!docs/issues' ':!docs/programmes'` ne rend que la ligne de `NOTES-DE-VERSION.md` qui annonce ce retrait, et les notes des versions passées.
2. `node --test scripts/depot-public.test.mjs scripts/depot.test.mjs scripts/points-d-entree.test.mjs` est vert.
3. `pnpm test` est vert en local. Si ce n'est pas faisable, au moins les groupes `rapides` et `references` par `node scripts/bancs.mjs jouer <groupe>` ; la CI de la PR fait foi.
4. La PR est verte, et « Attribution » passe.

## Limite

L'en-tête du workflow supprimé mettait sous la contre-relecture de l'architecte toute PR qui touche `depot-public.mjs`. Celle-ci y passe : l'architecte relit le diff avant l'ordre de fusion. La session livre comme d'habitude, et l'architecte retire le label s'il trouve un écart.

## Comments

- 2026-12-05 — Relu par un agent neuf (`maj-skills:axe-de-relecture`) : trois bloquants corrigés (le commentaire de `depot-public.test.mjs`, un « couche 2 » sans rapport sous `skills/` retiré du motif de la vérification 1, `sousCle` et ses épreuves gardés), remarques intégrées.
- 2026-12-05 — Fait en 9.11.1 (main était en 9.11.0 à la lecture). Aucun export de la couche 2 n'était importé hors des deux fichiers supprimés ; `git grep` ne rend que la note de la 9.3.3 dans `NOTES-DE-VERSION.md` en dehors des tickets et programmes.
- 2026-12-05 — Livré en 9.12.2 : main a reçu 9.11.1 à 9.12.1 pendant la relecture ; la fusion de main a mêlé les notes de version, rétablies (entrée 9.12.1 de main intacte, entrée du ticket en 9.12.2).
