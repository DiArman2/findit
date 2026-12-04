import { Component, computed, effect, ElementRef, input, output, viewChildren } from '@angular/core';

export interface Pestana {
  id: string;
  texto: string;
  /** Con 0 no se muestra. */
  contador?: number;
  /** Qué cuenta, para lectores de pantalla. */
  nombreContador?: string;
}

/**
 * Lista de pestañas accesible (flechas, Inicio y Fin). El panel lo pone quien la usa, con
 * id="panel-<id>", role="tabpanel" y aria-labelledby="tab-<id>".
 */
@Component({
  selector: 'app-tabs',
  template: `
    <div class="lista" role="tablist" [attr.aria-label]="etiqueta()" (keydown)="teclado($event)">
      @for (p of pestanas(); track p.id) {
        <button
          #boton
          type="button"
          role="tab"
          [id]="'tab-' + p.id"
          [attr.aria-selected]="p.id === activa()"
          [attr.aria-controls]="p.id === activa() ? 'panel-' + p.id : null"
          [tabindex]="p.id === activa() ? 0 : -1"
          (click)="cambio.emit(p.id)"
        >
          {{ p.texto }}
          @if (p.contador) {
            <span class="cuenta">{{ p.contador }}<span class="oculto-visual"> {{ p.nombreContador ?? 'pendientes' }}</span></span>
          }
        </button>
      }
    </div>
  `,
  styles: `
    :host { display: block; min-width: 0; }
    .lista { position: relative; display: flex; gap: 0.25rem; padding: 0.25rem; overflow-x: auto; scrollbar-width: none; border-radius: var(--fi-radio-pill); background: var(--fi-superficie-2); }
    button { display: inline-flex; flex: none; align-items: center; gap: 0.5rem; min-height: 2.75rem; padding: 0 1.125rem; border: 0; border-radius: var(--fi-radio-pill); background: none; font-size: 0.9375rem; white-space: nowrap; cursor: pointer; transition: background-color var(--fi-trans), color var(--fi-trans); }
    button:hover { background: var(--fi-superficie); }
    button:focus-visible { outline-offset: -3px; }
    button[aria-selected='true'] { background: var(--fi-bosque); color: #fff; }
    button[aria-selected='true']:focus-visible { outline-color: var(--fi-acento); }
    .cuenta { min-width: 1.375rem; padding: 0 0.375rem; border-radius: var(--fi-radio-pill); background: var(--fi-acento); color: var(--fi-bosque); font-size: 0.8125rem; font-weight: 550; line-height: 1.375rem; text-align: center; }
  `,
})
export class Tabs {
  readonly pestanas = input.required<readonly Pestana[]>();
  readonly activa = input.required<string>();
  readonly etiqueta = input('Secciones');
  readonly cambio = output<string>();

  private readonly botones = viewChildren<ElementRef<HTMLButtonElement>>('boton');
  private readonly indice = computed(() => this.pestanas().findIndex((p) => p.id === this.activa()));

  constructor() {
    // En móvil la lista se desplaza: la pestaña activa queda a la vista (sin mover la página).
    effect(() => {
      const boton = this.botones()[this.indice()]?.nativeElement;
      if (boton?.parentElement) boton.parentElement.scrollLeft = boton.offsetLeft - 48;
    });
  }

  protected teclado(e: KeyboardEvent): void {
    const total = this.pestanas().length;
    const destinos: Record<string, number> = {
      ArrowRight: (this.indice() + 1) % total,
      ArrowLeft: (this.indice() - 1 + total) % total,
      Home: 0,
      End: total - 1,
    };
    const destino = destinos[e.key];
    if (destino === undefined) return;
    e.preventDefault();
    this.cambio.emit(this.pestanas()[destino].id);
    this.botones()[destino]?.nativeElement.focus();
  }
}
