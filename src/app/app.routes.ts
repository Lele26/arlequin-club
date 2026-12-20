import { Routes } from '@angular/router';

const SITE = 'Arlequin Club';

// Pages en cours de préparation : voir la branche `work` pour leur version complète.
const maintenance = () => import('./pages/maintenance/maintenance').then(m => m.Maintenance);

export const routes: Routes = [
  { path: '', title: SITE, loadComponent: () => import('./pages/home/home').then(m => m.Home) },
  { path: 'contact', title: `Contact · ${SITE}`, loadComponent: () => import('./pages/contact/contact').then(m => m.Contact) },
  { path: 'garage', title: `En maintenance · ${SITE}`, loadComponent: maintenance },
  { path: 'blog', title: `En maintenance · ${SITE}`, loadComponent: maintenance },
  { path: 'raids', title: `En maintenance · ${SITE}`, loadComponent: maintenance },
  { path: 'sponsors', title: `En maintenance · ${SITE}`, loadComponent: maintenance },
  { path: '**', redirectTo: '' },
];
