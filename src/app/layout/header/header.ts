import { DOCUMENT } from '@angular/common';
import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  OnDestroy,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, firstValueFrom, map, startWith } from 'rxjs';
import { MobileMenuComponent } from './components/mobile-menu/mobile-menu';
import { SessionService } from '../../core/services/session/session';
import { getApiErrorMessage } from '../../core/utils/api-error';

@Component({
  selector: 'app-header',
  imports: [RouterLink, RouterLinkActive, MobileMenuComponent],
  templateUrl: './header.html',
  styleUrl: './header.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    // On inner pages the whole <app-header> host sticks (the host's parent is the
    // full-height shell, whereas the inner <header> would only be as tall as itself).
    '[class.sticky]': '!isHomeRoute()',
    '[class.top-0]': '!isHomeRoute()',
    '[class.z-50]': '!isHomeRoute()',
  },
})
export class Header implements AfterViewInit, OnDestroy {
  private router = inject(Router);
  private readonly document = inject(DOCUMENT);
  private readonly sessionService = inject(SessionService);
  private readonly injector = inject(Injector);

  private readonly window = this.document.defaultView!;
  private readonly clickHandler = (event: Event) => this.onDocumentClick(event);
  private scrollCleanupFn: (() => void) | null = null;

  /** True once the user has scrolled past the hero threshold on the home page. */
  readonly scrolled = signal(false);

  /** 0 = top of page, 1 = fully scrolled into the white zone. */
  readonly scrollProgress = signal(0);

  /** Interpolated background opacity (0 → 1) over the first 200px of scroll. */
  readonly headerOpacity = computed(() => Math.min(this.scrollProgress(), 1));

  /** Interpolated shadow opacity (0 → 0.1) over the first 200px of scroll. */
  readonly shadowOpacity = computed(() => this.scrollProgress() * 0.1);

  /** True once past the midpoint of the transition — used to flip text colour. */
  readonly textWhite = computed(() => this.scrollProgress() < 0.5);

  readonly isHomeRoute = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map(() => this.router.url === '/' || this.router.url === ''),
      startWith(this.router.url === '/' || this.router.url === ''),
    ),
  );

  readonly isFavouritesRoute = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map(() => this.router.url.startsWith('/favourites')),
      startWith(this.router.url.startsWith('/favourites')),
    ),
  );

  readonly isAuthenticated = this.sessionService.isAuthenticated;
  readonly isCheckingSession = this.sessionService.isCheckingSession;
  readonly user = this.sessionService.user;
  readonly displayName = computed(() => {
    const user = this.user();
    const name = user ? `${user.firstName} ${user.lastName}`.trim() : '';

    return name || 'Traveler';
  });
  readonly userEmail = computed(() => this.user()?.email ?? '');
  readonly avatarUrl = computed(() => this.user()?.avatarUrl || 'https://i.pravatar.cc/80?img=12');
  readonly isEmailVerified = computed(() => this.user()?.emailVerified ?? false);
  readonly showProfileMenu = signal(false);
  readonly menuOpen = signal(false);
  readonly isLoggingOut = signal(false);

  private readonly profileButton = viewChild<ElementRef<HTMLButtonElement>>('profileButton');

  constructor() {
    afterNextRender(() => {
      const onScroll = () => {
        const y = this.window.scrollY;
        this.scrolled.set(y > 10);
        this.scrollProgress.set(Math.min(y / 200, 1));
      };
      this.window.addEventListener('scroll', onScroll, { passive: true });
      this.scrollCleanupFn = () => this.window.removeEventListener('scroll', onScroll);
    });
  }

  ngAfterViewInit(): void {
    this.document.addEventListener('click', this.clickHandler);
  }

  ngOnDestroy(): void {
    this.document.removeEventListener('click', this.clickHandler);
    this.scrollCleanupFn?.();
  }

  toggleProfileMenu(): void {
    this.showProfileMenu.update((value) => !value);
  }

  closeProfileMenu(): void {
    this.showProfileMenu.set(false);
  }

  toggleMenu(): void {
    this.menuOpen.update((v) => !v);
    this.document.body.style.overflow = this.menuOpen() ? 'hidden' : '';
  }

  closeMenu(): void {
    this.menuOpen.set(false);
    this.document.body.style.overflow = '';
  }

  async logout(): Promise<void> {
    if (this.isLoggingOut()) {
      return;
    }

    this.closeProfileMenu();
    this.closeMenu();

    try {
      const confirmed = await this.confirmLogout();

      if (!confirmed) {
        return;
      }

      this.isLoggingOut.set(true);
      await this.sessionService.onLogout();
      void this.showToast('success', 'Logged out successfully.');
      await this.router.navigate(['/login']);
    } catch (error: unknown) {
      void this.showToast(
        'error',
        getApiErrorMessage(error, 'Unable to log out. Please try again.'),
      );
    } finally {
      this.isLoggingOut.set(false);
      this.closeProfileMenu();
      this.closeMenu();
    }
  }

  private async confirmLogout(): Promise<boolean> {
    const [{ MatDialog }, { LogoutConfirmDialog }] = await Promise.all([
      import('@angular/material/dialog'),
      import('../../shared/components/logout-confirm-dialog/logout-confirm-dialog'),
    ]);
    const dialog = this.injector.get(MatDialog);
    const dialogRef = dialog.open(LogoutConfirmDialog, {
      width: '380px',
      maxWidth: 'calc(100vw - 2rem)',
      panelClass: 'logout-confirm-dialog',
      autoFocus: 'dialog',
    });

    return (await firstValueFrom(dialogRef.afterClosed())) === true;
  }

  private async showToast(type: 'success' | 'error', message: string): Promise<void> {
    try {
      const { ToastService } = await import('../../core/services/toast/toast');
      const toast = this.injector.get(ToastService);
      toast[type](message);
    } catch {
      return;
    }
  }

  private onDocumentClick(event: Event): void {
    const target = event.target as Node | null;
    const button = this.profileButton()?.nativeElement;

    if (!button || !target) {
      return;
    }

    if (!button.contains(target) && this.showProfileMenu()) {
      this.closeProfileMenu();
    }
  }
}
