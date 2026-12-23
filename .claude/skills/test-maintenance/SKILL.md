---
name: test-maintenance
description: Diagnose and fix failing, flaky, duplicated or unclear web and API tests without weakening them. Use when a test fails, is unreliable or needs refactoring.
argument-hint: Failing test name, spec path or error
---

# Test maintenance

## Steps

1. Read the error, the spec, its page object or client, and its case. Use the latest manifest in `runs/` if there is one.
2. Run the single test to reproduce the problem. For a flaky test, use `--repeat-each=5`.
3. Decide on the cause and give the evidence:
   - Product defect: the test is right and the portal is wrong. Do not change the test. Describe the defect and offer to draft a Jira ticket.
   - Changed requirement: confirm it in Jira or Confluence, then update the case and the test together. The case needs review again.
   - Changed page: use `browser-discovery`, then fix the locator in the page object.
   - Test problem: timing, shared data, order dependence or a wrong assertion.
   - Environment problem: the site, network, account or data is unavailable. Report it.
4. Fix the cause with the smallest change. Do not add sleeps, longer timeouts, retries, skips or looser assertions to hide it.
5. When refactoring, keep the behaviour the same. Move repeated locators to page objects and repeated requests to clients.
6. Run the affected tests again. Repeat a flaky test at least five times.
7. Update the test manifest in `runs/` with the new result.
8. Investigate and fix any other failing tests that are related to the same cause.
9. Investigate failures against the original acceptance criteria. If the product looks wrong, report a possible defect.
10. Never automatically weaken or remove assertions, skip tests or add retries just to get a pass. If the product looks wrong, report a possible defect.
11. Never replace a locator with a functionally different element just to get a pass. If the product looks wrong, report a possible defect.
12. Require QA approval before applying fix.
13. Report genuine application defects rather than modifying tests to make them pass. If the product looks wrong, report a possible defect.

## Output

The cause and its evidence, what changed, and the before and after results. If you could not reproduce the failure, say so.
