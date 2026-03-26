import { Routes } from '@angular/router';
import { Shell } from './layout/shell/shell';

export const routes: Routes = [
  {
    path: '',
    component: Shell,
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./pages/dashboard/dashboard').then((m) => m.Dashboard),
      },
      {
        path: 'accounts',
        loadComponent: () =>
          import('./pages/accounts/accounts').then((m) => m.Accounts),
      },
      {
        path: 'debts',
        loadComponent: () =>
          import('./pages/debts/debts').then((m) => m.Debts),
      },
      {
        path: 'fixed-expenses',
        loadComponent: () =>
          import('./pages/fixed-expenses/fixed-expenses').then((m) => m.FixedExpenses),
      },
      {
        path: 'income',
        loadComponent: () =>
          import('./pages/income/income').then((m) => m.IncomePage),
      },
      {
        path: 'transactions',
        loadComponent: () =>
          import('./pages/transactions/transactions').then((m) => m.Transactions),
      },
      {
        path: 'calendario',
        loadComponent: () =>
          import('./pages/calendario/calendario').then((m) => m.Calendario),
      },
      {
        path: 'reporte',
        loadComponent: () =>
          import('./pages/reporte/reporte').then((m) => m.Reporte),
      },
    ],
  },
  { path: '**', redirectTo: 'dashboard' },
];
