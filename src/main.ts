import { inject, isDevMode, provideAppInitializer } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import {
  PreloadAllModules,
  RouteReuseStrategy,
  provideRouter,
  withComponentInputBinding,
  withPreloading,
} from '@angular/router';
import { Capacitor } from '@capacitor/core';
import { IonicRouteStrategy, provideIonicAngular } from '@ionic/angular';

import { AppComponent } from './app/app.component';
import { routes } from './app/app.routes';
import { AuthService } from './app/core/auth/auth.service';
import { ConnectionService } from './app/core/network/connection.service';
import { NetworkService } from './app/core/network/network.service';
import { NotificationsService } from './app/core/notifications/notifications.service';
import { SyncService } from './app/core/sync/sync.service';
import { ThemeService } from './app/core/ui/theme.service';
import { PartyService } from './app/features/party/party.service';

declare global {
  interface Window {
    TableTrackNative?: { ready: () => void };
  }
}

const splash = document.getElementById('tt-splash');

function hideSplash(): void {
  if (!splash || splash.classList.contains('is-hidden')) {
    return;
  }

  splash.classList.add('is-hidden');
  window.setTimeout(() => splash.remove(), 420);
  window.TableTrackNative?.ready();
}

// The static splash in index.html covers the first render. It disappears when
// the initial data is loaded, with a safety timeout for failed connections.
window.addEventListener('tabletrack:ready', hideSplash, { once: true });
window.setTimeout(hideSplash, 6000);

bootstrapApplication(AppComponent, {
  providers: [
    { provide: RouteReuseStrategy, useClass: IonicRouteStrategy },
    provideIonicAngular(),
    provideRouter(routes, withPreloading(PreloadAllModules), withComponentInputBinding()),
    provideAppInitializer(() => {
      // Do not block the boot on the network: cached data is shown immediately
      // and the queue is flushed before the server snapshot is loaded.
      const connection = inject(ConnectionService);
      const network = inject(NetworkService);
      const theme = inject(ThemeService);
      const notifications = inject(NotificationsService);
      const auth = inject(AuthService);
      const sync = inject(SyncService);
      const party = inject(PartyService);

      void (async () => {
        try {
          await network.initialize();
          await theme.initialize();
          void notifications.initialize();
          void connection.check();
          await auth.initialize();
          await sync.initialize();
          await party.load();
        } finally {
          window.dispatchEvent(new Event('tabletrack:ready'));
        }
      })();
    }),
  ],
});

// The Android/iOS build runs from the local bundle, so only the PWA needs the
// service worker. Registration waits for load to keep the first paint fast.
if (!isDevMode() && !Capacitor.isNativePlatform() && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('sw.js').catch((error: unknown) => {
      console.warn('TableTrack: service worker registration failed', error);
    });
  });
}
