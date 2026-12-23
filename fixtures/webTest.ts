import { test as base, expect as pwExpect } from '@playwright/test';
import { WebHooks } from '../hooks/WebHooks';

// Playwright 1.65 replaced the Jest expect bundle and dropped expect.hasAssertions().
// Count assertions made through this export and fail the test when a case asked for one.
interface AssertionScope {
  count: number;
  required: boolean;
}

type BaseExpect = typeof pwExpect;
type ExpectWithAssertionCheck = BaseExpect & { hasAssertions(): void };

// A worker runs one test at a time, so one variable is enough. AsyncLocalStorage does not work here:
// Playwright runs the test body outside the async context of the page fixture.
let activeScope: AssertionScope | undefined;

function countAssertion(): void {
  if (activeScope) activeScope.count += 1;
}

function requireAssertions(): void {
  if (activeScope) activeScope.required = true;
}

// Counts expect(), expect.soft() and expect.poll(), including on instances from expect.configure() and expect.extend().
function withAssertionCount(target: BaseExpect): ExpectWithAssertionCheck {
  return new Proxy(target, {
    apply(fn, thisArg, args) {
      countAssertion();
      return Reflect.apply(fn, thisArg, args);
    },
    get(fn, key, receiver) {
      if (key === 'hasAssertions') return requireAssertions;
      if (key === 'soft' || key === 'poll') {
        return (...args: unknown[]) => {
          countAssertion();
          return Reflect.apply(fn[key], fn, args);
        };
      }
      if (key === 'configure' || key === 'extend') {
        return (...args: unknown[]) => withAssertionCount(Reflect.apply(fn[key], fn, args) as BaseExpect);
      }
      return Reflect.get(fn, key, receiver);
    }
  }) as ExpectWithAssertionCheck;
}

const expect = withAssertionCount(pwExpect);

const test = base.extend({
  page: async ({ page }, use, testInfo) => {
    const scope: AssertionScope = { count: 0, required: false };
    activeScope = scope;
    try {
      await use(page);
    } finally {
      activeScope = undefined;
    }

    // Only a test that was going to pass needs this check. Failed and skipped tests keep their own result.
    const passed = testInfo.status === 'passed' && testInfo.expectedStatus === 'passed';
    if (passed && scope.required && scope.count === 0) {
      throw new Error('Expected at least one assertion to be called but received none.');
    }
  }
});

WebHooks.register(test);

export {
  test,
  expect
};
