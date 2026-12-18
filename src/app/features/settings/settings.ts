import {
  DOCUMENT,
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  PLATFORM_ID,
  afterNextRender,
  computed,
  inject,
  signal,
} from '@angular/core';
import { DatePipe, isPlatformBrowser } from '@angular/common';
import { QueryClient } from '@tanstack/angular-query';

import { UserSession } from '../../core/models/user';
import { UserService } from '../../core/services/user/user';
import { getApiErrorMessage } from '../../core/utils/api-error';
import { injectSessionsQuery } from '../../queries/injectQueries/InjectSessionsQuery';
import { injectRevokeSessionMutation } from '../../queries/injectMutations/InjectRevokeSessionMutation';
import { ScrollRevealDirective } from '../../shared/directives/scroll-reveal';
import {
  SegmentedControlComponent,
  SegmentedOption,
} from './components/segmented-control/segmented-control';
import { SettingRowComponent } from './components/setting-row/setting-row';
import { SettingsCardComponent } from './components/settings-card/settings-card';
import { SettingsNavComponent, SettingsSection } from './components/settings-nav/settings-nav';
import { ToggleSwitchComponent } from './components/toggle-switch/toggle-switch';

interface ToggleSetting {
  id: string;
  label: string;
  hint: string;
}

interface SelectSetting {
  id: 'currency' | 'language' | 'seatPreference';
  label: string;
  hint: string;
  options: SelectOption[];
}

interface SelectOption {
  value: string;
  label: string;
}

interface ActionSetting {
  id: string;
  label: string;
  hint: string;
  cta: string;
  icon: 'key' | 'devices' | 'download';
  /** Message flashed in the header once the action is triggered. */
  confirmation: string;
  tone?: 'danger';
}

