import { Injectable, signal } from '@angular/core';
import { App } from '@capacitor/app';
import { Network } from '@capacitor/network';

export type NetworkType = 'wifi' | 'cellular' | 'none' | 'unknown';

/**
 * Capacitor Network integration. Existing services listen to the synthetic
 * online/offline window events, so plugin changes reach the sync pipeline too.
 */
@Injectable({ providedIn: 'root' })
export class NetworkService {
  private readonly connectedSignal = signal(typeof navigator === 'undefined' ? true : navigator.onLine);
  private readonly typeSignal = signal<NetworkType>('unknown');
  private initialized = false;

  readonly connected = this.connectedSignal.asReadonly();
  readonly connectionType = this.typeSignal.asReadonly();

  async initialize(): Promise<void> {
    if (this.initialized) {
      return;
    }
    this.initialized = true;

    try {
      const status = await Network.getStatus();
      this.applyStatus(status.connected, status.connectionType, false);

      await Network.addListener('networkStatusChange', (status) => {
        this.applyStatus(status.connected, status.connectionType, true);
      });

      await App.addListener('appStateChange', ({ isActive }) => {
        if (isActive) {
          void this.refresh();
        }
      });
    } catch {
      // Browser fallback if the native plugin is unavailable.
      if (typeof window !== 'undefined') {
        window.addEventListener('online', () => {
          this.applyStatus(true, 'unknown', true);
        });
        window.addEventListener('offline', () => {
          this.applyStatus(false, 'none', true);
        });
      }
    }
  }

  private async refresh(): Promise<void> {
    try {
      const status = await Network.getStatus();
      this.applyStatus(status.connected, status.connectionType, true);
    } catch {
      // Keep the last known status.
    }
  }

  private applyStatus(connected: boolean, connectionType: NetworkType, notify: boolean): void {
    const wasConnected = this.connectedSignal();
    this.connectedSignal.set(connected);
    this.typeSignal.set(connectionType);

    if (notify && wasConnected !== connected && typeof window !== 'undefined') {
      window.dispatchEvent(new Event(connected ? 'online' : 'offline'));
    }
  }
}
