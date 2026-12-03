import { Routes } from '@angular/router';
import { authGuard, loginGuard } from './core/auth.guard';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () => import('./features/home/home.component').then((m) => m.HomeComponent),
  },
  {
    path: 'login',
    canActivate: [loginGuard],
    loadComponent: () => import('./features/auth/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'cadastro',
    loadComponent: () =>
      import('./features/licenses/license-request.component').then((m) => m.LicenseRequestComponent),
  },
  { path: 'licenses', pathMatch: 'full', redirectTo: 'cadastro' },
  {
    path: 'pagamento/retorno',
    loadComponent: () =>
      import('./features/licenses/payment-return.component').then((m) => m.PaymentReturnComponent),
  },
  {
    path: 'ativar-conta',
    loadComponent: () =>
      import('./features/auth/activate-account.component').then((m) => m.ActivateAccountComponent),
  },
  {
    path: 'dashboard',
    canActivate: [authGuard],
    loadChildren: () => import('./features/dashboard/dashboard.routes').then((m) => m.DASHBOARD_ROUTES),
  },
  { path: '**', redirectTo: '' },
];
