import type { TranslationKey } from './i18n/translations';

export type Translator = (key: TranslationKey) => string;

export function errorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  if (typeof error === 'object' && error !== null && 'message' in error) {
    return String((error as { message: unknown }).message);
  }

  return 'errors.unknown';
}

export function isNetworkError(error: unknown): boolean {
  const message = errorMessage(error).toLowerCase();

  return [
    'failed to fetch',
    'fetch failed',
    'network',
    'load failed',
    'timeout',
    'timed out',
    'offline',
    'econnrefused',
    'enotfound',
  ].some((fragment) => message.includes(fragment));
}

export function partyErrorMessage(error: unknown, t: Translator): string {
  if (isNetworkError(error)) {
    return t('errors.offlineAction');
  }

  const message = errorMessage(error);

  if (message.includes('invalid invite code') || message === 'errors.invalidInviteCode') {
    return t('errors.invalidInviteCode');
  }

  if (message.includes('party name required') || message === 'errors.partyNameRequired') {
    return t('errors.partyNameRequired');
  }

  if (message.includes('not authenticated') || message === 'errors.notAuthenticated') {
    return t('errors.notAuthenticated');
  }

  if (message.includes('not a party member')) {
    return t('errors.notPartyMember');
  }

  if (message === 'errors.partyCreate') {
    return t('errors.partyCreate');
  }

  if (message === 'errors.partyJoin') {
    return t('errors.partyJoin');
  }

  return message === 'errors.unknown' ? t('errors.unknown') : message;
}

export function characterErrorMessage(error: unknown, t: Translator): string {
  if (isNetworkError(error)) {
    return t('errors.offlineAction');
  }

  const message = errorMessage(error);

  if (message.includes('characters_hp_bounds') || message.includes('current_hp')) {
    return t('errors.hpBounds');
  }

  if (message.includes('characters_name_check')) {
    return t('errors.characterName');
  }

  if (message.includes('not character owner')) {
    return t('errors.notCharacterOwner');
  }

  if (message.includes('new owner not a party member') || message.includes('invalid transfer target')) {
    return t('errors.transferTarget');
  }

  if (message === 'errors.noParty') {
    return t('errors.noParty');
  }

  return message === 'errors.unknown' ? t('errors.unknown') : message;
}
