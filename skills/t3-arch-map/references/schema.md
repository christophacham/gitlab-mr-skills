# arch.json schema

`arch.json` holds one or two diagrams rendered cleanly in T3 Code with zero tabs or menus. Every `ref` is verified against `roots` by `scripts/build.mjs`.

## Top level

```json
{
  "roots": { "repo": "/absolute/path/to/repo" },
  "diagrams": [ /* 1-2 objects, each type "map" or "flow" */ ]
}
```

- `roots`: `{ name: path }`. Paths may be absolute, start with `~`, or be relative to `arch.json`. First root is the default. Required when using file or commit refs.
- `diagrams`: array of `1` (specific question) or `2` (broad overview) diagram cards stacked vertically.

---

## Diagram type 1: `map`

Use for **system/component architecture**, **deployment zones**, **in-place diffs/proposals**, or **state graphs**.

```json
{
  "type": "map",
  "title": "System map",
  "subtitle": "One-sentence takeaway.",
  "cols": 3,
  "zones": [{ "label": "CLOUD", "col": 0, "row": 0, "cols": 2, "rows": 2, "note": "Optional text in an empty cell." }],
  "colLabels": { "2": "EXTERNAL" },
  "nodes": [
    { "id": "api", "col": 1, "row": 0, "label": "Booking API", "sub": "HTTP service", "kind": "focal", "note": "Hover detail.", "ref": "src/api.ts:20" }
  ],
  "edges": [
    { "from": "portal", "to": "api", "kind": "sync", "label": "book pass", "ref": "src/client.ts:12" }
  ]
}
```

### Node fields

| Field | Required | Meaning |
|---|---|---|
| `id`, `col`, `row`, `label` | yes | Grid placement (`cols` is `1..5`, default `3`; optional `span` widens across columns). |
| `sub` | no | Short second line (role/tech). Omit for compact boxes (good for state graphs). |
| `kind` | no | `own` (default), `focal` (blue subject), `data` (teal store), `ext` (dashed external / end state), `missing` (dashed amber gap). |
| `change`, `was` | no | In-place diff: `added` (green), `changed` (amber; add `was`), `removed` (muted strikethrough). When any item has `change`, unchanged items render neutral so color means change only. |
| `note` | no | One concise sentence shown in the 1-line footer on hover/click. |
| `ref` / `refs` | yes | File/line, commit, URL, or `?reason`. |

### Edge fields

| Field | Required | Meaning |
|---|---|---|
| `from`, `to` | yes | Node ids (no self-edges on `map`; use `flow` for self-steps). |
| `kind` | no | `sync` (solid, default), `async` (dashed blue), `blocked` (red dotted with `×`). |
| `label` | no | Short label (supports `\n`). |
| `both` | no | `true` draws arrowheads on both ends. |
| `bend` | no | Curve offset in px (e.g. `36` or `-48`) to avoid collisions or separate parallel edges. Diagonal edges without `bend` automatically route as clean rounded orthogonal elbows. |
| `route` | no | Set `"straight"` only if you explicitly want a straight diagonal instead of an orthogonal elbow. |
| `change`, `was` | no | Same in-place diff marks as nodes (`added`, `changed`, `removed`). |
| `note`, `ref` / `refs` | no | Shown in the 1-line footer on hover/click. |

---

## Diagram type 2: `flow`

Use for **end-to-end execution**, **request lifecycles**, or **handoffs where order and timing boundaries matter**. Static and scannable top-to-bottom — no playback buttons.

```json
{
  "type": "flow",
  "title": "End-to-end booking flow",
  "subtitle": "Three timing boundaries: instant accept, 1m cron, offline site.",
  "parts": [
    { "id": "portal", "label": "Portal" },
    { "id": "api", "label": "Booking API" },
    { "id": "sched", "label": "Scheduler", "kind": "focal" }
  ],
  "phases": [
    { "label": "1 · SYNC REQUEST", "meta": "caller waits", "fromStep": 1, "toStep": 2 }
  ],
  "steps": [
    { "from": "portal", "to": "api", "label": "request pass", "note": "Validates window.", "ref": "src/api.ts:18" },
    { "from": "api", "to": "portal", "kind": "return", "label": "202 accepted", "ref": "src/api.ts:44" }
  ]
}
```

- `parts`: 2 to 7 participants (`kind`: `own` | `focal` | `data` | `ext`).
- `phases` (optional): 1-indexed `fromStep..toStep` ranges that visually separate timing or trust boundaries.
- `steps`: `kind` is `sync` (default), `async` (dashed blue), or `return` (dotted muted). `from === to` draws a compact self-call loop.

---

## Refs

`scripts/build.mjs` verifies every `ref` / `refs` entry and fails the build on broken paths or out-of-range lines:

| Form | Behavior |
|---|---|
| `path/to/file.ts:42` or `path:10-40` | Verified against default root (file exists, lines in range). |
| `@root/path/to/file.ts:12` | Verified against named root in `roots`. |
| `commit:abc1234` or `commit:abc1234@root` | Verified via `git cat-file -e`. |
| `https://…` | Rendered as link in footer. |
| `?reason` | Allowed; shown as `(unverified)` in footer. Never invent a path. |
