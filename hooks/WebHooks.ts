import type { Page, PlaywrightTestArgs, TestInfo, TestType } from '@playwright/test';
import {
  BROWSERSTACK_PROJECT,
  BROWSERSTACK_SESSION_ATTACHMENT,
  setSessionName,
  getSessionDetails
} from '../utils/browserStack';
import { getSensitiveValues, redactText } from '../utils/redact';

class WebHooks {
  // Runs before every screenshot. Hides credential fields, and known credentials anywhere in the page text.
  static async redactCredentials(page: Page): Promise<void> {
    const sensitiveValues = getSensitiveValues();
    for (const frame of page.frames()) {
      try {
        await frame.evaluate(WebHooks.maskCredentials, sensitiveValues);
      } catch (error) {
        // A frame that has gone is not in the screenshot. Anything else must stop the screenshot.
        if (!frame.isDetached()) throw error;
      }
    }
  }

  // Runs in the browser, so it cannot use anything defined outside it.
  private static maskCredentials(this: void, sensitiveValues: string[]): void {
    const mask = '[REDACTED]';
    const doc = globalThis.document;
    const credentialFields = [
      '#username',
      '#password',
      'input[name="username" i]',
      'input[name="password" i]',
      'input[autocomplete="username"]',
      'input[type="email"]',
      'input[type="password"]'
    ].join(',');
    const isSensitive = (text: string) => sensitiveValues.some((value) => text.includes(value));

    for (const field of doc.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input, textarea')) {
      if (field.value && (field.matches(credentialFields) || isSensitive(field.value))) field.value = mask;
    }

    const textNodes = doc.createTreeWalker(doc.documentElement, 4 /* NodeFilter.SHOW_TEXT */);
    while (textNodes.nextNode()) {
      const node = textNodes.currentNode;
      let text = node.nodeValue ?? '';
      if (!isSensitive(text)) continue;
      for (const value of sensitiveValues) text = text.split(value).join(mask);
      node.nodeValue = text;
    }
  }

  static isBrowserStackProject(testInfo: TestInfo): boolean {
    return testInfo.project.name === BROWSERSTACK_PROJECT;
  }

  static async attachBrowserStackSession(page: Page, testInfo: TestInfo): Promise<void> {
    try {
      const details = await getSessionDetails(page);
      await testInfo.attach(BROWSERSTACK_SESSION_ATTACHMENT, {
        body: Buffer.from(JSON.stringify(details, null, 2)),
        contentType: 'application/json'
      });
    } catch (error) {
      // A session lookup problem must not fail a functional result, so it is recorded instead.
      await testInfo.attach('browserstack-session-error.json', {
        body: Buffer.from(JSON.stringify({ error: redactText((error as Error).message) }, null, 2)),
        contentType: 'application/json'
      });
    }
  }

  static register<T extends PlaywrightTestArgs, W extends object>(test: TestType<T, W>): void {
    test.beforeEach(async ({ page }, testInfo) => {
      if (!WebHooks.isBrowserStackProject(testInfo)) return;
      try {
        await setSessionName(page, testInfo.title);
      } catch {
        // Naming the session is cosmetic. The test still runs without it.
      }
    });

    test.afterEach(async ({ page }, testInfo) => {
      await WebHooks.redactCredentials(page);

      const finalStepScreenshot = await page.screenshot({ fullPage: true });
      await testInfo.attach('web-last-step.png', {
        body: finalStepScreenshot,
        contentType: 'image/png'
      });

      if (testInfo.status !== testInfo.expectedStatus) {
        const failureScreenshot = await page.screenshot({ fullPage: true });
        await testInfo.attach('web-failure-point.png', {
          body: failureScreenshot,
          contentType: 'image/png'
        });

        const failureSummary = {
          title: testInfo.title,
          status: testInfo.status,
          expectedStatus: testInfo.expectedStatus,
          error: redactText(testInfo.error?.message) || 'No error message available'
        };

        await testInfo.attach('web-failure-details.json', {
          body: Buffer.from(JSON.stringify(failureSummary, null, 2)),
          contentType: 'application/json'
        });
      }

      if (WebHooks.isBrowserStackProject(testInfo)) {
        await WebHooks.attachBrowserStackSession(page, testInfo);
      }
    });
  }
}

export { WebHooks };
