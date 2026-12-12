---
name: t3-arch-map
description: Draw a source-backed architecture map or sequence flow in T3 Code when the user asks for “arch”, an architecture diagram or the interactive drawing catalog.
---

# Architecture diagram in T3 Code

Use Node.js and the T3 Code tools `html_preview` and `html_render`. If the
host lacks those tools, explain the architecture in text.

Default to the compact map and flow below. For an explicit request for the
31-type catalog, a tabbed map, an interactive simulator or another specialized
view, follow the [catalog guide](catalog/guide.md) instead. Its paths are
relative to `catalog/` and its `map.json` format is separate from `arch.json`.

Explain a system with **one clean, zero-chrome visual** rendered inline in the T3 thread, backed by verified `path:line` evidence. Write facts as `arch.json`; `scripts/build.mjs` lays out the SVG, checks every ref against the repo, and builds the HTML.

Everything needed to understand the answer must be readable at rest in 10 seconds — no tabs, menus, playback buttons, or click-to-read panels.

| File | Purpose |
|---|---|
| `references/schema.md` | Exact JSON fields for `map`, `flow`, diffs, and `refs`. |
| `assets/example.json` | Built-in fictional Beacon example (1 map + 1 flow). |
| `scripts/build.mjs` | Grid layout, orthogonal edge routing, overlap & ref checks. |
| `assets/engine.html` | Minimal T3-themed renderer. Don't edit per diagram. |

## Steps

1. **Check T3 visual tools.** Find `html_preview` and `html_render` (via `tool_search` if deferred). If unavailable, answer in concise text and stop. Never start a local server.
2. **Gather real evidence first.** Read entry points, manifests, deploy config, and trace the actual path in code. Pull "why" from `git log` or ADRs when relevant. Every node and step gets a real `path:line`, `commit:sha`, or `?reason` if unverified.
3. **Pick the smallest set of diagrams that answers the question:**
   - **Structure / ownership / deployment / state machine** → 1 `map`
   - **Proposed or past change** → 1 `map` with in-place `change` marks (`added` / `changed` / `removed`)
   - **How X works end-to-end** → 1 `flow`
   - **Broad `"arch"` overview (no specific question)** → 2 stacked cards max: 1 `map` + 1 core `flow`
4. **Write `arch.json` and build.**
   ```bash
   node <skill-dir>/scripts/build.mjs arch.json arch.html
   ```
   Fix all errors and any overlap/overflow warnings.
5. **Preview, then render.** Run `html_preview` on `arch.html` (check the rendered PNG for clean spacing and zero overlaps), then call `html_render` with the reported `contentHeight`.
6. **Put prose, caveats, and clickable refs in your reply.** Do not restate the diagram. Keep the message to a few sharp bullets: key takeaway, biggest risks/invariants, anything unverified, and clickable `[file.ts:42](/abs/path/file.ts:42)` links (plus a short Markdown table only if the user asked for trade-offs, settings, or interfaces).

## Rules

- **No chrome, no fluff.** Never add tabs, sub-menus, KPI banners, animated arrows, or coverage checklists.
- **Keep diagrams calm.** Aim for ≤ 9 nodes on a `map` (3 cols works best) and ≤ 7 participants on a `flow`. Move detail to the chat bullets.
- **One picture for diffs.** Mark `added` (green), `changed` (amber + `was`), and `removed` (strikethrough) in place — never two side-by-side diagrams.
- **Evidence or stated gap.** Never invent a file path or line number; use `?why unverified` when something couldn't be checked.
- **Keep `example.json` fictional.** Never leak real repo names into the skill; never copy Beacon names into a real map.

## Built-in example

To preview the skill's visual style without a repo:

```bash
node <skill-dir>/scripts/build.mjs --example example.html
```

Then preview and render `example.html` as in step 5.
