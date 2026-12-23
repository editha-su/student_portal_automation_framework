---
name: browser-discovery
description: Inspect the live, non-production student portal with Playwright MCP to find reliable locators. Use before adding or changing page object locators, or when a locator is failing.
argument-hint: Approved test URL and the page or flow to inspect
---

# Browser discovery

Collect locator evidence from the real page so that page objects are not based on guesses.

## Steps

1. Get the target URL from the user. It must be HTTPS and non-production. If it looks like production, stop. If you are unsure, ask.
2. Open it with the `playwright` MCP server. If that fails, say so and mark any locator you have not checked as unverified.
3. If a login is needed, stop using the browser tools. Ask the user to sign in themselves in the browser window, including any one-time PIN, and to tell you when they are done. Take no snapshots or screenshots while they do.
4. When they confirm, check only that the URL is on the approved site and that an expected heading is visible.
5. Take an accessibility snapshot of the area you need. Avoid pages that show real student records.
6. For each element, choose the best locator: role and accessible name, then label, then test ID, then stable CSS. Confirm that it matches exactly one element.
7. If the site moves to a different, unexpected domain, stop and tell the user.

## Rules

- Never type credentials with the browser tools, and never read password fields, cookies, storage or authorization headers.
- Do not submit applications, payments, registrations or other lasting changes without approval for that action.
- Do not copy personal data from the page into your output.
- Snapshots saved in `.playwright-mcp/` stay local. Never commit them.

## Output

A table of element, locator, match count and notes. Note weak locators where a `data-testid` from the developers would help. Continue with `web-test-development`. Tell the user when the browser can be closed.
