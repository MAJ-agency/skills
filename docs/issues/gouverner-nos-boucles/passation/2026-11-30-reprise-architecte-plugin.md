# Reprise de l'architecte A (le plugin, chantier 3 « relecture indépendante ») — 2026-11-30

Passation demandée par le produit le 2026-11-30 : arrêt de l'architecte A, reprise par un architecte sur un autre compte. Cette page remplace, pour l'état courant, celle du 2026-11-27 ; celle-ci reste vraie pour la méthode (régime de contre-revue, remise sur `main`, capitaine à la demande).

Le dépôt est public : cette page, la carte et tout ce que vous écrivez ici ne nomment ni personne, ni dépôt client, ni sigle client, ni le mot du secteur, et ne portent aucun identifiant de session, d'environnement ou de tâche planifiée. Une session se nomme par son libellé `<rôle> <ticket, chantier ou programme> du <date>` (`A-275`) ; vous retrouvez les sessions par `list_sessions` et leurs étiquettes (`programme:gouverner-nos-boucles`, `role:<rôle>`). Le banc du dépôt (`scripts/depot-public.test.mjs`, couche 1) refuse ces formes dans `pnpm test` : jouez-le avant chaque commit de documentation.

## Mise à jour du 2026-11-30, 23 h UTC, par l'architecte de suite

Cette section l'emporte sur « État au 2026-11-30 » et « La suite du programme » ci-dessous, écrits à la passation.

- **Ticket 35** : abandonné (`wontfix`, `A-283`) après trois tours de relecture neuve ; ne pas le récrire.
- **Ticket « Prettier »** : écrit, c'est le ticket 126 (vingt fichiers posés, cinq tables à zone d'insertion, `A-279`, `A-280`) ; il attend l'accord du produit sur la dépendance `prettier`.
- **Ticket 127** : écrit et relu, les huit contournements du ticket 35 au banc de la garde.
- **Capitaine de `skills`** : celui du programme « définitions d'agents », lancé le 2026-11-30 à 20 h 59 UTC ; voir la fiche de la carte.
- **La suite** : la fiche et le journal de la carte font foi.

## État au 2026-11-30

- `main` de `MAJ-agency/skills` à `19e61af`, plugin **9.3.3**.
- **Mise en public de l'arbre faite**, en trois PR, toutes contre-relues, fusionnées et vérifiées à la source (arbre de `main` égal au sommet ordonné) :
  - PR1 #209 (ticket 111, 9.3.0) : noms de personne, de dépôts et de sigles clients, mot du secteur et identifiants de session retirés de l'arbre ; l'organisation auteur et titulaire ;
  - PR2 #212 (ticket 124) : la documentation de ce programme sur `main`, nettoyée ; passations déjà lues retirées ; cartes des programmes vivants au libellé ; quatre annexes signalées par CodeQL retirées (`A-277`) ;
  - PR3 #215 (ticket 125, 9.3.3) : le banc en deux couches (`A-273`) — couche 1 dans `pnpm test` sans aucun mot privé ; couche 2, le workflow `.github/workflows/depot-public.yml`, qui lit la liste privée dans le secret `DEPOT_PUBLIC_MOTS` au push sur `main` et à la main, sur `main` seulement.
- **Aucune session de ce programme en vie** : tickets, capitaines à la demande, tous archivés, avec leurs coûts dans `## Coût` de la carte. Ce programme n'a ni conducteur ni fille en cours. Aucun réveil en attente.
- **Capitaine de `skills`** : celui de « socles à jour » (capitaine skills du 2026-11-29) tient la file de tout le dépôt au label et à l'ordre ; ce programme n'en lance pas d'autre tant qu'il vit. S'il est archivé, lancez-en un à la demande sur un ordre posé (`lancement.md`, « Procédure d'un dépôt sans la chaîne », copiée entière).
- **Branche de documentation de l'architecte A** : `claude/jolly-mayer-5c9pr2`, arbre égal à `main` plus le journal et les coûts jusqu'au 2026-11-30 (commit de merge après la PR2, `A-276`). Un architecte sur un autre compte travaille sur sa propre branche, partie de `main` ou de celle-ci.

## Ce qui attend le produit (à lui rappeler, sans le relancer en boucle)

