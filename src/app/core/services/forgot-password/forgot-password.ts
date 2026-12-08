import { effect, Injectable, signal } from '@angular/core';

export type ForgotPasswordStep = 'email' | 'verify' | 'reset' | 'completed';

@Injectable({
  providedIn: 'root',
})
export class ForgotPasswordService {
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
}
