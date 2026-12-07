import { Directive, HostListener, inject } from '@angular/core';
import { Router } from '@angular/router';

import { TAB_PATHS } from './tabs.config';

const SWIPE_THRESHOLD = 60;
const MAX_DURATION_MS = 800;
const MAX_VERTICAL_RATIO = 1.5;
const INTERACTIVE_SELECTOR = [
  'ion-tab-bar',
  'ion-button',
  'ion-segment',
  'ion-input',
  'ion-textarea',
  'ion-range',
  'ion-searchbar',
  'ion-select',
  'ion-datetime',
  'ion-modal',
  'ion-alert',
  'ion-popover',
].join(', ');

/**
 * Horizontal swipe navigation between the four tab pages. A short pointer drag
 * switches to the previous/next tab; taps and vertical scrolling are ignored.
 */
@Directive({
  selector: '[appSwipeTabs]',
})
export class SwipeTabsDirective {
  private readonly router = inject(Router);
  private startX = 0;
  private startY = 0;
  private startTime = 0;
  private tracking = false;

  @HostListener('pointerdown', ['$event'])
  onPointerDown(event: PointerEvent): void {
    if (event.pointerType === 'mouse' && event.button !== 0) {
      return;
    }

    if (this.isInteractive(event.target)) {
      return;
    }

    this.startX = event.clientX;
    this.startY = event.clientY;
    this.startTime = performance.now();
    this.tracking = true;
  }

  @HostListener('pointerup', ['$event'])
  onPointerUp(event: PointerEvent): void {
    if (!this.tracking) {
      return;
    }
    this.tracking = false;

    const deltaX = event.clientX - this.startX;
    const deltaY = event.clientY - this.startY;
    const elapsed = performance.now() - this.startTime;

    if (elapsed > MAX_DURATION_MS) {
      return;
    }

    if (Math.abs(deltaX) < SWIPE_THRESHOLD) {
      return;
    }

    if (Math.abs(deltaX) < Math.abs(deltaY) * MAX_VERTICAL_RATIO) {
      return;
    }

    void this.go(deltaX < 0 ? 1 : -1);
  }

  @HostListener('pointercancel')
  onPointerCancel(): void {
    this.tracking = false;
  }

  private isInteractive(target: EventTarget | null): boolean {
    return target instanceof Element && target.closest(INTERACTIVE_SELECTOR) !== null;
  }

  private async go(direction: 1 | -1): Promise<void> {
    const currentIndex = TAB_PATHS.findIndex((path) => this.router.url.startsWith(`/tabs/${path}`));
    const nextPath = TAB_PATHS[(currentIndex === -1 ? 0 : currentIndex) + direction];

    if (!nextPath) {
      return;
    }

    await this.router.navigateByUrl(`/tabs/${nextPath}`);
    this.animate(direction);
  }

  private animate(direction: 1 | -1): void {
    if (typeof document === 'undefined') {
      return;
    }

    if (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    const page = document.querySelector('ion-router-outlet > .ion-page:not(.ion-page-hidden)');

    if (!(page instanceof HTMLElement) || typeof page.animate !== 'function') {
      return;
    }

    page.animate(
      [
        { transform: `translateX(${direction * 28}px)`, opacity: 0.5 },
        { transform: 'translateX(0)', opacity: 1 },
      ],
      { duration: 180, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' },
    );
  }
}
