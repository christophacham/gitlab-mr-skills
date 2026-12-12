---
name: ambition
description: Turn an ambitious goal into a falsifiable claim and the smallest experiment that could change the plan. Use when asked to pursue a breakthrough, challenge a presumed limit or apply the ambition skill to an idea.
---

# Ambition

> Our ambitions are unlimited. Our claims are constrained by evidence.
> Our experiments are as small as possible. Our willingness to reconsider is absolute.

Start with the user's goal and the evidence already available. For advice,
design the experiment and stop there. When implementation or experimentation
is in scope, run the most informative test you can and use the result to
decide what to do next. Respect project constraints and the user's authority
over external actions.

## Imagine the ideal

What would we demand if the current implementation did not exist? Describe
what someone could do, how well it would work and which properties must
survive. Keep the original ambition visible as you narrow the experiment.

## Challenge the constraints

Identify the limitation that most shapes today's solution. Is it a physical
or mathematical bound, a resource budget, a gap in measurement, an architectural
choice or an untested assumption? Explain what would establish the difference.

Consider a genuinely different approach, including changing how the problem
is represented. Name a prediction on which the approaches disagree. A search
that found no solution leaves impossibility unproven.

## Make success falsifiable

Before evaluating a candidate, specify the workload, strongest credible
baseline, success criteria, tolerances and resource budget. State what
would disprove the claim. Compare performance at matched correctness,
quality and coverage. Include hidden costs such as preprocessing.

Describe a convincing mistake that could look successful. Choose an
independent way to catch it, such as a calculation, a slow reference,
a held-out case or a measurement. Check that the evaluator accepts a known
good result and rejects the plausible mistake. Agent agreement alone
cannot establish a claim.

## Run the smallest decisive experiment

Pick the uncertainty whose resolution would most change the next decision.
Shrink the case until removing anything else would erase the distinction
you need to observe. Predict what each outcome would mean before running it.

When testing, freeze the candidate and criteria. Preserve inputs, versions,
predictions and observations. Locate the first disagreement, reduce it to
a reproducible counterexample and retain it for future checks. If the
evaluator appears wrong, demonstrate the defect independently. Preserve
the original verdict and justify any revised criteria before a new run.

## Earn each claim

Start every claim **unverified**. Report the scope of the evidence, including
the full number of attempts, failures, timeouts and unresolved cases.

| Verdict | Evidence |
| --- | --- |
| **Pass** | Independent evidence establishes every required condition within the declared scope. |
| **Fail** | A reproducible observation or counterexample demonstrates a violation. Preserve it. |
| **Unverified** | A required check, measurement or bound is missing or inconclusive. |

Distinguish analytical results, simulation under stated assumptions and
observations in the real system. Respect the project's independent evaluator
when one is designated. A small case can disprove a universal claim. Passing
that case establishes only what it tested.

## Report what changed

State the ultimate ambition, the assumption challenged, what the evidence
establishes, what remains unverified and the next experiment most likely
to change the decision. For a proposed experiment, give the competing
predictions and leave the verdict unverified.

Be extraordinarily ambitious in what you attempt.
Be extraordinarily conservative in what you claim.
