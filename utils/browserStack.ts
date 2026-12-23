// BrowserStack helpers. Nothing here runs unless BROWSERSTACK_ENABLED=true.
// No runtime dependencies on purpose: playwright.config.ts imports this file too.
import type { Page } from '@playwright/test';

export interface BrowserStackSessionDetails {
  browser_url?: string;
  public_url?: string;
  [key: string]: unknown;
}

interface ExecutorPayload {
  action: string;
  arguments?: Record<string, unknown>;
}

const BROWSERSTACK_PROJECT = 'web-browserstack-chrome-win';
const BROWSERSTACK_SESSION_ATTACHMENT = 'browserstack-session.json';

function isBrowserStackEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.BROWSERSTACK_ENABLED === 'true';
}

// BrowserStack takes the Playwright connection as a websocket URL with the capabilities in the query string.
function buildBrowserStackWsEndpoint(env: NodeJS.ProcessEnv = process.env): string {
  const username = env.BROWSERSTACK_USERNAME;
  const accessKey = env.BROWSERSTACK_ACCESS_KEY;
  if (!username || !accessKey) {
    throw new Error(
      'BROWSERSTACK_ENABLED=true needs BROWSERSTACK_USERNAME and BROWSERSTACK_ACCESS_KEY ' +
        'in data/credentials/.env.credentials.'
    );
  }

  const caps = {
    browser: 'chrome',
    browser_version: 'latest',
    os: 'Windows',
    os_version: '11',
    name: 'MCP web login regression',
    build: env.BROWSERSTACK_BUILD_NAME || 'student_portal_automation_framework',
    'browserstack.username': username,
    'browserstack.accessKey': accessKey
  };

  return `wss://cdp.browserstack.com/playwright?caps=${encodeURIComponent(JSON.stringify(caps))}`;
}

// BrowserStack executor calls are sent as a string through page.evaluate.
async function runExecutor(page: Page, payload: ExecutorPayload): Promise<unknown> {
  const result = await page.evaluate(
    (_ignored: string): unknown => undefined,
    `browserstack_executor: ${JSON.stringify(payload)}`
  );
  return result;
}

async function setSessionName(page: Page, name: string): Promise<void> {
  await runExecutor(page, { action: 'setSessionName', arguments: { name } });
}

async function getSessionDetails(page: Page): Promise<BrowserStackSessionDetails> {
  const raw = await runExecutor(page, { action: 'getSessionDetails' });
  return typeof raw === 'string' ? JSON.parse(raw) : (raw as BrowserStackSessionDetails);
}

export {
  BROWSERSTACK_PROJECT,
  BROWSERSTACK_SESSION_ATTACHMENT,
  isBrowserStackEnabled,
  buildBrowserStackWsEndpoint,
  setSessionName,
  getSessionDetails
};
