# GitLab MR Skills

Agent skills for taking a change from a local worktree through a **review loop** and **CI**, with [astra-loop](skills/astra-loop/SKILL.md) using GPT Astra by default (or another reviewer model when requested). Choose who merges the result. The workflow runs without a review bot.

> **Full stop** (handoff mode inside `full-send`) prepares an open MR for you to merge. **Full send** also merges the verified commit when authorized and checks the target afterward.

![A worktree change goes through a review loop, MR filing and GitLab CI. Failures go back for review, stale branches get rebased and final checks lead to either handoff or merge.](docs/workflow.svg)

## Try it

Give the agent a concrete task and a finish line.

| Ask your agent | Where it stops |
| --- | --- |
| “Run Astra Loop on the export fix.” | A local review verdict with evidence and any unresolved issues. |
| “Fix the empty CSV export. Full stop.” | An open, verified MR with auto-merge off, or a specific blocker. |
| “Fix the empty CSV export. Full send.” | A confirmed merge and target pipeline status, or a specific blocker. |
| “Watch !42 and tell me what fails.” | A status report. Monitoring alone leaves the branch untouched. |
| “Land !42 and !47 in that order.” | Each authorized MR is checked against the updated target before merging. |

These are instructions for a coding agent. Installing them starts no daemon, creates no webhooks and changes no GitLab settings.

## Install

Use Git, Python 3.9+ and a system that supports symbolic links or Windows junctions. Clone to a permanent location. Preview the links first.

```sh
git clone https://github.com/christophacham/gitlab-mr-skills.git
cd gitlab-mr-skills
python3 scripts/install.py --dry-run
python3 scripts/install.py
```

By default, the installer links skills only into clients whose config directory already exists on the machine, and prunes stale links pointing to skills removed from this checkout. Pass `--client` to target specific clients (creating missing directories when requested), such as `python3 scripts/install.py --client codex --client pi`.

| Client | Default directory |
| --- | --- |
| Codex | `~/.codex/skills` or `$CODEX_HOME/skills` |
| Claude Code | `~/.claude/skills` or `$CLAUDE_CONFIG_DIR/skills` |
| Antigravity CLI (AGY) | `~/.gemini/config/skills` |
| GitHub Copilot CLI | `~/.copilot/skills` |
| Mistral Vibe | `~/.vibe/skills` |
| Pi | `~/.pi/agent/skills` or `$PI_CODING_AGENT_DIR/skills` |

If names collide, inspect `python3 scripts/install.py --replace-links --dry-run`. Use `--replace-links` to switch existing symlinks after reviewing the old targets. The installer refuses to overwrite real files or folders. Reload skills or open a fresh session after installing.

To update, review upstream changes, run `git pull --ff-only` in this clone and rerun `python3 scripts/install.py` to link new skills and prune removed ones. To uninstall, remove only the client symlinks that point into this checkout.

### Before shipping

- **Forge access.** Use your host's PR/MR tools or authenticate [GitHub CLI](https://cli.github.com/) (`gh auth login`) or [GitLab CLI](https://docs.gitlab.com/cli/) (`glab auth login`) for the target host. Confirm the repository and source branch, especially for forks.
- **Reviewer.** The shipping workflow requires a delegate that can run `astra-loop`'s model (GPT Astra by default, or another model you ask for) on any enabled provider. If no enabled route can run it, shipping stops and reports the missing reviewer.
- **Project rules.** Keep build limits, test commands and deployment permissions in project instructions. The agent checks the actual target and pipeline. A production rollout requires explicit authorization even if merging triggers it automatically.

## How the skills fit together

| Skill | Responsibility |
| --- | --- |
| [full-send](skills/full-send/SKILL.md) | Implement, prove, review, file, monitor and merge on GitHub or GitLab (or hand back unmerged in `full stop` mode). |
| [astra-loop](skills/astra-loop/SKILL.md) | One read-only reviewer per round (GPT Astra by default, any enabled provider). Fix root causes cleanly, dispute bad findings with evidence, up to 3–5 rounds. |
| [file-mr](skills/file-mr/SKILL.md) | Reuse or create a GitHub PR or GitLab MR with the problem, solution and verification evidence. |
| [babysit-mr](skills/babysit-mr/SKILL.md) | Check current PR/MR CI, feedback and target movement on GitHub or GitLab. Repair only within the requested scope. |
| [modernize](skills/modernize/SKILL.md) | Check whether an older PR or MR still fits, then rebase with a lease when authorized. Works on GitHub and GitLab. |
| [land](skills/land/SKILL.md) | Coordinate the order, recheck current commits and confirm each authorized merge on GitHub or GitLab. |
| [leaving-mr-comments](skills/leaving-mr-comments/SKILL.md) | Reply in the correct GitHub review thread or GitLab discussion with evidence when a comment is requested. |
| [catch-up](skills/catch-up/SKILL.md) | Check whether a GitHub PR or GitLab MR is still needed, summarize the next decision, or take over existing work while preserving authorship. Read-only unless asked to drop, continue or take over. |
| [council](skills/council/SKILL.md) | Request a separate multi-provider review or design discussion. |
| [delusional](skills/delusional/SKILL.md) | Generate 5 short, exaggerated one-line prompts that push past incremental fixes toward structural leaps (ask for more if you want). |

### Bundled Anthropic skill

| Plugin | Skill |
| --- | --- |
| [frontend-design](https://github.com/anthropics/claude-plugins-official/tree/main/plugins/frontend-design) 1.1.1 | [frontend-design](skills/frontend-design/frontend-design/SKILL.md) |

### Two MRs, one fast-forward target

Independent branches can develop in parallel. Once A lands, B may need a rebase. The coordinator compares the patch again, rechecks changed behavior with the review loop and waits for the new MR pipeline. If another contributor pushed to B, it stops to reconcile their work.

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

Adapted from Theo Browne's [tstack](https://github.com/t3dotgg/tstack/tree/b4260d887cf22bd26617cdf86847138577d46414), with a GitLab workflow, Astra review and ordered merges. Includes [Delusional](https://github.com/christophacham/dellusional-skill). Distributed under the [MIT license](LICENSE), except the bundled Anthropic `frontend-design` skill, which remains under the Apache License 2.0 in its folder.
