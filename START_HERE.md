# START HERE — Nect

This is the single entry point for a fresh agent or human. A repository link is enough to find the current scope; old chat history, MCP servers and Notion logs are not required.

## Specification SSOT (owner decision 2026-12-21)

**The Git repository `46slv/Nect` is the single source of truth (SSOT) for Nect's product specification, design decisions and implementation contracts.** All agents (DSH, OpenCode, Ember, Claude, Codex, Antigravity) must read and update specifications here. Notion pages (`Nect — 製品仕様・開発ホーム`, `Completion Master Brief`, `DEC-47`, etc.) are a **read-only historical archive from 2026-12-21 onward**; do not depend on them for current behavior.

Standard entry for every agent and human:

1. **`START_HERE.md`** (this file) — authority, rules and start sequence
2. **`CURRENT_GOAL.md`** — current Mission checkpoint, completed state and next work
3. **`desktop/docs/SPEC_INDEX.md`** — index distinguishing current canonical contracts from individual feature details and historical receipts

### Specification operating rules

1. **Same-PR updates for large work.** When merging a large PR (new product surface, distribution/update mechanism, new tool, or other behavior-changing feature), update the matching `desktop/docs/` contract section and `CURRENT_GOAL.md` in the same PR (or an immediate follow-up PR). State requirement linkage (existing REQ link or "no new REQ") in the PR.
2. **Audit-critical values live in the owning doc.** Shapes, dimensions, tool sets, limits and forbidden behaviors belong as explicit tables/contracts in the owning `desktop/docs/` document (e.g. `desktop/docs/workspace-drawers.md`), not only in code comments. Code, tests and runtime observations are evidence; the owning doc is the contract, and the contract must be reconciled when evidence changes.
3. **`desktop/docs/product-spec.md` is a frozen 2026-10-16 snapshot.** Do not use it as the current entry or treat its old "not implemented" statements as current. Use `desktop/docs/SPEC_INDEX.md` and the active contract docs; `product-spec.md` is kept only as history.

## What Nect is

A standalone-first 2D graphics authoring tool: addressable Bézier properties, non-destructive editing, useful local shape operations, deeper node/effect authoring, interoperability and API/MCP. The full product roadmap is not the current implementation scope.

## Authority and evidence

- The current user instruction and applicable AGENTS.md instructions determine what work is authorized. Reading a repository for review does not itself authorize implementation or an agent launch.
- CURRENT_GOAL.md and its live issue select the implementation slice when implementation is requested.
- Code, schemas, tests and runtime observations establish what currently exists and works. They do not override the user's intended behavior or authorize scope expansion. A test can be wrong; explain a conflict rather than preserving a bug as a requirement.
- The Git repository is the specification SSOT for product specification, design decisions and implementation contracts (see the SSOT section above). `desktop/docs/SPEC_INDEX.md` indexes the active contracts; `docs/product-direction.md` is a historical scoped extract for the earlier work, not a second backlog. New explicit user decisions take precedence; reconcile meaningful conflicts at the affected boundary in the same change.
- Past chats, Notion history and historical receipts are background, not proof of current runtime state.

## Production vs legacy

Production Nect is **`desktop/`** (Tauri 2 + WebView2 shell, Vite frontend, DOM-free JS editing Session; package `nect-svg`). The legacy **C++/Qt** implementation and `docs/model-v0.md`, `docs/first-usable.md`, legacy schemas and tests are preserved legacy: they are a separate product generation with distinct formats and commands and do not define Production Desktop behavior unless a current Desktop contract explicitly adopts them.

## Start sequence

1. Inspect the repository and git status; preserve dirty/uncommitted work.
2. Read `START_HERE.md`, `AGENTS.md`, `CURRENT_GOAL.md` and `desktop/docs/SPEC_INDEX.md`.
3. Read only the relevant owner from `SPEC_INDEX.md`: `ARCHITECTURE.md` for data flow/change boundaries, `desktop/docs/workspace-drawers.md` for UI shell/drawers, `desktop/docs/project-manager.md` for Project Manager/libraries, `desktop/docs/portable-updater.md` for distribution/updates, `desktop/docs/canvas-tools.md` for canvas/editing tools, `desktop/docs/document-lifecycle.md` for save/close/recovery, `docs/model-v0.md` for legacy persistence, `docs/first-usable.md` for legacy acceptance, `docs/quality.md` for quality, `DEPENDENCIES.md` / `docs/technology.md` for stack changes.
4. For UI/procedural work, also read `docs/product-direction.md` only as historical direction and the active UI contract in `desktop/docs/`. Consult Notion material only as archived history; lack of Notion access is never a reason to stop or block a well-specified slice.
5. Run the smallest relevant baseline check and continue the authorized task to a useful result, a real blocker or a coherent checkpoint.

Do not recursively read every document or copy the full backlog into a prompt.

## Working tree

On the current SHIRO-WS development machine the worktree is `D:\Projects\Nect` (older notes may mention `D:\Documents\Nect`). Confirm it exists and points to this repository. Do not assume local state matches `main`, discard dirty files or force-reset the worktree.

## Astra / Sol execution model

Astra is the autonomy-first primary executor when it has working-tree, build/test and UI access. Use Sol when evidence calls for coordination or a difficult decision: unresolved cross-owner architecture, repeated failure without new evidence, difficult interoperability or decomposition of independent goals. Updating a paragraph in ARCHITECTURE.md does not itself require a second agent.

Do not add permanent coordinator/verifier machinery merely because the project is large.

## Context rollover

Handoff at a coherent checkpoint, not an arbitrary token count. Record in the current issue/PR or existing checkpoint:
- goal/phase, branch/HEAD and relevant evidence
- exact dirty state and pending/unknown operations
- unresolved decisions and the next safe action

Prefer a coherent commit when valid; otherwise preserve and identify the unfinished files. The successor verifies the live state and follows the same start sequence. Keep one clear current handoff pointer rather than competing status documents.

This is a handoff protocol, not proof that automatic spawning or model-to-model rollover exists. Start a successor only through an available, authorized runtime. Do not let two agents unknowingly mutate the same live Session/worktree.

## Scope and evolution

Candidate requirements are a discovery shelf. Preserve data meaning and user work, not every prototype class or panel layout. Small core changes with focused migration tests are allowed when real use reveals a limitation; a wholesale rewrite or general-purpose framework needs concrete justification.
