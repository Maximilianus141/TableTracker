import { computed, effect, Injectable, signal } from '@angular/core';

import { de, en, type TranslationKey } from './translations';

export type Language = 'de' | 'en';

const LANGUAGE_KEY = 'tabletrack.language';

@Injectable({ providedIn: 'root' })
export class I18nService {
  private readonly languageSignal = signal<Language>(this.initialLanguage());
  private readonly dictionary = computed(() => (this.languageSignal() === 'de' ? de : en));

  readonly language = this.languageSignal.asReadonly();

  constructor() {
    effect(() => {
      const language = this.languageSignal();
      if (typeof document !== 'undefined') {
        document.documentElement.lang = language;
      }
      try {
        localStorage.setItem(LANGUAGE_KEY, language);
      } catch {
        // Storage can be unavailable; the choice then lasts for the session.
      }
    });
  }

  setLanguage(language: Language): void {
    this.languageSignal.set(language);
  }

  t(key: TranslationKey, params?: Record<string, string | number>): string {
    let text: string = this.dictionary()[key];

    for (const [name, value] of Object.entries(params ?? {})) {
      text = text.replaceAll(`{${name}}`, String(value));
    }

    return text;
  }

  private initialLanguage(): Language {
    try {
      const stored = localStorage.getItem(LANGUAGE_KEY);
      if (stored === 'de' || stored === 'en') {
        return stored;
      }
    } catch {
      // Ignore and use the default.
    }

    return 'de';
  }
}
