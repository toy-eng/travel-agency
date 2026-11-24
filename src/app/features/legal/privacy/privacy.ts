import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LegalTocDirective } from '../legal-toc.directive';

@Component({
  selector: 'app-privacy-policy',
  imports: [RouterLink, LegalTocDirective],
  templateUrl: './privacy.html',
  styleUrl: '../legal.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PrivacyPolicy {
  readonly lastUpdated = '24 November 2026';
}
