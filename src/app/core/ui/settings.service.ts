import { Injectable, signal } from '@angular/core';

/** Controls the settings bottom sheet, which is shared by all tab pages. */
@Injectable({ providedIn: 'root' })
export class SettingsService {
  private readonly openSignal = signal(false);

  readonly isOpen = this.openSignal.asReadonly();

  open(): void {
    this.openSignal.set(true);
  }

  close(): void {
    this.openSignal.set(false);
  }
}
