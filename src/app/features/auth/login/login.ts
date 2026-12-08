import {
  ChangeDetectionStrategy,
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
  afterNextRender,
  signal,
  inject,
} from '@angular/core';
import { form, FormField, required, email, schema, FormRoot } from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { AuthShell } from '../auth-shell/auth-shell';
import { SessionService } from '../../../core/services/session/session';
import { ToastService } from '../../../core/services/toast/toast';
import { getApiErrorMessage } from '../../../core/utils/api-error';
import { lastValueFrom } from 'rxjs';
import { QueryClient } from '@tanstack/angular-query';

interface LoginModel {
  email: string;
  password: string;
}

const loginSchema = schema<LoginModel>((field) => {
  required(field.email, { message: 'Email is required.' });
  email(field.email, { message: 'Enter a valid email address.' });
  required(field.password, { message: 'Password is required.' });
});

@Component({
  selector: 'app-login',
  imports: [RouterLink, AuthShell, FormField, FormRoot],
  templateUrl: './login.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class Login {
  private readonly sessionService = inject(SessionService);
  private readonly toast = inject(ToastService);
  private readonly queryClient = inject(QueryClient);
  private router = inject(Router);

  constructor() {
    afterNextRender(() => {
      void import('ldrs').then(({ lineSpinner }) => lineSpinner.register());
    });
  }

  loginModel = signal<LoginModel>({
    email: '',
    password: '',
  });

  loginForm = form(this.loginModel, loginSchema, {
    submission: {
      action: async (field) => {
        this.loading.set(true);
        const payload = field().value();

        try {
          const response = await lastValueFrom(this.sessionService.login(payload));

          console.log('Login response:', response);
          console.log('Logged-in user:', response.user);
          await this.queryClient.invalidateQueries({ queryKey: ['current-user'] });
          this.toast.success('Logged in successfully. Welcome back!');
          this.router.navigate(['/']);
        } catch (error: unknown) {
          const message = getApiErrorMessage(error, 'Unable to log in. Please try again.');

          this.toast.error(message);
        } finally {
          this.loading.set(false);
        }
      },
    },
  });

  readonly showPassword = signal(false);
  readonly loading = signal<boolean>(false);
}
