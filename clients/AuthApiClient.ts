import type { APIRequestContext, TestInfo } from '@playwright/test';
import { callApiWithReport, type ApiCallResult } from '../utils/apiReporter';

export interface LoginCredentials {
  username: string;
  password: string;
}

export interface LoginResponse {
  accessToken?: string;
  refreshToken?: string;
  username?: string;
  message?: string;
}

class AuthApiClient {
  private readonly request: APIRequestContext;
  private readonly testInfo: TestInfo;

  constructor({ request, testInfo }: { request: APIRequestContext; testInfo: TestInfo }) {
    this.request = request;
    this.testInfo = testInfo;
  }

  async login({ username, password }: LoginCredentials): Promise<ApiCallResult<LoginResponse>> {
    return callApiWithReport<LoginResponse>({
      requestContext: this.request,
      method: 'POST',
      url: '/auth/login',
      headers: { 'Content-Type': 'application/json' },
      data: { username, password },
      testInfo: this.testInfo,
      name: 'api-login'
    });
  }
}

export { AuthApiClient };
