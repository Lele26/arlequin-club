import { Routes } from '@angular/router';

const SITE = 'Arlequin Club';

export const routes: Routes = [
  { path: '', title: SITE, loadComponent: () => import('./pages/home/home').then(m => m.Home) },
  { path: 'garage', title: `Le garage · ${SITE}`, loadComponent: () => import('./pages/garage/garage').then(m => m.Garage) },
  { path: 'blog', title: `Le blog · ${SITE}`, loadComponent: () => import('./pages/blog/blog').then(m => m.Blog) },
  { path: 'raids', title: `Les raids · ${SITE}`, loadComponent: () => import('./pages/raids/raids').then(m => m.Raids) },
  { path: 'sponsors', title: `Sponsors · ${SITE}`, loadComponent: () => import('./pages/sponsors/sponsors').then(m => m.Sponsors) },
  { path: 'contact', title: `Contact · ${SITE}`, loadComponent: () => import('./pages/contact/contact').then(m => m.Contact) },
  { path: '**', redirectTo: '' },
];
