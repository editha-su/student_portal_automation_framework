import type { APIRequestContext, TestInfo } from '@playwright/test';
import { callApiWithReport, type ApiCallResult } from '../utils/apiReporter';

export interface UserInput {
  firstName?: string;
  lastName?: string;
  age?: number;
}

export interface User extends UserInput {
  id: number;
  isDeleted?: boolean;
}

class UserApiClient {
  private readonly request: APIRequestContext;
  private readonly testInfo: TestInfo;

  constructor({ request, testInfo }: { request: APIRequestContext; testInfo: TestInfo }) {
    this.request = request;
    this.testInfo = testInfo;
  }

  async createUser(data: UserInput): Promise<ApiCallResult<User>> {
    return callApiWithReport<User>({
      requestContext: this.request,
      method: 'POST',
      url: '/users/add',
      headers: { 'Content-Type': 'application/json' },
      data,
      testInfo: this.testInfo,
      name: 'api-user-create'
    });
  }

  async getUser(id: number): Promise<ApiCallResult<User>> {
    return callApiWithReport<User>({
      requestContext: this.request,
      method: 'GET',
      url: `/users/${id}`,
      testInfo: this.testInfo,
      name: 'api-user-read'
    });
  }

  async updateUser(id: number, data: UserInput): Promise<ApiCallResult<User>> {
    return callApiWithReport<User>({
      requestContext: this.request,
      method: 'PUT',
      url: `/users/${id}`,
      headers: { 'Content-Type': 'application/json' },
      data,
      testInfo: this.testInfo,
      name: 'api-user-update'
    });
  }

  async deleteUser(id: number): Promise<ApiCallResult<User>> {
    return callApiWithReport<User>({
      requestContext: this.request,
      method: 'DELETE',
      url: `/users/${id}`,
      testInfo: this.testInfo,
      name: 'api-user-delete'
    });
  }
}

export { UserApiClient };
