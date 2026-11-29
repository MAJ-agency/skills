# Ce que contient le socle mobile, et pourquoi

Inventaire des gabarits, avec la raison d'être de chacun. La racine du monorepo est décrite dans le `CONTENU.md` de `socle-monorepo`, les contrats dans celui de `socle-contrats`, le client web dans celui de `socle-web-next`.

## Règles mobile — `mobile/`

- **`CLAUDE.md`** — les contraintes impératives, en anglais : identifiants de code anglais et généralistes (`ADR_ALL_ARC-4`), même architecture que le web (routes minces, features feuilles, sens unique), session dans le Keychain et nulle part ailleurs, un seul client HTTP Bearer sur les mêmes endpoints que le web, les trois sortes d'état, retour des mutations global, `Screen` comme coquille de tout écran, NativeWind seul, environnement et build, périmètre des tests, definition of done.
- **`docs/MOBILE_GUIDELINES.md`** — le _pourquoi_ : Bearer plutôt que cookies, `Screen`, NativeWind plutôt que StyleSheet, le bundle comme gate, les trois réglages Metro d'un monorepo pnpm.
- **`docs/MOBILE_CI.md`** — les parcours sur appareil en CI : l'émulateur, le démarrage à froid, les dialogues d'erreur et les incidents comptés, les bornes de temps, le diagnostic, le filtre `paths`. Méthode tirée d'un premier projet, sans ses réglages.

## Squelette — `squelette/apps/mobile/`

- **`package.json`** — Expo SDK 58 (React 19.3.0, React Native 0.88, versions du `bundledNativeModules.json` du SDK, jamais `latest` ; React, react-dom et `@types/react` par le catalogue pnpm, donc la même version que le web), Expo Router, NativeWind 4 (donc Tailwind 3, distinct du Tailwind 4 du web), Reanimated 4 + worklets et gesture-handler (pairs requis par NativeWind et Expo Router), TanStack Query, Axios, React Hook Form, Zod 4 (catalogue) ; Vitest, dpdm, `expo-doctor`. TypeScript reste celui du monorepo (6, par le catalogue) : le SDK en attend une autre majeure, `expo.install.exclude` le dit à `expo-doctor` plutôt que d'introduire deux TypeScript. `check:bundle` = `expo export --platform android`, joué par `check:gates`.
- **Versions qui restent en arrière, et pourquoi** : **NativeWind 4 / Tailwind 3**, pas NativeWind 5 (encore en `rc` ; à relever à sa version stable, avec `tailwindcss` 4) ; `react-native-reanimated`, `react-native-worklets` et `react-native-gesture-handler` suivent le `bundledNativeModules.json` du SDK 58, pas leur `latest` qui le dépasse (`expo install --check` le dit). `tsconfig.json` met `noUncheckedSideEffectImports: false` : TypeScript 6 le tient à `true` et refuserait `import "@/global.css"`, qu'aucune déclaration de module ne couvre.
- **`app.config.ts`** — dynamique ; nom, slug, schéma et identifiants de bundle dérivés du projet, routes typées. La nouvelle architecture et le bord à bord sont les défauts du SDK, donc absents du fichier. Le reste (icônes, EAS) est le ticket distribution.
- **`metro.config.js`** — les trois réglages d'un monorepo pnpm (`watchFolders`, `nodeModulesPaths`, liens symboliques + `exports`) et le stub `node:` pour les paquets partagés.
- **`tsconfig.json`** — étend `expo/tsconfig.base` (`noEmit`, `bundler`), plus `allowImportingTsExtensions` : le typecheck traverse les sources de `packages/contracts`, qui s'importent entre elles avec l'extension `.ts` (`packages/CLAUDE.md` § Layout, Node les charge en direct côté API) ; sans l'option, `TS5097` au premier sujet.
- **`babel.config.js`** — `babel-preset-expo` avec le runtime JSX de NativeWind ; ni `nativewind/babel` (v2) ni plugin worklets à la main, le preset l'ajoute.
- **`tailwind.config.js`** — preset NativeWind, tokens **identiques** à `apps/web/src/app/globals.css`, alignés à la main jusqu'au paquet de design tokens.
- **`eslint.rules.mjs`** — les frontières du web, plus deux gardes mobiles : `expo-secure-store` importable seulement depuis `lib/`, AsyncStorage interdit partout, `StyleSheet` interdit. Ignore `.expo/`, `dist/`, `android/`, `ios/`.
- **`app/`** — `_layout.tsx` (gesture handler, zone sûre, TanStack Query, barre d'état, pile de navigation) et `index.tsx` (rend l'écran de la feature `health`).
- **`src/lib/`** — `env.ts` (`EXPO_PUBLIC_API_URL` validée par Zod au démarrage), `secure-store.ts` (le Keychain, seul dépositaire des jetons), `api-client.ts` (Bearer, `X-Client-Type: mobile`, file de refresh à un seul vol, inerte), `api-error.ts` (lecture d'`ErrorDto` depuis le contrat), `query-keys.ts` et son spec, `query-provider.tsx` (`meta` → `toast`), `toast.ts` (`Alert`, sans module natif, donc Expo Go).
- **`src/components/ui/`** — `screen.tsx` (zone sûre, chargement, erreur avec réessai, vide — décidés une fois) et `button.tsx` (cible ≥ 44 pt, état accessible).
- **`src/features/health/`** — la feature d'exemple, placeholder étiqueté (`HealthScreen`, `useHealthStatus`, `queryKeys.health.status()`).
- **`vitest.config.ts`** — Node à dessein ; **`gitignore`** — `.expo/`, `dist/`, `ios/`, `android/` (générés par `prebuild`), clés de signature.

## ADR — `adr/mobile/`

- **`ADR_ALL_MOB-1`** — Expo et Expo Router, même architecture que le web, session par jetons dans le Keychain, bundle comme gate. Le trigramme `MOB` s'inscrit au registre avant la copie.

## Tickets — `tickets/`

Plage `13`–`15` : `13` session mobile (bloqué par `5`), `14` distribution EAS et stores (grilling vers `ADR_ALL_MOB-2`), `15` parcours sur appareil (bloqué par `7` et `14`, renvoie à `docs/MOBILE_CI.md`).

## Fragments — `fragments/`

Ce que le client ajoute aux fichiers génériques de la racine, dont un commentaire dans `pnpm-workspace.yaml` sur la parade `nodeLinker: hoisted`, à n'activer que si le bundle échoue.
