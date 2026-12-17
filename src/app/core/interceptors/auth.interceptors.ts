import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { SessionExpiryService } from '../services/session-expiry/session-expiry';

const AUTH_ENDPOINTS = [
  '/auth/login',
  '/auth/create-account',
  '/auth/forgot-password',
  '/auth/verify-reset-code',
  '/auth/reset-password',
  '/auth/logout',
];

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const sessionExpiry = inject(SessionExpiryService);
  // Cookie-based auth requires credentials on both the login response and
  // every authenticated follow-up request.
  const apiReq = req.clone({
    url: req.url.startsWith('http') ? req.url : `${environment.apiUrl}/${req.url}`,
    withCredentials: true,
  });

  return next(apiReq).pipe(
    catchError((error: unknown) => {
      const isUnauthorized =
        error instanceof HttpErrorResponse && (error.status === 401 || error.status === 403);
      const isAuthEndpoint = AUTH_ENDPOINTS.some((path) => apiReq.url.includes(path));

      if (isUnauthorized && !isAuthEndpoint) {
        sessionExpiry.notifyUnauthorized();
      }

      return throwError(() => error);
    }),
  );
};
