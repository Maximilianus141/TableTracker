import { inject, Injectable, signal } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Preferences } from '@capacitor/preferences';

import { I18nService } from '../i18n/i18n.service';
import type { Character } from '../models';

const ENABLED_KEY = 'tabletrack.notifications';
const CHANNEL_ID = 'hp';

@Injectable({ providedIn: 'root' })
export class NotificationsService {
  private readonly i18n = inject(I18nService);
  private readonly enabledSignal = signal(true);
  private permissionGranted = false;
  private channelReady = false;

  readonly enabled = this.enabledSignal.asReadonly();
  readonly isSupported = Capacitor.isNativePlatform();

  async initialize(): Promise<void> {
    try {
      const { value } = await Preferences.get({ key: ENABLED_KEY });
      if (value === 'false') {
        this.enabledSignal.set(false);
      }
    } catch {
      // Keep the default (enabled).
    }

    if (this.enabled() && this.isSupported) {
      await this.ensurePermission();
    }
  }

  async setEnabled(enabled: boolean): Promise<boolean> {
    if (enabled && this.isSupported) {
      const granted = await this.ensurePermission();
      if (!granted) {
        this.enabledSignal.set(false);
        await this.persist(false);
        return false;
      }
    }

    this.enabledSignal.set(enabled);
    await this.persist(enabled);
    return true;
  }

  async handleCharacterChange(previous: Character | null, current: Character): Promise<void> {
    if (!previous || !this.enabled() || !this.isSupported) {
      return;
    }

    const threshold = Math.max(1, Math.ceil(current.max_hp * 0.25));
    const wasLow = previous.current_hp <= threshold;
    const isLow = current.current_hp <= threshold;

    if (wasLow || !isLow) {
      return;
    }

    await this.notify(
      this.hash(current.id),
      this.i18n.t('notifications.lowHp.title'),
      this.i18n.t('notifications.lowHp.body', {
        name: current.name,
        hp: current.current_hp,
        max: current.max_hp,
      }),
    );
  }

  async notifyTest(): Promise<boolean> {
    if (!this.isSupported) {
      return false;
    }

    const granted = await this.ensurePermission();
    if (!granted) {
      return false;
    }

    return this.notify(999_999, this.i18n.t('notifications.test.title'), this.i18n.t('notifications.test.body'));
  }

  private async notify(id: number, title: string, body: string): Promise<boolean> {
    if (!this.enabled() || !this.isSupported) {
      return false;
    }

    try {
      if (!this.channelReady) {
        await LocalNotifications.createChannel({
          id: CHANNEL_ID,
          name: 'HP warnings',
          importance: 4,
          vibration: true,
        });
        this.channelReady = true;
      }

      await LocalNotifications.schedule({
        notifications: [
          {
            id,
            title,
            body,
            channelId: CHANNEL_ID,
            isExactNotification: false,
            schedule: { at: new Date(Date.now() - 1_000) },
          },
        ],
      });
      return true;
    } catch {
      return false;
    }
  }

  private async ensurePermission(): Promise<boolean> {
    if (!this.isSupported) {
      return false;
    }

    if (this.permissionGranted) {
      return true;
    }

    try {
      let status = await LocalNotifications.checkPermissions();
      if (status.display !== 'granted') {
        status = await LocalNotifications.requestPermissions();
      }
      this.permissionGranted = status.display === 'granted';
      return this.permissionGranted;
    } catch {
      return false;
    }
  }

  private hash(value: string): number {
    let hash = 0;
    for (let index = 0; index < value.length; index += 1) {
      hash = (hash * 31 + value.charCodeAt(index)) | 0;
    }
    return Math.max(1, Math.abs(hash) % 2_147_483_647);
  }

  private async persist(enabled: boolean): Promise<void> {
    try {
      await Preferences.set({ key: ENABLED_KEY, value: String(enabled) });
    } catch {
      // The setting still applies for this session.
    }
  }
}
