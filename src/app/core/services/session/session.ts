import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { computed, inject, Injectable } from '@angular/core';
import { API_BASE_URL } from '../../../tokens/api-base-url.token';
import { Observable } from 'rxjs';
import {
  CreateAccountPayload,
  CreateAccountResponse,
  LoginPayload,
  LoginResponse,
} from '../../models/auth.model';
import { QueryClient } from '@tanstack/angular-query';
import { User } from '../../models/user';
import { injectCurrentUserQuery } from '../../../queries/injectQueries/InjectCurrentUserQuery';

@Injectable({
  providedIn: 'root',
})
export class SessionService {
  private http = inject(HttpClient);
  private apiUrl = inject(API_BASE_URL);
  private queryClient = inject(QueryClient);

  createAccount(payload: CreateAccountPayload): Observable<CreateAccountResponse> {
    return this.http.post<CreateAccountResponse>(`${this.apiUrl}/auth/create-account`, payload);
  }

  login(payload: LoginPayload): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.apiUrl}/auth/login`, payload);
  }

  readonly currentUserQuery = injectCurrentUserQuery();

  readonly user = computed(() => this.currentUserQuery.data() ?? null);
  readonly isUnauthorized = computed(() => {
    const error = this.currentUserQuery.error();

    return error instanceof HttpErrorResponse && (error.status === 401 || error.status === 403);
  });
  readonly isAuthenticated = computed(() => this.user() !== null && !this.isUnauthorized());
  readonly isCheckingSession = computed(
    () =>
      this.currentUserQuery.isPending() ||
      (this.currentUserQuery.isFetching() && !this.currentUserQuery.data()),
  );

  async onLoginSuccess(user: User | null): Promise<void> {
    if (user) {
      this.queryClient.setQueryData<User | null>(['current-user'], user);
    }
    await Promise.all([
      this.queryClient.invalidateQueries({ queryKey: ['current-user'] }),
      this.queryClient.invalidateQueries({ queryKey: ['bookings'] }),
    ]);
  }

  onLogout(): void {
    this.queryClient.setQueryData<User | null>(['current-user'], null);
    this.queryClient.removeQueries({ queryKey: ['bookings'] });
  }
}
