import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../core/services/auth.service';
import { NotificacionesService } from '../core/services/notificaciones.service';
import { Icon, NombreIcono } from '../shared/components/icon/icon';

interface Enlace {
  texto: string;
  ruta: string;
  icono: NombreIcono;
  exacto?: boolean;
  avisos?: boolean;
  /** Ancla dentro de la vista (Explorar): no se marca como activa, igual que en la cabecera. */
  fragmento?: string;
}

/** Navegación principal en móvil. */
@Component({
  selector: 'app-barra-inferior',
  imports: [RouterLink, RouterLinkActive, Icon],
  template: `
    <nav aria-label="Navegación móvil">
      @for (e of enlaces(); track e.texto) {
        <a
          [routerLink]="e.ruta"
          [fragment]="e.fragmento"
          [routerLinkActive]="e.fragmento ? [] : 'activo'"
          ariaCurrentWhenActive="page"
          [routerLinkActiveOptions]="{ exact: !!e.exacto }"
        >
          <span class="icono">
            <app-icon [nombre]="e.icono" [tam]="22" />
            @if (e.avisos && avisos.noLeidas() > 0) {
              <span class="punto">{{ avisos.noLeidas() }}<span class="oculto-visual"> avisos sin leer</span></span>
            }
          </span>
          {{ e.texto }}
        </a>
      }
    </nav>
  `,
  styleUrl: './barra-inferior.scss',
})
export class BarraInferior {
  private readonly auth = inject(AuthService);
  protected readonly avisos = inject(NotificacionesService);

  protected readonly enlaces = computed<Enlace[]>(() => {
    const inicio: Enlace = { texto: 'Inicio', ruta: '/', icono: 'inicio', exacto: true };
    const explorar: Enlace = { texto: 'Explorar', ruta: '/', fragmento: 'explorar', icono: 'buscar' };
    const publicar: Enlace = { texto: 'Publicar', ruta: '/publicar', icono: 'mas' };
    const espacio: Enlace = { texto: 'Mi espacio', ruta: '/mi-espacio', icono: 'usuario', avisos: true };
    if (!this.auth.autenticado()) {
      return [inicio, explorar, publicar, { texto: 'Entrar', ruta: '/login', icono: 'entrar' }];
    }
    // Misma regla que la cabecera: la administración no publica ni tiene "Mi espacio" en la navegación
    return this.auth.esAdmin()
      ? [
          inicio,
          explorar,
          { texto: 'Administración', ruta: '/admin', icono: 'escudo' },
        ]
      : [inicio, explorar, publicar, espacio];
  });
}
