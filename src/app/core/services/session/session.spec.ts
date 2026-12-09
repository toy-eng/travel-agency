import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideTanStackQuery, QueryClient } from '@tanstack/angular-query';

import { environment } from '../../../../environments/environment';
import type { User } from '../../models/user';
import { SessionService } from './session';

describe('SessionService', () => {
  let service: SessionService;
  let http: HttpTestingController;
  let queryClient: QueryClient;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideTanStackQuery(() => new QueryClient()),
      ],
    });
    service = TestBed.inject(SessionService);
    http = TestBed.inject(HttpTestingController);
    queryClient = TestBed.inject(QueryClient);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('revokes the session before clearing local auth state', async () => {
    const user = { id: 'user-1', email: 'ada@example.com' } as User;
    queryClient.setQueryData(['current-user'], user);
    queryClient.setQueryData(['bookings'], [{ id: 'booking-1' }]);

    const logout = service.onLogout();
    const request = http.expectOne(`${environment.apiUrl}/auth/logout`);

    expect(request.request.method).toBe('POST');
    expect(request.request.body).toBeNull();

    request.flush(null, { status: 204, statusText: 'No Content' });
    await logout;

    expect(queryClient.getQueryData(['current-user'])).toBeNull();
    expect(queryClient.getQueryData(['bookings'])).toBeUndefined();
  });

  it('treats an unauthorized logout response as an ended session', async () => {
    queryClient.setQueryData(['current-user'], { id: 'user-1' } as User);

    const logout = service.onLogout();
    const request = http.expectOne(`${environment.apiUrl}/auth/logout`);

    request.flush(null, { status: 401, statusText: 'Unauthorized' });
    await expect(logout).resolves.toBeUndefined();

    expect(queryClient.getQueryData(['current-user'])).toBeNull();
  });

  it('keeps local auth state when the logout request fails', async () => {
    const user = { id: 'user-1', email: 'ada@example.com' } as User;
    const bookings = [{ id: 'booking-1' }];
    queryClient.setQueryData(['current-user'], user);
    queryClient.setQueryData(['bookings'], bookings);

    const logout = service.onLogout();
    const request = http.expectOne(`${environment.apiUrl}/auth/logout`);

    request.flush(
      { success: false, message: 'Logout failed.', code: 'SERVER_ERROR' },
      { status: 500, statusText: 'Server Error' },
    );

    await expect(logout).rejects.toBeInstanceOf(HttpErrorResponse);
    expect(queryClient.getQueryData(['current-user'])).toEqual(user);
    expect(queryClient.getQueryData(['bookings'])).toEqual(bookings);
  });
});
