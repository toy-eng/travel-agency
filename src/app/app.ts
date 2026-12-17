import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SessionExpiredOverlayComponent } from './shared/components/session-expired-overlay/session-expired-overlay';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, SessionExpiredOverlayComponent],
  templateUrl: './app.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {}
