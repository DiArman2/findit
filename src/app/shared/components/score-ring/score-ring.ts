import { Component, computed, input } from '@angular/core';

const RADIO = 42;
const PERIMETRO = 2 * Math.PI * RADIO;

/** Anillo de porcentaje. Recibe un valor de 0 a 1. */
@Component({
  selector: 'app-score-ring',
  template: `
    <svg viewBox="0 0 100 100" role="img" [attr.width]="tam()" [attr.height]="tam()" [attr.aria-label]="pct() + ' % ' + etiqueta()">
      <circle class="pista" cx="50" cy="50" r="42" />
      @if (pct() > 0) {
        <circle class="valor" cx="50" cy="50" r="42" transform="rotate(-90 50 50)" [attr.stroke-dasharray]="trazo()" />
      }
      <text x="50" y="50" dy="0.35em" text-anchor="middle" aria-hidden="true">{{ pct() }}%</text>
    </svg>
  `,
  styles: `
    :host { display: inline-flex; flex: none; }
    circle { fill: none; stroke-width: 9; }
    .pista { stroke: var(--fi-anillo-pista, var(--fi-superficie-2)); }
    .valor { stroke: var(--fi-anillo, var(--fi-bosque)); stroke-linecap: round; transition: stroke-dasharray 500ms ease; }
    text { fill: currentColor; font-size: 24px; font-weight: 500; letter-spacing: -0.03em; }
  `,
})
export class ScoreRing {
  readonly valor = input.required<number>();
  readonly tam = input(88);
  readonly etiqueta = input('de coincidencia');

  protected readonly pct = computed(() => Math.round(Math.min(1, Math.max(0, this.valor())) * 100));
  protected readonly trazo = computed(() => `${(this.pct() / 100) * PERIMETRO} ${PERIMETRO}`);
}
