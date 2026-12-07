import { Injectable, signal } from '@angular/core';

import type { InventoryItem } from '../../core/models';

export type InventoryFormMode = 'create' | 'edit';

@Injectable({ providedIn: 'root' })
export class InventoryFormService {
  private readonly modeSignal = signal<InventoryFormMode | null>(null);
  private readonly itemSignal = signal<InventoryItem | null>(null);

  readonly mode = this.modeSignal.asReadonly();
  readonly item = this.itemSignal.asReadonly();

  openCreate(): void {
    this.itemSignal.set(null);
    this.modeSignal.set('create');
  }

  openEdit(item: InventoryItem): void {
    this.itemSignal.set(item);
    this.modeSignal.set('edit');
  }

  close(): void {
    this.modeSignal.set(null);
  }
}
