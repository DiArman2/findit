import { Component, computed, input, output } from '@angular/core';
import { Icon } from '../icon/icon';

/** Paginación: recibe la página actual y emite la elegida. */
@Component({
  selector: 'app-pagination',
  imports: [Icon],
  template: `
    @if (paginas().length > 1) {
      <nav aria-label="Paginación">
        <button class="btn btn--icono" type="button" aria-label="Página anterior" [disabled]="pagina() <= 1" (click)="cambio.emit(pagina() - 1)">
          <app-icon nombre="izquierda" [tam]="18" />
        </button>
        @for (p of paginas(); track p) {
          <button
            class="btn btn--icono numero"
            type="button"
            [class.btn--bosque]="p === pagina()"
            [attr.aria-current]="p === pagina() ? 'page' : null"
            [attr.aria-label]="'Página ' + p"
            (click)="cambio.emit(p)"
          >{{ p }}</button>
        }
        <button class="btn btn--icono" type="button" aria-label="Página siguiente" [disabled]="pagina() >= paginas().length" (click)="cambio.emit(pagina() + 1)">
          <app-icon nombre="derecha" [tam]="18" />
        </button>
      </nav>
    }
  `,
  styles: `
    nav { display: flex; flex-wrap: wrap; justify-content: center; gap: 0.375rem; }
  `,
})
export class Pagination {
  readonly pagina = input.required<number>();
  readonly total = input.required<number>();
  readonly porPagina = input(6);
  readonly cambio = output<number>();

  protected readonly paginas = computed(() =>
    Array.from({ length: Math.ceil(this.total() / this.porPagina()) }, (_, i) => i + 1),
  );
}
