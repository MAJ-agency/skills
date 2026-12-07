import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { readComposeDeployment } from "@test/deployment/compose-reader";
import { findShortfalls, type DeployedContainer } from "@test/deployment/production-variables";
import { deployment, type DeploymentDeclaration } from "./deployment";
import { productionRequiredVariables } from "./env-configuration";

// Configuration contre déploiement : chaque variable que la configuration exige en production est
// fournie à chaque conteneur ou job qui lance l'API. Une PR qui rend une variable obligatoire ne
// touche pas les fichiers de déploiement : le job de migrations qui ne la reçoit pas n'est dans
// aucun diff, et échoue au premier déploiement. La liste vient du schéma (`env-configuration.ts`),
// les conteneurs des fichiers déclarés (`deployment.ts`), lus par le lecteur de leur format.
const ROOT = resolve(__dirname, "../../../..");

type Declared = Exclude<DeploymentDeclaration, { format: null }>;

// Un lecteur par format : un format déclaré sans `case` ne compile pas.
function readDeployment(declared: Declared): DeployedContainer[] {
  switch (declared.format) {
    case "docker-compose":
      return readComposeDeployment(ROOT, declared);
  }
}

describe("Variables de production fournies au déploiement", () => {
  if (deployment.format === null) {
    it.todo(
      "à brancher (SPEC_ALL_SOC-1.02) : déclarer le format et les fichiers de déploiement de l'API dans src/config/deployment.ts",
    );
    return;
  }
  const declared = deployment;

  it("chaque conteneur ou job qui lance l'API reçoit chaque variable exigée en production", () => {
    expect(findShortfalls(productionRequiredVariables, readDeployment(declared))).toEqual([]);
  });
});
