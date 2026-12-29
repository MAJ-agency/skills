---
name: cahier-de-recette
description: Recette de livraison par un cahier de recette jouable — un fichier `docs/recette/campagnes/<slug>/cahier.json` versionné dans le projet (parcours, cas aux identifiants explicites et stables `R1.4`, comptes, préalables `M<n>`, fichiers fictifs), une page Claude Artifact où une recetteuse humaine coche chaque cas (Conforme, Anomalie avec gravité, Bloqué, Non joué, note, captures, export CSV), et ses résultats lus dans la base de l'artifact. Six phases avec arrêts : rédiger (arrêt pour validation humaine), mettre en place et cocher les préalables, publier et prévenir la recetteuse, lire les résultats, rejeu agent dans le navigateur sur demande seulement, trier (défaut, décision du produit, écart du cahier). `poser` branche un projet (section `recette` de `.claude/chaine.json`, scripts de mise en place et de vérification des préalables). À utiliser quand on demande un « cahier de recette », une « recette de livraison », une « campagne de recette », de « faire jouer la recette » à quelqu'un, de lire ou trier les résultats d'une recette, ou de rejouer une recette dans le navigateur.
argument-hint: '<slug> [--phase poser|rediger|preparer|publier|resultats|rejeu|trier]'
---

# Cahier de recette jouable

Une livraison se recette en la faisant jouer par un humain sur l'environnement d'essai, cas par cas, dans une page qui garde chaque résultat. Le cahier est une donnée du projet, versionnée, que ce skill valide, met en page et relit. Ce qui change d'un projet à l'autre (adresse de l'environnement d'essai, mise en place des données, lecture des courriels de démonstration, photo de la base) vient du branchement du projet, jamais du skill.

**À côté de `recette-humaine`, pas à sa place.** `recette-humaine` inventorie un module et le prouve par des tests rouges, côté code. Ce skill recette une livraison par les écrans, côté utilisateur. Les deux partagent les neuf familles de défauts (A à I) et le format du ticket de défaut (`recette-humaine`, `references/methode.md`) : les anomalies triées en défauts ici entrent dans sa phase 4, « tickets ».

**Avant la recetteuse**, une première passe par un agent, sur une copie locale : le skill `lancer-recette`. Ses résultats sont signés « par l'agent » dans la page, et une saisie de la recetteuse les remplace.

Méthode, règles de rédaction et leçons des campagnes passées : [`references/methode.md`](references/methode.md). Format du cahier : [`references/format.md`](references/format.md). Branchement d'un projet : [`references/branchement.md`](references/branchement.md).

## Le script

Un seul, lancé depuis le dossier du skill, la racine du projet en dossier courant, sans variable d'environnement. `<dossier du skill>` est le dossier de base que l'outil Skill donne au chargement (à défaut, `~/.claude/plugins/marketplaces/maj/skills/chaine/cahier-de-recette`).

```bash
node <dossier du skill>/scripts/cahier.mjs valider docs/recette/campagnes/<slug>/cahier.json [--precedent <ancien>] [--registre <dossier> | --sans-registre]
node <dossier du skill>/scripts/cahier.mjs page docs/recette/campagnes/<slug>/cahier.json --sortie <scratchpad>/cahier-<slug>.html
node <dossier du skill>/scripts/cahier.mjs resultats docs/recette/campagnes/<slug>/cahier.json <export> [--le <date ISO>]
node <dossier du skill>/scripts/cahier.mjs branchement
```

