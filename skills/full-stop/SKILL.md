---
name: full-stop
description: Prepare a GitLab merge request for the user to merge when asked for “full stop” or a merge-ready handoff. Never merge in this mode.
---

# Full Stop

Use for an explicit request to prepare and hand off an MR. Treat an ordinary
request to stop work as a stop, even if it ends with “full stop”.

1. Set **handoff** mode. Before work on an existing MR, verify the target,
   auto-merge and merge train state. An explicit full-stop request on this
   task's own MR includes keeping it unmerged. Disable its existing auto-merge
   and remove it from the train if necessary and permitted. Confirm and report
   the result. If ownership is unclear, permissions are missing or someone
   else controls the queue, stop immediately and warn about the merge risk.
2. Follow the shared [full-send workflow](../full-send/SKILL.md) through
   implementation, verification, Astra review, filing and monitoring only.
   Repeat the no-merge check before each push and at handoff. Carry this
   mode on every wake, retry and delegation.
3. Never merge, call a merge command, enqueue, enable automatic merging,
   push to the target or ask another agent to do so. A later change of
   mode needs a clear new instruction from the user.
4. If the user disputes the implementation on an open MR you own, put it
   in Draft while revising. Keep it there while questions remain. Return
   it to ready only after the concern is resolved and verified. Preserve
   a draft the user deliberately requested.

Use the [readiness checks](../babysit-mr/references/gitlab.md) on the
latest commit. Stop watching before handing control back. State **ready for
you to merge**, **awaiting human approval** or **blocked** and give the
MR URL, SHA, evidence, Astra verdict, CI and next action. Confirm the MR
is open with automatic merging off. Report an external merge accurately.
