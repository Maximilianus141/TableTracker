import { inject, provideAppInitializer } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import {
  PreloadAllModules,
  RouteReuseStrategy,
  provideRouter,
  withComponentInputBinding,
  withPreloading,
} from '@angular/router';
import { IonicRouteStrategy, provideIonicAngular } from '@ionic/angular';

import { AppComponent } from './app/app.component';
import { routes } from './app/app.routes';
import { AuthService } from './app/core/auth/auth.service';
import { ConnectionService } from './app/core/network/connection.service';
import { SyncService } from './app/core/sync/sync.service';
import { PartyService } from './app/features/party/party.service';

bootstrapApplication(AppComponent, {
  providers: [
    { provide: RouteReuseStrategy, useClass: IonicRouteStrategy },
    provideIonicAngular(),
    provideRouter(routes, withPreloading(PreloadAllModules), withComponentInputBinding()),
    provideAppInitializer(() => {
      // Do not block the boot on the network: cached data is shown immediately
      // and the queue is flushed before the server snapshot is loaded.
      void inject(ConnectionService).check();

      const auth = inject(AuthService);
      const sync = inject(SyncService);
      const party = inject(PartyService);

      void (async () => {
        await auth.initialize();
        await sync.initialize();
        await party.load();
      })();
    }),
  ],
});