@Component({
  selector: 'app-settings',
  imports: [
    DatePipe,
    SettingsNavComponent,
    SettingsCardComponent,
    SettingRowComponent,
    ToggleSwitchComponent,
    SegmentedControlComponent,
    ScrollRevealDirective,
  ],
  templateUrl: './settings.html',
  styleUrl: './settings.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Settings implements OnDestroy {
  private readonly document = inject(DOCUMENT);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly queryClient = inject(QueryClient);
  private readonly userService = inject(UserService);
  private readonly sessionsQuery = injectSessionsQuery();
  private readonly revokeSessionMutation = injectRevokeSessionMutation();
  private flashTimer: ReturnType<typeof setTimeout> | null = null;
  private animationFrameId: number | null = null;

  private readonly handleViewportChange = (): void => {
    const view = this.document.defaultView;
    if (!view || this.animationFrameId !== null) {
      return;
    }

    this.animationFrameId = view.requestAnimationFrame(() => {
      this.animationFrameId = null;
      this.updateActiveSection();
    });
  };

  readonly sections: SettingsSection[] = [
    { id: 'notifications', label: 'Notifications', icon: 'bell' },
    { id: 'travel', label: 'Travel preferences', icon: 'compass' },
    { id: 'appearance', label: 'Appearance', icon: 'sliders' },
    { id: 'privacy', label: 'Privacy & security', icon: 'shield' },
    { id: 'sessions', label: 'Active sessions', icon: 'devices' },
    { id: 'support', label: 'Support', icon: 'help' },
  ];

  readonly activeSection = signal(this.sections[0].id);
  readonly feedback = signal<string | null>(null);

  readonly notificationToggles: ToggleSetting[] = [
    {
      id: 'bookingUpdates',
      label: 'Booking & trip updates',
      hint: 'Confirmations, check-in reminders and gate changes.',
    },
    {
      id: 'priceAlerts',
      label: 'Price alerts',
      hint: 'Tell me when a saved route drops in price.',
    },
    {
      id: 'deals',
      label: 'Deals & inspiration',
      hint: 'Occasional offers for the places you browse.',
    },
    { id: 'productNews', label: 'Product news', hint: 'New features and improvements to the app.' },
  ];

  readonly preferenceToggles: ToggleSetting[] = [
    {
      id: 'showTaxesUpfront',
      label: 'Show taxes & fees upfront',
      hint: 'Include them in the price on every result card.',
    },
    {
      id: 'autoCheckIn',
      label: 'Auto check-in',
      hint: 'Check me in 24 hours before departure when the airline allows it.',
    },
  ];

  readonly selectSettings: SelectSetting[] = [
    {
      id: 'currency',
      label: 'Preferred currency',
      hint: 'Used for every price on the site.',
      options: [
        { value: 'USD', label: 'USD ($)' },
        { value: 'EUR', label: 'EUR (€)' },
        { value: 'GBP', label: 'GBP (£)' },
        { value: 'NGN', label: 'NGN (₦)' },
      ],
    },
    {
      id: 'language',
      label: 'Language',
      hint: 'Applies to the interface and emails.',
      options: [
        { value: 'en-GB', label: 'English (UK)' },
        { value: 'en-US', label: 'English (US)' },
        { value: 'fr-FR', label: 'Français' },
        { value: 'es-ES', label: 'Español' },
      ],
    },
    {
      id: 'seatPreference',
      label: 'Seat preference',
      hint: 'We will try to preselect this seat for you.',
      options: [
        { value: 'no-preference', label: 'No preference' },
        { value: 'aisle', label: 'Aisle' },
        { value: 'window', label: 'Window' },
        { value: 'extra-legroom', label: 'Extra legroom' },
      ],
    },
  ];

  readonly privacyToggles: ToggleSetting[] = [
    {
      id: 'twoFactorEnabled',
      label: 'Two-factor authentication',
      hint: 'Ask for a code from your phone whenever you sign in.',
    },
    {
      id: 'saveSearchHistory',
      label: 'Save search history',
      hint: 'Keep recent searches so booking takes fewer taps.',
    },
    {
      id: 'personalisedRecommendations',
      label: 'Personalised recommendations',
      hint: 'Use past trips to tailor destinations and stays.',
    },
  ];

  readonly privacyActions: ActionSetting[] = [
    {
      id: 'password',
      label: 'Password',
      hint: 'We will email a reset link to john.doe@gmail.com.',
      cta: 'Send reset link',
      icon: 'key',
      confirmation: 'Reset link sent',
    },
    {
      id: 'export',
      label: 'Your data',
      hint: 'Download everything we store about your trips.',
      cta: 'Request export',
      icon: 'download',
      confirmation: 'Export requested',
    },
  ];

  readonly faqs = [
    {
      question: 'How do I change the email on my bookings?',
      answer:
        'Update it under Account → Email, then open the booking and use “Send to a new address”. Confirmations are re-sent instantly.',
    },
    {
      question: 'Can I cancel a non-refundable stay?',
      answer:
        'Some partners allow a date change instead of a refund. Open the booking, choose “Request change” and we will ask the property on your behalf.',
    },
    {
      question: 'Why is a price different at checkout?',
      answer:
        'Currencies are converted at the moment of payment. Turn on “Show taxes & fees upfront” above to always see the full amount on the results page.',
    },
  ];

  private readonly toggleOverrides = signal<Record<string, boolean>>({});
  private readonly selectOverrides = signal<Record<string, string>>({});
  private readonly densityOverride = signal<string | null>(null);
  private readonly revokingSessionIds = signal<ReadonlySet<string>>(new Set());

  readonly sessionActionError = signal<string | null>(null);
  readonly revokingAllSessions = signal(false);
  readonly sessions = computed(() => this.sessionsQuery.data() ?? []);
  readonly otherSessions = computed(() => this.sessions().filter((session) => !session.current));
  readonly sessionsLoading = computed(() => this.sessionsQuery.isPending());
  readonly sessionsFetching = computed(() => this.sessionsQuery.isFetching());
  readonly sessionsBusy = computed(
    () => this.revokingAllSessions() || this.revokingSessionIds().size > 0,
  );
  readonly sessionsLoadError = computed(() => {
    if (!this.sessionsQuery.isError()) {
      return null;
    }

    return getApiErrorMessage(
      this.sessionsQuery.error(),
      'Unable to load your active sessions. Please try again.',
    );
  });

  /** Live state for every switch on the page, seeded from backend preferences. */
  readonly toggles = computed<Record<string, boolean>>(() => {
    const preferences = this.userService.userPreference();

    return {
      bookingUpdates: preferences?.notifications.bookingUpdates ?? false,
      priceAlerts: preferences?.notifications.priceAlerts ?? false,
      deals: preferences?.notifications.deals ?? false,
      productNews: preferences?.notifications.productNews ?? false,
      showTaxesUpfront: preferences?.travel.showTaxesUpfront ?? false,
      autoCheckIn: preferences?.travel.autoCheckIn ?? false,
      twoFactorEnabled: preferences?.privacy.twoFactorEnabled ?? false,
      saveSearchHistory: preferences?.privacy.saveSearchHistory ?? false,
      personalisedRecommendations: preferences?.privacy.personalisedRecommendations ?? false,
      reduceMotion: false,
      ...this.toggleOverrides(),
    };
  });

  readonly selects = computed<Record<string, string>>(() => {
    const preferences = this.userService.userPreference();

    return {
      currency: preferences?.travel.currency ?? '',
      language: preferences?.travel.language ?? '',
      seatPreference: preferences?.travel.seatPreference ?? '',
      ...this.selectOverrides(),
    };
  });

  readonly density = computed(
    () => this.densityOverride() ?? this.userService.userPreference()?.appearance.density ?? '',
  );
  readonly densityOptions: SegmentedOption[] = [
    { value: 'comfortable', label: 'Comfortable' },
    { value: 'compact', label: 'Compact' },
  ];

  constructor() {
    afterNextRender(() => this.observeSections());
  }

  ngOnDestroy(): void {
    const view = this.document.defaultView;
    view?.removeEventListener('scroll', this.handleViewportChange);
    view?.removeEventListener('resize', this.handleViewportChange);
    if (view && this.animationFrameId !== null) {
      view.cancelAnimationFrame(this.animationFrameId);
    }
    if (this.flashTimer) {
      clearTimeout(this.flashTimer);
    }
    this.document.documentElement.classList.remove('force-reduce-motion');
  }

  isCompact(): boolean {
    return this.density() === 'compact';
  }

  setToggle(id: string, value: boolean): void {
    this.toggleOverrides.update((state) => ({ ...state, [id]: value }));

    if (id === 'reduceMotion') {
      // Real effect: the class mirrors the prefers-reduced-motion rules for everyone.
      this.document.documentElement.classList.toggle('force-reduce-motion', value);
      this.flash(value ? 'Motion reduced' : 'Motion restored');
      return;
    }

    this.flash('Saved');
  }

  setSelect(id: string, value: string): void {
    this.selectOverrides.update((state) => ({ ...state, [id]: value }));
    this.flash('Saved');
  }

  setDensity(value: string): void {
    this.densityOverride.set(value);
    this.flash('Saved');
  }

  retrySessions(): void {
    void this.sessionsQuery.refetch();
  }

  isRevoking(sessionId: string): boolean {
    return this.revokingAllSessions() || this.revokingSessionIds().has(sessionId);
  }

  async revokeSession(session: UserSession): Promise<void> {
    if (session.current || this.sessionsBusy()) {
      return;
    }

    this.sessionActionError.set(null);
    this.setSessionRevoking(session.id, true);

    try {
      await this.revokeSessionMutation.mutateAsync(session.id);
      this.removeSessionsFromCache(new Set([session.id]));
      void this.queryClient.invalidateQueries({ queryKey: ['sessions'] });
      this.flash(`Signed out of ${session.device}`);
    } catch (error: unknown) {
      this.sessionActionError.set(
        getApiErrorMessage(error, 'Unable to sign out that session. Please try again.'),
      );
    } finally {
      this.setSessionRevoking(session.id, false);
    }
  }

  async revokeOtherSessions(): Promise<void> {
    const sessions = this.otherSessions();
    if (!sessions.length || this.sessionsBusy()) {
      return;
    }

    this.sessionActionError.set(null);
    this.revokingAllSessions.set(true);

    try {
      const results = await Promise.allSettled(
        sessions.map((session) => this.revokeSessionMutation.mutateAsync(session.id)),
      );
      const revokedIds = new Set(
        sessions
          .filter((_, index) => results[index].status === 'fulfilled')
          .map((session) => session.id),
      );
      const failures = results.filter(
        (result): result is PromiseRejectedResult => result.status === 'rejected',
      );

      if (revokedIds.size > 0) {
        this.removeSessionsFromCache(revokedIds);
        void this.queryClient.invalidateQueries({ queryKey: ['sessions'] });
      }

      if (failures.length > 0) {
        this.sessionActionError.set(
          getApiErrorMessage(
            failures[0].reason,
            'Some sessions could not be signed out. Please try again.',
          ),
        );
        return;
      }

      this.flash(
        sessions.length === 1
          ? 'Signed out of 1 other session'
          : `Signed out of ${sessions.length} other sessions`,
      );
    } finally {
      this.revokingAllSessions.set(false);
    }
  }

  runAction(action: ActionSetting): void {
    this.flash(action.confirmation);
  }

  goToSection(id: string): void {
    this.activeSection.set(id);

    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    this.document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  private flash(message: string): void {
    this.feedback.set(message);
    if (this.flashTimer) {
      clearTimeout(this.flashTimer);
    }
    this.flashTimer = setTimeout(() => this.feedback.set(null), 2200);
  }

  private setSessionRevoking(sessionId: string, revoking: boolean): void {
    this.revokingSessionIds.update((current) => {
      const next = new Set(current);
      if (revoking) {
        next.add(sessionId);
      } else {
        next.delete(sessionId);
      }
      return next;
    });
  }

  private removeSessionsFromCache(sessionIds: ReadonlySet<string>): void {
    this.queryClient.setQueryData<UserSession[]>(['sessions'], (current) =>
      current ? current.filter((session) => !sessionIds.has(session.id)) : current,
    );
  }

  /** Highlights the nav item for whichever section has reached the top of the viewport. */
  private observeSections(): void {
    const view = this.document.defaultView;
    if (!view || !isPlatformBrowser(this.platformId)) {
      return;
    }

    view.addEventListener('scroll', this.handleViewportChange, { passive: true });
    view.addEventListener('resize', this.handleViewportChange, { passive: true });
    this.updateActiveSection();
  }

  private updateActiveSection(): void {
    const view = this.document.defaultView;
    if (!view) {
      return;
    }

    // Resolve the elements live rather than caching them: Angular can replace a component's
    // rendered DOM (for example during HMR), which leaves cached references detached.
    const sectionElements = this.sections.flatMap((section) => {
      const element = this.document.getElementById(section.id);
      return element ? [{ id: section.id, element }] : [];
    });

    if (!sectionElements.length) {
      return;
    }

    const activationOffset = 120;
    const scrollTop = view.scrollY;
    const viewportHeight = view.innerHeight;
    const documentHeight = this.document.documentElement.scrollHeight;

    let activeId = sectionElements[0].id;
    for (const { id, element } of sectionElements) {
      if (element.getBoundingClientRect().top > activationOffset) {
        break;
      }
      activeId = id;
    }

    const lastSection = sectionElements[sectionElements.length - 1];
    const lastSectionTop = lastSection.element.getBoundingClientRect().top;
    const scrolledToBottom = scrollTop > 0 && scrollTop + viewportHeight >= documentHeight - 2;

    if (scrolledToBottom && lastSectionTop <= viewportHeight / 2) {
      activeId = lastSection.id;
    }

    this.activeSection.set(activeId);
  }
}
