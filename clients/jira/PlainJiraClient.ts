import { adfToText, textToAdf, type AdfNode } from '../../utils/jiraText';
import { redactText } from '../../utils/redact';

// Plain Jira Cloud REST API v3 client. Uses the same env values the README already documents.
export interface JiraIssue {
  key: string;
  summary: string;
  descriptionText: string;
}

// Every tracker used by the scripts implements this.
export interface JiraGateway {
  getIssue(key: string): Promise<JiraIssue>;
  addComment(key: string, text: string): Promise<unknown>;
}

export interface PlainJiraClientOptions {
  baseUrl: string;
  email: string;
  apiToken: string;
  fetchImpl?: typeof globalThis.fetch;
}

interface JiraIssueResponse {
  key: string;
  fields: { summary?: string; description?: AdfNode | null };
}

class PlainJiraClient implements JiraGateway {
  private readonly baseUrl: string;
  private readonly fetchImpl: typeof globalThis.fetch;
  private readonly authHeader: string;

  constructor({ baseUrl, email, apiToken, fetchImpl = globalThis.fetch }: PlainJiraClientOptions) {
    this.baseUrl = baseUrl.replace(/\/+$/, '');
    this.fetchImpl = fetchImpl;
    this.authHeader = `Basic ${Buffer.from(`${email}:${apiToken}`).toString('base64')}`;
  }

  async request<T>(method: string, pathname: string, body?: unknown): Promise<T> {
    const response = await this.fetchImpl(`${this.baseUrl}${pathname}`, {
      method,
      headers: {
        Authorization: this.authHeader,
        Accept: 'application/json',
        'Content-Type': 'application/json'
      },
      body: body === undefined ? undefined : JSON.stringify(body)
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`Jira ${method} ${pathname} failed with HTTP ${response.status}: ${redactText(text).slice(0, 300)}`);
    }

    return (response.status === 204 ? null : await response.json()) as T;
  }

  async getIssue(key: string): Promise<JiraIssue> {
    const data = await this.request<JiraIssueResponse>(
      'GET',
      `/rest/api/3/issue/${encodeURIComponent(key)}?fields=summary,description`
    );
    return {
      key: data.key,
      summary: data.fields.summary || '',
      descriptionText: adfToText(data.fields.description)
    };
  }

  async addComment(key: string, text: string): Promise<unknown> {
    return this.request('POST', `/rest/api/3/issue/${encodeURIComponent(key)}/comment`, {
      body: textToAdf(text)
    });
  }
}

export { PlainJiraClient };
