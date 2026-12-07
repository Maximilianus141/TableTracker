import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import {
  AlertController,
  IonButton,
  IonContent,
  IonIcon,
  IonLabel,
  IonNote,
  IonSegment,
  IonSegmentButton,
  IonSelect,
  IonSelectOption,
  IonSpinner,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { addOutline, refreshOutline } from 'ionicons/icons';

import { errorMessage } from '../../core/errors';
import { I18nService } from '../../core/i18n/i18n.service';
import type { TranslationKey } from '../../core/i18n/translations';
import type { InventoryCategory, InventoryItem } from '../../core/models';
import { ToastService } from '../../core/ui/toast.service';
import { AppHeaderComponent } from '../../shared/ui/app-header/app-header.component';
import { EmptyStateComponent } from '../../shared/ui/empty-state/empty-state.component';
import { CharacterFormService } from '../character/character-form.service';
import { PartySetupService } from '../party/party-setup.service';
import { PartyService } from '../party/party.service';

import { InventoryFormService } from './inventory-form.service';
import { InventoryService } from './inventory.service';
import { ItemIconComponent } from './item-icon.component';

type InventoryFilter = 'all' | 'weapons' | 'potions' | 'gear';

@Component({
  selector: 'app-inventory-page',
  templateUrl: './inventory.page.html',
  styleUrls: ['./inventory.page.scss'],
  imports: [
    IonContent,
    IonButton,
    IonIcon,
    IonLabel,
    IonNote,
    IonSegment,
    IonSegmentButton,
    IonSelect,
    IonSelectOption,
    IonSpinner,
    AppHeaderComponent,
    EmptyStateComponent,
    ItemIconComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InventoryPage {
  readonly party = inject(PartyService);
  readonly inventory = inject(InventoryService);
  readonly form = inject(InventoryFormService);
  readonly setup = inject(PartySetupService);
  readonly characterForm = inject(CharacterFormService);
  readonly i18n = inject(I18nService);
  private readonly alert = inject(AlertController);
  private readonly toast = inject(ToastService);

  readonly selectedCharacterId = signal<string | null>(null);
  readonly filter = signal<InventoryFilter>('all');

  readonly character = computed(() => {
    const characters = this.party.myCharacters();
    const selected = this.selectedCharacterId();
    return characters.find((character) => character.id === selected) ?? characters[0] ?? null;
  });

  readonly filteredItems = computed(() => {
    const items = this.inventory.items();
    switch (this.filter()) {
      case 'weapons':
        return items.filter((item) => item.category === 'Waffe');
      case 'potions':
        return items.filter((item) => item.category === 'Trank');
      case 'gear':
        return items.filter((item) => item.category === 'Ausrüstung');
      default:
        return items;
    }
  });

  readonly slots = computed(() => {
    const items = this.filteredItems();
    const total = Math.max(8, Math.ceil((items.length + 1) / 4) * 4);
    return Array.from({ length: total }, (_, index): InventoryItem | null => items[index] ?? null);
  });

  readonly itemCountLabel = computed(() => {
    const count = this.inventory.items().length;
    return this.i18n.t(count === 1 ? 'inventory.count.one' : 'inventory.count.other', { count });
  });

  constructor() {
    addIcons({ addOutline, refreshOutline });

    effect(() => {
      const character = this.character();
      if (character) {
        void this.inventory.load(character.id);
      } else {
        this.inventory.clear();
      }
    });
  }

  categoryLabel(category: InventoryCategory): string {
    return this.i18n.t(`category.${category}` as TranslationKey);
  }

  selectCharacter(value: string): void {
    this.selectedCharacterId.set(value);
    this.filter.set('all');
  }

  setFilter(value: string): void {
    if (value !== 'all' && value !== 'weapons' && value !== 'potions' && value !== 'gear') {
      return;
    }

    this.filter.set(value);
    const items = this.filteredItems();
    if (!items.some((item) => item.id === this.inventory.selectedId())) {
      this.inventory.select(items[0]?.id ?? null);
    }
  }

  addItem(): void {
    if (!this.character()) {
      return;
    }
    this.filter.set('all');
    this.form.openCreate();
  }

  editItem(item: InventoryItem): void {
    this.form.openEdit(item);
  }

  async toggleEquipped(item: InventoryItem): Promise<void> {
    try {
      await this.inventory.toggleEquipped(item);
    } catch (error) {
      await this.toast.show(errorMessage(error), 'danger');
    }
  }

  async confirmDelete(item: InventoryItem): Promise<void> {
    const alert = await this.alert.create({
      header: this.i18n.t('inventory.delete.title'),
      message: this.i18n.t('inventory.delete.message', { name: item.name }),
      buttons: [
        { text: this.i18n.t('common.cancel'), role: 'cancel' },
        {
          text: this.i18n.t('common.delete'),
          role: 'destructive',
          handler: () => {
            void this.remove(item);
          },
        },
      ],
    });

    await alert.present();
  }

  refresh(): void {
    const character = this.character();
    if (character) {
      void this.inventory.load(character.id, true);
    }
  }

  retry(): void {
    this.refresh();
  }

  openCharacterForm(): void {
    this.characterForm.openCreate();
  }

  openCreateParty(): void {
    this.setup.openCreate();
  }

  openJoinParty(): void {
    this.setup.openJoin();
  }

  private async remove(item: InventoryItem): Promise<void> {
    try {
      await this.inventory.remove(item.id);
      this.setFilter(this.filter());
      await this.toast.show(this.i18n.t('toast.itemDeleted'));
    } catch (error) {
      await this.toast.show(errorMessage(error), 'danger');
    }
  }
}