1. **Créer le secret `DEPOT_PUBLIC_MOTS`** (geste d'administrateur). Le premier passage du workflow « Dépôt public » sur `main` est rouge, sortie 2, « le secret manque ou est vide » : attendu, sans effet sur les PR, journal relu, rien de privé. La liste n'existe que chez le produit (elle lui a été remise hors du dépôt) ; elle ne passe jamais par le dépôt, une PR, un commentaire, une issue ni un journal de CI. Procédure : ticket 125, section « La procédure du secret ». Après création : **Actions**, « Dépôt public », **Run workflow** sur `main` ; le journal attendu est « 23 entrées, … fichiers lus, 0 trouvaille ». Une trouvaille donne fichier, ligne, rang et catégorie : la correction passe par une PR ordinaire qui ne nomme pas le mot.
2. **Les branches anciennes** deviennent publiques avec le dépôt (dont l'historique de `claude/jolly-mayer-5c9pr2` avant le gel, qui porte l'ancienne documentation). `P-63` (2) garde l'historique ; le banc ne lit que l'arbre. Supprimer des branches est une décision du produit : ne rien supprimer sans elle.
3. **La ligne `Claude-Session:`** des commits : chaque fusion par squash la recopie dans l'historique de `main` (le squash de #209 en porte onze). Les PR #212 et #215 l'ont omise, comme les commits de l'architecte A depuis le 2026-11-29. Décision du produit attendue : l'omettre dans toutes les PR du dépôt ? D'ici là, les prompts de session de ce programme la font omettre (ticket 125, décision 8).

## La suite du programme (partie A)

1. **Ticket 35** (`needs-triage`) : à récrire contre le lecteur de commandes par jetons (`A-51 ter`) avant tout lancement.
2. **Le ticket « Prettier, 18 fichiers »**, suite du ticket 114 : à écrire.
3. **Les lots suivants de la spec** `relecture-independante.spec.md`, tels que la passation du 2026-11-27 les ordonne (le lot qui revient aux architectes des projets leur est transmis, pas codé ici).
4. **Garder l'arbre propre** : toute PR qui touche `scripts/depot-public.mjs`, `scripts/depot-public-mots.mjs` ou `.github/workflows/depot-public.yml` touche du code qui tourne avec le secret sur `main` ; sans `CODEOWNERS`, seule la contre-relecture de l'architecte la tient (ticket 125, « Limite ») — le dire dans le verdict.

## Les autres architectes à connaître

- **Architecte B** (partie Anchorpost de ce programme, architecte preuve-suffisante du 2026-11-21) : en vie le 2026-11-29, bloqué sur une question au produit (un seul conducteur, et une spec d'Anchorpost après le 4 décembre). Sa carte `preuve-suffisante.architecte.md` et ses passations restent (`A-276`). Il sait qu'il ne doit écrire dans ce dossier ni identifiant ni nom.
- **« Périmètre figé »** : programme fini (#214, 2026-11-30).
- **« Socles à jour »** : en suivi ; son architecte tient le capitaine de `skills` et le sait. Il a sa carte au libellé et ne met plus d'identifiant ni de nom dans le dépôt.

## Méthode, rappels tirés des trois PR

- Contre-revue : un relecteur neuf (`maj-skills:axe-de-relecture`) au tour 1 ; les deltas suivants lus par l'architecte ; verdict `contre-relecture conforme au sommet <sha40>`, puis l'ordre `à-fusionner au sommet <sha40>` avec le pied de page, puis le label ; **CodeQL vert avant tout ordre**.
- Remise sur `main` d'une PR en retard : commit de merge, jamais de rebase ; l'architecte calcule l'arbre attendu et le vérifie avec les parents.
- CodeQL tourne en configuration par défaut : une alerte dans une annexe de `docs/` fait sortir le fichier de `main` (`A-277`), elle ne se corrige pas.
- Une liste privée se donne à une session par `send_message` seulement, jamais par le dépôt ; la session la garde hors de l'arbre et ne nomme les mots que par catégorie.
- Recherche de mots accentués : jamais par `git grep -E` avec `[ée]` (la PR1 a manqué un adjectif ainsi) ; normaliser (NFD, accents retirés, minuscules) et comparer des mots entiers, comme le script de la couche 2.

## Prompt de l'architecte de suite

À coller dans une session neuve, sur le dépôt `MAJ-agency/skills`, en mode « Auto » :

```text
/maj-skills:architecte gouverner-nos-boucles
Tu reprends la partie A de ce programme : le plugin MAJ-agency/skills, chantier 3 « relecture indépendante », après l'architecte A du 2026-11-27 (changement de compte le 2026-11-30). Avant toute autre lecture, lis docs/issues/gouverner-nos-boucles/passation/2026-11-30-reprise-architecte-plugin.md sur la branche claude/jolly-mayer-5c9pr2 (ou sur main si elle y est), puis celle du 2026-11-27 pour la méthode. Ne lis jamais une carte en entier : grep, puis des plages.
Consignes du produit : « arrête de me demander des autorisations fais tout ce qu'il faut pour avancer »
« Les seules questions auxquelles je dois répondre sont des décisions techniques ou métier pas des autorisations que je ne fais qu'accepter de toute façon. »
Le dépôt est public : rien de privé, aucun nom de personne, aucun détail de projet client, aucun identifiant de session, d'environnement ou de tâche planifiée ; une session se nomme par son libellé (A-275). Jamais de push sur main ; jamais de push forcé, d'--amend ni de --no-verify. Tes commits n'ont pas la ligne Claude-Session: tant que le produit n'a pas tranché.
Premier geste après la lecture : vérifier par list_sessions qu'aucune session de ce programme n'est en vie, relever le workflow « Dépôt public » sur main (secret créé ou non), puis reprendre « La suite du programme ».
```
