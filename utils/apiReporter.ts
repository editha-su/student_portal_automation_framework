import type { APIRequestContext, APIResponse, TestInfo } from '@playwright/test';
import { getSensitiveValues, redactText, sanitizeValue } from './redact';

export interface RetryPolicy {
  enabled: boolean;
  maxAttempts: number;
  backoffMs: number;
  retryOnNetworkError: boolean;
}

export interface ApiCallOptions {
  requestContext: APIRequestContext;
  method: string;
  url: string;
  testInfo: TestInfo;
  name: string;
  headers?: Record<string, string>;
  params?: Record<string, string | number | boolean>;
  data?: unknown;
  retryPolicy?: RetryPolicy;
}

export interface ApiCallResult<TBody> {
  response: APIResponse;
  body: TBody;
  metrics: {
    attempts: number;
    totalDurationMs: number;
    finalAttemptDurationMs: number;
  };
}

interface AttemptRecord {
  attempt: number;
  durationMs: number;
  status: number | null;
  ok: boolean;
  retryTriggered: boolean;
  error?: string;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isRetryableStatus(status: number): boolean {
  return status >= 500 && status < 600;
}

function toInt(value: unknown, fallback: number): number {
  const parsed = Number.parseInt(String(value), 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function getRetryPolicy(): RetryPolicy {
  const testEnv = String(process.env.TEST_ENV || 'local').toLowerCase();
  const isProd = testEnv === 'prod' || testEnv === 'production';

  const explicitlyEnabled = String(process.env.API_RETRY_ENABLED || '').toLowerCase() === 'true';
  const maxAttempts = Math.max(1, toInt(process.env.API_RETRY_MAX_ATTEMPTS, 2));
  const backoffMs = Math.max(0, toInt(process.env.API_RETRY_BACKOFF_MS, 300));

  return {
    enabled: !isProd && explicitlyEnabled,
    maxAttempts,
    backoffMs,
    retryOnNetworkError: true
  };
}

// TBody describes the expected response shape. It is not checked at runtime.
async function callApiWithReport<TBody = unknown>({
  requestContext,
  method,
  url,
  testInfo,
  name,
  headers,
  params,
  data,
  retryPolicy
}: ApiCallOptions): Promise<ApiCallResult<TBody>> {
  const policy = retryPolicy || getRetryPolicy();
  const attemptsLimit = policy.enabled ? policy.maxAttempts : 1;

  const startedAt = Date.now();
  const sensitiveValues = getSensitiveValues();
  const attempts: AttemptRecord[] = [];
  let lastError: unknown;

  for (let attempt = 1; attempt <= attemptsLimit; attempt += 1) {
    const attemptStart = Date.now();

    try {
      const response = await requestContext.fetch(url, {
        method,
        headers,
        params,
        data
      });

      const durationMs = Date.now() - attemptStart;
      attempts.push({
        attempt,
        durationMs,
        status: response.status(),
        ok: response.ok(),
        retryTriggered: isRetryableStatus(response.status()) && attempt < attemptsLimit
      });

      if (isRetryableStatus(response.status()) && attempt < attemptsLimit) {
        await sleep(policy.backoffMs * attempt);
        continue;
      }

      const fullUrl = redactText(response.url());
      const requestPayload = {
        method,
        url: fullUrl,
        relativeUrl: redactText(url),
        headers: sanitizeValue(headers || {}, sensitiveValues),
        params: sanitizeValue(params || {}, sensitiveValues),
        body: sanitizeValue(data || {}, sensitiveValues),
        retryPolicy: policy
      };

      const responseBodyText = await response.text();
      let parsedBody: unknown = responseBodyText;
      try {
        parsedBody = JSON.parse(responseBodyText);
      } catch {
        // Keep raw text when response is not JSON.
      }

      const responsePayload = {
        url: fullUrl,
        status: response.status(),
        statusText: response.statusText(),
        ok: response.ok(),
        headers: sanitizeValue(response.headers(), sensitiveValues),
        body: sanitizeValue(parsedBody, sensitiveValues),
        metrics: {
          attempts,
          totalDurationMs: Date.now() - startedAt,
          finalAttemptDurationMs: durationMs
        }
      };

      await testInfo.attach(`${name}-request.json`, {
        body: Buffer.from(JSON.stringify(requestPayload, null, 2)),
        contentType: 'application/json'
      });

      await testInfo.attach(`${name}-response.json`, {
        body: Buffer.from(JSON.stringify(responsePayload, null, 2)),
        contentType: 'application/json'
      });

      return {
        response,
        body: parsedBody as TBody,
        metrics: {
          attempts: attempts.length,
          totalDurationMs: Date.now() - startedAt,
          finalAttemptDurationMs: durationMs
        }
      };
    } catch (error) {
      const durationMs = Date.now() - attemptStart;
      attempts.push({
        attempt,
        durationMs,
        status: null,
        ok: false,
        retryTriggered: policy.retryOnNetworkError && attempt < attemptsLimit,
        error: redactText(String((error as Error).message || error))
      });

      lastError = error;

      if (!(policy.retryOnNetworkError && attempt < attemptsLimit)) {
        break;
      }

      await sleep(policy.backoffMs * attempt);
    }
  }

  const failPayload = {
    method,
    relativeUrl: redactText(url),
    retryPolicy: policy,
    attempts,
    error: redactText(String((lastError as Error | undefined)?.message || lastError || 'Unknown network error'))
  };

  await testInfo.attach(`${name}-failure.json`, {
    body: Buffer.from(JSON.stringify(failPayload, null, 2)),
    contentType: 'application/json'
  });

  throw lastError;
}

export {
  callApiWithReport
};
