import { Injectable, signal } from '@angular/core';

export type PartySetupMode = 'create' | 'join';

@Injectable({ providedIn: 'root' })
export class PartySetupService {
  private readonly modeSignal = signal<PartySetupMode | null>(null);

  readonly mode = this.modeSignal.asReadonly();

  openCreate(): void {
    this.modeSignal.set('create');
  }

  openJoin(): void {
    this.modeSignal.set('join');
  }

  close(): void {
    this.modeSignal.set(null);
  }
}
