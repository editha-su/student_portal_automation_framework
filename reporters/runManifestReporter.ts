import fs from 'fs';
import path from 'path';
import type { FullConfig, Reporter, TestCase, TestResult } from '@playwright/test/reporter';
import { ROOT } from '../utils/caseStore';
import { newRunId, summarize, writeManifest, type RunEntry, type RunManifest } from '../utils/runs';
import { redactText } from '../utils/redact';
import { BROWSERSTACK_SESSION_ATTACHMENT, type BrowserStackSessionDetails } from '../utils/browserStack';

function annotationValue(annotations: TestResult['annotations'], type: string): string | null {
  const found = annotations.find((annotation) => annotation.type === type);
  return found ? found.description || null : null;
}

function readBrowserStackSessionUrl(attachments: TestResult['attachments']): string | null {
  const attachment = attachments.find((item) => item.name === BROWSERSTACK_SESSION_ATTACHMENT && item.path);
  if (!attachment?.path) return null;
  try {
    const details: BrowserStackSessionDetails = JSON.parse(fs.readFileSync(attachment.path, 'utf8'));
    return details.browser_url || details.public_url || null;
  } catch {
    return null;
  }
}

// Writes runs/<runId>/manifest.json once the run ends.
// The manifest is the record that jira:report reads. Paths are relative to the repo.
class RunManifestReporter implements Reporter {
  private readonly startedAt: Date;
  private readonly runId: string;
  private target: string | null;
  private readonly entries: RunEntry[];

  constructor() {
    this.startedAt = new Date();
    this.runId = newRunId(this.startedAt);
    this.target = null;
    this.entries = [];
  }

  onBegin(config: FullConfig): void {
    this.target = config.metadata?.webBaseUrl || null;
  }

  onTestEnd(test: TestCase, result: TestResult): void {
    const attachments = result.attachments.map((item) => ({
      name: item.name,
      path: item.path ? path.relative(ROOT, item.path) : null,
      contentType: item.contentType
    }));
    const pathOf = (name: string) => attachments.find((item) => item.name === name)?.path ?? null;

    this.entries.push({
      caseId: annotationValue(result.annotations, 'case'),
      jiraKey: annotationValue(result.annotations, 'jiraKey'),
      reviewStatus: annotationValue(result.annotations, 'reviewStatus'),
      title: test.title,
      project: test.parent.project()?.name || 'unknown',
      status: result.status,
      retry: result.retry,
      durationMs: result.duration,
      evidence: {
        attachments: attachments.filter((item) => item.path && !['trace', 'video'].includes(item.name)),
        trace: pathOf('trace'),
        video: pathOf('video'),
        browserstackSessionUrl: readBrowserStackSessionUrl(result.attachments)
      },
      error: result.error?.message ? redactText(result.error.message) : null
    });
  }

  onEnd(): void {
    // A list-only or filtered-out run has no results. Writing it would make it the "latest run" for jira:report.
    if (this.entries.length === 0) return;

    const manifest: RunManifest = {
      runId: this.runId,
      createdAt: this.startedAt.toISOString(),
      kind: 'automated',
      target: this.target,
      summary: summarize(this.entries),
      tests: this.entries
    };
    const file = writeManifest(this.runId, manifest);
    console.log(`Run manifest written: ${path.relative(ROOT, file)}`);
  }
}

export default RunManifestReporter;
