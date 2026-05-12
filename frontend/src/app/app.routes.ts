import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'partners' },
  {
    path: 'partners',
    loadComponent: () =>
      import('./features/partners/partner-list/partner-list').then((m) => m.PartnerListComponent),
  },
  {
    path: 'foods',
    loadComponent: () =>
      import('./features/foods/food-list/food-list').then((m) => m.FoodListComponent),
  },
  {
    path: 'couriers',
    loadComponent: () =>
      import('./features/couriers/courier-list/courier-list').then((m) => m.CourierListComponent),
  },
  {
    path: 'couriers/:id/orders',
    loadComponent: () =>
      import('./features/couriers/courier-orders/courier-orders').then((m) => m.CourierOrdersComponent),
  },
  {
    path: 'orders',
    pathMatch: 'full',
    loadComponent: () =>
      import('./features/orders/order-list/order-list').then((m) => m.OrderListComponent),
  },
  {
    path: 'orders/new',
    loadComponent: () =>
      import('./features/orders/order-create/order-create').then((m) => m.OrderCreateComponent),
  },
  {
    path: 'orders/assign',
    loadComponent: () =>
      import('./features/orders/assignment/assignment').then((m) => m.AssignmentComponent),
  },
  {
    path: 'stats',
    loadComponent: () =>
      import('./features/orders/daily-stats/daily-stats').then((m) => m.DailyStatsComponent),
  },
  {
    path: 'login',
    loadComponent: () => import('./features/auth/login/login').then((m) => m.LoginComponent),
  },
  {
    path: 'register',
    loadComponent: () =>
      import('./features/auth/register/register').then((m) => m.RegisterComponent),
  },
  { path: '**', redirectTo: 'partners' },
];
