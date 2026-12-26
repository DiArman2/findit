import { Component, input, output } from '@angular/core';
import { Icon, NombreIcono } from '../icon/icon';

/** Aviso amable cuando una lista no tiene elementos, con una acción opcional. */
@Component({
  selector: 'app-empty-state',
  imports: [Icon],
  template: `
    <span class="icono"><app-icon [nombre]="icono()" [tam]="28" /></span>
    <h3>{{ titulo() }}</h3>
    @if (texto()) {
      <p class="ayuda">{{ texto() }}</p>
    }
    @if (textoAccion()) {
      <button class="btn" type="button" (click)="accion.emit()">
        {{ textoAccion() }} <span class="btn__flecha"><app-icon nombre="derecha" [tam]="16" /></span>
      </button>
    }
    <ng-content select="[acciones-vacio]" />
  `,
  styles: `
    :host {
      display: grid;
      justify-items: center;
      gap: 0.75rem;
      padding: clamp(2rem, 6vw, 4rem) 1.25rem;
      border: var(--fi-borde-superficie);
      border-radius: var(--fi-radio);
      background: var(--fi-superficie);
      box-shadow: var(--fi-elevacion);
      text-align: center;
    }
    .icono { display: grid; place-items: center; width: 4rem; height: 4rem; border-radius: 50%; background: var(--fi-acento-suave); color: var(--fi-bosque); }
    p { max-width: 28rem; }
  `,
})
export class EmptyState {
  readonly icono = input<NombreIcono>('buscar');
  readonly titulo = input.required<string>();
  readonly texto = input('');
  readonly textoAccion = input('');
  readonly accion = output<void>();
}
