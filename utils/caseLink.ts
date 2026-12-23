import type { TestInfo } from '@playwright/test';
import { findCase, type StoredCase } from './caseStore';

// Binds a running Playwright test to a case in cases/.
// Call it as the first line of a test body: linkCase(test.info(), 'TC-WEB-LOGIN-001').
// The annotations written here are what runManifestReporter reads.
function linkCase(testInfo: TestInfo, caseId: string): StoredCase {
  const caseData = findCase(caseId);

  if (caseData.type !== 'automated') {
    throw new Error(`${caseId} is a ${caseData.type} case. linkCase() is only for automated cases.`);
  }

  if (caseData.automation?.title !== testInfo.title) {
    throw new Error(
      `${caseId} is bound to test "${caseData.automation?.title}" but this test is "${testInfo.title}". ` +
        'Update the case file or the test title so they match.'
    );
  }

  if (caseData.reviewStatus !== 'approved' && process.env.ENFORCE_CASE_REVIEW === 'true') {
    throw new Error(`${caseId} is still ${caseData.reviewStatus}. Approve it before running with ENFORCE_CASE_REVIEW=true.`);
  }

  testInfo.annotations.push({ type: 'case', description: caseId });
  testInfo.annotations.push({ type: 'reviewStatus', description: caseData.reviewStatus });
  if (caseData.jiraKey) {
    testInfo.annotations.push({ type: 'jiraKey', description: caseData.jiraKey });
  }

  return caseData;
}

export { linkCase };
