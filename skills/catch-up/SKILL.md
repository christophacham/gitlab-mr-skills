---
name: catch-up
description: Catch up on a GitHub PR, GitLab MR, branch or agent thread. Check whether the work is still needed, reconcile it with current code and summarize what is left. Read-only unless the user asks to drop or continue it.
---

# Catch up

## Forge

Detect the forge from the PR or MR link the user gave, otherwise from the
branch's remote (`git remote get-url`). For a self-hosted host, check which
CLI is authenticated for it. Use that forge's terms in the briefing.

| | GitHub | GitLab |
| --- | --- | --- |
| Change | pull request (`#N`) | merge request (`!N`) |
| Tools | host pull request tools, else `gh` | host merge request tools, else `glab` |
| CI | checks on the head SHA | MR pipeline for the head SHA |
| Target | base branch | target branch |
| Feedback | reviews, review threads, comments | approvals, discussions, notes |

If neither host tools nor the CLI can reach the forge, label its state
unavailable. Never infer it from local refs alone.

## 1. Gather

Read the user's original goal and later corrections, prior decisions, the
branch and any open, merged or closed PR or MR. In T3 use the supplied
thread link or ID and the thread reader. Fetch the remote, then check the
current target, the change's head SHA, CI on that SHA, reviews, unresolved
threads and the local worktree. Label unavailable state and stale local
evidence.

## 2. Decide whether it is still needed

- Was the PR or MR already merged or closed?
- Does the problem still exist on the current target, or was it fixed,
  removed or made obsolete by newer architecture?
- Is a teammate further along, with a merged fix or a more advanced open
  change?
- Is it still worth the user's attention?

Then pick one verdict:

- **Done** when the behavior already landed. Identify the evidence.
- **Continue** when the work is still useful, or when dropping it is a
  borderline call. Name the next small action, including
  [modernize](../modernize/SKILL.md) if the branch is stale.
- **Drop** only on clear evidence that another change superseded it or the
  design no longer fits. Explain the overlap and the decision needed.

## 3. Brief

Keep it readable in 15 seconds. No commit logs or diff play-by-play.

- **What this is:** one sentence on the problem and why it matters now.
- **Where it's at:** PR or MR link, what is built, CI and review state on
  the current head, and whether the branch is stale.
- **What's left:** one to three bullets of real blockers or remaining work.
- **Next step:** one concrete action or decision, recommendation first.

Preserve links and contributor credit.

## 4. Act only on request

A catch-up alone never starts edits, rebases, pushes, comments, closure,
cleanup or thread settlement. Act only when the user asks, for example
"catch up and drop it" or "catch up and continue". Never merge, close or
rewrite a teammate's PR or MR.

**Drop**

1. Close only this thread's own PRs or MRs and the issues it opened, each
   with a one-line reason. If a teammate's open change supersedes it, leave
   the shared issue open for theirs to close.
2. In that case, leave one comment on the teammate's change with
   [leaving-mr-comments](../leaving-mr-comments/SKILL.md). Link the closed
   change and ask them to tell the user directly if theirs will not merge.
3. Stop processes and resources this task started (dev servers, watchers,
   tunnels, previews, temporary databases or branches) by recorded handle
   only: task ID, PID after checking its command line, or database or branch
   name. Never match by port, process name or pattern. Leave shared data and
   the user's uncommitted edits alone and list them. In T3 stop any watcher
   on the PR or MR.
4. If every close and comment succeeded, settle the thread in T3 as the last
   tool call and post a short receipt. On any failure, report the blocker
   and leave the thread unsettled.

**Continue**

Hand the branch to [modernize](../modernize/SKILL.md) for the rebase or
rework decision, then report in the briefing format. Leave the thread
unsettled.
