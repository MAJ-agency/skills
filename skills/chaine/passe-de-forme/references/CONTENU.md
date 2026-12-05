# Ce que contient le skill `passe-de-forme`, et pourquoi

La spec `passe-de-forme` (décisions du produit 1 à 6, `A-10` à `A-14`, `A-17` à `A-20`) : les corrections de pure rédaction que les verdicts de relecture rangent sous « Pour la passe de forme » ne coûtent pas un tour de relecture chacune ; une session à effort faible les applique ensemble, en une PR de documentation, que la relecture ordinaire juge.

## `SKILL.md`

Les trois gardes, en tête (`décision 3`) : n'appliquer que par `appliquer`, ne défaire que par `retirer`, jamais d'édition à la main, jamais de texte ajouté ou « amélioré », dans le doute ne pas appliquer. Puis les huit étapes, chacune une sous-commande de `corrections-de-forme.mjs` (ticket 1) ou un geste GitHub : la branche sur la base, `lister`, la seule question de sens, `appliquer`, le commit et la PR hors brouillon aussitôt, la déclaration de périmètre et les marques, la demande de relecture comme une fille, la ligne, et la reprise après `à-reprendre` par `retirer`. La session ne juge que le sens d'un texte ; le script juge tout le reste (fichier, sensibilité, texte introuvable). Le corps de la PR vit hors du dépôt : un fichier dans l'arbre serait un fichier de plus à relire. La section « Hors chantier » (`A-20`) dit comment l'architecte ou la personne qui livre lance la passe à la main ; `chantier` n'en dit rien.

## `references/prompt.md`

Le prompt que le conducteur remplit, sur le modèle de `relecteur/references/prompt-session.md` : première ligne une phrase (jamais « / »), « Outils : » charge `send_message`, « Skills : » fait lire le fichier du skill dans le marketplace, la ligne « Lancée par : » nomme la session à prévenir.
