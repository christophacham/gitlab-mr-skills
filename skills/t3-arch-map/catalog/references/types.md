# The drawing types

There are 31 types in six groups. Each has a filled-in template at `assets/templates/<type>.json`. Go through all of them for every map and give each one an entry in `coverage`: the tab that draws it, or the reason this system does not need it. The builder refuses a map with a type missing.

## When to draw a type

- The user's question is the question the type answers.
- You found something true and worth knowing that only this type shows, such as a forbidden path that exists or a function nobody owns.
- The user asked for the full architecture set. Then draw `c4` and all six types under [Architecture set](#architecture-set).

Otherwise leave it out, with a reason about this system ("one process, so nothing is handed over"), not about the type ("not needed").

**The core set.** When the user says only "arch", draw `c4`, `sequence`, `deploy`, `interfaces` and `history`, plus every type that carries a finding. Most maps draw 6 to 10 types. A map that draws all 31 has usually stopped answering the question.

**Tabs.** Give each C4 level its own tab, as `_map.json` does. Group the other sheets into a few tabs by what they answer, for example Behaviour, Decisions, Risk, Operations.

## Structure

| Type | The reader asks | Gather |
|---|---|---|
| `c4` | What is this, who uses it, what is inside? | Users, neighbouring systems, what runs on its own, and the parts of the one container the question is about. |
| `zones` | What sits where, and who runs it? | Networks, machines, sites, accounts, owning teams. |
| `inspector` | What is in this record, and what joins to what? | Real field names, and the key each relation uses. |
| `graph` | Who depends on whom? | Every call, read, write and event between the parts. |
| `layered` | Which part may call which? | The layering rule, and every call that breaks it. |

## Behaviour

| Type | The reader asks | Gather |
|---|---|---|
| `pipeline` | What happens to one item, stage by stage? | The stages in order, who runs each, what goes in and comes out. |
| `scenario` | Which path does this case take? | The cases, and the parts and connections each one uses. |
| `sequence` | Who says what to whom, in what order? | The messages of one run, in order, and who waits. At most 7 participants. |
| `statesim` | Which moves are possible from here? | States, events, and where each event leads. |
| `statemachine` | What are the rules for each state? | States, events, and the condition that guards each move. |
| `process` | Who does which step, and when is it done? | The steps people take, who takes each, and what "done" means. |
| `lanes` | Who acts, and who waits? | The actors, and each handover between them. |

## Decide

| Type | The reader asks | Gather |
|---|---|---|
| `todayvs` | What exists, and what is wanted? | Today from the code. The target from a plan, a ticket or the user. Drawn as one picture with change marks. |
| `options` | Which options are there? | Each option, what speaks for and against it, and the verdict if there is one. |
| `matrix` | Does the choice hold if priorities shift? | Criteria, weights, a score per option, and who set them. |
| `outage` | What breaks if this part fails? | For each failure: what stops, what is hit, what keeps working, and the code that makes it so. |
| `overlay` | Where is the data? Who owns what? | For each lens, the parts that share the property. |
| `beforeafter` | What did this change do? | Before from `git log` and the diff. After from the code. Drawn as one picture with change marks. Cite the commit. |
| `history` | Why is it built this way? | Dates and reasons from `git log --follow`, commit messages and decision records. |

## Risk

| Type | The reader asks | Gather |
|---|---|---|
| `boundary` | What must never happen? | Each "never" rule, why, and what enforces it. A rule with nothing enforcing it is a finding. |
| `risk` | What could go wrong, and how bad? | Each risk, how likely, how bad, and what is done about it. |
| `switches` | Which settings change behaviour? | Feature flags, limits, environment variables and secrets: default, where set, who reads it. |
| `evidence` | How sure are we of each claim? | Every claim the map leans on, and what it was checked against. |

## Architecture set

These six, with `c4`, form a complete architecture description. They match the usual work-package split: C4 with decision records, infrastructure and deployment, functional architecture, interface specifications, security architecture, reliability and recovery.

| Type | The reader asks | Gather |
|---|---|---|
| `adr` | What was decided, and why? | Context, the decision, its consequences, and the options that lost. One sheet per decision. |
| `deploy` | What runs where, and in how many copies? | Environments, regions, networks, instance counts, and how a release gets there. |
| `functional` | Is every function done by some part? | The functions the system must perform, the part that does each, and the owning team. A function with no part is a finding. |
| `interfaces` | What exactly crosses each connection? | For each connection: protocol, payload, owner, versioning and limits. |
| `security` | Who is trusted with what? | Trust zones, sign-in, service identities, secrets, audit logs, and the main threats. |
| `reliability` | How does it fail, and how does it come back? | Targets, failure modes, spares, backups and restore tests, and how a release is undone. |

## Tools

These two leave the page. Draw them only when the user asks.

| Type | The reader asks | How |
|---|---|---|
| `figjam` | Can the team move the boxes in a workshop? | Write the diagram as Mermaid text and create the board with the Figma tool `generate_diagram`, after loading its skill. Give the link. A board is not checked against the code, so say so. |
| `mermaid` | Can the drawing live next to the code? | A sheet with the view and a `code` block of Mermaid text for a README. |
