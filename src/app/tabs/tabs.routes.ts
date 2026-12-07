import type { Routes } from '@angular/router';

import { TabsPage } from './tabs.page';

export const routes: Routes = [
  {
    path: 'tabs',
    component: TabsPage,
    children: [
      {
        path: 'party',
        loadComponent: () => import('../features/party/party.page').then((m) => m.PartyPage),
      },
      {
        path: 'character',
        loadComponent: () => import('../features/character/character.page').then((m) => m.CharacterPage),
      },
      {
        path: 'inventory',
        loadComponent: () => import('../features/inventory/inventory.page').then((m) => m.InventoryPage),
      },
      {
        path: 'dice',
        loadComponent: () => import('../features/dice/dice.page').then((m) => m.DicePage),
      },
      {
        path: '',
        redirectTo: 'party',
        pathMatch: 'full',
      },
    ],
  },
  {
    path: '',
    redirectTo: '/tabs/party',
    pathMatch: 'full',
  },
];
