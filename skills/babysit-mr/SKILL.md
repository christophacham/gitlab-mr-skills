---
name: babysit-mr
description: Monitor an existing GitLab merge request through CI, target movement and human feedback. Report readiness or fix problems within the requested scope.
---

# Watch a GitLab MR

Record the MR URL, target project and branch, source SHA, requested mode
and owner. Read [GitLab readiness](references/gitlab.md). Handle existing
failures and comments before waiting. A request to watch alone leaves the
checkout and GitLab unchanged. Only repair or push when the task includes it.

## One owner, one watcher

- In T3, the owning thread uses `watch_pull_request` with the GitLab MR URL
  where supported. Link if necessary, follow the tool's next instruction and
  end the turn while waiting. Keep the watch across wakes. Never run another
  waiter alongside it. Children report to the owner. Unwatch before a question
  or handoff. On wake, reread the MR, pipeline and target.
- Outside T3, or where the host has no GitLab watcher, use the bundled
  [read-only status helper](scripts/mr_status.py) in the target checkout.
  Run `python3 <skill-dir>/scripts/mr_status.py <iid> --wait` with authenticated
  `glab`. Omit `--wait` for one snapshot. It checks GitLab state only.
  Use the host's event mechanism for discussion updates. After a timeout,
  report what is pending rather than starting an unbounded loop.
- Never wait for automated reviewers. Read actual human feedback and
  required approvals. Use [leaving-mr-comments](../leaving-mr-comments/SKILL.md)
  for authorized replies.

## Respond to changes

- Inspect failed jobs on the current MR pipeline. Distinguish a regression
  from runner trouble. Avoid retrying side-effecting jobs. For a confirmed
  transient failure retry a safe job once if authorized, then report persistent
  failure. Never launch a manual deploy or optional nightly just to turn CI green.
- For authorized fixes, verify locally and run the selected review loop on
  changed behavior before pushing: [astra-loop](../astra-loop/SKILL.md) by
  default, or [opus-loop](../opus-loop/SKILL.md) or
  [mistral-flash-loop](../mistral-flash-loop/SKILL.md) when the user asks
  for that loop. Invalidate the previous pipeline result.
  If the target moved, use [modernize](../modernize/SKILL.md) if rebasing
  is in scope. Recheck the new SHA and report competing edits.
- Stop on a terminal state, a blocker needing a decision or a ready MR.
  Hand back the latest SHA, pipeline, outstanding discussions and what changed.
  The owning workflow decides whether to merge. Watching never grants that power.
- Keep fixes within the MR's goal. If they start to grow the MR meaningfully,
  stop and check with the user before continuing.
