import { Component, computed, input } from '@angular/core';
import { DesgloseCoincidencia } from '../../../core/models/models';
import { PESOS } from '../../../core/utils/matching';

/** Explica de dónde sale el porcentaje de una coincidencia. */
@Component({
  selector: 'app-match-breakdown',
  template: `
    <dl>
      @for (f of filas(); track f.nombre) {
        <div>
          <dt>{{ f.nombre }} <span>pesa {{ f.peso }} %</span></dt>
          <dd><span class="barra" aria-hidden="true"><span [style.width.%]="f.pct"></span></span>{{ f.pct }} %</dd>
        </div>
      }
    </dl>
  `,
  styles: `
    dl { display: grid; gap: 0.625rem; font-size: 0.875rem; }
    div { display: grid; grid-template-columns: minmax(7.5rem, auto) 1fr; align-items: center; gap: 0.25rem 1rem; }
    dt span { color: var(--fi-anillo-texto, var(--fi-suave)); font-size: 0.8125rem; }
    dt span { display: block; }
    dd { display: flex; align-items: center; gap: 0.75rem; white-space: nowrap; }
    .barra { flex: 1; height: 0.5rem; overflow: hidden; border-radius: var(--fi-radio-pill); background: var(--fi-anillo-pista, var(--fi-superficie-2)); }
    .barra span { display: block; height: 100%; border-radius: inherit; background: var(--fi-anillo, var(--fi-bosque)); }
  `,
})
export class MatchBreakdown {
  readonly desglose = input.required<DesgloseCoincidencia>();

  protected readonly filas = computed(() => {
    const d = this.desglose();
    const fila = (nombre: string, clave: keyof DesgloseCoincidencia) => ({
      nombre,
      pct: Math.round(d[clave] * 100),
      peso: Math.round(PESOS[clave] * 100),
    });
    return [fila('Categoría', 'categoria'), fila('Lugar', 'lugar'), fila('Fecha', 'fecha'), fila('Texto', 'texto')];
  });
}
