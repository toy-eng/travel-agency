import { inject } from '@angular/core';
import { type CanActivateFn, Router } from '@angular/router';
import { SessionService } from '../services/session/session';

export const accountGuard: CanActivateFn = async () => {
  const sessionService = inject(SessionService);
  const router = inject(Router);

  await sessionService.currentUserQuery.refetch().catch(() => undefined);

  const canAccessAccount = sessionService.isAuthenticated() && !sessionService.isUnauthorized();

  return canAccessAccount ? true : router.createUrlTree(['/login']);
};
