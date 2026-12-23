import type { TestType } from '@playwright/test';
import { redactText } from '../utils/redact';

class ApiHooks {
  static register<T extends object, W extends object>(test: TestType<T, W>): void {
    test.beforeEach(async ({}, testInfo) => {
      const start = {
        title: testInfo.title,
        startTime: new Date().toISOString()
      };

      await testInfo.attach('api-test-start.json', {
        body: Buffer.from(JSON.stringify(start, null, 2)),
        contentType: 'application/json'
      });
    });

    test.afterEach(async ({}, testInfo) => {
      const end = {
        title: testInfo.title,
        status: testInfo.status,
        expectedStatus: testInfo.expectedStatus,
        endTime: new Date().toISOString(),
        error: redactText(testInfo.error?.message) || null
      };

      await testInfo.attach('api-test-end.json', {
        body: Buffer.from(JSON.stringify(end, null, 2)),
        contentType: 'application/json'
      });
    });
  }
}

export { ApiHooks };
