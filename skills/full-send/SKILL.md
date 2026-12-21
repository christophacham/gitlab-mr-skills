---
name: full-send
description: Take an explicitly requested “full send” through implementation, review-loop approval, GitLab CI and a verified merge. Also supplies the shared workflow for full-stop.
---

# Full Send

Use this mode only when the user asks for it or explicitly requests end-to-end
delivery through merge. An explanation of the skill never starts it. When
called by [full-stop](../full-stop/SKILL.md), its no-merge rule governs every
step, including helpers, delegates and resumed work.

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
   [modernize](../modernize/SKILL.md) where needed. Run the selected review
   loop on the scoped change: [astra-loop](../astra-loop/SKILL.md) by
   default, or [opus-loop](../opus-loop/SKILL.md) or
   [mistral-flash-loop](../mistral-flash-loop/SKILL.md) when the user asks
   for that loop. Use the same loop for every later review and recheck.
   Require its explicit approval covering current behavior and no open
   blockers or concrete in-scope bugs. If its reviewer is unavailable or
   disagrees, report the blocker. Never substitute another loop, Council,
   a CI job or your own review.
3. **Publish.** Commit only the reviewed changes. Compare the commit to the
   reviewed diff. Use [file-mr](../file-mr/SKILL.md) to push and open or update
   one MR, with evidence and the actual review verdict. Link it to the owner.
4. **Watch.** Use [babysit-mr](../babysit-mr/SKILL.md). Check real failures,
   address in-scope problems and verify fixes locally. For behavior changes,
   run a focused recheck with the selected loop before publishing the fix. Recheck the new
   pipeline after every push. Never wait for a review bot.
5. **Finish.** In full-stop mode hand back the unmerged MR. For full send,
   use [land](../land/SKILL.md) for the final checks and merge, including when
   there is only one MR. Coordinate the order if other authorized MRs share
   the target. Never bypass a failed gate or use auto-merge to hide a blocker.

## Report the actual outcome

Give the MR URL, reviewed SHA, pipeline result, verification, review loop
and verdict, and any remaining risks. For a merge, verify the resulting target commit
and report the target pipeline separately. If blocked, retain the work,
identify the next decision and state whether the MR is open or draft.
A queued merge or a green branch build alone does not establish completion.