Sorties : 0 ; 1 cahier, résultats ou branchement refusés (la liste des raisons sur la sortie d'erreur) ; 2 usage ou fichier illisible. Les avertissements (un compte ou un préalable que rien ne cite) ne refusent rien. Le script ne lit et n'écrit que sous la racine du projet et sous le dossier temporaire (le scratchpad de la session) : un export ou une page s'y écrivent. `--sans-registre` se dit dans la PR : les règles citées n'ont pas été vérifiées.

## Ce qu'une campagne laisse dans le projet

```
docs/recette/campagnes/<slug>/
  cahier.json        le cahier, versionné (format : references/format.md)
  fichiers/          les fichiers fictifs que la recetteuse dépose (logos, PDF), jamais un document réel
  campagne.md        l'adresse de la page, les versions publiées, le journal du tri
  resultats-<AAAA-MM-JJ>.md   chaque lecture des résultats, telle que le script la rend
  rejeu-<AAAA-MM-JJ>.md       chaque rejeu agent, s'il y en a un
```

Branche `recette/<slug>` depuis `origin/develop`, PR brouillon dès le premier commit. Les correctifs n'y vont pas : ils passent par la chaîne ordinaire.

## Phase 0 — poser (`--phase poser`, une fois par projet)

1. `node <dossier du skill>/scripts/cahier.mjs branchement` : il dit ce qui manque.
2. Écrire la section `recette` de `.claude/chaine.json` et les scripts du projet que [`references/branchement.md`](references/branchement.md) décrit : `mettreEnPlace` et `verifierPrealables`, obligatoires ; `courriels`, facultatif ; `photo` et `remiseEnEtat`, les deux ou aucun. `.claude/**` est un chemin sensible du socle : la PR qui pose la section passe par la relecture qui lui revient.
3. Rejouer `branchement` jusqu'à `branchement complet`. Sans `.claude/chaine.json` (socle de la chaîne absent), le dire et s'arrêter : `socle-chaine-de-production` d'abord.

## Phase 1 — rédiger (`--phase rediger`, par défaut)

1. Lire la livraison : les specs et tickets livrés, les PR fusionnées depuis la dernière recette, les règles citées (`docs/metier/regles/`), les retours du client qui l'ont demandée.
2. Écrire `cahier.json` selon [`references/methode.md`](references/methode.md) § « Rédiger » : un parcours par sujet livré, chaque cas un compte, des étapes, un attendu au texte exact ; un cas « téléphone » par parcours ; des préalables `M<n>` qui disent l'état de départ ; des données de démonstration qui se prêtent au geste (épreuve à venir, inscriptions ouvertes, catégorie ouverte).
3. `valider`, jusqu'à zéro erreur. Écrire `campagne.md` (slug, version 1, base `develop` à `<sha>`).
4. **Arrêt.** Le cahier se relit par un humain (le responsable du produit, ou qui la recette est livrée) avant toute mise en place : il tranche les « à confirmer », retire ou ajoute des cas. Rien ne se pose sur l'environnement d'essai avant son « validé ». Ses corrections sont une nouvelle version (phase 6, « écart du cahier »), sauf avant la première publication, où la version reste 1.

## Phase 2 — préparer (`--phase preparer`)

1. `recette.mettreEnPlace <dossier de la campagne>` : pose les préalables **par les gestes de l'application** (son API, comme le navigateur, avec les comptes de démonstration), jamais par SQL. Idempotent : rejouable sans doubler une donnée.
2. `recette.verifierPrealables <dossier de la campagne>` : relit chaque préalable par l'application ; sortie 0 seulement quand tous tiennent. Un préalable qui ne tient pas se corrige (mise en place, ou texte du préalable) avant de publier.
3. Regrouper les gestes par compte (`methode.md`, « Le limiteur de connexions ») : une connexion par compte, pas une par geste.

## Phase 3 — publier et prévenir (`--phase publier`)

1. `page … --sortie <scratchpad>/cahier-<slug>.html`. Le script valide d'abord, et refuse une page de plus de 16 Mo.
2. **Première publication** : outil Artifact, `file_path` cette page, `capabilities` exactement le contenu de [`references/page/capacites.json`](references/page/capacites.json) (`db` pour les résultats, `user` pour les noms, `assets` en `upload: "interact"` pour que la recetteuse, contributrice, dépose ses captures, `downloads` pour l'export CSV et les fichiers fictifs), une `description` d'une phrase, `icon` `checklist`. Écrire l'adresse rendue dans `campagne.md`. **Republication** (nouvelle version du cahier) : la même adresse, `url` passée, `capabilities` omis ; les résultats restent, attachés aux identifiants de cas.
3. Cocher les préalables vérifiés : `ArtifactData` `batch`, collection `prealables`, un document par `M<n>` (`{ "fait": true, "par": null, "le": "<ISO>" }`). Seuls ceux que `verifierPrealables` a vus tenir.
4. Un passage fonctionnel, une fois : `ArtifactData` `list` de `prealables`, qui doit rendre ce qui vient d'être coché.
5. **Prévenir la recetteuse** : la session rédige le message (l'adresse de la page, la consigne de jouer dans l'ordre, le délai) et le donne à l'humain qui l'envoie ; le partage de la page (accès « Contributeur », pour qu'elle écrive) se fait par le menu Partager, par son propriétaire. La session n'envoie rien elle-même.
6. **Arrêt** : la recetteuse joue. La session ne relance pas de lecture en boucle.

## Phase 4 — lire les résultats (`--phase resultats`)

1. `ArtifactData` `list`, collections `resultats` puis `prealables`, avec `out_dir` `<scratchpad>/export-<slug>` (paginer par `query.cursor` au-delà de 100 documents).
2. `resultats docs/recette/campagnes/<slug>/cahier.json <scratchpad>/export-<slug> > docs/recette/campagnes/<slug>/resultats-<AAAA-MM-JJ>.md`, commité. Ce Markdown porte l'avancement par parcours, les préalables non cochés, les anomalies triées par gravité puis dans l'ordre du cahier (attendu et note telle quelle), les bloqués, les « à confirmer » joués, les cas révisés depuis la saisie (à rejouer) et les saisies hors cahier. Il ne porte aucun nom ni identifiant de personne.
3. Une capture citée s'ouvre par l'outil Artifact, `action: "read"`, `url` de la page, `path` l'identifiant de la capture.
4. Ce que la page montre et ce que le script lit ne divergent jamais : un écart est un défaut du script ou de la page, à remonter au plugin.

## Phase 5 — rejeu agent (`--phase rejeu`, sur demande seulement)

Jamais de lui-même : seulement quand l'humain le demande, et seulement quand `branchement` dit « rejeu agent : possible » (`recette.photo` et `recette.remiseEnEtat` déclarées). Sans elles, le dire et s'arrêter : un rejeu laisse des traces dans l'environnement d'essai que rien ne saurait défaire.

1. **Photo avant tout geste** : `recette.photo <étiquette>`, l'étiquette notée dans `rejeu-<date>.md`. Échec : rien ne se joue.
2. Rejouer les cas dans le navigateur intégré, dans l'ordre du cahier, groupés par compte dans chaque parcours. Pour chaque cas : le statut, le **texte exact affiché**, la largeur d'écran, l'heure. Le rejeu écrit dans `rejeu-<date>.md`, jamais dans la base de l'artifact : les résultats de la recetteuse ne se recouvrent pas.
3. Le panneau du navigateur intégré peut être masqué : une mise en page se vérifie par des mesures JavaScript (`getBoundingClientRect`, `scrollWidth` contre `clientWidth`), pas sur une capture seule (`methode.md`).
4. **Remise en état, vérifiée** : `recette.remiseEnEtat <étiquette> --essai`, puis sans `--essai` ; sortie 0 seulement quand la base est revenue à la photo, hors de ce que la commande déclare. Échec ou écart restant : s'arrêter, le dire à l'humain avec la sortie, ne rien rejouer.

## Phase 6 — trier (`--phase trier`)

Chaque anomalie, chaque bloqué et chaque « à confirmer » reçoit un tri, écrit dans `campagne.md` (identifiant du cas, tri, suite) :

- **Défaut** : le logiciel ne fait pas ce qui a été décidé. Un ticket de défaut au format de `recette-humaine` (phase 4 et `references/methode.md` § « Le ticket d'un défaut »), avec sa famille A à I, le cas `R<n>.<k>` et le texte exact constaté ; puis la chaîne ordinaire (ticket libre, branche, relecture).
- **Décision du produit** : l'attendu n'est pas tranché, ou deux sources se contredisent. Une question au produit (`docs/questions-ouvertes.md` quand le projet le tient), jamais un ticket inventé.
- **Écart du cahier** : le cahier se trompait (étape fausse, attendu mal écrit, donnée de démonstration inadaptée). Une nouvelle version : corriger les cas (`revise` à la nouvelle version), en ajouter sous un numéro jamais distribué, en retirer par `retire` avec sa raison, `version` + 1 ; `valider --precedent <cahier de la version d'avant>` (`git show <ref>:docs/recette/campagnes/<slug>/cahier.json` dans un fichier du scratchpad) ; republier à la même adresse (phase 3, point 2). La page marque « à rejouer » un cas révisé depuis sa saisie.

Les tickets ouverts et les questions posées se citent dans la PR de la campagne. La recette se clôt quand chaque anomalie a son tri et que la dernière lecture des résultats est commitée.

## Ne jamais

- Déduire l'identifiant d'un cas de sa position, renuméroter, réutiliser un identifiant, ou supprimer un cas : il se marque `retire`.
- Poser un préalable par SQL, ou mettre en place quoi que ce soit avant le « validé » de la phase 1.
- Rejouer dans le navigateur sans demande, sans photo, ou sans remise en état vérifiée ensuite.
- Écrire les résultats d'un rejeu agent dans la base de l'artifact, ou corriger une saisie de la recetteuse.
- Mettre une donnée réelle (personne, adresse, document) dans un cahier, un fichier fictif ou une capture.
- Corriger du code de production dans la branche de la campagne.
- Envoyer un message ou partager la page à la place de l'humain.
