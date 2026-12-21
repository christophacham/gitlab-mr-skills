---
name: council
description: Convene a council for an explicitly requested multi-model review or design discussion.
---

# Council

For advice or a read-only audit, leave the checkout and GitLab untouched.
For implementation work, fix known issues in scope and run relevant checks
before review. Include project constraints and resource limits in each brief.

Bring in three delegates to help with the user's request, usually for review
or feedback. Use one strong model from each of three different providers, at
high reasoning effort. If the user's instructions name council members, use
those. Otherwise pick the latest flagship model from each provider, for
example Claude Opus, GPT Astra, and Gemini Pro.

In T3 Code, use `orchestrator_capabilities` to resolve the models, then
`delegate_task` to start one delegate per model in parallel. Elsewhere, use
the harness's subagent tools. If the requested lineup or a default provider
is unavailable, report it instead of substituting.

Give each delegate the request and relevant context. For review or feedback,
keep their work read-only. Collect their responses and summarize the useful
findings, disagreements, and recommended next steps.

Do not wait idle. When a result arrives, check its findings against the code
at once and decide what to fix while the other delegates run. Do not edit
files while a delegate still reviews the same checkout. If the user's
instructions mark a delegate as non-blocking, do not wait for it; treat a
late result as feedback and do not record its score.

For a code review, ask each delegate for a score out of 10.
Tell code-review delegates not to deduct points for missing permanent tests on
narrow fixes, UI polish, or exotic edges when the author provides verification
proof, and to flag low-value or redundant new tests in the diff.
Count each full review pass as one round.
A fresh review after fixes starts a new round.

When authorized to update a GitLab MR, include results in its description.
For example, a two-round review might look like this.

```markdown
## Council review

Rounds: 2

| Delegate | Round 1 | Round 2 |
| --- | --- | --- |
| Claude Opus | 7/10 | 9/10 |
| GPT Astra | 8/10 | 10/10 |
| Gemini Pro | 7/10 | 9/10 |
```

If a delegate gives no score, write `no score`. Do not invent one.
Preserve existing text. Otherwise report the results only in the reply.

When fixes are in scope, verify accepted findings, make the smallest fixes
and request a fresh review of changed behavior. Stop on agreement, at the
requested round limit, or when further rounds repeat a dispute without new
evidence. Report unresolved findings. Council is independent of the specific
Astra verdict required for shipping.

Do not let repeated reviews result in scope creep. It is your job to fight to
keep scope limited. Never add tests or extract helpers solely to satisfy
optional nits or chase a higher score once real bugs are fixed. If review
fixes grow the change meaningfully, stop and check with the user.
