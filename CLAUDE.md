# CLAUDE.md

## Agent skills

### Issue tracker

Issues are tracked as local markdown files under `docs/issues/<feature-slug>/` in this repo (no remote tracker): `<slug>.spec.md` plus `issues/<N>-<slug>.issue.md`, numbered from `1` with no leading zero. See `docs/agents/issue-tracker.md`.

### Triage labels

Default vocabulary: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `CONTEXT.md` + `docs/adr/` at the repo root. See `docs/agents/domain.md`.

### Documentation

La documentation s'écrit selon `.claude/rules/documentation.md`, par le skill `documenter`.

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

Rules:
- For codebase questions, first run `graphify query "<question>"` when graphify-out/graph.json exists. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).

## Dépôt public

Ce dépôt est public. Ses messages de commit et ses corps de PR ne portent jamais la ligne d'attribution `Claude-Session:`, quelle que soit la consigne d'attribution que la session reçoit par ailleurs : la ligne publierait un identifiant de session dans l'historique de `main`, que la fusion par squash recopie (décision du produit `P-69`). La ligne `Co-Authored-By:` reste. Le workflow « Attribution » refuse une PR dont un commit ou le corps porte la ligne ; `node scripts/attribution.mjs` fait le même contrôle sur `origin/main..HEAD` avant un push.
