# GitLab MR Skills

Agent skills for taking a change from a local worktree through a **review loop** and **GitLab CI**. The loop uses GPT Astra by default, or Claude Opus or Mistral Flash when you ask for it. Choose who merges the result. The workflow runs without a GitLab review bot.

> **Full stop** prepares an open MR for you to merge. **Full send** also merges the verified commit when authorized and checks the target afterward.

![A worktree change goes through a review loop, MR filing and GitLab CI. Failures go back for review, stale branches get rebased and final checks lead to either handoff or merge.](docs/workflow.svg)

## Try it

Give the agent a concrete task and a finish line.

| Ask your agent | Where it stops |
| --- | --- |
| “$ambition How could our music app help a beginner write a song without a tutorial? Advice only.” | Ways to help someone get started, the tradeoffs and what you could learn from a first-time songwriter. |
| “$ambition Make a million-row report update in under 100 ms after every edit. Design the first experiment.” | A small test for a misleading result and a plan to measure the full update. |
| “Run Astra Loop on the export fix.” | A local review verdict with evidence and any unresolved issues. |
| “Opus loop the export fix.” or “Mistral loop the export fix.” | The same loop with a Claude Opus or Mistral Flash reviewer. |
| “Fix the empty CSV export. Full send with opus loop.” | The same merge, with Claude Opus approval required instead of Astra. |
| “Fix the empty CSV export. Full stop.” | An open, verified MR with auto-merge off, or a specific blocker. |
| “Fix the empty CSV export. Full send.” | A confirmed merge and target pipeline status, or a specific blocker. |
| “Watch !42 and tell me what fails.” | A status report. Monitoring alone leaves the branch untouched. |
| “Land !42 and !47 in that order.” | Each authorized MR is checked against the updated target before merging. |

These are instructions for a coding agent. Installing them starts no daemon, creates no webhooks and changes no GitLab settings.

## Install

Use Git, Python 3.9+ and a system that supports symbolic links. Clone to a permanent location. Preview the links first.

```sh
git clone https://github.com/christophacham/gitlab-mr-skills.git
cd gitlab-mr-skills
python3 scripts/install.py --dry-run
python3 scripts/install.py
```

The installer links all skills from this checkout. Select individual clients with repeated flags, such as `python3 scripts/install.py --client codex --client claude`.

| Client | Default directory |
| --- | --- |
| Codex | `~/.codex/skills` or `$CODEX_HOME/skills` |
| Claude Code | `~/.claude/skills` or `$CLAUDE_CONFIG_DIR/skills` |
| Antigravity CLI (AGY) | `~/.gemini/config/skills` |
| GitHub Copilot CLI | `~/.copilot/skills` |
| Mistral Vibe | `~/.vibe/skills` |
| Pi | `~/.pi/agent/skills` or `$PI_CODING_AGENT_DIR/skills` |

If names collide, inspect `python3 scripts/install.py --replace-links --dry-run`. Use `--replace-links` to switch existing symlinks after reviewing the old targets. The installer refuses to overwrite real files or folders. Reload skills or open a fresh session after installing.

To update, review upstream changes, run `git pull --ff-only` in this clone and rerun the installer for new names. To uninstall, remove only the client symlinks that point into this checkout.

### Before shipping

- **GitLab access.** Use your host's GitLab tools or authenticate [GitLab CLI](https://docs.gitlab.com/cli/) with `glab auth login` for the target host. Confirm the project and source branch, especially for forks.
- **Reviewer.** The shipping workflow requires a delegate that can actually run its review loop's model: GPT Astra by default, or Claude Opus or Mistral Flash when you ask for `opus-loop` or `mistral-loop`. It selects the newest available version unless you specify one. If unavailable, shipping stops and reports the missing reviewer.
- **Project rules.** Keep build limits, test commands and deployment permissions in project instructions. The agent checks the actual target and pipeline. A production rollout requires explicit authorization even if merging triggers it automatically.

## How the skills fit together

| Skill | Responsibility |
| --- | --- |
| [full-stop](skills/full-stop/SKILL.md) | Reuse the delivery workflow, keep automatic merging off and hand back the MR. |
| [full-send](skills/full-send/SKILL.md) | Implement, prove, review, file, monitor and request final integration. |
| [astra-loop](skills/astra-loop/SKILL.md) | One read-only GPT Astra reviewer per round. The owner verifies findings and applies scoped fixes. Three rounds by default, up to five in specified cases. |
| [opus-loop](skills/opus-loop/SKILL.md) | Standalone loop with one read-only Claude Opus reviewer per round. Ask for it in a shipping request and its approval replaces Astra's. |
| [mistral-loop](skills/mistral-loop/SKILL.md) | Standalone loop with one read-only Mistral Flash reviewer per round, such as Mistral 5 Flash. Ask for it in a shipping request and its approval replaces Astra's. |
| [file-mr](skills/file-mr/SKILL.md) | Reuse or create an MR with the problem, solution and verification evidence. |
| [babysit-mr](skills/babysit-mr/SKILL.md) | Check the current MR pipeline, feedback and target movement. Repair only within the requested scope. |
| [modernize](skills/modernize/SKILL.md) | Check whether an older PR or MR still fits, then rebase with a lease when authorized. Works on GitHub and GitLab. |
| [land](skills/land/SKILL.md) | Coordinate the order, recheck current commits and confirm each authorized merge. |
| [leaving-mr-comments](skills/leaving-mr-comments/SKILL.md) | Reply in the correct GitHub review thread or GitLab discussion with evidence when a comment is requested. |
| [catch-up](skills/catch-up/SKILL.md) | Check whether a GitHub PR or GitLab MR is still needed and summarize the next decision. Read-only unless asked to drop or continue. |
| [takeover](skills/takeover/SKILL.md) | Continue another contributor's work while preserving authorship and edits. |
| [council](skills/council/SKILL.md) | Request a separate multi-provider review or design discussion. |
| [delusional](skills/delusional/SKILL.md) | Generate 5 short, exaggerated one-line prompts that push past incremental fixes toward structural leaps (ask for more if you want). |
| [ambition](skills/ambition/SKILL.md) | Pursue an ambitious goal, question assumed limits and let evidence change the approach. |

