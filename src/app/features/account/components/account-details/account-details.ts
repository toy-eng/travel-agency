import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { lastValueFrom } from 'rxjs';
import type {
  ChangePasswordPayload,
  UpdateProfilePayload,
  UserAddress,
} from '../../../../core/models/user';
import { SessionService } from '../../../../core/services/session/session';
import { ToastService } from '../../../../core/services/toast/toast';
import { getApiErrorMessage } from '../../../../core/utils/api-error';

export type AccountFieldKey = 'name' | 'email' | 'password' | 'phone' | 'address' | 'dateOfBirth';

export interface AccountField {
  key: AccountFieldKey;
  label: string;
  value: string;
  editable: boolean;
}

@Component({
  selector: 'app-account-details',
  standalone: true,
  templateUrl: './account-details.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .account-field {
      display: grid;
      gap: 0.3rem;
    }

    .account-field-label {
      font-size: 0.625rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: #7b8780;
    }

    .account-input {
      height: 2.5rem;
      width: 100%;
      border: 1px solid #dfe7e2;
      border-radius: 0.5rem;
      background: #ffffff;
      padding: 0 0.75rem;
      font-size: 0.875rem;
      color: #112211;
      outline: none;
    }

    .account-input:focus {
      border-color: #8dd3bb;
      box-shadow: 0 0 0 2px rgba(141, 211, 187, 0.25);
    }
  `,
})
export class AccountDetailsComponent {
  private readonly sessionService = inject(SessionService);
  private readonly toast = inject(ToastService);

  readonly isLoading = this.sessionService.isCheckingSession;
  readonly errorMessage = computed(() => {
    const error = this.sessionService.currentUserQuery.error();

    return error
      ? getApiErrorMessage(error, 'Profile details could not be loaded. Please try again.')
      : '';
  });

  readonly editingKey = signal<AccountFieldKey | null>(null);
  readonly saving = signal(false);

  readonly firstName = signal('');
  readonly lastName = signal('');
  readonly street = signal('');
  readonly neighbourhood = signal('');
  readonly city = signal('');
  readonly state = signal('');
  readonly postalCode = signal('');
  readonly countryCode = signal('');
  readonly dateOfBirth = signal('');
  readonly currentPassword = signal('');
  readonly newPassword = signal('');
  readonly newPasswordConfirmation = signal('');

  readonly fields = computed<AccountField[]>(() => {
    const user = this.sessionService.user();
    const fullName = user ? `${user.firstName} ${user.lastName}`.trim() : '';
    const address = user?.address;
    const addressLine = address
      ? [
          address.street,
          address.neighbourhood,
          address.city,
          address.state,
          address.postalCode,
          address.countryCode,
        ]
          .filter(Boolean)
          .join(', ')
      : '';

    return [
      { key: 'name', label: 'Name', value: fullName || 'Not provided', editable: true },
      { key: 'email', label: 'Email', value: user?.email || 'Not provided', editable: false },
      { key: 'password', label: 'Password', value: '••••••••••••', editable: true },
      {
        key: 'phone',
        label: 'Phone number',
        value: user?.phone || 'Not provided',
        editable: false,
      },
      { key: 'address', label: 'Address', value: addressLine || 'Not provided', editable: true },
      {
        key: 'dateOfBirth',
        label: 'Date of birth',
        value: this.formatDateOfBirth(user?.dateOfBirth),
        editable: true,
      },
    ];
  });

  startEditing(field: AccountField): void {
    const user = this.sessionService.user();

    if (!user || !field.editable) {
      return;
    }

    this.editingKey.set(field.key);

    if (field.key === 'name') {
      this.firstName.set(user.firstName);
      this.lastName.set(user.lastName);
    }

    if (field.key === 'address') {
      this.street.set(user.address?.street ?? '');
      this.neighbourhood.set(user.address?.neighbourhood ?? '');
      this.city.set(user.address?.city ?? '');
      this.state.set(user.address?.state ?? '');
      this.postalCode.set(user.address?.postalCode ?? '');
      this.countryCode.set(user.address?.countryCode ?? '');
    }

    if (field.key === 'dateOfBirth') {
      this.dateOfBirth.set(user.dateOfBirth ?? '');
    }

    if (field.key === 'password') {
      this.clearPasswordDraft();
    }
  }

  cancelEditing(): void {
    if (this.saving()) {
      return;
    }

    this.editingKey.set(null);
    this.clearPasswordDraft();
  }

  async saveField(field: AccountField): Promise<void> {
    switch (field.key) {
      case 'name':
        await this.saveName();
        break;
      case 'address':
        await this.saveAddress();
        break;
      case 'dateOfBirth':
        await this.saveDateOfBirth();
        break;
      case 'password':
        await this.savePassword();
        break;
      default:
        break;
    }
  }

  private async saveName(): Promise<void> {
    const firstName = this.firstName().trim();
    const lastName = this.lastName().trim();

    if (!firstName || !lastName) {
      this.toast.error('Enter both your first and last name.');
      return;
    }

    await this.saveProfile({ firstName, lastName }, 'Name updated.');
  }

  private async saveAddress(): Promise<void> {
    const address: UserAddress = {
      street: this.street().trim(),
      neighbourhood: this.neighbourhood().trim() || null,
      city: this.city().trim(),
      state: this.state().trim(),
      postalCode: this.postalCode().trim(),
      countryCode: this.countryCode().trim(),
    };

    if (
      !address.street ||
      !address.city ||
      !address.state ||
      !address.postalCode ||
      !address.countryCode
    ) {
      this.toast.error('Complete the address fields before saving.');
      return;
    }

    await this.saveProfile({ address }, 'Address updated.');
  }

  private async saveDateOfBirth(): Promise<void> {
    const dateOfBirth = this.dateOfBirth().trim();

    if (!dateOfBirth) {
      this.toast.error('Choose your date of birth before saving.');
      return;
    }

    await this.saveProfile({ dateOfBirth }, 'Date of birth updated.');
  }

  private async savePassword(): Promise<void> {
    const currentPassword = this.currentPassword();
    const newPassword = this.newPassword();
    const newPasswordConfirmation = this.newPasswordConfirmation();

    if (!currentPassword || !newPassword || !newPasswordConfirmation) {
      this.toast.error('Complete all password fields before saving.');
      return;
    }

    if (newPassword.length < 8) {
      this.toast.error('Your new password must be at least 8 characters.');
      return;
    }

    if (newPassword !== newPasswordConfirmation) {
      this.toast.error('Your new passwords do not match.');
      return;
    }

    const payload: ChangePasswordPayload = {
      currentPassword,
      newPassword,
      newPasswordConfirmation,
    };

    this.saving.set(true);

    try {
      await lastValueFrom(this.sessionService.changePassword(payload));
      this.editingKey.set(null);
      this.clearPasswordDraft();
      this.toast.success('Password updated.');
    } catch (error: unknown) {
      this.toast.error(
        getApiErrorMessage(error, 'Unable to change your password. Please try again.'),
      );
    } finally {
      this.saving.set(false);
    }
  }

  private async saveProfile(payload: UpdateProfilePayload, successMessage: string): Promise<void> {
    this.saving.set(true);

    try {
      await lastValueFrom(this.sessionService.updateProfile(payload));
      this.editingKey.set(null);
      this.toast.success(successMessage);
    } catch (error: unknown) {
      this.toast.error(
        getApiErrorMessage(error, 'Unable to update your profile. Please try again.'),
      );
    } finally {
      this.saving.set(false);
    }
  }

  private clearPasswordDraft(): void {
    this.currentPassword.set('');
    this.newPassword.set('');
    this.newPasswordConfirmation.set('');
  }

  private formatDateOfBirth(value: string | undefined): string {
    if (!value) {
      return 'Not provided';
    }

    const date = new Date(`${value}T12:00:00Z`);
    if (Number.isNaN(date.getTime())) {
      return value;
    }

    return new Intl.DateTimeFormat('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(date);
  }
}
