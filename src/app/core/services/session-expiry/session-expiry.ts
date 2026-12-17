import { Injectable, signal } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class SessionExpiryService {
  private readonly _expired = signal(false);
  private readonly _hadSession = signal(false);

  readonly expired = this._expired.asReadonly();

  markAuthenticated(): void {
    this._hadSession.set(true);
    this._expired.set(false);
  }

  notifyUnauthorized(): void {
    if (this._hadSession()) {
      this._expired.set(true);
    }
  }

  requireAuthentication(): void {
    this._expired.set(true);
  }

  dismiss(): void {
    this._hadSession.set(false);
    this._expired.set(false);
  }
}
