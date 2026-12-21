---
name: mistral-flash-loop
description: Use when the user says "mistral flash loop" or "mistral 5 flash loop", or explicitly asks to review a code change in a loop with Mistral Flash.
---

# Mistral Flash Loop

Use one Mistral Flash reviewer at a time. For review-only requests, return findings without making changes. Keep fixes scoped to the requested behavior and verify each finding before acting on it.

## Scope the review

- Check `git status --short` and include relevant untracked files. Exclude unrelated changes by path where possible. Ask the user if unrelated changes overlap and you cannot isolate the review.
- Fetch the relevant remote base. For a GitLab MR, read the actual source SHA and target branch with a GitLab-aware host tool or `glab mr view <iid> --output json` in the target project. Confirm that `HEAD` is the MR head or ahead only by changes in scope. Use the merge base with the fetched target. For a new branch with a specified target use that target. For local work, use the merge base with the remote default branch. With no remote, use the user-specified base, or `HEAD` for uncommitted changes only.
- Keep the base and scoped diff command fixed across rounds. State the intended behavior and scope. Pass project constraints, including build concurrency and resource limits, to each reviewer. Run the relevant checks, address failures caused by the change before review when edits are allowed, and record any missing checks or pre-existing failures.

## Select the Mistral Flash reviewer

Select the latest Mistral Flash advertised by the applicable route, such as Mistral 5 Flash, unless the user names a version.

- **Mistral Vibe with a native Flash subagent:** Use native delegation for a foreground review when the tool offers the selected model and the user has requested no additional settings or separate checkout. Follow the harness's wait and follow-up instructions.
- **T3 delegation:** For cross-provider reviews, background reviews, or reviews with requested settings or a separate checkout, use the Mistral Vibe provider. Ensure the reviewer can actually read the full diff, including uncommitted files. Call `orchestrator_capabilities` once before the first delegate and use the advertised model and options. Use a fresh `delegate_task` with `role: "review"` and a fresh `clientRequestId` each round. Use async mode for a background review, retain the `taskId` for cancellation, and follow the tool's `next` instruction.
- **Standalone harnesses:** Use a configured review agent only if it can run the requested Mistral Flash model.

If your harness cannot run the requested Mistral Flash model through the applicable route, report that blocker. Never substitute another model, such as Mistral Large or a Mistral-hosted GLM or DeepSeek, or your own review. Record the provider, model and reasoning effort when exposed. While a review is running, keep scoped files stable. A failed or timed-out run gives no verdict. Cancel the failed reviewer before retrying if it is still active.

Vibe routes may run tools without asking. After each round, confirm with `git status --short` and the scoped diff that the reviewer changed nothing. If it did, report the change and treat that round as having no verdict.

## First round

Send a self-contained brief. Ask for a full review of the scoped change and give the reviewer enough context to inspect the affected callers.

```text
Review only. Do not edit, commit, push, comment on the MR, or start subagents.
Repository and working directory: <absolute path>
Base: <SHA>
Intent and scope: <intended behavior and exclusions>
Checks: <results, including missing or pre-existing failures>
Inspect: <scoped git diff command and relevant untracked paths>

Read the surrounding code and affected callers. Flag concrete regressions,
behavior that misses the stated intent, and unnecessary code or guards.
blocker: the intended behavior fails.
should: a concrete in-scope bug callers can hit.
nit: style, a minor cost, or an out-of-scope concern.

VERDICT: APPROVE or CHANGES
M1 [blocker|should|nit] <file>:<line> <claim and evidence>. Fix: <suggestion>.
Use stable finding IDs and report usage if available.
```

## Address findings and recheck

Record each finding's ID, severity, outcome and any reported usage. Verify the claim and severity yourself. When edits are in scope, make the smallest fix for each accepted finding, with a focused test where existing checks would miss the regression. For a disputed or declined finding, record the reason and supporting code or check output. Rerun relevant checks and compare the scoped diff size with its starting size. If review fixes grow it meaningfully, stop and check with the user before continuing.

Use three rounds by default. Extend to five if the user requests it or an evidence-backed blocker or should finding remains open in security, permissions, authentication, data loss, or state and concurrency. Use a follow-up round while the budget allows if a blocker or should remains open, behavior changed, or the current behavior still needs a verdict. Send the original brief, ledger, current scoped diff and changes since the last review. Limit the recheck to changed code and open findings. Ask the reviewer to mark each rechecked ID resolved or still open with a reason.

## Stop and report

- Finish with agreement when Mistral Flash approves the current behavior, all blocker and should findings are closed, and your checks support the result. Stop early after a round that raises only nits if no earlier blocker or should finding remains open. Documentation, comment and formatting changes alone need no recheck.
- If a finding stays disputed after two replies or the budget ends, report the actual verdict, the remaining item, and the evidence on each side. Neither exhaustion nor a nits-only round grants approval. Return the reviewed commit or exact diff to the caller. Never merge as part of review.
- Keep publication with the owning workflow. Only push after agreement when the user requested publication. If authorized to update an MR, record `Reviewed with mistral-flash-loop: <N> rounds with <model>. Mistral Flash verdict: approved.` Add the thinking level only if verified.
- When the user asks for this loop in a shipping workflow such as full-send, full-stop or land, its approval is the review approval that workflow requires, in place of Astra.
- Report rounds, model, verdict, changes made, fixed and declined findings, scoped diff size before and after, check results, usage if available, and push status.
