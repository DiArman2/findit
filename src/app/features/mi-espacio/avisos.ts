import { DatePipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Notificacion, TipoNotificacion } from '../../core/models/models';
import { NotificacionesService } from '../../core/services/notificaciones.service';
import { EmptyState } from '../../shared/components/empty-state/empty-state';
import { Icon, NombreIcono } from '../../shared/components/icon/icon';
import { inyectarEjecutor } from '../../shared/utils/ejecutar';

const ICONOS: Record<TipoNotificacion, NombreIcono> = { coincidencia: 'coincidencia', caso: 'entrega', sistema: 'info' };

@Component({
  selector: 'app-avisos',
  imports: [DatePipe, RouterLink, EmptyState, Icon],
  template: `
    @if (filas().length) {
      <div class="panel">
        <div class="barra">
          <p role="status">{{ servicio.noLeidas() }} sin leer</p>
          <button class="btn" type="button" [disabled]="!servicio.noLeidas()" (click)="marcarTodas()"><app-icon nombre="check" [tam]="18" /> Marcar todas como leídas</button>
        </div>
        <ul>
          @for (f of filas(); track f.aviso.id) {
            <li [class.nuevo]="!f.aviso.leida">
              <span class="icono"><app-icon [nombre]="iconos[f.aviso.tipo]" /></span>
              <div class="texto">
                @if (!f.aviso.leida) { <span class="oculto-visual">Sin leer: </span> }
                @if (f.enlace) {
                  <a [routerLink]="f.enlace" (click)="servicio.marcarLeida(f.aviso.id)">{{ f.aviso.mensaje }}</a>
                } @else {
                  <p>{{ f.aviso.mensaje }}</p>
                }
                <time class="ayuda" [attr.datetime]="f.aviso.creadoEn">{{ f.aviso.creadoEn | date: 'dd/MM/yyyy HH:mm' }}</time>
              </div>
              @if (!f.aviso.leida) {
                <button class="btn btn--icono" type="button" aria-label="Marcar como leído" title="Marcar como leído" (click)="marcar(f.aviso)"><app-icon nombre="check" [tam]="18" /></button>
              }
            </li>
          }
        </ul>
      </div>
    } @else {
      <app-empty-state icono="campana" titulo="No tienes avisos" texto="Aquí verás coincidencias y novedades de tus reclamos." />
    }
  `,
  styles: `
    .barra { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.75rem; margin-bottom: 1.25rem; }
    .barra .btn { gap: 0.5rem; }
    ul { display: grid; gap: var(--fi-hueco); list-style: none; }
    li { display: flex; align-items: center; gap: 1rem; padding: 1rem 1.25rem; border-radius: var(--fi-radio-sm); background: var(--fi-fondo); }
    .nuevo { background: var(--fi-acento-suave); }
    .nuevo a, .nuevo p { font-weight: 550; }
    .icono { display: grid; flex: none; place-items: center; width: 2.5rem; height: 2.5rem; border-radius: 50%; background: var(--fi-superficie); color: var(--fi-bosque); }
    .texto { display: grid; flex: 1; gap: 0.25rem; min-width: 0; overflow-wrap: anywhere; }
    a { text-underline-offset: 3px; }
    a:not(:hover) { text-decoration-color: var(--fi-borde-control); }
    .btn--icono { flex: none; }
    @media (max-width: 479px) { .icono { display: none; } }
  `,
})
export class Avisos {
  protected readonly servicio = inject(NotificacionesService);
  private readonly router = inject(Router);
  private readonly ejecutar = inyectarEjecutor();

  protected readonly iconos = ICONOS;
  protected readonly filas = computed(() =>
    this.servicio.mias().map((aviso) => ({ aviso, enlace: aviso.enlace ? this.router.parseUrl(aviso.enlace) : null })),
  );

  protected marcar(n: Notificacion): void {
    this.ejecutar(() => this.servicio.marcarLeida(n.id), 'Aviso marcado como leído.');
  }

  protected marcarTodas(): void {
    this.ejecutar(() => this.servicio.marcarTodasLeidas(), 'Todos los avisos están leídos.');
  }
}
