---
name: modernize
description: Reassess a stale GitHub PR, GitLab MR or branch against its current target and rebase when the user requests an update.
---

# Modernize a stale change

Detect the forge from the PR or MR link or the branch's remote. On GitHub
use the host's pull request tools or `gh`. On GitLab use the host's merge
request tools or `glab`.

Read the PR or MR and its discussions, original goal, target, changed files
and both fetched heads. Record the source SHA and old merge base. Compare
target changes since that base, including callers, contracts and alternative
implementations. Keep advice-only requests read-only.

Choose a disposition before rewriting history.

- **Rebase** when the same change still solves the problem.
- **Rework** when the goal holds but the implementation no longer fits.
  Describe the smallest rewrite. Proceed only within the requested scope.
- **Retire** when the target already solves the problem. Show evidence and
  leave closure to the user unless separately authorized.

For an authorized rebase, isolate unrelated work. Use the correct source
remote, especially for forks: the PR's head repository on GitHub or the
MR's source project on GitLab. Keep existing user commits. Capture the
original head and fetch the target immediately before rebasing. Resolve
conflicts by intent. Abort your own rebase if the right behavior is unclear.
Compare the old and new patch series with `git range-diff`. Inspect the new
diff and run focused checks. For a shipping workflow, get a focused recheck
from its selected review loop, such as [astra-loop](../astra-loop/SKILL.md),
on meaningful conflict fixes or changed assumptions before pushing.

Only publish when the task includes updating the remote. Check full-stop
constraints first if applicable. For a rewritten branch, bind the lease to
the observed remote SHA, for example
`git push --force-with-lease="refs/heads/$branch:$old_sha" "$remote" "HEAD:refs/heads/$branch"`.
A rejected lease means someone else changed the branch. Stop and inspect.
Verify the PR or MR's new head, treat earlier CI results as void until checks
or the pipeline run on that head, and return control to its owner. Never
merge or retarget as a side effect of rebasing.