### Bundled Anthropic skills

These skills come from Anthropic's Claude plugins. Each plugin has its own folder under `skills/`, and the installer links every skill inside it like the rest. Each skill folder carries its Apache 2.0 license.

| Plugin | Skills |
| --- | --- |
| [data](https://github.com/anthropics/knowledge-work-plugins/tree/main/data) 1.1.0 | [analyze](skills/data/analyze/SKILL.md), [build-dashboard](skills/data/build-dashboard/SKILL.md), [create-viz](skills/data/create-viz/SKILL.md), [data-context-extractor](skills/data/data-context-extractor/SKILL.md), [data-visualization](skills/data/data-visualization/SKILL.md), [explore-data](skills/data/explore-data/SKILL.md), [sql-queries](skills/data/sql-queries/SKILL.md), [statistical-analysis](skills/data/statistical-analysis/SKILL.md), [validate-data](skills/data/validate-data/SKILL.md), [write-query](skills/data/write-query/SKILL.md) |
| [mcp-server-dev](https://github.com/anthropics/claude-plugins-official/tree/main/plugins/mcp-server-dev) | [build-mcp-server](skills/mcp-server-dev/build-mcp-server/SKILL.md), [build-mcp-app](skills/mcp-server-dev/build-mcp-app/SKILL.md), [build-mcpb](skills/mcp-server-dev/build-mcpb/SKILL.md) |
| [frontend-design](https://github.com/anthropics/claude-plugins-official/tree/main/plugins/frontend-design) 1.1.1 | [frontend-design](skills/frontend-design/frontend-design/SKILL.md) |

The data skills use `~~category` placeholders, such as `~~data warehouse`, for whichever MCP server you connect. The plugin's preconfigured MCP servers are not included.

### Pursuing an ambitious idea

> Our ambitions are unlimited. Our claims are constrained by evidence.

Use `$delusional` to explore possibilities, then give `$ambition` one idea to pursue. You can also start directly with a goal.

**Writing a first song.** A beginner might finish a song in seconds with a generator and still feel they wrote none of it. If creative ownership matters, ask which parts they feel they shaped and what they would like to change. Their answers could point toward different kinds of help, from suggesting a first chord to making it easier to try out a melody.

**Updating a million-row report.** Suppose an incremental update looks fast because it leaves a cached subtotal unchanged. Move one row between two groups without changing its value. The grand total stays correct even if both subtotals are wrong.

Start with two rows. Calculate both expected subtotals by hand and check that the comparison catches a deliberately stale result. Then compare the incremental update with a full rebuild. A mismatch disproves correctness for that edit. A match still leaves the 100 ms target **unverified** until you measure the full workload through the visible update.

### Two MRs, one fast-forward target

Independent branches can develop in parallel. Once A lands, B may need a rebase. The coordinator compares the patch again, rechecks changed behavior with the selected review loop and waits for the new MR pipeline. If another contributor pushed to B, it stops to reconcile their work.

![Sequence showing two reviewed changes preparing in parallel and merging in order. After A merges, the owner updates B, rechecks the patch and verifies the new pipeline before merging.](docs/landing.svg)

### What counts as ready?

The owner checks the [current MR pipeline](https://docs.gitlab.com/cli/ci/get/), required approvals, blocking discussions, draft state, deployment scope and [GitLab merge status](https://docs.gitlab.com/api/merge_requests/#merge-status). A previous green SHA cannot clear a later push. Optional jobs such as manual nightlies can remain idle. See the [readiness checklist](skills/babysit-mr/references/gitlab.md).

T3 uses a single host watcher where supported. Outside T3, the bundled [read-only helper](skills/babysit-mr/scripts/mr_status.py) can check an MR from a GitLab target checkout.

```sh
# Set SKILLS to the absolute path of this clone. Run in the target project.
python3 "$SKILLS/skills/babysit-mr/scripts/mr_status.py" 42 --wait --timeout 900
```

The helper reports GitLab state. It never grants approval, posts comments or merges. A synthetic merged-results SHA needs separate verification.

## Development

Run the offline tests and regenerate both GitHub diagrams from the same [architecture data](docs/arch.json). The diagrams use repository-relative evidence and render on GitHub without a plugin.

```sh
python3 -m unittest discover -s tests -v
python3 scripts/render_docs.py
```

## Credits

Adapted from Theo Browne's [tstack](https://github.com/t3dotgg/tstack/tree/b4260d887cf22bd26617cdf86847138577d46414), with a GitLab workflow, Astra review and ordered merges. Includes [Delusional](https://github.com/christophacham/dellusional-skill). Distributed under the [MIT license](LICENSE), except the bundled Anthropic skills, which remain under the Apache License 2.0 in their folders. Changes to those skills: each data skill that links the plugin's `CONNECTORS.md` now has its own copy and links it from the skill folder.
