import { computed, inject, Injectable, signal } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Preferences } from '@capacitor/preferences';

import { environment } from '../../../environments/environment';
import { NetworkService } from '../../core/network/network.service';
import { SupabaseService } from '../../core/supabase/supabase.service';

const META_KEY = 'tabletrack.iconStore.meta';
const CACHE_NAME = 'tabletrack-icon-store';
const CACHE_DIR = 'icon-store';

export interface RemoteIconPack {
  id: string;
  label: string;
  version: number;
  sort_order: number;
  is_default: boolean;
}

export interface RemoteItemIcon {
  id: string;
  pack_id: string;
  group_id: string;
  label: string;
  tags: string[];
  storage_path: string;
  credit: string | null;
  sort_order: number;
}

interface IconStoreMeta {
  packs: RemoteIconPack[];
  icons: RemoteItemIcon[];
  cachedAt: string;
}

/**
 * Remote icon packs. Metadata is fetched from Supabase and persisted in
 * Preferences; images are downloaded only after a pack is opened and are cached
 * in the Capacitor Filesystem (native) or the browser Cache API (PWA).
 */
@Injectable({ providedIn: 'root' })
export class IconStoreService {
  private readonly supabase = inject(SupabaseService).client;
  private readonly network = inject(NetworkService);

  private readonly packsSignal = signal<RemoteIconPack[]>([]);
  private readonly iconsSignal = signal<RemoteItemIcon[]>([]);
  private readonly sourcesSignal = signal<Record<string, string>>({});
  private readonly cachedSignal = signal<Record<string, boolean>>({});
  private readonly loadingSignal = signal(false);
  private readonly errorSignal = signal<string | null>(null);
  private readonly loadedSignal = signal(false);
  private readonly pending = new Map<string, Promise<void>>();
  private loadPromise: Promise<void> | null = null;

  readonly packs = this.packsSignal.asReadonly();
  readonly icons = this.iconsSignal.asReadonly();
  readonly loading = this.loadingSignal.asReadonly();
  readonly error = this.errorSignal.asReadonly();
  readonly loaded = this.loadedSignal.asReadonly();
  readonly online = computed(() => this.network.connected());

  async load(force = false): Promise<void> {
    if (this.loadedSignal() && !force) {
      return;
    }
    if (this.loadPromise) {
      await this.loadPromise;
      return;
    }

    this.loadPromise = this.fetchMeta();
    try {
      await this.loadPromise;
    } finally {
      this.loadPromise = null;
    }
  }

  private async fetchMeta(): Promise<void> {
    this.loadingSignal.set(true);
    this.errorSignal.set(null);

    try {
      if (!this.network.connected()) {
        await this.restoreCachedMeta();
        if (!this.packsSignal().length) {
          this.errorSignal.set('errors.offlineNoCache');
        }
        return;
      }

      const [packs, icons] = await Promise.all([
        this.fetchAll<RemoteIconPack>('item_icon_packs', ['sort_order']),
        this.fetchAll<RemoteItemIcon>('item_icons', ['pack_id', 'sort_order']),
      ]);

      const previousMeta = await this.readMeta();

      if (previousMeta && this.versionsChanged(previousMeta.packs, packs)) {
        await this.clearCache();
      }

      this.packsSignal.set(packs);
      this.iconsSignal.set(icons);
      this.loadedSignal.set(true);
      await this.persistMeta({ packs, icons, cachedAt: new Date().toISOString() });
    } catch {
      await this.restoreCachedMeta();
      if (!this.packsSignal().length) {
        this.errorSignal.set('errors.iconStoreLoad');
      }
    } finally {
      this.loadingSignal.set(false);
    }
  }

  async loadPack(packId: string): Promise<void> {
    await this.load();
    const icons = this.iconsForPack(packId);
    await Promise.all(icons.map((icon) => this.ensureIcon(icon)));
  }

  async ensureById(iconId: string): Promise<void> {
    await this.load();
    const icon = this.iconsSignal().find((item) => item.id === iconId);
    if (icon) {
      await this.ensureIcon(icon);
    }
  }

  iconsForPack(packId: string): RemoteItemIcon[] {
    return this.iconsSignal().filter((icon) => icon.pack_id === packId);
  }

  sourceFor(iconId: string): string | null {
    const cached = this.sourcesSignal()[iconId];
    if (cached) {
      return cached;
    }

    const icon = this.iconsSignal().find((item) => item.id === iconId);
    return this.online() && icon ? this.publicUrl(icon) : null;
  }

  isCached(iconId: string): boolean {
    return this.cachedSignal()[iconId] === true;
  }

  private async ensureIcon(icon: RemoteItemIcon): Promise<void> {
    if (this.sourcesSignal()[icon.id]) {
      return;
    }

    const existing = this.pending.get(icon.id);
    if (existing) {
      return existing;
    }

    const work = this.loadIcon(icon);
    this.pending.set(icon.id, work);
    try {
      await work;
    } finally {
      this.pending.delete(icon.id);
    }
  }

