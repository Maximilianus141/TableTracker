import { computed, Injectable, signal } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';
import { StatusBar, Style } from '@capacitor/status-bar';

export type Theme = 'dark' | 'light';

const THEME_KEY = 'tabletrack.theme';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly themeSignal = signal<Theme>('dark');
  private initialized = false;

  readonly theme = this.themeSignal.asReadonly();
  readonly isDark = computed(() => this.theme() === 'dark');

  async initialize(): Promise<void> {
    if (this.initialized) {
      return;
    }
    this.initialized = true;

    try {
      const { value } = await Preferences.get({ key: THEME_KEY });
      if (value === 'light' || value === 'dark') {
        this.themeSignal.set(value);
      }
    } catch {
      // Default to dark.
    }

    this.apply();
  }

  setTheme(theme: Theme): void {
    this.themeSignal.set(theme);
    this.apply();
    void this.persist(theme);
  }

  toggle(): void {
    this.setTheme(this.isDark() ? 'light' : 'dark');
  }

  private apply(): void {
    if (typeof document === 'undefined') {
      return;
    }

    const theme = this.theme();
    document.documentElement.dataset['theme'] = theme;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', theme === 'dark' ? '#0a0c0f' : '#f2f0ea');

    if (Capacitor.isNativePlatform()) {
      void StatusBar.setStyle({ style: theme === 'dark' ? Style.Dark : Style.Light }).catch(() => {
        // The web build has no native status bar.
      });
    }
  }

  private async persist(theme: Theme): Promise<void> {
    try {
      await Preferences.set({ key: THEME_KEY, value: theme });
    } catch {
      // The theme still applies for this session.
    }
  }
}
