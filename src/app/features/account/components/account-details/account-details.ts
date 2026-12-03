import { ChangeDetectionStrategy, Component, computed, inject, output } from '@angular/core';
import { SessionService } from '../../../../core/services/session/session';
import { getApiErrorMessage } from '../../../../core/utils/api-error';

export interface AccountField {
  label: string;
  value: string;
  /** Optional second action shown before the Change button (e.g. "Add another email"). */
  secondaryAction?: string;
}

@Component({
  selector: 'app-account-details',
  standalone: true,
  templateUrl: './account-details.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AccountDetailsComponent {
  private readonly sessionService = inject(SessionService);

  readonly changeField = output<AccountField>();
  readonly isLoading = this.sessionService.isCheckingSession;
  readonly errorMessage = computed(() => {
    const error = this.sessionService.currentUserQuery.error();

    return error
      ? getApiErrorMessage(error, 'Profile details could not be loaded. Please try again.')
      : '';
  });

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
      { label: 'Name', value: fullName || 'Not provided' },
      {
        label: 'Email',
        value: user?.email || 'Not provided',
        secondaryAction: 'Add another email',
      },
      { label: 'Password', value: '••••••••••••' },
      { label: 'Phone number', value: user?.phone || 'Not provided' },
      { label: 'Address', value: addressLine || 'Not provided' },
      { label: 'Date of birth', value: this.formatDateOfBirth(user?.dateOfBirth) },
    ];
  });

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
