import { Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CoincidenciaVista } from '../../../core/models/models';
import { Icon } from '../icon/icon';
import { ItemCard } from '../item-card/item-card';
import { MatchBreakdown } from '../match-breakdown/match-breakdown';
import { ScoreRing } from '../score-ring/score-ring';
import { StatusBadge, ValorBadge } from '../status-badge/status-badge';

/** Una coincidencia: la otra publicación, el anillo, el desglose y sus acciones. */
@Component({
  selector: 'app-match-card',
  imports: [RouterLink, Icon, ItemCard, MatchBreakdown, ScoreRing, StatusBadge],
  template: `
    <app-item-card [pub]="vista().publicacion" />
    <div class="tarjeta">
      <div class="fila">
        <app-score-ring [valor]="vista().coincidencia.puntaje" />
        @if (reclamo(); as r) {
          <p class="reclamo"><span class="ayuda">Tu reclamo:</span> <app-status-badge [valor]="r" /></p>
        }
      </div>
      <app-match-breakdown [desglose]="vista().coincidencia.desglose" />
      <div class="acciones">
        @if (comparar(); as c) {
          <a class="btn" [routerLink]="['/objeto', c.objeto]" [queryParams]="{ con: c.con }">
            Comparar lado a lado <span class="btn__flecha"><app-icon nombre="derecha" [tam]="16" /></span>
          </a>
        }
        @if (descartable()) {
          <button class="btn" type="button" (click)="descartar.emit()"><app-icon nombre="cerrar" [tam]="18" /> Descartar</button>
        }
      </div>
    </div>
  `,
  styles: `
    :host { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 20rem), 1fr)); gap: var(--fi-hueco); }
    .tarjeta { min-width: 0; justify-content: center; gap: 1.5rem; }
    .fila { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 1rem; width: 100%; }
    .reclamo { display: flex; align-items: center; gap: 0.5rem; }
    app-match-breakdown { width: 100%; }
    .acciones:empty { display: none; }
  `,
})
export class MatchCard {
  readonly vista = input.required<CoincidenciaVista>();
  /** Objeto a abrir y publicación con la que se compara; sin valor no se ofrece comparar. */
  readonly comparar = input<{ objeto: number; con: number } | null>(null);
  readonly descartable = input(false);
  /** Estado de mi reclamo sobre el hallazgo, si existe. */
  readonly reclamo = input<ValorBadge>();
  readonly descartar = output<void>();
}
