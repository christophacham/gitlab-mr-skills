---
name: leaving-mr-comments
description: Write or reply to GitHub PR comments and review threads, or GitLab MR notes and discussions, when the user asks for a comment or an authorized workflow calls for one.
---

# PR and MR comments

- Detect the forge from the link or the branch's remote. On GitHub use the
  host's pull request tools or `gh`. On GitLab use the host's merge request
  tools or `glab`.
- Read the latest discussion and diff. Confirm the target repository or
  project, the PR or MR and the thread. For a draft request, return text in
  chat. Only post with permission.
- Lead with the outcome, then give the file, commit, test or reproduction
  supporting it. Explain a disagreement concretely. Follow project attribution
  rules and identify an agent speaking on a person's behalf unless they
  explicitly supplied the exact text. Omit private details and raw logs.
- Reply in the existing thread when answering a reviewer: the review comment
  thread on GitHub, the discussion on GitLab. Use a top-level comment or note
  only for a new topic. Prefer updating the description for verification
  evidence. Avoid duplicate comments on retries.
- Write `@name` only for a real account you mean to notify. Put roles,
  placeholders and code in backticks.
- Preview the Markdown and verify the returned comment after posting. Resolve
  a thread only when authorized and its concern is addressed. Preserve human
  decisions. A quiet PR or MR needs no status comments.
