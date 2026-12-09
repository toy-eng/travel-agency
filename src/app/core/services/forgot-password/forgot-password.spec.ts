import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';

import { ForgotPasswordService } from './forgot-password';

describe('ForgotPasswordService', () => {
  let service: ForgotPasswordService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ForgotPasswordService);
  });

  it('starts the flow at the email step', () => {
    expect(service.step()).toBe('email');
    expect(service.email()).toBe('');
    expect(service.code()).toBe('');
    expect(service.resetToken()).toBe('');
    expect(service.newPassword()).toBe('');
  });

  it('stores the email and advances to verification', () => {
    service.setEmail('  traveller@example.com  ');

    expect(service.email()).toBe('traveller@example.com');
    expect(service.step()).toBe('verify');
  });

  it('stores the verified code and reset token before password reset', () => {
    service.setVerifiedCode(' 482915 ', ' rst_123 ');

    expect(service.code()).toBe('482915');
    expect(service.resetToken()).toBe('rst_123');
    expect(service.step()).toBe('reset');
  });

  it('marks the flow complete and clears sensitive values', () => {
    service.setVerifiedCode('482915', 'rst_123');
    service.newPassword.set('N3wS3cure!pass');

    service.markCompleted();

    expect(service.step()).toBe('completed');
    expect(service.code()).toBe('');
    expect(service.resetToken()).toBe('');
    expect(service.newPassword()).toBe('');
  });

  it('resets every field in the flow', () => {
    service.setEmail('traveller@example.com');
    service.setVerifiedCode('482915', 'rst_123');
    service.newPassword.set('N3wS3cure!pass');

    service.resetFlow();

    expect(service.step()).toBe('email');
    expect(service.email()).toBe('');
    expect(service.code()).toBe('');
    expect(service.resetToken()).toBe('');
    expect(service.newPassword()).toBe('');
  });
});
