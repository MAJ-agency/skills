---
paths:
  - "docs/**"
  - "GLOSSARY.md"
  - "**/CLAUDE.md"
  - "**/README.md"
  - ".claude/rules/**"
  - ".claude/skills/**"
  - "apps/*/docs/**"
---

# Documenter : une information, un seul endroit

Cette fiche s'applique à toute écriture de documentation, avant le premier mot écrit, quelle que soit la session. Claude Code la charge dès qu'un fichier de ses chemins est lu ou modifié ; la relecture juge la documentation contre elle. Le skill `maj-skills:documenter` dit dans quel ordre l'appliquer.

**Elle est au dépôt.** Tirée du gabarit du skill `documenter` du plugin `maj-skills`, ses marques remplies pour la structure du dépôt, elle est ensuite à lui : une ligne qui nomme un endroit que le dépôt range ailleurs se corrige ici. Une différence se garde dans le dépôt, jamais dans le plugin.

## La loi

1. **Chaque information a exactement un endroit**, donné par la table ci-dessous. Partout ailleurs, on la **cite par son identifiant**, sans la reformuler, sans la résumer, sans « c'est-à-dire ».
2. **Une citation n'est jamais une paraphrase.** « (`RULE_NORD_LIC-4`) » est une citation. « Une licence expirée est refusée (`RULE_NORD_LIC-4`) » est une redite : interdite hors du fichier de la règle.
3. **Les sources brutes** (`docs/sources/`) ne se modifient jamais et ne font jamais autorité : un document les cite pour dire d'où vient une information, jamais à la place de l'écrire chez lui.
4. **Une information sans endroit prévu** ne s'écrit pas « en attendant » dans un document voisin : on crée le document qui lui revient (règle candidate, question ouverte, ticket, ADR) et on le cite.

## Quelle information va où

