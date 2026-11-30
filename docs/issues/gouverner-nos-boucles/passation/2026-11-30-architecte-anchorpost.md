# Passation de l'architecte B — Anchorpost, la preuve suffisante, du 2026-11-30

Passation de l'architecte preuve-suffisante du 2026-11-27 (troisième compte) vers l'architecte d'un autre compte, à la demande du produit, le 2026-11-30. Aucune session de ce compte n'est en vie : le capitaine anchorpost du 2026-11-27 est archivé, aucun conducteur ni aucune fille n'a été lancé sur ce compte, aucun réveil de l'architecte n'est armé. Rien n'est en cours d'écriture : tout est poussé.

## Où lire

- La carte du chantier, mémoire de fond (décisions `A-1` à `A-469`, `P-B1` à `P-B12`, passation du dernier conducteur) : `docs/features/anchorpost/all/SPEC_ALL_ANC-5-preuve-suffisante.map.md` d'Anchorpost, branche `sujet/preuve-suffisante-cas`, sommet `162a743` (passation de la relève 20).
- Cette carte d'architecte, [`../preuve-suffisante.architecte.md`](../preuve-suffisante.architecte.md), telle que nettoyée sur `main` (elle s'arrête au 2026-11-21) : ce fichier en tient lieu pour la suite. Prochaine décision libre : `A-470` ; décisions du produit jusqu'à `P-B12`.
- Le dépôt `skills` est public : n'y écrire ni identifiant de session, ni nom de personne, ni nom de dépôt client (« dépôt client 1 », « dépôt client 2 »). La documentation du programme repart de `main` (l'architecte A tient la branche de cadrage).

## État au 2026-11-30

