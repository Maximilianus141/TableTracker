import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonInput,
  IonModal,
  IonSelect,
  IonSelectOption,
  IonTextarea,
  IonTitle,
  IonToggle,
  IonToolbar,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { closeOutline } from 'ionicons/icons';

import { errorMessage } from '../../core/errors';
import { I18nService } from '../../core/i18n/i18n.service';
import type { TranslationKey } from '../../core/i18n/translations';
import { INVENTORY_CATEGORIES, type InventoryCategory, type InventoryInput } from '../../core/models';
import { ToastService } from '../../core/ui/toast.service';

import { InventoryFormService } from './inventory-form.service';
import { InventoryService } from './inventory.service';
import { ItemIconComponent } from './item-icon.component';
import { findItemIcon, ITEM_ICON_GROUPS } from './item-icons.generated';

@Component({
  selector: 'app-inventory-form',
  templateUrl: './inventory-form.component.html',
  styleUrls: ['./inventory-form.component.scss'],
  imports: [
    IonModal,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonButton,
    IonIcon,
    IonContent,
    IonInput,
    IonTextarea,
    IonSelect,
    IonSelectOption,
    IonToggle,
    ItemIconComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InventoryFormComponent {
  private readonly form = inject(InventoryFormService);
  private readonly inventory = inject(InventoryService);
  private readonly toast = inject(ToastService);
  readonly i18n = inject(I18nService);

  readonly categories = INVENTORY_CATEGORIES;
  readonly iconGroups = ITEM_ICON_GROUPS;
  readonly isOpen = computed(() => this.form.mode() !== null);
  readonly isEdit = computed(() => this.form.mode() === 'edit');
  readonly title = computed(() => this.i18n.t(this.isEdit() ? 'item.edit.title' : 'item.create.title'));

  readonly name = signal('');
  readonly category = signal<InventoryCategory>('Sonstiges');
  readonly icon = signal<string | null>(null);
  readonly pickerOpen = signal(false);
  readonly quantity = signal('1');
  readonly description = signal('');
  readonly equipped = signal(false);
  readonly busy = signal(false);
  readonly error = signal<string | null>(null);

  constructor() {
    addIcons({ closeOutline });

    effect(() => {
      const mode = this.form.mode();
      if (!mode) {
        return;
      }

      const item = this.form.item();
      this.error.set(null);
      this.pickerOpen.set(false);

      if (mode === 'edit' && item) {
        this.name.set(item.name);
        this.category.set(item.category);
        this.icon.set(item.icon);
        this.quantity.set(String(item.quantity));
        this.description.set(item.description ?? '');
        this.equipped.set(item.equipped);
        return;
      }

      this.name.set('');
      this.category.set('Sonstiges');
      this.icon.set(null);
      this.quantity.set('1');
      this.description.set('');
      this.equipped.set(false);
    });
  }

  categoryLabel(category: InventoryCategory): string {
    return this.i18n.t(`category.${category}` as TranslationKey);
  }

  groupLabel(group: string): string {
    return this.i18n.t(`iconGroup.${group}` as TranslationKey);
  }

  iconLabel(): string {
    const id = this.icon();
    return id ? (findItemIcon(id)?.label ?? this.i18n.t('item.iconDefault')) : this.i18n.t('item.iconDefault');
  }

  chooseIcon(id: string | null): void {
    this.icon.set(id);
    this.pickerOpen.set(false);
  }

  setCategory(value: string): void {
    if ((INVENTORY_CATEGORIES as readonly string[]).includes(value)) {
      this.category.set(value as InventoryCategory);
    }
  }

  close(): void {
    if (!this.busy()) {
      this.form.close();
    }
  }

  onDismiss(): void {
    this.form.close();
  }

  async submit(): Promise<void> {
    if (this.busy()) {
      return;
    }

    const input = this.buildInput();
    if (typeof input === 'string') {
      this.error.set(this.i18n.t(input));
      return;
    }

    this.busy.set(true);
    this.error.set(null);

    try {
      const editing = this.form.mode() === 'edit' ? this.form.item() : null;
      if (editing) {
        await this.inventory.update(editing.id, input);
        await this.toast.show(this.i18n.t('toast.itemSaved'));
      } else {
        await this.inventory.create(input);
        await this.toast.show(this.i18n.t('toast.itemCreated'));
      }
      this.form.close();
    } catch (error) {
      const message = errorMessage(error);
      this.error.set(message.startsWith('errors.') ? this.i18n.t(message as TranslationKey) : message);
    } finally {
      this.busy.set(false);
    }
  }

  private buildInput(): InventoryInput | TranslationKey {
    const name = this.name().trim();
    if (name.length === 0) {
      return 'errors.itemName';
    }
    if (name.length > 120) {
      return 'errors.itemNameLong';
    }

    const quantity = Number(this.quantity());
    if (!Number.isInteger(quantity) || quantity < 1) {
      return 'errors.itemQuantity';
    }

    return {
      name,
      category: this.category(),
      icon: this.icon(),
      quantity,
      description: this.description().trim() || null,
      equipped: this.equipped(),
    };
  }
}
