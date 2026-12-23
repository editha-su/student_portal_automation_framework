import fs from 'fs';
import path from 'path';
import { ROOT } from './caseStore';

export interface RunEvidence {
  attachments: { name: string; path: string | null; contentType: string }[];
  trace: string | null;
  video: string | null;
  browserstackSessionUrl: string | null;
}

export interface RunEntry {
  caseId: string | null;
  jiraKey: string | null;
  reviewStatus: string | null;
  title: string;
  project: string;
  status: string;
  retry: number;
  durationMs: number | null;
  evidence: RunEvidence;
  error: string | null;
  note?: string | null;
  recordedAt?: string;
}

export interface RunSummary {
  passed: number;
  failed: number;
  skipped: number;
  manual: number;
}

export interface RunManifest {
  runId: string;
  createdAt: string;
  kind: 'automated' | 'manual';
  target: string | null;
  summary: RunSummary;
  tests: RunEntry[];
}

const RUNS_DIR = path.join(ROOT, 'runs');

// Automated runs: runs/2026-11-20T09-15-00Z/manifest.json
function newRunId(date: Date = new Date()): string {
  return date.toISOString().replace(/\.\d{3}Z$/, 'Z').replace(/:/g, '-');
}

// Manual results for one day share one folder: runs/manual-2026-11-20/manifest.json
function manualRunId(date: Date = new Date()): string {
  return `manual-${date.toISOString().slice(0, 10)}`;
}

function manifestPath(runId: string): string {
  return path.join(RUNS_DIR, runId, 'manifest.json');
}

// Automated tests are counted by status. Manual results are counted separately.
function summarize(tests: RunEntry[]): RunSummary {
  const automated = tests.filter((test) => test.project !== 'manual');
  return {
    passed: automated.filter((test) => test.status === 'passed').length,
    failed: automated.filter((test) => !['passed', 'skipped'].includes(test.status)).length,
    skipped: automated.filter((test) => test.status === 'skipped').length,
    manual: tests.length - automated.length
  };
}

function readManifest(runId: string): RunManifest {
  const file = manifestPath(runId);
  if (!fs.existsSync(file)) {
    throw new Error(`No manifest for run ${runId}. Expected runs/${runId}/manifest.json`);
  }
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function writeManifest(runId: string, manifest: RunManifest): string {
  const file = manifestPath(runId);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `${JSON.stringify(manifest, null, 2)}\n`);
  return file;
}

// Newest first, by the createdAt stamp inside each manifest.
function listRunIds(): string[] {
  if (!fs.existsSync(RUNS_DIR)) return [];
  return fs
    .readdirSync(RUNS_DIR)
    .filter((name) => fs.existsSync(manifestPath(name)))
    .map((name) => ({ name, createdAt: readManifest(name).createdAt || '' }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((item) => item.name);
}

export {
  RUNS_DIR,
  newRunId,
  manualRunId,
  summarize,
  readManifest,
  writeManifest,
  listRunIds
};
