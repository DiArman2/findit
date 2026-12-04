import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../core/services/auth.service';
import { NotificacionesService } from '../core/services/notificaciones.service';
import { Icon } from '../shared/components/icon/icon';
import { Logo } from './logo';

/** Navegación superior (los enlaces se ocultan en móvil, donde manda la barra inferior). */
@Component({
  selector: 'app-cabecera',
  imports: [RouterLink, RouterLinkActive, Icon, Logo],
  template: `
    <header class="contenedor barra">
      <a class="marca" routerLink="/" aria-label="FindIt, ir al inicio"><app-logo /></a>

      <nav aria-label="Principal">
        <ul>
          <li>
            <a routerLink="/" routerLinkActive="activo" ariaCurrentWhenActive="page" [routerLinkActiveOptions]="{ exact: true }">Inicio</a>
          </li>
          <li><a routerLink="/" fragment="explorar">Explorar</a></li>
          @if (auth.autenticado()) {
            <li>
              <a routerLink="/mi-espacio" routerLinkActive="activo" ariaCurrentWhenActive="page">
                Mi espacio
                @if (avisos.noLeidas(); as n) {
                  <span class="contador">{{ n }}<span class="oculto-visual"> avisos sin leer</span></span>
                }
              </a>
            </li>
          } @else {
            <li><a routerLink="/" fragment="como-funciona">Cómo funciona</a></li>
          }
        </ul>
      </nav>

      <div class="lado">
        @if (auth.autenticado()) {
          <button class="btn btn--icono" type="button" (click)="salir()" [attr.aria-label]="'Cerrar sesión de ' + nombre()" title="Cerrar sesión">
            <app-icon nombre="salir" />
          </button>
        }
        <a class="btn principal" [routerLink]="accion().ruta">
          {{ accion().texto }}
          <span class="btn__flecha"><app-icon nombre="derecha" [tam]="16" /></span>
        </a>
      </div>
    </header>
  `,
  styleUrl: './cabecera.scss',
})
export class Cabecera {
  protected readonly auth = inject(AuthService);
  protected readonly avisos = inject(NotificacionesService);
  private readonly router = inject(Router);

  protected readonly nombre = computed(() => this.auth.usuarioActual()?.nombre ?? '');
  protected readonly accion = computed(() => {
    if (!this.auth.autenticado()) return { texto: 'Iniciar sesión', ruta: '/login' };
    return this.auth.esAdmin()
      ? { texto: 'Administrar', ruta: '/admin' }
      : { texto: 'Publicar', ruta: '/publicar' };
  });

  /** Primero se sale de la vista: si hay datos sin guardar y la persona decide quedarse, la sesión sigue. */
  protected async salir(): Promise<void> {
    await this.router.navigateByUrl('/');
    if (this.router.url.split(/[?#]/)[0] === '/') this.auth.logout();
  }
}