- **CLI 2.0.4 prête, non publiée.** `develop` d'Anchorpost : la livraison #433 (`32091c3`) porte la 2.0.4 ; `develop` a reçu depuis la bascule de la CI sur CircleCI (#434, #435, ADR_ALL_ARC-19 d'Anchorpost, sommet `6273689` au 2026-11-29) ; `apps/cli/` et `packages/` sont identiques à `32091c3`. Essai à blanc 45714609794 vert le 2026-11-25 ; `P-B12` (2026-11-27) vaut oui à la publication.
- **Publication bloquée.** GitHub Actions ne démarre plus aucun job dans l'organisation depuis le 2026-11-26 (jobs en échec en 2 à 5 s, sans machine ni journal). Trois essais de « Publier la CLI » 2.0.4 depuis `develop` : run 46072704507 (deux tentatives, le 2026-11-27) et run 46143247126 (le 2026-11-28), tous en échec ainsi. npm sert toujours 2.0.3. `publier-cli.yml` est resté sur Actions (publication de confiance npm par l'OIDC de GitHub) : l'ADR de la bascule dit que la voie de remplacement est une décision du produit. Options déjà exposées au produit : (1) rétablir Actions le temps d'une publication (recommandé, aucun code) ; (2) publier depuis CircleCI (déclarer CircleCI comme source de confiance chez npm si npm l'accepte, sinon un jeton court en secret CircleCI ; configuration écrite par une session de ticket, revue comme du code).
- **Gel A-466** de `develop` sur `apps/cli/` et `packages/schema/` : tenu jusqu'à la publication, à lever ensuite.
- **CI sur CircleCI** : les PR entrent de nouveau ; les checks exigés de `develop` sont ceux de CircleCI. La mesure de mutation hebdomadaire (`mutation.yml`) reste sur Actions, arrêtée (ticket `SPEC_ALL_SOC-1.28`, à trier).
- **Seule PR ouverte du chantier** : #419 (lot 5b, brouillon, `Label: contre-revue`), qui attend la validation des cas par le produit.
- **Plugin** : marketplace en 9.x ; le ticket 110 (spec trop longue pour `criticite`, lue par son en-tête et ses sections qui citent la règle) est livré en 8.6.1 : à dire aux conducteurs qui classent des règles.

## Ce qui attend le produit

1. La voie de publication de la 2.0.4 (ci-dessus).
2. Le nombre de chantiers à mener jusqu'à la levée de la limite d'usage hebdomadaire du compte qui reprend (ce compte-ci était en alerte, levée le 2026-12-04 à 18 h UTC) : recommandation donnée, un seul conducteur (la preuve suffisante), SPEC_ALL_ANC-9 après la levée. `P-B11` (SPEC_ALL_ANC-9 le 29 au soir) visait le compte précédent.
3. La validation des cas du lot 5b (#419).
4. La fermeture à la main de l'alerte CodeQL n° 12 (faux positif lu à la source, `aliases.ts:532`).
5. La suppression de la branche `claude/sleepy-wright-kzyfvb` de `skills` : son historique porte l'ancienne carte non nettoyée (la branche de l'architecte du 2026-11-23 aussi). Une session ne peut pas la supprimer.

## Ensuite

1. **Publier la 2.0.4** dès qu'une voie existe : vérifier que `apps/cli/` et `packages/` n'ont pas bougé depuis `32091c3`, lancer la publication, contrôler le run, puis `npm view @maj-agency/anchorpost version` = 2.0.4.
2. **Après la publication** : lever le gel A-466 (le dire au capitaine) ; prévenir l'architecte du dépôt client 2 : ses parcours Maestro (`apps/mobile/e2e`) deviennent des preuves `e2e-mobile` P2 si le `name:` porte en tête les étiquettes des règles, entre guillemets (`name: "[RULE_…] …"`) ; sans guillemets, YAML lit une liste et le parcours est refusé (A-449) ; dire au produit que le dépôt client 1 fige la 2.0.3 et que, à sa montée en 2.0.4, `check` y sortira à 1 : les 11 pertes acceptées par A-410 retirent la seule preuve de deux règles, dans deux contextes qui tombent d'une règle sous leur plancher ; il faudra baisser ces deux planchers, ou corriger le chargement dynamique de fichier dans les tests en cause.
3. **Relancer un capitaine** d'Anchorpost (Sonnet, skill `fusionner` lu dans son fichier, prompt de `lancement.md`), avec dans sa situation le gel A-466 tant qu'il tient.
4. **Lancer un conducteur neuf** sur la passation de la relève 20 (`162a743`) : `.99` (retour à 512 Mo de tas), `.98` (33 mutants de `RULE_ALL_ANC-19`), puis le ticket SPEC_ALL_ANC-10, en tête le coût du tri par motifs du manifeste (`matchesGlob` de `categories.ts`) face à un manifeste hostile (A-463), ensuite les renvois listés dans la carte du chantier. Puis SPEC_ALL_ANC-9 (`P-B11`), selon la réponse du produit au point 2.
5. **Refaire les copies des deux dépôts clients** pour les mesures (elles sont restées sur le compte précédent).

## Manière de travailler, à garder

- Chemin de preuve d'une PR : contre-revue par un sous-agent neuf ; accord de l'architecte écrit sur la PR au sha40, après lecture du diff, revue de sécurité et mesure chez les deux dépôts clients ; puis le verdict du conducteur et le label. Une seule sous-PR étiquetée à la fois.
- Mesure : au plus 2,2 fois le temps de la 2.0.3, en alternance sur la même machine, sous `--max-old-space-size=768` ; index identiques chez les clients hors gains voulus ; chez le client 1, seulement les 11 pertes d'A-410.
- Plafond de 400 000 tokens par session ; l'architecte archive une session après l'entrée de sa PR.
- Jamais `--no-verify`, jamais de push forcé, jamais de fusion avec un check exigé rouge, jamais de test sauté ou assoupli ; une dépendance nouvelle attend l'accord du produit.

## Coût de l'architecte du 2026-11-27

Environ 25 $ au 2026-11-29 ; capitaine anchorpost du 2026-11-27 : 0,40 $, archivé le 2026-11-30.

## Reprise du 2026-11-30

Reprise par l'architecte preuve-suffisante du 2026-11-30 (quatrième compte), ouvert par le produit. Passation lue ; ce fichier est copié depuis la branche de l'architecte précédent, que le produit peut supprimer. Le produit a confirmé les cinq points de « Ce qui attend le produit ». Prochaine décision libre : `A-470`.

État relu à la source le 2026-11-30 :

- npm sert 2.0.3 ; `apps/cli/` et `packages/` de `develop` (`6273689`) identiques à `32091c3`.
- GitHub Actions toujours arrêté : les jobs du 2026-11-30 à 13 h 13 UTC échouent en 2 à 4 s, sans machine.
- #436 (correctif de l'API, index de plus d'1 Mo) porte `à-fusionner` ; hors du gel A-466.
- #419 toujours en brouillon ; #437 est une carte d'un autre programme.
- L'alerte CodeQL n° 12 ne se lit pas par l'intégration de la session (403) : sa fermeture reste au produit.
- Limite d'usage du compte : `allowed`.

Sessions lancées :

| Date       | Session                                  | Rôle      | Modèle |
| ---------- | ---------------------------------------- | --------- | ------ |
| 2026-11-30 | capitaine anchorpost du 2026-11-30       | capitaine | Sonnet |

## Journal de la reprise

- 2026-11-30 — architecte preuve-suffisante du 2026-11-30 : reprise, environnement vérifié (plugin 9.3.3 au marketplace, graphify présent, outils de session chargés), capitaine anchorpost lancé avec le gel A-466 dans sa situation.
