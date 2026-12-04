import { DatePipe } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { Caso, Contacto, EstadoCaso } from '../../../core/models/models';
import { Icon } from '../icon/icon';
import { StatusBadge, ValorBadge } from '../status-badge/status-badge';

/** En el historial cada estado se nombra como algo que ya ocurrió. */
const PASOS: Record<EstadoCaso, string> = {
  abierto: 'Reclamo enviado',
  confirmada: 'Reclamo aceptado',
  entregado: 'Objeto entregado',
  cerrado: 'Caso cerrado',
};

/**
 * Estado de un reclamo: etiqueta, recorrido, motivo y contacto.
 * El contacto llega ya autorizado (casos.contactoContraparte); si es null no se muestra nada.
 */
@Component({
  selector: 'app-caso-estado',
  imports: [DatePipe, Icon, StatusBadge],
  template: `
    <div class="linea">
      <app-status-badge [valor]="badge()" />
      @if (caso().reporte && !caso().reporte!.resolucion) {
        <span class="reporte"><app-icon nombre="bandera" [tam]="16" /> Reporte en revisión</span>
      }
    </div>
    @if (caso().motivo) {
      <p class="ayuda">Motivo: {{ caso().motivo }}</p>
    }
    <ol>
      @for (h of caso().historial; track $index) {
        <li>{{ pasos[h.estado] }} <span class="ayuda">{{ h.fecha | date: 'dd/MM/yyyy HH:mm' }}</span></li>
      }
    </ol>
    @if (contacto(); as c) {
      <div class="contacto">
        <h4>Contacto para coordinar</h4>
        <p><app-icon nombre="usuario" [tam]="18" /> {{ c.nombre }}</p>
        <p><app-icon nombre="correo" [tam]="18" /> <a [href]="'mailto:' + c.correo">{{ c.correo }}</a></p>
        @if (c.telefono) {
          <p><app-icon nombre="telefono" [tam]="18" /> <a [href]="'tel:' + c.telefono">{{ c.telefono }}</a></p>
        }
      </div>
    }
  `,
  styles: `
    :host { display: grid; gap: 0.75rem; width: 100%; }
    .linea { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; }
    .reporte { display: inline-flex; align-items: center; gap: 0.25rem; color: var(--fi-error); font-size: 0.875rem; }
    ol { display: grid; gap: 0.25rem; list-style: none; font-size: 0.9375rem; }
    li { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 0 1rem; padding: 0.375rem 0; border-bottom: 1px solid var(--fi-linea); }
    li:last-child { border: 0; }
    .contacto { display: grid; gap: 0.5rem; padding: 1.25rem; border-radius: var(--fi-radio-sm); background: var(--fi-acento-suave); overflow-wrap: anywhere; }
    h4 { margin: 0; font-weight: 500; }
    .contacto p { display: flex; align-items: center; gap: 0.5rem; }
  `,
})
export class CasoEstado {
  readonly caso = input.required<Caso>();
  readonly contacto = input<Contacto | null>(null);

  protected readonly pasos = PASOS;
  protected readonly badge = computed<ValorBadge>(() => this.caso().resultado ?? this.caso().estado);
}
