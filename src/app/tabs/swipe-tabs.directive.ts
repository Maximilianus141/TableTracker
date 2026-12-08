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
 * Horizontal swipe navigation between the four tab pages.
 *
 * Touch events are handled separately from pointer events: mobile browsers
 * cancel the pointer stream as soon as the content starts panning, while touch
 * events keep firing. Mouse and pen input still use pointer events.
 */
@Directive({
  selector: '[appSwipeTabs]',
})
export class SwipeTabsDirective {
  private readonly router = inject(Router);

  private startX = 0;
  private startY = 0;
  private startTime = 0;
  private pointerTracking = false;
  private touchTracking = false;

  @HostListener('pointerdown', ['$event'])
  onPointerDown(event: PointerEvent): void {
    if (event.pointerType === 'touch') {
      return;
    }

    if (event.pointerType === 'mouse' && event.button !== 0) {
      return;
    }

    if (this.isInteractive(event.target)) {
      return;
    }

    this.startX = event.clientX;
    this.startY = event.clientY;
    this.startTime = performance.now();
    this.pointerTracking = true;
  }

  @HostListener('pointerup', ['$event'])
  onPointerUp(event: PointerEvent): void {
    if (!this.pointerTracking || event.pointerType === 'touch') {
      return;
    }
    this.pointerTracking = false;

    this.finishSwipe(event.clientX, event.clientY);
  }

  @HostListener('pointercancel')
  onPointerCancel(): void {
    this.pointerTracking = false;
  }

  @HostListener('touchstart', ['$event'])
  onTouchStart(event: TouchEvent): void {
    const touch = event.touches[0];
    if (!touch || this.isInteractive(event.target)) {
      return;
    }

    this.startX = touch.clientX;
    this.startY = touch.clientY;
    this.startTime = performance.now();
    this.touchTracking = true;
  }

  @HostListener('touchend', ['$event'])
  onTouchEnd(event: TouchEvent): void {
    if (!this.touchTracking) {
      return;
    }
    this.touchTracking = false;

    const touch = event.changedTouches[0];
    if (!touch) {
      return;
    }

    this.finishSwipe(touch.clientX, touch.clientY);
  }

  @HostListener('touchcancel')
  onTouchCancel(): void {
    this.touchTracking = false;
  }

  private finishSwipe(endX: number, endY: number): void {
    const deltaX = endX - this.startX;
    const deltaY = endY - this.startY;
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
    this.animate(nextPath, direction);
  }

  private animate(path: string, direction: 1 | -1): void {
    if (typeof document === 'undefined') {
      return;
    }

    if (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    const page = document.querySelector(`ion-tabs ion-router-outlet > app-${path}-page`);

    if (!(page instanceof HTMLElement) || typeof page.animate !== 'function') {
      return;
    }

    // Ionic marks the entering page invisible for one frame. Start after that
    // so the small slide-in is actually visible.
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        page.animate(
          [
            { transform: `translateX(${direction * 18}px)`, opacity: 0.65 },
            { transform: 'translateX(0)', opacity: 1 },
          ],
          { duration: 180, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' },
        );
      });
    });
  }
}
