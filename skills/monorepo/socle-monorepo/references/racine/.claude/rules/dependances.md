---
paths:
  - "**/package.json"
---

# Dépendances — déclarer ce que l'outil exige

Toute dépendance optionnelle (peer, `peerDependenciesMeta.optional` compris) qu'un outil posé exige pour fonctionner se déclare explicitement dans le `package.json` qui pose l'outil, car une montée de version proposée par un robot casse sinon à l'installation (vitest 4 et suivants n'embarquent plus `vite` : sans `vite` déclaré à côté de `vitest`, la suite ne démarre pas).

React, react-dom, `@types/react`, TypeScript et Zod n'ont qu'une version dans le monorepo : un paquet les déclare par `catalog:` (catalogue de `pnpm-workspace.yaml`), jamais par une plage.
