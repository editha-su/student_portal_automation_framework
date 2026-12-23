---
name: guardrail-review
description: Review changes to AI instructions, skills, agents, hooks, MCP servers, CI workflows or secret handling. Use before editing .github, .claude, .mcp.json, .husky, CLAUDE.md or utils/redact.ts.
argument-hint: File or proposed change
---

# Guardrail review

Review first and report. Edit only if the user asked for the change.

## Check

1. Does it weaken a guardrail in `.github/copilot-instructions.md`, or contradict it?
2. Could it expose secrets or student data to the model, logs, reports, artifacts, Jira or Confluence?
3. Does it allow a write to Jira, Confluence or a live system without approval?
4. Does it loosen `.claude/settings.json` or `.claude/hooks/guard.mjs`?
5. MCP servers: is the publisher trusted, is the address official, and are there no tokens in the file?
6. Workflows: are permissions minimal, are secrets kept from untrusted pull requests, and is `${{ }}` input never placed directly in a shell command?
7. Does it repeat a shared rule instead of referring to it?
8. Does the diff contain anything that looks like a real secret? Name the file and line only. Do not repeat the value.

## Output

List each finding with its file, risk and smallest safe fix, most serious first. If there are none, say so. This does not replace gitleaks or human review.
