---
name: land
description: Trigger this if the user says 'land'.
---

# Land GitHub and GitLab changes

Detect the forge from the PR/MR links or `git remote get-url`. Prefer host
PR/MR tools when available; otherwise use authenticated `gh` on GitHub or
`glab` on GitLab.

## Establish ownership

List the exact authorized PRs or MRs, target repository and branch, source
heads, dependencies, review evidence and mode. A request for advice or an order
is read-only. Do not infer permission to merge neighboring changes. A full-stop
handoff always leaves the PR or MR open. Check for release and production
effects before scheduling or merging anything.

Use one coordinator per target branch. Agree on ownership with existing
threads and use a single checkout per task. Inspect open changes, existing
auto-merges and merge queues or trains. Never cancel another owner's work. If
coordination is uncertain or an existing queue may race your action, report the
overlap and resolve it first.

## Choose an order

- Honor the requested order. If it conflicts with a dependency or the first
  item is blocked, pause that sequence and report why.
- Keep implementation and independent reviews parallel. Order dependencies
  before dependents, then prefer ready low-conflict changes. Explain the order
  and identify cycles or semantic conflicts for a decision.
- Serialize the final integration for a shared target. Respect a required merge
  queue or GitLab merge train. Avoid lining up multiple stale rebases. If the
  next change is blocked and the user left ordering open, consider only
  independently authorized work that can land without it. Re-evaluate the order
  after the target moves.

## One change at a time

1. Fetch the target and source again. Compare the fetched source with the
   recorded PR/MR head SHA and verify the intended target. Stop on unexpected
   edits. For a stale branch use [modernize](../modernize/SKILL.md) when
   authorized. Compare the patch before and after. Recheck affected behavior
   and confirm the new CI run. Preserve the previous review only for a
   demonstrably equivalent change with unchanged assumptions.
2. Require approval covering current behavior from
   [astra-loop](../astra-loop/SKILL.md) (using the requested reviewer model,
   or GPT Astra by default). Obtain it now if missing or invalidated. Ask for
   a focused recheck after conflict fixes or material changes. Never infer
   approval from exhausted rounds, successful CI or a PR/MR description alone.
3. Use [babysit-mr](../babysit-mr/SKILL.md) (and
   [GitLab readiness](../babysit-mr/references/gitlab.md) on GitLab). Keep any
   existing host watch with the owner. Confirm the forge still reports the
   reviewed head, passing checks or pipeline on that SHA, all required
   approvals, no draft, unresolved blocking threads or conflicts, and a current
   target. Stop if any check is unclear.
4. Only with explicit merge authority and verified deployment scope, merge with
   the expected head SHA using a host merge tool or the CLI equivalent in the
   target checkout:
   - GitHub: `gh pr merge "$num" --match-head-commit "$reviewed_sha"` (with the
     project's merge, squash or rebase flag)
   - GitLab: `glab mr merge "$iid" --sha "$reviewed_sha" --auto-merge=false --yes`
   Use project merge and squash rules. Never bypass branch protection. Use a
   required merge queue or train only when authorized, then track the actual
   outcome.
5. On a head mismatch, rejection or uncertain network result, read current
   state before doing anything else. Never retry a merge blindly. Stop on
   competing edits, repeated target churn or lost ownership. If merged, verify
   the forge state and resulting target commit, accounting for squash or
   fast-forward. Report target CI separately. Pause the queue for a failed
   target check or unexpected deployment. Refresh the target before starting
   the next change.

Return a short list of merged, pending and blocked PRs or MRs with URLs, SHAs,
CI evidence and the next decision. Never represent queued as merged.
