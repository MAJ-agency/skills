# Le branchement d'un projet

Annexe de `SKILL.md`, phase 0. Le skill ne sait rien d'un projet : son environnement d'essai, ses comptes de démonstration, la façon de poser une donnée, de lire un courriel ou de photographier sa base viennent d'une section du contrat de la chaîne et de scripts que le projet écrit et garde. `cahier.mjs branchement` lit la section et dit ce qui manque.

## La section `recette` de `.claude/chaine.json`

```json
{
  "recette": {
    "environnement": "https://essai.example.org/",
    "campagnes": "docs/recette/campagnes",
    "registre": "docs/metier/regles",
    "mettreEnPlace": "node outils/recette/mettre-en-place.mjs",
    "verifierPrealables": "node outils/recette/verifier-prealables.mjs",
    "courriels": "node outils/recette/courriels.mjs",
    "photo": "node outils/recette/photo.mjs",
    "remiseEnEtat": "node outils/recette/remise-en-etat.mjs"
  }
}
```

| Clé | Obligatoire | Ce que c'est |
| --- | --- | --- |
| `environnement` | oui | l'adresse `https` de l'environnement d'essai, celle que la recetteuse ouvre |
| `campagnes` | non | le dossier des campagnes (`docs/recette/campagnes` par défaut) |
| `registre` | non | le registre des règles que `valider` lit (`docs/metier/regles` par défaut) |
| `mettreEnPlace` | oui | la commande qui pose les préalables d'une campagne |
| `verifierPrealables` | oui | la commande qui les relit |
| `courriels` | non | la commande qui lit les courriels envoyés par l'environnement d'essai |
| `photo` | non, mais avec `remiseEnEtat` | la commande qui photographie la base de l'environnement d'essai |
| `remiseEnEtat` | non, mais avec `photo` | la commande qui ramène la base à une photo, et le vérifie |

Chaque commande se joue depuis la racine du projet ; `branchement` vérifie que le script qu'elle lance existe. `photo` et `remiseEnEtat` vont ensemble : sans les deux, le rejeu agent est impossible, et le skill le dit. `.claude/**` est un chemin sensible du socle : la PR qui écrit la section passe par la relecture qui lui revient.

L'emplacement des scripts est celui du projet (`outils/recette/` dans l'exemple) ; il n'est pas sous les dossiers que le plugin pose.

## Le contrat des scripts du projet

Chacun reçoit le dossier de la campagne en premier argument (`docs/recette/campagnes/<slug>`) et y lit `cahier.json`. Ce qui relie un préalable `M<n>` à ses gestes est propre à la campagne : un module par campagne, à côté des scripts (`outils/recette/campagnes/<slug>.mjs`, qui exporte `{ M1: { poser, verifier }, … }`), lu par les deux commandes. Les comptes de démonstration et leur mot de passe sont ceux du jeu de démonstration du projet, jamais un compte réel.

### `mettreEnPlace <dossier> [M<n>…]`

- Pose chaque préalable demandé (tous sans argument) **par les gestes de l'application** : son API HTTP, jouée comme le navigateur (cookies de session, jeton CSRF, en-tête `Origin`), avec les comptes de démonstration. Jamais par SQL : un préalable posé en base saute les règles que la recette vérifie, et laisse un état que l'application n'aurait pas pu produire.
- Idempotent : un préalable déjà en place n'est pas posé deux fois.
- Une ligne par préalable : `M3 posé`, `M3 déjà en place`, `M3 échec : <raison>`. Sortie 0 quand tous sont en place.
- Regroupe ses gestes par compte : une connexion par compte et par passage, la session gardée (un fichier de sessions hors du dépôt, ignoré par git), pour ne pas buter sur le limiteur de connexions.

### `verifierPrealables <dossier> [M<n>…]`

- Relit chaque préalable par l'application (lectures seules) : `M3 ok`, `M3 ko : <ce qui diffère>`.
- Sortie 0 seulement quand tous tiennent. C'est sur cette sortie, et sur elle seule, que la session coche les préalables dans la page.

### `courriels <depuis ISO> <destinataire>… [--texte <motif du sujet>]` (facultatif)

- Lit les courriels envoyés par l'environnement d'essai à ces destinataires depuis cette date, en lecture seule (la boîte de démonstration de l'application, par un compte de démonstration) ; avec `--texte`, rend aussi le corps des courriels dont le sujet correspond.

### `photo <étiquette>`

- Photographie la base de l'environnement d'essai sous cette étiquette (une copie de schéma, une sauvegarde), et rend l'heure de la photo. Sortie 0 seulement quand la photo est complète.

### `remiseEnEtat <étiquette> [--essai]`

- Ramène la base à la photo, de façon ciblée : seules les lignes que le rejeu a changées, en une transaction.
- Ses garde-fous : rien ne s'écrit si quelqu'un a écrit après la photo hors du rejeu (une heure de coupure) ; chaque instruction touche exactement une ligne, sinon tout est annulé ; `--essai` joue tout puis annule.
- Puis compare, table par table, la base à la photo et rend les tables qui diffèrent encore. Sortie 0 seulement quand rien ne diffère, hors des tables qu'elle déclare (journaux d'envoi, par exemple), qu'elle nomme.
- C'est le seul endroit où le SQL est permis, et il ne sert qu'à revenir en arrière.

## Ce que `branchement` rend

```
campagnes : docs/recette/campagnes
registre : docs/metier/regles
environnement : https://essai.example.org/
mettreEnPlace : node outils/recette/mettre-en-place.mjs
verifierPrealables : node outils/recette/verifier-prealables.mjs
photo : node outils/recette/photo.mjs
remiseEnEtat : node outils/recette/remise-en-etat.mjs
rejeu agent : possible (photo et remise en état déclarées)
branchement complet
```

Sortie 1, la liste de ce qui manque, quand la section est absente, qu'une commande obligatoire manque, qu'un script cité n'existe pas, que l'adresse n'est pas en `https`, ou que `photo` vient sans `remiseEnEtat` (ou l'inverse).
