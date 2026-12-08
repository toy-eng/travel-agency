import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { Router } from '@angular/router';

import { NewCardFormComponent } from '../../shared/components/new-card-form/new-card-form';
import { SessionService } from '../../core/services/session/session';
import { AccountDetailsComponent } from './components/account-details/account-details';
import { PaymentMethodsComponent } from './components/payment-methods/payment-methods';
import { ProfileCoverComponent } from './components/profile-cover/profile-cover';
import { TabBarComponent, TabItem } from './components/tab-bar/tab-bar';
import { TicketsBookingsComponent } from './components/tickets-bookings/tickets-bookings';

export type AccountTab = 'account' | 'tickets' | 'payment-methods';

@Component({
  selector: 'app-account',
  standalone: true,
  imports: [
    TabBarComponent,
    ProfileCoverComponent,
    AccountDetailsComponent,
    TicketsBookingsComponent,
    PaymentMethodsComponent,
  ],
  templateUrl: './account.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Account implements OnDestroy {
  private readonly dialog = inject(MatDialog);
  private readonly sessionService = inject(SessionService);
  private readonly router = inject(Router);
  private feedbackTimer: ReturnType<typeof setTimeout> | null = null;

  readonly activeTab = signal<AccountTab>('account');
  readonly profileFeedback = signal<string | null>(null);

  readonly tabs: TabItem[] = [
    { id: 'account', label: 'Account' },
    { id: 'tickets', label: 'Tickets/Bookings' },
    { id: 'payment-methods', label: 'Payment methods' },
  ];

  readonly name = computed(() => {
    const user = this.sessionService.user();
    const name = user ? `${user.firstName} ${user.lastName}`.trim() : '';

    return name || 'Traveler';
  });
  readonly email = computed(() => this.sessionService.user()?.email ?? '');
  readonly avatarUrl = computed(
    () => this.sessionService.user()?.avatarUrl || 'https://i.pravatar.cc/160?img=12',
  );
  readonly createdAt = computed(() => this.sessionService.user()?.createdAt ?? '');

  constructor() {
    effect(() => {
      const user = this.sessionService.user();
      if (user) {
        console.log('Account route user:', user);
      }
    });

    effect(() => {
      if (this.sessionService.isUnauthorized()) {
        void this.router.navigate(['/']);
      }
    });
  }

  setTab(tab: string): void {
    this.activeTab.set(tab as AccountTab);
  }

  openCardModal(): void {
    this.dialog.open(NewCardFormComponent, {
      width: '360px',
      maxWidth: 'calc(100vw - 2rem)',
      panelClass: 'booking-card-dialog',
    });
  }

  showProfileFeedback(message: string): void {
    this.profileFeedback.set(message);
    if (this.feedbackTimer) {
      clearTimeout(this.feedbackTimer);
    }
    this.feedbackTimer = setTimeout(() => this.profileFeedback.set(null), 2800);
  }

  ngOnDestroy(): void {
    if (this.feedbackTimer) {
      clearTimeout(this.feedbackTimer);
    }
  }
}
