import { inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { injectQuery } from '@tanstack/angular-query';
import { catchError, firstValueFrom, of, throwError } from 'rxjs';
import { API_BASE_URL } from '../../tokens/api-base-url.token';
import { type User as CurrentUser } from '../../core/models/user';

export function injectCurrentUserQuery() {
  const http = inject(HttpClient);
  const baseUrl = inject(API_BASE_URL);

  return injectQuery(() => ({
    queryKey: ['current-user'],
    queryFn: () =>
      firstValueFrom(
        http
          .get<CurrentUser>(`${baseUrl}/auth/me`, { withCredentials: true })
          .pipe(
            catchError((err: unknown) => {
              // Treat unauthenticated responses as "no active user" rather than a fatal error
              if (err instanceof HttpErrorResponse && (err.status === 401 || err.status === 403)) {
                return of(null);
              }
              return throwError(() => err);
            })
          )
      ),
    staleTime: 5 * 60 * 1000,
    retry: false,
  }));
}