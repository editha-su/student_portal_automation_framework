---
name: web-test-development
description: Write or change Playwright TypeScript web tests and page objects for the student portal. Use for new web specs, page objects, locators or web test data.
argument-hint: Approved case ID, or the page or flow
---

# Web test development

## Steps

1. Confirm that there is an approved case. If not, use `jira-to-tests`, or ask the user whether to continue with a draft.
2. Read the closest existing spec and page object. `tests/web/login.web.spec.ts` and `pages/LoginPage.ts` show the structure.
3. If you need new or changed locators, use `browser-discovery` first.
4. Add locators and actions to the page object. Name methods after what the user does, such as `enrolInModule`. Keep test assertions in the spec.
5. Write the spec. The test title must match `automation.title` in the case.
6. Put reusable non-secret values in `data/web/`.
7. Run lint, the type check and the spec in `web-chromium`. Also run `web-firefox` if the change affects shared code.

## Pattern

```ts
import { test, expect } from '../../fixtures/webTest';
import { EnrolmentPage } from '../../pages/EnrolmentPage';
import { linkCase } from '../../utils/caseLink';

test('Positive: student enrols in an open module', async ({ page }) => {
  linkCase(test.info(), 'TC-WEB-ENROL-001');
  expect.hasAssertions();
  const enrolmentPage = new EnrolmentPage(page);

  await test.step('Open the enrolment page', async () => {
    await enrolmentPage.goto();
  });

  await test.step('Enrol in an open module', async () => {
    await enrolmentPage.enrolInModule('Test Module 101');
  });

  await test.step('Verify that the module is listed', async () => {
    await expect(enrolmentPage.enrolledModule('Test Module 101')).toBeVisible();
  });
});
```

## Watch for

- Every web test attaches a full-page screenshot. `hooks/WebHooks.ts` hides only common username and password fields, so use synthetic accounts and extend the redaction if a page shows other sensitive fields.
- Traces from failed tests can contain typed values. Do not share them outside the team.
