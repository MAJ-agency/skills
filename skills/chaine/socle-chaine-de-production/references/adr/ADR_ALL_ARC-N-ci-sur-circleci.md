# ADR_ALL_ARC-{{N}} — La CI tourne sur CircleCI ; chaque job est dans le pipeline, et un vert prouve une vérification

- Statut : **acceptée**
- Date : {{DATE}}
- Décideurs : le produit (la CI des projets passe sur CircleCI), le socle de la chaîne de production pour la transposition
- Portée : `.circleci/config.yml`, `scripts/ci/`, `scripts/verify/circleci-*.mjs`, `scripts/chemins-documentation.json`, `scripts/check.mjs` (`check:circleci`, `CHECK_DOC_SEULE`), la protection de `develop` et de `main`, la méthode ({{ADR_CHAINE}})

## Contexte

Depuis le 2026-11-26, GitHub Actions ne démarre plus aucun job dans les projets de l'organisation : une PR ne peut plus satisfaire ses checks exigés. CircleCI est branché sur GitHub par une organisation de type OAuth. Trois faits de CircleCI changent la CI :

- **un push crée un pipeline, rien d'autre.** Ouvrir une PR, la sortir du brouillon ou retoucher sa description n'en crée aucun ; le pipeline ne sait rien de la PR ;
- **un job absent du pipeline ne publie aucun statut** : un check exigé resterait en attente pour toujours (sur Actions, un job sauté par son `if:` comptait comme réussi) ;
- **les statuts sont des statuts de commit** (`ci/circleci: <job>`), pas des check-runs.

Le premier modèle arrêtait tous les jobs verts sur une PR en brouillon ou une branche sans PR. Avec la méthode d'alors (la PR sort du brouillon après le dernier push), le sommet gardait les verts du brouillon, et le capitaine pouvait fusionner un sommet que rien n'avait vérifié.

## Décision

