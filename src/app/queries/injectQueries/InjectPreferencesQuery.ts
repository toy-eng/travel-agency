import { HttpClient } from '@angular/common/http';
import { inject } from '@angular/core';
import { injectQuery } from '@tanstack/angular-query';
import { firstValueFrom, map } from 'rxjs';
import { type UserPreferences } from '../../core/models/user';
import { API_BASE_URL } from '../../tokens/api-base-url.token';

interface PreferencesResponse {
  data: UserPreferences;
}

export function injectPreferencesQuery() {
  const http = inject(HttpClient);
  const baseUrl = inject(API_BASE_URL);

  return injectQuery(() => ({
    queryKey: ['preferences'],
    queryFn: () =>
      firstValueFrom(
        http
          .get<PreferencesResponse>(`${baseUrl}/user/me/preferences`, {
            withCredentials: true,
          })
          .pipe(map((response) => response.data)),
      ),
    staleTime: 5 * 60 * 1000,
    refetchOnMount: 'always',
    retry: false,
  }));
}
