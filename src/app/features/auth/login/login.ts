import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { form, FormField, required, email, schema, FormRoot } from '@angular/forms/signals';
import { RouterLink } from '@angular/router';
import { AuthShell } from '../auth-shell/auth-shell';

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
})
export class Login {
  loginModel = signal<LoginModel>({
    email: '',
    password: '',
  });

  loginForm = form(this.loginModel, loginSchema, {
    submission: {
      action: async () => undefined,
    },
  });
}
