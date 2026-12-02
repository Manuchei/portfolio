import { Routes } from '@angular/router';

import { authGuard } from './core/guards/auth.guard';
import { cambiosPendientesGuard } from './core/guards/cambios-pendientes.guard';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/inicio/inicio.component').then((m) => m.InicioComponent),
    title: 'Eva Gainzarain | Fotografía',
  },
  {
    path: 'portfolio',
    loadComponent: () =>
      import('./pages/portfolio/portfolio.component').then(
        (m) => m.PortfolioComponent,
      ),
    title: 'Portfolio | Eva Gainzarain',
  },
  {
    path: 'sobre-mi',
    loadComponent: () =>
      import('./pages/sobre-mi/sobre-mi.component').then(
        (m) => m.SobreMiComponent,
      ),
    title: 'Sobre mí | Eva Gainzarain',
  },
  {
    path: 'contacto',
    loadComponent: () =>
      import('./pages/contacto/contacto.component').then(
        (m) => m.ContactoComponent,
      ),
    title: 'Contacto | Eva Gainzarain',
  },
  {
    path: 'admin/reportajes',
    canActivate: [authGuard],
    canDeactivate: [cambiosPendientesGuard],
    loadComponent: () =>
      import('./pages/admin-reportajes/admin-reportajes.component').then(
        (m) => m.AdminReportajesComponent,
      ),
    title: 'Reportajes | Eva Gainzarain',
  },
  {
    path: 'admin/inicio',
    canActivate: [authGuard],
    canDeactivate: [cambiosPendientesGuard],
    loadComponent: () =>
      import('./pages/admin-inicio/admin-inicio.component').then(
        (m) => m.AdminInicioComponent,
      ),
    title: 'Editar Inicio | Eva Gainzarain',
  },
  {
    path: 'admin/sobre-mi',
    canActivate: [authGuard],
    canDeactivate: [cambiosPendientesGuard],
    loadComponent: () =>
      import('./pages/admin-sobre-mi/admin-sobre-mi.component').then(
        (m) => m.AdminSobreMiComponent,
      ),
    title: 'Editar Sobre mí | Eva Gainzarain',
  },
  {
    path: 'admin/contacto',
    canActivate: [authGuard],
    canDeactivate: [cambiosPendientesGuard],
    loadComponent: () =>
      import('./pages/admin-contacto/admin-contacto.component').then(
        (m) => m.AdminContactoComponent,
      ),
    title: 'Editar Contacto | Eva Gainzarain',
  },
  {
    path: 'admin',
    pathMatch: 'full',
    canActivate: [authGuard],
    canDeactivate: [cambiosPendientesGuard],
    loadComponent: () =>
      import('./pages/panel-admin/panel-admin.component').then(
        (m) => m.PanelAdminComponent,
      ),
    title: 'Panel de administración | Eva Gainzarain',
  },
  {
    path: 'acceso',
    loadComponent: () =>
      import('./pages/acceso/acceso.component').then((m) => m.AccesoComponent),
    title: 'Acceso | Eva Gainzarain',
  },
  {
    path: '**',
    redirectTo: '',
  },
];
