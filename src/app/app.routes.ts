import { Routes } from '@angular/router';
import { cambiosGuard } from './core/guards/cambios.guard';
import { adminGuard, authGuard, invitadoGuard, publicadorGuard } from './core/guards/auth.guard';

const publicar = () => import('./features/publicar/publicar').then((m) => m.Publicar);
const acceso = () => import('./features/acceso/acceso').then((m) => m.Acceso);

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'FindIt · Objetos perdidos ESPE',
    loadComponent: () => import('./features/inicio/inicio').then((m) => m.Inicio),
  },
  {
    path: 'publicar',
    title: 'Publicar · FindIt',
    canActivate: [publicadorGuard],
    canDeactivate: [cambiosGuard],
    loadComponent: publicar,
  },
  {
    path: 'publicar/:id/editar',
    title: 'Editar publicación · FindIt',
    canActivate: [publicadorGuard],
    canDeactivate: [cambiosGuard],
    loadComponent: publicar,
  },
  {
    path: 'objeto/:id',
    title: 'Objeto · FindIt',
    loadComponent: () => import('./features/detalle/detalle').then((m) => m.Detalle),
  },
  {
    path: 'mi-espacio',
    title: 'Mi espacio · FindIt',
    canActivate: [authGuard],
    loadComponent: () => import('./features/mi-espacio/mi-espacio').then((m) => m.MiEspacio),
  },
  {
    path: 'admin',
    title: 'Administración · FindIt',
    canActivate: [adminGuard],
    loadComponent: () => import('./features/admin/admin').then((m) => m.Admin),
  },
  {
    path: 'login',
    title: 'Iniciar sesión · FindIt',
    data: { modo: 'login' },
    canActivate: [invitadoGuard],
    loadComponent: acceso,
  },
  {
    path: 'registro',
    title: 'Crear cuenta · FindIt',
    data: { modo: 'registro' },
    canActivate: [invitadoGuard],
    loadComponent: acceso,
  },
  {
    path: '**',
    title: 'Página no encontrada · FindIt',
    loadComponent: () =>
      import('./features/no-encontrado/no-encontrado').then((m) => m.NoEncontrado),
  },
];
