# La consolidation de la documentation d'un dépôt existant

Procédure générique pour mettre en conformité **toute** la documentation d'un dépôt avec sa fiche `.claude/rules/documentation.md`, une fois la fiche, le hook et le contrôle posés (skill `documenter`, section « Poser dans un dépôt » ; `architecte` § 8, « La repose de la documentation »). Elle se joue une fois, par l'architecte, dans une seule PR. Chaque écriture de la PR suit le skill `documenter`, étapes 1 à 7.

## 1. Avant de commencer : geler, ou prévenir

La consolidation touche presque toute la documentation : une branche qui écrit dans `docs/` pendant ce temps la met en conflit.

1. **Demander au produit** le gel des écritures de documentation et la suspension de la relecture pour la durée de la consolidation (en régime 8, la sous-clé `relecture.mode` à `suspendue`), en une question, avec la durée prévue.
2. **Sans gel**, prévenir chaque conducteur dont une branche ouverte touche la documentation (`git diff --name-only origin/<base>...<branche>`, ou la liste des PR ouvertes et de leurs fichiers) : la consolidation passe, et sa branche se mettra à jour sur elle après sa fusion.

## 2. La branche

Une branche `docs/consolidation-<date>` (date du jour, `AAAA-MM-JJ`), partie de la base à jour, **tenue par l'architecte seul** : aucune autre session n'y pousse, aucun sous-agent n'y commite. Un sous-agent peut rédiger le nettoyage d'une zone ; l'architecte relit, commite et pousse.

## 3. Zone par zone

Les zones, dans cet ordre : **le glossaire**, **les ADR**, **chaque feature** (sa spec, ses tickets, sa carte, ses règles), **`docs/agents/`**, **les index générés**, **`CLAUDE.md`** (et les `README.md`). Une zone, un commit poussé : la branche avance zone par zone et se reprend à la zone suivante si la session s'arrête.

**Une documentation qui vit encore sur une branche non fusionnée** (une spec ou des tickets d'un chantier en cours) entre en deux commits : d'abord un commit « (état brut) » qui l'apporte telle quelle, puis le commit de nettoyage. La relecture lit le second comme un diff de nettoyage, et la branche d'origine retrouve son texte dans le premier.

Pour chaque zone, chercher et corriger les **huit catégories** :

1. **Décision à deux endroits** : une décision écrite dans deux cartes, ou dans une carte et une spec ; elle reste à son seul endroit, l'autre la cite.
2. **Phrase périmée** : ce qui était vrai et ne l'est plus (un état, une étape faite, un « à venir » arrivé) ; elle se supprime.
3. **Énoncé de règle recopié** : l'énoncé d'une règle hors de son fichier (spec, ticket, carte, glossaire, autre règle) ; il se remplace par la citation de la règle.
4. **Glossaire** : une entrée qui porte une règle, un seuil, une condition, un renvoi ; l'énoncé part dans le fichier de la règle, l'entrée garde la définition.
5. **Règle ou ADR rendue fausse** : une règle ou une ADR qu'une décision plus récente contredit ; elle se met à jour, le passage qui ne vaut plus se barre avec la date et la source.
6. **Outil retiré encore cité** : un script, une commande, un skill ou un chemin qui n'existe plus ; la citation se retire ou nomme ce qui le remplace.
7. **Décision orale hors du dépôt** : une décision prise en réunion ou en conversation, dont le dépôt n'a que les effets ; elle s'écrit à son endroit, avec sa date et qui l'a prise, ou part en question ouverte si personne ne sait la dater.
8. **Tables des specs** : une table d'une spec qui recopie l'énoncé des règles ou l'état des tickets ; elle ne garde que les identifiants.

## 4. Le message de commit

Le commit de chaque zone dit, dans son corps :

- les catégories corrigées, chacune avec les identifiants ou les fichiers touchés ;
- `Recherches jouées :`, puis chaque commande `grep` lancée, une par ligne, telle qu'elle a été jouée ;
- les index générés régénérés, avec leur commande.

```text
docs(consolidation): le glossaire

Glossaire (3) : licence, holder, season — énoncés partis dans RULE_NORD_LIC-4.
Énoncé de règle recopié (3) : RULE_NORD_LIC-4 dans GLOSSARY.md, cité à la place.

Recherches jouées :
grep -rn "RULE_NORD_LIC-4" docs GLOSSARY.md
grep -rniE "licence expir|renouvel" docs GLOSSARY.md

Index régénérés : aucun.
```

## 5. Avant la PR

1. **Le contrôle complet** du dépôt (sa commande de contrôle, `scripts/verify/documentation.mjs` compris, sans `--geler` ni dette nouvelle) passe. C'est ici que le contrôle entre dans la commande de contrôle, s'il n'y était pas encore. Une consolidation déjà fusionnée qui laisse des écarts trop nombreux pour une seule PR : sur décision du produit, une PR à part les gèle une fois (`node scripts/verify/documentation.mjs --geler`, glossaire et redites) et fait entrer le contrôle dans la commande de contrôle ; la dette ne fait ensuite que décroître.
2. **Les index générés**, régénérés par leur commande ; aucun n'est édité à la main.
3. **Le pré-contrôle** de la chaîne, si le dépôt l'a (`pre-controle.sh`), avant de demander la relecture ou de poser `à-fusionner`.

Puis la PR, une seule, dont le corps liste les zones et renvoie aux messages de commit pour les recherches. Après sa fusion : lever le gel (ou réactiver la relecture), et prévenir les conducteurs de l'étape 1.
