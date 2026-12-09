import { HttpClient } from '@angular/common/http';
import { effect, inject, Injectable, signal } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../../../tokens/api-base-url.token';
import {
  ForgotPasswordPayload,
  ForgotPasswordResponse,
  ResetPasswordPayload,
  ResetPasswordResponse,
  VerifyResetCodePayload,
  VerifyResetCodeResponse,
} from '../../models/auth.model';

export type ForgotPasswordStep = 'email' | 'verify' | 'reset' | 'completed';

@Injectable({
  providedIn: 'root',
})
export class ForgotPasswordService {
  private http = inject(HttpClient);
  private apiUrl = inject(API_BASE_URL);

  readonly email = signal('');
  readonly code = signal('');
  readonly resetToken = signal('');
  readonly step = signal<ForgotPasswordStep>('email');
  readonly newPassword = signal('');

  constructor() {
    effect(() => {
      console.log('[ForgotPasswordFlow]', {
        email: this.email(),
        code: this.code(),
        resetToken: this.resetToken(),
        step: this.step(),
        newPassword: this.newPassword(),
      });
    });
  }

  setEmail(email: string): void {
    this.email.set(email.trim());
    this.code.set('');
    this.resetToken.set('');
    this.newPassword.set('');
    this.step.set('verify');
  }

  setVerifiedCode(code: string, resetToken: string): void {
    this.code.set(code.trim());
    this.resetToken.set(resetToken.trim());
    this.newPassword.set('');
    this.step.set('reset');
  }

  markCompleted(): void {
    this.code.set('');
    this.resetToken.set('');
    this.newPassword.set('');
    this.step.set('completed');
  }

  goToStep(step: ForgotPasswordStep): void {
    this.step.set(step);
  }

  resetFlow(): void {
    this.email.set('');
    this.code.set('');
    this.resetToken.set('');
    this.step.set('email');
    this.newPassword.set('');
  }

  forgotPassword(payload: ForgotPasswordPayload): Observable<ForgotPasswordResponse> {
    return this.http.post<ForgotPasswordResponse>(`${this.apiUrl}/auth/forgot-password`, payload);
  }

  verifyResetCode(payload: VerifyResetCodePayload): Observable<VerifyResetCodeResponse> {
    return this.http.post<VerifyResetCodeResponse>(
      `${this.apiUrl}/auth/verify-reset-code`,
      payload,
    );
  }

  resetPassword(payload: ResetPasswordPayload): Observable<ResetPasswordResponse> {
    return this.http.post<ResetPasswordResponse>(`${this.apiUrl}/auth/reset-password`, payload);
  }
}
