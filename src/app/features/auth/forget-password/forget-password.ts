import {
  ChangeDetectionStrategy,
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
  afterNextRender,
  inject,
  signal,
} from '@angular/core';
import {
  FormField,
  FormRoot,
  email,
  form,
  required,
  schema,
  validate,
} from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { ForgotPasswordService } from '../../../core/services/forgot-password/forgot-password';
import { ToastService } from '../../../core/services/toast/toast';
import { getApiErrorMessage } from '../../../core/utils/api-error';
import { AuthShell } from '../auth-shell/auth-shell';
import { lastValueFrom } from 'rxjs';
import type { Field } from '@angular/forms/signals';
import {
  ForgotPasswordPayload,
  ResetPasswordPayload,
  VerifyResetCodePayload,
} from '../../../core/models/auth.model';

interface EmailStepModel {
  email: string;
}

interface VerifyStepModel {
  code: string;
}

interface ResetPasswordModel {
  newPassword: string;
  confirmPassword: string;
}

const emailStepSchema = schema<EmailStepModel>((path) => {
  required(path.email, { message: 'Email is required.' });
  email(path.email, { message: 'Enter a valid email address.' });
});

const verifyStepSchema = schema<VerifyStepModel>((path) => {
  required(path.code, { message: 'Authentication code is required.' });

  validate(path.code, ({ value }) => {
    const code = value().trim();

    if (!code) {
      return undefined;
    }

    if (!/^[A-Za-z0-9]{6}$/.test(code)) {
      return {
        kind: 'invalidVerificationCode',
        message: 'Enter the 6-character code from your email.',
      };
    }

    return undefined;
  });
});

const resetPasswordSchema = schema<ResetPasswordModel>((path) => {
  required(path.newPassword, { message: 'Password is required.' });
  required(path.confirmPassword, { message: 'Confirm your password.' });

  validate(path.newPassword, ({ value }) => {
    const password = value();

    if (!password) {
      return undefined;
    }

    const errors = [];

    if (password.length < 8) {
      errors.push({
        kind: 'passwordTooShort',
        message: 'Password must be at least 8 characters.',
      });
    }

    if (!/[A-Z]/.test(password)) {
      errors.push({
        kind: 'missingUppercase',
        message: 'Password must include an uppercase letter.',
      });
    }

    if (!/[a-z]/.test(password)) {
      errors.push({
        kind: 'missingLowercase',
        message: 'Password must include a lowercase letter.',
      });
    }

    if (!/\d/.test(password)) {
      errors.push({
        kind: 'missingNumber',
        message: 'Password must include a number.',
      });
    }

    if (!/[^A-Za-z0-9\s]/.test(password)) {
      errors.push({
        kind: 'missingSpecialCharacter',
        message: 'Password must include a special character.',
      });
    }

    return errors.length > 0 ? errors : undefined;
  });

  validate(path.confirmPassword, ({ value, valueOf }) => {
    const confirmPassword = value();

    if (!confirmPassword || confirmPassword === valueOf(path.newPassword)) {
      return undefined;
    }

    return {
      kind: 'passwordsMismatch',
      message: 'Passwords do not match.',
    };
  });
});

@Component({
  selector: 'app-forget-password',
  imports: [RouterLink, AuthShell, FormField, FormRoot],
  templateUrl: './forget-password.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class ForgetPassword {
  private readonly forgotPasswordService = inject(ForgotPasswordService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  constructor() {
    afterNextRender(() => {
      void import('ldrs').then(({ lineSpinner }) => lineSpinner.register());
    });
  }

  readonly step = this.forgotPasswordService.step;
  readonly showPassword = signal(false);
  readonly showConfirmPassword = signal(false);
  readonly loading = signal(false);
  readonly resending = signal(false);

  private readonly emailModel = signal<EmailStepModel>({ email: '' });
  private readonly verifyModel = signal<VerifyStepModel>({ code: '' });
  private readonly resetModel = signal<ResetPasswordModel>({
    newPassword: '',
    confirmPassword: '',
  });

  readonly emailForm = form(this.emailModel, emailStepSchema, {
    submission: {
      action: async (field) => this.submitEmail(field),
    },
  });

  readonly verifyForm = form(this.verifyModel, verifyStepSchema, {
    submission: {
      action: async (field) => this.submitCode(field),
    },
  });

  readonly resetForm = form(this.resetModel, resetPasswordSchema, {
    submission: {
      action: async (field) => this.submitPassword(field),
    },
  });

  private async submitEmail(field: Field<EmailStepModel>): Promise<void> {
    if (field().invalid()) {
      return;
    }

    this.loading.set(true);
    const payload: ForgotPasswordPayload = {
      email: field().value().email,
    };

    try {
      const response = await lastValueFrom(this.forgotPasswordService.forgotPassword(payload));
      this.forgotPasswordService.setEmail(this.emailForm.email().value());
      this.toast.success(response.message || 'A code has been sent to this email.');
    } catch (error: unknown) {
      const message = getApiErrorMessage(error, 'Unable to send reset code. Please try again.');

      this.toast.error(message);
    } finally {
      this.loading.set(false);
    }
  }

  private async submitCode(field: Field<VerifyStepModel>): Promise<void> {
    if (field().invalid()) {
      return;
    }

    this.loading.set(true);
    const { code } = field().value();
    const payload: VerifyResetCodePayload = {
      email: this.forgotPasswordService.email(),
      code,
    };

    try {
      const response = await lastValueFrom(this.forgotPasswordService.verifyResetCode(payload));
      this.forgotPasswordService.setVerifiedCode(code, response.data.resetToken);
    } catch (error: unknown) {
      this.toast.error(getApiErrorMessage(error, 'Unable to verify the code. Please try again.'));
    } finally {
      this.loading.set(false);
    }
  }

  async resendCode(): Promise<void> {
    const email = this.forgotPasswordService.email();

    if (!email || this.resending()) {
      return;
    }

    this.resending.set(true);

    try {
      const response = await lastValueFrom(this.forgotPasswordService.forgotPassword({ email }));

      this.toast.success(response.message || 'A new code has been sent to your email.');
    } catch (error: unknown) {
      this.toast.error(getApiErrorMessage(error, 'Unable to resend the code. Please try again.'));
    } finally {
      this.resending.set(false);
    }
  }

  private async submitPassword(field: Field<ResetPasswordModel>): Promise<void> {
    if (this.resetForm().invalid()) {
      return;
    }

    this.loading.set(true);
    const { newPassword } = field().value();
    const payload: ResetPasswordPayload = {
      email: this.forgotPasswordService.email(),
      resetToken: this.forgotPasswordService.resetToken(),
      newPassword: newPassword,
    };

    try {
      const response = await lastValueFrom(this.forgotPasswordService.resetPassword(payload));
      this.forgotPasswordService.newPassword.set(this.resetForm.newPassword().value());
      this.forgotPasswordService.markCompleted();
      this.toast.success(
        response.message || 'Password reset successful. Try logging in with your new password.',
      );
      await this.router.navigate(['/login']);
    } finally {
      this.loading.set(false);
    }
  }
}
