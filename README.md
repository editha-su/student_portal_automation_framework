# Student portal automation framework

A Playwright and TypeScript framework that automates web and API tests for the student portal. Claude Code and GitHub Copilot can help turn Jira tickets into test cases and tests.

The included login and user tests are samples that run against public demo sites. Test only approved non-production environments, and never use real student data.

## Set up

You need Node.js 24 and [gitleaks](https://github.com/gitleaks/gitleaks). Allure reports also need Java.

1. Install gitleaks, then restart your terminal or VS Code:
   - Windows: `winget install gitleaks`
   - macOS: `brew install gitleaks`
2. Install the packages and browsers. This also turns on the commit checks:

   ```bash
   npm install
   npm run pw:install
   ```

3. Create your private settings file with the test URLs and logins. The "Environment file" section of the [template guide](docs/template-guide.md) says where it goes and what to put in it. Git ignores this file, so never copy its values anywhere else.

## Run the tests

| Command | What it does |
| --- | --- |
| `npm test` | Runs all tests |
| `npm run test:web` | Runs the web tests |
| `npm run test:api` | Runs the API tests |
| `npm run test:headed` | Runs all tests with the browser visible |
| `npm run report:playwright` | Opens the last report |
| `npm run lint` | Checks the code for common mistakes |
| `npm run typecheck` | Checks the TypeScript types |

## Checks before each commit

Every `git commit` runs [.husky/pre-commit](.husky/pre-commit), which stops the commit if any step fails:

1. Lint.
2. A gitleaks scan of the staged files, meaning the changes you are about to commit.
3. A gitleaks scan of earlier commits.

Secrets are hidden in the scan output.

| Problem | What to do |
| --- | --- |
| `gitleaks: command not found` | Install gitleaks, then restart your terminal or VS Code |
| A secret in a staged file | Remove it from the file, run `git add` again, and commit |
| A secret in an earlier commit | Change that password or token straight away, then ask the team how to clean the history |

Do not skip these checks with `--no-verify`. The type check does not run on commit, so run `npm run typecheck` yourself. GitHub also runs it on pull requests.

## Credentials in reports

Usernames, passwords and tokens from the environment settings are replaced with `[REDACTED]` in reports and screenshots. Traces and videos cannot be cleaned, so they are off by default. See the [template guide](docs/template-guide.md) for the details and limits.

## More help

- [Using Claude and Copilot](docs/ai-assistants.md): create test cases and tests from Jira tickets
- [Template guide](docs/template-guide.md): full reference
