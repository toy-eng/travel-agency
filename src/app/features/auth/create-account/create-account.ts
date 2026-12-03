import {
  ChangeDetectionStrategy,
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
  ElementRef,
  HostListener,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import {
  FormField,
  FormRoot,
  email,
  form,
  maxLength,
  minLength,
  required,
  schema,
  validate,
} from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import type {
  CreateAccountModel,
  CreateAccountPayload,
  PasswordRequirement,
} from '../../../core/models/auth.model';
import { COUNTRIES, type CountryOption } from '../../../../data/telecode';
import { AuthShell } from '../auth-shell/auth-shell';
import { SessionService } from '../../../core/services/session/session';
import { ToastService } from '../../../core/services/toast/toast';
import { getApiErrorMessage } from '../../../core/utils/api-error';
import { lastValueFrom } from 'rxjs';

const registerSchema = schema<CreateAccountModel>((path) => {
  required(path.firstName, { message: 'First name is required.' });
  required(path.lastName, { message: 'Last name is required.' });
  required(path.countryIso2, { message: 'Country code is required.' });
  required(path.phoneNumber, { message: 'Phone number is required.' });
  minLength(path.phoneNumber, 9, { message: 'Phone number must be at least 9 characters.' });
  maxLength(path.phoneNumber, 10, { message: 'Phone number cannot exceed 10 characters.' });
  required(path.email, { message: 'Email is required.' });
  email(path.email, { message: 'Enter a valid email address.' });
  required(path.password, { message: 'Password is required.' });
  required(path.confirmPassword, { message: 'Confirm your password.' });
  required(path.acceptedTerms, {
    message: 'You must agree to the Terms of Service and Privacy Policy.',
  });

  validate(path.password, ({ value }) => {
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

    if (!confirmPassword || confirmPassword === valueOf(path.password)) {
      return undefined;
    }

    return {
      kind: 'passwordsMismatch',
      message: 'Passwords do not match.',
    };
  });
});

@Component({
  selector: 'app-create-account',
  imports: [RouterLink, AuthShell, FormField, FormRoot],
  templateUrl: './create-account.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class CreateAccount {
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly sessionService = inject(SessionService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  constructor() {
    afterNextRender(() => {
      void import('ldrs').then(({ lineSpinner }) => lineSpinner.register());
    });
  }

  private registerModel = signal<CreateAccountModel>({
    firstName: '',
    lastName: '',
    countryIso2: 'NG',
    phoneNumber: '',
    email: '',
    password: '',
    confirmPassword: '',
    countryCode: '+234',
    acceptedTerms: false,
  });

  readonly registerForm = form(this.registerModel, registerSchema, {
    submission: {
      action: async () => {
        this.loading.set(true);
        const payloadPhoneNumber =
          this.registerModel().countryCode + this.registerModel().phoneNumber;
        const payload: CreateAccountPayload = {
          firstName: this.registerModel().firstName,
          lastName: this.registerModel().lastName,
          email: this.registerModel().email,
          phoneNumber: payloadPhoneNumber,
          password: this.registerModel().password,
          phoneCountryIso: this.registerModel().countryIso2,
        };
        console.log('Create account payload:', payload);

        try {
          //lastValueFrom converts an RxJS Observable into a Promise that resolves with the last value emitted by the stream when the observable completes, since http client methods like post and get returns obvervable
          await lastValueFrom(this.sessionService.createAccount(payload));
          this.loading.set(false);
          this.toast.success('Account created successfully. Please log in.');
          await this.router.navigate(['/login']);
        } catch (error: unknown) {
          const message = getApiErrorMessage(
            error,
            'Unable to create account. Please try again.',
          );

          this.toast.error(message);
          this.loading.set(false);
        }
      },
    },
  });

  readonly loading = signal<boolean>(false);
  readonly showPassword = signal(false);
  readonly showConfirmPassword = signal(false);
  readonly isCountryMenuOpen = signal(false);
  readonly countryQuery = signal('');
  readonly countries = COUNTRIES;
  readonly selectedCountry = computed(
    () =>
      COUNTRIES.find((country) => country.iso2 === this.registerModel().countryIso2) ??
      COUNTRIES[0],
  );
  readonly filteredCountries = computed(() => {
    const query = this.countryQuery().trim().toLowerCase();

    if (!query) {
      return COUNTRIES;
    }

    return COUNTRIES.filter(
      (country) =>
        country.name.toLowerCase().includes(query) ||
        country.iso2.toLowerCase().includes(query) ||
        country.code.includes(query),
    );
  });

  private readonly countrySearchInput =
    viewChild<ElementRef<HTMLInputElement>>('countrySearchInput');

  readonly passwordRequirements = computed<PasswordRequirement[]>(() => {
    const password = this.registerModel().password;

    return [
      { label: 'At least 8 characters', met: password.length >= 8 },
      { label: 'One uppercase letter', met: /[A-Z]/.test(password) },
      { label: 'One lowercase letter', met: /[a-z]/.test(password) },
      { label: 'One number', met: /\d/.test(password) },
      { label: 'One special character', met: /[^A-Za-z0-9\s]/.test(password) },
    ];
  });

  readonly passwordsMatch = computed(() => {
    const { password, confirmPassword } = this.registerModel();

    return confirmPassword.length > 0 && password === confirmPassword;
  });

  toggleCountryMenu() {
    const isOpen = !this.isCountryMenuOpen();

    this.isCountryMenuOpen.set(isOpen);
    this.countryQuery.set('');

    if (isOpen) {
      setTimeout(() => this.countrySearchInput()?.nativeElement.focus());
    }
  }

  closeCountryMenu() {
    this.isCountryMenuOpen.set(false);
    this.countryQuery.set('');
  }

  selectCountry(country: CountryOption) {
    const countryField = this.registerForm.countryIso2();

    countryField.value.set(country.iso2);
    countryField.markAsTouched();
    countryField.markAsDirty();
    this.closeCountryMenu();
    setTimeout(() => this.focusCountryTrigger());
  }

  selectFirstCountry() {
    const firstCountry = this.filteredCountries()[0];

    if (firstCountry) {
      this.selectCountry(firstCountry);
    }
  }

  @HostListener('document:click', ['$event'])
  closeCountryMenuOnOutsideClick(event: MouseEvent) {
    const target = event.target;

    if (!(target instanceof Element) || !target.closest('[data-country-picker]')) {
      this.closeCountryMenu();
    }
  }

  @HostListener('document:keydown.escape')
  closeCountryMenuOnEscape() {
    if (!this.isCountryMenuOpen()) {
      return;
    }

    this.closeCountryMenu();
    this.focusCountryTrigger();
  }

  private focusCountryTrigger() {
    const trigger = this.host.nativeElement.querySelector(
      '[data-country-trigger]',
    ) as HTMLButtonElement | null;

    trigger?.focus();
  }
}
