import fs from 'fs';
import path from 'path';

export type CaseType = 'automated' | 'manual';
export type ReviewStatus = 'draft' | 'approved';
export type Priority = 'P0' | 'P1' | 'P2';

export interface QaCase {
  id: string;
  title: string;
  type: CaseType;
  priority: Priority;
  jiraKey?: string | null;
  reviewStatus: ReviewStatus;
  steps: string[];
  expected: string;
  automation?: { spec: string; title: string } | null;
}

// A case plus the repo-relative file it was loaded from.
export interface StoredCase extends QaCase {
  file: string;
}

const ROOT = path.resolve(__dirname, '..');
const CASES_DIR = path.join(ROOT, 'cases');
const DRAFTS_DIR_NAME = 'drafts';

const TYPES: CaseType[] = ['automated', 'manual'];
const REVIEW_STATUSES: ReviewStatus[] = ['draft', 'approved'];
const PRIORITIES: Priority[] = ['P0', 'P1', 'P2'];
const CASE_ID_PATTERN = /^TC-[A-Z0-9]+(-[A-Z0-9]+)+$/;
const JIRA_KEY_PATTERN = /^[A-Z][A-Z0-9]+-\d+$/;

// Walks cases/ recursively. cases/drafts/ holds Jira pulls waiting for review, so it is skipped.
function walkJsonFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const files: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === DRAFTS_DIR_NAME) continue;
      files.push(...walkJsonFiles(fullPath));
    } else if (entry.name.endsWith('.json')) {
      files.push(fullPath);
    }
  }
  return files;
}

function validateCase(caseData: QaCase, file: string): void {
  const problems: string[] = [];
  if (!CASE_ID_PATTERN.test(caseData.id || '')) problems.push('id must look like TC-WEB-LOGIN-001');
  if (!caseData.title) problems.push('title is required');
  if (!TYPES.includes(caseData.type)) problems.push(`type must be one of: ${TYPES.join(', ')}`);
  if (!PRIORITIES.includes(caseData.priority)) problems.push(`priority must be one of: ${PRIORITIES.join(', ')}`);
  if (!REVIEW_STATUSES.includes(caseData.reviewStatus)) {
    problems.push(`reviewStatus must be one of: ${REVIEW_STATUSES.join(', ')}`);
  }
  if (caseData.jiraKey && !JIRA_KEY_PATTERN.test(caseData.jiraKey)) problems.push('jiraKey must look like KAN-6');
  if (!Array.isArray(caseData.steps)) problems.push('steps must be an array');
  if (!caseData.expected) problems.push('expected is required');
  if (caseData.type === 'automated' && !(caseData.automation?.spec && caseData.automation?.title)) {
    problems.push('automated cases need automation.spec and automation.title');
  }
  if (problems.length > 0) {
    throw new Error(`${path.relative(ROOT, file)}: ${problems.join('; ')}`);
  }
}

function loadCases(): Map<string, StoredCase> {
  const byId = new Map<string, StoredCase>();
  for (const file of walkJsonFiles(CASES_DIR)) {
    const caseData: QaCase = JSON.parse(fs.readFileSync(file, 'utf8'));
    validateCase(caseData, file);
    if (byId.has(caseData.id)) {
      throw new Error(`Duplicate case id ${caseData.id} in ${path.relative(ROOT, file)}`);
    }
    byId.set(caseData.id, { ...caseData, file: path.relative(ROOT, file) });
  }
  return byId;
}

function findCase(caseId: string): StoredCase {
  const found = loadCases().get(caseId);
  if (!found) {
    throw new Error(
      `Case ${caseId} not found under cases/. Add cases/<type>/${caseId}.json or fix the id passed to linkCase().`
    );
  }
  return found;
}

export {
  ROOT,
  CASES_DIR,
  TYPES,
  REVIEW_STATUSES,
  PRIORITIES,
  JIRA_KEY_PATTERN,
  loadCases,
  findCase,
  validateCase
};
