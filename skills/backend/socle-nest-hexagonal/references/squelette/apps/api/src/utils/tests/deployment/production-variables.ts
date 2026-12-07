/**
 * Configuration contre déploiement : chaque variable que la configuration exige en production est
 * fournie à chaque conteneur ou job qui lance l'API (`src/config/deployment-env.spec.ts`).
 *
 * Ce module ne connaît aucun outil de déploiement. Un lecteur par format (`compose-reader.ts` pour
 * Docker Compose) lit les fichiers déclarés dans `src/config/deployment.ts` et rend, pour chaque
 * conteneur qui lance l'API, son nom et les variables que le déploiement lui fournit.
 *
 * Écrire un lecteur pour un autre format (manifestes Kubernetes, gabarits d'infrastructure, fichier
 * de plateforme…) :
 *  1. ajouter le format à `DeploymentDeclaration` (`src/config/deployment.ts`), avec ce qu'il faut
 *     pour reconnaître l'API (image, nom d'application…) ;
 *  2. écrire `<format>-reader.ts` ici : lire chaque fichier déclaré, retenir TOUT conteneur ou job
 *     qui lance l'image de l'API (pas une liste de noms : le job oublié est celui qu'on n'a pas
 *     listé), et rendre ses variables — fournies en clair, par référence à un secret ou par
 *     interpolation, peu importe : le déploiement les nomme. Une forme que le lecteur ne sait pas
 *     lire lève une erreur qui la nomme ; elle n'est jamais ignorée ;
 *  3. l'ajouter au `switch` de `deployment-env.spec.ts` (le typage refuse un format sans lecteur),
 *     et le prouver par un test qui échoue quand on retire une variable d'un conteneur.
 */
export type DeployedContainer = {
  /** Où le trouver : `<fichier>#<service>` pour Compose. */
  readonly name: string;
  /** Les variables que le déploiement lui fournit. */
  readonly variables: ReadonlySet<string>;
};

export type Shortfall = { readonly container: string; readonly missing: readonly string[] };

/**
 * Les manques, par conteneur ; `[]` quand chaque conteneur reçoit chaque variable exigée.
 * Aucun conteneur reconnu est un refus : un vert sur une liste vide ne prouverait rien.
 */
export function findShortfalls(
  required: readonly string[],
  containers: readonly DeployedContainer[],
): Shortfall[] {
  if (containers.length === 0) {
    throw new Error(
      "aucun conteneur ne lance l'API dans les fichiers de déploiement déclarés (src/config/deployment.ts) : " +
        "vérifier les chemins et ce qui reconnaît l'API (l'image).",
    );
  }
  return containers
    .map((c) => ({ container: c.name, missing: required.filter((v) => !c.variables.has(v)) }))
    .filter((s) => s.missing.length > 0);
}
