# map.json schema

Start from `assets/templates/_map.json`, and copy the shape of `assets/templates/<type>.json` for each type you draw. This file is the reference for what the templates don't show. A template file wraps its content in `type` and `about`; those two keys are for the catalog and don't go into a map. Panel, header, table and card text accepts `` `code` `` and `**bold**`: `title`, `lede`, `intro`, `info`, `text` and cards. Text drawn inside the diagram is plain.

## Top level

| Key | Required | Meaning |
|---|---|---|
| `title` | yes | The headline finding, written as a sentence that answers the question. |
| `lede` | no | One or two sentences under the headline. |
| `figures` | no | `[{value, label}]`. Up to four key numbers or dates. |
| `roots` | yes, if any refs are files or commits | `{name: path}`. A path may be absolute, start with `~`, or be relative to map.json. The first root is the default. |
| `kinds` | yes | The edge kinds: `{id: {label, style}}`. `style` is `ink` (solid grey: the ordinary connection), `accent` (blue, dashed and moving: the kind to notice, such as events), `muted` (grey dotted: planned or unused) or `blocked` (red dotted with a cross: a path that must not exist). The legend, colours and arrowheads follow from it. |
| `nodeKindLabels` | no | Overrides the legend text for node kinds, for example `{"hl": "the catalog"}`. |
| `tabs` | yes | `[{id, label, views:[viewId…]}]`, `{…, flows:[flowId…]}`, `{…, sheets:[sheetId…]}` or `{…, history:true}`. A tab that lists two or more views, flows or sheets gets a sub-toggle. |
| `coverage` | yes | One entry per drawing type; see Coverage below. |
| `views` | yes | See below. |
| `flows` | no | See below. |
| `sheets` | no | See below. |
| `history` | no | See below. |

## Views (C1 to C4, infrastructure, anything drawn as boxes and arrows)

`{id, title, subLabel?, intro:[…], cols?, zones?, nodes:[…], edges:[…]}`

- `cols` is the number of grid columns, 1 to 5; the default is 3. Use 3 for readable boxes, and 4 only for short labels. The canvas is 712 units wide, which matches T3's frame, so text renders at its real size.
- `zones`: `[{label, col, row, cols?, rows?, inset?}]`. Each is a shaded group behind a block of grid cells. For a zone inside another, give the inner one `inset: 1` and start it one row lower than the outer one, so both labels show.
- `subLabel` is the view's name on the sub-toggle.
- **Layout:** flow downward (callers above callees). Columns are only 20 units apart, so labelled edges should cross rows; same-row neighbours get unlabelled edges, or an empty column between them. A view can't draw an edge to itself; show that as a flow step.

Node fields:

| Field | Required | Meaning |
|---|---|---|
| `id` | yes | Unique within the view. |
| `col`, `row` | yes | Grid cell, from 0. `span` (default 1) widens the node across columns. |
| `label` | yes | Shown bold. Keep it short: about 20 characters at 3 columns, about 14 at 4. |
| `kind` | yes | `focus` (the system in question, solid blue), `own` (plain), `hl` (the subject being asked about, blue), `ext` (external, dashed grey), `person` (violet, rounded), `data` (teal), `missing` (not found, unreachable or not built: amber, dashed). |
| `tech` | no | Grey line, for example `[Node script · scripts/]`. |
| `desc` | no | One short phrase, wrapped for you. Not used when `fields` is given. |
| `fields` | no | Monospace lines instead of `desc`, for C4 class boxes. |
| `num` | no | A numbered badge, for steps. |
| `info` | yes | Paragraphs shown when the node is clicked. |
| `refs` | yes | Evidence; see Refs below. |
| `change` | no | `added`, `changed` or `removed`: what a proposed or past change does to this box. See Changes below. |
| `was` | with `changed` | Paragraphs saying what it was before. Shown under the detail when clicked. |

Edge fields: `{from, to, kind, id?, label?, info:[…], refs:[…], bend?, change?, was?}`.
- `id` is needed only when a table row marks the edge. It must differ from every node id in the view.
- An edge of a `blocked` kind draws its label to the right of the cross. Keep that label on one line.
- `label` may contain `\n`.
- `bend` (in pixels, for example `-40` or `60`) curves the edge. Use it when the builder warns that an edge passes through a box. For an opposite pair, bend only one of them, or give both the same sign: `+40` and `-40` land on the same curve.

## Flows (sequence diagrams)

`{id, title, subLabel?, intro:[…], parts:[{id, label, hl?, info?, refs?}], steps:[{from, to, label, text?, refs?}]}`

- Clicking a participant shows its `info` and `refs`, lists its steps, and dims the rest.

- `from` and `to` are participant ids. If they are equal, the step is drawn as a self-call.
- Keep it to 7 participants or fewer, and use short participant labels.

## Changes

A change is always drawn in one picture: the system with the change applied, and each part the change touches marked in place. Never as two pictures to compare.

