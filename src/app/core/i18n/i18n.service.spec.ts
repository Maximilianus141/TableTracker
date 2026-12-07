import { TestBed } from '@angular/core/testing';

import { I18nService } from './i18n.service';

describe('I18nService', () => {
  let service: I18nService;

  beforeEach(() => {
    localStorage.clear();
    service = TestBed.inject(I18nService);
    service.setLanguage('de');
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('should default to German', () => {
    expect(service.t('nav.party')).toBe('Gruppe');
  });

  it('should switch to English', () => {
    service.setLanguage('en');
    expect(service.t('nav.party')).toBe('Party');
    expect(service.t('settings.title')).toBe('Settings');
  });

  it('should interpolate parameters', () => {
    expect(service.t('character.level', { level: 3 })).toBe('Stufe 3');
    service.setLanguage('en');
    expect(service.t('character.level', { level: 3 })).toBe('Level 3');
  });
});
