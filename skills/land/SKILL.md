---
name: land
description: Coordinate one or more GitLab MRs for integration. Plan the order on request and merge only the explicitly authorized MRs after review-loop approval and CI.
---

# Land GitLab changes

## Establish ownership

List the exact authorized MRs, target project and branch, source heads,
dependencies, review evidence and mode. A request for advice or an order
is read-only. Do not infer permission to merge neighboring MRs. A full-stop
handoff always leaves the MR open. Check for release and production effects
before scheduling or merging anything.

Use one coordinator per target branch. Agree on ownership with existing
threads and use a single checkout per task. Inspect open MRs, existing
auto-merges and merge trains. Never cancel another owner's work.
If coordination is uncertain or an existing queue may race your action,
report the overlap and resolve it first.

## Choose an order

- Honor the requested order. If it conflicts with a dependency or the first
  item is blocked, pause that sequence and report why.
- Keep implementation and independent reviews parallel. Order dependencies
  before dependents, then prefer ready low-conflict MRs. Explain the order
  and identify cycles or semantic conflicts for a decision.
- Serialize the final integration for a shared target. Respect a required
  GitLab merge train. Avoid lining up multiple stale rebases. If the next
  MR is blocked and the user left ordering open, consider only independently
  authorized work that can land
  without it. Re-evaluate the order after the target moves.

## One MR at a time

1. Fetch the target and source again. Compare the fetched source with the
   recorded MR SHA and verify the intended target. Stop on unexpected edits.
   For a stale branch use [modernize](../modernize/SKILL.md) when authorized.
   Compare the patch before and after. Recheck affected behavior and confirm
   the new pipeline. Preserve the previous review only for a demonstrably
   equivalent change with unchanged assumptions.
2. Require approval covering current behavior from the selected review loop:
   [astra-loop](../astra-loop/SKILL.md) by default, or
   [opus-loop](../opus-loop/SKILL.md) or
   [mistral-flash-loop](../mistral-flash-loop/SKILL.md) when the user asks
   for that loop. Obtain it now if missing or invalidated. Ask the same loop
   for a focused recheck after conflict fixes or material changes. Never infer
   approval from exhausted rounds, successful CI or an MR description alone.
3. Use [babysit-mr](../babysit-mr/SKILL.md) and its
   [readiness checks](../babysit-mr/references/gitlab.md).
   Keep any existing host watch with the owner. Confirm GitLab still reports
   the reviewed head, a successful matching pipeline, all required decisions,
   no draft or conflicts, and a current target. Stop if any check is unclear.
4. Only with explicit merge authority and verified deployment scope, use a
   GitLab-aware merge tool with the expected source SHA. The CLI equivalent
   in the target checkout for immediate merge is
   `glab mr merge "$iid" --sha "$reviewed_sha" --auto-merge=false --yes`.
   Use project merge and squash rules. Never bypass branch protection.
   Use a required train only when authorized, then track the actual outcome.
5. On a head mismatch, rejection or uncertain network result, read current
   state before doing anything else. Never retry a merge blindly. Stop on
   competing edits, repeated target churn or lost ownership. If merged,
   verify the GitLab state and resulting target commit, accounting for squash
   or fast-forward. Report the target pipeline separately. Pause the queue
   for a failed target check or unexpected deployment. Refresh the target
   before starting the next MR.

Return a short list of merged, pending and blocked MRs with URLs, SHAs,
pipeline evidence and the next decision. Never represent queued as merged.
