# Ce que contient le skill cahier-de-recette, et pourquoi

Une recette de livraison faite par une recetteuse humaine dans une page Claude Artifact, puis lue, éventuellement rejouée par un agent, et triée. Le format vient d'une campagne réelle (onze parcours, cent un cas) : une page écrite à la main, ses données dans le code de la page, ses résultats indexés par position. Le skill en fait une donnée versionnée du projet, une page commune et des scripts testés.

## `SKILL.md`

Le déroulé en six phases et leurs arrêts : rédiger (arrêt pour validation humaine du cahier), préparer (mise en place par l'application, vérification), publier et prévenir (arrêt : la recetteuse joue), lire les résultats, rejeu agent sur demande seulement, trier. Plus `poser`, une fois par projet. Il dit ce que la session fait elle-même (valider, mettre en page, publier, lire la base, trier) et ce qui reste à l'humain (valider le cahier, partager la page, envoyer le message, demander un rejeu).

## `scripts/cahier.mjs` et son banc

Quatre sous-commandes : `valider`, `page`, `resultats`, `branchement`. Le script ne parle à aucun service : la publication et la lecture de la base passent par les outils Artifact et ArtifactData de la session ; le script valide ce qui entre et met en forme ce qui sort. Il est autonome (aucune dépendance, aucun import du projet), se lance depuis le dossier du skill, la racine du projet en dossier courant, sans variable d'environnement. Rien n'est posé dans le projet.

Le banc, `cahier.test.mjs`, joue le cahier d'exemple (valide, registre jouet compris), les raccourcis, les identifiants (implicite, d'un autre parcours, en double), le cas téléphone par parcours, les comptes, les cas et préalables cités, le registre, les fichiers fictifs, le slug, la comparaison à la version d'avant (cas disparu, cas changé sans `revise`, version qui n'avance pas, numéro réutilisé), la page (titre, cahier en données, échappement, fichiers), la lecture de l'export (dossier et fichier, documents nus ou enveloppés), le rapport (tri des anomalies, bloqués, à confirmer, révisés, hors cahier), le branchement et la ligne de commande.

## `references/page/gabarit.html` et `capacites.json`

La page de la campagne de référence, rendue générique : même mise en page, mêmes libellés, mêmes gestes pour la recetteuse ; ce qui était propre au projet (nom, adresse, comptes, guide de connexion et des courriels) vient du cahier. Deux changements de fond : chaque résultat est rangé sous l'identifiant écrit du cas, et porte la version du cahier sur laquelle il est saisi (la page et le rapport marquent un cas révisé depuis). Vérifié : la campagne de référence convertie en cahier rend le même texte visible, ligne pour ligne.

**Un gabarit, pas un type d'artifact.** La décision du produit voulait un type d'artifact « Cahier de recette » (une page commune, chaque campagne créée depuis le type). Les outils d'une session listent et utilisent les types publiés, mais n'en publient pas : aucun geste ne crée un type depuis un skill. Le repli prévu tient : le gabarit vit dans le skill, le script y verse le cahier, et chaque campagne est un artifact ordinaire publié avec `capacites.json`. Le jour où un type se publie, le gabarit en devient la page et `cahier.json` ses données, sans changer de format.

## `references/format.md`, `methode.md`, `branchement.md`

Le format du cahier et ce que `valider` refuse ; la méthode de rédaction et les leçons des campagnes passées (identifiants explicites, limiteur de connexions, données de démonstration inadaptées, préalables par l'application, photo avant tout rejeu, panneau masqué, texte exact) ; la section `recette` de `.claude/chaine.json` et le contrat des scripts du projet.

## `references/exemple/`

Un cahier anonymisé, sur le modèle de la campagne de référence (quatre parcours, dix-neuf cas dont un retiré, un inséré sans renumérotation et un révisé), et son fichier fictif. Il sert au banc et de modèle à qui écrit un cahier. Aucun nom, adresse, compte ni projet réel.
