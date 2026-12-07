/**
 * Où vivent les fichiers de déploiement de l'API, et sous quel format.
 *
 * Lu par `deployment-env.spec.ts` : chaque variable que la configuration exige en production
 * (`productionRequiredVariables`, dérivé du schéma de `env-configuration.ts`) doit être fournie à
 * CHAQUE conteneur ou job qui lance l'API — le service, le job de migrations, une tâche planifiée.
 * Une PR qui rend une variable obligatoire ne touche pas les fichiers de déploiement : aucun
 * relecteur ne voit le conteneur qui ne la reçoit pas. Ce test, si.
 *
 * `format: null` tant que l'hébergement n'est pas décidé : le test est alors marqué « à brancher »
 * (todo, avec son ticket), visible à chaque `pnpm test`. Le brancher, c'est déclarer ici le format
 * et les fichiers, puis faire de ces fichiers des entrées de la tâche `test` de l'API
 * (`apps/api/turbo.json`), sans quoi le cache de Turborepo rejouerait un vert sur un fichier de
 * déploiement modifié.
 *
 * Un format sans lecteur : en écrire un (`src/utils/tests/deployment/production-variables.ts`
 * dit comment), l'ajouter à ce type et au `switch` du test.
 */
export type DeploymentDeclaration =
  | { readonly format: null }
  | {
      readonly format: "docker-compose";
      /** Chemins depuis la racine du dépôt. Une entrée = un déploiement ; un tableau = des fichiers fusionnés dans l'ordre (`docker compose -f a -f b`). */
      readonly files: readonly (string | readonly string[])[];
      /** L'image de l'API, sans registre ni étiquette : tout service qui la lance est vérifié. */
      readonly apiImage: string;
    };

// Exemple, une fois l'hébergement décidé :
//   { format: "docker-compose", files: ["deploy/compose.prod.yaml"], apiImage: "{{PROJET}}-api" }
export const deployment: DeploymentDeclaration = { format: null };
