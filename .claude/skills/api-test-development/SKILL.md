---
name: api-test-development
description: Write or change Playwright TypeScript API tests and API clients for the student portal. Use for new endpoints, API specs, clients or API test data.
argument-hint: Approved case ID, or the endpoint
---

# API test development

## Steps

1. Confirm that there is an approved case. If not, use `jira-to-tests`, or ask the user whether to continue with a draft.
2. Get the contract from the API documentation, Confluence or the user: method, path, authentication, request, responses and error codes. Do not guess it.
3. Read `clients/AuthApiClient.ts`, `clients/UserApiClient.ts` and the specs in `tests/api/` for the structure.
4. Add the endpoint to a client in `clients/`. Send every request through `callApiWithReport`, which attaches redacted evidence. Give the request and response TypeScript types.
5. Write the spec with `test` and `expect` from `fixtures/apiTest`. Link its case with `linkCase(testInfo, '<CASE-ID>')`.
6. Check the status code, the important body fields and the error message. Where they apply, cover missing or invalid authentication, access to another user's data, invalid input and boundaries.
7. Clean up any data the test creates, even when it fails.
8. Run lint, the type check and the spec with `--project=api`.

## Watch for

- The TypeScript response type is not checked at runtime. Assert the fields that matter.
- `expect.hasAssertions()` is not available in API tests, so make sure each test has a real assertion.
- `utils/redact.ts` hides values by field name. If the API returns other sensitive fields, such as ID numbers, add them to `SENSITIVE_KEY_PARTS`.
- Do not use `test.describe.serial` unless the steps truly depend on each other.
