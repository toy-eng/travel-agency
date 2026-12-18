import { HttpClient } from '@angular/common/http';
import { inject } from '@angular/core';
import { injectMutation } from '@tanstack/angular-query';
import { firstValueFrom } from 'rxjs';
import { API_BASE_URL } from '../../tokens/api-base-url.token';

export function injectRevokeSessionMutation() {
  const http = inject(HttpClient);
  const baseUrl = inject(API_BASE_URL);

  return injectMutation(() => ({
    mutationFn: (sessionId: string) =>
      firstValueFrom(
        http.delete<void>(`${baseUrl}/user/me/sessions/${encodeURIComponent(sessionId)}`, {
          withCredentials: true,
        }),
      ),
  }));
}
