import fs from 'fs';
import type { Reporter, TestCase, TestError, TestResult, TestStep } from '@playwright/test/reporter';
import { redactText } from '../utils/redact';

// Playwright records typed values in step titles (Fill "...") and in assertion errors.
// Reporters share the same result objects and run in config order, so this one must stay FIRST in
// playwright.config.ts: it cleans the results before the list, HTML, Allure and manifest reporters read them.

const TEXT_CONTENT = /^text\/|json|xml|markdown/i;

function redactError(error: TestError | undefined): void {
  if (!error) return;
  error.message = redactText(error.message) as string | undefined;
  error.stack = redactText(error.stack) as string | undefined;
  error.snippet = redactText(error.snippet) as string | undefined;
  error.value = redactText(error.value) as string | undefined;
  redactError(error.cause);
}

function redactStep(step: TestStep): void {
  // The title is readonly in the types only.
  (step as { title: string }).title = redactText(step.title);
  redactError(step.error);
}

function redactAttachment(attachment: TestResult['attachments'][number]): void {
  if (!TEXT_CONTENT.test(attachment.contentType)) return;
  if (attachment.body) {
    attachment.body = Buffer.from(redactText(attachment.body.toString('utf8')));
  }
  if (attachment.path && fs.existsSync(attachment.path)) {
    const original = fs.readFileSync(attachment.path, 'utf8');
    const redacted = redactText(original);
    if (redacted !== original) fs.writeFileSync(attachment.path, redacted);
  }
}

function redactOutput(chunks: (string | Buffer)[]): void {
  chunks.forEach((chunk, index) => {
    chunks[index] = redactText(chunk.toString());
  });
}

class RedactionReporter implements Reporter {
  printsToStdio(): boolean {
    return false;
  }

  onStepBegin(_test: TestCase, _result: TestResult, step: TestStep): void {
    redactStep(step);
  }

  onStepEnd(_test: TestCase, _result: TestResult, step: TestStep): void {
    redactStep(step);
  }

  onTestEnd(_test: TestCase, result: TestResult): void {
    redactError(result.error);
    result.errors.forEach(redactError);
    result.attachments.forEach(redactAttachment);
    redactOutput(result.stdout);
    redactOutput(result.stderr);
  }

  onError(error: TestError): void {
    redactError(error);
  }
}

export default RedactionReporter;
