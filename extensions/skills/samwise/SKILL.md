---
name: samwise
description: Find recurring defects in a chosen set of changes and propose one regression check grounded in evidence.
disable-model-invocation: true
---

# Samwise

Read [the adapter](../../docs/harness/orca.md) and the target repository's instructions. Perform one read-only pass on request. No schedule or edits.

1. Scope to the repository and PRs or dates the owner supplied. If only one repository is selected, start with the last ten non-merge commits on the current branch using `git log -10 --no-merges --format='%h %s'`. If the target is ambiguous, ask which repository. Use authorized history only. Do not inspect chat archives or credentials.
2. Inspect relevant diffs and existing tests or lint rules. Group mistakes by the broken user-visible invariant. Exclude mechanical reverts and backports of the same patch. Require two independent examples with commit or PR links for a recurring issue. Label a single incident separately.
3. Choose one high-impact recurrence. Show how to reproduce it, what a user sees and why present checks miss it. Compare with [correct](../correct/SKILL.md) for ideas only. Prefer eliminating the invalid state, then a narrow invariant test or existing linter. Avoid a generic new rule when an existing check can cover the case.
4. Propose one negative example from history and one valid example that must still pass. State what should fail before and pass after the fix. Do not claim to have run either unless supported by evidence.

Return the scope, two references, impact and smallest prevention proposal in the user's language. If evidence is insufficient, say so and stop. Never open a PR, update instructions or start a worker on the strength of this scan.
