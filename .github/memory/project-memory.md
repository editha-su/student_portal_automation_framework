# Project memory

Lasting knowledge about this project, shared by the team, Copilot and Claude. Use the `project-memory` skill to add to it. Never store secrets or personal data.

## Snapshot

- Application: student portal, web app and API
- Framework: Playwright with TypeScript, using page objects and API clients
- Test cases: JSON files in `cases/`, linked to specs with `linkCase`
- Requirements: Jira and Confluence, through the Atlassian MCP server
- CI: GitHub Actions
- Jira project key: not recorded yet
- Confluence space: not recorded yet
- Test environment URLs: not recorded yet

## Decisions

| Date | Decision | Why |
| --- | --- | --- |
| 2026-12-23 | Tests are Playwright specs, not Gherkin feature files | Keeps the existing framework style and adds no dependencies |
| 2026-12-23 | AI tools read Jira and Confluence freely but ask before every write | Keeps people in control of shared records |
| 2026-12-23 | CI uploads run manifests, not Playwright reports | Reports and traces can contain typed passwords and student data |

## Patterns

- None recorded yet.
