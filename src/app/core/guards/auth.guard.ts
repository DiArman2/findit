import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

/** Exige sesión iniciada; si no, redirige a /login guardando la ruta de retorno. */
export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.autenticado() ? true : router.createUrlTree(['/login'], { queryParams: { volver: state.url } });
};

/** Exige rol administrador. */
export const adminGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (!auth.autenticado()) return router.createUrlTree(['/login'], { queryParams: { volver: state.url } });
  return auth.esAdmin() ? true : router.createUrlTree(['/']);
};

/** Publicar exige sesión de usuario: la administración modera, no publica. */
export const publicadorGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (!auth.autenticado()) return router.createUrlTree(['/login'], { queryParams: { volver: state.url } });
  return auth.esAdmin() ? router.createUrlTree(['/admin']) : true;
};

/** Login y registro son solo para visitantes. */
export const invitadoGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.autenticado() ? inject(Router).createUrlTree(['/']) : true;
};