| Information                                                                                                                    | Son seul endroit                                                                                                                                     | Ne contient jamais                                                                                     |
| ------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Ce que veut dire un mot du métier, son nom en code, les mots à éviter, ce qu'il ne faut pas confondre avec lui                 | `GLOSSARY.md`, une entrée par terme                                                                                                                  | énoncé de règle, condition, calcul, seuil, défaut, renvoi à une décision, une règle, une ADR, une spec |
| Ce que le logiciel doit faire ou refuser : comportement, condition, calcul, seuil, valeur par défaut, ordre, droit, et ses cas | le fichier de la règle, `docs/metier/regles/<ctx>/RULE_<CTX>_<TRI>-<n>.md` : l'énoncé dans le corps, les cas dans l'en-tête                          | justification technique, état d'avancement, tâche de code                                              |
| Pourquoi un choix technique difficile à défaire, et les alternatives écartées                                                  | une ADR, `docs/adr/ADR_<CTX>_<TRI>-<n>-<titre>.md`                                                                                                   | règle métier                                                                                           |
| Le périmètre d'une fonctionnalité : parcours, écrans, ce qui est dedans et dehors, la liste des règles qu'elle porte           | la spec, `docs/features/<feature>/<ctx>/SPEC_<CTX>_<TRI>-<n>-<slug>.spec.md`                                                                         | énoncé d'une règle (seulement son identifiant), tâche de code, état d'avancement                       |
| Ce qu'une session code : surfaces, fichiers, tests attendus, dépendances, `Blocked by:`                                        | le ticket, `docs/features/<feature>/<ctx>/issues/<spec>-<slug>.<NN>.issue.md`                                                                        | énoncé d'une règle (seulement `RULE_…#cas`), justification d'une décision                              |
| L'état d'un chantier : vagues, tickets, PR, journal, et les décisions prises dans le chantier                                  | la carte du chantier, `<spec>-<slug>.map.md`, à côté de sa spec                                                                                      | règle, définition, contenu d'une décision, coût d'une session                                          |
| Le coût de chaque session d'un chantier ou d'un programme                                                                      | `docs/couts/<nom>.md`, au nom du sujet ou du programme (l'index `docs/couts/index.md` en est généré)                                                 | estimation, identifiant de session                                                                     |
| Une décision du produit (`P-n`) ou de l'architecte (`A-n`) : qui, quand, pourquoi, et **quels fichiers elle a changés**        | une ligne de `## Decisions-so-far` de la carte du programme, `docs/programmes/<nom>.programme.md` ; sans carte, la section `## Décisions` de la spec | le contenu qu'elle a mis dans les fichiers (il vit dans ces fichiers)                                  |
| Une question qui attend une réponse                                                                                            | `docs/questions-ouvertes.md`, ou `## Fog` de la carte pour l'architecture                                                                            | la réponse : tranchée, l'entrée porte sa date et le lien vers l'endroit où la réponse est écrite       |
| La façon de travailler, l'architecture d'ensemble                                                                              | `docs/methode/`, `docs/architecture/<ctx>/`                                                                                                          | règle métier, décision non tranchée                                                                    |
| Démarrer, se repérer, quelle fiche fait autorité sur quoi                                                                      | `README.md` (pour un humain), `CLAUDE.md` (pour un agent), chaque fiche de `.claude/rules/` pour son sujet                                           | le contenu d'une règle, d'une ADR ou d'une méthode : seulement un renvoi                               |
| L'apparence d'un écran                                                                                                         | la planche, là où le projet range ses maquettes (`docs/design/<…>`)                                                                                  | règle métier                                                                                           |

Fichiers de règle : `docs/metier/regles/**/RULE_*.md`.

Hors du contrôle des redites : `docs/sources/**`, `docs/agents/gabarits/**`.

Hors de la fiche : aucun.

Une décision écrite dans une carte dit **ce qu'elle tranche en une phrase et où c'est écrit** : « P-12 — 2026-01-15. Une licence expirée se renouvelle sans nouvelle pièce. Écrit dans `RULE_NORD_LIC-4`, `SPEC_ALL_SOC-1`. » Le détail ne s'y recopie pas. Une décision vit dans une seule carte ; l'autre la cite.

Dans un fichier de règle, le titre nomme la règle, le corps l'énonce une fois, chaque cas dit un comportement observable. Le corps peut citer la décision d'où vient la règle (« décision A-23 ») : c'est une citation, pas une redite.

## Comment citer

La grammaire des identifiants est celle de `docs/methode/nomenclature.md`. Les formes :

```text
une règle             RULE_NORD_LIC-4
un cas d'une règle    RULE_NORD_LIC-4#lien-expire
un terme              le mot lui-même, tel qu'il est écrit dans le glossaire
une spec, un ticket   SPEC_ALL_SOC-1, SPEC_ALL_SOC-1.04
une ADR               ADR_ALL_ARC-1
une décision          P-12, A-4
une source brute      son chemin sous le dossier des sources brutes
```

Un identifiant cité existe : le vérifier par `grep -rn "<identifiant>" docs GLOSSARY.md` avant de l'écrire.

## Avant d'écrire : les trois questions

1. **Où vit cette information ?** La table répond. Si elle vit ailleurs que dans le fichier que je modifie, je la cite.
2. **Existe-t-elle déjà ?** `grep -rniE "<mots clés>|<identifiants>" docs GLOSSARY.md`. Si oui, je modifie l'endroit unique, et je ne l'écris pas une seconde fois.
3. **Contredit-elle quelque chose ?** La même recherche le montre. Une contradiction se règle maintenant, dans le même commit, jamais « plus tard ».

## Quand une décision change, en renverse ou en amende une autre

Avant le commit :

1. Écrire le nouveau contenu à son seul endroit (table ci-dessus).
2. Chercher **chaque** endroit qui citait ou reformulait l'ancienne : par identifiant (`grep -rn "A-4\|RULE_NORD_LIC-4" docs GLOSSARY.md`) et par ses mots (`grep -rniE "<mots de l'ancien énoncé>" docs GLOSSARY.md`).
3. Corriger chaque endroit trouvé dans le même commit : une redite se remplace par une citation, une citation devenue fausse se met à jour, une phrase périmée se supprime. Un passage d'une règle qui ne vaut plus se barre dans son fichier, avec la date et la source.
4. Écrire la décision à son endroit (table ci-dessus), une ligne, avec la liste des fichiers changés ; une décision remplacée se barre ou le dit (« remplacée par A-9 »), jamais ne s'efface.
5. Mettre les commandes de recherche jouées dans le message du commit, sous une ligne « Recherches jouées : ».

## Le glossaire

Le format d'une entrée et ses règles de tenue sont en tête du glossaire. Une entrée définit ce qu'une chose **est** : ce que le mot désigne, son nom en code, les mots à éviter, ce qu'il ne faut pas confondre avec lui.

Glossaire : `GLOSSARY.md`.

Interdit dans une entrée : « doit », « doivent », « devra », « devront », « obligatoire », « obligatoires », « obligatoirement », « interdit », « interdite », « interdits », « interdites », « interdiction », « autorisé », « autorisée », « autorisés », « autorisées », « est permis », « est permise », « sont permis », « sont permises », « ne peut », « ne peuvent », « jamais », « toujours », « bloque », « bloquent », « bloquant », « bloquante », « bloquants », « bloquantes », « refus », « refuse », « refusent », « refusé », « refusée », « refusés », « refusées », « seulement si », « uniquement si », « sauf si », « à condition que », « à condition de », « au moins », « au plus », « au minimum », « au maximum », « par défaut ».

Ni un nombre de seuil, ni un renvoi : un identifiant `RULE_`, `ADR_`, `SPEC_` (ou d'un autre type de la nomenclature), une décision `A-n` ou `P-n`. Une phrase qui dit ce que fait ou refuse le logiciel est une règle : elle part dans le fichier de la règle, l'entrée garde la définition.

## Ce qu'on ne fait jamais

- Recopier un énoncé de règle dans une spec, un ticket, une carte, le glossaire ou une autre règle.
- Écrire une décision à deux endroits.
- Garder une phrase dont on sait qu'elle est périmée.
- Modifier une source brute, un index généré ou une migration livrée.
- Écrire une donnée réelle d'un client ou d'une personne : seulement des données fictives.
- Écrire un secret, un identifiant de session ou de modèle.

## Contrôles avant le commit

- `pnpm check:contexte` : le contrôle `scripts/verify/documentation.mjs` (glossaire et redites), avec le budget de contexte et les références des agents.
- `pnpm check:tickets`, si le projet l'a (en-têtes, `Blocked by:`, ticket prêt, cohérence de la documentation).
- Les index générés que le projet déclare, régénérés par leur commande, jamais édités.
- `graphify update .`, si le projet a son graphe.

## Ce qui la fait tenir

- Le skill `maj-skills:documenter`, chargé avant toute écriture de documentation, par toute session et par tout sous-agent qui rédige : il applique cette fiche dans l'ordre et fait écrire les recherches jouées dans le commit.
- Le hook `scripts/agent/garde-documentation.mjs` : il refuse d'écrire un fichier des `paths:` de cette fiche, qu'il lit dans son en-tête, tant que la session n'a pas chargé le skill.
- Le contrôle `scripts/verify/documentation.mjs` : il lit ici la ligne « Interdit dans une entrée », les `paths:`, la ligne « Fichiers de règle », la ligne « Hors du contrôle des redites » et la ligne « Hors de la fiche » ; changer l'une d'elles change ce qu'il refuse. Il refuse une entrée du glossaire qui porte un mot interdit ou un renvoi, et toute suite d'au moins 12 mots du corps d'une règle recopiée dans un autre document, sauf une suite faite uniquement d'identifiants entiers. Il tient aussi cette fiche à la structure du dépôt : il refuse un endroit de la colonne « Son seul endroit » ou de la ligne « Fichiers de règle » que l'historique git montre déplacé, et tout document `.md` suivi que les `paths:` ne couvrent pas, hors de ce que la ligne « Hors de la fiche » écarte. Une règle au statut `obsolete` ou `rejected` n'est pas lue : son texte n'est plus une règle.
- La relecture d'une PR : son critère « Redite » juge chaque information écrite à deux endroits et chaque citation qui ne dit plus vrai, contre cette fiche.
