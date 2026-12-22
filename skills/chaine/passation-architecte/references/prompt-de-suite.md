# Gabarit du prompt de la session de suite

Le § 6 du skill dit comment l'écrire. Les sections viennent dans cet ordre ; une section sans contenu dit « rien ». Les marques `<…>` se remplissent.

```markdown
Tu reprends le rôle d'architecte du programme <programme>, <depuis le même compte | depuis un autre compte Claude>. Cette session est ouverte en mode « Auto » sur <dépôts>. Lis et suis le skill `architecte` dans son fichier, `~/.claude/plugins/marketplaces/maj/skills/chaine/architecte/SKILL.md`, pour le programme <programme>, puis lis et suis la partie « Côté entrant » de `~/.claude/plugins/marketplaces/maj/skills/chaine/passation-architecte/SKILL.md`.

# 1. Contexte

- Le programme en deux phrases : ce que l'application fait, pour qui.
- Le produit : son rôle, comment lui écrire, ses consignes citées mot pour mot (architecte § 7).
- Ce qui fait foi : la carte `docs/programmes/<nom>.programme.md`, puis ce prompt.
- L'arrêt : <date et heure UTC>, <cas> ; ce que chaque session a reçu l'ordre de faire.

# 2. Objectif

Les objectifs du produit, dans l'ordre, chacun avec sa date si le produit en a donné une, et ses mots cités.

# 3. Mandat

Les intangibles et les règles de travail en vigueur, chacun avec sa décision (`P-n`, `A-n`) : ce qui n'entre jamais dans le dépôt, les gestes interdits, le mode de relecture, les seuils de contexte, le modèle par défaut, la documentation.

# 4. Démarrer, dans l'ordre

Les gestes numérotés du côté entrant, propres à ce programme : environnement, capitaines, artefacts (chacun avec son lien et son propriétaire).

# 5. Fait depuis la dernière passation

Une ligne par livraison : ticket, PR, état lu à la source (fusionnée, commit), ce qu'elle a changé, ce qui a été vérifié et comment.

# 6. En cours, à reprendre et terminer

| PR | Ticket | Base | État à l'arrêt (lu à la source) | Suite |
| --- | --- | --- | --- | --- |

Puis le retard de chaque sujet sur `develop`, et chaque validation ou décision donnée en conversation sur un travail pas encore lancé, avec ce qu'elle demande.

# 7. À faire

Dans l'ordre : ce qui a une date, puis la première PR de documentation, puis le reste.

## Décisions à inscrire

Chaque ligne telle qu'elle ira dans `## Decisions-so-far` : identifiant, date, ce qu'elle tranche, où c'est écrit ou à écrire.

## Coûts à inscrire

Dans le fichier de coûts du programme, ou dans celui du chantier pour ses filles et son conducteur.

| Session (libellé) | Rôle | Ticket | Tokens | Coût $ | Source du chiffre |
| --- | --- | --- | --- | --- | --- |

La colonne « Source du chiffre » dit `get_session`, `archive_session`, « relevé d'étape (commentaire de PR) » ou « non relevé ».

## Sessions de l'ancien architecte

Chaque session : libellé, rôle, arrêt confirmé ou non, branche et sommet poussés. Dans le cas « même compte » seulement : son identifiant.

## Conversation seulement

Les informations qui n'entrent jamais dans le dépôt, chacune marquée « conversation seulement, jamais dans le dépôt ».
```
