import type { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadChildren: () => import('./tabs/tabs.routes').then((m) => m.routes),
  },
  {
    path: 'home',
    loadComponent: () => import('./pages/home/home.page').then((m) => m.HomePage),
  },
  {
    path: 'collection',
    loadComponent: () => import('./pages/collection/collection.page').then((m) => m.CollectionPage),
  },
  {
    path: 'logs',
    loadComponent: () => import('./pages/logs/logs.page').then((m) => m.LogsPage),
  },
  {
    path: 'stats',
    loadComponent: () => import('./pages/stats/stats.page').then((m) => m.StatsPage),
  },
  {
    path: 'game-detail',
    loadComponent: () => import('./pages/game-detail/game-detail.page').then((m) => m.GameDetailPage),
  },
  {
    path: 'game-form',
    loadComponent: () => import('./pages/game-form/game-form.page').then((m) => m.GameFormPage),
  },
  {
    path: 'log-play-form',
    loadComponent: () => import('./pages/log-play-form/log-play-form.page').then((m) => m.LogPlayFormPage),
  },
];
