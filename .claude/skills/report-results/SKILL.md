---
name: report-results
description: Prepare test results for Jira or Confluence from a run manifest and post them after approval. Use when asked to report, comment on or publish test results, or to draft a defect.
argument-hint: Jira key, run ID or page
---

# Report results

## Steps

1. Choose the run. The default is the latest one in `runs/`. Check that its date, target and tests are the ones the user means.
2. Run `npm run jira:report -- --run <runId>` to print a comment for each Jira key. Do not set `JIRA_SYNC=true`.
3. Compare the text with the manifest. Report failures, skipped tests and unreviewed cases openly. If something was not tested, say so.
4. Remove passwords, tokens, personal data and local file paths.
5. Show the user the exact target and full text, and ask for approval.
6. After approval, post it once with the `atlassian` MCP server and return the link. If posting fails, check whether it was created before trying again.

## Defects

Draft these fields and get approval before creating the ticket: summary, environment, steps to reproduce, expected result, actual result, evidence, case ID and related ticket. Search for an existing defect first. Leave severity to the user if it is unclear.

## Confluence

Read the current page first. Show what will be added or changed, and keep everything else on the page as it is.

Do not change a ticket's status unless the user asks. A passing run does not mean the story is accepted.
