import { defineConfig, type PlaywrightTestConfig } from '@playwright/test';
import dotenv from 'dotenv';
import { BROWSERSTACK_PROJECT, isBrowserStackEnabled, buildBrowserStackWsEndpoint } from './utils/browserStack';

dotenv.config({
  path: process.env.ENV_FILE || 'data/credentials/.env.credentials'
});

const WEB_BASE_URL = process.env.WEB_BASE_URL || 'https://the-internet.herokuapp.com';
const API_BASE_URL = process.env.API_BASE_URL || 'https://dummyjson.com';

// Traces and videos record typed credentials and cannot be redacted, so they are off by default.
// Set RAW_EVIDENCE=true to keep them for a failing test while debugging locally. Do not share those files.
const rawEvidence = process.env.RAW_EVIDENCE === 'true' ? 'retain-on-failure' : 'off';

// BrowserStack is opt-in. npm test, test:web and test:api never start it.
const browserStackProjects: NonNullable<PlaywrightTestConfig['projects']> = isBrowserStackEnabled()
  ? [
      {
        name: BROWSERSTACK_PROJECT,
        testDir: './tests/web',
        use: {
          browserName: 'chromium',
          baseURL: WEB_BASE_URL,
          connectOptions: {
            wsEndpoint: buildBrowserStackWsEndpoint(),
            timeout: 60_000
          }
        }
      }
    ]
  : [];

export default defineConfig({
  testDir: './tests',
  timeout: 45_000,
  expect: {
    timeout: 10_000
  },
  reporter: [
    // Must stay first: it removes credentials before the other reporters read the results.
    ['./reporters/redactionReporter.ts'],
    ['list'],
    ['html', { open: 'never' }],
    ['allure-playwright', { detail: true, suiteTitle: false }],
    ['./reporters/runManifestReporter.ts']
  ],
  use: {
    trace: rawEvidence,
    video: rawEvidence,
    // Playwright takes its own screenshot before credentials are masked. hooks/WebHooks.ts attaches masked ones.
    screenshot: 'off'
  },
  metadata: {
    webBaseUrl: WEB_BASE_URL,
    apiBaseUrl: API_BASE_URL
  },
  projects: [
    {
      name: 'web-chromium',
      testDir: './tests/web',
      use: {
        browserName: 'chromium',
        baseURL: WEB_BASE_URL
      }
    },
    {
      name: 'web-firefox',
      testDir: './tests/web',
      use: {
        browserName: 'firefox',
        baseURL: WEB_BASE_URL
      }
    },
    {
      name: 'api',
      testDir: './tests/api',
      use: {
        baseURL: API_BASE_URL
      }
    },
    ...browserStackProjects
  ]
});
