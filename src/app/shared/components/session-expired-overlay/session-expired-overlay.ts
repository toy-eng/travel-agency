import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter, map, startWith } from 'rxjs';
import { SessionExpiryService } from '../../../core/services/session-expiry/session-expiry';

@Component({
  selector: 'app-session-expired-overlay',
  templateUrl: './session-expired-overlay.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SessionExpiredOverlayComponent {
  private readonly router = inject(Router);
  private readonly sessionExpiry = inject(SessionExpiryService);

  private readonly routerUrl = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map(() => this.router.url),
      startWith(this.router.url),
    ),
    { initialValue: this.router.url },
  );

  readonly visible = computed(() => {
    if (!this.sessionExpiry.expired()) {
      return false;
    }

    const url = this.routerUrl();

    return !(
      url.startsWith('/login') ||
      url.startsWith('/create-account') ||
      url.startsWith('/forgot-password')
    );
  });

  goTo(path: string): void {
    this.sessionExpiry.dismiss();
    void this.router.navigateByUrl(path);
  }
}