1. **La CI des PR et des pushes sur `develop` et `main` tourne sur CircleCI** (`.circleci/config.yml`), sans orbe. Le socle ne pose plus `.github/workflows/ci.yml`, `pr-titre.yml` ni zizmor, qui n'a plus d'objet sans workflow Actions : le gate `circleci-durcie` tient le durcissement.
2. **Cinq jobs, chacun un check `ci/circleci: <nom>`.** `perimetre` (ce que le pipeline vérifie, `scripts/ci/perimetre.mjs`), `qualite` (`pnpm check`, miroir du pre-push, et l'ordre des migrations sur une PR vers develop), `commits` (les messages de commit, dépendances installées), `test-db` (les suites Postgres de l'API), `pr-titre` (le titre et la description, comme le capitaine). Le workflow `pr` (toute branche hors develop et main) les porte tous ; le workflow `push` (develop et main) les mêmes, de mêmes noms, sans `pr-titre`.
3. **Chaque job fait partie du pipeline.** Il lit le périmètre (commande `sauter-si`) et s'arrête vert (`circleci-agent step halt`) s'il n'a rien à vérifier : `test-db` sur un diff de documentation seule, `pr-titre` sans PR vers develop ou un sujet.
4. **Un vert prouve une vérification.** `perimetre` lit la PR de la branche dans l'API GitHub, avec un jeton en lecture seule (contexte `{{PROJET}}-github-lecture`, porté par `perimetre` et `pr-titre` seuls). Il est **rouge**, et aucun autre job ne démarre, quand rien ne serait vérifié : PR en brouillon, ou branche toujours sans PR après 3 minutes de relecture (« aucune PR : pousser après l'ouverture de la PR »). Une branche `sujet/*` ou `livraison/*` sans PR n'attend pas : elle se vérifie contre develop, et la PR de livraison que `sujet.sh livrer` ouvre sans push porte des verts réels. Seule une PR vers une base hors develop, main et `sujet/` s'arrête verte. Seul un pipeline déclenché par l'API ou à la main (`pipeline.event.name` vaut `api`) vérifie une PR en brouillon ; un événement vide, inconnu, planifié (`schedule`) ou `custom_webhook` la laisse rouge.
5. **La méthode change en conséquence** ({{ADR_CHAINE}}) : la PR sort du brouillon **avant** le dernier push, et ce dernier push (au plus tard la ligne `Status: Fait — PR #<n>` du ticket) crée le pipeline qui compte. Jamais de commit vide pour relancer la CI. Si GitHub refuse à la session la sortie du brouillon, elle ferme sa PR et en rouvre une hors brouillon, puis pousse ({{ADR_CHAINE}}, étape 5).
6. **Pas de relance par le capitaine.** Relancer un pipeline demanderait un jeton CircleCI dans chaque environnement de session : une PR rouge est renvoyée à sa session avec le contrôle nommé, qui corrige et pousse.
7. **Documentation seule.** La liste blanche de `scripts/chemins-documentation.json` (au projet) dit quels chemins sont de la documentation seule ; sur un tel diff, `qualite` joue `pnpm check` en `CHECK_DOC_SEULE=1` (les seules étapes de sa clé `etapes`) et `test-db` s'arrête. Ce qu'un gate lit comme donnée (règles, specs, tickets, gabarits) n'y entre pas. Dans le doute, la PR est vérifiée en entier.
8. **Durcissement**, contrôlé par `pnpm check:circleci` (gate `circleci-durcie`, puis `circleci config validate`, exigée sous CircleCI) : images épinglées par empreinte, aucun orbe, aucune valeur que l'auteur d'une PR contrôle (`pipeline.event.github.*`, `pipeline.git.branch`) interpolée par `<< >>`, fichiers téléchargés vérifiés par SHA-256. `.circleci/**` et `scripts/ci/**` sont des chemins sensibles.
9. **Checks exigés.** Sur `develop`, les jobs du workflow `pr`, `pr-titre` excepté (le capitaine reste le juge). Sur `sujet/*`, aucun ruleset de checks : il refuserait les pushes directs du capitaine (fusion d'une sous-PR, mise à jour avec develop) ; le capitaine juge les statuts d'une sous-PR avant de la fusionner, et la livraison du sujet vers `develop` passe les checks de `develop`. Sur `main`, dont les PR viennent de develop et ne voient que le workflow `push`, les jobs du workflow `push` de mêmes noms, sans `perimetre`. L'admin les bascule après un premier pipeline vert (`docs/agents/chaine-admin.md`).

## Alternatives écartées

| Option                                                         | Pourquoi écartée                                                                                                               |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Rester sur GitHub Actions                                      | Il ne démarre plus : aucune PR n'entre.                                                                                        |
| Arrêter vert un brouillon ou une branche sans PR               | Un vert sans vérification : le sommet sorti du brouillon sans push serait fusionné sur des verts qui n'ont rien vérifié.       |
| Relancer le pipeline à la sortie du brouillon (API CircleCI)   | Un jeton CircleCI dans chaque environnement de session, des crédits CI de plus ; un oubli resterait vert.                       |
| Rouge immédiat sur une branche sans PR                         | Une PR s'ouvre juste après son push : elle resterait rouge, sans pipeline pour la reverdir.                                    |
| « Only build pull requests »                                   | En organisation OAuth, plus aucun workflow ne démarre.                                                                         |
| Configuration dynamique (setup workflow), job exclu            | Un job exclu ne publie aucun statut : les checks exigés resteraient en attente.                                                |
| Commitlint par `pnpm dlx`                                      | La config étend `@commitlint/config-conventional`, introuvable hors du `node_modules` du dépôt ; une plage de version y échoue. |
| Valeurs `pipeline.event.github.*` passées par `environment:`   | Elles n'existent pas en OAuth, et une valeur que l'auteur d'une PR contrôle finirait dans une commande.                         |

## Conséquences

- Un jeton GitHub en lecture (dépôt seul, _Pull requests: read_, _Contents: read_) vit dans le contexte `{{PROJET}}-github-lecture` ; il expire au bout d'un an et se renouvelle à la main.
- Une PR en brouillon est rouge : c'est voulu. Une session qui pousse avant d'ouvrir sa PR la voit rouge si la PR n'est pas ouverte dans les 3 minutes : elle pousse de nouveau après l'ouverture. Si GitHub lui refuse la sortie du brouillon, elle rouvre sa PR hors brouillon (étape 5 de la méthode), puis pousse.
- `pnpm check` gagne `check:circleci` ; en local, sans la CLI CircleCI, la validation est sautée et le dit.
- Le capitaine et les outils qui lisent les checks lisent les statuts de commit autant que les check-runs : leur adaptation suit la pose.
