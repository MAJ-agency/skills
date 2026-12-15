# Issue tracker: Local Markdown

Issues and specs for this repo live as markdown files under `docs/issues/` in this repo (no remote tracker).

## Conventions

- One feature per directory: `docs/issues/<feature-slug>/`
- The spec is `docs/issues/<feature-slug>/<feature-slug>.spec.md` (suffix `.spec.md`: the file is recognisable out of context and trivial to find with `**/*.spec.md`)
- Implementation issues are one file per ticket at `docs/issues/<feature-slug>/issues/<N>-<slug>.issue.md`, numbered from `1` with no leading zero, in dependency order (blockers first), never a single combined tickets file
- Triage state is recorded as a `Status:` line near the top of each issue file (see `triage-labels.md` for the role strings); a ticket whose work is merged reads `Status: Fait — PR #<n>`, the PR that delivered it
- Comments and conversation history append to the bottom of the file under a `## Comments` heading

## Public repository: what a file never names

This repo is public. Every spec, ticket, map, handoff and note is written by these replacements (ticket 111 of `gouverner-nos-boucles`, decision `A-253`): a client project's repository becomes « un projet » (« le premier projet », « un deuxième projet » when two are told apart, `<projet>` in a command or path); a client's acronym used as an identifier context becomes a fictional context (`NORD`, `SUD`, `EST`) or the standard example (`SPEC_ALL_SOC-1`); the word for the clients' sector becomes « un client » or « un contexte », `clients/<slug>/` in a path; a project's real spec number becomes « la spec du projet » (`<spec du projet>.<NN>` when the number proves a finding); a person becomes « le responsable du produit », and the organisation `MAJ-agency` is the author; a branch carrying someone's initials is described, never named; a session is named by its role, its label `<rôle> <ticket, chantier ou programme> du <date>` in a map, a log, `## Coût`, `## Dépassements` or `## Passation`, never by its `session_…` identifier, and is found again by `list_sessions` and its tags; costs stay. The map and handoffs of a programme whose `Phase:` is `fini` are removed from `main` by the PR that closes it (history keeps them), links to them turned into text. The rule is guarded by `scripts/depot-public.test.mjs` in `pnpm test`, which refuses generic forms on every PR; no private word list is kept (`P-9` of `chaine-aikido`): a client or a person that no generic form catches is simply not written.

## When a skill says "publish to the issue tracker"

Create a new file under `docs/issues/<feature-slug>/` (creating the directory if needed).

## When a skill says "fetch the relevant ticket"

Read the file at the referenced path. The user will normally pass the path or the issue number directly.

## Wayfinding operations

Used by `/wayfinder`. The **map** is a file with one **child** file per ticket.

- **Map**: `docs/issues/<effort>/map.md` (the Notes / Decisions-so-far / Fog body).
- **Child ticket**: `docs/issues/<effort>/issues/<N>-<slug>.issue.md`, numbered from `1`, with the question in the body. A `Type:` line records the ticket type (`research`/`prototype`/`grilling`/`task`); a `Status:` line records `claimed`/`resolved`.
- **Blocking**: a `Blocked by: N, N` line near the top. A ticket is unblocked when every file it lists is `resolved`.
- **Frontier**: scan `docs/issues/<effort>/issues/` for files that are open, unblocked, and unclaimed; first by number wins.
- **Claim**: set `Status: claimed` and save before any work.
- **Resolve**: append the answer under an `## Answer` heading, set `Status: resolved`, then append a context pointer (gist + link) to the map's Decisions-so-far in `map.md`.
