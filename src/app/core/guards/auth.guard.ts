import { inject } from '@angular/core';
import { type CanActivateFn, Router } from '@angular/router';
import { SessionExpiryService } from '../services/session-expiry/session-expiry';
import { SessionService } from '../services/session/session';

export const authGuard: CanActivateFn = async () => {
  const sessionService = inject(SessionService);
  const sessionExpiry = inject(SessionExpiryService);
  const router = inject(Router);

  await sessionService.currentUserQuery.refetch().catch(() => undefined);

  if (sessionService.isAuthenticated() && !sessionService.isUnauthorized()) {
    return true;
  }

  if (sessionService.isUnauthorized()) {
    sessionExpiry.requireAuthentication();
    return router.createUrlTree(['/']);
  }

  return router.createUrlTree(['/login']);
};