  private async fetchAll<T>(table: string, order: string[]): Promise<T[]> {
    const pageSize = 1000;
    const rows: T[] = [];

    for (let from = 0; ; from += pageSize) {
      let query = this.supabase.from(table).select('*');
      for (const column of order) {
        query = query.order(column);
      }

      const { data, error } = await query.range(from, from + pageSize - 1);
      if (error) {
        throw error;
      }

      const page = (data ?? []) as T[];
      rows.push(...page);
      if (page.length < pageSize) {
        break;
      }
    }

    return rows;
  }

  private async loadIcon(icon: RemoteItemIcon): Promise<void> {
    const cacheKey = this.cacheKey(icon);

    const cached = await this.readCached(cacheKey);
    if (cached) {
      this.setSource(icon.id, cached, true);
      return;
    }

    if (!this.network.connected()) {
      return;
    }

    try {
      const response = await fetch(this.publicUrl(icon));
      if (!response.ok) {
        return;
      }

      const blob = await response.blob();
      const dataUrl = await this.blobToDataUrl(blob);
      await this.writeCached(cacheKey, blob, dataUrl);
      this.setSource(icon.id, dataUrl, true);
    } catch {
      // An icon that cannot be downloaded stays unavailable; the picker shows
      // it as offline instead of failing the whole pack.
    }
  }

  private async readCached(cacheKey: string): Promise<string | null> {
    if (this.isNative()) {
      try {
        const result = await Filesystem.readFile({ path: cacheKey, directory: Directory.Cache });
        return this.base64ToDataUrl(String(result.data));
      } catch {
        return null;
      }
    }

    if (typeof caches === 'undefined') {
      return null;
    }

    const cache = await caches.open(CACHE_NAME);
    const response = await cache.match(cacheKey);
    return response ? this.blobToDataUrl(await response.blob()) : null;
  }

  private async writeCached(cacheKey: string, blob: Blob, dataUrl: string): Promise<void> {
    if (this.isNative()) {
      await Filesystem.writeFile({
        path: cacheKey,
        data: dataUrl.split(',')[1] ?? '',
        directory: Directory.Cache,
        recursive: true,
      });
      return;
    }

    if (typeof caches !== 'undefined') {
      const cache = await caches.open(CACHE_NAME);
      await cache.put(cacheKey, new Response(blob, { headers: { 'Content-Type': 'image/png' } }));
    }
  }

  private setSource(iconId: string, source: string, cached: boolean): void {
    this.sourcesSignal.update((sources) => ({ ...sources, [iconId]: source }));
    if (cached) {
      this.cachedSignal.update((state) => ({ ...state, [iconId]: true }));
    }
  }

  private cacheKey(icon: RemoteItemIcon): string {
    const safeId = icon.id.replace(/[^a-zA-Z0-9._-]/g, '__');
    return `${CACHE_DIR}/${icon.pack_id}-v${this.packVersion(icon.pack_id)}/${safeId}.png`;
  }

  private publicUrl(icon: RemoteItemIcon): string {
    return `${environment.supabaseUrl}/storage/v1/object/public/item-icons/${icon.storage_path}?v=${this.packVersion(icon.pack_id)}`;
  }

  private packVersion(packId: string): number {
    return this.packsSignal().find((pack) => pack.id === packId)?.version ?? 1;
  }

  private isNative(): boolean {
    return Capacitor.isNativePlatform();
  }

  private versionsChanged(previous: RemoteIconPack[], next: RemoteIconPack[]): boolean {
    return next.some((pack) => previous.find((old) => old.id === pack.id)?.version !== pack.version);
  }

  private async clearCache(): Promise<void> {
    if (this.isNative()) {
      try {
        await Filesystem.rmdir({ path: CACHE_DIR, directory: Directory.Cache, recursive: true });
      } catch {
        // Nothing cached yet.
      }
    } else if (typeof caches !== 'undefined') {
      await caches.delete(CACHE_NAME);
    }

    this.sourcesSignal.set({});
    this.cachedSignal.set({});
  }

  private async restoreCachedMeta(): Promise<void> {
    const meta = await this.readMeta();
    if (meta) {
      this.packsSignal.set(meta.packs);
      this.iconsSignal.set(meta.icons);
      this.loadedSignal.set(true);
    }
  }

  private async readMeta(): Promise<IconStoreMeta | null> {
    try {
      const { value } = await Preferences.get({ key: META_KEY });
      if (!value) {
        return null;
      }
      const parsed = JSON.parse(value) as IconStoreMeta;
      return Array.isArray(parsed.packs) && Array.isArray(parsed.icons) ? parsed : null;
    } catch {
      return null;
    }
  }

  private async persistMeta(meta: IconStoreMeta): Promise<void> {
    try {
      await Preferences.set({ key: META_KEY, value: JSON.stringify(meta) });
    } catch {
      // The catalogue still works for this session.
    }
  }

  private async blobToDataUrl(blob: Blob): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    });
  }

  private base64ToDataUrl(data: string): string {
    return data.startsWith('data:') ? data : `data:image/png;base64,${data}`;
  }
}
