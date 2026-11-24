import {
  AfterViewInit,
  Directive,
  ElementRef,
  OnDestroy,
  PLATFORM_ID,
  inject,
} from '@angular/core';
import { DOCUMENT, isPlatformBrowser } from '@angular/common';

@Directive({
  selector: '[appLegalToc]',
  host: {
    '(click)': 'onClick($event)',
  },
})
export class LegalTocDirective implements AfterViewInit, OnDestroy {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly document = inject(DOCUMENT);
  private readonly platformId = inject(PLATFORM_ID);
  private observer: IntersectionObserver | null = null;
  private readonly visibleSections = new Set<string>();

  ngAfterViewInit(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    const hash = decodeURIComponent(this.document.defaultView?.location.hash.slice(1) ?? '');
    const sectionIds = this.sectionIds();
    this.setActive(sectionIds.includes(hash) ? hash : sectionIds[0]);
    this.observeSections(sectionIds);
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }

  protected onClick(event: MouseEvent): void {
    const link = (event.target as Element | null)?.closest<HTMLAnchorElement>('a[href^="#"]');

    if (!link || !this.host.nativeElement.contains(link)) {
      return;
    }

    const id = decodeURIComponent(link.hash.slice(1));
    const section = this.document.getElementById(id);

    if (!section) {
      return;
    }

    event.preventDefault();
    this.setActive(id);
    section.scrollIntoView({ behavior: 'smooth', block: 'start' });
    this.document.defaultView?.history.replaceState(null, '', `#${id}`);
  }

  private sectionIds(): string[] {
    return this.links()
      .map((link) => decodeURIComponent(link.hash.slice(1)))
      .filter((id) => Boolean(id));
  }

  private links(): HTMLAnchorElement[] {
    return Array.from(this.host.nativeElement.querySelectorAll<HTMLAnchorElement>('a[href^="#"]'));
  }

  private setActive(activeId: string | undefined): void {
    for (const link of this.links()) {
      const isActive = decodeURIComponent(link.hash.slice(1)) === activeId;
      link.classList.toggle('is-active', isActive);

      if (isActive) {
        link.setAttribute('aria-current', 'location');
      } else {
        link.removeAttribute('aria-current');
      }
    }
  }

  private observeSections(sectionIds: string[]): void {
    if (typeof IntersectionObserver === 'undefined') {
      return;
    }

    this.observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            this.visibleSections.add(entry.target.id);
          } else {
            this.visibleSections.delete(entry.target.id);
          }
        }

        const activeId = sectionIds.find((id) => this.visibleSections.has(id));
        if (activeId) {
          this.setActive(activeId);
        }
      },
      { rootMargin: '-96px 0px -55% 0px', threshold: 0 },
    );

    for (const id of sectionIds) {
      const section = this.document.getElementById(id);
      if (section) {
        this.observer.observe(section);
      }
    }
  }
}
