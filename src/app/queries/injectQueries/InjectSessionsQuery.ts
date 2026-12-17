import { HttpClient } from '@angular/common/http';
import { inject } from '@angular/core';
import { injectQuery } from '@tanstack/angular-query';
import { firstValueFrom, map } from 'rxjs';
import { type UserSession } from '../../core/models/user';
import { API_BASE_URL } from '../../tokens/api-base-url.token';

interface SessionsResponse {
  data: UserSession[];
}

export function injectSessionsQuery() {
  const http = inject(HttpClient);
  const baseUrl = inject(API_BASE_URL);

  return injectQuery(() => ({
    queryKey: ['sessions'],
    queryFn: () =>
      firstValueFrom(
        http
          .get<SessionsResponse>(`${baseUrl}/user/me/sessions`, {
            withCredentials: true,
          })
          .pipe(map((response) => response.data)),
      ),
    staleTime: 5 * 60 * 1000,
    refetchOnMount: 'always',
    retry: false,
  }));
}
