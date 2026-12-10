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
  IonSpinner,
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

import { IconStoreService, type RemoteItemIcon } from './icon-store.service';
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
    IonSpinner,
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
  readonly iconStore = inject(IconStoreService);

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

  readonly iconSearch = signal('');
  readonly iconPackFilter = signal('all');
  readonly iconGroupFilter = signal('all');
  readonly downloadedOnly = signal(false);
  readonly remoteOpen = signal(false);
  readonly remoteBusy = signal(false);

  readonly packOptions = computed(() => [
    { id: 'base', label: this.i18n.t('item.iconPackBase') },
    ...this.iconStore.packs().map((pack) => ({ id: pack.id, label: pack.label })),
  ]);

  readonly groupOptions = computed(() => {
    const ids = new Set<string>(this.iconGroups.map((group) => group.id));
    for (const icon of this.iconStore.icons()) {
      ids.add(icon.group_id);
    }

    return [...ids].sort((left, right) => left.localeCompare(right)).map((id) => ({ id, label: this.groupLabel(id) }));
  });

  readonly localGroups = computed(() => {
    const pack = this.iconPackFilter();
    if (pack !== 'all' && pack !== 'base') {
      return [];
    }

    return this.iconGroups
      .filter((group) => this.iconGroupFilter() === 'all' || group.id === this.iconGroupFilter())
      .map((group) => ({
        id: group.id,
        icons: group.icons.filter((icon) => this.matches(icon.label, group.id)),
      }))
      .filter((group) => group.icons.length > 0);
  });

  readonly remotePacks = computed(() => {
    if (!this.remoteOpen()) {
      return [];
    }

    const packFilter = this.iconPackFilter();
    const groupFilter = this.iconGroupFilter();

    return this.iconStore
      .packs()
      .filter((pack) => packFilter === 'all' || packFilter === pack.id)
      .map((pack) => ({
        pack,
        groups: this.groupRemoteIcons(this.iconStore.iconsForPack(pack.id), groupFilter),
      }))
      .filter((entry) => entry.groups.length > 0);
  });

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
    if (!id) {
      return this.i18n.t('item.iconDefault');
    }

    const local = findItemIcon(id);
    const remote = this.iconStore.icons().find((icon) => icon.id === id);
    return local?.label ?? remote?.label ?? this.i18n.t('item.iconDefault');
  }

  openPicker(): void {
    this.iconSearch.set('');
    this.iconPackFilter.set('all');
    this.iconGroupFilter.set('all');
    this.downloadedOnly.set(false);
    this.remoteOpen.set(false);
    this.pickerOpen.set(true);
    void this.iconStore.load(true);
  }

  async openRemote(): Promise<void> {
    this.remoteOpen.set(true);
    this.remoteBusy.set(true);
    try {
      await this.iconStore.load(true);
      await Promise.all(this.iconStore.packs().map((pack) => this.iconStore.loadPack(pack.id)));
    } finally {
      this.remoteBusy.set(false);
    }
  }

  remoteSource(icon: RemoteItemIcon): string | null {
    return this.iconStore.sourceFor(icon.id);
  }

  private matches(label: string, group: string, tags: string[] = []): boolean {
    const query = this.iconSearch().trim().toLowerCase();
    if (!query) {
      return true;
    }

    return [label, group, ...tags].join(' ').toLowerCase().includes(query);
  }

  private groupRemoteIcons(icons: RemoteItemIcon[], groupFilter: string): { id: string; icons: RemoteItemIcon[] }[] {
    const groups = new Map<string, RemoteItemIcon[]>();

    for (const icon of icons) {
      if (groupFilter !== 'all' && icon.group_id !== groupFilter) {
        continue;
      }
      if (this.downloadedOnly() && !this.iconStore.isCached(icon.id)) {
        continue;
      }
      if (!this.matches(icon.label, icon.group_id, icon.tags)) {
        continue;
      }

      const group = groups.get(icon.group_id) ?? [];
      group.push(icon);
      groups.set(icon.group_id, group);
    }

    return [...groups.entries()].map(([id, groupIcons]) => ({ id, icons: groupIcons }));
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
