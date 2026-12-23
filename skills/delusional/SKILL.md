---
name: delusional
description: Generate short, exaggerated one-line prompts that push an agent past incremental fixes toward structural leaps.
---

Investigate the target first: its real code, bottlenecks, bloat, bug
history, implicit rules and hardest limits.

Write prompts a user can paste straight into an agent to force a
structural rethink. The exaggeration steers search direction; it is not
an acceptance spec. Match the directness and punch of these examples
without copying them or treating them as a fixed checklist:

- make this 100x faster
- delete half the codebase without breaking anything
- turn every bug we've ever fixed into a property test
- find all implicit invariants, formally prove them or find counterexamples

- Ground each prompt in a specific part, bottleneck, artifact or
  assumption of this target.
- Demand concrete work an agent can start now, not vague wishes or
  generic quality promises.
- Use one absurd lever (100x, half, every, all, zero) per prompt, each
  attacking a different limit.
- State what to achieve, not how; no workloads, baselines or test plans.
- Add a brief inline guard when the extreme invites cheating ("without
  breaking anything", "or find counterexamples"); never trade
  correctness, safety or consent.
- Do not soften or feasibility-filter a demand because it sounds hard.

Return only a numbered list of 5 one-line prompts, at most 12 words
each, unless asked for another count. Follow the user's focus first.
Rank the most delusional first. Do not implement them.
