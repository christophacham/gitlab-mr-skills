---
name: astra-loop
description: Use when the user says "astra loop".
---

# astra-loop

Have a second model review your code in a loop before (or after) opening a
GitHub PR or GitLab MR.

Fix the underlying cause cleanly and remove dead code your fix replaces; push
back on scope creep, speculative helpers, and low-value tests. If the change
starts to grow meaningfully from review rounds, stop immediately and check with
the user.

## Reviewer

Use OpenAI's latest GPT Astra model by default, or the reviewer model the user
asks for. In T3 Code, check `orchestrator_capabilities` and delegate via
`delegate_task` with `role: "review"` on any enabled provider that offers that
model (preferring Codex for Astra, Pi or Vibe for Mistral, and an enabled
provider such as Copilot for Opus); outside T3, use a native subagent. It must
be a separate session, never your own, one reviewer at a time, and must not
start subagents. If no enabled route can run the requested model, report the
blocker instead of substituting another model. If the reviewer runs on Mistral
Vibe, confirm `git status --short` is unchanged after each round; if it edited
files, report it and treat that round as having no verdict.

## Budget

- Up to 3 rounds (up to 5 for security, auth, permissions, data loss, or
  concurrency, or if the user asks).
- Stop early if a round only has nits, or if your edits are only docs,
  comments, formatting, or deleting redundant tests.

## 1. Scope

Check `git status --short` and keep unrelated changes out of scope (stop and
ask if they overlap). Find the base commit (`git merge-base HEAD
origin/<target-branch>` after `git fetch origin`, taking a PR/MR target from
host tools, `gh pr view <num> --json baseRefName` on GitHub, or
`glab mr view <iid> --output json` on GitLab, or `HEAD` for uncommitted work
only). Run the relevant checks before sending for review.

## 2. Review brief

Send this brief in round 1:

```
Review only. Do not edit, commit, push, comment on PRs/MRs, or start subagents.
Repo: <abs path>
Base: <sha> (diff with `git diff <base> [-- <paths>]`, plus untracked files in `git status --short`)
Intent: <1-2 sentences>
Out of scope: <scope>
Checks: <results; note missing or pre-failing>

Read surrounding code. Find real bugs, broken callers, or mismatches with intent.
Skip style unless it hides a bug. Favor root-cause fixes that simplify or delete code over band-aids or extra layers.
Flag unneeded code, guards, or low-value tests (say whether to delete, trim, or fold).
Do not ask for tests on rare edge cases, UI polish, or nits. Only ask for a test if you name the realistic regression and why existing checks miss it.

Severity: blocker (intent is broken), should (real bug callers will hit), nit (everything else).
Reply format:
VERDICT: APPROVE or CHANGES
A1 [blocker|should|nit] <file>:<line> <issue>. Fix: <suggestion>
```

## 3. Handle findings

Verify each finding and its severity yourself. Rare edge cases, other paths,
or bare "add a test" asks are nits no matter how they are labeled.

- **Agree:** Fix the underlying cause cleanly (prefer deleting or narrowing
  code over adding helpers, caches, or options), clean up what it replaces, and
  prove it works. Keep a permanent test only if it clears the repo's testing
  bar.
- **Disagree:** Reply with concrete evidence (`file:line`, test, or output).
- **Nit or out of scope:** Decline in one line and note it as a follow-up.

Re-run checks and `git diff --shortstat <base>`. If the change grew
meaningfully from review rounds, stop immediately and check with the user
before doing more.

## 4. Follow-up rounds

Run another round only if a blocker or `should` is still open, or if behavior
code changed after the last review.

Send a fresh review task (or follow up the saved subagent) with the original
brief, what you fixed or disputed (with evidence), and the diff since the last
round. Ask the reviewer to check only open findings and changed code, and mark
each old ID as `resolved` or `still open: <reason>`.

## 5. Finish

- **Approved:** No open blockers or `should` items on the current diff.
- **Stuck or out of rounds:** Summarize both sides in 2-3 lines each and let
  the user decide. Hitting the round limit is not approval.

Do not push during the loop. Push after approval only if asked. When pushing to
a PR or MR, add to its description above the model blurb, if any:

`Reviewed with astra-loop: <N> rounds with <model display name>. Verdict: approved.`

Summarize: rounds, model used, diff size before/after, what changed, declined
findings, and whether you pushed.
