---
name: babysit-mr
description: Monitor a GitHub PR or GitLab MR through review and CI. Use when the user asks to monitor, watch, or babysit a PR or MR.
---

# Watch a PR or MR

Detect the forge from the PR/MR URL or `git remote get-url`. Record the URL,
target repository and branch, head SHA, requested mode and owner. On GitLab,
read [GitLab readiness](references/gitlab.md); on GitHub, verify the head SHA,
checks, reviews, unresolved threads and mergeability via host tools or
`gh pr view` / `gh pr checks`. Handle existing failures and comments before
waiting. A request to watch alone leaves the checkout and forge unchanged. Only
repair or push when the task includes it.

## One owner, one watcher

- In T3, the owning thread uses `watch_pull_request` with the full PR or MR URL
  where supported. Link if necessary, follow the tool's next instruction and
  end the turn while waiting. Keep the watch across wakes. Never run another
  waiter alongside it. Children report to the owner. Unwatch before a question
  or handoff. On wake, reread the PR/MR, CI state and target.
- Outside T3, or where the host has no watcher, use
  `python3 <skill-dir>/scripts/mr_status.py <iid> --wait` (read-only) with
  authenticated `glab` on GitLab (omit `--wait` for one snapshot), or
  `gh pr view` / `gh pr checks` on GitHub. Use the host's event mechanism for
  discussion updates. After a timeout, report what is pending rather than
  starting an unbounded loop.
- Never wait for automated reviewers. Read actual human feedback and required
  approvals. Use [leaving-mr-comments](../leaving-mr-comments/SKILL.md) for
  authorized replies.

## Respond to changes

- Inspect failed checks or jobs on the current head SHA. Distinguish a
  regression from runner trouble. Avoid retrying side-effecting jobs. For a
  confirmed transient failure retry a safe job once if authorized, then report
  persistent failure. Never launch a manual deploy or optional nightly just to
  turn CI green.
- For authorized fixes, verify locally and run
  [astra-loop](../astra-loop/SKILL.md) on changed behavior before pushing.
  Invalidate the previous CI result. If the target moved, use
  [modernize](../modernize/SKILL.md) if rebasing is in scope. Recheck the new
  SHA and report competing edits.
- Stop on a terminal state, a blocker needing a decision or a ready PR/MR. Hand
  back the latest SHA, CI status, outstanding discussions and what changed. The
  owning workflow decides whether to merge. Watching never grants that power.
- Keep fixes within the change's goal. If they start to grow it meaningfully,
  stop and check with the user before continuing.
