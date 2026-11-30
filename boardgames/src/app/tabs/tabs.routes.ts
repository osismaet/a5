import type { Routes } from '@angular/router';

import { TabsPage } from './tabs.page';

export const routes: Routes = [
  {
    path: 'tabs',
    component: TabsPage,
    children: [
      {
        path: 'home',
        loadComponent: () => import('../pages/home/home.page').then((m) => m.HomePage),
      },
      {
        path: 'games',
        loadComponent: () =>
          import('../pages/collection/collection.page').then((m) => m.CollectionPage),
      },
      {
        // Game Detail stays inside the Games tab, so the tab bar remains visible
        path: 'games/:id',
        loadComponent: () =>
          import('../pages/game-detail/game-detail.page').then((m) => m.GameDetailPage),
      },
      {
        path: 'logs',
        loadComponent: () => import('../pages/logs/logs.page').then((m) => m.LogsPage),
      },
      {
        path: 'stats',
        loadComponent: () => import('../pages/stats/stats.page').then((m) => m.StatsPage),
      },
      {
        path: '',
        redirectTo: '/tabs/home',
        pathMatch: 'full',
      },
    ],
  },
  {
    path: '',
    redirectTo: '/tabs/home',
    pathMatch: 'full',
  },
];
