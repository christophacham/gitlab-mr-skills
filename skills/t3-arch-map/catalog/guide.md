# Architecture map in T3 Code

These instructions cover the extended mode. Resolve all paths in this guide
from the `catalog/` directory next to this file. Use the compact workflow
in [the main skill](../SKILL.md) for ordinary maps and flows.

Build one interactive page that explains a system, and show it **in the T3 thread**. You write the facts as `map.json`. `scripts/build.mjs` checks them and builds the page. Every box, arrow and table row carries evidence.

| File | Use it for |
|---|---|
| `references/types.md` | The 31 drawing types: the question each answers and what to gather. |
| `assets/templates/_map.json` | The starter map. Copy it to begin. |
| `assets/templates/<type>.json` | A filled-in template for each type. Copy the ones you draw. |
| `references/schema.md` | Every field, when a template does not answer it. |
| `scripts/build.mjs` | The builder. |
| `assets/engine.html` | The page engine. Don't read it for a map. |

## Steps

1. **Check the host.** Find the T3 Code tools `html_preview` and `html_render` using the host’s tool discovery. If either is missing, answer in text and stop. Never start a server.
2. **Gather evidence.** Start from manifests, entry points, deploy config and the code on the path the question is about. Trace one path end to end, then widen only where the map needs it. Take the "why" from `git log`, commit messages and decision records, and quote it. Stop when everything you intend to draw has a ref.
3. **Go through every type.** Read `references/types.md` top to bottom. Draw a type when the user's question is its question, or when you found something true that only it shows. Leave out the rest, each with a reason about this system. For an extended overview, draw the core set named there.
4. **Write `map.json`.** Copy `assets/templates/_map.json` into the scratchpad. For each type you draw, read its template and copy its shape with your own facts. Fill in every `coverage` entry.
5. **Build.** `node <skill-dir>/catalog/scripts/build.mjs map.json map.html --check`. Fix every error. Fix the warnings that matter.
6. **Preview, then render.** Run `html_preview` on `map.check.html`, which stacks every tab, and fix what overlaps. Then run `html_preview` on `map.html` and `html_render` with its `contentHeight` (at most 2000).
7. **Reply in a few lines.** Answer the question, say what you could not verify, and name the one next step that matters. Don't describe the page. Link `map.json` and `map.html` by absolute path.

## Rules

- **The headline is the finding.** `title` is one sentence that answers the question.
- **Evidence or a stated gap.** A ref is `path:line`, a commit or a URL. What you could not check gets a `?` ref that says why, or is drawn as `missing`. Never invent a reason.
- **Templates are made up.** They describe a system called Beacon that does not exist. Copy the structure, never a name, number or path.
- **A change is one picture.** Draw the system with the change applied and mark each part `added`, `changed` or `removed` in place. Never make the reader switch between two pictures to find a difference.
- **One picture, many questions.** Draw the container view once. Let several sheets reuse it, each with a table whose rows light up the parts they are about.
- **Colour carries meaning.** Blue is the subject and whatever is picked. Red is only for what fails or is forbidden. Amber is for what is missing, unverified or changed. Green is only for what a change adds. Don't use `hl` for decoration.
- **Layout is a grid.** Nodes take `col` and `row`, never pixels. Callers sit above callees. A labelled arrow should cross rows.

## To show the types themselves

If the user wants to see the drawing types, not a map of a system:

```bash
node <skill-dir>/catalog/scripts/build.mjs --catalog catalog.html
```

Preview and render it as in step 6.

## When something is missing

If a type or field is missing, explain the gap. Only change the installed skill when the user asks for an extension.

- **A new type:** add `assets/templates/<key>.json` on the Beacon system, a line in `TYPES` in `scripts/build.mjs`, an entry in `assets/templates/_map.json`, and a row in `references/types.md`.
- **A new block, style or field:** add it to `assets/engine.html` and to the checks in `scripts/build.mjs`, then describe it in `references/schema.md`.

Run the `--catalog` build to check that everything still builds. Keep the addition as small as the rest. Then tell the user what you added. If the skill folder sits under `skills/synced/`, the next sync overwrites local edits, so say that the changed folder must be uploaded again.
