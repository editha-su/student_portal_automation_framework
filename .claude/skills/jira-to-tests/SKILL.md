---
name: jira-to-tests
description: Turn a Jira ticket and its linked Confluence pages into draft test cases for review. Use when given a Jira key, user story, acceptance criteria or requirement to test.
argument-hint: Jira key, for example ABC-123
---

# Jira to tests

Produce draft cases that a person can review. Do not write test code until they are approved.

## Steps

1. Read the ticket with the `atlassian` MCP server: summary, description, acceptance criteria, comments and linked issues. If it is not connected, ask the user to sign in or paste the text.
2. Read Confluence pages that the ticket links to. Search Confluence only if the ticket leaves a gap, and say which pages you used.
3. List unclear, missing or conflicting requirements as questions. Do not fill gaps with guesses.
4. Search `cases/` and `tests/` for existing coverage. Extend it instead of duplicating it.
5. Design the smallest useful set of cases: positive, negative and boundary. Add permission cases where roles matter. Prefer an API test when the rule can be checked without the UI.
6. Write the drafts to `cases/drafts/<JIRA-KEY>.json`. If the file exists, ask before replacing it.
7. Show a table of ID, title, web/API/manual, priority and the acceptance criterion covered. List any criterion with no case. Then stop for review.

## Draft format

```json
{
  "jiraKey": "ABC-123",
  "summary": "Ticket summary",
  "pulledAt": "ISO timestamp",
  "sources": ["Links to the ticket and pages used"],
  "openQuestions": [],
  "cases": [
    {
      "id": "TC-WEB-ENROL-001",
      "title": "Student enrols in an open module",
      "type": "automated",
      "priority": "P0",
      "jiraKey": "ABC-123",
      "reviewStatus": "draft",
      "steps": ["Open the enrolment page", "Enrol in an open module"],
      "expected": "The module appears in the student's list",
      "automation": {
        "spec": "tests/web/enrolment.web.spec.ts",
        "title": "Positive: student enrols in an open module"
      }
    }
  ]
}
```

- IDs look like `TC-<WEB|API>-<AREA>-<NUMBER>` and are unique across `cases/`.
- `type` is `automated` or `manual`. Manual cases use `"automation": null`.
- `priority` is `P0`, `P1` or `P2`.
- `automation.title` must match the Playwright test title exactly, because `linkCase` checks it.

## After review

Only a person can approve a case. When the user approves specific cases, move each one to its own file, `cases/web/<ID>.json`, `cases/api/<ID>.json` or `cases/manual/<ID>.json`, and set `reviewStatus` to `approved`. Then use `web-test-development` or `api-test-development`.
