import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LegalTocDirective } from '../legal-toc.directive';

@Component({
  selector: 'app-terms',
  imports: [RouterLink, LegalTocDirective],
  templateUrl: './terms.html',
  styleUrl: '../legal.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Terms {
  readonly lastUpdated = '24 November 2026';
}
