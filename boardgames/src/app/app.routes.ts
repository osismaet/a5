import type { Routes } from '@angular/router';

export const routes: Routes = [
  /* ---- Full-screen pages: no tab bar (opened from the "+" buttons) ---- */
  {
    path: 'game/new',
    loadComponent: () => import('./pages/game-form/game-form.page').then((m) => m.GameFormPage),
  },
  {
    path: 'game/:id/edit',
    loadComponent: () => import('./pages/game-form/game-form.page').then((m) => m.GameFormPage),
  },
  {
    // optional query param: /log-play?gameId=3 preselects that game
    path: 'log-play',
    loadComponent: () =>
      import('./pages/log-play-form/log-play-form.page').then((m) => m.LogPlayFormPage),
  },
  {
    path: 'log-play/:id/edit',
    loadComponent: () =>
      import('./pages/log-play-form/log-play-form.page').then((m) => m.LogPlayFormPage),
  },

  /* ---- Pages inside the tab bar ---- */
  {
    path: '',
    loadChildren: () => import('./tabs/tabs.routes').then((m) => m.routes),
  },
];