| `change` | Drawn as | Use it for |
|---|---|---|
| `added` | Green box or arrow, a "+ new" tag on the box. | What the change brings in. |
| `changed` | Amber box or arrow, a "~ changed" tag. Add `was`. | What stays but behaves differently. |
| `removed` | Grey, struck through, dashed; a removed arrow gets a circled −. | What the change deletes. Keep it in the picture, where it was. |

- An arrow that touches a removed box is removed too; the builder warns otherwise.
- Use `change` instead of the `missing` kind and the `muted` style in a change picture. `missing` is for what you could not find.
- Give the changed parts `id`s and add a table of the changes, with a `tag` of Added, Changed or Removed and `marks` on each row, so the reader can filter and find each one.

## Sheets (a view or flow with tables, cards, a scorecard, code or a state simulator)

`{id, title, subLabel?, intro:[…], blocks:[…]}`

A sheet stacks blocks on one page. Ids are shared with views and flows, so a sheet may not reuse one. Put the view first and the table after it: a picked row then lights the picture above. Every block takes an optional `title`.

| Block | Fields | What it does |
|---|---|---|
| `view` | `view: id`, or `views: [id…]` | Embeds a view. With `views`, a toggle switches between pictures that are different on purpose, such as one per environment. Never use it to show a change; the builder rejects change marks in a toggle. At most one view block per sheet. |
| `flow` | `flow: id` | Embeds a playable flow. At most one per sheet. |
| `table` | `cols: […]`, `rows: […]`, `steps?`, `evidence?` | See below. |
| `cards` | `cards: [{title, badge?, tone?, text?, items?, warn?, refs?}]` | Side-by-side cards. `badge` is a pill above the title, coloured by `tone`. |
| `score` | `criteria: [{label, weight}]`, `options: [{label, scores:[…], chosen?}]`, `note?`, `refs?` | A weighted scorecard. Weights are whole numbers from 0 to 5 and become sliders. Each option has one score per criterion. |
| `code` | `text`, `lang?` | A monospace block with a Copy button. `lang` is a caption. |
| `sim` | `start: nodeId`, `events: [{from, to, label, text?, refs?}]` | A state simulator over the sheet's view, whose nodes are the states. The current state is lit, and only events that leave it are offered. |
| `text` | `text` | Paragraphs. |

Table rows: `{cells:[…], tag?, info?, refs?, marks?, only?}`

- `cells` has one entry per column. A cell is a string, or `{text, tone}` for a pill. `tone` is `good`, `warn` or `bad`; leave it out for a neutral pill.
- `tag` groups rows. Two or more different tags give the table filter buttons.
- `info` and `refs` open under the row when it is picked. Rows need refs like nodes do. Set `evidence: false` on the table only when its rows are not claims, as in a chooser.
- `marks` paints the sheet's view while the row is picked: `{"<node or edge id>": "hl" | "down" | "dim"}`. `hl` lights it in blue, `down` crosses it out in red as failed, `dim` fades it. The two ends of a marked edge always stay readable.
- `only: true` fades everything the row does not mark. Use it for "show me just this"; leave it out for a failure, where the rest should stay readable.
- `steps: true` on the table numbers the rows and adds Previous and Next buttons, for a process walk.

## Coverage

`{"<type>": {"tab": "<tab id>"} | {"skip": "<why it does not apply to this system>"}}`

One entry for each of the 31 types in `references/types.md`. `tab` names the tab that draws the type. `skip` gives the reason in a few words about this system. `_map.json` lists them all with a `TODO` reason, which the builder rejects until it is replaced. The builder also fails if a type is missing, and adds a last tab, Coverage, that lists them all. The id `coverage` is reserved for it.

## History

`{intro:[…], lanes:["repo-a", "repo-b"], events:[{id, lane, date:"YYYY-MM-DD", title, style?, text:[…], refs}], cards:[{title, text? | items?:[…], warn?, refs?}]}`

- `lane` is an index into `lanes`.
- `style` is `ink` (the default), `hl` (blue: the turning points), or `hollow` (amber ring: something planned, missing or lost).
- `cards` hold the why, and take `refs` like everything else: why it exists, why it is shaped this way, what it costs now, and ways forward. Label ways forward as your suggestion. `warn: true` colours a card's title.

## Refs

Every clickable item should carry evidence. `build.mjs` checks each ref and fails the build on a broken one.

| Form | Checked |
|---|---|
| `path/to/file.ts:120` or `path:120-140` | The file exists under the default root, and the lines exist. A path may not leave its root (`../` is an error); add another root instead. |
| `@root/path:12` | The same, under a named root. |
| `path/to/dir/` or `path/file` | It exists. |
| `commit:abc1234` or `commit:abc1234@root` | `git cat-file` finds the commit. |
| `https://…` | Not checked. Shown as a link. |
| `?free text` | Not checked. Shown as "(unverified)". Use it for what you could not check, and say why. |

Items with no refs at all are listed as a warning. Add evidence, or a `?` ref that explains why there is none.
