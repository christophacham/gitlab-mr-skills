---
name: file-mr
description: File a concise GitHub PR or GitLab MR. Use when the user asks to file, open, or create a PR or MR.
---

# File a PR or MR

Detect the forge from the link or `git remote get-url`. Prefer host PR/MR tools
when available; otherwise use authenticated `gh` on GitHub or `glab` on GitLab
in the verified target checkout. For forks select the correct source repository
as well. Read the project's PR/MR template and instructions.

1. Confirm the intended source and target, remote head and clean scope of the
   commit range. Inspect the merge-base diff. Preserve unrelated local work.
   Check what a push or PR/MR pipeline will run. Honor an inherited full-stop
   (no-merge) mode before any push.
2. Search open changes by source repository, source branch and target:
   - GitHub: `gh pr list --head "$source" --base "$target" --json number,url,headRefOid`
   - GitLab: `glab mr list --source-branch "$source" --target-branch "$target" --output json`
   Reuse the matching PR or MR and verify its identity. Resolve ambiguous
   matches. Push only the intended commits to the task branch. Never push to
   the target.
3. Lead with why the change matters. Describe the result, how to verify it,
   commands or observations, risks and missing coverage. Link relevant
   artifacts. Record the review loop, rounds, model and verdict only if
   observed. Respect the user's attribution preferences and preserve human
   authorship. Remove sensitive output and local file paths.
4. Create or update the change (add `--draft` for unfinished work):
   - GitHub: `gh pr create --base "$target" --head "$source" --title "$title" --body-file "$body_file"`
   - GitLab: `glab mr create --source-branch "$source" --target-branch "$target" --title "$title" --description-file "$body_file" --yes`
   For an existing PR or MR, preserve others' text and edit only the parts you
   own. On an uncertain result, look up the PR or MR before retrying creation.
5. Confirm the URL, head SHA and target on the forge. In T3, link the PR or MR
   immediately using its full URL if the host did not link it. Return its URL
   and status. Continue to [babysit-mr](../babysit-mr/SKILL.md) when requested
   or when the parent workflow needs CI.

Filing alone does not authorize merging or enabling auto-merge. Use
[leaving-mr-comments](../leaving-mr-comments/SKILL.md) only when a reply is
actually needed and authorized.
