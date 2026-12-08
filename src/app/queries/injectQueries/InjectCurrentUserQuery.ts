import { inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { injectQuery } from '@tanstack/angular-query';
import { firstValueFrom, map } from 'rxjs';
import { API_BASE_URL } from '../../tokens/api-base-url.token';
import { type User as CurrentUser } from '../../core/models/user';

interface CurrentUserResponse {
  data: CurrentUser;
}

export function injectCurrentUserQuery() {
  const http = inject(HttpClient);
  const baseUrl = inject(API_BASE_URL);

  return injectQuery(() => ({
    queryKey: ['current-user'],
    queryFn: () =>
      firstValueFrom(
        http
          .get<CurrentUserResponse>(`${baseUrl}/user/me`, { withCredentials: true })
          .pipe(map((response) => response.data)),
      ),
    staleTime: 5 * 60 * 1000,
    //This allows the cookie to be involved in the new fetch that will be triggered when the page is refreshed. INstead cookie turning out to be null during ssr/prerendering
    refetchOnMount: 'always',
    retry: false,
  }));
}
