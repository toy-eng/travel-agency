import { inject } from '@angular/core';
import { injectMutation } from '@tanstack/angular-query';
import { firstValueFrom } from 'rxjs';
import { SessionService } from '../../core/services/session/session';

export function injectRevokeSessionMutation() {
  const sessionService = inject(SessionService);

  return injectMutation(() => ({
    mutationFn: (sessionId: string) => firstValueFrom(sessionService.deleteSessionById(sessionId)),
  }));
}
