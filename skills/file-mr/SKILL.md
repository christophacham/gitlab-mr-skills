---
name: file-mr
description: File or update a GitLab merge request for a requested branch, including verification and existing review evidence.
---

# File a GitLab MR

Use a GitLab-aware host tool when available. For CLI examples below, run
authenticated `glab` in the verified target project. For forks select the
correct source project as well. Read the project's MR template and instructions.

1. Confirm the intended source and target, remote head and clean scope of the
   commit range. Inspect the merge-base diff. Preserve unrelated local work.
   Check what a push or MR pipeline will run. Honor an inherited full-stop
   mode before any push.
2. Search open MRs by source project, source branch and target. For example,
   `glab mr list --source-branch "$source" --target-branch "$target" --output json`.
   Reuse the matching MR and verify its identity. Resolve ambiguous matches.
   Push only the intended commits to the task branch. Never push to the target.
3. Lead with why the change matters. Describe the result, how to verify it,
   commands or observations, risks and missing coverage. Link relevant
   artifacts. Record the review loop, rounds, model and verdict only if observed.
   Respect the user's attribution preferences and preserve human authorship.
   Remove sensitive output and local file paths.
4. For a new MR use `glab mr create --source-branch "$source" --target-branch "$target" --title "$title" --description-file "$body_file" --yes`.
   Add `--draft` for unfinished work. For an existing MR, preserve others'
   text and edit only the parts you own. On an uncertain result, look up
   the MR before retrying creation.
5. Confirm the URL, source SHA and target in GitLab. In T3, link the MR
   immediately using its full URL if the host did not link it. Return its
   URL and status. Continue to [babysit-mr](../babysit-mr/SKILL.md) when
   requested or when the parent workflow needs CI.

Filing alone does not authorize merging or enabling auto-merge. Use
[leaving-mr-comments](../leaving-mr-comments/SKILL.md) only when a reply
is actually needed and authorized.
