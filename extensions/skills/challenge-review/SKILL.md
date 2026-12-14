---
name: challenge-review
description: Check a specific change from a different model provider and reconcile independent evidence without editing code.
disable-model-invocation: true
---

# Challenge review

Read [the adapter](../../docs/harness/orca.md) and applicable repository instructions. Stay read-only. Use this for an independent second opinion on a bounded diff. For a full run with reproduction experiments see [interrogate](../interrogate/SKILL.md).

1. Fix the scope to the requested diff and its head SHA or local snapshot. Identify the acceptance criterion and affected users. Exclude secrets, unrelated files and raw customer data. Read the existing review policy. Record initial working-tree status.
2. Form your own assessment first. Separately choose the first authorized entry on `interrogate reviewers` from another provider. Check installed agents and model availability. For example, Claude can ask Codex, Codex can ask Claude, and Antigravity can assess a disputed outcome when explicitly enabled. An agent name alone does not prove independence.
3. Only delegate when the owner and host permit it and the material can be shared with that provider. Use the adapter with the current checkout. Send scope, intent, applicable rules and verification evidence, without your verdict. Require a read-only report with a concrete trigger, code location, actual outcome, expected outcome, and a falsifying check. No code edits, worktree changes, PR comments or further delegation. If unavailable, report a single-provider assessment and what prevented independent review.
4. Recheck head and working-tree status. If the reviewed input changed, flag stale evidence before drawing conclusions. Inspect each cited location, drop disproven claims, merge duplicate root causes and distinguish reproduced behavior from inference. Do not decide by vote. Use an independent third provider only if authorized and needed for an unresolved disagreement.

Return findings in impact order with file and line, user effect, evidence and minimal remedy. Name the actual reviewers, unresolved questions and untested paths. Do not apply fixes.
