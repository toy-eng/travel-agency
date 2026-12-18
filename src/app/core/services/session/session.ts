import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { computed, effect, inject, Injectable } from '@angular/core';
import { API_BASE_URL } from '../../../tokens/api-base-url.token';
import { Observable, firstValueFrom, map, tap } from 'rxjs';
import {
  CreateAccountPayload,
  CreateAccountResponse,
  LoginPayload,
  LoginResponse,
} from '../../models/auth.model';
import { QueryClient } from '@tanstack/angular-query';
import { ChangePasswordPayload, UpdateProfilePayload, User } from '../../models/user';
import { injectCurrentUserQuery } from '../../../queries/injectQueries/InjectCurrentUserQuery';
import { SessionExpiryService } from '../session-expiry/session-expiry';

@Injectable({
  providedIn: 'root',
})
export class SessionService {
  private http = inject(HttpClient);
  private apiUrl = inject(API_BASE_URL);
  private queryClient = inject(QueryClient);
  private sessionExpiry = inject(SessionExpiryService);

  createAccount(payload: CreateAccountPayload): Observable<CreateAccountResponse> {
    return this.http.post<CreateAccountResponse>(`${this.apiUrl}/auth/create-account`, payload);
  }

  login(payload: LoginPayload): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.apiUrl}/auth/login`, payload);
  }

  updateProfile(payload: UpdateProfilePayload): Observable<User> {
    return this.http.patch<User | { data: User }>(`${this.apiUrl}/user/me`, payload).pipe(
      map((response) => ('data' in response ? response.data : response)),
      tap((user) => this.queryClient.setQueryData<User | null>(['current-user'], user)),
    );
  }

  changePassword(payload: ChangePasswordPayload): Observable<void> {
    return this.http.patch<void>(`${this.apiUrl}/user/me/password`, payload);
  }

  deleteSessionById(sessionId: string): Observable<void> {
    return this.http.delete<void>(
      `${this.apiUrl}/user/me/sessions/${encodeURIComponent(sessionId)}`,
    );
  }

  clearSessions(): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/user/me/sessions`);
  }

  readonly currentUserQuery = injectCurrentUserQuery();

  readonly user = computed(() => this.currentUserQuery.data() ?? null);
  readonly isUnauthorized = computed(() => {
    return this.isUnauthorizedResponse(this.currentUserQuery.error());
  });
  readonly isAuthenticated = computed(() => this.user() !== null && !this.isUnauthorized());
  readonly isCheckingSession = computed(
    () =>
      this.currentUserQuery.isPending() ||
      (this.currentUserQuery.isFetching() && !this.currentUserQuery.data()),
  );

  constructor() {
    effect(() => {
      if (this.isUnauthorized()) {
        this.sessionExpiry.notifyUnauthorized();
      } else if (this.isAuthenticated()) {
        this.sessionExpiry.markAuthenticated();
      }
    });
  }

  async onLoginSuccess(user: User | null): Promise<void> {
    if (user) {
      this.queryClient.setQueryData<User | null>(['current-user'], user);
    }
    await Promise.all([
      this.queryClient.invalidateQueries({ queryKey: ['current-user'] }),
      this.queryClient.invalidateQueries({ queryKey: ['bookings'] }),
    ]);
  }

  async onLogout(): Promise<void> {
    try {
      await firstValueFrom(this.http.post<void>(`${this.apiUrl}/auth/logout`, null));
    } catch (error: unknown) {
      if (!this.isUnauthorizedResponse(error)) {
        throw error;
      }
    }

    await Promise.all([
      this.queryClient.cancelQueries({ queryKey: ['current-user'] }),
      this.queryClient.cancelQueries({ queryKey: ['bookings'] }),
    ]);

    this.queryClient.setQueryData<User | null>(['current-user'], null);
    this.queryClient.removeQueries({ queryKey: ['bookings'] });
    this.sessionExpiry.dismiss();
  }

  private isUnauthorizedResponse(error: unknown): boolean {
    return error instanceof HttpErrorResponse && (error.status === 401 || error.status === 403);
  }
}
