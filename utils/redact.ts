// Shared redaction rules. Used by the API reporter (request/response attachments),
// the run manifest reporter and the Jira/BrowserStack scripts so secrets never reach
// attachments, manifests or Jira comments.

const SENSITIVE_KEY_PARTS = [
  'username',
  'email',
  'password',
  'token',
  'authorization',
  'cookie',
  'set-cookie',
  'secret',
  'session',
  'apikey',
  'api-key',
  'accesskey'
];

// Any variable named like WEB_ADMIN_PASSWORD or API_LOGIN_USERNAME is a credential, so new test accounts are covered
// automatically. The prefix is required: Windows sets a plain USERNAME that must not be replaced in file paths.
const SENSITIVE_ENV_NAME = /_(?:USERNAME|PASSWORD|EMAIL|TOKEN|SECRET|ACCESS_KEY|API_KEY)$/i;

// Replacing one or two characters would garble the whole report.
const MIN_SENSITIVE_LENGTH = 3;

function getSensitiveValues(): string[] {
  const values = new Set<string>();
  for (const [name, value] of Object.entries(process.env)) {
    if (!value || value.length < MIN_SENSITIVE_LENGTH || !SENSITIVE_ENV_NAME.test(name)) continue;
    values.add(value);
    // The same value as it appears inside a URL or a quoted string.
    values.add(encodeURIComponent(value));
    values.add(JSON.stringify(value).slice(1, -1));
  }
  // Longest first, so a value that contains another one is replaced whole.
  return [...values].sort((a, b) => b.length - a.length);
}

function shouldRedactKey(key: string): boolean {
  const keyLower = String(key).toLowerCase();
  return SENSITIVE_KEY_PARTS.some((part) => keyLower.includes(part));
}

function redactTokenLikeStrings(value: string): string {
  let output = value;
  output = output.replace(/bearer\s+[a-z0-9\-._~+/]+=*/gi, 'Bearer [REDACTED]');
  output = output.replace(/\beyJ[A-Za-z0-9._-]+\b/g, '[REDACTED_JWT]');
  return output;
}

function sanitizeValue(value: unknown, sensitiveValues: string[], parentKey = ''): unknown {
  if (shouldRedactKey(parentKey)) {
    return '[REDACTED]';
  }

  if (typeof value === 'string') {
    let sanitized = redactTokenLikeStrings(value);
    for (const secret of sensitiveValues) {
      sanitized = sanitized.split(secret).join('[REDACTED]');
    }
    return sanitized;
  }

  if (Array.isArray(value)) {
    return value.map((item) => sanitizeValue(item, sensitiveValues, parentKey));
  }

  if (value && typeof value === 'object') {
    const output: Record<string, unknown> = {};
    for (const [key, nested] of Object.entries(value)) {
      output[key] = sanitizeValue(nested, sensitiveValues, key);
    }
    return output;
  }

  return value;
}

// Plain-text variant for error messages and Jira/manifest free text.
function redactText(value: string): string;
function redactText(value: string | null | undefined): string | null | undefined;
function redactText(value: string | null | undefined): string | null | undefined {
  if (value === null || value === undefined) return value;
  let output = redactTokenLikeStrings(String(value));
  for (const secret of getSensitiveValues()) {
    output = output.split(secret).join('[REDACTED]');
  }
  return output;
}

export {
  getSensitiveValues,
  shouldRedactKey,
  redactTokenLikeStrings,
  sanitizeValue,
  redactText
};
