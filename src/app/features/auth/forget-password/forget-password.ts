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
import { AuthShell } from '../auth-shell/auth-shell';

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
  private readonly forgotPassword = inject(ForgotPasswordService);
  private readonly router = inject(Router);

  constructor() {
    afterNextRender(() => {
      void import('ldrs').then(({ lineSpinner }) => lineSpinner.register());
    });
  }

  readonly step = this.forgotPassword.step;
  readonly showPassword = signal(false);
  readonly showConfirmPassword = signal(false);
  readonly loading = signal(false);

  private readonly emailModel = signal<EmailStepModel>({ email: '' });
  private readonly verifyModel = signal<VerifyStepModel>({ code: '' });
  private readonly resetModel = signal<ResetPasswordModel>({
    newPassword: '',
    confirmPassword: '',
  });

  readonly emailForm = form(this.emailModel, emailStepSchema, {
    submission: {
      action: async () => this.submitEmail(),
    },
  });

  readonly verifyForm = form(this.verifyModel, verifyStepSchema, {
    submission: {
      action: async () => this.submitCode(),
    },
  });

  readonly resetForm = form(this.resetModel, resetPasswordSchema, {
    submission: {
      action: async () => this.submitPassword(),
    },
  });

  private async submitEmail(): Promise<void> {
    if (this.emailForm.email().invalid()) {
      return;
    }

    this.loading.set(true);

    try {
      this.forgotPassword.setEmail(this.emailForm.email().value());
    } finally {
      this.loading.set(false);
    }
  }

  private async submitCode(): Promise<void> {
    if (this.verifyForm.code().invalid()) {
      return;
    }

    this.loading.set(true);

    try {
      this.forgotPassword.setVerifiedCode(
        this.verifyForm.code().value(),
        this.forgotPassword.resetToken(),
      );
    } finally {
      this.loading.set(false);
    }
  }

  private async submitPassword(): Promise<void> {
    if (this.resetForm().invalid()) {
      return;
    }

    this.loading.set(true);

    try {
      this.forgotPassword.newPassword.set(this.resetForm.newPassword().value());
      this.forgotPassword.markCompleted();
      await this.router.navigate(['/login']);
    } finally {
      this.loading.set(false);
    }
  }
}
