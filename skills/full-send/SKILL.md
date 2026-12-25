---
name: full-send
description: Trigger this if the user says 'full send', or 'full stop' for a no-merge handoff.
---

# Full Send

Use this mode only when the user asks for it or explicitly requests end-to-end
delivery through merge. An explanation of the skill never starts it.

## Handoff mode (`full stop`)

When the user asks for `full stop` (an explicit request to prepare and hand off
an MR — treat an ordinary request to stop work as a stop even if it ends with
"full stop"), run the same delivery steps through implementation, verification,
loop review, filing and monitoring only. Keep automatic merging off: disable
existing auto-merge and remove the MR from a merge train if permitted (or stop
and warn if ownership or permissions are unclear), put an open MR you own in
Draft while resolving a user dispute, carry the no-merge rule across every
wake, retry and delegate, stop watching before handoff, and return **ready for
you to merge**, **awaiting human approval**, or **blocked**. A later merge
requires a clear new instruction.

## Start with the destination

- Record the goal, target project and branch, source branch, existing MR,
  worktree, mode and deployment consequences. Confirm the repo uses GitLab.
  Read the project instructions, CI rules and merge method. Resolve ambiguity
  about the target or production impact before making a consequential change.
- Keep one owner per MR. Isolate unrelated changes, branch off the intended
  base if needed and use a dedicated worktree for concurrent work. Do not
  overwrite another agent's work. Carry build limits into every delegation.
- Full send covers the requested change, tests, pushing its branch, filing
  the MR and merging it when ready. Respect host and project protections.
  Require explicit authorization for a production rollout, destructive data
  changes or unrelated work. If merging itself deploys to production, confirm
  that scope before enabling any path to merge.

## Deliver the change

1. **Implement and prove.** Reproduce the problem where practical. Make the
   smallest complete change. Run focused checks and relevant project gates.
   Inspect UI behavior in the app, compare benchmarks on the same inputs or
   run an end-to-end scenario as appropriate. Record what passed, what was
   already failing and what could not be checked. Stop if proof is inadequate.
2. **Review.** Fetch the latest target. Reconcile a stale branch with
   [modernize](../modernize/SKILL.md) where needed. Run
   [astra-loop](../astra-loop/SKILL.md) on the scoped change (using the
   reviewer model the user asked for, or GPT Astra by default) and use that
   same reviewer for every later review and recheck. Require its explicit
   approval covering current behavior and no open blockers or concrete
   in-scope bugs. If its reviewer is unavailable or disagrees, report the
   blocker. Never substitute another reviewer, Council, a CI job or your own
   review.
3. **Publish.** Commit only the reviewed changes. Compare the commit to the
   reviewed diff. Use [file-mr](../file-mr/SKILL.md) to push and open or update
   one MR, with evidence and the actual review verdict. Link it to the owner.
4. **Watch.** Use [babysit-mr](../babysit-mr/SKILL.md). Check real failures,
   address in-scope problems and verify fixes locally. For behavior changes,
   run a focused recheck with [astra-loop](../astra-loop/SKILL.md) before
   publishing the fix. Recheck the new pipeline after every push. Never wait
   for a review bot.
5. **Finish.** In handoff (`full stop`) mode, run the
   [readiness checks](../babysit-mr/references/gitlab.md), stop watching, and
   hand back the unmerged MR with automatic merging off. For full send, use
   [land](../land/SKILL.md) for the final checks and merge, including when
   there is only one MR. Coordinate the order if other authorized MRs share
   the target. Never bypass a failed gate or use auto-merge to hide a blocker.

## Report the actual outcome

Give the MR URL, reviewed SHA, pipeline result, verification, review loop
and verdict, and any remaining risks. For a merge, verify the resulting target commit
and report the target pipeline separately. If blocked, retain the work,
identify the next decision and state whether the MR is open or draft.
A queued merge or a green branch build alone does not establish completion.
