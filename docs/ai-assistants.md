# Using Copilot and Claude in this project

GitHub Copilot and Claude Code share the same rules, skills and connections.

## Set up once

1. Install Node.js 20.9 or newer, run `npm install`, then restart VS Code. The safety hook needs Node.js. Without it, Copilot may block every action, and Claude runs without the hook.
2. Open this folder in VS Code and trust the workspace.
3. Connect Jira and Confluence:
   - Claude Code: run `/mcp`, choose `atlassian` and sign in.
   - Copilot: run **MCP: List Servers**, start `atlassian` and sign in.
   - If sign-in is refused, your Atlassian administrator may need to allow the Atlassian MCP server.
4. Approve the `playwright` server when asked. It opens Chrome to inspect pages.

## Everyday use

| You want to | Type |
| --- | --- |
| Turn a ticket into test cases | `/jira-to-tests ABC-123` |
| Find locators on a page | `/browser-discovery <test URL> <page>` |
| Write a web test | `/web-test-development TC-WEB-ENROL-001` |
| Write an API test | `/api-test-development TC-API-ENROL-001` |
| Fix a failing test | `/test-maintenance <test name>` |
| Report results to Jira | `/report-results ABC-123` |

To hand over a whole task, use the Test Engineer agent:

- Copilot: choose **Test Engineer** in the agent list.
- Claude Code: type `@agent-test-engineer` followed by the task. To use it for a whole session, start with `claude --agent test-engineer`.

Copilot may also list the Claude version, `test-engineer`. In Copilot, choose **Test Engineer**.

You approve test cases before code is written, and you approve every change to Jira or Confluence.

## What is where

| File | Used by | Purpose |
| --- | --- | --- |
| `.github/copilot-instructions.md` | Both | Rules and conventions. Edit this one |
| `CLAUDE.md` | Claude | Loads the file above |
| `.claude/skills/` | Both | Step-by-step workflows |
| `.claude/settings.json` | Both | Runs the safety hook. Its permission rules apply to Claude only |
| `.claude/hooks/guard.mjs` | Both | Blocks credential files and asks before Jira or Confluence changes |
| `.mcp.json` | Both | Atlassian and Playwright connections. Contains no secrets |
| `.github/agents/` | Copilot | Test Engineer agent |
| `.claude/agents/` | Claude | Test Engineer agent. If you change one version, check the other |
| `.github/memory/` | Both | Shared project knowledge |

Skills and the hook are in `.claude/` because both tools read that folder. Do not copy them into `.github/`, or Copilot will load them twice.

## GitHub Actions

Lint and the type check run on every pull request. The Playwright tests stay off until you set these in the repository under **Settings > Secrets and variables > Actions**:

- Variables: `WEB_BASE_URL`, `API_BASE_URL`, then `E2E_ENABLED` with the value `true`
- Secrets: `WEB_LOGIN_USERNAME`, `WEB_LOGIN_PASSWORD`, `API_LOGIN_USERNAME`, `API_LOGIN_PASSWORD`

GitHub's servers must be able to reach the test environment. If it is only available on an internal network, you need a self-hosted runner.
