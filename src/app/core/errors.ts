export function errorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  if (typeof error === 'object' && error !== null && 'message' in error) {
    return String((error as { message: unknown }).message);
  }

  return 'Unbekannter Fehler.';
}

export function partyErrorMessage(error: unknown): string {
  const message = errorMessage(error);

  if (message.includes('invalid invite code')) {
    return 'Der Einladungscode ist ungültig.';
  }

  if (message.includes('party name required')) {
    return 'Bitte gib einen Gruppennamen ein.';
  }

  if (message.includes('not authenticated')) {
    return 'Die Anmeldung ist noch nicht bereit. Bitte versuche es erneut.';
  }

  return message;
}

export function characterErrorMessage(error: unknown): string {
  const message = errorMessage(error);

  if (message.includes('characters_hp_bounds') || message.includes('current_hp')) {
    return 'Aktuelle HP müssen zwischen 0 und Max-HP liegen.';
  }

  if (message.includes('characters_name_check')) {
    return 'Bitte gib einen gültigen Namen ein.';
  }

  return message;
}
